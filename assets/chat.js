/**
 * Assetpulse — Brevo Conversations chatbox boot.
 *
 * Loaded by every page of the app (public pages, the investor account and the
 * admin console) so the Brevo chatbox is present everywhere, including pages
 * that do not load app.js.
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
  var loading = false;
  var loaded = false;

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
    /* bottom-left keeps the chat bubble clear of the app's own support dock,
       which sits at bottom-right */
    window.BrevoConversationsSetup = window.BrevoConversationsSetup || { buttonPosition: 'bl' };
    installQueue();
    var s = document.createElement('script');
    s.async = true;
    s.src = SCRIPT_SRC;
    s.onload = function () { loading = false; loaded = true; };
    s.onerror = function () { loading = false; };
    (document.head || document.documentElement).appendChild(s);
  }

  /* ------------------------------------------------ public API */
  window.openSupportChat = function openSupportChat() {
    installQueue();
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

  /* ------------------------------------------------ resolve the widget id */
  var started = false;
  function start(id) {
    if (started) return;
    started = true;
    load(id);
  }

  fetch('/api/public-config', { headers: { accept: 'application/json' } })
    .then(function (r) { return r.json(); })
    .then(function (cfg) {
      var id = String((cfg && cfg.brevo && cfg.brevo.id) || '').trim();
      start(id || DEFAULT_ID);
    })
    .catch(function () { start(DEFAULT_ID); });

  /* never let a slow public-config call keep the chatbox off the page */
  setTimeout(function () { start(DEFAULT_ID); }, 1500);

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
})();
