//! Looks whether a newer version was published on GitHub. It only tells the person; they download it themselves.

use crate::net;
use serde_json::Value;

pub const VERSION: &str = env!("CARGO_PKG_VERSION");
pub const REPOSITORY: &str = "https://github.com/erkawit/IngUn-Notes";

pub fn page() -> String {
    format!("{REPOSITORY}/releases/latest")
}

/// Whether version a is newer than b, as in 0.10.0 > 0.9.2.
pub fn newer(a: &str, b: &str) -> bool {
    let parts = |v: &str| -> Vec<u64> { v.trim_start_matches('v').split(['.', '-']).take(3).map(|p| p.parse().unwrap_or(0)).collect() };
    parts(a) > parts(b)
}

/// The newest version and what is new in it, if it is newer than this one.
pub fn check() -> Option<Value> {
    let url = if cfg!(feature = "testing") { std::env::var("INGUN_UPDATES").ok()? } else { format!("{REPOSITORY}/releases/latest/download/update.json") };
    let answer = net::call(&net::agent(), "GET", &url, &[], None).ok().filter(net::Answer::is_ok)?;
    let j = answer.json();
    let version = j["version"].as_str()?;
    newer(version, VERSION).then_some(j)
}

#[cfg(test)]
mod tests {
    #[test]
    fn versions_compare_as_numbers() {
        assert!(super::newer("0.10.0", "0.9.2"));
        assert!(super::newer("v1.0.0", "0.9.9"));
        assert!(!super::newer("0.1.0", "0.1.0"));
        assert!(!super::newer("rubbish", "0.1.0"));
    }
}
