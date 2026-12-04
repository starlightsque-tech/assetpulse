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
 *   • admin console user .................. the Support dock (operator inbox)
 *   • Brevo chatbox forced ON by admin .... Brevo
 *   • an operator is online right now ..... Brevo
 *   • otherwise .......................... Support dock
 *
 * "Brevo chatbox ON" is the `livechat_visible` setting from
 * Admin → Settings → Live support. ON means "always show Brevo, even when no
 * operator is online". OFF means "follow availability": Brevo while an
 * operator is online, the Support dock when nobody is.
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
  var STATE_MS = 90 * 1000;       // how often availability is re-checked

  var loading = false;
  var loaded = false;

  var state = {
    mode: 'brevo',      // 'brevo' | 'support'
    forceBrevo: false,  // Admin → Settings → Live support (livechat_visible)
    adminOnline: false, // an operator is present in the app right now
    role: 'user',
    visible: true,      // inside the current 5-minute window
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
      reason: state.forceBrevo ? 'forced' : state.adminOnline ? 'online' : 'offline',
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
       to sit, because only one of the two is ever on screen */
    window.BrevoConversationsSetup = window.BrevoConversationsSetup || {
      buttonPosition: 'br',
      onChatOpened: function () { markOpened(); },
    };
    if (typeof window.BrevoConversationsSetup.onChatOpened !== 'function') {
      window.BrevoConversationsSetup.onChatOpened = function () { markOpened(); };
    }
    installQueue();
    var s = document.createElement('script');
    s.async = true;
    s.src = SCRIPT_SRC;
    s.onload = function () { loading = false; loaded = true; };
    s.onerror = function () { loading = false; };
    (document.head || document.documentElement).appendChild(s);
  }

  function markOpened() {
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
      '#brevo-conversations.ap-chatbox-hidden iframe{display:none!important}';
    (document.head || document.documentElement).appendChild(s);
  }

  var brevoWanted = false;

  function paintBrevo() {
    var box = document.getElementById('brevo-conversations');
    if (!box) return;
    var show = (state.mode === 'brevo' && state.visible) || state.opened;
    if (state.role === 'admin' && !state.opened) show = false;
    brevoWanted = show;
    if (show) box.classList.remove('ap-chatbox-hidden');
    else box.classList.add('ap-chatbox-hidden');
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
    if (state.role === 'admin') return 'support';
    if (state.forceBrevo) return 'brevo';
    if (state.adminOnline) return 'brevo';
    return 'support';
  }

  function apply() {
    var next = decide();
    if (next !== state.mode) state.mode = next;
    paintBrevo();
    emit();
  }

  function readSettings() {
    return fetch('/api/public-settings', {
      headers: { accept: 'application/json' },
      credentials: 'same-origin',
    })
      .then(function (r) { return r.json(); })
      .then(function (d) {
        if (d && typeof d.livechat_visible === 'boolean') {
          state.forceBrevo = d.livechat_visible;
          state.ready = true;
        }
      })
      .catch(function () {});
  }

  function readPresence() {
    return fetch('/api/chat/status', {
      headers: { accept: 'application/json' },
      credentials: 'same-origin',
    })
      .then(function (r) {
        if (!r.ok) return null;
        return r.json();
      })
      .then(function (d) {
        if (!d || typeof d !== 'object') return;
        state.adminOnline = !!d.online;
        if (d.role) state.role = d.role;
        state.ready = true;
      })
      .catch(function () {});
  }

  function readRole() {
    return fetch('/api/me', {
      headers: { accept: 'application/json' },
      credentials: 'same-origin',
    })
      .then(function (r) { return r.json(); })
      .then(function (d) {
        if (d && d.user && d.user.role) state.role = d.user.role;
      })
      .catch(function () {});
  }

  function refresh() {
    return Promise.all([readSettings(), readPresence()])
      .then(function () { apply(); })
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
      /* an opened chat, or an operator reading their queue, never hides */
      if (state.opened) return;
      if (state.role === 'admin') return;
      state.visible = false;
      paintBrevo();
      emit();
    }, SHOW_MS);
  }

  function startCycle() {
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
  document.addEventListener('visibilitychange', function () {
    if (!document.hidden) refresh();
  });

  /* the wrapper appears a moment after the script boots */
  var tries = 0;
  var boot = setInterval(function () {
    tries += 1;
    watchBrevo();
    if (document.getElementById('brevo-conversations') || tries > 40) clearInterval(boot);
  }, 500);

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

  startCycle();
})();
