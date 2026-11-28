/**
 * Assetpulse — one sound policy for every clip on the site.
 *
 *  · every video autoplays, loops and never stops while it is on screen
 *  · only the clips actually in the viewport play, so a phone never has to
 *    decode three films at once (that is what made the voice outrun the
 *    picture — dropped frames lag the video while the audio keeps real time)
 *  · every video carries its own mute/unmute button, except the small
 *    circular homepage film and anything marked data-sound-skip
 *  · the button always sits ON the film, in the film's own frame — never on
 *    the card padding below it — so a card with a title, a body and a CTA
 *    gets its own overlay frame around the clip only
 *  · the corner is configurable per clip with data-sound-corner="tl|tr|bl|br"
 *    (default br = bottom-right)
 *  · when the clip sits inside a circular frame the button rides the ring
 *    itself instead of floating over the picture
 *  · playback rate is pinned to 1 and audio/video are re-based on every loop
 *    so sound and picture can never drift apart
 *
 * Works for videos that exist at load time and for clips rendered later by the
 * SPA views (MutationObserver).
 */

const STYLE_ID = 'ap-video-controls-style';
const BTN_CLASS = 'ap-sound-btn';
const RING_CLASS = 'ap-sound-on-ring';
const FRAME_CLASS = 'ap-video-frame';

function installStyles() {
  if (document.getElementById(STYLE_ID)) return;
  const style = document.createElement('style');
  style.id = STYLE_ID;
  style.textContent = `
.${BTN_CLASS}{position:absolute;bottom:10px;right:10px;z-index:6;display:inline-flex;align-items:center;gap:6px;
  border:1px solid rgba(255,255,255,.22);border-radius:999px;background:rgba(8,12,20,.74);color:#fff;
  font:600 11px/1 Inter,system-ui,sans-serif;padding:7px 11px;cursor:pointer;backdrop-filter:blur(8px);
  box-shadow:0 6px 18px rgba(0,0,0,.35);transition:background .18s,transform .12s;letter-spacing:.01em}
.${BTN_CLASS}:hover{background:rgba(8,12,20,.92)}
.${BTN_CLASS}:active{transform:scale(.97)}
.${BTN_CLASS} .ap-sound-ico{font-size:13px;line-height:1}
.${BTN_CLASS}[data-on="1"]{background:rgba(21,87,184,.92);border-color:rgba(143,184,255,.5)}

/* the clip's own frame: the button can never drift onto the card below */
.${FRAME_CLASS}{position:relative;display:block;line-height:0}
.${FRAME_CLASS}>video{width:100%}

/* per-clip corner (data-sound-corner) — bottom-right is the default */
.${BTN_CLASS}.ap-corner-tr{top:10px;bottom:auto}
.${BTN_CLASS}.ap-corner-tl{top:10px;bottom:auto;left:10px;right:auto}
.${BTN_CLASS}.ap-corner-bl{left:10px;right:auto}

/* circular frame: the button sits on the ring path, centred at the bottom */
.${BTN_CLASS}.${RING_CLASS}{left:50%;right:auto;bottom:0;transform:translate(-50%,50%);padding:6px 12px}
.${BTN_CLASS}.${RING_CLASS}:active{transform:translate(-50%,50%) scale(.97)}
`;
  document.head.appendChild(style);
}

const allVideos = () => [...document.querySelectorAll('video')].filter((v) => !v.hasAttribute('data-sound-skip'));

/* the homepage "default" film plays with sound; everything else is opt-in */
const defaultVideo = () => document.querySelector('video[data-sound-default]');

/** the video does not carry a soundtrack we could un-mute */
const silent = (v) => v.dataset.apSilent === '1';

function markSilent(v) {
  // Chrome/Android exposes decoded audio bytes; Firefox exposes mozHasAudio.
  try {
    if (typeof v.mozHasAudio === 'boolean') { v.dataset.apSilent = v.mozHasAudio ? '0' : '1'; return; }
    if (typeof v.webkitAudioDecodedByteCount === 'number' && v.readyState >= 2) {
      v.dataset.apSilent = v.webkitAudioDecodedByteCount > 0 ? '0' : '1';
    }
  } catch (_) {}
}

/**
 * The element the sound button belongs to: the film's own frame.
 *
 * .card on the FAQ page wraps the header, the clip and the CTA, so the old
 * "append to the parent" rule parked the button on the CTA below the film.
 * When the parent carries anything else we wrap the clip in its own frame so
 * the button is positioned against the picture, exactly like the annotated
 * mock-ups.
 */
function frameFor(v) {
  const parent = v.parentElement;
  if (!parent) return null;
  if (parent.classList.contains(FRAME_CLASS)) return parent;
  const others = [...parent.children].filter((el) => el !== v);
  if (others.length === 0) {
    // the parent is already a dedicated video frame (.about-video, .hero-video…)
    if (getComputedStyle(parent).position === 'static') parent.style.position = 'relative';
    return parent;
  }
  const frame = document.createElement('div');
  frame.className = FRAME_CLASS;
  parent.insertBefore(frame, v);
  frame.appendChild(v);
  return frame;
}

function isCircular(el) {
  try {
    const cs = getComputedStyle(el);
    const r = parseFloat(cs.borderTopLeftRadius) || 0;
    return r >= Math.min(el.clientWidth, el.clientHeight) * 0.45;
  } catch (_) { return false; }
}

function armGestureUnmute(v) {
  if (v.dataset.apGesture === '1') return;
  v.dataset.apGesture = '1';
  const run = () => {
    v.muted = false;
    v.volume = 1;
    v.play().catch(() => {});
    paint(v);
    ['pointerdown', 'touchstart', 'keydown', 'scroll'].forEach((e) => window.removeEventListener(e, run, true));
  };
  ['pointerdown', 'touchstart', 'keydown', 'scroll'].forEach((e) => window.addEventListener(e, run, { capture: true, passive: true }));
}

/** every clip silent, the default film audible again */
function restoreDefault() {
  const dv = defaultVideo();
  if (!dv) return;
  for (const other of allVideos()) {
    if (other === dv) continue;
    other.muted = true;
    paint(other);
  }
  dv.muted = false;
  dv.volume = 1;
  dv.play().catch(() => armGestureUnmute(dv));
  paint(dv);
}

function paint(v) {
  const btn = v.parentElement && v.parentElement.querySelector(`.${BTN_CLASS}`);
  if (!btn) return;
  if (silent(v)) { btn.style.display = 'none'; return; }
  btn.style.display = '';
  const on = !v.muted && v.volume > 0;
  btn.dataset.on = on ? '1' : '0';
  btn.setAttribute('aria-label', on ? 'Mute this video' : 'Unmute this video');
  btn.innerHTML = `<span class="ap-sound-ico">${on ? '🔊' : '🔇'}</span><span>${on ? 'Mute' : 'Tap to hear'}</span>`;
}

function muteOthers(keep) {
  for (const other of allVideos()) {
    if (other === keep) continue;
    if (!other.muted) {
      other.muted = true;
      paint(other);
    }
  }
}

/** audio and picture start from the same zero every time round */
function restart(v) {
  try { v.currentTime = 0; } catch (_) {}
  v.muted = true;
  v.play().catch(() => {});
}

function attach(v) {
  if (v.dataset.apSound === '1') return;
  v.dataset.apSound = '1';

  // a fixed 1× rate: anything else makes narration outrun the picture
  v.playbackRate = 1;
  v.defaultPlaybackRate = 1;
  try {
    v.preservesPitch = true;
    v.mozPreservesPitch = true;
    v.webkitPreservesPitch = true;
  } catch (_) {}

  v.autoplay = true;
  v.playsInline = true;
  if (!v.hasAttribute('muted')) v.muted = true;
  v.removeAttribute('controls');

  const parent = frameFor(v);
  if (parent) {
    if (!parent.querySelector(`.${BTN_CLASS}`)) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = BTN_CLASS;
      btn.dataset.on = '0';
      const corner = String(v.dataset.soundCorner || 'br').toLowerCase();
      if (isCircular(parent)) btn.classList.add(RING_CLASS);
      else if (['tl', 'tr', 'bl'].includes(corner)) btn.classList.add(`ap-corner-${corner}`);
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (silent(v)) return;
        const dv = defaultVideo();
        if (!v.muted) {
          v.muted = true;
          if (dv && v !== dv) restoreDefault();
        } else {
          muteOthers(v);
          v.muted = false;
          v.volume = 1;
          v.play().catch(() => {});
        }
        paint(v);
      });
      parent.appendChild(btn);
    }
  }

  v.addEventListener('loadeddata', () => { markSilent(v); paint(v); });
  v.addEventListener('volumechange', () => paint(v));
  v.addEventListener('play', () => paint(v));
  v.addEventListener('pause', () => { if (!document.hidden && onScreen(v)) v.play().catch(() => {}); });
  v.addEventListener('ended', () => {
    const dv = defaultVideo();
    if (dv && v !== dv) { v.currentTime = 0; restoreDefault(); return; }
    restart(v);
  });
  v.addEventListener('click', () => { if (v.paused) v.play().catch(() => {}); });

  // keep the rate pinned; some mobile browsers restore a saved rate after suspend
  v.addEventListener('ratechange', () => { if (v.playbackRate !== 1) v.playbackRate = 1; });

  paint(v);
}

/* only clips in the viewport are decoded — keeps phones in step with the voice */
const visible = new WeakMap();
function onScreen(v) {
  if (!('IntersectionObserver' in window)) return true;
  const state = visible.get(v);
  return state === undefined ? true : state;
}

let io = null;
function watchViewport(v) {
  if (v.dataset.apSeen === '1') return;
  v.dataset.apSeen = '1';
  if (!('IntersectionObserver' in window)) return;
  if (!io) {
    io = new IntersectionObserver((entries) => {
      for (const e of entries) {
        const vid = e.target;
        visible.set(vid, e.isIntersecting);
        if (e.isIntersecting) {
          vid.play().catch(() => {});
        } else if (!vid.paused) {
          vid.pause();
        }
      }
    }, { rootMargin: '120px 0px', threshold: 0.01 });
  }
  io.observe(v);
}

function scan() {
  for (const v of allVideos()) { attach(v); watchViewport(v); }
}

export function initVideoControls() {
  installStyles();
  scan();

  const dv = defaultVideo();
  if (dv) {
    dv.muted = false;
    dv.volume = 1;
    const p = dv.play();
    if (p && p.catch) p.catch(() => { dv.muted = true; paint(dv); armGestureUnmute(dv); });
    paint(dv);
  }

  const mo = new MutationObserver(() => scan());
  mo.observe(document.documentElement, { childList: true, subtree: true });

  /* keep on-screen clips running — iOS pauses and stalled autoplay */
  setInterval(() => {
    if (document.hidden) return;
    for (const v of allVideos()) {
      if (v.paused && onScreen(v)) v.play().catch(() => {});
      if (v.playbackRate !== 1) v.playbackRate = 1;
    }
  }, 2000);

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) return;
    for (const v of allVideos()) if (onScreen(v)) v.play().catch(() => {});
  });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initVideoControls, { once: true });
} else {
  initVideoControls();
}
