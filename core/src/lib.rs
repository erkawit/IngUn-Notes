//! IngUn Notes without a window: notes kept on the device, the IngUn account for settings, and Google Drive for the
//! notes themselves. The windows of each system only show what the core says and pass on what the user does.

pub mod account;
pub mod core;
pub mod drive;
pub mod fail;
pub mod net;
pub mod notes;
pub mod oauth;
pub mod sync;
pub mod update;
pub mod vault;

pub use crate::core::{Config, Core};
