package vn.kav.videopro;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.Context;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.os.PowerManager;
import android.provider.Settings;
import android.util.TypedValue;
import android.view.Gravity;
import android.view.MotionEvent;
import android.view.View;
import android.view.ViewGroup;
import android.view.Window;
import android.view.WindowManager;
import android.webkit.CookieManager;
import android.webkit.JavascriptInterface;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Button;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.ProgressBar;
import android.widget.TextView;
import android.widget.Toast;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;

public class MainActivity extends Activity {

    private static final String DEFAULT_VIDEO_URL =
        "https://vi.khanacademy.org/math/toan-lop-12-viet-nam/x25f2cdba93ea2a96:ung-dung-dao-ham-de-khao-sat-va-ve-do-thi-cua-ham-so-toan-lop-12-kntt/x25f2cdba93ea2a96:tinh-don-dieu-va-cuc-tri-cua-ham-so-toan-lop-12-kntt/v/finding-increasing-interval-given-derivative";
    private static final String LOGIN_URL = "https://vi.khanacademy.org/login";
    private static final String COURSE_URL = "https://vi.khanacademy.org/math/toan-lop-12-viet-nam";
    private static final String DESKTOP_CHROME_UA =
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36";

    private WebView webView;
    private ProgressBar progressBar;
    private View hardwareNightOverlay;
    private PowerManager.WakeLock cpuWakeLock;
    private final Handler mainHandler = new Handler(Looper.getMainLooper());
    private String earlyBridgePayload = null;
    private String bundledControllerPayload = null;
    private boolean isHardwareDimmed = false;
    private long lastOverlayTapMs = 0L;

    private final Runnable injectionWatchdog = new Runnable() {
        @Override
        public void run() {
            if (webView != null && isKhanUrl(webView.getUrl())) {
                injectAllPayloads();
            }
            mainHandler.postDelayed(this, 3000);
        }
    };

    @SuppressLint({"SetJavaScriptEnabled", "AddJavascriptInterface"})
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        Window win = getWindow();
        win.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.LOLLIPOP) {
            win.setStatusBarColor(Color.parseColor("#064E3B"));
            win.setNavigationBarColor(Color.parseColor("#0B1120"));
        }

        acquireCpuWakeLock();
        loadAssetPayloads();

        FrameLayout rootFrame = new FrameLayout(this);
        rootFrame.setBackgroundColor(Color.parseColor("#0F172A"));

        LinearLayout mainColumn = new LinearLayout(this);
        mainColumn.setOrientation(LinearLayout.VERTICAL);
        mainColumn.setLayoutParams(new FrameLayout.LayoutParams(
            ViewGroup.LayoutParams.MATCH_PARENT,
            ViewGroup.LayoutParams.MATCH_PARENT
        ));

        mainColumn.addView(buildTopBar());

        progressBar = new ProgressBar(this, null, android.R.attr.progressBarStyleHorizontal);
        progressBar.setMax(100);
        progressBar.setLayoutParams(new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, dp(3)));
        progressBar.setVisibility(View.GONE);
        mainColumn.addView(progressBar);

        webView = new WebView(this);
        webView.setLayoutParams(new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, 0, 1.0f));
        configureWebView(webView);
        mainColumn.addView(webView);

        rootFrame.addView(mainColumn);
        hardwareNightOverlay = buildHardwareNightOverlay();
        rootFrame.addView(hardwareNightOverlay);

        setContentView(rootFrame);
        webView.loadUrl(DEFAULT_VIDEO_URL);
        mainHandler.postDelayed(injectionWatchdog, 2000);
    }

    private LinearLayout buildTopBar() {
        LinearLayout bar = new LinearLayout(this);
        bar.setOrientation(LinearLayout.HORIZONTAL);
        bar.setGravity(Gravity.CENTER_VERTICAL);
        bar.setBackgroundColor(Color.parseColor("#064E3B"));
        bar.setPadding(dp(10), dp(6), dp(8), dp(6));
        bar.setLayoutParams(new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, dp(48)));

        TextView title = new TextView(this);
        title.setText("\uD83C\uDFAC KAV Video v1.1 (L6\u201312)");
        title.setTextColor(Color.parseColor("#ECFDF5"));
        title.setTextSize(TypedValue.COMPLEX_UNIT_SP, 13.5f);
        title.setTypeface(Typeface.DEFAULT_BOLD);
        title.setLayoutParams(new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1.0f));
        bar.addView(title);

        Button loginBtn = chipButton("\uD83D\uDD11 \u0110\u0103ng nh\u1EADp", "#0F172A", "#93C5FD");
        loginBtn.setOnClickListener(v -> {
            if (webView != null) webView.loadUrl(LOGIN_URL);
        });
        bar.addView(loginBtn);

        Button courseBtn = chipButton("\uD83C\uDF93 Kh\u00F3a 12", "#0F172A", "#6EE7B7");
        courseBtn.setOnClickListener(v -> {
            if (webView != null) webView.loadUrl(COURSE_URL);
        });
        bar.addView(courseBtn);

        Button dimBtn = chipButton("\uD83C\uDF19 Treo \u0111\u00EAm", "#0F172A", "#FCD34D");
        dimBtn.setOnClickListener(v -> setHardwareNightDim(!isHardwareDimmed));
        bar.addView(dimBtn);

        return bar;
    }

    private Button chipButton(String text, String bgHex, String fgHex) {
        Button b = new Button(this);
        b.setAllCaps(false);
        b.setText(text);
        b.setTextColor(Color.parseColor(fgHex));
        b.setTextSize(TypedValue.COMPLEX_UNIT_SP, 11.5f);
        b.setPadding(dp(9), dp(3), dp(9), dp(3));
        GradientDrawable bg = new GradientDrawable();
        bg.setColor(Color.parseColor(bgHex));
        bg.setCornerRadius(dp(8));
        bg.setStroke(dp(1), Color.parseColor("#34D399"));
        b.setBackground(bg);
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(
            ViewGroup.LayoutParams.WRAP_CONTENT,
            dp(32)
        );
        lp.leftMargin = dp(5);
        b.setLayoutParams(lp);
        return b;
    }

    private View buildHardwareNightOverlay() {
        TextView tv = new TextView(this);
        tv.setBackgroundColor(Color.parseColor("#FA000000"));
        tv.setTextColor(Color.parseColor("#475569"));
        tv.setGravity(Gravity.CENTER);
        tv.setTextSize(TypedValue.COMPLEX_UNIT_SP, 13f);
        tv.setPadding(dp(24), dp(24), dp(24), dp(24));
        tv.setText("\uD83C\uDF19 Ch\u1EBF \u0111\u1ED9 Treo M\u00E1y OLED 1% \u0111ang b\u1EADt\nKAV Video Pro v\u1EABn \u0111ang ch\u1EA1y x2 t\u1EAFt ti\u1EBFng & ki\u1EC3m tra \u0111\u1EE7 100% KAV.\n\n(Ch\u1EA1m \u0111\u00FAp m\u00E0n h\u00ECnh \u0111\u1EC3 s\u00E1ng l\u1EA1i)");
        tv.setVisibility(View.GONE);
        tv.setOnTouchListener((v, event) -> {
            if (event.getAction() == MotionEvent.ACTION_DOWN) {
                long now = System.currentTimeMillis();
                if (now - lastOverlayTapMs < 450L) {
                    setHardwareNightDim(false);
                }
                lastOverlayTapMs = now;
            }
            return true;
        });
        return tv;
    }

    private void setHardwareNightDim(boolean enable) {
        isHardwareDimmed = enable;
        mainHandler.post(() -> {
            Window win = getWindow();
            WindowManager.LayoutParams attrs = win.getAttributes();
            attrs.screenBrightness = enable ? 0.01f : WindowManager.LayoutParams.BRIGHTNESS_OVERRIDE_NONE;
            win.setAttributes(attrs);
            if (hardwareNightOverlay != null) {
                hardwareNightOverlay.setVisibility(enable ? View.VISIBLE : View.GONE);
            }
            if (enable) {
                Toast.makeText(this, "Ch\u1EA1m \u0111\u00FAp m\u00E0n h\u00ECnh \u0111\u1EC3 b\u1EADt s\u00E1ng l\u1EA1i!", Toast.LENGTH_SHORT).show();
            }
        });
    }

    @SuppressLint({"SetJavaScriptEnabled", "AddJavascriptInterface"})
    private void configureWebView(WebView wv) {
        WebSettings ws = wv.getSettings();
        ws.setJavaScriptEnabled(true);
        ws.setDomStorageEnabled(true);
        ws.setDatabaseEnabled(true);
        ws.setMediaPlaybackRequiresUserGesture(false);
        ws.setUserAgentString(DESKTOP_CHROME_UA);
        ws.setUseWideViewPort(true);
        ws.setLoadWithOverviewMode(true);
        ws.setBuiltInZoomControls(true);
        ws.setDisplayZoomControls(false);

        CookieManager cm = CookieManager.getInstance();
        cm.setAcceptCookie(true);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.LOLLIPOP) {
            cm.setAcceptThirdPartyCookies(wv, true);
        }

        wv.addJavascriptInterface(new NativeBridge(), "KAVNativeAndroid");

        wv.setWebChromeClient(new WebChromeClient() {
            @Override
            public void onProgressChanged(WebView view, int newProgress) {
                if (progressBar != null) {
                    progressBar.setVisibility(newProgress < 100 ? View.VISIBLE : View.GONE);
                    progressBar.setProgress(newProgress);
                }
                if (isKhanUrl(view.getUrl())) {
                    injectEarlyBridge();
                }
            }
        });

        wv.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                return false;
            }

            @Override
            public void onPageStarted(WebView view, String url, android.graphics.Bitmap favicon) {
                super.onPageStarted(view, url, favicon);
                if (isKhanUrl(url)) injectEarlyBridge();
            }

            @Override
            public void doUpdateVisitedHistory(WebView view, String url, boolean isReload) {
                super.doUpdateVisitedHistory(view, url, isReload);
                if (isKhanUrl(url)) injectAllPayloads();
            }

            @Override
            public void onPageFinished(WebView view, String url) {
                super.onPageFinished(view, url);
                CookieManager.getInstance().flush();
                if (isKhanUrl(url)) injectAllPayloads();
            }
        });
    }

    private boolean isKhanUrl(String url) {
        return url != null && url.contains("khanacademy.org");
    }

    private void injectEarlyBridge() {
        if (webView != null && earlyBridgePayload != null) {
            webView.evaluateJavascript(earlyBridgePayload, null);
        }
    }

    private void injectAllPayloads() {
        injectEarlyBridge();
        if (webView != null && bundledControllerPayload != null) {
            webView.evaluateJavascript(bundledControllerPayload, null);
        }
    }

    private String readAssetString(String name) {
        try (InputStream is = getAssets().open(name);
             ByteArrayOutputStream bos = new ByteArrayOutputStream()) {
            byte[] buf = new byte[8192];
            int r;
            while ((r = is.read(buf)) != -1) bos.write(buf, 0, r);
            return new String(bos.toByteArray(), StandardCharsets.UTF_8);
        } catch (Exception e) {
            return "";
        }
    }

    private void loadAssetPayloads() {
        earlyBridgePayload = readAssetString("kav_video_bridge.js");
        bundledControllerPayload = readAssetString("kav_video_bundle.js");
    }

    @SuppressLint("WakelockTimeout")
    private void acquireCpuWakeLock() {
        try {
            PowerManager pm = (PowerManager) getSystemService(Context.POWER_SERVICE);
            if (pm != null && cpuWakeLock == null) {
                cpuWakeLock = pm.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "KAVVideoPro::WakeLock");
                cpuWakeLock.acquire();
            }
        } catch (Exception ignored) {}
    }

    private int dp(float v) {
        return Math.round(TypedValue.applyDimension(TypedValue.COMPLEX_UNIT_DIP, v, getResources().getDisplayMetrics()));
    }

    public class NativeBridge {
        @SuppressLint("HardwareIds")
        @JavascriptInterface
        public String getHardwareDeviceId() {
            try {
                String aid = Settings.Secure.getString(getContentResolver(), Settings.Secure.ANDROID_ID);
                if (aid != null && !aid.isEmpty()) return aid + "_" + Build.MODEL;
            } catch (Exception ignored) {}
            return Build.BOARD + "_" + Build.MODEL + "_" + Build.FINGERPRINT;
        }

        @JavascriptInterface
        public void setKeepAwake(boolean keep) {
            mainHandler.post(() -> {
                if (keep) getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
                else getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
            });
        }

        @JavascriptInterface
        public void setNightDim(boolean dim) {
            setHardwareNightDim(dim);
        }
    }

    @Override
    public void onBackPressed() {
        if (isHardwareDimmed) {
            setHardwareNightDim(false);
            return;
        }
        if (webView != null && webView.canGoBack()) {
            webView.goBack();
            return;
        }
        super.onBackPressed();
    }

    @Override
    protected void onDestroy() {
        mainHandler.removeCallbacksAndMessages(null);
        if (cpuWakeLock != null && cpuWakeLock.isHeld()) {
            try { cpuWakeLock.release(); } catch (Exception ignored) {}
        }
        if (webView != null) webView.destroy();
        super.onDestroy();
    }
}
