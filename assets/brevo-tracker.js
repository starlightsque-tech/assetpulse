/* Assetpulse — Brevo Tracker (visitor tracking on every page).
 *
 * Installed on every page of the app so Brevo Conversations can see who is on
 * the site, which pages they visit and how they move through it, and so the
 * Brevo Conversations app raises a visitor notification when someone arrives.
 *
 * This is the official installation snippet from the Brevo dashboard
 * (client key d57imzm4j9sy9r9xs9kpedjx), wrapped in a file so it is loaded by
 * every page without repeating it in 60+ documents.
 */
(function () {
  if (window.__apBrevoTracker) return;
  window.__apBrevoTracker = true;

  /* 1. Brevo's SDK loader */
  if (!document.querySelector('script[src*="cdn.brevo.com/js/sdk-loader.js"]')) {
    var s = document.createElement('script');
    s.async = true;
    s.src = 'https://cdn.brevo.com/js/sdk-loader.js';
    (document.head || document.documentElement).appendChild(s);
  }

  /* 2. the queue + init (Version: 2.0) */
  window.Brevo = window.Brevo || [];
  window.Brevo.push([
    'init',
    {
      client_key: 'd57imzm4j9sy9r9xs9kpedjx',
    },
  ]);
})();
