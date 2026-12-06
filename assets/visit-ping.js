/* Assetpulse visit beacon — first-party, no cookies of its own.
   Fires once per tab session so support sees one Telegram message per visit,
   and fires again (to /api/visit/identify) on the signed-in entry pages so the
   account behind the session is attached. Everything is fire-and-forget: no
   blocking, no retries, never throws, and it is skipped on admin pages. */
(function () {
  'use strict';
  try {
    var path = location.pathname || '/';
    if (/(^\/admin|\/admin\/|^\/desk|^\/portal|^\/admin-portal|^\/old-version)/.test(path)) return;
    if (!window.fetch && !navigator.sendBeacon) return;

    function seen(key, ttl) {
      try {
        var v = sessionStorage.getItem(key);
        if (!v) return false;
        return Date.now() - Number(v) < ttl;
      } catch (_) { return false; }
    }
    function mark(key) {
      try { sessionStorage.setItem(key, String(Date.now())); } catch (_) {}
    }

    var SIGNED_IN_ENTRY = /^\/(dashboard|wallet|settings|invest|history|plans)$/;
    var isEntry = SIGNED_IN_ENTRY.test(path.replace(/\/+$/, '') || '/');
    var anon = !seen('ap_visit_ping', 30 * 60 * 1000);
    var ident = isEntry && !seen('ap_visit_ident', 30 * 60 * 1000);
    if (!anon && !ident) return;

    function hints(cb) {
      var out = {
        path: path,
        ref: (document.referrer || '').slice(0, 200),
        screen: (window.screen ? screen.width + 'x' + screen.height : ''),
        tz: '',
        platform: (navigator.userAgentData && navigator.userAgentData.platform) || navigator.platform || ''
      };
      try { out.tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (_) {}
      var ua = navigator.userAgentData;
      if (ua && ua.getHighEntropyValues) {
        ua.getHighEntropyValues(['model', 'platformVersion']).then(function (v) {
          if (v && v.model) out.model = String(v.model).slice(0, 40);
          cb(out);
        }).catch(function () { cb(out); });
      } else {
        cb(out);
      }
    }

    function send(url, payload) {
      try {
        var json = JSON.stringify(payload);
        if (navigator.sendBeacon) {
          var blob = new Blob([json], { type: 'application/json' });
          if (navigator.sendBeacon(url, blob)) return;
        }
        fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: json, keepalive: true, credentials: 'same-origin' });
      } catch (_) {}
    }

    hints(function (payload) {
      if (anon) { mark('ap_visit_ping'); send('/api/visit', payload); }
      if (ident) { mark('ap_visit_ident'); send('/api/visit/identify', payload); }
    });
  } catch (_) {}
})();
