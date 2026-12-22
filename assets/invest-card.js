import{api as g,toast as $,esc as f,fmtUSD as E,pct as C,areaChart as U,ICONS as R}from"./app.js?v=76";const l=(e,a=2)=>E(Number(e)||0,a),F=["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];export const dayKey=e=>String(e||"").slice(0,10);export function fmtDay(e){const a=dayKey(e),t=/^(\d{4})-(\d{2})-(\d{2})$/.exec(a);return t?`${t[3]} ${F[Number(t[2])-1]||t[2]} ${t[1]}`:String(e||"\u2014")}const q=e=>Number(e)<0?"ap-neg":Number(e)>0?"ap-pos":"",A=e=>{const a=Number(e)||0;return`${a>0?"+":a<0?"\u2212":""}$${Math.abs(a).toLocaleString("en-US",{minimumFractionDigits:2,maximumFractionDigits:2})}`};export function poolHistoryHtml(e,a){const t=(e||[]).slice(0,6),i=a||new Date().toISOString().slice(0,10);if(!t.length)return`<div class="ap-pool-empty">The first pool result appears when the trade centre closes today's cycle.</div>`;const d=t.some(n=>dayKey(n.day)===dayKey(i));return`
    <div class="ap-pool-head">
      <span>Investor pool results by day</span>
      <span class="ap-pool-today">${d?`today \xB7 ${fmtDay(i)}`:`latest closed cycle \xB7 ${fmtDay(t[0].day)}`}</span>
    </div>
    <div class="ap-pool-list">
      ${t.map(n=>{const p=dayKey(n.day)===dayKey(i),y=p&&Number(n.distributed)===0,r=n.capital_source==="company";return`<div class="ap-pool-row${p?" is-today":""}">
          <span class="ap-pool-day">${fmtDay(n.day)}${y?" \xB7 live":p?" \xB7 today":""}${r?'<span class="ap-pool-src">company desk</span>':""}</span>
          <span class="ap-pool-amt numeric">${l(n.investor_pool)}</span>
          <span class="ap-pool-active numeric">${l(n.active_capital)}</span>
          <span class="ap-pool-pnl numeric ${q(n.net_pnl)}">${A(n.net_pnl)}</span>
          <span class="ap-pool-rate numeric">${C((n.pool_rate||0)*100,3)}</span>
        </div>`}).join("")}
    </div>
    <div class="ap-pool-legend"><span>date</span><span>pool</span><span>active cap.</span><span>daily P&amp;L</span><span>rate</span></div>
    <div class="ap-pool-formula">Daily profit = pool \xD7 (your capital \xF7 total active capital) \xD7 plan %</div>
    ${d?"":`<div class="ap-pool-open">Today ${fmtDay(i)} \xB7 cycle open \u2014 closes 23:00 UTC. Today's result posts here the moment the desk closes it.</div>`}`}export function tilesHtml(e){const a=e&&e.pool||{},t=e&&e.live||{},i=a.day||e&&e.today||null,d=e&&e.today||new Date().toISOString().slice(0,10),n=!!i&&dayKey(i)===dayKey(d),p=Number(a.distributed)===1;return`
      <div class="ap-live-tile">
        <div class="lbl">Live earnings</div>
        <div class="val numeric" data-live-earnings>${l(t.accrued_total||0,4)}</div>
        <div class="hint">counting now across your ${t.active_plans||0} active plan${(t.active_plans||0)===1?"":"s"}</div>
      </div>
      <div class="ap-live-tile">
        <div class="lbl">${n?"Today's daily P&amp;L":"Latest daily P&amp;L"}</div>
        <div class="val numeric ${q(a.net_pnl)}" data-live-pnl>${A(a.net_pnl)}</div>
        <div class="hint">${n?p?"final result \xB7 ":"live result \xB7 ":"verified net result \xB7 "}${i?fmtDay(i):"awaiting close"}</div>
      </div>
      <div class="ap-live-tile">
        <div class="lbl">Investor pool</div>
        <div class="val numeric" data-live-pool>${l(a.investor_pool||0)}</div>
        <div class="hint">pool for ${i?fmtDay(i):"today"} \xB7 rate ${C((a.pool_rate||0)*100,3)}${n?p?" \xB7 closed":" \xB7 live":""}</div>
      </div>
      <div class="ap-live-tile">
        <div class="lbl">My active plans</div>
        <div class="val numeric" data-live-plans>${t.active_plans||0}</div>
        <div class="hint">${l(t.active_capital||0)} of your capital deployed</div>
      </div>`}export function fmtNumDate(e){const a=dayKey(e),t=/^(\d{4})-(\d{2})-(\d{2})$/.exec(a);return t?`${t[3]}-${t[2]}-${t[1]}`:String(e||"\u2014")}export function cycleHtml(e){const a=e||{},t=a.day||"",i=!!a.settled,d=!!a.pool_posted,n=Number(a.pnl)||0,p=Number(a.investor_pool)||0,y=Number(a.pool_rate)||0,r=a.closes_utc||"23:00",c=[];return i?c.push(`<div class="ap-cycle-row done"><span class="ap-cycle-dot"></span><span class="ap-cycle-text">
      <b>${fmtNumDate(t)} PnL cycle: closed &amp; recorded \u2713</b>
      <span class="ap-cycle-sub">net result ${n>=0?"+":"\u2212"}${l(Math.abs(n))}${a.closed_at?` \xB7 closed ${f(String(a.closed_at).slice(11,16))} UTC`:""}</span>
    </span></div>`):c.push(`<div class="ap-cycle-row live"><span class="ap-cycle-dot"></span><span class="ap-cycle-text">
      <b>${fmtNumDate(t)} PnL cycle: open &amp; still running\u2026</b>
      <span class="ap-cycle-sub">${l(n)} realised so far \xB7 closes ${f(r)} UTC</span>
    </span></div>`),i&&d?c.push(`<div class="ap-cycle-row done"><span class="ap-cycle-dot"></span><span class="ap-cycle-text">
      <b>${fmtNumDate(t)} investors pool: shared &amp; credited \u2713</b>
      <span class="ap-cycle-sub">${l(p)} shared across the active plans \xB7 pool rate ${C(y*100,3)}</span>
    </span></div>`):d?c.push(`<div class="ap-cycle-row live"><span class="ap-cycle-dot"></span><span class="ap-cycle-text">
      <b>${fmtNumDate(t)} investors pool: running\u2026</b>
      <span class="ap-cycle-sub">${l(p)} pooled \xB7 shared when today's cycle closes at ${f(r)} UTC</span>
    </span></div>`):c.push(`<div class="ap-cycle-row live"><span class="ap-cycle-dot"></span><span class="ap-cycle-text">
      <b>${fmtNumDate(t)} investors pool: running\u2026</b>
      <span class="ap-cycle-sub">posts the moment the desk closes today's cycle at ${f(r)} UTC</span>
    </span></div>`),c.push(`<div class="ap-cycle-next">Next: <b>${fmtNumDate(a.next_day||"")}</b> cycle starts automatically once this one closes and the funds are shared.</div>`),`<div class="ap-cycle-head">Cycle status \xB7 today</div>${c.join("")}`}export function waitlistHtml(e){const a=e||{},c=a.cycle||{},q=a.queue||[],d=a.deployed||[],open=a.queue_open!==!1;const pad=n=>String(n).padStart(2,"0");const secs=n=>{n=Math.max(0,Math.floor(Number(n)||0));return`${pad(Math.floor(n/3600))}:${pad(Math.floor((n%3600)/60))}:${pad(n%60)}`};const utc=ts=>{if(!ts)return"\u2014";const dt=new Date(ts);return Number.isNaN(dt.getTime())?"\u2014":dt.toISOString().slice(11,16)+" UTC"};const rows=q.map(r=>`<div class="ap-wl-item" data-wl-queued="${f(String(r.id))}">
      <div class="ap-wl-main"><b>${f(r.plan)}</b><span>${l(r.principal)} \xB7 ${Number(r.duration_days)||1} day${(Number(r.duration_days)||1)===1?"":"s"} \xB7 queued ${f(String(r.created_at||"").slice(0,16))}</span></div>
      <span class="ap-wl-pill">Queued \xB7 deploys at 23:00 UTC</span>
    </div>`).join("");const dep=d.map(r=>`<div class="ap-wl-item done">
      <div class="ap-wl-main"><b>${f(r.plan)}</b><span>${l(r.principal)} \xB7 ${Number(r.duration_days)||1} day${(Number(r.duration_days)||1)===1?"":"s"} \xB7 deployed ${f(String(r.deployed_at||"").slice(0,16))}</span></div>
      <span class="ap-wl-pill ok">Deployed \u2713</span>
    </div>`).join("");return`<div class="ap-wl">
    <div class="ap-wl-head"><span>Deployment wait-list</span><span class="ap-wl-count">${q.length} queued</span></div>
    <div class="ap-wl-timer">
      <div><span class="ap-wl-lbl">Cycle started</span><b>${f(utc(c.started_at))}</b></div>
      <div><span class="ap-wl-lbl">Cycle completes</span><b data-wl-close data-close-ms="${Number(c.closes_ms)||0}">${secs(c.seconds_to_close)}</b></div>
      <div><span class="ap-wl-lbl">New cycle starts</span><b data-wl-next data-next-ms="${Number(c.next_start_ms)||0}">${secs(c.seconds_to_next)}</b></div>
    </div>
    <div class="ap-wl-note">${open?"Today's trade cycle is open and counting. Plans activated now are queued here and deployed automatically when the cycle closes at 23:00 UTC \u2014 they start counting from the new cycle.":"Today's trade cycle is closed. New plans activate immediately for the next cycle."}</div>
    ${rows||'<div class="ap-wl-empty">No plans waiting for deployment.</div>'}
    ${dep?`<div class="ap-wl-deployed-head">Recently deployed</div>${dep}`:""}
  </div>`}
export function planSelectHtml(e){if(!e.length)return'<div class="text-[12px] text-muted">No plans are open right now.</div>';const a=e[0];return`
  <div class="ap-select" data-select>
    <button type="button" class="ap-select-btn" data-select-toggle aria-haspopup="listbox" aria-expanded="false">
      <span class="ap-select-main">
        <span class="ap-select-name" data-select-name>${f(a.name)}</span>
        <span class="ap-select-meta" data-select-meta>${planMeta(a)}</span>
      </span>
      <span class="ap-select-caret">${R.chevron||"\u2304"}</span>
    </button>
    <div class="ap-select-list" data-select-list role="listbox" hidden>
      ${e.map((t,i)=>`
        <button type="button" class="ap-opt${i===0?" on":""}" role="option" aria-selected="${i===0?"true":"false"}"
                data-opt="${f(t.slug)}" data-name="${f(t.name)}" data-meta="${f(planMeta(t))}"
                data-min="${Number(t.min_deposit)||0}" data-max="${Number(t.max_deposit)||0}">
          <span class="ap-check" aria-hidden="true"></span>
          <span class="ap-opt-main"><span class="ap-opt-name">${f(t.name)}</span>
            <span class="ap-opt-meta">${planMeta(t)}</span></span>
          <span class="ap-opt-range">${l(t.min_deposit,0)}${t.max_deposit?"\u2013"+l(t.max_deposit,0):"+"}</span>
        </button>`).join("")}
    </div>
  </div>`}export function planMeta(e){const a=Number(e.duration_days)||0,t=Number.isFinite(Number(e.index_funding_fee))?Number(e.index_funding_fee):15;return`${a} day${a===1?"":"s"} \xB7 min ${l(e.min_deposit,0)}${e.max_deposit?" \xB7 max "+l(e.max_deposit,0):""} \xB7 ${t}% index funding fee on profit at maturity \u2014 capital returned in full`}export async function renderPoolResultsCard(e){if(!e)return;e._apPoolTimer&&clearInterval(e._apPoolTimer),e.innerHTML='<div class="card p-4"><div class="h-[120px] skeleton"></div></div>';const a=async()=>{if(!document.body.contains(e)){clearInterval(e._apPoolTimer);return}try{const t=await g("/api/invest/engine");e.innerHTML=`<div class="card p-4"><div class="ap-pool-hist" data-pool-card-inner>${poolHistoryHtml(t.poolHistory,t.today)}</div></div>`}catch{e.innerHTML='<div class="card p-4"><div class="ap-pool-hist"><div class="ap-pool-empty">Pool results are unavailable right now.</div></div></div>'}};await a(),e._apPoolTimer=setInterval(a,15e3)}export async function renderInvestCard(e,{onActivated:a}={}){let t;try{t=await g("/api/invest/engine")}catch(o){e.innerHTML=`<div class="card p-4 text-[12px] text-muted">Could not load the plan engine \u2014 ${f(o.message)}</div>`;return}const i=t.plans||[],d=t.slots||{left:0,total:0,used:0,exhausted:!1},n=t.pool||{},p=t.live||{},y=t.can_activate===!1;e.innerHTML=`
  <div class="card p-4" data-activate-card>
    <div class="flex flex-wrap items-start justify-between gap-2">
      <div>
        <h2 class="display text-[15px] font-bold">Activate a plan</h2>
        <p class="mt-0.5 text-[11px] text-muted">Pick a plan, enter the amount and activate. Your capital starts working in the Assetpulse trade centre straight away.</p>
      </div>
      <span class="badge-on">${d.left} reinvestment slot${d.left===1?"":"s"} left</span>
    </div>

    <div class="ap-live mt-3" data-live-tiles>${tilesHtml(t)}</div>

    <div class="ap-cycle mt-3" data-cycle-status>${cycleHtml(t.cycle)}</div>

    <div class="mt-3" data-waitlist>${waitlistHtml(t)}</div>

    <div class="ap-pool-hist mt-3" data-pool-history>${poolHistoryHtml(t.poolHistory,t.today)}</div>

    ${y?`<div class="ap-note mt-3">${f(t.reason==="reinvest_slots_exhausted"?`Your ${d.total} reinvestment slot${d.total===1?"":"s"} are used up. Fund your account (deposit, transfer or an admin top-up) to renew them, then activate another plan.`:"Activation is paused on your account. Contact support.")}</div>`:""}

    <label class="field-label mt-4">Choose your plan</label>
    <div data-plan-slot>${planSelectHtml(i)}</div>

    <label class="field-label mt-3" for="ap-amount">Amount to activate (USD)</label>
    <div class="ap-amount-row">
      <span class="ap-cur">$</span>
      <input class="ap-amount numeric" id="ap-amount" type="number" inputmode="decimal" step="1"
             min="${Number(i[0]?.min_deposit)||0}" value="${Number(i[0]?.min_deposit)||""}" />
      <span class="ap-avail">available <b data-available>\u2014</b></span>
    </div>
    <div class="mt-2 flex flex-wrap gap-1.5" data-quick-row></div>

    <button class="btn btn-dark mt-4 w-full" data-activate ${y?"disabled":""}>Activate plan</button>
    ${t.queue_open!==!1?'<p class="ap-deploy-note" data-deploy-note>Today\'s trade cycle is open \u2014 activating now adds your plan to the deployment wait-list. It deploys automatically when the cycle closes at 23:00 UTC and starts counting on the new cycle.</p>':""}
    <p class="mt-2 text-[10.5px] leading-relaxed text-muted">Returns are not fixed: every day the platform's verified profit is split 70% to investors (20% Safety Reserve, 10% Company Operations). The investor pool divided by total active capital gives the pool rate, and your daily profit is the plan's trade multiplier applied to your pro-rata share of that pool. Daily profits accumulate for the plan duration and are paid with your capital when it matures. A <b>15% index funding fee</b> (set per plan by the desk) is deducted from profit only at maturity \u2014 capital is returned in full${d.total?`, and auto-reinvest can use up to ${d.total} slot${d.total===1?"":"s"}`:""}.</p>
  </div>

  <div class="card p-4 mt-3">
    <div class="flex items-center justify-between gap-2">
      <div>
        <h2 class="display text-[14px] font-bold">Portfolio performance</h2>
        <div class="text-[11px] text-muted">Cumulative ROI credited by your active plans</div>
      </div>
      <div class="text-right">
        <div class="display numeric text-[18px] font-bold text-blue" data-lifetime>${l(p.lifetime_profit||0)}</div>
        <div class="text-[10px] text-muted">lifetime (${p.settlements||0} settled)</div>
      </div>
    </div>
    <div class="mt-3" data-roi-chart>${roiChart(t.series)}</div>
    <div class="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4" data-last7>
      ${(p.last7||[]).slice(-4).map(o=>`<div class="rounded-lg bg-page p-2">
        <div class="text-[9.5px] uppercase tracking-wide text-muted">${f(String(o.day).slice(5))}</div>
        <div class="numeric text-[12.5px] font-semibold">${l(o.amount)}</div></div>`).join("")||'<div class="text-[11px] text-muted">No returns recorded yet \u2014 the first pool cycle after activation starts the counter.</div>'}
    </div>
  </div>`;let r=i[0]||null;const c=o=>e.querySelector(o),h=c("[data-select-list]"),w=c("[data-select-toggle]"),b=c("#ap-amount"),z=c("[data-available]"),M=(o,u)=>{z&&(z.textContent=l(o||0)+(u>0?` (incl. 1Shot USDC ${l(u)})`:""))};try{const s=(await g("/api/me")).balances||{},u=Number(s.units&&s.units.USDC)||0;M((s.capital||0)+(s.depositUsd||0),u)}catch{}const _=c("[data-quick-row]"),I=()=>{if(!_||!r)return;const o=Number(r.min_deposit)||0,s=Number(r.max_deposit)||0,m=[o,o*2,o*5,o*10].filter((u,v,x)=>u>0&&x.indexOf(u)===v&&(!s||u<=s));_.innerHTML=m.map(u=>`<button type="button" class="btn btn-ghost btn-sm" data-quick="${u}">${l(u,0)}</button>`).join(""),_.querySelectorAll("[data-quick]").forEach(u=>u.onclick=()=>{b.value=u.dataset.quick})},D=o=>{r={slug:o.dataset.opt,name:o.dataset.name,min_deposit:Number(o.dataset.min),max_deposit:Number(o.dataset.max)},c("[data-select-name]").textContent=o.dataset.name,c("[data-select-meta]").textContent=o.dataset.meta,h.querySelectorAll(".ap-opt").forEach(s=>{const m=s===o;s.classList.toggle("on",m),s.setAttribute("aria-selected",m?"true":"false")}),b&&(b.min=r.min_deposit,r.max_deposit?b.max=r.max_deposit:b.removeAttribute("max"),b.value=r.min_deposit||""),I(),k()},O=()=>{h.hidden=!1,w.setAttribute("aria-expanded","true"),e.querySelector("[data-select]").classList.add("open")},k=()=>{h.hidden=!0,w.setAttribute("aria-expanded","false"),e.querySelector("[data-select]").classList.remove("open")};w.onclick=()=>h.hidden?O():k(),h.querySelectorAll(".ap-opt").forEach(o=>o.onclick=()=>D(o)),document.addEventListener("click",o=>{o.target.closest("[data-select]")||k()},{once:!1}),I(),c("[data-activate]").onclick=async o=>{const s=o.currentTarget;if(!r)return $("Choose a plan first.","err");const m=Number(b.value);if(!(m>0))return $("Enter the amount you want to activate.","err");s.disabled=!0;const u=s.textContent;s.textContent="Activating\u2026";try{const v=await g("/api/invest",{method:"POST",body:JSON.stringify({planSlug:r.slug,amount:m})});$(v.message||"Plan activated.");if(v.queued){try{clearInterval(e._apInvestTimer);clearInterval(e._apInvestTick);clearInterval(e._apWlTimer)}catch(_){};await renderInvestCard(e,{onActivated:a});return}try{const x=await g("/api/wheel");if(x.paidTier&&x.enabled&&Number(x.spinsAvailable)>0){const{openWheelModal:j}=await import("./extras.js");j(()=>{typeof a=="function"&&a()});return}}catch{}setTimeout(()=>{typeof a=="function"&&a()},600)}catch(v){$(v.message,"err"),s.disabled=!1,s.textContent=u}};let N=null,L=Number(p.accrued_total)||0,H=Number(p.per_second)||(Number(p.today_estimate)||0)/86400,P=Date.now();const S=()=>{const o=e.querySelector("[data-live-earnings]");o&&(o.textContent=l(L+H*((Date.now()-P)/1e3),4))},T=setInterval(()=>{if(!document.body.contains(e)){clearInterval(T);return}S()},1e3);S(),N=setInterval(async()=>{if(!document.body.contains(e)){clearInterval(N),clearInterval(T);return}const o=document.activeElement;if(!(o&&o.tagName==="INPUT"))try{const s=await g("/api/invest/engine");L=Number(s.live.accrued_total)||0,H=Number(s.live.per_second)||(Number(s.live.today_estimate)||0)/86400,P=Date.now();const m=e.querySelector("[data-live-tiles]");m&&(m.innerHTML=tilesHtml(s));const u=e.querySelector("[data-pool-history]");u&&(u.innerHTML=poolHistoryHtml(s.poolHistory,s.today));const v=e.querySelector("[data-roi-chart]");v&&(v.innerHTML=roiChart(s.series));const x=e.querySelector("[data-lifetime]");x&&(x.textContent=l(s.live.lifetime_profit||0)),S()}catch{}},15e3);const wlTick=()=>{const now=Date.now();e.querySelectorAll("[data-close-ms]").forEach(el=>{const ms=Number(el.dataset.closeMs)||0;el.textContent=wlSecs(Math.max(0,(ms-now)/1000))});e.querySelectorAll("[data-next-ms]").forEach(el=>{const ms=Number(el.dataset.nextMs)||0;el.textContent=wlSecs(Math.max(0,(ms-now)/1000))})};const wlSecs=n=>{n=Math.max(0,Math.floor(Number(n)||0));const p2=v=>String(v).padStart(2,"0");return`${p2(Math.floor(n/3600))}:${p2(Math.floor((n%3600)/60))}:${p2(n%60)}`};wlTick();const WT=setInterval(()=>{if(!document.body.contains(e)){clearInterval(WT);return}wlTick()},1000);e._apInvestTimer=N,e._apInvestTick=T,e._apWlTimer=WT}export function roiChart(e){if(!e||!e.length)return`<div class="ap-chart-empty"><div class="text-[12px] font-semibold">Your ROI curve starts with the first pool cycle</div>
      <div class="mt-1 text-[11px] text-muted">Activate a plan \u2014 the counter and this chart fill in as the trade centre closes each day.</div></div>`;const a=e.map((t,i)=>({day:t.day,tvl:t.cumulative,i}));return U(a,{field:"tvl",color:"#1a6def",label:"Cumulative ROI from active plans"})}export function injectStyles(){if(document.getElementById("ap-invest-style"))return;const e=document.createElement("style");e.id="ap-invest-style",e.textContent=`
  .ap-cycle{border:1px solid #e6e8ee;border-radius:12px;background:#fbfcfe;padding:11px 12px}
  .ap-cycle-head{font-size:9.5px;letter-spacing:.08em;text-transform:uppercase;color:#8b93a1;font-weight:700;margin-bottom:7px}
  .ap-cycle-row{display:flex;gap:8px;align-items:flex-start;padding:5px 0;border-bottom:1px dashed #edf0f5}
  .ap-cycle-row:last-of-type{border-bottom:0}
  .ap-cycle-dot{width:7px;height:7px;border-radius:99px;margin-top:5px;flex:none;background:#f0b429;box-shadow:0 0 0 3px rgba(240,180,41,.16)}
  .ap-cycle-row.done .ap-cycle-dot{background:#10b981;box-shadow:0 0 0 3px rgba(16,185,129,.16)}
  .ap-cycle-row.live .ap-cycle-dot{animation:apCyclePulse 1.8s infinite}
  @keyframes apCyclePulse{0%{box-shadow:0 0 0 0 rgba(240,180,41,.35)}70%{box-shadow:0 0 0 6px rgba(240,180,41,0)}100%{box-shadow:0 0 0 0 rgba(240,180,41,0)}}
  .ap-cycle-text{display:flex;flex-direction:column;min-width:0}
  .ap-cycle-text b{font-size:12px;color:#0f172a;font-weight:700}
  .ap-cycle-sub{font-size:10.5px;color:#6b7280;margin-top:1px;line-height:1.45}
  .ap-cycle-next{font-size:10px;color:#8b93a1;margin-top:7px}
  .ap-select{position:relative}
  .ap-select-btn{width:100%;display:flex;align-items:center;justify-content:space-between;gap:10px;padding:11px 12px;border:1px solid #e6e8ee;border-radius:12px;background:#fff;text-align:left}
  .ap-select.open .ap-select-btn{border-color:#1a6def;box-shadow:0 0 0 3px rgba(26,109,239,.10)}
  .ap-select-main{display:flex;flex-direction:column;min-width:0}
  .ap-select-name{font-size:13.5px;font-weight:700;color:#0f172a}
  .ap-select-meta{font-size:10.5px;color:#6b7280;margin-top:2px}
  .ap-select-caret{color:#9aa1ad;font-size:14px}
  .ap-select-list{position:absolute;z-index:40;left:0;right:0;top:calc(100% + 6px);background:#fff;border:1px solid #e6e8ee;border-radius:12px;box-shadow:0 16px 40px rgba(15,23,42,.14);overflow:auto;max-height:290px}
  .ap-opt{width:100%;display:flex;align-items:center;gap:10px;padding:10px 12px;border:0;background:#fff;text-align:left;border-bottom:1px solid #f1f2f6}
  .ap-opt:last-child{border-bottom:0}
  .ap-opt:hover{background:#f7f9fc}
  .ap-opt.on{background:#eef4ff}
  .ap-check{width:17px;height:17px;border-radius:5px;border:2px solid #cbd3e1;flex:none;position:relative;background:#fff}
  .ap-opt.on .ap-check{border-color:#1a6def;background:#1a6def}
  .ap-opt.on .ap-check:after{content:"";position:absolute;left:4px;top:1px;width:5px;height:9px;border:2px solid #fff;border-top:0;border-left:0;transform:rotate(45deg)}
  .ap-opt-main{display:flex;flex-direction:column;min-width:0;flex:1}
  .ap-opt-name{font-size:12.5px;font-weight:700;color:#0f172a}
  .ap-opt-meta{font-size:10px;color:#6b7280;margin-top:1px}
  .ap-opt-range{font-size:10.5px;color:#1a6def;font-weight:700;white-space:nowrap}
  .ap-live{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
  @media(min-width:640px){.ap-live{grid-template-columns:repeat(4,minmax(0,1fr))}}
  .ap-live-tile{background:#0f172a;color:#fff;border-radius:12px;padding:9px 10px}
  .ap-live-tile .lbl{font-size:9px;letter-spacing:.08em;text-transform:uppercase;color:#93a1b5;font-weight:700}
  .ap-live-tile .val{font-size:15px;font-weight:800;margin-top:2px}
  .ap-live-tile .hint{font-size:9px;color:#7f8da3;margin-top:1px}
  .ap-note{background:#fff4e5;border:1px solid #ffd8a8;color:#8a4b00;border-radius:10px;padding:9px 11px;font-size:11.5px;line-height:1.5}
  .ap-wl{border:1px solid #e6e8ee;border-radius:12px;background:#fbfcfe;padding:11px 12px}
  .ap-wl-head{display:flex;justify-content:space-between;align-items:center;font-size:9.5px;letter-spacing:.08em;text-transform:uppercase;color:#8b93a1;font-weight:700}
  .ap-wl-count{background:#eef4ff;color:#1a6def;border-radius:999px;padding:2px 8px;letter-spacing:0;text-transform:none;font-size:10px}
  .ap-wl-timer{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin-top:9px}
  .ap-wl-timer>div{background:#fff;border:1px solid #edf0f5;border-radius:10px;padding:7px 8px}
  .ap-wl-lbl{display:block;font-size:9px;letter-spacing:.06em;text-transform:uppercase;color:#8b93a1;font-weight:700}
  .ap-wl-timer b{display:block;font-size:12px;font-weight:800;color:#0f172a;margin-top:2px;font-variant-numeric:tabular-nums}
  .ap-wl-note{font-size:10.5px;color:#6b7280;line-height:1.5;margin-top:8px}
  .ap-wl-empty{font-size:11px;color:#8b93a1;padding:8px 0 2px}
  .ap-wl-item{display:flex;align-items:center;justify-content:space-between;gap:8px;border-top:1px dashed #edf0f5;margin-top:8px;padding-top:8px}
  .ap-wl-main{display:flex;flex-direction:column;min-width:0}
  .ap-wl-main b{font-size:12px;color:#0f172a}
  .ap-wl-main span{font-size:10px;color:#6b7280;margin-top:1px}
  .ap-wl-pill{font-size:9.5px;font-weight:700;border-radius:999px;padding:3px 8px;background:#fff4e5;color:#8a4b00;white-space:nowrap}
  .ap-wl-pill.ok{background:#e7f8ef;color:#0f7b4f}
  .ap-wl-deployed-head{font-size:9.5px;letter-spacing:.08em;text-transform:uppercase;color:#8b93a1;font-weight:700;margin-top:10px}
  .ap-deploy-note{margin-top:8px;font-size:10.5px;line-height:1.5;color:#8a4b00;background:#fff4e5;border:1px solid #ffd8a8;border-radius:10px;padding:8px 10px}
  .ap-amount-row{display:flex;align-items:center;gap:8px;border:1px solid #e6e8ee;border-radius:12px;padding:9px 11px;background:#fff}
  .ap-amount-row:focus-within{border-color:#1a6def;box-shadow:0 0 0 3px rgba(26,109,239,.10)}
  .ap-cur{color:#6b7280;font-size:13px}
  .ap-amount{border:0;outline:0;font-size:16px;font-weight:700;flex:1;min-width:0;background:transparent}
  .ap-avail{font-size:10px;color:#6b7280;white-space:nowrap}
  .ap-chart-empty{border:1px dashed #dbe1ea;border-radius:12px;padding:22px 14px;text-align:center;background:#fbfcfe}
  .ap-pos{color:#16a34a}
  .ap-neg{color:#dc2626}
  .ap-live-tile .val.ap-pos{color:#34d399}
  .ap-live-tile .val.ap-neg{color:#f87171}
  .ap-pool-hist{border:1px solid #e9edf4;border-radius:12px;background:#fff;padding:9px 10px}
  .ap-pool-head{display:flex;align-items:center;justify-content:space-between;font-size:9.5px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:#6b7280}
  .ap-pool-today{color:#1a6def;letter-spacing:0;text-transform:none;font-size:9.5px}
  .ap-pool-list{margin-top:5px}
  .ap-pool-row{display:grid;grid-template-columns:1.05fr 1fr 1fr 1fr .64fr;gap:3px;align-items:center;padding:4px 0;border-bottom:1px solid #f2f4f8;font-size:9px}
  .ap-pool-row:last-child{border-bottom:0}
  .ap-pool-row.is-today{background:#f5f9ff;border-radius:6px;padding-left:3px;padding-right:3px}
  .ap-pool-day{color:#475569;font-weight:600}
  .ap-pool-amt{text-align:right;font-weight:700;color:#0f172a}
  .ap-pool-active{text-align:right;font-weight:600;color:#334155}
  .ap-pool-pnl{text-align:right;font-weight:700}
  .ap-pool-rate{text-align:right;color:#6b7280}
  .ap-pool-open{margin-top:6px;font-size:9.5px;line-height:1.45;color:#6b7280;background:#f7faff;border:1px dashed #cfe0ff;border-radius:7px;padding:5px 7px}
  .ap-pool-legend{display:grid;grid-template-columns:1.05fr 1fr 1fr 1fr .64fr;gap:3px;padding-top:4px;font-size:7px;letter-spacing:.01em;text-transform:uppercase;color:#9aa1ad}
  .ap-pool-legend span:nth-child(n+2){text-align:right}
  .ap-pool-src{display:block;font-size:7.5px;letter-spacing:.02em;color:#8a6d1f;background:#fdf3d7;border-radius:4px;padding:0 3px;margin-top:1px;font-weight:700;white-space:nowrap}
  .ap-pool-formula{margin-top:5px;font-size:8.5px;line-height:1.4;color:#8b93a1;border-top:1px dashed #edf0f5;padding-top:5px}
  .ap-pool-empty{border:1px dashed #dbe1ea;border-radius:10px;padding:10px 12px;font-size:11px;color:#6b7280;background:#fbfcfe}
  `,document.head.appendChild(e)}
