/* Users Asset Portal — talks only to /api/portal/*, never renders company data. */
(function () {
  const $ = (s) => document.querySelector(s);
  const $$ = (s) => [...document.querySelectorAll(s)];
  const fmt = (n) => '$' + (Number(n) || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const dt = (s) => { if (!s) return '—'; const norm = String(s).replace(' ', 'T').replace(/([+-]\d{2})$/, '$1:00'); const d = new Date(norm); return isNaN(d) ? '—' : d.toLocaleString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }); };
  const TYPES = [['all', 'All'], ['deposit', 'Deposit'], ['withdraw', 'Withdraw'], ['invest', 'Invest'], ['profit', 'Profit'], ['bonus', 'Bonus'], ['referral', 'Referral'], ['swap', 'Swap']];
  const state = { page: 1, type: 'all', asset: 'all', status: 'all', rows: [], pages: 1, overview: null };
  let lineChart = null, donut = null;

  async function api(path) {
    path += (path.includes('?') ? '&' : '?') + 't=' + Date.now();
    const r = await fetch(path, { credentials: 'same-origin', cache: 'no-store', headers: { accept: 'application/json' } });
    const d = await r.json().catch(() => ({}));
    if (!r.ok || d.ok === false) throw new Error(d.error || 'Something went wrong, try again');
    return d;
  }

  function cards() {
    const m = state.overview.mine;
    const items = [
      ['My total balance', fmt(m.total_balance)],
      ['My total deposited', fmt(m.total_deposited)],
      ['My total withdrawn', fmt(m.total_withdrawn)],
      ['My total profit', fmt(m.total_profit)],
      ['My active investments', String(m.active_investments)],
    ];
    $('[data-cards]').innerHTML = items.map(([k, v]) => `<div class="ap-card"><div class="ap-k">${k}</div><div class="ap-v">${v}</div></div>`).join('');
    const assets = m.assets || {};
    const prog = state.overview.progress || {};
    $('[data-progress]').innerHTML = `Deployed capital <b>${fmt(prog.deployed_capital)}</b> · live`;
    $('[data-pool]').innerHTML = `${fmt(prog.investor_pool)} <span style="color:#6b7280;font-weight:500">· day ${esc(prog.pool_day || '—')}</span>`;
    return assets;
  }

  function paintRows() {
    let rows = state.rows;
    if (state.status !== 'all') rows = rows.filter((r) => r.status === state.status);
    $('[data-rows]').innerHTML = rows.length ? rows.map((r) => `
      <div class="ap-row" data-tx="${esc(r.id)}" style="cursor:pointer">
        <span class="ap-id">${esc(r.id)}</span>
        <span style="flex:1;min-width:0"><b style="text-transform:capitalize">${esc(r.type)}</b><div style="color:#6b7280;font-size:11px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(r.note_public || '')}</div></span>
        <span class="${r.direction === 'IN' ? 'in' : 'out'}" style="white-space:nowrap">${r.direction === 'IN' ? '+' : '-'}${fmt(r.amount)} <span style="font-size:10px;color:#6b7280">${esc(r.asset)}</span></span>
        <span class="ap-badge b-${esc(r.status)}">${esc(r.status)}</span>
        <span style="width:110px;text-align:right;color:#6b7280;font-size:10.5px">${dt(r.created_at)}</span>
      </div>`).join('') : '<p style="padding:14px;color:#6b7280;font-size:12px">No transactions for these filters.</p>';
    $$('[data-tx]').forEach((el) => (el.onclick = () => openDetail(el.dataset.tx)));
    $('[data-pageinfo]').textContent = `Page ${state.page} of ${state.pages}`;
  }

  async function openDetail(id) {
    try {
      const d = await api('/api/portal/transaction/' + encodeURIComponent(id));
      const t = d.transaction;
      $('[data-detail]').innerHTML = `
        <div style="display:flex;justify-content:space-between;padding:5px 0"><span style="color:#6b7280">Transaction ID</span><b class="ap-id">${esc(t.id)}</b></div>
        <div style="display:flex;justify-content:space-between;padding:5px 0"><span style="color:#6b7280">Type</span><b style="text-transform:capitalize">${esc(t.type)}</b></div>
        <div style="display:flex;justify-content:space-between;padding:5px 0"><span style="color:#6b7280">Amount</span><b class="${t.direction === 'IN' ? 'in' : 'out'}">${t.direction === 'IN' ? '+' : '-'}${fmt(t.amount)} ${esc(t.asset)}</b></div>
        <div style="display:flex;justify-content:space-between;padding:5px 0"><span style="color:#6b7280">Fee</span><b>${fmt(t.fee)}</b></div>
        <div style="display:flex;justify-content:space-between;padding:5px 0"><span style="color:#6b7280">Date</span><b>${dt(t.created_at)}</b></div>
        <div style="display:flex;justify-content:space-between;padding:5px 0"><span style="color:#6b7280">Status</span><b style="text-transform:capitalize">${esc(t.status)}</b></div>
        <div style="padding:5px 0"><div style="color:#6b7280">Note</div><div>${esc(t.note_public || '—')}</div></div>
        <button class="btn btn-ghost btn-sm" style="margin-top:8px" data-copy>Copy transaction ID</button>`;
      $('[data-modal]').classList.add('on');
      $('[data-copy]').onclick = async () => { try { await navigator.clipboard.writeText(t.id); $('[data-copy]').textContent = 'Copied ✓'; } catch (_) {} };
    } catch (e) { alert(e.message); }
  }

  function charts(assets) {
    const rows = [...state.rows].reverse();
    let running = 0;
    const labels = rows.map((r) => new Date(String(r.created_at).replace(' ', 'T')).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' }));
    const data = rows.map((r) => { running += r.direction === 'IN' ? r.amount : -r.amount; return running; });
    const ctx = $('[data-line]'); const dctx = $('[data-donut]');
    if (!window.Chart) {
      /* the chart library is loaded async; draw as soon as it is ready */
      if (!window.__apChartWait) {
        window.__apChartWait = true;
        const draw = () => { window.__apChartAssets = assets; if (window.Chart) charts(window.__apChartAssets); };
        window.addEventListener('ap-chart-ready', draw);
        window.addEventListener('load', draw, { once: true });
      }
      return;
    }
    if (window.Chart) {
      if (lineChart) lineChart.destroy();
      lineChart = new Chart(ctx, { type: 'line', data: { labels, datasets: [{ label: 'Balance (USD)', data, borderColor: '#1a6def', backgroundColor: 'rgba(26,109,239,.12)', fill: true, tension: .3, pointRadius: 0 }] }, options: { plugins: { legend: { display: false } }, scales: { x: { ticks: { maxTicksLimit: 6, font: { size: 9 } } }, y: { ticks: { font: { size: 9 } } } } } });
      if (donut) donut.destroy();
      donut = new Chart(dctx, { type: 'doughnut', data: { labels: Object.keys(assets), datasets: [{ data: Object.values(assets).map((v, i) => (i === 0 ? v : v)), backgroundColor: ['#1a6def', '#f0b429', '#10b981', '#8b5cf6'], borderWidth: 0 }] }, options: { plugins: { legend: { position: 'bottom', labels: { font: { size: 9 } } } }, cutout: '62%' } });
    }
  }

  async function load(keepPage) {
    if (!keepPage) state.page = 1;
    const p = new URLSearchParams({ page: state.page, limit: 20, type: state.type, asset: state.asset, q: $('[data-q]').value.trim() });
    if ($('[data-after]').value) p.set('after', $('[data-after]').value);
    if ($('[data-before]').value) p.set('before', $('[data-before]').value);
    const [ov, tx] = await Promise.all([api('/api/portal/overview'), api('/api/portal/transactions?' + p)]);
    state.overview = ov; state.rows = tx.transactions; state.pages = Math.max(1, tx.pages);
    const assets = cards(); paintRows(); charts(assets);
  }

  $('[data-types]').innerHTML = TYPES.map(([k, l], i) => `<button class="ap-tab ${i === 0 ? 'on' : ''}" data-type="${k}">${l}</button>`).join('');
  $$('[data-type]').forEach((b) => (b.onclick = () => { $$('[data-type]').forEach((x) => x.classList.remove('on')); b.classList.add('on'); state.type = b.dataset.type; load(); }));
  $('[data-apply]').onclick = () => { state.asset = $('[data-asset]').value; state.status = $('[data-status]').value; load(); };
  $('[data-refresh]').onclick = () => load(true);
  $('[data-prev]').onclick = () => { if (state.page > 1) { state.page--; load(true); } };
  $('[data-next]').onclick = () => { if (state.page < state.pages) { state.page++; load(true); } };
  $('[data-close]').onclick = () => $('[data-modal]').classList.remove('on');
  $('[data-modal]').onclick = (e) => { if (e.target === $('[data-modal]')) $('[data-modal]').classList.remove('on'); };

  api('/api/me').then((d) => {
    if (!d.user) return location.replace('/login');
    const wantType = (new URLSearchParams(location.search).get('type') || '').toLowerCase();
    if (['deposit','withdraw','invest','profit','bonus','referral','swap','transfer'].includes(wantType)) {
      state.type = wantType;
      const tab = document.querySelector('[data-type="' + (wantType === 'transfer' ? 'all' : wantType) + '"]');
      if (tab) { document.querySelectorAll('[data-type]').forEach((x) => x.classList.remove('on')); tab.classList.add('on'); }
    }
    const deep = new URLSearchParams(location.search).get('tx');
    load().then(() => { if (deep) openDetail(deep).catch(() => {}); }).catch((e) => { $('[data-rows]').innerHTML = '<p style="padding:14px;color:#b42318;font-size:12px">' + esc(e.message) + '</p>'; });
    setInterval(() => { if (!document.hidden) load(true).catch(() => {}); }, 30000);
  }).catch(() => location.replace('/login'));
})();
