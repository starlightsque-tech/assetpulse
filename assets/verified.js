/* Shared verification mark for every place an account is shown.
   Free tier keeps the plain green word; an upgraded account whose email is
   really verified gets the blue starburst badge. Pending/free accounts never do. */
const PAID_TIERS = new Set(['premium', 'supreme', 'unlimited']);

export function verifiedMark(emailVerified, tierKey) {
  if (!emailVerified) return '<a class="badge-warn" href="/verify-notice" style="text-decoration:none">Verify Account</a>';
  if (!PAID_TIERS.has(String(tierKey || 'free'))) {
    return '<span class="v-verified-text">verified</span>';
  }
  return `<span class="v-verified-badge" title="Verified account" aria-label="Verified account">
    <img src="/assets/verified-badge.svg" width="16" height="16" alt="" aria-hidden="true" loading="lazy" decoding="async" />
  </span>`;
}
