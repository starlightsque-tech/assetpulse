import{api as b,toast as v,esc as r,fmtUSD as i,dateShort as y}from"./app.js?v=75";const d=(t,a=document)=>a.querySelector(t),h=(t,a=document)=>[...a.querySelectorAll(t)],T=t=>`<span class="${{proposed:"badge-on",active:"badge-live",settled:"badge-live",cancelled:"badge-warn",repaid:"badge-live",due:"badge-warn",verified:"badge-live",loss:"badge-warn"}[t]||"badge-on"}">${r(String(t).replace(/_/g," "))}</span>`,x=(t,a,p="",s="")=>`<div class="card p-4"><div class="label-xs">${r(t)}</div>
     <div class="display mt-1.5 text-[20px] font-bold numeric ${s}">${a}</div>
     <div class="mt-0.5 text-[10.5px] text-muted">${p}</div></div>`,O={trade:"Trade",real_estate:"Real estate",loan:"Loan"},N={trade_merchant:"Trade merchant",real_estate:"Real estate",lender:"Lender",borrower:"Borrower"};export async function renderBook(t,a="desk"){t.innerHTML='<div class="h-40 skeleton"></div>';const p="/api/admin/book";let s;try{s=await P(p,a)}catch(o){t.innerHTML=`<div class="card p-4"><h2 class="display text-[13.5px] font-bold">Trade book</h2>
      <p class="mt-1 text-[12px] text-red-600">${r(o.message)}</p>
      <p class="mt-2 text-[11px] text-muted">The book database is separate from the investor database. If this is the first run, apply <code>schema_book.sql</code> to the <code>assetpulse_book</code> D1 database.</p></div>`;return}t.innerHTML=`
    <div class="space-y-3">
      <div class="card p-4">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 class="display text-[13.5px] font-bold">Business &amp; Trade Center \u2014 internal book</h2>
            <p class="mt-0.5 text-[11px] text-muted">Real deal and treasury bookkeeping on its own database. Independent of investor balances: no deposits, withdrawals or payouts are posted here.</p>
          </div>
          <div class="flex flex-wrap gap-1.5">
            <button class="btn ${a==="desk"?"btn-dark":"btn-ghost"} btn-sm" data-btab="desk">Deal desk</button>
            <button class="btn ${a==="loans"?"btn-dark":"btn-ghost"} btn-sm" data-btab="loans">Loans</button>
            <button class="btn ${a==="treasury"?"btn-dark":"btn-ghost"} btn-sm" data-btab="treasury">Treasury</button>
            <button class="btn ${a==="ledger"?"btn-dark":"btn-ghost"} btn-sm" data-btab="ledger">Ledger &amp; feed</button>
          </div>
        </div>
      </div>
      <div data-bbody></div>
    </div>`,h("[data-btab]").forEach(o=>o.onclick=()=>renderBook(t,o.dataset.btab));const e=d("[data-bbody]",t);e.innerHTML=a==="treasury"?j(s):a==="loans"?D(s):a==="ledger"?L(s):R(s),A(t,a,s,p)}async function P(t,a){const p={desk:["overview","partners","deals","portal"],loans:["loans","partners","portal"],treasury:["overview","runs","turnup","portal"],ledger:["turnup","feed","audit","runs"]}[a]||["overview"],s=await Promise.all(p.map(e=>b(`${t}/${e}`).then(o=>[e,o])));return Object.fromEntries(s)}function R(t){const a=t.overview||{},p=t.deals?.deals||[],s=t.partners?.partners||[];return`
    <div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      ${x("Capital deployed",i(a.capital_deployed||0),`${a.active_deals||0} active \xB7 ${a.proposed_deals||0} proposed`)}
      ${x("Active deals value",i(a.active_deals_value||0),`loan book ${i(a.loan_book||0)}`)}
      ${x("Open cycle turnup",i(a.cycle?.gross_in||0),`${a.cycle?.date||"\u2014"} \xB7 fees ${i(a.cycle?.fees||0)}`)}
      ${x("Open cycle net PnL",i(a.cycle?.net_pnl||0),(a.cycle?.net_pnl||0)>=0?"positive cycle":"loss cycle",(a.cycle?.net_pnl||0)<0?"text-red-600":"")}
    </div>

    ${C(t.portal)}

    <div class="mt-3 grid gap-3 lg:grid-cols-2">
      <div class="card p-4">
        <h2 class="display text-[13px] font-bold">Record a deal</h2>
        <p class="mt-0.5 text-[11px] text-muted">Commercial trade, real-estate deal or loan contract.</p>
        <form data-deal-form class="mt-2">
          <label class="field-label">Counterparty</label>
          <select class="field" data-f-partner required>
            ${s.map(e=>`<option value="${e.id}">${r(e.name)} \xB7 ${r(e.bot_handle)}</option>`).join("")||'<option value="">Add a partner first</option>'}
          </select>
          <div class="grid gap-2 sm:grid-cols-2">
            <div>
              <label class="field-label">Desk</label>
              <select class="field" data-f-kind>
                <option value="trade">Commercial trade</option>
                <option value="real_estate">Real estate</option>
                <option value="loan">Loan contract</option>
              </select>
            </div>
            <div>
              <label class="field-label">Capital deployed (USD)</label>
              <input class="field numeric" type="number" min="1" step="1" value="50000" data-f-principal required />
            </div>
          </div>
          <label class="field-label">Title</label>
          <input class="field" data-f-title placeholder="Copper parcel \u2014 400t Rotterdam" maxlength="160" required />
          <div class="grid gap-2 sm:grid-cols-3">
            <div><label class="field-label">Expected margin %</label><input class="field numeric" type="number" step="0.1" value="4.5" data-f-margin /></div>
            <div><label class="field-label">Fee (USD)</label><input class="field numeric" type="number" min="0" step="1" value="500" data-f-fee /></div>
            <div><label class="field-label">Settles in (days)</label><input class="field numeric" type="number" min="1" max="365" value="30" data-f-days /></div>
          </div>
          <div class="mt-3 flex items-center gap-2">
            <button class="btn btn-dark btn-sm" type="submit">Record deal</button>
            <span class="text-[11px] text-red-600" data-deal-err></span>
          </div>
        </form>
      </div>

      <div class="card p-4">
        <h2 class="display text-[13px] font-bold">Counterparties</h2>
        <form data-partner-form class="mt-2">
          <div class="grid gap-2 sm:grid-cols-2">
            <div><label class="field-label">Name</label><input class="field" data-p-name placeholder="Meridian Commodities" maxlength="120" required /></div>
            <div><label class="field-label">Handle</label><input class="field" data-p-handle placeholder="bot.meridian" maxlength="60" /></div>
          </div>
          <div class="grid gap-2 sm:grid-cols-2">
            <div>
              <label class="field-label">Type</label>
              <select class="field" data-p-kind>
                ${Object.entries(N).map(([e,o])=>`<option value="${e}">${o}</option>`).join("")}
              </select>
            </div>
            <div class="flex items-end"><button class="btn btn-ghost btn-sm w-full" type="submit">Add counterparty</button></div>
          </div>
          <span class="text-[11px] text-red-600" data-partner-err></span>
        </form>
        <div class="mt-3 divide-y divide-line">
          ${s.map(e=>`<div class="flex items-center justify-between gap-2 py-2 text-[11.5px]">
            <div><b>${r(e.name)}</b><div class="text-[10px] text-muted">${r(e.bot_handle)} \xB7 ${r(N[e.kind]||e.kind)}</div></div>
            <div class="text-right"><div class="numeric">${i(e.deployed||0)}</div><div class="text-[10px] text-muted">${e.deals} deal(s)</div></div>
          </div>`).join("")||'<p class="py-2 text-[11px] text-muted">No counterparties yet.</p>'}
        </div>
      </div>
    </div>

    <div class="card p-4 mt-3">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <h2 class="display text-[13px] font-bold">Deal book</h2>
        <div class="flex gap-1.5">
          <button class="btn btn-ghost btn-sm" data-run-desk>Run desk cycle</button>
        </div>
      </div>
      <div class="table-wrap mt-2">
        <table class="data">
          <thead><tr><th>#</th><th>Counterparty</th><th>Desk</th><th>Contract</th><th class="text-right">Capital</th><th class="text-right">Margin</th><th>Settles</th><th>Status</th><th></th></tr></thead>
          <tbody>
            ${p.map(e=>`<tr>
              <td class="numeric">${e.id}</td>
              <td>${r(e.partner_name)}<div class="text-[10px] text-muted">${r(e.bot_handle)}</div></td>
              <td class="text-[11px]">${r(O[e.kind]||e.kind)}</td>
              <td class="text-[11px]">${r(e.title)}</td>
              <td class="text-right numeric">${i(e.principal,0)}</td>
              <td class="text-right numeric">${Number(e.margin_pct).toFixed(1)}%</td>
              <td class="text-[10.5px]">${y(e.settles_at)}</td>
              <td>${T(e.status)}${e.realized_pnl!==null&&e.realized_pnl!==void 0?`<div class="text-[10px] ${Number(e.realized_pnl)<0?"text-red-600":"text-muted"}">${Number(e.realized_pnl)>=0?"+":""}${i(e.realized_pnl)}</div>`:""}</td>
              <td class="text-right"><div class="flex justify-end gap-1">
                ${e.status==="proposed"?`<button class="btn btn-ghost btn-sm" data-sign="${e.id}">Sign</button>`:""}
                ${e.status==="active"?`<button class="btn btn-dark btn-sm" data-settle="${e.id}">Settle</button>`:""}
              </div></td>
            </tr>`).join("")||'<tr><td colspan="9" class="py-3 text-center text-[11px] text-muted">No deals recorded yet.</td></tr>'}
          </tbody>
        </table>
      </div>
    </div>`}function C(t){const a=Number(t?.balance||0),p=t?.entries||[];return`<div class="card p-4 mt-3">
    <div class="flex flex-wrap items-start justify-between gap-2">
      <div>
        <h2 class="display text-[13px] font-bold">Portal balance</h2>
        <p class="mt-0.5 text-[11px] text-muted">The desk's own working capital. Top it up here; the bots deploy it into deals and loans, and settlements pay it back. It is not investor money.</p>
      </div>
      <div class="text-right">
        <div class="display text-[22px] font-bold numeric ${a<0?"text-red-600":""}">${i(a)}</div>
        <div class="text-[10px] text-muted">available to deploy</div>
      </div>
    </div>
    <form data-topup-form class="mt-3 flex flex-wrap items-end gap-2">
      <div style="min-width:170px;flex:0 0 auto"><label class="field-label">Top-up amount (USD)</label><input class="field numeric" type="number" min="100" step="100" placeholder="250000" data-topup-amount required /></div>
      <div style="flex:1 1 220px"><label class="field-label">Reference / note</label><input class="field" placeholder="Treasury transfer \u2014 ref 8842" data-topup-note maxlength="200" /></div>
      <div style="flex:0 0 auto"><button class="btn btn-dark btn-sm" type="submit">Add to portal</button></div>
      <span class="text-[11px] text-red-600 sm:col-span-3" data-topup-err></span>
    </form>
    <div class="mt-3 divide-y divide-line">
      ${p.slice(0,6).map(s=>`<div class="flex items-center justify-between gap-2 py-1.5 text-[11px]">
        <span>${r(String(s.kind).replace(/_/g," "))}${s.ref_id?` <span class="text-muted">#${s.ref_id}</span>`:""}<div class="text-[10px] text-muted">${y(s.created_at)} \xB7 ${r(s.created_by||"")}</div></span>
        <span class="numeric ${s.amount<0?"text-red-600":"text-green"}">${s.amount>=0?"+":""}${i(s.amount)}</span>
      </div>`).join("")||'<p class="py-2 text-[11px] text-muted">No portal movements yet \u2014 add working capital to start deploying.</p>'}
    </div>
  </div>`}function D(t){const a=t.loans?.loans||[],p=t.partners?.partners||[];return`
    ${C(t.portal)}
    <div class="grid gap-3 lg:grid-cols-2">
      <div class="card p-4">
        <h2 class="display text-[13px] font-bold">Record a loan</h2>
        <form data-loan-form class="mt-2">
          <label class="field-label">Borrower</label>
          <select class="field" data-l-partner required>
            ${p.map(s=>`<option value="${s.id}">${r(s.name)} \xB7 ${r(N[s.kind]||s.kind)}</option>`).join("")||'<option value="">Add a counterparty first</option>'}
          </select>
          <div class="grid gap-2 sm:grid-cols-3">
            <div><label class="field-label">Principal</label><input class="field numeric" type="number" min="1" step="1" value="50000" data-l-principal required /></div>
            <div><label class="field-label">Annual rate %</label><input class="field numeric" type="number" step="0.1" min="0.1" max="60" value="9" data-l-rate required /></div>
            <div><label class="field-label">Term (days)</label><input class="field numeric" type="number" min="1" max="730" value="90" data-l-term required /></div>
          </div>
          <label class="field-label">Purpose</label>
          <input class="field" data-l-purpose placeholder="SME receivables line" maxlength="200" />
          <div class="mt-3 flex items-center gap-2">
            <button class="btn btn-dark btn-sm" type="submit">Record loan</button>
            <span class="text-[11px] text-red-600" data-loan-err></span>
          </div>
        </form>
      </div>
      <div class="card p-4">
        <h2 class="display text-[13px] font-bold">Interest accrual</h2>
        <p class="mt-1 text-[11px] leading-relaxed text-muted">Active loans accrue <b>principal \xD7 annual rate \xF7 365</b> per day. Accrual is written once per loan per business day, so re-running it cannot double-count.</p>
        <button class="btn btn-ghost btn-sm mt-3" data-accrue>Accrue today's interest</button>
      </div>
    </div>

    <div class="card p-4 mt-3">
      <h2 class="display text-[13px] font-bold">Loan book</h2>
      <div class="table-wrap mt-2">
        <table class="data">
          <thead><tr><th>#</th><th>Borrower</th><th class="text-right">Principal</th><th class="text-right">Rate</th><th>Term</th><th class="text-right">Repaid</th><th>Status</th><th></th></tr></thead>
          <tbody>
            ${a.map(s=>`<tr>
              <td class="numeric">${s.id}</td>
              <td>${r(s.partner_name)}<div class="text-[10px] text-muted">${r(s.purpose||"")}</div></td>
              <td class="text-right numeric">${i(s.principal,0)}</td>
              <td class="text-right numeric">${Number(s.annual_rate).toFixed(1)}%</td>
              <td class="text-[11px]">${s.term_days}d</td>
              <td class="text-right numeric">${i(s.repaid||0)}</td>
              <td>${T(s.status)}</td>
              <td class="text-right"><button class="btn btn-ghost btn-sm" data-repay="${s.id}" data-outstanding="${Number(s.interest_outstanding||0)}">Repay interest</button></td>
            </tr>`).join("")||'<tr><td colspan="8" class="py-3 text-center text-[11px] text-muted">No loans recorded yet.</td></tr>'}
          </tbody>
        </table>
      </div>
    </div>`}function j(t){const a=t.overview||{},p=t.runs?.runs||[],s=t.turnup?.rows||[],e=a.buckets||{},o=Math.max(0,Number(a.cycle?.net_pnl||0));return`
    <div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      ${x("Capital deployed",i(a.capital_deployed||0),`${a.active_deals||0} active contract(s)`)}
      ${x("Open cycle net PnL",i(a.cycle?.net_pnl||0),`${a.cycle?.date||"\u2014"} \xB7 gross ${i(a.cycle?.gross_in||0)}`)}
      ${x("Reserve coverage",`${((a.reserve_coverage||0)*100).toFixed(2)}%`,"buffers \xF7 deployed capital")}
      ${x("Portal balance",i(t.portal?.balance||0),"desk working capital, topped up by admin")}
    </div>

    <div class="grid gap-3 sm:grid-cols-3 mt-3">
      ${x("Liquidity reserve",i(e.reserve||0),`${Number(a.ratios?.reserve||0).toFixed(0)}% of net PnL`)}
      ${x("Company treasury",i(e.treasury||0),`${Number(a.ratios?.treasury||0).toFixed(0)}% of net PnL`)}
      ${x("Redeployment pool",i(e.redeploy||0),`${Number(a.ratios?.redeploy||0).toFixed(0)}% of net PnL`)}
    </div>

    <div class="grid gap-3 lg:grid-cols-2 mt-3">
      <div class="card p-4">
        <h2 class="display text-[13px] font-bold">Settlement ratios</h2>
        <p class="mt-0.5 text-[11px] text-muted">Applied to each cycle when it closes. Must total 100%.</p>
        <form data-ratio-form class="mt-2">
          <div class="grid gap-2 sm:grid-cols-3">
            <div><label class="field-label">Reserve %</label><input class="field numeric" type="number" min="0" max="100" step="1" value="${Number(a.ratios?.reserve||0)}" data-r-reserve /></div>
            <div><label class="field-label">Treasury %</label><input class="field numeric" type="number" min="0" max="100" step="1" value="${Number(a.ratios?.treasury||0)}" data-r-treasury /></div>
            <div><label class="field-label">Redeploy %</label><input class="field numeric" type="number" min="0" max="100" step="1" value="${Number(a.ratios?.redeploy||0)}" data-r-redeploy /></div>
          </div>
          <div class="mt-3 flex items-center gap-2">
            <button class="btn btn-dark btn-sm" type="submit">Save ratios</button>
            <button class="btn btn-ghost btn-sm" type="button" data-close-cycle>Close cycle</button>
            <span class="text-[11px] text-red-600" data-ratio-err></span>
          </div>
        </form>
      </div>
      <div class="card p-4">
        <h2 class="display text-[13px] font-bold">This cycle&rsquo;s turnup \u2014 ${r(t.turnup?.date||"")}</h2>
        <p class="mt-0.5 text-[11px] text-muted">Inflow ${i(a.cycle?.gross_in||0)} \u2212 losses ${i(a.cycle?.losses||0)} \u2212 fees ${i(a.cycle?.fees||0)} = <b>${i(o)}</b></p>
        <div class="mt-2 max-h-[300px] overflow-y-auto">
          ${s.slice(0,40).map(c=>`<div class="flex items-center justify-between gap-2 border-b border-line/70 py-1.5 text-[11px]">
            <span>${r(String(c.source).replace(/_/g," "))} <span class="text-muted">#${c.ref_id??"\u2014"}</span></span>
            <span class="numeric ${c.amount<0?"text-red-600":"text-green"}">${Number(c.amount)>=0?"+":""}${i(c.amount)}</span>
          </div>`).join("")||'<p class="py-2 text-[11px] text-muted">No turnup recorded for this cycle yet.</p>'}
        </div>
      </div>
    </div>

    <div class="card p-4 mt-3">
      <h2 class="display text-[13px] font-bold">Closed cycles</h2>
      <div class="table-wrap mt-2">
        <table class="data">
          <thead><tr><th>Cycle</th><th class="text-right">Gross in</th><th class="text-right">Losses</th><th class="text-right">Fees</th><th class="text-right">Net PnL</th><th class="text-right">Reserve</th><th class="text-right">Treasury</th><th class="text-right">Redeploy</th></tr></thead>
          <tbody>
            ${p.map(c=>`<tr>
              <td class="text-[11px]">${r(c.cycle_date)}</td>
              <td class="text-right numeric">${i(c.gross_in,0)}</td>
              <td class="text-right numeric">${i(c.losses,0)}</td>
              <td class="text-right numeric">${i(c.fees,0)}</td>
              <td class="text-right numeric ${c.net_pnl<0?"text-red-600":""}">${i(c.net_pnl)}</td>
              <td class="text-right numeric">${i(c.reserve_amt,0)}</td>
              <td class="text-right numeric">${i(c.treasury_amt,0)}</td>
              <td class="text-right numeric">${i(c.redeploy_amt,0)}</td>
            </tr>`).join("")||'<tr><td colspan="8" class="py-3 text-center text-[11px] text-muted">No cycles closed yet.</td></tr>'}
          </tbody>
        </table>
      </div>
    </div>`}function L(t){const a=t.turnup?.rows||[],p=t.feed?.feed||[],s=t.audit?.audit||[];return`
    <div class="grid gap-3 lg:grid-cols-2">
      <div class="card p-4">
        <h2 class="display text-[13px] font-bold">Turnup \u2014 ${r(t.turnup?.date||"")}</h2>
        <div class="mt-2 max-h-[300px] overflow-y-auto">
          <table class="data"><thead><tr><th>Source</th><th>Ref</th><th class="text-right">Amount</th><th>Recorded</th></tr></thead><tbody>
            ${a.map(e=>`<tr><td class="text-[11px]">${r(String(e.source).replace(/_/g," "))}</td><td class="numeric">${e.ref_id??"\u2014"}</td>
              <td class="text-right numeric ${e.amount<0?"text-red-600":""}">${Number(e.amount)>=0?"+":""}${i(e.amount)}</td>
              <td class="text-[10px]">${y(e.created_at)}</td></tr>`).join("")||'<tr><td colspan="4" class="py-3 text-center text-[11px] text-muted">Nothing recorded.</td></tr>'}
          </tbody></table>
        </div>
      </div>
      <div class="card p-4">
        <h2 class="display text-[13px] font-bold">Settled contracts</h2>
        <div class="mt-2 max-h-[300px] overflow-y-auto divide-y divide-line">
          ${p.map(e=>`<div class="flex items-center justify-between gap-2 py-2 text-[11.5px]">
            <span>${r(e.label)}<div class="text-[10px] text-muted">${y(e.at)}</div></span>
            <span class="numeric ${e.amount<0?"text-red-600":"text-green"}">${e.amount>=0?"+":""}${i(e.amount)}</span>
          </div>`).join("")||'<p class="py-2 text-[11px] text-muted">No settled contracts yet.</p>'}
        </div>
      </div>
    </div>

    <div class="card p-4 mt-3">
      <h2 class="display text-[13px] font-bold">Audit trail</h2>
      <div class="table-wrap mt-2">
        <table class="data"><thead><tr><th>When</th><th>Actor</th><th>Action</th><th>Entity</th><th>Detail</th></tr></thead><tbody>
          ${s.map(e=>`<tr>
            <td class="text-[10.5px]">${y(e.created_at)}</td>
            <td class="text-[11px]">${r(e.actor)}</td>
            <td class="text-[11px]">${r(e.action)}</td>
            <td class="text-[11px]">${r(e.entity||"\u2014")}${e.entity_id?` #${e.entity_id}`:""}</td>
            <td class="text-[10.5px] text-muted">${r(e.detail||"")}</td>
          </tr>`).join("")||'<tr><td colspan="5" class="py-3 text-center text-[11px] text-muted">Nothing logged yet.</td></tr>'}
        </tbody></table>
      </div>
    </div>`}function A(t,a,p,s){const e=()=>renderBook(t,a),o=async(l,n)=>{const m=l.textContent;l.disabled=!0;try{await n()}catch(u){v(u.message,"err"),l.disabled=!1,l.textContent=m}},c=d("[data-deal-form]",t);c&&(c.onsubmit=l=>{l.preventDefault();const n=d("[data-deal-err]",t);n.textContent="",o(d("button[type=submit]",c),async()=>{const m=await b(`${s}/deals`,{method:"POST",body:JSON.stringify({partnerId:+d("[data-f-partner]",t).value,kind:d("[data-f-kind]",t).value,title:d("[data-f-title]",t).value,principal:+d("[data-f-principal]",t).value,marginPct:+d("[data-f-margin]",t).value,fee:+d("[data-f-fee]",t).value,settleInDays:+d("[data-f-days]",t).value})}).catch(u=>{throw n.textContent=u.message,u});v(m.message),e()})});const f=d("[data-topup-form]",t);f&&(f.onsubmit=l=>{l.preventDefault();const n=d("[data-topup-err]",t);n.textContent="",o(d("button[type=submit]",f),async()=>{const m=await b(`${s}/portal/topup`,{method:"POST",body:JSON.stringify({amount:+d("[data-topup-amount]",t).value,note:d("[data-topup-note]",t).value})}).catch(u=>{throw n.textContent=u.message,u});v(m.message),e()})});const g=d("[data-partner-form]",t);g&&(g.onsubmit=l=>{l.preventDefault();const n=d("[data-partner-err]",t);n.textContent="",o(d("button[type=submit]",g),async()=>{const m=await b(`${s}/partners`,{method:"POST",body:JSON.stringify({name:d("[data-p-name]",t).value,kind:d("[data-p-kind]",t).value,botHandle:d("[data-p-handle]",t).value})}).catch(u=>{throw n.textContent=u.message,u});v(m.message),e()})});const $=d("[data-loan-form]",t);$&&($.onsubmit=l=>{l.preventDefault();const n=d("[data-loan-err]",t);n.textContent="",o(d("button[type=submit]",$),async()=>{const m=await b(`${s}/loans`,{method:"POST",body:JSON.stringify({partnerId:+d("[data-l-partner]",t).value,principal:+d("[data-l-principal]",t).value,annualRate:+d("[data-l-rate]",t).value,termDays:+d("[data-l-term]",t).value,purpose:d("[data-l-purpose]",t).value})}).catch(u=>{throw n.textContent=u.message,u});v(m.message),e()})}),h("[data-sign]",t).forEach(l=>l.onclick=()=>o(l,async()=>{const n=await b(`${s}/deals/sign`,{method:"POST",body:JSON.stringify({id:+l.dataset.sign})});v(n.message),e()})),h("[data-settle]",t).forEach(l=>l.onclick=()=>o(l,async()=>{const n=await b(`${s}/deals/settle`,{method:"POST",body:JSON.stringify({id:+l.dataset.settle})});v(n.message),e()})),h("[data-repay]",t).forEach(l=>l.onclick=()=>o(l,async()=>{const n=prompt("Interest repayment amount (USD):",Number(l.dataset.outstanding||0).toFixed(2));if(n===null)return;const m=await b(`${s}/loans/repay`,{method:"POST",body:JSON.stringify({loanId:+l.dataset.repay,amount:Number(n),kind:"interest"})});v(m.message),e()}));const w=d("[data-accrue]",t);w&&(w.onclick=()=>o(w,async()=>{const l=await b(`${s}/bots/cycle`,{method:"POST",body:JSON.stringify({closeDay:!1})});v(`Interest accrued for ${l.interest?.loans||0} active loan(s).`),e()}));const k=d("[data-run-desk]",t);k&&(k.onclick=()=>o(k,async()=>{const l=await b(`${s}/bots/cycle`,{method:"POST",body:JSON.stringify({closeDay:!1})});v(`Desk cycle: ${l.settled.length} settled \xB7 ${l.decisions.approved} accepted \xB7 ${l.decisions.declined} declined`),e()}));const _=d("[data-ratio-form]",t);_&&(_.onsubmit=l=>{l.preventDefault();const n=d("[data-ratio-err]",t);n.textContent="",o(d("button[type=submit]",_),async()=>{const m=await b(`${s}/settings`,{method:"POST",body:JSON.stringify({reserve:+d("[data-r-reserve]",t).value,treasury:+d("[data-r-treasury]",t).value,redeploy:+d("[data-r-redeploy]",t).value})}).catch(u=>{throw n.textContent=u.message,u});v(m.message),e()})});const S=d("[data-close-cycle]",t);S&&(S.onclick=()=>o(S,async()=>{const l=await b(`${s}/cycle/close`,{method:"POST",body:JSON.stringify({})});v(l.message),e()}))}
