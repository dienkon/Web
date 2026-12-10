package vn.chemdex.app;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.res.AssetManager;
import android.graphics.Bitmap;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.view.KeyEvent;
import android.view.View;
import android.webkit.ConsoleMessage;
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
import java.nio.charset.StandardCharsets;
import java.util.HashMap;
import java.util.Locale;
import java.util.Map;

/**
 * ChemDex Offline Android Activity
 *
 * Serves the entire bundled ChemDex web platform (Periodic Table, 490+ Library
 * lessons, 1300+ Reaction Catalog, Lab 3D, Lab 2D, Lab Safety, Chemistry Tools)
 * 100% offline from APK assets/www/ over a secure virtual HTTPS origin with
 * WebGL2 hardware acceleration, WASM/Worker MIME headers, and zero internet needed.
 */
public class MainActivity extends Activity {
    private static final String APP_HOST = "appassets.androidplatform.net";
    private static final String START_URL = "https://" + APP_HOST + "/";
    private static final String WWW_ROOT = "www";
    private static final String[] SPA_ROOTS = new String[] {
        "trung-tam",
        "lab-3d",
        "lab-2d",
        "lab-safety",
        "dau-truong",
        "tien-ich/phuong-trinh/nhan-dien-pthh-thong-minh",
        "tien-ich/phuong-trinh/chuoi-phan-ung"
    };

    private WebView webView;
    private long lastBackPressMs = 0L;

    @SuppressLint("SetJavaScriptEnabled")
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        webView = new WebView(this);
        webView.setBackgroundColor(Color.parseColor("#0f172a"));
        webView.setLayerType(View.LAYER_TYPE_HARDWARE, null);
        webView.setOverScrollMode(View.OVER_SCROLL_NEVER);

        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setDatabaseEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setMediaPlaybackRequiresUserGesture(false);
        settings.setUseWideViewPort(true);
        settings.setLoadWithOverviewMode(true);
        settings.setBuiltInZoomControls(false);
        settings.setDisplayZoomControls(false);
        settings.setCacheMode(WebSettings.LOAD_NO_CACHE);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_ALWAYS_ALLOW);

        final AssetManager assets = getAssets();
        webView.setWebViewClient(new WebViewClient() {
            @Override
            public void onPageStarted(WebView view, String url, Bitmap favicon) {
                super.onPageStarted(view, url, favicon);
                view.evaluateJavascript(
                    "window.__CHEMDEX_OFFLINE__=true;window.__CHEMDEX_ANDROID__=true;",
                    null
                );
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri uri = request.getUrl();
                if (uri != null && APP_HOST.equalsIgnoreCase(uri.getHost())) {
                    return false;
                }
                // Block external network navigations in 100% offline mode
                return true;
            }

            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                Uri uri = request.getUrl();
                if (uri == null || !APP_HOST.equalsIgnoreCase(uri.getHost())) {
                    return emptyResponse(204, "text/plain", "");
                }
                String path = uri.getPath();
                if (path == null || path.isEmpty()) {
                    path = "/";
                }
                if (path.startsWith("/api/")) {
                    return emptyResponse(200, "application/json", "{\"offline\":true,\"platform\":\"android\"}");
                }
                return serveAsset(assets, path);
            }
        });

        webView.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onConsoleMessage(ConsoleMessage consoleMessage) {
                return true;
            }
        });

        setContentView(webView);
        if (savedInstanceState != null) {
            webView.restoreState(savedInstanceState);
        } else {
            webView.loadUrl(START_URL);
        }
    }

    private WebResourceResponse serveAsset(AssetManager assets, String rawPath) {
        String clean = rawPath.replace('\\', '/');
        while (clean.startsWith("/")) {
            clean = clean.substring(1);
        }
        while (clean.endsWith("/") && clean.length() > 0) {
            clean = clean.substring(0, clean.length() - 1);
        }
        if (clean.contains("..")) {
            return emptyResponse(403, "text/plain", "Forbidden");
        }

        // Deduplicated library assets: serve /trung-tam/assets/library/* from /assets/library/*
        if (clean.startsWith("trung-tam/assets/library/")) {
            String dedup = "assets/library/" + clean.substring("trung-tam/assets/library/".length());
            WebResourceResponse hit = tryOpenAsset(assets, dedup);
            if (hit != null) return hit;
        }

        if (clean.isEmpty()) {
            WebResourceResponse hit = tryOpenAsset(assets, "index.html");
            if (hit != null) return hit;
        } else {
            WebResourceResponse hit = tryOpenAsset(assets, clean);
            if (hit != null) return hit;

            hit = tryOpenAsset(assets, clean + "/index.html");
            if (hit != null) return hit;

            if (!clean.contains(".")) {
                hit = tryOpenAsset(assets, clean + ".html");
                if (hit != null) return hit;
            }

            for (String spa : SPA_ROOTS) {
                if (clean.equals(spa) || clean.startsWith(spa + "/")) {
                    hit = tryOpenAsset(assets, spa + "/index.html");
                    if (hit != null) return hit;
                }
            }
        }

        return emptyResponse(404, "text/plain", "Not Found: " + clean);
    }

    private WebResourceResponse tryOpenAsset(AssetManager assets, String relPath) {
        String full = WWW_ROOT + "/" + relPath;
        try {
            InputStream stream = assets.open(full);
            String mime = mimeTypeFor(relPath);
            String encoding = isTextMime(mime) ? "utf-8" : null;
            Map<String, String> headers = new HashMap<>();
            headers.put("Access-Control-Allow-Origin", "*");
            headers.put("Cache-Control", mime.startsWith("text/html") ? "no-cache" : "public, max-age=3600");
            return new WebResourceResponse(mime, encoding, 200, "OK", headers, stream);
        } catch (IOException ignored) {
            return null;
        }
    }

    private WebResourceResponse emptyResponse(int status, String mime, String body) {
        byte[] bytes = body.getBytes(StandardCharsets.UTF_8);
        Map<String, String> headers = new HashMap<>();
        headers.put("Access-Control-Allow-Origin", "*");
        return new WebResourceResponse(
            mime,
            "utf-8",
            status,
            status == 200 ? "OK" : (status == 204 ? "No Content" : "Not Found"),
            headers,
            new ByteArrayInputStream(bytes)
        );
    }

    private static boolean isTextMime(String mime) {
        return mime.startsWith("text/")
            || mime.equals("application/json")
            || mime.equals("application/javascript")
            || mime.equals("image/svg+xml");
    }

    private static String mimeTypeFor(String path) {
        String lower = path.toLowerCase(Locale.ROOT);
        if (lower.endsWith(".html") || lower.endsWith(".htm")) return "text/html";
        if (lower.endsWith(".js") || lower.endsWith(".mjs")) return "text/javascript";
        if (lower.endsWith(".css")) return "text/css";
        if (lower.endsWith(".json") || lower.endsWith(".webmanifest")) return "application/json";
        if (lower.endsWith(".wasm")) return "application/wasm";
        if (lower.endsWith(".svg")) return "image/svg+xml";
        if (lower.endsWith(".png")) return "image/png";
        if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) return "image/jpeg";
        if (lower.endsWith(".webp")) return "image/webp";
        if (lower.endsWith(".ico")) return "image/x-icon";
        if (lower.endsWith(".woff2")) return "font/woff2";
        if (lower.endsWith(".woff")) return "font/woff";
        if (lower.endsWith(".ttf")) return "font/ttf";
        if (lower.endsWith(".mp3")) return "audio/mpeg";
        if (lower.endsWith(".wav")) return "audio/wav";
        if (lower.endsWith(".glb")) return "model/gltf-binary";
        if (lower.endsWith(".gltf")) return "model/gltf+json";
        if (lower.endsWith(".obj") || lower.endsWith(".mtl") || lower.endsWith(".sdf")
            || lower.endsWith(".mol") || lower.endsWith(".xyz") || lower.endsWith(".cif")
            || lower.endsWith(".txt") || lower.endsWith(".md")) {
            return "text/plain";
        }
        return "application/octet-stream";
    }

    @Override
    protected void onSaveInstanceState(Bundle outState) {
        super.onSaveInstanceState(outState);
        if (webView != null) {
            webView.saveState(outState);
        }
    }

    @Override
    public boolean onKeyDown(int keyCode, KeyEvent event) {
        if (keyCode == KeyEvent.KEYCODE_BACK && webView != null) {
            if (webView.canGoBack()) {
                webView.goBack();
                return true;
            }
            long now = System.currentTimeMillis();
            if (now - lastBackPressMs < 2000L) {
                finish();
            } else {
                lastBackPressMs = now;
                Toast.makeText(this, "Nhấn Back lần nữa để thoát ChemDex", Toast.LENGTH_SHORT).show();
            }
            return true;
        }
        return super.onKeyDown(keyCode, event);
    }

    @Override
    protected void onPause() {
        super.onPause();
        if (webView != null) {
            webView.onPause();
        }
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (webView != null) {
            webView.onResume();
        }
    }

    @Override
    protected void onDestroy() {
        if (webView != null) {
            webView.destroy();
            webView = null;
        }
        super.onDestroy();
    }
}
