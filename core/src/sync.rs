//! Brings the notes on this device and the files in Google Drive together.
//!
//! Each note is one file. A note that changed on one side only goes to the other side. A note that changed on both
//! sides since the last sync is kept twice, so that nothing anyone wrote is lost: the newer version keeps the note,
//! the other becomes a copy that says so. A note deleted for good on one device goes to the trash of Google Drive,
//! and the other devices then delete it too, unless they changed it in the meantime.

use crate::{
    drive::{Drive, Remote},
    fail::Result,
    notes::{Note, Store, Synced, new_id},
};
use std::{
    collections::BTreeMap,
    sync::{Arc, Mutex},
};

/// What a sync needs of Google Drive, so that tests can bring their own.
pub trait Cloud {
    fn folder(&mut self, known: &str) -> Result<String>;
    fn notes(&mut self, folder: &str) -> Result<Vec<Remote>>;
    fn read(&mut self, file: &str) -> Result<Note>;
    fn write(&mut self, folder: &str, file: Option<&str>, note: &Note) -> Result<(String, String)>;
    fn trash(&mut self, file: &str) -> Result<()>;
}

impl Cloud for Drive {
    fn folder(&mut self, known: &str) -> Result<String> {
        Drive::folder(self, known)
    }
    fn notes(&mut self, folder: &str) -> Result<Vec<Remote>> {
        Drive::notes(self, folder)
    }
    fn read(&mut self, file: &str) -> Result<Note> {
        Drive::read(self, file)
    }
    fn write(&mut self, folder: &str, file: Option<&str>, note: &Note) -> Result<(String, String)> {
        Drive::write(self, folder, file, note)
    }
    fn trash(&mut self, file: &str) -> Result<()> {
        Drive::trash(self, file)
    }
}

#[derive(Debug, Default, PartialEq, Eq)]
pub struct Outcome {
    pub sent: usize,
    pub fetched: usize,
    pub removed: usize,
    pub copies: usize,
}

impl Outcome {
    /// Whether the notes on this device changed.
    pub fn touched(&self) -> bool {
        self.fetched + self.removed + self.copies > 0
    }
}

/// One sync. The store stays unlocked while Google is asked, so the person can keep writing.
pub fn run(store: &Arc<Mutex<Store>>, cloud: &mut dyn Cloud) -> Result<Outcome> {
    let lock = || store.lock().unwrap_or_else(|e| e.into_inner());
    let mut outcome = Outcome::default();

    let known = lock().sync.folder.clone();
    let folder = cloud.folder(&known)?;
    if folder != known {
        let mut s = lock();
        // Another folder means the files known before are not there.
        if !known.is_empty() {
            s.sync.notes.clear();
        }
        s.sync.folder.clone_from(&folder);
        s.save_sync();
    }

    // Files of notes deleted here.
    let gone = lock().sync.gone.clone();
    for file in &gone {
        cloud.trash(file)?;
        let mut s = lock();
        s.sync.gone.retain(|f| f != file);
        s.save_sync();
    }

    // If a note has more than one file, because two devices made it at once, the one known here or the newest counts.
    let mut remote: BTreeMap<String, Remote> = BTreeMap::new();
    let mut extra = Vec::new();
    {
        let s = lock();
        for r in cloud.notes(&folder)? {
            let mine = |x: &Remote| s.sync.notes.get(&x.note).is_some_and(|k| k.file == x.file);
            match remote.get(&r.note) {
                Some(old) if mine(old) || (!mine(&r) && old.changed >= r.changed) => extra.push(r.file),
                Some(old) => {
                    extra.push(old.file.clone());
                    remote.insert(r.note.clone(), r);
                }
                None => drop(remote.insert(r.note.clone(), r)),
            }
        }
    }
    for file in &extra {
        cloud.trash(file)?;
    }

    // Notes that are here.
    let ids: Vec<String> = lock().notes.keys().cloned().collect();
    for id in &ids {
        let (synced, dirty) = {
            let s = lock();
            (s.sync.notes.get(id).cloned(), s.is_dirty(id))
        };
        match (remote.remove(id), synced) {
            // Deleted for good on another device.
            (None, Some(_)) if !dirty => {
                let mut s = lock();
                if !s.is_dirty(id) {
                    s.notes.remove(id);
                    s.sync.notes.remove(id);
                    outcome.removed += 1;
                }
            }
            (None, _) => {
                lock().sync.notes.remove(id);
                send(store, cloud, &folder, id, None, &mut outcome)?;
            }
            (Some(r), Some(k)) if r.version == k.version || r.file != k.file && r.changed == k.changed => {
                if r.file != k.file {
                    lock().sync.notes.insert(id.clone(), Synced { file: r.file.clone(), ..k });
                }
                if dirty {
                    send(store, cloud, &folder, id, Some(&r.file), &mut outcome)?;
                }
            }
            (Some(r), _) if !dirty => fetch(store, cloud, &r, &mut outcome)?,
            (Some(r), _) => both(store, cloud, &folder, &r, &mut outcome)?,
        }
    }

    // Notes that are only in Google Drive.
    for r in remote.into_values() {
        fetch(store, cloud, &r, &mut outcome)?;
    }

    let mut s = lock();
    s.sync.at = crate::notes::now();
    s.save_sync();
    if outcome.touched() {
        s.save_notes();
    }
    Ok(outcome)
}

fn send(store: &Arc<Mutex<Store>>, cloud: &mut dyn Cloud, folder: &str, id: &str, file: Option<&str>, outcome: &mut Outcome) -> Result<()> {
    let Some(note) = store.lock().unwrap_or_else(|e| e.into_inner()).notes.get(id).cloned() else { return Ok(()) };
    let (file, version) = cloud.write(folder, file, &note)?;
    let mut s = store.lock().unwrap_or_else(|e| e.into_inner());
    // If the note changed while it was being sent, it is still new here and goes again next time.
    s.sync.notes.insert(id.into(), Synced { file, version, changed: note.changed });
    s.save_sync();
    outcome.sent += 1;
    Ok(())
}

fn fetch(store: &Arc<Mutex<Store>>, cloud: &mut dyn Cloud, r: &Remote, outcome: &mut Outcome) -> Result<()> {
    let note = match cloud.read(&r.file) {
        Ok(note) if note.id == r.note => note,
        // A file that is not a note is left alone.
        Ok(_) => return Ok(()),
        Err(e) if e.code == "broken" || e.code == "gone" => return Ok(()),
        Err(e) => return Err(e),
    };
    let mut s = store.lock().unwrap_or_else(|e| e.into_inner());
    // Written to while it was fetched: that is a conflict for the next sync.
    if s.notes.contains_key(&r.note) && s.is_dirty(&r.note) && s.sync.notes.contains_key(&r.note) {
        return Ok(());
    }
    s.sync.notes.insert(note.id.clone(), Synced { file: r.file.clone(), version: r.version.clone(), changed: note.changed });
    s.notes.insert(note.id.clone(), note);
    s.save_sync();
    outcome.fetched += 1;
    Ok(())
}

/// The note changed here and in Google Drive.
fn both(store: &Arc<Mutex<Store>>, cloud: &mut dyn Cloud, folder: &str, r: &Remote, outcome: &mut Outcome) -> Result<()> {
    let theirs = match cloud.read(&r.file) {
        Ok(note) if note.id == r.note => note,
        Ok(_) | Err(crate::fail::Fail { code: "broken", .. }) => {
            // Their file is no note: this one takes its place.
            return send(store, cloud, folder, &r.note, Some(&r.file), outcome);
        }
        Err(e) => return Err(e),
    };
    let copy = {
        let mut s = store.lock().unwrap_or_else(|e| e.into_inner());
        let Some(mine) = s.notes.get(&r.note).cloned() else { return Ok(()) };
        if mine.same(&theirs) {
            // Both made the same change.
            s.sync.notes.insert(mine.id.clone(), Synced { file: r.file.clone(), version: r.version.clone(), changed: mine.changed });
            s.save_sync();
            return Ok(());
        }
        let (keep, other) = if theirs.changed > mine.changed { (theirs.clone(), mine) } else { (mine, theirs.clone()) };
        let copy = Note { id: new_id(), copy_of: keep.id.clone(), pinned: false, ..other };
        if keep.changed == theirs.changed && keep.id == theirs.id && keep.same(&theirs) {
            s.sync.notes.insert(keep.id.clone(), Synced { file: r.file.clone(), version: r.version.clone(), changed: keep.changed });
        } else {
            // Ours is newer: it goes over their file below.
            s.sync.notes.insert(keep.id.clone(), Synced { file: r.file.clone(), version: r.version.clone(), changed: 0 });
        }
        s.notes.insert(keep.id.clone(), keep);
        s.notes.insert(copy.id.clone(), copy.clone());
        s.save_notes();
        s.save_sync();
        copy
    };
    outcome.copies += 1;
    let dirty = store.lock().unwrap_or_else(|e| e.into_inner()).is_dirty(&r.note);
    if dirty {
        send(store, cloud, folder, &r.note, Some(&r.file), outcome)?;
    }
    send(store, cloud, folder, &copy.id, None, outcome)
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::fail::Fail;

    /// Google Drive in memory, shared by several devices.
    #[derive(Default)]
    struct Fake {
        files: BTreeMap<String, (Note, u64, bool)>,
        next: u64,
        calls: usize,
    }

    #[derive(Clone)]
    struct Device(Arc<Mutex<Fake>>);

    impl Cloud for Device {
        fn folder(&mut self, _known: &str) -> Result<String> {
            Ok("folder".into())
        }
        fn notes(&mut self, _folder: &str) -> Result<Vec<Remote>> {
            let f = self.0.lock().unwrap();
            Ok(f.files.iter().filter(|(_, (_, _, trashed))| !trashed).map(|(file, (n, v, _))| Remote { file: file.clone(), note: n.id.clone(), version: v.to_string(), changed: n.changed }).collect())
        }
        fn read(&mut self, file: &str) -> Result<Note> {
            self.0.lock().unwrap().files.get(file).map(|f| f.0.clone()).ok_or(Fail::new("gone", ""))
        }
        fn write(&mut self, _folder: &str, file: Option<&str>, note: &Note) -> Result<(String, String)> {
            let mut f = self.0.lock().unwrap();
            f.calls += 1;
            f.next += 1;
            let id = file.map(String::from).unwrap_or_else(|| format!("file{}", f.next));
            let version = f.files.get(&id).map_or(1, |x| x.1 + 1);
            f.files.insert(id.clone(), (note.clone(), version, false));
            Ok((id, version.to_string()))
        }
        fn trash(&mut self, file: &str) -> Result<()> {
            if let Some(f) = self.0.lock().unwrap().files.get_mut(file) {
                f.2 = true;
            }
            Ok(())
        }
    }

    fn device(name: &str) -> Arc<Mutex<Store>> {
        let dir = std::env::temp_dir().join(format!("ingun-sync-{name}-{}-{}", std::process::id(), crate::notes::now()));
        Arc::new(Mutex::new(Store::open(&dir)))
    }

    fn write(store: &Arc<Mutex<Store>>, id: &str, body: &str) {
        let mut s = store.lock().unwrap();
        let old = s.notes.get(id).cloned().unwrap_or(Note { id: id.into(), ..Note::default() });
        s.put(Note { body: body.into(), ..old });
        std::thread::sleep(std::time::Duration::from_millis(3));
    }

    fn bodies(store: &Arc<Mutex<Store>>) -> Vec<String> {
        let mut all: Vec<String> = store.lock().unwrap().notes.values().map(|n| n.body.clone()).collect();
        all.sort();
        all
    }

    #[test]
    fn notes_travel_both_ways() {
        let drive = Device(Arc::default());
        let (a, b) = (device("a"), device("b"));
        write(&a, "note-one-1", "นม");
        assert_eq!(run(&a, &mut drive.clone()).unwrap().sent, 1);
        assert_eq!(run(&b, &mut drive.clone()).unwrap().fetched, 1);
        assert_eq!(bodies(&b), ["นม"]);
        // Nothing new: nothing is sent.
        let calls = drive.0.lock().unwrap().calls;
        run(&a, &mut drive.clone()).unwrap();
        run(&b, &mut drive.clone()).unwrap();
        assert_eq!(drive.0.lock().unwrap().calls, calls);
        write(&b, "note-one-1", "นม ไข่");
        run(&b, &mut drive.clone()).unwrap();
        assert_eq!(run(&a, &mut drive.clone()).unwrap().fetched, 1);
        assert_eq!(bodies(&a), ["นม ไข่"]);
    }

    #[test]
    fn two_changes_at_once_keep_both() {
        let drive = Device(Arc::default());
        let (a, b) = (device("c"), device("d"));
        write(&a, "note-two-22", "เดิม");
        run(&a, &mut drive.clone()).unwrap();
        run(&b, &mut drive.clone()).unwrap();
        write(&a, "note-two-22", "จาก A");
        write(&b, "note-two-22", "จาก B");
        run(&a, &mut drive.clone()).unwrap();
        let outcome = run(&b, &mut drive.clone()).unwrap();
        assert_eq!(outcome.copies, 1);
        run(&a, &mut drive.clone()).unwrap();
        assert_eq!(bodies(&a), ["จาก A", "จาก B"]);
        assert_eq!(bodies(&b), ["จาก A", "จาก B"]);
        // The newer one, from B, keeps the note; A's text is the copy.
        let s = a.lock().unwrap();
        assert_eq!(s.notes["note-two-22"].body, "จาก B");
        assert!(s.notes.values().any(|n| n.copy_of == "note-two-22" && n.body == "จาก A"));
    }

    #[test]
    fn deleting_for_good_reaches_other_devices() {
        let drive = Device(Arc::default());
        let (a, b) = (device("e"), device("f"));
        write(&a, "note-three3", "ลบ");
        write(&a, "note-four44", "เก็บ");
        run(&a, &mut drive.clone()).unwrap();
        run(&b, &mut drive.clone()).unwrap();
        a.lock().unwrap().remove("note-three3");
        run(&a, &mut drive.clone()).unwrap();
        assert!(drive.0.lock().unwrap().files.values().any(|f| f.0.id == "note-three3" && f.2), "in the trash of Google Drive");
        assert_eq!(run(&b, &mut drive.clone()).unwrap().removed, 1);
        assert_eq!(bodies(&b), ["เก็บ"]);
    }

    #[test]
    fn a_change_wins_over_a_delete() {
        let drive = Device(Arc::default());
        let (a, b) = (device("g"), device("h"));
        write(&a, "note-five55", "เดิม");
        run(&a, &mut drive.clone()).unwrap();
        run(&b, &mut drive.clone()).unwrap();
        a.lock().unwrap().remove("note-five55");
        run(&a, &mut drive.clone()).unwrap();
        write(&b, "note-five55", "ยังใช้อยู่");
        run(&b, &mut drive.clone()).unwrap();
        run(&a, &mut drive.clone()).unwrap();
        assert_eq!(bodies(&a), ["ยังใช้อยู่"]);
    }

    #[test]
    fn a_note_made_twice_at_once_keeps_one_file() {
        let drive = Device(Arc::default());
        let a = device("i");
        write(&a, "note-six666", "หนึ่ง");
        run(&a, &mut drive.clone()).unwrap();
        // Another device sent the same note again without knowing the first file.
        let twin = drive.0.lock().unwrap().files.values().next().unwrap().0.clone();
        drive.clone().write("folder", None, &twin).unwrap();
        run(&a, &mut drive.clone()).unwrap();
        assert_eq!(drive.0.lock().unwrap().files.values().filter(|f| !f.2).count(), 1);
        assert_eq!(bodies(&a), ["หนึ่ง"]);
    }
}
