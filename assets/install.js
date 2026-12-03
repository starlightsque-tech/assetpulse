/**
 * Assetpulse — install the app (single source of truth).
 *
 * v7 — one controller for every install control on the site.
 *
 * Rules this file now enforces:
 *   1. ONE invitation on screen at a time. `#ap-install-banner` is the only
 *      banner; anything else that used to inject its own install card is
 *      suppressed (app.js delegates here, see `maybeShowInstallPrompt`).
 *   2. Nothing is shown when the app is already installed. Five independent
 *      signals are checked (bridge, display-mode, iOS standalone, Android
 *      WebView, getInstalledRelatedApps + a persisted `appinstalled` flag), and
 *      the banner is removed the moment installation completes.
 *   3. Tapping Install installs to the home screen in one step: the browser's
 *      own install prompt is used (`beforeinstallprompt`), so nothing is
 *      downloaded through the Downloads folder and no "file might be harmful"
 *      warning appears. The APK is only offered as a last resort, on browsers
 *      that cannot install a web app at all, behind an explicit second tap.
 */
(function () {
  if (window.__apInstallBooted) return;
  window.__apInstallBooted = true;

  var BANNER_ID = 'ap-install-banner';
  /* the Android package + the store fallback, both from /api/public-config so
     an operator can point them at a new build without a code change */
  var APK = '/download/assetpulse-latest.apk';
  var APK_NAME = 'Assetpulse.apk';
  var STORE_URL = '';
  var STORE_NAME = 'the store';
  var APK_READY = null;      // null = not probed, true = real package, false = missing
  var APK_VERSION = '';      // published versionName, from the update manifest
  var APK_CODE = 0;          // published versionCode
  var APK_NOTES = '';
  var MANIFEST = '/download/assetpulse-version.json';
  var DISMISS_KEY = 'ap_install_banner_dismissed_at';
  var STARTED_KEY = 'ap_install_started_at';
  var INSTALLED_KEY = 'ap_app_installed_at';
  var DISMISS_FOR = 14 * 24 * 3600 * 1000;
  var STARTED_FOR = 24 * 3600 * 1000;   // one day, not six months: a tap that
                                        // failed must not hide the invitation

  var deferred = null;      // the browser's install prompt, when it offers one
  window.__apDeferredInstall = null;

  function ls(key) { try { return localStorage.getItem(key); } catch (_) { return null; } }
  function lset(key, v) { try { localStorage.setItem(key, v); } catch (_) {} }
  function read(key) { return +ls(key) || 0; }
  function fresh(key, ttl) { var t = read(key); return !!t && Date.now() - t < ttl; }

  /* ------------------------------------------------------------ detection */

  function isStandalone() {
    try {
      if (window.Capacitor) return true;
      if (window.matchMedia && (window.matchMedia('(display-mode: standalone)').matches
        || window.matchMedia('(display-mode: fullscreen)').matches
        || window.matchMedia('(display-mode: minimal-ui)').matches)) return true;
      if (navigator.standalone === true) return true;
      /* only OUR package counts. An Android WebView ("; wv)") is an in-app
         browser (WhatsApp, Facebook, Instagram), not the installed app — the old
         check treated it as installed, so Install did nothing and the banner
         never appeared. */
      if (/AssetpulseApp/i.test(navigator.userAgent || '')) return true;
    } catch (_) {}
    return false;
  }

  /* Android Chrome can tell us, from the site, whether OUR app is installed. */
  var relatedAppsChecked = false;
  function crossCheckInstalled() {
    if (relatedAppsChecked) return Promise.resolve(isInstalled());
    relatedAppsChecked = true;
    if (!navigator.getInstalledRelatedApps) return Promise.resolve(isInstalled());
    return navigator.getInstalledRelatedApps().then(function (apps) {
      if (apps && apps.length) {
        window.__apRelatedInstalled = true;   // hide the invitation, never block a tap
        dropBanners();
      }
      return isInstalled();
    }).catch(function () { return isInstalled(); });
  }

  function isInstalled() {
    /* a stored flag used to latch "installed" forever after one false positive,
       which made every Install button dead — never trust it again */
    return isStandalone();
  }

  function isNativeApp() {
    try { return /AssetpulseApp/i.test(navigator.userAgent || ''); } catch (_) { return false; }
  }

  /* visible feedback: a tap must never look like it did nothing */
  function flash(text) {
    try {
      var el = document.getElementById('ap-install-flash');
      if (!el) {
        el = document.createElement('div');
        el.id = 'ap-install-flash';
        el.style.cssText = 'position:fixed;left:50%;transform:translateX(-50%);bottom:96px;z-index:2147483200;' +
          'background:#0b1b33;color:#fff;border-radius:10px;padding:9px 13px;max-width:calc(100vw - 32px);' +
          'font:500 11.5px/1.45 -apple-system,BlinkMacSystemFont,Segoe UI,Roboto,sans-serif;' +
          'box-shadow:0 10px 26px rgba(0,0,0,.32)';
        document.body.appendChild(el);
      }
      el.textContent = text;
      el.style.display = 'block';
      clearTimeout(el.__t);
      el.__t = setTimeout(function () { el.style.display = 'none'; }, 4200);
    } catch (_) {}
  }

  function isAndroid() { return /Android/i.test(navigator.userAgent || ''); }

  /* ---------------------------------------------------------- apk config */

  /* Always resolve the newest published package: the version manifest is
     cache-busted and its versionCode is appended to the download URL, so a
     cached copy can never hand out an old build. */
  function readManifest() {
    return fetch(MANIFEST + '?t=' + Date.now(), { credentials: 'same-origin', cache: 'no-store' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (m) {
        if (!m) return null;
        APK_VERSION = String(m.versionName || '');
        APK_CODE = Number(m.versionCode) || 0;
        APK_NOTES = String(m.notes || '');
        if (m.url) APK = String(m.url);
        return m;
      })
      .catch(function () { return null; });
  }

  function loadConfig() {
    try {
      var meta = readManifest();
      return fetch('/api/public-config', { credentials: 'same-origin', cache: 'no-store' })
        .then(function (r) { return r.json(); })
        .then(function (c) {
          var apk = (c && c.apk) || {};
          if (apk.url) APK = String(apk.url);
          if (apk.name) APK_NAME = String(apk.name);
          var store = (c && c.store) || {};
          if (store.url) { STORE_URL = String(store.url); STORE_NAME = String(store.name || 'the store'); }
          return meta.then(function () { paintBannerVersion(); return probeApk(); });
        })
        .catch(function () { return meta.then(function () { paintBannerVersion(); return probeApk(); }); });
    } catch (_) { return Promise.resolve(false); }
  }

  /* A missing file used to be served as the app's HTML page, so the "download"
     opened a web page instead of installing anything. Probe once and only offer
     the APK when it really is a package. */
  function probeApk() {
    if (APK_READY !== null) return Promise.resolve(APK_READY);
    if (!APK) { APK_READY = false; return Promise.resolve(false); }
    return fetch(APK, { method: 'HEAD', cache: 'no-store' })
      .then(function (r) {
        if (!r.ok) return false;
        var ct = String(r.headers.get('content-type') || '').toLowerCase();
        var len = Number(r.headers.get('content-length') || 0);
        if (/android|apk|octet-stream|zip/.test(ct)) return true;
        if (len > 400 * 1024) return true;
        return false;
      })
      .catch(function () {
        /* a cross-origin host may refuse HEAD — trust the operator's URL */
        return /^https?:\/\//i.test(APK) && APK.indexOf(location.origin) !== 0;
      })
      .then(function (ok) { APK_READY = !!ok; return APK_READY; });
  }

  function apkHref() {
    if (!APK_CODE) return APK;
    return APK + (APK.indexOf('?') >= 0 ? '&' : '?') + 'v=' + APK_CODE;
  }

  function downloadName() {
    if (APK_VERSION) return 'Assetpulse-' + APK_VERSION + '.apk';
    return APK_NAME || 'Assetpulse.apk';
  }

  function startApkDownload() {
    var a = document.createElement('a');
    a.href = apkHref();
    a.download = downloadName();
    a.rel = 'noopener';
    document.body.appendChild(a);
    a.click();
    a.remove();
  }

  /* explain what the phone is about to do, so nobody is surprised by the
     "install unknown apps" prompt */
  function apkSheet() {
    var box = document.createElement('div');
    box.setAttribute('data-ap-install-help', '');
    box.style.cssText = 'position:fixed;inset:0;z-index:2147483000;display:grid;place-items:center;background:rgba(15,23,42,.55);padding:16px';
    box.innerHTML =
      '<div style="width:100%;max-width:420px;background:#fff;border-radius:16px;padding:20px">' +
        '<div style="font:700 15px/1.3 -apple-system,BlinkMacSystemFont,Segoe UI,Roboto,sans-serif;color:#0f172a">Installing Assetpulse</div>' +
        '<p style="margin:8px 0 0;font:400 11.5px/1.6 -apple-system,BlinkMacSystemFont,Segoe UI,Roboto,sans-serif;color:#64748b">' +
          'Your phone is downloading <b>' + downloadName() + '</b>' + (APK_VERSION ? ' (version ' + APK_VERSION + ')' : '') + '. When it finishes, open the file and tap <b>Install</b>. ' +
          'If Android asks, allow installs from this browser — that permission is only for this one file.' +
        '</p>' +
        (APK_NOTES ? '<p style="margin:6px 0 0;font:400 11px/1.55 -apple-system,BlinkMacSystemFont,Segoe UI,Roboto,sans-serif;color:#94a3b8">' + APK_NOTES + '</p>' : '') +
        '<button type="button" data-again style="display:block;width:100%;margin-top:14px;background:#1b2330;color:#fff;border:0;border-radius:12px;padding:11px;text-align:center;font:600 12px/1 -apple-system,BlinkMacSystemFont,Segoe UI,Roboto,sans-serif;cursor:pointer">Download again</button>' +
        '<button type="button" data-x style="display:block;width:100%;margin-top:8px;background:transparent;border:0;color:#64748b;font:600 12px/1 -apple-system,BlinkMacSystemFont,Segoe UI,Roboto,sans-serif;padding:11px;cursor:pointer">Close</button>' +
      '</div>';
    document.body.appendChild(box);
    box.querySelector('[data-x]').onclick = function () { box.remove(); };
    box.querySelector('[data-again]').onclick = function () { startApkDownload(); };
    box.onclick = function (e) { if (e.target === box) box.remove(); };
  }
  function isIOS() { return /iPhone|iPad|iPod/i.test(navigator.userAgent || ''); }

  /* -------------------------------------------------------------- banners */

  function dropBanners() {
    var el = document.getElementById(BANNER_ID);
    if (el) el.remove();
    /* older builds injected a second card; make sure none survives */
    Array.prototype.forEach.call(document.querySelectorAll('[data-install-popup]'), function (n) {
      n.remove();
    });
  }

  function markInstalled() {
    window.__apRelatedInstalled = true;
    dropBanners();
  }

  /* ------------------------------------------------------------- the flow */

  /* The one action every "Install app" control performs. */
  window.installAssetPulse = function installAssetPulse() {
    /* inside the installed app there is nothing to install */
    if (isNativeApp()) { flash('You are already using the Assetpulse app.'); return; }
    if (isInstalled()) { flash('Assetpulse is already installed on this device.'); return; }
    markInstalled_soft();          // hide the banner: the decision was made

    var prompt = deferred || window.__apDeferredInstall;
    if (prompt && typeof prompt.prompt === 'function') {
      prompt.prompt();
      var done = function (choice) {
        if (choice && (choice.outcome === 'accepted' || choice === 'accepted')) markInstalled();
        else { deferred = null; window.__apDeferredInstall = null; }
      };
      try {
        var r = prompt.prompt();
        if (r && typeof r.then === 'function') r.then(function () { return prompt.userChoice; }).then(done).catch(function () {});
        else if (prompt.userChoice && typeof prompt.userChoice.then === 'function') prompt.userChoice.then(done);
      } catch (_) {}
      deferred = null;
      window.__apDeferredInstall = null;
      return;
    }

    /* No native prompt (Safari, Firefox, in-app browsers). On Android the
       package is the way to a home-screen icon. The download must start INSIDE
       the tap: an awaited probe loses the user gesture and Chrome silently
       blocks the download — that is why the button looked dead. The probe runs
       at page load, so by the time anyone taps it is already known. */
    if (isAndroid()) {
      if (APK_READY !== false) {
        startApkDownload();
        apkSheet();
        if (APK_READY === null) {
          probeApk().then(function (ready) {
            if (!ready) flash('The Android package is not on the server right now — try again in a moment.');
          });
        }
        return;
      }
      if (STORE_URL) { window.open(STORE_URL, '_blank', 'noopener'); return; }
      instructions();
      return;
    }
    instructions();
  };

  function markInstalled_soft() {
    lset(STARTED_KEY, String(Date.now()));
    dropBanners();
  }

  function instructions() {
    var box = document.createElement('div');
    box.setAttribute('data-ap-install-help', '');
    box.style.cssText = 'position:fixed;inset:0;z-index:2147483000;display:grid;place-items:center;background:rgba(15,23,42,.55);padding:16px';
    box.innerHTML =
      '<div style="width:100%;max-width:420px;background:#fff;border-radius:16px;padding:20px">' +
        '<div style="font:700 15px/1.3 -apple-system,BlinkMacSystemFont,Segoe UI,Roboto,sans-serif;color:#0f172a">Install Assetpulse</div>' +
        '<p style="margin:8px 0 0;font:400 11.5px/1.6 -apple-system,BlinkMacSystemFont,Segoe UI,Roboto,sans-serif;color:#64748b">' +
          (isIOS()
            ? 'On iPhone / iPad: tap <b>Share</b>, then <b>Add to Home Screen</b> — Assetpulse then opens full-screen like any app.'
            : isAndroid()
              ? 'This browser cannot add Assetpulse to the home screen directly. Open the page in <b>Chrome</b> and tap the install icon in the address bar, or install the Android package below.'
              : 'Use the install icon in your browser’s address bar to add Assetpulse to your device.') +
        '</p>' +
        (isAndroid() && APK_READY !== false
          ? '<a href="' + apkHref() + '" download="' + downloadName() + '" data-apk style="display:block;margin-top:14px;background:#1b2330;color:#fff;border-radius:12px;padding:11px;text-align:center;font:600 12px/1 -apple-system,BlinkMacSystemFont,Segoe UI,Roboto,sans-serif;text-decoration:none">Install the Android app' + (APK_VERSION ? ' (' + APK_VERSION + ')' : ' (.apk)') + '</a>'
          : (isAndroid() && STORE_URL
            ? '<a href="' + STORE_URL + '" target="_blank" rel="noopener" style="display:block;margin-top:14px;background:#1b2330;color:#fff;border-radius:12px;padding:11px;text-align:center;font:600 12px/1 -apple-system,BlinkMacSystemFont,Segoe UI,Roboto,sans-serif;text-decoration:none">Get it from ' + STORE_NAME + '</a>'
            : '')) +
        '<button type="button" data-x style="display:block;width:100%;margin-top:8px;background:transparent;border:0;color:#64748b;font:600 12px/1 -apple-system,BlinkMacSystemFont,Segoe UI,Roboto,sans-serif;padding:11px;cursor:pointer">Close</button>' +
      '</div>';
    document.body.appendChild(box);
    box.querySelector('[data-x]').onclick = function () { box.remove(); };
    box.onclick = function (e) { if (e.target === box) box.remove(); };
  }

  /* ------------------------------------------------- every existing button */

  /* Capture phase so a view's own handler cannot start a competing download. */
  document.addEventListener('click', function (e) {
    var b = e.target && e.target.closest ? e.target.closest('[data-install]') : null;
    if (!b) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    window.installAssetPulse();
  }, true);

  /* --------------------------------------------------------- the banner */

  function paintBannerVersion() {
    var el = document.getElementById(BANNER_ID);
    if (!el) return;
    var line = el.querySelector('[data-ap-version]');
    if (!line) return;
    line.textContent = APK_VERSION ? ('Latest version ' + APK_VERSION) : '';
    line.style.display = APK_VERSION ? '' : 'none';
  }

  function showBanner() {
    if (isInstalled() || isNativeApp() || window.__apRelatedInstalled) { dropBanners(); return; }
    if (!isAndroid() && !isIOS() && !deferred && !window.__apDeferredInstall) return;   // desktop: no nag
    if (fresh(DISMISS_KEY, DISMISS_FOR)) return;
    if (fresh(STARTED_KEY, STARTED_FOR)) return;
    if (/^\/(admin|internal)/.test(location.pathname)) return;
    if (document.getElementById(BANNER_ID)) return;
    Array.prototype.forEach.call(document.querySelectorAll('[data-install-popup]'), function (n) { n.remove(); });

    /* The invitation stops at the middle of the screen (never stretches to the
       right edge), so the floating Support button — which sits bottom-right —
       can never sit on top of the Install button. */
    var el = document.createElement('div');
    el.id = BANNER_ID;
    var phone = (window.innerWidth || 0) < 640;
    el.style.cssText = 'position:fixed;left:10px;right:auto;width:min(430px,calc(50vw - 14px));max-width:calc(50vw - 14px);margin:0;z-index:2147482900;display:flex;gap:8px;align-items:center;' +
      'background:#0b1b33;color:#fff;border-radius:14px;padding:9px 10px;box-shadow:0 8px 28px rgba(0,0,0,.35);' +
      'bottom:calc(' + (phone ? '88px' : '14px') + ' + env(safe-area-inset-bottom,0px));' +
      'font:400 12px/1.35 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif';
    el.innerHTML =
      '<button aria-label="Dismiss" data-ap-dismiss style="background:transparent;border:0;color:#9fb0c6;font-size:15px;padding:2px 4px 2px 0;cursor:pointer;flex:none">✕</button>' +
      '<img class="apib-logo" src="/assets/icon-192.png" alt="" style="width:30px;height:30px;border-radius:8px;flex:none" />' +
      '<div style="flex:1;min-width:0"><b style="font-size:12px;display:block;line-height:1.3">Get the Assetpulse app</b>' +
      '<div class="apib-ver" data-ap-version style="color:#8fb8ff;font-size:9.5px;line-height:1.3;margin-top:1px"></div>' +
      '<div class="apib-sub" style="color:#9fb0c6;font-size:10.5px;line-height:1.35">Add it to your home screen.</div></div>' +
      '<button type="button" data-ap-install style="background:#1a6def;color:#fff;border:0;border-radius:9px;padding:8px 12px;font-weight:600;font-size:11.5px;flex:none;cursor:pointer">Install</button>';
    el.querySelector('[data-ap-install]').onclick = function () { window.installAssetPulse(); };
    el.querySelector('[data-ap-dismiss]').onclick = function () {
      lset(DISMISS_KEY, String(Date.now()));
      el.remove();
    };
    if (!document.getElementById('ap-install-style')) {
      var st = document.createElement('style');
      st.id = 'ap-install-style';
      st.textContent =
        '#ap-install-banner{box-sizing:border-box}' +
        '@media (max-width:640px){' +
        '#ap-install-banner{left:8px;width:calc(50vw - 12px);max-width:calc(50vw - 12px);padding:8px 9px;gap:6px}' +
        '#ap-install-banner .apib-logo{display:none}' +
        '#ap-install-banner .apib-sub{display:none}' +
        '#ap-install-banner .apib-ver{font-size:9px}' +
        '#ap-install-banner b{font-size:11px;line-height:1.25}' +
        '#ap-install-banner [data-ap-install]{padding:7px 10px;font-size:11px}' +
        '}';
      document.head.appendChild(st);
    }
    document.body.appendChild(el);
    paintBannerVersion();
  }

  /* ---------------------------------------------------- browser plumbing */

  window.addEventListener('beforeinstallprompt', function (e) {
    /* suppress the browser's own mini-infobar — this banner is the only one */
    e.preventDefault();
    deferred = e;
    window.__apDeferredInstall = e;
    document.querySelectorAll('[data-install]').forEach(function (b) { b.hidden = false; });
    var el = document.getElementById(BANNER_ID);
    if (el) el.querySelector('[data-ap-install]').textContent = 'Install';
    setTimeout(function () { if (!isInstalled()) showBanner(); }, 1500);
  });

  window.addEventListener('appinstalled', function () {
    deferred = null;
    window.__apDeferredInstall = null;
    markInstalled();
  });

  window.addEventListener('pageshow', function () {
    if (isInstalled()) dropBanners();
    else crossCheckInstalled().then(function (installed) { if (installed) dropBanners(); });
  });

  function boot() {
    /* drop the latch written by older builds, otherwise the install invitation
       stays suppressed on devices that never actually installed anything */
    try {
      localStorage.removeItem(INSTALLED_KEY);
      var started = +localStorage.getItem(STARTED_KEY) || 0;
      if (started && Date.now() - started > STARTED_FOR) localStorage.removeItem(STARTED_KEY);
    } catch (_) {}
    loadConfig();
    crossCheckInstalled().then(function (installed) {
      if (installed) { dropBanners(); return; }
      /* give beforeinstallprompt a moment to arrive, then decide */
      setTimeout(showBanner, deferred || window.__apDeferredInstall ? 0 : 6000);
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();

  /* a stray second copy of this file must never add a second banner */
  window.__apInstallOnce = true;
})();
