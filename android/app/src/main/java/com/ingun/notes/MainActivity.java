package com.ingun.notes;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Intent;
import android.content.res.Configuration;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.webkit.JavascriptInterface;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.Toast;
import android.window.OnBackInvokedDispatcher;

import org.json.JSONException;
import org.json.JSONObject;

import java.io.IOException;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Map;

/** The window with the interface, which is the same as on the desktop. */
public final class MainActivity extends Activity {
    private static final String HOME = "https://ui.ingun.invalid/";
    private static final String POLICY = "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'none'";
    private static final String RELEASES = "https://github.com/erkawit/IngUn-Notes/releases/latest";
    private static final String[] LINKS = {"https://github.com/erkawit/", "https://ingun-notes.vercel.app/", "https://myaccount.google.com/", "https://drive.google.com/"};
    private static boolean started;

    private FrameLayout root;
    private WebView view;
    private boolean ready;
    private final List<String> waiting = new ArrayList<>();
    private String shared;

    @SuppressLint({"SetJavaScriptEnabled", "JavascriptInterface"})
    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        if (!started) {
            started = true;
            Native.start(getFilesDir().getAbsolutePath(), isThai());
        }
        Native.window = this;
        WebView.setWebContentsDebuggingEnabled(BuildConfig.DEBUG);
        root = new FrameLayout(this);
        view = new WebView(this);
        view.setBackgroundColor(Color.TRANSPARENT);
        view.getSettings().setJavaScriptEnabled(true);
        view.getSettings().setAllowFileAccess(false);
        view.getSettings().setAllowContentAccess(false);
        view.getSettings().setTextZoom(Math.round(100 * getResources().getConfiguration().fontScale));
        view.setWebViewClient(new Client());
        view.addJavascriptInterface(new Host(), "ingunHost");
        root.addView(view);
        if (Build.VERSION.SDK_INT >= 30) {
            getWindow().setDecorFitsSystemWindows(false);
            root.setOnApplyWindowInsetsListener((v, insets) -> {
                android.graphics.Insets i = insets.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
                v.setPadding(i.left, i.top, i.right, i.bottom);
                return WindowInsets.CONSUMED;
            });
        } else {
            root.setFitsSystemWindows(true);
        }
        setContentView(root);
        color(isNight());
        if (Build.VERSION.SDK_INT >= 33) {
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(OnBackInvokedDispatcher.PRIORITY_DEFAULT, this::back);
        }
        view.loadUrl(HOME + "index.html");
        take(getIntent());
    }

    private boolean isThai() {
        return Locale.getDefault().getLanguage().equals("th");
    }

    private boolean isNight() {
        return (getResources().getConfiguration().uiMode & Configuration.UI_MODE_NIGHT_MASK) == Configuration.UI_MODE_NIGHT_YES;
    }

    /** The space around the page follows the theme that was chosen in the app. */
    @SuppressWarnings("deprecation")
    private void color(boolean dark) {
        root.setBackgroundColor(dark ? 0xFF0A0C1B : 0xFFFFF8E8);
        if (Build.VERSION.SDK_INT >= 30) {
            int light = WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS | WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS;
            WindowInsetsController bars = getWindow().getInsetsController();
            if (bars != null) {
                bars.setSystemBarsAppearance(dark ? 0 : light, light);
            }
        } else {
            getWindow().getDecorView().setSystemUiVisibility(dark ? 0 : View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR | View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR);
        }
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        take(intent);
    }

    /** Text from another app becomes a new note, which the person sees and can throw away. */
    private void take(Intent intent) {
        if ((intent.getFlags() & Intent.FLAG_ACTIVITY_LAUNCHED_FROM_HISTORY) != 0 || !Intent.ACTION_SEND.equals(intent.getAction())) {
            return;
        }
        CharSequence text = intent.getCharSequenceExtra(Intent.EXTRA_TEXT);
        if (text == null || text.length() == 0) {
            return;
        }
        String subject = intent.getStringExtra(Intent.EXTRA_SUBJECT);
        try {
            shared = new JSONObject().put("type", "shared").put("title", subject == null ? "" : subject).put("text", text.toString()).toString();
        } catch (JSONException e) {
            throw new AssertionError(e);
        }
        if (ready) {
            tell(shared);
            shared = null;
        }
    }

    /** A message of the core. */
    void heard(String message) {
        try {
            JSONObject m = new JSONObject(message);
            String type = m.optString("type");
            if (type.equals("open") && m.optString("url").startsWith("https://accounts.google.com/")) {
                browse(m.optString("url"));
            } else if (type.equals("settings") || type.equals("state")) {
                String theme = m.optJSONObject("settings") == null ? "system" : m.optJSONObject("settings").optString("theme", "system");
                color(theme.equals("dark") || !theme.equals("light") && isNight());
            }
        } catch (JSONException e) {
            return;
        }
        tell(message);
    }

    private void tell(String message) {
        if (ready) {
            view.evaluateJavascript("receive(" + message + ")", null);
        } else {
            waiting.add(message);
        }
    }

    private void browse(String url) {
        try {
            startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(url)).addCategory(Intent.CATEGORY_BROWSABLE));
        } catch (ActivityNotFoundException | SecurityException e) {
            Toast.makeText(this, R.string.no_browser, Toast.LENGTH_LONG).show();
        }
    }

    private void act(JSONObject m) throws JSONException {
        switch (m.optString("c")) {
            case "ready" -> {
                ready = true;
                tell(new JSONObject().put("type", "system").put("os", "android").put("lang", isThai() ? "th" : "en").toString());
                for (String w : waiting) {
                    tell(w);
                }
                waiting.clear();
                Native.send(m.toString());
                if (shared != null) {
                    tell(shared);
                    shared = null;
                }
            }
            case "link" -> {
                String url = m.optString("url");
                for (String allowed : LINKS) {
                    if (url.startsWith(allowed)) {
                        browse(url);
                        break;
                    }
                }
            }
            case "releases" -> browse(RELEASES);
            case "copy" -> getSystemService(ClipboardManager.class).setPrimaryClip(ClipData.newPlainText(getString(R.string.app_name), m.optString("text")));
            case "share" -> {
                Intent send = new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, m.optString("text"));
                if (!m.optString("title").isEmpty()) {
                    send.putExtra(Intent.EXTRA_SUBJECT, m.optString("title"));
                }
                startActivity(Intent.createChooser(send, getString(R.string.share_with)));
            }
            case "quit" -> finish();
            default -> Native.send(m.toString());
        }
    }

    private void back() {
        view.evaluateJavascript("back()", done -> {
            if (!"true".equals(done)) {
                moveTaskToBack(true);
            }
        });
    }

    @Override
    @SuppressWarnings({"deprecation", "MissingSuperCall"})
    @SuppressLint("GestureBackNavigation")
    public void onBackPressed() {
        back();
    }

    /** What is being typed is kept before the app goes into the background. */
    @Override
    protected void onPause() {
        if (ready) {
            view.evaluateJavascript("flush()", null);
        }
        super.onPause();
    }

    /** Changes from other devices come in when the app is back in front. */
    @Override
    protected void onResume() {
        super.onResume();
        if (ready) {
            Native.send("{\"c\":\"syncNow\"}");
        }
    }

    @Override
    protected void onDestroy() {
        if (Native.window == this) {
            Native.window = null;
        }
        ready = false;
        root.removeAllViews();
        view.destroy();
        super.onDestroy();
    }

    private final class Host {
        @JavascriptInterface
        public void post(String text) {
            Native.MAIN.post(() -> {
                try {
                    act(new JSONObject(text));
                } catch (JSONException e) {
                    // Not from our page.
                }
            });
        }
    }

    /** Serves the interface out of the app and nothing else. */
    private final class Client extends WebViewClient {
        @Override
        public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest request) {
            return true;
        }

        @Override
        public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest request) {
            String url = request.getUrl().toString();
            String name = url.startsWith(HOME) ? url.substring(HOME.length()) : "";
            if (name.contains("..") || name.contains("/")) {
                name = "";
            }
            String type = switch (name.substring(name.lastIndexOf('.') + 1)) {
                case "html" -> "text/html";
                case "css" -> "text/css";
                case "js" -> "text/javascript";
                case "png" -> "image/png";
                case "woff2" -> "font/woff2";
                default -> "text/plain";
            };
            try {
                return new WebResourceResponse(type, "utf-8", 200, "OK", Map.of("Content-Security-Policy", POLICY), getAssets().open("ui/" + name));
            } catch (IOException e) {
                return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", Map.of(), null);
            }
        }
    }
}
