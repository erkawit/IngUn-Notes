//! What differs between the systems.

#[cfg(unix)]
use std::process::Command;

#[cfg(windows)]
pub fn open(target: &str) {
    use std::os::windows::ffi::OsStrExt;
    use windows_sys::Win32::UI::{Shell::ShellExecuteW, WindowsAndMessaging::SW_SHOWNORMAL};
    let wide = |t: &str| std::ffi::OsStr::new(t).encode_wide().chain([0]).collect::<Vec<u16>>();
    let (verb, target) = (wide("open"), wide(target));
    unsafe {
        ShellExecuteW(std::ptr::null_mut(), verb.as_ptr(), target.as_ptr(), std::ptr::null(), std::ptr::null(), SW_SHOWNORMAL);
    }
}

#[cfg(target_os = "macos")]
pub fn open(target: &str) {
    let _ = Command::new("/usr/bin/open").arg("--").arg(target).spawn();
}

#[cfg(target_os = "linux")]
pub fn open(target: &str) {
    // Waiting keeps ended processes from piling up.
    if let Ok(mut child) = Command::new("xdg-open").arg(target).spawn() {
        std::thread::spawn(move || child.wait());
    }
}

/// A message before there is a window to show it in.
pub fn alert(title: &str, text: &str) {
    eprintln!("{title}: {text}");
    #[cfg(windows)]
    {
        use windows_sys::Win32::UI::WindowsAndMessaging::{MB_ICONERROR, MessageBoxW};
        let wide = |t: &str| t.encode_utf16().chain([0]).collect::<Vec<u16>>();
        unsafe {
            MessageBoxW(std::ptr::null_mut(), wide(text).as_ptr(), wide(title).as_ptr(), MB_ICONERROR);
        }
    }
}

/// Whether the user's language is Thai.
pub fn is_thai() -> bool {
    #[cfg(windows)]
    {
        unsafe extern "system" {
            fn GetUserDefaultUILanguage() -> u16;
        }
        // The lower ten bits are the language, and 0x1e is Thai.
        unsafe { GetUserDefaultUILanguage() & 0x3ff == 0x1e }
    }
    #[cfg(target_os = "macos")]
    {
        Command::new("/usr/bin/defaults").args(["read", "-g", "AppleLocale"]).output().is_ok_and(|o| String::from_utf8_lossy(&o.stdout).trim().starts_with("th"))
    }
    #[cfg(target_os = "linux")]
    {
        ["LC_ALL", "LC_MESSAGES", "LANG"].iter().map(|n| std::env::var(n).unwrap_or_default()).find(|n| !n.is_empty()).is_some_and(|n| n.starts_with("th"))
    }
}
