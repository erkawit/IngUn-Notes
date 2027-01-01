//! The notes, and the files on the device that keep them. Only this user can read the files.

use serde::{Deserialize, Serialize, de::DeserializeOwned};
use std::{
    collections::BTreeMap,
    io::Write,
    path::{Path, PathBuf},
    time::{SystemTime, UNIX_EPOCH},
};

pub const MOST_TITLE: usize = 1_000;
pub const MOST_BODY: usize = 1_000_000;
pub const MOST_ITEMS: usize = 2_000;
pub const MOST_LABELS: usize = 50;
/// A note stays this long in the trash.
pub const TRASH_DAYS: u64 = 30;
pub const COLORS: [&str; 12] = ["", "red", "orange", "yellow", "green", "teal", "blue", "navy", "purple", "pink", "brown", "gray"];

/// Milliseconds since 1970.
pub fn now() -> u64 {
    SystemTime::now().duration_since(UNIX_EPOCH).map_or(0, |d| d.as_millis() as u64)
}

#[derive(Clone, Debug, Default, PartialEq, Eq, Serialize, Deserialize)]
#[serde(default)]
pub struct Item {
    pub id: String,
    pub text: String,
    pub done: bool,
}

#[derive(Clone, Debug, Default, PartialEq, Eq, Serialize, Deserialize)]
#[serde(default, rename_all = "camelCase")]
pub struct Note {
    pub id: String,
    pub title: String,
    pub body: String,
    /// A list to tick off instead of text.
    pub list: bool,
    pub items: Vec<Item>,
    pub color: String,
    pub pinned: bool,
    pub archived: bool,
    /// When it went into the trash, or 0.
    pub trashed: u64,
    pub labels: Vec<String>,
    pub created: u64,
    pub changed: u64,
    /// This note was edited on two devices at once; this is the other version of the note with that id.
    pub copy_of: String,
}

pub fn is_id(id: &str) -> bool {
    (8..=64).contains(&id.len()) && id.bytes().all(|b| b.is_ascii_alphanumeric() || b == b'-' || b == b'_')
}

pub fn new_id() -> String {
    crate::net::base64url(&crate::net::random(12))
}

fn cut(text: &mut String, most: usize) {
    if text.len() > most {
        let mut end = most;
        while !text.is_char_boundary(end) {
            end -= 1;
        }
        text.truncate(end);
    }
}

impl Note {
    /// Makes anything that came from outside fit. None if it cannot be a note.
    pub fn tidy(mut self) -> Option<Self> {
        if !is_id(&self.id) {
            return None;
        }
        cut(&mut self.title, MOST_TITLE);
        cut(&mut self.body, MOST_BODY);
        self.items.truncate(MOST_ITEMS);
        for item in &mut self.items {
            if !is_id(&item.id) {
                item.id = new_id();
            }
            cut(&mut item.text, 10_000);
        }
        if !COLORS.contains(&self.color.as_str()) {
            self.color.clear();
        }
        let mut labels: Vec<String> = Vec::new();
        for label in self.labels.drain(..) {
            let label: String = label.trim().chars().filter(|c| !c.is_control()).take(50).collect();
            if !label.is_empty() && !labels.iter().any(|l| l.to_lowercase() == label.to_lowercase()) && labels.len() < MOST_LABELS {
                labels.push(label);
            }
        }
        self.labels = labels;
        if !is_id(&self.copy_of) {
            self.copy_of.clear();
        }
        Some(self)
    }

    /// Whether the note says anything at all.
    pub fn is_empty(&self) -> bool {
        self.title.trim().is_empty() && self.body.trim().is_empty() && self.items.iter().all(|i| i.text.trim().is_empty())
    }

    /// Whether two notes say the same, whenever they were changed.
    pub fn same(&self, other: &Note) -> bool {
        Note { changed: 0, ..self.clone() } == Note { changed: 0, ..other.clone() }
    }
}

/// What is known of the copy of a note on Google Drive.
#[derive(Clone, Debug, Default, PartialEq, Eq, Serialize, Deserialize)]
#[serde(default)]
pub struct Synced {
    pub file: String,
    /// Google counts every change of the file.
    pub version: String,
    /// When the note that was sent or fetched last had been changed.
    pub changed: u64,
}

#[derive(Clone, Debug, Default, Serialize, Deserialize)]
#[serde(default)]
pub struct SyncState {
    pub notes: BTreeMap<String, Synced>,
    /// Files of notes that were deleted for good here and still have to go to the trash of Google Drive.
    pub gone: Vec<String>,
    pub folder: String,
    /// When the last sync ended well, in milliseconds.
    pub at: u64,
}

#[derive(Clone, Debug, Serialize, Deserialize, PartialEq)]
#[serde(default)]
pub struct Settings {
    /// system, light or dark
    pub theme: String,
    /// auto, th or en
    pub lang: String,
    /// grid or list
    pub view: String,
    /// changed, created or title
    pub sort: String,
    /// Ticked items go to the end of the list.
    pub bottom: bool,
    /// Look for new versions.
    pub updates: bool,
    /// When each of the above was changed, for the IngUn account.
    pub times: BTreeMap<String, u64>,
}

impl Default for Settings {
    fn default() -> Self {
        Self { theme: "system".into(), lang: "auto".into(), view: "grid".into(), sort: "changed".into(), bottom: true, updates: true, times: BTreeMap::new() }
    }
}

pub const SHARED_SETTINGS: [&str; 5] = ["theme", "lang", "view", "sort", "bottom"];

impl Settings {
    pub fn get(&self, key: &str) -> serde_json::Value {
        serde_json::to_value(self).ok().and_then(|v| v.get(key).cloned()).unwrap_or_default()
    }

    /// Sets one setting if the value fits. Returns whether it changed.
    pub fn set(&mut self, key: &str, value: &serde_json::Value, at: u64) -> bool {
        let fits = match key {
            "theme" => value.as_str().is_some_and(|v| ["system", "light", "dark"].contains(&v)),
            "lang" => value.as_str().is_some_and(|v| ["auto", "th", "en"].contains(&v)),
            "view" => value.as_str().is_some_and(|v| ["grid", "list"].contains(&v)),
            "sort" => value.as_str().is_some_and(|v| ["changed", "created", "title"].contains(&v)),
            "bottom" | "updates" => value.is_boolean(),
            _ => false,
        };
        if !fits || self.get(key) == *value {
            return false;
        }
        let mut all = serde_json::to_value(&*self).unwrap_or_default();
        all[key] = value.clone();
        if let Ok(new) = serde_json::from_value::<Settings>(all) {
            *self = new;
            self.times.insert(key.into(), at);
        }
        true
    }
}

/// Reads a file that this app wrote. A broken one is kept aside for a look, never written over.
pub fn load<T: DeserializeOwned + Default>(path: &Path) -> T {
    let Ok(bytes) = std::fs::read(path) else { return T::default() };
    serde_json::from_slice(&bytes).unwrap_or_else(|e| {
        eprintln!("{} could not be read: {e}", path.display());
        let _ = std::fs::rename(path, path.with_extension(format!("broken-{}", now())));
        T::default()
    })
}

/// Writes a new file next to the old one and puts it in its place, so that a crash never leaves half a file.
pub fn save(path: &Path, value: &impl Serialize) -> std::io::Result<()> {
    let bytes = serde_json::to_vec(value).map_err(std::io::Error::other)?;
    let new = path.with_extension("new");
    let mut options = std::fs::OpenOptions::new();
    options.write(true).create(true).truncate(true);
    #[cfg(unix)]
    std::os::unix::fs::OpenOptionsExt::mode(&mut options, 0o600);
    let mut file = options.open(&new)?;
    file.write_all(&bytes)?;
    file.sync_all()?;
    drop(file);
    std::fs::rename(&new, path)
}

pub struct Store {
    dir: PathBuf,
    pub notes: BTreeMap<String, Note>,
    pub settings: Settings,
    pub sync: SyncState,
}

impl Store {
    pub fn open(dir: &Path) -> Self {
        let _ = std::fs::create_dir_all(dir);
        let list: Vec<Note> = load(&dir.join("notes.json"));
        let notes = list.into_iter().filter_map(Note::tidy).map(|n| (n.id.clone(), n)).collect();
        Self { dir: dir.into(), notes, settings: load(&dir.join("settings.json")), sync: load(&dir.join("sync.json")) }
    }

    pub fn save_notes(&self) {
        let list: Vec<&Note> = self.notes.values().collect();
        if let Err(e) = save(&self.dir.join("notes.json"), &list) {
            eprintln!("the notes could not be saved: {e}");
        }
    }

    pub fn save_settings(&self) {
        if let Err(e) = save(&self.dir.join("settings.json"), &self.settings) {
            eprintln!("the settings could not be saved: {e}");
        }
    }

    pub fn save_sync(&self) {
        if let Err(e) = save(&self.dir.join("sync.json"), &self.sync) {
            eprintln!("the sync state could not be saved: {e}");
        }
    }

    /// Takes a note from the interface. Returns it as kept, or None if nothing changed.
    pub fn put(&mut self, note: Note) -> Option<Note> {
        let mut note = note.tidy()?;
        let old = self.notes.get(&note.id);
        if old.is_some_and(|o| o.same(&note)) {
            return None;
        }
        // A clock that was put back must not make the change look older than the note.
        let at = now().max(old.map_or(0, |o| o.changed + 1));
        if note.created == 0 || note.created > at {
            note.created = old.map_or(at, |o| o.created);
        }
        note.changed = at;
        self.notes.insert(note.id.clone(), note.clone());
        Some(note)
    }

    /// Deletes a note for good. Its copy on Google Drive goes to the trash there.
    pub fn remove(&mut self, id: &str) -> bool {
        let had = self.notes.remove(id).is_some();
        if let Some(synced) = self.sync.notes.remove(id)
            && !synced.file.is_empty()
        {
            self.sync.gone.push(synced.file);
        }
        had
    }

    /// Deletes what has been in the trash for too long. Returns how many.
    pub fn empty_old_trash(&mut self) -> usize {
        let before = now().saturating_sub(TRASH_DAYS * 86_400_000);
        let old: Vec<String> = self.notes.values().filter(|n| n.trashed > 0 && n.trashed < before).map(|n| n.id.clone()).collect();
        for id in &old {
            self.remove(id);
        }
        old.len()
    }

    /// Renames a label on every note that has it, or takes it off when `to` is empty.
    pub fn relabel(&mut self, from: &str, to: &str) -> Vec<Note> {
        let from = from.to_lowercase();
        let changed: Vec<Note> = self
            .notes
            .values()
            .filter(|n| n.labels.iter().any(|l| l.to_lowercase() == from))
            .map(|n| {
                let mut n = n.clone();
                n.labels = n.labels.iter().map(|l| if l.to_lowercase() == from { to.trim().to_owned() } else { l.clone() }).filter(|l| !l.is_empty()).collect();
                n
            })
            .collect();
        changed.into_iter().filter_map(|n| self.put(n)).collect()
    }

    /// Whether the note changed here since it was last sent to Google Drive or fetched from there.
    pub fn is_dirty(&self, id: &str) -> bool {
        self.notes.get(id).is_some_and(|n| self.sync.notes.get(id).is_none_or(|s| s.changed != n.changed))
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn note(id: &str) -> Note {
        Note { id: id.into(), title: "ซื้อของ".into(), ..Note::default() }
    }

    #[test]
    fn notes_are_tidied() {
        assert!(note("short").tidy().is_none());
        assert!(note("../../etc/pass").tidy().is_none());
        let mut n = note("abcdefgh12");
        n.color = "<script>".into();
        n.labels = vec![" งาน ".into(), "งาน".into(), "".into(), "บ้าน\n".into()];
        n.title = "ก".repeat(MOST_TITLE);
        n.items = vec![Item { id: "x".into(), text: "นม".into(), done: false }];
        let n = n.tidy().unwrap();
        assert_eq!(n.color, "");
        assert_eq!(n.labels, vec!["งาน", "บ้าน"]);
        assert!(n.title.len() <= MOST_TITLE && n.title.is_char_boundary(n.title.len()));
        assert!(is_id(&n.items[0].id));
    }

    #[test]
    fn a_store_keeps_notes_and_times() {
        let dir = std::env::temp_dir().join(format!("ingun-notes-test-{}", now()));
        let mut store = Store::open(&dir);
        let kept = store.put(note("abcdefgh12")).unwrap();
        assert!(kept.changed > 0 && kept.created == kept.changed);
        assert!(store.put(kept.clone()).is_none(), "nothing changed");
        let mut edit = kept.clone();
        edit.body = "นม ไข่".into();
        let edited = store.put(edit).unwrap();
        assert!(edited.changed > kept.changed && edited.created == kept.created);
        store.save_notes();
        let again = Store::open(&dir);
        assert_eq!(again.notes["abcdefgh12"].body, "นม ไข่");
        store.sync.notes.insert("abcdefgh12".into(), Synced { file: "f1".into(), version: "3".into(), changed: edited.changed });
        assert!(!store.is_dirty("abcdefgh12"));
        assert!(store.remove("abcdefgh12"));
        assert_eq!(store.sync.gone, vec!["f1"]);
        let _ = std::fs::remove_dir_all(dir);
    }

    #[test]
    fn labels_can_be_renamed_and_removed() {
        let dir = std::env::temp_dir().join(format!("ingun-notes-label-{}", now()));
        let mut store = Store::open(&dir);
        let mut n = note("abcdefgh12");
        n.labels = vec!["Work".into(), "Home".into()];
        store.put(n);
        assert_eq!(store.relabel("work", "งาน").len(), 1);
        assert_eq!(store.notes["abcdefgh12"].labels, vec!["งาน", "Home"]);
        store.relabel("home", "");
        assert_eq!(store.notes["abcdefgh12"].labels, vec!["งาน"]);
        let _ = std::fs::remove_dir_all(dir);
    }

    #[test]
    fn settings_take_only_what_fits() {
        let mut s = Settings::default();
        assert!(s.set("theme", &"dark".into(), 5));
        assert!(!s.set("theme", &"dark".into(), 6));
        assert!(!s.set("theme", &"pink".into(), 7));
        assert!(!s.set("nothing", &true.into(), 7));
        assert_eq!(s.theme, "dark");
        assert_eq!(s.times["theme"], 5);
    }
}
