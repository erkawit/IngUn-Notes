//! Where the keys to the IngUn account and to Google Drive are kept. On a computer that is the store of the system
//! (Credential Manager on Windows, the Keychain on a Mac, the Secret Service on Linux). Android keeps them in the
//! app's own folder, which no other app can read and which is never backed up.

use std::path::{Path, PathBuf};

const SERVICE: &str = "IngUn Notes";

pub struct Vault {
    dir: PathBuf,
    system: bool,
}

impl Vault {
    pub fn new(dir: &Path) -> Self {
        // Tests and Android use files.
        let system = cfg!(not(target_os = "android")) && std::env::var_os("INGUN_VAULT_FILES").is_none();
        Self { dir: dir.into(), system }
    }

    fn file(&self, name: &str) -> PathBuf {
        self.dir.join(format!("key-{name}"))
    }

    pub fn get(&self, name: &str) -> Option<String> {
        #[cfg(not(target_os = "android"))]
        if self.system
            && let Ok(secret) = keyring::Entry::new(SERVICE, name).and_then(|e| e.get_password())
        {
            return Some(secret);
        }
        std::fs::read_to_string(self.file(name)).ok().filter(|s| !s.is_empty())
    }

    pub fn set(&self, name: &str, secret: &str) {
        #[cfg(not(target_os = "android"))]
        if self.system {
            match keyring::Entry::new(SERVICE, name).and_then(|e| e.set_password(secret)) {
                Ok(()) => {
                    let _ = std::fs::remove_file(self.file(name));
                    return;
                }
                // For example a Linux desktop without a keyring. The file can only be read by this user.
                Err(e) => eprintln!("the system keeps no keys ({e}), so the key goes into the app's folder"),
            }
        }
        let mut options = std::fs::OpenOptions::new();
        options.write(true).create(true).truncate(true);
        #[cfg(unix)]
        std::os::unix::fs::OpenOptionsExt::mode(&mut options, 0o600);
        if let Err(e) = options.open(self.file(name)).and_then(|mut f| std::io::Write::write_all(&mut f, secret.as_bytes())) {
            eprintln!("the key could not be kept: {e}");
        }
    }

    pub fn remove(&self, name: &str) {
        #[cfg(not(target_os = "android"))]
        if self.system {
            let _ = keyring::Entry::new(SERVICE, name).and_then(|e| e.delete_credential());
        }
        let _ = std::fs::remove_file(self.file(name));
    }
}
