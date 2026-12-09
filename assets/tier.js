/* =========================================================================
   Assetpulse — account tier identity (single source of truth on the client)
   -------------------------------------------------------------------------
   The tier key comes from the live user record (users.tier, the same field the
   admin approval writes); the display name comes from the server (tierName) so
   no page can invent or hard-code a different one. Everything that renders a
   tier — the dashboard pill, the sidebar drawer, the settings card, the
   upgrade page — goes through this module, and the same call puts
   data-tier="free|premium|supreme|unlimited" on <html> and <body> so
   assets/app-theme.css can dress the whole app for that tier.
   ========================================================================= */

export const TIER_KEYS = ['free', 'premium', 'supreme', 'unlimited'];

export const TIER_LABELS = {
  free: 'Free',
  premium: 'Premium',
  supreme: 'Supreme',
  unlimited: 'VIP',
};

const META = {
  free: { rank: 0, label: 'Free' },
  premium: { rank: 1, label: 'Premium' },
  supreme: { rank: 2, label: 'Supreme' },
  unlimited: { rank: 3, label: 'VIP' },
};

const esc = (v) => String(v == null ? '' : v).replace(/[&<>"']/g, (c) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[c]));

export const tierKeyOf = (u) => {
  const k = String((u && u.tier) || 'free').trim().toLowerCase();
  return Object.prototype.hasOwnProperty.call(META, k) ? k : 'free';
};

/* The name shown to the person: the server's canonical label for the live tier
   when present, otherwise the shared map — never a per-page literal. */
export const tierNameOf = (u) => {
  const k = tierKeyOf(u);
  const given = u && typeof u.tierName === 'string' ? u.tierName.trim() : '';
  return given || META[k].label;
};

export const tierMetaOf = (u) => {
  const key = tierKeyOf(u);
  return { key, label: tierNameOf(u), rank: META[key].rank, cls: `tier-${key}` };
};

export const tierRankOf = (key) => META[tierKeyOf({ tier: key })] ? META[tierKeyOf({ tier: key })].rank : 0;

/* Thin-line marks, one per tier — the icon inside the pill. */
export function tierBadge(key, size = 12) {
  const k = Object.prototype.hasOwnProperty.call(META, key) ? key : 'free';
  const s = Number(size) || 12;
  const svg = (d) =>
    `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  if (k === 'premium') return svg('<path d="M12 3.6l2.5 5.6 6.1.6-4.6 4.1 1.4 6-5.4-3.2-5.4 3.2 1.4-6L3.4 9.8l6.1-.6z"/>');
  if (k === 'supreme') return svg('<path d="M12 3l8 6-8 6-8-6z"/><path d="M4 15l8 6 8-6"/>');
  if (k === 'unlimited') return svg('<path d="M13 2.8L5.4 13.4H11l-1 7.8 7.6-10.6H12z"/>');
  return svg('<circle cx="12" cy="12" r="7.4"/><circle cx="12" cy="12" r="2.2" fill="currentColor" stroke="none"/>');
}

/* The pill under the user's name (and in the drawer / settings card). It is
   replaced by applyTierTheme() the moment a fresh record arrives. */
export function tierPill(u, opts = {}) {
  const m = tierMetaOf(u);
  const label = esc(m.label);
  const cls = `tier-pill tier-pill-${m.key}${opts.compact ? ' tier-pill-sm' : ''}`;
  return `<span class="${cls}" data-tier-pill="${m.key}" title="${label} account"><span class="tier-pill-badge">${tierBadge(m.key, opts.compact ? 11 : 12)}</span><span class="tier-pill-name">${label}</span></span>`;
}

const HEADER_COLOR = {
  free: '#ffffff',
  premium: '#0b1324',
  supreme: '#0c0716',
  unlimited: '#05060a',
};

/* Put the live tier on the document: one attribute + one class, no per-page
   forks. Called on boot and again after every /api/me that a view loads. */
export function applyTierTheme(u) {
  if (typeof document === 'undefined') return null;
  const body = document.body;
  if (!body || body.dataset.chrome !== 'app') return null;
  const m = tierMetaOf(u);
  for (const el of [document.documentElement, body]) {
    if (!el) continue;
    el.dataset.tier = m.key;
    el.classList.remove(...TIER_KEYS.map((k) => `tier-${k}`));
    el.classList.add(m.cls);
  }
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', HEADER_COLOR[m.key] || HEADER_COLOR.free);
  /* refresh any pill already in the DOM (sidebar drawer, header chip) without
     a reload, so a tier approved a second ago is already on screen */
  document.querySelectorAll('[data-tier-pill]').forEach((el) => {
    const holder = document.createElement('span');
    holder.innerHTML = tierPill(u, { compact: el.classList.contains('tier-pill-sm') });
    const next = holder.firstElementChild;
    if (next) el.replaceWith(next);
  });
  return m;
}
