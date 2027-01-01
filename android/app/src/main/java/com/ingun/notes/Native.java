package com.ingun.notes;

import android.os.Handler;
import android.os.Looper;

/** The core, which is written in Rust. See android/jni. */
final class Native {
    static final Handler MAIN = new Handler(Looper.getMainLooper());
    static MainActivity window;

    static {
        System.loadLibrary("ingun");
    }

    private Native() {
    }

    static native void start(String data, boolean thai);

    static native void send(String command);

    static native void stop();

    /** Called from threads of the core. */
    static void say(String message) {
        MAIN.post(() -> {
            if (window != null) {
                window.heard(message);
            }
        });
    }
}
