//! IngUn Notes for Windows, macOS and Linux: a window around the core.

#![cfg_attr(all(windows, not(debug_assertions)), windows_subsystem = "windows")]

mod app;
mod platform;

use std::{fs::File, path::PathBuf};
use tao::{
    event::{Event, WindowEvent},
    event_loop::{ControlFlow, EventLoopBuilder, EventLoopProxy},
};

pub type Proxy = EventLoopProxy<Msg>;

#[derive(Debug)]
pub enum Msg {
    /// A message of the core for the interface.
    Say(serde_json::Value),
    /// A request from the interface.
    Ui(String),
    /// A script for the interface, whose result a test waits for.
    #[cfg(feature = "testing")]
    Test(String),
}

pub fn data_dir() -> PathBuf {
    // INGUN_PROFILE gives a separate profile, for example for testing.
    std::env::var_os("INGUN_PROFILE").map(PathBuf::from).unwrap_or_else(|| dirs::data_local_dir().unwrap_or_else(std::env::temp_dir).join("IngUn Notes"))
}

fn main() {
    if std::env::args().any(|a| a == "--version") {
        return println!("{}", ingun_core::update::VERSION);
    }
    let dir = data_dir();
    let _ = std::fs::create_dir_all(&dir);
    // One copy of the app at a time, or two would write the same files. A second start brings the first to the front.
    let lock = File::create(dir.join("running.lock")).expect("the app's folder can be written");
    if lock.try_lock().is_err() {
        let _ = std::fs::write(dir.join("show"), b"");
        return;
    }
    let event_loop = EventLoopBuilder::<Msg>::with_user_event().build();
    #[cfg(feature = "testing")]
    listen_to_tests(dir.clone(), event_loop.create_proxy());
    let mut app = app::App::new(&event_loop, dir);
    event_loop.run(move |event, _, flow| {
        let _keep = &lock;
        match event {
            Event::UserEvent(msg) => app.handle(msg),
            Event::Reopen { .. } => app.show(),
            Event::WindowEvent { event: WindowEvent::CloseRequested, .. } => app.close(),
            Event::WindowEvent { event: WindowEvent::Focused(true), .. } => app.focused(),
            Event::LoopDestroyed => app.shutdown(),
            _ => {}
        }
        app.look();
        *flow = if app.is_over() { ControlFlow::Exit } else { ControlFlow::WaitUntil(std::time::Instant::now() + std::time::Duration::from_secs(1)) };
    });
}

/// A test leaves a script in the file "do" and finds what came out of it in "did".
#[cfg(feature = "testing")]
fn listen_to_tests(dir: PathBuf, proxy: Proxy) {
    std::thread::spawn(move || {
        loop {
            if let Ok(script) = std::fs::read_to_string(dir.join("do"))
                && std::fs::remove_file(dir.join("do")).is_ok()
            {
                let _ = proxy.send_event(Msg::Test(script));
            }
            std::thread::sleep(std::time::Duration::from_millis(30));
        }
    });
}
