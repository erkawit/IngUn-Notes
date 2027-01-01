//! The IngUn account: one account for every IngUn app, kept on the company's Supabase project. IngUn Notes keeps only
//! its settings there, such as the theme and the language. Notes never go there.

use crate::{
    fail::{Fail, Result},
    net,
};
use serde_json::{Value, json};
use std::time::{Duration, Instant};

/// The same server as IngUn Desk, see server/account.sql in its repository.
pub const URL: &str = "https://jyqzeqbldhkpquamxilg.supabase.co";
/// Meant to be public: the server lets it do only what the account's owner may do.
pub const KEY: &str = "sb_publishable_mhwahpWUvKDYvfcFXMjRnQ_7LAoDBcB";
/// The name under which this app keeps its things in the account.
pub const APP: &str = "notes";

pub struct Account {
    url: String,
    pub email: String,
    refresh: String,
    access: String,
    until: Instant,
    agent: ureq::Agent,
}

fn server() -> String {
    if cfg!(feature = "testing") { std::env::var("INGUN_ACCOUNT").unwrap_or_else(|_| URL.into()) } else { URL.into() }
}

fn post(agent: &ureq::Agent, url: &str, path: &str, body: &Value, token: Option<&str>) -> Result<Value> {
    let auth = token.map(|t| format!("Bearer {t}"));
    let mut headers = vec![("apikey", KEY)];
    if let Some(auth) = &auth {
        headers.push(("Authorization", auth));
    }
    let answer = net::call(agent, "POST", &format!("{url}/{path}"), &headers, net::json(body))?;
    let j = answer.json();
    if answer.is_ok() {
        return Ok(j);
    }
    let code = j["error_code"].as_str().or_else(|| j["code"].as_str()).unwrap_or_default();
    Err(Fail::new(
        match code {
            "invalid_credentials" => "wrong",
            "user_already_exists" | "email_exists" => "exists",
            "email_not_confirmed" => "confirm",
            "weak_password" => "weak",
            "email_address_invalid" | "validation_failed" => "email",
            "refresh_token_not_found" | "refresh_token_already_used" | "session_not_found" => "expired",
            _ if answer.status == 429 || answer.status >= 500 => "busy",
            _ => "refused",
        },
        format!("HTTP {} {code}", answer.status),
    ))
}

impl Account {
    fn take(url: String, agent: ureq::Agent, j: &Value, email: &str) -> Result<Self> {
        let access = j["access_token"].as_str().unwrap_or_default();
        let refresh = j["refresh_token"].as_str().unwrap_or_default();
        if access.is_empty() || refresh.is_empty() {
            // The server wants the address confirmed first.
            return Err(Fail::new("confirm", "no keys"));
        }
        let email = j["user"]["email"].as_str().unwrap_or(email).to_owned();
        let lasts = j["expires_in"].as_u64().unwrap_or(3600).saturating_sub(60);
        Ok(Self { url, email, refresh: refresh.into(), access: access.into(), until: Instant::now() + Duration::from_secs(lasts), agent })
    }

    pub fn sign_in(email: &str, password: &str) -> Result<Self> {
        let (url, agent) = (server(), net::agent());
        let j = post(&agent, &url, "auth/v1/token?grant_type=password", &json!({"email": email.trim(), "password": password}), None)?;
        Self::take(url, agent, &j, email)
    }

    /// The server makes the account at once, see server/functions/signup in IngUn Desk.
    pub fn sign_up(email: &str, password: &str) -> Result<Self> {
        let (url, agent) = (server(), net::agent());
        post(&agent, &url, "functions/v1/signup", &json!({"email": email.trim(), "password": password}), None)?;
        Self::sign_in(email, password)
    }

    /// Comes back with the key that was kept.
    pub fn resume(email: &str, refresh: &str) -> Self {
        Self { url: server(), email: email.into(), refresh: refresh.into(), access: String::new(), until: Instant::now(), agent: net::agent() }
    }

    /// The lasting key. The server gives a new one each time and the old one is then used up, so it must be kept.
    pub fn refresh(&self) -> &str {
        &self.refresh
    }

    fn token(&mut self) -> Result<String> {
        if self.access.is_empty() || Instant::now() >= self.until {
            let j = post(&self.agent, &self.url, "auth/v1/token?grant_type=refresh_token", &json!({"refresh_token": self.refresh}), None)?;
            let fresh = Self::take(self.url.clone(), self.agent.clone(), &j, &self.email)?;
            (self.access, self.refresh, self.until) = (fresh.access, fresh.refresh, fresh.until);
        }
        Ok(self.access.clone())
    }

    /// Sends what changed here and gets all that this app keeps in the account.
    pub fn sync(&mut self, items: &[Value]) -> Result<Vec<Value>> {
        let token = self.token()?;
        let j = post(&self.agent, &self.url, "rest/v1/rpc/sync", &json!({"p_app": APP, "p_items": items}), Some(&token))?;
        Ok(j.as_array().cloned().unwrap_or_default())
    }

    pub fn sign_out(&mut self) {
        if let Ok(token) = self.token() {
            let _ = post(&self.agent, &self.url, "auth/v1/logout?scope=local", &json!({}), Some(&token));
        }
    }
}
