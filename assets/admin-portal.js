/* Admin asset portal — role checked server-side; UI also refuses non-admins. */
(function () {
  const $ = (s) => document.querySelector(s);
  const $$ = (s) => [...document.querySelectorAll(s)];
  const fmt = (n) => '$' + (Number(n) || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const dt = (s) => { if (!s) return '—'; const norm = String(s).replace(' ', 'T').replace(/([+-]\d{2})$/, '$1:00'); const d = new Date(norm); return isNaN(d) ? '—' : d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }); };
  async function api(path, opts) {
    if (!opts || !opts.method || opts.method === 'GET') path += (path.includes('?') ? '&' : '?') + 't=' + Date.now();
    const r = await fetch(path, Object.assign({ credentials: 'same-origin', cache: 'no-store', headers: { 'content-type': 'application/json', accept: 'application/json' } }, opts || {}));
    const d = await r.json().catch(() => ({}));
    if (!r.ok || d.ok === false) throw new Error(d.error || 'Something went wrong, try again');
    return d;
  }

  async function load() {
    const [ov, live] = await Promise.all([api('/api/admin/portal-overview'), api('/api/admin/portal-live')]);
    const t = ov.totals || {};
    $('[data-totals]').innerHTML = [['Total users', t.users], ['Platform assets', fmt(t.platform_assets)], ['Deposits today', fmt(t.deposits_today)], ['Withdrawals today', fmt(t.withdrawals_today)]]
      .map(([k, v]) => `<div class="card"><div class="k">${k}</div><div class="v">${v}</div></div>`).join('');
    $('[data-pending]').innerHTML = (ov.pending_withdrawals || []).length ? (ov.pending_withdrawals || []).map((w) => `<div style="display:flex;gap:8px;align-items:center;justify-content:space-between;border-bottom:1px solid #eef2f7;padding:7px 0;font-size:11.5px"><span>${esc(w.full_name)} · ${fmt(w.amount)} · ${esc(w.network || '')}</span><span><button class="btn btn-green btn-sm" data-ok="${w.id}">Approve</button> <button class="btn btn-ghost btn-sm" data-no="${w.id}">Reject</button></span></div>`).join('') : '<p style="font-size:11.5px;color:#6b7280">None pending.</p>';
    $$('[data-ok]').forEach((b) => (b.onclick = async () => { await api('/api/admin/withdrawals/review', { method: 'POST', body: JSON.stringify({ id: +b.dataset.ok, action: 'approve' }) }); load(); }));
    $$('[data-no]').forEach((b) => (b.onclick = async () => { await api('/api/admin/withdrawals/review', { method: 'POST', body: JSON.stringify({ id: +b.dataset.no, action: 'reject' }) }); load(); }));
    $('[data-live]').innerHTML = (live.feed || []).slice(0, 20).map((f) => `<div style="display:flex;gap:8px;justify-content:space-between;border-bottom:1px solid #eef2f7;padding:6px 0;font-size:11px"><span class="mono">${esc(f.id)}</span><span style="flex:1">${esc(f.user)} <span style="color:#6b7280">${esc(f.email)}</span> · ${esc(f.type)}</span><span class="${f.direction === 'IN' ? 'in' : 'out'}">${f.direction === 'IN' ? '+' : '-'}${fmt(f.amount)}</span><span style="color:#6b7280">${dt(f.created_at)}</span></div>`).join('');
    await loadUsers('');
  }

  async function loadUsers(q) {
    const d = await api('/api/admin/portal-users?q=' + encodeURIComponent(q));
    $('[data-users]').innerHTML = (d.users || []).map((u) => `<tr data-user-id="${u.id}" style="cursor:pointer">
      <td>${esc(u.full_name)}</td><td>${esc(u.email)}</td><td class="mono">#${u.id}</td>
      <td>${fmt(u.balance)}</td><td>${fmt(u.deposited)}</td><td>${fmt(u.withdrawn)}</td>
      <td>${dt(u.last_active)}</td><td>${esc(u.status || 'active')}</td></tr>`).join('');
    $$('[data-user-id]').forEach((tr) => (tr.onclick = () => openUser(tr.dataset.userId)));
  }

  async function openUser(id) {
    const d = await api('/api/admin/portal-user/' + id);
    const u = d.user;
    $('[data-user]').innerHTML = `
      <div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap">
        <div><b>${esc(u.full_name)}</b><div style="font-size:11px;color:#6b7280">${esc(u.email)} · #${u.id} · joined ${dt(u.created_at)}</div></div>
        <div style="font-size:13px"><b>${fmt(d.balance)}</b><div class="k">balance</div></div>
      </div>
      <div style="margin-top:10px;padding:10px;background:#fff7e6;border:1px solid #f0d9a8;border-radius:10px">
        <div class="k">Admin only — never sent to the user</div>
        <div style="display:grid;gap:8px;grid-template-columns:1fr 1fr;margin-top:8px">
          <div><label class="field-label">KYC</label><select class="field" data-f-kyc>${['pending','verified','rejected'].map((k) => `<option ${u.kyc_status === k ? 'selected' : ''}>${k}</option>`).join('')}</select></div>
          <div><label class="field-label">Risk flag</label><select class="field" data-f-risk>${['normal','watch','high'].map((k) => `<option ${u.risk_flag === k ? 'selected' : ''}>${k}</option>`).join('')}</select></div>
          <div><label class="field-label">Withdrawals</label><select class="field" data-f-frozen><option value="0" ${!u.withdraw_frozen ? 'selected' : ''}>Active</option><option value="1" ${u.withdraw_frozen ? 'selected' : ''}>Frozen</option></select></div>
          <div><label class="field-label">Internal notes</label><input class="field" data-f-notes value="${esc(u.admin_notes || '')}" /></div>
        </div>
        <div style="display:flex;gap:8px;margin-top:10px"><button class="btn btn-dark btn-sm" data-save>Save admin fields</button><a class="btn btn-ghost btn-sm" href="/api/admin/portal-export?userId=${u.id}" download>Export this user</a></div>
      </div>
      <div style="margin-top:12px"><div class="k">Transactions (${d.total})</div>
        <div style="margin-top:6px">${(d.transactions || []).map((t) => `<div style="display:flex;justify-content:space-between;border-bottom:1px solid #eef2f7;padding:6px 0;font-size:11.5px"><span class="mono">${esc(t.id)}</span><span style="flex:1;padding:0 8px">${esc(t.type)} · ${esc(t.note_public)}</span><b class="${t.direction === 'IN' ? 'in' : 'out'}">${t.direction === 'IN' ? '+' : '-'}${fmt(t.amount)}</b><span style="width:90px;text-align:right;color:#6b7280">${dt(t.created_at)}</span></div>`).join('')}</div></div>`;
    $('[data-sheet]').classList.add('on');
    $('[data-save]').onclick = async () => {
      await api('/api/admin/portal-user/' + u.id + '/flags', { method: 'POST', body: JSON.stringify({ kyc_status: $('[data-f-kyc]').value, risk_flag: $('[data-f-risk]').value, withdraw_frozen: $('[data-f-frozen]').value === '1', admin_notes: $('[data-f-notes]').value }) });
      $('[data-save]').textContent = 'Saved ✓';
      setTimeout(() => ($('[data-save]').textContent = 'Save admin fields'), 1200);
    };
  }

  $('[data-search]').onclick = () => loadUsers($('[data-q]').value.trim());
  $('[data-q]').onkeydown = (e) => { if (e.key === 'Enter') loadUsers($('[data-q]').value.trim()); };
  $('[data-close]').onclick = () => $('[data-sheet]').classList.remove('on');
  $('[data-sheet]').onclick = (e) => { if (e.target === $('[data-sheet]')) $('[data-sheet]').classList.remove('on'); };

  api('/api/me').then((d) => {
    if (!d.user || d.user.role !== 'admin') return location.replace('/login');
    load().catch((e) => alert(e.message));
  }).catch(() => location.replace('/login'));
})();
