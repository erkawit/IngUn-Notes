//! The core: takes commands from the interface as JSON and tells it what happened, also as JSON. It keeps the notes,
//! signs in to the IngUn account and to Google, and syncs in the background.

use crate::{
    account::Account,
    drive::Drive,
    fail::Fail,
    notes::{self, Note, SHARED_SETTINGS, Store, now},
    oauth::{self, Google},
    sync, update,
    vault::Vault,
};
use serde::{Deserialize, Serialize};
use serde_json::{Value, json};
use std::{
    path::PathBuf,
    sync::{
        Arc, Condvar, Mutex, MutexGuard,
        atomic::{AtomicBool, Ordering},
    },
    time::{Duration, Instant},
};

/// How long the core waits after a change before it syncs, so that typing does not send every letter: what is typed
/// in that time goes together.
const SETTLE: Duration = Duration::from_secs(3);
/// How often it looks for changes made on other devices.
const EVERY: Duration = Duration::from_secs(300);

pub struct Config {
    /// Where the notes and settings are kept.
    pub data: PathBuf,
    /// windows, macos, linux or android
    pub kind: String,
    /// Whether the system speaks Thai, for the page that the browser shows after signing in to Google.
    pub thai: bool,
}

pub type Say = Box<dyn Fn(&Value) + Send + Sync>;

/// Who is signed in, without the keys, which are in the vault.
#[derive(Clone, Debug, Default, Serialize, Deserialize)]
#[serde(default)]
struct Links {
    account: String,
    google: String,
}

#[derive(Default)]
struct State {
    links: Links,
    account: Option<Account>,
    drive: Option<Drive>,
    /// Set to stop a Google sign-in that waits for the browser.
    signing_in: Option<Arc<AtomicBool>>,
    busy: bool,
    error: String,
    update: Value,
    /// When the next sync is due.
    due: Option<Instant>,
    over: bool,
}

pub struct Core {
    config: Config,
    store: Arc<Mutex<Store>>,
    vault: Vault,
    google: Google,
    state: Mutex<State>,
    wake: Condvar,
    say: Say,
}

fn text(value: &Value, key: &str) -> String {
    value[key].as_str().unwrap_or_default().to_owned()
}

impl Core {
    pub fn start(config: Config, say: Say) -> Arc<Self> {
        let store = Store::open(&config.data);
        let links: Links = notes::load(&config.data.join("links.json"));
        let vault = Vault::new(&config.data);
        let account = vault.get("account").filter(|_| !links.account.is_empty()).map(|key| Account::resume(&links.account, &key));
        let google = Google::default();
        let drive = vault.get("google").filter(|_| !links.google.is_empty()).map(|key| Drive::new(google.clone(), key));
        let links = Links { account: if account.is_some() { links.account } else { String::new() }, google: if drive.is_some() { links.google } else { String::new() } };
        let core = Arc::new(Self {
            vault,
            google,
            store: Arc::new(Mutex::new(store)),
            state: Mutex::new(State { links, account, drive, due: Some(Instant::now()), ..State::default() }),
            wake: Condvar::new(),
            say,
            config,
        });
        let worker = core.clone();
        std::thread::spawn(move || worker.work());
        if core.store().settings.updates {
            let looker = core.clone();
            std::thread::spawn(move || looker.look_for_update());
        }
        core
    }

    fn store(&self) -> MutexGuard<'_, Store> {
        self.store.lock().unwrap_or_else(|e| e.into_inner())
    }

    fn state(&self) -> MutexGuard<'_, State> {
        self.state.lock().unwrap_or_else(|e| e.into_inner())
    }

    fn save_links(&self, links: &Links) {
        if let Err(e) = notes::save(&self.config.data.join("links.json"), links) {
            eprintln!("could not save who is signed in: {e}");
        }
    }

    /// Everything the interface shows.
    pub fn snapshot(&self) -> Value {
        let (notes, settings) = {
            let s = self.store();
            (s.notes.values().cloned().collect::<Vec<Note>>(), s.settings.clone())
        };
        let at = self.store().sync.at;
        let st = self.state();
        json!({
            "type": "state", "version": update::VERSION, "kind": self.config.kind, "notes": notes, "settings": settings,
            "account": st.links.account, "google": st.links.google, "googleReady": self.google.is_ready(),
            "sync": {"busy": st.busy, "at": at, "error": st.error}, "update": st.update,
        })
    }

    fn tell_notes(&self) {
        let notes: Vec<Note> = self.store().notes.values().cloned().collect();
        (self.say)(&json!({"type": "notes", "notes": notes}));
    }

    fn tell_links(&self) {
        let st = self.state();
        (self.say)(&json!({"type": "links", "account": st.links.account, "google": st.links.google}));
    }

    fn tell_sync(&self) {
        let at = self.store().sync.at;
        let st = self.state();
        (self.say)(&json!({"type": "sync", "busy": st.busy, "at": at, "error": st.error}));
    }

    fn fail(&self, what: &str, fail: &Fail) {
        eprintln!("{what}: {fail}");
        (self.say)(&json!({"type": "fail", "what": what, "code": fail.code}));
    }

    /// Syncs soon, or at once.
    pub fn kick(&self, now: bool) {
        let mut st = self.state();
        let at = Instant::now() + if now { Duration::ZERO } else { SETTLE };
        st.due = Some(st.due.map_or(at, |d| d.min(at)));
        self.wake.notify_all();
    }

    pub fn setting(&self, key: &str) -> Value {
        self.store().settings.get(key)
    }

    pub fn stop(&self) {
        let mut st = self.state();
        st.over = true;
        if let Some(stop) = &st.signing_in {
            stop.store(true, Ordering::Relaxed);
        }
        self.wake.notify_all();
    }

    /// Takes a command of the interface. Returns false for one that the window has to handle itself.
    pub fn command(self: &Arc<Self>, c: &Value) -> bool {
        match c["c"].as_str().unwrap_or_default() {
            "ready" => (self.say)(&self.snapshot()),
            "save" => {
                let Ok(note) = serde_json::from_value::<Note>(c["note"].clone()) else { return true };
                let kept = {
                    let mut s = self.store();
                    let kept = s.put(note);
                    if kept.is_some() {
                        s.save_notes();
                    }
                    kept
                };
                if let Some(note) = kept {
                    (self.say)(&json!({"type": "saved", "id": note.id, "changed": note.changed, "created": note.created}));
                    self.kick(false);
                }
            }
            "remove" => {
                let mut s = self.store();
                if s.remove(&text(c, "id")) {
                    s.save_notes();
                    s.save_sync();
                    drop(s);
                    self.tell_notes();
                    self.kick(false);
                }
            }
            "emptyTrash" => {
                let mut s = self.store();
                let trashed: Vec<String> = s.notes.values().filter(|n| n.trashed > 0).map(|n| n.id.clone()).collect();
                for id in &trashed {
                    s.remove(id);
                }
                s.save_notes();
                s.save_sync();
                drop(s);
                self.tell_notes();
                self.kick(false);
            }
            "relabel" => {
                let changed = {
                    let mut s = self.store();
                    let changed = s.relabel(&text(c, "from"), &text(c, "to"));
                    s.save_notes();
                    changed
                };
                if !changed.is_empty() {
                    self.tell_notes();
                    self.kick(false);
                }
            }
            "set" => {
                let key = text(c, "key");
                let changed = {
                    let mut s = self.store();
                    let changed = s.settings.set(&key, &c["value"], now());
                    if changed {
                        s.save_settings();
                    }
                    changed
                };
                if changed {
                    let settings = self.store().settings.clone();
                    (self.say)(&json!({"type": "settings", "settings": settings}));
                    if SHARED_SETTINGS.contains(&key.as_str()) {
                        self.kick(false);
                    }
                }
            }
            "signIn" | "signUp" => {
                let (me, up) = (self.clone(), c["c"] == json!("signUp"));
                let (email, password) = (text(c, "email"), text(c, "password"));
                std::thread::spawn(move || me.sign_in(&email, &password, up));
            }
            "signOut" => {
                let me = self.clone();
                std::thread::spawn(move || me.sign_out());
            }
            "googleConnect" => {
                let me = self.clone();
                std::thread::spawn(move || me.connect_google(""));
            }
            "googleCancel" => {
                if let Some(stop) = &self.state().signing_in {
                    stop.store(true, Ordering::Relaxed);
                }
            }
            "googleDisconnect" => {
                let me = self.clone();
                std::thread::spawn(move || me.disconnect_google());
            }
            "syncNow" => self.kick(true),
            "checkUpdate" => {
                let me = self.clone();
                std::thread::spawn(move || {
                    if !me.look_for_update() {
                        (me.say)(&json!({"type": "update", "none": true}));
                    }
                });
            }
            _ => return false,
        }
        true
    }

    fn sign_in(&self, email: &str, password: &str, new: bool) {
        (self.say)(&json!({"type": "busy", "what": "account"}));
        let done = if new { Account::sign_up(email, password) } else { Account::sign_in(email, password) };
        match done {
            Ok(account) => {
                self.vault.set("account", account.refresh());
                let mut st = self.state();
                st.links.account.clone_from(&account.email);
                st.account = Some(account);
                let links = st.links.clone();
                drop(st);
                self.save_links(&links);
                self.tell_links();
                self.kick(true);
            }
            Err(e) => self.fail("account", &e),
        }
    }

    fn sign_out(&self) {
        let account = self.state().account.take();
        if let Some(mut account) = account {
            account.sign_out();
        }
        self.vault.remove("account");
        self.disconnect_google();
        let mut st = self.state();
        st.links.account.clear();
        let links = st.links.clone();
        drop(st);
        self.save_links(&links);
        self.tell_links();
    }

    fn connect_google(&self, hint: &str) {
        if self.state().account.is_none() {
            return self.fail("google", &Fail::new("account", "sign in to the IngUn account first"));
        }
        let pending = match oauth::begin(&self.google, hint) {
            Ok(p) => p,
            Err(e) => return self.fail("google", &e),
        };
        let stop = Arc::new(AtomicBool::new(false));
        if let Some(old) = self.state().signing_in.replace(stop.clone()) {
            old.store(true, Ordering::Relaxed);
        }
        (self.say)(&json!({"type": "open", "url": pending.url}));
        let thai = self.is_thai();
        let page =
            if thai { "เชื่อม Google Drive แล้ว กลับไปที่ IngUn Notes ได้เลย" } else { "Google Drive is connected. You can go back to IngUn Notes." };
        let done = pending.wait(&stop, page).and_then(|code| pending.finish(&self.google, &code));
        self.state().signing_in = None;
        let tokens = match done {
            Ok(t) => t,
            Err(e) => return self.fail("google", &e),
        };
        let mut drive = Drive::new(self.google.clone(), tokens.refresh.clone());
        let email = drive.who().unwrap_or_default();
        self.vault.set("google", &tokens.refresh);
        let mut st = self.state();
        st.links.google = if email.is_empty() { "Google Drive".into() } else { email };
        st.drive = Some(drive);
        st.error.clear();
        let links = st.links.clone();
        drop(st);
        self.save_links(&links);
        self.tell_links();
        self.kick(true);
    }

    fn disconnect_google(&self) {
        let drive = self.state().drive.take();
        if let Some(drive) = drive {
            oauth::revoke(&self.google, drive.refresh());
        }
        self.vault.remove("google");
        {
            // The notes stay on this device; only what linked them to the files goes.
            let mut s = self.store();
            s.sync = notes::SyncState::default();
            s.save_sync();
        }
        let mut st = self.state();
        st.links.google.clear();
        st.error.clear();
        let links = st.links.clone();
        drop(st);
        self.save_links(&links);
        self.tell_links();
        self.tell_sync();
    }

    fn is_thai(&self) -> bool {
        match self.store().settings.lang.as_str() {
            "th" => true,
            "en" => false,
            _ => self.config.thai,
        }
    }

    /// Returns whether there is a newer version.
    fn look_for_update(&self) -> bool {
        let Some(found) = update::check() else { return false };
        self.state().update = found.clone();
        let mut message = found;
        message["type"] = json!("update");
        (self.say)(&message);
        true
    }

    /// The background: syncs when something changed, and every few minutes.
    fn work(&self) {
        loop {
            {
                let mut st = self.state();
                loop {
                    if st.over {
                        return;
                    }
                    let wait = st.due.map_or(EVERY, |d| d.saturating_duration_since(Instant::now()));
                    if wait.is_zero() {
                        break;
                    }
                    st = self.wake.wait_timeout(st, wait).unwrap_or_else(|e| e.into_inner()).0;
                    if st.due.is_none() {
                        st.due = Some(Instant::now() + EVERY);
                    }
                }
                st.due = Some(Instant::now() + EVERY);
            }
            let removed = {
                let mut s = self.store();
                let n = s.empty_old_trash();
                if n > 0 {
                    s.save_notes();
                    s.save_sync();
                }
                n
            };
            if removed > 0 {
                self.tell_notes();
            }
            self.sync_account();
            self.sync_drive();
        }
    }

    fn sync_account(&self) {
        let Some(mut account) = self.state().account.take() else { return };
        let items: Vec<Value> = {
            let s = self.store();
            SHARED_SETTINGS.iter().filter_map(|k| Some(json!({"kind": "setting", "key": k, "value": {"v": s.settings.get(k)}, "changed": *s.settings.times.get(*k)?}))).collect()
        };
        let before = account.refresh().to_owned();
        let result = account.sync(&items);
        if account.refresh() != before {
            self.vault.set("account", account.refresh());
        }
        match result {
            Ok(all) => {
                let changed = {
                    let mut s = self.store();
                    let mut changed = false;
                    for item in all.iter().filter(|i| i["kind"] == json!("setting")) {
                        let (key, at) = (text(item, "key"), item["changed"].as_u64().unwrap_or(0));
                        if SHARED_SETTINGS.contains(&key.as_str()) && at > s.settings.times.get(&key).copied().unwrap_or(0) {
                            changed |= s.settings.set(&key, &item["value"]["v"], at);
                            s.settings.times.insert(key, at);
                        }
                    }
                    if changed {
                        s.save_settings();
                    }
                    changed.then(|| s.settings.clone())
                };
                if let Some(settings) = changed {
                    (self.say)(&json!({"type": "settings", "settings": settings}));
                }
                self.state().account = Some(account);
            }
            Err(e) if e.code == "expired" || e.code == "refused" && e.detail.starts_with("HTTP 401") => {
                // The account signed out elsewhere, or the password changed.
                self.vault.remove("account");
                let mut st = self.state();
                st.links.account.clear();
                let links = st.links.clone();
                drop(st);
                self.save_links(&links);
                self.fail("account", &Fail::new("expired", e.detail));
                self.tell_links();
            }
            Err(e) => {
                eprintln!("account sync: {e}");
                self.state().account = Some(account);
            }
        }
    }

    fn sync_drive(&self) {
        let Some(mut drive) = ({
            let mut st = self.state();
            let drive = st.drive.take();
            st.busy = drive.is_some();
            drive
        }) else {
            return;
        };
        self.tell_sync();
        let before = drive.refresh().to_owned();
        let result = sync::run(&self.store, &mut drive);
        if drive.refresh() != before {
            self.vault.set("google", drive.refresh());
        }
        let mut st = self.state();
        st.busy = false;
        match &result {
            Ok(_) => st.error.clear(),
            Err(e) => st.error = e.code.into(),
        }
        let expired = result.as_ref().is_err_and(|e| e.code == "expired");
        // Someone took the permission back in their Google account.
        st.drive = if expired { None } else { Some(drive) };
        drop(st);
        if expired {
            self.vault.remove("google");
            let mut st = self.state();
            st.links.google.clear();
            let links = st.links.clone();
            drop(st);
            self.save_links(&links);
            self.tell_links();
        }
        match result {
            Ok(outcome) if outcome.touched() => self.tell_notes(),
            Err(e) if e.passes() => {
                eprintln!("sync: {e}");
                // Tries again sooner than usual.
                self.state().due = Some(Instant::now() + Duration::from_secs(60));
            }
            Err(e) => eprintln!("sync: {e}"),
            Ok(_) => {}
        }
        self.tell_sync();
    }
}
