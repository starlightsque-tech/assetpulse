/* =========================================================================
   Assetpulse — Live desk (News page)
   Channel switcher + muted autoplay + live ticker, modelled on the
   Acantomaxfund newsroom desk. Everything is driven by the same
   /api/news/video and /api/news/crypto feeds the rest of the page uses.
   ========================================================================= */
(function () {
  var root = document.querySelector('[data-live-desk]');
  if (!root) return;

  var frame = root.querySelector('[data-desk-frame]');
  var player = root.querySelector('[data-desk-player]');
  var tabs = root.querySelector('[data-desk-tabs]');
  var stamp = root.querySelector('[data-desk-stamp]');
  var offline = root.querySelector('[data-desk-offline]');
  var checked = root.querySelector('[data-desk-checked]');
  var openLink = root.querySelector('[data-desk-open]');
  var muteBtn = root.querySelector('[data-desk-mute]');
  var ticker = root.querySelector('[data-desk-ticker]');
  var liveDot = root.querySelector('[data-desk-live-dot]');
  var liveLabel = root.querySelector('[data-desk-live-label]');

  var muted = true;
  var current = {
    id: 'UCIALMKvObZNtJ6AmdCLP7Lg',
    name: 'Bloomberg Television',
    handle: '@markets'
  };
  var lastChecked = 0;
  var tickerTimer = null;
  var healthTimer = null;

  function esc(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function agoText(ms) {
    var s = Math.max(0, Math.round((Date.now() - ms) / 1000));
    if (s < 60) return 'just now';
    var m = Math.round(s / 60);
    if (m < 60) return m + ' min ago';
    var h = Math.round(m / 60);
    return h + ' h ago';
  }

  function mount(autoplay) {
    var src = 'https://www.youtube-nocookie.com/embed/live_stream?channel=' +
      encodeURIComponent(current.id) +
      '&autoplay=' + (autoplay === false ? 0 : 1) +
      '&mute=' + (muted ? 1 : 0) +
      '&playsinline=1&rel=0&modestbranding=1&cc_load_policy=1&cc_lang_pref=en';
    player.style.background = "url('/assets/video/assetpulse-overview.jpg') center/cover no-repeat #0b1220";
    player.innerHTML = '<iframe class="absolute inset-0 h-full w-full" src="' + src + '"' +
      ' title="' + esc(current.name) + ' — live" style="border:0"' +
      ' allow="autoplay; encrypted-media; picture-in-picture; fullscreen"' +
      ' allowfullscreen loading="lazy" referrerpolicy="strict-origin-when-cross-origin"></iframe>';
    if (openLink) openLink.href = 'https://www.youtube.com/' + (current.handle || '@' + current.name) + '/live';
    muteBtn.innerHTML = muted ? '🔇 Tap to hear' : '🔊 Mute';
    muteBtn.setAttribute('aria-pressed', muted ? 'false' : 'true');
  }

  function selectChannel(btn) {
    if (!btn) return;
    current = {
      id: btn.getAttribute('data-desk-ch'),
      name: btn.getAttribute('data-desk-name') || 'Live desk',
      handle: btn.getAttribute('data-desk-handle') || ''
    };
    tabs.querySelectorAll('[data-desk-ch]').forEach(function (b) {
      b.className = 'btn btn-ghost btn-sm';
    });
    btn.className = 'btn btn-dark btn-sm';
    /* instant switch — the player is replaced, the page never reloads */
    mount(true);
    hideOffline();
    checkHealth(true);
  }

  function showOffline() {
    offline.classList.remove('hidden');
    offline.classList.add('grid');
    if (liveDot) liveDot.style.background = '#ef4444';
    if (liveLabel) liveLabel.textContent = 'OFF AIR';
  }
  function hideOffline() {
    offline.classList.add('hidden');
    offline.classList.remove('grid');
    if (liveDot) liveDot.style.background = '#22c55e';
    if (liveLabel) liveLabel.textContent = 'LIVE';
  }

  function checkHealth(loud) {
    lastChecked = Date.now();
    if (checked) checked.textContent = 'just now';
    fetch('/api/news/video', { headers: { accept: 'application/json' } })
      .then(function (r) { if (!r.ok) throw new Error('bad'); return r.json(); })
      .then(function (d) {
        var n = Number(d && d.on_air) || 0;
        lastChecked = Date.now();
        if (stamp) stamp.textContent = (n ? n + ' live now' : 'desk idle') + ' · checked ' + agoText(lastChecked);
        if (checked) checked.textContent = agoText(lastChecked);
        if (!n) showOffline(); else hideOffline();
      })
      .catch(function () {
        lastChecked = Date.now();
        if (stamp) stamp.textContent = 'desk unreachable · checked ' + agoText(lastChecked);
        if (checked) checked.textContent = agoText(lastChecked);
        if (loud) showOffline();
      });
  }

  function renderTicker(items) {
    if (!ticker) return;
    var rows = (items || []).slice(0, 8);
    if (!rows.length) rows = [{ title: 'The live wire is quiet right now — the desk is standing by.' }];
    var one = rows.map(function (n) {
      return '<span class="inline-flex items-center gap-2"><span style="color:#ff6b8a">●</span>' +
        esc(n.title || '') + '</span>';
    }).join('');
    ticker.innerHTML = one + one; /* duplicated for a seamless loop */
  }

  function loadTicker() {
    fetch('/api/news/crypto?filter=all&limit=8', { headers: { accept: 'application/json' } })
      .then(function (r) { if (!r.ok) throw new Error('bad'); return r.json(); })
      .then(function (d) { renderTicker(d && d.items); })
      .catch(function () { renderTicker([]); });
  }

  tabs.addEventListener('click', function (e) {
    var b = e.target.closest('[data-desk-ch]');
    if (b) selectChannel(b);
  });

  if (muteBtn) muteBtn.addEventListener('click', function () {
    muted = !muted;
    mount(true); /* remount is the only way to change a cross-origin embed's mute state */
  });

  root.querySelector('[data-desk-refresh]').addEventListener('click', function () {
    hideOffline();
    mount(true);
    checkHealth(true);
    loadTicker();
  });

  /* category pills drive the newsroom list below */
  root.querySelector('[data-desk-cats]').addEventListener('click', function (e) {
    var b = e.target.closest('[data-desk-cat]');
    if (!b) return;
    root.querySelectorAll('[data-desk-cat]').forEach(function (x) { x.className = 'btn btn-ghost btn-sm'; });
    b.className = 'btn btn-dark btn-sm';
    var cat = b.getAttribute('data-desk-cat');
    var latest = document.getElementById('latest');
    var target = document.querySelector('[data-news-filters] button[data-cat="' + cat + '"]');
    if (target) target.click();
    if (latest) latest.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  /* boot: muted autoplay, captions on */
  mount(true);
  selectChannel(tabs.querySelector('[data-desk-ch]'));
  loadTicker();

  tickerTimer = setInterval(function () {
    if (!document.hidden) loadTicker();
  }, 120000);
  healthTimer = setInterval(function () {
    if (!document.hidden) checkHealth(false);
  }, 60000);
  setInterval(function () {
    if (checked) checked.textContent = agoText(lastChecked);
    if (stamp) stamp.textContent = stamp.textContent.replace(/checked .*$/, 'checked ' + agoText(lastChecked));
  }, 30000);
})();
