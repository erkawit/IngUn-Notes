//! What went wrong, as a code that the interface turns into words.

use std::fmt;

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Fail {
    /// offline, busy, expired, wrong, exists, weak, email, cancelled, missing, refused, broken, full
    pub code: &'static str,
    /// For the log only. It never holds a password or a key.
    pub detail: String,
}

pub type Result<T> = std::result::Result<T, Fail>;

impl Fail {
    pub fn new(code: &'static str, detail: impl Into<String>) -> Self {
        Self { code, detail: detail.into() }
    }

    /// Whether trying again later may help.
    pub fn passes(&self) -> bool {
        matches!(self.code, "offline" | "busy")
    }
}

impl fmt::Display for Fail {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        write!(f, "{}: {}", self.code, self.detail)
    }
}
