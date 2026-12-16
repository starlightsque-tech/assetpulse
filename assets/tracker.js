/* Assetpulse visitor tracker — first-party, no cookies, no dependencies.
   Loaded on every page with `defer`. It no-ops quickly when the tracker is
   switched off in Admin → Live visitors, and it never throws or logs unless
   the page is opened with ?ap_track_debug=1. */
(function () {
  'use strict';
  var w = window;
  var d = document;
  if (!w || !d || w.__apTrack) return;
  w.__apTrack = true;

  var DEBUG = /(?:^|[?&])ap_track_debug=1(?:&|$)/.test(location.search);
  var ENDPOINT = '/api/track';
  var MAX_BATCH = 40;
  var MAX_SESSION = 200;
  var queue = [];
  var sent = 0;
  var started = false;
  var heartbeatTimer = null;
  var lastActivity = Date.now();
  var maxScroll = 0;
  var scrollMarks = {};
  var sid = null;
  var vid = null;
  var cfg = null;
  var flushTimer = null;
  var hiddenAt = 0;
  var returnCount = 0;

  function hex(n) {
    var a = new Uint8Array(n);
    try { crypto.getRandomValues(a); } catch (_) {
      for (var i = 0; i < n; i++) a[i] = Math.floor(Math.random() * 256);
    }
    var s = '';
    for (var j = 0; j < a.length; j++) s += ('0' + a[j].toString(16)).slice(-2);
    return s;
  }
  function store(kind, key, val) {
    try {
      var s = kind === 'local' ? w.localStorage : w.sessionStorage;
      if (val === undefined) return s.getItem(key);
      s.setItem(key, val);
    } catch (_) {}
    return null;
  }
  function newSession() {
    sid = hex(12);
    store('session', 'ap_sid', JSON.stringify({ id: sid, at: Date.now() }));
  }
  function sessionId() {
    var raw = store('session', 'ap_sid');
    if (raw) {
      try {
        var o = JSON.parse(raw);
        if (o && typeof o.id === 'string' && Date.now() - Number(o.at || 0) < 1800000) return o.id;
      } catch (_) {}
    }
    newSession();
    return sid;
  }
  function visitorId() {
    var v = store('local', 'ap_vid');
    if (v && /^[a-f0-9]{32}$/.test(v)) return v;
    v = hex(16);
    store('local', 'ap_vid', v);
    return v;
  }

  function text(el) {
    if (!el) return '';
    var s = el.getAttribute && (el.getAttribute('aria-label') || el.getAttribute('title'));
    if (!s) s = el.innerText || el.textContent || '';
    return String(s).replace(/\s+/g, ' ').trim().slice(0, 80);
  }
  function selector(el) {
    if (!el || !el.tagName) return null;
    var out = el.tagName.toLowerCase();
    if (el.id) return out + '#' + String(el.id).slice(0, 40);
    var cls = String(el.className || '').split(/\s+/).filter(Boolean).slice(0, 2);
    if (cls.length) out += '.' + cls.join('.').slice(0, 60);
    return out.slice(0, 90);
  }
  function pctX(e) { return Math.max(0, Math.min(100, Math.round((e.clientX / Math.max(1, w.innerWidth)) * 1000) / 10)); }
  function pctY(e) { return Math.max(0, Math.min(100, Math.round(((e.clientY + w.scrollY) / Math.max(1, d.documentElement.scrollHeight)) * 1000) / 10)); }

  function push(kind, extra) {
    if (!started || sent + queue.length >= MAX_SESSION) return;
    var ev = {
      kind: kind,
      path: location.pathname + location.search,
      title: (d.title || '').slice(0, 160),
      ts: new Date().toISOString()
    };
    if (extra) for (var k in extra) if (extra[k] != null) ev[k] = extra[k];
    queue.push(ev);
    if (queue.length >= MAX_BATCH) flush();
    else scheduleFlush();
  }
  function scheduleFlush() {
    if (flushTimer) return;
    flushTimer = setTimeout(function () { flushTimer = null; flush(); }, 4000);
  }

  function payload(batch) {
    return JSON.stringify({ sid: sessionId(), vid: visitorId(), events: batch });
  }
  function flush(beacon) {
    if (!queue.length) return;
    var batch = queue.slice(0, MAX_BATCH);
    queue = queue.slice(batch.length);
    sent += batch.length;
    var body = payload(batch);
    if (DEBUG) { try { console.info('[ap-track] flush', batch.length, batch); } catch (_) {} }
    try {
      if (beacon && navigator.sendBeacon) {
        var ok = navigator.sendBeacon(ENDPOINT, new Blob([body], { type: 'application/json' }));
        if (ok) return;
      }
      fetch(ENDPOINT, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: body,
        keepalive: true,
        credentials: 'same-origin'
      }).catch(function () {});
    } catch (_) {}
  }

  function routeChange() {
    lastActivity = Date.now();
    push('route');
    maxScroll = 0;
    scrollMarks = {};
  }

  function start() {
    if (started) return;
    started = true;
    visitorId();
    sessionId();
    push('pageview', {
      referrer: d.referrer || null,
      screen: (w.screen ? w.screen.width + 'x' + w.screen.height : null),
      lang: navigator.language || null,
      tz: (function () { try { return Intl.DateTimeFormat().resolvedOptions().timeZone; } catch (_) { return null; } })()
    });

    var hb = Math.max(10, Math.min(120, Number(cfg && cfg.heartbeat) || 20));
    heartbeatTimer = setInterval(function () {
      if (d.visibilityState !== 'visible') return;
      /* keep every open visitor marked live, even while they read a long page */
      push('beat');
    }, hb * 1000);

    /* SPA route changes */
    ['pushState', 'replaceState'].forEach(function (m) {
      var orig = history[m];
      if (typeof orig !== 'function') return;
      history[m] = function () {
        var r = orig.apply(this, arguments);
        try { routeChange(); } catch (_) {}
        return r;
      };
    });
    w.addEventListener('popstate', function () { try { routeChange(); } catch (_) {} });

    /* clicks — internal, outbound and buttons */
    d.addEventListener('click', function (e) {
      lastActivity = Date.now();
      var el = e.target;
      while (el && el !== d.body && el.tagName !== 'A' && el.tagName !== 'BUTTON' && !(el.getAttribute && (el.getAttribute('role') === 'button' || el.getAttribute('aria-label')))) {
        el = el.parentElement;
      }
      if (!el || el === d.body) el = e.target;
      var tag = String(el.tagName || '').toLowerCase();
      var href = el.getAttribute ? (el.getAttribute('href') || null) : null;
      push('click', {
        label: text(el) || tag,
        value: href ? String(href).slice(0, 200) : selector(el),
        x: pctX(e),
        y: pctY(e)
      });
    }, true);

    /* scroll depth milestones, once each */
    w.addEventListener('scroll', function () {
      lastActivity = Date.now();
      var doc = d.documentElement;
      var max = Math.max(1, doc.scrollHeight - w.innerHeight);
      var p = Math.min(100, Math.round((w.scrollY / max) * 100));
      if (p > maxScroll) maxScroll = p;
      [25, 50, 75, 100].forEach(function (m) {
        if (maxScroll >= m && !scrollMarks[m]) {
          scrollMarks[m] = 1;
          push('scroll', { value: String(m) });
        }
      });
    }, { passive: true });

    /* form fields — name/placeholder ONLY, never the value */
    d.addEventListener('focusin', function (e) {
      lastActivity = Date.now();
      var el = e.target;
      if (!el || !/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName || '')) return;
      var type = String(el.getAttribute('type') || '').toLowerCase();
      if (type === 'password' || type === 'hidden') return;
      var label = el.getAttribute('name') || el.getAttribute('placeholder') || el.getAttribute('aria-label') || el.id || el.tagName.toLowerCase();
      push('form', { label: String(label).slice(0, 60), value: type || null });
    }, true);

    function leave() {
      var dur = Math.max(0, Date.now() - (Number(sessionStart) || Date.now()));
      push('leave', { value: String(dur) });
      flush(true);
    }
    var sessionStart = Date.now();
    /* returning after leaving the tab/app: mark it so the backend notifies
       Telegram that the user is back on Assetpulse. */
    function returned() {
      lastActivity = Date.now();
      var away = hiddenAt ? Math.max(0, Date.now() - hiddenAt) : 0;
      hiddenAt = 0;
      if (away >= 5000) {
        returnCount += 1;
        push('return', { value: String(away), label: 'returned to app' });
        flush();
      }
    }
    d.addEventListener('visibilitychange', function () {
      if (d.visibilityState === 'hidden') { hiddenAt = Date.now(); leave(); }
      else returned();
    });
    w.addEventListener('pagehide', function () { hiddenAt = Date.now(); leave(); });
    w.addEventListener('beforeunload', function () { flush(true); });
    w.addEventListener('pageshow', function () { if (hiddenAt) returned(); });
    w.addEventListener('focus', function () { if (hiddenAt) returned(); });
  }

  /* one short-lived config read; cached for 5 minutes per tab */
  function readConfig() {
    try {
      var raw = store('session', 'ap_track_cfg');
      if (raw) {
        var o = JSON.parse(raw);
        if (o && Date.now() - Number(o.at || 0) < 300000) return o.cfg;
      }
    } catch (_) {}
    return null;
  }
  function saveConfig(c) {
    try { store('session', 'ap_track_cfg', JSON.stringify({ at: Date.now(), cfg: c })); } catch (_) {}
  }

  function boot() {
    /* Track every visitor on AssetPulse, including browsers with Do Not Track
       or Global Privacy Control set; the tracker stores no cookies and no raw IP. */
    var cached = readConfig();
    if (cached) {
      cfg = cached;
      if (cfg.enabled) start();
      return;
    }
    try {
      fetch('/api/track/config', { credentials: 'same-origin', cache: 'no-store' })
        .then(function (r) { return r.json(); })
        .then(function (c) {
          if (!c || !c.ok) return;
          cfg = c;
          saveConfig(c);
          if (c.enabled) start();
        })
        .catch(function () {});
    } catch (_) {}
  }

  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', boot, { once: true });
  else boot();
})();
