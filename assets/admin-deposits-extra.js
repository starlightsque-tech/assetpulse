/* AssetPulse admin Deposits page add-on: direct BTC/ETH + 1Shot deposits,
   Mark as seen, Mark all as seen, Recheck Transaction. */
(function () {
  if (window.__apAdminDepExtra) return;
  window.__apAdminDepExtra = true;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  async function api(path, opts) {
    const r = await fetch(path, Object.assign({ credentials: 'same-origin', headers: { 'content-type': 'application/json' } }, opts || {}));
    const d = await r.json().catch(() => ({}));
    if (!r.ok || d.ok === false) throw new Error(d.error || d.message || ('HTTP ' + r.status));
    return d;
  }
  function toast(msg, kind) { try { if (window.APToast) window.APToast(msg, kind || 'ok'); else if (window.toast) window.toast(msg, kind); } catch (_) {} }
  async function enhance() {
    const panel = document.querySelector('[data-panel]');
    if (!panel) return;
    if (!/Asset reversal disputes|Deposits/i.test(panel.textContent || '')) return;
    if (!panel.querySelector('[data-dep-seen-all]') && !panel.querySelector('[data-dep-ok]') && !panel.querySelector('h2')) return;
    if (panel.querySelector('[data-admin-dep-extra]')) return;
    let data;
    try { data = await api('/api/admin/deposits/direct'); } catch (_) { return; }
    const direct = data.direct_deposits || [];
    const oneshot = data.oneshot_deposits || [];
    const card = document.createElement('div');
    card.className = 'card p-4 mt-3';
    card.setAttribute('data-admin-dep-extra', '1');
    const row = (d, kind) => {
      const tx = d.tx_hash || '';
      const ex = d.explorer_url || (d.asset === 'BTC' ? 'https://mempool.space/tx/' + tx : d.network === 'Arbitrum' ? 'https://arbiscan.io/tx/' + tx : 'https://etherscan.io/tx/' + tx);
      const amt = Number(d.amount || d.amount_usdt || 0);
      const asset = d.asset || (kind === 'oneshot' ? 'USDC' : 'USDT');
      const when = d.created_at || '';
      const status = d.status || '';
      return `<tr>
        <td><b>${esc(d.full_name || d.username || d.email || ('#' + (d.user_id || '')))}</b><div class="text-[10px] text-muted">${esc(d.email || '')}</div></td>
        <td>${esc(asset)}</td><td class="text-[11px]">${esc(d.network || (kind === 'oneshot' ? 'Arbitrum' : ''))}</td>
        <td class="numeric">${amt.toFixed(asset === 'BTC' ? 8 : 6)}</td>
        <td class="text-[10px]" style="max-width:180px;word-break:break-all">${esc(String(tx).slice(0, 18))}…<div class="text-muted">${esc(String(d.from_address || '').slice(0, 12))}${d.from_address ? '…' : ''}</div></td>
        <td class="text-[10px]">${esc(String(when).slice(0, 19))}<div class="text-muted">conf ${Number(d.confirmations) || 0}${d.seen_at ? ' · seen' : ''}</div></td>
        <td><span class="${status === 'CREDITED' ? 'badge-live' : status === 'REJECTED' ? 'badge-warn' : 'badge-on'}">${esc(status)}</span>${d.reason ? `<div class="text-[10px] text-muted">${esc(d.reason)}</div>` : ''}</td>
        <td><div class="flex flex-wrap gap-1">
          <button type="button" class="btn btn-ghost btn-sm" data-ad-copy="${esc(tx)}">Copy</button>
          <a class="btn btn-ghost btn-sm" href="${esc(ex)}" target="_blank" rel="noopener">Explorer</a>
          ${status !== 'CREDITED' ? `<button type="button" class="btn btn-dark btn-sm" data-ad-recheck="${esc(String(d.id))}" data-ad-kind="${kind}">Recheck Transaction</button>` : ''}
          ${!d.seen_at ? `<button type="button" class="btn btn-ghost btn-sm" data-ad-seen="${esc(String(d.id))}" data-ad-kind="${kind}">Mark as seen</button>` : ''}
        </div></td>
      </tr>`;
    };
    card.innerHTML = `<div class="flex flex-wrap items-center justify-between gap-2"><h2 class="display text-[13.5px] font-bold">Direct BTC / ETH + 1Shot wallet deposits</h2>
      <div class="flex items-center gap-2"><span class="badge-on">${direct.length + oneshot.length} total</span><button type="button" class="btn btn-ghost btn-sm" data-ad-seen-all>Mark all as seen</button></div></div>
      <p class="mt-1 text-[11px] text-muted">Backend-verified deposits (BTC mempool.space, ETH Ethereum mainnet, USDC Arbitrum Transfer log). Only Recheck Transaction is available per row; crediting is automatic and idempotent.</p>
      <h3 class="display mt-3 text-[12.5px] font-bold">BTC / ETH direct TXID deposits</h3>
      <div class="table-wrap mt-2"><table class="data"><thead><tr><th>User</th><th>Asset</th><th>Network</th><th>Amount</th><th>TXID</th><th>Date / confirmations</th><th>Status</th><th>Actions</th></tr></thead><tbody>
      ${direct.map((d) => row(d, 'direct')).join('') || '<tr><td colspan="8" class="py-3 text-center text-[12px] text-muted">No direct BTC/ETH deposits yet.</td></tr>'}
      </tbody></table></div>
      <h3 class="display mt-3 text-[12.5px] font-bold">1Shot wallet USDC Arbitrum deposits</h3>
      <div class="table-wrap mt-2"><table class="data"><thead><tr><th>User</th><th>Asset</th><th>Network</th><th>Amount</th><th>TXID</th><th>Date / confirmations</th><th>Status</th><th>Actions</th></tr></thead><tbody>
      ${oneshot.map((d) => row(d, 'oneshot')).join('') || '<tr><td colspan="8" class="py-3 text-center text-[12px] text-muted">No 1Shot wallet deposits yet.</td></tr>'}
      </tbody></table></div>`;
    panel.appendChild(card);
    card.querySelectorAll('[data-ad-copy]').forEach((b) => { b.onclick = async () => { try { await navigator.clipboard.writeText(b.dataset.adCopy); toast('TXID copied.'); } catch (_) { toast('Copy failed.', 'err'); } }; });
    card.querySelectorAll('[data-ad-recheck]').forEach((b) => {
      b.onclick = async () => {
        b.disabled = true; b.textContent = 'Checking…';
        try { const r = await api('/api/admin/deposits/direct/recheck', { method: 'POST', body: JSON.stringify({ id: +b.dataset.adRecheck, kind: b.dataset.adKind }) }); toast(r.message || 'Checked.'); card.remove(); setTimeout(enhance, 200); }
        catch (e) { toast(e.message || 'Recheck failed.', 'err'); b.disabled = false; b.textContent = 'Recheck Transaction'; }
      };
    });
    card.querySelectorAll('[data-ad-seen]').forEach((b) => {
      b.onclick = async () => { b.disabled = true; try { await api('/api/admin/deposits/mark-seen', { method: 'POST', body: JSON.stringify({ id: +b.dataset.adSeen, table: b.dataset.adKind === 'oneshot' ? 'oneshot' : 'direct' }) }); toast('Marked as seen.'); card.remove(); setTimeout(enhance, 200); } catch (e) { toast(e.message || 'Failed.', 'err'); b.disabled = false; } };
    });
    const all = card.querySelector('[data-ad-seen-all]');
    if (all) all.onclick = async () => { all.disabled = true; try { const r = await api('/api/admin/deposits/mark-all-seen', { method: 'POST', body: '{}' }); toast(r.message || 'All marked as seen.'); card.remove(); setTimeout(enhance, 200); } catch (e) { toast(e.message || 'Failed.', 'err'); all.disabled = false; } };
  }
  const mo = new MutationObserver(() => { if (document.querySelector('[data-panel]')) setTimeout(enhance, 350); });
  try { mo.observe(document.body, { childList: true, subtree: true }); } catch (_) {}
  setTimeout(enhance, 1200);
})();
