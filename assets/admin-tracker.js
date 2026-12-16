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
    drawer: null,
    journeyHours: 24,
    journeyQ: '',
    journeyOffset: 0,
    journeyLimit: 10,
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

  var COOLDOWNS = [[60, '1 minute'], [300, '5 minutes'], [600, '10 minutes'], [900, '15 minutes'], [1800, '30 minutes']];
  var RETENTIONS = [7, 14, 30, 60, 90, 180, 365];

  function plainCooldown(sec) {
    var secs = Number(sec) || 300;
    for (var i = 0; i < COOLDOWNS.length; i++) if (COOLDOWNS[i][0] === secs) return COOLDOWNS[i][1];
    if (secs % 60 === 0) return (secs / 60) + ' minutes';
    return secs + ' seconds';
  }
  function policyText(s) {
    if (!s) return '';
    return 'Alert at most once every ' + plainCooldown(s.alert_cooldown_seconds) +
      ' · Data kept ' + (Number(s.retention_days) || 30) + ' days';
  }

  function renderSettings(s) {
    if (!s) { $('#settings').innerHTML = '<div class="empty">—</div>'; return; }
    var cooldown = Number(s.alert_cooldown_seconds) || 300;
    var retention = Number(s.retention_days) || 30;
    var cOpts = COOLDOWNS.map(function (c) {
      return '<option value="' + c[0] + '"' + (c[0] === cooldown ? ' selected' : '') + '>Every ' + c[1] + '</option>';
    }).join('');
    var rOpts = RETENTIONS.map(function (d) {
      return '<option value="' + d + '"' + (d === retention ? ' selected' : '') + '>' + d + ' days</option>';
    }).join('');
    $('#settings').innerHTML =
      '<div class="kv"><span class="k">Tracker</span><span class="v">' +
      (s.enabled ? '<span class="pill act">enabled</span>' : '<span class="pill idle">disabled</span>') + '</span></div>' +
      '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:9px 0;border-bottom:1px solid #1b222c">' +
      '<div><div style="font-size:12px;font-weight:600">Push alerts</div>' +
      '<div class="tiny muted">New visitor &amp; new signup · never bots/admin</div></div>' +
      '<button class="switch' + (s.alerts ? ' on' : '') + '" id="sw-alerts" role="switch" aria-checked="' + (s.alerts ? 'true' : 'false') + '"><span></span></button>' +
      '</div>' +
      '<label class="tiny muted" style="display:block;margin:9px 0 3px">Alert cooldown</label>' +
      '<select class="search" id="sel-cooldown" style="max-width:none;width:100%">' + cOpts + '</select>' +
      '<label class="tiny muted" style="display:block;margin:9px 0 3px">Keep visitor data</label>' +
      '<select class="search" id="sel-retention" style="max-width:none;width:100%">' + rOpts + '</select>' +
      '<div class="tiny" id="plain-summary" style="margin-top:9px;color:#93c5fd">' + esc(policyText(s)) + '</div>' +
      '<button class="btn btn-primary" id="btn-save-settings" style="width:100%;margin-top:9px">Save settings</button>' +
      '<div class="kv" style="margin-top:6px"><span class="k">Installed</span><span class="v">' +
      esc(s.installed_at ? hhmm(s.installed_at) + ' · ' + (s.installed_by || '') : 'not installed') + '</span></div>';

    var sw = $('#sw-alerts');
    if (sw) sw.onclick = function () {
      var on = !sw.classList.contains('on');
      sw.classList.toggle('on', on);
      sw.setAttribute('aria-checked', on ? 'true' : 'false');
    };
    var selC = $('#sel-cooldown');
    var selR = $('#sel-retention');
    function preview() {
      $('#plain-summary').textContent = 'Alert at most once every ' + plainCooldown(selC.value) +
        ' · Data kept ' + selR.value + ' days';
    }
    if (selC) selC.onchange = preview;
    if (selR) selR.onchange = preview;
    var sb = $('#btn-save-settings');
    if (sb) sb.onclick = function () {
      return saveSettings({
        alerts: !!sw.classList.contains('on'),
        alert_cooldown_seconds: Number(selC.value),
        retention_days: Number(selR.value),
      });
    };
  }

  async function saveSettings(patch) {
    try {
      var d = await api('/api/admin/tracker/settings', { method: 'POST', body: patch });
      state.settings = d.settings;
      renderSettings(d.settings);
      updatePolicy(d.settings);
      $('#state-label').textContent = d.settings.enabled ? 'tracker installed' : 'tracker paused';
      $('#btn-install').textContent = d.settings.enabled ? 'Uninstall tracker' : 'Install tracker';
      $('#live-dot').classList.toggle('off', !d.settings.enabled);
      toast('Settings saved — ' + plainCooldown(d.settings.alert_cooldown_seconds) + ' cooldown, ' +
        (d.settings.retention_days || 30) + ' day retention.');
      loadOverview();
    } catch (e) { toast(e.message || 'Could not save settings.', true); }
  }

  function updatePolicy(s) {
    var el = $('#alert-policy');
    if (el && s) el.textContent = policyText(s);
  }

  /* ------------------------------------------------------------ live */
  function inAudience(s, aud) {
    if (aud === 'humans') return !Number(s.is_bot) && !Number(s.is_admin);
    if (aud === 'admin') return !!Number(s.is_admin);
    if (aud === 'bots') return !!Number(s.is_bot);
    return true;
  }

  function matches(s) {
    if (!inAudience(s, state.filter)) return false;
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
    if (ev.kind === 'return') return 'returned to the app';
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
        '<span class="who">' + esc(s.user_label || [s.city, s.country].filter(Boolean).join(', ') || 'Guest visitor') + '</span>' +
        (Number(s.is_admin) ? '<span class="pill admin">admin</span>' : '') +
        (Number(s.is_bot) ? '<span class="pill bot">bot</span>' : '') +
        '<span class="pill ' + (liveNow ? 'act' : 'idle') + '">' + (liveNow ? 'live' : ago(s.last_seen)) + '</span>' +
        '<span class="spacer"></span>' +
        '<span class="timer" data-first="' + esc(s.first_seen) + '" data-last="' + esc(s.last_seen) + '" data-dur="' + (Number(s.duration_ms) || 0) + '">' + fmtDuration(sessDuration(s)) + '</span>' +
        '</div>' +
        '<div class="meta">' + (s.user_label ? esc([s.city, s.country].filter(Boolean).join(', ') || 'Unknown location') + ' · ' : '') + esc(s.browser || '?') + ' · ' + esc(s.device || '?') + ' · ' + esc(s.os || '?') +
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
        '<div class="b"><div class="p">' + flag(e.country) + ' ' + esc(e.user_label ? e.user_label + ' · ' : '') + esc(e.path || '/') + '</div>' +
        (label ? '<div class="l">' + esc(String(label).slice(0, 100)) + '</div>' : '') +
        '</div></div>';
    }).join('');
    $('#stream-meta').textContent = list.length + ' events · updates every ' + (document.hidden ? '15s' : '2.5s');
    if (atBottom) box.scrollTop = 0;
  }

  async function pollLive() {
    if (!state.authed || state.paused) return;
    try {
      var q = 'audience=' + encodeURIComponent(state.filter) + '&window=900&after=' + state.lastEventId;
      var live = await api('/api/admin/tracker/live?' + q);
      state.sessions = live.sessions || [];
      renderVisitors();
      var eq = 'audience=' + encodeURIComponent(state.filter) + '&limit=' + (state.lastEventId ? 120 : 80) +
        (state.lastEventId ? '&after=' + state.lastEventId : '');
      var ev = await api('/api/admin/tracker/events?' + eq);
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
  async function openSession(sid, hours) {
    var h = Number(hours) || Number(state.journeyHours) || 24;
    var veil = $('#veil');
    var drawer = $('#drawer');
    drawer.classList.add('open');
    drawer.setAttribute('aria-hidden', 'false');
    veil.classList.add('open');
    $('#d-title').textContent = 'Journey';
    $('#d-sub').textContent = sid;
    $('#d-body').innerHTML = '<div class="empty">Loading journey…</div>';
    try {
      var d = await api('/api/admin/tracker/session?id=' + encodeURIComponent(sid) + '&hours=' + h);
      state.drawerSession = sid;
      state.drawer = d;
      renderDrawer(d.session, d.journey, d.timeline || d.events || [], d.hours);
      try {
        history.replaceState(null, '', '/admin/tracker?session=' + encodeURIComponent(sid) + '&hours=' + (d.hours || h));
      } catch (_) {}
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

  function shortTime(ts) {
    if (!ts) return '—';
    var t = new Date(ts);
    if (isNaN(t.getTime())) return '—';
    return t.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  }
  function shortDur(ms) {
    var sec = Math.max(0, Math.round((Number(ms) || 0) / 1000));
    if (sec < 60) return sec + 's';
    var m = Math.floor(sec / 60);
    var s = sec % 60;
    return m + 'm ' + (s < 10 ? '0' + s : s) + 's';
  }

  function journeyHtml(j) {
    if (!j || !j.pages || !j.pages.length) {
      return '<div class="empty">No pageviews recorded in this window.</div>';
    }
    var pages = j.pages;
    var longest = 1;
    var busiest = pages[0];
    pages.forEach(function (p) {
      if (p.duration_ms > longest) longest = p.duration_ms;
      if ((p.clicks || []).length > (busiest.clicks || []).length) busiest = p;
    });
    var t = j.totals || {};
    var sum = '<div class="sum">' +
      '<div><div class="k">Pages</div><div class="v">' + (t.pages || pages.length) + '</div></div>' +
      '<div><div class="k">Clicks</div><div class="v">' + (t.clicks || 0) + '</div></div>' +
      '<div><div class="k">Longest page</div><div class="v">' + esc(pages.reduce(function (a, b) { return b.duration_ms > a.duration_ms ? b : a; }, pages[0]).path) + ' · ' + shortDur(longest) + '</div></div>' +
      '<div><div class="k">Busiest page</div><div class="v">' + esc(busiest.path) + ' · ' + (busiest.clicks || []).length + ' click' + ((busiest.clicks || []).length === 1 ? '' : 's') + '</div></div>' +
      '</div>';
    var cards = pages.map(function (p, i) {
      var w = Math.max(4, Math.round((p.duration_ms / longest) * 100));
      var chips = (p.clicks || []).map(function (c) {
        return '<span class="chip">' + esc(c.label || 'click') + ' · ' + esc(shortTime(c.ts)) + '</span>';
      }).join('');
      if (p.scroll_max) chips += '<span class="chip s">scroll ' + p.scroll_max + '%</span>';
      if (p.forms && p.forms.length) chips += p.forms.map(function (f) { return '<span class="chip f">form: ' + esc(f) + '</span>'; }).join('');
      return '<div class="pg">' +
        '<div class="h"><span class="path">' + (i + 1) + '. ' + esc(p.path) + '</span>' +
        '<span class="time">' + shortDur(p.duration_ms) + '</span></div>' +
        (p.title ? '<div class="ttl">' + esc(p.title) + '</div>' : '') +
        '<div class="bar"><i style="width:' + w + '%"></i></div>' +
        '<div class="facts"><span>in ' + esc(shortTime(p.entered_at)) + '</span><span>out ' + esc(shortTime(p.left_at)) + '</span>' +
        '<span>' + (p.clicks || []).length + ' click' + ((p.clicks || []).length === 1 ? '' : 's') + '</span>' +
        '<span>' + (p.event_count || 0) + ' events</span></div>' +
        (chips ? '<div class="chips">' + chips + '</div>' : '') +
        '</div>';
    }).join('');
    return sum + '<div class="route">' + cards + '</div>';
  }

  function timelineHtml(events) {
    var items = (events || []).map(function (e) {
      var detail = e.kind === 'click' ? (e.label || '') + (e.value ? ' → ' + e.value : '')
        : e.kind === 'scroll' ? 'reached ' + (e.value || '') + '%'
          : e.kind === 'form' ? 'field: ' + (e.label || '')
            : e.kind === 'beat' ? 'heartbeat' + (e.value ? ' (' + e.value + ')' : '')
              : e.kind === 'leave' ? 'left after ' + shortDur(Number(e.value) || 0)
                : (e.title || '');
      return '<div class="item k-' + esc(e.kind) + '"><div class="when">' + esc(shortTime(e.ts)) + '</div>' +
        '<div class="txt"><b>' + esc(e.kind) + '</b> ' + esc(e.path || '') + (detail ? ' — ' + esc(detail) : '') + '</div></div>';
    }).join('');
    return '<div class="tl">' + (items || '<div class="empty">No events recorded.</div>') + '</div>';
  }

  function renderDrawer(s, j, events, hours) {
    var t = (j && j.totals) || {};
    var head =
      '<div class="kv"><span class="k">Visitor</span><span class="v">' + esc(s.visitor_id || '—').slice(0, 18) + '…</span></div>' +
      '<div class="kv"><span class="k">Where</span><span class="v">' + flag(s.country) + ' ' + esc([s.city, s.country].filter(Boolean).join(', ') || 'Unknown') + '</span></div>' +
      '<div class="kv"><span class="k">Device</span><span class="v">' + esc([s.browser, 'on', s.device, s.os].filter(Boolean).join(' ')) + '</span></div>' +
      '<div class="kv"><span class="k">First seen</span><span class="v">' + esc(shortTime(t.started_at || s.first_seen)) + ' · ' + esc(ago(t.started_at || s.first_seen)) + '</span></div>' +
      '<div class="kv"><span class="k">Total time</span><span class="v">' + shortDur(t.duration_ms) + '</span></div>' +
      '<div class="kv"><span class="k">Pages / clicks</span><span class="v">' + (t.pages || 0) + ' pages · ' + (t.clicks || 0) + ' clicks</span></div>' +
      '<div class="kv"><span class="k">Entry → exit</span><span class="v">' + esc(t.entry_path || '') + ' → ' + esc(t.exit_path || '') + '</span></div>' +
      (Number(s.is_admin) ? '<div class="kv"><span class="k">Flag</span><span class="v">admin</span></div>' : '') +
      (Number(s.is_bot) ? '<div class="kv"><span class="k">Flag</span><span class="v">bot / crawler</span></div>' : '');
    $('#d-title').textContent = [s.city, s.country].filter(Boolean).join(', ') || 'Visitor journey';
    $('#d-sub').textContent = (hours ? 'last ' + (hours >= 720 ? '30 days' : hours + 'h') : 'all time') + ' · ' + s.id;
    $('#d-body').innerHTML =
      '<div style="margin-bottom:10px">' + head + '</div>' +
      '<div class="tabs" id="d-tabs"><button data-view="journey" class="on">Journey</button><button data-view="raw">Raw events (' + (events || []).length + ')</button></div>' +
      '<div id="d-journey">' + journeyHtml(j) + '</div>' +
      '<div id="d-raw" class="hidden"><div class="tiny muted" style="margin:0 0 6px">Every raw event, oldest first</div>' + timelineHtml(events) + '</div>';
    document.querySelectorAll('#d-tabs button').forEach(function (b) {
      b.onclick = function () {
        var v = b.getAttribute('data-view');
        document.querySelectorAll('#d-tabs button').forEach(function (x) { x.classList.toggle('on', x === b); });
        $('#d-journey').classList.toggle('hidden', v !== 'journey');
        $('#d-raw').classList.toggle('hidden', v !== 'raw');
      };
    });
  }

  /* ------------------------------------------------------------ push */
  function b64Bytes(s) {
    var pad = '='.repeat((4 - (s.length % 4)) % 4);
    var raw = atob((s + pad).replace(/-/g, '+').replace(/_/g, '/'));
    var out = new Uint8Array(raw.length);
    for (var i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
    return out;
  }

  function pushSupported() {
    return 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
  }

  async function currentSubscription() {
    try {
      var reg = await navigator.serviceWorker.getRegistration('/');
      if (!reg) return null;
      return await reg.pushManager.getSubscription();
    } catch (_) { return null; }
  }

  function iosHint() {
    return 'On iPhone/iPad: iOS 16.4+, tap Share → Add to Home Screen, open Assetpulse from that icon, then enable alerts.';
  }

  async function refreshDeviceState() {
    var stateEl = $('#device-state');
    var btn = $('#btn-device-alerts');
    var card = $('#alert-card');
    var hint = $('#device-hint');
    if (!stateEl || !btn) return;
    if (!pushSupported()) {
      stateEl.innerHTML = '<span class="off">not supported</span>';
      btn.disabled = true;
      btn.textContent = 'Alerts not supported in this browser';
      if (hint) hint.textContent = 'This browser cannot receive Web Push. ' + iosHint();
      return;
    }
    if (Notification.permission === 'denied') {
      stateEl.innerHTML = '<span class="off">blocked</span>';
      btn.disabled = false;
      btn.textContent = 'Alerts are blocked — how to fix';
      if (hint) hint.textContent = 'Notifications are blocked for this site. Open this site’s settings in your browser → Notifications → Allow, then reload. ' + iosHint();
      return;
    }
    var sub = await currentSubscription();
    btn.disabled = false;
    if (sub) {
      card.classList.add('on');
      stateEl.innerHTML = '<span class="ok">On</span>';
      btn.textContent = 'Turn off alerts on this device';
      btn.className = 'btn btn-green';
      if (hint) hint.textContent = 'This device will buzz when a brand-new visitor arrives or someone signs up.';
    } else {
      card.classList.remove('on');
      stateEl.innerHTML = '<span class="off">Off</span>';
      btn.textContent = 'Enable alerts on this device';
      btn.className = 'btn btn-primary';
      if (hint) hint.textContent = 'Get a push notification the moment a brand-new visitor lands on Assetpulse.';
    }
  }

  async function enableDeviceAlerts() {
    var btn = $('#btn-device-alerts');
    if (!pushSupported()) {
      toast('This browser cannot receive Web Push. ' + iosHint(), true);
      return;
    }
    if (Notification.permission === 'denied') {
      toast('Notifications are blocked for this site — allow them in the browser settings. ' + iosHint(), true);
      return;
    }
    btn.disabled = true;
    var label = btn.textContent;
    btn.innerHTML = '<span class="spin"></span> Enabling…';
    try {
      var perm = Notification.permission === 'granted' ? 'granted' : await Notification.requestPermission();
      if (perm !== 'granted') {
        toast('Notifications were not allowed. ' + iosHint(), true);
        btn.textContent = label;
        return;
      }
      var reg = await navigator.serviceWorker.register('/sw.js', { scope: '/' });
      await navigator.serviceWorker.ready;
      var cfg = await api('/api/push/key').catch(function (e) { throw new Error(e.message || 'Push key unavailable'); });
      if (!cfg || !cfg.enabled || !cfg.publicKey) {
        throw new Error('Push is not configured on this deployment yet (no VAPID key). Ask the owner to set VAPID_PUBLIC_KEY/VAPID_PRIVATE_KEY.');
      }
      var sub = await reg.pushManager.getSubscription();
      if (!sub) {
        sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64Bytes(cfg.publicKey) });
      }
      await api('/api/push/subscribe', { method: 'POST', body: { subscription: sub.toJSON() } });
      await refreshDeviceState();
      setTimeout(refreshDelivery, 1500);
      toast('Alerts enabled on this device — sending a test alert…');
      try {
        var r = await api('/api/admin/tracker/test-push', { method: 'POST', body: {} });
        if (r.total === 0) toast('Saved, but the server has no subscription yet — try again in a moment.', true);
        else toast('Alerts on. Test sent to ' + r.sent + ' of ' + r.total + ' device(s).');
      } catch (_) { toast('Alerts enabled on this device.'); }
    } catch (e) {
      toast(e.message || 'Could not enable device alerts.', true);
      btn.textContent = label;
    } finally {
      btn.disabled = false;
      if (btn.textContent === label) refreshDeviceState();
    }
  }

  async function disableDeviceAlerts() {
    var btn = $('#btn-device-alerts');
    btn.disabled = true;
    try {
      var sub = await currentSubscription();
      var endpoint = sub && sub.endpoint;
      if (sub) { try { await sub.unsubscribe(); } catch (_) {} }
      if (endpoint) {
        await api('/api/push/unsubscribe', { method: 'POST', body: { endpoint: endpoint } }).catch(function () {});
      }
      await refreshDeviceState();
      toast('Alerts turned off on this device.');
    } catch (e) {
      toast(e.message || 'Could not turn alerts off.', true);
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
    state.sessions = [];
    state.events = [];
    state.lastEventId = 0;
    renderVisitors();
    renderStream();
    pollLive();
  }

  function schedule() {
    clearInterval(state.timer);
    var ms = document.hidden ? 15000 : 2500;
    state.timer = setInterval(function () { pollLive(); }, ms);
  }

  async function refreshDelivery() {
    try {
      var d = await api('/api/admin/tracker/push-status');
      var el = $('#delivery-line');
      if (!el) return;
      var bits = [d.devices + ' device' + (d.devices === 1 ? '' : 's') + ' subscribed'];
      if (d.last_attempt_at) {
        bits.push('last attempt ' + shortTime(d.last_attempt_at) +
          ' → ' + (d.last_result ? d.last_result.sent + '/' + d.last_result.total + ' accepted' : 'n/a'));
      } else {
        bits.push('no push attempted yet');
      }
      el.textContent = 'Delivery: ' + bits.join(' · ');
      el.title = 'Web Push returns HTTP 201/202 from the push service = accepted for delivery. There is no OS-level read receipt, so this is not proof that the phone displayed it.';
    } catch (_) {}
  }

  async function loadJourneys() {
    var box = $('#journeys');
    if (!box) return;
    try {
      var qs = 'hours=' + state.journeyHours + '&audience=' + encodeURIComponent(state.filter) +
        '&limit=' + state.journeyLimit + '&offset=' + state.journeyOffset +
        (state.journeyQ ? '&q=' + encodeURIComponent(state.journeyQ) : '');
      var d = await api('/api/admin/tracker/visitors?' + qs);
      renderJourneys(d);
    } catch (e) {
      box.innerHTML = '<div class="empty">' + esc(e.message || 'Could not load journeys.') + '</div>';
    }
  }

  function renderJourneys(d) {
    var box = $('#journeys');
    var list = (d && d.visitors) || [];
    if (!list.length) {
      box.innerHTML = '<div class="empty">No journeys in this window yet.</div>';
      var f0 = $('#journey-foot');
      if (f0) f0.innerHTML = '<span class="tiny muted">0 visitors</span>';
      return;
    }
    box.innerHTML = list.map(function (v) {
      var pp = (v.path_preview || []).map(function (p) { return '<i>' + esc(p) + '</i>'; }).join('<span class="sep" style="color:#334155">›</span>');
      return '<div class="jrow" data-sid="' + esc(v.id) + '">' +
        '<span class="flag">' + flag(v.country) + '</span>' +
        '<div class="main">' +
        '<div class="l1">' + esc([v.city, v.country].filter(Boolean).join(', ') || 'Unknown') +
        ' <span class="tiny muted">' + esc(v.browser || '?') + ' · ' + esc(v.device || '?') + '</span></div>' +
        '<div class="l2">' + esc(v.last_action || ('viewed ' + (v.last_path || '/'))) + '</div>' +
        (pp ? '<div class="pp">' + pp + '</div>' : '') +
        '</div>' +
        '<div class="meta"><div class="t">' + shortDur(v.duration_ms) + '</div>' +
        '<div class="n">' + (v.pageviews || 0) + ' pages · ' + (v.clicks || 0) + ' clicks</div>' +
        '<div class="n">' + esc(ago(v.last_seen)) + '</div></div>' +
        '</div>';
    }).join('');
    var from = (d.offset || 0) + 1;
    var to = Math.min((d.offset || 0) + list.length, d.total || 0);
    var f = $('#journey-foot');
    if (f) {
      f.innerHTML = '<span class="tiny muted">Showing ' + from + '–' + to + ' of ' + (d.total || 0) + '</span>' +
        '<span style="display:flex;gap:5px">' +
        '<button class="btn btn-ghost" id="jg-prev"' + (d.offset > 0 ? '' : ' disabled') + '>Prev</button>' +
        '<button class="btn btn-ghost" id="jg-next"' + (to < (d.total || 0) ? '' : ' disabled') + '>Next</button>' +
        '</span>';
      var prev = $('#jg-prev');
      var next = $('#jg-next');
      if (prev) prev.onclick = function () { state.journeyOffset = Math.max(0, state.journeyOffset - state.journeyLimit); loadJourneys(); };
      if (next) next.onclick = function () { state.journeyOffset += state.journeyLimit; loadJourneys(); };
    }
  }

  function boot() {
    $('#clock').textContent = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    state.clockTimer = setInterval(tickTimer, 1000);

    $('#btn-install').onclick = function () {
      var on = !(state.settings && state.settings.enabled);
      return saveSettings({ enabled: on });
    };
    $('#btn-device-alerts').onclick = async function () {
      var sub = await currentSubscription();
      if (sub) return disableDeviceAlerts();
      return enableDeviceAlerts();
    };
    $('#btn-test-push').onclick = async function () {
      try {
        var r = await api('/api/admin/tracker/test-push', { method: 'POST', body: {} });
        if (r.total === 0) toast('No device is subscribed yet — enable alerts on this device first.', true);
        else toast('Push service accepted the alert: ' + r.sent + ' of ' + r.total + ' device(s) at ' + shortTime(r.attempted_at) + '.');
        refreshDelivery();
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
      if (card) openSession(card.getAttribute('data-sid'), state.journeyHours);
    });
    var jbox = $('#journeys');
    if (jbox) jbox.addEventListener('click', function (e) {
      var row = e.target.closest('.jrow');
      if (row) openSession(row.getAttribute('data-sid'), state.journeyHours);
    });
    document.querySelectorAll('#range-seg button').forEach(function (b) {
      b.onclick = function () {
        state.journeyHours = Number(b.getAttribute('data-hours')) || 24;
        state.journeyOffset = 0;
        document.querySelectorAll('#range-seg button').forEach(function (x) { x.classList.toggle('on', x === b); });
        loadJourneys();
      };
    });
    var js = $('#journey-search');
    if (js) {
      var jt = null;
      js.addEventListener('input', function () {
        state.journeyQ = this.value.trim();
        state.journeyOffset = 0;
        clearTimeout(jt);
        jt = setTimeout(loadJourneys, 250);
      });
    }
    $('#d-close').onclick = closeDrawer;
    $('#veil').onclick = closeDrawer;
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeDrawer(); });
    document.addEventListener('visibilitychange', schedule);

    refreshDeviceState();
    refreshDelivery();
    navigator.serviceWorker && navigator.serviceWorker.addEventListener('message', refreshDeviceState);

    var params = new URLSearchParams(location.search);
    var deep = params.get('session');
    var deepHours = Number(params.get('hours')) || 0;
    if (deepHours) {
      state.journeyHours = deepHours;
      document.querySelectorAll('#range-seg button').forEach(function (x) {
        x.classList.toggle('on', Number(x.getAttribute('data-hours')) === deepHours);
      });
    }
    loadOverview().then(function () {
      updatePolicy(state.settings);
      pollLive();
      loadJourneys();
      schedule();
      if (deep) openSession(deep, deepHours || state.journeyHours);
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot, { once: true });
  else boot();
})();
