import{api as f,toast as x,esc as n,fmtUSD as C,pct as h,dateShort as S}from"./app.js?v=72";const a=(e,d=2)=>C(Number(e)||0,d);function L(e,d,u){const l=(Number(e)||0)+(Number(d)||0)+(Number(u)||0);if(l<=0)return'<div style="width:64px;height:64px;border-radius:50%;background:conic-gradient(#e6ebf2 0 100%)"></div>';const i=Number(e)/l*100,t=i+Number(d)/l*100;return`<div style="position:relative;width:64px;height:64px;border-radius:50%;
      background:conic-gradient(#1a6def 0 ${i}%, #16a34a ${i}% ${t}%, #c8a24a ${t}% 100%)">
      <div style="position:absolute;inset:11px;border-radius:50%;background:#fff"></div></div>`}function P(e){if(!e||!e.ok)return`<div class="card p-4"><h2 class="display text-[13.5px] font-bold">Payout pool \xB7 70 / 20 / 10</h2>
    <p class="mt-1 text-[11.5px] text-muted">Apply <code>schema_v9.sql</code> and close a cycle to see the daily split.</p></div>`;const d=e.days||[],u=e.plans||[],l=e.totals||{},i=Number(e.cap&&e.cap.pool_max_daily_rate)>0;return`<div class="card p-4">
    <div class="flex flex-wrap items-start justify-between gap-2">
      <div>
        <h2 class="display text-[13.5px] font-bold">Payout pool \xB7 70% investors / 20% reserve / 10% treasury</h2>
        <p class="mt-0.5 text-[11px] text-muted">Each settled day's net PnL is split three ways (70/20/10); the investor slice divided by active capital gives the day's pool rate, and every running plan earns principal \xD7 pool rate \xD7 its trade multiplier that day.</p>
      </div>
      <div class="flex flex-wrap items-center gap-2">
        <a class="pill ${i?"y":"g"}" href="/api/pool/chart.png" target="_blank" rel="noopener" title="Server-rendered daily payout-pool analysis chart (PNG)">${i?"daily cap "+h(Number(e.cap.pool_max_daily_rate)*100,2):"daily cap OFF \u2014 pool paid in full"} \xB7 chart PNG</a>
      </div>
    </div>

    <div class="mt-3 grid gap-2 sm:grid-cols-3">
      ${(d.length?d:[null]).slice(0,3).map(t=>t?`<div class="rounded-xl border border-line p-3">
        <div class="flex items-center gap-3">
          ${L(t.investor_pool,t.reserve,t.treasury)}
          <div>
            <div class="text-[10px] uppercase tracking-wide text-muted font-bold">${n(t.day)}</div>
            <div class="numeric text-[13px] font-bold">${a(t.investor_pool)}</div>
            <div class="text-[10px] text-muted">investor pool \xB7 rate ${h((Number(t.pool_rate)||0)*100,3)}</div>
          </div>
        </div>
        <div class="mt-2 grid grid-cols-3 gap-1 text-[10px]">
          <div><span class="text-blue font-bold">70%</span> ${a(t.investor_pool)}</div>
          <div><span class="text-green font-bold">20%</span> ${a(t.reserve)}</div>
          <div><span class="font-bold" style="color:#c8a24a">10%</span> ${a(t.treasury)}</div>
        </div>
        <div class="mt-1 text-[10px] text-muted">net ${a(t.net_pnl)} \xB7 capital ${a(t.active_capital)} \xB7 ${Number(t.distributed)===1?"distributed":"awaiting distribution"}</div>
      </div>`:'<div class="rounded-xl border border-line p-3 text-[11.5px] text-muted">No settled day yet \u2014 close a business day to record the split.</div>').join("")}
    </div>

    <div class="mt-4 overflow-x-auto">
      <table class="tbl w-full text-[11.5px]">
        <thead><tr>
          <th class="text-left">Plan</th><th class="text-left">Investor</th><th class="text-right">Principal</th>
          <th class="text-right">Day return</th><th class="text-right">Accrued</th><th class="text-right">At maturity</th><th class="text-right">Ends</th>
        </tr></thead>
        <tbody>
          ${u.length?u.map(t=>`<tr>
            <td>${n(t.plan)} <span class="text-[10px] text-muted">${t.daily_rate}%/${t.duration_days}d</span></td>
            <td class="text-muted">@${n(t.username||"\u2014")}</td>
            <td class="numeric text-right">${a(t.principal)}</td>
            <td class="numeric text-right text-blue">${a(t.daily_return)}</td>
            <td class="numeric text-right">${a(t.accrued)}${t.accrued_days?` <span class="text-[10px] text-muted">${t.accrued_days}d</span>`:""}</td>
            <td class="numeric text-right font-semibold">${a(t.maturity_payout)}</td>
            <td class="text-right text-[10px] text-muted">${t.ends_at?S(t.ends_at):"\u2014"}</td>
          </tr>`).join(""):'<tr><td colspan="7" class="text-muted">No active plans.</td></tr>'}
        </tbody>
        <tfoot><tr class="font-semibold">
          <td colspan="2">Active book</td>
          <td class="numeric text-right">${a(l.principal)}</td>
          <td class="numeric text-right text-blue">${a(l.daily_return)}</td>
          <td class="numeric text-right">${a(l.accrued)}</td>
          <td class="numeric text-right">${a(l.maturity_payout)}</td><td></td>
        </tr></tfoot>
      </table>
    </div>
    <div class="mt-2 rounded-lg bg-page p-2.5 text-[10.5px] text-muted">
      Settled so far: <b>${e.settled?e.settled.plans:0}</b> plan(s) \xB7 capital <b>${a(e.settled&&e.settled.principal)}</b> +
      profit <b>${a(e.settled&&e.settled.profit)}</b> =
      <b>${a(e.settled&&e.settled.payout)}</b> returned to Capital balances at maturity.
    </div>
  </div>`}export async function renderPortal(e){e.innerHTML='<div class="h-40 skeleton"></div>';let d;try{d=await f("/api/admin/portal/overview")}catch(s){e.innerHTML=`<div class="card p-4"><h2 class="display text-[13.5px] font-bold">Trade portal</h2>
      <p class="mt-1 text-[12px] text-red-600">${n(s.message)}</p>
      <p class="mt-2 text-[11px] text-muted">Apply <code>schema_book_v3.sql</code> to the <code>assetpulse_book</code> D1 database and <code>schema_v9.sql</code> to <code>assetpulse_database</code>.</p></div>`;return}const u=await f("/api/admin/portal/pool-days?limit=7").catch(()=>null),l=d.kpis||{},i=d.bots||[],t=d.feed||[],y=d.pool||[],m=Number(l.coverage_ratio)||0,r=m>=100?"text-green":m>=70?"text-amber-600":"text-red-600";e.innerHTML=`
  <div class="space-y-3">
    <div class="card p-4">
      <div class="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 class="display text-[14px] font-bold">Trade portal \xB7 command centre</h2>
          <p class="mt-0.5 text-[11px] text-muted">Two-sided bot operations. The bots earn the day's revenue; the 70% investor slice is what pays user returns.</p>
        </div>
        <div class="flex flex-wrap gap-2">
          <button class="btn btn-ghost btn-sm" data-portal-run>Run bot cycle now</button>
          <button class="btn btn-ghost btn-sm" data-portal-mirror>Mirror closed cycle \u2192 investor pool</button>
          <button class="btn btn-dark btn-sm" data-portal-cycle>Close cycle &amp; pay investors</button>
        </div>
      </div>
      <div class="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
        ${[["Capital deployed",a(l.capital_deployed),`${l.active_deals||0} active deal${(l.active_deals||0)===1?"":"s"}`],["Today realised",a(l.realised_today),`gross ${a(l.gross_today)} \xB7 fees ${a(l.fees_today)}`],["Investor pool (last cycle)",a(l.investor_pool),l.last_cycle?`cycle ${n(l.last_cycle.day)}`:"no closed cycle yet"],["Coverage ratio",m>=999?"\u221E":h(m,0),`obligation ${a(l.investor_obligation)} \xB7 paid ${a(l.paid_today)} \xB7 carried ${a(l.carried_forward)}`]].map(([s,c,p])=>`<div class="rounded-xl bg-page p-3">
          <div class="text-[9.5px] uppercase tracking-wide text-muted font-bold">${s}</div>
          <div class="display numeric mt-1 text-[16px] font-bold ${s==="Coverage ratio"?r:""}">${c}</div>
          <div class="text-[10px] text-muted mt-0.5">${p}</div></div>`).join("")}
      </div>
      <div data-cycle-out class="mt-3"></div>
      ${l.last_cycle?`<div class="mt-3 rounded-xl border border-line p-3">
        <div class="text-[11px] font-semibold">Last cycle ${n(l.last_cycle.day)} \xB7 net PnL ${a(l.last_cycle.net_pnl)}</div>
        <div class="mt-2 grid grid-cols-3 gap-2 text-center">
          <div><div class="text-[9.5px] uppercase text-muted font-bold">Investor 70%</div><div class="numeric text-[13px] font-bold text-blue">${a(l.last_cycle.investor_pool)}</div></div>
          <div><div class="text-[9.5px] uppercase text-muted font-bold">Reserve 20%</div><div class="numeric text-[13px] font-bold">${a(l.last_cycle.reserve)}</div></div>
          <div><div class="text-[9.5px] uppercase text-muted font-bold">Treasury 10%</div><div class="numeric text-[13px] font-bold">${a(l.last_cycle.treasury)}</div></div>
        </div>
        <div class="mt-1 text-[10px] ${l.last_cycle.mirrored?"text-green":"text-amber-600"}">${l.last_cycle.mirrored?"mirrored to the investor pool":"not mirrored yet \u2014 use the button above"}</div>
      </div>`:""}
    </div>

    <div class="card p-4">
      <div class="flex items-center justify-between">
        <h2 class="display text-[13.5px] font-bold">Bots (both sides)</h2>
        <span class="text-[10.5px] text-muted">${i.length} registered \xB7 ${i.filter(s=>Number(s.autonomy)===1).length} autonomous</span>
      </div>
      <div class="mt-2 overflow-x-auto">
        <table class="tbl w-full text-[11.5px]">
          <thead><tr><th class="text-left">Bot</th><th class="text-left">Side</th><th class="text-right">Target</th><th class="text-right">Max deal</th><th class="text-center">Auto</th><th class="text-right">Actions</th></tr></thead>
          <tbody>${i.map(s=>`<tr>
            <td><div class="font-semibold">${n(s.name)}</div><div class="text-[10px] text-muted">${n(s.handle)}${s.partner_name?" \xB7 "+n(s.partner_name):""}</div></td>
            <td><span class="risk-pill">${n(s.side)}</span> <span class="text-[10px] text-muted">${n(s.kind)}</span></td>
            <td class="numeric text-right">${h(Number(s.target_margin)||0,1)}</td>
            <td class="numeric text-right">${a(s.max_deploy,0)}</td>
            <td class="text-center"><input type="checkbox" data-bot-auto="${s.id}" ${Number(s.autonomy)===1?"checked":""} /></td>
            <td class="text-right"><button class="btn btn-ghost btn-sm" data-bot-limits="${s.id}">Limits</button>
              <button class="btn btn-ghost btn-sm" data-bot-key="${s.id}">Key</button></td>
          </tr>`).join("")}</tbody>
        </table>
      </div>
    </div>

    <div class="card p-4">
      <div class="flex items-center justify-between">
        <h2 class="display text-[13.5px] font-bold">Bot feed \xB7 admin only</h2>
        <span class="inline-flex items-center gap-1 text-[10px] text-muted"><span class="pulse-dot"></span>live</span>
      </div>
      <div class="mt-2 space-y-1.5" data-feed>
        ${t.length?t.map(j).join(""):'<div class="text-[11.5px] text-muted">No bot activity yet \u2014 run a bot cycle to see proposals and settlements.</div>'}
      </div>
    </div>

    ${P(u)}

    <div class="card p-4">
      <h2 class="display text-[13.5px] font-bold">Investor pool ledger</h2>
      <div class="mt-2 overflow-x-auto">
        <table class="tbl w-full text-[11.5px]"><thead><tr><th class="text-left">Day</th><th class="text-right">Pool</th><th class="text-right">Active capital</th><th class="text-right">Rate</th><th class="text-right">Obligation</th><th class="text-center">Paid</th></tr></thead>
        <tbody>${y.length?y.map(s=>`<tr>
          <td>${n(s.day)}</td><td class="numeric text-right">${a(s.investor_pool)}</td>
          <td class="numeric text-right">${a(s.active_capital)}</td>
          <td class="numeric text-right">${h((Number(s.pool_rate)||0)*100,3)}</td>
          <td class="numeric text-right">${a((Number(s.active_capital)||0)*(Number(s.pool_rate)||0))}</td>
          <td class="text-center text-[10px] ${Number(s.distributed)===1?"text-green":"text-amber-600"}">${Number(s.distributed)===1?"yes":"pending"}</td>
        </tr>`).join(""):'<tr><td colspan="6" class="text-muted">No pool days recorded yet.</td></tr>'}</tbody></table>
      </div>
    </div>
  </div>`;const v=s=>e.querySelector(s);v("[data-portal-run]")&&(v("[data-portal-run]").onclick=async s=>{const c=s.currentTarget;c.disabled=!0;try{const p=await f("/api/admin/portal/run",{method:"POST",body:"{}"});x(`Bot cycle done \xB7 ${p.proposed||0} new proposal(s).`)}catch(p){x(p.message,"err")}renderPortal(e)}),v("[data-portal-cycle]")&&(v("[data-portal-cycle]").onclick=async s=>{const c=s.currentTarget;if(!confirm("Close the current business day, mirror the 70% investor pool and pay the active plans now?"))return;c.disabled=!0;const p=c.textContent;c.textContent="Closing\u2026";const _=v("[data-cycle-out]");try{const b=await f("/api/admin/portal/cycle",{method:"POST",body:JSON.stringify({bootstrap:!0})});b.ok===!1?(_&&(_.innerHTML=`<div class="ap-note">${n(b.hint||b.error||"The cycle could not be closed.")}</div>`),x(b.hint||b.error||"Cycle not closed","err")):(x(`Cycle ${b.day} closed \xB7 ${b.pool.plans_paid} plan(s) paid ${a(b.pool.paid_total)}`),_&&(_.innerHTML=M(b)))}catch(b){x(b.message,"err")}c.disabled=!1,c.textContent=p}),v("[data-portal-mirror]")&&(v("[data-portal-mirror]").onclick=async s=>{const c=s.currentTarget;c.disabled=!0;try{const p=await f("/api/admin/portal/mirror",{method:"POST",body:"{}"});x(`Cycle ${p.ingest.day} mirrored \xB7 rate ${h((p.ingest.pool_rate||0)*100,3)} \xB7 paid ${a(p.distribution&&p.distribution.paid)}`)}catch(p){x(p.message,"err")}renderPortal(e)}),e.querySelectorAll("[data-bot-auto]").forEach(s=>s.onchange=async()=>{try{await f("/api/admin/portal/bots",{method:"POST",body:JSON.stringify({id:Number(s.dataset.botAuto),patch:{autonomy:s.checked}})}),x(s.checked?"Bot is autonomous.":"Bot decisions are now manual.")}catch(c){x(c.message,"err"),s.checked=!s.checked}}),e.querySelectorAll("[data-bot-key]").forEach(s=>s.onclick=async()=>{if(confirm("Issue a new portal key for this bot? The previous key stops working."))try{const c=await f("/api/admin/portal/bot-key",{method:"POST",body:JSON.stringify({id:Number(s.dataset.botKey)})});alert(`Portal key for this bot (copy it now):

${c.key}

It is used as the X-Bot-Key header on /api/portal/bot/*.`)}catch(c){x(c.message,"err")}}),e.querySelectorAll("[data-bot-limits]").forEach(s=>s.onclick=async()=>{const c=Number(s.dataset.botLimits),p=i.find(T=>Number(T.id)===c)||{},_=prompt(`Target margin % for ${p.name||"bot"}`,p.target_margin??4);if(_===null)return;const b=prompt("Largest single deal (USD)",p.max_deploy??5e4);if(b!==null)try{await f("/api/admin/portal/bots",{method:"POST",body:JSON.stringify({id:c,patch:{target_margin:Number(_),max_deploy:Number(b)}})}),x("Bot limits updated."),renderPortal(e)}catch(T){x(T.message,"err")}});const $=v("[data-feed]");let g=t.length?Math.max(...t.map(s=>Number(s.id)||0)):0;const N=setInterval(async()=>{if(!document.body.contains(e)){clearInterval(N);return}try{const c=((await f("/api/admin/portal/feed?limit=40")).feed||[]).filter(p=>Number(p.id)>g);if(!c.length||!$)return;for(g=Math.max(...c.map(p=>Number(p.id))),$.insertAdjacentHTML("afterbegin",c.reverse().map(j).join(""));$.children.length>60;)$.lastElementChild.remove()}catch{}},2e4)}function j(e){return`<div class="flex items-start gap-2 border-b border-line/60 py-1.5 last:border-0">
    <span class="mt-0.5 text-[10px] ${e.kind==="pool"?"text-blue":e.kind==="loan"?"text-green":e.kind==="decision"?"text-muted":"text-green"}">\u25CF</span>
    <div class="flex-1"><div class="text-[11.5px]">${n(e.text)}</div>
    <div class="text-[9.5px] text-muted">${S(e.created_at)}${e.amount?" \xB7 "+a(e.amount):""}</div></div>
  </div>`}function M(e){const d=e.payouts||[],u=e.coverage||{},l=Number(u.ratio)>=100;return`<div class="rounded-xl border border-line p-3">
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div class="text-[12px] font-bold">Cycle ${n(e.day)} closed</div>
      <span class="badge-on">${a(e.pool.paid_total)} paid to ${e.pool.plans_paid} plan(s)</span>
    </div>
    <div class="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
      <div class="rounded-lg bg-page p-2"><div class="text-[9px] uppercase text-muted font-bold">Net PnL</div><div class="numeric text-[13px] font-bold">${a(e.cycle.net_pnl)}</div></div>
      <div class="rounded-lg bg-page p-2"><div class="text-[9px] uppercase text-muted font-bold">Investor pool (70%)</div><div class="numeric text-[13px] font-bold text-blue">${a(e.pool.investor_pool)}</div></div>
      <div class="rounded-lg bg-page p-2"><div class="text-[9px] uppercase text-muted font-bold">Active capital</div><div class="numeric text-[13px] font-bold">${a(e.pool.active_capital)}</div></div>
      <div class="rounded-lg bg-page p-2"><div class="text-[9px] uppercase text-muted font-bold">Pool rate</div><div class="numeric text-[13px] font-bold">${h((e.pool.pool_rate||0)*100,4)}</div></div>
    </div>
    <div class="mt-2 rounded-lg ${l?"bg-green/10":"bg-amber-50"} p-2 text-[11px]">
      <b>Coverage ratio ${Number(u.ratio)>=999?"\u221E":h(u.ratio||0,0)}</b> \u2014 pool ${a(u.investor_pool)} vs daily obligation ${a(u.investor_obligation)}.
    </div>
    <div class="mt-2 overflow-x-auto">
      <table class="tbl w-full text-[11px]"><thead><tr><th class="text-left">User</th><th class="text-left">Plan</th><th class="text-right">Capital</th><th class="text-right">Rate</th><th class="text-right">Daily return</th></tr></thead>
      <tbody>${d.length?d.map(i=>`<tr>
        <td>${n(i.username||i.full_name||"user "+i.user_id)}</td>
        <td>${n(i.plan)}</td>
        <td class="numeric text-right">${a(i.principal)}</td>
        <td class="numeric text-right">${h((i.pool_rate||0)*100,4)}</td>
        <td class="numeric text-right font-semibold text-blue">${a(i.amount)}</td>
      </tr>`).join(""):'<tr><td colspan="5" class="text-muted">No active plans were eligible for this day.</td></tr>'}</tbody></table>
    </div>
  </div>`}const o=e=>e==null||e===""||!Number.isFinite(Number(e))?null:Number(e),w=e=>{const d=o(e);return d===null?"\u2014":`${d>0?"+":d<0?"\u2212":""}$${Math.abs(d).toLocaleString("en-US",{minimumFractionDigits:2,maximumFractionDigits:2})}`},k=e=>{const d=o(e);return d===null?"text-muted":d<0?"text-red-600":d>0?"text-green":"text-muted"},O=e=>e==="company"?'<span class="pill y">Company desk</span>':'<span class="pill g">Real users</span>';export async function renderCapitalSourcesCard(e){e.innerHTML='<div class="h-40 skeleton"></div>';let d;try{d=await f("/api/admin/capital-sources?days=30")}catch(t){e.innerHTML=`<div class="card p-4"><h2 class="display text-[13.5px] font-bold">How each day's active capital was sourced</h2>
      <p class="mt-1 text-[12px] text-red-600">${n(t.message)}</p></div>`;return}const u=d.days||[],l=d.company_capital||{},i=u.filter(t=>t.capital_source==="company").length;e.innerHTML=`<div class="card p-4">
    <div class="flex flex-wrap items-start justify-between gap-2">
      <div>
        <h2 class="display text-[13.5px] font-bold">How each day's active capital was sourced</h2>
        <p class="mt-0.5 text-[11px] text-muted">The investor pool is sized on real investors' active plan principal. Only when no real plan is running does the company desk's own capital size it \u2014 and the day is tagged so it can never be mistaken for investor money.</p>
      </div>
      <div class="flex flex-wrap items-center gap-1.5">
        ${i?`<span class="pill y">${i} company-desk day${i===1?"":"s"}</span>`:'<span class="pill g">all real-user days</span>'}
      </div>
    </div>
    ${o(l.amount)!==null?`<div class="mt-2 rounded-lg bg-page p-2.5 text-[10.5px] text-muted">
      Company desk capital available today: <b class="text-ink">${a(l.amount)}</b>${l.note?` \xB7 ${n(l.note)}`:""}
    </div>`:""}
    <div class="mt-3 space-y-2" data-cap-days>
      ${u.length?u.map(t=>{const y=t.capital_source==="company",m=Array.isArray(t.contributions)?t.contributions:[];return`<div class="rounded-xl border ${y?"border-[#f0e0b0] bg-[#fffdf5]":"border-line"} p-2.5" data-cap-day="${n(t.day||"")}">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div class="flex flex-wrap items-center gap-1.5">
              <b class="text-[11.5px]">${n(t.day||"\u2014")}</b>
              ${O(t.capital_source)}
              ${o(t.net_pnl)!==null&&Number(t.net_pnl)<0?'<span class="pill" style="background:#fde8e8;color:#b42318">loss day</span>':""}
            </div>
            <div class="text-[10.5px] text-muted">
              ${o(t.total_active_capital)!==null?`total capital <b class="text-ink">${a(t.total_active_capital)}</b>`:""}
              ${o(t.investor_pool)!==null?` \xB7 pool ${a(t.investor_pool)}`:""}
              ${o(t.pool_rate)!==null?` \xB7 rate ${h(Number(t.pool_rate)*100,3)}`:""}
              ${o(t.net_pnl)!==null?` \xB7 net <b class="${k(t.net_pnl)}">${w(t.net_pnl)}</b>`:""}
            </div>
          </div>
          <div class="mt-2 grid grid-cols-2 gap-2 text-[10.5px] sm:grid-cols-4">
            <div><span class="text-[9px] uppercase tracking-wide text-muted font-bold block">Real users</span><b class="${y?"text-muted":"text-green"}">${o(t.capital_users)===null?"\u2014":a(t.capital_users)}</b></div>
            <div><span class="text-[9px] uppercase tracking-wide text-muted font-bold block">Company desk</span><b class="${y?"text-[#8a6d1f]":"text-muted"}">${o(t.capital_company)===null?"\u2014":a(t.capital_company)}</b></div>
            <div><span class="text-[9px] uppercase tracking-wide text-muted font-bold block">Distributed</span><b>${t.distributed===!0?"yes":t.distributed===!1?"pending":"\u2014"}</b></div>
            <div><span class="text-[9px] uppercase tracking-wide text-muted font-bold block">Carried in</span><b class="${k(t.carried_in)}">${o(t.carried_in)===null?"\u2014":w(t.carried_in)}</b></div>
          </div>
          ${t.note?`<div class="mt-1 text-[10px] text-muted">${n(t.note)}</div>`:""}
          ${m.length?`<details class="mt-1.5">
            <summary class="cursor-pointer text-[10.5px] text-blue font-semibold">${m.length} active plan${m.length===1?"":"s"}${o(t.contributions_total)!==null?` \xB7 ${a(t.contributions_total)}`:""}</summary>
            <div class="mt-1.5 divide-y divide-line/60">
              ${m.map(r=>`<div class="flex items-center justify-between gap-2 py-1 text-[10.5px]">
                <span>@${n(r.handle||"user "+r.user_id)} <span class="text-muted">\xB7 ${n(r.plan||"")}</span></span>
                <b class="numeric">${o(r.principal)===null?"\u2014":a(r.principal)}</b>
              </div>`).join("")}
            </div>
          </details>`:y?'<div class="mt-1 text-[10px] text-[#8a6d1f]">No real investor plans were active \u2014 the pool was sized on company desk capital.</div>':""}
        </div>`}).join(""):'<div class="rounded-xl border border-line p-3 text-[11.5px] text-muted">No pool days recorded yet.</div>'}
    </div>
  </div>`}export async function renderIndexFeeCard(e){e.innerHTML='<div class="h-40 skeleton"></div>';const d=async()=>{let l;try{l=await f("/api/admin/index-funding")}catch(i){e.innerHTML=`<div class="card p-4"><h2 class="display text-[13.5px] font-bold">Index funding fee</h2>
        <p class="mt-1 text-[12px] text-red-600">${n(i.message)}</p></div>`;return}u(l)},u=l=>{const i=l.plans||[],t=o(l.default_fee),y=l.totals||{};e.innerHTML=`<div class="card p-4" data-index-fee>
      <div class="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 class="display text-[13.5px] font-bold">Index funding fee</h2>
          <p class="mt-0.5 text-[11px] text-muted">Deducted from profit only when a plan matures; capital is returned in full. Applied to new and running plans.</p>
        </div>
        <span class="pill ${t===0?"y":"g"}">default ${t===null?"\u2014":t+"%"}</span>
      </div>
      <div class="mt-3 flex flex-wrap items-end gap-2">
        <div>
          <label class="text-[9.5px] uppercase tracking-wide text-muted font-bold block">Default fee (%)</label>
          <input class="field numeric" data-fee-default type="number" min="0" max="100" step="0.5" value="${t===null?"":t}" style="max-width:110px" />
        </div>
        <span class="text-[10px] text-muted pb-2">0 = waived \xB7 blank on a plan = inherit the default</span>
      </div>
      <div class="mt-3 overflow-x-auto">
        <table class="tbl w-full text-[11.5px]">
          <thead><tr><th class="text-left">Plan</th><th class="text-right">Override (%)</th><th class="text-right">Effective</th><th class="text-left">Source</th></tr></thead>
          <tbody>
            ${i.length?i.map(r=>`<tr data-plan-fee="${n(String(r.id||""))}">
              <td>${n(r.name||r.slug||"Plan "+r.id)}<div class="text-[10px] text-muted">${n(r.slug||"")}</div></td>
              <td class="text-right"><input class="field numeric" data-fee-plan="${n(String(r.id||""))}" data-fee-slug="${n(r.slug||"")}" type="number" min="0" max="100" step="0.5" value="${o(r.index_funding_fee)===null?"":r.index_funding_fee}" placeholder="inherit" style="max-width:100px;margin-left:auto" /></td>
              <td class="text-right numeric font-semibold">${o(r.effective_fee)===null?"\u2014":r.effective_fee+"%"}</td>
              <td class="text-[10px] ${r.fee_source==="plan"?"text-blue":"text-muted"}">${r.fee_source==="plan"?"plan override":"default"}</td>
            </tr>`).join(""):'<tr><td colspan="4" class="text-muted">No plans yet.</td></tr>'}
          </tbody>
        </table>
      </div>
      <div class="mt-3 flex flex-wrap items-center gap-2">
        <button class="btn btn-dark btn-sm" data-fee-save>Save fees</button>
        <span class="text-[10px] text-muted">Settlement totals: ${o(y.settlements)??0} plan(s) \xB7 gross profit ${a(y.gross_profit||0)} \xB7 fee ${a(y.fee_amount||0)} \xB7 capital ${a(y.capital||0)} \xB7 net credited ${a(y.net_credited||0)}</span>
      </div>
      ${(l.recent||[]).length?`<details class="mt-2">
        <summary class="cursor-pointer text-[10.5px] text-blue font-semibold">Recent settlements</summary>
        <div class="mt-1 divide-y divide-line/60">
          ${l.recent.slice(0,12).map(r=>`<div class="flex flex-wrap items-center justify-between gap-2 py-1 text-[10.5px]">
            <span>${n(r.plan_name||"Investment #"+r.investment_id)} <span class="text-muted">\xB7 ${n(r.day||"")}${r.reinvested?" \xB7 reinvested":""}</span></span>
            <span class="numeric">profit ${a(r.gross_profit)} \u2192 fee <b>${a(r.fee_amount)}</b> (${o(r.fee_pct)??0}%) \u2192 net ${a(r.net_credited)}</span>
          </div>`).join("")}
        </div>
      </details>`:""}
    </div>`;const m=e.querySelector("[data-fee-save]");m&&(m.onclick=async()=>{const r=e.querySelector("[data-fee-default]"),v=r&&r.value!==""?Number(r.value):null;if(v!==null&&(!Number.isFinite(v)||v<0||v>100))return x("Default fee must be between 0 and 100.","err");const $=[];if(e.querySelectorAll("[data-fee-plan]").forEach(g=>{const N=String(g.value||"").trim();if(N==="")return;const s=Number(N);if(!Number.isFinite(s)||s<0||s>100){x("Every plan fee must be between 0 and 100.","err");return}$.push({id:Number(g.dataset.feePlan)||null,slug:g.dataset.feeSlug||null,index_funding_fee:s})}),![...e.querySelectorAll("[data-fee-plan]")].some(g=>String(g.value||"").trim()!==""&&!(Number(g.value)>=0&&Number(g.value)<=100))){m.disabled=!0;try{await f("/api/admin/index-funding",{method:"POST",body:JSON.stringify({default_fee:v,plans:$})}),x("Fees saved."),await d()}catch(g){x(g.message,"err"),m.disabled=!1}}})};await d()}export async function renderTradeResultsCard(e){e.innerHTML='<div class="h-40 skeleton"></div>';let d;try{d=await f("/api/admin/trade-results?days=30")}catch(i){e.innerHTML=`<div class="card p-4"><h2 class="display text-[13.5px] font-bold">Trade centre deals &amp; results</h2>
      <p class="mt-1 text-[12px] text-red-600">${n(i.message)}</p></div>`;return}const u=d.days||[],l=d.totals||{};e.innerHTML=`<div class="card p-4">
    <div class="flex flex-wrap items-start justify-between gap-2">
      <div>
        <h2 class="display text-[13.5px] font-bold">Trade centre deals &amp; results</h2>
        <p class="mt-0.5 text-[11px] text-muted">Every settled deal, its segment and its signed result. Losses are real: a day's net P&amp;L can close negative and is carried by the desk.</p>
      </div>
      <div class="flex flex-wrap items-center gap-1.5 text-[10.5px]">
        <span class="pill g">${o(l.wins)??0} won</span>
        <span class="pill" style="background:#fde8e8;color:#b42318">${o(l.losses)??0} lost</span>
        <span class="pill">${o(l.flats)??0} flat</span>
        <span class="text-muted">win rate ${o(l.win_rate)===null?"\u2014":h(l.win_rate,1)} \xB7 net <b class="${k(l.net_pnl)}">${w(l.net_pnl)}</b></span>
      </div>
    </div>
    <div class="mt-3 space-y-2">
      ${u.length?u.map(i=>`<div class="rounded-xl border border-line p-2.5" data-trade-day="${n(i.day||"")}">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <b class="text-[11.5px]">${n(i.day||"\u2014")}</b>
          <div class="text-[10.5px] text-muted">
            ${o(i.wins)===null?"":`${i.wins}W / ${i.losses||0}L / ${i.flats||0}F`}
            ${o(i.win_rate)===null?"":` \xB7 ${h(i.win_rate,1)} win rate`}
            ${o(i.net_pnl)===null?"":` \xB7 net <b class="${k(i.net_pnl)}">${w(i.net_pnl)}</b>`}
            ${o(i.pnl)===null?"":` \xB7 deals ${w(i.pnl)}`}
          </div>
        </div>
        ${(i.deals||[]).length?`<div class="mt-1.5 divide-y divide-line/60">
          ${i.deals.map(t=>`<div class="flex flex-wrap items-center justify-between gap-2 py-1 text-[10.5px]">
            <span class="min-w-0">${n(t.label||"Deal")} <span class="text-muted">\xB7 ${n(t.segment||"\u2014")}</span></span>
            <span class="flex items-center gap-2">
              <span class="numeric text-muted">${o(t.capital)===null?"":a(t.capital)}</span>
              <b class="numeric ${k(t.pnl)}">${w(t.pnl)}</b>
              <span class="pill ${t.status==="loss"?"":t.status==="win"?"g":""}" ${t.status==="loss"?'style="background:#fde8e8;color:#b42318"':""}>${t.status==="loss"?"LOST":t.status==="win"?"WON":"FLAT"}</span>
            </span>
          </div>`).join("")}
        </div>`:'<div class="mt-1 text-[10.5px] text-muted">No settled deals this day.</div>'}
      </div>`).join(""):'<div class="rounded-xl border border-line p-3 text-[11.5px] text-muted">No settled deals in the last 30 days.</div>'}
    </div>
    ${d.error?`<div class="mt-2 text-[10.5px] text-red-600">${n(d.error)}</div>`:""}
  </div>`}
