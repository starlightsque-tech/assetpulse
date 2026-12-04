/**
 * Assetpulse — support widget controller (Brevo chatbox + Support dock).
 *
 * Loaded by every page of the app (public pages, the investor account and the
 * admin console).
 *
 * WHAT THIS FILE DECIDES
 * ----------------------
 * Two floating support controls exist in the app and only ONE of them is ever
 * shown at a time, in the same place (bottom-right):
 *
 *   1. the Brevo Conversations chatbox  (#brevo-conversations)
 *   2. the assetpulse Support dock pill (assets/support-dock.js)
 *
 * Which one is shown:
 *
 *   • Brevo ON  AND an operator online .... Brevo
 *   • otherwise .......................... Support dock
 *
 * "Brevo ON" is the `livechat_visible` setting from Admin → Settings → Brevo
 * chatbox. The chatbox only takes the corner when the switch is ON *and* an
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
 * The widget id is the Brevo Conversations ID from
 * Admin → Settings → brevo_conversations_id. Every support control in the app
 * ([data-livechat], [data-support-chat], [data-livechat-drawer],
 * [data-open-chat], the support dock's "Connect with live chat" buttons, and
 * window.openSupportChat()) opens this chatbox.
 *
 * The widget is loaded once, from Brevo's own CDN. Calls made before the
 * script finishes booting are queued (the same queue shape Brevo's own
 * installation snippet uses) and replayed by the widget on load.
 */
(function () {
  if (window.__apChatBooted) return;
  window.__apChatBooted = true;

  var DEFAULT_ID = '6b037aaacaa060c8c308f13a';
  var SCRIPT_SRC = 'https://conversations-widget.brevo.com/brevo-conversations.js';

  /* ---- the five-minute appearance cycle -------------------------------- */
  var CYCLE_MS = 5 * 60 * 1000;   // the button comes back once every 5 minutes
  var SHOW_MS = 30 * 1000;        // ...and stays on screen this long
  var STATE_MS = 60 * 1000;       // how often availability is re-checked
  var STATE_IDLE_MS = 90 * 1000;  // ...and for signed-out visitors

  var loading = false;
  var loaded = false;

  var state = {
    mode: 'brevo',      // 'brevo' | 'support'
    brevoOn: false,     // Admin → Settings → Brevo chatbox (livechat_visible)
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
      reason: !state.brevoOn ? 'off' : state.adminOnline ? 'online' : 'offline',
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

  /* --------------------------------------------------- Brevo boot plumbing */
  /* Brevo's queue: before the widget loads this function collects commands in
     .q; the widget drains that queue as soon as it boots. */
  function installQueue() {
    if (!window.BrevoConversations || typeof window.BrevoConversations !== 'function') {
      window.BrevoConversations = function () {
        (window.BrevoConversations.q = window.BrevoConversations.q || []).push(arguments);
      };
    }
  }

  function load(id) {
    if (loading || loaded) return;
    loading = true;
    window.BrevoConversationsID = String(id || DEFAULT_ID);
    /* bottom-right: the chatbox sits exactly where the Support dock pill used
       to sit, because only one of the two is ever on screen. Force the
       position even when another script has already created the setup object
       (the support dock used to seed it with 'bl', which put Brevo on the
       left while the Support pill sat on the right). */
    window.BrevoConversationsSetup = window.BrevoConversationsSetup || {};
    window.BrevoConversationsSetup.buttonPosition = 'br';
    if (typeof window.BrevoConversationsSetup.onChatOpened !== 'function') {
      window.BrevoConversationsSetup.onChatOpened = function () { markOpened(); };
    }
    installQueue();
    var s = document.createElement('script');
    s.async = true;
    s.src = SCRIPT_SRC;
    s.onload = function () {
      loading = false;
      loaded = true;
      /* the widget may apply the account's dashboard position first; move it
         back to the right corner the app uses */
      try {
        if (typeof window.BrevoConversations === 'function') {
          window.BrevoConversations('setButtonPosition', 'br');
        }
      } catch (e) {}
    };
    s.onerror = function () { loading = false; };
    (document.head || document.documentElement).appendChild(s);
  }

  function markOpened() {
    /* opening from any in-app live-chat button must also keep Brevo on the
       right-hand side */
    try {
      if (typeof window.BrevoConversations === 'function') {
        window.BrevoConversations('setButtonPosition', 'br');
      }
    } catch (e) {}
    state.opened = true;
    paintBrevo();
    emit();
  }

  /* ------------------------------------------------ public API */
  window.openSupportChat = function openSupportChat() {
    installQueue();
    markOpened();
    try {
      var B = window.BrevoConversations;
      if (B && typeof B === 'function') {
        B('show');
        B('openChat', true);
        return true;
      }
      if (B && typeof B.openChat === 'function') {
        B.openChat();
        return true;
      }
    } catch (e) {}
    return false;
  };

  /* ------------------------------------------- hiding / showing the chatbox */
  function injectStyle() {
    if (document.getElementById('ap-widget-visibility')) return;
    var s = document.createElement('style');
    s.id = 'ap-widget-visibility';
    s.textContent =
      '#brevo-conversations.ap-chatbox-hidden{display:none!important}' +
      '#brevo-conversations.ap-chatbox-hidden iframe{display:none!important}' +
      /* the chatbox always shares the Support pill's corner (bottom-right),
         even when the Brevo dashboard has the widget set to the left */
      '#brevo-conversations{left:auto!important;right:18px!important}';
    (document.head || document.documentElement).appendChild(s);
  }

  var brevoWanted = false;

  function paintBrevo() {
    var boxes = document.querySelectorAll('#brevo-conversations');
    if (!boxes.length) return;
    var show = (state.mode === 'brevo' && state.visible) || state.opened;
    brevoWanted = show;
    Array.prototype.forEach.call(boxes, function (box) {
      if (show) box.classList.remove('ap-chatbox-hidden');
      else box.classList.add('ap-chatbox-hidden');
    });
  }

  /* Brevo injects its wrapper (and may re-render it) after the script loads,
     so the class is re-applied until the node exists and whenever it is
     replaced. */
  function watchBrevo() {
    paintBrevo();
    if (!document.getElementById('brevo-conversations')) return;
    if (watchBrevo.done) return;
    watchBrevo.done = true;
    if (window.MutationObserver) {
      var mo = new MutationObserver(function () { paintBrevo(); });
      try { mo.observe(document.body, { childList: true, subtree: false }); } catch (e) {}
    }
  }

  /* ------------------------------------------------------ availability */
  function decide() {
    /* The Brevo chatbox needs the admin switch ON and an operator online. An
       operator with any page of the app open IS online by definition — that
       self-confirmation is what stops the Support pill replacing Brevo on the
       operator's own screen while /api/me and /api/public-settings are still a
       heartbeat apart. */
    if (state.brevoOn && (state.adminOnline || state.selfAdmin)) return 'brevo';
    return 'support';
  }

  function apply() {
    var next = decide();
    if (next !== state.mode) state.mode = next;
    paintBrevo();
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
        if (typeof d.livechat_visible === 'boolean') state.brevoOn = d.livechat_visible;
        /* a signed-in operator is online because this page is open: never let
           a stale presence row hide the Brevo chatbox from them */
        if (d.support && typeof d.support.online === 'boolean') state.adminOnline = d.support.online || state.selfAdmin;
        state.ready = true;
        return true;
      })
      .catch(function () { return false; });
  }

  /* The operator's own browser keeps their presence alive: /api/me stamps the
     support_presence row, so an admin with any page of the app open counts as
     online and the Brevo chatbox owns the corner for everybody. */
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
        if (state.role === 'admin' && state.brevoOn && !state.adminOnline && lagRetries < 3) {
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
    paintBrevo();
    emit();
    clearTimeout(hideTimer);
    hideTimer = setTimeout(function () {
      /* an opened chat never hides — it stays until the visit ends */
      if (state.opened) return;
      state.visible = false;
      paintBrevo();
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

  /* ------------------------------------------------ resolve the widget id */
  var started = false;
  function start(id) {
    if (started) return;
    started = true;
    load(id);
  }

  injectStyle();

  /* role first, so an operator never briefly sees the Brevo bubble */
  readRole().then(function () {
    state.mode = decide();
    apply();
    return refresh();
  });

  fetch('/api/public-config', { headers: { accept: 'application/json' } })
    .then(function (r) { return r.json(); })
    .then(function (cfg) {
      var id = String((cfg && cfg.brevo && cfg.brevo.id) || '').trim();
      start(id || DEFAULT_ID);
    })
    .catch(function () { start(DEFAULT_ID); });

  /* never let a slow public-config call keep the chatbox off the page */
  setTimeout(function () { start(DEFAULT_ID); }, 1500);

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

  /* the admin panel calls this after flipping the Brevo switch, so the app
     changes button the moment the switch is saved */
  window.APSupportRefresh = refresh;

  /* the wrapper appears a moment after the script boots */
  var tries = 0;
  var boot = setInterval(function () {
    tries += 1;
    watchBrevo();
    if (document.getElementById('brevo-conversations') || tries > 40) clearInterval(boot);
  }, 500);

  /* Brevo re-renders its own wrapper on some events (resize, returning to the
     tab). Re-assert the decision so a hidden chatbox can never pop back into
     the corner while the Support pill owns it. */
  setInterval(function () {
    if (document.hidden) return;
    paintBrevo();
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

  /* a click straight on Brevo's own iframe keeps it up */
  document.addEventListener('click', function (ev) {
    var box = document.getElementById('brevo-conversations');
    if (box && ev.target === box) markOpened();
  }, true);

  /* if public-settings is unreachable, still give the visitor a button rather
     than leaving the corner empty */
  setTimeout(function () { startCycle(); }, 5000);
})();
