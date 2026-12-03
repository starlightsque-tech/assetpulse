package com.assetpulse.app;

import android.app.Activity;
import android.app.AlertDialog;
import android.app.DownloadManager;
import android.content.ActivityNotFoundException;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.DialogInterface;
import android.content.Intent;
import android.content.IntentFilter;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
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
import android.webkit.CookieManager;
import android.webkit.PermissionRequest;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.ImageView;
import android.widget.Toast;

import org.json.JSONObject;

import java.io.BufferedReader;
import java.io.File;
import java.io.InputStreamReader;
import java.net.HttpURLConnection;
import java.net.URL;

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
    private static final int VERSION_CODE = 202612036;
    private static final String VERSION_NAME = "1.2.2";

    private static final long CHECK_EVERY_MS = 6L * 60 * 60 * 1000;

    private WebView web;
    private ImageView splash;
    private ValueCallback<Uri[]> filePathCallback;
    private static final int FILE_CHOOSER = 1101;
    private final Handler ui = new Handler(Looper.getMainLooper());
    private boolean updateDialogOpen = false;
    private long pendingDownloadId = -1;
    private String pendingVersion = "";
    private BroadcastReceiver downloadReceiver;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        FrameLayout root = new FrameLayout(this);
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
        setContentView(root);

        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setLoadWithOverviewMode(true);
        s.setUseWideViewPort(true);
        s.setSupportZoom(false);
        s.setBuiltInZoomControls(false);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        s.setCacheMode(WebSettings.LOAD_DEFAULT);
        s.setUserAgentString(s.getUserAgentString() + " AssetpulseApp/" + VERSION_NAME + " (" + VERSION_CODE + ")");
        if (Build.VERSION.SDK_INT >= 21) {
            CookieManager.getInstance().setAcceptThirdPartyCookies(web, true);
        }
        CookieManager.getInstance().setAcceptCookie(true);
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
                request.deny();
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
        checkForUpdate(false);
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

    /** Keep the app's own pages inside; open everything else in the browser. */
    private boolean openExternally(Uri uri) {
        if (uri == null) return false;
        String scheme = uri.getScheme() == null ? "" : uri.getScheme().toLowerCase();
        if (scheme.equals("http") || scheme.equals("https")) {
            String host = uri.getHost() == null ? "" : uri.getHost().toLowerCase();
            for (String h : INTERNAL_HOSTS) {
                if (host.equals(h) || host.endsWith("." + h)) return false;
            }
            try {
                startActivity(new Intent(Intent.ACTION_VIEW, uri));
            } catch (ActivityNotFoundException ignored) {
            }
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
        if (keyCode == KeyEvent.KEYCODE_BACK && web != null) {
            if (web.canGoBack()) {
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
        if (web != null) {
            web.setVisibility(View.GONE);
            web.destroy();
            web = null;
        }
        super.onDestroy();
    }
}
