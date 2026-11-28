/**
 * Assetpulse — tawk.to chatbox boot.
 *
 * Loaded by every page of the app (public pages, the investor account and the
 * admin console) so the chatbox is present everywhere, including pages that do
 * not load app.js.
 *
 * The widget id comes from Admin → Settings → tawk_property, e.g.
 *   "6b06c9e9cd378f3cfa9ee825/1k8989gto"
 * and the bootstrap is fetched same-origin through /tawk.js (the Worker proxies
 * https://embed.tawk.to/<property>). That matters: embed.tawk.to answers with
 * application/x-javascript and no CORS headers, so a direct <script> from the
 * browser can be blocked by Chrome's ORB. Proxying makes the widget reliable
 * without exposing anything secret.
 */
(function () {
  if (window.__apChatBooted) return;
  window.__apChatBooted = true;

  var FALLBACK_PROPERTY = '6b06c9e9cd378f3cfa9ee825/1k8989gto';

  /* Auto-opening the chatbox on arrival is disabled on purpose. It used to pop
     open ~1.2s after every page load, which hijacked the screen on account
     pages and inside the Android app. The widget still loads and still sits as
     a bubble in the corner; it only opens when the visitor asks for it — via a
     [data-livechat] button, the bubble itself, or window.openSupportChat(). */
  var AUTO_OPEN_ON_LOAD = false;

  /* ------------------------------------------------ public API */
  window.openSupportChat = function openSupportChat() {
    var T = window.Tawk_API;
    if (T && typeof T.maximize === 'function') {
      if (typeof T.showWidget === 'function') T.showWidget();
      return T.maximize();
    }
    window.Tawk_API = window.Tawk_API || {};
    var prev = window.Tawk_API.onLoad;
    window.Tawk_API.onLoad = function () {
      if (typeof prev === 'function') prev();
      var W = window.Tawk_API;
      if (W && typeof W.maximize === 'function') W.maximize();
    };
  };

  function boot(property, autoOpen, visible) {
    if (window.__tawkApiLoaded) return;
    window.__tawkApiLoaded = true;

    window.Tawk_API = window.Tawk_API || {};
    window.Tawk_LoadStart = new Date();

    /* pop up on arrival only if both the admin setting AND the client flag allow it */
    if (visible && autoOpen && AUTO_OPEN_ON_LOAD) {
      var prevLoad = window.Tawk_API.onLoad;
      window.Tawk_API.onLoad = function () {
        if (typeof prevLoad === 'function') prevLoad();
        setTimeout(function () {
          try {
            var T = window.Tawk_API;
            if (!T) return;
            if (typeof T.showWidget === 'function') T.showWidget();
            if (typeof T.maximize === 'function') T.maximize();
          } catch (e) {}
        }, 1200);
      };
    }

    var s1 = document.createElement('script');
    s1.async = true;
    s1.charset = 'UTF-8';
    s1.src = '/tawk.js?v=2';
    /* if the same-origin proxy is unavailable, fall back to the canonical URL */
    s1.onerror = function () {
      var direct = document.createElement('script');
      direct.async = true;
      direct.charset = 'UTF-8';
      direct.src = 'https://embed.tawk.to/' + property;
      direct.setAttribute('crossorigin', '*');
      document.head.appendChild(direct);
    };
    document.head.appendChild(s1);

    /* watchdogs: some intermediaries answer /tawk.js with an HTML shell (200),
       which never fires onerror and never boots the widget. If the API is still
       missing after a few seconds, load the canonical embed URL once. */
    var tries = 0;
    var watchdog = setInterval(function () {
      tries += 1;
      var ok = window.Tawk_API && typeof window.Tawk_API.maximize === 'function';
      if (ok) { clearInterval(watchdog); return; }
      if (tries >= 3) {
        clearInterval(watchdog);
        if (!window.__tawkDirectTried) {
          window.__tawkDirectTried = true;
          var direct = document.createElement('script');
          direct.async = true;
          direct.charset = 'UTF-8';
          direct.src = 'https://embed.tawk.to/' + property;
          direct.setAttribute('crossorigin', '*');
          document.head.appendChild(direct);
        }
      }
    }, 2500);

    if (!visible) {
      var hide = setInterval(function () {
        if (window.Tawk_API && typeof window.Tawk_API.hideWidget === 'function') {
          window.Tawk_API.hideWidget();
          clearInterval(hide);
        }
      }, 500);
      setTimeout(function () { clearInterval(hide); }, 15000);
    }
  }

  /* ------------------------------------------------ resolve the property */
  fetch('/api/public-config', { headers: { accept: 'application/json' } })
    .then(function (r) { return r.json(); })
    .then(function (cfg) {
      var t = (cfg && cfg.tawk) || {};
      var property = String(t.property || '').trim() || FALLBACK_PROPERTY;
      boot(property, t.auto_open !== false, t.visible !== false);
    })
    .catch(function () { boot(FALLBACK_PROPERTY, AUTO_OPEN_ON_LOAD, true); });

  /* ------------------------------------------------ support buttons */
  document.addEventListener('click', function (ev) {
    var el = ev.target && ev.target.closest
      ? ev.target.closest('[data-livechat], [data-support-chat], [data-livechat-drawer], [data-open-chat]')
      : null;
    if (!el) return;
    if (el.hasAttribute('data-chat-fallback')) return;
    ev.preventDefault();
    window.openSupportChat();
  });
})();
