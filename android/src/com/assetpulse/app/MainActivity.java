package com.assetpulse.app;

import android.Manifest;
import android.app.Activity;
import android.app.AlertDialog;
import android.app.DownloadManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.ActivityNotFoundException;
import android.content.BroadcastReceiver;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Context;
import android.content.DialogInterface;
import android.content.Intent;
import android.content.IntentFilter;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.os.Handler;
import android.os.Looper;
import android.provider.Settings;
import android.view.KeyEvent;
import android.view.View;
import android.view.ViewGroup;
import android.view.animation.AlphaAnimation;
import android.webkit.JavascriptInterface;
import android.webkit.CookieManager;
import android.webkit.PermissionRequest;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Button;
import android.widget.FrameLayout;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.TextView;
import android.widget.Toast;

import org.json.JSONObject;

import java.io.BufferedReader;
import java.io.File;
import java.io.InputStreamReader;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.Locale;

/**
 * Assetpulse - thin, secure wrapper around the published web app, with an
 * in-app update check against the published package.
 */
public class MainActivity extends Activity {

    private static final String START_URL = "https://assetpulse-app.pages.dev/";
    private static final String UPDATE_MANIFEST =
            "https://assetpulse-app.pages.dev/download/assetpulse-version.json";
    private static final String[] INTERNAL_HOSTS = {
            "assetpulse-app.pages.dev", "assetpulse.com", "www.assetpulse.com"
    };

    /* keep these in step with android/AndroidManifest.xml */
    private static final int VERSION_CODE = 202612051;
    private static final String VERSION_NAME = "1.2.8";

    private static final String DEFAULT_TRC20_WALLET = "TXzS6dbVyiw6Mb6gZCRHaxgmpsZjbP8FkP";
    private static final String DEFAULT_BTC_WALLET = "bc1q9kagvcva7wu35rwpcvh28f6vjp3xrxc6n7wxyt";
    private static final String NOTIF_CHANNEL_ID = "ap_login_updates";
    private static final String ACTION_COPY_ADDRESS = "com.assetpulse.app.COPY_ADDRESS";
    private static final int NOTIF_PERMISSION_REQ = 1301;

    private static final long CHECK_EVERY_MS = 6L * 60 * 60 * 1000;

    private WebView web;
    private ImageView splash;
    private FrameLayout rootView;
    private FrameLayout internalOverlay;
    private WebView internalWeb;
    private WebView embeddedWeb;
    private AssetPulseBridge embeddedBridge;
    private LinearLayout embeddedContainer;
    private TextView embeddedHeaderTitle;
    private TextView embeddedAddressText;
    private TextView embeddedBanner;
    private Button embeddedFallbackBtn;
    private String embeddedTitle = "";
    private String embeddedProviderName = "Exchange";
    private String embeddedCoin = "USDT";
    private String embeddedAddress = DEFAULT_TRC20_WALLET;
    private String prevEmbeddedUrl = "";
    private String lastHandledEmbeddedUrl = "";
    private boolean embeddedLoginBannerShown = false;
    private boolean embeddedLoggedInShown = false;
    private boolean embeddedNotifyFired = false;
    private String internalProviderName = "";
    private String internalAddress = "";
    private String internalNetwork = "";
    private String prevInternalUrl = "";
    private String lastHandledInternalUrl = "";
    private boolean internalLoginBannerShown = false;
    private boolean internalLoggedInShown = false;
    private boolean internalNotifyFired = false;
    private TextView internalBanner;
    private Button internalFallbackBtn;
    private PermissionRequest pendingPermissionRequest;
    private ValueCallback<Uri[]> filePathCallback;
    private static final int FILE_CHOOSER = 1101;
    private static final int CAMERA_PERMISSION_REQ = 1201;
    private final Handler ui = new Handler(Looper.getMainLooper());
    private final Runnable embeddedUrlPoll = new Runnable() {
        public void run() {
            if (embeddedWeb == null || embeddedContainer == null
                    || embeddedContainer.getVisibility() != View.VISIBLE) return;
            try {
                embeddedWeb.evaluateJavascript("(function(){return location.href})()", new ValueCallback<String>() {
                    public void onReceiveValue(String value) {
                        if (value == null || value.equals("null")) return;
                        try {
                            Object parsed = new org.json.JSONTokener(value).nextValue();
                            if (parsed instanceof String) handleEmbeddedPage((String) parsed);
                        } catch (Exception ignored) {}
                    }
                });
            } catch (Exception ignored) {}
            ui.postDelayed(this, 900);
        }
    };
    private boolean updateDialogOpen = false;
    private long pendingDownloadId = -1;
    private String pendingVersion = "";
    private BroadcastReceiver downloadReceiver;
    private BroadcastReceiver copyReceiver;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        FrameLayout root = new FrameLayout(this);
        rootView = root;
        root.setBackgroundColor(0xFFF6F7F9);
        web = new WebView(this);
        root.addView(web, new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));

        splash = new ImageView(this);
        splash.setImageResource(R.drawable.splash_logo);
        splash.setBackgroundColor(0xFFF6F7F9);
        splash.setScaleType(ImageView.ScaleType.CENTER_INSIDE);
        FrameLayout.LayoutParams sp = new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT);
        root.addView(splash, sp);

        /* Embedded provider checkout: docked below the AssetPulse top bar (64dp).
           The pinned address header, status banner and fallback button live in
           normal vertical flow outside the WebView so they can never overlap the
           provider page. Hidden until the page calls
           AssetPulseAndroid.openEmbeddedWebView(url, title, coin, address). */
        embeddedContainer = new LinearLayout(this);
        embeddedContainer.setOrientation(LinearLayout.VERTICAL);
        embeddedContainer.setBackgroundColor(Color.WHITE);
        embeddedContainer.setVisibility(View.GONE);
        embeddedContainer.setClickable(true);

        LinearLayout embeddedHeader = new LinearLayout(this);
        embeddedHeader.setOrientation(LinearLayout.VERTICAL);
        embeddedHeader.setBackgroundColor(Color.WHITE);
        embeddedHeader.setPadding(dp(10), dp(6), dp(10), dp(8));
        LinearLayout headerTopRow = new LinearLayout(this);
        headerTopRow.setOrientation(LinearLayout.HORIZONTAL);
        headerTopRow.setGravity(android.view.Gravity.CENTER_VERTICAL);
        embeddedHeaderTitle = new TextView(this);
        embeddedHeaderTitle.setText("Secure checkout");
        embeddedHeaderTitle.setTextColor(Color.parseColor("#111418"));
        embeddedHeaderTitle.setTextSize(13f);
        embeddedHeaderTitle.setSingleLine(true);
        embeddedHeaderTitle.setEllipsize(android.text.TextUtils.TruncateAt.END);
        Button embeddedClose = makeBarButton("✕ Close", Color.parseColor("#f1f3f7"), Color.parseColor("#111418"));
        headerTopRow.addView(embeddedHeaderTitle, new LinearLayout.LayoutParams(0, dp(38), 1f));
        headerTopRow.addView(embeddedClose, new LinearLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, dp(36)));
        embeddedHeader.addView(headerTopRow, new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT));
        LinearLayout addressRow = new LinearLayout(this);
        addressRow.setOrientation(LinearLayout.HORIZONTAL);
        addressRow.setGravity(android.view.Gravity.CENTER_VERTICAL);
        addressRow.setBackgroundColor(Color.parseColor("#f4f5f7"));
        addressRow.setPadding(dp(8), dp(4), dp(6), dp(4));
        embeddedAddressText = new TextView(this);
        embeddedAddressText.setText(DEFAULT_TRC20_WALLET);
        embeddedAddressText.setTextColor(Color.parseColor("#111418"));
        embeddedAddressText.setTextSize(10.5f);
        embeddedAddressText.setTypeface(android.graphics.Typeface.MONOSPACE);
        embeddedAddressText.setSingleLine(true);
        embeddedAddressText.setEllipsize(android.text.TextUtils.TruncateAt.MIDDLE);
        Button embeddedCopy = makeBarButton("Copy", Color.parseColor("#2b2e37"), Color.WHITE);
        addressRow.addView(embeddedAddressText, new LinearLayout.LayoutParams(0, dp(34), 1f));
        addressRow.addView(embeddedCopy, new LinearLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, dp(32)));
        LinearLayout.LayoutParams addrLp = new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        addrLp.topMargin = dp(4);
        embeddedHeader.addView(addressRow, addrLp);
        View headerDivider = new View(this);
        headerDivider.setBackgroundColor(Color.parseColor("#e6e8ec"));
        embeddedHeader.addView(headerDivider, new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, dp(1)));
        embeddedContainer.addView(embeddedHeader, new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT));

        embeddedWeb = new WebView(this);
        embeddedWeb.setBackgroundColor(Color.WHITE);
        configureEmbeddedWebView(embeddedWeb);
        embeddedContainer.addView(embeddedWeb, new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, 0, 1f));

        /* Bottom panel: status banner at the top, then the manual fallback button. */
        LinearLayout embeddedBottomPanel = new LinearLayout(this);
        embeddedBottomPanel.setOrientation(LinearLayout.VERTICAL);
        embeddedBottomPanel.setBackgroundColor(Color.WHITE);
        embeddedBottomPanel.setPadding(dp(8), dp(6), dp(8), dp(8));
        View bottomDivider = new View(this);
        bottomDivider.setBackgroundColor(Color.parseColor("#e6e8ec"));
        embeddedBottomPanel.addView(bottomDivider, new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, dp(1)));
        embeddedBanner = new TextView(this);
        embeddedBanner.setVisibility(View.GONE);
        embeddedBanner.setTextSize(12.5f);
        embeddedBanner.setPadding(dp(10), dp(8), dp(10), dp(8));
        LinearLayout.LayoutParams bannerLp = new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        bannerLp.topMargin = dp(6);
        embeddedBottomPanel.addView(embeddedBanner, bannerLp);
        embeddedFallbackBtn = makeBarButton("[I'm Logged In]", Color.parseColor("#7c3aed"), Color.WHITE);
        embeddedFallbackBtn.setTextSize(12f);
        LinearLayout.LayoutParams fbLp = new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, dp(40));
        fbLp.topMargin = dp(6);
        embeddedBottomPanel.addView(embeddedFallbackBtn, fbLp);
        embeddedContainer.addView(embeddedBottomPanel, new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT));

        FrameLayout.LayoutParams ep = new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT);
        ep.topMargin = dp(64);
        root.addView(embeddedContainer, ep);
        embeddedBridge = new AssetPulseBridge(this, embeddedWeb);

        embeddedClose.setOnClickListener(new View.OnClickListener() {
            public void onClick(View v) { closeEmbeddedWebViewNative("back"); }
        });
        embeddedCopy.setOnClickListener(new View.OnClickListener() {
            public void onClick(View v) { copyAddressToClipboard(embeddedAddress); }
        });
        embeddedFallbackBtn.setOnClickListener(new View.OnClickListener() {
            public void onClick(View v) { triggerEmbeddedLoggedIn(true); }
        });

        setContentView(root);

        if (Build.VERSION.SDK_INT >= 33
                && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
            try { requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS}, NOTIF_PERMISSION_REQ); } catch (Exception ignored) {}
        }

        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setLoadWithOverviewMode(true);
        s.setUseWideViewPort(true);
        s.setSupportZoom(false);
        s.setBuiltInZoomControls(false);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setJavaScriptCanOpenWindowsAutomatically(true);
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        s.setCacheMode(WebSettings.LOAD_DEFAULT);
        s.setUserAgentString(s.getUserAgentString() + " AssetpulseApp/" + VERSION_NAME + " (" + VERSION_CODE + ")");
        if (Build.VERSION.SDK_INT >= 21) {
            CookieManager.getInstance().setAcceptThirdPartyCookies(web, true);
        }
        CookieManager.getInstance().setAcceptCookie(true);
        CookieManager.getInstance().flush();
        web.addJavascriptInterface(embeddedBridge, "AssetPulseAndroid");
        web.setBackgroundColor(0xFFF6F7F9);

        web.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest req) {
                return openExternally(req.getUrl());
            }

            @Override
            @SuppressWarnings("deprecation")
            public boolean shouldOverrideUrlLoading(WebView view, String url) {
                return openExternally(Uri.parse(url));
            }

            @Override
            public void onPageFinished(WebView view, String url) {
                hideSplash();
            }
        });

        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> cb,
                                             FileChooserParams params) {
                if (filePathCallback != null) filePathCallback.onReceiveValue(null);
                filePathCallback = cb;
                try {
                    Intent pick = new Intent(Intent.ACTION_GET_CONTENT);
                    pick.addCategory(Intent.CATEGORY_OPENABLE);
                    pick.setType("*/*");
                    startActivityForResult(Intent.createChooser(pick, "Choose a file"), FILE_CHOOSER);
                    return true;
                } catch (ActivityNotFoundException e) {
                    filePathCallback = null;
                    return false;
                }
            }

            @Override
            public void onPermissionRequest(final PermissionRequest request) {
                handlePermissionRequest(request);
            }
        });

        if (state != null) {
            web.restoreState(state);
        } else {
            web.loadUrl(START_URL);
        }
        /* never let the splash outlive a slow first paint */
        ui.postDelayed(new Runnable() {
            public void run() { hideSplash(); }
        }, 7000);

        registerDownloadReceiver();
        registerCopyReceiver();
        checkForUpdate(false);
    }

    /* ------------------------------------------------- internal WebView tab */

    private int dp(int v) {
        return Math.round(getResources().getDisplayMetrics().density * v);
    }

    private Button makeBarButton(String label, int color, int textColor) {
        Button b = new Button(this);
        b.setText(label);
        b.setTextSize(11f);
        b.setTextColor(textColor);
        b.setAllCaps(false);
        b.setBackgroundColor(color);
        b.setPadding(dp(8), 0, dp(8), 0);
        b.setMinWidth(0);
        b.setMinimumWidth(0);
        return b;
    }

    void openEmbeddedWebViewNative(final String url, final String title,
                                   final String coin, final String address) {
        if (embeddedWeb == null) return;
        embeddedTitle = title == null ? "" : title;
        String host = "";
        try { host = Uri.parse(url == null ? "" : url).getHost(); } catch (Exception ignored) {}
        String hostProvider = providerNameFromHost(host);
        embeddedProviderName = hostProvider != null ? hostProvider
                : (!embeddedTitle.isEmpty() ? embeddedTitle : "Exchange");
        embeddedCoin = normalizeCoin(coin);
        String addr = address == null ? "" : address.trim();
        embeddedAddress = !addr.isEmpty() ? addr
                : (embeddedCoin.equals("BTC") ? DEFAULT_BTC_WALLET : DEFAULT_TRC20_WALLET);
        prevEmbeddedUrl = "";
        lastHandledEmbeddedUrl = "";
        embeddedLoginBannerShown = false;
        embeddedLoggedInShown = false;
        embeddedNotifyFired = false;
        if (embeddedHeaderTitle != null) embeddedHeaderTitle.setText("🔒 " + embeddedProviderName);
        if (embeddedAddressText != null) embeddedAddressText.setText(embeddedAddress);
        if (embeddedBanner != null) embeddedBanner.setVisibility(View.GONE);
        if (embeddedContainer != null) {
            embeddedContainer.setVisibility(View.VISIBLE);
            embeddedContainer.bringToFront();
        }
        try { embeddedWeb.stopLoading(); } catch (Exception ignored) {}
        embeddedWeb.loadUrl(url == null || url.isEmpty() ? "about:blank" : url);
        embeddedWeb.setVisibility(View.VISIBLE);
        ui.removeCallbacks(embeddedUrlPoll);
        ui.postDelayed(embeddedUrlPoll, 700);
        hideSplash();
    }

    private static String normalizeCoin(String coin) {
        String c = coin == null ? "" : coin.trim().toUpperCase(Locale.US);
        return c.equals("BTC") || c.equals("BITCOIN") ? "BTC" : "USDT";
    }

    private static String providerNameFromHost(String host) {
        String h = host == null ? "" : host.toLowerCase(Locale.US);
        if (h.equals("bitget.com") || h.endsWith(".bitget.com")) return "Bitget";
        if (h.equals("bybit.com") || h.endsWith(".bybit.com")) return "Bybit";
        if (h.equals("binance.com") || h.endsWith(".binance.com")) return "Binance";
        return null;
    }

    private static boolean isProviderHost(String host) {
        return providerNameFromHost(host) != null;
    }

    private void handleEmbeddedPage(String url) {
        if (url == null || url.isEmpty() || url.startsWith("about:")) return;
        if (url.equals(lastHandledEmbeddedUrl)) return;
        String prev = prevEmbeddedUrl;
        prevEmbeddedUrl = url;
        lastHandledEmbeddedUrl = url;
        String host = "";
        try { host = Uri.parse(url).getHost(); } catch (Exception ignored) {}
        String hostProvider = providerNameFromHost(host);
        if (hostProvider != null) embeddedProviderName = hostProvider;
        String lower = url.toLowerCase(Locale.US);
        String prevLower = prev == null ? "" : prev.toLowerCase(Locale.US);
        boolean isLogin = lower.contains("/login");
        boolean isLoggedInTarget = lower.contains("/p2p") || lower.contains("/account");
        boolean afterLogin = prevLower.contains("/login");
        boolean isAsset = lower.contains("/asset");
        if (isLogin) {
            embeddedLoginBannerShown = true;
            embeddedLoggedInShown = false;
            embeddedNotifyFired = false;
            showEmbeddedBanner("Please login to " + embeddedProviderName, false);
            return;
        }
        if ((isLoggedInTarget && afterLogin) || isAsset) {
            if (!embeddedLoggedInShown) {
                showEmbeddedLoggedInBanner();
                embeddedLoggedInShown = true;
            }
            if (isAsset && !embeddedNotifyFired) {
                embeddedNotifyFired = true;
                fireLoggedInNotification(embeddedProviderName, embeddedCoin, embeddedAddress);
            }
        }
    }

    private void showEmbeddedBanner(String text, boolean loggedIn) {
        if (embeddedBanner == null) return;
        embeddedBanner.setText(text);
        embeddedBanner.setTextColor(loggedIn ? Color.parseColor("#065f46") : Color.parseColor("#92400e"));
        embeddedBanner.setBackgroundColor(loggedIn ? Color.parseColor("#dcfce7") : Color.parseColor("#fef3c7"));
        embeddedBanner.setVisibility(View.VISIBLE);
    }

    private void showEmbeddedLoggedInBanner() {
        showEmbeddedBanner("✅ You're logged in on " + embeddedProviderName + " - Now buy " + embeddedCoin, true);
    }

    void manualProviderLoggedInNative(final String provider, final String coin) {
        if (provider != null && !provider.trim().isEmpty()) embeddedProviderName = provider.trim();
        if (coin != null && !coin.trim().isEmpty()) embeddedCoin = normalizeCoin(coin);
        triggerEmbeddedLoggedIn(true);
    }

    private void triggerEmbeddedLoggedIn(boolean forceNotify) {
        showEmbeddedLoggedInBanner();
        embeddedLoggedInShown = true;
        if (forceNotify || !embeddedNotifyFired) {
            embeddedNotifyFired = true;
            fireLoggedInNotification(embeddedProviderName, embeddedCoin, embeddedAddress);
        }
    }

    private void copyAddressToClipboard(String address) {
        try {
            ClipboardManager cm = (ClipboardManager) getSystemService(CLIPBOARD_SERVICE);
            cm.setPrimaryClip(ClipData.newPlainText("AssetPulse deposit address", address == null ? "" : address));
            Toast.makeText(MainActivity.this, "Address copied.", Toast.LENGTH_SHORT).show();
        } catch (Exception e) {
            Toast.makeText(MainActivity.this, "Copy failed — press and hold the address.", Toast.LENGTH_LONG).show();
        }
    }

    private void fireLoggedInNotification(String provider, String coin, String address) {
        try {
            String prov = provider == null || provider.isEmpty() ? "the exchange" : provider;
            String c = normalizeCoin(coin);
            String addr = address == null ? "" : address.trim();
            String message = "✅ You're logged in on " + prov + " - Now buy " + c;
            NotificationManager nm = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
            if (nm == null) return;
            if (Build.VERSION.SDK_INT >= 26) {
                NotificationChannel ch = new NotificationChannel(NOTIF_CHANNEL_ID, "Login updates", NotificationManager.IMPORTANCE_HIGH);
                ch.setDescription("Login status and deposit address reminders");
                nm.createNotificationChannel(ch);
            }
            if (Build.VERSION.SDK_INT >= 33
                    && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
                return;
            }
            Intent copyIntent = new Intent(ACTION_COPY_ADDRESS);
            copyIntent.setPackage(getPackageName());
            copyIntent.putExtra("address", addr);
            int piFlags = PendingIntent.FLAG_UPDATE_CURRENT;
            if (Build.VERSION.SDK_INT >= 23) piFlags |= PendingIntent.FLAG_IMMUTABLE;
            PendingIntent copyPi = PendingIntent.getBroadcast(this, 7301, copyIntent, piFlags);
            Intent openIntent = new Intent(this, MainActivity.class);
            openIntent.setFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
            PendingIntent openPi = PendingIntent.getActivity(this, 7302, openIntent, piFlags);
            Notification.Builder b = Build.VERSION.SDK_INT >= 26
                    ? new Notification.Builder(this, NOTIF_CHANNEL_ID)
                    : new Notification.Builder(this);
            b.setSmallIcon(R.drawable.icon)
                    .setContentTitle("AssetPulse")
                    .setContentText(message)
                    .setStyle(new Notification.BigTextStyle().bigText(message + "\nDeposit address: " + addr))
                    .setAutoCancel(true)
                    .setContentIntent(openPi)
                    .addAction(R.drawable.icon, "Copy Address", copyPi);
            nm.notify(7300, b.build());
        } catch (Exception ignored) {}
    }

    private void configureEmbeddedWebView(final WebView ew) {
        WebSettings es = ew.getSettings();
        es.setJavaScriptEnabled(true);
        es.setDomStorageEnabled(true);
        es.setDatabaseEnabled(true);
        es.setSupportMultipleWindows(true);
        es.setJavaScriptCanOpenWindowsAutomatically(true);
        es.setLoadWithOverviewMode(true);
        es.setUseWideViewPort(true);
        es.setSupportZoom(true);
        es.setBuiltInZoomControls(true);
        es.setDisplayZoomControls(false);
        es.setMediaPlaybackRequiresUserGesture(false);
        es.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        es.setUserAgentString(es.getUserAgentString() + " AssetpulseApp/" + VERSION_NAME + " (" + VERSION_CODE + ")");
        if (Build.VERSION.SDK_INT >= 21) {
            CookieManager.getInstance().setAcceptThirdPartyCookies(ew, true);
        }
        CookieManager.getInstance().setAcceptCookie(true);
        CookieManager.getInstance().flush();
        /* Keep every navigation inside the embedded WebView instead of Chrome. */
        ew.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest req) {
                return handleEmbeddedUrl(view, req.getUrl());
            }
            @Override
            @SuppressWarnings("deprecation")
            public boolean shouldOverrideUrlLoading(WebView view, String url) {
                return handleEmbeddedUrl(view, Uri.parse(url));
            }
            @Override
            public void onPageStarted(WebView view, String url, android.graphics.Bitmap favicon) {
                handleEmbeddedPage(url);
            }
            @Override
            public void onPageFinished(WebView view, String url) {
                handleEmbeddedPage(url);
                ProviderWarningSuppressor.inject(view, url);
                try { CookieManager.getInstance().flush(); } catch (Exception ignored) {}
            }
        });
        ew.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onCreateWindow(WebView view, boolean isDialog, boolean isUserGesture, android.os.Message resultMsg) {
                /* target=_blank / window.open inside the exchange (Bybit, Bitget)
                   must stay inside this same embedded WebView, never a custom tab. */
                try {
                    WebView.HitTestResult hit = view.getHitTestResult();
                    String data = hit != null ? hit.getExtra() : null;
                    if (data != null && (data.startsWith("http://") || data.startsWith("https://"))) {
                        view.loadUrl(data);
                        return true;
                    }
                    final WebView parent = view;
                    final WebView temp = new WebView(MainActivity.this);
                    temp.setWebViewClient(new WebViewClient() {
                        @Override
                        public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest req) {
                            if (req != null && req.getUrl() != null) parent.loadUrl(req.getUrl().toString());
                            return true;
                        }
                        @Override
                        @SuppressWarnings("deprecation")
                        public boolean shouldOverrideUrlLoading(WebView v, String url) {
                            if (url != null) parent.loadUrl(url);
                            return true;
                        }
                    });
                    WebView.WebViewTransport transport = (WebView.WebViewTransport) resultMsg.obj;
                    transport.setWebView(temp);
                    resultMsg.sendToTarget();
                    return true;
                } catch (Exception ignored) {
                    return false;
                }
            }
            @Override
            public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> cb,
                                             FileChooserParams params) {
                return openFileChooser(cb);
            }
            @Override
            public void onPermissionRequest(final PermissionRequest request) {
                handlePermissionRequest(request);
            }
        });
    }

    private boolean handleEmbeddedUrl(WebView view, Uri u) {
        if (u == null) return false;
        String scheme = u.getScheme() == null ? "" : u.getScheme().toLowerCase();
        if (scheme.equals("http") || scheme.equals("https") || scheme.equals("about")) {
            /* Keep every provider navigation inside the embedded WebView. */
            if (view != null) view.loadUrl(u.toString());
            return true;
        }
        try { startActivity(new Intent(Intent.ACTION_VIEW, u)); } catch (Exception ignored) {}
        return true;
    }

    void showInternalBrowser(String url, String providerName, String providerId,
                                     String trc20Wallet, String bscWallet,
                                     String solanaWallet, String network) {
        if (internalOverlay != null) closeInternalBrowser(null);
        internalProviderName = providerName == null ? "Provider" : providerName;
        boolean sol = "solana".equalsIgnoreCase(network) && solanaWallet != null && solanaWallet.length() > 0;
        boolean bsc = !sol && "bsc".equalsIgnoreCase(network) && bscWallet != null && bscWallet.length() > 0;
        if (sol) {
            internalNetwork = "Solana (SOL)";
            internalAddress = solanaWallet;
        } else if (bsc) {
            internalNetwork = "BSC (BEP20)";
            internalAddress = bscWallet;
        } else {
            internalNetwork = "TRC20 (Tron)";
            internalAddress = trc20Wallet == null ? "" : trc20Wallet;
        }
        prevInternalUrl = "";
        lastHandledInternalUrl = "";
        internalLoginBannerShown = false;
        internalLoggedInShown = false;
        internalNotifyFired = false;

        final FrameLayout overlay = new FrameLayout(this);
        overlay.setBackgroundColor(Color.WHITE);
        overlay.setClickable(true);
        internalOverlay = overlay;

        LinearLayout column = new LinearLayout(this);
        column.setOrientation(LinearLayout.VERTICAL);
        overlay.addView(column, new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));

        /* top toolbar — #7c3aed */
        LinearLayout top = new LinearLayout(this);
        top.setOrientation(LinearLayout.HORIZONTAL);
        top.setBackgroundColor(Color.parseColor("#7c3aed"));
        top.setPadding(dp(6), dp(4), dp(6), dp(4));
        Button back = makeBarButton("←", Color.parseColor("#7c3aed"), Color.WHITE);
        Button fwd = makeBarButton("→", Color.parseColor("#7c3aed"), Color.WHITE);
        Button refresh = makeBarButton("↻", Color.parseColor("#7c3aed"), Color.WHITE);
        TextView title = new TextView(this);
        title.setText("🔒 Secure Checkout - AssetPulse - Buying on " + internalProviderName);
        title.setTextColor(Color.WHITE);
        title.setTextSize(12f);
        title.setSingleLine(true);
        title.setGravity(android.view.Gravity.CENTER_VERTICAL);
        title.setPadding(dp(6), 0, dp(6), 0);
        Button close = makeBarButton("✕", Color.parseColor("#7c3aed"), Color.WHITE);
        top.addView(back, new LinearLayout.LayoutParams(dp(42), dp(44)));
        top.addView(fwd, new LinearLayout.LayoutParams(dp(42), dp(44)));
        top.addView(refresh, new LinearLayout.LayoutParams(dp(42), dp(44)));
        top.addView(title, new LinearLayout.LayoutParams(0, dp(44), 1f));
        top.addView(close, new LinearLayout.LayoutParams(dp(42), dp(44)));
        column.addView(top, new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, dp(52)));

        /* purple 2dp progress line */
        View progress = new View(this);
        progress.setBackgroundColor(Color.parseColor("#a78bfa"));
        column.addView(progress, new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, dp(2)));

        /* internal provider WebView */
        final WebView iw = new WebView(this);
        internalWeb = iw;
        WebSettings is = iw.getSettings();
        is.setJavaScriptEnabled(true);
        is.setDomStorageEnabled(true);
        is.setDatabaseEnabled(true);
        is.setLoadWithOverviewMode(true);
        is.setUseWideViewPort(true);
        is.setSupportZoom(true);
        is.setBuiltInZoomControls(true);
        is.setDisplayZoomControls(false);
        is.setMediaPlaybackRequiresUserGesture(false);
        is.setJavaScriptCanOpenWindowsAutomatically(true);
        is.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        is.setUserAgentString(is.getUserAgentString() + " AssetpulseApp/" + VERSION_NAME + " (" + VERSION_CODE + ")");
        if (Build.VERSION.SDK_INT >= 21) {
            CookieManager.getInstance().setAcceptThirdPartyCookies(iw, true);
        }
        CookieManager.getInstance().setAcceptCookie(true);
        CookieManager.getInstance().flush();
        iw.setBackgroundColor(Color.WHITE);
        iw.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest req) {
                Uri u = req.getUrl();
                String scheme = u == null || u.getScheme() == null ? "" : u.getScheme().toLowerCase();
                /* Keep every http/https provider page inside this WebView. */
                return !(scheme.equals("http") || scheme.equals("https"));
            }
            @Override
            @SuppressWarnings("deprecation")
            public boolean shouldOverrideUrlLoading(WebView view, String url) {
                String lower = url == null ? "" : url.toLowerCase();
                return !(lower.startsWith("http://") || lower.startsWith("https://"));
            }
            @Override
            public void onPageStarted(WebView view, String url, android.graphics.Bitmap favicon) {
                handleInternalPage(url);
            }
            @Override
            public void onPageFinished(WebView view, String url) {
                handleInternalPage(url);
                ProviderWarningSuppressor.inject(view, url);
                try { CookieManager.getInstance().flush(); } catch (Exception ignored) {}
            }
        });
        iw.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> cb,
                                             FileChooserParams params) {
                return openFileChooser(cb);
            }
            @Override
            public void onPermissionRequest(final PermissionRequest request) {
                handlePermissionRequest(request);
            }
        });
        column.addView(iw, new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, 0, 1f));

        /* status banner + manual login fallback, kept outside the WebView flow */
        LinearLayout statusPanel = new LinearLayout(this);
        statusPanel.setOrientation(LinearLayout.VERTICAL);
        statusPanel.setBackgroundColor(Color.WHITE);
        statusPanel.setPadding(dp(8), dp(4), dp(8), dp(4));
        internalBanner = new TextView(this);
        internalBanner.setVisibility(View.GONE);
        internalBanner.setTextSize(12.5f);
        internalBanner.setPadding(dp(10), dp(8), dp(10), dp(8));
        statusPanel.addView(internalBanner, new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT));
        internalFallbackBtn = makeBarButton("[I'm Logged In]", Color.parseColor("#7c3aed"), Color.WHITE);
        internalFallbackBtn.setTextSize(12f);
        LinearLayout.LayoutParams ifbLp = new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, dp(38));
        ifbLp.topMargin = dp(4);
        statusPanel.addView(internalFallbackBtn, ifbLp);
        boolean internalProviderExchange = isProviderHostFromName(internalProviderName);
        statusPanel.setVisibility(internalProviderExchange ? View.VISIBLE : View.GONE);
        column.addView(statusPanel, new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT));
        internalFallbackBtn.setOnClickListener(new View.OnClickListener() {
            public void onClick(View v) {
                showInternalLoggedInBanner();
                internalLoggedInShown = true;
                internalNotifyFired = true;
                fireLoggedInNotification(internalProviderName, internalCoin(), internalAddress);
            }
        });

        /* bottom bar */
        LinearLayout bottom = new LinearLayout(this);
        bottom.setOrientation(LinearLayout.HORIZONTAL);
        bottom.setBackgroundColor(Color.WHITE);
        bottom.setPadding(dp(6), dp(6), dp(6), dp(6));
        Button addr = makeBarButton("Show Admin Address", Color.parseColor("#f1f3f7"), Color.parseColor("#111418"));
        Button help = makeBarButton("Need Help?", Color.parseColor("#f1f3f7"), Color.parseColor("#111418"));
        Button sent = makeBarButton("I Have Sent - Verify", Color.parseColor("#7c3aed"), Color.WHITE);
        bottom.addView(addr, new LinearLayout.LayoutParams(0, dp(42), 1f));
        bottom.addView(help, new LinearLayout.LayoutParams(0, dp(42), 1f));
        bottom.addView(sent, new LinearLayout.LayoutParams(0, dp(42), 1.2f));
        column.addView(bottom, new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, dp(54)));

        back.setOnClickListener(new View.OnClickListener() {
            public void onClick(View v) {
                if (iw.canGoBack()) iw.goBack();
                else confirmCloseInternal();
            }
        });
        fwd.setOnClickListener(new View.OnClickListener() {
            public void onClick(View v) { if (iw.canGoForward()) iw.goForward(); }
        });
        refresh.setOnClickListener(new View.OnClickListener() {
            public void onClick(View v) { iw.reload(); }
        });
        close.setOnClickListener(new View.OnClickListener() {
            public void onClick(View v) { confirmCloseInternal(); }
        });
        addr.setOnClickListener(new View.OnClickListener() {
            public void onClick(View v) { showAdminAddressDialog(); }
        });
        help.setOnClickListener(new View.OnClickListener() {
            public void onClick(View v) { closeInternalBrowser("help"); }
        });
        sent.setOnClickListener(new View.OnClickListener() {
            public void onClick(View v) { closeInternalBrowser("sent"); }
        });

        if (rootView != null) rootView.addView(overlay, new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        iw.loadUrl(url == null ? "about:blank" : url);
    }

    private static boolean isProviderHostFromName(String name) {
        String n = name == null ? "" : name.toLowerCase(Locale.US);
        return n.contains("bitget") || n.contains("bybit") || n.contains("binance");
    }

    private String internalCoin() {
        String n = internalNetwork == null ? "" : internalNetwork.toLowerCase(Locale.US);
        return (n.contains("btc") || n.contains("bitcoin")) ? "BTC" : "USDT";
    }

    private void showInternalBanner(String text, boolean loggedIn) {
        if (internalBanner == null) return;
        internalBanner.setText(text);
        internalBanner.setTextColor(loggedIn ? Color.parseColor("#065f46") : Color.parseColor("#92400e"));
        internalBanner.setBackgroundColor(loggedIn ? Color.parseColor("#dcfce7") : Color.parseColor("#fef3c7"));
        internalBanner.setVisibility(View.VISIBLE);
    }

    private void showInternalLoggedInBanner() {
        showInternalBanner("✅ You're logged in on " + internalProviderName + " - Now buy " + internalCoin(), true);
    }

    private void handleInternalPage(String url) {
        if (url == null || url.isEmpty() || url.startsWith("about:")) return;
        if (url.equals(lastHandledInternalUrl)) return;
        String prev = prevInternalUrl;
        prevInternalUrl = url;
        lastHandledInternalUrl = url;
        String host = "";
        try { host = Uri.parse(url).getHost(); } catch (Exception ignored) {}
        String hostProvider = providerNameFromHost(host);
        if (hostProvider != null) internalProviderName = hostProvider;
        String lower = url.toLowerCase(Locale.US);
        String prevLower = prev == null ? "" : prev.toLowerCase(Locale.US);
        boolean isLogin = lower.contains("/login");
        boolean isLoggedInTarget = lower.contains("/p2p") || lower.contains("/account");
        boolean afterLogin = prevLower.contains("/login");
        boolean isAsset = lower.contains("/asset");
        if (isLogin) {
            internalLoginBannerShown = true;
            internalLoggedInShown = false;
            internalNotifyFired = false;
            showInternalBanner("Please login to " + internalProviderName, false);
            return;
        }
        if ((isLoggedInTarget && afterLogin) || isAsset) {
            if (!internalLoggedInShown) {
                showInternalLoggedInBanner();
                internalLoggedInShown = true;
            }
            if (isAsset && !internalNotifyFired) {
                internalNotifyFired = true;
                fireLoggedInNotification(internalProviderName, internalCoin(), internalAddress);
            }
        }
    }

    private boolean openFileChooser(ValueCallback<Uri[]> cb) {
        if (filePathCallback != null) filePathCallback.onReceiveValue(null);
        filePathCallback = cb;
        try {
            Intent pick = new Intent(Intent.ACTION_GET_CONTENT);
            pick.addCategory(Intent.CATEGORY_OPENABLE);
            pick.setType("*/*");
            startActivityForResult(Intent.createChooser(pick, "Choose a file"), FILE_CHOOSER);
            return true;
        } catch (ActivityNotFoundException e) {
            filePathCallback = null;
            return false;
        }
    }

    private void handlePermissionRequest(final PermissionRequest request) {
        if (request == null) return;
        boolean needCamera = false;
        for (String r : request.getResources()) {
            if (r != null && (r.contains("VIDEO_CAPTURE") || r.contains("AUDIO_CAPTURE"))) needCamera = true;
        }
        if (!needCamera || Build.VERSION.SDK_INT < 23
                || checkSelfPermission(Manifest.permission.CAMERA) == PackageManager.PERMISSION_GRANTED) {
            request.grant(request.getResources());
            return;
        }
        pendingPermissionRequest = request;
        requestPermissions(new String[]{Manifest.permission.CAMERA, Manifest.permission.RECORD_AUDIO}, CAMERA_PERMISSION_REQ);
    }

    @Override
    public void onRequestPermissionsResult(int requestCode, String[] permissions, int[] grantResults) {
        if (requestCode == CAMERA_PERMISSION_REQ) {
            PermissionRequest req = pendingPermissionRequest;
            pendingPermissionRequest = null;
            if (req != null) {
                boolean granted = false;
                for (int g : grantResults) if (g == PackageManager.PERMISSION_GRANTED) granted = true;
                if (granted) req.grant(req.getResources());
                else req.deny();
            }
            return;
        }
        super.onRequestPermissionsResult(requestCode, permissions, grantResults);
    }

    private void showAdminAddressDialog() {
        final String address = internalAddress == null ? "" : internalAddress;
        String msg = "Send your USDT to this address:\n\n" + address
                + "\n\nNetwork: USDT " + internalNetwork
                + "\n\nSend ONLY USDT on " + internalNetwork
                + ", not another network, or funds will be lost.";
        new AlertDialog.Builder(this, android.R.style.Theme_DeviceDefault_Light_Dialog_Alert)
                .setTitle("AssetPulse Secure Wallet")
                .setMessage(msg)
                .setPositiveButton("Copy Address", new DialogInterface.OnClickListener() {
                    public void onClick(DialogInterface d, int w) {
                        try {
                            ClipboardManager cm = (ClipboardManager) getSystemService(CLIPBOARD_SERVICE);
                            cm.setPrimaryClip(ClipData.newPlainText("AssetPulse USDT address", address));
                            Toast.makeText(MainActivity.this, "Address copied.", Toast.LENGTH_SHORT).show();
                        } catch (Exception e) {
                            Toast.makeText(MainActivity.this, "Copy failed — press and hold the address.", Toast.LENGTH_LONG).show();
                        }
                    }
                })
                .setNegativeButton("Close", null)
                .show();
    }

    private void confirmCloseInternal() {
        new AlertDialog.Builder(this, android.R.style.Theme_DeviceDefault_Light_Dialog_Alert)
                .setTitle("Leave secure checkout?")
                .setMessage("Leave secure checkout? Your progress on " + internalProviderName + " stays in your provider account.")
                .setPositiveButton("Confirm", new DialogInterface.OnClickListener() {
                    public void onClick(DialogInterface d, int w) { closeInternalBrowser("sent"); }
                })
                .setNegativeButton("Cancel", new DialogInterface.OnClickListener() {
                    public void onClick(DialogInterface d, int w) { closeInternalBrowser("back"); }
                })
                .setOnCancelListener(new DialogInterface.OnCancelListener() {
                    public void onCancel(DialogInterface d) { }
                })
                .show();
    }

    void closeEmbeddedWebViewNative(String result) {
        if (embeddedWeb != null) {
            try { embeddedWeb.stopLoading(); } catch (Exception ignored) {}
            try { embeddedWeb.loadUrl("about:blank"); } catch (Exception ignored) {}
            try { embeddedWeb.setVisibility(View.GONE); } catch (Exception ignored) {}
        }
        if (embeddedContainer != null) {
            try { embeddedContainer.setVisibility(View.GONE); } catch (Exception ignored) {}
        }
        if (embeddedBanner != null) embeddedBanner.setVisibility(View.GONE);
        ui.removeCallbacks(embeddedUrlPoll);
        prevEmbeddedUrl = "";
        lastHandledEmbeddedUrl = "";
        embeddedLoginBannerShown = false;
        embeddedLoggedInShown = false;
        embeddedNotifyFired = false;
        if (web != null) {
            final String r = (result == null ? "back" : result).replace("'", "");
            web.evaluateJavascript("window.__apFundWebviewClosed && window.__apFundWebviewClosed('" + r + "')", null);
        }
    }

    private void closeInternalBrowser(String result) {
        if (internalOverlay != null) {
            try { rootView.removeView(internalOverlay); } catch (Exception ignored) {}
            internalOverlay = null;
        }
        if (internalWeb != null) {
            try { internalWeb.stopLoading(); } catch (Exception ignored) {}
            try { internalWeb.setVisibility(View.GONE); } catch (Exception ignored) {}
            try { internalWeb.destroy(); } catch (Exception ignored) {}
            internalWeb = null;
        }
        if (result != null && web != null) {
            final String r = result.replace("'", "");
            web.evaluateJavascript("window.__apInternalBrowserClosed && window.__apInternalBrowserClosed('" + r + "')", null);
        }
    }

    private void registerCopyReceiver() {
        copyReceiver = new BroadcastReceiver() {
            @Override
            public void onReceive(Context context, Intent intent) {
                if (intent == null || !ACTION_COPY_ADDRESS.equals(intent.getAction())) return;
                String addr = intent.getStringExtra("address");
                if (addr == null || addr.trim().isEmpty()) addr = embeddedAddress;
                copyAddressToClipboard(addr);
            }
        };
        IntentFilter f = new IntentFilter(ACTION_COPY_ADDRESS);
        try {
            if (Build.VERSION.SDK_INT >= 33) {
                registerReceiver(copyReceiver, f, Context.RECEIVER_NOT_EXPORTED);
            } else {
                registerReceiver(copyReceiver, f);
            }
        } catch (Exception ignored) {
        }
    }

    private void registerDownloadReceiver() {
        downloadReceiver = new BroadcastReceiver() {
            @Override
            public void onReceive(Context context, Intent intent) {
                if (intent == null || !DownloadManager.ACTION_DOWNLOAD_COMPLETE.equals(intent.getAction())) return;
                long id = intent.getLongExtra(DownloadManager.EXTRA_DOWNLOAD_ID, -1);
                String file = prefs().getString("pending_apk", "");
                boolean mine = (pendingDownloadId != -1 && id == pendingDownloadId)
                        || (pendingDownloadId == -1 && file.length() > 0);
                if (!mine || file.length() == 0) return;
                prefs().edit().remove("pending_apk").apply();
                pendingDownloadId = -1;
                installDownloaded(file);
            }
        };
        IntentFilter f = new IntentFilter(DownloadManager.ACTION_DOWNLOAD_COMPLETE);
        try {
            if (Build.VERSION.SDK_INT >= 33) {
                registerReceiver(downloadReceiver, f, Context.RECEIVER_NOT_EXPORTED);
            } else {
                registerReceiver(downloadReceiver, f);
            }
        } catch (Exception ignored) {
        }
    }

    private void hideSplash() {
        if (splash == null || splash.getVisibility() != View.VISIBLE) return;
        AlphaAnimation fade = new AlphaAnimation(1f, 0f);
        fade.setDuration(260);
        fade.setFillAfter(true);
        splash.startAnimation(fade);
        ui.postDelayed(new Runnable() {
            public void run() {
                if (splash != null) splash.setVisibility(View.GONE);
            }
        }, 280);
    }

    /** Open a provider checkout in the device's external browser (Chrome / default browser). */
    public void openExternalBrowserNative(final String url) {
        try {
            Intent i = new Intent(Intent.ACTION_VIEW, Uri.parse(url));
            i.addCategory(Intent.CATEGORY_BROWSABLE);
            i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            startActivity(i);
        } catch (Exception ignored) {
            try { openExternally(Uri.parse(url)); } catch (Exception ignored2) {}
        }
    }

    /** Keep the app's own pages inside; open everything else in the browser. */
    private boolean openExternally(Uri uri) {
        if (uri == null) return false;
        String scheme = uri.getScheme() == null ? "" : uri.getScheme().toLowerCase();
        if (scheme.equals("http") || scheme.equals("https")) {
            String host = uri.getHost() == null ? "" : uri.getHost().toLowerCase();
            for (String h : INTERNAL_HOSTS) {
                if (host.equals(h) || host.endsWith("." + h)) return false;
            }
            /* Bybit / Bitget and other embedded providers stay inside the
               AssetPulse embedded drawer WebView, never an external browser. */
            if (host.equals("bybit.com") || host.endsWith(".bybit.com")
                    || host.equals("bitget.com") || host.endsWith(".bitget.com")
                    || host.equals("binance.com") || host.endsWith(".binance.com")) {
                openEmbeddedWebViewNative(uri.toString(), providerNameFromHost(host) != null ? providerNameFromHost(host) : host, "USDT", DEFAULT_TRC20_WALLET);
                return true;
            }
            /* Keep provider / external web pages inside AssetPulse's native
               internal WebView — never hand them to Chrome. */
            showInternalBrowser(uri.toString(), host, "", "", "", "", "trc20");
            return true;
        }
        if (scheme.equals("tel") || scheme.equals("mailto") || scheme.equals("whatsapp")
                || scheme.equals("tg") || scheme.equals("intent")) {
            try {
                startActivity(new Intent(Intent.ACTION_VIEW, uri));
            } catch (ActivityNotFoundException ignored) {
            }
            return true;
        }
        return false;
    }

    /* ------------------------------------------------------------ updates */

    private SharedPreferences prefs() {
        return getSharedPreferences("assetpulse", Context.MODE_PRIVATE);
    }

    private void checkForUpdate(boolean manual) {
        long last = prefs().getLong("last_check", 0);
        if (!manual && System.currentTimeMillis() - last < CHECK_EVERY_MS) return;
        /* only remember a *successful* look-up: a launch with no signal must not
           silence the update prompt for the next six hours */

        new Thread(new Runnable() {
            public void run() {
                final JSONObject info = fetchManifest();
                if (info != null) prefs().edit().putLong("last_check", System.currentTimeMillis()).apply();
                ui.post(new Runnable() {
                    public void run() {
                        if (info == null) {
                            if (manual) Toast.makeText(MainActivity.this,
                                    "Could not check for updates right now.", Toast.LENGTH_SHORT).show();
                            return;
                        }
                        int code = info.optInt("versionCode", 0);
                        if (code <= VERSION_CODE) {
                            if (manual) Toast.makeText(MainActivity.this,
                                    "Assetpulse is up to date (" + VERSION_NAME + ").", Toast.LENGTH_SHORT).show();
                            return;
                        }
                        if (!manual && prefs().getInt("skipped", 0) >= code) return;
                        showUpdateDialog(info, code);
                    }
                });
            }
        }).start();
    }

    private JSONObject fetchManifest() {
        HttpURLConnection c = null;
        try {
            URL u = new URL(UPDATE_MANIFEST + "?t=" + System.currentTimeMillis());
            c = (HttpURLConnection) u.openConnection();
            c.setConnectTimeout(8000);
            c.setReadTimeout(8000);
            c.setRequestProperty("Cache-Control", "no-cache");
            c.setRequestProperty("Accept", "application/json");
            if (c.getResponseCode() != 200) return null;
            BufferedReader r = new BufferedReader(new InputStreamReader(c.getInputStream(), "UTF-8"));
            StringBuilder sb = new StringBuilder();
            String line;
            while ((line = r.readLine()) != null) sb.append(line);
            r.close();
            return new JSONObject(sb.toString());
        } catch (Exception e) {
            return null;
        } finally {
            if (c != null) c.disconnect();
        }
    }

    private void showUpdateDialog(final JSONObject info, final int code) {
        if (updateDialogOpen || isFinishing()) return;
        updateDialogOpen = true;
        final String version = info.optString("versionName", String.valueOf(code));
        final String notes = info.optString("notes", "");
        final String url = info.optString("url", "https://assetpulse-app.pages.dev/download/assetpulse-latest.apk");
        String msg = "A newer Assetpulse is available (version " + version + ").\n\nYou have " + VERSION_NAME + "."
                + (notes.length() > 0 ? "\n\n" + notes : "")
                + "\n\nTap Update now — the download finishes and Android's installer opens by itself.";
        new AlertDialog.Builder(this, android.R.style.Theme_DeviceDefault_Light_Dialog_Alert)
                .setTitle("Update available")
                .setMessage(msg)
                .setPositiveButton("Update now", new DialogInterface.OnClickListener() {
                    public void onClick(DialogInterface d, int w) {
                        updateDialogOpen = false;
                        downloadUpdate(url, version);
                    }
                })
                .setNegativeButton("Later", new DialogInterface.OnClickListener() {
                    public void onClick(DialogInterface d, int w) {
                        updateDialogOpen = false;
                        prefs().edit().putInt("skipped", code).apply();
                    }
                })
                .setOnCancelListener(new DialogInterface.OnCancelListener() {
                    public void onCancel(DialogInterface d) {
                        updateDialogOpen = false;
                    }
                })
                .show();
    }

    /* Ask for the "install unknown apps" permission when Android needs it. */
    private boolean canInstallPackages() {
        if (Build.VERSION.SDK_INT < 26) return true;
        try { return getPackageManager().canRequestPackageInstalls(); } catch (Exception e) { return false; }
    }

    private void askInstallPermission() {
        Toast.makeText(this, "Allow Assetpulse to install updates, then tap Update now again.",
                Toast.LENGTH_LONG).show();
        try {
            Intent i = new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,
                    Uri.parse("package:" + getPackageName()));
            startActivity(i);
        } catch (Exception ignored) {
            try { startActivity(new Intent(Settings.ACTION_SECURITY_SETTINGS)); } catch (Exception ignored2) {}
        }
    }

    /** One tap: download the package and open the installer when it lands. */
    private void downloadUpdate(String url, String version) {
        try {
            DownloadManager dm = (DownloadManager) getSystemService(DOWNLOAD_SERVICE);
            DownloadManager.Request req = new DownloadManager.Request(Uri.parse(url));
            req.setTitle("Assetpulse " + version);
            req.setDescription("Downloading the latest Assetpulse app");
            req.setMimeType("application/vnd.android.package-archive");
            req.setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED);
            /* app-specific external dir: no storage permission, still readable by
               our own content provider for the installer */
            req.setDestinationInExternalFilesDir(this, null, "Assetpulse-" + version + ".apk");
            pendingVersion = version;
            pendingDownloadId = dm.enqueue(req);
            prefs().edit().putString("pending_apk", "Assetpulse-" + version + ".apk").apply();
            Toast.makeText(this, "Downloading Assetpulse " + version + " — the installer opens when it finishes.",
                    Toast.LENGTH_LONG).show();
        } catch (Exception e) {
            try {
                startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(url)));
            } catch (ActivityNotFoundException ignored) {
                Toast.makeText(this, "Could not start the download.", Toast.LENGTH_SHORT).show();
            }
        }
    }

    private void installDownloaded(String fileName) {
        File dir = getExternalFilesDir(null);
        File apk = dir == null ? null : new File(dir, fileName);
        if (apk == null || !apk.exists()) {
            Toast.makeText(this, "The download is not ready yet — open the notification when it finishes.",
                    Toast.LENGTH_LONG).show();
            return;
        }
        if (!canInstallPackages()) { askInstallPermission(); return; }
        try {
            Uri uri = ApkProvider.uriFor(apk);
            Intent i = new Intent(Intent.ACTION_VIEW);
            i.setDataAndType(uri, "application/vnd.android.package-archive");
            i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
            startActivity(i);
        } catch (Exception e) {
            Toast.makeText(this, "Open the downloaded file from the notification to install it.",
                    Toast.LENGTH_LONG).show();
        }
    }

    @Override
    protected void onResume() {
        super.onResume();
        checkForUpdate(false);
    }


    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        if (requestCode == FILE_CHOOSER) {
            if (filePathCallback != null) {
                Uri[] out = null;
                if (resultCode == RESULT_OK && data != null && data.getData() != null) {
                    out = new Uri[]{data.getData()};
                }
                filePathCallback.onReceiveValue(out);
                filePathCallback = null;
            }
            return;
        }
        super.onActivityResult(requestCode, resultCode, data);
    }

    @Override
    public boolean onKeyDown(int keyCode, KeyEvent event) {
        if (keyCode == KeyEvent.KEYCODE_BACK) {
            if ((embeddedContainer != null && embeddedContainer.getVisibility() == View.VISIBLE)
                    || (embeddedWeb != null && embeddedWeb.getVisibility() == View.VISIBLE)) {
                if (embeddedWeb != null && embeddedWeb.canGoBack()) embeddedWeb.goBack();
                else closeEmbeddedWebViewNative("back");
                return true;
            }
            if (internalOverlay != null) { confirmCloseInternal(); return true; }
            if (web != null && web.canGoBack()) {
                web.goBack();
                return true;
            }
        }
        return super.onKeyDown(keyCode, event);
    }

    @Override
    protected void onSaveInstanceState(Bundle out) {
        super.onSaveInstanceState(out);
        if (web != null) web.saveState(out);
    }

    @Override
    protected void onDestroy() {
        try { if (downloadReceiver != null) unregisterReceiver(downloadReceiver); } catch (Exception ignored) {}
        try { if (copyReceiver != null) unregisterReceiver(copyReceiver); } catch (Exception ignored) {}
        ui.removeCallbacks(embeddedUrlPoll);
        if (internalWeb != null) { try { internalWeb.destroy(); } catch (Exception ignored) {} internalWeb = null; }
        if (embeddedWeb != null) { try { embeddedWeb.destroy(); } catch (Exception ignored) {} embeddedWeb = null; }
        if (web != null) {
            web.setVisibility(View.GONE);
            web.destroy();
            web = null;
        }
        super.onDestroy();
    }
}
