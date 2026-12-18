/* =========================================================================
   Assetpulse — floating support dock (v2)
   -------------------------------------------------------------------------
   One chat panel that follows the signed-in investor, and the signed-in
   operator, across every page of the app. It is a dock, not a page: the
   panel can be minimised to a bubble, and navigating to another screen of
   the app never closes the conversation — the panel reopens on the new page
   with the same case and the same transcript.

   It talks to the same /api/chat endpoints the /chat page uses, so a case
   opened here appears in the admin console and vice versa. When the guided
   worker asks for a screenshot, the dock measures the control the step
   points at on the page the investor is looking at and sends that position
   with the image, so the reply can ring the real button.
   ========================================================================= */
(function () {
  if (window.APSupport && window.APSupport.mounted) return;

  var POLL_MS = 3000;
  var MAX_OPEN = 'apc_open';
  var TAB_KEY = 'apc_tab';
  var SESSION_THREAD = 'apc_thread';

  var state = {
    me: null,
    open: false,
    tab: 'chat',            // investor: chat · admin: inbox | thread
    thread: null,           // admin: selected thread
    messages: [],
    guide: null,
    lastGuide: null,
    sending: false,
    unseen: 0,
    booted: false,
    /* BRAIN BOX — the three visible stages of one answer */
    phase: null,            // 'thinking' | 'typing' | 'streaming'
    stream: null,           // { text, shown, stop }
    thinkingLabel: '',
    stopped: false,
    voted: {},
    terms: [],
  };

  /* ------------------------------------------------------------- helpers */
  var esc = function (s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };
  var md = function (s) {
    return esc(s)
      .replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>')
      .replace(/\n/g, '<br>');
  };
  /* a small picture for anyone the console lists — the photo they uploaded, or
     their initials when they have not added one */
  var avatarChip = function (u, px) {
    var size = px || 30;
    var name = String((u && (u.full_name || u.username || u.email)) || 'A').trim();
    var initials = name.slice(0, 2).toUpperCase();
    var style = 'width:' + size + 'px;height:' + size + 'px;min-width:' + size + 'px';
    if (u && u.avatar) {
      return '<img src="' + esc(u.avatar) + '" alt="" loading="lazy" class="apc-avatar" style="' + style + '" />';
    }
    return '<span class="apc-avatar apc-avatar-txt" style="' + style + ';font-size:' + Math.max(9, Math.round(size / 2.6)) + 'px">' + esc(initials) + '</span>';
  };
  var path = function () { return location.pathname.replace(/\/+$/, '') || '/'; };
  var store = {
    get: function (k, d) { try { var v = sessionStorage.getItem(k); return v === null ? d : v; } catch (e) { return d; } },
    set: function (k, v) { try { sessionStorage.setItem(k, v); } catch (e) {} },
  };
  var timeShort = function (v) {
    if (!v) return '';
    var d = new Date(String(v).replace(' ', 'T') + (String(v).indexOf('Z') > -1 || String(v).indexOf('+') > -1 ? '' : 'Z'));
    if (isNaN(d.getTime())) return '';
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  function api(p, opts) {
    opts = opts || {};
    /* Reuse the shared degraded-mode client when it is present (it queues
       support messages while D1 is over quota and replays them). */
    if (window.__apApi) {
      return window.__apApi(p, {
        method: opts.method || 'GET',
        headers: { 'content-type': 'application/json' },
        body: opts.body ? JSON.stringify(opts.body) : undefined,
      });
    }
    return fetch(p, {
      method: opts.method || 'GET',
      headers: { 'content-type': 'application/json' },
      credentials: 'same-origin',
      body: opts.body ? JSON.stringify(opts.body) : undefined,
    }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (d) {
        if (!r.ok || d.ok === false) throw new Error(d.error || 'Request failed (' + r.status + ')');
        return d;
      });
    });
  }

  /* Resize a screenshot before it leaves the browser: a full phone screenshot
     becomes ~100–200 KB, which keeps the case fast and inside D1's row limit. */
  function readShot(file, maxW, quality) {
    return new Promise(function (resolve, reject) {
      var reader = new FileReader();
      reader.onload = function () {
        var img = new Image();
        img.onload = function () {
          var scale = Math.min(1, maxW / (img.width || maxW));
          var c = document.createElement('canvas');
          c.width = Math.round(img.width * scale);
          c.height = Math.round(img.height * scale);
          var ctx = c.getContext('2d');
          ctx.drawImage(img, 0, 0, c.width, c.height);
          resolve(c.toDataURL('image/jpeg', quality || 0.72));
        };
        img.onerror = reject;
        img.src = reader.result;
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }

  /* A selector can match more than one node (the mobile drawer repeats the
     dashboard tiles). Only a rendered one can be measured or scrolled to. */
  function firstVisible(selector) {
    var list = [];
    try { list = document.querySelectorAll(selector); } catch (e) { return null; }
    for (var i = 0; i < list.length; i += 1) {
      var r = list[i].getBoundingClientRect();
      if (r.width > 0 && r.height > 0) return { el: list[i], rect: r };
    }
    return null;
  }

  /* Where is the control this guide step points at, on the screen right now?
     Reported as a fraction of the viewport, which is also a fraction of the
     screenshot the investor just took. */
  function measureTarget(meta) {
    if (!meta) return { page: path(), anchor: null, found: false };
    var page = path();
    var selectors = meta.selectors || (meta.selector ? [meta.selector] : []);
    var samePage = !meta.page || meta.page === page;
    if (!samePage) return { page: page, anchor: null, found: false };
    for (var i = 0; i < selectors.length; i += 1) {
      var hit = firstVisible(selectors[i]);
      if (!hit) continue;
      var r = hit.rect;
      /* only trust a position that is actually inside the screenshot */
      if (r.top < 8 || r.bottom > window.innerHeight - 4) {
        return { page: page, anchor: null, found: false, offScreen: true };
      }
      return {
        page: page,
        found: true,
        anchor: {
          x: +(r.left / window.innerWidth).toFixed(4),
          y: +(r.top / window.innerHeight).toFixed(4),
          w: +(r.width / window.innerWidth).toFixed(4),
          h: +(r.height / window.innerHeight).toFixed(4),
          cx: +((r.left + r.width / 2) / window.innerWidth).toFixed(4),
          cy: +((r.top + r.height / 2) / window.innerHeight).toFixed(4),
        },
      };
    }
    return { page: page, anchor: null, found: false };
  }

  /* -------------------------------------------------------- message render */

  function ring(meta, mime) {
    var a = meta.anchor || null;
    if (!a) return '';
    var cx = a.cx != null ? a.cx : a.x + a.w / 2;
    var cy = a.cy != null ? a.cy : a.y + a.h / 2;
    var rx = Math.max(0.02, (a.w || 0.2) / 2 + 0.004);
    var ry = Math.max(0.012, (a.h || 0.06) / 2 + 0.004);
    var label = (meta.ringLabel || meta.label) ? '<span class="apc-anno" style="left:' + Math.max(2, Math.min(58, cx * 100)) + '%;top:' + Math.max(1, (cy - ry) * 100 - 7) + '%">' + esc(meta.ringLabel || meta.label) + '</span>' : '';
    return (
      '<svg class="apc-ring" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">' +
      '<ellipse cx="' + (cx * 100).toFixed(2) + '" cy="' + (cy * 100).toFixed(2) + '" rx="' + (rx * 100).toFixed(2) + '" ry="' + (ry * 100).toFixed(2) + '" />' +
      '</svg>' + label
    );
  }

  function shotHtml(meta) {
    if (!meta) return '';
    if (!meta.attachmentId && meta.localUrl) {
      return '<div class="apc-shot"><img src="' + esc(meta.localUrl) + '" alt="Screenshot" />' + ring(meta) + '</div>';
    }
    if (!meta.attachmentId) return '';
    return (
      '<div class="apc-shot">' +
      '<img src="/api/chat/attachment?id=' + encodeURIComponent(meta.attachmentId) + '&v=' + encodeURIComponent(meta.attachmentId) + '" alt="Screenshot" loading="lazy" />' +
      ring(meta) +
      '</div>'
    );
  }

  function guideMeta(m) {
    if (!m || !m.meta) return null;
    if (typeof m.meta === 'string') {
      try { return JSON.parse(m.meta); } catch (e) { return null; }
    }
    return m.meta;
  }

  /* Inner content of one bubble. Shared with the full /chat page and the admin
     console so a message looks the same wherever it is read. */
  function bubble(m) {
    var meta = guideMeta(m) || {};
    var shot = shotHtml(meta);
    var label = m.role === 'support' ? 'Emran · Assetpulse support' : m.role === 'admin' ? 'Support team' : '';
    var head = label ? '<div class="apc-who">' + label + '</div>' : '';
    /* the person on the other side of a live case: their photo, when we have it */
    if (m.role === 'support' && state.thread && state.thread.avatar && state.thread.user_id) {
      head = '<div class="apc-who apc-who-user">' + avatarChip(state.thread, 22) + '<span>' + esc(state.thread.full_name || state.thread.username || 'Investor') + '</span></div>';
    }
    var stepChip = meta.flow && meta.step
      ? '<div class="apc-step">' + esc(meta.flowTitle || meta.flow) + ' · step ' + meta.step + (meta.total ? ' of ' + meta.total : '') + '</div>'
      : '';
    var actions = '';
    var here = meta.page === path();
    if (meta.yesno && m.role !== 'user') {
      actions = '<div class="apc-actions">'
        + '<button type="button" class="apc-mini" data-apc-yes style="background:#1a6def;color:#fff;border-color:#1a6def">Yes, I need assistance</button>'
        + '<button type="button" class="apc-mini" data-apc-no>No, thank you</button>'
        + '<button type="button" class="apc-mini" data-apc-livechat="1">Connect with live chat</button></div>';
    } else if (meta.endchat && m.role !== 'user') {
      actions = '<div class="apc-actions">'
        + '<button type="button" class="apc-mini" data-apc-livechat="1" style="background:#1a6def;color:#fff;border-color:#1a6def">Connect with live support team</button>'
        + '<button type="button" class="apc-mini" data-apc-end>End chat</button></div>';
    } else if ((meta.dispute || meta.action === 'dispute') && m.role !== 'user') {
      actions = '<div class="apc-actions">' +
        '<a class="apc-mini" href="/dispute.html" data-apc-nav="/dispute.html" style="background:#1a6def;color:#fff;border-color:#1a6def">File a dispute</a>' +
        '<button type="button" class="apc-mini" data-apc-livechat="1">Talk to live support</button></div>';
    } else if (meta.action === 'reversal' && m.role !== 'user') {
      actions = '<div class="apc-actions"><a class="apc-mini" href="/reversal" data-apc-nav="/reversal" style="background:#1a6def;color:#fff;border-color:#1a6def">Request asset reversal</a></div>';
    } else if (meta.livechat === true && m.role !== 'user') {
      actions = '<div class="apc-actions"><button type="button" class="apc-mini" data-apc-livechat="1" style="background:#1a6def;color:#fff;border-color:#1a6def">Connect with live support</button></div>';
    } else if (m.kind === 'offer' && m.role === 'support') {
      actions = '<div class="apc-actions">'
        + '<button type="button" class="apc-mini" data-apc-offer="yes" style="background:#1a6def;color:#fff;border-color:#1a6def">Yes, connect me</button>'
        + '<button type="button" class="apc-mini" data-apc-offer="no">No, keep chatting here</button></div>';
    } else if (m.kind === 'livechat' && m.role === 'support') {
      actions = '<div class="apc-actions">' +
        '<button type="button" class="apc-mini" data-apc-livechat="1" style="background:#1a6def;color:#fff;border-color:#1a6def">Open live chat</button>' +
        '<a class="apc-mini" href="/livechat.html" data-apc-nav="/livechat.html">Live chat page</a></div>';
    } else if (Array.isArray(meta.choices) && meta.choices.length && m.role !== 'user') {
      actions = '<div class="apc-actions">' + meta.choices.map(function (c) {
        return '<button type="button" class="apc-mini" data-apc-choice="' + esc(c.value) + '">' + esc(c.label) + '</button>';
      }).join('') + '</div>';
    } else if (meta.openPage && m.role !== 'user') {
      actions = '<div class="apc-actions">' +
        '<a class="apc-mini" href="' + esc(meta.openPage) + '" data-apc-nav="' + esc(meta.openPage) + '" style="background:#1a6def;color:#fff;border-color:#1a6def">' +
        esc(meta.openLabel || ('Open ' + meta.openPage)) + '</a>' +
        (meta.startGuide
          ? '<button type="button" class="apc-mini" data-apc-nav="' + esc(meta.openPage) + '">Start guided steps</button>'
          : '') +
        (here && meta.selector
          ? '<button type="button" class="apc-mini" data-apc-spot="' + esc(meta.selector) + '">Show me here</button>'
          : '') +
        '</div>';
    } else if (meta.page && m.role !== 'user' && (meta.selector || !here)) {
      actions = '<div class="apc-actions">' +
        (here
          ? '<button type="button" class="apc-mini" data-apc-spot="' + esc(meta.selector) + '">Show me here</button>'
          : '<a class="apc-mini" href="' + esc(meta.page) + '" data-apc-nav="' + esc(meta.page) + '">Open ' + esc(meta.page) + '</a>') +
        '</div>';
    }
    var body = m.body ? '<div class="apc-text">' + md(m.body) + '</div>' : '';
    /* ☑️ Terms checkbox sent by the admin — tick it here to accept. */
    var termsBox = '';
    if (m.kind === 'terms_checkbox' || meta.termsId) {
      var tid = meta.termsId || (String(m.body || '').match(/#?(\d+)/) || [])[1];
      var mineTerm = (state.terms || []).filter(function (t) { return String(t.id) === String(tid); })[0];
      var accepted = mineTerm && mineTerm.status === 'accepted';
      var label = meta.message || m.body || 'Please accept the terms to continue.';
      termsBox = '<div class="apc-terms" style="margin:8px 0 2px;padding:10px;border:1px solid #dbe7ff;border-radius:10px;background:#f5f9ff">' +
        '<label style="display:flex;align-items:flex-start;gap:8px;cursor:' + (accepted ? 'default' : 'pointer') + '">' +
        '<input type="checkbox" data-apc-terms="' + esc(tid || '') + '" ' + (accepted ? 'checked disabled' : '') + ' style="margin-top:2px;width:17px;height:17px;accent-color:#1a6def" />' +
        '<span style="font-size:11.5px;line-height:1.45;color:#111827">' + esc(label) + (accepted ? ' <b style="color:#0f9b6c">— Accepted ✓</b>' : ' <b>— tick to accept</b>') + '</span></label></div>';
    }
    /* 👍 / 👎 under every answer — a 👎 is saved as a failed answer, which the
       operator can turn into a correction, and Emran learns it instantly. */
    var feedback = '';
    var viewerIsAdmin = state.me && state.me.role === 'admin';
    if (!viewerIsAdmin && !m.pending && (m.role === 'support' || m.role === 'admin') && m.id && String(m.id).indexOf('stream-') !== 0) {
      var v = state.voted[m.id] || '';
      feedback = '<div class="apc-fb" data-apc-fb="' + esc(m.id) + '">' +
        '<button type="button" data-apc-vote="up" data-apc-msg="' + esc(m.id) + '" class="' + (v === 'up' ? 'on' : '') + '">👍 Helpful</button>' +
        '<button type="button" data-apc-vote="down" data-apc-msg="' + esc(m.id) + '" class="' + (v === 'down' ? 'on' : '') + '">👎 Not helpful</button>' +
        '</div>';
    }
    return '<div class="apc-bubble apc-' + (m.role || 'user') + '">' + head + stepChip + shot + body + termsBox + actions + '</div>' +
      feedback +
      '<div class="apc-time">' + (m.pending ? 'sending…' : timeShort(m.created_at)) + '</div>';
  }

  function row(m, mine) {
    var align = mine ? 'apc-row apc-mine' : 'apc-row';
    return '<div class="' + align + '">' + bubble(m) + '</div>';
  }

  /* ------------------------------------------------------------- the panel */

  function injectStyles() {
    if (document.getElementById('apc-style')) return;
    var style = document.createElement('style');
    style.id = 'apc-style';
    style.textContent = [
      ':root{--apc-ink:#111827;--apc-line:#e6e9ef;--apc-blue:#1a6def;--apc-dark:#1b2330}',
      '.apc-launcher{position:fixed;right:14px;bottom:14px;z-index:2147483400;display:flex;align-items:center;gap:8px;border:0;cursor:pointer;',
      'background:var(--apc-dark);color:#fff;border-radius:999px;padding:11px 16px;box-shadow:0 10px 30px rgba(15,23,42,.28);font:600 13px/1 Inter,system-ui,sans-serif}',
      '.apc-launcher:active{transform:scale(.98)}',
      'html.ap-ib-open .apc-launcher,html.ap-ib-open .apc-panel,html.ap-hide-floating-support .apc-launcher,html.ap-hide-floating-support .apc-panel{display:none!important}',
      '.apc-launcher .apc-dot{width:8px;height:8px;border-radius:99px;background:#34d399;box-shadow:0 0 0 3px rgba(52,211,153,.2)}',
      '.apc-launcher .apc-count{min-width:18px;height:18px;border-radius:99px;background:#ef4444;color:#fff;font:700 10px/18px Inter,sans-serif;text-align:center;padding:0 4px}',
      '.apc-panel{position:fixed;right:14px;bottom:14px;width:min(392px,calc(100vw - 20px));height:min(620px,calc(100dvh - 28px));z-index:2147483401;display:flex;flex-direction:column;',
      'background:#fff;border:1px solid var(--apc-line);border-radius:18px;box-shadow:0 24px 70px rgba(15,23,42,.32);overflow:hidden;font-family:Inter,system-ui,sans-serif;color:var(--apc-ink)}',
      '.apc-panel[hidden]{display:none}',
      '.apc-head{display:flex;align-items:center;gap:9px;padding:11px 12px;background:var(--apc-dark);color:#fff;flex:0 0 auto}',
      '.apc-head b{font-size:13px;font-weight:700}',
      '.apc-head small{display:block;font-size:10px;opacity:.72;font-weight:500}',
      '.apc-head .apc-hbtn{margin-left:auto;display:flex;gap:6px}',
      '.apc-hbtn button{width:30px;height:30px;border-radius:9px;border:0;background:rgba(255,255,255,.12);color:#fff;font-size:16px;line-height:1;cursor:pointer}',
      '.apc-hbtn button:hover{background:rgba(255,255,255,.22)}',
      '.apc-tabs{display:flex;gap:6px;padding:8px 10px;border-bottom:1px solid var(--apc-line);flex:0 0 auto}',
      '.apc-tabs button{border:1px solid var(--apc-line);background:#fff;border-radius:99px;padding:5px 10px;font:600 11px Inter,sans-serif;cursor:pointer;color:#475569}',
      '.apc-tabs button.on{background:var(--apc-dark);color:#fff;border-color:var(--apc-dark)}',
      '.apc-body{flex:1 1 auto;overflow-y:auto;padding:10px;background:#f7f8fa;overscroll-behavior:contain}',
      '.apc-row{display:flex;flex-direction:column;margin:0 0 9px}',
      '.apc-row.apc-mine{align-items:flex-end}',
      '.apc-bubble{max-width:88%;border-radius:14px;padding:8px 10px;background:#fff;border:1px solid var(--apc-line);font-size:12px;line-height:1.55;word-break:break-word}',
      '.apc-row.apc-mine .apc-bubble{background:var(--apc-dark);color:#fff;border-color:var(--apc-dark)}',
      '.apc-support{background:#eef4ff;border-color:#dbe7ff}',
      '.apc-admin{background:#eef4ff;border-color:#dbe7ff}',
      '.apc-who{font-size:9px;letter-spacing:.04em;text-transform:uppercase;font-weight:700;color:#64748b;margin-bottom:3px}',
      '.apc-step{display:inline-block;font-size:9.5px;font-weight:700;color:#1a6def;background:#e8f0ff;border-radius:99px;padding:2px 7px;margin-bottom:5px}',
      '.apc-text b{font-weight:700}',
      '.apc-time{font-size:9px;color:#94a3b8;margin-top:2px}',
      '.apc-shot{position:relative;margin:5px 0 6px;border-radius:10px;overflow:hidden;border:1px solid rgba(15,23,42,.12);background:#0f172a}',
      '.apc-shot img{display:block;width:100%;height:auto}',
      '.apc-ring{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}',
      '.apc-ring ellipse{fill:rgba(239,68,68,.14);stroke:#ef4444;stroke-width:1.6;vector-effect:non-scaling-stroke;stroke-dasharray:5 3}',
      '.apc-anno{position:absolute;transform:translateY(-100%);background:#ef4444;color:#fff;font:700 10px Inter,sans-serif;border-radius:6px;padding:3px 7px;white-space:nowrap;box-shadow:0 4px 12px rgba(239,68,68,.4)}',
      '.apc-actions{display:flex;flex-wrap:wrap;gap:6px;margin-top:7px}',
      '.apc-mini{display:inline-block;border:1px solid #cfd8e6;background:#fff;color:#1a6def;border-radius:8px;padding:4px 9px;font:600 10.5px Inter,sans-serif;text-decoration:none;cursor:pointer}',
      '.apc-mini:hover{background:#f2f7ff}',
      '.apc-guide-card{font-size:11.5px}',
      '.apc-avatar{border-radius:99px;object-fit:cover;background:#eef2f8;display:block}',
      '.apc-avatar-txt{display:grid;place-items:center;color:#41556f;font-weight:700}',
      '.apc-thread-top{display:flex;align-items:center;gap:7px}',
      '.apc-thread-main{min-width:0;flex:1}',
      '.apc-who-user{display:flex;align-items:center;gap:5px}',
      '.apc-threads{display:flex;flex-direction:column;gap:6px}',
      '.apc-thread{display:block;width:100%;text-align:left;border:1px solid var(--apc-line);background:#fff;border-radius:11px;padding:8px 9px;cursor:pointer}',
      '.apc-thread b{font-size:11.5px;display:block}',
      '.apc-thread span{font-size:9.5px;color:#94a3b8}',
      '.apc-thread .apc-last{font-size:10.5px;color:#64748b;margin-top:3px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '.apc-foot{flex:0 0 auto;border-top:1px solid var(--apc-line);padding:8px;background:#fff}',
      '.apc-input{display:flex;align-items:flex-end;gap:6px}',
      '.apc-input textarea{flex:1;resize:none;max-height:96px;min-height:38px;border:1px solid var(--apc-line);border-radius:11px;padding:8px 10px;font:12px/1.45 Inter,sans-serif;outline:none}',
      '.apc-input textarea:focus{border-color:#9db8e8;box-shadow:0 0 0 3px rgba(26,109,239,.09)}',
      '.apc-attach{width:36px;height:36px;border-radius:10px;border:1px solid var(--apc-line);background:#fff;cursor:pointer;font-size:15px;line-height:1;color:#475569}',
      '.apc-send{height:36px;padding:0 13px;border-radius:10px;border:0;background:var(--apc-dark);color:#fff;font:700 11.5px Inter,sans-serif;cursor:pointer}',
      '.apc-send[disabled]{opacity:.5}',
      '.apc-hint{font-size:9.5px;color:#94a3b8;margin:5px 2px 0}',
      '.apc-spot{outline:3px solid rgba(239,68,68,.85)!important;outline-offset:3px!important;border-radius:10px!important;animation:apcPulse 1.5s ease-in-out 4}',
      '@keyframes apcPulse{0%,100%{box-shadow:0 0 0 0 rgba(239,68,68,.45)}50%{box-shadow:0 0 0 10px rgba(239,68,68,0)}}',
      '.apc-typing{display:inline-flex;gap:3px;align-items:center;padding:7px 10px;border-radius:12px;background:#eef4ff}',
      '.apc-typing i{width:4px;height:4px;border-radius:99px;background:#7f97b8;animation:apcDot 1.05s infinite ease-in-out}',
      '.apc-typing i:nth-child(2){animation-delay:.15s}.apc-typing i:nth-child(3){animation-delay:.3s}',
      '.apc-typing-label{margin-top:5px;font-size:10.5px;color:#7f8ea3;letter-spacing:.01em}',
      '@keyframes apcDot{0%,60%,100%{opacity:.35;transform:translateY(0)}30%{opacity:1;transform:translateY(-2px)}}',
      '.apc-target{outline:3px solid rgba(239,68,68,.9)!important;outline-offset:4px!important;border-radius:10px!important;animation:apcPulse 1.5s ease-in-out infinite}',
      '.apc-gbar{position:fixed;top:calc(8px + env(safe-area-inset-top,0px));left:10px;right:10px;z-index:2147483550;margin:0 auto;max-width:440px;background:#0b1b33;color:#fff;border-radius:14px;padding:11px 13px;box-shadow:0 18px 44px rgba(2,8,23,.45);font:400 11.5px/1.45 Inter,system-ui,sans-serif;border:1px solid rgba(255,255,255,.12)}',
      '.apc-gbar b{font-size:12px;display:block;margin-bottom:2px}',
      '.apc-gbar .apc-gstep{display:inline-block;font:700 9.5px Inter,sans-serif;color:#9ec2ff;background:rgba(26,109,239,.22);border-radius:99px;padding:2px 7px;margin-bottom:4px}',
      '.apc-gbar .apc-grow{display:flex;gap:6px;margin-top:8px}',
      '.apc-gbar button{border:0;border-radius:8px;padding:7px 10px;font:700 11px Inter,sans-serif;cursor:pointer}',
      '.apc-gbar [data-apc-gnext]{background:#1a6def;color:#fff;flex:1}',
      '.apc-gbar [data-apc-gskip]{background:rgba(255,255,255,.13);color:#cbd5e1}',
      '.apc-gbar [data-apc-gstop]{background:transparent;color:#94a3b8;padding:7px 4px}',
      '.apc-gbar .apc-gwait{display:inline-flex;align-items:center;gap:6px;color:#9ec2ff;font:700 10.5px Inter,sans-serif;padding:7px 2px}',
      '.apc-gbar .apc-gwait i{width:6px;height:6px;border-radius:99px;background:#34d399;animation:apcPulse 1.6s infinite}',
      '.apc-gtxt{max-height:74px;overflow:auto}',
      '.apc-glayer{position:fixed;inset:0;pointer-events:none;z-index:2147483560}',
      '.apc-ring2{position:absolute;border:3px solid #1a6def;border-radius:14px;box-shadow:0 0 0 3px rgba(26,109,239,.2),0 0 0 9999px rgba(8,15,30,.34);animation:apcRingPulse 1.6s ease-in-out infinite;pointer-events:none}',
      '.apc-ring2-opt{border-style:dashed;border-color:#f97316;box-shadow:0 0 0 3px rgba(249,115,22,.14);animation:none}',
      '.apc-ring-num{position:absolute;top:-14px;left:-14px;width:26px;height:26px;border-radius:99px;background:#f97316;color:#fff;display:grid;place-items:center;font:800 12px Inter,sans-serif;box-shadow:0 4px 10px rgba(249,115,22,.5)}',
      '.apc-ring-tag{position:absolute;background:#1a6def;color:#fff;font:700 10.5px/1 Inter,sans-serif;padding:6px 9px;border-radius:8px;white-space:nowrap;box-shadow:0 6px 16px rgba(15,23,42,.35)}',
      '@keyframes apcRingPulse{0%,100%{border-color:#1a6def}50%{border-color:#60a5fa}}',
      '.apc-gwarn{position:fixed;left:10px;right:10px;bottom:calc(96px + env(safe-area-inset-bottom,0px));margin:0 auto;max-width:440px;z-index:2147483570;background:#7f1d1d;color:#fff;border-radius:13px;padding:10px 13px;font:400 11.5px/1.45 Inter,sans-serif;box-shadow:0 18px 40px rgba(127,29,29,.4);transform:translateY(18px);opacity:0;pointer-events:none;transition:opacity .18s,transform .18s}',
      '.apc-gwarn.on{opacity:1;transform:translateY(0)}',
      '.apc-gwarn b{display:block;font-size:11.5px;margin-bottom:2px}',
      '.apc-gwarn span{color:#fecaca}',
      '.apc-shake{animation:apcShake .42s ease-in-out 2}',
      '@keyframes apcShake{0%,100%{transform:translateX(0)}20%{transform:translateX(-5px)}40%{transform:translateX(5px)}60%{transform:translateX(-3px)}80%{transform:translateX(3px)}}',
      '.apc-target-strong{outline:3px solid #f97316!important;outline-offset:5px!important;border-radius:12px!important;animation:apcPulse 1.2s ease-in-out infinite}',
      '.apc-nope{outline:3px solid #ef4444!important;outline-offset:4px!important;border-radius:10px!important}',
      '.apc-gbar-ok{border-color:rgba(52,211,153,.7)!important}',
      '.apc-gbar-bad{border-color:rgba(248,113,113,.8)!important}',
      '.apc-think{display:inline-flex;align-items:center;gap:4px;padding:7px 11px;border-radius:12px;background:#eef4ff;font:600 11px Inter,sans-serif;color:#41556f}',
      '.apc-think i{width:4px;height:4px;border-radius:99px;background:#1a6def;animation:apcDot 1.2s infinite ease-in-out}',
      '.apc-think i:nth-child(2){animation-delay:.18s}.apc-think i:nth-child(3){animation-delay:.36s}',
      '.apc-caret{display:inline-block;width:5px;height:12px;background:#1a6def;vertical-align:-1px;margin-left:2px;animation:apcCaret .9s steps(1) infinite}',
      '@keyframes apcCaret{50%{opacity:0}}',
      '.apc-fb{display:flex;gap:5px;margin-top:5px}',
      '.apc-fb button{border:1px solid #e2e8f0;background:#fff;color:#64748b;border-radius:7px;padding:2px 7px;font:600 9.5px Inter,sans-serif;cursor:pointer}',
      '.apc-fb button:hover{background:#f2f7ff;color:#1a6def}',
      '.apc-fb button.on{background:#e8f0ff;border-color:#bcd2ff;color:#1a6def}',
      '.apc-quick{display:flex;gap:5px;overflow-x:auto;padding:6px 8px 0;background:#fff;flex:0 0 auto;scrollbar-width:none}',
      '.apc-quick::-webkit-scrollbar{display:none}',
      '.apc-quick button{flex:none;border:1px solid #dbe4f0;background:#f7faff;color:#1a6def;border-radius:99px;padding:5px 9px;font:600 10px Inter,sans-serif;cursor:pointer;white-space:nowrap}',
      '.apc-quick button:hover{background:#eef4ff}',
      '.apc-follow{display:flex;flex-wrap:wrap;gap:5px;margin:2px 0 10px}',
      '.apc-stop{height:36px;padding:0 11px;border-radius:10px;border:1px solid #fecaca;background:#fef2f2;color:#b91c1c;font:700 11.5px Inter,sans-serif;cursor:pointer}',
      '.apc-jump{position:absolute;right:14px;bottom:92px;z-index:6;border:1px solid #1a6def;background:#1a6def;color:#fff;border-radius:99px;padding:7px 12px;font:700 11px Inter,sans-serif;cursor:pointer;box-shadow:0 8px 20px rgba(26,109,239,.35)}',
      '.apc-jump:hover{background:#1558c4}',
      '.apc-fulllink{color:#1a6def;font-weight:700;text-decoration:none;white-space:nowrap}',
      '@media (max-width:520px){.apc-panel{right:6px;left:6px;bottom:6px;width:auto;height:min(78dvh,640px);border-radius:16px}.apc-launcher{right:12px;bottom:18px}}',
    ].join('');
    document.head.appendChild(style);
  }

  var el = {};
  function build() {
    if (el.launcher) return;

    injectStyles();

    var launch = document.createElement('button');
    launch.type = 'button';
    launch.className = 'apc-launcher';
    launch.innerHTML = '<span class="apc-dot"></span><span>Support</span><span class="apc-count" hidden>0</span>';
    launch.setAttribute('aria-label', 'Open support chat');
    document.body.appendChild(launch);
    el.launcher = launch;
    el.count = launch.querySelector('.apc-count');

    var panel = document.createElement('section');
    panel.className = 'apc-panel';
    panel.hidden = true;
    panel.setAttribute('aria-label', 'Support chat');
    panel.innerHTML =
      '<div class="apc-head"><span class="apc-dot" style="width:8px;height:8px;border-radius:99px;background:#34d399"></span>' +
      '<div><b>Emran</b><small data-apc-sub>Support · Online · Replies instantly</small></div>' +
      '<div class="apc-hbtn"><button type="button" data-apc-min title="Minimise">–</button><button type="button" data-apc-hide title="Close">✕</button></div></div>' +
      '<div class="apc-tabs" data-apc-tabs hidden><button type="button" data-apc-tab="inbox" class="on">Case inbox</button><button type="button" data-apc-tab="chat">My chat</button></div>' +
      '<div class="apc-body" data-apc-body></div>' +
      '<div class="apc-quick" data-apc-quick>' +
      '<button type="button" data-apc-q="How Does P.I.E Work?">How Does P.I.E Work?</button>' +
      '<button type="button" data-apc-q="Calculate My Daily Profit">Calculate My Daily Profit</button>' +
      '<button type="button" data-apc-q="How Do I Deposit?">How Do I Deposit?</button>' +
      '<button type="button" data-apc-q="How Do I Withdraw?">How Do I Withdraw?</button>' +
      '<button type="button" data-apc-q="Talk to Human">Talk to Human</button>' +
      '</div>' +
      '<div class="apc-foot"><div class="apc-input">' +
      '<input type="file" accept="image/*" data-apc-file hidden />' +
      '<button type="button" class="apc-attach" data-apc-attach title="Send a screenshot">📎</button>' +
      '<textarea rows="1" data-apc-text placeholder="Ask anything, or send a screenshot…"></textarea>' +
      '<button type="button" class="apc-stop" data-apc-stop hidden>Stop</button>' +
      '<button type="button" class="apc-send" data-apc-send>Send</button>' +
      '</div><div class="apc-hint" data-apc-hint">Send a screenshot with 📎 and the worker circles the button to tap. <a class="apc-fulllink" href="/chat">Open full chat →</a></div></div>' +
      '<button type="button" class="apc-jump" data-apc-jump hidden>↓ New messages · Jump to latest</button>';
    document.body.appendChild(panel);
    el.panel = panel;
    el.body = panel.querySelector('[data-apc-body]');
    el.text = panel.querySelector('[data-apc-text]');
    el.send = panel.querySelector('[data-apc-send]');
    el.stop = panel.querySelector('[data-apc-stop]');
    el.quick = panel.querySelector('[data-apc-quick]');
    el.hint = panel.querySelector('[data-apc-hint]');
    el.file = panel.querySelector('[data-apc-file]');
    el.tabs = panel.querySelector('[data-apc-tabs]');
    el.sub = panel.querySelector('[data-apc-sub]');
    el.jump = panel.querySelector('[data-apc-jump]');
    if (el.jump) el.jump.onclick = function () {
      el.body.scrollTop = el.body.scrollHeight;
      state.jump = false;
      el.jump.hidden = true;
    };
    el.body.addEventListener('scroll', function () {
      if (!el.jump || el.jump.hidden) return;
      if (el.body.scrollHeight - el.body.scrollTop - el.body.clientHeight < 80) {
        state.jump = false;
        el.jump.hidden = true;
      }
    }, { passive: true });

    launch.onclick = function () { setOpen(true); };
    /* assets/chat.js may already know which control owns the corner — adopt its
       answer before the pill is ever painted, so it never flashes on screen
       when the Zoho chatbox is the one that should be showing */
    var vs = window.APSupportVisibility && window.APSupportVisibility.state
      ? window.APSupportVisibility.state() : null;
    if (vs) launcherAllowed = vs.mode === 'support' && vs.visible;
    syncLauncher();
    avoidInstallBar();
    panel.querySelector('[data-apc-min]').onclick = function () { setOpen(false); };
    panel.querySelector('[data-apc-hide]').onclick = function () { setOpen(false); };
    panel.querySelector('[data-apc-attach]').onclick = function () { el.file.click(); };
    el.file.onchange = function () { send(el.file.files && el.file.files[0]); };
    el.send.onclick = function () { send(); };
    el.stop.onclick = function () { stopTyping(); };
    el.text.addEventListener('keydown', function (ev) {
      if (ev.key === 'Enter' && !ev.shiftKey) { ev.preventDefault(); send(); }
    });
    el.text.addEventListener('input', function () {
      el.text.style.height = 'auto';
      el.text.style.height = Math.min(96, el.text.scrollHeight) + 'px';
      store.set(draftKey(), el.text.value);
    });
    panel.addEventListener('click', onPanelClick);
  }

  var liveChatWanted = false;

  /* chat.js owns the Zoho SalesIQ widget on every page and exposes the one opener
     every support control uses; the fallback is that same opener, defined by
     app.js when chat.js itself could not run. */
  function openLiveChat() {
    liveChatWanted = true;
    setOpen(false);
    if (typeof window.openSupportChat === 'function') window.openSupportChat();
  }

  function answerOffer(accept) {
    api('/api/chat/offer', { method: 'POST', body: { accept: !!accept } })
      .then(function () {
        if (accept) openLiveChat();
        return load();
      })
      .catch(function () {});
  }

  /* 👍 / 👎 — saved against the answer, and a 👎 becomes training material. */
  function sendVote(id, vote) {
    if (!id || state.voted[id]) return;
    state.voted[id] = vote;
    var idx = state.messages.findIndex(function (m) { return String(m.id) === String(id); });
    var msg = idx > -1 ? state.messages[idx] : null;
    var question = '';
    for (var i = idx - 1; i >= 0; i -= 1) {
      if (state.messages[i] && state.messages[i].role === 'user') { question = state.messages[i].body || ''; break; }
    }
    api('/api/chat/feedback', {
      method: 'POST',
      body: { messageId: +id || null, vote: vote, question: question, answer: msg ? msg.body || '' : '' },
    }).then(function (r) {
      if (r && r.message) toast(r.message, vote === 'down' ? 'ok' : 'ok');
    }).catch(function () {});
    paint();
  }

  function onPanelClick(ev) {
    var termBox = ev.target.closest && ev.target.closest('[data-apc-terms]');
    if (termBox) {
      if (termBox.disabled) return;
      var tid = termBox.dataset.apcTerms;
      if (!tid) return;
      api('/api/terms/accept', { method: 'POST', body: { id: +tid, via: 'support_chat' } }).then(function (r) {
        if (window.APToast) { try { window.APToast(r.message || 'Terms accepted.', 'ok'); } catch (e) {} }
        return load();
      }).catch(function (err) {
        termBox.checked = false;
        if (window.APToast) { try { window.APToast(err.message || 'Could not accept the terms.', 'err'); } catch (e) {} }
      });
      return;
    }
    var q = ev.target.closest && ev.target.closest('[data-apc-q]');
    if (q) { quickSend(q.dataset.apcQ); return; }
    var choice = ev.target.closest && ev.target.closest('[data-apc-choice]');
    if (choice) { quickSend(choice.dataset.apcChoice); return; }
    var vote = ev.target.closest && ev.target.closest('[data-apc-vote]');
    if (vote) { sendVote(vote.dataset.apcMsg, vote.dataset.apcVote); return; }
    var offer = ev.target.closest && ev.target.closest('[data-apc-offer]');
    if (offer) { answerOffer(offer.dataset.apcOffer === 'yes'); return; }
    var live = ev.target.closest && ev.target.closest('[data-apc-livechat]');
    if (live) { openLiveChat(); return; }
    var spot = ev.target.closest && ev.target.closest('[data-apc-spot]');
    if (spot) { spotlight(spot.dataset.apcSpot); return; }
    var nav = ev.target.closest && ev.target.closest('[data-apc-nav]');
    if (nav) {
      /* the investor asked to be shown something: get the dock out of the way so
         the page is fully visible, and let the guide bar take over */
      setOpen(false);
      store.set(MAX_OPEN, '0');
      return;
    }
    var yes = ev.target.closest && ev.target.closest('[data-apc-yes]');
    if (yes) { quickSend('Yes, I need assistance.'); return; }
    var no = ev.target.closest && ev.target.closest('[data-apc-no]');
    if (no) { quickSend('No, thank you.'); return; }
    var end = ev.target.closest && ev.target.closest('[data-apc-end]');
    if (end) { endChat(); return; }
    var gnext = ev.target.closest && ev.target.closest('[data-apc-gnext]');
    if (gnext) { goNextGuide(); return; }
    var gskip = ev.target.closest && ev.target.closest('[data-apc-gskip]');
    if (gskip) { var g = state.guide; if (g && g.openPage) location.href = g.openPage; return; }
    var gstop = ev.target.closest && ev.target.closest('[data-apc-gstop]');
    if (gstop) { stopGuideLocal(); return; }
    var tab = ev.target.closest && ev.target.closest('[data-apc-tab]');
    if (tab) { state.tab = tab.dataset.apcTab; store.set(TAB_KEY, state.tab); paint(); load(); return; }
    var th = ev.target.closest && ev.target.closest('[data-apc-thread]');
    if (th) { openAdminThread(+th.dataset.apcThread); return; }
    var back = ev.target.closest && ev.target.closest('[data-apc-back]');
    if (back) { state.thread = null; state.tab = 'inbox'; store.set(TAB_KEY, 'inbox'); paint(); load(); return; }
  }

  document.addEventListener('click', function (ev) {
    var q = ev.target.closest && ev.target.closest('[data-apc-q]');
    if (q) { quickSend(q.dataset.apcQ); return; }
    var offer = ev.target.closest && ev.target.closest('[data-apc-offer]');
    if (offer) { answerOffer(offer.dataset.apcOffer === 'yes'); return; }
    var live = ev.target.closest && ev.target.closest('[data-apc-livechat]');
    if (live) { openLiveChat(); return; }
    var spot = ev.target.closest && ev.target.closest('[data-apc-spot]');
    if (spot) { ev.preventDefault(); spotlight(spot.dataset.apcSpot); }
  });

  function spotlight(selector) {
    /* get the panel out of the way first — the point is to see the app */
    setOpen(false);
    if (!selector) return;
    var tries = 0;
    (function find() {
      var hit = firstVisible(selector);
      if (hit) {
        try { hit.el.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (e) {}
        hit.el.classList.add('apc-spot');
        setTimeout(function () { hit.el.classList.remove('apc-spot'); }, 7000);
        return;
      }
      tries += 1;
      if (tries < 12) setTimeout(find, 220);
    })();
  }

  /* ------------------------------------------------------- live guide rail */

  /* v2 — the worker watches the real screen.
     Every step is circled on the page, and every action the investor takes is
     read as it happens: a tap on a control, an amount typed, a network picked,
     a file attached. The moment the step is satisfied the walkthrough moves on
     by itself — no “Done” press, no screenshot, no waiting for the next poll.
     A tap on the wrong control, or a value that cannot work, is corrected on
     the spot: the wrong thing is marked, the right one is re-circled and the
     instruction is repeated, and only then does the step move on. */
  var guideAdvancing = false;
  var guideSig = '';
  var guideLayer = null;
  var guideTargetsCache = [];
  var guideRelayout = 0;
  var lastWarnAt = 0;
  var warnStep = { sig: '', n: 0 };
  var actionTimer = null;
  var warnHide = null;
  var routeSeen = path();
  var GUIDE_MS_ACTIVE = 1200;
  var GUIDE_MS_IDLE = 5000;
  var guideTick = 0;

  function guidePageOf(g) { return String((g && g.page) || '').split('?')[0]; }
  function sigOf(g) {
    return g ? [g.flow || '', g.step || 0, g.page || '', g.label || '', g.milestone || ''].join('|') : '';
  }
  function isPanelNode(el) {
    return !!(el && el.closest && el.closest('#apc-panel,#apc-gbar,#apc-gwarn,#apc-glayer,.apc-launcher'));
  }

  /* ---- which controls the current step is about ------------------------- */

  /* Steps that ask the investor to pick one of several options ship without a
     selector, because any option is allowed. These are the groups the app
     renders them in, so every option can be circled and numbered. */
  var OPTION_GROUPS = [
    [/payment method/i, '[data-method]'],
    [/crypto coin|choose a crypto/i, '[data-coin]'],
    [/company payment method/i, '[data-pay-method]'],
    [/card type/i, '[data-apply]'],
    [/choose a stock|tick the stock/i, '[data-dd-toggle]'],
    [/network/i, '#wd-network'],
    [/choose the withdrawal/i, '#rv-wd'],
  ];

  function groupSelector(g) {
    var text = String(g && g.label || '') + ' ' + String(g && g.instruction || '');
    for (var i = 0; i < OPTION_GROUPS.length; i += 1) {
      if (OPTION_GROUPS[i][0].test(text)) return OPTION_GROUPS[i][1];
    }
    return '';
  }

  function visibleList(selector) {
    var out = [];
    try {
      document.querySelectorAll(selector).forEach(function (el) {
        var r = el.getBoundingClientRect();
        if (r.width > 0 && r.height > 0) out.push({ el: el, rect: r });
      });
    } catch (e) {}
    return out;
  }

  function guideTargets(g) {
    if (!g) return [];
    if (g.selector) {
      var hit = firstVisible(g.selector);
      return hit ? [hit] : [];
    }
    var gs = groupSelector(g);
    if (!gs) return [];
    return visibleList(gs).slice(0, 8);
  }

  function isInteractive(el) {
    return !!(el && el.closest && el.closest('button,a[href],input,select,textarea,[role="button"],[role="link"],[data-method],[data-coin],[data-pay-method],[data-apply],[data-dd-toggle],option'));
  }

  function wantsAmount(g) {
    return /amount|how much/i.test(String(g && g.label || '') + ' ' + String(g && g.instruction || ''));
  }

  /* ---- drawing the circles --------------------------------------------- */

  function ensureLayer() {
    if (guideLayer && document.body.contains(guideLayer)) return guideLayer;
    guideLayer = document.createElement('div');
    guideLayer.id = 'apc-glayer';
    guideLayer.className = 'apc-glayer';
    document.body.appendChild(guideLayer);
    return guideLayer;
  }

  function removeLayer() {
    var old = document.getElementById('apc-glayer');
    if (old) old.remove();
    guideLayer = null;
    guideTargetsCache = [];
  }

  function drawRings(g) {
    if (!g || !state.me || state.me.role === 'admin') { removeLayer(); return; }
    var layer = ensureLayer();
    var targets = guideTargets(g);
    guideTargetsCache = targets;
    layer.innerHTML = '';
    if (!targets.length) return;
    var multi = targets.length > 1;
    targets.forEach(function (t, i) {
      var r = t.el.getBoundingClientRect();
      var d = document.createElement('div');
      d.className = 'apc-ring2' + (multi ? ' apc-ring2-opt' : '');
      d.style.left = (r.left - 7) + 'px';
      d.style.top = (r.top - 7) + 'px';
      d.style.width = (r.width + 14) + 'px';
      d.style.height = (r.height + 14) + 'px';
      if (multi) {
        var n = document.createElement('span');
        n.className = 'apc-ring-num';
        n.textContent = String(i + 1);
        d.appendChild(n);
      }
      layer.appendChild(d);
      if (!multi) {
        var tag = document.createElement('span');
        tag.className = 'apc-ring-tag';
        tag.textContent = 'Step ' + (g.step || 1) + ' · ' + (g.label || 'Do this');
        tag.style.left = Math.max(6, r.left - 7) + 'px';
        tag.style.top = Math.max(4, r.top - 36) + 'px';
        layer.appendChild(tag);
      }
    });
    if (multi) {
      var first = targets[0].rect;
      var tag2 = document.createElement('span');
      tag2.className = 'apc-ring-tag apc-ring-tag-multi';
      tag2.textContent = 'Step ' + (g.step || 1) + ' · tap any one';
      tag2.style.left = Math.max(6, first.left - 7) + 'px';
      tag2.style.top = Math.max(4, first.top - 36) + 'px';
      layer.appendChild(tag2);
    }
  }

  /* Elements are re-rendered by the app (the deposit screen redraws on every
     step), so the rings are re-measured on scroll, on resize and whenever the
     page under them changes — the circle never drifts off its control. */
  function scheduleRelayout() {
    if (guideRelayout) return;
    guideRelayout = setTimeout(function () {
      guideRelayout = 0;
      if (state.guide) drawRings(state.guide);
    }, 90);
  }

  function clearGuideVisual() {
    document.querySelectorAll('.apc-target,.apc-target-strong,.apc-nope').forEach(function (el) {
      el.classList.remove('apc-target', 'apc-target-strong', 'apc-nope');
    });
    var bar = document.getElementById('apc-gbar');
    if (bar) bar.remove();
    var warn = document.getElementById('apc-gwarn');
    if (warn) warn.classList.remove('on');
    removeLayer();
  }

  function paintGuide(force) {
    var sig = sigOf(state.guide);
    if (!force && sig === guideSig && document.getElementById('apc-gbar')) {
      drawRings(state.guide);
      return;
    }
    guideSig = sig;
    var bar = document.getElementById('apc-gbar');
    if (bar) bar.remove();
    var g = state.guide;
    if (!g || !state.me || state.me.role === 'admin') { removeLayer(); return; }
    var here = guidePageOf(g) === path();
    bar = document.createElement('div');
    bar.id = 'apc-gbar';
    bar.className = 'apc-gbar';
    var maySkip = !g.milestone && here && !guideTargets(g).some(function (t) { return isInteractive(t.el); });
    bar.innerHTML =
      '<span class="apc-gstep">Step ' + (g.step || 1) + ' of ' + (g.total || '?') + ' · ' + esc(g.flowTitle || 'Guide') + '</span>' +
      '<b>' + esc(g.label || 'Next step') + '</b>' +
      '<div class="apc-gtxt">' + md(g.instruction || '') + '</div>' +
      '<div class="apc-grow">' +
      (here
        ? (g.milestone
            ? '<span class="apc-gwait"><i></i><span data-apc-gstatus>Watching your screen — do it here and I move on</span></span>'
            : (maySkip
                ? '<span class="apc-gwait"><i></i><span data-apc-gstatus>Check this on the screen, then continue</span></span>'
                : '<span class="apc-gwait"><i></i><span data-apc-gstatus>Waiting for your tap on the circled control…</span></span>'))
        : '<span class="apc-gwait"><i></i><span data-apc-gstatus>Open ' + esc(String(g.openLabel || 'the page').replace(/^Open (the )?/, '')) + ' to continue</span></span>') +
      ((g.step || 1) > 1 ? '<button type="button" data-apc-gback aria-label="Previous step">Back</button>' : '') +
      (maySkip ? '<button type="button" data-apc-gnext>Done — next step</button>' : '') +
      (!here && g.openPage ? '<button type="button" data-apc-gskip>Open ' + esc(String(g.openLabel || 'page').replace(/^Open (the )?/, '')) + '</button>' : '') +
      '<button type="button" data-apc-gstop aria-label="Stop the walkthrough">Stop</button></div>';
    document.body.appendChild(bar);
    if (here) {
      drawRings(g);
      /* bring the circled control into view on every new step, so the ring can
         never land on something the investor has to hunt for */
      var first = guideTargets(g)[0];
      if (first) { try { first.el.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (e) {} }
    }
  }

  function setBarStatus(text, tone) {
    var elx = document.querySelector('[data-apc-gstatus]');
    if (elx) elx.textContent = text;
    var bar = document.getElementById('apc-gbar');
    if (bar) {
      bar.classList.toggle('apc-gbar-ok', tone === 'ok');
      bar.classList.toggle('apc-gbar-bad', tone === 'bad');
    }
  }

  function guideOk(msg) {
    setBarStatus(msg || 'Detected ✓', 'ok');
    toast(msg || 'Step detected ✓', 'ok');
  }

  function guideWarn(msg, force) {
    var g = state.guide;
    var sig = sigOf(g);
    if (warnStep.sig !== sig) warnStep = { sig: sig, n: 0 };
    var now = Date.now();
    if (!force && now - lastWarnAt < 2200) return;
    if (!force && warnStep.n >= 3) return;
    lastWarnAt = now;
    warnStep.n += 1;
    var w = document.getElementById('apc-gwarn');
    if (!w) {
      w = document.createElement('div');
      w.id = 'apc-gwarn';
      w.className = 'apc-gwarn';
      document.body.appendChild(w);
    }
    w.innerHTML = '<b>Not quite — that is not the step</b><span>' + esc(msg || '') + '</span>';
    w.classList.add('on');
    clearTimeout(warnHide);
    warnHide = setTimeout(function () { w.classList.remove('on'); }, 5200);
    var bar = document.getElementById('apc-gbar');
    if (bar) {
      bar.classList.remove('apc-shake');
      void bar.offsetWidth;
      bar.classList.add('apc-shake');
      bar.classList.remove('apc-gbar-ok');
      bar.classList.add('apc-gbar-bad');
      var st = document.querySelector('[data-apc-gstatus]');
      if (st) st.textContent = 'Do the circled step first — I will continue the moment you do';
    }
    nopeTone();
    /* put the correct control back in front of them, circled */
    var targets = guideTargets(g);
    if (targets.length) {
      try { targets[0].el.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (e) {}
      drawRings(g);
      targets[0].el.classList.add('apc-target-strong');
      setTimeout(function () { if (targets[0].el) targets[0].el.classList.remove('apc-target-strong'); }, 4200);
    }
    return w;
  }

  /* ---- reading the investor's actions ---------------------------------- */

  function guidedField(g, el) {
    if (!el) return false;
    if (g.selector) {
      try { if (el.matches(g.selector) || el.closest(g.selector)) return true; } catch (e) {}
    }
    if (wantsAmount(g) && /^(INPUT|TEXTAREA)$/.test(el.tagName)) {
      if (/number/i.test(el.type || '')) return true;
      if (el.matches('[data-usd],#wd-amount,#rv-amount,#stk-amount,#dep-amount,#tr-amount')) return true;
    }
    var gs = groupSelector(g);
    if (gs) {
      try { if (el.closest(gs)) return true; } catch (e) {}
    }
    return false;
  }

  function amountMinimum(g) {
    var m = String(g && g.instruction || '').match(/(?:minimum|at least|min\.?)\D{0,6}(?:\$|USD)?\s?([\d,]+(?:\.\d+)?)/i);
    return m ? +String(m[1]).replace(/,/g, '') : 0;
  }

  function valueIsDone(g, el) {
    var v = String(el.value == null ? '' : el.value).trim();
    if (!v) return false;
    if (/^(INPUT)$/.test(el.tagName) && /number/i.test(el.type || '')) {
      var n = +v;
      if (!(n > 0)) return false;
      var min = amountMinimum(g);
      if (min && n < min) {
        guideWarn('That amount is below the minimum for this step. Enter at least $' + min + ' and I will continue.');
        return false;
      }
      return true;
    }
    if (el.tagName === 'SELECT') return v !== '';
    return v.length >= 4;
  }

  function sendMilestone(key, data, sig) {
    api('/api/chat/guide/milestone', { method: 'POST', body: { key: key, data: data || {} } })
      .then(function (r) {
        var cur = state.guide;
        if (!cur || sigOf(cur) !== sig) return;
        if (r && r.blocked) {
          if (r.message) guideWarn(r.message, true);
          drawRings(cur);
          return;
        }
        if (r && r.clear) { state.guide = null; clearGuideVisual(); return; }
        if (r && r.guide) { state.guide = r.guide; paintGuide(true); }
        if (r && r.message) guideOk(r.message);
      })
      .catch(function () {});
  }

  /* The step is satisfied. If the page already reported its own milestone the
     guide has moved on by now and nothing is sent twice; otherwise the dock
     reports it here, so a step is never left waiting on an unwired control. */
  function stepDone(g, kind, data) {
    var sig = sigOf(g);
    if (kind === 'amount') {
      setBarStatus('Amount detected ✓ — checking it…', 'ok');
    }
    var delay = kind === 'amount' ? 1000 : 520;
    clearTimeout(actionTimer);
    actionTimer = setTimeout(function () {
      var cur = state.guide;
      if (!cur || sigOf(cur) !== sig) return;                 // already moved on
      if (cur.milestone) {
        if (state.lastMilestoneKey === cur.milestone && Date.now() - state.lastMilestoneAt < 2600) return;
        /* amount milestones are reported by the screen itself with the balance
           they were checked against, so the dock never guesses one */
        if (/:amount$/.test(String(cur.milestone))) return;
        sendMilestone(cur.milestone, data || {}, sig);
      } else {
        advanceGuide(true);
      }
    }, delay);
  }

  /* A click anywhere on the page, in the capture phase so nothing the app does
     can swallow it before the guide has read it. */
  document.addEventListener('click', function (ev) {
    var g = state.guide;
    if (!g || !state.me || state.me.role === 'admin' || g.complete) return;
    if (guidePageOf(g) !== path()) return;
    var node = ev.target;
    if (!node || isPanelNode(node)) return;

    var gs = groupSelector(g);
    var expected = null;
    try {
      if (g.selector) expected = node.closest(g.selector);
      else if (gs) expected = node.closest(gs);
    } catch (e) { expected = null; }

    if (expected) {
      if (!isInteractive(expected)) return;                   // a panel, not a control
      /* Deposit flow: tapping Fund account / Deposit opens the fund page and
         the guide stops there so the investor finishes the deposit manually. */
      if (String(g.flow || '') === 'deposit' && expected.closest && expected.closest('a[href="/deposit"]')) {
        stopGuideLocal();
        return;
      }
      stepDone(g, 'click', {});
      return;
    }

    /* A different option inside the group the step points at: the investor
       picked the wrong one, and is told so straight away. */
    if (g.selector && /\[\s*data-[a-z-]+=["'][^"']+["']\s*\]/i.test(g.selector) && node.closest) {
      var grp = g.selector.replace(/=["'][^"']+["']/, '');
      var other = node.closest(grp);
      if (other) {
        guideWarn('You picked a different option. Choose “' + (g.label || 'the circled option') + '” instead — it is circled on your screen.');
        return;
      }
    }

    /* A primary button that is not the one being guided: say so immediately
       instead of letting the investor submit the wrong form. */
    var btn = node.closest && node.closest('button,[role="button"]');
    if (btn && !node.closest('a[href]') && !btn.matches('[data-back]') && !btn.closest('header,footer,nav')) {
      var text = String(g.instruction || '');
      var expectsPrimary = /tap|click|press|submit|proceed|confirm|upload|select|choose/i.test(text);
      var targets = guideTargets(g);
      var targetIsButton = targets.length && targets.some(function (t) { return /^(BUTTON|A|INPUT)$/.test(t.el.tagName) || t.el.getAttribute('role') === 'button'; });
      if (expectsPrimary && (!targetIsButton || !!g.milestone)) {
        guideWarn('That is not what I am guiding you to do yet. First: ' + String(g.label || 'the circled step') + ' — it is circled on your screen.');
      }
    }
  }, true);

  /* Selects, file pickers and committed field values move the step at once. */
  document.addEventListener('change', function (ev) {
    var g = state.guide;
    if (!g || !state.me || state.me.role === 'admin' || guidePageOf(g) !== path()) return;
    var el = ev.target;
    if (!el || isPanelNode(el)) return;
    if (el.type === 'file') {
      if (el.files && el.files.length && guidedField(g, el)) stepDone(g, 'file', {});
      return;
    }
    if (el.tagName === 'SELECT' && guidedField(g, el)) {
      stepDone(g, 'select', { value: el.value });
      return;
    }
    if (/^(INPUT|TEXTAREA)$/.test(el.tagName) && guidedField(g, el) && valueIsDone(g, el)) {
      stepDone(g, 'amount', amountData(g, el));
    }
  }, true);

  function amountData(g, el) {
    var data = {};
    var v = +(el.value || 0);
    if (v > 0) data.amount = v;
    var net = document.querySelector('select#wd-network');
    if (net && net.value) data.network = net.value;
    return data;
  }

  /* Typing: as soon as the investor pauses on a valid value the step is read,
     without waiting for them to leave the field. */
  document.addEventListener('input', function (ev) {
    var g = state.guide;
    if (!g || !state.me || state.me.role === 'admin' || guidePageOf(g) !== path()) return;
    var el = ev.target;
    if (!el || !/^(INPUT|TEXTAREA)$/.test(el.tagName) || el.type === 'file') return;
    if (!guidedField(g, el)) return;
    var sig = sigOf(g);
    clearTimeout(state.fieldTimer);
    state.fieldTimer = setTimeout(function () {
      var cur = state.guide;
      if (!cur || sigOf(cur) !== sig) return;
      if (!valueIsDone(cur, el)) return;
      stepDone(cur, 'amount', amountData(cur, el));
    }, 1150);
  }, true);

  /* Leaving an amount field empty is a mistake worth naming on the spot. */
  document.addEventListener('blur', function (ev) {
    var g = state.guide;
    if (!g || !state.me || state.me.role === 'admin' || guidePageOf(g) !== path()) return;
    var el = ev.target;
    if (!el || !/^(INPUT|TEXTAREA)$/.test(el.tagName)) return;
    if (!guidedField(g, el) || !wantsAmount(g)) return;
    if (String(el.value == null ? '' : el.value).trim() === '') {
      guideWarn('That field is still empty. Type the amount first and I will continue with you.');
    }
  }, true);

  /* ---- moving on -------------------------------------------------------- */

  function advanceGuide(instant) {
    if (guideAdvancing) return;
    guideAdvancing = true;
    var page = path();
    var body = JSON.stringify({ page: page });
    var done = function (r) {
      guideAdvancing = false;
      if (!r || !r.guide) { state.guide = null; clearGuideVisual(); return; }
      state.guide = r.guide;
      paintGuide(true);
      load();
      if (r.body) guideOk('Step ' + (state.guide.step || '') + ' — ' + (state.guide.label || 'next'));
    };
    if (instant && window.fetch) {
      fetch('/api/chat/guide/advance', {
        method: 'POST', credentials: 'same-origin', keepalive: true,
        headers: { 'content-type': 'application/json' }, body: body,
      }).then(function (res) { return res.json(); }).then(done).catch(function () { guideAdvancing = false; });
      return;
    }
    api('/api/chat/guide/advance', { method: 'POST', body: { page: page } }).then(done).catch(function () { guideAdvancing = false; });
  }

  function goNextGuide() { if (!guideAdvancing) advanceGuide(true); }

  function backGuide() {
    if (guideAdvancing) return;
    guideAdvancing = true;
    api('/api/chat/guide/advance', { method: 'POST', body: { page: path(), dir: 'prev' } })
      .then(function (r) {
        guideAdvancing = false;
        if (!r || !r.guide) { state.guide = null; clearGuideVisual(); return; }
        state.guide = r.guide;
        paintGuide(true);
        load();
      })
      .catch(function () { guideAdvancing = false; });
  }

  function stopGuideLocal() {
    api('/api/chat/guide/stop', { method: 'POST', body: {} }).catch(function () {});
    state.guide = null;
    clearGuideVisual();
  }

  function syncGuide() {
    if (!state.me || state.me.role === 'admin') return;
    api('/api/chat/guide?page=' + encodeURIComponent(path())).then(function (r) {
      state.guide = (r && r.guide) || null;
      paintGuide();
      scheduleRelayout();
    }).catch(function () {});
  }

  /* A faster loop than the message poll, and only while a walkthrough is live:
     the worker's own progress (for example a milestone the page reported) lands
     on the screen within about a second. */
  setInterval(function () {
    if (document.hidden || !state.me || state.me.role === 'admin') return;
    guideTick += 1;
    if (state.guide) syncGuide();
    else if (guideTick % 4 === 0) syncGuide();
  }, GUIDE_MS_ACTIVE);

  window.addEventListener('scroll', function () { if (state.guide) scheduleRelayout(); }, { passive: true });
  window.addEventListener('resize', function () { if (state.guide) scheduleRelayout(); });
  /* SPA screens redraw without a page load: keep the circles on the new DOM and
     re-point the guide when the route changes. */
  setInterval(function () {
    if (!state.me || state.me.role === 'admin') return;
    if (path() !== routeSeen) { routeSeen = path(); syncGuide(); }
    if (state.guide) scheduleRelayout();
  }, 700);

  if (window.MutationObserver) {
    var mo = new MutationObserver(function () { if (state.guide) scheduleRelayout(); });
    try { mo.observe(document.body, { childList: true, subtree: true }); } catch (e) {}
  }

  /* a short “no” tone for a wrong action, a soft “yes” for a detected one */
  function tone(freqs) {
    try {
      beepCtx = beepCtx || new (window.AudioContext || window.webkitAudioContext)();
      if (beepCtx.state === 'suspended') beepCtx.resume();
      var t0 = beepCtx.currentTime;
      freqs.forEach(function (f, i) {
        var o = beepCtx.createOscillator();
        var gn = beepCtx.createGain();
        o.type = 'sine';
        o.frequency.value = f;
        gn.gain.setValueAtTime(0.0001, t0 + i * 0.1);
        gn.gain.exponentialRampToValueAtTime(0.12, t0 + i * 0.1 + 0.02);
        gn.gain.exponentialRampToValueAtTime(0.0001, t0 + i * 0.1 + 0.13);
        o.connect(gn).connect(beepCtx.destination);
        o.start(t0 + i * 0.1);
        o.stop(t0 + i * 0.1 + 0.15);
      });
    } catch (e) {}
  }
  function nopeTone() { tone([300, 220]); }

  /* the guide bar lives on document.body, outside the panel — handle all of its
     controls here so Stop / Done / Open work from anywhere in the app */
  document.addEventListener('click', function (ev) {
    var back = ev.target.closest && ev.target.closest('[data-apc-gback]');
    if (back) { ev.preventDefault(); backGuide(); return; }
    var gnext = ev.target.closest && ev.target.closest('[data-apc-gnext]');
    if (gnext) { ev.preventDefault(); goNextGuide(); return; }
    var gskip = ev.target.closest && ev.target.closest('[data-apc-gskip]');
    if (gskip) { ev.preventDefault(); var g = state.guide; if (g && g.openPage) location.href = g.openPage; return; }
    var gstop = ev.target.closest && ev.target.closest('[data-apc-gstop]');
    if (gstop) { ev.preventDefault(); stopGuideLocal(); return; }
  });

  /* --------------------------------------------------- operator alerts */

  var beepCtx = null;
  function beep() {
    try {
      beepCtx = beepCtx || new (window.AudioContext || window.webkitAudioContext)();
      if (beepCtx.state === 'suspended') beepCtx.resume();
      var t0 = beepCtx.currentTime;
      [0, 0.17].forEach(function (off, i) {
        var o = beepCtx.createOscillator();
        var gn = beepCtx.createGain();
        o.type = 'sine';
        o.frequency.value = i ? 988 : 784;
        gn.gain.setValueAtTime(0.0001, t0 + off);
        gn.gain.exponentialRampToValueAtTime(0.16, t0 + off + 0.02);
        gn.gain.exponentialRampToValueAtTime(0.0001, t0 + off + 0.16);
        o.connect(gn).connect(beepCtx.destination);
        o.start(t0 + off);
        o.stop(t0 + off + 0.18);
      });
    } catch (e) {}
  }
  document.addEventListener('click', function () {
    try {
      if (!beepCtx) beepCtx = new (window.AudioContext || window.webkitAudioContext)();
      if (beepCtx.state === 'suspended') beepCtx.resume();
    } catch (e) {}
  }, { once: true });

  function sawKey(id) { return 'apc_seen_' + id; }
  function saw(id, n) { try { localStorage.setItem(sawKey(id), String(n || 0)); } catch (e) {} }
  function sawCount(id) { try { return +localStorage.getItem(sawKey(id)) || 0; } catch (e) { return 0; } }

  function unreadTotal(list) {
    return (list || []).reduce(function (sum, t) { return sum + Math.max(0, (t.user_msgs || 0) - sawCount(t.id)); }, 0);
  }

  function paintAdminAlerts() {
    if (!state.me || state.me.role !== 'admin') return;
    var n = unreadTotal(state.threads || []);
    state.unseen = n;
    paintCount();
    if (n > (state.__lastUnread || 0)) {
      beep();
      var changed = (state.threads || []).filter(function (t) { return (t.user_msgs || 0) > sawCount(t.id); })
        .sort(function (a, b) { return String(b.updated_at).localeCompare(String(a.updated_at)); })[0];
      if (changed) {
        var preview = String(changed.last_user_message || changed.last_message || '').replace(/\s+/g, ' ').slice(0, 90);
        toast('New reply · ' + (changed.case_id || 'case') + ' · @' + (changed.username || 'user') + ': ' + preview, 'ok');
      }
    }
    state.__lastUnread = n;
    if (document.title && n) {
      document.title = '(' + n + ') ' + document.title.replace(/^\(\d+\)\s/, '');
    }
  }

  function quickSend(text) {
    build();
    el.text.value = text;
    send();
  }

  function endChat() {
    api('/api/chat/end', { method: 'POST', body: {} })
      .then(function (r) {
        state.messages = [];
        state.lastGuide = null;
        state.guide = null;
        clearGuideVisual();
        setOpen(false);
        state.welcomeAsked = false;
        toast((r && r.message) || 'Chat ended.');
      })
      .catch(function () { toast('Could not end the chat.', 'err'); });
  }

  function ensureWelcome() {
    if (state.welcomeAsked) return;
    state.welcomeAsked = true;
    api('/api/chat/welcome', { method: 'POST', body: {} })
      .then(function () { return load(); })
      .catch(function () {});
  }

  function draftKey() {
    var admin = state.me && state.me.role === 'admin' && state.tab === 'thread';
    return 'apc_draft_' + (admin && state.thread ? 'c' + state.thread.id : 'self');
  }

  function restoreDraft() {
    try {
      var v = store.get(draftKey(), '');
      if (v && !el.text.value) { el.text.value = v; el.text.style.height = 'auto'; el.text.style.height = Math.min(96, el.text.scrollHeight) + 'px'; }
    } catch (e) {}
  }

  function setOpen(open) {
    build();
    state.open = open;
    store.set(MAX_OPEN, open ? '1' : '0');
    el.panel.hidden = !open;
    if (floatingSupportSuppressed()) open = false;
    el.panel.hidden = !open;
    syncLauncher();
    if (open) {
      if (!state.messages.length) paint();
      restoreDraft();
      ensureWelcome();
      load();
      setTimeout(function () { try { el.text.focus(); } catch (e) {} }, 80);
    }
    if (!open) state.unseen = 0;
    paintCount();
  }

  /* Only one support control is on screen at a time: assets/chat.js decides
     whether this pill or the Zoho chatbox owns the bottom-right corner, and
     when inside the five-minute appearance window either one is visible.
     launcherAllowed is that decision; state.open still overrides it. It starts
     false so the Support pill never flashes before the decision is known. */
  var launcherAllowed = false;
  function floatingSupportSuppressed() {
    try {
      var p = location.pathname.replace(/\/+$/, '');
      if (p === '/deposit' || p === '/buy-crypto' || p === '/deposit.html' || p === '/buy-crypto.html') return true;
      if (window.__apInternalBrowserOpen === true) return true;
      if (document.documentElement.classList.contains('ap-ib-open') || document.documentElement.classList.contains('ap-hide-floating-support')) return true;
    } catch (e) {}
    return false;
  }
  function syncLauncher() {
    if (!el.launcher) return;
    var suppressed = floatingSupportSuppressed();
    el.launcher.style.display = (launcherAllowed && !state.open && !suppressed) ? 'flex' : 'none';
    if (el.panel) el.panel.style.display = (state.open && !suppressed) ? 'flex' : 'none';
  }
  try {
    document.addEventListener('ap:internal-browser', function () { syncLauncher(); });
    window.addEventListener('popstate', function () { syncLauncher(); });
    window.addEventListener('hashchange', function () { syncLauncher(); });
  } catch (e) {}

  /* The install banner now stops at the middle of the screen, so it no longer
     shares any space with the Support launcher at the bottom-right. Nothing has
     to be lifted: both stay exactly where they are designed to be. */
  function avoidInstallBar() {
    if (!el.launcher) return;
    el.launcher.style.bottom = '';
  }

  function paintCount() {
    if (!el.count) return;
    el.count.hidden = !state.unseen;
    el.count.textContent = state.unseen > 9 ? '9+' : String(state.unseen);
  }

  /* --------------------------------------------------------------- drawing */

  function paint() {
    build();
    var prevTop = el.body ? el.body.scrollTop : 0;
    var prevCount = (state.messages || []).length;
    var prevShown = state.stream ? state.stream.shown : 0;
    /* Is the reader at the bottom? If they scrolled up to read older messages
       the repaint must not yank them back down. */
    var nearBottom = el.body ? (el.body.scrollHeight - el.body.scrollTop - el.body.clientHeight < 80) : true;
    var admin = state.me && state.me.role === 'admin';
    el.tabs.hidden = !admin;
    if (admin) {
      Array.prototype.forEach.call(el.tabs.querySelectorAll('button'), function (b) {
        b.className = b.dataset.apcTab === state.tab ? 'on' : '';
      });
    }
    el.sub.textContent = admin
      ? (state.thread ? 'Case ' + (state.thread.case_id || '') : 'Operator inbox')
      : 'Online · Replies instantly';

    if (admin && state.tab === 'inbox') {
      el.body.innerHTML = adminInboxHtml();
      el.send.disabled = true;
      el.text.disabled = true;
      return;
    }

    var head = '';
    if (admin && state.tab === 'thread') {
      head = '<div style="display:flex;align-items:center;gap:8px;margin-bottom:8px"><button type="button" class="apc-mini" data-apc-back>← Inbox</button>' +
        avatarChip(state.thread || {}, 26) +
        '<span style="font-size:10.5px;color:#64748b">' + esc(state.thread ? (state.thread.full_name || state.thread.email || '') : '') + '</span></div>';
    }
    var operator = admin && state.tab === 'thread';
    var rows = state.messages.map(function (m) {
      var mine = operator ? m.role === 'admin' : m.role === 'user';
      return row(m, mine);
    }).join('');
    /* BRAIN BOX — the three stages, in the investor's own words: Emran is
       thinking… → Emran is typing… (bouncing dots) → the answer streams in. */
    var live = '';
    if (!admin && state.phase === 'thinking') {
      live = '<div class="apc-row"><div class="apc-think">Emran is thinking<i></i><i></i><i></i></div>'
        + '<div class="apc-typing-label">' + esc(state.thinkingLabel || 'Reading your message…') + '</div></div>';
    } else if (!admin && state.phase === 'typing') {
      live = '<div class="apc-row"><div class="apc-typing"><i></i><i></i><i></i></div>'
        + '<div class="apc-typing-label">Emran is typing…</div></div>';
    } else if (!admin && state.phase === 'streaming' && state.stream) {
      var shown = state.stream.text.slice(0, state.stream.shown);
      live = '<div class="apc-row"><div class="apc-bubble apc-support"><div class="apc-who">Emran · Assetpulse support</div>'
        + '<div class="apc-text">' + md(shown) + '<span class="apc-caret"></span></div></div></div>';
    } else if (!admin && state.typing) {
      live = '<div class="apc-row"><div class="apc-typing"><i></i><i></i><i></i></div>'
        + '<div class="apc-typing-label">Emran is typing…</div></div>';
    }
    var follow = (!admin && !state.phase && !state.sending && rows && !live)
      ? '<div class="apc-follow"><button type="button" class="apc-mini" data-apc-q="Check my withdrawal status">Check withdrawal status</button>' +
        '<button type="button" class="apc-mini" data-apc-q="I want to talk to a human">Talk to a human</button></div>'
      : '';
    var opening = (!admin && !state.sending && !state.messages.some(function (m) { return m.role === 'user'; }))
      ? '<div class="apc-follow" data-apc-opening>' +
        '<button type="button" class="apc-mini" data-apc-q="How does AssetPulse make profit?">How does AssetPulse make profit?</button>' +
        '<button type="button" class="apc-mini" data-apc-q="How is my daily profit calculated?">How is my daily profit calculated?</button>' +
        '<button type="button" class="apc-mini" data-apc-q="What is the 70/20/10 split?">What is the 70/20/10 split?</button></div>'
      : '';
    el.body.innerHTML = head + opening + (rows || '<p style="font-size:11.5px;color:#94a3b8;padding:8px 4px">Ask anything about AssetPulse — Pulse answers here, and a human can take over when you need one.</p>') + live + follow;
    var grew = (state.messages || []).length > prevCount || (state.stream && state.stream.shown > prevShown);
    if (state.forceBottom || nearBottom) {
      el.body.scrollTop = el.body.scrollHeight;
      state.jump = false;
    } else {
      el.body.scrollTop = prevTop;
      if (grew) state.jump = true;
    }
    state.forceBottom = false;
    if (el.jump) el.jump.hidden = !state.jump;
    var busy = state.sending || !!state.phase;
    el.send.disabled = busy;
    el.text.disabled = busy || (operator && !state.thread);
    if (el.stop) {
      el.stop.hidden = !(state.phase === 'thinking' || state.phase === 'typing');
      el.stop.textContent = state.phase === 'streaming' ? 'Skip' : 'Stop';
    }
    if (el.quick) el.quick.hidden = !!admin;
    if (el.hint) el.hint.hidden = !!admin;
  }

  function adminInboxHtml() {
    var list = state.threads || [];
    if (!list.length) return '<p style="font-size:11.5px;color:#94a3b8;padding:8px 4px">No support cases yet.</p>';
    return '<div class="apc-threads">' + list.map(function (t) {
      var fresh = Math.max(0, (t.user_msgs || 0) - sawCount(t.id));
      return '<button type="button" class="apc-thread" data-apc-thread="' + t.id + '">' +
        '<span class="apc-thread-top">' + avatarChip(t, 32) + '<span class="apc-thread-main">' +
        '<b>' + esc(t.case_name || 'Case') + (fresh ? ' <span style="display:inline-block;min-width:16px;padding:0 4px;border-radius:99px;background:#ef4444;color:#fff;font:700 9px/16px Inter,sans-serif;text-align:center">' + (fresh > 9 ? '9+' : fresh) + '</span>' : '') + '</b>' +
        '<span>' + esc(t.case_id) + ' · @' + esc(t.username || '—') + ' · ' + t.messages + ' msg · ' + esc(t.status) + '</span></span></span>' +
        '<div class="apc-last">' + esc((t.last_message || '').slice(0, 90)) + '</div></button>';
    }).join('') + '</div>';
  }

  /* ---------------------------------------------------------------- loading */

  function load() {
    if (!state.me) return Promise.resolve();
    var admin = state.me.role === 'admin';
    if (admin && state.tab === 'inbox') {
      return api('/api/admin/chat').then(function (d) {
        state.threads = d.threads || [];
        paintAdminAlerts();
        if (state.open) paint();
      }).catch(function () {});
    }
    var p = admin && state.tab === 'thread' && state.thread
      ? api('/api/admin/chat/thread?id=' + state.thread.id).then(function (d) {
          state.thread = d.thread || state.thread;
          return { messages: d.messages || [], typing: d.userTyping };
        })
      : api('/api/chat').then(function (d) {
          state.thread = d.openThread || null;
          return { messages: d.messages || [], typing: !!d.supportTyping };
        });
    var termsP = admin ? Promise.resolve(null) : api('/api/terms/mine').catch(function () { return { terms: [] }; });

    return Promise.all([p, termsP]).then(function (res) {
      var d = res[0];
      if (res[1]) state.terms = res[1].terms || [];
      var prev = state.messages.length;
      var locals = (state.messages || []).filter(function (m) { return m.local; });
      var incoming = d.messages || [];
      /* the streamed bubble is a local copy; once the stored message arrives the
         copy is dropped so the answer is never shown twice */
      if (locals.length) {
        locals = locals.filter(function (l) {
          return !incoming.some(function (m) { return (m.role === 'support' || m.role === 'admin') && m.body === l.body; });
        });
      }
      state.messages = incoming.concat(locals);
      state.typing = d.typing;
      var last = state.messages[state.messages.length - 1];
      if (last && last.kind === 'guide' && guideMeta(last)) {
        var lm = guideMeta(last);
        state.lastGuide = lm.complete ? null : lm;
      }
      if (!state.open && state.messages.length > prev && prev > 0) {
        state.unseen += state.messages.length - prev;
        paintCount();
      }
      if (state.open) paint();
      if (!admin) syncGuide();
    }).catch(function () {});
  }

  function openAdminThread(id) {
    var row = (state.threads || []).filter(function (t) { return String(t.id) === String(id); })[0];
    if (row) saw(id, row.user_msgs || 0);
    state.tab = 'thread';
    state.thread = { id: id };
    if (el.text) { el.text.value = ''; restoreDraft(); }
    store.set(TAB_KEY, 'thread');
    store.set(SESSION_THREAD, String(id));
    paint();
    load();
  }

  /* ------------------------------------------- BRAIN BOX — human-like typing */

  function wait(ms) {
    return new Promise(function (resolve) {
      state.phaseResolve = resolve;
      state.phaseTimer = setTimeout(function () {
        state.phaseResolve = null;
        resolve();
      }, ms);
    });
  }

  function stopTyping() {
    state.stopped = true;
    clearTimeout(state.phaseTimer);
    var release = state.phaseResolve;
    state.phaseResolve = null;
    if (release) release();
    if (state.phase === 'streaming') return;   // the stream finishes instantly
    state.phase = null;
    paint();
  }

  /* SSE pass-through: the Worker streams the model's tokens; anything that is
     not a general AI answer returns stream:false and the normal JSON route is
     used unchanged (guides, money flows, deterministic fallbacks). */
  function sseTurn(payload) {
    if (typeof fetch !== 'function' || !window.ReadableStream) return Promise.resolve({ fallback: true });
    return fetch('/api/chat/stream', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(payload),
    }).then(function (res) {
      var ct = (res.headers && res.headers.get('content-type')) || '';
      if (!res.ok || ct.indexOf('text/event-stream') < 0) return { fallback: true };
      if (!res.body || !res.body.getReader) return { fallback: true };
      var reader = res.body.getReader();
      var dec = new TextDecoder();
      var buf = '';
      var acc = '';
      var final = null;
      var failed = false;
      state.phase = 'streaming';
      state.stream = { text: '', shown: 0 };
      paint();
      function handle(line) {
        if (!line || line.indexOf('data:') !== 0) return;
        var data = line.slice(5).trim();
        if (!data) return;
        var j;
        try { j = JSON.parse(data); } catch (e) { return; }
        if (j.delta) {
          acc += j.delta;
          if (!state.stopped) { state.stream = { text: acc, shown: acc.length + 1 }; paint(); }
        } else if (j.done) {
          final = j;
        } else if (j.error) {
          failed = true;
        }
      }
      function pump() {
        return reader.read().then(function (r) {
          if (r.done) return null;
          buf += dec.decode(r.value, { stream: true });
          var idx;
          while ((idx = buf.indexOf('\n\n')) >= 0) {
            var chunk = buf.slice(0, idx);
            buf = buf.slice(idx + 2);
            chunk.split('\n').forEach(handle);
          }
          return pump();
        });
      }
      return pump().then(function () {
        state.stream = null;
        state.phase = null;
        if (failed || !final || !acc) { paint(); return { fallback: true }; }
        state.stopped = false;
        state.sending = false;
        state.messages = state.messages.concat([{
          id: 'stream-' + Date.now(), role: 'support', body: acc, kind: 'auto',
          created_at: new Date().toISOString(), local: true, replyId: final.replyId || null,
        }]);
        paint();
        setTimeout(function () { load(); }, 500);
        return { streamed: true };
      });
    }).catch(function () {
      state.stream = null;
      state.phase = null;
      return { fallback: true };
    });
  }

  /** 1. thinking → 2. typing dots → 3. the answer streams in word by word. */
  function investorTurn(text, payload) {
    var msg = String(text || '').toLowerCase();
    var difficult = /deposit|withdraw|scam|legit|balance|password|human|network|why|how|guarantee|double|refund|stuck|not show|delay/.test(msg)
      || String(text || '').length > 70;
    state.stopped = false;
    state.phase = 'thinking';
    state.thinkingLabel = difficult
      ? 'Checking your account and the terms…'
      : 'Reading your message…';
    paint();

    var thinkMs = difficult ? 1200 + Math.random() * 900 : 700 + Math.random() * 400;

    return wait(thinkMs)
      .then(function () {
        if (!state.stopped) {
          state.phase = 'typing';
          paint();
        }
        if (state.stopped) return null;
        return wait(650 + Math.random() * 550);
      })
      .then(function () {
        if (state.stopped) {
          state.sending = false;
          state.phase = null;
          paint();
          return null;
        }
        return sseTurn(payload).then(function (sr) {
          if (sr && sr.streamed) return null;
          return api('/api/chat/message', { method: 'POST', body: payload }).then(function (r) {
            if (r && r.guide) state.lastGuide = r.guide;
            var reply = r && r.reply ? String(r.reply) : '';
            if (!reply) { state.sending = false; state.phase = null; paint(); return load(); }
            /* a walkthrough message carries a screenshot and circled button: it is
               rendered by the guide renderer, not streamed as plain words */
            if (r.guide && r.guide.flow) { state.sending = false; state.phase = null; paint(); return load(); }
            return streamReply(reply, r.replyId);
          });
        });
      })
      .catch(function (err) {
        state.sending = false;
        state.phase = null;
        paint();
        throw err;
      });
  }

  function streamReply(reply, replyId) {
    state.phase = 'streaming';
    state.stream = { text: reply, shown: 0 };
    paint();
    return new Promise(function (resolve) {
      var parts = reply.split(/(\s+)/);      // words, keeping the spaces
      var i = 0;

      var finish = function () {
        clearTimeout(state.phaseTimer);
        state.stream = null;
        state.phase = null;
        state.stopped = false;
        state.sending = false;
        state.messages = state.messages.concat([{
          id: 'stream-' + Date.now(), role: 'support', body: reply, kind: 'auto',
          created_at: new Date().toISOString(), local: true, replyId: replyId || null,
        }]);
        paint();
        /* the poll then replaces the local copy with the stored message */
        setTimeout(function () { load(); }, 700);
        resolve();
      };

      var tick = function () {
        if (state.stopped) { state.stream.shown = reply.length; paint(); return finish(); }
        i += 1 + Math.floor(Math.random() * 2);
        state.stream.shown = parts.slice(0, i).join('').length;
        paint();
        if (i >= parts.length) return finish();
        state.phaseTimer = setTimeout(tick, 42 + Math.random() * 42);
      };
      tick();
    });
  }

  /* ----------------------------------------------------------------- sending */

  function send(file) {
    if (state.sending) return;
    var admin = state.me && state.me.role === 'admin' && state.tab === 'thread';
    var text = (el.text.value || '').trim();
    if (!file && !text) return;

    state.sending = true;
    el.send.disabled = true;

    var step = Promise.resolve({ page: path(), anchor: null, found: false });
    if (file) {
      /* measure before the async resize, while the page is still on screen */
      var target = state.lastGuide ? measureTarget(state.lastGuide) : { page: path(), anchor: null, found: false };
      step = readShot(file, 1200, 0.72).then(function (dataUrl) {
        if (!dataUrl) throw new Error('Could not read that image.');
        return { dataUrl: dataUrl, info: target };
      });
    }

    step.then(function (shot) {
      var attachment = shot && shot.dataUrl ? { data: shot.dataUrl, mime: 'image/jpeg', name: (file && file.name) || 'screenshot.jpg' } : null;
      var optimistic = {
        id: 'pending-' + Date.now(), role: admin ? 'admin' : 'user',
        body: text || '📎 Screenshot', created_at: new Date().toISOString(),
        kind: attachment ? 'image' : 'text', pending: true,
        meta: attachment && shot && shot.info ? { localUrl: shot.dataUrl, anchor: shot.info.anchor, label: state.lastGuide ? state.lastGuide.label : '' } : null,
      };
      state.messages = state.messages.concat([optimistic]);
      state.forceBottom = true;
      paint();

      var payload = admin
        ? { threadId: state.thread && state.thread.id, body: text, attachment: attachment }
        : { body: text, attachment: attachment, page: shot && shot.info ? shot.info.page : path(), anchor: shot && shot.info ? shot.info.anchor : null, found: !!(shot && shot.info && shot.info.found) };

      el.text.value = '';
      el.text.style.height = 'auto';
      store.set(draftKey(), '');

      if (admin) {
        return api('/api/admin/chat/reply', { method: 'POST', body: payload }).then(function (r) {
          state.sending = false;
          return load();
        });
      }
      return investorTurn(text, payload);
    }).catch(function (err) {
      state.sending = false;
      state.messages = state.messages.filter(function (m) { return String(m.id).indexOf('pending-') !== 0; });
      paint();
      var t = el.body.querySelector('[data-apc-err]');
      if (!t) {
        t = document.createElement('div');
        t.setAttribute('data-apc-err', '1');
        t.style.cssText = 'margin:6px 2px;padding:7px 9px;border-radius:9px;background:#fef2f2;color:#b91c1c;font-size:11px';
        el.body.appendChild(t);
      }
      t.textContent = err.message || 'Could not send that.';
      setTimeout(function () { if (t.parentNode) t.parentNode.removeChild(t); }, 6000);
      paint();
    });
  }

  /* ------------------------------------------------------------------- boot */

  function mount() {
    if (state.booted) return;
    /* Never ask for a visitor session on a page that belongs to an account or to
       signing in: a guest cookie would replace the investor's own session and
       throw them out of the app. Only marketing pages may start a visitor chat. */
    var AUTH_PATH = /^\/(login|signup|forgot|reset|verify-notice|verified|logout)/;
    var APP_PATH = /^\/(dashboard|deposit|withdraw|transfer|convert|invest|active-plans|history|settings|card|loan|upgrade|reversal|referrals|charge|wheel|stocks|chat|admin|internal)/;
    var publicVisitorPage = function () {
      var p = path();
      /* the page's own marker is the strongest signal: data-page="account" and
         data-page="login" are never a place to start a visitor session */
      var marker = (document.body && document.body.getAttribute('data-page')) || '';
      if (marker === 'account' || marker === 'login') return false;
      return !AUTH_PATH.test(p) && !APP_PATH.test(p);
    };
    /* a slow or failed /api/me must never be mistaken for “not signed in” */
    var me = function (tries) {
      return api('/api/me').catch(function () { return null; }).then(function (d) {
        if (d && d.user) return d.user;
        if (tries > 0) {
          return new Promise(function (resolve) { setTimeout(resolve, 700); })
            .then(function () { return me(tries - 1); });
        }
        return null;
      });
    };
    me(1).then(function (user) {
      if (user) return user;
      if (!publicVisitorPage()) return null;
      /* a visitor on a marketing page gets a lightweight guest session so Emran
         can greet them too — and only there */
      return api('/api/chat/guest', { method: 'POST', body: { visitor: true } })
        .then(function (g) { return g && g.user; }).catch(function () { return null; });
    }).then(function (user) {
      if (!user) return;
      state.me = user;
      state.booted = true;
      /* the full-page chat is its own screen; the dock lives on every other one.
         It still tracks the conversation there so the /chat composer can measure
         the control a guide step points at. */
      var ui = path() !== '/chat';
      injectStyles();
      if (ui) build();
      if (state.me.role === 'admin' && ui) {
        state.tab = store.get(TAB_KEY, 'inbox');
        const remembered = +store.get(SESSION_THREAD, '0');
        if (state.tab === 'thread' && remembered) state.thread = { id: remembered };
        else state.tab = 'inbox';
      }
      /* someone already talking gets the panel open on the next page, so the
         conversation is not lost by navigating the app */
      var wanted = store.get(MAX_OPEN, '0') === '1';
      if (ui && wanted) setOpen(true);
      if (ui) paint();
      load();
      if (ui) syncGuide();
      setInterval(function () {
        if (document.hidden) return;
        load();
      }, POLL_MS);
      document.addEventListener('visibilitychange', function () {
        if (!document.hidden) load();
      });
      /* assets/chat.js owns the choice between the Zoho chatbox and this pill */
      if (window.APSupportVisibility && window.APSupportVisibility.subscribe) {
        window.APSupportVisibility.subscribe(function (d) {
          if (!d) return;
          /* the Zoho switch wins the corner while it is ON; this pill is the
             permanent fallback when Zoho is OFF and support_visible is ON */
          launcherAllowed = d.mode === 'support' && d.visible;
          if (d.mode !== 'support' && state.open) setOpen(false);
          syncLauncher();
        });
      }
      window.APSupport.mounted = true;
    }).catch(function () {});
  }

  /* exposed to /chat and the admin console so every place a thread is drawn
     uses one message renderer (guides, screenshots, rings) */
  var errors = 0;
  window.APSupport = {
    mounted: false,
    open: function () { setOpen(true); },
    close: function () { setOpen(false); },
    openThread: function (id) { build(); state.tab = 'thread'; state.thread = { id: id }; setOpen(true); openAdminThread(id); },
    row: row,
    bubble: bubble,
    guideMeta: guideMeta,
    lastGuideMeta: function () { return state.lastGuide; },
    openLiveChat: openLiveChat,
    /* driven by assets/chat.js: is this pill allowed on screen right now? */
    setLauncherVisible: function (v) { launcherAllowed = !!v; syncLauncher(); },
    /* end the walkthrough from a page that has finished its job (for example an
       approved reversal, which no longer needs to be circled) */
    stop: function () { stopGuideLocal(); },
    milestone: function (key, data) {
      /* remember that the page itself reported this step, so the dock's own
         detector never sends the same milestone twice */
      state.lastMilestoneKey = String(key || '');
      state.lastMilestoneAt = Date.now();
      return api('/api/chat/guide/milestone', { method: 'POST', body: { key: key, data: data || {} } })
        .then(function (r) {
          if (r && r.blocked) {
            /* the value cannot work (for example more than the balance): the
               step stays put and the investor is told on the spot */
            if (r.message) guideWarn(r.message, true);
            else guideWarn('That value cannot be used here — check it and try again.');
            return r;
          }
          if (r && r.guide) { state.guide = r.guide; paintGuide(true); }
          else if (r && r.clear) { state.guide = null; clearGuideVisual(); }
          if (r && r.message) toast(r.message, 'ok');
          return r;
        })
        .catch(function () {});
    },
    mount: mount,
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount);
  else mount();
  window.addEventListener('error', function () { errors += 1; });
})();
