//! The folder "IngUn Notes" in the person's own Google Drive. Each note is one file there, named after the note.
//! With the permission that IngUn Notes asks for, it can see and change only the files that it made itself.

use crate::{
    fail::{Fail, Result},
    net,
    notes::{Note, is_id},
    oauth::{self, Google},
};
use serde_json::{Value, json};
use std::time::{Duration, Instant};

pub const FOLDER_NAME: &str = "IngUn Notes";
const FOLDER: &str = "application/vnd.google-apps.folder";

/// A note's file as the list of the folder shows it.
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct Remote {
    pub file: String,
    pub note: String,
    pub version: String,
    pub changed: u64,
}

pub struct Drive {
    pub google: Google,
    refresh: String,
    access: String,
    until: Instant,
    agent: ureq::Agent,
}

impl Drive {
    pub fn new(google: Google, refresh: String) -> Self {
        Self { google, refresh, access: String::new(), until: Instant::now(), agent: net::agent() }
    }

    /// The lasting key, which may have been replaced.
    pub fn refresh(&self) -> &str {
        &self.refresh
    }

    fn token(&mut self) -> Result<String> {
        if self.access.is_empty() || Instant::now() >= self.until {
            let tokens = oauth::renew(&self.google, &self.refresh)?;
            self.access = tokens.access;
            self.refresh = tokens.refresh;
            self.until = Instant::now() + Duration::from_secs(tokens.lasts.saturating_sub(120).max(30));
        }
        Ok(self.access.clone())
    }

    fn call(&mut self, method: &str, url: &str, body: Option<(&str, Vec<u8>)>) -> Result<net::Answer> {
        let token = self.token()?;
        let auth = format!("Bearer {token}");
        let answer = net::call(&self.agent, method, url, &[("Authorization", &auth)], body)?;
        match answer.status {
            200..=299 => Ok(answer),
            401 => {
                self.access.clear();
                Err(Fail::new("busy", "the short key ran out"))
            }
            403 if String::from_utf8_lossy(&answer.body).contains("storageQuotaExceeded") => Err(Fail::new("full", "Google Drive is full")),
            403 | 429 | 500.. => Err(Fail::new("busy", format!("HTTP {}", answer.status))),
            404 => Err(Fail::new("gone", "no such file")),
            s => Err(Fail::new("refused", format!("HTTP {s}"))),
        }
    }

    /// The address of the Google account, to show the person which one is connected.
    pub fn who(&mut self) -> Result<String> {
        let url = format!("{}/about?fields=user(emailAddress)", self.google.api);
        Ok(self.call("GET", &url, None)?.json()["user"]["emailAddress"].as_str().unwrap_or_default().to_owned())
    }

    fn list(&mut self, q: &str, fields: &str) -> Result<Vec<Value>> {
        let mut all = Vec::new();
        let mut page = String::new();
        loop {
            let mut url = format!("{}/files?spaces=drive&pageSize=1000&orderBy=createdTime&q={}&fields={}", self.google.api, net::escape(q), net::escape(&format!("nextPageToken,files({fields})")));
            if !page.is_empty() {
                url += &format!("&pageToken={}", net::escape(&page));
            }
            let j = self.call("GET", &url, None)?.json();
            all.extend(j["files"].as_array().cloned().unwrap_or_default());
            match j["nextPageToken"].as_str() {
                Some(next) if !next.is_empty() => page = next.into(),
                _ => return Ok(all),
            }
        }
    }

    /// Finds the folder, or makes it. `known` is the one found last time.
    pub fn folder(&mut self, known: &str) -> Result<String> {
        if !known.is_empty() {
            let url = format!("{}/files/{}?fields=id,trashed", self.google.api, net::escape(known));
            match self.call("GET", &url, None) {
                Ok(a) if a.json()["trashed"] == json!(false) => return Ok(known.into()),
                Ok(_) => {}
                Err(e) if e.code == "gone" => {}
                Err(e) => return Err(e),
            }
        }
        let q = format!("mimeType = '{FOLDER}' and appProperties has {{ key = 'ingun' and value = 'notes' }} and trashed = false");
        if let Some(id) = self.list(&q, "id")?.first().and_then(|f| f["id"].as_str()) {
            return Ok(id.into());
        }
        let meta = json!({"name": FOLDER_NAME, "mimeType": FOLDER, "appProperties": {"ingun": "notes"}});
        let made = self.call("POST", &format!("{}/files?fields=id", self.google.api), net::json(&meta))?.json();
        made["id"].as_str().map(String::from).ok_or_else(|| Fail::new("refused", "Google gave the folder no id"))
    }

    /// The notes in the folder, without their contents.
    pub fn notes(&mut self, folder: &str) -> Result<Vec<Remote>> {
        let q = format!("'{}' in parents and trashed = false", folder.replace(['\'', '\\'], ""));
        let files = self.list(&q, "id,name,version,appProperties")?;
        Ok(files
            .iter()
            .filter_map(|f| {
                let note = f["appProperties"]["note"].as_str().map(String::from).or_else(|| f["name"].as_str()?.strip_suffix(".json").map(String::from))?;
                is_id(&note).then(|| Remote {
                    file: f["id"].as_str().unwrap_or_default().into(),
                    note,
                    version: f["version"].as_str().map(String::from).unwrap_or_else(|| f["version"].to_string()),
                    changed: f["appProperties"]["changed"].as_str().and_then(|c| c.parse().ok()).unwrap_or(0),
                })
            })
            .filter(|r| !r.file.is_empty())
            .collect())
    }

    pub fn read(&mut self, file: &str) -> Result<Note> {
        let url = format!("{}/files/{}?alt=media", self.google.api, net::escape(file));
        let answer = self.call("GET", &url, None)?;
        serde_json::from_slice::<Note>(&answer.body).ok().and_then(Note::tidy).ok_or_else(|| Fail::new("broken", "the file is not a note"))
    }

    /// Writes a note into a new file, or over `file`. Returns the file and its version.
    pub fn write(&mut self, folder: &str, file: Option<&str>, note: &Note) -> Result<(String, String)> {
        let mut meta = json!({"name": format!("{}.json", note.id), "mimeType": "application/json", "appProperties": {"ingun": "note", "note": note.id, "changed": note.changed.to_string()}});
        let (method, url) = match file {
            Some(file) => ("PATCH", format!("{}/files/{}?uploadType=multipart&fields=id,version", self.google.upload, net::escape(file))),
            None => {
                meta["parents"] = json!([folder]);
                ("POST", format!("{}/files?uploadType=multipart&fields=id,version", self.google.upload))
            }
        };
        let boundary = format!("ingun-{}", net::base64url(&net::random(12)));
        let contents = serde_json::to_string_pretty(note).map_err(|e| Fail::new("broken", e.to_string()))?;
        let body = format!("--{boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n{meta}\r\n--{boundary}\r\nContent-Type: application/json\r\n\r\n{contents}\r\n--{boundary}--\r\n");
        let kind = format!("multipart/related; boundary={boundary}");
        let j = self.call(method, &url, Some((kind.as_str(), body.into_bytes())))?.json();
        let id = j["id"].as_str().unwrap_or_default().to_owned();
        let version = j["version"].as_str().map(String::from).unwrap_or_else(|| j["version"].to_string());
        if id.is_empty() {
            return Err(Fail::new("refused", "Google gave the file no id"));
        }
        Ok((id, version))
    }

    /// Puts a file into the trash of Google Drive, where the person can still take it back for 30 days.
    pub fn trash(&mut self, file: &str) -> Result<()> {
        let url = format!("{}/files/{}?fields=id", self.google.api, net::escape(file));
        match self.call("PATCH", &url, net::json(&json!({"trashed": true}))) {
            Ok(_) => Ok(()),
            Err(e) if e.code == "gone" => Ok(()),
            Err(e) => Err(e),
        }
    }
}
