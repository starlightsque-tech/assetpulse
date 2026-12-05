/* Assetpulse — live visitor dashboard (admin).
   Polls /api/admin/tracker/* while the tab is visible, backs off when hidden. */
(function () {
  'use strict';

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var state = {
    settings: null,
    sessions: [],
    events: [],
    lastEventId: 0,
    filter: 'all',
    search: '',
    paused: false,
    hours: 24,
    timer: null,
    clockTimer: null,
    drawerSession: null,
    authed: true,
  };

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function toast(msg, isErr) {
    var t = $('#toast');
    t.textContent = msg;
    t.className = 'toast show' + (isErr ? ' err' : '');
    clearTimeout(t.__t);
    t.__t = setTimeout(function () { t.className = 'toast'; }, 3200);
  }
  function fmtDuration(ms) {
    var s = Math.max(0, Math.round((Number(ms) || 0) / 1000));
    if (s < 60) return s + 's';
    var m = Math.floor(s / 60);
    if (m < 60) return m + 'm ' + (s % 60) + 's';
    return Math.floor(m / 60) + 'h ' + (m % 60) + 'm';
  }
  function hhmm(ts) {
    if (!ts) return '—';
    var d = new Date(ts);
    if (isNaN(d.getTime())) return '—';
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }
  function hhmmss(ts) {
    if (!ts) return '—';
    var d = new Date(ts);
    if (isNaN(d.getTime())) return '—';
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  }
  function ago(ts) {
    var d = new Date(ts || 0).getTime();
    if (!d) return '—';
    var s = Math.max(0, Math.round((Date.now() - d) / 1000));
    if (s < 60) return s + 's ago';
    if (s < 3600) return Math.floor(s / 60) + 'm ago';
    if (s < 86400) return Math.floor(s / 3600) + 'h ago';
    return Math.floor(s / 86400) + 'd ago';
  }
  function flag(cc) {
    var c = String(cc || '').toUpperCase();
    if (!/^[A-Z]{2}$/.test(c)) return '🌐';
    return String.fromCodePoint(0x1f1e6 + c.charCodeAt(0) - 65, 0x1f1e6 + c.charCodeAt(1) - 65);
  }

  async function api(path, opts) {
    opts = opts || {};
    var res = await fetch(path, {
      method: opts.method || 'GET',
      headers: opts.body ? { 'content-type': 'application/json' } : undefined,
      body: opts.body ? JSON.stringify(opts.body) : undefined,
      credentials: 'same-origin',
      cache: 'no-store',
    });
    if (res.status === 401 || res.status === 403) {
      state.authed = false;
      showBanner(res.status === 401
        ? 'Your admin session has expired — sign in again to see live visitors.'
        : 'This account is not an administrator.');
      throw new Error(res.status === 401 ? 'unauthorized' : 'forbidden');
    }
    var data = await res.json().catch(function () { return {}; });
    if (!res.ok) throw new Error(data.error || ('HTTP ' + res.status));
    return data;
  }

  function showBanner(text) {
    var b = $('#banner');
    b.classList.remove('hidden');
    $('#banner-text').textContent = text;
    $('#banner-link').textContent = 'Sign in as admin';
    $('#banner-link').href = '/login?next=/admin/tracker';
    $('#live-dot').classList.add('off');
  }

  /* ---------------------------------------------------------- overview */
  async function loadOverview() {
    try {
      var d = await api('/api/admin/tracker/overview?hours=' + state.hours);
      state.settings = d.settings;
      renderStats(d.stats);
      renderSpark(d.hourly || []);
      renderBars('#top-pages', (d.top_pages || []).map(function (p) { return { label: p.path, n: p.n }; }), 'No pageviews yet');
      renderBreakdown(d);
      renderSettings(d.settings);
      var live = (d.stats && d.stats.live) || 0;
      $('#s-live').textContent = live;
      $('#live-count').textContent = live + (live === 1 ? ' live' : ' live');
      $('#live-dot').classList.toggle('off', !(d.settings && d.settings.enabled));
      $('#state-label').textContent = d.settings && d.settings.enabled ? 'tracker installed' : 'tracker paused';
      $('#btn-install').textContent = d.settings && d.settings.enabled ? 'Uninstall tracker' : 'Install tracker';
    } catch (e) { /* banner already shown for 401/403 */ }
  }

  function renderStats(s) {
    s = s || {};
    $('#s-live').textContent = s.live == null ? '—' : s.live;
    $('#s-visitors').textContent = s.visitors == null ? '—' : s.visitors;
    $('#s-pageviews').textContent = s.pageviews == null ? '—' : s.pageviews;
    $('#s-avg').textContent = s.avg_ms ? fmtDuration(s.avg_ms) : '—';
    $('#s-bounce').textContent = s.bounce_rate == null ? '—' : s.bounce_rate + '%';
  }

  function renderSpark(hourly) {
    var svg = $('#spark');
    if (!hourly || !hourly.length) {
      svg.innerHTML = '';
      $('#spark-meta').textContent = 'no data';
      return;
    }
    var max = Math.max(1, Math.max.apply(null, hourly.map(function (h) { return Number(h.n) || 0; })));
    var w = 300, h = 70, step = w / Math.max(1, hourly.length - 1);
    var pts = hourly.map(function (p, i) {
      var x = i * step;
      var y = h - 4 - ((Number(p.n) || 0) / max) * (h - 10);
      return [x, y];
    });
    var line = pts.map(function (p, i) { return (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1); }).join(' ');
    var area = line + ' L' + w + ' ' + h + ' L0 ' + h + ' Z';
    svg.innerHTML =
      '<defs><linearGradient id="sg" x1="0" y1="0" x2="0" y2="1">' +
      '<stop offset="0%" stop-color="#22d3ee" stop-opacity=".35"/><stop offset="100%" stop-color="#22d3ee" stop-opacity="0"/></linearGradient></defs>' +
      '<path d="' + area + '" fill="url(#sg)"/>' +
      '<path d="' + line + '" fill="none" stroke="#38bdf8" stroke-width="1.6" stroke-linejoin="round"/>';
    $('#spark-meta').textContent = 'peak ' + max + '/h';
  }

  function renderBars(sel, rows, emptyText) {
    var box = $(sel);
    if (!rows.length) { box.innerHTML = '<div class="empty">' + esc(emptyText) + '</div>'; return; }
    var max = Math.max.apply(null, rows.map(function (r) { return Number(r.n) || 0; })) || 1;
    box.innerHTML = rows.slice(0, 8).map(function (r) {
      var n = Number(r.n) || 0;
      return '<div class="bar"><div class="lbl">' + esc(r.label || '—') + '</div>' +
        '<div class="track"><div class="fill" style="width:' + Math.max(3, Math.round((n / max) * 100)) + '%"></div></div>' +
        '<div class="n">' + n + '</div></div>';
    }).join('');
  }

  function renderBreakdown(d) {
    var countries = (d.top_countries || []).slice(0, 5);
    var devices = (d.devices || []);
    var browsers = (d.browsers || []).slice(0, 4);
    var refs = (d.referrers || []).slice(0, 4);
    var html = '';
    if (countries.length) {
      html += '<div class="tiny muted" style="margin-bottom:3px">Countries</div>';
      html += countries.map(function (c) {
        return '<div class="kv"><span class="k">' + flag(c.country) + ' ' + esc(c.country || 'Unknown') + '</span><span class="v">' + Number(c.n) + '</span></div>';
      }).join('');
    }
    if (devices.length) {
      html += '<div class="tiny muted" style="margin:7px 0 3px">Devices</div>';
      html += devices.map(function (x) {
        return '<div class="kv"><span class="k">' + esc(x.device || 'other') + '</span><span class="v">' + Number(x.n) + '</span></div>';
      }).join('');
    }
    if (browsers.length) {
      html += '<div class="tiny muted" style="margin:7px 0 3px">Browsers</div>';
      html += browsers.map(function (x) {
        return '<div class="kv"><span class="k">' + esc(x.browser || 'other') + '</span><span class="v">' + Number(x.n) + '</span></div>';
      }).join('');
    }
    if (refs.length) {
      html += '<div class="tiny muted" style="margin:7px 0 3px">Referrers</div>';
      html += refs.map(function (x) {
        return '<div class="kv"><span class="k">' + esc(x.host || 'direct') + '</span><span class="v">' + Number(x.n) + '</span></div>';
      }).join('');
    }
    $('#breakdown').innerHTML = html || '<div class="empty">No data yet</div>';
  }

  function renderSettings(s) {
    if (!s) { $('#settings').innerHTML = '<div class="empty">—</div>'; return; }
    $('#settings').innerHTML =
      '<div class="kv"><span class="k">Tracker</span><span class="v">' + (s.enabled ? '<span class="pill act">enabled</span>' : '<span class="pill idle">disabled</span>') + '</span></div>' +
      '<div class="kv"><span class="k">Push alerts</span><span class="v">' + (s.alerts ? 'on' : 'off') + '</span></div>' +
      '<div class="kv"><span class="k">Alert cooldown</span><span class="v">' + (s.alert_cooldown_seconds || 60) + 's</span></div>' +
      '<div class="kv"><span class="k">Retention</span><span class="v">' + (s.retention_days || 30) + ' days</span></div>' +
      '<div class="kv"><span class="k">Installed</span><span class="v">' + esc(s.installed_at ? hhmm(s.installed_at) + ' · ' + (s.installed_by || '') : 'not installed') + '</span></div>' +
      '<div style="display:flex;gap:6px;margin-top:9px;flex-wrap:wrap">' +
      '<button class="btn" id="btn-toggle-alerts">' + (s.alerts ? 'Turn alerts off' : 'Turn alerts on') + '</button>' +
      '<button class="btn" id="btn-retention">Retention ' + (s.retention_days || 30) + 'd</button>' +
      '</div>';
    var ab = $('#btn-toggle-alerts');
    if (ab) ab.onclick = function () { return saveSettings({ alerts: !s.alerts }); };
    var rb = $('#btn-retention');
    if (rb) rb.onclick = function () {
      var v = prompt('Keep visitor data for how many days? (1–365)', String(s.retention_days || 30));
      if (!v) return;
      var n = Math.round(Number(v));
      if (!(n >= 1 && n <= 365)) return toast('Enter a number between 1 and 365.', true);
      return saveSettings({ retention_days: n });
    };
  }

  async function saveSettings(patch) {
    try {
      var d = await api('/api/admin/tracker/settings', { method: 'POST', body: patch });
      state.settings = d.settings;
      renderSettings(d.settings);
      $('#state-label').textContent = d.settings.enabled ? 'tracker installed' : 'tracker paused';
      $('#btn-install').textContent = d.settings.enabled ? 'Uninstall tracker' : 'Install tracker';
      $('#live-dot').classList.toggle('off', !d.settings.enabled);
      toast('Tracker settings saved.');
      loadOverview();
    } catch (e) { toast(e.message || 'Could not save settings.', true); }
  }

  /* ------------------------------------------------------------ live */
  function matches(s) {
    if (state.filter === 'humans' && Number(s.is_bot)) return false;
    if (state.filter === 'noadmin' && (Number(s.is_bot) || Number(s.is_admin))) return false;
    if (state.search) {
      var q = state.search.toLowerCase();
      var hay = [s.last_path, s.entry_path, s.country, s.city, s.device, s.browser].join(' ').toLowerCase();
      if (hay.indexOf(q) === -1) return false;
    }
    return true;
  }

  function sessDuration(s) {
    var stored = Number(s.duration_ms) || 0;
    var first = new Date(s.first_seen || 0).getTime();
    var last = new Date(s.last_seen || 0).getTime();
    var span = last > first ? last - first : 0;
    var live = Date.now() - last < 90000 ? Date.now() - first : 0;
    return Math.max(stored, Math.max(span, live));
  }

  function latestAction(ev) {
    if (!ev) return null;
    if (ev.kind === 'click') return 'clicked: ' + (ev.label || ev.path);
    if (ev.kind === 'scroll') return 'scrolled ' + (ev.value || '') + '%';
    if (ev.kind === 'form') return 'focused: ' + (ev.label || 'field');
    if (ev.kind === 'route') return 'navigated to ' + (ev.path || '');
    if (ev.kind === 'leave') return 'left the page';
    if (ev.kind === 'beat') return 'still reading';
    if (ev.kind === 'pageview') return 'opened ' + (ev.path || '');
    return ev.kind;
  }

  function renderVisitors() {
    var box = $('#visitors');
    var rows = state.sessions.filter(matches);
    if (!rows.length) {
      box.innerHTML = '<div class="empty">No visitors match this view yet. Open the site in another tab to see yourself appear.</div>';
      return;
    }
    box.innerHTML = rows.map(function (s) {
      var trail = (s.trail || []).slice(0, 6).reverse();
      var steps = trail.filter(function (e) { return e.kind === 'pageview' || e.kind === 'route'; });
      if (!steps.length) steps = trail;
      var chips = steps.map(function (e, i) {
        var isLast = i === steps.length - 1;
        return '<span class="step' + (isLast ? ' last' : '') + '">' + esc(e.path || '') + '</span>';
      }).join('<span class="sep">›</span>');
      var last = (s.trail || [])[0];
      var act = latestAction(last);
      var liveNow = Date.now() - new Date(s.last_seen || 0).getTime() < 90000;
      return '<div class="vcard" data-sid="' + esc(s.id) + '">' +
        '<div class="row1">' +
        '<span class="flag">' + flag(s.country) + '</span>' +
        '<span class="who">' + esc([s.city, s.country].filter(Boolean).join(', ') || 'Unknown location') + '</span>' +
        (Number(s.is_admin) ? '<span class="pill admin">admin</span>' : '') +
        (Number(s.is_bot) ? '<span class="pill bot">bot</span>' : '') +
        '<span class="pill ' + (liveNow ? 'act' : 'idle') + '">' + (liveNow ? 'live' : ago(s.last_seen)) + '</span>' +
        '<span class="spacer"></span>' +
        '<span class="timer" data-first="' + esc(s.first_seen) + '" data-last="' + esc(s.last_seen) + '" data-dur="' + (Number(s.duration_ms) || 0) + '">' + fmtDuration(sessDuration(s)) + '</span>' +
        '</div>' +
        '<div class="meta">' + esc(s.browser || '?') + ' · ' + esc(s.device || '?') + ' · ' + esc(s.os || '?') +
        ' · ' + (Number(s.pageviews) || 0) + ' pv · ' + esc(s.visitor_id || '').slice(0, 8) + '…</div>' +
        '<div class="path"><b>' + esc(s.last_title || s.last_path || '/') + '</b>' + (act ? ' · <span class="muted">' + esc(act) + '</span>' : '') + '</div>' +
        (chips ? '<div class="trail">' + chips + '</div>' : '') +
        '</div>';
    }).join('');
  }

  function renderStream() {
    var box = $('#stream');
    var atBottom = box.scrollTop + box.clientHeight >= box.scrollHeight - 30;
    var list = state.events.slice(0, 80);
    if (!list.length) { box.innerHTML = '<div class="empty">Waiting for events…</div>'; return; }
    box.innerHTML = list.map(function (e) {
      var label = e.label || e.value || '';
      return '<div class="ev">' +
        '<span class="t">' + esc(hhmmss(e.ts)) + '</span>' +
        '<span class="badge k-' + esc(e.kind) + '">' + esc(e.kind) + '</span>' +
        '<div class="b"><div class="p">' + flag(e.country) + ' ' + esc(e.path || '/') + '</div>' +
        (label ? '<div class="l">' + esc(String(label).slice(0, 100)) + '</div>' : '') +
        '</div></div>';
    }).join('');
    $('#stream-meta').textContent = list.length + ' events · updates every ' + (document.hidden ? '15s' : '2.5s');
    if (atBottom) box.scrollTop = 0;
  }

  async function pollLive() {
    if (!state.authed || state.paused) return;
    try {
      var live = await api('/api/admin/tracker/live?window=900&after=' + state.lastEventId);
      state.sessions = live.sessions || [];
      renderVisitors();
      var ev = await api('/api/admin/tracker/events' + (state.lastEventId ? '?after=' + state.lastEventId + '&limit=120' : '?limit=80'));
      var incoming = ev.events || [];
      if (incoming.length) {
        var maxId = state.lastEventId;
        incoming.forEach(function (e) { if (Number(e.id) > maxId) maxId = Number(e.id); });
        state.lastEventId = maxId;
        var seen = {};
        state.events = incoming.concat(state.events).filter(function (e) {
          if (seen[e.id]) return false;
          seen[e.id] = 1;
          return true;
        }).slice(0, 300);
      }
      renderStream();
      var liveCount = state.sessions.filter(function (s) { return Date.now() - new Date(s.last_seen || 0).getTime() < 90000 && !Number(s.is_bot); }).length;
      $('#live-count').textContent = liveCount + ' live';
      $('#s-live').textContent = liveCount;
    } catch (e) { /* transient */ }
  }

  function tickTimer() {
    document.querySelectorAll('.timer').forEach(function (el) {
      var first = new Date(el.getAttribute('data-first') || 0).getTime();
      var last = new Date(el.getAttribute('data-last') || 0).getTime();
      var dur = Number(el.getAttribute('data-dur')) || 0;
      var v = Date.now() - last < 90000 ? Math.max(dur, Date.now() - first) : Math.max(dur, last - first);
      el.textContent = fmtDuration(v);
    });
    $('#clock').textContent = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  }

  /* ---------------------------------------------------------- drawer */
  async function openSession(sid) {
    var veil = $('#veil');
    var drawer = $('#drawer');
    drawer.classList.add('open');
    drawer.setAttribute('aria-hidden', 'false');
    veil.classList.add('open');
    $('#d-title').textContent = 'Session';
    $('#d-sub').textContent = sid;
    $('#d-body').innerHTML = '<div class="empty">Loading timeline…</div>';
    try {
      var d = await api('/api/admin/tracker/session?id=' + encodeURIComponent(sid));
      renderDrawer(d.session, d.events || []);
      if (location.search.indexOf('session=' + sid) === -1) {
        try { history.replaceState(null, '', '/admin/tracker?session=' + encodeURIComponent(sid)); } catch (_) {}
      }
    } catch (e) {
      $('#d-body').innerHTML = '<div class="empty">' + esc(e.message || 'Could not load this session.') + '</div>';
    }
  }
  function closeDrawer() {
    $('#drawer').classList.remove('open');
    $('#drawer').setAttribute('aria-hidden', 'true');
    $('#veil').classList.remove('open');
    state.drawerSession = null;
    try { history.replaceState(null, '', '/admin/tracker'); } catch (_) {}
  }

  function renderDrawer(s, events) {
    state.drawerSession = s.id;
    $('#d-title').textContent = [s.city, s.country].filter(Boolean).join(', ') || 'Visitor';
    $('#d-sub').textContent = [s.browser, s.device, s.os, (Number(s.pageviews) || 0) + ' pageviews', flag(s.country)].join(' · ');
    var meta =
      '<div class="kv"><span class="k">Session</span><span class="v">' + esc(s.id) + '</span></div>' +
      '<div class="kv"><span class="k">Visitor</span><span class="v">' + esc(s.visitor_id || '—') + '</span></div>' +
      '<div class="kv"><span class="k">First seen</span><span class="v">' + esc(hhmmss(s.first_seen)) + ' · ' + esc(ago(s.first_seen)) + '</span></div>' +
      '<div class="kv"><span class="k">Last seen</span><span class="v">' + esc(hhmmss(s.last_seen)) + ' · ' + esc(ago(s.last_seen)) + '</span></div>' +
      '<div class="kv"><span class="k">Time on site</span><span class="v">' + fmtDuration(sessDuration(s)) + '</span></div>' +
      '<div class="kv"><span class="k">Entry / last</span><span class="v">' + esc(s.entry_path || '') + ' › ' + esc(s.last_path || '') + '</span></div>' +
      '<div class="kv"><span class="k">Referrer</span><span class="v">' + esc(s.referrer || 'direct') + '</span></div>' +
      '<div class="kv"><span class="k">Screen / language</span><span class="v">' + esc(s.screen || '—') + ' · ' + esc(s.language || '—') + '</span></div>' +
      (Number(s.is_admin) ? '<div class="kv"><span class="k">Flag</span><span class="v">admin (' + esc(s.user_label || '') + ')</span></div>' : '') +
      (Number(s.is_bot) ? '<div class="kv"><span class="k">Flag</span><span class="v">bot / crawler</span></div>' : '');
    var items = (events || []).map(function (e) {
      var detail = e.kind === 'click' ? (e.label || '') + (e.value ? ' → ' + e.value : '')
        : e.kind === 'scroll' ? 'reached ' + (e.value || '') + '%'
          : e.kind === 'form' ? 'field: ' + (e.label || '')
            : e.kind === 'beat' ? 'heartbeat' + (e.value ? ' (' + e.value + ')' : '')
              : e.kind === 'leave' ? 'left after ' + fmtDuration(Number(e.value) || 0)
                : (e.title || '');
      return '<div class="item k-' + esc(e.kind) + '"><div class="when">' + esc(hhmmss(e.ts)) + '</div>' +
        '<div class="txt"><b>' + esc(e.kind) + '</b> ' + esc(e.path || '') + (detail ? ' — ' + esc(detail) : '') + '</div></div>';
    }).join('');
    $('#d-body').innerHTML = '<div style="margin-bottom:10px">' + meta + '</div>' +
      '<div class="tiny muted" style="margin:8px 0 2px">Timeline · ' + (events || []).length + ' events</div>' +
      '<div class="tl">' + (items || '<div class="empty">No events recorded.</div>') + '</div>';
  }

  /* ------------------------------------------------------------ push */
  function b64Bytes(s) {
    var pad = '='.repeat((4 - (s.length % 4)) % 4);
    var raw = atob((s + pad).replace(/-/g, '+').replace(/_/g, '/'));
    var out = new Uint8Array(raw.length);
    for (var i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
    return out;
  }

  async function enableDeviceAlerts() {
    if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) {
      return toast('This browser does not support Web Push. On iPhone, add Assetpulse to the Home Screen first.', true);
    }
    var btn = $('#btn-alerts-device');
    btn.disabled = true;
    btn.innerHTML = '<span class="spin"></span> Enabling…';
    try {
      var perm = Notification.permission === 'granted' ? 'granted' : await Notification.requestPermission();
      if (perm !== 'granted') { toast('Notifications were not allowed in this browser.', true); return; }
      var reg = await navigator.serviceWorker.register('/sw.js', { scope: '/' });
      await navigator.serviceWorker.ready;
      var cfg = await api('/api/push/key');
      if (!cfg || !cfg.publicKey) throw new Error('Push is not configured on this deployment yet.');
      var sub = await reg.pushManager.getSubscription();
      if (!sub) {
        sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64Bytes(cfg.publicKey) });
      }
      await api('/api/push/subscribe', { method: 'POST', body: { subscription: sub.toJSON() } });
      btn.textContent = 'Alerts enabled on this device';
      btn.classList.add('btn-green');
      toast('Device alerts enabled — you will be pinged when a new visitor arrives.');
    } catch (e) {
      toast(e.message || 'Could not enable device alerts.', true);
      btn.textContent = 'Enable alerts on this device';
    } finally {
      btn.disabled = false;
    }
  }

  /* ------------------------------------------------------------- wiring */
  function setFilter(f) {
    state.filter = f;
    document.querySelectorAll('#filter-seg button').forEach(function (b) {
      b.classList.toggle('on', b.getAttribute('data-filter') === f);
    });
    renderVisitors();
  }

  function schedule() {
    clearInterval(state.timer);
    var ms = document.hidden ? 15000 : 2500;
    state.timer = setInterval(function () { pollLive(); }, ms);
  }

  function boot() {
    $('#clock').textContent = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    state.clockTimer = setInterval(tickTimer, 1000);

    $('#btn-install').onclick = function () {
      var on = !(state.settings && state.settings.enabled);
      return saveSettings({ enabled: on });
    };
    $('#btn-alerts-device').onclick = enableDeviceAlerts;
    $('#btn-test-push').onclick = async function () {
      try {
        var r = await api('/api/admin/tracker/test-push', { method: 'POST', body: {} });
        if (r.total === 0) toast('No device is subscribed yet — enable alerts on this device first.');
        else toast('Test sent to ' + r.sent + ' of ' + r.total + ' device(s).');
      } catch (e) { toast(e.message || 'Test alert failed.', true); }
    };
    $('#btn-export').onclick = function () { location.href = '/api/admin/tracker/export.csv?days=30'; };
    $('#btn-clear').onclick = async function () {
      var v = prompt('Delete ALL visitor data? Type DELETE to confirm, or a number of days to keep.', '');
      if (!v) return;
      try {
        if (/^delete$/i.test(v.trim())) {
          var r = await api('/api/admin/tracker/clear', { method: 'POST', body: { confirm: true } });
          toast('Cleared ' + r.deleted_sessions + ' sessions and ' + r.deleted_events + ' events.');
        } else {
          var days = Math.round(Number(v));
          if (!(days > 0)) return toast('Type DELETE or a number of days.', true);
          var r2 = await api('/api/admin/tracker/clear', { method: 'POST', body: { confirm: true, older_than_days: days } });
          toast('Cleared ' + r2.deleted_sessions + ' sessions older than ' + days + ' days.');
        }
        state.events = [];
        state.sessions = [];
        state.lastEventId = 0;
        await loadOverview();
        await pollLive();
      } catch (e) { toast(e.message || 'Could not clear data.', true); }
    };
    $('#btn-pause').onclick = function () {
      state.paused = !state.paused;
      this.textContent = state.paused ? 'Resume' : 'Pause';
      this.classList.toggle('btn-primary', state.paused);
      toast(state.paused ? 'Live updates paused.' : 'Live updates resumed.');
    };
    $('#search').addEventListener('input', function () { state.search = this.value.trim(); renderVisitors(); });
    document.querySelectorAll('#filter-seg button').forEach(function (b) {
      b.onclick = function () { setFilter(b.getAttribute('data-filter')); };
    });
    $('#visitors').addEventListener('click', function (e) {
      var card = e.target.closest('.vcard');
      if (card) openSession(card.getAttribute('data-sid'));
    });
    $('#d-close').onclick = closeDrawer;
    $('#veil').onclick = closeDrawer;
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeDrawer(); });
    document.addEventListener('visibilitychange', schedule);

    var deep = new URLSearchParams(location.search).get('session');
    loadOverview().then(function () {
      pollLive();
      schedule();
      if (deep) openSession(deep);
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot, { once: true });
  else boot();
})();
