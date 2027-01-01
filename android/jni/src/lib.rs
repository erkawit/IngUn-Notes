//! The core for the Android app. `com.ingun.notes.Native` declares the same functions.

use ingun_core::{Config, Core};
use jni::{
    EnvUnowned, JValue, JavaVM,
    errors::{Result, ThrowRuntimeExAndDefault},
    jni_sig, jni_str,
    objects::{JClass, JString},
    refs::Global,
    sys::jboolean,
};
use serde_json::Value;
use std::sync::{Arc, OnceLock};

struct App {
    core: OnceLock<Arc<Core>>,
    /// The class of the app. Threads that Java did not start cannot look it up themselves.
    class: Global<JClass<'static>>,
}

static APP: OnceLock<App> = OnceLock::new();

#[unsafe(no_mangle)]
pub extern "system" fn Java_com_ingun_notes_Native_start<'l>(mut env: EnvUnowned<'l>, class: JClass<'l>, data: JString<'l>, thai: jboolean) {
    env.with_env(|env| -> Result<()> {
        let config = Config { data: data.try_to_string(env)?.into(), kind: "android".into(), thai };
        let class = env.new_global_ref(class)?;
        let app = APP.get_or_init(|| App { core: OnceLock::new(), class });
        app.core.get_or_init(|| {
            Core::start(
                config,
                Box::new(|message| {
                    let Some(app) = APP.get() else { return };
                    let done: Result<()> = JavaVM::singleton().and_then(|vm| {
                        vm.attach_current_thread(|env| {
                            let text = env.new_string(message.to_string())?;
                            env.call_static_method(&app.class, jni_str!("say"), jni_sig!("(Ljava/lang/String;)V"), &[JValue::Object(&text)])?;
                            Ok(())
                        })
                    });
                    if let Err(e) = done {
                        eprintln!("could not call the app: {e}");
                    }
                }),
            )
        });
        Ok(())
    })
    .resolve::<ThrowRuntimeExAndDefault>();
}

#[unsafe(no_mangle)]
pub extern "system" fn Java_com_ingun_notes_Native_send<'l>(mut env: EnvUnowned<'l>, _class: JClass<'l>, command: JString<'l>) {
    env.with_env(|env| -> Result<()> {
        let command: Value = serde_json::from_str(&command.try_to_string(env)?).unwrap_or_default();
        if let Some(core) = APP.get().and_then(|a| a.core.get()) {
            core.command(&command);
        }
        Ok(())
    })
    .resolve::<ThrowRuntimeExAndDefault>();
}

#[unsafe(no_mangle)]
pub extern "system" fn Java_com_ingun_notes_Native_stop(_env: EnvUnowned, _class: JClass) {
    if let Some(core) = APP.get().and_then(|a| a.core.get()) {
        core.stop();
    }
}
