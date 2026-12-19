import{api as E,esc as M,fmtUSD as $,compact as X}from"./app.js?v=74";const c=t=>Number(t)||0;export function sqlTime(t){if(!t)return 0;if(typeof t=="number")return t;const e=String(t).trim();if(/^\d{4}-\d{2}-\d{2}$/.test(e))return Date.parse(`${e}T00:00:00Z`);const a=e.includes("T")?e:e.replace(" ","T");return Date.parse(a.endsWith("Z")||/[+-]\d\d:\d\d$/.test(a)?a:`${a}Z`)}function tt(t){if(!t.length)return"";if(t.length<3)return"M"+t.map(a=>`${a[0].toFixed(1)},${a[1].toFixed(1)}`).join("L");let e=`M${t[0][0].toFixed(1)},${t[0][1].toFixed(1)}`;for(let a=0;a<t.length-1;a++){const o=t[a-1]||t[a],r=t[a],s=t[a+1],n=t[a+2]||s,d=r[0]+(s[0]-o[0])/6,m=r[1]+(s[1]-o[1])/6,h=s[0]-(n[0]-r[0])/6,v=s[1]-(n[1]-r[1])/6;e+=`C${d.toFixed(1)},${m.toFixed(1)} ${h.toFixed(1)},${v.toFixed(1)} ${s[0].toFixed(1)},${s[1].toFixed(1)}`}return e}export function revenueChartSvg(t,{up:e=!0,target:a=0,height:o=208}={}){if(!t||t.length<2)return'<div class="aprev-empty">The company revenue curve starts with the first closed trade cycle.</div>';const r=640,s=o,n={t:12,r:66,b:24,l:6},d=t.map(_=>c(_.cumulative)),m=Math.max(...d,a||0),h=Math.min(...d,0),v=m-h||1,w=_=>n.l+_*(r-n.l-n.r)/(t.length-1),f=_=>n.t+(1-(_-h)/v)*(s-n.t-n.b),b=d.map((_,S)=>[w(S),f(_)]),p=tt(b),l=`${p}L${w(t.length-1).toFixed(1)},${s-n.b}L${n.l},${s-n.b}Z`,x=e?"#10b981":"#ef4444",g="rev"+Math.random().toString(36).slice(2,8),y=b[b.length-1],L=t[0],D=t[t.length-1],F=a>0&&a<m+v?`<line x1="${n.l}" x2="${r-n.r}" y1="${f(a).toFixed(1)}" y2="${f(a).toFixed(1)}"
             stroke="#9ca3af" stroke-opacity="0.45" stroke-width="1" stroke-dasharray="4 4" />
       <text x="${r-n.r+6}" y="${f(a).toFixed(1)}" font-size="11" font-weight="600" fill="#6b7280">${M(X(a))}</text>
       <text x="${r-n.r+6}" y="${(f(a)+13).toFixed(1)}" font-size="9.5" fill="#9ca3af">target goal</text>`:"";return`<svg class="aprev-svg" viewBox="0 0 ${r} ${s}" preserveAspectRatio="none" role="img"
      aria-label="Company revenue from ${M(fmtDay(L.day))} to ${M(fmtDay(D.day))}${e?", up for the day":", down for the day"}">
    <defs>
      <linearGradient id="${g}" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="${x}" stop-opacity="0.28"/>
        <stop offset="100%" stop-color="${x}" stop-opacity="0"/>
      </linearGradient>
    </defs>
    ${F}
    <path d="${l}" fill="url(#${g})"/>
    <path d="${p}" fill="none" stroke="${x}" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/>
    <circle cx="${y[0].toFixed(1)}" cy="${y[1].toFixed(1)}" r="7" fill="${x}" opacity="0.16">
      <animate attributeName="r" values="5;11;5" dur="2.4s" repeatCount="indefinite"/>
      <animate attributeName="opacity" values="0.28;0;0.28" dur="2.4s" repeatCount="indefinite"/>
    </circle>
    <circle cx="${y[0].toFixed(1)}" cy="${y[1].toFixed(1)}" r="3.6" fill="${x}"/>
    <text x="${n.l}" y="${s-5}" font-size="10" fill="#9ca3af">${M(fmtDay(L.day))}</text>
    <text x="${r-n.r}" y="${s-5}" text-anchor="end" font-size="10" fill="#9ca3af">${M(fmtDay(D.day))}</text>
  </svg>`}export function countdown(t){if(t<=0)return"Cycle completed";const e=Math.floor(t/1e3),a=Math.floor(e/86400),o=Math.floor(e%86400/3600),r=Math.floor(e%3600/60),s=e%60;return`${String(a).padStart(2,"0")}d ${String(o).padStart(2,"0")}h ${String(r).padStart(2,"0")}m ${String(s).padStart(2,"0")}s`}const J=t=>`+${$(t,4)}`,et=["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];export const dayKey=t=>String(t||"").slice(0,10);export function fmtDay(t){const e=dayKey(t),a=/^(\d{4})-(\d{2})-(\d{2})$/.exec(e);return a?`${a[3]} ${et[Number(a[2])-1]||a[2]} ${a[1]}`:String(t||"\u2014")}function at(t){const e=sqlTime(t.started_at),a=sqlTime(t.ends_at),o=Number(t.duration_days)||7;return`<div class="aprev-plan" data-plan="${M(t.id)}"
      data-principal="${c(t.principal)}" data-daily="${c(t.daily_rate)}"
      data-start="${e}" data-end="${a}" data-days="${o}"
      data-accrued="${c(t.accrued_amount)}">
    <div class="aprev-plan-main">
      <div class="aprev-plan-h">
        <span class="aprev-dot"></span>
        <span class="aprev-plan-name">${M(t.plan||"Plan")}</span>
        <span class="aprev-milestone" data-milestone>Day 0/${o}</span>
      </div>
      <div class="aprev-bar"><i data-bar style="width:0%"></i></div>
      <div class="aprev-plan-meta">
        Principal ${$(c(t.principal),0)} \xB7 ${Number((c(t.daily_rate)||0).toFixed(2))}% daily \xB7
        <span data-timer class="aprev-timer">\u2014</span>
      </div>
    </div>
    <div class="aprev-roi">
      <span class="aprev-roi-lbl">Live ROI</span>
      <b data-roi>${J(c(t.accrued_amount))}</b>
    </div>
  </div>`}function nt(t){const e=["th","st","nd","rd"],a=t%100;return t+(e[(a-20)%10]||e[a]||e[0])}export function fmtStamp(t){const e=new Date(t),a=e.toLocaleDateString("en-GB",{weekday:"short"}),o=e.toLocaleDateString("en-GB",{month:"short"}),r=e.getHours()>=12?"PM":"AM",s=e.getHours()%12||12,n=d=>String(d).padStart(2,"0");return`${a} ${nt(e.getDate())} ${o} \xB7 ${n(s)}:${n(e.getMinutes())}:${n(e.getSeconds())} ${r}`}function st(t){if(t<=0)return"now";const e=Math.floor(t/1e3),a=Math.floor(e/86400),o=Math.floor(e%86400/3600),r=Math.floor(e%3600/60),s=e%60;return a>0?`${a}d ${String(o).padStart(2,"0")}h`:`${String(o).padStart(2,"0")}h ${String(r).padStart(2,"0")}m ${String(s).padStart(2,"0")}s`}export function milestoneSteps(t,e=Date.now()){const a=sqlTime(t.started_at),o=sqlTime(t.ends_at),r=Math.max(1,Number(t.duration_days)||7),s=864e5,n=Math.abs(o-a-r*s)<36e5?s:Math.max(1,(o-a)/r),d=[];for(let m=0;m<=r;m++){const h=a+m*n;d.push({step:m,total:r,at:h,pct:m/r*100,seconds:Math.round(m*n/1e3),done:e>=h})}return{steps:d,start:a,end:o,days:r,stepMs:n,matured:e>=o}}export function creditedForStep(t,e,a,o){const r=Array.isArray(t.daily_returns)?t.daily_returns:[];if(!(e>0))return null;const s=new Date(o+(e-1)*a).toISOString().slice(0,10);return r.find(n=>dayKey(n.day)===s)||null}export function milestoneState(t,e,a=Date.now(),opts={}){const{steps:o,days:r,stepMs:s,start:n,end:d,matured:m}=milestoneSteps(t,a),h=o[Math.max(0,Math.min(r,Number(e)||0))],v=e===r,w=a>=h.at,f=creditedForStep(t,e,s,n),b=v&&(t.net_profit!==null&&t.net_profit!==void 0||t.status==="completed"),cur=Math.max(1,Math.min(r,Math.floor(Math.max(0,a-n)/s)+1)),principal=c(t.principal),dailyRate=c(t.daily_rate),poolRate=Number(opts&&opts.poolRate)||0,rets=Array.isArray(t.daily_returns)?t.daily_returns:[],lastActual=rets.length?c(rets[rets.length-1].amount):0,estimate=principal>0&&dailyRate>0?(poolRate>0?principal*poolRate*(dailyRate/100):lastActual):0;let p;v?p=m?b?"matured":"payout_pending":"pending":e===0||w?p="completed":e===cur?p="in_progress":p="pending";let l;return e===0?l="Plan activated \u2014 counter starts at 0.00 profit":v?l=p==="matured"?"Plan matured \u2014 capital + net profit paid":p==="payout_pending"?"Plan matured \u2014 payout being prepared":"Plan matures \u2014 capital + profit ready for payout":l=`Day ${e} ${p==="completed"?"completed":p==="in_progress"?"in progress":"pending"}`,{step:e,days:r,at:h.at,end:d,status:p,desc:l,final:v,matured:m,amount:p==="completed"&&f?Number(f.amount)||0:null,recorded:!!f,estimate:p==="completed"||p==="matured"||p==="payout_pending"?null:estimate,day:f?dayKey(f.day):null,net:v&&b?Number(t.net_profit)||0:null,gross:v&&b&&t.gross_profit!=null?Number(t.gross_profit)||0:null,fee:v&&b&&t.fee_amount!=null?Number(t.fee_amount)||0:null,feePct:t.fee_pct!=null?Number(t.fee_pct):null}}function W(t){if(t.status==="completed"&&t.amount!==null)return`<span class="apms-step-roi${t.amount<0?" is-neg":""}" title="${t.day?`Credited for ${M(fmtDay(t.day))}`:"Daily profit"}">${t.amount<0?"\u2212":"+"}${$(Math.abs(t.amount))}</span>`;if((t.status==="in_progress"||t.status==="pending")&&t.estimate>0)return`<span class="apms-step-roi apms-step-est" title="Estimated daily profit at the latest pool rate">est. +${$(t.estimate)}</span>`;if(t.status==="matured"&&t.net!==null){const e=t.fee?` \xB7 fee ${$(t.fee,2)}${t.feePct!=null?` (${t.feePct}%)`:""}`:"";return`<span class="apms-step-roi" title="Gross ${t.gross!==null?$(t.gross,2):"\u2014"}${e}">net +${$(t.net)}</span>`}return""}export function milestonePanelHtml(t,e=Date.now(),opts={}){const{steps:a,days:o}=milestoneSteps(t,e),r=a.map(s=>{const n=milestoneState(t,s.step,e,opts);return`<li class="apms-step${s.step===o?" apms-final":""}${n.status==="in_progress"?" current":""}" data-step="${s.step}" data-state="${n.status}">
      <span class="apms-dot"></span>
      <div class="apms-step-main">
        <div class="apms-step-h"><b>${s.step}/${o}</b><span data-desc>${M(n.desc)}</span></div>
        <div class="apms-step-meta">${s.seconds.toLocaleString("en-US")} s counted${s.step?` \xB7 ${Math.round(s.seconds/3600)} h`:""}</div>
      </div>
      <span data-roi-cell>${W(n)}</span>
      <time class="apms-step-t" datetime="${new Date(s.at).toISOString()}">${fmtStamp(s.at)}</time>
    </li>`}).join("");return`<div class="apms-head">
      <div>
        <div class="apms-title">Day milestones \xB7 ${M(t.plan||"Plan")}</div>
        <div class="apms-sub" data-ms-sub>Day 0/${o} \xB7 0% complete</div>
      </div>
      <span class="apms-badge" data-ms-badge>Running</span>
    </div>
    <div class="apms-progress"><i data-ms-bar style="width:0%"></i></div>
    <div class="apms-next" data-ms-next>Next milestone in \u2014</div>
    <ol class="apms-list">${r}</ol>`}export function renderMilestonePanel(t,e,opts={}){if(!t)return null;const a=milestoneSteps(e,Date.now());if(!a.start||!a.end||a.end<=a.start)return t.innerHTML="",null;t.classList.add("apms"),t.innerHTML=milestonePanelHtml(e,Date.now(),opts);const o=t.querySelector("[data-ms-sub]"),r=t.querySelector("[data-ms-badge]"),s=t.querySelector("[data-ms-bar]"),n=t.querySelector("[data-ms-next]"),d=[...t.querySelectorAll("[data-step]")],m=(f,b,p)=>{const l=milestoneState(e,b,p,opts);f.dataset.state=l.status,f.classList.toggle("done",l.status==="completed"||l.status==="matured"),f.classList.toggle("current",l.status==="in_progress"||l.status==="payout_pending"),f.classList.toggle("final-done",l.status==="matured");const x=f.querySelector("[data-desc]");x&&(x.textContent=l.desc);const g=f.querySelector("[data-roi-cell]");g&&(g.innerHTML=W(l))};let h=-1;const v=()=>{if(!document.body.contains(t)){clearInterval(w);return}const f=Date.now(),{steps:b,days:p,matured:l}=milestoneSteps(e,f),x=b.filter(g=>g.done).length-1;if(x!==h){h=x;const g=Math.min(100,x/p*100);if(s&&(s.style.width=`${g.toFixed(2)}%`),o&&(o.textContent=l?`${p}/${p} \xB7 100% complete`:`Day ${Math.max(0,x)}/${p} \xB7 ${g.toFixed(2)}% complete`),r){const y=e.net_profit!==null&&e.net_profit!==void 0||e.status==="completed";r.textContent=l?y?"Completed \xB7 paid":"Matured \xB7 payout pending":"Running",r.className=`apms-badge${l&&y?" apms-badge-done":""}`}}if(d.forEach((g,y)=>m(g,y,f)),n)if(l)n.textContent="Cycle complete \u2014 100% reached, profit locked and queued for payout.";else{const g=b.find(y=>!y.done);n.textContent=g?`Next milestone ${g.step}/${p} in ${st(g.at-f)}`:""}};v();const w=setInterval(v,1e3);return t._apMsStop=()=>clearInterval(w),{stop:()=>clearInterval(w)}}export async function renderLedgerCard(t,{days:e=30,showPlans:a=!0,height:o=208,publicView:r=!1}={}){if(!t)return null;const[s,n]=await Promise.all([E(`/api/revenue/series?days=${e}`).catch(()=>null),E("/api/me").catch(()=>({user:null}))]),d=s||{series:[],up:!0,total:0,target:0,today:null},m=d.up!==!1,h=d.series||[],v=h.filter(i=>c(i.net_return)>=0).length,w=h.reduce((i,u)=>!i||c(u.net_return)>c(i.net_return)?u:i,null),f=n&&n.user&&n.user.id,b=(n&&n.investments||[]).filter(i=>i.status==="active"&&(i.user_id==null||f==null||Number(i.user_id)===Number(f))),p=d.latest||d.today||null,l=d.today||null,x=l||p,g=!!(d.cycle&&d.cycle.settled),y=l?g?"closed":"live":"",L=l?"Today's revenue":p?`Latest revenue \xB7 ${fmtDay(p.day)}`:"Latest revenue",D=c(n&&n.todayEstimate),F=c(n&&n.perSecond),_=c(n&&n.liveEarnings);t.innerHTML=`
  <div class="aprev${m?"":" down"}" data-aprev>
    <div class="aprev-head">
      <div class="aprev-total-wrap">
        <div class="aprev-total numeric" data-rev-total>${$(d.total,2)}</div>
        <div class="aprev-total-lbl">cumulative revenue \xB7 last ${d.series.length||e} days</div>
      </div>
      <span class="aprev-badge" title="${l?`${g?"Today's cycle has closed (23:00 UTC)":"Today's cycle is live \u2014 the desk settles at 23:00 UTC"}`:p?`Latest closed cycle \xB7 ${fmtDay(p.day)}`:"No cycle has closed yet"}">
        <i class="aprev-live-dot"></i>${l?`${m?"Profit today":"Loss today"} \xB7 ${y}`:p?m?"Latest cycle in profit":"Latest cycle at a loss":"Awaiting cycle"}
      </span>
    </div>

    <div class="aprev-chart" data-rev-chart>${revenueChartSvg(d.series,{up:m,target:c(d.target),height:o})}</div>

    <div class="aprev-strip">
      <div class="aprev-strip-tile">
        <span class="aprev-strip-lbl">${L}</span>
        <b class="numeric">${x?$(x.revenue,0):"\u2014"}</b>
      </div>
      <div class="aprev-strip-tile">
        <span class="aprev-strip-lbl">${l?`Day result \xB7 ${y}`:"Latest day result"}</span>
        <b class="numeric ${x&&c(x.net_return)<0?"aprev-neg":"aprev-pos"}">${x?`${c(x.net_return)>=0?"+":""}${c(x.net_return).toFixed(2)}%`:"\u2014"}</b>
      </div>
      ${r?`<div class="aprev-strip-tile">
        <span class="aprev-strip-lbl">Best day</span>
        <b class="numeric aprev-pos">${w?`+${c(w.net_return).toFixed(2)}%`:"\u2014"}</b>
      </div>
      <div class="aprev-strip-tile">
        <span class="aprev-strip-lbl">Days in profit</span>
        <b class="numeric">${v}/${d.series.length||e}</b>
      </div>`:`<div class="aprev-strip-tile">
        <span class="aprev-strip-lbl">Your live earnings</span>
        <b class="numeric" data-live-total>${$(_,4)}</b>
      </div>
      <div class="aprev-strip-tile">
        <span class="aprev-strip-lbl">Today's estimate</span>
        <b class="numeric" data-today-live>${$(D,2)}</b>
      </div>`}
    </div>

    ${a?`
    <div class="aprev-plans">
      <div class="aprev-plans-h">
        <span>My active investment plans (<b data-plan-count>${b.length}</b>)</span>
        <a href="/active-plans">Manage</a>
      </div>
      <div data-plan-list>
        ${b.length?b.map(at).join(""):`<div class="aprev-no-plans">
               <b>No plan is running yet.</b>
               <span>Activate a strategy and this card starts counting your profit, second by second.</span>
               <a class="aprev-cta" href="/invest">Open a plan</a>
             </div>`}
      </div>
    </div>`:""}
  </div>`;const S=t.querySelector("[data-aprev]");if(!S)return null;const N=[...S.querySelectorAll("[data-plan]")],A=N.reduce((i,u)=>i+c(u.dataset.principal),0),I=S.querySelector("[data-live-total]"),H=S.querySelector("[data-today-live]"),P=Date.now();N.forEach(i=>{const u=c(i.dataset.principal),k=c(i.dataset.daily),z=A>0?u/A:0,C=D/86400*z;i._ratePerSecond=C>0?C:u*(k/100)/86400,i._accrued=c(i.dataset.accrued)});const q=()=>{if(!document.body.contains(S)){T();return}const i=Date.now();I&&(I.textContent=$(_+F*((i-P)/1e3),4)),H&&(H.textContent=$(D+F*((i-P)/1e3),2)),N.forEach(u=>{const k=c(u.dataset.start),z=c(u.dataset.end),C=c(u.dataset.days)||7,j=Math.max(1,(z-k)/1e3),B=Math.min(j,Math.max(0,(i-k)/1e3)),O=i>=z;O?u._shown==null&&(u._shown=u._accrued):u._shown=u._accrued+u._ratePerSecond*((i-P)/1e3);const Q=u._shown,R=u.querySelector("[data-roi]"),G=u.querySelector("[data-timer]"),U=u.querySelector("[data-milestone]"),Z=u.querySelector("[data-bar]");if(R&&(R.textContent=J(Q)),G&&(G.textContent=O?"Cycle completed":`\u23F1 ${countdown(z-i)} left`),U){const V=k>0?Math.min(C,Math.floor(B/86400)):0;U.textContent=`Day ${Math.max(1,V||1)}/${C}`}Z&&(Z.style.width=`${Math.min(100,B/j*100).toFixed(2)}%`)})};q();const Y=setInterval(q,1e3),K=setInterval(async()=>{if(document.body.contains(S))try{const i=await E(`/api/revenue/series?days=${e}`);if(!i||!i.series)return;const u=S.querySelector("[data-rev-chart]"),k=S.querySelector("[data-rev-total]");u&&(u.innerHTML=revenueChartSvg(i.series,{up:i.up!==!1,target:c(i.target),height:o})),k&&(k.textContent=$(i.total,2)),S.classList.toggle("down",i.up===!1)}catch{}},5*6e4),T=()=>{clearInterval(Y),clearInterval(K)};return t._apLedgerStop=T,{stop:T,refresh:q}}export function injectLedgerStyles(){if(document.getElementById("ap-ledger-style"))return;const t=document.createElement("style");t.id="ap-ledger-style",t.textContent=`
  .aprev{border:1px solid #e6e8ee;border-radius:16px;background:#fff;padding:16px 16px 6px;box-shadow:0 1px 2px #1018280a,0 18px 40px -34px #10182859}
  .aprev-head{display:flex;align-items:flex-start;justify-content:space-between;gap:10px}
  .aprev-total{font-family:var(--font-display);font-size:24px;font-weight:700;letter-spacing:-.02em;line-height:1.1;color:#0f172a}
  .aprev-total-lbl{font-size:11px;color:#6b7280;margin-top:3px}
  .aprev-badge{display:inline-flex;align-items:center;gap:6px;font-size:10.5px;font-weight:600;border-radius:999px;padding:4px 9px;color:#0f9b6c;background:#e7f8f0;white-space:nowrap}
  .aprev.down .aprev-badge{color:#c53434;background:#fdeaea}
  .aprev-live-dot{width:6px;height:6px;border-radius:99px;background:currentColor;box-shadow:0 0 0 0 currentColor;animation:aprev-pulse 1.9s infinite}
  .aprev.down .aprev-live-dot{animation:none;opacity:.9}
  @keyframes aprev-pulse{0%{box-shadow:0 0 0 0 #10b98166}70%{box-shadow:0 0 0 7px #10b98100}100%{box-shadow:0 0 0 0 #10b98100}}
  .aprev-chart{margin-top:8px;height:auto}
  .aprev-svg{width:100%;height:208px;display:block}
  @media(max-width:640px){.aprev-svg{height:172px}}
  .aprev-empty{border:1px dashed #dbe1ea;border-radius:12px;padding:26px 14px;text-align:center;font-size:11.5px;color:#6b7280;background:#fbfcfe}
  .aprev-strip{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin:6px 0 14px}
  @media(min-width:640px){.aprev-strip{grid-template-columns:repeat(4,minmax(0,1fr))}}
  .aprev-strip-tile{background:#f7f9fc;border:1px solid #eef1f6;border-radius:10px;padding:8px 10px;min-width:0}
  .aprev-strip-lbl{display:block;font-size:9px;letter-spacing:.06em;text-transform:uppercase;color:#8b93a1;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .aprev-strip-tile b{display:block;margin-top:2px;font-size:13.5px;font-weight:700;color:#0f172a}
  .aprev-pos{color:#0f9b6c!important}
  .aprev-neg{color:#c53434!important}
  .aprev-plans{border-top:1px solid #eef1f6;padding-top:11px;padding-bottom:10px}
  .aprev-plans-h{display:flex;align-items:center;justify-content:space-between;font-size:10px;letter-spacing:.06em;text-transform:uppercase;color:#8b93a1;font-weight:700;margin-bottom:9px}
  .aprev-plans-h a{color:#1a6def;text-transform:none;letter-spacing:0;font-weight:600;font-size:11px}
  .aprev-plan{display:flex;align-items:center;gap:12px;background:#f7f9fc;border:1px solid #eef1f6;border-radius:11px;padding:10px 12px;margin-bottom:8px}
  .aprev-plan-main{flex:1;min-width:0}
  .aprev-plan-h{display:flex;align-items:center;gap:6px;flex-wrap:wrap}
  .aprev-dot{width:7px;height:7px;border-radius:99px;background:#10b981;box-shadow:0 0 6px #10b981;flex:none}
  .aprev-plan-name{font-size:12.5px;font-weight:700;color:#0f172a}
  .aprev-milestone{font-size:9.5px;font-weight:700;color:#1a6def;background:#e8f2ff;border-radius:99px;padding:2px 7px}
  .aprev-bar{height:5px;border-radius:99px;background:#e7ebf2;margin:6px 0 5px;overflow:hidden}
  .aprev-bar i{display:block;height:100%;border-radius:99px;background:linear-gradient(90deg,#1a6def,#10b981);transition:width .5s linear}
  .aprev-plan-meta{font-size:10px;color:#6b7280;line-height:1.4}
  .aprev-timer{color:#5b6ef5;font-variant-numeric:tabular-nums}
  .aprev-roi{text-align:right;flex:none}
  .aprev-roi-lbl{display:block;font-size:8.5px;letter-spacing:.08em;text-transform:uppercase;color:#8b93a1;font-weight:700}
  .aprev-roi b{display:block;font-size:14px;font-weight:800;color:#10b981;font-variant-numeric:tabular-nums;white-space:nowrap}
  .aprev-no-plans{display:flex;flex-direction:column;gap:4px;align-items:flex-start;background:#f7f9fc;border:1px dashed #dbe1ea;border-radius:11px;padding:12px 14px}
  .aprev-no-plans b{font-size:12px;color:#0f172a}
  .aprev-no-plans span{font-size:10.5px;color:#6b7280;line-height:1.45}
  .aprev-cta{margin-top:4px;font-size:11px;font-weight:600;color:#fff;background:#1a6def;border-radius:8px;padding:6px 11px}
  @media(prefers-reduced-motion:reduce){.aprev-live-dot{animation:none}.aprev-bar i{transition:none}}
  /* ---- 7-day milestone ladder ---- */
  .apms{border:1px solid #e6e8ee;border-radius:14px;background:#fff;padding:14px 14px 8px;margin-top:10px}
  .apms-head{display:flex;align-items:flex-start;justify-content:space-between;gap:10px}
  .apms-title{font-family:var(--font-display);font-size:13px;font-weight:700;color:#0f172a}
  .apms-sub{font-size:11px;color:#6b7280;margin-top:2px}
  .apms-badge{flex:none;font-size:10px;font-weight:700;letter-spacing:.02em;border-radius:999px;padding:3px 9px;color:#1a6def;background:#e8f2ff;white-space:nowrap}
  .apms-badge-done{color:#0f9b6c;background:#e7f8f0}
  .apms-progress{height:6px;border-radius:99px;background:#eef1f6;overflow:hidden;margin:10px 0 6px}
  .apms-progress i{display:block;height:100%;border-radius:99px;background:linear-gradient(90deg,#1a6def,#10b981);transition:width .6s ease}
  .apms-next{font-size:10px;color:#8b93a1;margin-bottom:8px;font-variant-numeric:tabular-nums}
  .apms-list{position:relative;padding-left:2px}
  .apms-step{position:relative;display:flex;align-items:flex-start;gap:9px;padding:7px 0 7px 2px;border-top:1px solid #f1f3f7}
  .apms-step:first-child{border-top:0}
  .apms-dot{position:relative;z-index:1;flex:none;width:13px;height:13px;border-radius:99px;border:2px solid #dbe1ea;background:#fff;margin-top:2px}
  .apms-step.done .apms-dot{border-color:#10b981;background:#10b981}
  .apms-step.done .apms-dot:after{content:"";position:absolute;left:2.5px;top:0.5px;width:4px;height:7px;border:1.6px solid #fff;border-top:0;border-left:0;transform:rotate(45deg)}
  .apms-step.current .apms-dot{border-color:#1a6def;background:#fff;box-shadow:0 0 0 3px #1a6def1f}
  .apms-step.current .apms-dot:after{content:"";position:absolute;inset:2px;border-radius:99px;background:#1a6def;animation:apms-blink 1.6s infinite}
  .apms-step.final-done .apms-dot{border-color:#f0b429;background:#f0b429;box-shadow:0 0 0 3px #f0b42924}
  .apms-step.final-done .apms-dot:after{content:"";position:absolute;left:2.5px;top:0.5px;width:4px;height:7px;border:1.6px solid #fff;border-top:0;border-left:0;transform:rotate(45deg)}
  @keyframes apms-blink{0%,100%{opacity:1}50%{opacity:.35}}
  .apms-step-main{flex:1;min-width:0}
  .apms-step-h{display:flex;flex-wrap:wrap;align-items:baseline;gap:6px;font-size:11.5px;color:#5b6270;line-height:1.25}
  .apms-step-h b{font-size:11.5px;font-weight:800;color:#0f172a;font-variant-numeric:tabular-nums}
  .apms-step.done .apms-step-h b{color:#0f9b6c}
  .apms-step.current .apms-step-h b{color:#1a6def}
  .apms-step.final-done .apms-step-h b{color:#b07d0a}
  .apms-step-meta{font-size:9.5px;color:#9aa1ad;margin-top:2px;font-variant-numeric:tabular-nums}
  .apms-step-t{flex:none;font-size:9.5px;color:#8b93a1;text-align:right;white-space:nowrap;font-variant-numeric:tabular-nums;margin-top:1px}
  .apms-step.done .apms-step-t{color:#0f9b6c}
  .apms-step.current .apms-step-t{color:#1a6def;font-weight:700}
  .apms-step.pending .apms-step-t{color:#b3b9c4}
  .apms-step-roi{flex:none;margin-left:auto;align-self:center;font-size:10.5px;font-weight:800;color:#0f9b6c;font-variant-numeric:tabular-nums;white-space:nowrap;margin-top:1px}
  .apms-step-roi.is-neg{color:#c53434}
  .apms-step-est{color:#7c8aa0;font-weight:700;font-size:10px}
  @media(max-width:520px){
    .apms-step{flex-wrap:wrap}
    .apms-step-t{width:100%;text-align:left;padding-left:22px;margin-top:-2px}
  }
  @media(prefers-reduced-motion:reduce){.apms-step.current .apms-dot:after{animation:none}.apms-progress i{transition:none}}
  `,document.head.appendChild(t)}
