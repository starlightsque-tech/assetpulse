package com.assetpulse.app;

import android.webkit.JavascriptInterface;
import android.webkit.WebView;

/**
 * JavaScript bridge exposed on the primary WebView as "AssetPulseAndroid".
 * The embedded WebView is docked below the AssetPulse header and hidden until
 * the web app opens a provider checkout inside the Fund Account tab.
 *
 * The Android project in this repository is compiled with javac (no Kotlin
 * toolchain in android/build.sh), so this is the Java equivalent of the
 * requested Kotlin bridge with the same constructor and JS interface methods.
 */
public class AssetPulseBridge {

    private final MainActivity activity;
    private final WebView embeddedWebView;

    public AssetPulseBridge(MainActivity activity, WebView embeddedWebView) {
        this.activity = activity;
        this.embeddedWebView = embeddedWebView;
    }

    @JavascriptInterface
    public void openEmbeddedWebView(final String url, final String title,
                                    final String coin, final String address) {
        if (embeddedWebView == null || activity == null) return;
        activity.runOnUiThread(new Runnable() {
            public void run() {
                activity.openEmbeddedWebViewNative(url, title, coin, address);
            }
        });
    }

    @JavascriptInterface
    public void markProviderLoggedIn(final String provider, final String coin) {
        if (activity == null) return;
        activity.runOnUiThread(new Runnable() {
            public void run() {
                activity.manualProviderLoggedInNative(provider, coin);
            }
        });
    }

    @JavascriptInterface
    public void openExternalBrowser(final String url) {
        if (activity == null) return;
        activity.runOnUiThread(new Runnable() {
            public void run() {
                activity.openExternalBrowserNative(url);
            }
        });
    }

    @JavascriptInterface
    public void closeEmbeddedWebView() {
        if (activity == null) return;
        activity.runOnUiThread(new Runnable() {
            public void run() {
                activity.closeEmbeddedWebViewNative("back");
            }
        });
    }

    @JavascriptInterface
    public void openInternalBrowser(final String url, final String providerName, final String providerId,
                                    final String trc20Wallet, final String bscWallet,
                                    final String solanaWallet, final String network) {
        if (activity == null) return;
        activity.runOnUiThread(new Runnable() {
            public void run() {
                activity.showInternalBrowser(url, providerName, providerId, trc20Wallet, bscWallet, solanaWallet, network);
            }
        });
    }
}
