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
 *   1. the Zoho SalesIQ chat widget  (#zsiq_float launcher)
 *   2. the assetpulse Support dock pill (assets/support-dock.js)
 *
 * Which one is shown:
 *
 *   • live chat ON  AND an operator online .... Zoho
 *   • otherwise ............................. Support dock
 *
 * "live chat ON" is the `livechat_visible` setting from Admin → Settings →
 * Zoho chatbox. Zoho only takes the corner when the switch is ON *and* an
 * operator is live in the app; switching it off, or the operator leaving,
 * puts the Support worker button back within a minute or so.
 *
 * WHEN IT IS SHOWN
 * ----------------
 * The chosen button is not permanently on screen: it appears once every five
 * minutes, stays for SHOW_MS, then hides again. Once the visitor opens the
 * chat (or presses any live-chat button in the app) it stays visible for the
 * rest of the visit.
 *
 * The Zoho SalesIQ snippet itself is installed on every page; this controller
 * never loads a widget, it only drives Zoho's documented JavaScript API:
 *
 *   $zoho.salesiq.floatbutton.position("bottomright")
 *   $zoho.salesiq.floatbutton.visible("show" | "hide")
 *   $zoho.salesiq.floatwindow.visible("show" | "hide")   // the chat window
 *
 * Zoho documents `.floatwindow.open(callback)` as an EVENT handler (fired
 * after a visitor opens the chat), not as an opener, so the opener here is
 * `.floatwindow.visible("show")` with a click on #zsiq_float as the fallback.
 */
(function () {
  if (window.__apChatBooted) return;
  window.__apChatBooted = true;

  /* ---- the five-minute appearance cycle -------------------------------- */
  var CYCLE_MS = 5 * 60 * 1000;   // the button comes back once every 5 minutes
  var SHOW_MS = 30 * 1000;        // ...and stays on screen this long
  var STATE_MS = 60 * 1000;       // how often availability is re-checked
  var STATE_IDLE_MS = 90 * 1000;  // ...and for signed-out visitors

  var state = {
    mode: 'zoho',       // 'zoho' | 'support'
    liveOn: false,      // Admin → Settings → Zoho chatbox (livechat_visible)
    adminOnline: false, // an operator is present in the app right now
    selfAdmin: false,   // the person looking at THIS page is an operator
    role: 'user',
    visible: false,     // inside the current 5-minute window
    opened: false,      // the visitor opened a chat: keep the button up
    pendingOpen: false, // an in-app button asked to open before Zoho was ready
    ready: false,
  };

  /* ------------------------------------------------------------ the bus */
  /* support-dock.js subscribes here so the two widgets never disagree. */
  var subs = [];
  function current() {
    var show = state.visible || state.opened;
    return {
      mode: state.mode,
      visible: show,
      admin: state.role === 'admin',
      reason: !state.liveOn ? 'off' : state.adminOnline ? 'online' : 'offline',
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

  function markOpened() {
    state.opened = true;
    applyZoho();
    emit();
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

  /* Zoho fires these when the visitor opens/minimises the chat; use the
     documented floatwindow.open() event handler to keep the control up. */
  function bindZoho(S) {
    if (S.__apBound) return;
    S.__apBound = true;
    try {
      S.floatwindow.open(function () { markOpened(); });
    } catch (e) {}
    try {
      S.floatbutton.click(function () { markOpened(); });
    } catch (e) {}
  }

  function applyZoho() {
    var S = zohoApi();
    var html = document.documentElement;
    var show = (state.mode === 'zoho' && (state.visible || state.opened)) || state.opened;
    if (!S) {
      /* the launcher is held hidden until the decision above is known and the
         API is usable, so it never flashes in the Support pill's window */
      html.classList.add('ap-siq-hold');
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
    markOpened();
    var S = zohoApi();
    if (S) return openZohoChat(S);
    /* Zoho is still booting: open as soon as its API appears */
    state.pendingOpen = true;
    return true;
  };

  /* ------------------------------------------------------ availability */
  function decide() {
    /* Zoho needs the admin switch ON and an operator online. An operator with
       any page of the app open IS online by definition — that self-
       confirmation is what stops the Support pill replacing Zoho on the
       operator's own screen while /api/me and /api/public-settings are still
       a heartbeat apart. */
    if (state.liveOn && (state.adminOnline || state.selfAdmin)) return 'zoho';
    return 'support';
  }

  function apply() {
    var next = decide();
    if (next !== state.mode) state.mode = next;
    applyZoho();
    emit();
  }

  /* One unauthenticated call gives both answers: the admin's on/off switch and
     whether an operator is live in the app right now. Because it needs no
     session it also works for a visitor who is not signed in. */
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
        if (typeof d.livechat_visible === 'boolean') state.liveOn = d.livechat_visible;
        /* a signed-in operator is online because this page is open: never let
           a stale presence row hide Zoho from them */
        if (d.support && typeof d.support.online === 'boolean') state.adminOnline = d.support.online || state.selfAdmin;
        state.ready = true;
        return true;
      })
      .catch(function () { return false; });
  }

  /* The operator's own browser keeps their presence alive: /api/me stamps the
     support_presence row, so an admin with any page of the app open counts as
     online and Zoho owns the corner for everybody. */
  function readRole() {
    return fetch('/api/me', {
      headers: { accept: 'application/json' },
      credentials: 'same-origin',
    })
      .then(function (r) { return r.json(); })
      .then(function (d) {
        if (d && d.user && d.user.role) {
          state.role = d.user.role;
          if (String(d.user.role).toLowerCase() === 'admin') {
            state.selfAdmin = true;
            state.adminOnline = true;
          }
        }
      })
      .catch(function () {});
  }

  var retryTimer = null;

  var lagRetries = 0;

  function refresh() {
    var beat = state.role === 'admin' ? readRole() : Promise.resolve();
    return beat
      .then(function () { return readSettings(); })
      .then(function (ok) {
        apply();
        clearTimeout(retryTimer);
        /* a failed read is retried shortly instead of leaving the app on the
           wrong button for a whole minute */
        if (ok === false) {
          retryTimer = setTimeout(function () {
            if (!document.hidden) refresh();
          }, 8000);
          return;
        }
        /* the settings are known now: start the five-minute appearance cycle
           with the correct button, never the fallback one */
        startCycle();
        /* the operator's own heartbeat and the presence read can land a beat
           apart; look again so the switch flips without a page waiting a full
           minute */
        if (state.role === 'admin' && state.liveOn && !state.adminOnline && lagRetries < 3) {
          lagRetries += 1;
          retryTimer = setTimeout(function () {
            if (!document.hidden) refresh();
          }, 2500);
        }
      })
      .catch(function () {});
  }

  /* -------------------------------------------------------- the 5-min cycle */
  var hideTimer = null;

  function showNow() {
    state.visible = true;
    applyZoho();
    emit();
    clearTimeout(hideTimer);
    hideTimer = setTimeout(function () {
      /* an opened chat never hides — it stays until the visit ends */
      if (state.opened) return;
      state.visible = false;
      applyZoho();
      emit();
    }, SHOW_MS);
  }

  var cycleStarted = false;
  function startCycle() {
    if (cycleStarted) return;
    cycleStarted = true;
    showNow();
    setInterval(function () {
      if (document.hidden) return;
      showNow();
    }, CYCLE_MS);
  }

  /* SalesIQ renders light DOM, so a single stylesheet is enough: pin the
     launcher to the bottom-right and keep it hidden until the visibility
     decision is known or while the Support pill owns the corner. */
  function injectStyle() {
    if (document.getElementById('ap-siq-style')) return;
    var st = document.createElement('style');
    st.id = 'ap-siq-style';
    st.textContent =
      '#zsiq_float{right:18px!important;left:auto!important}' +
      'html.ap-siq-hold #zsiq_float,html.ap-siq-off #zsiq_float{display:none!important}';
    (document.head || document.documentElement).appendChild(st);
  }

  /* role first, so an operator never briefly sees the Zoho launcher before
     the Support pill takes over (or the other way round) */
  injectStyle();
  document.documentElement.classList.add('ap-siq-hold');

  readRole().then(function () {
    state.mode = decide();
    apply();
    return refresh();
  });

  /* keep the choice current: an operator going offline (or the admin flipping
     the switch) moves the app to the other button within a minute or so */
  setInterval(function () {
    if (document.hidden) return;
    refresh();
  }, STATE_MS);

  /* An operator keeps their presence alive while the tab is open, even when it
     is in the background: "online" means an operator is in the app, not only
     that the tab is the one in front. Closing the tab stops the heartbeat and
     the presence row expires, so visitors fall back to the Support button. */
  setInterval(function () {
    if (!state.selfAdmin) return;
    readRole();
  }, 45 * 1000);
  /* visitors who are not operators do not need a heartbeat, so their check is
     a little lighter */
  setInterval(function () {
    if (document.hidden || state.role === 'admin') return;
    refresh();
  }, STATE_IDLE_MS);
  document.addEventListener('visibilitychange', function () {
    if (!document.hidden) refresh();
  });

  /* the admin panel calls this after flipping the Zoho switch, so the app
     changes button the moment the switch is saved */
  window.APSupportRefresh = refresh;

  /* Zoho mounts a moment after the page load; keep applying the decision until
     its API is available, then leave it to the intervals below. */
  var tries = 0;
  var boot = setInterval(function () {
    tries += 1;
    applyZoho();
    if ((zohoApi() && tries > 2) || tries > 100) clearInterval(boot);
  }, 300);

  /* Re-assert the decision so a hidden launcher can never pop back into the
     corner while the Support pill owns it, and keep the position pinned. */
  setInterval(function () {
    if (document.hidden) return;
    applyZoho();
  }, 4000);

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

  /* if public-settings is unreachable, still give the visitor a button rather
     than leaving the corner empty */
  setTimeout(function () { startCycle(); }, 5000);
})();
