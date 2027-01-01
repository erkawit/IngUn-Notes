//! The window, and what the interface asks of the system.

use crate::{Msg, platform};
use ingun_core::{Config, Core};
use serde_json::{Value, json};
use std::{path::PathBuf, sync::Arc};
use tao::{
    dpi::LogicalSize,
    event_loop::EventLoop,
    window::{Icon, Theme, Window, WindowBuilder},
};
use wry::{NewWindowResponse, WebContext, WebView, WebViewBuilder, http::Response};

const POLICY: &str =
    "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'";

pub struct App {
    core: Arc<Core>,
    dir: PathBuf,
    // The view uses the window and the context, so it goes first.
    view: WebView,
    _context: WebContext,
    window: Window,
    /// Messages for the interface wait until it is there.
    ready: bool,
    waiting: Vec<String>,
    over: bool,
}

fn asset(path: &str) -> (&'static str, &'static [u8]) {
    match path {
        "/ui.css" => ("text/css", include_bytes!("../../ui/ui.css")),
        "/ui.js" => ("text/javascript", include_bytes!("../../ui/ui.js")),
        "/text.js" => ("text/javascript", include_bytes!("../../ui/text.js")),
        "/logo.png" => ("image/png", include_bytes!("../../ui/logo.png")),
        "/anuphan-latin-wght-normal.woff2" => ("font/woff2", include_bytes!("../../ui/anuphan-latin-wght-normal.woff2")),
        "/anuphan-thai-wght-normal.woff2" => ("font/woff2", include_bytes!("../../ui/anuphan-thai-wght-normal.woff2")),
        _ => ("text/html; charset=utf-8", include_bytes!("../../ui/index.html")),
    }
}

impl App {
    pub fn new(events: &EventLoop<Msg>, dir: PathBuf) -> Self {
        let proxy = events.create_proxy();
        let say = proxy.clone();
        let config = Config { data: dir.clone(), kind: std::env::consts::OS.into(), thai: platform::is_thai() };
        let core = Core::start(config, Box::new(move |m| drop(say.send_event(Msg::Say(m.clone())))));
        let icon = include_bytes!(concat!(env!("OUT_DIR"), "/icon.rgba")).to_vec();
        // Tests take pictures at the size of a phone too.
        let (width, height) = if cfg!(feature = "testing")
            && let Some((w, h)) = std::env::var("INGUN_SIZE").ok().and_then(|s| s.split_once('x').and_then(|(w, h)| Some((w.parse().ok()?, h.parse().ok()?))))
        {
            (w, h)
        } else {
            (1100.0, 720.0)
        };
        let window = WindowBuilder::new()
            .with_title("IngUn Notes")
            .with_inner_size(LogicalSize::new(width, height))
            .with_min_inner_size(LogicalSize::new(380.0, 480.0))
            .with_window_icon(Icon::from_rgba(icon, 64, 64).ok())
            .build(events)
            .expect("a window");
        let mut context = WebContext::new(Some(dir.join("view")));
        let ui = proxy.clone();
        let builder = WebViewBuilder::new_with_web_context(&mut context)
            .with_custom_protocol("ingun".into(), |_, request| {
                let (kind, body) = asset(request.uri().path());
                Response::builder().header("Content-Type", kind).header("Content-Security-Policy", POLICY).body(body.into()).unwrap_or_default()
            })
            .with_url("ingun://ui/")
            // Windows serves custom protocols as http://<name>.<host>.
            .with_navigation_handler(|url| url.starts_with("ingun://ui/") || url.starts_with("http://ingun.ui/"))
            .with_new_window_req_handler(|_, _| NewWindowResponse::Deny)
            .with_ipc_handler(move |request| drop(ui.send_event(Msg::Ui(request.into_body()))))
            .with_devtools(cfg!(debug_assertions));
        #[cfg(target_os = "linux")]
        let view = {
            use tao::platform::unix::WindowExtUnix;
            wry::WebViewBuilderExtUnix::build_gtk(builder, window.default_vbox().expect("a box"))
        };
        #[cfg(not(target_os = "linux"))]
        let view = builder.build(&window);
        let view = view.unwrap_or_else(|e| {
            platform::alert("IngUn Notes", &format!("The web view of the system is missing: {e}"));
            std::process::exit(1)
        });
        let app = Self { core, dir, view, _context: context, window, ready: false, waiting: Vec::new(), over: false };
        app.apply_theme();
        app
    }

    fn apply_theme(&self) {
        self.window.set_theme(match self.core.setting("theme").as_str() {
            Some("dark") => Some(Theme::Dark),
            Some("light") => Some(Theme::Light),
            _ => None,
        });
    }

    fn send(&mut self, message: &Value) {
        let script = format!("receive({message})");
        if self.ready {
            let _ = self.view.evaluate_script(&script);
        } else {
            self.waiting.push(script);
        }
    }

    pub fn show(&mut self) {
        self.window.set_visible(true);
        self.window.set_minimized(false);
        // Windows does not let a program in the background take the focus, but it may put its window on top.
        if cfg!(not(target_os = "linux")) {
            self.window.set_always_on_top(true);
            self.window.set_always_on_top(false);
        }
        self.window.set_focus();
    }

    /// Lets the interface save what is being typed before the window goes.
    pub fn close(&mut self) {
        if !self.ready {
            self.over = true;
            return;
        }
        let _ = self.view.evaluate_script("flush(); window.ipc.postMessage(JSON.stringify({c: 'quit'}))");
    }

    pub fn is_over(&self) -> bool {
        self.over
    }

    /// Another start of the app asked for this window.
    pub fn look(&mut self) {
        if std::fs::remove_file(self.dir.join("show")).is_ok() {
            self.show();
        }
    }

    /// Changes made on other devices show up soon after the window comes back.
    pub fn focused(&mut self) {
        self.core.kick(false);
    }

    pub fn handle(&mut self, msg: Msg) {
        match msg {
            Msg::Say(message) => {
                if message["type"] == json!("open")
                    && let Some(url) = message["url"].as_str().filter(|u| u.starts_with("https://accounts.google.com/"))
                {
                    platform::open(url);
                }
                if message["type"] == json!("settings") {
                    self.apply_theme();
                }
                self.send(&message);
            }
            Msg::Ui(text) => {
                if let Ok(command) = serde_json::from_str::<Value>(&text) {
                    self.command(&command);
                }
            }
            #[cfg(feature = "testing")]
            Msg::Test(script) => {
                let dir = self.dir.clone();
                let _ = self.view.evaluate_script_with_callback(&script, move |result| {
                    let _ = std::fs::write(dir.join("did.new"), result).and_then(|()| std::fs::rename(dir.join("did.new"), dir.join("did")));
                });
            }
        }
    }

    fn command(&mut self, command: &Value) {
        if command["c"] == json!("ready") {
            self.ready = true;
            for script in std::mem::take(&mut self.waiting) {
                let _ = self.view.evaluate_script(&script);
            }
            self.send(&json!({"type": "system", "os": std::env::consts::OS, "lang": if platform::is_thai() { "th" } else { "en" }}));
        }
        if self.core.command(command) {
            return;
        }
        match command["c"].as_str().unwrap_or_default() {
            "quit" => self.over = true,
            // Only the pages of IngUn and of Google's account settings.
            "link" => {
                let url = command["url"].as_str().unwrap_or_default();
                if ["https://github.com/erkawit/", "https://ingun-notes.vercel.app/", "https://myaccount.google.com/", "https://drive.google.com/"].iter().any(|p| url.starts_with(p)) {
                    platform::open(url);
                }
            }
            "releases" => platform::open(&ingun_core::update::page()),
            "copy" => {
                let text = command["text"].as_str().unwrap_or_default().to_owned();
                let _ = arboard::Clipboard::new().and_then(|mut c| c.set_text(text));
            }
            _ => {}
        }
    }

    pub fn shutdown(&mut self) {
        self.core.stop();
    }
}
