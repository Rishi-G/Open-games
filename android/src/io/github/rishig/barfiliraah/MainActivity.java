package io.github.rishig.barfiliraah;

import android.Manifest;
import android.app.Activity;
import android.app.AlertDialog;
import android.content.ContentResolver;
import android.content.ContentValues;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.media.AudioManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.provider.MediaStore;
import android.util.Base64;
import android.view.Display;
import android.view.View;
import android.view.Window;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.util.HashMap;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/** Full-screen window that runs the game from the files inside the app. Nothing is loaded from the internet. */
public class MainActivity extends Activity {
    // Reserved by Android for content served from inside an app
    private static final String HOST = "appassets.androidplatform.net";
    private static final String START = "https://" + HOST + "/index.html";
    private static final int OLDEST_ENGINE = 88;
    private WebView web;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        Window w = getWindow();
        w.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        setVolumeControlStream(AudioManager.STREAM_MUSIC);
        useNotchArea(w);
        fastScreen(w);
        open();
    }

    private float rate = 60f;

    /** Asks for the fastest refresh rate (90, 120 Hz...) that the screen has at its present resolution. */
    private void fastScreen(Window w) {
        try {
            Display d = getWindowManager().getDefaultDisplay();
            Display.Mode now = d.getMode(), best = now;
            for (Display.Mode m : d.getSupportedModes())
                if (m.getPhysicalWidth() == now.getPhysicalWidth() && m.getPhysicalHeight() == now.getPhysicalHeight()
                        && m.getRefreshRate() > best.getRefreshRate() + .5f) best = m;
            WindowManager.LayoutParams a = w.getAttributes();
            a.preferredDisplayModeId = best.getModeId();
            a.preferredRefreshRate = best.getRefreshRate();
            w.setAttributes(a);
            rate = best.getRefreshRate();
        } catch (RuntimeException e) {
            // the system keeps its own choice
        }
    }

    /** Android 15 and later slow views down to save power unless they say which rate they need. */
    private void askRate(View v) {
        if (Build.VERSION.SDK_INT < 35) return;
        try {
            View.class.getMethod("setRequestedFrameRate", float.class).invoke(v, rate);
            Window.class.getMethod("setFrameRatePowerSavingsBalanced", boolean.class).invoke(getWindow(), false);
        } catch (Exception e) {
            // not offered on this phone
        }
    }

    private void open() {
        web = new WebView(this);
        web.setBackgroundColor(Color.rgb(11, 20, 29));
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        web.setVerticalScrollBarEnabled(false);
        web.setHorizontalScrollBarEnabled(false);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setSupportZoom(false);
        s.setTextZoom(100);
        web.setWebViewClient(new Files());
        web.setWebChromeClient(new WebChromeClient());
        web.addJavascriptInterface(new Bridge(), "AndroidApp");
        setContentView(web);
        askRate(web);
        hideBars();
        int v = engine(s.getUserAgentString());
        if (v > 0 && v < OLDEST_ENGINE) {
            new AlertDialog.Builder(this).setTitle("Update needed")
                .setMessage("The game needs a newer Android System WebView. Update \"Android System WebView\" and \"Google Chrome\" in the Play Store, then open the game again.")
                .setPositiveButton("OK", null).show();
        }
        web.loadUrl(START);
    }

    private static int engine(String agent) {
        Matcher m = Pattern.compile("Chrome/(\\d+)").matcher(agent == null ? "" : agent);
        return m.find() ? Integer.parseInt(m.group(1)) : 0;
    }

    /** Hands out the packed game files and refuses every other address. */
    private class Files extends WebViewClient {
        @Override
        public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
            Uri u = r.getUrl();
            String scheme = u.getScheme();
            if ("data".equals(scheme) || "blob".equals(scheme)) return null;
            String p = u.getPath();
            if (HOST.equals(u.getHost()) && p != null && !p.contains("..")) {
                try {
                    return reply(200, "OK", type(p), getAssets().open("www" + ("/".equals(p) ? "/index.html" : p), 2));
                } catch (IOException missing) {
                    // falls through to the 404 below
                }
            }
            return reply(404, "Not Found", "text/plain", new ByteArrayInputStream(new byte[0]));
        }

        // no @Override on these two: they are newer than the android.jar this is compiled against
        public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
            return !HOST.equals(r.getUrl().getHost());
        }

        // Android 8 and later: when the page's process is stopped for memory, start the game again instead of crashing
        public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) {
            if (v == web) {
                open();
                v.destroy();
            }
            return true;
        }
    }

    private static WebResourceResponse reply(int code, String reason, String type, InputStream in) {
        boolean text = type.startsWith("text/") || type.equals("application/javascript");
        Map<String, String> h = new HashMap<String, String>();
        h.put("Cache-Control", "no-store");
        return new WebResourceResponse(type, text ? "utf-8" : null, code, reason, h, in);
    }

    private static String type(String p) {
        if (p.endsWith(".js")) return "application/javascript";
        if (p.endsWith(".html") || p.equals("/")) return "text/html";
        if (p.endsWith(".css")) return "text/css";
        if (p.endsWith(".webp")) return "image/webp";
        if (p.endsWith(".jpg")) return "image/jpeg";
        if (p.endsWith(".woff2")) return "font/woff2";
        if (p.endsWith(".md") || p.endsWith(".txt")) return "text/plain";
        return "application/octet-stream";
    }

    /** Called from the page (www/app.js). */
    public class Bridge {
        @JavascriptInterface
        public void savePhoto(String dataUrl) {
            final byte[] jpg;
            try {
                jpg = Base64.decode(dataUrl.substring(dataUrl.indexOf(',') + 1), Base64.DEFAULT);
            } catch (IllegalArgumentException e) {
                say("The picture could not be saved");
                return;
            }
            if (Build.VERSION.SDK_INT < 29 && checkSelfPermissionCompat()) {
                say("Allow storage access, then tap Save again");
                return;
            }
            say(write(jpg) ? "Saved to your gallery" : "The picture could not be saved");
        }
    }

    private boolean checkSelfPermissionCompat() {
        if (Build.VERSION.SDK_INT < 23 || checkSelfPermission(Manifest.permission.WRITE_EXTERNAL_STORAGE) == PackageManager.PERMISSION_GRANTED) return false;
        requestPermissions(new String[] {Manifest.permission.WRITE_EXTERNAL_STORAGE}, 1);
        return true;
    }

    private boolean write(byte[] jpg) {
        ContentResolver cr = getContentResolver();
        ContentValues v = new ContentValues();
        v.put(MediaStore.Images.Media.DISPLAY_NAME, "barfili-raah-" + System.currentTimeMillis() + ".jpg");
        v.put(MediaStore.Images.Media.MIME_TYPE, "image/jpeg");
        if (Build.VERSION.SDK_INT >= 29) v.put("relative_path", "Pictures/Barfili Raah");
        Uri u = null;
        try {
            u = cr.insert(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, v);
            if (u == null) return false;
            OutputStream o = cr.openOutputStream(u);
            if (o == null) throw new IOException("no stream");
            try {
                o.write(jpg);
            } finally {
                o.close();
            }
            return true;
        } catch (Exception e) {
            if (u != null) cr.delete(u, null, null);
            return false;
        }
    }

    private void say(final String text) {
        runOnUiThread(new Runnable() {
            @Override
            public void run() {
                Toast.makeText(MainActivity.this, text, Toast.LENGTH_SHORT).show();
            }
        });
    }

    private void useNotchArea(Window w) {
        if (Build.VERSION.SDK_INT < 28) return;
        try {
            WindowManager.LayoutParams lp = w.getAttributes();
            WindowManager.LayoutParams.class.getField("layoutInDisplayCutoutMode").setInt(lp, 1);
            w.setAttributes(lp);
        } catch (Exception ignored) {
            // the game then simply stays beside the notch
        }
    }

    private void hideBars() {
        getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_FULLSCREEN
            | View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN);
    }

    @Override
    public void onWindowFocusChanged(boolean focus) {
        super.onWindowFocusChanged(focus);
        if (focus) hideBars();
    }

    /** Back closes the open page or opens the pause menu; on the main menu it leaves the app. */
    @Override
    public void onBackPressed() {
        if (web == null) return;
        web.evaluateJavascript("window.appBack?appBack():0", new ValueCallback<String>() {
            @Override
            public void onReceiveValue(String used) {
                if (!"1".equals(used)) moveTaskToBack(true);
            }
        });
    }

    @Override
    protected void onPause() {
        if (web != null) {
            web.onPause();
            web.pauseTimers();
        }
        super.onPause();
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (web != null) {
            web.resumeTimers();
            web.onResume();
        }
        hideBars();
    }

    @Override
    protected void onDestroy() {
        if (web != null) {
            web.destroy();
            web = null;
        }
        super.onDestroy();
    }
}
