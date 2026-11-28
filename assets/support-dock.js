/* =========================================================================
   Assetpulse — floating support dock (v1)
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
  /* the dock lives outside app.js, so it carries its own toast — same look as
     the rest of the app, and every guide/chat action reports what happened */
  var toast = function (message, kind) {
    var text = String(message == null ? '' : message);
    if (!text) return;
    var stack = document.getElementById('toast-stack');
    if (!stack) {
      stack = document.createElement('div');
      stack.id = 'toast-stack';
      document.body.appendChild(stack);
    }
    var el = document.createElement('div');
    el.className = 'toast ' + (kind === 'err' ? 'err' : 'ok');
    el.textContent = text;
    stack.appendChild(el);
    setTimeout(function () {
      el.style.transition = 'all .28s';
      el.style.opacity = '0';
      el.style.transform = 'translateY(6px)';
      setTimeout(function () { el.remove(); }, 300);
    }, 4200);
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
    } else if (meta.action === 'reversal' && m.role !== 'user') {
      actions = '<div class="apc-actions"><a class="apc-mini" href="/reversal" data-apc-nav="/reversal" style="background:#1a6def;color:#fff;border-color:#1a6def">Request asset reversal</a></div>';
    } else if (meta.livechat === true && m.role !== 'user') {
      actions = '<div class="apc-actions"><button type="button" class="apc-mini" data-apc-livechat="1" style="background:#1a6def;color:#fff;border-color:#1a6def">Connect with live support</button></div>';
    } else if (m.kind === 'offer' && m.role === 'support') {
      actions = '<div class="apc-actions">'
        + '<button type="button" class="apc-mini" data-apc-offer="yes" style="background:#1a6def;color:#fff;border-color:#1a6def">Yes, connect me</button>'
        + '<button type="button" class="apc-mini" data-apc-offer="no">No, keep chatting here</button></div>';
    } else if (m.kind === 'livechat' && m.role === 'support') {
      actions = '<div class="apc-actions"><button type="button" class="apc-mini" data-apc-livechat="1" style="background:#1a6def;color:#fff;border-color:#1a6def">Open live chat</button></div>';
    } else if (meta.openPage && m.role !== 'user') {
      actions = '<div class="apc-actions">' +
        '<a class="apc-mini" href="' + esc(meta.openPage) + '" data-apc-nav="' + esc(meta.openPage) + '" style="background:#1a6def;color:#fff;border-color:#1a6def">' +
        esc(meta.openLabel || ('Open ' + meta.openPage)) + '</a>' +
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
    return '<div class="apc-bubble apc-' + (m.role || 'user') + '">' + head + stepChip + shot + body + actions + '</div>' +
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
      '.apc-cycle{outline:3px solid rgba(239,68,68,.95)!important;outline-offset:4px!important;border-radius:12px!important;animation:apcPulse 1.1s ease-in-out infinite;background:rgba(239,68,68,.05)!important}',
      '.apc-gbar .apc-gask{display:flex;flex-wrap:wrap;gap:5px;margin-top:8px}',
      '.apc-gbar .apc-gask button{background:rgba(255,255,255,.14);color:#fff}',
      '.apc-gbar .apc-gask button.primary{background:#1a6def}',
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
      '@media (max-width:520px){.apc-panel{right:6px;left:6px;bottom:6px;width:auto;height:min(78dvh,640px);border-radius:16px}.apc-launcher{right:10px;bottom:94px}}',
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
      '<div><b>Assetpulse support</b><small data-apc-sub>AI Assistant · A human will help if needed</small></div>' +
      '<div class="apc-hbtn"><button type="button" data-apc-min title="Minimise">–</button><button type="button" data-apc-hide title="Close">✕</button></div></div>' +
      '<div class="apc-tabs" data-apc-tabs hidden><button type="button" data-apc-tab="inbox" class="on">Case inbox</button><button type="button" data-apc-tab="chat">My chat</button></div>' +
      '<div class="apc-body" data-apc-body></div>' +
      '<div class="apc-quick" data-apc-quick>' +
      '<button type="button" data-apc-q="I need help with a deposit">Deposit Help</button>' +
      '<button type="button" data-apc-q="I need help with a withdrawal">Withdraw Help</button>' +
      '<button type="button" data-apc-q="I forgot my password">Forgot Password</button>' +
      '<button type="button" data-apc-q="What is my balance?">Check Balance</button>' +
      '<button type="button" data-apc-q="I want to talk to a human">Talk to Human</button>' +
      '</div>' +
      '<div class="apc-foot"><div class="apc-input">' +
      '<input type="file" accept="image/*" data-apc-file hidden />' +
      '<button type="button" class="apc-attach" data-apc-attach title="Send a screenshot">📎</button>' +
      '<textarea rows="1" data-apc-text placeholder="Ask anything, or send a screenshot…"></textarea>' +
      '<button type="button" class="apc-stop" data-apc-stop hidden>Stop</button>' +
      '<button type="button" class="apc-send" data-apc-send>Send</button>' +
      '</div><div class="apc-hint" data-apc-hint">Send a screenshot with 📎 and the worker circles the button to tap.</div></div>';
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

    launch.onclick = function () { setOpen(true); };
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
  var tawkProperty = '';

  function ensureTawk() {
    return new Promise(function (resolve) {
      if (window.Tawk_API && typeof window.Tawk_API.maximize === 'function') return resolve();
      var done = false;
      var fin = function () { if (!done) { done = true; setTimeout(resolve, 600); } };
      var s = document.createElement('script');
      s.async = true; s.charset = 'UTF-8'; s.src = '/tawk.js?v=3';
      s.onload = fin; s.onerror = fin;
      document.head.appendChild(s);
      setTimeout(fin, 3500);
    });
  }

  function openLiveChat(property) {
    liveChatWanted = true;
    if (property) tawkProperty = property;
    ensureTawk().then(function () {
      try {
        var T = window.Tawk_API;
        if (!T) { window.open('https://tawk.to/chat/' + (tawkProperty || ''), '_blank', 'noopener'); return; }
        if (typeof T.showWidget === 'function') T.showWidget();
        if (typeof T.maximize === 'function') T.maximize();
        setOpen(false);
      } catch (e) {}
    });
  }

  function answerOffer(accept) {
    api('/api/chat/offer', { method: 'POST', body: { accept: !!accept } })
      .then(function (r) {
        if (accept && r && r.property) { openLiveChat(r.property); }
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
    var q = ev.target.closest && ev.target.closest('[data-apc-q]');
    if (q) { quickSend(q.dataset.apcQ); return; }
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
    if (gstop) { askStopGuide(); return; }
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
    var gstop = ev.target.closest && ev.target.closest('[data-apc-gstop]');
    if (gstop) { askStopGuide(); return; }
    var gask = ev.target.closest && ev.target.closest('[data-apc-gask]');
    if (gask) {
      var what = gask.dataset.apcGask;
      if (what === 'continue') { paintGuide(); return; }
      if (what === 'end') { stopGuideLocal(); endChat(); return; }
      if (what === 'human') { stopGuideLocal(); openLiveChat(); return; }
      stopGuideLocal();
      return;
    }
    var spot = ev.target.closest && ev.target.closest('[data-apc-spot]');
    if (spot) { ev.preventDefault(); spotlight(spot.dataset.apcSpot); }
  });

  /* once the investor picks a method or coin the rotating ring stops and the
     real action's milestone drives the next step */
  document.addEventListener('click', function (ev) {
    if (!state.guide) return;
    if (ev.target.closest && (ev.target.closest('[data-method]') || ev.target.closest('[data-coin]'))) clearCycle();
  }, true);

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

  /* The worker's active step, shown on the real page: the control is ringed and
     a small bar carries the instruction. Tapping the ringed control moves the
     walkthrough on, so the investor never takes a screenshot or leaves the page
     to continue with support. */
  var guideAdvancing = false;
  var cycleTimer = null;
  var depositDone = false;

  function clearCycle() {
    if (cycleTimer) { clearInterval(cycleTimer); cycleTimer = null; }
    [].forEach.call(document.querySelectorAll('.apc-cycle'), function (el) { el.classList.remove('apc-cycle'); });
  }

  /* On the deposit page Emran points at every available choice in turn — each
     payment method, then each coin — so the investor can see the whole list
     before tapping one. The ring follows the step, and the milestone the app
     reports is what actually moves the walkthrough on. */
  function cycleSelectorFor(g) {
    if (guidePageOf(g) !== '/deposit') return null;
    var words = String((g.label || '') + ' ' + (g.instruction || '')).toLowerCase();
    if (/method|how you want|payment/.test(words)) return '[data-method]';
    if (/coin|crypto|usdt|btc/.test(words)) return '[data-coin]';
    if (!g.selector) return '[data-method]';
    return null;
  }

  function startCycling(g) {
    clearCycle();
    var sel = cycleSelectorFor(g);
    if (!sel) return;
    var i = 0;
    var tick = function () {
      var nodes = [].filter.call(document.querySelectorAll(sel), function (n) { return n.offsetParent !== null; });
      if (!nodes.length) return;
      nodes.forEach(function (n) { n.classList.remove('apc-cycle'); });
      var node = nodes[i % nodes.length];
      node.classList.add('apc-cycle');
      if (i === 0) { try { node.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (e) {} }
      i += 1;
    };
    tick();
    cycleTimer = setInterval(tick, 1800);
  }

  function clearGuideVisual() {
    clearCycle();
    document.querySelectorAll('.apc-target').forEach(function (el) { el.classList.remove('apc-target'); });
    var bar = document.getElementById('apc-gbar');
    if (bar) bar.remove();
  }

  function paintGuide() {
    clearGuideVisual();
    var g = state.guide;
    if (!g || !state.me || state.me.role === 'admin') return;
    var here = guidePageOf(g) === path();
    var bar = document.createElement('div');
    bar.id = 'apc-gbar';
    bar.className = 'apc-gbar';
    bar.innerHTML =
      '<span class="apc-gstep">Step ' + (g.step || 1) + ' of ' + (g.total || '?') + ' · ' + esc(g.flowTitle || 'Guide') + '</span>' +
      '<b>' + esc(g.label || 'Next step') + '</b>' +
      '<div>' + md(g.instruction || '') + '</div>' +
      '<div class="apc-grow">' +
      (g.milestone
        ? '<span class="apc-gwait"><i></i>Waiting for you to do this…</span>'
        : here
          ? '<button type="button" data-apc-gnext>Done — next step</button>'
          : '<button type="button" data-apc-gskip>Open ' + esc(g.openLabel ? g.openLabel.replace(/^Open (the )?/, '') : (guidePageOf(g) === '/deposit' ? 'Dashboard' : 'the page')) + '</button>') +
      '<button type="button" data-apc-gstop aria-label="Stop the walkthrough">Stop</button></div>';
    document.body.appendChild(bar);
    if (here) highlightGuideTarget(g);
    startCycling(g);
  }

  /* Stopping a deposit walkthrough must never leave the investor wondering.
     They are told the deposit is not complete yet and offered the two real
     ways out: a human, or ending the chat. */
  function askStopGuide() {
    var g = state.guide;
    if (!g) { stopGuideLocal(); return; }
    if (depositDone) { stopGuideLocal(); return; }
    var bar = document.getElementById('apc-gbar');
    if (!bar) { stopGuideLocal(); return; }
    clearCycle();
    bar.innerHTML =
      '<span class="apc-gstep">Step ' + (g.step || 1) + ' of ' + (g.total || '?') + ' · ' + esc(g.flowTitle || 'Guide') + '</span>' +
      '<b>Your deposit is not completed yet</b>' +
      '<div>If you stop now the deposit will stay unfinished. Do you still need assistance, or would you like to talk to a human support agent?</div>' +
      '<div class="apc-gask">' +
        '<button type="button" class="primary" data-apc-gask="continue">Keep going</button>' +
        '<button type="button" data-apc-gask="human">Talk to a human</button>' +
        '<button type="button" data-apc-gask="end">End chat</button>' +
      '</div>';
  }

  function highlightGuideTarget(g) {
    if (!g || !g.selector) return;
    var tries = 0;
    (function find() {
      var hit = firstVisible(g.selector);
      if (!hit) { if (tries++ < 24) setTimeout(find, 250); return; }
      try { hit.el.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (e) {}
      hit.el.classList.add('apc-target');
    })();
  }

  function guidePageOf(g) { return String((g && g.page) || '').split('?')[0]; }

  document.addEventListener('click', function (ev) {
    var g = state.guide;
    if (!g || !g.selector || !state.me || state.me.role === 'admin') return;
    /* steps that wait for a real action advance from that action's milestone,
       never from a click on the ringed control */
    if (g.milestone) return;
    if (guidePageOf(g) !== path()) return;
    var t = ev.target && ev.target.closest ? ev.target.closest(g.selector) : null;
    if (!t) return;
    if (guideAdvancing) return;
    guideAdvancing = true;
    setTimeout(function () { advanceGuide(); }, 650);
  }, true);

  function advanceGuide() {
    var page = path();
    api('/api/chat/guide/advance', { method: 'POST', body: { page: page } }).then(function (r) {
      guideAdvancing = false;
      if (!r || !r.guide) { state.guide = null; clearGuideVisual(); return; }
      state.guide = r.guide;
      paintGuide();
      load();
      if (r.body) toast('Step ' + (state.guide.step || '') + ' — ' + (state.guide.label || 'next'), 'ok');
    }).catch(function () { guideAdvancing = false; });
  }

  function goNextGuide() { if (!guideAdvancing) { guideAdvancing = true; advanceGuide(); } }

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
    }).catch(function () {});
  }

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
    el.launcher.style.display = open ? 'none' : 'flex';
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
    var admin = state.me && state.me.role === 'admin';
    el.tabs.hidden = !admin;
    if (admin) {
      Array.prototype.forEach.call(el.tabs.querySelectorAll('button'), function (b) {
        b.className = b.dataset.apcTab === state.tab ? 'on' : '';
      });
    }
    el.sub.textContent = admin
      ? (state.thread ? 'Case ' + (state.thread.case_id || '') : 'Operator inbox')
      : 'Emran · Support assistant';

    if (admin && state.tab === 'inbox') {
      el.body.innerHTML = adminInboxHtml();
      el.send.disabled = true;
      el.text.disabled = true;
      return;
    }

    var head = '';
    if (admin && state.tab === 'thread') {
      head = '<div style="display:flex;align-items:center;gap:8px;margin-bottom:8px"><button type="button" class="apc-mini" data-apc-back>← Inbox</button>' +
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
        + '<div class="apc-typing-label">Support assistant is typing now — please wait a moment</div></div>';
    }
    var follow = (!admin && !state.phase && !state.sending && rows && !live)
      ? '<div class="apc-follow"><button type="button" class="apc-mini" data-apc-q="Check my withdrawal status">Check withdrawal status</button>' +
        '<button type="button" class="apc-mini" data-apc-q="I want to talk to a human">Talk to a human</button></div>'
      : '';
    /* Follow the conversation only while the reader is already at the bottom:
       scrolling up in the dock is never interrupted by a new message. */
    var nearBottom = el.body.scrollHeight - el.body.scrollTop - el.body.clientHeight < 56;
    var firstPaint = !el.body.dataset.painted;
    el.body.innerHTML = head + (rows || '<p style="font-size:11.5px;color:#94a3b8;padding:8px 4px">Send a message and the support worker will answer here — with screenshots and circled buttons when you need them.</p>') + live + follow;
    if (state.forceBottom || firstPaint || nearBottom) el.body.scrollTop = el.body.scrollHeight;
    state.forceBottom = false;
    el.body.dataset.painted = '1';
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
        '<b>' + esc(t.case_name || 'Case') + (fresh ? ' <span style="display:inline-block;min-width:16px;padding:0 4px;border-radius:99px;background:#ef4444;color:#fff;font:700 9px/16px Inter,sans-serif;text-align:center">' + (fresh > 9 ? '9+' : fresh) + '</span>' : '') + '</b>' +
        '<span>' + esc(t.case_id) + ' · @' + esc(t.username || '—') + ' · ' + t.messages + ' msg · ' + esc(t.status) + '</span>' +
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

    return p.then(function (d) {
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

    var request = api('/api/chat/message', { method: 'POST', body: payload });
    var thinkMs = difficult ? 1500 + Math.random() * 1200 : 800 + Math.random() * 500;

    return wait(thinkMs)
      .then(function () {
        if (!state.stopped) {
          state.phase = 'typing';
          paint();
        }
        if (state.stopped) return null;
        return wait(1400 + Math.random() * 1000);
      })
      .then(function () { return request; })
      .then(function (r) {
        if (r && r.guide) state.lastGuide = r.guide;
        var reply = r && r.reply ? String(r.reply) : '';
        if (!reply) { state.sending = false; state.phase = null; paint(); return load(); }
        /* a walkthrough message carries a screenshot and circled button: it is
           rendered by the guide renderer, not streamed as plain words */
        if (r.guide && r.guide.flow) { state.sending = false; state.phase = null; paint(); return load(); }
        return streamReply(reply, r.replyId);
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
    state.forceBottom = true;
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

  function hideTawk() {
    var tries = 0;
    var t = setInterval(function () {
      tries += 1;
      if (liveChatWanted) { clearInterval(t); return; }
      try {
        if (window.Tawk_API && typeof window.Tawk_API.hideWidget === 'function') {
          window.Tawk_API.hideWidget();
          clearInterval(t);
        }
        if (window.Tawk_API && typeof window.Tawk_API.maximize === 'function') {
          window.Tawk_API.hideWidget();
          clearInterval(t);
        }
      } catch (e) {}
      if (tries > 60) clearInterval(t);
    }, 500);
  }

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
      window.APSupport.mounted = true;
      if (ui) hideTawk();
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
    /* end the walkthrough from a page that has finished its job (for example an
       approved reversal, which no longer needs to be circled) */
    stop: function () { stopGuideLocal(); },
    milestone: function (key, data) {
      if (key === 'deposit:submit') depositDone = true;
      return api('/api/chat/guide/milestone', { method: 'POST', body: { key: key, data: data || {} } })
        .then(function (r) {
          if (r && r.guide) { state.guide = r.guide; paintGuide(); }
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
