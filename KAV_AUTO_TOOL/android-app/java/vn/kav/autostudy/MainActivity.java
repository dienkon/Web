package vn.kav.autostudy;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.app.AlertDialog;
import android.content.Context;
import android.content.Intent;
import android.graphics.Bitmap;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.os.PowerManager;
import android.provider.Settings;
import android.util.TypedValue;
import android.view.Gravity;
import android.view.KeyEvent;
import android.view.MotionEvent;
import android.view.View;
import android.view.ViewGroup;
import android.view.Window;
import android.view.WindowManager;
import android.view.inputmethod.EditorInfo;
import android.view.inputmethod.InputConnection;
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

import java.io.BufferedReader;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;

public class MainActivity extends Activity {

    private static final String DEFAULT_URL =
        "https://vi.khanacademy.org/math/toan-lop-12-viet-nam/x25f2cdba93ea2a96:nguyen-ham-va-tich-phan-toan-lop-12-kntt/x25f2cdba93ea2a96:nguyen-ham-toan-lop-12-kntt/e/intro-to-integration";
    private static final String LOGIN_URL =
        "https://vi.khanacademy.org/login";
    private static final String DESKTOP_CHROME_UA =
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36";

    private WebView webView;
    private ProgressBar progressBar;
    private View hardwareNightOverlay;
    private PowerManager.WakeLock cpuWakeLock;
    private final Handler mainHandler = new Handler(Looper.getMainLooper());
    private String earlyBridgePayload = null;
    private String bundledAutoPayload = null;
    private boolean isHardwareDimmed = false;
    private long lastOverlayTapMs = 0L;

    private final Runnable injectionWatchdog = new Runnable() {
        @Override
        public void run() {
            if (webView != null) {
                String url = webView.getUrl();
                if (isKhanAcademyUrl(url)) {
                    injectAutoControllerIfMissing();
                }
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
            win.setStatusBarColor(Color.parseColor("#0B1120"));
            win.setNavigationBarColor(Color.parseColor("#0B1120"));
        }

        acquireCpuWakeLock();
        prepareBundledScript();

        FrameLayout rootFrame = new FrameLayout(this);
        rootFrame.setBackgroundColor(Color.parseColor("#0F172A"));

        LinearLayout mainColumn = new LinearLayout(this);
        mainColumn.setOrientation(LinearLayout.VERTICAL);
        mainColumn.setLayoutParams(new FrameLayout.LayoutParams(
            ViewGroup.LayoutParams.MATCH_PARENT,
            ViewGroup.LayoutParams.MATCH_PARENT
        ));

        LinearLayout topBar = buildNativeTopBar();
        mainColumn.addView(topBar);

        progressBar = new ProgressBar(this, null, android.R.attr.progressBarStyleHorizontal);
        progressBar.setMax(100);
        progressBar.setLayoutParams(new LinearLayout.LayoutParams(
            ViewGroup.LayoutParams.MATCH_PARENT,
            dp(3)
        ));
        progressBar.setVisibility(View.GONE);
        mainColumn.addView(progressBar);

        webView = new WebView(this);
        webView.setFocusable(true);
        webView.setFocusableInTouchMode(true);
        LinearLayout.LayoutParams wvParams = new LinearLayout.LayoutParams(
            ViewGroup.LayoutParams.MATCH_PARENT,
            0,
            1.0f
        );
        webView.setLayoutParams(wvParams);
        configureWebView(webView);
        mainColumn.addView(webView);

        rootFrame.addView(mainColumn);

        hardwareNightOverlay = buildHardwareNightOverlay();
        rootFrame.addView(hardwareNightOverlay);

        setContentView(rootFrame);

        webView.loadUrl(DEFAULT_URL);
        mainHandler.postDelayed(injectionWatchdog, 2200);
    }

    private LinearLayout buildNativeTopBar() {
        LinearLayout bar = new LinearLayout(this);
        bar.setOrientation(LinearLayout.HORIZONTAL);
        bar.setGravity(Gravity.CENTER_VERTICAL);
        bar.setBackgroundColor(Color.parseColor("#0B1120"));
        bar.setPadding(dp(10), dp(6), dp(8), dp(6));
        bar.setLayoutParams(new LinearLayout.LayoutParams(
            ViewGroup.LayoutParams.MATCH_PARENT,
            dp(48)
        ));

        TextView title = new TextView(this);
        title.setText("\uD83D\uDC51 KAV v7.4");
        title.setTextColor(Color.parseColor("#34D399"));
        title.setTextSize(TypedValue.COMPLEX_UNIT_SP, 14f);
        title.setTypeface(Typeface.DEFAULT_BOLD);
        LinearLayout.LayoutParams titleLp = new LinearLayout.LayoutParams(
            0,
            ViewGroup.LayoutParams.WRAP_CONTENT,
            1.0f
        );
        title.setLayoutParams(titleLp);
        bar.addView(title);

        Button modeBtn = createChipButton("\uD83D\uDCDA L\u1ED9 tr\u00ECnh", "#1E293B", "#7DD3FC");
        modeBtn.setOnClickListener(v -> showCourseModeDialog());
        bar.addView(modeBtn);

        Button fastBtn = createChipButton("\u26A1 Ngay", "#065F46", "#A7F3D0");
        fastBtn.setOnClickListener(v -> {
            if (webView != null) {
                webView.evaluateJavascript(
                    "window.KAVController && window.KAVController.skipWait();",
                    null
                );
                Toast.makeText(this, "\u26A1 Gi\u1EA3i ngay c\u00E2u hi\u1EC7n t\u1EA1i!", Toast.LENGTH_SHORT).show();
            }
        });
        bar.addView(fastBtn);

        Button nextExBtn = createChipButton("\u23ED K\u1EBF", "#1E3A8A", "#BFDBFE");
        nextExBtn.setOnClickListener(v -> {
            if (webView != null) {
                webView.evaluateJavascript(
                    "window.KAVController && window.KAVController.hopNextExercise();",
                    null
                );
            }
        });
        bar.addView(nextExBtn);

        Button dimBtn = createChipButton("\uD83C\uDF19 Treo \u0111\u00EAm", "#3F3F46", "#FDE047");
        dimBtn.setOnClickListener(v -> setHardwareNightDim(!isHardwareDimmed));
        bar.addView(dimBtn);

        return bar;
    }

    private Button createChipButton(String text, String bgHex, String fgHex) {
        Button btn = new Button(this);
        btn.setAllCaps(false);
        btn.setText(text);
        btn.setTextColor(Color.parseColor(fgHex));
        btn.setTextSize(TypedValue.COMPLEX_UNIT_SP, 11.5f);
        btn.setTypeface(Typeface.DEFAULT_BOLD);
        btn.setPadding(dp(8), dp(2), dp(8), dp(2));
        btn.setMinimumWidth(0);
        btn.setMinWidth(0);
        btn.setMinimumHeight(0);
        btn.setMinHeight(0);

        GradientDrawable gd = new GradientDrawable();
        gd.setColor(Color.parseColor(bgHex));
        gd.setCornerRadius(dp(8));
        gd.setStroke(dp(1), Color.parseColor("#334155"));
        btn.setBackground(gd);

        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(
            ViewGroup.LayoutParams.WRAP_CONTENT,
            dp(32)
        );
        lp.leftMargin = dp(4);
        btn.setLayoutParams(lp);
        return btn;
    }

    private View buildHardwareNightOverlay() {
        FrameLayout veil = new FrameLayout(this);
        veil.setBackgroundColor(Color.parseColor("#F5000000"));
        veil.setVisibility(View.GONE);
        veil.setClickable(true);
        veil.setFocusable(true);
        veil.setLayoutParams(new FrameLayout.LayoutParams(
            ViewGroup.LayoutParams.MATCH_PARENT,
            ViewGroup.LayoutParams.MATCH_PARENT
        ));

        TextView hint = new TextView(this);
        hint.setText(
            "\uD83C\uDF19 CH\u1EBE \u0110\u1ED8 TREO M\u00C1Y KAV v7.4 (0 G\u1EE2I \u00DD \u2022 KEY T\u0128NH 0-READ)\n\n" +
            "\u2022 \u0110\u00E8n n\u1EC1n ph\u1EA7n c\u1EE9ng \u0111\u00E3 h\u1EA1 xu\u1ED1ng 1% & kh\u00F3a ch\u1ED1ng t\u1EAFt m\u00E1y\n" +
            "\u2022 App v\u1EABn \u0111ang t\u1EF1 gi\u1EA3i b\u00E0i / xem video 100% b\u00EAn d\u01B0\u1EDBi\n\n" +
            "\uD83D\uDC49 Ch\u1EA1m \u0111\u00FAp (2 l\u1EA7n) v\u00E0o m\u00E0n h\u00ECnh \u0111\u1EC3 b\u1EADt s\u00E1ng l\u1EA1i"
        );
        hint.setTextColor(Color.parseColor("#64748B"));
        hint.setTextSize(TypedValue.COMPLEX_UNIT_SP, 13.5f);
        hint.setGravity(Gravity.CENTER);
        hint.setPadding(dp(28), dp(28), dp(28), dp(28));
        FrameLayout.LayoutParams hLp = new FrameLayout.LayoutParams(
            ViewGroup.LayoutParams.MATCH_PARENT,
            ViewGroup.LayoutParams.WRAP_CONTENT,
            Gravity.CENTER
        );
        veil.addView(hint, hLp);

        veil.setOnTouchListener((v, event) -> {
            if (event.getAction() == MotionEvent.ACTION_DOWN) {
                long now = System.currentTimeMillis();
                if (now - lastOverlayTapMs < 480) {
                    setHardwareNightDim(false);
                } else {
                    lastOverlayTapMs = now;
                    Toast.makeText(
                        MainActivity.this,
                        "Ch\u1EA1m th\u00EAm 1 l\u1EA7n n\u1EEFa \u0111\u1EC3 m\u1EDF s\u00E1ng m\u00E0n h\u00ECnh",
                        Toast.LENGTH_SHORT
                    ).show();
                }
            }
            return true;
        });

        return veil;
    }

    private void showCourseModeDialog() {
        final String[] items = new String[] {
            "\uD83D\uDD12 M\u1EB7c \u0111\u1ECBnh: Kh\u00F3a b\u00E0i/video \u0111ang m\u1EDF",
            "\u23F1\uFE0F Auto C\u00E0y Th\u1EDDi Gian (L\u1EB7p v\u00F4 h\u1EA1n Nguy\u00EAn h\u00E0m g\u1ED1c \u2022 0\u20131s)",
            "\uD83D\uDC51 Tinh th\u00F4ng FULL To\u00E1n 12 (B\u00E0i t\u1EADp + Quiz + Ki\u1EC3m tra)",
            "\uD83C\uDF1F H\u1ECDc tr\u1ECDn g\u00F3i A\u2013Z (Video + \u00D4n t\u1EADp + B\u00E0i t\u1EADp + Thi = 91 m\u1EE5c)",
            "\uD83D\uDCD6 Auto l\u01B0\u1EDBt 11 B\u00E0i \u00F4n t\u1EADp To\u00E1n 12 (l\u00EAn % KAV)",
            "\uD83C\uDFAC Auto Xem Video 100% to\u00E0n kh\u00F3a (46 video li\u00EAn ti\u1EBFp)",
            "\uD83C\uDF93 Gi\u1EA3i 100% to\u00E0n b\u1ED9 25 B\u00E0i luy\u1EC7n t\u1EADp (0 G\u1EE3i \u00FD)",
            "\uD83D\uDCD8 Tinh th\u00F4ng Ch\u01B0\u01A1ng 3: Nguy\u00EAn h\u00E0m & T\u00EDch ph\u00E2n",
            "\uD83D\uDCD7 Tinh th\u00F4ng Ch\u01B0\u01A1ng 1: \u1EE8ng d\u1EE5ng \u0111\u1EA1o h\u00E0m",
            "\uD83D\uDCD9 Tinh th\u00F4ng Ch\u01B0\u01A1ng 4: X\u00E1c su\u1EA5t c\u00F3 \u0111i\u1EC1u ki\u1EC7n",
            "\uD83D\uDD11 M\u1EDF trang \u0110\u0103ng nh\u1EADp Khan Academy",
            "\uD83D\uDD04 T\u1EA3i l\u1EA1i trang hi\u1EC7n t\u1EA1i"
        };

        new AlertDialog.Builder(this)
            .setTitle("Ch\u1ECDn l\u1ED9 tr\u00ECnh t\u1EF1 h\u1ECDc KAV Pro v7.4")
            .setItems(items, (dialog, which) -> {
                if (webView == null) return;
                switch (which) {
                    case 0:
                        applyJsScope("single_current", "solve_100_mastery");
                        break;
                    case 1:
                        applyJsScope("time_farm_integral", "time_farm_integral");
                        webView.loadUrl(DEFAULT_URL);
                        break;
                    case 2:
                        applyJsScope("mastery_full_toan12", "solve_100_mastery");
                        webView.evaluateJavascript("window.KAVController && window.KAVController.hopNextExercise();", null);
                        break;
                    case 3:
                        applyJsScope("all_items_toan12", "solve_100_mastery");
                        webView.evaluateJavascript("window.KAVController && window.KAVController.hopNextExercise();", null);
                        break;
                    case 4:
                        applyJsScope("articles_toan12", "article_auto_100");
                        webView.evaluateJavascript("window.KAVController && window.KAVController.hopNextExercise();", null);
                        break;
                    case 5:
                        applyJsScope("videos_toan12", "video_auto_100");
                        webView.evaluateJavascript("window.KAVController && window.KAVController.hopNextExercise();", null);
                        break;
                    case 6:
                        applyJsScope("full_toan12", "solve_100_mastery");
                        webView.evaluateJavascript("window.KAVController && window.KAVController.hopNextExercise();", null);
                        break;
                    case 7:
                        applyJsScope("chapter_3", "solve_100_mastery");
                        webView.evaluateJavascript("window.KAVController && window.KAVController.hopNextExercise();", null);
                        break;
                    case 8:
                        applyJsScope("chapter_1", "solve_100_mastery");
                        webView.evaluateJavascript("window.KAVController && window.KAVController.hopNextExercise();", null);
                        break;
                    case 9:
                        applyJsScope("chapter_4", "solve_100_mastery");
                        webView.evaluateJavascript("window.KAVController && window.KAVController.hopNextExercise();", null);
                        break;
                    case 10:
                        webView.loadUrl(LOGIN_URL);
                        break;
                    case 11:
                        webView.reload();
                        break;
                }
            })
            .setNegativeButton("\u0110\u00F3ng", null)
            .show();
    }

    private void applyJsScope(String scope, String mode) {
        if (webView == null) return;
        String js =
            "try {" +
            "  const raw = localStorage.getItem('kavState_v7') || localStorage.getItem('kavState_v6') || localStorage.getItem('kavState_v5');" +
            "  const st = raw ? JSON.parse(raw) : {};" +
            "  st.playlistScope = '" + scope + "';" +
            "  st.mode = '" + mode + "';" +
            "  st.isRunning = true;" +
            "  st.require100Percent = true;" +
            "  st.currentExLoops = 0;" +
            "  localStorage.setItem('kavState_v7', JSON.stringify(st));" +
            "  localStorage.setItem('kavState_v6', JSON.stringify(st));" +
            "  if (window.KAVController) window.KAVController.setScope('" + scope + "');" +
            "} catch(e) {}";
        webView.evaluateJavascript(js, null);
        Toast.makeText(this, "\u0110\u00E3 b\u1EADt l\u1ED9 tr\u00ECnh: " + scope, Toast.LENGTH_SHORT).show();
    }

    @SuppressLint({"SetJavaScriptEnabled", "AddJavascriptInterface"})
    private void configureWebView(WebView wv) {
        WebSettings ws = wv.getSettings();
        ws.setJavaScriptEnabled(true);
        ws.setDomStorageEnabled(true);
        ws.setDatabaseEnabled(true);
        ws.setJavaScriptCanOpenWindowsAutomatically(true);
        ws.setMediaPlaybackRequiresUserGesture(false);
        ws.setLoadWithOverviewMode(true);
        ws.setUseWideViewPort(true);
        ws.setBuiltInZoomControls(true);
        ws.setDisplayZoomControls(false);
        ws.setMixedContentMode(WebSettings.MIXED_CONTENT_COMPATIBILITY_MODE);

        // Use Desktop Chrome UA so Perseus enables full desktop MathQuill keyboard input (no mobile keypad lock)
        // AND Google Sign-In works cleanly without WebView '; wv' block!
        ws.setUserAgentString(DESKTOP_CHROME_UA);

        CookieManager cm = CookieManager.getInstance();
        cm.setAcceptCookie(true);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.LOLLIPOP) {
            cm.setAcceptThirdPartyCookies(wv, true);
        }

        wv.addJavascriptInterface(new NativeBridge(), "KAVNativeAndroid");

        wv.setWebChromeClient(new WebChromeClient() {
            @Override
            public void onProgressChanged(WebView view, int newProgress) {
                if (newProgress <= 45 && view != null && isKhanAcademyUrl(view.getUrl())) {
                    injectEarlyBridgeIfMissing();
                }
                if (progressBar == null) return;
                if (newProgress >= 100) {
                    progressBar.setVisibility(View.GONE);
                } else {
                    progressBar.setVisibility(View.VISIBLE);
                    progressBar.setProgress(newProgress);
                }
            }
        });

        wv.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri uri = request.getUrl();
                if (uri == null) return false;
                String scheme = uri.getScheme();
                if ("http".equalsIgnoreCase(scheme) || "https".equalsIgnoreCase(scheme)) {
                    return false;
                }
                return true;
            }

            @Override
            public void onPageStarted(WebView view, String url, Bitmap favicon) {
                super.onPageStarted(view, url, favicon);
                if (isKhanAcademyUrl(url)) {
                    injectEarlyBridgeIfMissing();
                    mainHandler.postDelayed(() -> injectAutoControllerIfMissing(), 250);
                }
            }

            @Override
            public void onPageFinished(WebView view, String url) {
                super.onPageFinished(view, url);
                CookieManager.getInstance().flush();
                if (isKhanAcademyUrl(url)) {
                    injectEarlyBridgeIfMissing();
                    injectAutoControllerIfMissing();
                }
            }

            @Override
            public void doUpdateVisitedHistory(WebView view, String url, boolean isReload) {
                super.doUpdateVisitedHistory(view, url, isReload);
                if (isKhanAcademyUrl(url)) {
                    injectEarlyBridgeIfMissing();
                    mainHandler.postDelayed(() -> injectAutoControllerIfMissing(), 600);
                }
            }
        });
    }

    private boolean isKhanAcademyUrl(String url) {
        if (url == null) return false;
        try {
            String host = Uri.parse(url).getHost();
            return host != null && (host.equals("khanacademy.org") || host.endsWith(".khanacademy.org"));
        } catch (Exception e) {
            return false;
        }
    }

    private void prepareBundledScript() {
        try {
            String css = readAssetUtf8("overlay.css");
            String videoCurriculum = readAssetUtf8("video_curriculum.js");
            String curriculum = readAssetUtf8("curriculum.js");
            String solver = readAssetUtf8("solver.js");
            String geminiSolver = readAssetUtf8("gemini_solver.js");
            String licenseGuard = readAssetUtf8("license_guard.js");
            String bridge = readAssetUtf8("page_bridge.js");
            String content = readAssetUtf8("content.js");

            String escapedCss = css
                .replace("\\", "\\\\")
                .replace("\"", "\\\"")
                .replace("\r", "")
                .replace("\n", "\\n");

            earlyBridgePayload = bridge;

            bundledAutoPayload =
                "(function(){\n" +
                "  function ensureKavStyle() {\n" +
                "    if (document.getElementById('kav-apk-style')) return;\n" +
                "    var target = document.head || document.documentElement;\n" +
                "    if (!target) { setTimeout(ensureKavStyle, 60); return; }\n" +
                "    var st = document.createElement('style');\n" +
                "    st.id = 'kav-apk-style';\n" +
                "    st.textContent = \"" + escapedCss + "\";\n" +
                "    target.appendChild(st);\n" +
                "  }\n" +
                "  ensureKavStyle();\n" +
                videoCurriculum + "\n" +
                curriculum + "\n" +
                solver + "\n" +
                geminiSolver + "\n" +
                licenseGuard + "\n" +
                bridge + "\n" +
                content + "\n" +
                "})();";
        } catch (Exception e) {
            earlyBridgePayload = null;
            bundledAutoPayload = null;
        }
    }

    private void injectEarlyBridgeIfMissing() {
        if (webView == null || earlyBridgePayload == null) return;
        webView.evaluateJavascript(
            "(function(){ return Boolean(window.__KAV_PAGE_BRIDGE_LOADED__); })();",
            result -> {
                if (!"true".equals(result) && webView != null) {
                    webView.evaluateJavascript(earlyBridgePayload, null);
                }
            }
        );
    }

    private void injectAutoControllerIfMissing() {
        if (webView == null || bundledAutoPayload == null) return;
        webView.evaluateJavascript(
            "(function(){ return Boolean(window.__KAV_CONTENT_LOADED__); })();",
            result -> {
                if (!"true".equals(result) && webView != null) {
                    webView.evaluateJavascript(bundledAutoPayload, null);
                }
            }
        );
    }

    private String readAssetUtf8(String assetName) throws Exception {
        try (InputStream is = getAssets().open(assetName);
             ByteArrayOutputStream bos = new ByteArrayOutputStream()) {
            byte[] buf = new byte[8192];
            int r;
            while ((r = is.read(buf)) != -1) {
                bos.write(buf, 0, r);
            }
            return new String(bos.toByteArray(), StandardCharsets.UTF_8);
        }
    }

    private void setHardwareNightDim(boolean enable) {
        isHardwareDimmed = enable;
        Window win = getWindow();
        WindowManager.LayoutParams lp = win.getAttributes();
        lp.screenBrightness = enable ? 0.01f : WindowManager.LayoutParams.BRIGHTNESS_OVERRIDE_NONE;
        win.setAttributes(lp);
        if (hardwareNightOverlay != null) {
            hardwareNightOverlay.setVisibility(enable ? View.VISIBLE : View.GONE);
        }
    }

    @SuppressLint("WakelockTimeout")
    private void acquireCpuWakeLock() {
        try {
            PowerManager pm = (PowerManager) getSystemService(Context.POWER_SERVICE);
            if (pm != null && (cpuWakeLock == null || !cpuWakeLock.isHeld())) {
                cpuWakeLock = pm.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "KAVAutoStudy::StudyWakeLock");
                cpuWakeLock.acquire();
            }
        } catch (Exception ignored) {}
    }

    private int dp(float val) {
        return Math.round(
            TypedValue.applyDimension(
                TypedValue.COMPLEX_UNIT_DIP,
                val,
                getResources().getDisplayMetrics()
            )
        );
    }

    private class NativeBridge {
        @JavascriptInterface
        public void setKeepScreenOn(final boolean keepOn) {
            mainHandler.post(() -> {
                if (keepOn) {
                    getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
                } else {
                    getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
                }
            });
        }

        @JavascriptInterface
        public void setNightDim(final boolean dim) {
            mainHandler.post(() -> setHardwareNightDim(dim));
        }

        /**
         * Commits text via Android's native OS InputConnection (exact Gboard IME behavior).
         */
        @JavascriptInterface
        public void nativeCommitText(final String text) {
            mainHandler.post(() -> {
                if (webView == null || text == null) return;
                try {
                    webView.requestFocus();
                    InputConnection ic = webView.onCreateInputConnection(new EditorInfo());
                    if (ic != null) {
                        ic.deleteSurroundingText(64, 64);
                        ic.commitText(text, 1);
                    }
                } catch (Exception ignored) {}
            });
        }

        /**
         * Dispatches real Android OS KEYCODE_ENTER + IME_ACTION_DONE into WebView
         * so Perseus / MathQuill immediately commits & submits the typed expression!
         */
        @JavascriptInterface
        public void nativeSendEnter() {
            mainHandler.post(() -> {
                if (webView == null) return;
                try {
                    webView.requestFocus();
                    InputConnection ic = webView.onCreateInputConnection(new EditorInfo());
                    if (ic != null) {
                        ic.performEditorAction(EditorInfo.IME_ACTION_DONE);
                        ic.sendKeyEvent(new KeyEvent(KeyEvent.ACTION_DOWN, KeyEvent.KEYCODE_ENTER));
                        ic.sendKeyEvent(new KeyEvent(KeyEvent.ACTION_UP, KeyEvent.KEYCODE_ENTER));
                    }
                    webView.dispatchKeyEvent(new KeyEvent(KeyEvent.ACTION_DOWN, KeyEvent.KEYCODE_ENTER));
                    webView.dispatchKeyEvent(new KeyEvent(KeyEvent.ACTION_UP, KeyEvent.KEYCODE_ENTER));
                } catch (Exception ignored) {}
            });
        }

        /**
         * Stable hardware Device ID (Settings.Secure.ANDROID_ID) for strict 1-Key-1-Device Firestore locking.
         */
        @SuppressLint("HardwareIds")
        @JavascriptInterface
        public String getHardwareDeviceId() {
            try {
                String aid = Settings.Secure.getString(getContentResolver(), Settings.Secure.ANDROID_ID);
                if (aid != null && aid.length() >= 6) {
                    return aid + "|" + Build.MANUFACTURER + "|" + Build.MODEL;
                }
            } catch (Exception ignored) {}
            return Build.FINGERPRINT != null ? Build.FINGERPRINT : "android-unknown";
        }

        /**
         * Opens DkTEST Buy Key storefront in the phone's external browser so users can log in and buy easily.
         */
        @JavascriptInterface
        public void openExternalUrl(final String url) {
            if (url == null || !(url.startsWith("https://") || url.startsWith("http://"))) return;
            mainHandler.post(() -> {
                try {
                    Intent intent = new Intent(Intent.ACTION_VIEW, Uri.parse(url));
                    startActivity(intent);
                } catch (Exception e) {
                    if (webView != null) webView.loadUrl(url);
                }
            });
        }

        /**
         * Native HTTPS JSON POST proxy strictly allowlisted to DkTEST Firestore KAV Key endpoints.
         * Completely bypasses Khan Academy's WebView CSP/CORS restrictions on Android!
         */
        @JavascriptInterface
        public String nativePostJson(final String urlStr, final String jsonBody) {
            if (urlStr == null || !urlStr.startsWith("https://dk-test-v3.vercel.app/api/kav-keys/")) {
                return "{\"ok\":false,\"status\":403,\"data\":{\"reason\":\"Blocked host\"}}";
            }
            HttpURLConnection conn = null;
            try {
                URL url = new URL(urlStr);
                conn = (HttpURLConnection) url.openConnection();
                conn.setRequestMethod("POST");
                conn.setConnectTimeout(15000);
                conn.setReadTimeout(15000);
                conn.setDoOutput(true);
                conn.setRequestProperty("Content-Type", "application/json; charset=UTF-8");
                conn.setRequestProperty("Accept", "application/json");
                byte[] out = (jsonBody != null ? jsonBody : "{}").getBytes(StandardCharsets.UTF_8);
                try (OutputStream os = conn.getOutputStream()) {
                    os.write(out);
                }
                int code = conn.getResponseCode();
                InputStream is = (code >= 200 && code < 400) ? conn.getInputStream() : conn.getErrorStream();
                StringBuilder sb = new StringBuilder();
                if (is != null) {
                    try (BufferedReader br = new BufferedReader(new InputStreamReader(is, StandardCharsets.UTF_8))) {
                        String line;
                        while ((line = br.readLine()) != null) sb.append(line);
                    }
                }
                String body = sb.toString().trim();
                if (!body.startsWith("{") && !body.startsWith("[")) {
                    body = "null";
                }
                boolean ok = code >= 200 && code < 300;
                return "{\"ok\":" + ok + ",\"status\":" + code + ",\"data\":" + body + "}";
            } catch (Exception e) {
                return "{\"ok\":false,\"status\":0,\"networkError\":true,\"data\":null}";
            } finally {
                if (conn != null) conn.disconnect();
            }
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
    protected void onPause() {
        super.onPause();
        try {
            CookieManager.getInstance().flush();
        } catch (Exception ignored) {}
    }

    @Override
    protected void onDestroy() {
        mainHandler.removeCallbacksAndMessages(null);
        if (cpuWakeLock != null && cpuWakeLock.isHeld()) {
            try {
                cpuWakeLock.release();
            } catch (Exception ignored) {}
        }
        if (webView != null) {
            webView.destroy();
        }
        super.onDestroy();
    }
}
