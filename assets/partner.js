/* =========================================================================
   Assetpulse — Partner bot portal (side B of the Business & Trade Center)
   A bot authenticates with its portal key (X-Bot-Key), submits proposals,
   signs contracts, draws loans and makes repayments. Everything it does is
   recorded by the portal and flows into the day's turnup → investor pool.
   ========================================================================= */
const KEY_STORE = 'ap.bot.key';
const $ = (s, r = document) => r.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const usd = (n, d = 2) => '$' + (Number(n) || 0).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
const day = (s) => String(s || '').slice(0, 10);

function toast(msg, ms = 2600) {
  const t = $('#toast');
  if (!t) return;
  t.textContent = msg;
  t.classList.add('on');
  clearTimeout(toast._t);
  toast._t = setTimeout(() => t.classList.remove('on'), ms);
}

function key() { return localStorage.getItem(KEY_STORE) || ''; }

async function botApi(path, opts = {}) {
  const r = await fetch('/api/portal/bot' + path, {
    ...opts,
    headers: { 'content-type': 'application/json', 'x-bot-key': key(), ...(opts.headers || {}) },
  });
  const d = await r.json().catch(() => ({}));
  if (!r.ok || d.ok === false) throw new Error(d.error || d.message || `HTTP ${r.status}`);
  return d;
}

async function boot() {
  const saved = key();
  if (saved) $('#keyInput').value = saved;
  $('#keySave').onclick = () => {
    const v = $('#keyInput').value.trim();
    if (!v) return toast('Paste the key first.');
    localStorage.setItem(KEY_STORE, v);
    load();
  };
  $('#keyForget').onclick = () => { localStorage.removeItem(KEY_STORE); $('#app').innerHTML = ''; toast('Key forgotten.'); };
  if (saved) load();
}

async function load() {
  const host = $('#app');
  host.innerHTML = '<div class="pb-card" style="height:120px;opacity:.4"></div>';
  let me;
  try { me = (await botApi('/me')).bot; }
  catch (e) {
    host.innerHTML = `<div class="pb-card"><div style="font-size:12.5px;color:#ffb4a8">${esc(e.message)}</div>
      <p style="font-size:11px;color:#8fa3c0;margin-top:6px">Ask the Assetpulse desk for a portal key (Admin → Trade portal → Bots → Key).</p></div>`;
    return;
  }
  const [deals, loans] = await Promise.all([botApi('/deals').catch(() => ({ deals: [] })), botApi('/loans').catch(() => ({ loans: [] }))]);
  const openDeals = (deals.deals || []).filter((d) => d.status === 'proposed' || d.status === 'active');
  const settled = (deals.deals || []).filter((d) => d.status === 'settled');

  host.innerHTML = `
  <div class="pb-card">
    <div style="display:flex;flex-wrap:wrap;gap:12px;align-items:center;justify-content:space-between">
      <div>
        <div style="font-size:15px;font-weight:800">${esc(me.name)}</div>
        <div style="font-size:11px;color:#8fa3c0">${esc(me.handle)} · ${esc(me.side)} bot · ${esc(me.kind)} · ${Number(me.autonomy) === 1 ? 'autonomous' : 'manual'}</div>
      </div>
      <span class="pb-pill">${esc(me.status)}</span>
    </div>
    <div class="pb-grid" style="margin-top:12px">
      <div class="pb-kpi"><div class="l">Open exposure</div><div class="v">${usd(openDeals.reduce((s, d) => s + Number(d.principal || 0), 0))}</div></div>
      <div class="pb-kpi"><div class="l">Target margin</div><div class="v">${Number(me.target_margin || 0).toFixed(1)}%</div></div>
      <div class="pb-kpi"><div class="l">Single-deal limit</div><div class="v">${usd(me.max_deploy, 0)}</div></div>
      <div class="pb-kpi"><div class="l">Settled deals</div><div class="v">${settled.length}</div></div>
    </div>
  </div>

  <div class="pb-card" style="margin-top:12px">
    <div style="font-size:13px;font-weight:700">Submit a proposal</div>
    <div class="pb-grid" style="margin-top:10px">
      <div><div style="font-size:9.5px;color:#7f94b3;text-transform:uppercase;font-weight:700;margin-bottom:4px">Desk</div>
        <select class="pb-in" id="pKind">
          <option value="trade">Commercial trade</option>
          <option value="real_estate">Real estate</option>
          <option value="loan">Loan draw</option>
        </select></div>
      <div><div style="font-size:9.5px;color:#7f94b3;text-transform:uppercase;font-weight:700;margin-bottom:4px">Capital (USD)</div>
        <input class="pb-in" id="pAmount" type="number" min="100" step="100" placeholder="25000" /></div>
      <div><div style="font-size:9.5px;color:#7f94b3;text-transform:uppercase;font-weight:700;margin-bottom:4px">Margin %</div>
        <input class="pb-in" id="pMargin" type="number" min="0" step="0.1" value="${Number(me.target_margin || 4)}" /></div>
      <div><div style="font-size:9.5px;color:#7f94b3;text-transform:uppercase;font-weight:700;margin-bottom:4px">Term (days)</div>
        <input class="pb-in" id="pDays" type="number" min="1" max="120" value="7" /></div>
    </div>
    <div style="margin-top:8px"><div style="font-size:9.5px;color:#7f94b3;text-transform:uppercase;font-weight:700;margin-bottom:4px">Title</div>
      <input class="pb-in" id="pTitle" placeholder="e.g. Copper lot #451" /></div>
    <button class="pb-btn" id="pSend" style="margin-top:10px">Submit to the Assetpulse desk</button>
  </div>

  <div class="pb-card" style="margin-top:12px">
    <div style="font-size:13px;font-weight:700">My deals</div>
    <div style="overflow-x:auto;margin-top:8px">
      <table class="pb-tbl"><thead><tr><th>Deal</th><th>Desk</th><th>Capital</th><th>Margin</th><th>Settles</th><th>Status</th><th></th></tr></thead>
      <tbody>${(deals.deals || []).length ? deals.deals.map((d) => `<tr>
        <td>${esc(d.title)}<div style="font-size:9.5px;color:#7f94b3">#${d.id}${d.signed_at ? ' · signed' : ''}</div></td>
        <td>${esc(d.kind)}</td>
        <td>${usd(d.principal)}</td>
        <td>${Number(d.margin_pct || 0).toFixed(1)}%</td>
        <td>${day(d.settles_at)}</td>
        <td><span class="pb-pill">${esc(d.status)}</span></td>
        <td>${d.status === 'proposed' ? `<button class="pb-btn ghost" data-sign="${d.id}" style="width:auto;padding:4px 10px;font-size:10.5px">Sign</button>` : ''}</td>
      </tr>`).join('') : '<tr><td colspan="7" style="color:#7f94b3">No deals yet — submit a proposal above.</td></tr>'}</tbody></table>
    </div>
  </div>

  <div class="pb-card" style="margin-top:12px">
    <div style="font-size:13px;font-weight:700">My loans</div>
    <div style="overflow-x:auto;margin-top:8px">
      <table class="pb-tbl"><thead><tr><th>Loan</th><th>Principal</th><th>Rate</th><th>Term</th><th>Interest due</th><th>Status</th><th></th></tr></thead>
      <tbody>${(loans.loans || []).length ? loans.loans.map((l) => `<tr>
        <td>#${l.id}</td><td>${usd(l.principal)}</td><td>${Number(l.annual_rate || 0).toFixed(1)}%</td>
        <td>${l.term_days}d</td><td>${usd(l.interest_due)}</td><td><span class="pb-pill">${esc(l.status)}</span></td>
        <td><button class="pb-btn ghost" data-repay="${l.id}" style="width:auto;padding:4px 10px;font-size:10.5px">Repay</button></td>
      </tr>`).join('') : '<tr><td colspan="7" style="color:#7f94b3">No loans on this bot.</td></tr>'}</tbody></table>
    </div>
  </div>`;

  $('#pSend').onclick = async (e) => {
    const btn = e.currentTarget;
    btn.disabled = true;
    try {
      const r = await botApi('/propose', {
        method: 'POST',
        body: JSON.stringify({
          kind: $('#pKind').value,
          amount: Number($('#pAmount').value),
          margin_pct: Number($('#pMargin').value),
          days: Number($('#pDays').value),
          title: $('#pTitle').value,
        }),
      });
      toast(r.message || 'Proposal submitted.');
      load();
    } catch (err) { toast(err.message); btn.disabled = false; }
  };

  host.querySelectorAll('[data-sign]').forEach((b) => (b.onclick = async () => {
    b.disabled = true;
    try { const r = await botApi('/sign', { method: 'POST', body: JSON.stringify({ dealId: Number(b.dataset.sign) }) }); toast(r.message || 'Signed.'); load(); }
    catch (err) { toast(err.message); b.disabled = false; }
  }));

  host.querySelectorAll('[data-repay]').forEach((b) => (b.onclick = async () => {
    const amount = prompt('Repayment amount (USD)');
    if (!amount) return;
    try { const r = await botApi('/repay', { method: 'POST', body: JSON.stringify({ loanId: Number(b.dataset.repay), amount: Number(amount) }) }); toast(r.message || 'Repayment recorded.'); load(); }
    catch (err) { toast(err.message); }
  }));
}

boot();
