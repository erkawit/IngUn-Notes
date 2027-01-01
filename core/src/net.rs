//! Requests to the IngUn account, to Google and to GitHub. Nothing else is ever asked.

use crate::fail::{Fail, Result};
use serde_json::Value;
use std::time::Duration;
use ureq::{
    Agent, Proxy,
    http::Request,
    tls::{RootCerts, TlsConfig},
};

/// The largest answer that is read: a note is far smaller.
const MOST: u64 = 16 * 1024 * 1024;

pub fn agent() -> Agent {
    let roots = if cfg!(target_os = "android") { RootCerts::WebPki } else { RootCerts::PlatformVerifier };
    Agent::config_builder()
        .http_status_as_error(false)
        .max_redirects(4)
        .proxy(Proxy::try_from_env())
        .timeout_connect(Some(Duration::from_secs(15)))
        .timeout_global(Some(Duration::from_secs(90)))
        .user_agent(concat!("IngUn-Notes/", env!("CARGO_PKG_VERSION")))
        .tls_config(TlsConfig::builder().root_certs(roots).build())
        .build()
        .new_agent()
}

pub struct Answer {
    pub status: u16,
    pub body: Vec<u8>,
}

impl Answer {
    pub fn json(&self) -> Value {
        serde_json::from_slice(&self.body).unwrap_or(Value::Null)
    }

    pub fn is_ok(&self) -> bool {
        (200..300).contains(&self.status)
    }
}

/// One request. `body` is the type and the bytes.
pub fn call(agent: &Agent, method: &str, url: &str, headers: &[(&str, &str)], body: Option<(&str, Vec<u8>)>) -> Result<Answer> {
    if !url.starts_with("https://") && !cfg!(feature = "testing") {
        return Err(Fail::new("refused", "only https"));
    }
    let mut request = Request::builder().method(method).uri(url);
    for (name, value) in headers {
        request = request.header(*name, *value);
    }
    let (kind, bytes) = body.unwrap_or(("", Vec::new()));
    if !kind.is_empty() {
        request = request.header("Content-Type", kind);
    }
    let request = request.body(bytes).map_err(|e| Fail::new("refused", e.to_string()))?;
    let answer = agent.run(request).map_err(|e| Fail::new("offline", e.to_string()))?;
    let status = answer.status().as_u16();
    let body = answer.into_body().with_config().limit(MOST).read_to_vec().map_err(|e| Fail::new("offline", e.to_string()))?;
    Ok(Answer { status, body })
}

pub fn json(value: &Value) -> Option<(&'static str, Vec<u8>)> {
    Some(("application/json", value.to_string().into_bytes()))
}

/// Encodes a form, as the token addresses of Google want it.
pub fn form(fields: &[(&str, &str)]) -> Option<(&'static str, Vec<u8>)> {
    let text = fields.iter().map(|(k, v)| format!("{}={}", escape(k), escape(v))).collect::<Vec<_>>().join("&");
    Some(("application/x-www-form-urlencoded", text.into_bytes()))
}

/// Everything but the letters, digits and - . _ ~ that addresses allow as they are.
const ESCAPED: &percent_encoding::AsciiSet = &percent_encoding::NON_ALPHANUMERIC.remove(b'-').remove(b'.').remove(b'_').remove(b'~');

pub fn escape(text: &str) -> String {
    percent_encoding::utf8_percent_encode(text, ESCAPED).to_string()
}

/// Base64 for addresses, without padding.
pub fn base64url(bytes: &[u8]) -> String {
    const ABC: &[u8; 64] = b"ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
    let mut out = String::with_capacity(bytes.len() * 4 / 3 + 3);
    for chunk in bytes.chunks(3) {
        let n = chunk.iter().enumerate().fold(0u32, |n, (i, b)| n | (u32::from(*b) << (16 - 8 * i)));
        for i in 0..=chunk.len() {
            out.push(ABC[(n >> (18 - 6 * i) & 63) as usize] as char);
        }
    }
    out
}

pub fn random(n: usize) -> Vec<u8> {
    let mut bytes = vec![0; n];
    getrandom::fill(&mut bytes).expect("the system gives random bytes");
    bytes
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn base64_for_addresses() {
        assert_eq!(base64url(b""), "");
        assert_eq!(base64url(b"f"), "Zg");
        assert_eq!(base64url(b"fo"), "Zm8");
        assert_eq!(base64url(b"foo"), "Zm9v");
        assert_eq!(base64url(&[0xfb, 0xff]), "-_8");
    }

    #[test]
    fn forms_escape_everything() {
        let (_, body) = form(&[("a b", "x&y=z"), ("ไทย", "1")]).unwrap();
        assert_eq!(String::from_utf8(body).unwrap(), "a%20b=x%26y%3Dz&%E0%B9%84%E0%B8%97%E0%B8%A2=1");
    }
}
