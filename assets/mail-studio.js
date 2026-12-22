let j=null;const Z=g=>{const k=new TextEncoder().encode(g);let d="";return k.forEach(n=>d+=String.fromCharCode(n)),btoa(d).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"")},O=[["Inter, Segoe UI, Arial, sans-serif","Inter / Arial (default)"],["Poppins, Inter, Arial, sans-serif","Poppins"],["Georgia, Times New Roman, serif","Georgia (serif)"],["Times New Roman, Times, serif","Times New Roman"],["Verdana, Geneva, sans-serif","Verdana"],["Tahoma, Geneva, sans-serif","Tahoma"],["Trebuchet MS, Helvetica, sans-serif","Trebuchet"],["Courier New, Courier, monospace","Courier (code)"]],K=[12,13,14,15,16,17,18,20,22,24,28],D={welcome:{headline:"Welcome to Assetpulse",body:`<p>Hello {{name}},</p>
<p>Your Assetpulse account is ready. You can now explore investment plans, fund your wallet and track every movement from one dashboard.</p>
<p><b>What to do first</b></p>
<ul><li>Complete your profile and verification.</li><li>Fund your account with your preferred method.</li><li>Choose a plan that matches your goal.</li></ul>
<p>If you need anything, our team is one message away.</p>`},notice:{headline:"An important update to your account",body:`<p>Hello {{name}},</p>
<p>We are writing to let you know about a change that affects your Assetpulse account.</p>
<p>Please review the details below and sign in if any action is needed from you.</p>`},deposit:{headline:"Deposit received",body:`<p>Hello {{name}},</p>
<p>We have received your deposit and it has been credited to your Assetpulse wallet.</p>
<p><b>Amount:</b> {{amount}}<br /><b>Reference:</b> {{reference}}</p>
<p>You can view the entry in your transaction history at any time.</p>`},withdrawal:{headline:"Withdrawal processed",body:`<p>Hello {{name}},</p>
<p>Your withdrawal has been processed and sent to the address on file.</p>
<p><b>Amount:</b> {{amount}}<br /><b>Network:</b> {{network}}</p>
<p>Network confirmations can take a little while. The transaction appears in your history as soon as it is broadcast.</p>`},kyc:{headline:"Your verification is complete",body:`<p>Hello {{name}},</p>
<p>Good news \u2014 your identity verification has been approved. Your account now has full access to funding, plans and withdrawals.</p>
<p>Thank you for helping us keep Assetpulse secure.</p>`},security:{headline:"Security notice",body:`<p>Hello {{name}},</p>
<p>We detected a sign-in to your Assetpulse account from a new device.</p>
<p><b>Time:</b> {{time}}<br /><b>Device:</b> {{device}}</p>
<p>If this was you, no action is needed. If it was not, change your password immediately and contact support.</p>`},offer:{headline:"A new opportunity on your dashboard",body:`<p>Hello {{name}},</p>
<p>We have just opened new plans on Assetpulse, and your account is eligible.</p>
<p>Take a look at what is available \u2014 the details, duration and expected return are all on the plans page.</p>`}},I='<p style="margin:0"><b style="color:#111827">Assetpulse Team</b><br />Customer experience \xB7 Assetpulse</p>';export async function renderMailStudio(g,k){const{api:d,toast:n,esc:l,dateShort:M}=k;g.innerHTML='<div class="h-40 skeleton"></div>';let o={from:"",fromName:"Assetpulse",replyTo:"",replyToName:"Assetpulse Team",signature:I,accent:"#1a6def",logo:""},y=[],A=[],h=[],S=[];try{const[e,t]=await Promise.all([d("/api/admin/mail/senders"),d("/api/admin/emails")]);o={from:e.from||"",fromName:e.fromName||"Assetpulse",replyTo:e.replyTo||e.from||"",replyToName:e.replyToName||"Assetpulse Team",signature:e.signature||I,accent:e.accent||"#1a6def",logo:e.logo||""},y=e.senders||[],A=e.domains||[],S=t.emails||[]}catch(e){g.innerHTML=`<div class="card p-4 text-[12px] text-red-600">${l(e.message)}</div>`;return}const q=e=>{const t=String(e||"").split("@")[1]||"";return A.some(s=>s.domain===t&&s.verified&&s.authenticated)},T=(e=>y.some(t=>t.email.toLowerCase()===String(e||"").toLowerCase()&&t.active))(o.from)||q(o.from);g.innerHTML=`
  <style>
    .ms-wrap{display:grid;gap:12px}
    @media(min-width:1100px){.ms-wrap{grid-template-columns:minmax(0,1fr) 470px;align-items:start}}
    .ms-toolbar{display:flex;flex-wrap:wrap;gap:4px;align-items:center;padding:8px;border:1px solid #e5e9f0;border-bottom:0;border-radius:10px 10px 0 0;background:#f8fafc}
    .ms-tb{min-width:30px;height:30px;padding:0 8px;border:1px solid #dde3ec;background:#fff;border-radius:7px;font-size:11.5px;font-weight:600;color:#334155;display:inline-flex;align-items:center;justify-content:center;cursor:pointer}
    .ms-tb:hover{background:#eef4ff;border-color:#b9cdf5;color:#1a4fb4}
    .ms-tb.on{background:#1a6def;border-color:#1a6def;color:#fff}
    .ms-sep{width:1px;height:22px;background:#dde3ec;margin:0 3px}
    .ms-editor{min-height:320px;max-height:520px;overflow:auto;padding:20px 22px;border:1px solid #e5e9f0;border-radius:0 0 10px 10px;background:#fff;font-size:15px;line-height:1.75;color:#374151;outline:none}
    .ms-editor:focus{border-color:#b9cdf5;box-shadow:0 0 0 3px #eef4ff}
    .ms-editor p{margin:0 0 14px}
    .ms-editor h1{font-size:22px;line-height:1.35;margin:0 0 16px;color:#111827}
    .ms-editor h2{font-size:18px;line-height:1.4;margin:0 0 14px;color:#111827}
    .ms-editor h3{font-size:16px;line-height:1.45;margin:0 0 12px;color:#111827}
    .ms-editor ul,.ms-editor ol{margin:0 0 14px;padding-left:22px}
    .ms-editor li{margin:0 0 8px}
    .ms-editor img{max-width:100%;height:auto;border-radius:10px;display:block;margin:0 0 16px}
    .ms-editor .ms-copy{border:1px dashed #b9cdf5;border-radius:10px;padding:10px 12px;margin:0 0 16px;background:#f7faff}
    .ms-prev{background:#eef2f8;border-radius:14px;padding:12px;position:sticky;top:8px}
    .ms-prev iframe{width:100%;border:0;border-radius:12px;background:#eef2f8;min-height:620px}
    .ms-chips{display:flex;flex-wrap:wrap;gap:5px}
    .ms-chip{font-size:10.5px;padding:4px 9px;border-radius:999px;border:1px solid #dde3ec;background:#fff;cursor:pointer;font-weight:600;color:#475569}
    .ms-chip:hover{background:#eef4ff;border-color:#b9cdf5;color:#1a4fb4}
    .ms-row{display:grid;gap:8px}
    @media(min-width:640px){.ms-row.two{grid-template-columns:1fr 1fr}}
    .ms-note{font-size:10.5px;color:#6b7280;line-height:1.55}
  </style>

  <div class="card p-4">
    <div class="flex flex-wrap items-start justify-between gap-2">
      <div>
        <h2 class="display text-[14px] font-bold">Company mail studio</h2>
        <p class="mt-0.5 text-[11px] text-muted">Compose once, preview it exactly, and send it to your users' inbox.</p>
      </div>
      <span class="${T?"badge-live":"badge-warn"}" data-sender-state>${T?"Sender authenticated":"Sender not verified yet"}</span>
    </div>

    <div class="mt-3 rounded-xl border border-line p-3">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div class="text-[12px] font-bold">Sender identity</div>
        <button class="btn btn-ghost btn-sm" data-id-toggle>Edit</button>
      </div>
      <div class="mt-2 grid gap-1 text-[11.5px]">
        <div><span class="text-muted">From</span> \xB7 <b>${l(o.fromName||"Assetpulse")}</b>${T?"":` <span class="text-muted">(${l(o.from||"not set")})</span>`}</div>
        <div><span class="text-muted">Reply-to</span> \xB7 <b>${l(o.replyToName||"Assetpulse Team")}</b></div>
      </div>
      <div class="mt-1 ms-note" data-sender-hint>${T?"This address is authenticated in Brevo, so Gmail, Outlook and Yahoo show your brand name instead of a relay address.":"Brevo rewrites an unverified sender to its own relay address (the \u201Cbrevosend.com\u201D line). Pick a verified sender below \u2014 or add one, then confirm the email Brevo sends you."}</div>
      <div class="mt-3 hidden" data-id-form>
        <div class="ms-row two">
          <div><label class="field-label">From name</label><input class="field" data-id-fromname value="${l(o.fromName)}" placeholder="Assetpulse" /></div>
          <div><label class="field-label">From address</label><input class="field" data-id-from value="${l(o.from)}" placeholder="mail@yourdomain.com" list="ms-senders" /></div>
          <div><label class="field-label">Reply-to name</label><input class="field" data-id-replyname value="${l(o.replyToName)}" placeholder="Assetpulse Team" /></div>
          <div><label class="field-label">Reply-to address</label><input class="field" data-id-reply value="${l(o.replyTo)}" placeholder="mail@yourdomain.com" /></div>
        </div>
        <datalist id="ms-senders">${y.filter(e=>e.active).map(e=>`<option value="${l(e.email)}"></option>`).join("")}</datalist>
        <div class="mt-2 flex flex-wrap items-center gap-2">
          <span class="text-[10.5px] text-muted">Verified senders:</span>
          ${y.filter(e=>e.active).length?y.filter(e=>e.active).map(e=>`<button class="ms-chip" data-use-sender="${l(e.email)}">${l(e.email)}</button>`).join(""):'<span class="text-[10.5px] text-muted">none yet</span>'}
        </div>
        <div class="mt-2 flex flex-wrap items-end gap-2">
          <div style="flex:1;min-width:190px"><label class="field-label">Add a sender (Brevo emails a confirmation link)</label><input class="field" data-new-sender placeholder="mail@yourdomain.com" /></div>
          <button class="btn btn-ghost btn-sm" data-add-sender>Add sender</button>
          <button class="btn btn-ghost btn-sm" data-autofix>Fix From automatically</button>
          <div><label class="field-label">Accent</label><input type="color" class="h-9 w-14 rounded border border-line" data-id-accent value="${l(o.accent)}" /></div>
        </div>
        <div class="mt-2"><label class="field-label">Signature (shown under every mail)</label>
          <textarea class="field min-h-[80px]" data-id-signature>${l(o.signature)}</textarea></div>
        <div class="mt-2 flex flex-wrap gap-2">
          <button class="btn btn-dark btn-sm" data-id-save>Save identity</button>
          <span class="text-[10.5px] text-muted self-center">Domains: ${A.length?A.map(e=>`${l(e.domain)} ${e.verified&&e.authenticated?"\u2713":"\xB7 not verified"}`).join(" \xB7 "):"none connected in Brevo"}</span>
        </div>
      </div>
    </div>
  </div>

  <div class="ms-wrap mt-3">
    <div class="card p-4">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <h3 class="display text-[13px] font-bold">Compose</h3>
        <div class="ms-chips">
          ${Object.keys(D).map(e=>`<button class="ms-chip" data-tpl="${e}">${e[0].toUpperCase()+e.slice(1)}</button>`).join("")}
        </div>
      </div>

      <div class="ms-row two mt-3">
        <div><label class="field-label">Send to</label>
          <select class="field" data-aud>
            <option value="one">One user ID</option>
            <option value="single">Single email address</option>
            <option value="all">All active users</option>
          </select>
        </div>
        <div><label class="field-label">User ID / address</label><input class="field" data-target placeholder="42 or name@example.com" /></div>
      </div>

      <div class="mt-2"><label class="field-label">Subject line</label><input class="field" data-subject maxlength="160" placeholder="A short, clear subject" /></div>
      <div class="mt-2"><label class="field-label">Headline (large title inside the mail)</label><input class="field" data-headline maxlength="160" placeholder="Saludos de parte de Assetpulse" /></div>
      <div class="mt-2"><label class="field-label">Preview text (the grey line next to the subject in the inbox)</label><input class="field" data-preheader maxlength="240" placeholder="Optional \u2014 defaults to the subject" /></div>

      <div class="mt-3">
        <div class="flex items-center justify-between">
          <label class="field-label">Message body</label>
          <span class="text-[10px] text-muted" data-count>0 characters</span>
        </div>
        <div class="ms-toolbar">
          <select class="ms-tb" data-block title="Headline / body style" style="width:auto;padding:0 6px">
            <option value="p">Body text</option>
            <option value="h1">Headline 1</option>
            <option value="h2">Headline 2</option>
            <option value="h3">Headline 3</option>
          </select>
          <span class="ms-sep"></span>
          <select class="ms-tb" data-font title="Font" style="width:auto;padding:0 6px">
            ${O.map(([e,t])=>`<option value='${e.replace(/'/g,"&#39;")}'>${t}</option>`).join("")}
          </select>
          <select class="ms-tb" data-size title="Text size" style="width:auto;padding:0 6px">
            ${K.map(e=>`<option value="${e}" ${e===15?"selected":""}>${e}px</option>`).join("")}
          </select>
          <span class="ms-sep"></span>
          <button class="ms-tb" data-cmd="bold" title="Bold"><b>B</b></button>
          <button class="ms-tb" data-cmd="italic" title="Italic"><i>I</i></button>
          <button class="ms-tb" data-cmd="underline" title="Underline"><u>U</u></button>
          <button class="ms-tb" data-cmd="justifyLeft" title="Align left">\u232B</button>
          <button class="ms-tb" data-cmd="justifyCenter" title="Centre">\u2261</button>
          <button class="ms-tb" data-cmd="insertUnorderedList" title="Bullets">\u2022 \u2014</button>
          <button class="ms-tb" data-cmd="insertOrderedList" title="Numbered list">1.</button>
          <span class="ms-sep"></span>
          <button class="ms-tb" data-image title="Insert picture">\u{1F5BC}</button>
          <button class="ms-tb" data-logo title="Insert company logo">Logo</button>
          <button class="ms-tb" data-copy-block title="Add a copy button">Copy button</button>
          <button class="ms-tb" data-btn-block title="Add a button">Button</button>
          <span class="ms-sep"></span>
          <button class="ms-tb" data-clear title="Clear formatting">Clear</button>
        </div>
        <div class="ms-editor" contenteditable="true" data-editor spellcheck="true">
          <p>Hello,</p><p>Write your message here. Every paragraph keeps its own spacing, so the mail arrives open and readable \u2014 never as one block of text.</p>
        </div>
      </div>

      <div class="ms-row two mt-3">
        <div><label class="field-label">Button label (optional)</label><input class="field" data-btn-label placeholder="Open my account" /></div>
        <div><label class="field-label">Button link (optional)</label><input class="field" data-btn-url placeholder="https://assetpulse-app.pages.dev/dashboard" /></div>
      </div>

      <div class="mt-3">
        <label class="field-label">Pictures attached to the email</label>
        <div class="flex flex-wrap items-center gap-2">
          <button class="btn btn-ghost btn-sm" data-attach>Attach a picture</button>
          <span class="ms-note">Up to 6 files, 1.5 MB each \u2014 they arrive as normal attachments.</span>
        </div>
        <div class="mt-2 flex flex-wrap gap-2" data-attach-list></div>
      </div>

      <div class="mt-4 flex flex-wrap items-center gap-2">
        <button class="btn btn-dark" data-send>Send email</button>
        <button class="btn btn-ghost" data-test>Send a test to me</button>
        <button class="btn btn-ghost" data-sync>Sync delivery status</button>
        <span class="text-[10.5px] text-muted" data-send-state></span>
      </div>
      <input type="file" accept="image/*" class="hidden" data-file-image />
      <input type="file" accept="image/*" class="hidden" data-file-attach />
    </div>

    <div class="ms-prev">
      <div class="flex items-center justify-between px-1 pb-2">
        <span class="text-[10.5px] uppercase tracking-wide text-muted font-bold">Live preview \u2014 exactly what lands in the inbox</span>
        <span class="badge-on" data-prev-count>600px</span>
      </div>
      <iframe title="Email preview" data-preview sandbox="allow-same-origin"></iframe>
    </div>
  </div>

  <div class="card mt-3 p-4">
    <div class="flex flex-wrap items-center justify-between gap-2">
      <h3 class="display text-[13px] font-bold">Brand images</h3>
      <span class="text-[10.5px] text-muted">Uploaded images are hosted on your own domain, so inboxes can display them.</span>
    </div>
    <div class="ms-row two mt-3">
      <div class="rounded-xl border border-line p-3">
        <div class="text-[12px] font-bold">Company mail logo</div>
        <p class="ms-note mt-1">Shown in the dark header of every company mail.</p>
        <div class="mt-2 flex items-center gap-2">
          <div class="grid place-items-center rounded-lg bg-page" style="width:96px;height:52px">${o.logo?`<img src="${l(o.logo)}" alt="logo" style="max-width:88px;max-height:44px" />`:'<span class="text-[10px] text-muted">wordmark</span>'}</div>
          <button class="btn btn-ghost btn-sm" data-upload-logo>Upload logo</button>
          <input type="file" accept="image/*" class="hidden" data-file-logo />
        </div>
      </div>
      <div class="rounded-xl border border-line p-3">
        <div class="text-[12px] font-bold">Physical card sample picture</div>
        <p class="ms-note mt-1">This is the card picture users see on the \u201CApply for a physical card\u201D page.</p>
        <div class="mt-2 flex items-center gap-2">
          <img data-card-prev alt="Card sample" src="/assets/card/card-base.png?v=2" style="width:96px;border-radius:8px;background:#0f172a" />
          <button class="btn btn-ghost btn-sm" data-upload-card>Upload card picture</button>
          <input type="file" accept="image/*" class="hidden" data-file-card />
        </div>
      </div>
    </div>
  </div>

  <div class="card mt-3 p-4">
    <div class="flex flex-wrap items-center justify-between gap-2">
      <h3 class="display text-[13px] font-bold">Recent sends</h3>
      <span class="text-[10.5px] text-muted">\u201Caccepted\u201D means Brevo took it \u2014 sync for real delivery events.</span>
    </div>
    <div class="mt-2 divide-y divide-line" data-log></div>
  </div>`;const a=(e,t=g)=>t.querySelector(e),$=(e,t=g)=>[...t.querySelectorAll(e)],r=a("[data-editor]"),b=a("[data-aud]"),x=a("[data-target]"),c=(e,t)=>(Object.entries(t).forEach(([s,i])=>{e.style[s]=i}),e),F=e=>{const t=document.createRange();t.selectNodeContents(e);const s=window.getSelection();s.removeAllRanges(),s.addRange(t)},P=e=>{const t=window.getSelection();if(!t||!t.rangeCount)return!1;const s=t.getRangeAt(0);if(s.collapsed)return!1;const i=document.createElement("span");c(i,e);try{i.appendChild(s.extractContents()),s.insertNode(i)}catch{return!1}return F(i),!0},W=()=>{const e=window.getSelection();let t=e&&e.anchorNode;for(;t&&t!==r;){if(t.nodeType===1&&/^(P|DIV|H1|H2|H3|LI|TD)$/.test(t.tagName))return t;t=t.parentNode}return null},G=e=>{r.focus(),document.execCommand("formatBlock",!1,e==="p"?"p":e);const t=W();if(!t)return;const s={margin:"0 0 14px","line-height":"1.75",color:"#374151","font-size":"15px","font-family":O[0][0]},i={p:s,h1:{...s,"font-size":"22px","line-height":"1.35","font-weight":"700",color:"#111827",margin:"0 0 18px"},h2:{...s,"font-size":"18px","line-height":"1.4","font-weight":"700",color:"#111827",margin:"0 0 16px"},h3:{...s,"font-size":"16px","line-height":"1.45","font-weight":"700",color:"#111827",margin:"0 0 14px"}};c(t,i[e]||s)};$("[data-cmd]").forEach(e=>e.onclick=t=>{t.preventDefault(),r.focus(),document.execCommand(e.dataset.cmd,!1,null),N(),p()}),a("[data-block]").onchange=e=>{G(e.target.value),p()},a("[data-font]").onchange=e=>{r.focus(),P({"font-family":e.target.value})||n("Select some text first, then pick a font.","err"),p()},a("[data-size]").onchange=e=>{r.focus(),P({"font-size":e.target.value+"px"})||n("Select some text first, then pick a size.","err"),p()},a("[data-clear]").onclick=()=>{r.focus(),document.execCommand("removeFormat"),p()};const N=()=>{["bold","italic","underline"].forEach(e=>{const t=a(`[data-cmd="${e}"]`);if(t)try{t.classList.toggle("on",document.queryCommandState(e))}catch{}})};r.addEventListener("keyup",N),r.addEventListener("mouseup",N);const B=e=>new Promise((t,s)=>{const i=new FileReader;i.onload=()=>t(String(i.result)),i.onerror=()=>s(new Error("Could not read that file.")),i.readAsDataURL(e)}),E=async e=>{const t=await B(e),s=await d("/api/admin/mail/asset",{method:"POST",body:JSON.stringify({dataUrl:t,mime:e.type,name:e.name})});return{url:s.url,id:s.id||""}},Y=async e=>{const t=a("[data-image]");t.disabled=!0;try{const s=await E(e),i=document.createElement("img");i.src=s.url,i.alt=e.name.replace(/\.[a-z0-9]+$/i,""),c(i,{width:"100%","max-width":"536px","border-radius":"10px",display:"block",margin:"0 0 16px"});const m=window.getSelection();m&&m.rangeCount&&r.contains(m.anchorNode)?m.getRangeAt(0).insertNode(i):r.appendChild(i);const u=document.createElement("p");u.innerHTML="<br />",i.after(u),p(),n("Picture added to the email.")}catch(s){n(s.message,"err")}finally{t.disabled=!1}};a("[data-image]").onclick=()=>a("[data-file-image]").click(),a("[data-file-image]").onchange=e=>{const t=e.target.files[0];t&&Y(t),e.target.value=""},a("[data-logo]").onclick=()=>{const e=o.logo||"/assets/app-icon.png",t=document.createElement("img");t.src=e,t.alt="Assetpulse",c(t,{height:"34px",width:"auto",display:"block",margin:"0 0 18px"}),r.appendChild(t),p()},a("[data-upload-logo]").onclick=()=>a("[data-file-logo]").click(),a("[data-file-logo]").onchange=async e=>{const t=e.target.files[0];if(e.target.value="",!!t)try{const s=await E(t);o.logo=s.url,await d("/api/admin/mail/identity",{method:"POST",body:JSON.stringify({logo:s.url})}),n("Logo saved \u2014 every company mail now shows it."),L()}catch(s){n(s.message,"err")}};const w=a("[data-card-prev]");w&&(w.onerror=()=>{w.onerror=null,w.src="/assets/card/card-base.png?v=2"},w.src="/api/card-sample?v="+Date.now()),a("[data-upload-card]").onclick=()=>a("[data-file-card]").click(),a("[data-file-card]").onchange=async e=>{const t=e.target.files[0];if(e.target.value="",!!t)try{const s=await B(t),i=await d("/api/admin/card-sample",{method:"POST",body:JSON.stringify({data:s,mime:t.type,name:t.name})});a("[data-card-prev]").src=i.url||"/api/card-sample?v="+Date.now(),n(i.message||"Card picture updated.")}catch(s){n(s.message,"err")}},a("[data-copy-block]").onclick=()=>{const e=window.getSelection(),t=e&&!e.isCollapsed?e.toString().trim():"",s=prompt("Text the reader should be able to copy (a code, number, link or paragraph):",t);if(!s)return;const i=prompt("Button label:","Copy")||"Copy",m=Z(s),u=document.createElement("table");u.setAttribute("role","presentation"),u.setAttribute("cellpadding","0"),u.setAttribute("cellspacing","0"),u.setAttribute("data-ap-copy",m),u.setAttribute("data-ap-copy-label",i),c(u,{width:"100%",border:"1px solid #e5e9f0","border-radius":"10px",background:"#f8fafc",margin:"0 0 16px","border-collapse":"separate"}),u.innerHTML=`<tr>
      <td style="padding:12px 14px;font-family:'Courier New',monospace;font-size:14px;color:#111827;word-break:break-all">${l(s)}</td>
      <td style="padding:12px 14px;text-align:right;white-space:nowrap">
        <a href="#" data-ap-copy-btn style="display:inline-block;background:${o.accent};color:#fff;text-decoration:none;font-family:Inter,Arial,sans-serif;font-size:12px;font-weight:700;padding:8px 14px;border-radius:8px">${l(i)}</a>
      </td></tr>`;const v=document.createElement("div");v.className="ms-copy",v.setAttribute("contenteditable","false"),v.appendChild(u);const f=document.createElement("button");f.type="button",f.className="ms-copy-del",f.textContent="Remove copy block",f.style.cssText="margin:2px 0 14px;background:none;border:0;padding:0;font:600 10.5px Inter,Arial,sans-serif;color:#b91c1c;cursor:pointer",f.onclick=C=>{C.preventDefault(),v.remove(),p()},v.appendChild(f),r.appendChild(v),p(),n("Copy block added \u2014 the button really copies that text in the inbox.")},a("[data-btn-block]").onclick=()=>{const e=prompt("Button label:","Open my account");if(!e)return;const t=prompt("Button link:","https://assetpulse-app.pages.dev/dashboard");t&&(a("[data-btn-label]").value=e,a("[data-btn-url]").value=t,p())};const U=()=>{const e=r.cloneNode(!0);return e.querySelectorAll("[contenteditable]").forEach(t=>t.removeAttribute("contenteditable")),e.querySelectorAll("p, div").forEach(t=>{t.classList.contains("ms-copy")||t.getAttribute("style")||c(t,{margin:"0 0 14px","line-height":"1.75","font-size":"15px",color:"#374151","font-family":O[0][0]})}),e.querySelectorAll("h1,h2,h3").forEach(t=>{t.getAttribute("style")||c(t,{margin:"0 0 16px","line-height":"1.4","font-size":t.tagName==="H1"?"22px":t.tagName==="H2"?"18px":"16px","font-weight":"700",color:"#111827","font-family":"Poppins, Inter, Arial, sans-serif"})}),e.querySelectorAll("ul,ol").forEach(t=>{t.getAttribute("style")||c(t,{margin:"0 0 14px","padding-left":"22px","line-height":"1.75","font-size":"15px",color:"#374151"})}),e.querySelectorAll("li").forEach(t=>{t.getAttribute("style")||c(t,{margin:"0 0 8px"})}),e.querySelectorAll("img").forEach(t=>{t.getAttribute("style")||c(t,{"max-width":"100%","border-radius":"10px",display:"block",margin:"0 0 16px"})}),e.querySelectorAll("table[data-ap-copy]").forEach(t=>{t.querySelectorAll("td").forEach(s=>{s.getAttribute("style")||c(s,{padding:"12px 14px","font-size":"14px",color:"#111827"})})}),e.querySelectorAll(".ms-copy-del").forEach(t=>t.remove()),e.querySelectorAll(".ms-copy").forEach(t=>{t.removeAttribute("class"),c(t,{margin:"0 0 16px"})}),e.innerHTML.trim()},_=(e,t,s,i,m,u)=>{const v=o.accent||"#1a6def",f=a("[data-id-signature]")?a("[data-id-signature]").value:"",C=/\S/.test(f)?f:o.signature||I,J=`<img src="${l(o.logo||"/assets/app-icon.png")}" width="34" height="34" alt="Assetpulse" style="display:block;border-radius:9px" />`,V=s&&i?`<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:24px 0 4px"><tr><td style="border-radius:10px;background:${v}"><a href="${l(i)}" style="display:inline-block;padding:13px 24px;font-family:Arial,Helvetica,sans-serif;font-size:14.5px;font-weight:700;color:#fff;text-decoration:none;border-radius:10px">${l(s)}</a></td></tr></table>`:"";return`<!doctype html><html><head><meta charset="utf-8" /><meta name="viewport" content="width=device-width,initial-scale=1" /><meta name="color-scheme" content="light only" /><style>
body,table,td,p,a,h1,h2,h3{-webkit-text-size-adjust:100%;-ms-text-size-adjust:100%}
img{border:0;outline:none;text-decoration:none}
@media (max-width:600px){.ap-wrap{padding:0 !important}.ap-body{padding:22px 18px !important}}
</style></head>
<body style="margin:0;padding:0;background:#eef1f5;font-family:Arial,Helvetica,sans-serif;color:#25303f">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;font-size:1px;line-height:1px">${l(m||t||"")}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#eef1f5"><tr><td align="center" class="ap-wrap" style="padding:26px 12px">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="width:100%;max-width:600px;border-collapse:separate">
<tr><td style="background:#171b22;border-radius:14px 14px 0 0;padding:18px 26px">
  <table role="presentation" cellpadding="0" cellspacing="0"><tr>
    <td style="padding-right:10px">${J}</td>
    <td><span style="color:#ffffff;font-size:19px;font-weight:700;letter-spacing:-.2px;font-family:Arial,Helvetica,sans-serif">Asset<span style="color:#25a8f5">pulse</span></span></td>
  </tr></table>
</td></tr>
<tr><td class="ap-body" style="background:#ffffff;border:1px solid #e3e8ef;border-top:0;border-radius:0 0 14px 14px;padding:30px 28px 26px">
  ${t?`<h1 style="font-family:Arial,Helvetica,sans-serif;font-size:21px;line-height:1.35;font-weight:700;color:#121a26;margin:0 0 18px">${l(t)}</h1>`:""}
  <div class="ap-content" style="font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.7;color:#3b4657;word-break:break-word">${e}</div>
  ${V}
  ${/\S/.test(C)?`<div style="margin:28px 0 0;padding-top:20px;border-top:1px solid #e3e8ef;font-family:Arial,Helvetica,sans-serif;font-size:13.5px;line-height:1.75;color:#5b6b82">${C}</div>`:""}
</td></tr>
<tr><td style="padding:18px 8px 4px;text-align:center">
  <p style="margin:0 0 6px;font-family:Arial,Helvetica,sans-serif;font-size:12px;line-height:1.6;color:#7b8494">You are receiving this email because you have an Assetpulse account.</p>
  <p style="margin:0;font-family:Arial,Helvetica,sans-serif;font-size:12px;line-height:1.6;color:#7b8494">Assetpulse \xB7 support@assetpulse.com \xB7 assetpulse-app.pages.dev</p>
</td></tr>
</table></td></tr></table></body></html>`},p=()=>{const e=U();a("[data-count]").textContent=r.innerText.trim().length+" characters";const t=_(e,a("[data-headline]").value.trim(),a("[data-btn-label]").value.trim(),a("[data-btn-url]").value.trim(),a("[data-preheader]").value.trim()),s=a("[data-preview]");s.srcdoc=t,setTimeout(()=>{try{s.style.height=Math.max(620,s.contentDocument.documentElement.scrollHeight+16)+"px"}catch{}},60)};r.addEventListener("input",p),["[data-headline]","[data-subject]","[data-preheader]","[data-btn-label]","[data-btn-url]","[data-id-signature]"].forEach(e=>{const t=a(e);t&&t.addEventListener("input",p)}),$("[data-tpl]").forEach(e=>e.onclick=()=>{const t=D[e.dataset.tpl];t&&(a("[data-headline]").value=t.headline,a("[data-subject]").value=a("[data-subject]").value||t.headline,r.innerHTML=t.body.split(`

`).join(""),r.querySelectorAll("p, ul, li").forEach(s=>{s.tagName==="P"&&c(s,{margin:"0 0 14px","line-height":"1.75","font-size":"15px",color:"#374151"}),s.tagName==="UL"&&c(s,{margin:"0 0 14px","padding-left":"22px"}),s.tagName==="LI"&&c(s,{margin:"0 0 8px"})}),p())}),b.onchange=()=>{const e=b.value;x.disabled=e==="all",x.placeholder=e==="one"?"42":e==="single"?"name@example.com":"not needed for this audience",x.disabled&&(x.value="")};const H=()=>{a("[data-attach-list]").innerHTML=h.length?h.map((e,t)=>`<span class="ms-chip">${l(e.name)} <button data-del-attach="${t}" style="border:0;background:none;color:#b91c1c;cursor:pointer;font-weight:700">\xD7</button></span>`).join(""):'<span class="text-[10.5px] text-muted">No pictures attached.</span>',$("[data-del-attach]").forEach(e=>e.onclick=()=>{h.splice(+e.dataset.delAttach,1),H()})},L=()=>{j={html:r.innerHTML,subject:a("[data-subject]").value,headline:a("[data-headline]").value,preheader:a("[data-preheader]").value,btnLabel:a("[data-btn-label]").value,btnUrl:a("[data-btn-url]").value,aud:b.value,target:x.value,attachments:h.slice()},renderMailStudio(g,k)};if(j){const e=j;j=null,e.html&&(r.innerHTML=e.html);const t=(s,i)=>{const m=a(s);m&&i!==void 0&&i!==null&&(m.value=i)};t("[data-subject]",e.subject),t("[data-headline]",e.headline),t("[data-preheader]",e.preheader),t("[data-btn-label]",e.btnLabel),t("[data-btn-url]",e.btnUrl),e.aud&&(b.value=e.aud,b.dispatchEvent(new Event("change"))),e.target&&(x.value=e.target),e.attachments&&e.attachments.length&&(h=e.attachments.slice())}H(),a("[data-attach]").onclick=()=>a("[data-file-attach]").click(),a("[data-file-attach]").onchange=async e=>{const t=e.target.files[0];if(e.target.value="",!!t){if(h.length>=6)return n("Six pictures is the maximum for one email.","err");try{const s=await E(t);h.push({id:s.id,url:s.url,name:t.name}),H(),n("Picture attached.")}catch(s){n(s.message,"err")}}},a("[data-id-toggle]").onclick=()=>a("[data-id-form]").classList.toggle("hidden"),$("[data-use-sender]").forEach(e=>e.onclick=()=>{a("[data-id-from]").value=e.dataset.useSender,a("[data-id-reply]").value=e.dataset.useSender}),a("[data-id-accent]").oninput=e=>{o.accent=e.target.value,p()},a("[data-id-save]").onclick=async e=>{e.currentTarget.disabled=!0;try{const t={from:a("[data-id-from]").value.trim(),fromName:a("[data-id-fromname]").value.trim(),replyTo:a("[data-id-reply]").value.trim(),replyToName:a("[data-id-replyname]").value.trim(),signature:a("[data-id-signature]").value,accent:a("[data-id-accent]").value},s=await d("/api/admin/mail/identity",{method:"POST",body:JSON.stringify(t)});n(s.message||"Saved."),L()}catch(t){n(t.message,"err")}finally{e.currentTarget.disabled=!1}},a("[data-autofix]").onclick=async e=>{e.currentTarget.disabled=!0;try{const t=await d("/api/admin/mail/autofix",{method:"POST"});n(t.message||"Sender fixed."),L()}catch(t){n(t.message,"err")}finally{e.currentTarget.disabled=!1}},a("[data-add-sender]").onclick=async e=>{const t=a("[data-new-sender]").value.trim();if(t){e.currentTarget.disabled=!0;try{const s=await d("/api/admin/mail/sender",{method:"POST",body:JSON.stringify({email:t,name:a("[data-id-fromname]").value.trim()||"Assetpulse"})});n(s.message||"Sender added."),a("[data-new-sender]").value=""}catch(s){n(s.message,"err")}finally{e.currentTarget.disabled=!1}}};const R=()=>({audience:b.value,userId:b.value==="one"?+x.value:null,to:b.value==="single"?x.value.trim():null,subject:a("[data-subject]").value.trim(),headline:a("[data-headline]").value.trim(),preheader:a("[data-preheader]").value.trim(),blocksHtml:U(),buttonLabel:a("[data-btn-label]").value.trim(),buttonUrl:a("[data-btn-url]").value.trim(),signature:a("[data-id-signature]").value,attachments:h.map(e=>({id:e.id,url:e.url,name:e.name}))});a("[data-test]").onclick=async e=>{const t=R();if(!t.subject)return n("Add a subject first.","err");e.currentTarget.disabled=!0,a("[data-send-state]").textContent="Sending test\u2026";try{const s=await d("/api/admin/mail/test",{method:"POST",body:JSON.stringify({subject:t.subject,headline:t.headline,preheader:t.preheader,blocksHtml:t.blocksHtml,buttonLabel:t.buttonLabel,buttonUrl:t.buttonUrl,signature:t.signature})});n(s.message||"Test sent."),a("[data-send-state]").textContent="Test sent \u2014 check the inbox."}catch(s){n(s.message,"err"),a("[data-send-state]").textContent=s.message}finally{e.currentTarget.disabled=!1}};const z=()=>{a("[data-log]").innerHTML=S.slice(0,20).map(e=>`<div class="flex flex-wrap items-center justify-between gap-2 py-2 text-[11px]">
      <span class="text-muted">${M(e.created_at)}</span>
      <span class="truncate max-w-[190px]">${l(e.to_email)}</span>
      <span class="truncate max-w-[220px] text-muted">${l(e.subject)}</span>
      <span class="${e.status==="delivered"||e.status==="opened"?"badge-live":e.status==="rejected"?"badge-warn":"badge-on"}">${l(e.status)}</span>
      ${e.error?`<span class="w-full text-[10px] text-red-600">${l(e.error)}</span>`:""}
    </div>`).join("")||'<p class="py-2 text-[12px] text-muted">No sends yet.</p>'};z(),a("[data-sync]").onclick=async e=>{e.currentTarget.disabled=!0;try{const t=await d("/api/admin/email/sync",{method:"POST"});n(`Reconciled ${t.updated} message(s) against Brevo events.`),S=(await d("/api/admin/emails")).emails||[],z()}catch(t){n(t.message,"err")}finally{e.currentTarget.disabled=!1}},a("[data-send]").onclick=async e=>{const t=R();if(!t.subject)return n("Add a subject first.","err");if(!t.blocksHtml.replace(/<[^>]+>/g,"").trim()&&!t.buttonLabel)return n("Write a message first.","err");const s=b.options[b.selectedIndex].text;if(confirm(`Send \u201C${t.subject}\u201D to: ${s}?`)){e.currentTarget.disabled=!0,a("[data-send-state]").textContent="Sending\u2026";try{const i=await d("/api/admin/email",{method:"POST",body:JSON.stringify(t)}),m=`Sent ${i.sent}/${i.total}${i.failed?` \xB7 ${i.failed} failed`:""}`;n(m,i.sent?"ok":"err"),a("[data-send-state]").textContent=i.failures?.length?i.failures[0]:m,S=(await d("/api/admin/emails")).emails||[],z()}catch(i){n(i.message,"err"),a("[data-send-state]").textContent=i.message}finally{e.currentTarget.disabled=!1}}},p();
/* Telegram notice tool — send a notice to a user's Telegram chat (or email) */
try{const tg=document.createElement("div");tg.className="card p-4 mt-3";tg.innerHTML=`<h2 class="display text-[13.5px] font-bold">Telegram notice tool</h2><p class="mt-1 text-[11px] text-muted">Send a notice straight to a user's Telegram account (chat ID) or registered email. The message includes a LOGIN button.</p><div class="mt-2 grid gap-2 sm:grid-cols-3"><input class="field" data-tg-user placeholder="User ID (optional if chat ID given)" /><input class="field" data-tg-chat placeholder="Telegram chat ID (optional)" /><input class="field" data-tg-email placeholder="Email (optional)" /></div><input class="field mt-2" data-tg-title placeholder="Notice title" value="Notice from AssetPulse" /><textarea class="field mt-2 min-h-[80px]" data-tg-body placeholder="Write the notice message…"></textarea><div class="mt-2 flex items-center gap-2"><button type="button" class="btn btn-dark btn-sm" data-tg-send>Send Telegram / email notice</button><span class="text-[11px] text-muted" data-tg-state></span></div>`;g.appendChild(tg);const tq=s=>tg.querySelector(s);tq("[data-tg-send]").onclick=async()=>{const uid=Number(tq("[data-tg-user]").value||0);const chat=tq("[data-tg-chat]").value.trim(),em=tq("[data-tg-email]").value.trim();if(!uid&&!chat&&!em){n("Enter a user ID, Telegram chat ID or email.","err");return}const body=tq("[data-tg-body]").value.trim();if(!body){n("Write the notice message.","err");return}tq("[data-tg-send]").disabled=true;tq("[data-tg-state]").textContent="Sending…";try{let targetId=uid;if(!targetId){const r=await d("/api/admin/fix/search?q="+encodeURIComponent(chat||em));const u=(r.users||[])[0];if(u)targetId=+u.id}if(!targetId){n("User not found — enter the user ID.","err");return}const r=await d("/api/admin/notify-user",{method:"POST",body:JSON.stringify({userId:targetId,telegram:chat,email:em,title:tq("[data-tg-title]").value.trim(),body})});tq("[data-tg-state]").textContent=r.message||"Sent.";n(r.message||"Notice sent.")}catch(e){n(e.message,"err");tq("[data-tg-state]").textContent=e.message}finally{tq("[data-tg-send]").disabled=false}}}catch(_){}
}