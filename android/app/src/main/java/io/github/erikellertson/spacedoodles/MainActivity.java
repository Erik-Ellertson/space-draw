package io.github.erikellertson.spacedoodles;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.ContentResolver;
import android.content.ContentValues;
import android.content.Intent;
import android.content.pm.ApplicationInfo;
import android.content.res.AssetManager;
import android.graphics.Insets;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.provider.MediaStore;
import android.util.Base64;
import android.view.View;
import android.view.WindowInsets;
import android.webkit.JavascriptInterface;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.window.OnBackInvokedDispatcher;

import java.io.ByteArrayInputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.util.Collections;

/**
 * Hosts the Scribble Space web app from the APK's own assets. Nothing is loaded from the network
 * (the app has no INTERNET permission, unless it was built with a printer of its own: see PagePrinter). Assets are served on the special
 * https://appassets.androidplatform.net origin so IndexedDB storage works normally.
 */
public class MainActivity extends Activity {
    private static final String HOST = "appassets.androidplatform.net";
    private static final String START = "https://" + HOST + "/index.html";
    private WebView web;
    private PagePrinter printer;

    @SuppressLint("SetJavaScriptEnabled")
    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        if ((getApplicationInfo().flags & ApplicationInfo.FLAG_DEBUGGABLE) != 0) {
            WebView.setWebContentsDebuggingEnabled(true);
        }

        printer = new PagePrinter(this);
        web = new WebView(this);
        web.setBackgroundColor(0xFF0B1433);
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setSupportZoom(false);
        s.setBuiltInZoomControls(false);
        s.setTextZoom(100);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setCacheMode(WebSettings.LOAD_NO_CACHE);
        web.addJavascriptInterface(new Bridge(), "SpaceDoodlesAndroid");
        web.setWebViewClient(new LocalClient(getAssets()));

        // Keep the page clear of the status bar, navigation bar and display cutout.
        FrameLayout root = new FrameLayout(this);
        root.setBackgroundColor(0xFF0B1433);
        root.addView(web, new FrameLayout.LayoutParams(-1, -1));
        root.setOnApplyWindowInsetsListener((v, insets) -> {
            Insets i = insets.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout());
            v.setPadding(i.left, i.top, i.right, i.bottom);
            return WindowInsets.CONSUMED;
        });
        setContentView(root);

        if (Build.VERSION.SDK_INT >= 33) {
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(
                    OnBackInvokedDispatcher.PRIORITY_DEFAULT, this::handleBack);
        }

        if (state != null) web.restoreState(state);
        if (web.getUrl() == null) web.loadUrl(START);
    }

    private void handleBack() {
        // The page closes an open sheet and answers true; otherwise the app goes to the background.
        web.evaluateJavascript("window.sdBack?sdBack():false", r -> {
            if (!"true".equals(r)) moveTaskToBack(true);
        });
    }

    @SuppressWarnings("deprecation")
    @Override
    public void onBackPressed() {
        handleBack();
    }

    @Override
    protected void onPause() {
        // Save the current picture and its undo history before Android may close the app.
        web.evaluateJavascript("window.sdStash&&sdStash()", null);
        super.onPause();
    }

    @Override
    protected void onSaveInstanceState(Bundle out) {
        super.onSaveInstanceState(out);
        web.saveState(out);
    }

    @Override
    protected void onDestroy() {
        web.destroy();
        super.onDestroy();
    }

    /** Serves files from assets/www for the app origin and refuses everything else. */
    private static final class LocalClient extends WebViewClient {
        private final AssetManager assets;

        LocalClient(AssetManager assets) {
            this.assets = assets;
        }

        @Override
        public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest req) {
            Uri u = req.getUrl();
            if (!HOST.equals(u.getHost())) return blocked();
            String path = u.getPath();
            if (path == null || path.equals("/")) path = "/index.html";
            if (path.contains("..")) return blocked();
            try {
                InputStream in = assets.open("www" + path);
                WebResourceResponse r = new WebResourceResponse(mime(path), mime(path).startsWith("text/") || path.endsWith(".js") ? "utf-8" : null, in);
                r.setResponseHeaders(Collections.singletonMap("Cache-Control", "no-store"));
                return r;
            } catch (IOException e) {
                return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found",
                        Collections.emptyMap(), new ByteArrayInputStream(new byte[0]));
            }
        }

        @Override
        public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest req) {
            return !HOST.equals(req.getUrl().getHost());
        }

        private static WebResourceResponse blocked() {
            return new WebResourceResponse("text/plain", "utf-8", 403, "Offline app",
                    Collections.emptyMap(), new ByteArrayInputStream(new byte[0]));
        }

        private static String mime(String p) {
            if (p.endsWith(".html")) return "text/html";
            if (p.endsWith(".js")) return "text/javascript";
            if (p.endsWith(".css")) return "text/css";
            if (p.endsWith(".png")) return "image/png";
            if (p.endsWith(".webp")) return "image/webp";
            if (p.endsWith(".ogg")) return "audio/ogg";
            if (p.endsWith(".mp3")) return "audio/mpeg";
            if (p.endsWith(".woff2")) return "font/woff2";
            if (p.endsWith(".webmanifest")) return "application/manifest+json";
            return "application/octet-stream";
        }
    }

    /** Called from the page as window.SpaceDoodlesAndroid. */
    final class Bridge {
        /** Saves a PNG into Pictures/Scribble Space, where the phone's gallery finds it. */
        @JavascriptInterface
        public boolean savePicture(String base64, String fileName) {
            try {
                byte[] png = Base64.decode(base64, Base64.DEFAULT);
                ContentResolver cr = getContentResolver();
                ContentValues v = new ContentValues();
                v.put(MediaStore.Images.Media.DISPLAY_NAME, safeName(fileName));
                v.put(MediaStore.Images.Media.MIME_TYPE, "image/png");
                v.put(MediaStore.Images.Media.RELATIVE_PATH, Environment.DIRECTORY_PICTURES + "/Scribble Space");
                v.put(MediaStore.Images.Media.IS_PENDING, 1);
                Uri uri = cr.insert(MediaStore.Images.Media.getContentUri(MediaStore.VOLUME_EXTERNAL_PRIMARY), v);
                if (uri == null) return false;
                try (OutputStream out = cr.openOutputStream(uri)) {
                    if (out == null) return false;
                    out.write(png);
                }
                v.clear();
                v.put(MediaStore.Images.Media.IS_PENDING, 0);
                cr.update(uri, v, null, null);
                return true;
            } catch (Exception e) {
                return false;
            }
        }

        /** Opens Android's share sheet with the drawing. */
        @JavascriptInterface
        public void sharePicture(String base64, String fileName) {
            try {
                File dir = new File(getCacheDir(), "share");
                File[] old = dir.listFiles();
                if (old != null) for (File f : old) f.delete();
                if (!dir.isDirectory() && !dir.mkdirs()) return;
                File f = new File(dir, safeName(fileName));
                try (FileOutputStream out = new FileOutputStream(f)) {
                    out.write(Base64.decode(base64, Base64.DEFAULT));
                }
                Uri uri = ShareProvider.uriFor(MainActivity.this, f);
                Intent send = new Intent(Intent.ACTION_SEND)
                        .setType("image/png")
                        .putExtra(Intent.EXTRA_STREAM, uri)
                        .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                Intent chooser = Intent.createChooser(send, getString(R.string.share_title));
                runOnUiThread(() -> startActivity(chooser));
            } catch (Exception ignored) {
            }
        }

        /** True if this copy sends pages straight to a printer at home, without a print window. */
        @JavascriptInterface
        public boolean printsDirect() {
            return printer.direct();
        }

        /** Prints a coloring page. The page asks "are you sure?" first. */
        @JavascriptInterface
        public void printPage(String base64, String name) {
            byte[] png = Base64.decode(base64, Base64.DEFAULT);
            String n = name == null || name.isEmpty() ? "coloring page" : name;
            new Thread(() -> printer.print(png, n, ok ->
                    runOnUiThread(() -> web.evaluateJavascript("window.sdPrinted&&sdPrinted(" + ok + ")", null)))).start();
        }

        private String safeName(String n) {
            String s = n == null ? "" : n.replaceAll("[^\\w\\- .]+", "").trim();
            if (s.isEmpty()) s = "drawing.png";
            if (!s.toLowerCase().endsWith(".png")) s += ".png";
            return s;
        }
    }
}
