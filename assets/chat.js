/**
 * Assetpulse — support widget controller (Zoho SalesIQ + Support dock).
 *
 * Loaded by every page of the app (public pages, the investor account and the
 * admin console).
 *
 * WHAT THIS FILE DECIDES
 * ----------------------
 * Two floating support controls exist in the app and only ONE of them is ever
 * shown at a time, in the same place (bottom-right):
 *
 *   1. the Zoho SalesIQ chat widget  (#zsiq_float)
 *   2. the assetpulse Support dock pill (assets/support-dock.js)
 *
 * Both are independent, permanent admin switches (Admin → Settings):
 *
 *   livechat_visible = ON  .... Zoho is shown on every page, permanently
 *   livechat_visible = OFF, support_visible = ON  .... Support pill, permanently
 *   both OFF ................. no floating support control at all
 *   both ON ................. Zoho wins the corner (precedence documented in
 *                             the admin help text); the Support pill hides
 *
 * There is no 5-minute appearance cycle and no operator-online gate: each
 * switch is a direct "always show this control" instruction.
 *
 * Zoho SalesIQ itself is installed by the page's own snippet. This controller
 * only drives its documented JavaScript API:
 *
 *   $zoho.salesiq.tracking.on()                    // record visitor activity
 *   $zoho.salesiq.visitor.name/email/id(...)       // identify signed-in users
 *   $zoho.salesiq.floatbutton.position("bottomright")
 *   $zoho.salesiq.floatbutton.visible("show" | "hide")
 *   $zoho.salesiq.floatwindow.visible("show")      // open the chat window
 *
 * Zoho documents `.floatwindow.open(callback)` as an EVENT handler (fired
 * after a visitor opens the chat), not as an opener, so the opener here is
 * `.floatwindow.visible("show")` with a click on #zsiq_float as the fallback.
 */
(function () {
  if (window.__apChatBooted) return;
  window.__apChatBooted = true;

  var STATE_MS = 60 * 1000;       // how often the admin switches are re-read

  var state = {
    mode: 'none',       // 'zoho' | 'support' | 'none' (until the switches are read)
    zohoOn: false,      // Admin → Settings → Zoho chatbox (livechat_visible)
    supportOn: true,    // Admin → Settings → Support worker (support_visible)
    selfAdmin: false,   // the person looking at THIS page is an operator
    role: 'user',
    pendingOpen: false, // an in-app button asked to open before Zoho was ready
    ready: false,
  };

  /* ------------------------------------------------------------ the bus */
  /* support-dock.js subscribes here so the two widgets never disagree. */
  var subs = [];
  function current() {
    return {
      mode: state.mode,
      visible: state.mode !== 'none',
      admin: state.role === 'admin',
      reason: state.zohoOn ? 'zoho-on' : state.supportOn ? 'support-on' : 'all-off',
    };
  }
  function emit() {
    var d = current();
    subs.forEach(function (fn) { try { fn(d); } catch (e) {} });
  }
  window.APSupportVisibility = {
    subscribe: function (fn) {
      subs.push(fn);
      try { fn(current()); } catch (e) {}
      return function () { var i = subs.indexOf(fn); if (i > -1) subs.splice(i, 1); };
    },
    state: function () { return current(); },
  };

  /* --------------------------------------------------- Zoho plumbing */
  /* The widget is created by the page's own snippet. Everything below waits
     for its API object instead of assuming it is there at parse time. */
  function zohoApi() {
    var Z = window.$zoho;
    var S = Z && Z.salesiq;
    return (S && S.floatbutton && typeof S.floatbutton.visible === 'function') ? S : null;
  }

  /* Zoho needs an explicit tracking opt-in in several account/privacy
     configurations; without it the portal shows no visitor records even
     though the widget boots. Enabling it here makes every page load and
     navigation visible in SalesIQ → Visitors. */
  function startTracking(S) {
    if (S.__apTracking) return;
    S.__apTracking = true;
    try { S.tracking.on(); } catch (e) {}
  }

  /* Signed-in visitors get a name/email/ID in SalesIQ instead of an anonymous
     visitor, so their visits and chats are stored under one record. */
  function identifyVisitor(S) {
    if (S.__apIdentified) return;
    S.__apIdentified = true;
    fetch('/api/me', { headers: { accept: 'application/json' }, credentials: 'same-origin' })
      .then(function (r) { return r.json(); })
      .then(function (d) {
        var u = d && d.user;
        if (!u) return;
        var name = String(u.name || u.full_name || u.username || u.email || '').trim();
        try { if (name && S.visitor.name) S.visitor.name(name); } catch (e) {}
        try { if (u.email && S.visitor.email) S.visitor.email(String(u.email)); } catch (e) {}
        try { if (u.phone && S.visitor.contactnumber) S.visitor.contactnumber(String(u.phone)); } catch (e) {}
        var id = u.id != null ? u.id : (u.username || u.email || '');
        try { if (id !== '' && S.visitor.id) S.visitor.id(String(id)); } catch (e) {}
      })
      .catch(function () {});
  }

  function openZohoChat(S) {
    try {
      /* documented way to display the chat (float) window */
      S.floatwindow.visible('show');
      return true;
    } catch (e) {}
    /* last resort: the widget's own launcher */
    var btn = document.getElementById('zsiq_float');
    if (btn) {
      try { btn.click(); return true; } catch (e) {}
    }
    return false;
  }

  function bindZoho(S) {
    if (S.__apBound) return;
    S.__apBound = true;
    startTracking(S);
    identifyVisitor(S);
    try {
      S.floatwindow.open(function () {});
    } catch (e) {}
  }

  function floatingSupportSuppressed() {
    try {
      var p = location.pathname.replace(/\/+$/, '');
      if (p === '/deposit' || p === '/buy-crypto' || p === '/deposit.html' || p === '/buy-crypto.html') return true;
      if (window.__apInternalBrowserOpen === true) return true;
      if (document.documentElement.classList.contains('ap-ib-open')) return true;
    } catch (e) {}
    return false;
  }

  function applyZoho() {
    var S = zohoApi();
    var html = document.documentElement;
    var suppressed = floatingSupportSuppressed();
    if (suppressed) html.classList.add('ap-hide-floating-support');
    else html.classList.remove('ap-hide-floating-support');
    var show = state.mode === 'zoho' && !suppressed;
    if (!S) {
      /* no API yet: keep the launcher out of the way until the switch is known */
      html.classList.add(show ? 'ap-siq-hold' : 'ap-siq-off');
      return;
    }
    html.classList.remove('ap-siq-hold');
    bindZoho(S);
    /* the launcher always shares the Support pill's bottom-right corner */
    try { S.floatbutton.position('bottomright'); } catch (e) {}
    try { S.floatbutton.visible(show ? 'show' : 'hide'); } catch (e) {}
    if (show) html.classList.remove('ap-siq-off');
    else html.classList.add('ap-siq-off');
    if (state.pendingOpen) {
      state.pendingOpen = false;
      openZohoChat(S);
    }
  }

  /* ------------------------------------------------ public API */
  window.openSupportChat = function openSupportChat() {
    if (state.zohoOn) {
      var S = zohoApi();
      if (S) return openZohoChat(S);
      /* Zoho is still booting: open as soon as its API appears */
      state.pendingOpen = true;
      return true;
    }
    /* Zoho is off: an in-app live-chat button still reaches a human through
       the Support worker panel when that switch is on. */
    if (state.supportOn && window.APSupport && typeof window.APSupport.open === 'function') {
      try { window.APSupport.open(); return true; } catch (e) {}
    }
    return false;
  };

  /* ------------------------------------------------------ the switches */
  /* Zoho wins when both switches are ON. */
  function decide() {
    if (state.zohoOn) return 'zoho';
    if (state.supportOn) return 'support';
    return 'none';
  }

  function apply() {
    var next = decide();
    if (next !== state.mode) state.mode = next;
    applyZoho();
    emit();
  }

  /* Both switches arrive unauthenticated so signed-out visitors see the same
     corner the admin chose. support_visible defaults ON when the key has never
     been written. */
  function readSettings() {
    return fetch('/api/public-settings', {
      headers: { accept: 'application/json' },
      credentials: 'same-origin',
    })
      .then(function (r) {
        if (!r.ok) throw new Error('settings ' + r.status);
        return r.json();
      })
      .then(function (d) {
        if (!d || typeof d !== 'object') return false;
        if (typeof d.livechat_visible === 'boolean') state.zohoOn = d.livechat_visible;
        if (typeof d.support_visible === 'boolean') state.supportOn = d.support_visible;
        state.ready = true;
        return true;
      })
      .catch(function () { return false; });
  }

  /* Read the signed-in user (for Zoho identification and the 45s presence
     heartbeat the operator tools use). It no longer gates the widget. */
  function readRole() {
    return fetch('/api/me', {
      headers: { accept: 'application/json' },
      credentials: 'same-origin',
    })
      .then(function (r) { return r.json(); })
      .then(function (d) {
        if (d && d.user && d.user.role) {
          state.role = d.user.role;
          if (String(d.user.role).toLowerCase() === 'admin') state.selfAdmin = true;
        }
      })
      .catch(function () {});
  }

  var retryTimer = null;

  function refresh() {
    var beat = state.role === 'admin' ? readRole() : Promise.resolve();
    return beat
      .then(function () { return readSettings(); })
      .then(function (ok) {
        apply();
        clearTimeout(retryTimer);
        /* a failed read is retried shortly instead of leaving the app on the
           wrong control */
        if (ok === false) {
          retryTimer = setTimeout(function () {
            if (!document.hidden) refresh();
          }, 8000);
        }
      })
      .catch(function () {});
  }

  injectStyle();
  document.documentElement.classList.add('ap-siq-hold');

  readRole().then(function () {
    state.mode = decide();
    apply();
    return refresh();
  });

  /* keep the corner in step with the admin switches; the public-settings read
     is cheap and cached by the edge */
  setInterval(function () {
    if (document.hidden) return;
    refresh();
  }, STATE_MS);
  document.addEventListener('visibilitychange', function () {
    if (!document.hidden) refresh();
  });

  /* the admin panel calls this after flipping either switch, so the corner
     changes the moment the switch is saved */
  window.APSupportRefresh = refresh;
  document.addEventListener('ap:internal-browser', function () { applyZoho(); emit(); });
  window.addEventListener('popstate', function () { applyZoho(); });
  window.addEventListener('hashchange', function () { applyZoho(); });

  /* Zoho mounts a moment after the page load; keep applying the decision until
     its API is available. */
  var tries = 0;
  var boot = setInterval(function () {
    tries += 1;
    applyZoho();
    if ((zohoApi() && tries > 2) || tries > 100) clearInterval(boot);
  }, 300);

  /* Re-assert the decision so a hidden launcher can never pop back when the
     admin has Zoho OFF, and keep the position pinned. */
  setInterval(function () {
    if (document.hidden) return;
    applyZoho();
  }, 4000);

  /* never leave the widget hidden forever if its API never appears */
  setTimeout(function () { document.documentElement.classList.remove('ap-siq-hold'); }, 6000);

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

  /* one stylesheet: pin the launcher bottom-right, and hide it while the admin
     switch is OFF or the Support pill owns the corner */
  function injectStyle() {
    if (document.getElementById('ap-siq-style')) return;
    var st = document.createElement('style');
    st.id = 'ap-siq-style';
    st.textContent =
      '#zsiq_float{right:18px!important;left:auto!important}' +
      'html.ap-siq-hold #zsiq_float,html.ap-siq-off #zsiq_float,html.ap-ib-open #zsiq_float,html.ap-hide-floating-support #zsiq_float{display:none!important}';
    (document.head || document.documentElement).appendChild(st);
  }
})();
