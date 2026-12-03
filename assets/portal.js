/* Users Asset Portal — talks only to /api/portal/*, never renders company data. */
(function () {
  const $ = (s) => document.querySelector(s);
  const $$ = (s) => [...document.querySelectorAll(s)];
  const fmt = (n) => '$' + (Number(n) || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  /* timestamps come back as UTC text in a few shapes ("2026-12-02 19:44:00",
     "…+00", full ISO). Parse them all, so no chart ever prints Invalid Date. */
  const parseWhen = (s) => {
    if (!s) return null;
    let v = String(s).trim();
    if (/^\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}/.test(v)) {
      v = v.replace(' ', 'T').replace(/([+-]\d{2})$/, '$1:00');
      if (!/(Z|[+-]\d{2}:?\d{2})$/.test(v)) v += 'Z';
    }
    const d = new Date(v);
    return isNaN(d.getTime()) ? null : d;
  };
  const dt = (s) => { const d = parseWhen(s); return d ? d.toLocaleString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—'; };
  const TYPES = [['all', 'All'], ['deposit', 'Deposit'], ['withdraw', 'Withdraw'], ['invest', 'Invest'], ['profit', 'Profit'], ['bonus', 'Bonus'], ['referral', 'Referral'], ['swap', 'Swap']];
  const state = { page: 1, type: 'all', asset: 'all', status: 'all', rows: [], pages: 1, overview: null, balance: [] };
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

  function allocationNote(host) {
    let note = host.querySelector('[data-alloc-empty]');
    if (!note) {
      note = document.createElement('div');
      note.setAttribute('data-alloc-empty', '1');
      note.style.cssText = 'display:flex;flex-direction:column;gap:3px;align-items:center;justify-content:center;text-align:center;padding:26px 12px;color:#6b7280';
      note.innerHTML = '<b style="font-size:12px;color:#0f172a">No crypto balance yet</b><span style="font-size:10.5px;line-height:1.5;max-width:220px">Your allocation appears here the moment an approved deposit is credited to your deposit balance.</span>';
      host.appendChild(note);
    }
    note.style.display = 'flex';
  }

  /* Chart.js sizes a canvas from its parent; if that parent is sized by the
     canvas the card grows a little on every refresh. Force a fixed-height box
     even when an older copy of the page HTML is still cached. */
  function chartBox(canvas) {
    if (!canvas) return;
    let style = document.getElementById('ap-chart-box-style');
    if (!style) {
      style = document.createElement('style');
      style.id = 'ap-chart-box-style';
      style.textContent = '.ap-chart-box{position:relative;height:190px;min-height:190px;max-height:190px;overflow:hidden}.ap-chart-box canvas{display:block;width:100%!important;height:100%!important;max-height:190px!important}';
      document.head.appendChild(style);
    }
    const parent = canvas.parentElement;
    if (parent && parent.classList.contains('ap-chart-box')) return;
    const wrap = document.createElement('div');
    wrap.className = 'ap-chart-box';
    parent.insertBefore(wrap, canvas);
    wrap.appendChild(canvas);
  }

  function charts(assets) {
    chartBox($('[data-line]'));
    chartBox($('[data-donut]'));
    /* Account value per day (deposit + capital + WAB + bonus), straight from
       /api/portal/balance-series — not a running sum of this page's rows. */
    const series = state.balance || [];
    const labels = series.map((p) => {
      const d = parseWhen(p.day);
      return d ? d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' }) : String(p.day || '');
    });
    const data = series.map((p) => Number(p.total) || 0);
    const parts = series;
    const lineCanvas = $('[data-line]');
    const lineCard = lineCanvas && (lineCanvas.closest('.ap-card') || lineCanvas.parentElement);
    const lineBoxEl = lineCanvas && lineCanvas.parentElement;
    const hasSeries = series.length > 0;
    const oldNote = lineCard && lineCard.querySelector('[data-line-empty]');
    if (oldNote) oldNote.remove();
    if (lineCanvas) lineCanvas.style.display = hasSeries ? '' : 'none';
    if (!hasSeries && lineBoxEl && !lineBoxEl.querySelector('[data-line-empty]')) {
      const n = document.createElement('div');
      n.setAttribute('data-line-empty', '1');
      n.style.cssText = 'display:flex;align-items:center;justify-content:center;height:100%;text-align:center;padding:0 14px;font-size:11px;color:#6b7280';
      n.textContent = 'Balance history is unavailable right now — refresh in a moment.';
      lineBoxEl.appendChild(n);
    }
    const ctx = $('[data-line]');
    const dctx = $('[data-donut]');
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

    /* Charts live inside fixed-height boxes and are updated in place. Rebuilding
       them (or letting the canvas size its own parent) made the card grow a
       little on every 30-second refresh — the "auto stretching" bug. */
    if (hasSeries && !lineChart) {
      lineChart = new Chart(ctx, {
        type: 'line',
        data: { labels, datasets: [{ label: 'Account value (USD)', data, borderColor: '#1a6def', backgroundColor: 'rgba(26,109,239,.12)', fill: true, tension: .3, pointRadius: 0 }] },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          resizeDelay: 120,
          animation: false,
          interaction: { mode: 'index', intersect: false },
          plugins: {
            legend: { display: false },
            tooltip: {
              callbacks: {
                title: (items) => (items && items[0] ? labels[items[0].dataIndex] : ''),
                label: (c) => {
                  const p = parts[c.dataIndex] || {};
                  return [
                    `Account value ${fmt(c.parsed.y)}`,
                    `deposit ${fmt(p.deposit)} · capital ${fmt(p.capital)}`,
                    `WAB ${fmt(p.wab)} · bonus ${fmt(p.bonus)}`
                  ];
                },
                labelColor: () => ({ borderColor: 'transparent', backgroundColor: 'transparent' })
              }
            }
          },
          scales: {
            x: { ticks: { maxTicksLimit: 6, font: { size: 9 } }, grid: { display: false } },
            y: { ticks: { font: { size: 9 }, callback: (v) => '$' + Number(v).toLocaleString('en-US') }, beginAtZero: true }
          }
        }
      });
    } else if (lineChart) {
      lineChart.data.labels = labels;
      lineChart.data.datasets[0].data = data;
      lineChart.update('none');
    }

    const keys = Object.keys(assets || {});
    const vals = keys.map((k) => Math.max(0, Number(assets[k]) || 0));
    const totalAlloc = vals.reduce((a, b) => a + b, 0);
    const host = dctx.closest('.ap-card') || dctx.parentElement;

    /* the analysis strip under the ring: value, share and a bar per asset */
    const rowsHost = $('[data-alloc-rows]');
    const totalHost = $('[data-alloc-total]');
    if (totalHost) totalHost.textContent = totalAlloc > 0 ? fmt(totalAlloc) : '—';
    if (rowsHost) {
      const colours = { USDT: '#1a6def', BTC: '#f0b429', ETH: '#10b981', TRX: '#8b5cf6', BNB: '#ef4444' };
      rowsHost.innerHTML = totalAlloc > 0
        ? keys.map((k, i) => {
            const share = totalAlloc ? (vals[i] / totalAlloc) * 100 : 0;
            return `<div style="display:flex;align-items:center;gap:8px;padding:4px 0;font-size:11px">
              <span style="width:8px;height:8px;border-radius:99px;background:${colours[k] || '#94a3b8'};flex:none"></span>
              <b style="width:42px">${esc(k)}</b>
              <span style="flex:1;height:5px;border-radius:99px;background:#eef2f8;overflow:hidden"><span style="display:block;height:100%;width:${share.toFixed(1)}%;background:${colours[k] || '#94a3b8'}"></span></span>
              <span class="numeric" style="width:52px;text-align:right;color:#374151">${fmt(vals[i])}</span>
              <span class="numeric" style="width:36px;text-align:right;color:#6b7280">${share.toFixed(1)}%</span>
            </div>`;
          }).join('')
        : '<div style="font-size:10.5px;color:#6b7280;padding-top:4px">No crypto balance yet — the analysis appears when an approved deposit is credited.</div>';
    }

    if (!(totalAlloc > 0)) {
      dctx.style.display = 'none';
      allocationNote(host);
      return;
    }
    if (host) {
      const note = host.querySelector('[data-alloc-empty]');
      if (note) note.style.display = 'none';
    }
    dctx.style.display = '';
    const donutData = keys.map((k) => k + ' · ' + fmt(assets[k]));
    if (!donut) {
      donut = new Chart(dctx, {
        type: 'doughnut',
        data: { labels: donutData, datasets: [{ data: vals, backgroundColor: ['#1a6def', '#f0b429', '#10b981', '#8b5cf6', '#ef4444'], borderWidth: 0 }] },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          resizeDelay: 120,
          animation: false,
          plugins: {
            legend: { position: 'bottom', labels: { font: { size: 9 }, boxWidth: 10 } },
            tooltip: { callbacks: { label: (c) => `${c.label} · ${totalAlloc ? Math.round((c.parsed / totalAlloc) * 100) : 0}%` } }
          },
          cutout: '62%'
        }
      });
    } else {
      donut.data.labels = donutData;
      donut.data.datasets[0].data = vals;
      donut.update('none');
    }
  }

  async function load(keepPage) {
    if (!keepPage) state.page = 1;
    const p = new URLSearchParams({ page: state.page, limit: 20, type: state.type, asset: state.asset, q: $('[data-q]').value.trim() });
    if ($('[data-after]').value) p.set('after', $('[data-after]').value);
    if ($('[data-before]').value) p.set('before', $('[data-before]').value);
    const [ov, tx, bs] = await Promise.all([
      api('/api/portal/overview'),
      api('/api/portal/transactions?' + p),
      api('/api/portal/balance-series?days=30').catch(() => null)
    ]);
    state.overview = ov; state.rows = tx.transactions; state.pages = Math.max(1, tx.pages);
    state.balance = (bs && bs.series) || state.balance || [];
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
