const a=new Set(["premium","supreme","unlimited"]);export function verifiedMark(e,i){return e?a.has(String(i||"free"))?`<span class="v-verified-badge" title="Verified account" aria-label="Verified account">
    <img src="/assets/verified-badge.svg" width="16" height="16" alt="" aria-hidden="true" loading="lazy" decoding="async" />
  </span>`:'<span class="v-verified-text">verified</span>':'<a class="badge-warn" href="/verify-notice" style="text-decoration:none">Verify Account</a>'}
