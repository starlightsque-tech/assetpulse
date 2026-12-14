/* AssetPulse — Privy deposits & withdrawals admin console (cookie + role auth). */
(function () {
  const $ = (s, root = document) => root.querySelector(s);
  const esc = (v) => String(v == null ? '' : v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const money = (n) => Number(n || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const short = (a) => (a ? `${String(a).slice(0, 8)}…${String(a).slice(-6)}` : '—');
  const toast = (msg, bad) => {
    const el = $('#pa-toast');
    el.textContent = msg;
    el.className = 'pa-toast show' + (bad ? ' bad' : '');
    clearTimeout(window.__paToast);
    window.__paToast = setTimeout(() => { el.className = 'pa-toast'; }, 3200);
  };
  async function api(path, opts = {}) {
    const r = await fetch(path, { credentials: 'same-origin', ...opts, headers: { 'content-type': 'application/json', ...(opts.headers || {}) } });
    const j = await r.json().catch(() => null);
    if (!r.ok || !j || j.ok === false) throw new Error((j && (j.error || j.message)) || `Request failed (${r.status})`);
    return j;
  }

  const state = { deposits: [], withdrawals: [], events: [] };

  function renderDeposits() {
    const rows = state.deposits.map((d) => {
      const pending = ['processing', 'pending'].includes(String(d.status));
      const link = d.tx_hash ? `<a href="https://tronscan.org/#/transaction/${encodeURIComponent(d.tx_hash)}" target="_blank" rel="noopener">${esc(short(d.tx_hash))} ↗</a>` : '<span class="pa-dim">no hash</span>';
      return `<tr>
        <td>#${esc(d.id)}<div class="pa-dim">${esc(String(d.created_at || '').slice(0, 16))}</div></td>
        <td>${esc(d.user_email || d.email || '—')}<div class="pa-dim">${esc(d.full_name || '')}</div></td>
        <td><b>$${money(d.usd_value || d.amount)}</b><div class="pa-dim">${d.fiat_amount ? esc(d.currency || '') + ' ' + money(d.fiat_amount) : ''}</div></td>
        <td>${esc(d.payment_method || d.method || '—')}<div class="pa-dim">${esc(d.country || '')} ${d.provider ? '· ' + esc(d.provider) : ''}</div></td>
        <td>${link}</td>
        <td><span class="pa-pill ${esc(d.status)}">${esc(d.status)}</span>${d.onramp_status ? `<div class="pa-dim">${esc(d.onramp_status)}</div>` : ''}</td>
        <td class="pa-actions">${pending ? `<button class="pa-btn ok" data-approve="${esc(d.id)}">Approve</button><button class="pa-btn bad" data-reject="${esc(d.id)}">Reject</button>` : '<span class="pa-dim">settled</span>'}</td>
      </tr>`;
    }).join('');
    $('#pa-deposits').innerHTML = rows || `<tr><td colspan="7" class="pa-empty">No Privy deposits yet.</td></tr>`;
    $('#pa-dep-count').textContent = state.deposits.filter((d) => ['processing', 'pending'].includes(String(d.status))).length;
  }

  function renderWithdrawals() {
    const rows = state.withdrawals.map((w) => {
      const open = ['processing', 'pending', 'approved'].includes(String(w.status));
      return `<tr>
        <td>#${esc(w.id)}<div class="pa-dim">${esc(String(w.created_at || '').slice(0, 16))}</div></td>
        <td>${esc(w.email || '—')}</td>
        <td><b>${money(w.amount)} USDT</b></td>
        <td>${esc(w.network)}<div class="pa-dim pa-mono" title="${esc(w.address)}">${esc(short(w.address))}</div></td>
        <td><span class="pa-pill ${esc(w.status)}">${esc(w.status)}</span>${w.tx_hash ? `<div><a href="${w.network === 'TRON' ? 'https://tronscan.org/#/transaction/' : 'https://etherscan.io/tx/'}${encodeURIComponent(w.tx_hash)}" target="_blank" rel="noopener">${esc(short(w.tx_hash))} ↗</a></div>` : ''}</td>
        <td class="pa-actions">${open ? `<input class="pa-input" data-tx="${esc(w.id)}" placeholder="tx hash after manual send" /><button class="pa-btn" data-sent="${esc(w.id)}">Mark sent</button><button class="pa-btn bad" data-wreject="${esc(w.id)}">Reject</button>` : '<span class="pa-dim">done</span>'}</td>
      </tr>`;
    }).join('');
    $('#pa-withdrawals').innerHTML = rows || `<tr><td colspan="6" class="pa-empty">No Privy withdrawals yet.</td></tr>`;
  }

  function renderEvents() {
    const rows = state.events.map((e) => `<tr>
      <td><a href="https://tronscan.org/#/transaction/${encodeURIComponent(e.tx_hash)}" target="_blank" rel="noopener">${esc(short(e.tx_hash))} ↗</a></td>
      <td>${money(e.amount_usdt)} USDT</td>
      <td class="pa-mono">${esc(short(e.from_address))}</td>
      <td>${e.matched_deposit_id ? `<span class="pa-pill approved">deposit #${esc(e.matched_deposit_id)}</span>` : '<span class="pa-pill pending">unmatched</span>'}</td>
      <td class="pa-dim">${esc(String(e.seen_at || '').slice(0, 16))}</td>
    </tr>`).join('');
    $('#pa-events').innerHTML = rows || `<tr><td colspan="5" class="pa-empty">No USDT transfers detected yet (cron polls the admin TRON wallet every 10 minutes).</td></tr>`;
  }

  async function load() {
    const me = await api('/api/me').catch(() => null);
    if (!me || !me.user) { $('#pa-gate').innerHTML = 'Sign in to the AssetPulse admin account first. <a href="/login?next=/admin/privy">Sign in</a>'; return; }
    if (me.user.role !== 'admin') { $('#pa-gate').innerHTML = 'This console is restricted to administrators.'; return; }
    $('#pa-gate').style.display = 'none';
    $('#pa-console').style.display = 'block';
    const [d, w, e] = await Promise.all([
      api('/api/privy/admin/deposits').catch((x) => ({ deposits: [], error: x.message })),
      api('/api/admin/withdrawals').catch(() => ({ withdrawals: [] })),
      api('/api/privy/admin/chain-events').catch(() => ({ events: [] })),
    ]);
    state.deposits = d.deposits || [];
    state.withdrawals = (w.withdrawals || []).filter((x) => x.privy_user_id);
    state.events = e.events || [];
    renderDeposits(); renderWithdrawals(); renderEvents();
    if (d.error) toast(d.error, true);
  }

  document.addEventListener('click', async (ev) => {
    const a = ev.target.closest('[data-approve]');
    const r = ev.target.closest('[data-reject]');
    const s = ev.target.closest('[data-sent]');
    const wr = ev.target.closest('[data-wreject]');
    if (a || r) {
      const id = (a || r).dataset.approve || (a || r).dataset.reject;
      const action = a ? 'approve' : 'reject';
      if (!confirm(`${action === 'approve' ? 'Approve and credit' : 'Reject'} deposit #${id}?`)) return;
      (a || r).disabled = true;
      try {
        const out = await api('/api/admin/deposits/review', { method: 'POST', body: JSON.stringify({ id: Number(id), action }) });
        toast(out.message || 'Updated.');
        await load();
      } catch (e) { toast(e.message, true); (a || r).disabled = false; }
    }
    if (wr) {
      const id = wr.dataset.wreject;
      if (!confirm(`Reject withdrawal #${id} and return the USDT to the user?`)) return;
      wr.disabled = true;
      try {
        const out = await api('/api/privy/admin/withdrawals/reject', { method: 'POST', body: JSON.stringify({ id: Number(id) }) });
        toast(out.message || 'Rejected.');
        await load();
      } catch (e) { toast(e.message, true); wr.disabled = false; }
      return;
    }
    if (s) {
      const id = s.dataset.sent;
      const input = document.querySelector(`[data-tx="${id}"]`);
      const tx = String(input && input.value || '').trim();
      if (!/^[0-9a-fA-F]{16,128}$/.test(tx)) return toast('Paste the transaction hash first.', true);
      s.disabled = true;
      try {
        const out = await api('/api/privy/admin/withdrawals/sent', { method: 'POST', body: JSON.stringify({ id: Number(id), tx_hash: tx }) });
        toast(out.message || 'Marked sent.');
        await load();
      } catch (e) { toast(e.message, true); s.disabled = false; }
    }
  });

  load();
})();
