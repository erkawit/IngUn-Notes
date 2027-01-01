//! Signing in to Google. The person signs in on Google's own page in their browser; the app never sees the password.
//! The browser then comes back to a door that the app opens on this device only (127.0.0.1), as Google asks of
//! programs on a computer: https://developers.google.com/identity/protocols/oauth2/native-app

use crate::{
    fail::{Fail, Result},
    net,
};
use sha2::{Digest, Sha256};
use std::{
    io::{Read, Write},
    net::{TcpListener, TcpStream},
    sync::{
        Arc,
        atomic::{AtomicBool, Ordering},
    },
    time::{Duration, Instant},
};

/// Only the files that IngUn Notes made itself. Google counts this as a non-sensitive permission.
pub const SCOPE: &str = "https://www.googleapis.com/auth/drive.file";

#[derive(Clone, Debug)]
pub struct Google {
    /// Under which IngUn Notes is registered with Google; empty in builds without it.
    pub id: String,
    /// Google gives one to programs on a computer too, and says that it is no secret there.
    pub secret: String,
    pub authorize: String,
    pub token: String,
    pub revoke: String,
    pub api: String,
    pub upload: String,
}

impl Default for Google {
    fn default() -> Self {
        let test = |name: &str, real: &str| if cfg!(feature = "testing") { std::env::var(name).unwrap_or_else(|_| real.into()) } else { real.into() };
        Self {
            id: test("INGUN_GOOGLE_ID", option_env!("GOOGLE_CLIENT_ID").unwrap_or_default()),
            secret: test("INGUN_GOOGLE_SECRET", option_env!("GOOGLE_CLIENT_SECRET").unwrap_or_default()),
            authorize: "https://accounts.google.com/o/oauth2/v2/auth".into(),
            token: test("INGUN_GOOGLE_TOKEN", "https://oauth2.googleapis.com/token"),
            revoke: test("INGUN_GOOGLE_REVOKE", "https://oauth2.googleapis.com/revoke"),
            api: test("INGUN_GOOGLE_API", "https://www.googleapis.com/drive/v3"),
            upload: test("INGUN_GOOGLE_UPLOAD", "https://www.googleapis.com/upload/drive/v3"),
        }
    }
}

impl Google {
    pub fn is_ready(&self) -> bool {
        !self.id.is_empty()
    }
}

/// A sign-in that waits for the browser.
pub struct Pending {
    door: TcpListener,
    state: String,
    verifier: String,
    back: String,
    pub url: String,
}

pub struct Tokens {
    pub access: String,
    pub refresh: String,
    /// Seconds.
    pub lasts: u64,
}

/// Opens the door and gives the address of Google's page. `hint` is the address of the Google account to suggest.
pub fn begin(google: &Google, hint: &str) -> Result<Pending> {
    if !google.is_ready() {
        return Err(Fail::new("missing", "this build has no Google client"));
    }
    let door = TcpListener::bind("127.0.0.1:0").map_err(|e| Fail::new("refused", e.to_string()))?;
    let port = door.local_addr().map_err(|e| Fail::new("refused", e.to_string()))?.port();
    let (state, verifier) = (net::base64url(&net::random(18)), net::base64url(&net::random(48)));
    let challenge = net::base64url(&Sha256::digest(verifier.as_bytes()));
    let back = format!("http://127.0.0.1:{port}");
    let mut ask = vec![
        ("client_id", google.id.as_str()),
        ("redirect_uri", back.as_str()),
        ("response_type", "code"),
        ("scope", SCOPE),
        ("state", state.as_str()),
        ("code_challenge", challenge.as_str()),
        ("code_challenge_method", "S256"),
        ("access_type", "offline"),
        ("prompt", "consent select_account"),
    ];
    if !hint.is_empty() {
        ask.push(("login_hint", hint));
    }
    let query = ask.iter().map(|(k, v)| format!("{k}={}", net::escape(v))).collect::<Vec<_>>().join("&");
    let url = format!("{}?{query}", google.authorize);
    Ok(Pending { door, state, verifier, back, url })
}

impl Pending {
    /// Waits until the browser comes back, the person gives up, or ten minutes pass. `page` is what the browser shows then.
    pub fn wait(&self, stop: &Arc<AtomicBool>, page: &str) -> Result<String> {
        self.door.set_nonblocking(true).map_err(|e| Fail::new("refused", e.to_string()))?;
        let until = Instant::now() + Duration::from_secs(600);
        while Instant::now() < until {
            if stop.load(Ordering::Relaxed) {
                return Err(Fail::new("cancelled", "the person gave up"));
            }
            match self.door.accept() {
                Ok((stream, _)) => {
                    if let Some(answer) = self.answer(stream, page) {
                        return answer;
                    }
                }
                Err(e) if e.kind() == std::io::ErrorKind::WouldBlock => std::thread::sleep(Duration::from_millis(150)),
                Err(e) => return Err(Fail::new("refused", e.to_string())),
            }
        }
        Err(Fail::new("cancelled", "nobody came back"))
    }

    /// None if this was not the answer to our question: anything on this device can knock here.
    fn answer(&self, mut stream: TcpStream, page: &str) -> Option<Result<String>> {
        let _ = stream.set_nonblocking(false);
        let _ = stream.set_read_timeout(Some(Duration::from_secs(5)));
        let mut head = Vec::new();
        let mut buffer = [0; 2048];
        while !head.windows(4).any(|w| w == b"\r\n\r\n") && head.len() < 16 * 1024 {
            match stream.read(&mut buffer) {
                Ok(0) | Err(_) => break,
                Ok(n) => head.extend_from_slice(&buffer[..n]),
            }
        }
        let head = String::from_utf8_lossy(&head);
        let target = head.lines().next().and_then(|l| l.strip_prefix("GET ")).and_then(|l| l.split(' ').next()).unwrap_or_default();
        let query = target.strip_prefix("/?").unwrap_or_default();
        let field = |name: &str| {
            query.split('&').find_map(|p| p.strip_prefix(name).and_then(|v| v.strip_prefix('='))).map(|v| percent_encoding::percent_decode_str(&v.replace('+', " ")).decode_utf8_lossy().into_owned())
        };
        let ours = field("state").is_some_and(|s| s == self.state);
        let escaped: String = page
            .chars()
            .map(|c| match c {
                '<' => "&lt;".into(),
                '>' => "&gt;".into(),
                '&' => "&amp;".into(),
                '"' => "&quot;".into(),
                c => c.to_string(),
            })
            .collect();
        let body = if ours {
            format!(
                "<!doctype html><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width\"><title>IngUn Notes</title><p style=\"font:18px system-ui,sans-serif;text-align:center;margin-top:30vh\">{escaped}</p>"
            )
        } else {
            String::new()
        };
        let status = if ours { "200 OK" } else { "404 Not Found" };
        let _ = write!(
            stream,
            "HTTP/1.1 {status}\r\nContent-Type: text/html; charset=utf-8\r\nContent-Length: {}\r\nCache-Control: no-store\r\nReferrer-Policy: no-referrer\r\nConnection: close\r\n\r\n{body}",
            body.len()
        );
        let _ = stream.flush();
        if !ours {
            return None;
        }
        Some(match (field("code"), field("error")) {
            (Some(code), _) if !code.is_empty() => Ok(code),
            (_, Some(e)) if e == "access_denied" => Err(Fail::new("cancelled", "the person said no")),
            (_, e) => Err(Fail::new("refused", format!("Google said {}", e.unwrap_or_default()))),
        })
    }

    /// Trades what the browser brought for the keys.
    pub fn finish(&self, google: &Google, code: &str) -> Result<Tokens> {
        let j = post(google, &[("grant_type", "authorization_code"), ("code", code), ("redirect_uri", &self.back), ("code_verifier", &self.verifier)])?;
        let refresh = j["refresh_token"].as_str().unwrap_or_default().to_owned();
        if refresh.is_empty() {
            return Err(Fail::new("refused", "Google gave no lasting key"));
        }
        Ok(Tokens { access: j["access_token"].as_str().unwrap_or_default().into(), refresh, lasts: j["expires_in"].as_u64().unwrap_or(3600) })
    }
}

/// A new short key from the lasting one.
pub fn renew(google: &Google, refresh: &str) -> Result<Tokens> {
    let j = post(google, &[("grant_type", "refresh_token"), ("refresh_token", refresh)])?;
    // Google may hand out a new lasting key; the old one still works then.
    let refresh = j["refresh_token"].as_str().filter(|r| !r.is_empty()).unwrap_or(refresh).to_owned();
    Ok(Tokens { access: j["access_token"].as_str().unwrap_or_default().into(), refresh, lasts: j["expires_in"].as_u64().unwrap_or(3600) })
}

/// Takes the permission back, so that the key is useless even if someone copied it.
pub fn revoke(google: &Google, token: &str) {
    if let Err(e) = net::call(&net::agent(), "POST", &google.revoke, &[], net::form(&[("token", token)])) {
        eprintln!("Google could not be told: {e}");
    }
}

fn post(google: &Google, fields: &[(&str, &str)]) -> Result<serde_json::Value> {
    let mut all = fields.to_vec();
    all.push(("client_id", &google.id));
    if !google.secret.is_empty() {
        all.push(("client_secret", &google.secret));
    }
    let answer = net::call(&net::agent(), "POST", &google.token, &[], net::form(&all))?;
    let j = answer.json();
    if answer.is_ok() && j["access_token"].is_string() {
        return Ok(j);
    }
    // Never the text itself: it may repeat what was sent.
    let error = j["error"].as_str().unwrap_or_default();
    Err(match (answer.status, error) {
        (_, "invalid_grant") => Fail::new("expired", "Google no longer takes the key"),
        (429 | 500.., _) => Fail::new("busy", format!("HTTP {}", answer.status)),
        _ => Fail::new("refused", format!("HTTP {} {error}", answer.status)),
    })
}

#[cfg(test)]
mod tests {
    use super::*;

    fn google() -> Google {
        Google { id: "id.apps.googleusercontent.com".into(), ..Google::default() }
    }

    #[test]
    fn the_address_asks_only_for_own_files() {
        let pending = begin(&google(), "a@example.com").unwrap();
        assert!(pending.url.starts_with("https://accounts.google.com/o/oauth2/v2/auth?client_id=id.apps"));
        assert!(pending.url.contains("scope=https%3A%2F%2Fwww.googleapis.com%2Fauth%2Fdrive.file&"));
        assert!(pending.url.contains("code_challenge_method=S256") && pending.url.contains("login_hint=a%40example.com"));
        assert!(begin(&Google::default(), "").is_err_and(|e| e.code == "missing") || option_env!("GOOGLE_CLIENT_ID").is_some());
    }

    #[test]
    fn only_the_answer_to_our_question_counts() {
        let pending = begin(&google(), "").unwrap();
        let port = pending.door.local_addr().unwrap().port();
        let state = pending.state.clone();
        let knock = move |path: String| {
            std::thread::spawn(move || {
                let mut s = TcpStream::connect(("127.0.0.1", port)).unwrap();
                write!(s, "GET {path} HTTP/1.1\r\nHost: x\r\n\r\n").unwrap();
                let mut answer = String::new();
                let _ = s.read_to_string(&mut answer);
                answer
            })
        };
        let stranger = knock("/?code=evil&state=wrong".into());
        let ours = knock(format!("/?state={state}&code=4%2F0Ab&scope=x"));
        let code = pending.wait(&Arc::new(AtomicBool::new(false)), "กลับไปที่ IngUn Notes <ได้เลย>").unwrap();
        assert_eq!(code, "4/0Ab");
        // A stranger who knocked after the answer was never let in; closing the door tells them.
        drop(pending);
        let stranger = stranger.join().unwrap();
        assert!(stranger.is_empty() || stranger.starts_with("HTTP/1.1 404"), "{stranger}");
        let page = ours.join().unwrap();
        assert!(page.starts_with("HTTP/1.1 200") && page.contains("&lt;ได้เลย&gt;"));
    }

    #[test]
    fn saying_no_is_a_cancel() {
        let pending = begin(&google(), "").unwrap();
        let port = pending.door.local_addr().unwrap().port();
        let state = pending.state.clone();
        std::thread::spawn(move || {
            let mut s = TcpStream::connect(("127.0.0.1", port)).unwrap();
            write!(s, "GET /?error=access_denied&state={state} HTTP/1.1\r\n\r\n").unwrap();
            let _ = s.read_to_string(&mut String::new());
        });
        assert_eq!(pending.wait(&Arc::new(AtomicBool::new(false)), "").unwrap_err().code, "cancelled");
    }
}
