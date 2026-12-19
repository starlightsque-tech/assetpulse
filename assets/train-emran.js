import{api as x,toast as p,esc as r}from"./app.js?v=71";const J=["Deposit","Withdrawal","Plans","Login","Bonus","Security","General"],ot=["English","Pidgin"],K="brain_disabled",C="assetpulse-zite@hotmail.com",I=[{id:"groq",label:"Groq (primary, default)",base:"https://api.groq.com/openai/v1",model:"openai/gpt-oss-120b",fallback:"openai/gpt-oss-20b",hint:"openai/gpt-oss-120b (primary), openai/gpt-oss-20b (fallback) \u2014 Groq API keys start with gsk_"},{id:"cerebras",label:"Cerebras (automatic backup)",base:"https://api.cerebras.ai/v1",model:"gpt-oss-120b",fallback:"qwen-3.8-27b",hint:"gpt-oss-120b (primary), qwen-3.8-27b (fallback) \u2014 used automatically when Groq is down"},{id:"openai",label:"OpenAI",base:"https://api.openai.com/v1",model:"gpt-4o",fallback:"gpt-4o-mini",hint:"gpt-4o (primary), gpt-4o-mini (fallback)"},{id:"grok",label:"Grok / xAI",base:"https://api.x.ai/v1",model:"grok-4",fallback:"grok-3-mini",hint:"grok-4, grok-3-mini"},{id:"openrouter",label:"OpenRouter",base:"https://openrouter.ai/api/v1",model:"openai/gpt-4o-mini",hint:"vendor/model ids"},{id:"deepseek",label:"DeepSeek",base:"https://api.deepseek.com/v1",model:"deepseek-chat",hint:"deepseek-chat, deepseek-reasoner"},{id:"custom",label:"Custom",base:"",model:"",hint:"any OpenAI-compatible /chat/completions"}],V=n=>{const t=String(n||"").toLowerCase();return t.includes("groq.com")?"groq":t.includes("cerebras.ai")?"cerebras":t.includes("x.ai")?"grok":t.includes("openrouter")?"openrouter":t.includes("deepseek")?"deepseek":t.includes("openai.com")?"openai":t?"custom":"groq"},_=n=>{const t=String(n&&n.message||"Request failed.").trim(),m=n&&n.status?` (HTTP ${n.status})`:"";return`${t}${m}`},H=n=>{const m=String(n||"General").split("\xB7").map(E=>E.trim()),f=J.find(E=>E.toLowerCase()===(m[0]||"").toLowerCase())||"General",w=(m[1]||"").toLowerCase()==="pidgin"?"Pidgin":"English";return{category:f,language:w}},z=(n,t)=>`${n}${t==="Pidgin"?" \xB7 Pidgin":""}`;export function parseTrainingFile(n){const t=String(n||"").replace(/\r\n?/g,`
`).trim();if(!t)return[];const m=[],f=(b,v)=>{const S=String(b||"").replace(/^\s*(?:\d+[.)]|[-*])\s*/,"").trim(),$=String(v||"").trim();S&&$&&m.push({question:S,answer:$})},w=t.split(`
`).filter(b=>/\|/.test(b));return w.length&&w.length>=t.split(/\n\s*\n/).length&&(w.forEach(b=>{const v=b.indexOf("|");f(b.slice(0,v),b.slice(v+1))}),m.length)||t.split(/\n\s*\n/).forEach(b=>{const v=b.match(/(?:^|\n)\s*(?:Q|Question)\s*[:.-]\s*([\s\S]*?)(?=\n\s*(?:A|Answer)\s*[:.-]|$)/i),S=b.match(/(?:^|\n)\s*(?:A|Answer)\s*[:.-]\s*([\s\S]*)$/i);if(v&&S){f(v[1],S[1]);return}const $=b.split(`
`).filter(D=>D.trim());$.length>=2&&f($[0],$.slice(1).join(`
`))}),m}function dt(){if(document.getElementById("te-styles"))return;const n=document.createElement("style");n.id="te-styles",n.textContent=`
  .te-switch{width:46px;height:26px;border-radius:999px;background:#cbd5e1;border:0;position:relative;flex:0 0 auto;cursor:pointer;transition:background .18s ease}
  .te-switch span{position:absolute;top:3px;left:3px;width:20px;height:20px;border-radius:999px;background:#fff;box-shadow:0 1px 3px rgba(15,23,42,.28);transition:left .18s ease}
  .te-switch.on{background:#16a34a}
  .te-switch.on span{left:23px}
  .te-pill{display:inline-flex;align-items:center;gap:4px;border-radius:999px;padding:2px 8px;font-size:10px;font-weight:600}
  .te-pill.cat{background:#eef4ff;color:#1a6def}
  .te-pill.ok{background:#dcfce7;color:#15803d}
  .te-pill.lang{background:#f1f5f9;color:#475569}
  .te-pill.off{background:#fef3c7;color:#92400e}
  .te-row{display:flex;align-items:flex-start;justify-content:space-between;gap:8px;padding:10px 0;border-bottom:1px solid var(--line,#e5e7eb)}
  .te-row:last-child{border-bottom:0}
  .te-drop{border:1.5px dashed #c7d2e0;border-radius:14px;padding:14px;text-align:center;background:#f8fafc;cursor:pointer}
  .te-drop.hot{border-color:#1a6def;background:#eef5ff}
  .te-big{min-height:110px}
  `,document.head.appendChild(n)}export async function renderTrainEmran(n){dt();const t={learnings:[],failed:[],stats:{},strict:!0,inbox:C,disabled:[],search:"",draft:{id:null,question:"",answer:"",category:"Deposit",language:"English"},fixDraft:{},upload:{name:"",pairs:[],busy:!1,done:0},busy:!1,notice:"",instr:[],instrVersion:0,instrDraft:{id:null,title:"",body:"",match:"",priority:100,active:!0},instrBusy:!1,ai:null,aiKey:"",aiBusy:!1,aiTest:null,aiPreset:"groq",aiError:"",crewai:null,crewaiBusy:!1,crewaiTest:null},m=(a,i,l)=>`<div class="rounded-xl border border-line bg-white p-3">
    <div class="text-[10px] uppercase tracking-wide text-muted">${r(a)}</div>
    <div class="display text-[19px] font-bold ${l||"text-ink"}">${r(String(i))}</div></div>`;async function f(){const[a,i,l,o]=await Promise.all([x("/api/admin/brain"),x("/api/admin/settings").catch(()=>({settings:[]})),x("/api/admin/emran-instructions").catch(u=>({__err:u})),x("/api/admin/emran-ai").catch(u=>({__err:u}))]);if(t.stats=a.stats||{},t.learnings=a.learnings||[],t.failed=a.failed||[],t.strict=t.stats.strict==null?!0:!!t.stats.strict,t.inbox=t.stats.inbox||C,l&&!l.__err?(t.instr=l.instructions||[],t.instrVersion=l.version||0):(t.instr=[],t.instrError=l&&l.__err?l.__err.message:""),o&&!o.__err){const u=(o.providers||[]).find(T=>T.primary)||(o.providers||[]).find(T=>T.name===o.primary_provider);t.ai={base_url:u&&u.base_url||o.base_url||"https://api.groq.com/openai/v1",model:u&&u.model||o.model||"openai/gpt-oss-120b",fallback_model:u&&u.fallback_model||o.fallback_model||"openai/gpt-oss-20b",key_set:!!o.key_set,key_source:o.key_source||"none",hint:o.key_hint||"",default_base_url:o.default_base_url||"https://api.groq.com/openai/v1",default_model:o.default_model||"openai/gpt-oss-120b",providers:o.providers||[],primary_provider:o.primary_provider||"groq",fault_provider:o.fault_provider||"none",crewai:o.crewai||null},t.crewai=o.crewai||null,t.aiPreset=V(t.ai.base_url)}else t.ai=null,t.aiError=o&&o.__err?o.__err.message:"";const g=(i.settings||[]).find(u=>u.key===K);try{t.disabled=g&&g.value?JSON.parse(g.value):[]}catch{t.disabled=[]}Array.isArray(t.disabled)||(t.disabled=[])}async function w(){const a=await x("/api/admin/emran-instructions");t.instr=a.instructions||[],t.instrVersion=a.version||0,t.instrError=""}async function E(){const a=t.instrDraft,i=String(a.title||"").trim(),l=String(a.body||"").trim();if(!i){p("Give the instruction a short title (for example: Never quote a payout date).","err");return}if(!l){p("Write what Emran must do or must never do.","err");return}if(!t.instrBusy){t.instrBusy=!0,t.instrError="",c();try{const o=await x("/api/admin/emran-instructions",{method:"POST",body:JSON.stringify({id:a.id?+a.id:0,title:i,body:l,match:String(a.match||"").trim(),priority:Number.isFinite(Number(a.priority))?Number(a.priority):100,active:a.active!==!1})});t.instrDraft={id:null,title:"",body:"",match:"",priority:a.priority,active:!0},t.instrError="",p(o.message||"Instruction saved \u2014 Emran follows it on the next message."),await w()}catch(o){t.instrError=`Instruction was NOT saved: ${_(o)}`,p(t.instrError,"err")}finally{t.instrBusy=!1}c()}}async function b(a,i){try{const l=await x("/api/admin/emran-instructions",{method:"POST",body:JSON.stringify(a)});t.instrError="",p(l.message||i||"Saved."),await w(),c()}catch(l){t.instrError=`${i||"Change"} failed: ${_(l)}`,p(t.instrError,"err"),c()}}async function v(a,i){const l=t.instr.map(u=>+u.id),o=l.indexOf(+a.id),g=o+i;o<0||g<0||g>=l.length||(l.splice(g,0,l.splice(o,1)[0]),await b({action:"reorder",ids:l},"Order saved."))}async function S(a){confirm(`Delete the instruction \u201C${a.title}\u201D? Emran stops following it immediately.`)&&(await b({action:"delete",id:+a.id},"Instruction deleted."),String(t.instrDraft.id)===String(a.id)&&(t.instrDraft={id:null,title:"",body:"",match:"",priority:100,active:!0}))}async function $(){if(!(!t.ai||t.aiBusy)){t.aiBusy=!0,t.aiTest=null,t.aiError="",c();try{const a={base_url:t.ai.base_url,model:t.ai.model,fallback_model:t.ai.fallback_model||""};(t.aiPreset==="groq"||t.aiPreset==="cerebras")&&(a.primary_provider=t.aiPreset),t.aiKey.trim()&&(a.api_key=t.aiKey.trim());const i=await x("/api/admin/emran-ai",{method:"POST",body:JSON.stringify(a)});t.aiKey="",p(i.message||"Emran AI engine saved."),await f()}catch(a){t.aiError=`AI engine was NOT saved: ${_(a)}`,p(t.aiError,"err")}finally{t.aiBusy=!1}c()}}async function D(){if(!t.crewaiBusy){t.crewaiBusy=!0,t.crewaiTest={state:"running"},c();try{const a=await x("/api/admin/emran-ai/crewai/test",{method:"POST",body:JSON.stringify({})});t.crewai=a.crewai||t.crewai,t.crewaiTest=a.ok?{state:"ok",message:a.message||"CrewAI bridge is reachable."}:{state:"err",message:a.message||"CrewAI bridge did not answer."},p(t.crewaiTest.message,a.ok?"ok":"err")}catch(a){t.crewaiTest={state:"err",message:_(a)},p(`CrewAI test failed: ${_(a)}`,"err")}finally{t.crewaiBusy=!1}c()}}async function N(a){if(!(!t.ai||t.aiBusy)){t.aiBusy=!0,t.aiTest={state:"running",provider:a||"auto"},c();try{const i=await x("/api/admin/emran-ai/test",{method:"POST",body:JSON.stringify({provider:a||"auto"})}),l=(i.results||[]).find(o=>o.ok)||(i.results||[])[0]||{};t.aiTest=i.ok?{state:"ok",latency:i.latency_ms,model:i.model,sample:i.sample||"",status:i.status||200,provider:l.provider||a||"auto"}:{state:"err",error:i.error||"The provider did not answer.",status:i.status||0,provider:l.provider||a||"auto"},p(i.ok?`Connected \u2014 answered in ${i.latency_ms} ms.`:`Test failed (${i.status?"HTTP "+i.status:"no answer"}): ${i.error||"the provider refused the request"}`,i.ok?"ok":"err")}catch(i){t.aiTest={state:"err",error:_(i),status:i.status||0},p(`Test failed: ${_(i)}`,"err")}finally{t.aiBusy=!1}c()}}const k=()=>{const a=t.learnings.map(l=>({...l,enabled:!0})),i=t.disabled.map(l=>({...l,enabled:!1,hits:0,source:l.source||"disabled"}));return[...a,...i]},Y=()=>{const a=t.search.trim().toLowerCase();return a?k().filter(i=>`${i.question} ${i.answer} ${i.topic||""} ${i.category||""}`.toLowerCase().includes(a)):k()},O=()=>k().length,X=()=>{if(t.stats.fixed!=null)return t.stats.fixed;const a=(t.failed||[]).filter(l=>l.status&&l.status!=="open").length,i=t.learnings.filter(l=>/fix|failed/i.test(String(l.source||""))).length;return Math.max(a,i)},Z=()=>{if(t.stats.solvedPct!=null)return Math.round(Number(t.stats.solvedPct)||0);const a=Number(t.stats.answers||0),i=Number(t.stats.openFailed||0);return a?Math.max(0,Math.min(100,Math.round((a-i)/a*100))):100};async function h(a,i){return x("/api/admin/brain",{method:"POST",body:JSON.stringify({action:a,...i})})}async function A(){await x("/api/admin/settings",{method:"POST",body:JSON.stringify({key:K,value:JSON.stringify(t.disabled)})})}async function tt(){const a=t.draft,i=a.question.trim(),l=a.answer.trim();if(!i||!l){p("Write both the question and the correct answer.","err");return}if(!t.busy){t.busy=!0,c();try{if(a.id){const g=k().find(u=>String(u.id)===String(a.id));try{await h("delete-learning",{id:+a.id})}catch{}if(g&&g.enabled===!1){t.disabled=t.disabled.filter(u=>String(u.id)!==String(a.id));try{await A()}catch{}}}const o=await h("train",{question:i,answer:l,topic:z(a.category,a.language)});t.notice=o.message||"Emran learned it. It now answers this exact question first.",p(t.notice),t.draft={id:null,question:"",answer:"",category:a.category,language:a.language},await f()}catch(o){p(o.message,"err")}t.busy=!1,c()}}async function et(a){if(confirm("Disable this training? Emran will stop using this answer until you enable it again."))try{await h("delete-learning",{id:+a.id}),t.disabled=t.disabled.filter(i=>String(i.id)!==String(a.id)),t.disabled.push({id:a.id,question:a.question,answer:a.answer,topic:a.topic||"",source:"disabled",disabled_at:new Date().toISOString()}),await A(),p("Training disabled."),await f(),c()}catch(i){try{await h("train",{question:a.question,answer:a.answer,topic:a.topic||""})}catch{}p("Could not disable safely, so the training was kept. "+i.message,"err");try{await f(),c()}catch{}}}async function at(a){try{await h("train",{question:a.question,answer:a.answer,topic:a.topic||""}),t.disabled=t.disabled.filter(i=>String(i.id)!==String(a.id));try{await A()}catch{}p("Training enabled \u2014 Emran is using it again."),await f(),c()}catch(i){p(i.message,"err")}}async function it(a){if(confirm("Delete this training for good?"))try{a.enabled!==!1&&await h("delete-learning",{id:+a.id}),t.disabled=t.disabled.filter(i=>String(i.id)!==String(a.id));try{await A()}catch{}p("Training deleted."),String(t.draft.id)===String(a.id)&&(t.draft={id:null,question:"",answer:"",category:"Deposit",language:"English"}),await f(),c()}catch(i){p(i.message,"err")}}async function st(a){t.strict=a,c();try{await h("settings",{strict:a,inbox:t.inbox||C}),p(a?"Strict Mode ON \u2014 Emran will hand over instead of guessing.":"Strict Mode off \u2014 Emran may ask a clarifying question.")}catch(i){t.strict=!a,c(),p(i.message,"err")}}async function rt(a){const i=String(t.fixDraft[a.id]||"").trim();if(!i){p("Type the correct answer first.","err");return}try{const l=await h("fix",{failedId:+a.id,question:a.question||"",answer:i,topic:a.topic||"General"});p(l.message||"Fixed \u2014 Emran learned the correct answer."),delete t.fixDraft[a.id],await f(),c()}catch(l){p(l.message,"err")}}async function nt(){if(!t.upload.pairs.length||t.upload.busy)return;t.upload.busy=!0,t.upload.done=0,c();const a=t.draft;for(const l of t.upload.pairs){try{await h("train",{question:l.question,answer:l.answer,topic:z(a.category,a.language)}),t.upload.done+=1}catch{}c()}t.upload.busy=!1;const i=t.upload.done;t.notice=`Imported ${i} of ${t.upload.pairs.length} Q&A pairs.`,p(t.notice),t.upload={name:"",pairs:[],busy:!1,done:0},await f(),c()}function c(){if(!n||!document.body.contains(n))return;const a=Y(),i=t.draft,l=Z(),o=t.disabled.length,g=t.failed.filter(e=>!e.status||e.status==="open");n.innerHTML=`
    <div class="space-y-3">
      <div class="card p-4">
        <div class="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h2 class="display text-[15px] font-bold">Train Emran</h2>
            <p class="mt-1 text-[11px] leading-relaxed text-muted">This is Emran's brain. Anything you save here is used <b>first</b> on the very next question \u2014 it overrides the old answer for the same question, in the web chat and the Telegram bot.</p>
          </div>
          <div class="flex gap-1">
            <button class="btn btn-ghost btn-sm" data-refresh>Refresh</button>
            <a class="btn btn-ghost btn-sm" href="/admin?tab=brain">Brain Box</a>
          </div>
        </div>
        <div class="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
          ${m("Total trainings",O())}
          ${m("Failed fixed",X(),"text-green")}
          ${m("Accuracy",l+"%",l>=80?"text-green":"text-amber-600")}
          ${m("Disabled",o,o?"text-amber-600":"text-muted")}
        </div>
        ${t.notice?`<div class="mt-3 rounded-lg bg-[#e7f8f0] px-3 py-2 text-[11px] text-[#0f7a52]">${r(t.notice)}</div>`:""}
      </div>

      <div class="card p-4">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div class="min-w-0">
            <h3 class="display text-[13px] font-bold">Strict Mode</h3>
            <p class="mt-0.5 text-[10.5px] leading-relaxed text-muted">When ON, Emran never guesses. If the question is not in the brain or the FAQs it says <i>\u201CI want to give you correct info, let me forward to human team\u201D</i> and opens a ticket.</p>
          </div>
          <div class="flex items-center gap-2">
            <span class="text-[11px] font-semibold ${t.strict?"text-green":"text-muted"}" data-strict-label>${t.strict?"ON":"OFF"}</span>
            <button class="te-switch ${t.strict?"on":""}" data-strict role="switch" aria-checked="${t.strict}" aria-label="Strict Mode"><span></span></button>
          </div>
        </div>
      </div>

      <div class="card p-4" id="te-ai-engine">
        <div class="flex flex-wrap items-start justify-between gap-2">
          <div class="min-w-0">
            <h3 class="display text-[13px] font-bold">Emran AI engine</h3>
            <p class="mt-1 text-[10.5px] leading-relaxed text-muted">CrewAI is Emran's primary answer engine and runs on Cloudflare Workers AI. The settings below are the native fallback engine used only if the bridge is unreachable. Money flows (deposit/withdrawal review, reversal, guided steps) never use either model.</p>
          </div>
          <span class="te-pill ${t.crewai&&t.crewai.reachable?"ok":"off"}">${t.crewai&&t.crewai.reachable?"CrewAI online":"CrewAI offline"}</span>
        </div>
        ${(()=>{const e=t.crewai,s=e&&e.provider==="workers-ai"?"Cloudflare Workers AI":e&&e.provider?String(e.provider):"not reported",d=e&&e.reachable===!0;return`<div class="mt-3 rounded-xl border border-line bg-page/40 p-3" id="te-crewai">
            <div class="flex flex-wrap items-start justify-between gap-2">
              <div class="min-w-0">
                <div class="text-[11.5px] font-bold">CrewAI bridge \xB7 Emran support worker</div>
                <p class="mt-0.5 text-[10.5px] leading-relaxed text-muted">${e&&e.url_set?`Connected to <b>${r(e.url_hint||"bridge")}</b> \xB7 LLM: <b>${r(s)}</b>${e.model?` \xB7 <code>${r(e.model)}</code>`:""}`:"The bridge URL is not configured on the app Worker yet."}</p>
              </div>
              <span class="te-pill ${d?"ok":"off"}">${d?"reachable":e&&e.reachable===!1?"unreachable":"not checked"}</span>
            </div>
            <div class="mt-1.5 flex flex-wrap items-center gap-2 text-[10px] text-muted">
              <span>secret: <b>${e&&e.secret_set?"set":"missing"}</b></span>
              ${e&&e.service?`<span>service: <b>${r(e.service)}</b></span>`:""}
              ${e&&e.checked_at?`<span>checked: ${r(String(e.checked_at).replace("T"," ").slice(0,19))} UTC</span>`:""}
            </div>
            <div class="mt-2 flex flex-wrap items-center gap-2">
              <button class="btn btn-ghost btn-sm" data-crewai-test ${t.crewaiBusy?"disabled":""}>${t.crewaiBusy?"Testing\u2026":"Test CrewAI bridge"}</button>
              ${t.crewaiTest?`<span class="text-[10.5px] ${t.crewaiTest.state==="ok"?"text-green":t.crewaiTest.state==="err"?"text-[#b42318]":"text-muted"}">${r(t.crewaiTest.message||"")}</span>`:""}
            </div>
          </div>`})()}
        <div class="mt-4 flex flex-wrap items-start justify-between gap-2">
          <div class="min-w-0">
            <h4 class="display text-[12px] font-bold">Native fallback engine</h4>
            <p class="mt-0.5 text-[10px] leading-relaxed text-muted">Used only when the CrewAI bridge is unavailable. Any OpenAI-compatible <code>/chat/completions</code> provider works.</p>
          </div>
          <span class="te-pill ${t.ai&&t.ai.key_set?"ok":"off"}">${t.ai&&t.ai.key_set?"key set":"no key \u2014 rules only"}</span>
        </div>
        ${t.ai?`
        <div class="mt-2 grid gap-2 sm:grid-cols-2">
          <div class="sm:col-span-2">
            <label class="field-label" for="te-ai-preset">Provider</label>
            <select class="field text-[12px]" id="te-ai-preset" data-ai-preset>
              ${I.map(e=>`<option value="${e.id}" ${t.aiPreset===e.id?"selected":""}>${e.label}</option>`).join("")}
            </select>
            <p class="mt-1 text-[10px] text-muted">Choosing a provider fills the base URL and a suggested model. You still paste your own key.</p>
          </div>
          <div>
            <label class="field-label" for="te-ai-base">Base URL</label>
            <input class="field text-[12px]" id="te-ai-base" data-ai="base_url" placeholder="https://api.groq.com/openai/v1" value="${r(t.ai.base_url)}" />
          </div>
          <div>
            <label class="field-label" for="te-ai-model">Model</label>
            <input class="field text-[12px]" id="te-ai-model" data-ai="model" placeholder="llama-3.3-70b-versatile" value="${r(t.ai.model)}" />
            <p class="mt-1 text-[10px] text-muted">${r((I.find(e=>e.id===t.aiPreset)||I[0]).hint||"")}</p>
          </div>
          <div>
            <label class="field-label" for="te-ai-fallback">Fallback model</label>
            <input class="field text-[12px]" id="te-ai-fallback" data-ai="fallback_model" placeholder="openai/gpt-oss-20b" value="${r(t.ai.fallback_model||"")}" />
            <p class="mt-1 text-[10px] text-muted">Used when the primary model is unavailable or rate-limited.</p>
          </div>
          <div class="sm:col-span-2">
            <label class="field-label" for="te-ai-key">API key <span class="text-muted">(write-only)</span></label>
            <input class="field text-[12px]" id="te-ai-key" data-ai="api_key" type="password" autocomplete="new-password" spellcheck="false" placeholder="${t.ai.key_set?"A key is saved \u2014 paste a new one to replace it":"Paste the provider API key"}" value="${r(t.aiKey)}" />
            <p class="mt-1 text-[10px] leading-relaxed text-muted">${t.ai.key_set?`Key set (${r(t.ai.key_source==="env"?"from the server environment":"saved in settings")}${t.ai.hint?`, ${r(t.ai.hint)}`:""}). It is never shown again.`:"No key saved. Paste one and press Save to switch Emran onto the model."}</p>
          </div>
        </div>
        ${t.ai.providers&&t.ai.providers.length?`<div class="mt-4 overflow-x-auto rounded-xl border border-line">
          <table class="w-full text-left text-[10.5px]">
            <thead class="bg-page text-muted"><tr>
              <th class="px-2.5 py-1.5 font-semibold">Provider</th>
              <th class="px-2.5 py-1.5 font-semibold">Model / fallback</th>
              <th class="px-2.5 py-1.5 font-semibold">Key</th>
              <th class="px-2.5 py-1.5 font-semibold">State</th>
              <th class="px-2.5 py-1.5 font-semibold">Latency</th>
              <th class="px-2.5 py-1.5 font-semibold"></th>
            </tr></thead>
            <tbody>
              ${t.ai.providers.map(e=>{const s=e.state==="down",d=e.state==="active",y=s?"bg-[#fdecea] text-[#b42318]":d?"bg-[#e7f8f0] text-[#0f7a52]":"bg-[#f1f5f9] text-[#475569]";return`<tr class="border-t border-line align-top ${d?"bg-[#f4fbf8]":""}">
                  <td class="px-2.5 py-2"><b>${r(e.name)}</b>${e.primary?' <span class="te-pill ok">primary</span>':""}${e.faulted?' <span class="te-pill off">fault injected</span>':""}<div class="text-[9.5px] text-muted">${r(e.base_url||"")}</div></td>
                  <td class="px-2.5 py-2">${r(e.model||"")}<div class="text-[9.5px] text-muted">fallback: ${r(e.fallback_model||"\u2014")}</div></td>
                  <td class="px-2.5 py-2">${e.key_set?`<b>set</b><div class="text-[9.5px] text-muted">${r(e.key_hint||"")}</div>`:'<span class="text-[#b42318]">missing</span>'}</td>
                  <td class="px-2.5 py-2"><span class="inline-block rounded-full px-2 py-0.5 font-bold ${y}">${r(e.state)}</span>${s&&e.cooldown_until?`<div class="text-[9.5px] text-muted">until ${r(String(e.cooldown_until).slice(11,19))} UTC</div>`:""}${s&&e.last_error?`<div class="text-[9.5px] text-[#b42318]">${r(String(e.last_error).slice(0,90))}</div>`:""}</td>
                  <td class="px-2.5 py-2">${e.latency_ms?r(String(e.latency_ms))+" ms":"\u2014"}<div class="text-[9.5px] text-muted">${r(e.last_ok_at?"ok "+String(e.last_ok_at).slice(11,19)+" UTC":"not tested")}</div></td>
                  <td class="px-2.5 py-2"><button class="btn btn-ghost btn-sm" data-ai-provider-test="${r(e.name)}" ${t.aiBusy?"disabled":""}>Test</button></td>
                </tr>`}).join("")}
            </tbody>
          </table>
        </div>`:""}
        ${t.aiError?`<div class="mt-2 rounded-lg bg-[#fdecea] px-3 py-2 text-[11px] text-[#b42318]">${r(t.aiError)}</div>`:""}
        <div class="mt-3 flex flex-wrap items-center gap-2">
          <button class="btn btn-blue" data-ai-save ${t.aiBusy?"disabled":""}>${t.aiBusy?"Working\u2026":"Save AI engine"}</button>
          <button class="btn btn-ghost" data-ai-test ${t.aiBusy?"disabled":""}>Test connection</button>
          <span class="text-[10.5px] text-muted">Test sends a single \u201Cping\u201D to the provider.</span>
        </div>
        ${t.aiTest?`<div class="mt-2 rounded-lg px-3 py-2 text-[11px] ${t.aiTest.state==="ok"?"bg-[#e7f8f0] text-[#0f7a52]":t.aiTest.state==="err"?"bg-[#fdecea] text-[#b42318]":"bg-[#eef4ff] text-[#1a6def]"}">${t.aiTest.state==="running"?"Testing the provider\u2026":t.aiTest.state==="ok"?`${r(String(t.aiTest.provider||"auto").toUpperCase())} connected \u2014 model <b>${r(t.aiTest.model||"")}</b> answered in <b>${r(String(t.aiTest.latency))} ms</b>${t.aiTest.sample?` (\u201C${r(String(t.aiTest.sample).slice(0,60))}\u201D)`:""}.`:`Test failed \u2014 ${r(String(t.aiTest.error||"").slice(0,220))}`}</div>`:""}`:`<div class="mt-3 rounded-lg bg-[#fef3c7] px-3 py-2 text-[11px] text-[#92400e]">AI settings could not be loaded${t.aiError?`: ${r(t.aiError)}`:""}. Emran still answers from the rule engine.</div>`}
      </div>

      <div class="card p-4" id="te-instructions">
        <div class="flex flex-wrap items-start justify-between gap-2">
          <div class="min-w-0">
            <h3 class="display text-[13px] font-bold">Do's &amp; don'ts for Emran</h3>
            <p class="mt-1 text-[10.5px] leading-relaxed text-muted">Standing instructions every reply must obey \u2014 the highest authority in Emran's prompt, above the FAQs and the learned answers. Order matters: the list is applied top to bottom. Example: <i>\u201CNever quote a payout date. Tell the investor the payout team confirms it.\u201D</i></p>
          </div>
          <span class="te-pill ${t.instr.length?"ok":"off"}">${t.instr.length} saved \xB7 v${r(String(t.instrVersion||0))}</span>
        </div>
        ${t.instrError?`<div class="mt-2 rounded-lg bg-[#fdecea] px-3 py-2 text-[11px] text-[#b42318]">${r(t.instrError)}</div>`:""}
        <div class="mt-3 rounded-xl border border-line bg-page/40 p-3">
          <div class="text-[11.5px] font-bold">${t.instrDraft.id?"Edit instruction":"Add an instruction"}</div>
          <div class="mt-2 grid gap-2 sm:grid-cols-2">
            <div class="sm:col-span-2">
              <label class="field-label" for="te-ins-title">Title</label>
              <input class="field text-[12px]" id="te-ins-title" data-ins="title" maxlength="120" placeholder="e.g. Never quote a payout date" value="${r(t.instrDraft.title)}" />
            </div>
            <div class="sm:col-span-2">
              <label class="field-label" for="te-ins-body">Instruction (what Emran must do / must never do)</label>
              <textarea class="field text-[12px]" id="te-ins-body" data-ins="body" rows="3" maxlength="4000" placeholder="Write the rule exactly as Emran must follow it\u2026">${r(t.instrDraft.body)}</textarea>
            </div>
            <div>
              <label class="field-label" for="te-ins-match">Only when the message mentions <span class="text-muted">(optional, comma separated)</span></label>
              <input class="field text-[12px]" id="te-ins-match" data-ins="match" maxlength="300" placeholder="payout, withdrawal date" value="${r(t.instrDraft.match)}" />
            </div>
            <div>
              <label class="field-label" for="te-ins-priority">Priority <span class="text-muted">(lower = earlier)</span></label>
              <input class="field text-[12px] numeric" id="te-ins-priority" data-ins="priority" type="number" min="1" max="9999" step="1" value="${r(String(t.instrDraft.priority==null?100:t.instrDraft.priority))}" />
            </div>
          </div>
          <div class="mt-2 flex flex-wrap items-center gap-2">
            <button class="btn btn-dark btn-sm" data-ins-save ${t.instrBusy?"disabled":""}>${t.instrBusy?"Saving\u2026":t.instrDraft.id?"Save instruction":"Add instruction"}</button>
            ${t.instrDraft.id?'<button class="btn btn-ghost btn-sm" data-ins-cancel>Cancel edit</button>':""}
            <span class="text-[10px] text-muted">Live on Emran's next message.</span>
          </div>
        </div>
        <div class="mt-2">
          ${t.instr.length?t.instr.map((e,s)=>`<div class="te-row ${Number(e.active)===1?"":"opacity-60"}">
            <div class="min-w-0 flex-1">
              <div class="flex flex-wrap items-center gap-1.5">
                <span class="te-pill lang">#${s+1}</span>
                <span class="te-pill cat">priority ${r(String(e.priority==null?100:e.priority))}</span>
                ${Number(e.active)===1?'<span class="te-pill ok">active</span>':'<span class="te-pill off">paused</span>'}
                ${e.match?`<span class="te-pill lang">only: ${r(String(e.match).slice(0,60))}</span>`:""}
              </div>
              <div class="mt-1 text-[11.5px] font-semibold">${r(e.title)}</div>
              <div class="mt-0.5 text-[10.5px] leading-relaxed text-muted">${r(String(e.body||"").slice(0,200))}${String(e.body||"").length>200?"\u2026":""}</div>
              <div class="mt-0.5 text-[9.5px] text-muted">${e.updated_by?`by ${r(e.updated_by)} \xB7 `:""}${r(e.updated_at||"")}</div>
            </div>
            <div class="flex shrink-0 flex-wrap justify-end gap-1">
              <button class="btn btn-ghost btn-sm" data-ins-up="${r(String(e.id))}" ${s===0?"disabled":""} title="Move up">\u2191</button>
              <button class="btn btn-ghost btn-sm" data-ins-down="${r(String(e.id))}" ${s===t.instr.length-1?"disabled":""} title="Move down">\u2193</button>
              <button class="btn btn-ghost btn-sm" data-ins-edit="${r(String(e.id))}">Edit</button>
              <button class="btn btn-ghost btn-sm ${Number(e.active)===1?"":"text-green"}" data-ins-toggle="${r(String(e.id))}">${Number(e.active)===1?"Disable":"Enable"}</button>
              <button class="btn btn-ghost btn-sm text-red-600" data-ins-del="${r(String(e.id))}">Delete</button>
            </div>
          </div>`).join(""):`<p class="py-3 text-[11.5px] text-muted">No instructions yet. Add the first do or don't above \u2014 until then Emran follows the FAQs and trained answers only.</p>`}
        </div>
      </div>

        <div class="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h3 class="display text-[13px] font-bold">${i.id?"Edit training":"Train Emran \u2014 paste question and correct answer"}</h3>
            <p class="mt-1 text-[10.5px] text-muted">${i.id?"Saving replaces the old answer for this question.":"Type it exactly the way an investor would ask it."}</p>
          </div>
          ${i.id?'<button class="btn btn-ghost btn-sm" data-cancel-edit>Cancel edit</button>':""}
        </div>
        <div class="mt-2 grid gap-2 sm:grid-cols-2">
          <div class="sm:col-span-2">
            <label class="field-label" for="te-q">Question</label>
            <textarea class="field te-big text-[12px]" id="te-q" data-f="question" placeholder="e.g. My deposit is not showing after I sent crypto">${r(i.question)}</textarea>
          </div>
          <div class="sm:col-span-2">
            <label class="field-label" for="te-a">Correct answer</label>
            <textarea class="field te-big text-[12px]" id="te-a" data-f="answer" placeholder="Write the exact answer Emran must give\u2026">${r(i.answer)}</textarea>
          </div>
          <div>
            <label class="field-label" for="te-cat">Category</label>
            <select class="field" id="te-cat" data-f="category">${J.map(e=>`<option value="${e}" ${i.category===e?"selected":""}>${e}</option>`).join("")}</select>
          </div>
          <div>
            <label class="field-label" for="te-lang">Language</label>
            <select class="field" id="te-lang" data-f="language">${ot.map(e=>`<option value="${e}" ${i.language===e?"selected":""}>${e}</option>`).join("")}</select>
          </div>
        </div>
        <div class="mt-3 flex flex-wrap items-center gap-2">
          <button class="btn btn-blue" data-save ${t.busy?"disabled":""}>${t.busy?"Training\u2026":i.id?"Save & retrain Emran":"Save & Train Emran"}</button>
          <span class="text-[10.5px] text-muted">Used on the very next question.</span>
        </div>
      </div>

      <div class="card p-4">
        <h3 class="display text-[13px] font-bold">Upload training file</h3>
        <p class="mt-1 text-[10.5px] leading-relaxed text-muted">Drop a .txt with your Q&amp;A. Accepted: <b>Q:</b>/<b>A:</b> pairs, <b>question | answer</b> lines, or a question line followed by its answer \u2014 one blank line between pairs. Category and language above are applied to every pair.</p>
        <input type="file" accept=".txt,text/plain" data-file hidden />
        <div class="te-drop mt-2" data-drop>
          <div class="text-[12px] font-semibold">${t.upload.name?r(t.upload.name):"Tap to choose a .txt file"}</div>
          <div class="mt-0.5 text-[10.5px] text-muted">${t.upload.pairs.length?`${t.upload.pairs.length} Q&A pairs found`:"or drop the file here"}</div>
        </div>
        ${t.upload.pairs.length?`<div class="mt-2 max-h-[180px] overflow-y-auto rounded-lg border border-line">
          ${t.upload.pairs.slice(0,40).map((e,s)=>`<div class="border-b border-line px-2 py-1.5 text-[10.5px] ${s===t.upload.done-1?"bg-[#e7f8f0]":""}">
            <b>${r(e.question.slice(0,90))}</b><div class="text-muted">${r(e.answer.slice(0,110))}</div></div>`).join("")}
          ${t.upload.pairs.length>40?`<div class="px-2 py-1.5 text-[10px] text-muted">\u2026and ${t.upload.pairs.length-40} more</div>`:""}
        </div>`:""}
        <div class="mt-2 flex flex-wrap items-center gap-2">
          <button class="btn btn-dark btn-sm" data-import ${t.upload.busy||!t.upload.pairs.length?"disabled":""}>${t.upload.busy?`Training ${t.upload.done}/${t.upload.pairs.length}\u2026`:`Train Emran on ${t.upload.pairs.length||0} answer${t.upload.pairs.length===1?"":"s"}`}</button>
          ${t.upload.pairs.length?'<button class="btn btn-ghost btn-sm" data-clear-file>Clear</button>':""}
        </div>
      </div>

      <div class="card p-4">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 class="display text-[13px] font-bold">All trainings</h3>
            <p class="text-[10.5px] text-muted">${O()} total \xB7 ${t.learnings.length} live \xB7 ${o} disabled</p>
          </div>
          <div class="w-full sm:w-[260px]">
            <input class="field text-[11.5px]" data-search placeholder="Search question, answer, category\u2026" value="${r(t.search)}" />
          </div>
        </div>
        <div class="mt-2">
          ${a.length?a.map(e=>{const s=H(e.topic);return`<div class="te-row ${e.enabled===!1?"opacity-70":""}">
              <div class="min-w-0 flex-1">
                <div class="flex flex-wrap items-center gap-1.5">
                  <span class="te-pill cat">${r(s.category)}</span>
                  <span class="te-pill lang">${r(s.language)}</span>
                  ${e.enabled===!1?'<span class="te-pill off">disabled</span>':""}
                  ${e.hits?`<span class="text-[9.5px] text-muted">used ${e.hits}\xD7</span>`:""}
                </div>
                <div class="mt-1 text-[11.5px] font-semibold">${r(e.question)}</div>
                <div class="mt-0.5 text-[10.5px] leading-relaxed text-muted">${r(String(e.answer||"").slice(0,190))}${String(e.answer||"").length>190?"\u2026":""}</div>
              </div>
              <div class="flex shrink-0 flex-wrap justify-end gap-1">
                <button class="btn btn-ghost btn-sm" data-edit="${r(e.id)}">Edit</button>
                ${e.enabled===!1?`<button class="btn btn-ghost btn-sm text-green" data-enable="${r(e.id)}">Enable</button>`:`<button class="btn btn-ghost btn-sm" data-disable="${r(e.id)}">Disable</button>`}
                <button class="btn btn-ghost btn-sm text-red-600" data-del="${r(e.id)}">Delete</button>
              </div>
            </div>`}).join(""):'<p class="py-3 text-[11.5px] text-muted">No training matches that search.</p>'}
        </div>
      </div>

      <div class="card p-4">
        <div class="flex items-center justify-between gap-2">
          <div>
            <h3 class="display text-[13px] font-bold">Failed answers</h3>
            <p class="text-[10.5px] text-muted">Questions investors rated \u{1F44E} or that Emran could not answer. Fix one and it becomes a training instantly.</p>
          </div>
          <span class="badge-warn">${g.length} open</span>
        </div>
        <div class="mt-2 space-y-2">
          ${t.failed.length?t.failed.map(e=>`<div class="rounded-xl border border-line p-3 ${e.status&&e.status!=="open"?"opacity-70":""}">
            <div class="text-[11.5px] font-semibold">${r(e.question||"Message")}</div>
            <div class="mt-0.5 text-[10.5px] text-muted">${r(String(e.answer||"").slice(0,240))}</div>
            <div class="mt-1 flex flex-wrap items-center gap-2 text-[10px] text-muted">
              <span>@${r(e.username||"user")}</span>
              <span>${r(e.created_at||"")}</span>
              <span class="${!e.status||e.status==="open"?"text-amber-600":"text-green"}">${r(e.status||"open")}</span>
            </div>
            ${!e.status||e.status==="open"?`<div class="mt-2">
              <textarea class="field text-[11px]" rows="2" data-fix="${r(e.id)}" placeholder="Type the correct answer Emran should have given\u2026">${r(t.fixDraft[e.id]||"")}</textarea>
              <div class="mt-1 flex gap-2">
                <button class="btn btn-blue btn-sm" data-fix-save="${r(e.id)}">Save & teach Emran</button>
                <button class="btn btn-ghost btn-sm" data-dismiss="${r(e.id)}">Dismiss</button>
              </div>
            </div>`:""}
          </div>`).join(""):'<p class="text-[11.5px] text-muted">No failed answers. Emran is doing well. \u{1F44D}</p>'}
        </div>
      </div>
    </div>`,n.querySelector("[data-refresh]").onclick=async()=>{t.notice="";try{await f(),c()}catch(e){p(e.message,"err")}},n.querySelector("[data-strict]").onclick=()=>st(!t.strict),n.querySelectorAll("[data-ai]").forEach(e=>{const s=e.dataset.ai;s!=="base_url"&&(e.oninput=()=>{s==="api_key"?t.aiKey=e.value:t.ai&&(t.ai[s]=e.value)})});const u=n.querySelector("[data-ai-preset]");u&&(u.onchange=()=>{t.aiPreset=u.value;const e=I.find(s=>s.id===t.aiPreset);if(e&&e.id!=="custom"){t.ai.base_url=e.base,t.ai.model=e.model,t.ai.fallback_model=e.fallback||"";const s=n.querySelector("#te-ai-base"),d=n.querySelector("#te-ai-model"),y=n.querySelector("#te-ai-fallback");s&&(s.value=e.base),d&&(d.value=e.model),y&&(y.value=e.fallback||"")}T()});const T=()=>{const e=n.querySelector("#te-ai-base");e&&(e.oninput=()=>{t.ai.base_url=e.value;const s=n.querySelector("[data-ai-preset]");t.aiPreset=V(e.value),s&&(s.value=t.aiPreset)})};T();const B=n.querySelector("[data-crewai-test]");B&&(B.onclick=D);const L=n.querySelector("[data-ai-save]");L&&(L.onclick=$);const j=n.querySelector("[data-ai-test]");j&&(j.onclick=()=>N("auto")),n.querySelectorAll("[data-ai-provider-test]").forEach(e=>{e.onclick=()=>N(e.dataset.aiProviderTest)}),n.querySelectorAll("[data-ins]").forEach(e=>{e.oninput=()=>{t.instrDraft[e.dataset.ins]=e.value},e.onchange=()=>{t.instrDraft[e.dataset.ins]=e.value}});const F=n.querySelector("[data-ins-save]");F&&(F.onclick=E);const M=n.querySelector("[data-ins-cancel]");M&&(M.onclick=()=>{t.instrDraft={id:null,title:"",body:"",match:"",priority:100,active:!0},c()}),n.querySelectorAll("[data-ins-edit]").forEach(e=>e.onclick=()=>{const s=t.instr.find(y=>String(y.id)===e.dataset.insEdit);if(!s)return;t.instrDraft={id:s.id,title:s.title||"",body:s.body||"",match:s.match||"",priority:s.priority==null?100:s.priority,active:Number(s.active)===1},c();const d=n.querySelector("#te-instructions");d&&d.scrollIntoView({block:"start",behavior:"smooth"})}),n.querySelectorAll("[data-ins-toggle]").forEach(e=>e.onclick=()=>{const s=t.instr.find(d=>String(d.id)===e.dataset.insToggle);s&&b({action:"toggle",id:+s.id,active:Number(s.active)===1?0:1})}),n.querySelectorAll("[data-ins-del]").forEach(e=>e.onclick=()=>{const s=t.instr.find(d=>String(d.id)===e.dataset.insDel);s&&S(s)}),n.querySelectorAll("[data-ins-up]").forEach(e=>e.onclick=()=>{const s=t.instr.find(d=>String(d.id)===e.dataset.insUp);s&&v(s,-1)}),n.querySelectorAll("[data-ins-down]").forEach(e=>e.onclick=()=>{const s=t.instr.find(d=>String(d.id)===e.dataset.insDown);s&&v(s,1)}),n.querySelectorAll("[data-f]").forEach(e=>{e.oninput=()=>{t.draft[e.dataset.f]=e.value},e.onchange=()=>{t.draft[e.dataset.f]=e.value}}),n.querySelector("[data-save]").onclick=tt;const U=n.querySelector("[data-cancel-edit]");U&&(U.onclick=()=>{t.draft={id:null,question:"",answer:"",category:t.draft.category,language:t.draft.language},c()});const P=n.querySelector("[data-search]");P.oninput=()=>{t.search=P.value;const e=P.selectionStart;c();const s=n.querySelector("[data-search]");if(s){s.focus();try{s.setSelectionRange(e,e)}catch{}}},n.querySelectorAll("[data-edit]").forEach(e=>e.onclick=()=>{const s=k().find(lt=>String(lt.id)===e.dataset.edit);if(!s)return;const d=H(s.topic);t.draft={id:s.id,question:s.question||"",answer:s.answer||"",category:d.category,language:d.language},c();const y=n.querySelector("#te-train-form");y&&y.scrollIntoView({block:"start",behavior:"smooth"})}),n.querySelectorAll("[data-disable]").forEach(e=>e.onclick=()=>{const s=k().find(d=>String(d.id)===e.dataset.disable);s&&et(s)}),n.querySelectorAll("[data-enable]").forEach(e=>e.onclick=()=>{const s=k().find(d=>String(d.id)===e.dataset.enable);s&&at(s)}),n.querySelectorAll("[data-del]").forEach(e=>e.onclick=()=>{const s=k().find(d=>String(d.id)===e.dataset.del);s&&it(s)});const G=n.querySelector("[data-file]"),q=n.querySelector("[data-drop]"),Q=e=>{if(!e)return;if(!/\.txt$/i.test(e.name)&&!/^text\//.test(e.type)){p("Please choose a .txt file.","err");return}const s=new FileReader;s.onload=()=>{const d=parseTrainingFile(String(s.result||""));if(!d.length){p("No Q&A pairs found in that file.","err");return}t.upload={name:e.name,pairs:d,busy:!1,done:0},c()},s.readAsText(e)};q.onclick=()=>G.click(),G.onchange=e=>Q(e.target.files&&e.target.files[0]),q.ondragover=e=>{e.preventDefault(),q.classList.add("hot")},q.ondragleave=()=>q.classList.remove("hot"),q.ondrop=e=>{e.preventDefault(),q.classList.remove("hot"),Q(e.dataTransfer.files&&e.dataTransfer.files[0])};const R=n.querySelector("[data-import]");R&&(R.onclick=nt);const W=n.querySelector("[data-clear-file]");W&&(W.onclick=()=>{t.upload={name:"",pairs:[],busy:!1,done:0},c()}),n.querySelectorAll("[data-fix]").forEach(e=>e.oninput=()=>{t.fixDraft[e.dataset.fix]=e.value}),n.querySelectorAll("[data-fix-save]").forEach(e=>e.onclick=()=>{const s=t.failed.find(d=>String(d.id)===e.dataset.fixSave);s&&rt(s)}),n.querySelectorAll("[data-dismiss]").forEach(e=>e.onclick=async()=>{try{await h("dismiss-failed",{id:+e.dataset.dismiss}),p("Dismissed."),await f(),c()}catch(s){p(s.message,"err")}})}try{await f(),c()}catch(a){n.innerHTML=`<div class="card p-4 text-[12px] text-red-600">${r(a.message)}</div>`}}
