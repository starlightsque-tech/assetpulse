import{api as f,toast as c,esc as a,fmtUSD as x,fmtNum as F,dateShort as P,applyContent as lt,b64uEnc as G,b64uDec as K}from"./app.js?v=76";import{tierPill as at,tierNameOf as ct}from"./tier.js?v=2";const k=(t,u=document)=>u.querySelector(t),I=(t,u=document)=>[...u.querySelectorAll(t)],z=(t,u=2)=>`${Number(t||0).toFixed(u)}%`,L=t=>{const u=k("#view");return u.innerHTML=t,lt(),u},U=()=>L(`<div class="mx-auto max-w-md"><div class="card card-pad text-center">
  <h1 class="display text-[18px] font-bold">Sign in required</h1>
  <p class="mt-2 text-[12.5px] text-muted">Please sign in to open your account.</p>
  <div class="mt-4 flex justify-center gap-2"><a class="btn btn-dark btn-sm" href="/login">Sign in</a><a class="btn btn-ghost btn-sm" href="/signup">Create account</a></div>
</div></div>`),R=t=>{const u={approved:"badge-live",sent:"badge-live",completed:"badge-live",verified:"badge-live",active:"badge-live",processing:"badge-warn",pending:"badge-warn",under_review:"badge-on",requirements:"badge-warn",submitted:"badge-on",declined:"badge-warn",rejected:"badge-warn",useful:"badge-live",rewarded:"badge-live",joined:"badge-on",open:"badge-on",resolved:"badge-live",new:"badge-on",frozen:"badge-warn",disabled:"badge-warn"},s=String(t||"").trim().toLowerCase(),d=s==="approved"||s==="completed"?"Approved":s==="rejected"||s==="declined"||s==="failed"?"Rejected":s==="pending"||s==="processing"?"Pending":String(t||"").replace(/_/g," ");return`<span class="${u[s]||"badge-on"}">${a(d)}</span>`},J=(t,u)=>{const s=String(t||"").trim().toLowerCase();return s==="rejected"||s==="declined"||s==="failed"?"REJECTED":Number(u)===1||s==="approved"||s==="completed"||s==="credited"||s==="complete"?"APPROVED":"PENDING"};export const readImage=(t,u=900,s=.78)=>new Promise((d,e)=>{const i=new FileReader;i.onload=()=>{const l=new Image;l.onload=()=>{const n=Math.min(1,u/Math.max(l.width,l.height)),p=document.createElement("canvas");p.width=Math.round(l.width*n),p.height=Math.round(l.height*n),p.getContext("2d").drawImage(l,0,0,p.width,p.height),d(p.toDataURL("image/jpeg",s))},l.onerror=e,l.src=i.result},i.onerror=e,i.readAsDataURL(t)});const st=document.createElement("style");st.textContent=`
.tier-card{position:relative;border-radius:16px;padding:18px;border:1px solid #e6e8ec;background:#fff;overflow:hidden}
.tier-card.free{background:#fff}
.tier-card.premium{background:linear-gradient(160deg,#f2f7ff,#fff 60%);border-color:#c9dcff}
.tier-card.supreme{background:linear-gradient(160deg,#f6f1ff,#fff 55%);border-color:#dcc9ff}
.tier-card.unlimited{background:linear-gradient(150deg,#2a2417,#3a2f18 45%,#1b2330);border-color:#5b4a17;color:#fff}
.tier-card.unlimited .tier-muted{color:#e9dcae}
.tier-card .tier-head{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px}
.tier-card .tier-name{font-family:Poppins,Inter,sans-serif;font-weight:800;font-size:17px;letter-spacing:-.01em}
.tier-card.premium .tier-name{color:#1a6def}
.tier-card.supreme .tier-name{color:#7c3aed}
.tier-card.unlimited .tier-name{color:#f0b429}
.tier-card .tier-fee{font-family:Poppins,Inter,sans-serif;font-size:22px;font-weight:800}
.tier-card .tier-row{display:flex;justify-content:space-between;font-size:11.5px;padding:4px 0;border-bottom:1px dashed #e9ecf1}
.tier-card.unlimited .tier-row{border-color:#ffffff1f}
.progress-dots{display:flex;align-items:center;gap:0;margin-top:10px}
.pdot{display:flex;flex-direction:column;align-items:center;gap:6px;flex:1;position:relative}
.pdot .circle{width:16px;height:16px;border-radius:999px;background:#dfe3ea;display:grid;place-items:center;font-size:9px;color:#fff;z-index:2}
.pdot.done .circle{background:#10b981}
.pdot.now .circle{background:#f0b429;animation:beep 1.4s infinite}
.pdot.wait .circle{background:#1a6def;animation:beepblue 1.4s infinite}
.pdot .line{position:absolute;top:8px;left:-50%;width:100%;height:2px;background:#e9ecf1;z-index:1}
.pdot:first-child .line{display:none}
.pdot.done .line,.pdot.now .line{background:#10b981}
.pdot .lbl{font-size:9.5px;color:#6b7280;text-align:center;line-height:1.2}
@keyframes beep{0%{box-shadow:0 0 0 0 #f0b429a0}70%{box-shadow:0 0 0 7px #f0b42900}100%{box-shadow:0 0 0 0 #f0b42900}}
@keyframes beepblue{0%{box-shadow:0 0 0 0 #1a6defa0}70%{box-shadow:0 0 0 7px #1a6def00}100%{box-shadow:0 0 0 0 #1a6def00}}
.bank-card{border-radius:18px;padding:18px;color:#fff;background:linear-gradient(130deg,#1b2330,#2f3b4f 55%,#111826);box-shadow:0 24px 50px -28px #000c;position:relative;overflow:hidden}
.bank-card .num{font-family:Poppins,Inter,sans-serif;letter-spacing:.14em;font-size:16px;margin:18px 0 10px}
.bank-card .meta{display:flex;justify-content:space-between;font-size:9.5px;text-transform:uppercase;letter-spacing:.12em;opacity:.85}
.bank-card .brand{position:absolute;right:16px;top:14px;font-family:Poppins,Inter,sans-serif;font-weight:800;font-size:13px;color:#fff}
.bank-card .chip{width:30px;height:22px;border-radius:5px;background:linear-gradient(135deg,#f5d98b,#c99a2e)}
.thumb-sticker{width:22px;height:22px;object-fit:contain}
.timeline{border-left:2px solid #e9ecf1;margin-left:6px;padding-left:14px}
.timeline .row{position:relative;padding-bottom:10px}
.timeline .row:before{content:'';position:absolute;left:-20px;top:4px;width:8px;height:8px;border-radius:99px;background:#1a6def}
.tier-band{border-radius:14px;padding:12px 14px;display:flex;align-items:center;justify-content:space-between;gap:10px}
.tier-band.free{background:#f3f4f7;border:1px solid #e6e8ec}
.tier-band.premium{background:linear-gradient(120deg,#eaf2ff,#f7fbff);border:1px solid #c9dcff}
.tier-band.supreme{background:linear-gradient(120deg,#f3ecff,#fbf8ff);border:1px solid #dcc9ff}
.tier-band.unlimited{background:linear-gradient(120deg,#2a2417,#1b2330);border:1px solid #5b4a17;color:#fff}
`,document.head.appendChild(st);export async function kyc(){const t=await f("/api/kyc");if(!t.ok)return U();const u=t.documents||[],s=[["id","Government ID or passport","A clear photo of the photo page."],["address","Proof of address","Utility bill or bank statement, last 3 months."],["selfie","Selfie with your ID","Hold your ID next to your face in good light."]],d=e=>u.find(i=>i.kind===e);L(`<div class="mx-auto max-w-[760px] space-y-3">
    <div class="flex items-center gap-2"><a class="text-[12px] text-muted" href="/dashboard">\u2190 Dashboard</a><h1 class="display text-[18px] font-bold">Identity verification</h1></div>
    <div class="card p-4">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div><div class="text-[12px] text-muted">Current status</div><div class="display mt-1 text-[18px] font-bold capitalize">${a(t.status)}</div></div>
        ${R(t.status==="verified"?"verified":t.status)}
      </div>
      <p class="mt-2 text-[11.5px] leading-relaxed text-muted">KYC keeps your account and withdrawals protected. Upload all three documents; our team reviews them and your status updates automatically.</p>
    </div>

    <div class="grid gap-3 sm:grid-cols-3">
      ${s.map(([e,i,l])=>{const n=d(e);return`<div class="card p-4">
          <div class="display text-[12.5px] font-semibold">${i}</div>
          <p class="mt-1 text-[10.5px] text-muted">${l}</p>
          <div class="mt-2">${n?`${R(n.status)}<div class="mt-1 text-[10px] text-muted">${a(n.filename)} \xB7 ${Math.round(n.size/1024)} KB</div>`:'<span class="badge-warn">not uploaded</span>'}</div>
          <label class="btn btn-ghost btn-sm mt-3 cursor-pointer">${n?"Replace file":"Upload"}
            <input type="file" class="hidden" accept="image/*,application/pdf" data-kyc="${e}" />
          </label>
        </div>`}).join("")}
    </div>

    <div class="card p-4">
      <h2 class="display text-[13.5px] font-bold">Review activity</h2>
      <div class="timeline mt-3">
        ${(t.audit||[]).length?t.audit.map(e=>`<div class="row"><div class="text-[11.5px]"><b>${a(e.action)}</b> \u2014 ${a(e.note||"")}</div><div class="text-[10px] text-muted">${P(e.created_at)} \xB7 ${a(e.actor_name||"system")}</div></div>`).join(""):'<p class="text-[11.5px] text-muted">Nothing yet.</p>'}
      </div>
    </div>
  </div>`),I("[data-kyc]").forEach(e=>e.onchange=async i=>{const l=i.target.files?.[0];if(!l)return;if(l.size>3*1024*1024)return c("File must be under 3 MB.","err");const n=/pdf$/i.test(l.type)?await new Promise(p=>{const g=new FileReader;g.onload=()=>p(g.result),g.readAsDataURL(l)}):await readImage(l,1400,.8);try{const p=await f("/api/kyc/upload",{method:"POST",body:JSON.stringify({kind:e.dataset.kyc,filename:l.name,mime:l.type||"image/jpeg",data:n})});c(p.message||"Uploaded."),kyc()}catch(p){c(p.message,"err")}})}export async function card(){const t=await f("/api/cards");if(!t.ok)return U();const u=t.cards||[],s=u.find(l=>l.status==="under_review"||l.status==="processing"),d=l=>`<div class="mx-auto max-w-[820px] space-y-3">
    <div class="flex items-center gap-2"><a class="text-[12px] text-muted" href="/dashboard">\u2190 Dashboard</a><h1 class="display text-[18px] font-bold">My cards</h1></div>
    ${l}</div>`;u.length?L(d(u.map(pt).join("")+(s?"":`
      <div class="card p-4">
        <div class="display text-[13px] font-bold">Need another card?</div>
        <div class="mt-2 flex flex-wrap gap-2">
          <button class="btn btn-ghost btn-sm" data-apply="physical">Apply for a physical card</button>
        </div>
      </div>
      <div class="card p-4" data-form hidden></div>`))):L(d(`
      <div class="card p-4">
        <h2 class="display text-[14px] font-bold">Apply for an Assetpulse card</h2>
        <p class="mt-1 text-[11.5px] text-muted">Apply for the Assetpulse physical card. Applications are reviewed by our team within 48 hours.</p>
        <div class="mt-3 grid gap-3 sm:grid-cols-2">
          <div class="tier-card supreme">
            <div class="tier-head"><span class="tier-name">Physical card</span><span class="badge-on">${x(t.prices?.physical||25)}</span></div>
            <p class="text-[11.5px] text-muted">For investment payments, ATM withdrawals, crypto payments and online purchases.</p>
            <div class="mt-3">
              <div class="label-xs mb-1">How your card looks</div>
              <img src="${t.sample_url||"/assets/card/card-base.png?v=2"}" alt="Assetpulse physical card sample" loading="lazy"
                   style="display:block;width:100%;aspect-ratio:560/357;object-fit:cover;border-radius:12px;box-shadow:0 12px 26px -16px rgba(0,0,0,.55)" />
              <div class="mt-1 text-[10px] text-muted">Sample card \u2014 your name, card number and expiry date are printed on yours.</div>
            </div>
            <button class="btn btn-dark btn-sm mt-3 w-full" data-apply="physical">Apply for Assetpulse physical card</button>
          </div>
        </div>
      </div>
      <div class="card p-4" data-form hidden></div>
    `));const e=k("[data-form]"),i=()=>{e&&(e.hidden=!1,e.innerHTML=`<h2 class="display text-[13.5px] font-bold">Physical card application</h2>
      <p class="mt-1 text-[10.5px] text-muted">The name, username, country and email must match your Assetpulse account exactly.</p>
      <div class="mt-3 grid gap-3 sm:grid-cols-2">
        <div><label class="field-label">Full name</label><input class="field" data-f="fullName" value="" placeholder="Exactly as on your ID" /></div>
        <div><label class="field-label">Username</label><input class="field" data-f="username" value="" placeholder="Your Assetpulse username" /></div>
        <div><label class="field-label">Country</label><input class="field" data-f="country" value="" placeholder="Country on your ID" /></div>
        <div><label class="field-label">Email</label><input class="field" data-f="email" value="" placeholder="Your account email" /></div>
        <div class="sm:col-span-2"><label class="field-label">Billing address</label><input class="field" data-f="billingAddress" placeholder="Street, city, postal code" /></div>
        <div class="sm:col-span-2"><label class="field-label">Account password</label><input class="field" type="password" data-f="password" placeholder="Confirm with your password" /></div>
      </div>
      <div class="mt-3 flex gap-2"><button class="btn btn-dark btn-sm" data-submit="physical">Submit application</button><button class="btn btn-ghost btn-sm" data-cancel>Cancel</button></div>`,k("[data-cancel]").onclick=()=>e.hidden=!0,k("[data-submit]").onclick=async l=>{const n={type:"physical"};I("[data-f]").forEach(p=>n[p.dataset.f]=p.value),l.currentTarget.disabled=!0;try{const p=await f("/api/cards/apply",{method:"POST",body:JSON.stringify(n)});c(p.message||"Submitted."),card()}catch(p){c(p.message,"err"),l.currentTarget.disabled=!1}})};I("[data-apply]").forEach(l=>l.onclick=()=>i(l.dataset.apply)),I("[data-card-act]").forEach(l=>l.onclick=async()=>{const n=+l.dataset.id;try{if(l.dataset.cardAct==="toggle"&&await f("/api/cards/update",{method:"POST",body:JSON.stringify({id:n,action:"toggle",active:!l.dataset.active})}),l.dataset.cardAct==="auto"&&await f("/api/cards/update",{method:"POST",body:JSON.stringify({id:n,action:"auto_renew",autoRenew:l.dataset.auto!=="1"})}),l.dataset.cardAct==="renew"&&await f("/api/cards/update",{method:"POST",body:JSON.stringify({id:n,action:"renew"})}),l.dataset.cardAct==="pin"){const p=prompt("Enter a new 4-digit card PIN");if(!p)return;await f("/api/cards/update",{method:"POST",body:JSON.stringify({id:n,action:"pin",pin:p})})}c("Card updated."),card()}catch(p){c(p.message,"err")}}),I("[data-view-details]").forEach(l=>l.onclick=()=>{const n=document.getElementById(`cdetails-${l.dataset.viewDetails}`);n&&(n.hidden=!n.hidden)})}function pt(t){const u=["under_review","processing","completed"],s=t.status==="rejected"?-1:u.indexOf(t.status),d=t.status==="completed"?3:s,e=["Under review","Processing","Completed"].map((i,l)=>`<div class="pdot ${l<d?"done":l===s?t.status==="processing"||t.status==="rejected"?"now":"wait":""}"><span class="line"></span><span class="circle">${l<d?"\u2713":""}</span><span class="lbl">${i}</span></div>`).join("");return t.status!=="completed"?`<div class="card p-4">
      <div class="flex items-center justify-between gap-2">
        <div><div class="display text-[14px] font-bold capitalize">${a(t.type)} card</div><div class="text-[10.5px] text-muted">Applied ${P(t.created_at)}</div></div>
        ${R(t.status==="rejected"?"rejected":t.status)}
      </div>
      <div class="progress-dots">${e}</div>
      ${t.status==="under_review"?`<p class="mt-3 rounded-lg bg-[#eef4ff] p-2.5 text-[11.5px] leading-relaxed text-[#41556f]">Your ${a(t.type)} card application request has been received by the Assetpulse team and is currently being reviewed by our team. Please kindly wait patiently while our team processes your request within 48hrs.</p>`:""}
      ${t.status==="processing"?'<p class="mt-3 rounded-lg bg-warn-bg p-2.5 text-[11.5px] text-[#5b4a17]">Your application is being processed now. We will email you as soon as it is completed.</p>':""}
      ${t.status==="rejected"?`<p class="mt-3 rounded-lg bg-[#fdeaea] p-2.5 text-[11.5px] text-red-600">${a(t.review_note||"Your card application was declined. Contact support for details.")}</p>`:""}
      <a class="btn btn-ghost btn-sm mt-3 inline-block" href="/chat" data-livechat>Chat with support</a>
    </div>`:t.ready?`<div class="space-y-3">
    <div class="ap-cardface" style="position:relative;border-radius:16px;overflow:hidden;aspect-ratio:560/357;box-shadow:0 16px 34px -18px rgba(0,0,0,.55);background:#111 url('/assets/card/card-live.png?v=2') center/cover no-repeat">
      <div style="position:absolute;left:7%;top:49.5%;font:600 clamp(12px,4.2vw,23px)/1 'Inter',monospace;letter-spacing:.085em;color:#eef2f8;text-shadow:0 1px 3px rgba(0,0,0,.85)">${a(t.card_number||"\u2022\u2022\u2022\u2022 \u2022\u2022\u2022\u2022 \u2022\u2022\u2022\u2022 \u2022\u2022\u2022\u2022")}</div>
      <div style="position:absolute;left:7%;bottom:12%;font:600 clamp(9px,2.6vw,13px)/1.2 'Inter',sans-serif;letter-spacing:.10em;text-transform:uppercase;color:#e9edf4;text-shadow:0 1px 3px rgba(0,0,0,.85)">${a(t.card_holder||"CARD HOLDER")}</div>
      <div style="position:absolute;left:53%;bottom:12.5%;text-align:left;color:#cfd6e2">
        <div style="font:600 clamp(6px,1.8vw,8.5px)/1 'Inter',sans-serif;letter-spacing:.10em;text-shadow:0 1px 2px rgba(0,0,0,.8)">VALID THRU</div>
        <div style="font:600 clamp(10px,2.9vw,15px)/1.3 'Inter',sans-serif;letter-spacing:.06em;text-shadow:0 1px 3px rgba(0,0,0,.85)">${a(t.card_expiry||"00/00")}</div>
      </div>
      <div style="position:absolute;right:6.5%;bottom:4.5%;display:flex;align-items:center;gap:6px;font:600 clamp(7px,1.9vw,9px)/1 'Inter',sans-serif;letter-spacing:.10em;color:#9aa4b5;text-shadow:0 1px 2px rgba(0,0,0,.8)">
        <span class="pulse-dot"></span>${t.active?"ACTIVE":"DEACTIVATED"}${t.auto_renew?" \xB7 AUTO-RENEW":""}
      </div>
    </div>
    <div class="card p-4">
      <div class="flex flex-wrap gap-2">
        <button class="btn btn-ghost btn-sm" data-view-details="${t.id}">View card details</button>
        <button class="btn btn-ghost btn-sm" data-card-act="toggle" data-id="${t.id}" data-active="${t.active?1:0}">${t.active?"Deactivate card":"Turn on card"}</button>
        <button class="btn btn-ghost btn-sm" data-card-act="auto" data-id="${t.id}" data-auto="${t.auto_renew?1:0}">${t.auto_renew?"Turn off auto-renewal":"Turn on auto-renewal"}</button>
        <button class="btn btn-ghost btn-sm" data-card-act="pin" data-id="${t.id}">Change card PIN</button>
        <button class="btn btn-ghost btn-sm" data-card-act="renew" data-id="${t.id}">Renew card</button>
      </div>
      <div id="cdetails-${t.id}" hidden class="mt-3 grid gap-2 rounded-lg bg-page p-3 text-[11.5px] sm:grid-cols-2">
        <div class="flex justify-between"><span class="text-muted">Card number</span><b class="numeric">${a(t.card_number||"\u2014")}</b></div>
        <div class="flex justify-between"><span class="text-muted">CVC</span><b class="numeric">${a(t.card_cvc||"\u2014")}</b></div>
        <div class="flex justify-between"><span class="text-muted">Expires</span><b>${a(t.card_expiry||"\u2014")}</b></div>
        <div class="flex justify-between"><span class="text-muted">Registered</span><b>${P(t.created_at)}</b></div>
        <div class="flex justify-between"><span class="text-muted">Holder</span><b>${a(t.card_holder||"\u2014")}</b></div>
        <div class="flex justify-between"><span class="text-muted">Status</span><b>${t.active?"Active":"Inactive"}</b></div>
        <div class="flex justify-between sm:col-span-2"><span class="text-muted">Billing address</span><b>${a(t.billing_address||"\u2014")}</b></div>
      </div>
    </div>
  </div>`:`<div class="card p-4">
      <div class="flex items-center justify-between gap-2"><div class="display text-[14px] font-bold capitalize">${a(t.type)} card</div>${R("completed")}</div>
      <div class="progress-dots">${e}</div>
      <p class="mt-3 rounded-lg bg-green/10 p-2.5 text-[11.5px] leading-relaxed text-[#0f9b6c]">Your Assetpulse card application request has been reviewed and processed successfully. Kindly wait while our team gets your card ready and update you within 24hrs.</p>
    </div>`}const it={free:{name:"Free",blurb:"Default account for all new investors.",perk:"Core investing, deposits and referrals"},premium:{name:"Premium",blurb:"Basic VIP \u2014 a classier, faster workspace.",perk:"Priority support, wider limits, premium design"},supreme:{name:"Supreme",blurb:"VIP1 \u2014 priority processing.",perk:"Higher one-time and daily limits, dedicated reviews"},unlimited:{name:"VIP",blurb:"VIP2 \u2014 the highest limits available.",perk:"Highest one-time and daily limits"}};export async function upgrade(){const t=await f("/api/upgrade");if(!t.ok)return U();const u={free:0,premium:1,supreme:2,unlimited:3},s=d=>d?`$${Number(d).toLocaleString()}`:"No limit",slipHidden=!!t.slip_hidden,ca=t.crypto_addresses||{},cryptoMethods=[{id:"btc",label:"Bitcoin (BTC)",net:"btc"},{id:"trc20",label:"USDT TRC20 (Tron)",net:"trc20"},{id:"arb",label:"USDT Arbitrum One",net:"arb"},{id:"eth",label:"Ethereum (ETH)",net:"eth"}],methods=slipHidden?cryptoMethods:(t.methods||[]);L(`<div class="mx-auto max-w-[900px] space-y-3">
    <div class="flex items-center gap-2"><a class="text-[12px] text-muted" href="/dashboard">\u2190 Dashboard</a><h1 class="display text-[18px] font-bold">Upgrade account</h1></div>

    <div class="tier-band ${t.current}">
      <div>
        <div class="text-[10px] uppercase tracking-[0.14em] opacity-70">Current account tier</div>
        <div class="display flex flex-wrap items-center gap-2 text-[20px] font-extrabold">${a(t.currentName||it[t.current]?.name||t.current)} ${at({tier:t.current,tierName:t.currentName},{compact:!0})}</div>
        <div class="text-[11px] opacity-80">${a(it[t.current]?.perk||"")}</div>
      </div>
      <span class="badge-live">active</span>
    </div>

    <div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      ${t.tiers.map(d=>{const e=t.limits[d.id]||{},i=d.id===t.current,l=(u[d.id]||0)<=(u[t.current]||0);return`<div class="tier-card ${d.id}">
          <div class="tier-head"><span class="tier-name">${a(d.name)}</span>${i?'<span class="badge-live">current</span>':""}</div>
          <div class="tier-fee">${d.fee?`$${Number(d.fee).toLocaleString()}`:"Free"}</div>
          <p class="mt-1 text-[10.5px] tier-muted" style="opacity:.8">${a(d.blurb)}</p>
          <div class="mt-3 space-y-0.5">
            <div class="tier-row"><span>Deposit at once</span><b>${s(e.deposit_once)}</b></div>
            <div class="tier-row"><span>Withdraw at once</span><b>${s(e.withdraw_once)}</b></div>
            <div class="tier-row"><span>Transfer at once</span><b>${s(e.transfer_once)}</b></div>
            <div class="tier-row"><span>Daily deposit</span><b>${s(e.deposit_daily)}</b></div>
            <div class="tier-row"><span>Daily withdrawal</span><b>${s(e.withdraw_daily)}</b></div>
            <div class="tier-row"><span>Daily transfer</span><b>${s(e.transfer_daily)}</b></div>
            <div class="tier-row"><span>Reinvestment slots</span><b>${Number(e.slots)||0}</b></div>
          </div>
          ${i?'<p class="mt-3 text-[10.5px] tier-muted">Your current tier.</p>':l?'<p class="mt-3 text-[10.5px] tier-muted">Included in your tier.</p>':`<button class="btn btn-sm mt-3 w-full ${d.id==="unlimited"?"btn-dark":"btn-blue"}" data-tier="${d.id}">Upgrade \u2014 $${Number(d.fee).toLocaleString()}</button>`}
        </div>`}).join("")}
    </div>

    <div class="card p-4" data-flow hidden></div>

    <div class="card p-4">
      <h2 class="display text-[13.5px] font-bold">Your upgrade requests</h2>
      ${(t.requests||[]).length?t.requests.map(d=>`<div class="flex flex-wrap items-center justify-between gap-2 border-b border-line py-2.5 last:border-0 text-[11.5px]">
        <div><b>${a(d.from_tier)} \u2192 ${a(d.to_tier)}</b><div class="text-[10.5px] text-muted">${P(d.created_at)} \xB7 ${x(d.fee)} \xB7 ${a(d.method||"")} ${d.note?`\xB7 ${a(d.note)}`:""}</div></div>
        ${R(d.status)}
      </div>`).join(""):'<p class="py-2 text-[11.5px] text-muted">No upgrade requests yet.</p>'}
    </div>
  </div>`),I("[data-tier]").forEach(d=>d.onclick=()=>{const e=t.tiers.find(y=>y.id===d.dataset.tier),i=k("[data-flow]");i.hidden=!1,i.innerHTML=`<div class="flex items-center justify-between"><h2 class="display text-[13.5px] font-bold">Upgrade to ${a(e.name)}</h2><button class="text-[11px] text-muted" data-close>\u2715</button></div>
      <p class="mt-1 text-[11.5px] text-muted">${slipHidden?"Step 1 \u2014 choose a crypto payment method, step 2 \u2014 pay to the admin address shown, step 3 \u2014 paste the TXID and verify. Your account is upgraded automatically once the payment is verified on-chain.":"Step 1 \u2014 choose a payment method, step 2 \u2014 pay to the address shown, step 3 \u2014 paste the TXID or upload the slip and submit."}</p>
      <div class="mt-3 flex flex-wrap gap-2">${methods.map(y=>`<button class="btn btn-ghost btn-sm" data-method="${a(y.id)}">${a(y.label)}</button>`).join("")}</div>
      <div class="mt-3" data-address></div>
      <div class="mt-3 rounded-xl border border-line p-3" data-verify-card>
        <div class="flex items-center justify-between gap-2"><b class="text-[12px]">Payment verification</b><span class="badge-on">${slipHidden?"Auto-verify":"TXID + slip"}</span></div>
        <div class="mt-2"><label class="field-label">TXID / Transaction Hash</label><input class="field" data-utx placeholder="Paste the transaction hash / TXID here" autocomplete="off" spellcheck="false" style="font-family:ui-monospace,Menlo,monospace;font-size:11.5px" /></div>
        <button class="btn btn-dark btn-sm mt-2" data-verify-txid disabled>Verify TXID &amp; upgrade</button>
        <div class="mt-2 text-[11.5px] font-semibold" data-ustatus></div>
        ${slipHidden?"":`<div class="mt-3" style="border-top:1px dashed #e5e7eb;padding-top:12px"><label class="field-label">Upload payment slip</label><input type="file" accept="image/*" class="field" data-slip /><button class="btn btn-dark mt-2" data-submit-upgrade disabled>Submit upgrade request</button></div>`}
      </div>`,i.scrollIntoView({behavior:"smooth",block:"center"}),k("[data-close]").onclick=()=>i.hidden=!0;let l=null,n=null,net=null;const p=k("[data-address]"),g=k("[data-submit-upgrade]"),vtx=k("[data-verify-txid]"),ust=k("[data-ustatus]"),txIn=k("[data-utx]");const paintStatus=(kind,msg)=>{if(!ust)return;ust.style.color=kind==="ok"?"#047857":kind==="err"?"#b91c1c":"#92400e";ust.textContent=msg||""};I("[data-method]").forEach(y=>y.onclick=()=>{l=y.dataset.method;const cm=cryptoMethods.find(c=>c.id===l);net=cm?cm.net:null;const v=t.addresses||{};let txt="";if(cm){const ad=ca[cm.net]||(cm.net==="eth"?v.ETH:cm.net==="btc"?v.BTC:cm.net==="trc20"?v.USDT:"")||"";txt=`${cm.label}: ${ad||"Admin address not configured"}`}else if(l==="crypto"){txt=Object.entries(v).map(([w,o])=>`${w}: ${o}`).join("\n")}else if(l==="giftcard"){txt=t.pay?.giftcard?.instructions||"Send the gift card code in the reference field, then upload the receipt."}else if(l==="loan"){txt=t.pay?.loan?.instructions||"Loan-funded upgrades are confirmed by the credit team."}else{txt="Contact support for the payment details of this method."}p.innerHTML=`<div class="rounded-lg bg-page p-3"><div class="text-[10px] uppercase tracking-wide text-muted">Pay ${x(e.fee)} via ${a(cm?cm.label:l)}</div>
        <pre class="mt-1 whitespace-pre-wrap break-all text-[11.5px] font-medium">${a(txt)}</pre>
        <button class="btn btn-ghost btn-sm mt-2" data-copy-addr>Copy details</button></div>`,k("[data-copy-addr]").onclick=async()=>{try{await navigator.clipboard.writeText(txt),c("Payment details copied.")}catch{c("Copy failed.","err")}},vtx.disabled=!(l&&txIn&&txIn.value.trim());if(g)g.disabled=!(l&&n)}),txIn&&(txIn.oninput=()=>{if(vtx)vtx.disabled=!(l&&txIn.value.trim())});const sl=k("[data-slip]");sl&&(sl.onchange=async y=>{const q=y.target.files?.[0];if(q)try{n=await readImage(q,1100,.75),g.disabled=!(l&&n)}catch{c("Could not read that image.","err")}});vtx&&(vtx.onclick=async()=>{const tx=String(txIn.value||"").trim();if(!l){c("Choose a payment method first.","err");return}if(!tx){c("Paste the TXID / transaction hash first.","err");return}vtx.disabled=!0;const old=vtx.textContent;vtx.textContent="Verifying on-chain\u2026";paintStatus("pending","Checking the payment on-chain\u2026");try{const r=await f("/api/upgrade/verify-tx",{method:"POST",body:JSON.stringify({tier:e.id,network:net||l,txHash:tx})});if(r&&(r.status==="COMPLETED"||r.approved)){paintStatus("ok",r.message||`Payment verified \u2014 your account is now ${e.name}.`);c(r.message||"Account upgraded.","ok");setTimeout(()=>{upgrade()},1600);return}if(r&&(r.status==="PARTIAL"||r.partial)){const rem=Number(r.remaining||0);ust.innerHTML=`<div style="border:1px solid #fde68a;background:#fffbeb;color:#92400e;border-radius:10px;padding:10px;line-height:1.5"><b>\u26A0 Complete the remaining payment</b><br/>Upgrade fee: <b>${x(r.fee||e.fee)}</b> \xB7 Already sent: <b>${x(r.paid_total||r.amount||0)}</b> \xB7 Remaining to pay: <b>${x(rem)}</b><br/>${a(r.message||`You still need to pay $${rem.toFixed(2)} more to complete the upgrade.`)}<div style="margin-top:8px;display:flex;flex-wrap:wrap;gap:6px"><button type="button" class="btn btn-ghost btn-sm" data-complete-copy>Copy payment address</button><button type="button" class="btn btn-dark btn-sm" data-complete-pay>COMPLETE NOW</button></div><div style="margin-top:6px;font-family:ui-monospace,Menlo,monospace;font-size:10.5px;word-break:break-all">${a(trc20||"Admin USDT TRC20 address not configured")}</div></div>`;const cc=ust.querySelector("[data-complete-copy]");cc&&(cc.onclick=async()=>{try{await navigator.clipboard.writeText(trc20||"");c("Admin USDT TRC20 address copied.","ok")}catch{c("Copy failed.","err")}});const cb=ust.querySelector("[data-complete-pay]");cb&&(cb.onclick=()=>{let prov="bybit";try{prov=sessionStorage.getItem("ap_fav_provider")||"bybit"}catch{};window.open(provUrl(prov),"_blank","noopener,noreferrer");txIn.value="";txIn.focus();c("Provider opened \u2014 send the remaining amount to the admin address and paste the new TXID.","ok")});c(`Partial payment verified \u2014 $${rem.toFixed(2)} still needed.`,"err");return}paintStatus("pending",(r&&r.message)||"Transaction not found yet \u2014 wait a minute and try again.")}catch(y){paintStatus("err",(y&&y.message)||"Could not verify that TXID.")}finally{vtx.disabled=false;vtx.textContent=old}});g&&(g.onclick=async()=>{g.disabled=!0;try{const y=await f("/api/upgrade/request",{method:"POST",body:JSON.stringify({tier:e.id,method:l,address:p.querySelector("pre")?.textContent,slip:n})});c(y.message||"Submitted."),upgrade()}catch(y){c(y.message,"err"),g.disabled=!1}})})}export async function loan(){const t=await f("/api/loans");if(!t.ok)return U();const u=t.eligibility;L(`<div class="mx-auto max-w-[820px] space-y-3">
    <div class="flex items-center gap-2"><a class="text-[12px] text-muted" href="/dashboard">\u2190 Dashboard</a><h1 class="display text-[18px] font-bold">Loan centre</h1></div>

    <div class="grad-card grad-blue">
      <div class="cap">Your loan eligibility</div>
      <div class="amt numeric">${x(u)}</div>
      <div class="usd">Based on your deposits (${x(t.deposited)}), invested capital (${x(t.invested)}) and account performance.</div>
      <div class="note">New accounts start at ${x(t.base.min)}\u2013${x(t.base.max)}. Grow your account to raise your ceiling.</div>
    </div>

    <div class="card p-4">
      <h2 class="display text-[13.5px] font-bold">Apply for a loan</h2>
      <p class="mt-1 text-[11.5px] text-muted">Approved loans are credited straight to your Capital balance and can fund an investment plan.</p>
      <div class="mt-3 grid gap-3 sm:grid-cols-2">
        <div><label class="field-label">Amount (USD)</label><input class="field" type="number" min="${t.base.min}" max="${u}" data-loan-amount placeholder="${t.base.min} \u2013 ${u}" /></div>
        <div><label class="field-label">Purpose</label><input class="field" data-loan-purpose placeholder="e.g. grow my Growth plan" /></div>
      </div>
      <button class="btn btn-dark mt-3" data-loan-apply>Submit loan application</button>
    </div>

    <div class="card p-4">
      <h2 class="display text-[13.5px] font-bold">Loan applications</h2>
      ${(t.applications||[]).length?t.applications.map(s=>`<div class="border-b border-line py-2.5 last:border-0">
        <div class="flex flex-wrap items-center justify-between gap-2"><div><b class="text-[12.5px]">${x(s.amount)}</b> <span class="text-[10.5px] text-muted">\xB7 ${a(s.purpose||"No purpose given")} \xB7 ${P(s.created_at)}</span></div>${R(s.status)}</div>
        ${s.requirements?`<p class="mt-1 rounded-lg bg-warn-bg p-2 text-[11px] text-[#5b4a17]"><b>Requirements:</b> ${a(s.requirements)}</p>`:""}
        ${s.note?`<p class="mt-1 text-[10.5px] text-muted">${a(s.note)}</p>`:""}
      </div>`).join(""):'<p class="py-2 text-[11.5px] text-muted">No loan applications yet.</p>'}
    </div>
  </div>`),k("[data-loan-apply]").onclick=async s=>{s.currentTarget.disabled=!0;try{const d=await f("/api/loans/apply",{method:"POST",body:JSON.stringify({amount:k("[data-loan-amount]").value,purpose:k("[data-loan-purpose]").value})});c(d.message||"Submitted."),loan()}catch(d){c(d.message,"err"),s.currentTarget.disabled=!1}}}export async function chat(){const[t,u]=await Promise.all([f("/api/chat"),f("/api/chat/shares").catch(()=>({shares:[]}))]);if(!t.ok)return U();const s=t.openThread;L(`<div class="mx-auto max-w-[760px] space-y-3">
    <div class="flex items-center gap-2"><a class="text-[12px] text-muted" href="/dashboard">\u2190 Dashboard</a><h1 class="display text-[18px] font-bold">Support chat</h1></div>

    <div class="card p-4">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div><div class="text-[10px] uppercase tracking-wide text-muted">Open case</div><div class="display text-[13px] font-bold">${s?a(s.case_name):"No open case"}</div></div>
        ${s?`<button class="btn btn-ghost btn-sm" data-copy-case="${a(s.case_id)}">Case ID: ${a(s.case_id)} \xB7 copy</button>`:""}
      </div>
      <div class="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 rounded-lg bg-page px-2.5 py-2 text-[10.5px] text-muted" data-support-status>
        <span data-status-dot class="inline-block h-[7px] w-[7px] shrink-0 rounded-full bg-[#c9ced6]"></span>
        <span data-status-text>Checking operator availability\u2026</span>
        <button class="btn btn-ghost btn-sm ml-auto hidden" data-push-enable>Enable alerts</button>
      </div>
      <div class="mt-3 flex gap-1.5 overflow-x-auto pb-1" data-quick>
        ${["Deposit Help","Withdraw Help","Forgot Password","Check Balance","Talk to Human"].map(o=>`<button class="btn btn-ghost btn-sm shrink-0" data-quick-q="${a(o)}">${a(o)}</button>`).join("")}
      </div>
      <div class="relative mt-1">
        <div class="space-y-2 overflow-y-auto overscroll-contain" style="height:calc(100dvh - 320px);min-height:320px;max-height:calc(100dvh - 260px)" data-msg-list>${dt(t.messages||[],t.supportTyping)}</div>
        <button class="btn btn-dark btn-sm absolute bottom-3 right-3 hidden shadow-lg" data-jump-latest>\u2193 New messages \xB7 Jump to latest</button>
      </div>
      <div class="mt-3 flex items-center gap-2">
        <input class="field" data-msg placeholder="Write a message to support\u2026" autocomplete="off" />
        <input type="file" accept="image/*" data-msg-file hidden />
        <button class="btn btn-ghost btn-sm" data-attach title="Send a screenshot">\u{1F4CE}</button>
        <button class="btn btn-dark btn-sm" data-send>Send</button>
      </div>
      <p class="mt-1 text-[10px] text-muted">Send a screenshot with \u{1F4CE} \u2014 the worker circles the exact button to tap and walks you to the next step.</p>
      <p class="mt-2 text-[10px] text-muted">The Assetpulse assistant answers first; a human operator sees everything you write and can take over this case at any time \u2014 when they do, the assistant stays quiet. When a case is resolved the messages are archived and only the case ID stays visible.</p>
    </div>

    <div class="card p-4">
      <h2 class="display text-[13.5px] font-bold">Shared case conversations</h2>
      ${(u.shares||[]).length?u.shares.map(o=>`<div class="flex flex-wrap items-center justify-between gap-2 border-b border-line py-2 last:border-0 text-[11.5px]">
        <div><b>${a(o.case_name||o.case_id)}</b> <span class="text-muted">\xB7 ${a(o.case_id)} \xB7 ${P(o.created_at)}</span></div>
        <button class="btn btn-ghost btn-sm" data-open-share="${o.id}">Show chat session</button>
      </div>`).join(""):'<p class="py-2 text-[11.5px] text-muted">No conversations have been shared with you yet.</p>'}
      <div data-share-view></div>
    </div>

    <div class="card p-4">
      <h2 class="display text-[13.5px] font-bold">Past cases</h2>
      <div class="mt-2 flex flex-wrap gap-2">
        <input class="field flex-1" data-rollback-input placeholder="Paste a Case ID (GC-2026-123456) to reopen it" />
        <button class="btn btn-ghost btn-sm" data-rollback-find>Find Chat</button>
      </div>
      <div class="mt-1" data-rollback-msg></div>
      ${(t.history||[]).length?t.history.map(o=>`<div class="flex flex-wrap items-center justify-between gap-2 border-b border-line py-2 last:border-0 text-[11.5px]">
        <div>${a(o.case_name)}<div class="text-[10px] text-muted">${a(o.case_id)} \xB7 ${P(o.resolved_at||o.updated_at)}</div></div>
        <div class="flex items-center gap-1.5"><span class="badge-live">resolved</span><button class="btn btn-ghost btn-sm" data-rollback-case="${a(o.case_id)}">Rollback</button></div>
      </div>`).join(""):'<p class="py-2 text-[11.5px] text-muted">No resolved cases yet.</p>'}
    </div>
  </div>`);const d=async o=>{const r=k("[data-rollback-msg]");r&&(r.innerHTML='<span class="text-[11px] text-muted">Restoring the case\u2026</span>');try{await f("/api/chat/rollback",{method:"POST",body:JSON.stringify({caseId:o})}),c("Case "+o+" restored."),await chat()}catch(m){r&&(r.innerHTML=`<span class="text-[11px] text-[#b91c1c]">${a(m.message)}</span>`)}};I("[data-rollback-case]").forEach(o=>o.onclick=()=>d(o.dataset.rollbackCase));const e=k("[data-rollback-find]");e&&(e.onclick=()=>{const o=(k("[data-rollback-input]")?.value||"").trim().toUpperCase();if(!o){c("Paste your Case ID first.","err");return}d(o)});const i=k("[data-msg-list]"),l=k("[data-msg]");let n=t.messages||[],p=!!t.supportTyping,g=!1;const y=k("[data-jump-latest]");y&&(y.onclick=()=>{i.scrollTop=i.scrollHeight,y.classList.add("hidden")});function v(o,r,m){if(!i)return;const b=!!(m&&m.force),T=i.scrollTop,j=i.scrollHeight-i.scrollTop-i.clientHeight<80,_=o||n,C=_.length>n.length;n=_,p=!!r,i.innerHTML=dt(n,p),b||j?(i.scrollTop=i.scrollHeight,y&&y.classList.add("hidden")):(i.scrollTop=T,y&&C&&y.classList.remove("hidden")),w(),$()}v(n,p,{force:!0});function $(){I("[data-chat-terms]").forEach(o=>o.onchange=async()=>{if(!(!o.checked||o.disabled)){o.disabled=!0;try{const r=await f("/api/terms/accept",{method:"POST",body:JSON.stringify({id:+o.dataset.chatTerms,via:"support_chat"})});c(r.message||"Terms accepted.");const m=await f("/api/chat");n=m.messages||[],v(n,!!m.supportTyping)}catch(r){o.checked=!1,o.disabled=!1,c(r.message||"Could not accept the terms.","err")}}})}function w(){I("[data-cert]").forEach(o=>o.onclick=async()=>{try{const r=await f(`/api/chat/certificate?id=${o.dataset.cert}`),m=document.createElement("div");m.className="fixed inset-0 z-[80] grid place-items-center bg-black/60 p-4",m.innerHTML=`<div class="w-full max-w-[560px] rounded-2xl bg-white p-4"><div class="flex items-center justify-between"><b class="text-[13px]">Assetpulse company certificate</b><button class="text-[18px] text-muted" data-x>\u2715</button></div><img src="${r.image}" class="mt-3 w-full rounded-lg" alt="Company certificate" /><p class="mt-2 text-[10px] text-muted">Viewed once. The button is now removed from the chat.</p></div>`,document.body.appendChild(m),m.querySelector("[data-x]").onclick=()=>m.remove()}catch(r){c(r.message,"err"),chat()}})}w(),(function(){const r=document.querySelector("[data-support-status]");if(!r)return;const m=r.querySelector("[data-status-dot]"),b=r.querySelector("[data-status-text]");let T=null;async function j(){try{const C=await f("/api/chat/status"),h=C.avgFirstReplyMinutes==null?"no measured history yet":`average first reply ${C.avgFirstReplyMinutes} min`,S=C.caseId?` \xB7 case ${a(C.caseId)}`:"";if(m.style.background=C.online?"#16a34a":"#c9ced6",C.online){const A=C.agentsOnline===1?"A support operator is online":`${C.agentsOnline} support operators are online`;b.innerHTML=`<b class="text-[#111]">${A}</b> \xB7 ${h}${S}`}else b.innerHTML=`No operator online right now \xB7 ${h}${S} \u2014 send your message and you'll be notified by email when a human replies`}catch{}}(function(){const h=r.querySelector("[data-push-enable]");if(!h||!("serviceWorker"in navigator)||!("PushManager"in window)||!("Notification"in window))return;const S=D=>{const N="=".repeat((4-D.length%4)%4),E=atob((D+N).replace(/-/g,"+").replace(/_/g,"/")),O=new Uint8Array(E.length);for(let M=0;M<E.length;M++)O[M]=E.charCodeAt(M);return O};async function A(){const D=await navigator.serviceWorker.register("/sw.js",{scope:"/"});await navigator.serviceWorker.ready;const N=await f("/api/push/key");if(!N||!N.publicKey)throw new Error("Push is not configured yet.");let E=await D.pushManager.getSubscription();return E||(E=await D.pushManager.subscribe({userVisibleOnly:!0,applicationServerKey:S(N.publicKey)})),await f("/api/push/subscribe",{method:"POST",body:JSON.stringify({subscription:E.toJSON()})}),E}async function q(){if(Notification.permission==="denied"){h.hidden=!0;return}if(Notification.permission==="granted"){try{await A(),h.hidden=!0}catch{h.hidden=!0}return}h.hidden=!1}h.onclick=async()=>{h.disabled=!0;try{if(await Notification.requestPermission()!=="granted"){c("Notifications were not allowed in this browser.","err");return}await A(),c("Alerts enabled \u2014 you will be notified when support replies."),h.hidden=!0}catch(D){c(D.message||"Could not enable notifications.","err"),h.hidden=!1}finally{h.disabled=!1}},q()})(),j(),T=setInterval(j,3e4);const _=setInterval(()=>{document.body.contains(r)||(clearInterval(T),clearInterval(_))},15e3)})();{const o=k("[data-copy-case]");o&&s&&(o.onclick=async()=>{try{await navigator.clipboard.writeText(s.case_id),c("Case ID copied.")}catch{c("Copy failed.","err")}});let r=null,m=0;const b=S=>f("/api/chat/typing",{method:"POST",body:JSON.stringify({typing:S})}).catch(()=>{});l.oninput=()=>{const S=Date.now();S-m>1500&&(m=S,b(!0)),clearTimeout(r),r=setTimeout(()=>b(!1),3500)};const T=()=>{const S=window.APSupport&&window.APSupport.lastGuideMeta?window.APSupport.lastGuideMeta():null;if(!S)return{page:location.pathname,anchor:null,found:!1};const A=location.pathname,q=S.selectors||(S.selector?[S.selector]:[]);if(S.page&&S.page!==A)return{page:A,anchor:null,found:!1};for(const D of q){let N=null;try{N=document.querySelector(D)}catch{N=null}if(!N)continue;const E=N.getBoundingClientRect();if(!(!E.width||!E.height))return{page:A,found:!0,anchor:{x:+(E.left/innerWidth).toFixed(4),y:+(E.top/innerHeight).toFixed(4),w:+(E.width/innerWidth).toFixed(4),h:+(E.height/innerHeight).toFixed(4),cx:+((E.left+E.width/2)/innerWidth).toFixed(4),cy:+((E.top+E.height/2)/innerHeight).toFixed(4)}}}return{page:A,anchor:null,found:!1}},j=S=>new Promise((A,q)=>{const D=new FileReader;D.onload=()=>{const N=new Image;N.onload=()=>{const E=Math.min(1,1200/(N.width||1200)),O=document.createElement("canvas");O.width=Math.round(N.width*E),O.height=Math.round(N.height*E),O.getContext("2d").drawImage(N,0,0,O.width,O.height),A(O.toDataURL("image/jpeg",.72))},N.onerror=q,N.src=D.result},D.onerror=q,D.readAsDataURL(S)}),_=async S=>{const A=l.value.trim();if(!A&&!S||g)return;const q=S?T():null;g=!0,l.value="",clearTimeout(r),b(!1);const D=Date.now(),N=n.concat([{id:"pending",role:"user",body:A||"\u{1F4CE} Screenshot",created_at:new Date().toISOString(),kind:S?"image":"text",meta:S&&q?{localUrl:null,anchor:q.anchor,label:"Your screenshot"}:null}]);v(N,!1,{force:!0});try{let E=null;S&&(E={data:await j(S),mime:"image/jpeg",name:S.name||"screenshot.jpg"});const O=await f("/api/chat/message",{method:"POST",body:JSON.stringify({body:A,attachment:E,page:q?q.page:location.pathname,anchor:q?q.anchor:null,found:!!(q&&q.found)})});if(O&&O.auto){const Z=/deposit|withdraw|scam|legit|balance|password|human|network|why|how|guarantee|double/i.test(A)||A.length>70;await new Promise(B=>setTimeout(B,Z?1200:700)),v(N,"assistant");const nt=Number(O&&O.typingMs)||1400;await new Promise(B=>setTimeout(B,Math.max(1e3,nt)));const tt=O&&O.reply?String(O.reply):"";if(tt&&!(O.guide&&O.guide.flow)){const B=tt.split(/(\s+)/),et={id:"stream",role:"support",body:"",kind:"auto",created_at:new Date().toISOString()},rt=N.concat([et]);let Y=0;for(;Y<B.length;)Y+=2,et.body=B.slice(0,Y).join(""),v(rt,!1),await new Promise(ot=>setTimeout(ot,55))}}const M=await f("/api/chat");v(M.messages||[],M.supportTyping),O&&O.handedOff?c("A support operator has this case \u2014 the assistant will stay quiet."):O&&!O.auto&&c("Message sent.")}catch(E){c(E.message,"err"),v(n,p)}finally{g=!1}};k("[data-send]").onclick=()=>_(),I("[data-quick-q]").forEach(S=>S.onclick=()=>{l.value=S.dataset.quickQ,_()});const C=k("[data-msg-file]"),h=k("[data-attach]");h&&C&&(h.onclick=()=>C.click(),C.onchange=()=>{const S=C.files&&C.files[0];C.value="",S&&_(S)}),l.onkeydown=S=>{S.key==="Enter"&&(S.preventDefault(),_())},clearInterval(window.__apChatTimer),window.__apChatTimer=setInterval(async()=>{if(document.hidden||!document.body.contains(i)){clearInterval(window.__apChatTimer);return}if(!(document.querySelector("#modal-root.open")||document.activeElement===l)&&!g)try{const S=await f("/api/chat");if(!S.ok||!S.openThread)return;const A=(S.messages||[]).map(D=>D.id).join(",")+"|"+(S.supportTyping?1:0),q=n.map(D=>D.id).join(",")+"|"+(p?1:0);if(A===q)return;v(S.messages||[],S.supportTyping)}catch{}},5e3)}I("[data-open-share]").forEach(o=>o.onclick=async()=>{try{const r=await f(`/api/chat/share?id=${o.dataset.openShare}`);k("[data-share-view]").innerHTML=`<div class="mt-3 rounded-lg border border-line p-3">
        <div class="text-[10px] uppercase tracking-wide text-muted">${a(r.caseName)} \xB7 ${a(r.caseId)}</div>
        <div class="mt-2 space-y-1.5">${(r.messages||[]).map(m=>`<div class="${m.role==="admin"||m.role==="support"?"text-left":"text-right"}"><div class="inline-block max-w-[85%] rounded-lg px-2.5 py-1.5 text-[11.5px] ${m.role==="admin"?"bg-page":m.role==="support"?"bg-[#eef4ff] text-[#0f172a]":"bg-[#1b2330] text-white"}">${a(m.body)}</div></div>`).join("")}</div>
      </div>`}catch(r){c(r.message,"err")}})}function dt(t,u){const s=(t||[]).map(i=>{const l=i.role==="admin"||i.role==="support",n=(()=>{if(!i.meta)return{};if(typeof i.meta=="string")try{return JSON.parse(i.meta)}catch{return{}}return i.meta})();if(i.kind==="terms_checkbox"||n.termsId){const y=n.termsId||"",v=i.terms_status==="accepted",$=n.message||String(i.body||"").replace(/^☑️\s*Terms acceptance required:\s*/i,"");return`<div class="text-left" data-term-msg="${a(y)}">
        <div class="mb-0.5 text-[9.5px] font-semibold uppercase tracking-wide text-muted">Support team</div>
        <div class="inline-block max-w-[90%] rounded-xl border border-[#bfdbfe] bg-[#f5f9ff] px-3 py-2 text-[12px] text-[#0f172a]">
          <label style="display:flex;align-items:flex-start;gap:8px;cursor:${v?"default":"pointer"}">
            <input type="checkbox" data-chat-terms="${a(String(y))}" ${v?"checked disabled":""} style="margin-top:2px;width:18px;height:18px;accent-color:#1a6def" />
            <span>${a($)} ${v?'<b style="color:#0f9b6c">\u2014 Accepted \u2713</b>':"<b>\u2014 tick to accept</b>"}</span>
          </label>
        </div>
        <div class="mt-0.5 text-[9.5px] text-muted">${P(i.created_at)}</div>
      </div>`}if((i.kind==="guide"||i.kind==="image"||i.meta&&String(i.meta).indexOf("attachmentId")>-1)&&window.APSupport&&typeof window.APSupport.row=="function"){const y=(i.kind==="certificate","");return window.APSupport.row(i,!l)+y}const g=i.kind==="certificate"?i.consumed_at?'<div class="mt-2 text-[10px] text-muted">Certificate viewed \u2014 the button was removed after one view.</div>':`<button class="btn btn-blue btn-sm mt-2" data-cert="${i.id}">View company certificate</button>`:"";return`<div class="${l?"text-left":"text-right"}">
      ${i.role==="support"?'<div class="mb-0.5 text-[9.5px] font-semibold uppercase tracking-wide text-muted">Assetpulse assistant</div>':""}
      ${i.role==="admin"?'<div class="mb-0.5 text-[9.5px] font-semibold uppercase tracking-wide text-muted">Support team</div>':""}
      <div class="inline-block max-w-[85%] rounded-xl px-3 py-2 text-[12px] ${i.role==="admin"?"bg-page":i.role==="support"?"bg-[#eef4ff] text-[#0f172a]":"bg-[#1b2330] text-white"}">${a(i.body)}${g}</div>
      <div class="mt-0.5 text-[9.5px] text-muted">${i.id==="pending"?"sending\u2026":P(i.created_at)}</div>
    </div>`}).join(""),d=u?`<div class="text-left" data-typing-row>
         <div class="mb-0.5 text-[9.5px] font-semibold uppercase tracking-wide text-muted">${u==="assistant"?"Assetpulse assistant":"Support team"}</div>
         <div class="inline-flex items-center gap-1.5 rounded-xl bg-[#eef4ff] px-3 py-2 text-[11.5px] text-[#41556f]">
           <span>${u==="assistant"?"Support assistant is typing now \u2014 please wait a moment":"Our support team is typing now"}</span>
           <span class="ap-dots" aria-hidden="true"><i></i><i></i><i></i></span>
         </div>
       </div>`:"",e=!s&&!d?'<p class="py-3 text-[12px] text-muted">Start a case and our team will reply here. Every case gets its own case ID.</p>':"";return`<style>
    .ap-dots{display:inline-flex;align-items:center;gap:2px;margin-left:1px}
    .ap-dots i{width:4px;height:4px;border-radius:99px;background:#7f97b8;display:block;animation:apDot 1.05s infinite ease-in-out}
    .ap-dots i:nth-child(2){animation-delay:.15s}
    .ap-dots i:nth-child(3){animation-delay:.3s}
    @keyframes apDot{0%,60%,100%{opacity:.35;transform:translateY(0)}30%{opacity:1;transform:translateY(-2px)}}
  </style>`+s+d+e}export async function community(){const t=await f("/api/community");if(!t.ok)return U();const u=t.reviews.length?(t.reviews.reduce((d,e)=>d+e.rating,0)/t.reviews.length).toFixed(1):"\u2014";L(`<div class="mx-auto max-w-[820px] space-y-3">
    <div class="flex items-center gap-2"><a class="text-[12px] text-muted" href="/dashboard">\u2190 Dashboard</a><h1 class="display text-[18px] font-bold">Suggestions &amp; reviews</h1></div>

    <div class="card p-4">
      <div class="flex items-center justify-between"><div><div class="text-[11px] text-muted">Community rating</div><div class="display text-[24px] font-bold">${u} <span class="text-[12px] text-muted">/ 5</span></div></div><span class="badge-live">${t.reviews.length} approved reviews</span></div>
      <div class="mt-3 rounded-lg bg-page p-3">
        <div class="text-[11.5px] font-semibold">Leave a review</div>
        <div class="mt-2 flex gap-1" data-stars>${[1,2,3,4,5].map(d=>`<button class="text-[22px] leading-none text-[#f0b429]" data-star="${d}">\u2605</button>`).join("")}</div>
        <textarea class="field mt-2" rows="3" data-review placeholder="Tell other investors how Assetpulse has worked for you\u2026"></textarea>
        <button class="btn btn-dark btn-sm mt-2" data-submit-review>Submit review</button>
        <p class="mt-1 text-[10px] text-muted">Reviews appear publicly only after an admin approves them.</p>
      </div>
      <div class="mt-3 rounded-lg border border-line p-3">
        <div class="text-[11.5px] font-semibold">Send a suggestion to the team</div>
        <p class="text-[10.5px] text-muted">Suggestions are private \u2014 only admins can see them. If the team finds yours useful you get a reward in your Bonus balance.</p>
        <textarea class="field mt-2" rows="3" data-suggestion placeholder="What should we improve or add?"></textarea>
        <button class="btn btn-ghost btn-sm mt-2" data-submit-suggestion>Send suggestion</button>
      </div>
    </div>

    ${(t.myReviews||[]).length?`<div class="card p-4"><h2 class="display text-[13px] font-bold">My reviews</h2>
      ${t.myReviews.map(d=>`<div class="flex items-start justify-between gap-2 border-b border-line py-2 last:border-0"><div class="text-[11.5px]">${"\u2605".repeat(d.rating)} ${a(d.body.slice(0,90))}\u2026</div>${R(d.status)}</div>`).join("")}</div>`:""}

    ${(t.suggestions||[]).length?`<div class="card p-4"><h2 class="display text-[13px] font-bold">My suggestions</h2>
      ${t.suggestions.map(d=>`<div class="border-b border-line py-2 last:border-0"><div class="flex items-center justify-between gap-2 text-[11.5px]"><span>${a(d.body.slice(0,110))}\u2026</span>${R(d.status)}</div>
      ${d.reward?`<div class="text-[10.5px] text-green">+${x(d.reward)} bonus reward</div>`:""}</div>`).join("")}</div>`:""}

    <div class="space-y-2">
      ${t.reviews.map(d=>`<div class="card p-4">
        <div class="flex items-center justify-between"><div class="text-[12px] font-semibold">${a(d.name)} <span class="text-[10px] font-normal text-muted">\xB7 ${a(d.country||"")}</span></div><span class="text-[#f0b429] text-[12px]">${"\u2605".repeat(d.rating)}</span></div>
        <p class="mt-1 text-[11.5px] leading-relaxed text-muted">${a(d.body)}</p>
        <div class="mt-1 text-[9.5px] text-muted">${P(d.created_at)}</div>
      </div>`).join("")}
    </div>
  </div>`);let s=5;I("[data-star]").forEach(d=>d.onclick=()=>{s=+d.dataset.star,I("[data-star]").forEach(e=>e.style.opacity=+e.dataset.star<=s?"1":".3")}),k("[data-submit-review]").onclick=async d=>{d.currentTarget.disabled=!0;try{const e=await f("/api/me"),i=await f("/api/reviews",{method:"POST",body:JSON.stringify({name:e.user?.fullName,rating:s,body:k("[data-review]").value})});c(i.message||"Review submitted for approval."),community()}catch(e){c(e.message,"err"),d.currentTarget.disabled=!1}},k("[data-submit-suggestion]").onclick=async d=>{d.currentTarget.disabled=!0;try{const e=await f("/api/suggestions",{method:"POST",body:JSON.stringify({body:k("[data-suggestion]").value})});c(e.message||"Suggestion sent."),community()}catch(e){c(e.message,"err"),d.currentTarget.disabled=!1}}}export async function settings(){const[t,u]=await Promise.all([f("/api/me"),f("/api/limits")]);if(!t.user)return U();const s=t.user,d=ct(s);L(`<div class="mx-auto max-w-[820px] space-y-3">
    <div class="flex items-center gap-2"><a class="text-[12px] text-muted" href="/dashboard">\u2190 Dashboard</a><h1 class="display text-[18px] font-bold">Account settings</h1></div>

    <div class="tier-band ${s.tier}">
      <div><div class="text-[10px] uppercase tracking-[0.14em] opacity-70">Account tier</div><div class="display flex flex-wrap items-center gap-2 text-[18px] font-extrabold">${a(d)} ${at(s,{compact:!0})}</div></div>
      <a class="btn btn-ghost btn-sm" href="/upgrade" ${s.tier!=="free"?"hidden":""}>Upgrade</a>
    </div>

    <div class="card p-4">
      <h2 class="display mb-3 text-[13.5px] font-bold">Profile</h2>
      <div class="flex items-center gap-3">
        <div data-avatar-preview>
          ${s.avatar?`<img src="${s.avatar}" class="h-14 w-14 rounded-full object-cover" alt="" />`:`<span class="grid h-14 w-14 place-items-center rounded-full bg-[#eef2f8] text-[16px] font-bold text-[#41556f]">${a((s.fullName||"A").slice(0,2).toUpperCase())}</span>`}
        </div>
        <div>
          <label class="btn btn-ghost btn-sm cursor-pointer">Upload picture<input type="file" accept="image/*" class="hidden" data-avatar-file /></label>
          <p class="mt-1 text-[10.5px] text-muted">PNG/JPEG/WebP, cropped to a circle.</p>
        </div>
      </div>
      <div class="mt-4 grid gap-3 sm:grid-cols-2">
        <div><label class="field-label">Full name</label><input class="field" id="pf-name" value="${a(s.fullName)}" /></div>
        <div><label class="field-label">Username</label><input class="field" id="pf-username" value="${a(s.username||"")}" /></div>
        <div><label class="field-label">Email</label><div class="flex gap-1"><input class="field" id="pf-email" value="${a(s.email)}" disabled /><button class="btn btn-ghost btn-sm shrink-0" data-change-email>Change</button></div></div>
        <div><label class="field-label">Phone number</label><input class="field" id="pf-phone" value="${a(s.phone||"")}" /></div>
        <div class="sm:col-span-2"><label class="field-label">Country</label><input class="field" id="pf-country" value="${a(s.country||"")}" /></div>
      </div>
      <button class="btn btn-dark mt-4" data-save>Save profile</button>
    </div>

    <div class="card p-4">
      <h2 class="display text-[13.5px] font-bold">Security</h2>
      <div class="mt-3 grid gap-3 sm:grid-cols-2">
        <div class="rounded-lg bg-page p-3">
          <div class="text-[11.5px] font-semibold">Transaction PIN</div>
          <p class="text-[10.5px] text-muted">${s.hasPin?"A PIN is set on this account.":"No PIN set yet."}</p>
          <div class="mt-2 flex gap-2"><input class="field text-[12px]" data-pin placeholder="4-digit PIN" maxlength="4" inputmode="numeric" /><button class="btn btn-ghost btn-sm" data-save-pin>Save</button></div>
        </div>
        <div class="rounded-lg bg-page p-3">
          <div class="text-[11.5px] font-semibold">Password</div>
          <p class="text-[10.5px] text-muted">We email a single-use reset link.</p>
          <button class="btn btn-ghost btn-sm mt-2" data-resetpw>Send reset link</button>
        </div>
        <div class="rounded-lg bg-page p-3">
          <div class="text-[11.5px] font-semibold">Email verification</div>
          <p class="text-[10.5px] text-muted">${s.emailVerified?"Your email is verified.":"Your email is not verified yet."}</p>
          ${s.emailVerified?'<span class="badge-live mt-2">\u2713 verified</span>':'<button class="btn btn-ghost btn-sm mt-2" data-resend>Resend link</button>'}
        </div>
      </div>
    </div>

    <div class="card p-4">
      <h2 class="display text-[13.5px] font-bold">Account limits</h2>
      <p class="mt-1 text-[10.5px] text-muted">One-time and daily limits for your ${a(d)} account. Unlimited tiers show \u201Cno limit\u201D.</p>
      <div class="mt-3 grid gap-2 sm:grid-cols-3 text-[11.5px]">
        ${["deposit","withdraw","transfer"].map(n=>`<div class="rounded-lg bg-page p-3">
          <div class="text-[10px] uppercase tracking-wide text-muted">${n}</div>
          <div class="mt-1">Once: <b>${u.limits[`${n}_once`]?x(u.limits[`${n}_once`]):"No limit"}</b></div>
          <div>Daily: <b>${u.limits[`${n}_daily`]?x(u.limits[`${n}_daily`]):"No limit"}</b></div>
          <div class="text-[10px] text-muted">Used today: ${x(u.used[n]||0)}</div>
        </div>`).join("")}
      </div>
    </div>

    <div class="card p-4">
      <h2 class="display text-[13.5px] font-bold">Cards</h2>
      <p class="mt-1 text-[11.5px] text-muted">Manage your Assetpulse physical card, card PIN and auto-renewal.</p>
      <a class="btn btn-ghost btn-sm mt-2 inline-block" href="/card">Open card centre</a>
    </div>

    <div class="card p-4">
      <h2 class="display text-[13.5px] font-bold">Reset transaction PIN</h2>
      <p class="mt-1 text-[11.5px] text-muted">We email you a secure link to choose a new 4-digit transaction PIN.</p>
      <button class="btn btn-ghost btn-sm mt-2" data-forgot-pin>Email PIN reset link</button>
    </div>

    <div class="card p-4">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div><h2 class="display text-[13.5px] font-bold">Install the app</h2><p class="mt-0.5 text-[11px] text-muted">Add Assetpulse to your home screen for one-tap access.</p></div>
        <button class="btn btn-dark btn-sm" data-install>Install app</button>
      </div>
    </div>

    <div class="card p-4">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 class="display text-[13.5px] font-bold">Fingerprint / passkey sign-in</h2>
          <p class="mt-0.5 text-[10.5px] text-muted">Sign in with your fingerprint, face or device PIN \u2014 no password to type.</p>
        </div>
        <button class="btn btn-dark btn-sm" data-passkey-add>Add this device</button>
      </div>
      <div class="mt-2 space-y-1.5" data-passkey-list><p class="text-[11px] text-muted">Checking this account\u2026</p></div>
    </div>

    <div class="card p-4">
      <h2 class="display text-[13.5px] font-bold">Danger zone</h2>
      <div class="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-lg bg-page p-3">
        <div><div class="text-[11.5px] font-semibold">Deactivate account</div><div class="text-[10.5px] text-muted">Freeze your account. Signing in again reactivates it.</div></div>
        <button class="btn btn-ghost btn-sm" data-deactivate>Deactivate</button>
      </div>
      <div class="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-lg bg-[#fdeaea] p-3">
        <div><div class="text-[11.5px] font-semibold text-red-600">Delete account</div><div class="text-[10.5px] text-muted">Closes the account permanently. Type DELETE to confirm.</div></div>
        <button class="btn btn-ghost btn-sm" data-delete>Delete account</button>
      </div>
    </div>

    <div class="card p-4"><button class="btn btn-ghost btn-sm" data-logout>Sign out</button></div>
  </div>`),k("[data-save]").onclick=async n=>{n.currentTarget.disabled=!0;try{const p=await f("/api/profile",{method:"POST",body:JSON.stringify({fullName:k("#pf-name").value,username:k("#pf-username").value,phone:k("#pf-phone").value,country:k("#pf-country").value})});c(p.message||"Saved.")}catch(p){c(p.message,"err")}finally{n.currentTarget.disabled=!1}},k("[data-forgot-pin]").onclick=async n=>{n.currentTarget.disabled=!0;try{const p=await f("/api/auth/forgot-pin",{method:"POST",body:JSON.stringify({email:s.email})});c(p.message||"Check your inbox.")}catch(p){c(p.message,"err")}finally{n.currentTarget.disabled=!1}},k("[data-change-email]").onclick=async()=>{const n=prompt("Enter your new email address",s.email);if(!n||n===s.email)return;const p=prompt("Confirm with your account password");if(p)try{const g=await f("/api/profile/email",{method:"POST",body:JSON.stringify({email:n,password:p})});if(c(g.message||"Email updated."),g.verificationUrl)try{sessionStorage.setItem("ap_verify_url",g.verificationUrl)}catch{}settings()}catch(g){c(g.message,"err")}},k("[data-save-pin]").onclick=async n=>{n.currentTarget.disabled=!0;try{const p=await f("/api/pin",{method:"POST",body:JSON.stringify({pin:k("[data-pin]").value})});c(p.message||"Saved."),settings()}catch(p){c(p.message,"err"),n.currentTarget.disabled=!1}},k("[data-resetpw]").onclick=async()=>{try{await f("/api/auth/forgot",{method:"POST",body:JSON.stringify({email:s.email})}),c("Reset link sent to your email.")}catch(n){c(n.message,"err")}},k("[data-resend]")&&(k("[data-resend]").onclick=async()=>{try{const n=await f("/api/auth/resend",{method:"POST"});c(n.message||"Sent.")}catch(n){c(n.message,"err")}}),k("[data-deactivate]").onclick=async()=>{if(confirm("Deactivate your account? You can reactivate it by signing in again."))try{const n=await f("/api/account/status",{method:"POST",body:JSON.stringify({deactivate:!0,confirm:!0})});c(n.message),setTimeout(()=>location.href="/",1200)}catch(n){c(n.message,"err")}},k("[data-delete]").onclick=async()=>{const n=prompt("Enter your password to confirm account deletion");if(!n)return;const p=prompt("Type DELETE to permanently close your account");if(p)try{const g=await f("/api/account/delete",{method:"POST",body:JSON.stringify({password:n,confirmText:p})});c(g.message),setTimeout(()=>location.href="/",1200)}catch(g){c(g.message,"err")}},k("[data-logout]").onclick=()=>f("/api/auth/logout").finally(()=>location.href="/"),k("[data-avatar-file]").onchange=async n=>{const p=n.target.files?.[0];if(p)try{const g=await readImage(p,200,.85);await f("/api/profile",{method:"POST",body:JSON.stringify({avatar:g})}),c("Picture updated."),settings()}catch(g){c(g.message,"err")}};const e=k("[data-passkey-list]"),i=async()=>{if(!e)return;let n=!0;try{window.PublicKeyCredential&&PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable?n=await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable():n=!1}catch{n=!1}try{const g=(await f("/api/passkey/list")).passkeys||[];e.innerHTML=(g.length?g.map(y=>`<div class="flex items-center justify-between gap-2 rounded-lg bg-page px-3 py-2">
            <div><div class="text-[11.5px] font-semibold">${a(y.label||"Passkey")}</div>
            <div class="text-[10px] text-muted">added ${P(y.created_at)}${y.last_used_at?" \xB7 last used "+P(y.last_used_at):""}</div></div>
            <button class="btn btn-ghost btn-sm" data-passkey-remove="${y.id}">Remove</button></div>`).join(""):'<p class="text-[11px] text-muted">No fingerprint on this account yet. Tap \u201CAdd this device\u201D.</p>')+(n?"":'<p class="mt-1 text-[10.5px] text-[#b26a00]">This browser did not report a built-in fingerprint reader. On a phone, open Assetpulse in Chrome/Safari; on a laptop with Windows Hello or Touch ID it works directly.</p>')}catch(p){e.innerHTML=`<p class="text-[11px] text-[#b91c1c]">Could not read this account\u2019s passkeys \u2014 ${a(p.message||"try again")}.</p>`}};i();const l=k("[data-passkey-add]");l&&(l.onclick=async()=>{const n=l.textContent;if(!(window.PublicKeyCredential&&navigator.credentials&&navigator.credentials.create))return c("This browser cannot create a passkey. Use Chrome on Android or Safari on iPhone.","err");l.disabled=!0,l.textContent="Waiting for your fingerprint\u2026";try{const p=await f("/api/passkey/register/options"),g=await navigator.credentials.create({publicKey:{challenge:K(p.challenge),rp:p.rp,user:{id:K(p.user.id),name:p.user.name,displayName:p.user.displayName},pubKeyCredParams:p.pubKeyCredParams,timeout:p.timeout||6e4,attestation:p.attestation||"none",authenticatorSelection:p.authenticatorSelection,excludeCredentials:(p.excludeCredentials||[]).map(v=>({type:"public-key",id:K(v.id),transports:v.transports}))}});if(!g)throw new Error("No passkey was created.");const y=/Android/i.test(navigator.userAgent)?"Android phone":/iPhone|iPad/i.test(navigator.userAgent)?"iPhone / iPad":/Macintosh/i.test(navigator.userAgent)?"This Mac":"This device";await f("/api/passkey/register",{method:"POST",body:JSON.stringify({credential:{id:g.id,rawId:G(g.rawId),type:g.type,label:y,response:{clientDataJSON:G(g.response.clientDataJSON),attestationObject:G(g.response.attestationObject)}}})}),c("Fingerprint added \u2014 sign in with it from now on."),i()}catch(p){const g=p&&p.name||"",y=g==="NotAllowedError"?"Fingerprint setup was cancelled or timed out. Try again and approve the prompt.":g==="InvalidStateError"?"This device is already registered on your account.":g==="SecurityError"?"The browser blocked the fingerprint prompt on this address.":p&&p.message||"Could not add a fingerprint.";c(y,"err")}finally{l.disabled=!1,l.textContent=n}}),e&&e.addEventListener("click",async n=>{const p=n.target.closest("[data-passkey-remove]");if(p){p.disabled=!0;try{await f("/api/passkey/remove",{method:"POST",body:JSON.stringify({id:+p.dataset.passkeyRemove})}),c("Fingerprint removed."),i()}catch(g){c(g.message,"err"),p.disabled=!1}}})}const X=document.createElement("style");X.textContent=`
.stk-sum{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}
.stk-sum .t{border:1px solid #e6e8ec;border-radius:14px;background:#fff;padding:12px}
.stk-sum .l{font-size:9.5px;letter-spacing:.12em;text-transform:uppercase;color:#8a93a2;font-weight:700}
.stk-sum .v{font-family:Poppins,Inter,sans-serif;font-weight:800;font-size:17px;margin-top:4px;letter-spacing:-.01em}
.stk-sum .v.pos{color:#0f9d58}.stk-sum .v.neg{color:#d93025}
.stk-dd{position:relative}
.stk-dd-btn{width:100%;display:flex;align-items:center;justify-content:space-between;gap:8px;border:1px solid #d7dbe2;border-radius:12px;background:#fff;padding:11px 14px;font-size:12.5px;font-weight:600;text-align:left;cursor:pointer}
.stk-dd-list{margin-top:6px;max-height:320px;overflow:auto;background:#fff;border:1px solid #e0e3e9;border-radius:14px;box-shadow:0 10px 24px rgba(16,24,40,.07);padding:6px}
.stk-opt{display:flex;align-items:center;gap:10px;padding:8px 10px;border-radius:10px;cursor:pointer}
.stk-opt:hover{background:#f5f7fb}
.stk-opt input{accent-color:#1a6def;width:16px;height:16px}
.stk-opt img{width:32px;height:32px;border-radius:9px;object-fit:cover;background:#f2f4f8}
.stk-opt .n{display:block;font-size:12.5px;font-weight:600;line-height:1.15}
.stk-opt .m{display:block;font-size:10px;color:#8a93a2;margin-top:1px}
.stk-opt .p{margin-left:auto;font-size:11.5px;font-weight:700;white-space:nowrap}
.stk-hold{border:1px solid #e6e8ec;border-radius:16px;background:#fff;padding:14px}
.stk-head{display:flex;align-items:center;gap:10px}
.stk-head img{width:38px;height:38px;border-radius:11px;object-fit:cover;background:#f2f4f8}
.stk-bar{height:7px;border-radius:999px;background:#eef0f4;overflow:hidden;margin-top:10px}
.stk-bar>i{display:block;height:100%;border-radius:999px;background:linear-gradient(90deg,#1a6def,#4fb2ff)}
.stk-meta{display:grid;grid-template-columns:repeat(2,1fr);gap:8px;margin-top:10px;font-size:11px;color:#8a93a2}
.stk-meta b{display:block;color:#111418;font-size:12px;font-weight:700;margin-top:1px}
.btn-sell{border:1px solid #f2c1bd;background:#fff5f4;color:#c5221f;border-radius:10px;padding:7px 12px;font-size:11.5px;font-weight:700}
.btn-sell:hover{background:#ffe9e7}
`,document.getElementById("stk-styles")||(X.id="stk-styles",document.head.appendChild(X));async function Q(){const t=await f("/api/stocks"),u=t.stocks||[],s=t.holdings||[],d=t.summary||{},e=s.filter(h=>h.status==="active"),i=s.filter(h=>h.status!=="active"),l=(h,S,A="")=>`<div class="t"><div class="l">${h}</div><div class="v ${A}">${S}</div></div>`,n=(h,S)=>`<img src="${a(h||"")}" alt="${a(S)}" onerror="this.style.display='none'" />`,p=h=>`${h>=0?"+":""}${Number(h||0).toFixed(2)}%`,g=h=>`${x(h.price)}${Number(h.price_change)?` <span class="${Number(h.price_change)>=0?"text-green":"text-red-600"}">${p(h.price_change)}</span>`:""}`,y=h=>h.price_source&&h.price_source!=="manual"?`<span class="badge-on">${a(h.price_source==="finnhub"?"Finnhub":h.price_source==="binance"?"Binance":"Bybit")} live</span>`:"",v=t.sync&&t.sync.at?new Date(t.sync.at):null;L(`<div class="mx-auto max-w-[900px] space-y-3">
    <div class="flex flex-wrap items-center gap-2">
      <a class="text-[12px] text-muted" href="/invest">\u2190 Invest</a>
      <h1 class="display text-[18px] font-bold">Stock plans</h1>
      <span class="badge-on ml-auto">${u.length} stocks open</span>
    </div>

    <div class="stk-sum">
      ${l("Portfolio value",x(d.value||0))}
      ${l("Invested",x(d.invested||0))}
      ${l("Your profit",x(d.profit||0),(d.profit||0)>=0?"pos":"neg")}
    </div>

    <div class="card p-4">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div class="label-xs">Total payout if every plan closed now</div>
          <div class="display text-[24px] font-bold numeric">${x(d.payout||0)}</div>
        </div>
        <div class="text-right">
          <div class="text-[10.5px] text-muted">${d.active||0} active plan${(d.active||0)===1?"":"s"}</div>
          <div class="text-[10px] text-muted">${v?"prices synced "+v.toLocaleTimeString():"live prices"}</div>
        </div>
      </div>
      <div class="mt-3 rounded-xl bg-page p-3 text-[11px] leading-relaxed text-muted">
        <b class="text-ink">Payout formula</b><br/>
        shares = amount \xF7 entry price \u2192 gross gain = shares \xD7 (live price \u2212 entry price) \u2192
        Assetpulse fee = gross gain \xD7 fee % \u2192 <b class="text-ink">your profit = (gross gain \u2212 fee) \xD7 plan %</b> \u2192
        <b class="text-ink">payout = principal + your profit</b>.
        With two plans, total payout = plan 1 payout + plan 2 payout.
      </div>
    </div>

    <div class="card p-4">
      <h2 class="display text-[15px] font-bold">Buy shares</h2>
      <p class="mt-0.5 text-[11px] text-muted">Pick one or several stocks, enter the amount per stock and buy. Prices are live from Finnhub, Binance and Bybit.</p>

      <div class="mt-3">
        <label class="field-label">Select stocks</label>
        <div class="stk-dd" data-dd>
          <button type="button" class="stk-dd-btn" data-dd-toggle aria-expanded="false">
            <span data-dd-label>Choose one or more stocks\u2026</span>
            <span class="text-[10px] text-muted" data-dd-count></span>
          </button>
          <div class="stk-dd-list" data-dd-list hidden>
            ${u.length?u.map(h=>`<label class="stk-opt">
              <input type="checkbox" value="${h.id}" data-price="${Number(h.price)||0}" data-min="${Number(h.min_amount)||0}" data-max="${Number(h.max_amount)||0}" data-sym="${a(h.symbol)}" />
              ${n(h.logo,h.symbol)}
              <span class="min-w-0"><span class="n">${a(h.name)}</span><span class="m">${a(h.symbol)} \xB7 ${h.duration_days}d \xB7 fee ${Number(h.fee_percent)||0}% \xB7 plan ${Number(h.plan_percentage)||100}%</span></span>
              <span class="p numeric">${g(h)}</span>
            </label>`).join(""):'<p class="p-3 text-[12px] text-muted">No stocks are open right now.</p>'}
          </div>
        </div>
      </div>

      <div class="mt-3 grid gap-3 sm:grid-cols-2">
        <div>
          <label class="field-label" for="stk-amount">Amount per stock (USD)</label>
          <input class="field numeric" id="stk-amount" type="number" min="1" step="1" placeholder="500" />
        </div>
        <div class="rounded-xl bg-page px-3 py-2.5">
          <div class="label-xs">Order total</div>
          <div class="display text-[18px] font-bold numeric" data-stk-total>${x(0)}</div>
          <div class="text-[10px] text-muted" data-stk-hint>Select a stock to see the total</div>
        </div>
      </div>

      <button class="btn btn-dark mt-3 w-full" data-stk-buy style="justify-content:center">Buy shares</button>
      <p class="mt-2 text-[10px] text-muted">Funds are taken from your capital balance (crypto holdings are converted automatically when capital is short). You can sell any holding at any time.</p>
    </div>

    <div class="card p-4">
      <div class="flex items-center justify-between">
        <h2 class="display text-[14px] font-bold">Active share holdings</h2>
        <span class="badge-on">${e.length}</span>
      </div>
      ${e.length?`<div class="mt-3 grid gap-2 sm:grid-cols-2">${e.map(h=>{const S=u.find(q=>q.id===h.stock_id)||u.find(q=>q.symbol===h.symbol),A=Math.min(100,Math.round(h.progress||0));return`<div class="stk-hold">
          <div class="stk-head">
            ${n(S?S.logo:"",h.symbol)}
            <div class="min-w-0">
              <div class="display text-[13px] font-bold leading-tight">${a(h.stock)}</div>
              <div class="text-[10px] text-muted">${a(h.symbol)} \xB7 ${Number(h.shares||0).toFixed(4)} shares \xB7 ${h.duration_days}d plan</div>
            </div>
            <button class="btn-sell ml-auto" data-sell="${h.id}" data-sym="${a(h.symbol)}">Sell</button>
          </div>
          <div class="stk-bar"><i style="width:${A}%"></i></div>
          <div class="flex items-center justify-between text-[10px] text-muted mt-1"><span>${h.days_elapsed} / ${h.duration_days} days</span><span>${A}%</span></div>
          <div class="stk-meta">
            <div>Entry price<b class="numeric">${x(h.entry_price)}</b></div>
            <div>Live price<b class="numeric">${x(h.current_price)}</b></div>
            <div>Gross gain<b class="numeric ${h.gross_gain>=0?"text-green":"text-red-600"}">${x(h.gross_gain)}</b></div>
            <div>Fee (${h.fee_percent}%)<b class="numeric">\u2212${x(h.fee)}</b></div>
            <div>Your profit (${h.plan_percentage}%)<b class="numeric ${h.user_profit>=0?"text-green":"text-red-600"}">${x(h.user_profit)}</b></div>
            <div>Payout now<b class="numeric">${x(h.payout_now)}</b></div>
          </div>
          <div class="mt-2 text-[10px] text-muted">Invested ${x(h.amount)} \xB7 market value ${x(h.market_value)} \xB7 matures ${P(h.ends_at)}</div>
        </div>`}).join("")}</div>`:'<p class="mt-2 text-[12.5px] text-muted">No active stock holdings yet. Choose a stock above to start.</p>'}
    </div>

    ${i.length?`<div class="card p-4">
      <h2 class="display text-[13.5px] font-bold">Closed holdings</h2>
      <div class="mt-2 divide-y divide-line">${i.map(h=>`<div class="flex items-center justify-between gap-2 py-2 text-[12px]">
        <span class="min-w-0 truncate">${a(h.symbol)} \xB7 ${a(h.stock)}</span>
        <span class="shrink-0 text-right"><b class="numeric">${x(h.payout||0)}</b><span class="block text-[10px] text-muted">${h.status==="sold"?"sold early":"matured"} \xB7 profit ${x(h.profit||0)} \xB7 ${P(h.settled_at)}</span></span>
      </div>`).join("")}</div>
    </div>`:""}
  </div>`);const $=k("[data-dd]"),w=k("[data-dd-list]"),o=I('[data-dd-list] input[type="checkbox"]'),r=k("#stk-amount"),m=k("[data-stk-total]"),b=k("[data-stk-hint]"),T=k("[data-dd-label]"),j=k("[data-dd-count]");k("[data-dd-toggle]").onclick=()=>{w.hidden=!w.hidden,k("[data-dd-toggle]").setAttribute("aria-expanded",String(!w.hidden))},document.addEventListener("click",h=>{$.contains(h.target)||(w.hidden=!0)});const _=()=>o.filter(h=>h.checked),C=()=>{const h=_(),S=Number(r.value)||0;if(j.textContent=h.length?`${h.length} selected`:"",T.textContent=h.length?h.map(N=>N.dataset.sym).join(", "):"Choose one or more stocks\u2026",m.textContent=x(S*h.length),!h.length){b.textContent="Select a stock to see the total";return}const A=Math.max(...h.map(N=>Number(N.dataset.min)||0)),q=h.map(N=>Number(N.dataset.max)||0).filter(N=>N>0),D=q.length?Math.min(...q):0;b.textContent=`${h.length} stock${h.length===1?"":"s"} \xD7 ${x(S)}${D?` \xB7 max ${x(D)}`:""} \xB7 min ${x(A)}`};o.forEach(h=>h.onchange=C),r.oninput=C,C(),k("[data-stk-buy]").onclick=async h=>{const S=h.currentTarget,A=_(),q=Number(r.value)||0;if(!A.length)return c("Select at least one stock.","err");if(!(q>0))return c("Enter an amount.","err");S.disabled=!0,S.textContent="Placing order\u2026";try{const D=await f("/api/stocks/buy",{method:"POST",body:JSON.stringify({stockIds:A.map(N=>+N.value),amount:q})});c(D.message||"Purchase complete."),setTimeout(()=>Q(),600)}catch(D){c(D.message,"err"),S.disabled=!1,S.textContent="Buy shares"}},I("[data-sell]").forEach(h=>h.onclick=async()=>{const S=h.dataset.sym;if(confirm(`Sell your ${S} holding now? You receive principal plus your profit at the live price, credited to your capital balance.`)){h.disabled=!0,h.textContent="Selling\u2026";try{const A=await f("/api/stocks/sell",{method:"POST",body:JSON.stringify({holdingId:+h.dataset.sell})});c(A.message||"Sold."),setTimeout(()=>Q(),600)}catch(A){c(A.message,"err"),h.disabled=!1,h.textContent="Sell"}}})}const H=t=>`<span class="text-[10px] text-muted">${a(t||"")}</span>`;export const EXTRA_ADMIN_TABS={pools:async t=>{const u=await f("/api/admin/payout-pools?days=30"),s=u.days||[],d=u.engine||{},e=u.totals||{},i=l=>{if(!(Number(l.split_total)||0))return'<div class="grid h-[104px] w-[104px] place-items-center rounded-full bg-page text-[10px] text-muted">no pool</div>';const p=Number(l.investor_pct)||0,g=p+(Number(l.reserve_pct)||0);return`<div class="h-[104px] w-[104px] rounded-full" title="Investor ${p.toFixed(1)}% \xB7 Reserve ${(Number(l.reserve_pct)||0).toFixed(1)}% \xB7 Treasury ${(Number(l.treasury_pct)||0).toFixed(1)}%"
        style="background:conic-gradient(#1a6def 0 ${p}%, #10b981 ${p}% ${g}%, #f0b429 ${g}% 100%)"></div>`};t.innerHTML=`<div class="space-y-3">
      <div class="card p-4">
        <div class="flex flex-wrap items-start justify-between gap-2">
          <div><h2 class="display text-[14px] font-bold">Investor payout pool</h2>
            <p class="mt-0.5 text-[11px] text-muted">Every mirrored day: 70% investor pool \xB7 20% company reserve \xB7 10% treasury. Per-plan daily returns and maturity settlements are read from the payout engine.</p></div>
          <span class="badge-live">${d.uncapped?"uncapped \u2014 pool paid in full":"cap "+z(Number(d.cap||0)*100,2)}</span>
        </div>
        <div class="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
          ${[["Investor pools (30d)",x(e.investor_pool)],["Reserve",x(e.reserve)],["Treasury",x(e.treasury)],["Maturity payouts",x(e.maturity_total)]].map(([l,n])=>`<div class="rounded-lg bg-page p-2.5"><div class="label-xs">${l}</div><div class="display mt-0.5 text-[15px] font-bold numeric">${n}</div></div>`).join("")}
        </div>
      </div>

      ${s.length?s.map(l=>`<div class="card p-4">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div class="flex items-center gap-3">
            ${i(l)}
            <div>
              <div class="display text-[13.5px] font-bold">${a(l.day)}</div>
              <div class="text-[10.5px] text-muted">pool rate <b class="text-ink">${z(Number(l.pool_rate)*100,4)}</b> \xB7 active capital ${x(l.active_capital)}</div>
              <div class="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-[10.5px]">
                <span><span class="inline-block h-2 w-2 rounded-full" style="background:#1a6def"></span> Investor ${x(l.investor_pool)} (${z(l.investor_pct,1)})</span>
                <span><span class="inline-block h-2 w-2 rounded-full" style="background:#10b981"></span> Reserve ${x(l.reserve)} (${z(l.reserve_pct,1)})</span>
                <span><span class="inline-block h-2 w-2 rounded-full" style="background:#f0b429"></span> Treasury ${x(l.treasury)} (${z(l.treasury_pct,1)})</span>
              </div>
            </div>
          </div>
          <div class="text-right">
            <div class="label-xs">Paid to plans</div>
            <div class="display text-[15px] font-bold numeric">${x(l.returns_total)}</div>
            <div class="text-[10px] ${l.distributed?"text-green":"text-[#b26a00]"}">${l.distributed?"distributed":"pending distribution"}</div>
          </div>
        </div>

        <div class="mt-3 grid gap-2 sm:grid-cols-3">
          <div class="rounded-lg bg-page p-2.5"><div class="label-xs">Daily returns paid</div><div class="numeric text-[13px] font-bold">${x(l.returns_total)}</div><div class="text-[10px] text-muted">${l.returns_plans} plan(s) \xB7 principal ${x(l.returns_principal)}</div></div>
          <div class="rounded-lg bg-page p-2.5"><div class="label-xs">Maturity settlements</div><div class="numeric text-[13px] font-bold">${x(l.maturity.total)}</div><div class="text-[10px] text-muted">${l.maturity.count} plan(s) \xB7 capital ${x(l.maturity.principal)} + profit ${x(l.maturity.profit)}</div></div>
          <div class="rounded-lg bg-page p-2.5"><div class="label-xs">Carried / remainder</div><div class="numeric text-[13px] font-bold">${x(l.remainder)}</div><div class="text-[10px] text-muted">carried in ${x(l.carried_in)}</div></div>
        </div>

        <div class="mt-3 table-wrap">
          <table class="data"><thead><tr><th>Plan</th><th>Plans</th><th>Principal</th><th>Daily return</th></tr></thead><tbody>
            ${l.per_plan.length?l.per_plan.map(n=>`<tr><td>${a(n.plan)}</td><td class="numeric">${n.plans}</td><td class="numeric">${x(n.principal)}</td><td class="numeric font-semibold">${x(n.returns)}</td></tr>`).join(""):'<tr><td colspan="4" class="py-2 text-center text-[11.5px] text-muted">No plan returns booked for this day.</td></tr>'}
          </tbody></table>
        </div>
      </div>`).join(""):'<div class="card p-6 text-center text-[12px] text-muted">No investor pool days have been mirrored yet. Close a desk cycle from Admin \u2192 Trade portal to create the first day.</div>'}
    </div>`},worker:async t=>{const u=()=>f("/api/admin/worker-rules"),s=()=>f("/api/admin/emran-instructions").catch(()=>({instructions:[],version:0,updated_at:null}));let d=await u(),e=await s(),i=0;const l=()=>{const n=d.rules||[],p=d.questions||[],g=p.filter(o=>!o.answered);t.innerHTML=`<div class="space-y-3">
        <div class="card p-4">
          <h2 class="display text-[14px] font-bold">Emran \u2014 worker training</h2>
          <p class="mt-0.5 text-[11px] text-muted">Everything here applies to the next message the worker sends. Standing instructions set the tone; rules force an approved answer \u2014 or shape how the chat is handled \u2014 whenever an investor's message contains one of the trigger words.</p>
          <p class="mt-1 text-[11px] text-muted">What Emran knows: <b>${Number((d.sources||{}).page)||0}</b> facts learned from the app pages \xB7 <b>${Number((d.sources||{}).admin)||0}</b> knowledge entries you edited \xB7 <b>${n.length}</b> rules \xB7 <b>${Number((d.sources||{}).app)||0}</b> built-in entries.</p>
          <div class="mt-2 flex flex-wrap items-center gap-2">
            <button class="btn btn-dark btn-sm" data-learn-pages>Learn from app pages</button>
            <span class="text-[10.5px] text-muted">Reads the live pages, plans, limits and FAQ into Emran's answers. Nothing you typed above is overwritten.</span>
          </div>
        </div>

        <div class="card p-4">
          <div class="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h3 class="display text-[13px] font-bold">1 \xB7 Instruction list <span class="ml-1 rounded-full bg-[#1a6def]/10 px-2 py-[1px] text-[9.5px] uppercase tracking-wide text-[#1a6def]">wins over Q&amp;A</span></h3>
              <p class="mt-0.5 text-[11px] text-muted">Each rule runs on the very next message \u2014 no deploy. <b>These instructions override every learned answer and FAQ.</b> Write plain directives. Start a line with <code>Reply:</code> to send that exact answer when the keywords match; start with <code>Never say:</code> to block a phrase everywhere.</p>
            </div>
            <div class="text-right text-[10.5px] text-muted">version <b class="text-ink">v${Number(e.version)||0}</b><br>${e.updated_at?"updated "+a(String(e.updated_at).slice(0,16)):"not edited yet"}</div>
          </div>
          <div class="mt-3 space-y-2">
            ${(e.instructions||[]).length?e.instructions.map((o,r)=>`<div class="rounded-xl border border-line p-3 ${o.active?"":"opacity-60"}" data-instr="${o.id}">
              <div class="flex flex-wrap items-start justify-between gap-2">
                <div class="min-w-0">
                  <b class="text-[12.5px]">${r+1}. ${a(o.title)}</b>
                  <span class="ml-2 text-[10px] ${o.active?"text-green":"text-muted"}">${o.active?"active":"paused"}</span>
                  <span class="ml-2 text-[10px] text-muted">priority ${o.priority}</span>
                  <div class="text-[10.5px] text-muted">when: ${a(o.match||"always")}${o.updated_by?" \xB7 by "+a(o.updated_by):""}</div>
                </div>
                <div class="flex flex-wrap gap-1">
                  <button class="btn btn-ghost btn-sm" data-instr-up="${o.id}" ${r===0?"disabled":""}>\u2191</button>
                  <button class="btn btn-ghost btn-sm" data-instr-down="${o.id}" ${r===(e.instructions||[]).length-1?"disabled":""}>\u2193</button>
                  <button class="btn btn-ghost btn-sm" data-instr-edit="${o.id}">Edit</button>
                  <button class="btn btn-ghost btn-sm" data-instr-toggle="${o.id}" data-active="${o.active?1:0}">${o.active?"Disable":"Enable"}</button>
                  <button class="btn btn-ghost btn-sm" data-instr-del="${o.id}">Delete</button>
                </div>
              </div>
              <p class="mt-1.5 whitespace-pre-wrap text-[11.5px] leading-relaxed text-muted">${a(String(o.body||"").slice(0,300))}${String(o.body||"").length>300?"\u2026":""}</p>
            </div>`).join(""):'<p class="text-[11.5px] text-muted">No instructions yet. Emran follows the built-in guide flow and FAQ until you add one.</p>'}
          </div>
          <div class="mt-4 rounded-xl bg-page p-3">
            <b class="text-[12px]" data-instr-form-title>${i?"Edit instruction #"+i:"New instruction"}</b>
            <div class="mt-2 grid gap-2 sm:grid-cols-2">
              <div><label class="field-label">Title</label><input class="field" data-i-title placeholder="Deposit guide first" /></div>
              <div><label class="field-label">When (keywords, comma separated \u2014 blank = always)</label><input class="field" data-i-match placeholder="deposit, my deposit" /></div>
            </div>
            <label class="field-label mt-2">What Emran must do</label>
            <textarea class="field min-h-[90px] text-[12px]" data-i-body placeholder="Ask the amount before anything else.&#10;Reply: Tap Deposit on your dashboard, then I will circle each step."></textarea>
            <div class="mt-2 grid gap-2 sm:grid-cols-3">
              <div><label class="field-label">Priority (lower runs first)</label><input class="field" type="number" data-i-priority value="100" /></div>
              <div class="flex items-end"><label class="flex items-center gap-2 text-[11.5px]"><input type="checkbox" data-i-active checked /> Active immediately</label></div>
              <div class="flex items-end gap-1"><button class="btn btn-dark btn-sm" data-i-save>Save instruction</button><button class="btn btn-ghost btn-sm" data-i-cancel>Clear</button></div>
            </div>
          </div>
          <div class="mt-4 rounded-xl border border-line p-3">
            <b class="text-[12px]">Test against the current rules</b>
            <p class="mt-0.5 text-[10.5px] text-muted">Runs the real reply pipeline with the live instruction list and shows which rule or guide matched.</p>
            <div class="mt-2 flex gap-2"><input class="field" data-i-test placeholder="e.g. I need help with a deposit" /><button class="btn btn-dark btn-sm" data-i-run>Test</button></div>
            <div class="mt-2 hidden rounded-lg bg-page p-2.5 text-[11px] leading-relaxed" data-i-out></div>
          </div>
        </div>

        <div class="card p-4">
          <h3 class="display text-[13px] font-bold">1b \xB7 General note</h3>
          <p class="mt-0.5 text-[11px] text-muted">A free-form note that travels with every reply, in addition to the list above.</p>
          <textarea class="field min-h-[90px] text-[12px]" data-inst placeholder="Always be polite, calm and professional.&#10;Never promise a payout date or an exact profit figure.">${a(d.instructions||"")}</textarea>
          <button class="btn btn-dark btn-sm mt-2" data-save-inst>Save note</button>
        </div>

        <div class="card p-4">
          <h3 class="display text-[13px] font-bold">2 \xB7 Rules</h3>
          <p class="mt-0.5 text-[11px] text-muted">Trigger words are comma separated and matched anywhere in the message (not case sensitive). Blank triggers = an instruction the operator keeps for reference.</p>
          <div class="mt-3 space-y-2">
            ${n.length?n.map(o=>`<div class="rounded-xl border border-line p-3" data-rule="${o.id}">
              <div class="flex flex-wrap items-center justify-between gap-2">
                <div><b class="text-[12.5px]">${a(o.title)}</b>
                  <span class="ml-2 text-[10.5px] ${o.active?"text-green":"text-muted"}">${o.active?"active":"paused"}</span>
                  <span class="ml-2 rounded-full bg-page px-2 py-[1px] text-[9.5px] uppercase tracking-wide text-muted">${a({reply:"exact reply",prefix:"said before",suffix:"added after",handoff:"hands to a human"}[o.mode]||"exact reply")}</span>
                  <div class="text-[10.5px] text-muted">triggers: ${a(o.match||"\u2014")} \xB7 used ${o.hits}\xD7</div></div>
                <div class="flex gap-1">
                  <button class="btn btn-ghost btn-sm" data-edit="${o.id}">Edit</button>
                  <button class="btn btn-ghost btn-sm" data-pause="${o.id}" data-active="${o.active?1:0}">${o.active?"Pause":"Activate"}</button>
                  <button class="btn btn-ghost btn-sm" data-del="${o.id}">Delete</button>
                </div>
              </div>
              <p class="mt-2 whitespace-pre-wrap text-[11.5px] leading-relaxed text-muted">${a((o.reply||"").slice(0,240))}${(o.reply||"").length>240?"\u2026":""}</p>
            </div>`).join(""):'<p class="text-[11.5px] text-muted">No rules yet.</p>'}
          </div>
          <div class="mt-4 rounded-xl bg-page p-3">
            <b class="text-[12px]">New rule</b>
            <div class="mt-2 grid gap-2 sm:grid-cols-2">
              <div><label class="field-label">Title</label><input class="field" data-f-title placeholder="Withdrawal review time" /></div>
              <div><label class="field-label">Trigger words (comma separated)</label><input class="field" data-f-match placeholder="how long, withdrawal, pending" /></div>
            </div>
            <label class="field-label mt-2">Reply the worker must give</label>
            <textarea class="field min-h-[90px] text-[12px]" data-f-reply placeholder="Withdrawals are reviewed by our team, usually within a few hours. I have noted your case and will update you here as soon as the review is complete."></textarea>
            <div class="mt-2 grid gap-2 sm:grid-cols-3">
              <div><label class="field-label">How Emran should use it</label>
                <select class="field" data-f-mode>
                  <option value="reply">Send it as the answer</option>
                  <option value="prefix">Say it before the answer</option>
                  <option value="suffix">Add it after the answer</option>
                  <option value="handoff">Hand the chat to a human with it</option>
                </select></div>
              <div><label class="field-label">Priority (lower runs first)</label><input class="field" type="number" data-f-priority value="100" /></div>
              <div class="flex items-end"><label class="flex items-center gap-2 text-[11.5px]"><input type="checkbox" data-f-active checked /> Active immediately</label></div>
            </div>
            <button class="btn btn-dark btn-sm mt-2" data-add>Add rule</button>
          </div>
        </div>

        <div class="card p-4">
          <div class="flex items-center justify-between">
            <h3 class="display text-[13px] font-bold">3 \xB7 What investors asked that the worker could not answer</h3>
            <span class="badge-on">${g.length} to train</span>
          </div>
          <p class="mt-0.5 text-[11px] text-muted">Real questions from the chat, newest first. Turn one into a rule and the worker answers it correctly next time.</p>
          <div class="mt-3 space-y-1.5">
            ${p.length?p.slice(0,25).map(o=>`<div class="flex flex-wrap items-center justify-between gap-2 border-b border-line py-2 last:border-0">
              <div><span class="text-[11.5px]">${a(o.question)}</span>
                <span class="ml-2 text-[10px] text-muted">${a(o.topic||"")} \xB7 asked ${o.asked}\xD7</span></div>
              <div class="flex gap-1">
                <button class="btn btn-ghost btn-sm" data-train="${o.id}" data-q="${a(o.question)}">Train</button>
                <button class="btn btn-ghost btn-sm" data-drop="${o.id}">Clear</button>
              </div>
            </div>`).join(""):'<p class="text-[11.5px] text-muted">Nothing waiting.</p>'}
          </div>
        </div>
        <div class="card p-4">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <h3 class="display text-[13px] font-bold">4 \xB7 Learning from your own replies</h3>
            <label class="flex items-center gap-2 text-[11.5px]"><input type="checkbox" data-learn-toggle ${d.learnReplies===!1?"":"checked"} /> Learning on</label>
          </div>
          <p class="mt-0.5 text-[11px] text-muted">When you answer a case by hand in Chat, the customer's question and your answer become a rule automatically \u2014 so the next investor asking the same thing gets your wording. Greetings and one-word replies teach nothing.</p>
          <div class="mt-3 space-y-1.5">
            ${(d.learning||[]).length?d.learning.map(o=>`<div class="border-b border-line py-2 last:border-0">
              <div class="text-[11.5px]"><b>Q:</b> ${a(o.question)}</div>
              <div class="text-[11px] text-muted"><b>A:</b> ${a(String(o.answer||"").slice(0,200))}${String(o.answer||"").length>200?"\u2026":""}</div>
              <div class="mt-0.5 text-[10px] text-muted">${a(o.taught_by||"operator")} \xB7 ${a(String(o.created_at||"").slice(0,16))}</div>
            </div>`).join(""):'<p class="text-[11.5px] text-muted">Nothing learned from a case yet.</p>'}
          </div>
        </div>
      </div>`,t.querySelector("[data-learn-pages]").onclick=async o=>{const r=o.currentTarget;r.disabled=!0,r.textContent="Reading the app\u2026";try{const m=await f("/api/admin/worker-rules",{method:"POST",body:JSON.stringify({action:"learn-pages"})});c(m.message||"Emran read the app pages."),d=await u(),l()}catch(m){c(m.message,"err"),r.disabled=!1,r.textContent="Learn from app pages"}},t.querySelector("[data-learn-toggle]").onchange=async o=>{try{await f("/api/admin/settings",{method:"POST",body:JSON.stringify({key:"emran_learn_replies",value:o.currentTarget.checked?"1":"0"})}),c(o.currentTarget.checked?"Emran will learn from your chat replies.":"Learning from your replies is off.")}catch(r){c(r.message,"err")}};const y=async o=>{o&&o.message&&c(o.message),e=await s(),i=0,l()},v=()=>({title:t.querySelector("[data-i-title]").value.trim(),match:t.querySelector("[data-i-match]").value.trim(),body:t.querySelector("[data-i-body]").value.trim(),priority:Number(t.querySelector("[data-i-priority]").value)||100,active:t.querySelector("[data-i-active]").checked?1:0}),$=()=>{i=0,["[data-i-title]","[data-i-match]","[data-i-body]"].forEach(b=>{const T=t.querySelector(b);T&&(T.value="")});const o=t.querySelector("[data-i-priority]");o&&(o.value="100");const r=t.querySelector("[data-i-active]");r&&(r.checked=!0);const m=t.querySelector("[data-instr-form-title]");m&&(m.textContent="New instruction")};t.querySelector("[data-i-save]").onclick=async o=>{const r=v();if(!r.title||!r.body){c("A title and the instruction text are required.","err");return}o.currentTarget.disabled=!0;try{const m=await f("/api/admin/emran-instructions",{method:"POST",body:JSON.stringify({action:"save",id:i||void 0,...r})});await y(m)}catch(m){c(m.message,"err"),o.currentTarget.disabled=!1}},t.querySelector("[data-i-cancel]").onclick=()=>$(),t.querySelectorAll("[data-instr-edit]").forEach(o=>o.onclick=()=>{const r=(e.instructions||[]).find(b=>String(b.id)===o.dataset.instrEdit);if(!r)return;i=r.id,t.querySelector("[data-i-title]").value=r.title||"",t.querySelector("[data-i-match]").value=r.match||"",t.querySelector("[data-i-body]").value=r.body||"",t.querySelector("[data-i-priority]").value=r.priority||100,t.querySelector("[data-i-active]").checked=!!r.active;const m=t.querySelector("[data-instr-form-title]");m&&(m.textContent="Edit instruction #"+r.id),t.querySelector("[data-i-title]").focus()}),t.querySelectorAll("[data-instr-toggle]").forEach(o=>o.onclick=async()=>{try{await y(await f("/api/admin/emran-instructions",{method:"POST",body:JSON.stringify({action:"toggle",id:+o.dataset.instrToggle,active:o.dataset.active!=="1"?1:0})}))}catch(r){c(r.message,"err")}}),t.querySelectorAll("[data-instr-del]").forEach(o=>o.onclick=async()=>{if(confirm("Delete this instruction?"))try{await y(await f("/api/admin/emran-instructions",{method:"POST",body:JSON.stringify({action:"delete",id:+o.dataset.instrDel})}))}catch(r){c(r.message,"err")}});const w=async(o,r)=>{const m=(e.instructions||[]).map(_=>_.id),b=m.indexOf(o),T=b+r;if(b<0||T<0||T>=m.length)return;const j=m[b];m[b]=m[T],m[T]=j;try{await y(await f("/api/admin/emran-instructions",{method:"POST",body:JSON.stringify({action:"reorder",ids:m})}))}catch(_){c(_.message,"err")}};t.querySelectorAll("[data-instr-up]").forEach(o=>o.onclick=()=>w(+o.dataset.instrUp,-1)),t.querySelectorAll("[data-instr-down]").forEach(o=>o.onclick=()=>w(+o.dataset.instrDown,1)),t.querySelector("[data-i-run]").onclick=async o=>{const r=t.querySelector("[data-i-out]"),m=t.querySelector("[data-i-test]").value.trim();if(!m){c("Type a message to test.","err");return}o.currentTarget.disabled=!0,r.classList.remove("hidden"),r.textContent="Running the live pipeline\u2026";try{const b=await f("/api/admin/emran-instructions",{method:"POST",body:JSON.stringify({action:"test",message:m})});r.innerHTML='<div class="text-[10.5px] text-muted">matched: '+a(b.instruction?"instruction #"+b.instruction.id+" \xB7 "+b.instruction.title:b.flow?"guide flow \xB7 "+b.flow:b.topic||"general")+" \xB7 rules v"+a(String(b.version||0))+'</div><div class="mt-1 whitespace-pre-wrap">'+a(b.reply||"")+"</div>"}catch(b){r.textContent=b.message}finally{o.currentTarget.disabled=!1}},t.querySelector("[data-save-inst]").onclick=async o=>{o.currentTarget.disabled=!0;try{await f("/api/admin/worker-rules",{method:"POST",body:JSON.stringify({action:"instructions",instructions:t.querySelector("[data-inst]").value})}),c("Standing instructions saved."),d=await u()}catch(r){c(r.message,"err")}finally{o.currentTarget.disabled=!1}},t.querySelector("[data-add]").onclick=async o=>{const r=t.querySelector("[data-f-title]").value.trim(),m=t.querySelector("[data-f-reply]").value.trim();if(!r||!m){c("A rule needs a title and a reply.","err");return}o.currentTarget.disabled=!0;try{await f("/api/admin/worker-rules",{method:"POST",body:JSON.stringify({action:"save",title:r,reply:m,match:t.querySelector("[data-f-match]").value,priority:t.querySelector("[data-f-priority]").value,active:t.querySelector("[data-f-active]").checked?1:0,kind:"answer",mode:t.querySelector("[data-f-mode]").value})}),c("Rule added."),d=await u(),l()}catch(b){c(b.message,"err"),o.currentTarget.disabled=!1}},t.querySelectorAll("[data-del]").forEach(o=>o.onclick=async()=>{if(confirm("Delete this rule?"))try{await f("/api/admin/worker-rules",{method:"POST",body:JSON.stringify({action:"delete",id:+o.dataset.del})}),c("Rule removed."),d=await u(),l()}catch(r){c(r.message,"err")}}),t.querySelectorAll("[data-pause]").forEach(o=>o.onclick=async()=>{try{await f("/api/admin/worker-rules",{method:"POST",body:JSON.stringify({action:"toggle",id:+o.dataset.pause,active:o.dataset.active!=="1"?1:0})}),d=await u(),l()}catch(r){c(r.message,"err")}}),t.querySelectorAll("[data-edit]").forEach(o=>o.onclick=()=>{const r=d.rules.find(m=>String(m.id)===o.dataset.edit);r&&(t.querySelector("[data-f-title]").value=r.title,t.querySelector("[data-f-match]").value=r.match||"",t.querySelector("[data-f-reply]").value=r.reply,t.querySelector("[data-f-priority]").value=r.priority,t.querySelector("[data-f-mode]").value=r.mode||"reply",t.querySelector("[data-f-active]").checked=!!r.active,t.querySelector("[data-f-title]").focus(),c('Editing "'+r.title+'" \u2014 press Add rule to save as a new one.'))}),t.querySelectorAll("[data-train]").forEach(o=>o.onclick=()=>{t.querySelector("[data-f-title]").value=o.dataset.q.slice(0,80),t.querySelector("[data-f-match]").value=o.dataset.q.toLowerCase().slice(0,120),t.querySelector("[data-f-reply]").value="",t.querySelector("[data-f-reply]").focus(),t.scrollIntoView({block:"start"}),t.querySelector("[data-f-reply]").scrollIntoView({block:"center"}),c("Write the approved answer, then press Add rule.")}),t.querySelectorAll("[data-drop]").forEach(o=>o.onclick=async()=>{try{await f("/api/admin/worker-rules",{method:"POST",body:JSON.stringify({action:"dismiss-question",id:+o.dataset.drop})}),d=await u(),l()}catch(r){c(r.message,"err")}})};l()},deposits:async t=>{const u=async()=>{try{typeof window.__apDepRefresh=="function"&&await window.__apDepRefresh()}catch{}},s=await f("/api/admin/deposits"),d=s.deposits||[],e=Number.isFinite(Number(s.pending_count))?Math.max(0,Number(s.pending_count)):d.filter(v=>["processing","pending"].includes(String(v.status).toLowerCase())).length,i=d.filter(v=>["declined","rejected"].includes(String(v.status))).length;t.innerHTML=`<div class="card p-4"><div class="flex flex-wrap items-center justify-between gap-2"><h2 class="display text-[13.5px] font-bold">Deposits</h2>
      <div class="flex flex-wrap items-center gap-2">
        <span class="badge-on" title="Only deposits submitted by investors that are still waiting for approval are counted">${e} awaiting approval</span>
        <span class="badge-live" title="Settled deposits not marked seen yet">${Number(s.unseen_count)||0} new settled</span>
        <button class="btn btn-ghost btn-sm" data-dep-seen-all>Mark all as seen</button>
        <button class="btn btn-ghost btn-sm" data-dep-del-declined ${i?"":"disabled"} style="color:#b42318;border-color:#f2c9c9">Delete all rejected${i?` (${i})`:""}</button>
      </div></div>
      <div class="table-wrap mt-3"><table class="data"><thead><tr><th>User</th><th>Asset</th><th>Amount</th><th>USD</th><th>Method</th><th>Slip</th><th>Status</th><th>Actions</th></tr></thead><tbody>
      ${d.map(v=>`<tr>
        <td><b>${a(v.full_name||v.email||"user #"+v.user_id)}</b><div class="text-[10px] text-muted">${a(v.email||"no email")} \xB7 <span class="ap-id" style="font-family:ui-monospace,Menlo,monospace">#${a(String(v.id))}</span></div></td>
        <td>${a(v.asset)}</td><td class="numeric">${F(v.amount,v.asset==="USDT"?2:6)}</td><td class="numeric">${x(v.usd_value)}</td>
        <td>${a(v.method||"crypto")}</td>
        <td>${v.slip?`<button class="btn btn-ghost btn-sm" data-slip="${v.id}">view slip</button>`:"\u2014"}</td>
        <td>${R(v.status)}${String(v.status)==="declined"?'<div class="text-[10px] text-muted">rejected</div>':""}</td>
        <td><div class="flex flex-wrap gap-1">
          ${["processing","pending"].includes(String(v.status))?`<button class="btn btn-green btn-sm" data-dep-ok="${v.id}">Approve</button><button class="btn btn-ghost btn-sm" data-dep-no="${v.id}">Reject</button>`:""}
          ${v.status==="approved"&&!v.credited_at?`<button class="btn btn-green btn-sm" data-dep-credit="${v.id}" title="Add this approved amount to the investor's balance now">Credit balance</button>`:""}
          ${v.status==="approved"&&v.credited_at?`<button class="btn btn-ghost btn-sm" data-dep-recredit="${v.id}" data-dep-usd="${Number(v.usd_value)||0}" title="Credit again and show the investor's balance before and after">Re-credit &amp; verify</button>`:""}
          ${!v.seen_at?`<button class="btn btn-ghost btn-sm" data-dep-seen="${v.id}">Mark as seen</button>`:""}
          <button class="btn btn-ghost btn-sm" data-dep-amt="${v.id}" data-dep-usd="${Number(v.usd_value)||0}" data-dep-asset="${a(String(v.asset||"USDT"))}" title="Correct the amount stored on this deposit">Fix amount</button>
          <button class="btn btn-ghost btn-sm" data-dep-del="${v.id}" data-dep-label="${a(String(v.amount))} ${a(String(v.asset||"USDT"))} \xB7 ${a(String(v.status))}" style="color:#b42318;border-color:#f2c9c9" title="Delete this deposit record">Delete</button>
        </div></td>
      </tr>`).join("")}
      </tbody></table></div></div>`;try{const v=await f("/api/admin/manual-deposits"),$=v&&v.deposits||[],w=document.createElement("div");w.className="card p-4 mt-3";const o=$.filter(r=>J(r.status,r.credited)==="PENDING").length;w.innerHTML=`<div class="flex flex-wrap items-center justify-between gap-2"><h2 class="display text-[13.5px] font-bold">Manual USDT Deposits (TRC20 primary / Arbitrum backup)</h2><span class="badge-on">${o} pending / ${$.length} total</span></div>
        <div class="table-wrap mt-3"><table class="data"><thead><tr><th>User</th><th>Provider</th><th>Method</th><th>Amount</th><th>TX Hash</th><th>Status</th><th>Actions</th></tr></thead><tbody>
        ${$.map(r=>{const m=J(r.status,r.credited);return`<tr>
          <td><b>${a(r.user_name||r.user_email||"#"+r.user_id)}</b><div class="text-[10px] text-muted">${a(r.user_email||"")}</div></td>
          <td><b>${a(r.provider||"Other")}</b><div class="text-[10px] text-muted">${a(P(r.created_at))}</div></td>
          <td class="text-[11px]">${a(r.method||(["BTC","BITCOIN"].includes(String(r.network||"TRC20").toUpperCase())?"Bitcoin (BTC)":["ARB","ARBITRUM","BSC","EVM","BEP20"].includes(String(r.network||"TRC20").toUpperCase())?"USDT Arbitrum One (ARB)":"USDT TRC20 (Tron)"))}</td>
          <td class="numeric">${Number(r.amount||0).toFixed(["BTC","BITCOIN"].includes(String(r.network||"").toUpperCase())?6:2)} ${["BTC","BITCOIN"].includes(String(r.network||"").toUpperCase())?"BTC":"USDT"}</td>
          <td><a class="font-mono text-[10.5px]" href="${["BTC","BITCOIN"].includes(String(r.network||"TRC20").toUpperCase())?"https://mempool.space/tx/"+a(String(r.tx_hash||"")):["ARB","ARBITRUM","BSC","EVM","BEP20"].includes(String(r.network||"TRC20").toUpperCase())?"https://arbiscan.io/tx/"+a(String(r.tx_hash||"")):"https://tronscan.org/#/transaction/"+a(String(r.tx_hash||"").replace(/^0x/i,""))}" target="_blank" rel="noopener">${a(String(r.tx_hash||"").slice(0,10))}\u2026${a(String(r.tx_hash||"").slice(-6))} \u2197</a>${r.reason?`<div class="text-[10px] text-muted">${a(r.reason)}</div>`:""}</td>
          <td><span class="${m==="APPROVED"?"badge-live":m==="REJECTED"?"badge-warn":"badge-on"}">${m==="APPROVED"?"APPROVED":m==="REJECTED"?"REJECTED":"PENDING"}</span>${Number(r.credited)?'<div class="text-[10px] text-muted">credited</div>':""}</td>
          <td><div class="flex flex-wrap gap-1">
            ${m==="APPROVED"?'<span class="badge-live">Approved \u2713</span>':m==="REJECTED"?'<span class="badge-warn">Rejected</span>':`<button type="button" class="btn btn-ghost btn-sm" data-md-recheck="${a(String(r.id))}">Verify on Arbiscan</button>
            <button type="button" class="btn btn-green btn-sm" data-md-approve="${a(String(r.id))}">Approve</button>
            <button type="button" class="btn btn-ghost btn-sm text-red-600" data-md-reject="${a(String(r.id))}">Reject</button>`}
          </div></td>
        </tr>`}).join("")||'<tr><td colspan="7" class="py-4 text-center text-[12px] text-muted">No manual deposits yet.</td></tr>'}
        </tbody></table></div>`,t.appendChild(w),w.querySelectorAll("[data-md-recheck]").forEach(r=>r.onclick=async()=>{r.disabled=!0,r.textContent="Checking\u2026";try{const m=await f(`/api/admin/manual-deposits/${r.dataset.mdRecheck}/recheck`,{method:"POST",body:"{}"});c(m.message||"Checked."),EXTRA_ADMIN_TABS.deposits(t)}catch(m){c(m.message,"err"),r.disabled=!1,r.textContent="Verify on Arbiscan"}}),w.querySelectorAll("[data-md-approve]").forEach(r=>r.onclick=async()=>{r.disabled=!0;try{const m=await f(`/api/admin/manual-deposits/${r.dataset.mdApprove}/approve`,{method:"POST",body:"{}"});c(m.message||"Approved."),await u(),EXTRA_ADMIN_TABS.deposits(t)}catch(m){c(m.message,"err"),r.disabled=!1}}),w.querySelectorAll("[data-md-reject]").forEach(r=>r.onclick=async()=>{if(confirm("Reject this manual deposit?")){r.disabled=!0;try{const m=await f(`/api/admin/manual-deposits/${r.dataset.mdReject}/reject`,{method:"POST",body:"{}"});c(m.message||"Rejected."),await u(),EXTRA_ADMIN_TABS.deposits(t)}catch(m){c(m.message,"err"),r.disabled=!1}}})}catch{}try{const v=await f("/api/admin/crypto-slip-deposits"),$=v&&v.deposits||[],w=document.createElement("div");w.className="card p-4 mt-3";const o=$.filter(r=>J(r.status,r.credited)==="PENDING").length;w.innerHTML=`<div class="flex flex-wrap items-center justify-between gap-2"><h2 class="display text-[13.5px] font-bold">Crypto Deposit Slips \u2014 auto-scanned</h2><span class="badge-on">${o} pending / ${$.length} total</span></div>
        <div class="table-wrap mt-3"><table class="data"><thead><tr><th>User</th><th>Network</th><th>Scanned Amount</th><th>Slip</th><th>Status</th><th>Actions</th></tr></thead><tbody>
        ${$.map(r=>{const m=J(r.status,r.credited);return`<tr>
          <td><b>${a(r.user_name||r.user_email||"#"+r.user_id)}</b><div class="text-[10px] text-muted">${a(r.user_email||"")} \xB7 ${a(P(r.created_at))}</div></td>
          <td class="text-[11px]">${a(["BTC","BITCOIN"].includes(String(r.network||"TRC20").toUpperCase())?"Bitcoin (BTC)":String(r.network||"TRC20").toUpperCase()==="ARB"?"USDT Arbitrum One (ARB)":"USDT TRC20 (Tron)")}</td>
          <td class="numeric">${Number(r.amount||0)>0?Number(r.amount).toFixed(["BTC","BITCOIN"].includes(String(r.network||"").toUpperCase())?6:2)+(["BTC","BITCOIN"].includes(String(r.network||"").toUpperCase())?" BTC":" USDT"):"\u2014"}<div class="text-[10px] text-muted">${a(r.scan_status||"")}</div></td>
          <td><button type="button" class="btn btn-ghost btn-sm" data-cs-view="${a(String(r.id))}">View slip</button></td>
          <td><span class="${m==="APPROVED"?"badge-live":m==="REJECTED"?"badge-warn":"badge-on"}">${m==="APPROVED"?"APPROVED":m==="REJECTED"?"REJECTED":"PENDING"}</span>${Number(r.credited)?'<div class="text-[10px] text-muted">credited</div>':""}${r.reason?`<div class="text-[10px] text-muted">${a(r.reason)}</div>`:""}</td>
          <td><div class="flex flex-wrap gap-1">
            ${m==="APPROVED"?'<span class="badge-live">Approved \u2713</span>':m==="REJECTED"?'<span class="badge-warn">Rejected</span>':`<button type="button" class="btn btn-ghost btn-sm" data-cs-rescan="${a(String(r.id))}">Rescan</button>
            <button type="button" class="btn btn-green btn-sm" data-cs-approve="${a(String(r.id))}">Approve &amp; credit</button>
            <button type="button" class="btn btn-ghost btn-sm text-red-600" data-cs-reject="${a(String(r.id))}">Reject</button>`}
          </div></td>
        </tr>`}).join("")||'<tr><td colspan="6" class="py-4 text-center text-[12px] text-muted">No crypto deposit slips yet.</td></tr>'}
        </tbody></table></div>`,t.appendChild(w),w.querySelectorAll("[data-cs-view]").forEach(r=>r.onclick=async()=>{r.disabled=!0;try{const m=await f(`/api/admin/crypto-slip-deposits/${r.dataset.csView}/slip`);if(!m||!m.slip)return c("No slip image on file.","err");const b=document.createElement("div");b.style.cssText="position:fixed;inset:0;z-index:2147483400;background:rgba(15,23,42,.72);display:grid;place-items:center;padding:16px",b.innerHTML=`<div style="background:#fff;border-radius:14px;padding:12px;max-width:min(620px,100%);max-height:88vh;overflow:auto"><div style="display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:8px"><b style="font-size:13px">Crypto deposit slip #${a(String(r.dataset.csView))}</b><button type="button" style="border:0;background:#eef0f4;border-radius:8px;padding:6px 10px;font-size:12px;cursor:pointer" data-cs-x>Close</button></div><img src="${m.slip}" alt="Payment slip" style="width:100%;border-radius:10px;border:1px solid #e6e8ec" /></div>`,document.body.appendChild(b),b.addEventListener("click",T=>{(T.target===b||T.target.hasAttribute("data-cs-x"))&&b.remove()})}catch(m){c(m.message||"Could not load slip.","err")}finally{r.disabled=!1}}),w.querySelectorAll("[data-cs-rescan]").forEach(r=>r.onclick=async()=>{r.disabled=!0,r.textContent="Scanning\u2026";try{const m=await f(`/api/admin/crypto-slip-deposits/${r.dataset.csRescan}/rescan`,{method:"POST",body:"{}"});c(m.message||"Slip scanned.");try{window.__apDepRefresh&&window.__apDepRefresh()}catch{}EXTRA_ADMIN_TABS.deposits(t)}catch(m){c(m.message||"Scan failed.","err"),r.disabled=!1,r.textContent="Rescan"}}),w.querySelectorAll("[data-cs-approve]").forEach(r=>r.onclick=async()=>{r.disabled=!0,r.textContent="Scanning & crediting\u2026";try{const m=await f(`/api/admin/crypto-slip-deposits/${r.dataset.csApprove}/approve`,{method:"POST",body:"{}"});c(m.message||"Approved and credited."),await u(),EXTRA_ADMIN_TABS.deposits(t)}catch(m){c(m.message||"Approval failed.","err"),r.disabled=!1,r.textContent="Approve & credit"}}),w.querySelectorAll("[data-cs-reject]").forEach(r=>r.onclick=async()=>{if(confirm("Reject this crypto deposit slip?")){r.disabled=!0;try{const m=await f(`/api/admin/crypto-slip-deposits/${r.dataset.csReject}/reject`,{method:"POST",body:JSON.stringify({reason:"Rejected by admin"})});c(m.message||"Rejected."),await u(),EXTRA_ADMIN_TABS.deposits(t)}catch(m){c(m.message||"Reject failed.","err"),r.disabled=!1}}})}catch{}try{const v=await f("/api/admin/provider-deposits"),$=v&&v.deposits||[],w=$.filter(b=>J(b.status,b.credited)==="PENDING"),o=document.createElement("div");o.className="card p-4 mt-3",o.innerHTML=`<div class="flex flex-wrap items-center justify-between gap-2"><h2 class="display text-[13.5px] font-bold">Provider deposits \u2014 payment slip review</h2><span class="badge-on">${w.length} pending / ${$.length} total</span></div>
        <p class="mt-1 text-[11px] text-muted">Submitted after paying via a provider with a payment slip instead of a transaction hash. Approving credits the investor's balance; rejecting sends them the reason. No on-chain check is performed in this flow.</p>
        <div class="table-wrap mt-3"><table class="data"><thead><tr><th>User</th><th>Provider</th><th>Network</th><th>Amount</th><th>Slip</th><th>Submitted</th><th>Status</th><th>Actions</th></tr></thead><tbody>
        ${$.map(b=>{const T=String(b.asset||(["BTC","BITCOIN"].includes(String(b.network||"").toUpperCase())?"BTC":"USDT")).toUpperCase()==="BTC"?"BTC":"USDT",j=["BTC","BITCOIN"].includes(String(b.network||"").toUpperCase())?"Bitcoin (BTC)":String(b.network||"").toUpperCase()==="ARB"?"USDT Arbitrum One (ARB)":"USDT TRC20 (Tron)",_=J(b.status,b.credited),C=_==="APPROVED",h=_==="REJECTED";return`<tr>
            <td><b>${a(b.user_name||b.user_email||"#"+b.user_id)}</b><div class="text-[10px] text-muted">${a(b.user_email||"")} \xB7 #${a(String(b.id))}</div></td>
            <td><b>${a(b.provider||"Other")}</b></td>
            <td class="text-[11px]">${a(j)}</td>
            <td class="numeric">${Number(b.amount||0).toFixed(T==="BTC"?6:2)} ${a(T)}${b.fiat_amount?`<div class="text-[10px] text-muted">${a(String(b.fiat_amount))} ${a(String(b.fiat_currency||""))}</div>`:""}</td>
            <td>${b.has_slip?`<button type="button" class="btn btn-ghost btn-sm" data-pd-slip="${a(String(b.id))}">${String(b.slip_type||"").includes("pdf")?"\u{1F4C4} View PDF":"View slip"}</button><div class="mt-1" data-pd-thumb="${a(String(b.id))}"></div>`:'<span class="text-[10px] text-muted">no slip</span>'}</td>
            <td class="text-[11px]">${a(P(b.created_at))}</td>
            <td><span class="${C?"badge-live":h?"badge-warn":"badge-on"}">${a(C?"APPROVED":h?"REJECTED":"PENDING")}</span>${Number(b.credited)?'<div class="text-[10px] text-muted">credited</div>':""}${b.reason?`<div class="text-[10px] text-muted">${a(b.reason)}</div>`:""}${b.reviewed_by?`<div class="text-[10px] text-muted">by ${a(b.reviewed_by)}</div>`:""}</td>
            <td><div class="flex flex-wrap gap-1">
              ${C?'<span class="badge-live">Approved \u2713</span>':h?'<span class="text-[10px] text-muted">Rejected</span>':`<button type="button" class="btn btn-green btn-sm" data-pd-approve="${a(String(b.id))}" data-pd-amount="${a(String(b.amount||0))}" data-pd-asset="${a(T)}">Approve &amp; credit</button>
              <button type="button" class="btn btn-ghost btn-sm text-red-600" data-pd-reject="${a(String(b.id))}">Reject</button>`}
            </div></td>
          </tr>`}).join("")||'<tr><td colspan="8" class="py-4 text-center text-[12px] text-muted">No provider deposit slips yet.</td></tr>'}
        </tbody></table></div>`,t.appendChild(o);const r=(b,T,j,_)=>{const C=String(j||"").includes("pdf")||String(T||"").startsWith("data:application/pdf"),h=document.createElement("div");h.style.cssText="position:fixed;inset:0;z-index:2147483400;background:rgba(15,23,42,.72);display:grid;place-items:center;padding:16px",h.innerHTML=`<div style="background:#fff;border-radius:14px;padding:12px;max-width:min(720px,100%);max-height:90vh;overflow:auto"><div style="display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:8px"><b style="font-size:13px">Provider deposit slip #${a(String(b))}${_?" \xB7 "+a(_):""}</b><button type="button" style="border:0;background:#eef0f4;border-radius:8px;padding:6px 10px;font-size:12px;cursor:pointer" data-pd-x>Close</button></div>${C?`<iframe src="${T}" title="Payment slip PDF" style="width:100%;height:min(72vh,640px);border:1px solid #e6e8ec;border-radius:10px"></iframe>`:`<img src="${T}" alt="Payment slip" style="width:100%;border-radius:10px;border:1px solid #e6e8ec" />`}</div>`,document.body.appendChild(h),h.addEventListener("click",S=>{(S.target===h||S.target.hasAttribute("data-pd-x"))&&h.remove()})},m=async b=>{const T=await f(`/api/admin/provider-deposits/${b}/slip`);if(!T||!T.slip)throw new Error("No payment slip is stored for this deposit.");return T};o.querySelectorAll("[data-pd-slip]").forEach(b=>b.onclick=async()=>{b.disabled=!0;try{const T=await m(b.dataset.pdSlip);r(b.dataset.pdSlip,T.slip,T.slip_type,T.slip_name)}catch(T){c(T.message||"Could not load slip.","err")}finally{b.disabled=!1}}),(async()=>{for(const b of w.slice(0,12)){if(!b.has_slip)continue;const T=o.querySelector(`[data-pd-thumb="${b.id}"]`);if(!(!T||!document.body.contains(T)))try{const j=await m(b.id);if(!document.body.contains(T))continue;const _=String(j.slip_type||"").includes("pdf");T.innerHTML=_?`<button type="button" style="border:1px solid #e6e8ec;background:#fff;border-radius:8px;padding:4px 8px;font-size:10.5px;cursor:pointer" data-pd-enlarge="${a(String(b.id))}">\u{1F4C4} PDF</button>`:`<img src="${j.slip}" alt="Slip thumbnail" data-pd-enlarge="${a(String(b.id))}" style="height:64px;max-width:96px;object-fit:cover;border-radius:8px;border:1px solid #e6e8ec;cursor:zoom-in;display:block" />`;const C=T.querySelector("[data-pd-enlarge]");C&&(C.onclick=()=>r(b.id,j.slip,j.slip_type,j.slip_name))}catch{}}})(),o.querySelectorAll("[data-pd-approve]").forEach(b=>b.onclick=async()=>{const T=b.dataset.pdAmount||"",j=prompt(`Approve this provider deposit and credit the investor?

Amount (${b.dataset.pdAsset||"USDT"}):`,T);if(j===null)return;const _=Number(String(j).replace(",","."));if(!(_>0))return c("Enter a valid amount to credit.","err");b.disabled=!0,b.textContent="Crediting\u2026";try{const C=await f(`/api/admin/provider-deposits/${b.dataset.pdApprove}/approve`,{method:"POST",body:JSON.stringify({amount:_})});c(C.message||"Approved and credited."),await u(),EXTRA_ADMIN_TABS.deposits(t)}catch(C){c(C.message||"Approval failed.","err"),b.disabled=!1,b.textContent="Approve & credit"}}),o.querySelectorAll("[data-pd-reject]").forEach(b=>b.onclick=async()=>{const T=prompt("Reason for rejecting this provider deposit (shown to the investor):","Payment slip could not be confirmed");if(T!==null){b.disabled=!0;try{const j=await f(`/api/admin/provider-deposits/${b.dataset.pdReject}/reject`,{method:"POST",body:JSON.stringify({reason:T||"Rejected by admin"})});c(j.message||"Rejected."),await u(),EXTRA_ADMIN_TABS.deposits(t)}catch(j){c(j.message||"Reject failed.","err"),b.disabled=!1}}})}catch{}try{const v=await f("/api/admin/crypto-deposits"),$=v&&v.deposits||[],w=document.createElement("div");w.className="card p-4 mt-3";const sm=v&&v.summary||{};w.innerHTML=`<div class="flex flex-wrap items-center justify-between gap-2"><h2 class="display text-[13.5px] font-bold">TRC-20 USDT Deposits — TRONSCAN auto-verified</h2><span class="badge-on">${Number(sm.credited)||0} credited / ${Number(sm.total)||0} total</span><button type="button" class="btn btn-ghost btn-sm" data-cd-seen-all>Mark all unmatched as seen</button></div>
        <p class="mt-1 text-[11px] text-muted">Polled automatically from TRONSCAN for the receiving wallet. Matched deposits are credited with the exact on-chain amount (no admin approval needed); unmatched transfers are saved for TXID self-claim. BTC/ETH and other methods remain manual below.</p>
        <div class="table-wrap mt-3"><table class="data"><thead><tr><th>User</th><th>From</th><th>Confirmed Amount</th><th>TXID</th><th>Intent</th><th>Status</th><th>Confirmed</th></tr></thead><tbody>
        ${$.map(r=>{const st=String(r.status||"").toLowerCase()==="credited";return`<tr>
          <td><b>${a(r.user_name||r.user_email||"Unmatched")}</b><div class="text-[10px] text-muted">${a(r.user_email||"")}${r.user_id?" \xB7 #"+a(String(r.user_id)):""}</div></td>
          <td class="font-mono text-[10px] max-w-[140px] truncate" title="${a(r.from_address||"")}">${a(String(r.from_address||"").slice(0,8))}…${a(String(r.from_address||"").slice(-6))}</td>
          <td class="numeric"><b>${a(r.amount_display||String(r.confirmed_amount_usdt||""))} USDT</b></td>
          <td><a class="font-mono text-[10.5px]" href="${a(r.tronscan_url||"https://tronscan.org/#/transaction/"+String(r.tx_hash||""))}" target="_blank" rel="noopener">${a(String(r.tx_hash||"").slice(0,10))}…${a(String(r.tx_hash||"").slice(-6))} \u2197</a>${r.reason?`<div class="text-[10px] text-muted">${a(r.reason)}</div>`:""}</td>
          <td class="text-[10.5px]">${r.deposit_intent_id?`#${a(String(r.deposit_intent_id))}<div class="text-[10px] text-muted">${a(r.intent_expected_amount!=null?String(r.intent_expected_amount):"")}</div>`:"\u2014"}</td>
          <td><span class="${st?"badge-live":"badge-warn"}">${st?"CREDITED":"UNMATCHED"}</span>${r.seen_at?'<div class="text-[10px] text-muted">seen</div>':(!st?`<div class="mt-1"><button type="button" class="btn btn-ghost btn-sm" data-cd-seen="${a(String(r.id))}">Mark as seen</button></div>`:"")}</td>
          <td class="text-[10.5px] text-muted">${a(P(r.confirmed_at||r.created_at))}</td>
        </tr>`}).join("")||'<tr><td colspan="7" class="py-4 text-center text-[12px] text-muted">No TRC-20 auto-verified deposits yet.</td></tr>'}
        </tbody></table></div>`,t.appendChild(w),w.querySelectorAll("[data-cd-seen]").forEach(v=>v.onclick=async()=>{v.disabled=!0;try{const o=await f("/api/admin/crypto-deposits/mark-seen",{method:"POST",body:JSON.stringify({id:+v.dataset.cdSeen})});c(o.message||"Marked as seen."),EXTRA_ADMIN_TABS.deposits(t)}catch(o){c(o.message||"Could not mark as seen.","err"),v.disabled=!1}}),w.querySelector("[data-cd-seen-all]")&&(w.querySelector("[data-cd-seen-all]").onclick=async()=>{const v=w.querySelector("[data-cd-seen-all]");v.disabled=!0;try{const o=await f("/api/admin/crypto-deposits/mark-seen",{method:"POST",body:JSON.stringify({all:!0})});c(o.message||"Unmatched deposits marked as seen."),EXTRA_ADMIN_TABS.deposits(t)}catch(o){c(o.message||"Could not mark as seen.","err"),v.disabled=!1}})}catch{}t.querySelectorAll("[data-slip]").forEach(v=>v.onclick=()=>{const $=d.find(o=>String(o.id)===String(v.dataset.slip));if(!$||!$.slip)return;const w=document.createElement("div");w.style.cssText="position:fixed;inset:0;z-index:2147483400;background:rgba(15,23,42,.72);display:grid;place-items:center;padding:16px",w.innerHTML=`<div style="background:#fff;border-radius:14px;padding:12px;max-width:min(560px,100%);max-height:88vh;overflow:auto">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:8px">
          <b style="font-size:13px">Payment slip \xB7 ${a($.full_name||$.email||"")} \xB7 #${a(String($.id))}</b>
          <button style="border:0;background:#eef0f4;border-radius:8px;padding:6px 10px;font-size:12px;cursor:pointer" data-slip-close>Close</button>
        </div>
        <img src="${$.slip}" alt="Payment slip" style="width:100%;border-radius:10px;border:1px solid #e6e8ec" />
        <div style="margin-top:8px;font-size:11px;color:#6b7280">${a($.asset)} ${a(String($.amount))} \xB7 ${a($.method||"")} \xB7 ${a($.status)}</div>
      </div>`,document.body.appendChild(w),w.addEventListener("click",o=>{(o.target===w||o.target.hasAttribute("data-slip-close"))&&w.remove()})}),t.querySelectorAll("[data-dep-seen]").forEach(v=>v.onclick=async()=>{v.disabled=!0;try{await f("/api/admin/deposits/mark-seen",{method:"POST",body:JSON.stringify({id:+v.dataset.depSeen})}),c("Deposit marked as seen."),await u(),EXTRA_ADMIN_TABS.deposits(t)}catch(o){c(o.message||"Could not mark as seen.","err"),v.disabled=!1}});const seenAll=t.querySelector("[data-dep-seen-all]");seenAll&&(seenAll.onclick=async()=>{seenAll.disabled=!0;try{const v=await f("/api/admin/deposits/mark-all-seen",{method:"POST",body:"{}"});c(v.message||"All settled deposits marked as seen."),await u(),EXTRA_ADMIN_TABS.deposits(t)}catch(v){c(v.message||"Could not mark all as seen.","err"),seenAll.disabled=!1}});t.querySelectorAll("[data-dep-ok]").forEach(v=>v.onclick=()=>y(v.dataset.depOk,"approve",v)),t.querySelectorAll("[data-dep-no]").forEach(v=>v.onclick=()=>y(v.dataset.depNo,"reject",v)),t.querySelectorAll("[data-dep-credit]").forEach(v=>v.onclick=()=>y(v.dataset.depCredit,"credit",v)),t.querySelectorAll("[data-dep-del]").forEach(v=>v.onclick=()=>g(v.dataset.depDel,v)),t.querySelectorAll("[data-dep-amt]").forEach(v=>v.onclick=()=>n(v.dataset.depAmt,v.dataset.depUsd,v.dataset.depAsset,v)),t.querySelectorAll("[data-dep-recredit]").forEach(v=>v.onclick=()=>l(v.dataset.depRecredit,v.dataset.depUsd,v));async function l(v,$,w){if(confirm(`Re-credit deposit #${v}?

Use this when the deposit shows approved but the investor's balance is still 0. The amount credited is the deposit's stored USD value ($${Number($||0).toFixed(2)}). Do NOT use it twice on the same deposit \u2014 that would credit it twice.`)){w&&(w.disabled=!0,w.textContent="Crediting\u2026");try{const o=await f("/api/admin/deposits/review",{method:"POST",body:JSON.stringify({id:+v,action:"force-credit"})});c(o.message||`Deposit #${v} re-credited.`),u(),EXTRA_ADMIN_TABS.deposits(t)}catch(o){c(o.message||"The re-credit failed.","err"),w&&(w.disabled=!1,w.textContent="Re-credit & verify")}}}async function n(v,$,w,o){const r=prompt(`Deposit #${v} \u2014 enter the USD value stored for this deposit (${w||"USDT"}).`,String($||""));if(r===null)return;const m=Number(String(r).replace(/[$,]/g,""));if(!(m>0))return c("Enter a USD value greater than 0.","err");o&&(o.disabled=!0,o.textContent="Saving\u2026");try{const b=await f("/api/admin/deposits/amount",{method:"POST",body:JSON.stringify({id:+v,usd:m})});c(b.message||`Deposit #${v} amount updated.`),u(),EXTRA_ADMIN_TABS.deposits(t)}catch(b){c(b.message||"The amount could not be saved.","err"),o&&(o.disabled=!1,o.textContent="Fix amount")}}const p=t.querySelector("[data-dep-del-declined]");p&&(p.onclick=async()=>{const v=d.filter($=>["declined","rejected"].includes(String($.status))).length;if(!v)return c("There are no declined deposits to delete.");if(confirm(`Delete ALL ${v} declined deposit${v===1?"":"s"}?

This removes ${v===1?"that record":"those records"} permanently. Approved deposits and deposits awaiting approval are not touched.`)){p.disabled=!0,p.textContent="Deleting\u2026";try{const $=await f("/api/admin/deposits/delete-declined",{method:"POST",body:JSON.stringify({confirm:!0})});c($.message||`${$.deleted||v} declined deposit(s) deleted.`),u(),EXTRA_ADMIN_TABS.deposits(t)}catch($){c($.message||"The declined deposits could not be deleted.","err"),p.disabled=!1,p.textContent=`Delete all declined (${v})`}}});async function g(v,$){const w=d.find(r=>String(r.id)===String(v));if(!w)return;const o=`${F(w.amount,String(w.asset||"").toUpperCase()==="USDT"?2:6)} ${w.asset||"USDT"} \xB7 ${w.status} \xB7 ${w.full_name||w.email||"user #"+w.user_id}`;if(confirm(`Delete this deposit permanently?

${o}

The record leaves the deposits list and the admin panel. An amount already credited to the investor's balance is not reversed.`)){$&&($.disabled=!0,$.textContent="Deleting\u2026");try{const r=await f("/api/admin/deposits/delete",{method:"POST",body:JSON.stringify({id:+v})});c(r.message||"Deposit deleted."),u(),EXTRA_ADMIN_TABS.deposits(t)}catch(r){c(r.message||"That deposit could not be deleted.","err"),$&&($.disabled=!1,$.textContent="Delete")}}}async function y(v,$,w){const o=$==="reject"&&prompt("Reason for rejecting (optional)")||"";w&&(w.disabled=!0,w.textContent=$==="reject"?"Rejecting\u2026":$==="credit"?"Crediting\u2026":"Approving\u2026");try{const r=await f("/api/admin/deposits/review",{method:"POST",body:JSON.stringify({id:+v,action:$,note:o})});c(r.message||"Done."),await u(),EXTRA_ADMIN_TABS.deposits(t)}catch(r){c(r.message||"That action failed \u2014 please try again.","err"),w&&(w.disabled=!1,w.textContent=$==="reject"?"Reject":$==="credit"?"Credit balance":"Approve")}}},withdrawals:async t=>{const{withdrawals:u}=await f("/api/admin/withdrawals"),{verifications:s}=await f("/api/admin/withdrawal-verifications").catch(()=>({verifications:[]})),d=(s||[]).filter(i=>i.status!=="approved"&&i.status!=="rejected");t.innerHTML=`${d.length?`<div class="card p-4 mb-3" style="border:1px solid #f0d9a8;background:#fffdf6">
      <h2 class="display text-[13.5px] font-bold">Withdrawal limit verifications</h2>
      <p class="mt-1 text-[11px] text-muted">These investors are frozen because their request exceeded their tier limit. Confirm the fee payment, then unfreeze.</p>
      <div class="mt-2 space-y-2">${d.map(i=>`<div class="rounded-lg bg-white p-3" style="border:1px solid #eee3c8">
        <div class="flex flex-wrap items-center justify-between gap-2"><div><b class="text-[12px]">${a(i.full_name||i.email)}</b> <span class="text-[10px] text-muted">\xB7 ${a(i.email)}</span></div>${R(i.status)}</div>
        <div class="mt-1 text-[11px] text-muted">Requested ${x(i.amount)} \xB7 limit ${x(i.limit_once,0)} \xB7 fee ${x(i.fee)} \xB7 ${a(i.network||"")} ${a(i.address||"")}</div>
        <div class="mt-2 flex flex-wrap gap-2">
          ${i.slip?`<button class="btn btn-ghost btn-sm" data-vf-view="${i.id}">View slip</button>`:'<span class="text-[10px] text-muted">No slip uploaded yet</span>'}
          <button class="btn btn-green btn-sm" data-vf-ok="${i.id}">Confirm payment &amp; unfreeze</button>
          <button class="btn btn-ghost btn-sm" data-vf-no="${i.id}">Reject</button>
        </div>
      </div>`).join("")}</div></div>`:""}
      <div class="card p-4"><h2 class="display text-[13.5px] font-bold">Withdrawals</h2>
      <p class="mt-1 text-[11px] text-muted">Pending requests are invisible to the user's notification feed until you approve them. You can correct the network and wallet address before approving.</p>
      <div class="table-wrap mt-3"><table class="data"><thead><tr><th>User</th><th>Amount</th><th>Network</th><th>Address</th><th>Submitted</th><th>Status</th><th>Actions</th></tr></thead><tbody>
      ${u.map(i=>`<tr><td><b>${a(i.full_name)}</b><div class="text-[10px] text-muted">${a(i.email)}</div></td>
      <td class="numeric">${x(i.amount)}</td><td>${a(i.network)}</td><td class="max-w-[200px] truncate">${a(i.address)}</td><td class="text-[10.5px] text-muted">${P(i.created_at)}</td><td>${R(i.status)}</td>
      <td>${["pending","processing"].includes(i.status)?`<div class="flex flex-wrap gap-1"><button class="btn btn-ghost btn-sm" data-wd-edit="${i.id}">Edit details</button><button class="btn btn-green btn-sm" data-wd-ok="${i.id}">Approve withdrawal</button><button class="btn btn-ghost btn-sm" data-wd-no="${i.id}">Decline</button></div>`:`<span class="text-[10px] text-muted">${P(i.reviewed_at||i.updated_at||i.created_at)}</span>`}</td></tr>`).join("")}
      </tbody></table></div></div>`,t.querySelectorAll("[data-wd-ok]").forEach(i=>i.onclick=()=>e(i.dataset.wdOk,"approve")),t.querySelectorAll("[data-wd-no]").forEach(i=>i.onclick=()=>e(i.dataset.wdNo,"reject")),t.querySelectorAll("[data-wd-edit]").forEach(i=>i.onclick=async()=>{const l=u.find($=>$.id===+i.dataset.wdEdit),n=prompt("Withdrawal network (TRON or TON)",l.network||"TRON");if(!n)return;const p=prompt("Exchange wallet address",l.address||"");if(!p)return;const g=prompt("Amount shown on the ledger (blank = keep)",String(l.amount)),y=prompt("Note shown on the ledger (blank = keep the automatic one)",l.note&&l.note!=="Awaiting admin review"?l.note:""),v=prompt("Approval date/time shown to the user (YYYY-MM-DD HH:MM, blank = now)","");try{const $=await f("/api/admin/withdrawals/update",{method:"POST",body:JSON.stringify({id:+i.dataset.wdEdit,network:n,address:p,amount:g===""?void 0:g,note:y===""?void 0:y,reviewed_at:v||void 0})});c($.message||"Updated."),EXTRA_ADMIN_TABS.withdrawals(t)}catch($){c($.message,"err")}}),t.querySelectorAll("[data-vf-ok]").forEach(i=>i.onclick=async()=>{if(confirm("Confirm the fee payment and unfreeze this investor?"))try{const l=await f("/api/admin/withdrawal-verifications/review",{method:"POST",body:JSON.stringify({id:+i.dataset.vfOk,action:"approve"})});c(l.message);try{window.__apBadgeRefresh&&await window.__apBadgeRefresh()}catch{}EXTRA_ADMIN_TABS.withdrawals(t)}catch(l){c(l.message,"err")}}),t.querySelectorAll("[data-vf-no]").forEach(i=>i.onclick=async()=>{const l=prompt("Reason for rejecting (optional)")||"";try{const n=await f("/api/admin/withdrawal-verifications/review",{method:"POST",body:JSON.stringify({id:+i.dataset.vfNo,action:"reject",note:l})});c(n.message);try{window.__apBadgeRefresh&&await window.__apBadgeRefresh()}catch{}EXTRA_ADMIN_TABS.withdrawals(t)}catch(n){c(n.message,"err")}}),t.querySelectorAll("[data-vf-view]").forEach(i=>i.onclick=()=>{const l=(s||[]).find(p=>String(p.id)===String(i.dataset.vfView));if(!l||!l.slip)return;const n=window.open("","_blank");n&&n.document.write(`<title>Payment slip</title><img src="${l.slip}" style="max-width:100%">`)});async function e(i,l){const n=l==="reject"&&prompt("Reason for declining (optional)")||"";try{const p=await f("/api/admin/withdrawals/review",{method:"POST",body:JSON.stringify({id:+i,action:l,note:n})});c(p.message);try{window.__apBadgeRefresh&&await window.__apBadgeRefresh()}catch{}EXTRA_ADMIN_TABS.withdrawals(t)}catch(p){c(p.message,"err")}}},cards:async t=>{const{cards:u}=await f("/api/admin/cards");t.innerHTML=`<div class="card p-4"><h2 class="display text-[13.5px] font-bold">Card applications</h2>
      <div class="space-y-2 mt-3">${u.map(s=>`<div class="rounded-lg border border-line p-3">
        <div class="flex flex-wrap items-center justify-between gap-2"><div><b class="text-[12.5px]">${a(s.full_name)}</b> ${H("\xB7 "+s.type+" \xB7 "+s.email)}</div>${R(s.status)}</div>
        <div class="mt-1 text-[10.5px] text-muted">Country: ${a(s.country)} \xB7 Username: ${a(s.username)} \xB7 Applied ${P(s.created_at)}</div>
        ${s.status!=="completed"?`<div class="mt-2 flex flex-wrap gap-1">
          <button class="btn btn-ghost btn-sm" data-card-st="${s.id}" data-to="processing">Processing</button>
          <button class="btn btn-green btn-sm" data-card-st="${s.id}" data-to="completed">Completed</button>
          <button class="btn btn-ghost btn-sm" data-card-st="${s.id}" data-to="rejected">Reject</button></div>`:""}
      </div>`).join("")||'<p class="text-[12px] text-muted">No card applications.</p>'}</div></div>`,t.querySelectorAll("[data-card-st]").forEach(s=>s.onclick=async()=>{try{const d=await f("/api/admin/cards/review",{method:"POST",body:JSON.stringify({id:+s.dataset.cardSt,action:s.dataset.to})});c(d.message),EXTRA_ADMIN_TABS.cards(t)}catch(d){c(d.message,"err")}})},upgrades:async t=>{const{upgrades:u}=await f("/api/admin/upgrades"),s=n=>{const p=/^data:([^;,]+)?(;base64)?,(.*)$/s.exec(String(n||""));if(!p)throw new Error("This slip is not a data URL.");const g=p[1]||"application/octet-stream";if(p[2]){const y=atob(p[3].replace(/\s+/g,"")),v=new Uint8Array(y.length);for(let $=0;$<y.length;$++)v[$]=y.charCodeAt($);return{blob:new Blob([v],{type:g}),mime:g}}return{blob:new Blob([decodeURIComponent(p[3])],{type:g}),mime:g}},d=n=>{let p="",g=!1;try{if(/^data:/i.test(String(n.slip||""))){const{blob:b}=s(n.slip);p=URL.createObjectURL(b),g=!0}else p=String(n.slip||"")}catch(b){c(b.message||"Could not open this slip.","err");return}if(!p)return;const y=(/^data:([^;,]+)/i.exec(String(n.slip||""))||[])[1]||"",v=/pdf/i.test(y)||/\.pdf($|\?)/i.test(p),$=v?"pdf":/png/i.test(y)?"png":/webp/i.test(y)?"webp":"jpg",w=document.createElement("div");w.setAttribute("role","dialog"),w.setAttribute("aria-modal","true"),w.setAttribute("aria-label","Payment slip"),w.style.cssText="position:fixed;inset:0;z-index:120;background:rgba(12,18,28,.72);display:flex;align-items:center;justify-content:center;padding:12px;overflow:auto",w.innerHTML=`<div style="width:min(760px,100%);max-height:92vh;display:flex;flex-direction:column;background:#fff;border-radius:14px;overflow:hidden;box-shadow:0 28px 70px -28px rgba(0,0,0,.6)">
        <div style="display:flex;flex-wrap:wrap;align-items:center;gap:6px;padding:11px 12px;border-bottom:1px solid #e6e8ec">
          <div style="flex:1 1 210px;min-width:0"><b style="font-size:12.5px;display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">Payment slip \xB7 ${a(n.full_name||n.email||"")}</b>
            <span style="font-size:10px;color:#6b7280">Request #${a(String(n.id))} \xB7 ${a(n.to_tier||"")} \xB7 ${x(n.fee)}</span></div>
          <div style="display:flex;flex-wrap:wrap;gap:6px;margin-left:auto">
            <button type="button" class="btn btn-ghost btn-sm" data-slip-open>Open original</button>
            <button type="button" class="btn btn-ghost btn-sm" data-slip-download>Download</button>
            <button type="button" class="btn btn-dark btn-sm" data-slip-close>Close</button>
          </div>
        </div>
        <div data-slip-body style="flex:1;min-height:0;background:#0b1220;display:flex;align-items:center;justify-content:center;padding:10px;overflow:auto"></div>
        <div style="padding:8px 12px;font-size:10px;color:#6b7280;border-top:1px solid #e6e8ec">Shown inside the admin console \u2014 the panel and your session stay where they are.</div>
      </div>`,document.body.appendChild(w);const o=w.querySelector("[data-slip-body]");if(v){const b=document.createElement("iframe");b.src=p,b.title="Payment slip PDF",b.style.cssText="width:100%;height:66vh;border:0;border-radius:8px;background:#fff",o.appendChild(b)}else{const b=document.createElement("img");b.src=p,b.alt="Payment slip",b.style.cssText="max-width:100%;max-height:calc(92vh - 120px);object-fit:contain;border-radius:8px;background:#fff",o.appendChild(b)}const r=()=>{if(g)try{URL.revokeObjectURL(p)}catch{}w.remove(),document.removeEventListener("keydown",m)},m=b=>{b.key==="Escape"&&r()};document.addEventListener("keydown",m),w.addEventListener("click",b=>{if(b.target===w||b.target.closest("[data-slip-close]"))return r();if(b.target.closest("[data-slip-download]")){const T=document.createElement("a");T.href=p,T.download=`payment-slip-${n.id}.${$}`,document.body.appendChild(T),T.click(),T.remove()}b.target.closest("[data-slip-open]")&&(window.open(p,"_blank","noopener")||c("Your browser blocked the new tab \u2014 use Download instead.","err"))})},e=(n,p)=>{const g=n.status==="pending";return`<div class="rounded-lg border border-line p-3" data-up-row="${a(String(n.id))}">
        <div class="flex flex-wrap items-center justify-between gap-2"><div class="min-w-0"><b class="text-[12.5px]">${a(n.full_name||n.username||"User")}</b> ${H("\xB7 "+(n.from_tier||"\u2014")+" \u2192 "+(n.to_tier||"\u2014")+" \xB7 "+x(n.fee))}</div>${R(n.status)}</div>
        <div class="text-[10.5px] text-muted">${a(n.email||"")}${n.method?" \xB7 "+a(n.method):""} \xB7 ${P(n.created_at)}</div>
        ${n.address?`<div class="mt-1 break-all rounded-md bg-page px-2 py-1 text-[10px] text-muted">${a(n.address)}</div>`:""}
        <div class="mt-2 flex flex-wrap items-center gap-2">
          ${n.slip?`<button type="button" class="btn btn-ghost btn-sm" data-up-slip="${a(String(n.id))}">View payment slip</button>`:'<span class="text-[10px] text-muted">No payment slip uploaded</span>'}
          ${g?`<button type="button" class="btn btn-green btn-sm" data-up-ok="${a(String(n.id))}">Approve upgrade</button><button type="button" class="btn btn-ghost btn-sm" data-up-no="${a(String(n.id))}">Decline</button>`:""}
        </div>
        ${g?`<div class="mt-2 hidden" data-up-reason-box><label class="field-label">Reason for declining (optional, shown to the user)</label><div class="flex flex-wrap gap-1"><input class="field" style="flex:1;min-width:180px" maxlength="300" data-up-reason placeholder="e.g. the amount did not match the requested plan" /><button type="button" class="btn btn-ghost btn-sm" data-up-reject-confirm="${a(String(n.id))}">Confirm decline</button><button type="button" class="btn btn-ghost btn-sm" data-up-reject-cancel>Cancel</button></div></div>`:""}
        <div class="mt-1.5 text-[10.5px] ${p&&p.ok===!1?"text-red-600":"text-green"}" data-up-msg>${p?a(p.text):""}</div>
      </div>`};t.innerHTML=`<div class="card p-4"><h2 class="display text-[13.5px] font-bold">Account upgrades</h2>
      <p class="mt-0.5 text-[10.5px] text-muted">Review the payment slip and act here \u2014 no page reload, no sign-out.</p>
      <div class="space-y-2 mt-3" data-up-list>${u.map(n=>e(n)).join("")||'<p class="text-[12px] text-muted">No upgrade requests.</p>'}</div></div>`;const i=(n,p,g=!0)=>{const y=n&&n.querySelector("[data-up-msg]");y&&(y.textContent=p,y.className=`mt-1.5 text-[10.5px] ${g?"text-green":"text-red-600"}`)},l=async(n,p,g,y)=>{const v=y.closest("[data-up-row]");if(!v||v.dataset.busy==="1")return;v.dataset.busy="1";const $=[...v.querySelectorAll("button, input")];$.forEach(o=>o.disabled=!0);const w=y.textContent;y.textContent=p==="approve"?"Approving\u2026":"Declining\u2026",i(v,p==="approve"?"Approving this upgrade\u2026":"Declining this request\u2026");try{const o=await f("/api/admin/upgrades/review",{method:"POST",body:JSON.stringify({id:+n,action:p,note:g||void 0})});let r=null;try{r=((await f("/api/admin/upgrades")).upgrades||[]).find(j=>String(j.id)===String(n))}catch{}if(!r){const T=u.find(j=>String(j.id)===String(n))||{id:+n};r={...T,status:p==="approve"?"approved":"rejected",note:g||T.note}}const m=document.createElement("div");m.innerHTML=e(r);const b=m.firstElementChild;v.replaceWith(b),i(b,o.message||(p==="approve"?"Upgrade approved.":"Request declined."),!0),c(o.message||"Upgrade request updated.");try{window.__apBadgeRefresh&&await window.__apBadgeRefresh()}catch{}}catch(o){$.forEach(r=>{r.isConnected&&(r.disabled=!1)}),y.isConnected&&(y.textContent=w),v.dataset.busy="",i(v,o.message||"Could not update this request. Please try again.",!1)}};t.addEventListener("click",n=>{const p=n.target.closest("[data-up-slip]");if(p){const w=u.find(o=>String(o.id)===String(p.dataset.upSlip));w&&d(w);return}const g=n.target.closest("[data-up-ok]");if(g)return l(g.dataset.upOk,"approve","",g);const y=n.target.closest("[data-up-no]");if(y){const w=y.closest("[data-up-row]"),o=w&&w.querySelector("[data-up-reason-box]");if(o){o.classList.remove("hidden");const r=o.querySelector("[data-up-reason]");r&&r.focus()}return}const v=n.target.closest("[data-up-reject-cancel]");if(v){const w=v.closest("[data-up-row]"),o=w&&w.querySelector("[data-up-reason-box]");o&&o.classList.add("hidden");return}const $=n.target.closest("[data-up-reject-confirm]");if($){const w=$.closest("[data-up-row]"),o=w&&w.querySelector("[data-up-reason]");return l($.dataset.upRejectConfirm,"reject",o?o.value.trim():"",$)}})},loans:async t=>{const{loans:u}=await f("/api/admin/loans");t.innerHTML=`<div class="card p-4"><h2 class="display text-[13.5px] font-bold">Loan applications</h2>
      <div class="space-y-2 mt-3">${u.map(d=>`<div class="rounded-lg border border-line p-3">
        <div class="flex flex-wrap items-center justify-between gap-2"><div><b class="text-[12.5px]">${a(d.full_name)}</b> ${H("\xB7 "+x(d.amount)+" \xB7 eligibility "+x(d.eligibility))}</div>${R(d.status)}</div>
        <div class="text-[10.5px] text-muted">${a(d.email)} \xB7 ${a(d.purpose||"No purpose")} \xB7 ${P(d.created_at)}</div>
        ${d.status!=="approved"?`<div class="mt-2 flex flex-wrap gap-1"><button class="btn btn-ghost btn-sm" data-loan-req="${d.id}">Requirements</button><button class="btn btn-green btn-sm" data-loan-ok="${d.id}">Grant loan</button><button class="btn btn-ghost btn-sm" data-loan-no="${d.id}">Decline</button></div>`:""}
      </div>`).join("")||'<p class="text-[12px] text-muted">No loan applications.</p>'}</div></div>`,t.querySelectorAll("[data-loan-ok]").forEach(d=>d.onclick=()=>s(d.dataset.loanOk,"approve")),t.querySelectorAll("[data-loan-no]").forEach(d=>d.onclick=()=>s(d.dataset.loanNo,"reject")),t.querySelectorAll("[data-loan-req]").forEach(d=>d.onclick=()=>s(d.dataset.loanReq,"requirements"));async function s(d,e){const i=e==="requirements"?prompt("Requirements to send the user")||"":e==="reject"&&prompt("Reason (optional)")||"";try{const l=await f("/api/admin/loans/review",{method:"POST",body:JSON.stringify({id:+d,action:e,note:i})});c(l.message);try{window.__apBadgeRefresh&&await window.__apBadgeRefresh()}catch{}EXTRA_ADMIN_TABS.loans(t)}catch(l){c(l.message,"err")}}},reversals:async t=>{const{requests:u}=await f("/api/admin/reversals"),s={awaiting_payment:["badge-warn","Awaiting payment"],pending:["badge-on","Payment review"],approved:["badge-live","Approved"],processing:["badge-on","Agent connected"],completed:["badge-live","Completed"],declined:["badge-warn","Declined"],rejected:["badge-warn","Declined"]};t.innerHTML=`<div class="card p-4"><h2 class="display text-[13.5px] font-bold">Asset reversal disputes</h2>
      <p class="mt-1 text-[10.5px] text-muted">Approve the fee payment and attach the coin reversal agent link, mark the user connected when they join the agent, then complete it to return the amount to their WAB balance.</p>
      <div class="space-y-2 mt-3">${u.map(e=>{const[i,l]=s[e.status]||["badge-on",e.status];return`<div class="rounded-lg border border-line p-3">
          <div class="flex flex-wrap items-center justify-between gap-2"><div><b class="text-[12.5px]">${a(e.full_name)}</b> ${H("\xB7 "+x(e.amount)+" \xB7 fee "+x(e.fee))}</div><span class="${i}">${a(l)}</span></div>
          <div class="text-[10.5px] text-muted">${a(e.email)} \xB7 ${P(e.created_at)}${e.method?" \xB7 "+a(e.method):""}${e.withdrawal_id?" \xB7 withdrawal #"+e.withdrawal_id:""}</div>
          ${e.connect_url?`<div class="truncate text-[10px] text-blue">link: ${a(e.connect_url)}</div>`:""}
          ${e.slip?`<a class="text-[10px] text-blue underline" href="${e.slip}" target="_blank" rel="noopener">view payment slip</a>`:'<div class="text-[10px] text-muted">No payment slip yet</div>'}
          <div class="mt-2 flex flex-wrap gap-1">
            ${e.status==="pending"?`<button class="btn btn-green btn-sm" data-rv-ok="${e.id}">Approve payment + set agent link</button>`:""}
            ${e.status==="approved"?`<button class="btn btn-dark btn-sm" data-rv-conn="${e.id}">Mark user as connected with agent</button>`:""}
            ${e.status==="processing"?`<button class="btn btn-green btn-sm" data-rv-done="${e.id}">Mark reversal completed</button>`:""}
            ${["pending","approved","processing"].includes(e.status)?`<button class="btn btn-ghost btn-sm" data-rv-decline="${e.id}">Decline</button>`:""}
          </div>
        </div>`}).join("")||'<p class="text-[12px] text-muted">No reversal requests.</p>'}</div></div>`;const d=async(e,i)=>{let l="";if(i==="approve"&&(l=prompt("Coin reversal agent chat link (https://\u2026)")||"",!/^https?:\/\//i.test(l)))return c("Enter a full https link for the agent chat.","err");if(!(i==="decline"&&!confirm("Decline this reversal dispute? The user will see the decline notice with live chat and try again.")))try{const n=await f("/api/admin/reversals/review",{method:"POST",body:JSON.stringify({id:+e,action:i,link:l})});c(n.message),EXTRA_ADMIN_TABS.reversals(t)}catch(n){c(n.message,"err")}};t.querySelectorAll("[data-rv-ok]").forEach(e=>e.onclick=()=>d(e.dataset.rvOk,"approve")),t.querySelectorAll("[data-rv-conn]").forEach(e=>e.onclick=()=>d(e.dataset.rvConn,"connected")),t.querySelectorAll("[data-rv-done]").forEach(e=>e.onclick=()=>d(e.dataset.rvDone,"complete")),t.querySelectorAll("[data-rv-decline]").forEach(e=>e.onclick=()=>d(e.dataset.rvDecline,"decline"))},suggestions:async t=>{const{suggestions:u}=await f("/api/admin/suggestions");t.innerHTML=`<div class="card p-4"><h2 class="display text-[13.5px] font-bold">User suggestions <span class="badge-warn">private</span></h2>
      <div class="space-y-2 mt-3">${u.map(d=>`<div class="rounded-lg border border-line p-3">
        <div class="flex flex-wrap items-center justify-between gap-2"><div><b class="text-[12.5px]">${a(d.full_name)}</b> ${H("\xB7 "+d.email+" \xB7 "+P(d.created_at))}</div>${R(d.status)}</div>
        <p class="mt-1 text-[11.5px]">${a(d.body)}</p>
        ${d.status==="new"?`<div class="mt-2 flex gap-1"><button class="btn btn-green btn-sm" data-sug-ok="${d.id}">Great suggestion + reward</button><button class="btn btn-ghost btn-sm" data-sug-no="${d.id}">Close</button></div>`:""}
      </div>`).join("")||'<p class="text-[12px] text-muted">No suggestions yet.</p>'}</div></div>`,t.querySelectorAll("[data-sug-ok]").forEach(d=>d.onclick=()=>s(d.dataset.sugOk,"useful")),t.querySelectorAll("[data-sug-no]").forEach(d=>d.onclick=()=>s(d.dataset.sugNo,"reject"));async function s(d,e){try{const i=await f("/api/admin/suggestions/review",{method:"POST",body:JSON.stringify({id:+d,action:e})});c(i.message),EXTRA_ADMIN_TABS.suggestions(t)}catch(i){c(i.message,"err")}}},programs:async t=>{const u=await f("/api/admin/programs");t.innerHTML=`<div class="card p-4"><div class="flex items-center justify-between"><h2 class="display text-[13.5px] font-bold">Affiliate programs</h2><button class="btn btn-dark btn-sm" data-new-prog>New program</button></div>
      <div class="space-y-2 mt-3">${u.programs.map(e=>`<div class="rounded-lg border border-line p-3">
        <div class="flex items-center justify-between gap-2"><b class="text-[12.5px]">${a(e.name)}</b><span class="badge-on">${x(e.reward)}</span></div>
        <p class="text-[10.5px] text-muted">${a(e.description)}</p>
        <div class="mt-2 flex gap-1"><button class="btn btn-ghost btn-sm" data-edit-prog="${e.id}">Edit</button><button class="btn btn-ghost btn-sm" data-del-prog="${e.id}">Delete</button></div>
      </div>`).join("")}</div>
      <h3 class="display mt-4 text-[12.5px] font-bold">Submissions</h3>
      <div class="space-y-2 mt-2">${u.enrollments.map(e=>`<div class="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-line p-2.5 text-[11.5px]">
        <div><b>${a(e.full_name)}</b> \xB7 ${a(e.name)} ${H("\xB7 "+e.email)}${e.proof?`<div class="text-[10px] text-muted">${a(e.proof)}</div>`:""}</div>
        <div class="flex items-center gap-2">${R(e.status)}${e.status!=="rewarded"?`<button class="btn btn-green btn-sm" data-enr-ok="${e.id}">Pay reward</button>`:""}</div>
      </div>`).join("")||'<p class="text-[12px] text-muted">No submissions.</p>'}</div>
      <div data-prog-form></div></div>`;const s=t.querySelector("[data-prog-form]"),d=(e={})=>{s.innerHTML=`<div class="mt-3 rounded-lg bg-page p-3">
        <input type="hidden" data-p-id value="${e.id||""}" />
        <div class="grid gap-2 sm:grid-cols-2"><input class="field" data-p-name placeholder="Name" value="${a(e.name||"")}" /><input class="field" data-p-reward type="number" placeholder="Reward USD" value="${e.reward||""}" /></div>
        <textarea class="field mt-2" data-p-desc placeholder="Description">${a(e.description||"")}</textarea>
        <textarea class="field mt-2" data-p-tasks placeholder="Tasks">${a(e.tasks||"")}</textarea>
        <button class="btn btn-dark btn-sm mt-2" data-save-prog>Save program</button></div>`,s.querySelector("[data-save-prog]").onclick=async()=>{try{await f("/api/admin/programs",{method:"POST",body:JSON.stringify({id:+s.querySelector("[data-p-id]").value||null,name:s.querySelector("[data-p-name]").value,reward:s.querySelector("[data-p-reward]").value,description:s.querySelector("[data-p-desc]").value,tasks:s.querySelector("[data-p-tasks]").value})}),c("Saved."),EXTRA_ADMIN_TABS.programs(t)}catch(i){c(i.message,"err")}}};t.querySelector("[data-new-prog]").onclick=()=>d(),t.querySelectorAll("[data-edit-prog]").forEach(e=>e.onclick=()=>d(u.programs.find(i=>i.id===+e.dataset.editProg))),t.querySelectorAll("[data-del-prog]").forEach(e=>e.onclick=async()=>{try{await f("/api/admin/programs/delete",{method:"POST",body:JSON.stringify({id:+e.dataset.delProg})}),EXTRA_ADMIN_TABS.programs(t)}catch(i){c(i.message,"err")}}),t.querySelectorAll("[data-enr-ok]").forEach(e=>e.onclick=async()=>{try{const i=await f("/api/admin/programs/review",{method:"POST",body:JSON.stringify({id:+e.dataset.enrOk,action:"reward"})});c(i.message),EXTRA_ADMIN_TABS.programs(t)}catch(i){c(i.message,"err")}})},plans:async t=>{const{plans:u}=await f("/api/admin/plans");t.innerHTML=`<div class="card p-4"><div class="flex items-center justify-between"><h2 class="display text-[13.5px] font-bold">Investment plans</h2><button class="btn btn-dark btn-sm" data-new-plan>New plan</button></div>
      <div class="table-wrap mt-3"><table class="data"><thead><tr><th>Plan</th><th>Rate / day</th><th>Days</th><th>Min</th><th>Max</th><th>Active</th><th></th></tr></thead><tbody>
      ${u.map(e=>`<tr><td><b>${a(e.name)}</b><div class="text-[10px] text-muted">${a(e.slug)} \xB7 ${a(e.risk)}</div></td><td>${e.daily_rate}%</td><td>${e.duration_days}</td><td>${x(e.min_deposit)}</td><td>${e.max_deposit?x(e.max_deposit):"\u2014"}</td><td>${e.active?"yes":"no"}</td><td><button class="btn btn-ghost btn-sm" data-edit-plan="${e.id}">Edit</button></td></tr>`).join("")}
      </tbody></table></div><div data-plan-form></div></div>`;const s=t.querySelector("[data-plan-form]"),d=(e={})=>{s.innerHTML=`<div class="mt-3 rounded-lg bg-page p-3">
        <input type="hidden" data-pl-id value="${e.id||""}" />
        <div class="grid gap-2 sm:grid-cols-2">
          <div><label class="field-label">Name</label><input class="field" data-pl-name value="${a(e.name||"")}" /></div>
          <div><label class="field-label">Risk</label><input class="field" data-pl-risk value="${a(e.risk||"Medium")}" /></div>
          <div><label class="field-label">Daily rate %</label><input class="field" type="number" step="0.01" data-pl-rate value="${e.daily_rate||""}" /></div>
          <div><label class="field-label">Duration (days)</label><input class="field" type="number" data-pl-days value="${e.duration_days||""}" /></div>
          <div><label class="field-label">Minimum deposit</label><input class="field" type="number" data-pl-min value="${e.min_deposit||""}" /></div>
          <div><label class="field-label">Maximum deposit (blank = none)</label><input class="field" type="number" data-pl-max value="${e.max_deposit||""}" /></div>
        </div>
        <button class="btn btn-dark btn-sm mt-2" data-save-plan>Save plan</button></div>`,s.querySelector("[data-save-plan]").onclick=async()=>{try{const i=await f("/api/admin/plans",{method:"POST",body:JSON.stringify({id:+s.querySelector("[data-pl-id]").value||null,name:s.querySelector("[data-pl-name]").value,risk:s.querySelector("[data-pl-risk]").value,daily_rate:s.querySelector("[data-pl-rate]").value,duration_days:s.querySelector("[data-pl-days]").value,min_deposit:s.querySelector("[data-pl-min]").value,max_deposit:s.querySelector("[data-pl-max]").value})});c(i.message||"Saved."),EXTRA_ADMIN_TABS.plans(t)}catch(i){c(i.message,"err")}}};t.querySelector("[data-new-plan]").onclick=()=>d(),t.querySelectorAll("[data-edit-plan]").forEach(e=>e.onclick=()=>d(u.find(i=>i.id===+e.dataset.editPlan)))},stocks:async t=>{const u=await f("/api/admin/stocks"),s=u.stocks||[],d=u.totals||{},e=u.sources||[{id:"finnhub",label:"Finnhub"},{id:"binance",label:"Binance"},{id:"bybit",label:"Bybit"},{id:"manual",label:"Manual"}];t.innerHTML=`<div class="card p-4">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div><h2 class="display text-[13.5px] font-bold">Stock plans &amp; live prices</h2>
          <p class="text-[11px] text-muted">Equities are quoted from Finnhub; crypto and exchange rows from Binance and Bybit spot markets. The payout formula uses the live price against each holder's entry price.</p></div>
        <div class="flex flex-wrap gap-1.5">
          <button class="btn btn-ghost btn-sm" data-refresh-prices>Refresh live prices</button>
          <button class="btn btn-dark btn-sm" data-new-stock>New stock</button>
        </div>
      </div>
      <div class="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
        <div class="rounded-lg bg-page px-3 py-2"><div class="label-xs">Stocks</div><div class="display text-[15px] font-bold">${s.length}</div></div>
        <div class="rounded-lg bg-page px-3 py-2"><div class="label-xs">Live holdings</div><div class="display text-[15px] font-bold">${F(d.active_count||0,0)}</div></div>
        <div class="rounded-lg bg-page px-3 py-2"><div class="label-xs">Stock capital</div><div class="display text-[15px] font-bold">${x(d.active_amount||0)}</div></div>
        <div class="rounded-lg bg-page px-3 py-2"><div class="label-xs">Open plans</div><div class="display text-[15px] font-bold">${s.filter(n=>n.active).length}</div></div>
      </div>
      <div class="table-wrap mt-3"><table class="data"><thead><tr><th>Stock</th><th>Live price</th><th>Feed</th><th>Min / Max</th><th>Duration</th><th>Fee / Plan %</th><th>Holdings</th><th>Active</th><th></th></tr></thead><tbody>
      ${s.map(n=>`<tr>
        <td><div class="flex items-center gap-2">${n.logo?`<img src="${a(n.logo)}" alt="" style="width:28px;height:28px;border-radius:8px;object-fit:cover;background:#f2f4f8" />`:""}<div><b>${a(n.name)}</b><div class="text-[10px] text-muted">${a(n.symbol)}</div></div></div></td>
        <td class="numeric">${x(n.price)}${Number(n.price_change)?`<div class="text-[10px] ${Number(n.price_change)>=0?"text-green":"text-red-600"}">${Number(n.price_change)>=0?"+":""}${Number(n.price_change).toFixed(2)}%</div>`:""}</td>
        <td><div class="text-[11px] font-semibold">${a(n.source_label||n.price_source||"Manual")}</div><div class="text-[10px] text-muted">${n.price_symbol?a(n.price_symbol):"\u2014"}</div><div class="text-[9px] text-muted">${n.price_updated_at?P(n.price_updated_at):"never"}</div></td>
        <td class="numeric">${x(n.min_amount)}${n.max_amount?" / "+x(n.max_amount):" / \u2014"}</td>
        <td>${n.duration_days}d</td>
        <td class="numeric">${Number(n.fee_percent)||0}% / ${Number(n.plan_percentage)||100}%</td>
        <td>${n.active_holdings}/${n.holdings}</td>
        <td>${n.active?'<span class="badge-live">on</span>':'<span class="badge-warn">off</span>'}</td>
        <td class="whitespace-nowrap"><button class="btn btn-ghost btn-sm" data-edit-stock="${n.id}">Edit</button> <button class="btn btn-ghost btn-sm" data-del-stock="${n.id}">Delete</button></td>
      </tr>`).join("")||'<tr><td colspan="9" class="text-[12px] text-muted">No stocks yet.</td></tr>'}
      </tbody></table></div>
      <div data-stock-form></div>
    </div>`;const i=t.querySelector("[data-stock-form]"),l=(n={})=>{i.innerHTML=`<div class="mt-3 rounded-lg bg-page p-3">
        <div class="flex items-center justify-between"><b class="text-[12.5px]">${n.id?"Edit":"New"} stock plan</b><button class="btn btn-ghost btn-sm" data-close-stock>Close</button></div>
        <input type="hidden" data-s-id value="${n.id||""}" />
        <div class="mt-2 grid gap-2 sm:grid-cols-2">
          <div><label class="field-label">Ticker symbol</label><input class="field" data-s-symbol value="${a(n.symbol||"")}" placeholder="AAPL" maxlength="12" /></div>
          <div><label class="field-label">Stock name</label><input class="field" data-s-name value="${a(n.name||"")}" placeholder="Apple Inc." maxlength="120" /></div>
          <div><label class="field-label">Share price (USD)</label><input class="field numeric" type="number" step="0.01" data-s-price value="${n.price??""}" /></div>
          <div><label class="field-label">Duration (days)</label><input class="field" type="number" min="1" data-s-days value="${n.duration_days??30}" /></div>
          <div><label class="field-label">Minimum amount (USD)</label><input class="field numeric" type="number" data-s-min value="${n.min_amount??100}" /></div>
          <div><label class="field-label">Maximum amount (blank = none)</label><input class="field numeric" type="number" data-s-max value="${n.max_amount??""}" /></div>
          <div><label class="field-label">Price feed</label><select class="field" data-s-source>
            ${e.map(g=>`<option value="${g.id}" ${String(n.price_source||"manual")===g.id?"selected":""}>${a(g.label)}</option>`).join("")}
          </select></div>
          <div><label class="field-label">Feed symbol (AAPL, BTCUSDT\u2026)</label><input class="field" data-s-feed value="${a(n.price_symbol||"")}" placeholder="AAPL" maxlength="24" /></div>
          <div><label class="field-label">Assetpulse fee % (on the gain)</label><input class="field" type="number" step="0.1" data-s-fee value="${n.fee_percent??10}" /></div>
          <div><label class="field-label">Stock plan % (share of net gain)</label><input class="field" type="number" step="0.1" data-s-plan value="${n.plan_percentage??100}" /></div>
          <div><label class="field-label">Visible to investors</label><select class="field" data-s-active><option value="1" ${n.active===0?"":"selected"}>Yes \u2014 shown on the stock plan</option><option value="0" ${n.active===0?"selected":""}>No \u2014 hidden</option></select></div>
        </div>
        <div class="mt-2 flex items-center gap-3">
          <img data-s-logo-prev src="${a(n.logo||"")}" alt="" style="width:48px;height:48px;border-radius:12px;object-fit:cover;background:#fff;border:1px solid #e6e8ec" onerror="this.style.visibility='hidden'" />
          <label class="btn btn-ghost btn-sm cursor-pointer"><input type="file" accept="image/*" class="hidden" data-s-logo />Upload logo</label>
          <span class="text-[10px] text-muted">Square PNG/JPG works best. Left unchanged if you do not pick a file.</span>
        </div>
        <p class="mt-2 text-[10px] text-muted">Formula: shares = amount \xF7 entry price \xB7 gross gain = shares \xD7 (live \u2212 entry) \xB7 fee = gain \xD7 fee % \xB7 your profit = (gain \u2212 fee) \xD7 plan % \xB7 payout = principal + profit.</p>
        <button class="btn btn-dark btn-sm mt-3" data-save-stock>Save stock plan</button>
      </div>`;let p=n.logo||"";i.querySelector("[data-close-stock]").onclick=()=>i.innerHTML="",i.querySelector("[data-s-logo]").onchange=async g=>{const y=g.target.files?.[0];if(y)try{p=await readImage(y,200,.9);const v=i.querySelector("[data-s-logo-prev]");v.src=p,v.style.visibility="visible"}catch{c("Could not read that image.","err")}},i.querySelector("[data-s-save-stock]").onclick=async()=>{const g=y=>i.querySelector(y).value;try{const y=await f("/api/admin/stocks",{method:"POST",body:JSON.stringify({id:+g("[data-s-id]")||null,symbol:g("[data-s-symbol]"),name:g("[data-s-name]"),price:g("[data-s-price]"),min_amount:g("[data-s-min]"),max_amount:g("[data-s-max]"),duration_days:g("[data-s-days]"),price_source:g("[data-s-source]"),price_symbol:g("[data-s-feed]"),fee_percent:g("[data-s-fee]"),plan_percentage:g("[data-s-plan]"),active:+g("[data-s-active]"),logo:p})});c(y.message||"Saved."),EXTRA_ADMIN_TABS.stocks(t)}catch(y){c(y.message,"err")}}};t.querySelector("[data-new-stock]").onclick=()=>l(),t.querySelector("[data-refresh-prices]").onclick=async n=>{const p=n.currentTarget;p.disabled=!0,p.textContent="Refreshing\u2026";try{const g=await f("/api/admin/stocks/prices",{method:"POST",body:"{}"});c(g.message||"Prices refreshed."),EXTRA_ADMIN_TABS.stocks(t)}catch(g){c(g.message,"err"),p.disabled=!1,p.textContent="Refresh live prices"}},t.querySelectorAll("[data-edit-stock]").forEach(n=>n.onclick=()=>l(s.find(p=>p.id===+n.dataset.editStock))),t.querySelectorAll("[data-del-stock]").forEach(n=>n.onclick=async()=>{if(confirm("Delete this stock plan? Stocks with live holdings are hidden instead of deleted."))try{const p=await f("/api/admin/stocks/delete",{method:"POST",body:JSON.stringify({id:+n.dataset.delStock})});c(p.message||"Deleted."),EXTRA_ADMIN_TABS.stocks(t)}catch(p){c(p.message,"err")}})},wheel:async t=>{const u=await f("/api/admin/wheel");t.innerHTML=`<div class="card p-4">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div><h2 class="display text-[13.5px] font-bold">Jackpot lucky wheel</h2><p class="text-[11px] text-muted">Only Premium, Supreme and Unlimited tiers can spin. Leave the amount empty for a \u201Cno prize\u201D slot.</p></div>
        <button class="btn btn-ghost btn-sm" data-toggle-wheel>${u.enabled?"Pause wheel":"Activate wheel"}</button>
      </div>
      <div class="mt-3 space-y-2">
        ${u.slots.map((s,d)=>`<div class="flex flex-wrap items-center gap-2 rounded-lg border border-line p-2.5">
          <span class="grid h-7 w-7 place-items-center rounded-full text-[11px] font-bold text-white" style="background:${s.color||W[d%W.length]}">${d+1}</span>
          <input class="field max-w-[130px] text-[11.5px]" data-slot-label="${s.id}" value="${a(s.label)}" placeholder="Label" />
          <input class="field max-w-[110px] text-[11.5px]" data-slot-amount="${s.id}" type="number" step="0.01" value="${s.amount??""}" placeholder="No prize" />
          <input class="field max-w-[90px] text-[11.5px]" data-slot-weight="${s.id}" type="number" step="0.1" value="${s.weight}" placeholder="Weight" />
          <label class="flex items-center gap-1 text-[10.5px] text-muted"><input type="checkbox" data-slot-active="${s.id}" ${s.active?"checked":""} /> active</label>
          <button class="btn btn-ghost btn-sm" data-slot-save="${s.id}">Save</button>
          <button class="btn btn-ghost btn-sm" data-slot-del="${s.id}">Delete</button>
        </div>`).join("")||'<p class="text-[12px] text-muted">No slots yet.</p>'}
      </div>
      <div class="mt-3 grid gap-2 rounded-lg bg-page p-3 sm:grid-cols-4">
        <input class="field text-[11.5px]" data-new-label placeholder="New slot label" />
        <input class="field text-[11.5px]" data-new-amount type="number" step="0.01" placeholder="Prize $ (blank = no prize)" />
        <input class="field text-[11.5px]" data-new-weight type="number" step="0.1" value="1" placeholder="Weight" />
        <button class="btn btn-dark btn-sm" data-add-slot>Add slot</button>
      </div>
      <h3 class="display mt-4 text-[12.5px] font-bold">Recent spins</h3>
      <div class="table-wrap mt-2"><table class="data"><thead><tr><th>User</th><th>Prize</th><th>Duration</th><th>Status</th><th>When</th></tr></thead><tbody>
        ${(u.spins||[]).map(s=>`<tr><td>${a(s.full_name||s.username)}<div class="text-[10px] text-muted">${a(s.email)}</div></td>
        <td class="numeric">${s.amount?x(s.amount):"No prize"}</td><td>${s.duration}s</td><td>${R(s.status)}</td><td>${P(s.created_at)}</td></tr>`).join("")||'<tr><td colspan="5" class="py-3 text-center text-[12px] text-muted">No spins yet.</td></tr>'}
      </tbody></table></div>
    </div>`,t.querySelector("[data-toggle-wheel]").onclick=async()=>{try{await f("/api/admin/wheel",{method:"POST",body:JSON.stringify({enabled:!u.enabled})}),EXTRA_ADMIN_TABS.wheel(t)}catch(s){c(s.message,"err")}},t.querySelectorAll("[data-slot-save]").forEach(s=>s.onclick=async()=>{const d=s.dataset.slotSave;try{await f("/api/admin/wheel",{method:"POST",body:JSON.stringify({id:+d,label:t.querySelector(`[data-slot-label="${d}"]`).value,amount:t.querySelector(`[data-slot-amount="${d}"]`).value,weight:t.querySelector(`[data-slot-weight="${d}"]`).value,active:t.querySelector(`[data-slot-active="${d}"]`).checked})}),c("Slot saved."),EXTRA_ADMIN_TABS.wheel(t)}catch(e){c(e.message,"err")}}),t.querySelectorAll("[data-slot-del]").forEach(s=>s.onclick=async()=>{if(confirm("Remove this slot from the wheel?"))try{await f("/api/admin/wheel/delete",{method:"POST",body:JSON.stringify({id:+s.dataset.slotDel})}),EXTRA_ADMIN_TABS.wheel(t)}catch(d){c(d.message,"err")}}),t.querySelector("[data-add-slot]").onclick=async()=>{try{await f("/api/admin/wheel",{method:"POST",body:JSON.stringify({label:t.querySelector("[data-new-label]").value,amount:t.querySelector("[data-new-amount]").value,weight:t.querySelector("[data-new-weight]").value||1})}),c("Slot added."),EXTRA_ADMIN_TABS.wheel(t)}catch(s){c(s.message,"err")}}},notices:async t=>{const[u,s]=await Promise.all([f("/api/admin/notices/options"),f("/api/admin/users")]);t.innerHTML=`<div class="card p-4">
      <h2 class="display text-[13.5px] font-bold">Email &amp; notice centre</h2>
      <p class="mt-1 text-[11px] text-muted">Sends an in-app notification and the matching Brevo email.</p>
      <div class="mt-3 grid gap-2 sm:grid-cols-2">
        <div><label class="field-label">Template</label><select class="field" data-notice-template>${u.templates.map(e=>`<option value="${e.id}">${a(e.title)}</option>`).join("")}</select></div>
        <div><label class="field-label">Audience</label><select class="field" data-notice-audience><option value="one">One user</option><option value="all">All active users</option><option value="dormant">Dormant users (30+ days)</option></select></div>
        <div data-user-pick><label class="field-label">User</label><select class="field" data-notice-user>${(s.users||[]).map(e=>`<option value="${e.id}">${a(e.full_name)} \xB7 ${a(e.email)}</option>`).join("")}</select></div>
        <div><label class="field-label">Note / details (optional)</label><input class="field" data-notice-note placeholder="e.g. maintenance 02:00\u201303:00 UTC" /></div>
      </div>
      <button class="btn btn-dark mt-3" data-send-notice>Send notice</button>
      <p class="mt-2 text-[10px] text-muted">Broadcasts are limited to 500 recipients per send and take a few seconds.</p>
    </div>`;const d=t.querySelector("[data-notice-audience]");d.onchange=()=>{t.querySelector("[data-user-pick]").style.display=d.value==="one"?"":"none"},t.querySelector("[data-send-notice]").onclick=async e=>{e.currentTarget.disabled=!0;try{const i=await f("/api/admin/notices",{method:"POST",body:JSON.stringify({template:t.querySelector("[data-notice-template]").value,audience:d.value,userId:+t.querySelector("[data-notice-user]")?.value||void 0,note:t.querySelector("[data-notice-note]").value})});c(i.message||"Notice sent.")}catch(i){c(i.message,"err")}finally{e.currentTarget.disabled=!1}}},site:async t=>{const u=await f("/api/admin/site-version").catch(()=>({})),s=()=>fetch("/version.json?t="+Date.now(),{cache:"no-store",headers:{"cache-control":"no-cache",pragma:"no-cache"}}).then(_=>_.ok?_.json():null).catch(()=>null),d=await s();let e={v:d||{},d:u||{},checkedAt:Date.now(),ok:!!d};const i=_=>String(_.repo_url||"").replace(/\.git$/,""),l=_=>_.git_commit?`${i(_)}/commit/${_.git_commit}`:"",n=(_,C)=>{const h=_.published_at||C.publishedAt;return h?P(h):"\u2014"};t.innerHTML=`<div class="card p-4" data-site-card>
      <div class="flex flex-wrap items-start justify-between gap-2">
        <div class="min-w-0 flex-1">
          <h2 class="display text-[13.5px] font-bold">Site version &amp; release</h2>
          <p class="mt-1 text-[11px] text-muted">This panel updates automatically from <code>/version.json</code>, which every published build rewrites with its commit and deployment details.</p>
        </div>
        <span class="hidden shrink-0 rounded-full border border-line px-2 py-0.5 text-[9.5px] font-semibold text-green" data-site-live>\u25CF Live</span>
      </div>
      <div class="mt-3 grid gap-2 sm:grid-cols-2">
        <div class="rounded-lg bg-page p-3"><div class="label-xs">Latest published version</div><div class="display text-[16px] font-bold" data-f="version">\u2014</div></div>
        <div class="rounded-lg bg-page p-3"><div class="label-xs">Published on</div><div class="text-[12px] font-semibold" data-f="published">\u2014</div></div>
        <div class="rounded-lg bg-page p-3"><div class="label-xs">GitHub repository</div><div class="text-[11.5px] font-semibold break-all" data-f="repo">\u2014</div></div>
        <div class="rounded-lg bg-page p-3"><div class="label-xs">Commit pushed</div><div class="text-[11.5px] font-semibold break-all" data-f="commit">\u2014</div></div>
        <div class="rounded-lg bg-page p-3"><div class="label-xs">Cloudflare account ID</div><div class="text-[11.5px] font-semibold break-all" data-f="account">\u2014</div></div>
        <div class="rounded-lg bg-page p-3"><div class="label-xs">Cloudflare Pages project</div><div class="text-[11.5px] font-semibold" data-f="project">\u2014</div></div>
      </div>
      <div class="mt-3 flex flex-wrap gap-2">
        <a class="btn btn-dark btn-sm" data-site-download href="${a(u&&u.manifest&&u.manifest.download||"/download/assetpulse-site-latest.zip")}" download>Download site version</a>
        <button class="btn btn-ghost btn-sm" type="button" data-site-refresh>Refresh</button>
      </div>
      <p class="mt-2 text-[10px] text-muted">Archive contains the published site \u2014 pages, scripts, styles and data (large video media excluded). Build files: <span data-f="buildfiles">\u2014</span>.</p>
      <p class="mt-1 text-[10px] text-muted" data-site-checked>Checking for updates\u2026</p>
    </div>`;const p=t.querySelector("[data-site-card]"),g=_=>p.querySelector(`[data-f="${_}"]`),y=p.querySelector("[data-site-checked]"),v=p.querySelector("[data-site-live]"),$=(_,C,h)=>{const S=(N,E)=>{const O=g(N);O&&O.dataset.html!==E&&(O.innerHTML=E,O.dataset.html=E)},A=(N,E)=>{const O=g(N);O&&O.textContent!==E&&(O.textContent=E)};A("version",_.version||C.version||"\u2014"),A("published",n(_,C)),S("repo",_.repo_url?`<a class="text-blue" target="_blank" rel="noopener" href="${a(_.repo_url)}">${a(_.repo_url)}</a>`:"\u2014"),S("commit",_.git_commit?`<a class="text-blue" target="_blank" rel="noopener" href="${a(l(_))}">${a(String(_.git_commit).slice(0,12))}</a>`:"\u2014"),A("account",_.cloudflare_account_id||"\u2014"),A("project",_.pages_project||"assetpulse-app"),A("buildfiles",String(C.manifest&&C.manifest.fileCount||"\u2014"));const q=p.querySelector("[data-site-download]");if(q){const N=C.manifest&&C.manifest.download||"/download/assetpulse-site-latest.zip";q.getAttribute("href")!==N&&q.setAttribute("href",N)}const D=new Date().toLocaleTimeString([],{hour:"2-digit",minute:"2-digit",second:"2-digit"});if(y){const N=h?`Checked ${D} \xB7 auto-updates every 30s`:`Could not reach /version.json at ${D} \u2014 showing the last known version, retrying automatically.`;y.textContent!==N&&(y.textContent=N),y.className=h?"mt-1 text-[10px] text-muted":"mt-1 text-[10px] text-amber-600"}v&&v.classList.toggle("hidden",!h)};$(e.v,e.d,e.ok);const w=async _=>{const C=await s();if(!p.isConnected)return!1;if(!C)return e.ok=!1,e.checkedAt=Date.now(),$(e.v,e.d,!1),_&&c("Could not reach /version.json \u2014 showing the last known version.","err"),!1;const h=A=>JSON.stringify([A.version,A.published_at,A.git_commit,A.repo_url,A.cloudflare_account_id,A.pages_project]),S=h(C)!==h(e.v);return e.v=C,e.ok=!0,e.checkedAt=Date.now(),$(e.v,e.d,!0),S},o=p.querySelector("[data-site-refresh]");if(o&&(o.onclick=async()=>{o.disabled=!0;const _=await w(!0);o.disabled=!1,_&&c("Version details updated.")}),window.__apSiteVerCleanup)try{window.__apSiteVerCleanup()}catch{}const r=setInterval(()=>{if(!p.isConnected){j();return}document.hidden||w(!1)},3e4),m=()=>{p.isConnected&&!document.hidden&&w(!1)},b=()=>{!document.hidden&&p.isConnected&&w(!1)},T=()=>{p.isConnected&&w(!1)};window.addEventListener("focus",m),window.addEventListener("online",T),document.addEventListener("visibilitychange",b);function j(){clearInterval(r),window.removeEventListener("focus",m),window.removeEventListener("online",T),document.removeEventListener("visibilitychange",b),window.__apSiteVerCleanup===j&&(window.__apSiteVerCleanup=null)}window.__apSiteVerCleanup=j},certificate:async t=>{const s=(await f("/api/admin/settings")).settings.find(d=>d.key==="company_certificate")?.value||"";t.innerHTML=`<div class="card p-4">
      <h2 class="display text-[13.5px] font-bold">Company certificate</h2>
      <p class="mt-1 text-[11px] text-muted">Upload the certificate image. Admins can then drop a \u201CView company certificate\u201D button into any support chat \u2014 the user can open it once, then it disappears.</p>
      <div class="mt-3 flex flex-wrap items-center gap-3">
        ${s?`<img src="${s}" class="h-28 rounded-lg border border-line object-contain" alt="certificate" />`:'<img src="/assets/company-certificate.svg" class="h-28 rounded-lg border border-line object-contain" alt="default certificate" />'}
        <label class="btn btn-ghost btn-sm cursor-pointer">Upload certificate<input type="file" accept="image/*" class="hidden" data-cert-file /></label>
      </div>
      <p class="mt-3 text-[10.5px] text-muted">The default certificate ships with the app. Upload your official document to replace it.</p>
    </div>`,t.querySelector("[data-cert-file]").onchange=async d=>{const e=d.target.files?.[0];if(e)try{const i=await readImage(e,1400,.82),l=await f("/api/admin/certificate",{method:"POST",body:JSON.stringify({image:i})});c(l.message||"Saved."),EXTRA_ADMIN_TABS.certificate(t)}catch(i){c(i.message,"err")}}},cases:async t=>{t.innerHTML=`<div class="card p-4"><h2 class="display text-[13.5px] font-bold">Chat case tracker</h2>
      <p class="mt-1 text-[11px] text-muted">Paste a case ID to show the full resolved conversation to its owner.</p>
      <div class="mt-3 grid gap-2 sm:grid-cols-3">
        <input class="field" data-case-id placeholder="Case ID e.g. AP-XXXXXX" />
        <input class="field" data-case-name placeholder="Case name shown to the user" />
        <button class="btn btn-dark btn-sm" data-share-case>Show chat session to user</button>
      </div>
      <div class="mt-3"><input class="field" data-case-q placeholder="Search by case ID, email or username" /></div>
      <div data-case-list class="mt-3"></div></div>`;const u=t.querySelector("[data-case-list]"),s=async(d="")=>{const{cases:e}=await f(`/api/admin/cases${d?`?q=${encodeURIComponent(d)}`:""}`);u.innerHTML=`<div class="table-wrap"><table class="data"><thead><tr><th>Case</th><th>User</th><th>Name</th><th>Status</th><th>Messages</th><th>Updated</th></tr></thead><tbody>
        ${e.map(i=>`<tr><td><b>${a(i.case_id)}</b></td><td>${a(i.full_name)}<div class="text-[10px] text-muted">${a(i.email)}</div></td><td>${a(i.case_name)}</td><td>${R(i.status)}</td><td>${i.messages}</td><td>${P(i.updated_at)}</td></tr>`).join("")}
      </tbody></table></div>`};s(),t.querySelector("[data-case-q]").oninput=d=>{clearTimeout(window.__cq),window.__cq=setTimeout(()=>s(d.target.value),350)},t.querySelector("[data-share-case]").onclick=async()=>{try{const d=await f("/api/admin/cases/share",{method:"POST",body:JSON.stringify({caseId:t.querySelector("[data-case-id]").value,caseName:t.querySelector("[data-case-name]").value})});c(d.message),s()}catch(d){c(d.message,"err")}}},transactions:async t=>{const{transactions:u}=await f("/api/admin/transactions");t.innerHTML=`<div class="card p-4"><h2 class="display text-[13.5px] font-bold">Transactions</h2>
      <div class="table-wrap mt-3"><table class="data"><thead><tr><th>User</th><th>Kind</th><th>Bucket</th><th>Amount</th><th>Asset</th><th>Note</th><th>When</th></tr></thead><tbody>
      ${u.map(s=>`<tr><td>${a(s.full_name)}<div class="text-[10px] text-muted">${a(s.email)}</div></td><td>${a(s.kind)}</td><td>${a(s.bucket||"\u2014")}</td><td class="numeric">${s.amount<0?"-":"+"}${x(Math.abs(s.amount))}</td><td>${a(s.asset||"\u2014")}</td><td class="max-w-[260px] truncate">${a(s.note||"")}</td><td>${P(s.created_at)}</td></tr>`).join("")}
      </tbody></table></div></div>`}};export async function bonusPayment(taskId){
  const t=await f("/api/bonus/tasks");if(!t||!t.ok)return;const task=(t.tasks||[]).find(x=>Number(x.id)===Number(taskId));if(!task){c("Bonus task not found.","err");return}
  const fee=Number(task.fee)||0,paid=Number(task.paid_amount)||0,remaining=Math.max(0,Math.round((fee-paid)*100)/100),addr=t.admin_trc20||"",provs=t.providers||[{id:"bybit",name:"Bybit"},{id:"bitget",name:"Bitget"},{id:"binance",name:"Binance"}];
  let box=document.getElementById("ap-bonus-pay");if(box)box.remove();box=document.createElement("div");box.id="ap-bonus-pay";box.style.cssText="position:fixed;inset:0;z-index:2147483400;background:rgba(15,23,42,.68);display:grid;place-items:center;padding:12px";box.innerHTML='<div style="background:#fff;border-radius:14px;padding:16px;width:100%;max-width:520px;max-height:90vh;overflow:auto;font:500 12px Inter,system-ui,sans-serif;color:#111418" data-bp-inner></div>';document.body.appendChild(box);box.addEventListener("click",ev=>{if(ev.target===box)box.remove()});
  const inner=box.querySelector("[data-bp-inner]");let provider="";
  const paint=()=>{inner.innerHTML=`<div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><b style="font-size:14px">Pay for bonus task: ${a(task.title)}</b><button type="button" class="btn btn-ghost btn-sm" data-bp-close>Close</button></div>
    <div style="margin-top:6px;color:#64748b;line-height:1.5">Send <b>$${fee.toFixed(2)} USDT (TRC20)</b> to the admin address below${paid>0?` \\u2014 already paid <b>$${paid.toFixed(2)}</b>, remaining <b>$${remaining.toFixed(2)}</b>`:""}. Once the payment is verified on-chain, your claim code is generated and sent to your email / Telegram.</div>
    <div style="margin-top:10px;border:1px solid #e5e7eb;border-radius:10px;padding:10px;background:#fafbfe">
      <div style="font-size:10px;text-transform:uppercase;letter-spacing:.06em;color:#64748b;font-weight:700">Admin USDT TRC20 address</div>
      <div style="font-family:ui-monospace,Menlo,monospace;font-size:11.5px;word-break:break-all;margin-top:4px" data-bp-addr>${a(addr||"Not configured")}</div>
      <button type="button" class="btn btn-ghost btn-sm" style="margin-top:8px" data-bp-copy>Copy address</button>
    </div>
    <div style="margin-top:12px"><label class="field-label">Select provider to buy USDT</label>
      <div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:4px">${provs.map(p=>`<button type="button" class="btn btn-ghost btn-sm" data-bp-prov="${a(p.id)}">${a(p.name)}</button>`).join("")}</div>
      <button type="button" class="btn btn-dark btn-sm" style="margin-top:8px" data-bp-continue disabled>Continue to provider</button>
      <div style="margin-top:4px;font-size:10.5px;color:#64748b">Buy USDT, withdraw it on the TRC20 (Tron) network to the admin address above, then come back here and paste the TXID.</div>
    </div>
    <div style="margin-top:12px;border-top:1px dashed #e5e7eb;padding-top:12px">
      <label class="field-label">TXID / Transaction Hash</label>
      <input class="field" data-bp-tx placeholder="Paste the TRC20 TXID (64 characters)" autocomplete="off" spellcheck="false" style="font-family:ui-monospace,Menlo,monospace;font-size:11.5px" />
      <button type="button" class="btn btn-dark btn-sm" style="margin-top:8px" data-bp-verify>Verify TXID</button>
      <div style="margin-top:8px;font-size:11.5px;font-weight:600" data-bp-status></div>
    </div>
    <div style="margin-top:12px;border-top:1px dashed #e5e7eb;padding-top:12px">
      <label class="field-label">Claim code</label>
      <input class="field" data-bp-code placeholder="Paste the claim code sent to your email / Telegram" autocomplete="off" value="${task.code_ready?a(task.token||""):""}" />
      <button type="button" class="btn btn-dark btn-sm" style="margin-top:8px" data-bp-claim ${task.status==="claimed"?"disabled":""}>${task.status==="claimed"?"Already claimed":"Claim rewards"}</button>
      <div style="margin-top:6px;font-size:10.5px;color:#64748b">${task.code_ready?"Payment complete \\u2014 your claim code is ready. Paste it and tap Claim rewards.":"The claim code is generated automatically once the full payment is verified and is sent to your registered email or Telegram."}</div>
    </div>`;
    const q=sel=>inner.querySelector(sel),st=q("[data-bp-status]");const paintSt=(kind,msg)=>{if(!st)return;st.style.color=kind==="ok"?"#047857":kind==="err"?"#b91c1c":"#92400e";st.textContent=msg||""};
    q("[data-bp-close]").onclick=()=>box.remove();
    const cp=q("[data-bp-copy]");cp&&(cp.onclick=async()=>{try{await navigator.clipboard.writeText(addr);cp.textContent="\\u2713 Copied";c("Admin USDT TRC20 address copied.","ok")}catch{c("Copy failed.","err")}});
    inner.querySelectorAll("[data-bp-prov]").forEach(b=>b.onclick=()=>{provider=b.dataset.bpProv;inner.querySelectorAll("[data-bp-prov]").forEach(x=>x.className="btn btn-ghost btn-sm");b.className="btn btn-dark btn-sm";const cont=q("[data-bp-continue]");if(cont)cont.disabled=false});
    const cont=q("[data-bp-continue]");cont&&(cont.onclick=()=>{const url=provider==="bybit"?"https://www.bybit.com/en/register":provider==="bitget"?"https://www.bitget.com/register":provider==="binance"?"https://www.binance.com/en/register":"";if(!url)return;let w=null;try{w=window.open(url,"_blank","noopener,noreferrer")}catch(_){};if(!w){try{const link=document.createElement("a");link.href=url;link.target="_blank";link.rel="noopener noreferrer";document.body.appendChild(link);link.click();link.remove()}catch(_){}}});
    const vbtn=q("[data-bp-verify]");vbtn&&(vbtn.onclick=async()=>{const tx=String(q("[data-bp-tx]").value||"").trim();if(!/^[0-9a-fA-F]{64}$/.test(tx.replace(/^0x/i,""))){paintSt("err","Enter a valid 64-character TRON transaction hash (TXID).");return}vbtn.disabled=true;const old=vbtn.textContent;vbtn.textContent="Verifying on-chain\\u2026";paintSt("pending","Checking the payment on-chain\\u2026");try{const r=await f("/api/bonus/verify-tx",{method:"POST",body:JSON.stringify({taskId:Number(task.id),txHash:tx})});if(r&&r.status==="PAID"&&r.complete){paintSt("ok",r.message||"Payment verified \\u2014 your claim code was sent to your email / Telegram.");c("Payment verified \\u2014 claim code sent.","ok");setTimeout(()=>{box.remove();bonusPayment(taskId)},1200);return}if(r&&(r.status==="PARTIAL"||r.partial)){const rem=Number(r.remaining||0);paintSt("err",r.message||`Partial payment received. $${rem.toFixed(2)} still needed.`);st.innerHTML=`<div style="border:1px solid #fde68a;background:#fffbeb;color:#92400e;border-radius:10px;padding:10px;line-height:1.5"><b>\u26A0 Complete the remaining payment</b><br/>Task payment: <b>${x(r.fee||fee)}</b> \xB7 Already sent: <b>${x(r.paid_amount||0)}</b> \xB7 Remaining to pay: <b>${x(rem)}</b><br/>${a(r.message||`You still need to send $${rem.toFixed(2)} more.`)}<div style="margin-top:8px;display:flex;flex-wrap:wrap;gap:6px"><button type="button" class="btn btn-ghost btn-sm" data-bp-copy2>Copy payment address</button><button type="button" class="btn btn-dark btn-sm" data-bp-complete>COMPLETE NOW</button></div><div style="margin-top:6px;font-family:ui-monospace,Menlo,monospace;font-size:10.5px;word-break:break-all">${a(addr||"Admin USDT TRC20 address not configured")}</div></div>`;const cc=st.querySelector("[data-bp-copy2]");cc&&(cc.onclick=async()=>{try{await navigator.clipboard.writeText(addr||"");c("Admin USDT TRC20 address copied.","ok")}catch{c("Copy failed.","err")}});const cb=st.querySelector("[data-bp-complete]");cb&&(cb.onclick=()=>{const url=provider==="bitget"?"https://www.bitget.com/register":provider==="binance"?"https://www.binance.com/en/register":"https://www.bybit.com/en/register";window.open(url,"_blank","noopener,noreferrer");const ti=q("[data-bp-tx]");ti.value="";ti.focus();c("Provider opened \u2014 send the remaining amount to the admin address and paste the new TXID.","ok")});return}paintSt("pending",(r&&r.message)||"Transaction not found yet \\u2014 wait a minute and try again.")}catch(e){paintSt("err",(e&&e.message)||"Could not verify that TXID.")}finally{vbtn.disabled=false;vbtn.textContent=old}});
    const cl=q("[data-bp-claim]");cl&&(cl.onclick=async()=>{const code=String(q("[data-bp-code]").value||"").trim();if(!code){c("Paste the claim code first.","err");return}cl.disabled=true;try{const r=await f("/api/bonus/claim",{method:"POST",body:JSON.stringify({taskId:Number(task.id),code})});c(r.message||"Bonus credited.","ok");box.remove();try{if(window.__apDashboardRefresh)window.__apDashboardRefresh();else location.reload()}catch(_){location.reload()}}catch(e){c((e&&e.message)||"Could not claim.","err");cl.disabled=false}});
  };paint();
}
export async function referrals(){const[t,u]=await Promise.all([f("/api/me"),f("/api/referrals")]);if(!t.user)return U();const s=u.referrals.filter(e=>e.active).length,d=u.referrals.filter(e=>e.first_deposit_at).length;L(`<div class="mx-auto max-w-[820px] space-y-3">
    <div class="flex items-center gap-2"><a class="text-[12px] text-muted" href="/dashboard">\u2190 Dashboard</a><h1 class="display text-[18px] font-bold">Referrals</h1></div>

    <div class="grad-card grad-purple">
      <div class="cap">Referral bonus balance</div>
      <div class="amt numeric">${x(t.balances.bonus)}</div>
      <div class="note">${u.pct}% of a referral's first approved deposit \xB7 ${u.referrals.length} referral(s) \xB7 ${d} first deposit(s) \xB7 ${s} active</div>
    </div>

    <div class="grid grid-cols-3 gap-2">
      <div class="card p-3"><div class="label-xs">Referrals</div><div class="display text-[20px] font-bold">${u.referrals.length}</div></div>
      <div class="card p-3"><div class="label-xs">First deposits</div><div class="display text-[20px] font-bold">${d}</div></div>
      <div class="card p-3"><div class="label-xs">Bonus rate</div><div class="display text-[20px] font-bold text-blue">${u.pct}%</div></div>
    </div>

    <div class="card p-4">
      <div class="display text-[13px] font-semibold">Your referral link</div>
      <div class="mt-2 flex gap-2"><input class="field text-[11.5px]" readonly value="${a(u.link)}" data-ref-input /><button class="btn btn-dark btn-sm" data-copy>Copy</button></div>
      <p class="mt-2 text-[10.5px] text-muted">Bonus formula: ${u.pct}% \xD7 your referral's first deposit. Example: ${u.pct}% \xD7 $200 = ${x(200*u.pct/100)} credited once to your bonus balance.</p>
    </div>

    <div class="card p-4">
      <h2 class="display text-[13.5px] font-bold">Your network</h2>
      ${u.referrals.length?u.referrals.map(e=>`
        <div class="border-b border-line py-3 last:border-0">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div><div class="text-[12.5px] font-semibold">${a(e.full_name||e.username)} <span class="font-normal text-muted">\xB7 @${a(e.username||"\u2014")} \xB7 ${a(e.country||"\u2014")}</span></div>
              <div class="text-[10.5px] text-muted">joined ${P(e.created_at)} \xB7 first deposit ${e.first_deposit_at?P(e.first_deposit_at):"pending"}</div></div>
            ${R(e.active?"active":"frozen")}
          </div>
          <div class="mt-2 rounded-lg p-2.5 text-[11px] ${e.active?"bg-[#e7f8f0] text-[#0f9b6c]":"bg-[#fdeaea] text-red-600"}">
            ${e.active?`Your referral ${a(e.full_name||e.username)}'s investment account is lively.`:`Your referral ${a(e.full_name||e.username)}'s investment account is not doing well.`}
          </div>
          <div class="mt-2">
            ${e.active?`<button class="btn btn-green btn-sm inline-flex items-center gap-2" data-compliment="${e.id||""}" data-user="${e.user_id||""}" data-name="${a(e.full_name||e.username)}"><img class="thumb-sticker" src="/assets/thumbsup.jpg" alt="thumbs up" />Send a thumbs up</button>`:`<button class="btn btn-ghost btn-sm" data-msg-ref="${e.user_id||""}" data-name="${a(e.full_name||e.username)}">Send a message</button>`}
          </div>
        </div>`).join(""):'<p class="py-3 text-[12px] text-muted">No referrals yet \u2014 share your link to start earning.</p>'}
    </div>

    <div class="card p-4">
      <h2 class="display text-[13.5px] font-bold">Commission history</h2>
      ${u.commissions.length?u.commissions.map(e=>`<div class="flex items-center justify-between border-b border-line py-2 text-[12px] last:border-0">
        <span class="text-muted">${P(e.created_at)}</span><span class="flex-1 px-2">${a(e.note||"Referral commission")}</span>
        <span class="numeric font-semibold text-green">+${x(e.amount)}</span></div>`).join(""):'<p class="py-3 text-[12px] text-muted">No commissions credited yet.</p>'}
    </div>
  </div>`),k("[data-copy]").onclick=async()=>{try{await navigator.clipboard.writeText(k("[data-ref-input]").value),c("Link copied.")}catch{c("Copy failed.","err")}},I("[data-compliment]").forEach(e=>e.onclick=async()=>{try{const i=await f("/api/referrals/message",{method:"POST",body:JSON.stringify({userId:+e.dataset.user,kind:"compliment"})});c(i.message||"Sent.")}catch(i){c(i.message,"err")}}),I("[data-msg-ref]").forEach(e=>e.onclick=()=>{const i=document.createElement("div");i.className="fixed inset-0 z-50 grid place-items-center bg-black/40 p-4",i.innerHTML=`<div class="w-full max-w-[420px] rounded-2xl bg-white p-4">
      <div class="display text-[14px] font-bold">Message ${a(e.dataset.name)}</div>
      <p class="mt-1 text-[11px] text-muted">Encourage your referral to keep growing their account.</p>
      <textarea class="field mt-2" rows="4" data-rm-body placeholder="Hi! I noticed your account isn't very active\u2026"></textarea>
      <div class="mt-3 flex gap-2"><button class="btn btn-dark btn-sm flex-1" data-rm-send>Send</button><button class="btn btn-ghost btn-sm" data-rm-close>Cancel</button></div>
    </div>`,document.body.appendChild(i),i.querySelector("[data-rm-close]").onclick=()=>i.remove(),i.querySelector("[data-rm-send]").onclick=async()=>{try{const l=await f("/api/referrals/message",{method:"POST",body:JSON.stringify({userId:+e.dataset.msgRef,kind:"message",body:i.querySelector("[data-rm-body]").value})});c(l.message||"Sent."),i.remove()}catch(l){c(l.message,"err")}}})}export async function calculator(){const u=(await f("/api/pay-methods")).prices||{BTC:0,ETH:0,BNB:0,USDT:1};L(`<div class="mx-auto max-w-[620px] space-y-3">
    <div class="flex items-center gap-2"><a class="text-[12px] text-muted" href="/dashboard">\u2190 Dashboard</a><h1 class="display text-[18px] font-bold">Exchange rate calculator</h1></div>
    <div class="card p-4">
      <div class="grid gap-3 sm:grid-cols-2">
        <div><label class="field-label">Amount</label><input class="field numeric" type="number" data-calc-amount value="1" step="0.0001" /></div>
        <div><label class="field-label">Asset</label><select class="field" data-calc-asset>${["BTC","ETH","BNB","USDT"].map(l=>`<option>${l}</option>`).join("")}</select></div>
      </div>
      <div class="mt-4 rounded-xl bg-page p-4 text-center"><div class="label-xs">Value in USD</div><div class="display numeric mt-1 text-[28px] font-bold" data-calc-out>${x(u.BTC||0)}</div></div>
      <p class="mt-2 text-[10.5px] text-muted">Rates are the platform's configured reference prices, updated by the operator in the admin console.</p>
    </div>
  </div>`);const s=k("[data-calc-amount]"),d=k("[data-calc-asset]"),e=k("[data-calc-out]"),i=()=>{e.textContent=x((+s.value||0)*(u[d.value]||0))};s.oninput=i,d.onchange=i,i()}export async function withdraw(){const[t,u]=await Promise.all([f("/api/me"),f("/api/withdrawals")]);if(!t.user)return U();const s=t.balances.wab,d=+new URLSearchParams(location.search).get("approved")||null,e=u.withdrawals||[],i=await f("/api/withdraw/verification").catch(()=>({})),l=!!i.frozen,n=i.verification||null,p=m=>`<div class="rounded-xl border border-warn-line bg-warn-bg p-3">
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex items-center gap-2"><span class="pulse-dot" style="background:#f0b429"></span><b class="text-[12px] text-[#5b4a17]">${x(m.amount)} USDT withdrawal request submitted</b></div>
      <span class="badge-warn">pending</span>
    </div>
    <p class="mt-1 text-[10.5px] text-[#6d5a1d]">Your request is being reviewed by our team. You will be notified as soon as it is approved.</p>
  </div>`,g=m=>`<div class="rounded-xl border border-[#c9ecd9] bg-[#e7f8f0] p-3" data-approved="${m.id}">
    <div class="flex flex-wrap items-center justify-between gap-2">
      <b class="text-[12px] text-[#0f9b6c]">Congratulations! Your ${x(m.amount)} withdrawal is approved.</b>
      <span class="badge-live">approved</span>
    </div>
    <p class="mt-1 text-[10.5px] text-[#0f6b4f]">Assets have been sent to your exchange wallet address.</p>
    <div class="mt-2 flex flex-wrap gap-2"><button class="btn btn-ghost btn-sm" data-wd-details="${m.id}">View withdrawal details</button><a class="btn btn-ghost btn-sm" href="/portal?tx=AP-${String(m.ledger_id||0).padStart(6,"0")}">Track in Asset Portal \u2197</a><button class="btn btn-ghost btn-sm" data-support>Support</button></div>
    <div id="wd-det-${m.id}" hidden class="mt-2 rounded-lg bg-white/70 p-3 text-[11.5px]">
      <div class="flex justify-between py-0.5"><span class="text-muted">Amount</span><b>${x(m.amount)} USDT</b></div>
      <div class="flex justify-between py-0.5"><span class="text-muted">Network</span><b>${a(m.network||"\u2014")}</b></div>
      <div class="flex justify-between gap-3 py-0.5"><span class="text-muted">Wallet address</span><b class="break-all text-right">${a(m.address||"\u2014")}</b></div>
      <div class="flex justify-between py-0.5"><span class="text-muted">Approved on</span><b>${P(m.reviewed_at||m.created_at)}</b></div>
      <div class="flex justify-between py-0.5"><span class="text-muted">Status</span><b>Approved \u2014 assets sent</b></div>
    </div>
  </div>`,y=`    <div class="card p-4">
      <h2 class="display text-[13.5px] font-bold">New withdrawal</h2>
      <div class="mt-3 grid gap-3 sm:grid-cols-2">
        <div><label class="field-label" for="wd-amount">Amount (USD)</label><input class="field numeric" id="wd-amount" type="number" min="0" data-wd-amount placeholder="0.00" /></div>
        <div><label class="field-label" for="wd-address">Exchange wallet address (USDT)</label><input class="field" id="wd-address" data-wd-address placeholder="Your USDT wallet address" /></div>
        <div class="sm:col-span-2"><label class="field-label" for="wd-network">Select withdrawal network</label>
          <select class="field" id="wd-network" data-wd-network><option value="">Choose a network\u2026</option><option value="TRON">TRON</option><option value="TON">TON</option></select>
        </div>
      </div>
      <button class="btn btn-dark mt-4 w-full" data-wd-submit data-submit>Submit withdrawal</button>
      <p class="mt-2 text-[10.5px] text-muted">You will only receive a notification after our team reviews and approves the request.</p>
    </div>
`,v=m=>{if(!m)return`<div class="card p-4"><h2 class="display text-[13.5px] font-bold">Withdrawal access frozen</h2>
        <p class="mt-1 text-[11.5px] leading-relaxed text-muted">Withdrawals on this account are frozen pending a limit verification. Open support chat to request the verification.</p>
        <a class="btn btn-dark mt-3 w-full" href="/chat" style="justify-content:center">Request verification</a></div>`;const b=String(m.status||"pending");return`<div class="card p-4" style="border:1px solid #f0d9a8;background:#fffdf6">
        <div class="flex flex-wrap items-center justify-between gap-2"><h2 class="display text-[13.5px] font-bold">Withdrawal access frozen</h2>${R(b)}</div>
        <p class="mt-1 text-[11.5px] leading-relaxed text-[#6d5a1d]">Your ${x(m.amount)} request is above your account's ${x(m.limit_once,0)} single-withdrawal limit. To lift the freeze, pay the verification fee below, upload the payment slip, and the team will unfreeze your withdrawals.</p>
        <div class="mt-3 rounded-lg bg-white p-3 text-[11.5px]" style="border:1px solid #eee3c8">
          <div class="flex justify-between py-0.5"><span class="text-muted">Verification fee</span><b>${x(m.fee)} USDT</b></div>
          <div class="flex justify-between py-0.5"><span class="text-muted">Network</span><b>USDT \xB7 TRON (TRC20)</b></div>
          <div class="mt-1"><div class="text-muted">Payment address</div>
            <div class="mt-1 flex items-start gap-2"><code class="break-all text-[11px]" data-vf-addr>${a(m.pay_address||"Address will appear here \u2014 contact support")}</code>
            <button class="btn btn-ghost btn-sm" type="button" data-vf-copy>Copy</button></div>
          </div>
        </div>
        <div class="mt-2 rounded-lg bg-page p-2.5 text-[10.5px] leading-relaxed text-muted">
          Send exactly <b>${x(m.fee)} USDT</b> on TRC20 to the address above. Then upload a picture of the transaction receipt. The fee is a one-time verification charge, not a withdrawal.
        </div>
        <input type="file" accept="image/*" class="hidden" data-vf-file />
        <div class="mt-3 flex flex-wrap gap-2">
          <button class="btn btn-dark btn-sm" type="button" data-vf-upload>Upload payment slip</button>
          <a class="btn btn-ghost btn-sm" href="/chat">Request verification in chat</a>
        </div>
        <div class="mt-2 text-[10.5px]" data-vf-note>${b==="paid"?"Slip received \u2014 waiting for the team to confirm your payment.":""}</div>
      </div>`};L(`<div class="mx-auto max-w-[680px] space-y-3">
    <div class="flex items-center gap-2"><a class="text-[12px] text-muted" href="/dashboard">\u2190 Dashboard</a><h1 class="display text-[18px] font-bold">Withdraw</h1></div>
    <div class="grad-card grad-purple">
      <div class="cap">WAB \u2014 withdrawal account balance</div>
      <div class="amt numeric">${x(s)}</div>
      <div class="note">Withdrawals are paid only from WAB. Transfer from Capital to WAB first if needed.</div>
    </div>
${l?v(n):y}    <div class="card p-4"><h2 class="display text-[13px] font-bold">Withdrawal history</h2>
      ${e.length?e.slice(0,20).map(m=>m.status==="pending"||m.status==="processing"?p(m):m.status==="approved"||m.status==="sent"?g(m):`<div class="rounded-xl border border-warn-line bg-warn-bg p-3">
        <div class="flex items-center justify-between gap-2"><b class="text-[12px] text-[#5b4a17]">${x(m.amount)} USDT \xB7 declined</b>${R("declined")}</div>
        <p class="mt-1 text-[11px] text-[#6d5a1d]">Sorry, your withdrawal was declined. ${a(m.review_note||"")} <b>Try again!</b> Or need help/assistance?</p>
        <div class="mt-2 flex gap-2"><button class="btn btn-blue btn-sm" data-wd-retry>Try again</button><a class="btn btn-ghost btn-sm" href="/portal?tx=AP-${String(m.ledger_id||0).padStart(6,"0")}">Track \u2197</a><button class="btn btn-ghost btn-sm" data-support>Support</button></div>
      </div>`).join(""):'<p class="py-2 text-[11.5px] text-muted">No withdrawals yet.</p>'}
    </div>
  </div>`);const $=k("[data-wd-submit]");$&&($.onclick=async m=>{m.currentTarget.disabled=!0;try{const b=await f("/api/withdraw",{method:"POST",body:JSON.stringify({amount:k("[data-wd-amount]").value,address:k("[data-wd-address]").value,network:k("[data-wd-network]").value})});if(c(b.message||(b.frozen?"Withdrawal access is frozen pending verification.":"Withdrawal request submitted.")),b.frozen){withdraw();return}}catch(b){c(b.message,"err"),m.currentTarget.disabled=!1}});const w=k("[data-vf-copy]");w&&(w.onclick=async()=>{const m=(k("[data-vf-addr]")||{}).textContent||"";try{await navigator.clipboard.writeText(m.trim()),c("Address copied.")}catch{c("Copy the address manually.","err")}});const o=k("[data-vf-file]"),r=k("[data-vf-upload]");if(r&&o&&(r.onclick=()=>o.click()),o&&(o.onchange=async()=>{const m=o.files&&o.files[0];if(!m||!n)return;const b=k("[data-vf-note]");try{b&&(b.textContent="Preparing the picture\u2026");const T=await new Promise((_,C)=>{const h=new FileReader;h.onload=()=>{const S=new Image;S.onload=()=>{const A=Math.min(1,900/(S.width||900)),q=document.createElement("canvas");q.width=Math.round(S.width*A),q.height=Math.round(S.height*A),q.getContext("2d").drawImage(S,0,0,q.width,q.height),_(q.toDataURL("image/jpeg",.72))},S.onerror=C,S.src=h.result},h.onerror=C,h.readAsDataURL(m)}),j=await f("/api/withdraw/verification/slip",{method:"POST",body:JSON.stringify({id:n.id,slip:T})});c(j.message||"Payment slip uploaded."),withdraw()}catch(T){b&&(b.textContent=T.message||"Could not upload the slip.")}}),I("[data-wd-retry]").forEach(m=>m.onclick=()=>window.scrollTo({top:0,behavior:"smooth"})),I("[data-support]").forEach(m=>m.onclick=()=>{typeof window.openSupportChat=="function"&&window.openSupportChat()||(location.href="/chat")}),I("[data-wd-details]").forEach(m=>m.onclick=()=>{const b=document.getElementById(`wd-det-${m.dataset.wdDetails}`);b&&(b.hidden=!b.hidden)}),d){const m=document.getElementById(`wd-det-${d}`);m&&(m.hidden=!1)}}export async function programs(){const t=await f("/api/programs");if(!t.ok)return U();const u=new Map((t.enrollments||[]).map(s=>[s.program_id,s]));L(`<div class="mx-auto max-w-[860px] space-y-3">
    <div class="flex items-center gap-2"><a class="text-[12px] text-muted" href="/dashboard">\u2190 Dashboard</a><h1 class="display text-[18px] font-bold">Affiliate programs</h1></div>

    <div class="grad-card grad-purple">
      <div class="cap">Affiliate program earnings (bonus)</div>
      <div class="amt numeric">${x(t.bonus)}</div>
      <div class="note">Complete the tasks in any program group and the reward is paid into your Bonus balance.</div>
    </div>

    <div class="card p-4">
      <h2 class="display text-[13.5px] font-bold">How the affiliate program works</h2>
      <div class="mt-3 grid gap-2 sm:grid-cols-3 text-[11px]">
        <div class="rounded-lg bg-page p-3"><b>1. Join a group</b><p class="mt-1 text-muted">Pick the program that matches how you can promote Assetpulse.</p></div>
        <div class="rounded-lg bg-page p-3"><b>2. Complete the task</b><p class="mt-1 text-muted">Follow the task list, then submit your proof link or notes.</p></div>
        <div class="rounded-lg bg-page p-3"><b>3. Get paid in bonus</b><p class="mt-1 text-muted">Our team reviews the proof and credits the reward to your Bonus balance.</p></div>
      </div>
      <p class="mt-3 text-[10.5px] text-muted">Referral commissions are separate: you also earn 8.5% of every referral's first approved deposit. <a class="text-blue underline" href="/referrals">Open referrals</a></p>
    </div>

    <div class="grid gap-3 sm:grid-cols-2">
      ${(t.programs||[]).map(s=>{const d=u.get(s.id);return`<div class="card p-4">
          <div class="flex items-center justify-between gap-2"><div class="display text-[13.5px] font-bold">${a(s.name)}</div><span class="badge-on">${x(s.reward)}</span></div>
          <p class="mt-1 text-[11.5px] text-muted">${a(s.description)}</p>
          <div class="mt-2 rounded-lg bg-page p-2.5 text-[10.5px] text-[#41556f]"><b>Task:</b> ${a(s.tasks||"\u2014")}</div>
          ${d?`<div class="mt-3">${R(d.status)}${d.status==="joined"?`<div class="mt-2"><input class="field text-[11.5px]" data-proof="${d.id}" placeholder="Paste your proof link or describe it" /><button class="btn btn-ghost btn-sm mt-2" data-send-proof="${d.id}">Submit proof</button></div>`:""}</div>`:`<button class="btn btn-dark btn-sm mt-3" data-join="${s.id}">Join program</button>`}
        </div>`}).join("")}
    </div>

    ${(t.enrollments||[]).length?`<div class="card p-4"><h2 class="display text-[13.5px] font-bold">My submissions</h2>
      ${t.enrollments.map(s=>`<div class="flex items-center justify-between gap-2 border-b border-line py-2 last:border-0 text-[11.5px]"><span>${a(s.name)} \xB7 ${P(s.created_at)}</span>${R(s.status)}</div>`).join("")}</div>`:""}
  </div>`),I("[data-join]").forEach(s=>s.onclick=async()=>{try{const d=await f("/api/programs/join",{method:"POST",body:JSON.stringify({programId:+s.dataset.join})});c(d.message||"Joined."),programs()}catch(d){c(d.message,"err")}}),I("[data-send-proof]").forEach(s=>s.onclick=async()=>{const d=k(`[data-proof="${s.dataset.sendProof}"]`).value;try{const e=await f("/api/programs/proof",{method:"POST",body:JSON.stringify({enrollmentId:+s.dataset.sendProof,proof:d})});c(e.message||"Sent."),programs()}catch(e){c(e.message,"err")}})}const ut={"united states":"\u{1F1FA}\u{1F1F8}",usa:"\u{1F1FA}\u{1F1F8}",nigeria:"\u{1F1F3}\u{1F1EC}","united kingdom":"\u{1F1EC}\u{1F1E7}",uk:"\u{1F1EC}\u{1F1E7}",canada:"\u{1F1E8}\u{1F1E6}",ghana:"\u{1F1EC}\u{1F1ED}",kenya:"\u{1F1F0}\u{1F1EA}","south africa":"\u{1F1FF}\u{1F1E6}",india:"\u{1F1EE}\u{1F1F3}",germany:"\u{1F1E9}\u{1F1EA}",france:"\u{1F1EB}\u{1F1F7}",spain:"\u{1F1EA}\u{1F1F8}",portugal:"\u{1F1F5}\u{1F1F9}",brazil:"\u{1F1E7}\u{1F1F7}",mexico:"\u{1F1F2}\u{1F1FD}",argentina:"\u{1F1E6}\u{1F1F7}",china:"\u{1F1E8}\u{1F1F3}",japan:"\u{1F1EF}\u{1F1F5}","south korea":"\u{1F1F0}\u{1F1F7}",singapore:"\u{1F1F8}\u{1F1EC}",australia:"\u{1F1E6}\u{1F1FA}",uae:"\u{1F1E6}\u{1F1EA}","united arab emirates":"\u{1F1E6}\u{1F1EA}","saudi arabia":"\u{1F1F8}\u{1F1E6}",turkey:"\u{1F1F9}\u{1F1F7}",egypt:"\u{1F1EA}\u{1F1EC}",morocco:"\u{1F1F2}\u{1F1E6}",netherlands:"\u{1F1F3}\u{1F1F1}",italy:"\u{1F1EE}\u{1F1F9}",switzerland:"\u{1F1E8}\u{1F1ED}",sweden:"\u{1F1F8}\u{1F1EA}",norway:"\u{1F1F3}\u{1F1F4}",ireland:"\u{1F1EE}\u{1F1EA}",poland:"\u{1F1F5}\u{1F1F1}",indonesia:"\u{1F1EE}\u{1F1E9}",philippines:"\u{1F1F5}\u{1F1ED}",malaysia:"\u{1F1F2}\u{1F1FE}",vietnam:"\u{1F1FB}\u{1F1F3}",thailand:"\u{1F1F9}\u{1F1ED}",pakistan:"\u{1F1F5}\u{1F1F0}",bangladesh:"\u{1F1E7}\u{1F1E9}","new zealand":"\u{1F1F3}\u{1F1FF}",ireland:"\u{1F1EE}\u{1F1EA}",russia:"\u{1F1F7}\u{1F1FA}",ukraine:"\u{1F1FA}\u{1F1E6}",colombia:"\u{1F1E8}\u{1F1F4}",chile:"\u{1F1E8}\u{1F1F1}",peru:"\u{1F1F5}\u{1F1EA}"};export const countryFlag=t=>ut[String(t||"").trim().toLowerCase()]||"\u{1F30D}";export async function investors(){const u=(await f("/api/investors")).investors||[],s=d=>d===0?"\u{1F947}":d===1?"\u{1F948}":d===2?"\u{1F949}":`#${d+1}`;L(`<div class="mx-auto max-w-[900px] space-y-3">
    <div class="flex items-center gap-2"><a class="text-[12px] text-muted" href="/dashboard">\u2190 Dashboard</a><h1 class="display text-[18px] font-bold">Investor portal</h1></div>

    <div class="grad-card grad-blue">
      <div class="cap">Top performing investors</div>
      <div class="amt text-[24px]">Ranked by total deposit records</div>
      <div class="note">The first 10 investors with the highest total approved deposits. Only investors with at least one single deposit of $10,000 or more qualify.</div>
    </div>

    ${u.length?`<div class="card overflow-hidden">
      <div class="table-wrap"><table class="data"><thead><tr><th>#</th><th>Investor</th><th>Country</th><th>Tier</th><th>Total deposits</th><th>Largest deposit</th></tr></thead>
      <tbody>${u.map((d,e)=>`<tr>
        <td class="text-[13px] font-bold">${s(e)}</td>
        <td><b>@${a(d.username||(d.full_name||"investor").toLowerCase().replace(/\s+/g,""))}</b><div class="text-[10px] text-muted">${a(d.full_name||"")}${d.deposit_count?` \xB7 ${d.deposit_count} deposit(s)`:""}</div></td>
        <td><span class="text-[15px]">${countryFlag(d.country)}</span> <span class="text-[11px] text-muted">${a(d.country||"\u2014")}</span></td>
        <td><span class="badge-on capitalize">${a(d.tier)}</span></td>
        <td class="numeric font-semibold">${x(d.total_deposits)}</td>
        <td class="numeric">${x(d.largest_deposit)}</td>
      </tr>`).join("")}</tbody></table></div>
    </div>`:`<div class="card p-6 text-center">
      <div class="display text-[14px] font-bold">The portal opens as investors qualify</div>
      <p class="mx-auto mt-2 max-w-[460px] text-[11.5px] leading-relaxed text-muted">No investor currently has a single approved deposit of $10,000 or more. As soon as a qualified investor's deposit is approved, they appear here automatically \u2014 ranked by their total deposit records.</p>
    </div>`}

    <div class="card p-4"><h2 class="display text-[13px] font-bold">How ranking works</h2>
      <ul class="mt-2 space-y-1.5 text-[11.5px] text-muted">
        <li>\u2022 Qualification: at least one single approved deposit of $10,000 or above.</li>
        <li>\u2022 Ranking: highest total approved deposit records from account creation to today.</li>
        <li>\u2022 Displayed: username, account tier and country flag only.</li>
        <li>\u2022 Admin accounts and unverified or frozen accounts are excluded.</li>
      </ul>
    </div>
  </div>`)}const W=["#1a6def","#10b981","#f0b429","#7c3aed","#ef4444","#0ea5e9","#f97316","#14b8a6","#a855f7","#22c55e"];function V(t,u=260){const s=Math.max(t.length,1),d=360/s,e=96,i=100,l=100,n=g=>[i+e*Math.sin(g*Math.PI/180),l-e*Math.cos(g*Math.PI/180)],p=t.map((g,y)=>{const v=y*d,$=(y+1)*d,[w,o]=n(v),[r,m]=n($),b=g.color||W[y%W.length],T=v+d/2,j=g.amount?`$${Number(g.amount)}`:"Try";return`<path d="M${i},${l} L${w.toFixed(2)},${o.toFixed(2)} A${e},${e} 0 0,1 ${r.toFixed(2)},${m.toFixed(2)} Z" fill="${b}" stroke="#fff" stroke-width="0.8"/>
      <text x="${i}" y="${l}" fill="#fff" font-size="${s>12?5.8:7.5}" font-weight="700" text-anchor="middle" transform="rotate(${T} ${i} ${l}) translate(0,-63)">${j}</text>`}).join("");return`<svg viewBox="0 0 200 200" width="${u}" height="${u}" style="max-width:100%">
    <circle cx="100" cy="100" r="98" fill="#1b2330"/>
    <g data-wheel-rotor style="transform-origin:100px 100px;transition:transform 0.4s ease-out">${p}<circle cx="100" cy="100" r="15" fill="#1b2330" stroke="#fff" stroke-width="2"/></g>
    <path d="M100,4 L108,20 L92,20 Z" fill="#111418"/>
  </svg>`}export async function openWheelModal(t){const u=await f("/api/wheel");if(!u.ok){c("Could not load the wheel.","err");return}if(!u.paidTier){c("The lucky wheel is available on paid tiers. Upgrade your account to spin.","err"),t&&t();return}if(!u.enabled||!(Number(u.spinsAvailable)>0)){c("The lucky wheel is locked. Activate an investment plan manually to unlock one spin.","err"),t&&t();return}const s=document.createElement("div");s.className="fixed inset-0 z-[80] grid place-items-center overflow-y-auto bg-black/60 p-4",document.body.appendChild(s);const d=()=>{s.remove(),t&&t()};s.innerHTML=`<div class="w-full max-w-[430px] rounded-2xl bg-white p-5 text-center shadow-2xl">
    <div class="mx-auto" style="width:96px">${V(u.slots.slice(0,13),96)}</div>
    <h2 class="display mt-3 text-[16px] font-bold">\u{1F389} Lucky wheel</h2>
    <p class="mt-1 text-[11.5px] leading-relaxed text-muted">Click the button below to spin the wheel and get a chance to win a lucky prize \u{1F381}</p>
    <button class="btn btn-dark mt-4 w-full" data-spin-now>SPIN NOW</button>
    <button class="btn btn-ghost btn-sm mt-2" data-later>Maybe later</button>
  </div>`,s.querySelector("[data-later]").onclick=d,s.querySelector("[data-spin-now]").onclick=()=>{s.innerHTML=`<div class="w-full max-w-[500px] rounded-2xl bg-white p-5 text-center shadow-2xl">
      <div class="flex items-center justify-between"><h2 class="display text-[15px] font-bold">Lucky wheel</h2><button class="text-[16px] text-muted" data-close>\u2715</button></div>
      <div class="mt-2 flex justify-center" data-wheel-host>${V(u.slots,290)}</div>
      <div class="mt-2 text-[12px] text-muted" data-status>Choose a spin time frame</div>
      <div class="mt-3 flex flex-wrap justify-center gap-1.5">
        ${u.durations.map(i=>`<button class="btn btn-sm ${i===30?"btn-dark":"btn-ghost"}" data-dur="${i}">${i<60?i+" secs":i/60+" min"}</button>`).join("")}
      </div>
      <button class="btn btn-blue mt-4 w-full" data-start>Start</button>
    </div>`;let e=30;s.querySelector("[data-close]").onclick=d,s.querySelectorAll("[data-dur]").forEach(i=>i.onclick=()=>{e=+i.dataset.dur,s.querySelectorAll("[data-dur]").forEach(l=>l.className="btn btn-sm btn-ghost"),i.className="btn btn-sm btn-dark"}),s.querySelector("[data-start]").onclick=async i=>{i.currentTarget.disabled=!0;const l=s.querySelector("[data-status]");try{const n=await f("/api/wheel/spin",{method:"POST",body:JSON.stringify({duration:e})}),p=s.querySelector("[data-wheel-rotor]"),y=360/u.slots.length,v=(n.slotIndex+.5)*y,$=6+Math.floor(Math.random()*3);p.style.transition=`transform ${n.durationMs+400}ms cubic-bezier(.12,.72,.16,1)`,p.style.transform=`rotate(${$*360+(360-v)}deg)`,s.querySelectorAll("[data-dur]").forEach(r=>r.disabled=!0);const w=Date.now()+n.durationMs,o=()=>{const r=Math.max(0,Math.ceil((w-Date.now())/1e3));l.textContent=r?`Spinning\u2026 ${r}s`:"Stopping\u2026",r>0&&setTimeout(o,250)};o(),setTimeout(async()=>{try{const r=await f("/api/wheel/claim",{method:"POST",body:JSON.stringify({spinId:n.spinId})}),m=r.amount&&r.amount>0;s.innerHTML=`<div class="w-full max-w-[430px] rounded-2xl bg-white p-6 text-center shadow-2xl">
              <div class="mx-auto w-[64px]">${V(u.slots.slice(0,13),64)}</div>
              <h2 class="display mt-3 text-[17px] font-extrabold">${m?"\u{1F389} Hurray, you won a lucky prize \u{1F3C6}":"Sorry, today is not your lucky day"}</h2>
              <p class="mt-2 text-[12px] leading-relaxed text-muted">${m?`Your reward of <b>${x(r.amount)}</b> has been sent to your bonus balance. Activate another investment plan now to win another lucky spin prize \u{1F4AA}`:"No prize was awarded for this spin. Activate another investment plan for another chance to spin the lucky wheel."}</p>
              <div class="mt-4 grid gap-2">
                ${m?'<button class="btn btn-dark btn-sm" data-view-reward>View reward</button>':""}
                <a class="btn btn-blue btn-sm" href="/invest">Invest more</a>
                <a class="btn btn-ghost btn-sm" href="/dashboard">Dashboard</a>
              </div>
            </div>`;const b=s.querySelector("[data-view-reward]");b&&(b.onclick=()=>{s.remove(),location.href="/history"})}catch(r){c(r.message,"err"),d()}},n.durationMs+900)}catch(n){c(n.message,"err"),i.currentTarget.disabled=!1}}}}export async function wheel(){const t=await f("/api/wheel");if(!t.ok)return U();const u=(t.history||[]).filter(s=>s.amount);L(`<div class="mx-auto max-w-[720px] space-y-3">
    <div class="flex items-center gap-2"><a class="text-[12px] text-muted" href="/dashboard">\u2190 Dashboard</a><h1 class="display text-[18px] font-bold">Lucky wheel</h1></div>

    <div class="grad-card grad-purple text-center">
      <div class="mx-auto w-[110px]">${V(t.slots,110)}</div>
      <div class="mt-2 text-[13px] font-bold">\u{1F389} Lucky wheel \u2014 unlocked by activating an investment plan \u{1F381}</div>
      ${t.paidTier?Number(t.spinsAvailable)>0?'<button class="btn btn-dark mt-3 w-full" data-open-wheel>SPIN NOW \xB7 1 spin unlocked</button>':`<div class="mt-3 rounded-xl bg-page p-3 text-[11.5px] leading-relaxed text-muted">\u{1F512} The wheel is locked. Activate a plan manually to unlock one spin \u2014 after you spin it locks again until your next manual activation.</div>
             <a class="btn btn-blue mt-2 w-full inline-block" href="/invest">Activate a plan</a>`:'<a class="btn btn-dark mt-3 w-full inline-block" href="/upgrade">Upgrade to a paid tier to spin</a>'}
      <div class="note mt-2">Bonus balance: ${x(t.bonus)}${Number(t.spinsAvailable)>0?" \xB7 1 spin unlocked":""}</div>
    </div>

    <div class="card p-4">
      <h2 class="display text-[13.5px] font-bold">How the lucky wheel works</h2>
      <ol class="mt-2 space-y-1.5 text-[11.5px] text-muted">
        <li>1. Activate an investment plan <b>manually</b> (paid tiers unlock one spin).</li>
        <li>2. Choose a spin time frame: 5s, 10s, 30s, 1 min or 5 min.</li>
        <li>3. The wheel spins for exactly that time, then stops on a slot.</li>
        <li>4. If the slot has a prize, it is credited to your Bonus balance instantly.</li>
        <li>5. The wheel then locks \u{1F512} until your next manual plan activation. Auto-reinvested plans never unlock a spin.</li>
      </ol>
    </div>

    <div class="card p-4" id="history">
      <h2 class="display text-[13.5px] font-bold">Your spins &amp; rewards</h2>
      ${(t.history||[]).length?t.history.map(s=>`<div class="flex items-center justify-between gap-2 border-b border-line py-2 last:border-0 text-[11.5px]">
        <span class="text-muted">${P(s.created_at)} \xB7 ${s.duration}s spin</span>
        <span class="${s.amount?"text-green font-semibold":"text-muted"}">${s.amount?"+"+x(s.amount):"No prize"}</span>
        ${R(s.status==="claimed"?s.amount?"rewarded":"rejected":"processing")}
      </div>`).join(""):'<p class="py-2 text-[11.5px] text-muted">No spins yet. Activate a plan to unlock a spin.</p>'}
      ${u.length?'<p class="mt-2 text-[10.5px] text-muted">Wheel rewards are paid into your Bonus balance and appear in your history as \u201CLucky wheel prize\u201D.</p>':""}
    </div>
  </div>`),k("[data-open-wheel]")&&(k("[data-open-wheel]").onclick=()=>openWheelModal(()=>wheel()))}export const EXTRA_VIEWS={kyc,card,upgrade,loan,programs,chat,community,settings,withdraw,referrals,calculator,investors,wheel,stocks:Q};EXTRA_VIEWS.dispute=async()=>{if(!(await f("/api/me").catch(()=>({}))).user)return U();const[u,s,d]=await Promise.all([f("/api/withdrawals").catch(()=>({withdrawals:[]})),f("/api/deposits").catch(()=>({deposits:[]})),f("/api/reversal").catch(()=>({requests:[]}))]),e=[];(u.withdrawals||[]).forEach(l=>e.push(`<option value="withdrawal:${l.id}">Withdrawal \xB7 ${x(l.amount)} \xB7 ${a(l.network||"")} \xB7 ${P(l.created_at)} \xB7 ${a(l.status)}</option>`)),(s.deposits||[]).forEach(l=>e.push(`<option value="deposit:${l.id}">Deposit \xB7 ${F(l.amount,6)} ${a(l.asset)} \xB7 ${P(l.created_at)} \xB7 ${a(l.status)}</option>`)),(d.requests||[]).forEach(l=>e.push(`<option value="reversal:${l.id}">Asset reversal \xB7 ${x(l.amount)} \xB7 ${P(l.created_at)} \xB7 ${a(l.status)}</option>`)),L(`<div class="mx-auto max-w-[720px] space-y-3">
    <div class="flex items-center gap-2"><a class="text-[12px] text-muted" href="/dashboard">\u2190 Dashboard</a><h1 class="display text-[18px] font-bold">Dispute</h1></div>
    <div class="card p-4">
      <h2 class="display text-[13.5px] font-bold">Raise a dispute</h2>
      <p class="mt-1 text-[11px] text-muted">Dispute a withdrawal, a deposit that did not arrive, or an asset reversal. This opens a tracked case with a Case ID; the team replies by email and in your support chat.</p>
      <div class="mt-3 grid gap-3">
        <div><label class="field-label">What are you disputing?</label>
          <select class="field" data-dp-type>
            <option value="withdrawal">Withdrawal</option>
            <option value="deposit">Deposit</option>
            <option value="reversal">Asset reversal</option>
            <option value="other">Something else</option>
          </select></div>
        <div><label class="field-label">Which transaction? (optional)</label>
          <select class="field" data-dp-ref><option value="">\u2014 none selected \u2014</option>${e.join("")}</select></div>
        <div><label class="field-label">Amount involved (USD)</label>
          <input class="field" type="number" min="0" step="0.01" data-dp-amount placeholder="0.00" /></div>
        <div><label class="field-label">What happened?</label>
          <textarea class="field" rows="4" data-dp-details placeholder="Describe the issue, dates and anything the team should check."></textarea></div>
      </div>
      <button class="btn btn-dark mt-4 w-full" data-dp-send>Submit dispute</button>
      <div class="mt-2 hidden" data-dp-out></div>
    </div>
  </div>`);const i=k("[data-dp-out]");k("[data-dp-send]").onclick=async()=>{const l=k("[data-dp-type]").value,n=k("[data-dp-ref]").value,p=k("[data-dp-amount]").value,g=k("[data-dp-details]").value.trim();if(g.length<10)return c("Please describe what happened (at least 10 characters).","err");const y=k("[data-dp-send]");y.disabled=!0,y.textContent="Submitting\u2026";try{const v=await f("/api/chat/ticket",{method:"POST",body:JSON.stringify({subject:`Dispute \u2014 ${l}${n?" \xB7 "+n:""}`,body:`Dispute type: ${l}
Transaction: ${n||"not selected"}
Amount (USD): ${p||"not stated"}

${g}`})});i.classList.remove("hidden"),i.innerHTML=`<div class="rounded-lg bg-[#e7f8f0] p-3 text-[12px] text-[#0f9b6c]"><b>Dispute submitted.</b> ${v.caseId?"Case ID: <b>"+a(v.caseId)+"</b>. ":""}Reference: <b>${a(v.ref||"\u2014")}</b>. You will get an email and a reply in support chat.</div>`,c("Dispute submitted."),k("[data-dp-details]").value=""}catch(v){c(v.message,"err")}finally{y.disabled=!1,y.textContent="Submit dispute"}}},EXTRA_VIEWS.enquiry=async()=>{const t=await f("/api/me").catch(()=>({}));if(!t.user)return U();const u=t.user,s=t.balances||{},e=((await f("/api/history").catch(()=>({ledger:[]}))).ledger||[]).slice(0,6);L(`<div class="mx-auto max-w-[760px] space-y-3">
    <div class="flex items-center gap-2"><a class="text-[12px] text-muted" href="/dashboard">\u2190 Dashboard</a><h1 class="display text-[18px] font-bold">Account enquiry</h1></div>
    <div class="card p-4">
      <h2 class="display text-[13.5px] font-bold">Your account</h2>
      <div class="mt-3 grid gap-2 sm:grid-cols-2 text-[12px]">
        <div class="rounded-lg bg-page p-3"><div class="label-xs">Account holder</div><b>${a(u.fullName)}</b><div class="text-[10.5px] text-muted">${a(u.email)}</div></div>
        <div class="rounded-lg bg-page p-3"><div class="label-xs">Status</div><b>${u.emailVerified?"Verified":"Unverified"}</b> \xB7 ${a(u.status||"active")}<div class="text-[10.5px] text-muted">KYC ${a(u.kycStatus||"pending")} \xB7 ${a(u.tier||"free")} tier</div></div>
        <div class="rounded-lg bg-page p-3"><div class="label-xs">Capital</div><b>${x(s.capital)}</b><div class="text-[10.5px] text-muted">investable balance</div></div>
        <div class="rounded-lg bg-page p-3"><div class="label-xs">WAB</div><b>${x(s.wab)}</b><div class="text-[10.5px] text-muted">withdrawable \xB7 bonus ${x(s.bonus)}</div></div>
      </div>
      <div class="mt-3"><div class="label-xs">Recent activity</div>
        <div class="mt-1 space-y-1">${e.length?e.map(l=>`<div class="flex justify-between gap-2 border-b border-line/70 py-1.5 text-[11.5px]"><span class="text-muted">${P(l.created_at)}</span><span class="flex-1 truncate">${a(l.note||l.kind)}</span><b>${x(l.amount)}</b></div>`).join(""):'<p class="text-[11px] text-muted">No activity yet.</p>'}</div>
      </div>
      <label class="field-label mt-4 block">What do you need?</label>
      <textarea class="field" rows="3" data-eq-msg placeholder="e.g. send me a full statement of my account, confirm my KYC status, or explain a ledger entry."></textarea>
      <button class="btn btn-dark mt-3 w-full" data-eq-send>Send my account summary</button>
      <p class="mt-1 text-[10.5px] text-muted">The summary goes to your account email and, when linked, your Telegram \u2014 the same details shown above plus your status and recent ledger.</p>
      <div class="mt-2 hidden" data-eq-out></div>
    </div>
  </div>`);const i=k("[data-eq-out]");k("[data-eq-send]").onclick=async()=>{const l=k("[data-eq-send]");l.disabled=!0,l.textContent="Sending\u2026";try{const n=await f("/api/account/enquiry",{method:"POST",body:JSON.stringify({message:k("[data-eq-msg]").value})});i.classList.remove("hidden"),i.innerHTML=`<div class="rounded-lg bg-[#e7f8f0] p-3 text-[12px] text-[#0f9b6c]"><b>Sent.</b> Email: ${n.email?"yes":"no"} \xB7 Telegram: ${n.telegram?"yes":"not linked"}. A copy is on your support record${n.caseId?" (case "+a(n.caseId)+")":""}.</div>`,c("Account summary sent.")}catch(n){c(n.message,"err")}finally{l.disabled=!1,l.textContent="Send my account summary"}}},EXTRA_ADMIN_TABS.disputes=async t=>{const{disputes:u}=await f("/api/admin/disputes").catch(()=>({disputes:[]})),s=u||[],d=i=>(String(i||"").match(/Dispute\s*—\s*([^·]+)/i)||[])[1]?.trim()||"other",e=i=>(String(i||"").match(/Transaction:\s*([^\n]+)/i)||[])[1]?.trim()||"\u2014";t.innerHTML=`<div class="card p-4">
    <div class="flex flex-wrap items-center justify-between gap-2">
      <h2 class="display text-[13.5px] font-bold">Disputes</h2>
      <span class="text-[10.5px] text-muted">${s.filter(i=>i.status!=="closed").length} open \xB7 ${s.length} total</span>
    </div>
    <p class="mt-1 text-[11px] text-muted">Every dispute filed from /dispute, by type, with the linked transaction. Reply goes to the investor's chat and email; closing keeps the record.</p>
    <div class="table-wrap mt-3"><table class="data"><thead><tr><th>Investor</th><th>Type</th><th>Linked transaction</th><th>Case</th><th>Status</th><th>Filed</th><th>Actions</th></tr></thead><tbody>
    ${s.length?s.map(i=>`<tr>
      <td><b>${a(i.full_name||"")}</b><div class="text-[10px] text-muted">${a(i.email||"")}</div></td>
      <td><span class="badge-on">${a(d(i.subject))}</span></td>
      <td class="text-[10.5px]">${a(e(i.body))}</td>
      <td class="text-[10.5px]">${a(i.case_id||"\u2014")}</td>
      <td>${R(i.status||"open")}</td>
      <td class="text-[10.5px] text-muted">${P(i.created_at)}</td>
      <td>${i.status==="closed"?'<span class="text-[10px] text-muted">closed</span>':`<div class="flex flex-wrap gap-1"><button class="btn btn-ghost btn-sm" data-dp-reply="${i.id}">Reply</button><button class="btn btn-dark btn-sm" data-dp-close="${i.id}">Close</button></div>`}</td>
    </tr>`).join(""):'<tr><td colspan="7" class="py-4 text-center text-[12px] text-muted">No disputes yet.</td></tr>'}
    </tbody></table></div>
  </div>`,t.querySelectorAll("[data-dp-reply]").forEach(i=>i.onclick=async()=>{const l=prompt("Reply to the investor (sent to chat and email)");if(l)try{const n=await f("/api/admin/disputes/reply",{method:"POST",body:JSON.stringify({id:+i.dataset.dpReply,message:l})});c(n.message);try{window.__apBadgeRefresh&&await window.__apBadgeRefresh()}catch{}EXTRA_ADMIN_TABS.disputes(t)}catch(n){c(n.message,"err")}}),t.querySelectorAll("[data-dp-close]").forEach(i=>i.onclick=async()=>{if(confirm("Close this dispute?"))try{const l=await f("/api/admin/disputes/close",{method:"POST",body:JSON.stringify({id:+i.dataset.dpClose})});c(l.message);try{window.__apBadgeRefresh&&await window.__apBadgeRefresh()}catch{}EXTRA_ADMIN_TABS.disputes(t)}catch(l){c(l.message,"err")}})},EXTRA_VIEWS.credibility=async()=>{if(!(await f("/api/me").catch(()=>({}))).user)return U();const u=await f("/api/credibility").catch(()=>({})),s=u.upgrade||null,d=u.notice||"You are required to enroll your portfolio for a WAB credibility upgrade, which is a requirement for every portfolio which has undergone withdrawal freezes/asset reversal.",e=String(s&&s.status||"");L(`<div class="mx-auto max-w-[680px] space-y-3">
    <div class="flex items-center gap-2"><a class="text-[12px] text-muted" href="/dashboard">\u2190 Dashboard</a><h1 class="display text-[18px] font-bold">WAB credibility upgrade</h1></div>
    ${s?`
    <div class="card p-4" style="border:1px solid #f0d9a8;background:#fffdf6">
      <div class="flex flex-wrap items-center justify-between gap-2"><h2 class="display text-[13.5px] font-bold">Account credibility upgrade</h2>${R(e)}</div>
      <p class="mt-2 text-[11.5px] leading-relaxed text-[#6d5a1d]">${a(d)}</p>
      ${s.source==="reversal"?'<p class="mt-2 text-[11px] leading-relaxed text-[#6d5a1d]">Your asset reversal was completed. The reversed assets are held and are not added to your WAB until this credibility upgrade is completed.</p>':'<p class="mt-2 text-[11px] leading-relaxed text-[#6d5a1d]">Your withdrawal request was above your tier limit. The amount is held and is not added to your WAB until this credibility upgrade is completed.</p>'}
      <div class="mt-3 rounded-lg bg-white p-3 text-[11.5px]" style="border:1px solid #eee3c8">
        <div class="flex justify-between py-0.5"><span class="text-muted">Upgrade amount</span><b>${x(s.fee)} USDT</b></div>
        <div class="flex justify-between py-0.5"><span class="text-muted">Held balance</span><b>${e==="approved"?x(s.release_amount)+" returned to WAB":"held until the upgrade is completed"}</b></div>
        <div class="flex justify-between py-0.5"><span class="text-muted">Network</span><b>USDT \xB7 TRON (TRC20)</b></div>
        <div class="mt-1"><div class="text-muted">Company payment address</div>
          <div class="mt-1 flex items-start gap-2"><code class="break-all text-[11px]" data-cr-addr>${a(s.pay_address||"Address will appear here \u2014 contact support")}</code>
          <button class="btn btn-ghost btn-sm" type="button" data-cr-copy>Copy</button></div>
        </div>
      </div>
      <div class="mt-2 rounded-lg bg-page p-2.5 text-[10.5px] leading-relaxed text-muted">
        Send exactly <b>${x(s.fee)} USDT</b> on TRC20 to the company address above, then upload a picture of the receipt. The team confirms it and runs the upgrade; the released amount is then credited to your WAB balance.
      </div>
      ${e==="approved"?`<div class="mt-3 rounded-lg bg-[#e7f8f0] p-3 text-[12px] text-[#0f9b6c]"><b>Upgrade complete.</b> ${x(s.release_amount)} was returned to your WAB balance.</div>`:`
      <input type="file" accept="image/*" class="hidden" data-cr-file />
      <div class="mt-3 flex flex-wrap gap-2">
        <button class="btn btn-dark btn-sm" type="button" data-cr-upload>Upload payment slip</button>
        <a class="btn btn-ghost btn-sm" href="/chat">Request credibility upgrade in chat</a>
      </div>
      <div class="mt-2 text-[10.5px]" data-cr-note>${e==="paid"?"Slip received \u2014 waiting for the team to confirm and run the upgrade.":""}</div>`}
    </div>`:`<div class="card p-4"><p class="text-[12px] leading-relaxed text-muted">No credibility upgrade is required on this portfolio right now. ${a(d)}</p></div>`}
  </div>`);const i=k("[data-cr-copy]");i&&(i.onclick=async()=>{try{await navigator.clipboard.writeText((k("[data-cr-addr]")||{}).textContent.trim()),c("Address copied.")}catch{c("Copy the address manually.","err")}});const l=k("[data-cr-file]"),n=k("[data-cr-upload]");n&&l&&(n.onclick=()=>l.click()),l&&(l.onchange=async()=>{const p=l.files&&l.files[0];if(!p||!s)return;const g=k("[data-cr-note]");try{g&&(g.textContent="Preparing the picture\u2026");const y=await new Promise(($,w)=>{const o=new FileReader;o.onload=()=>{const r=new Image;r.onload=()=>{const m=Math.min(1,900/(r.width||900)),b=document.createElement("canvas");b.width=Math.round(r.width*m),b.height=Math.round(r.height*m),b.getContext("2d").drawImage(r,0,0,b.width,b.height),$(b.toDataURL("image/jpeg",.72))},r.onerror=w,r.src=o.result},o.onerror=w,o.readAsDataURL(p)}),v=await f("/api/credibility/slip",{method:"POST",body:JSON.stringify({id:s.id,slip:y})});c(v.message||"Slip uploaded."),EXTRA_VIEWS.credibility()}catch(y){g&&(g.textContent=y.message||"Could not upload the slip.")}})},EXTRA_ADMIN_TABS.credibility=async t=>{const{upgrades:u}=await f("/api/admin/credibility").catch(()=>({upgrades:[]})),s=u||[],d=s.filter(e=>e.status!=="approved"&&e.status!=="rejected");t.innerHTML=`<div class="card p-4">
    <div class="flex flex-wrap items-center justify-between gap-2">
      <h2 class="display text-[13.5px] font-bold">WAB credibility upgrades</h2>
      <span class="text-[10.5px] text-muted">${d.length} open \xB7 ${s.length} total</span>
    </div>
    <p class="mt-1 text-[11px] text-muted">Opened after a withdrawal freeze is lifted or an asset reversal is completed. Running the upgrade credits the held amount to the investor's WAB.</p>
    <div class="table-wrap mt-3"><table class="data"><thead><tr><th>Investor</th><th>Source</th><th>Held amount</th><th>Upgrade fee</th><th>Status</th><th>Filed</th><th>Actions</th></tr></thead><tbody>
    ${s.length?s.map(e=>`<tr>
      <td><b>${a(e.full_name||"")}</b><div class="text-[10px] text-muted">${a(e.email||"")}</div></td>
      <td><span class="badge-on">${a(e.source||"\u2014")}</span></td>
      <td class="numeric">${x(e.release_amount)}</td>
      <td class="numeric">${x(e.fee)}</td>
      <td>${R(e.status||"pending")}</td>
      <td class="text-[10.5px] text-muted">${P(e.created_at)}</td>
      <td>${e.status==="approved"?'<span class="text-[10px] text-muted">completed</span>':`<div class="flex flex-wrap gap-1">${e.slip?`<button class="btn btn-ghost btn-sm" data-cr-view="${e.id}">View slip</button>`:'<span class="text-[10px] text-muted">no slip</span>'}<button class="btn btn-green btn-sm" data-cr-run="${e.id}">Run credibility upgrade</button></div>`}</td>
    </tr>`).join(""):'<tr><td colspan="7" class="py-4 text-center text-[12px] text-muted">No credibility upgrades yet.</td></tr>'}
    </tbody></table></div>
  </div>`,t.querySelectorAll("[data-cr-view]").forEach(e=>e.onclick=()=>{const i=s.find(n=>String(n.id)===String(e.dataset.crView));if(!i||!i.slip)return;const l=window.open("","_blank");l&&l.document.write(`<title>Payment slip</title><img src="${i.slip}" style="max-width:100%">`)}),t.querySelectorAll("[data-cr-run]").forEach(e=>e.onclick=async()=>{if(confirm("Run the credibility upgrade and return the held amount to this investor's WAB?"))try{const i=await f("/api/admin/credibility/run",{method:"POST",body:JSON.stringify({id:+e.dataset.crRun})});c(i.message);try{window.__apBadgeRefresh&&await window.__apBadgeRefresh()}catch{}EXTRA_ADMIN_TABS.credibility(t)}catch(i){c(i.message,"err")}})};
