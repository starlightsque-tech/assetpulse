/**
 * Assetpulse — support widget controller (Chattiv chatbox + Support dock).
 *
 * Loaded by every page of the app (public pages, the investor account and the
 * admin console).
 *
 * WHAT THIS FILE DECIDES
 * ----------------------
 * Two floating support controls exist in the app and only ONE of them is ever
 * shown at a time, in the same place (bottom-right):
 *
 *   1. the Chattiv live-chat widget  (#chattiv-widget)
 *   2. the assetpulse Support dock pill (assets/support-dock.js)
 *
 * Which one is shown:
 *
 *   • live chat ON  AND an operator online .... Chattiv
 *   • otherwise ............................. Support dock
 *
 * "live chat ON" is the `livechat_visible` setting from Admin → Settings →
 * Chattiv chatbox. Chattiv only takes the corner when the switch is ON *and*
 * an operator is live in the app; switching it off, or the operator leaving,
 * puts the Support worker button back within a minute or so.
 *
 * WHEN IT IS SHOWN
 * ----------------
 * The chosen button is not permanently on screen: it appears once every five
 * minutes, stays for SHOW_MS, then hides again. Once the visitor opens the
 * chat (or presses any live-chat button in the app) it stays visible for the
 * rest of the visit.
 *
 * The Chattiv snippet itself is installed on every page
 * (https://app.chattiv.com/widget.js, data-site 7moq6thmhsp1cq8wylxf). This
 * controller only drives its visibility and its public API — it never loads a
 * second copy of the widget.
 *
 * Every support control in the app ([data-livechat], [data-support-chat],
 * [data-livechat-drawer], [data-open-chat], the support dock's "Connect with
 * live chat" buttons, and window.openSupportChat()) opens the Chattiv chat via
 * its verified public API: window.Chattiv.open().
 */
(function () {
  if (window.__apChatBooted) return;
  window.__apChatBooted = true;

  var SITE_ID = '7moq6thmhsp1cq8wylxf';
  var WIDGET_SRC = 'https://app.chattiv.com/widget.js';

  /* ---- the five-minute appearance cycle -------------------------------- */
  var CYCLE_MS = 5 * 60 * 1000;   // the button comes back once every 5 minutes
  var SHOW_MS = 30 * 1000;        // ...and stays on screen this long
  var STATE_MS = 60 * 1000;       // how often availability is re-checked
  var STATE_IDLE_MS = 90 * 1000;  // ...and for signed-out visitors

  var state = {
    mode: 'chattiv',    // 'chattiv' | 'support'
    liveOn: false,      // Admin → Settings → Chattiv chatbox (livechat_visible)
    adminOnline: false, // an operator is present in the app right now
    selfAdmin: false,   // the person looking at THIS page is an operator
    role: 'user',
    visible: false,     // inside the current 5-minute window
    opened: false,      // the visitor opened a chat: keep the button up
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

  /* --------------------------------------------------- Chattiv plumbing */
  /* The snippet is in the page itself; this is only a guarded fallback for a
     page where it was missed. Chattiv's loader has its own __chattivLoaded
     guard, and we check for the existing element first, so no page can end up
     with two widget instances. */
  function ensureWidget() {
    if (window.__chattivLoaded) return;
    if (document.querySelector('script[data-site][src*="widget.js"]')) return;
    var s = document.createElement('script');
    s.async = true;
    s.src = WIDGET_SRC;
    s.setAttribute('data-site', SITE_ID);
    (document.head || document.documentElement).appendChild(s);
  }

  /* The widget mounts a <div id="chattiv-widget"> host with an OPEN shadow
     root. That is where the launcher and the panel live, so the launcher is
     hidden/shown through a style element inside that shadow root (external CSS
     cannot reach it). */
  function widgetHost() {
    return document.getElementById('chattiv-widget');
  }

  function shadow() {
    var host = widgetHost();
    return host && host.shadowRoot ? host.shadowRoot : null;
  }

  function applyChattivStyle() {
    var root = shadow();
    if (!root) return;
    /* the host is held hidden until the shadow style below is in place, so the
       launcher never flashes on a page where the Support pill owns the corner */
    var hold = document.getElementById('ap-chattiv-hold');
    if (hold && hold.parentNode) hold.parentNode.removeChild(hold);
    var host = widgetHost();
    if (host && host.style.display === 'none') host.style.display = '';
    var show = (state.mode === 'chattiv' && (state.visible || state.opened)) || state.opened;
    var css =
      /* Chattiv's own config decides left/right; the app always uses the
         bottom-right corner, so the position is forced here. */
      '.root{left:auto!important;right:18px!important}' +
      '.root.left{left:auto!important;right:18px!important}' +
      (show ? '' : '.launch{display:none!important}') +
      '@media (max-width:480px){.root.open{left:0!important;right:0!important}}';
    var el = root.getElementById ? root.getElementById('ap-chattiv-style') : null;
    if (!el) {
      el = document.createElement('style');
      el.id = 'ap-chattiv-style';
      root.appendChild(el);
    }
    if (el.textContent !== css) el.textContent = css;
  }

  /* Chattiv re-renders the shadow root on some events; keep re-asserting the
     position and the visibility of the launcher. */
  function watchChattiv() {
    applyChattivStyle();
    var root = shadow();
    if (!root || root.__apBound) return;
    root.__apBound = true;
    /* a click on the launcher (or anywhere in the panel) means the visitor is
       in a conversation: keep the control up for the rest of the visit */
    root.addEventListener('click', function () {
      if (!state.opened) {
        state.opened = true;
        applyChattivStyle();
        emit();
      }
    }, true);
  }

  function markOpened() {
    state.opened = true;
    applyChattivStyle();
    emit();
  }

  /* ------------------------------------------------ public API */
  window.openSupportChat = function openSupportChat() {
    markOpened();
    try {
      if (window.Chattiv && typeof window.Chattiv.open === 'function') {
        window.Chattiv.open();
        return true;
      }
      /* Chattiv drains its queue (an array of API method names) as soon as the
         widget boots. */
      if (!window.Chattiv || Array.isArray(window.Chattiv)) {
        window.Chattiv = window.Chattiv || [];
        window.Chattiv.push('open');
        return true;
      }
    } catch (e) {}
    /* last resort: press the widget's own launcher */
    var root = shadow();
    var btn = root && root.querySelector('.launch');
    if (btn) {
      try { btn.click(); return true; } catch (e) {}
    }
    return false;
  };

  /* ------------------------------------------------------ availability */
  function decide() {
    /* Chattiv needs the admin switch ON and an operator online. An operator
       with any page of the app open IS online by definition — that
       self-confirmation is what stops the Support pill replacing Chattiv on
       the operator's own screen while /api/me and /api/public-settings are
       still a heartbeat apart. */
    if (state.liveOn && (state.adminOnline || state.selfAdmin)) return 'chattiv';
    return 'support';
  }

  function apply() {
    var next = decide();
    if (next !== state.mode) state.mode = next;
    applyChattivStyle();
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
           a stale presence row hide Chattiv from them */
        if (d.support && typeof d.support.online === 'boolean') state.adminOnline = d.support.online || state.selfAdmin;
        state.ready = true;
        return true;
      })
      .catch(function () { return false; });
  }

  /* The operator's own browser keeps their presence alive: /api/me stamps the
     support_presence row, so an admin with any page of the app open counts as
     online and Chattiv owns the corner for everybody. */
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
    applyChattivStyle();
    emit();
    clearTimeout(hideTimer);
    hideTimer = setTimeout(function () {
      /* an opened chat never hides — it stays until the visit ends */
      if (state.opened) return;
      state.visible = false;
      applyChattivStyle();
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

  /* Chattiv's own "open on load" link (?chattiv=open) is a conversation: keep
     the control up. */
  if (/[?&]chattiv=open\b/.test(location.search)) state.opened = true;

  ensureWidget();

  /* hold the host hidden for the few hundred milliseconds between Chattiv
     mounting and the shadow style being applied */
  (function () {
    if (document.getElementById('ap-chattiv-hold')) return;
    var st = document.createElement('style');
    st.id = 'ap-chattiv-hold';
    st.textContent = '#chattiv-widget{display:none!important}';
    (document.head || document.documentElement).appendChild(st);
  })();

  /* role first, so an operator never briefly sees the Chattiv launcher before
     the Support pill takes over (or the other way round) */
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

  /* the admin panel calls this after flipping the Chattiv switch, so the app
     changes button the moment the switch is saved */
  window.APSupportRefresh = refresh;

  /* the widget mounts a moment after the page load, and may be replaced */
  var tries = 0;
  var boot = setInterval(function () {
    tries += 1;
    watchChattiv();
    if ((shadow() && tries > 4) || tries > 60) clearInterval(boot);
  }, 500);

  /* Chattiv re-renders its launcher on some events (resize, returning to the
     tab). Re-assert the decision so a hidden launcher can never pop back into
     the corner while the Support pill owns it. */
  setInterval(function () {
    if (document.hidden) return;
    applyChattivStyle();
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
