import"./video-controls.js?v=42";import{api as h,toast as c,esc as t,fmtUSD as P,fmtNum as U,pct as Ce,dateShort as I,t as V,ICONS as he,applyLang as ct,applyContent as pt,registerPasskey as ut}from"./app.js?v=78";import{renderInvestCard as mt,renderPoolResultsCard as De,injectStyles as Ae}from"./invest-card.js?v=42";import{renderPortal as bt,renderCapitalSourcesCard as vt,renderIndexFeeCard as ht,renderTradeResultsCard as ft}from"./portal-admin.js?v=34";import{EXTRA_VIEWS as gt,EXTRA_ADMIN_TABS as Ie,openWheelModal as xt,readImage as ye}from"./extras.js?v=85";import{verifiedMark as Se}from"./verified.js?v=2";import{applyTierTheme as yt,tierPill as Be,tierNameOf as Ue,TIER_LABELS as wt}from"./tier.js?v=2";import{renderBook as $t}from"./book.js?v=31";import{renderLedgerCard as Me,injectLedgerStyles as He,renderMilestonePanel as Je}from"./ledger-card.js?v=39";import{renderTrainEmran as kt}from"./train-emran.js?v=9";import{PROVIDER_DEFAULTS as Fe,tDep as St,paymentMethodsForCountry as ze,normalizeProviders as _t,filterProviders as Tt,createProviderDropdown as Ve,providerLogoHtml as Ct,injectDepositStyles as At,copyToClipboard as Ot,openProviderInTab as Nt,closeProviderInTab as Ye,buildProviderTargetUrl as VpU}from"./deposit-ui.js?v=30";import{CURRENCIES as Pt,findCurrencyForCountry as qt,currencyRegion as Ge,createCurrencyDropdown as Et}from"./currencies.js?v=4";const Oe=(e,n=28)=>{const l=Number(n)||28,s=String(e&&(e.full_name||e.username||e.email)||"A").trim().slice(0,2).toUpperCase(),a=`width:${l}px;height:${l}px;min-width:${l}px`;return e&&e.avatar?`<img src="${t(e.avatar)}" alt="" loading="lazy" class="rounded-full object-cover bg-page" style="${a}" />`:`<span class="grid place-items-center rounded-full bg-[#eef2f8] text-[${Math.max(9,Math.round(l/2.6))}px] font-bold text-[#41556f]" style="${a}">${t(s)}</span>`},v=(e,n=document)=>n.querySelector(e),Q=(e,n=document)=>[...n.querySelectorAll(e)];document.addEventListener("click",async e=>{const dn=e.target.closest&&e.target.closest("[data-ledger-del]");if(!dn)return;if(!confirm("Delete this transaction from your history? This cannot be undone."))return;try{await h("/api/admin/ledger/delete",{method:"POST",body:JSON.stringify({id:+dn.dataset.ledgerDel})}),c("Transaction deleted."),location.reload()}catch(d){c(d.message,"err")}});
document.addEventListener("click",async e=>{const b=e.target.closest&&e.target.closest("[data-hdep-edit]");if(!b)return;const id=+b.dataset.hdepEdit;const cur=(window.__apHistDeposits||[]).find(x=>+x.id===id)||{};const f=(label,val)=>prompt(label,val==null?"":String(val));const asset=f("Asset:",cur.asset||"USDT");if(asset===null)return;const amount=f("Amount:",cur.amount);if(amount===null)return;const usd=f("USD value:",cur.usd_value);if(usd===null)return;const status=f("Status (pending, processing, approved, declined, rejected):",cur.status||"");if(status===null)return;const note=f("Note:",cur.review_note||"");if(note===null)return;const when=f("Date (YYYY-MM-DD HH:MM:SS):",String(cur.created_at||"").slice(0,19));if(when===null)return;try{const r=await h("/api/admin/deposits/update",{method:"POST",body:JSON.stringify({id,asset:asset||undefined,amount:amount===""?undefined:Number(amount),usd_value:usd===""?undefined:Number(usd),status:status||undefined,note,created_at:when||undefined})});c(r.message||"Deposit updated.");location.reload()}catch(d){c(d.message||"Could not update.","err")}});
document.addEventListener("click",async e=>{const b=e.target.closest&&e.target.closest("[data-hdep-del]");if(!b)return;if(!confirm("Delete this deposit record? This cannot be undone."))return;try{const r=await h("/api/admin/deposits/delete",{method:"POST",body:JSON.stringify({id:+b.dataset.hdepDel})});c(r.message||"Deposit deleted.");location.reload()}catch(d){c(d.message||"Could not delete.","err")}});
document.addEventListener("click",async e=>{const b=e.target.closest&&e.target.closest("[data-hwd-edit]");if(!b)return;const id=+b.dataset.hwdEdit;const cur=(window.__apHistWithdrawals||[]).find(x=>+x.id===id)||{};const f=(label,val)=>prompt(label,val==null?"":String(val));const amount=f("Amount:",cur.amount);if(amount===null)return;const network=f("Network:",cur.network||"");if(network===null)return;const address=f("Address:",cur.address||"");if(address===null)return;const status=f("Status (pending, processing, approved, declined):",cur.status||"");if(status===null)return;const note=f("Note:",cur.review_note||cur.note||"");if(note===null)return;const when=f("Date (YYYY-MM-DD HH:MM:SS):",String(cur.created_at||"").slice(0,19));if(when===null)return;try{const r=await h("/api/admin/withdrawals/update",{method:"POST",body:JSON.stringify({id,amount:amount===""?undefined:Number(amount),network:network||undefined,address:address||undefined,status:status||undefined,note,created_at:when||undefined})});c(r.message||"Withdrawal updated.");location.reload()}catch(d){c(d.message||"Could not update.","err")}});
document.addEventListener("click",async e=>{const b=e.target.closest&&e.target.closest("[data-hwd-del]");if(!b)return;if(!confirm("Delete this withdrawal and its WAB hold entry? This cannot be undone."))return;try{const r=await h("/api/admin/withdrawals/delete",{method:"POST",body:JSON.stringify({id:+b.dataset.hwdDel})});c(r.message||"Withdrawal deleted.");location.reload()}catch(d){c(d.message||"Could not delete.","err")}});
document.addEventListener("click",async e=>{const b=e.target.closest&&e.target.closest("[data-copy-account-id]");if(!b)return;const el=document.querySelector("[data-account-id]");try{await navigator.clipboard.writeText(el?el.textContent.trim():"");c("Account ID copied.","ok")}catch{c("Copy failed.","err")}});
document.addEventListener("click",async e=>{const b=e.target.closest&&e.target.closest("[data-star-provider]");if(!b)return;const val=b.dataset.starProvider;const cur=window.__me&&window.__me.favProvider;const next=cur===val?"":val;try{await h("/api/prefs/favorite",{method:"POST",body:JSON.stringify({kind:"provider",value:next})});c(next?"Favorite provider saved.":"Favorite provider removed.");location.reload()}catch(err){c(err.message,"err")}});
document.addEventListener("click",async e=>{const b=e.target.closest&&e.target.closest("[data-star-method]");if(!b)return;const val=b.dataset.starMethod;const cur=window.__me&&window.__me.favPaymentMethod;const next=cur===val?"":val;try{await h("/api/prefs/favorite",{method:"POST",body:JSON.stringify({kind:"method",value:next})});c(next?"Favorite payment method saved.":"Favorite payment method removed.");location.reload()}catch(err){c(err.message,"err")}});
document.addEventListener("click",async e=>{const b=e.target.closest&&e.target.closest("[data-note-edit]");if(!b)return;const id=+b.dataset.noteEdit;const cur=((window.__apNotes||[]).find(x=>+x.id===id))||{};const f=(label,val)=>prompt(label,val==null?"":String(val));const title=f("Notification title:",cur.title||"");if(title===null)return;const body=f("Notification message:",cur.body||"");if(body===null)return;const when=f("Date (YYYY-MM-DD HH:MM:SS):",String(cur.created_at||"").slice(0,19));if(when===null)return;try{const r=await h("/api/admin/notifications/update",{method:"POST",body:JSON.stringify({id,title,body,created_at:when||undefined})});c(r.message||"Notification updated.");location.reload()}catch(d){c(d.message||"Could not update.","err")}});
document.addEventListener("click",async e=>{const b=e.target.closest&&e.target.closest("[data-note-del]");if(!b)return;if(!confirm("Delete this notification? This cannot be undone."))return;try{const r=await h("/api/admin/notifications/delete",{method:"POST",body:JSON.stringify({id:+b.dataset.noteDel})});c(r.message||"Notification deleted.");location.reload()}catch(d){c(d.message||"Could not delete.","err")}});document.addEventListener("click",async e=>{const n=e.target.closest&&e.target.closest("[data-ledger-edit]");if(!n)return;const l=n.dataset.ledgerEdit,s=prompt("New amount for this ledger entry (negative to debit). Leave empty to keep it.",""),a=prompt("Bucket (capital, wab, bonus, deposit). Leave empty to keep it.",""),o=prompt("Type / kind shown to the investor (e.g. deposit, payout, adjustment). Leave empty to keep it.",""),i=prompt("Note shown to the investor. Leave empty to keep it.","");try{await h("/api/admin/ledger",{method:"POST",body:JSON.stringify({id:+l,amount:s===""?void 0:s,bucket:a||void 0,kind:o||void 0,note:i||void 0})}),c("Ledger entry updated."),location.reload()}catch(d){c(d.message,"err")}});
/* ---- Admin account editor: edit / delete a user's deposits, withdrawals,
   credits, debits, bonus, transactions, investments and history. ---- */
const AE_BUCKETS = ["capital", "wab", "bonus", "deposit"];
function aeField(label, val) { return prompt(label, val == null ? "" : String(val)); }
async function aeOpen(userId, userName) {
  if (!userId) return;
  let data = null;
  try { data = await h("/api/admin/account-editor?userId=" + encodeURIComponent(userId)); } catch (e) { c(e.message || "Could not load the account.", "err"); return; }
  if (!data || !data.ok) { c((data && data.error) || "Could not load the account.", "err"); return; }
  let box = document.getElementById("ap-ae-box");
  if (box) box.remove();
  box = document.createElement("div");
  box.id = "ap-ae-box";
  box.style.cssText = "position:fixed;inset:0;z-index:2147483400;background:rgba(15,23,42,.72);display:grid;place-items:center;padding:12px";
  box.innerHTML = '<div style="background:#fff;border-radius:14px;padding:14px;width:100%;max-width:1100px;max-height:92vh;overflow:auto;font:500 12px Inter,system-ui,sans-serif;color:#111418" data-ae-inner></div>';
  document.body.appendChild(box);
  const inner = box.querySelector("[data-ae-inner]");
  const refresh = async () => { try { const d2 = await h("/api/admin/account-editor?userId=" + encodeURIComponent(userId)); if (d2 && d2.ok) { data = d2; paint(); } } catch (_) {} };
  const act = async (url, payload, okMsg) => { try { const r = await h(url, { method: "POST", body: JSON.stringify(payload) }); c((r && r.message) || okMsg || "Saved."); await refresh(); } catch (e) { c(e.message || "Action failed.", "err"); } };
  const paint = () => {
    const u = data.user || {}, b = data.balances || {}, units = b.units || {};
    const led = data.ledger || [], deps = data.deposits || [], wds = data.withdrawals || [], invs = data.investments || [];
    const assetMap = {};
    for (const a of (data.assets || [])) assetMap[String(a.asset || "").toUpperCase()] = (assetMap[String(a.asset || "").toUpperCase()] || 0) + (Number(a.amount) || 0);
    const rowBtn = (attr, id, label, cls) => `<button class="btn ${cls || "btn-ghost"} btn-sm" ${attr}="${id}">${label}</button>`;
    inner.innerHTML = `
      <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-bottom:10px">
        <div><b style="font-size:14px">Account editor · ${t(u.full_name || u.email || ("user #" + userId))}</b>
          <div style="color:#64748b;font-size:11px">@${t(u.username || "—")} · ${t(u.email || "")} · user #${t(String(userId))} · tier ${t(u.tier || "free")} · ${t(u.status || "")}</div></div>
        <button class="btn btn-ghost btn-sm" data-ae-close>Close</button>
      </div>
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px;margin-bottom:12px">
        ${[["Capital", b.capital, "capital"], ["WAB", b.wab, "wab"], ["Bonus", b.bonus, "bonus"]].map(([lbl, v, key]) => `
          <div style="border:1px solid #e6e8ee;border-radius:10px;padding:8px 10px">
            <div style="font-size:10px;text-transform:uppercase;color:#64748b;font-weight:700">${lbl}</div>
            <div style="font-size:17px;font-weight:800">${P(v || 0)}</div>
            ${rowBtn("data-ae-bucket", key, "Set balance")}
          </div>`).join("")}
        ${["USDC", "USDT", "BTC", "ETH", "BNB"].map(a => `
          <div style="border:1px solid #e6e8ee;border-radius:10px;padding:8px 10px">
            <div style="font-size:10px;text-transform:uppercase;color:#64748b;font-weight:700">${a} balance</div>
            <div style="font-size:17px;font-weight:800">${Number(assetMap[a] || 0).toFixed(a === "USDT" || a === "USDC" ? 2 : 6)}</div>
            ${rowBtn("data-ae-asset", a, "Set balance")}
          </div>`).join("")}
      </div>
      <div style="border:1px solid #e6e8ee;border-radius:10px;padding:10px;margin-bottom:12px;background:#f8fafc">
        <b>Add credit / debit / bonus entry</b>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:6px;margin-top:6px">
          <select class="field" data-ae-new-bucket>${AE_BUCKETS.map(x => `<option value="${x}">${x}</option>`).join("")}</select>
          <input class="field" data-ae-new-kind placeholder="kind (admin_credit, bonus…)" value="admin_credit" />
          <input class="field" data-ae-new-amount type="number" step="0.01" placeholder="amount (negative = debit)" />
          <input class="field" data-ae-new-asset placeholder="asset (USDT/USDC…)" />
          <input class="field" data-ae-new-note placeholder="note" />
          <input class="field" data-ae-new-when placeholder="date (YYYY-MM-DD HH:MM:SS)" />
        </div>
        <button class="btn btn-dark btn-sm" style="margin-top:6px" data-ae-new-add>Add entry</button>
      </div>
      <h3 style="font-size:13px;margin:12px 0 4px">Transaction history / ledger (${led.length})</h3>
      <div style="overflow:auto"><table class="data"><thead><tr><th>#</th><th>When</th><th>Bucket</th><th>Kind</th><th>Asset</th><th>Amount</th><th>Note</th><th>Actions</th></tr></thead><tbody>
        ${led.map(r => `<tr><td>${t(String(r.id))}</td><td>${t(String(r.created_at || "").slice(0, 16))}</td><td>${t(r.bucket || "—")}</td><td>${t(r.kind || "—")}</td><td>${t(r.asset || "—")}</td><td class="numeric">${Number(r.amount) < 0 ? "−" : "+"}${P(Math.abs(Number(r.amount) || 0))}</td><td style="max-width:260px">${t(r.note || "")}</td><td style="white-space:nowrap">${rowBtn("data-ae-led-edit", r.id, "Edit")} ${rowBtn("data-ae-led-del", r.id, "Delete", "btn-ghost")}</td></tr>`).join("") || '<tr><td colspan="8" style="text-align:center;padding:12px;color:#64748b">No transactions.</td></tr>'}
      </tbody></table></div>
      <h3 style="font-size:13px;margin:14px 0 4px">Deposits (${deps.length})</h3>
      <div style="overflow:auto"><table class="data"><thead><tr><th>#</th><th>When</th><th>Asset</th><th>Amount</th><th>USD</th><th>Status</th><th>Note</th><th>Actions</th></tr></thead><tbody>
        ${deps.map(r => `<tr><td>${t(String(r.id))}</td><td>${t(String(r.created_at || "").slice(0, 16))}</td><td>${t(r.asset || "USDT")}</td><td class="numeric">${Number(r.amount || 0)}</td><td class="numeric">${P(r.usd_value || 0)}</td><td>${t(r.status || "")}</td><td style="max-width:220px">${t(r.review_note || "")}</td><td style="white-space:nowrap">${rowBtn("data-ae-dep-edit", r.id, "Edit")} ${rowBtn("data-ae-dep-del", r.id, "Delete", "btn-ghost")}</td></tr>`).join("") || '<tr><td colspan="8" style="text-align:center;padding:12px;color:#64748b">No deposits.</td></tr>'}
      </tbody></table></div>
      <h3 style="font-size:13px;margin:14px 0 4px">Withdrawals (${wds.length})</h3>
      <div style="overflow:auto"><table class="data"><thead><tr><th>#</th><th>When</th><th>Amount</th><th>Network</th><th>Address</th><th>Status</th><th>Note</th><th>Actions</th></tr></thead><tbody>
        ${wds.map(r => `<tr><td>${t(String(r.id))}</td><td>${t(String(r.created_at || "").slice(0, 16))}</td><td class="numeric">${P(r.amount || 0)}</td><td>${t(r.network || "")}</td><td style="max-width:180px;word-break:break-all">${t(r.address || "")}</td><td>${t(r.status || "")}</td><td style="max-width:180px">${t(r.review_note || r.note || "")}</td><td style="white-space:nowrap">${rowBtn("data-ae-wd-edit", r.id, "Edit")} ${rowBtn("data-ae-wd-del", r.id, "Delete", "btn-ghost")}</td></tr>`).join("") || '<tr><td colspan="8" style="text-align:center;padding:12px;color:#64748b">No withdrawals.</td></tr>'}
      </tbody></table></div>
      <h3 style="font-size:13px;margin:14px 0 4px">Investments / plans (${invs.length})</h3>
      <div style="overflow:auto"><table class="data"><thead><tr><th>#</th><th>Plan</th><th>Principal</th><th>Rate %</th><th>Days</th><th>Accrued</th><th>Status</th><th>Started</th><th>Ends</th><th>Actions</th></tr></thead><tbody>
        ${invs.map(r => `<tr><td>${t(String(r.id))}</td><td>${t(r.plan_name || "")}</td><td class="numeric">${P(r.principal || 0)}</td><td>${Number(r.daily_rate || 0)}</td><td>${Number(r.duration_days || 0)}</td><td class="numeric">${P(r.accrued_amount || 0)}</td><td>${t(r.status || "")}</td><td>${t(String(r.started_at || "").slice(0, 16))}</td><td>${t(String(r.ends_at || "").slice(0, 16))}</td><td style="white-space:nowrap">${rowBtn("data-ae-inv-edit", r.id, "Edit")} ${rowBtn("data-ae-inv-del", r.id, "Delete", "btn-ghost")}</td></tr>`).join("") || '<tr><td colspan="10" style="text-align:center;padding:12px;color:#64748b">No investments.</td></tr>'}
      </tbody></table></div>`;
    box.querySelector("[data-ae-close]").onclick = () => box.remove();
    const q = (sel) => inner.querySelector(sel);
    const find = (arr, id) => arr.find(x => String(x.id) === String(id)) || {};
    box.querySelectorAll("[data-ae-bucket]").forEach(b2 => b2.onclick = async () => {
      const key = b2.dataset.aeBucket; const cur = Number((data.balances || {})[key] || 0);
      const v = aeField(`Set ${key.toUpperCase()} balance (USD):`, cur.toFixed(2)); if (v === null || v === "") return;
      await act("/api/admin/balance", { userId, bucket: key, mode: "set", amount: Number(v), note: `Balance set to $${Number(v).toFixed(2)} by admin` });
    });
    box.querySelectorAll("[data-ae-asset]").forEach(b2 => b2.onclick = async () => {
      const a = b2.dataset.aeAsset; const cur = Number(assetMap[a] || 0);
      const v = aeField(`Set ${a} balance:`, cur.toFixed(a === "USDT" || a === "USDC" ? 2 : 6)); if (v === null || v === "") return;
      await act("/api/admin/balance", { userId, asset: a, mode: "set", amount: Number(v), note: `Set ${a} balance by admin` });
    });
    q("[data-ae-new-add]").onclick = async () => {
      const payload = { userId, bucket: q("[data-ae-new-bucket]").value, kind: q("[data-ae-new-kind]").value.trim() || "admin_credit", amount: Number(q("[data-ae-new-amount]").value), asset: q("[data-ae-new-asset]").value.trim(), note: q("[data-ae-new-note]").value.trim(), created_at: q("[data-ae-new-when]").value.trim() };
      if (!payload.amount) { c("Enter a non-zero amount.", "err"); return; }
      await act("/api/admin/ledger", payload, "Entry added.");
    };
    box.querySelectorAll("[data-ae-led-edit]").forEach(b2 => b2.onclick = async () => {
      const r = find(led, b2.dataset.aeLedEdit);
      const amount = aeField("Amount (negative = debit):", r.amount); if (amount === null) return;
      const bucket = aeField("Bucket (capital, wab, bonus, deposit):", r.bucket || ""); if (bucket === null) return;
      const kind = aeField("Kind (type):", r.kind || ""); if (kind === null) return;
      const asset = aeField("Asset (USDT, USDC… leave empty for none):", r.asset || ""); if (asset === null) return;
      const note = aeField("Note shown to the user:", r.note || ""); if (note === null) return;
      const when = aeField("Date (YYYY-MM-DD HH:MM:SS, leave empty to keep):", String(r.created_at || "").slice(0, 19)); if (when === null) return;
      await act("/api/admin/ledger", { id: r.id, amount: amount === "" ? undefined : Number(amount), bucket: bucket || undefined, kind: kind || undefined, asset: asset, note, created_at: when || undefined });
    });
    box.querySelectorAll("[data-ae-led-del]").forEach(b2 => b2.onclick = async () => {
      if (!confirm("Delete this transaction from the user's history? This cannot be undone.")) return;
      await act("/api/admin/ledger/delete", { id: Number(b2.dataset.aeLedDel) }, "Transaction deleted.");
    });
    box.querySelectorAll("[data-ae-dep-edit]").forEach(b2 => b2.onclick = async () => {
      const r = find(deps, b2.dataset.aeDepEdit);
      const asset = aeField("Asset:", r.asset || "USDT"); if (asset === null) return;
      const amount = aeField("Amount:", r.amount); if (amount === null) return;
      const usd = aeField("USD value:", r.usd_value); if (usd === null) return;
      const status = aeField("Status (pending, processing, approved, declined, rejected):", r.status || ""); if (status === null) return;
      const note = aeField("Note:", r.review_note || ""); if (note === null) return;
      const when = aeField("Date (YYYY-MM-DD HH:MM:SS):", String(r.created_at || "").slice(0, 19)); if (when === null) return;
      await act("/api/admin/deposits/update", { id: r.id, asset: asset || undefined, amount: amount === "" ? undefined : Number(amount), usd_value: usd === "" ? undefined : Number(usd), status: status || undefined, note, created_at: when || undefined });
    });
    box.querySelectorAll("[data-ae-dep-del]").forEach(b2 => b2.onclick = async () => {
      if (!confirm("Delete this deposit record? This cannot be undone.")) return;
      await act("/api/admin/deposits/delete", { id: Number(b2.dataset.aeDepDel) }, "Deposit deleted.");
    });
    box.querySelectorAll("[data-ae-wd-edit]").forEach(b2 => b2.onclick = async () => {
      const r = find(wds, b2.dataset.aeWdEdit);
      const amount = aeField("Amount:", r.amount); if (amount === null) return;
      const network = aeField("Network (TRON, TON, TRC20, ERC20, BEP20):", r.network || ""); if (network === null) return;
      const address = aeField("Address:", r.address || ""); if (address === null) return;
      const status = aeField("Status (pending, processing, approved, declined):", r.status || ""); if (status === null) return;
      const note = aeField("Note:", r.review_note || r.note || ""); if (note === null) return;
      const when = aeField("Date (YYYY-MM-DD HH:MM:SS):", String(r.created_at || "").slice(0, 19)); if (when === null) return;
      await act("/api/admin/withdrawals/update", { id: r.id, amount: amount === "" ? undefined : Number(amount), network: network || undefined, address: address || undefined, status: status || undefined, note, created_at: when || undefined });
    });
    box.querySelectorAll("[data-ae-wd-del]").forEach(b2 => b2.onclick = async () => {
      if (!confirm("Delete this withdrawal and its WAB hold entry? This cannot be undone.")) return;
      await act("/api/admin/withdrawals/delete", { id: Number(b2.dataset.aeWdDel) }, "Withdrawal deleted.");
    });
    box.querySelectorAll("[data-ae-inv-edit]").forEach(b2 => b2.onclick = async () => {
      const r = find(invs, b2.dataset.aeInvEdit);
      const plan_name = aeField("Plan name:", r.plan_name || ""); if (plan_name === null) return;
      const principal = aeField("Principal (USD):", r.principal); if (principal === null) return;
      const daily_rate = aeField("Daily rate %:", r.daily_rate); if (daily_rate === null) return;
      const duration_days = aeField("Duration (days):", r.duration_days); if (duration_days === null) return;
      const accrued_amount = aeField("Accrued profit (USD):", r.accrued_amount); if (accrued_amount === null) return;
      const status = aeField("Status (active, completed, cancelled):", r.status || ""); if (status === null) return;
      const started_at = aeField("Started at (YYYY-MM-DD HH:MM:SS):", String(r.started_at || "").slice(0, 19)); if (started_at === null) return;
      const ends_at = aeField("Ends at (YYYY-MM-DD HH:MM:SS):", String(r.ends_at || "").slice(0, 19)); if (ends_at === null) return;
      await act("/api/admin/investment/update", { id: r.id, plan_name: plan_name || undefined, principal: principal === "" ? undefined : Number(principal), daily_rate: daily_rate === "" ? undefined : Number(daily_rate), duration_days: duration_days === "" ? undefined : Number(duration_days), accrued_amount: accrued_amount === "" ? undefined : Number(accrued_amount), status: status || undefined, started_at: started_at || undefined, ends_at: ends_at || undefined });
    });
    box.querySelectorAll("[data-ae-inv-del]").forEach(b2 => b2.onclick = async () => {
      const r = find(invs, b2.dataset.aeInvDel);
      const refund = String(r.status) === "active" ? confirm("Refund the principal back to the user's Capital balance? (OK = refund, Cancel = no refund)") : false;
      if (!confirm("Delete this investment/plan record? This cannot be undone.")) return;
      await act("/api/admin/investment/delete", { id: Number(b2.dataset.aeInvDel), refund }, "Investment deleted.");
    });
  };
  paint();
}
window.__apOpenAccountEditor = aeOpen;
document.addEventListener("click", (e) => {
  const btn = e.target && e.target.closest && e.target.closest("[data-manage]");
  if (btn) { e.preventDefault(); aeOpen(btn.dataset.manage, btn.dataset.manageName || ""); return; }
  const txEdit = e.target && e.target.closest && e.target.closest("[data-adm-tx-edit]");
  if (txEdit) {
    (async () => {
      const row = JSON.parse(txEdit.dataset.admTxEdit || "{}");
      const amount = aeField("Amount (negative = debit):", row.amount); if (amount === null) return;
      const bucket = aeField("Bucket:", row.bucket || ""); if (bucket === null) return;
      const kind = aeField("Kind:", row.kind || ""); if (kind === null) return;
      const note = aeField("Note:", row.note || ""); if (note === null) return;
      const when = aeField("Date (YYYY-MM-DD HH:MM:SS):", String(row.created_at || "").slice(0, 19)); if (when === null) return;
      try { const r = await h("/api/admin/ledger", { method: "POST", body: JSON.stringify({ id: row.id, amount: amount === "" ? undefined : Number(amount), bucket: bucket || undefined, kind: kind || undefined, note, created_at: when || undefined }) }); c(r.message || "Updated."); const tab = document.querySelector('[data-tab="transactions"]'); tab && tab.click(); } catch (er) { c(er.message || "Could not update.", "err"); }
    })();
    return;
  }
  const txDel = e.target && e.target.closest && e.target.closest("[data-adm-tx-del]");
  if (txDel) {
    (async () => {
      if (!confirm("Delete this transaction from the user's history? This cannot be undone.")) return;
      try { const r = await h("/api/admin/ledger/delete", { method: "POST", body: JSON.stringify({ id: Number(txDel.dataset.admTxDel) }) }); c(r.message || "Deleted."); const tab = document.querySelector('[data-tab="transactions"]'); tab && tab.click(); } catch (er) { c(er.message || "Could not delete.", "err"); }
    })();
    return;
  }
  const txOpen = e.target && e.target.closest && e.target.closest("[data-adm-tx-user]");
  if (txOpen) { aeOpen(Number(txOpen.dataset.admTxUser), ""); return; }
});
async function jt(){if(typeof document>"u")return;const e=()=>{const o=document.querySelector("[data-return-admin]");o&&o.remove()};let n="";try{n=sessionStorage.getItem("ap_admin_token")||""}catch{}if(!n||location.pathname.startsWith("/admin")){e();return}let l=!1,s=!1;try{const o=await fetch("/api/session/admin-check",{method:"POST",credentials:"same-origin",cache:"no-store",headers:{"content-type":"application/json"},body:JSON.stringify({token:n})}).then(i=>i.json());s=!0,l=!!(o&&o.admin)}catch{l=!0}if(s&&!l){try{sessionStorage.removeItem("ap_admin_token")}catch{}e();return}if(document.querySelector("[data-return-admin]"))return;const a=document.createElement("button");a.type="button",a.setAttribute("data-return-admin","1"),a.textContent="\u2190 Return to admin panel",a.style.cssText="position:fixed;left:12px;bottom:12px;z-index:2147483000;padding:10px 14px;border-radius:999px;background:#1b2330;color:#fff;font:700 12px Inter,sans-serif;box-shadow:0 10px 24px rgba(0,0,0,.28);border:1px solid rgba(255,255,255,.18);cursor:pointer",a.onclick=async()=>{a.disabled=!0,a.textContent="Returning\u2026";try{const o=await h("/api/admin/return",{method:"POST",body:JSON.stringify({token:n})});let i=null;for(let d=0;d<3&&!(i&&i.user);d++)i=await fetch("/api/me",{credentials:"same-origin",cache:"no-store"}).then(g=>g.json()).catch(()=>null);if(!i||!i.user||i.user.role!=="admin")throw new Error("That admin session has expired \u2014 sign in as admin again.");try{sessionStorage.removeItem("ap_admin_token")}catch{}location.href=o.redirect||"/admin"}catch(o){try{sessionStorage.removeItem("ap_admin_token")}catch{}a.remove(),c(o.message||"Could not return to the admin panel.","err")}},document.body.appendChild(a)}if(typeof document<"u"){const e=()=>{jt().catch(()=>{})};document.readyState==="loading"?document.addEventListener("DOMContentLoaded",e):e()}const Ke=Object.fromEntries(Object.entries(wt).map(([e,n])=>[e,{label:n,cls:`tier-${e}`,star:e!=="free"}]));const Sv=()=>{try{const k="ap_view:v1:"+location.pathname,n=v("#view");if(!n)return;if(location.pathname.indexOf("/admin")!==0&&!/Sign in required|Could not load/.test(n.innerHTML)){sessionStorage.setItem(k,n.innerHTML)}else{sessionStorage.removeItem(k)}}catch{}};window.__apSaveView=Sv;const AP_UI_KEYS={"/deposit":"deposit","/invest":"invest","/withdraw":"withdraw","/upgrade":"upgrade","/fix-account":"fix-account","/stocks":"stocks","/history":"history","/settings":"settings","/referrals":"referrals","/active-plans":"active-plans","/transfer":"transfer","/convert":"convert"};
function apApplyUi(){const p=window.__me&&window.__me.uiPrefs;if(!p||window.__me.role==="admin"&&!window.__me.impersonated)return;let st=document.getElementById("ap-ui-prefs");if(!st){st=document.createElement("style");st.id="ap-ui-prefs";document.head.appendChild(st)}
  const escC=c=>/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$|^rgb|^hsl|^[a-zA-Z]+$/.test(String(c||""))?c:"";
  const rules=[];if(escC(p.bg))rules.push(`body{background:${escC(p.bg)}!important}`);if(escC(p.cardBg))rules.push(`.card,.quick-tile,.grad-card,.tier-band{background:${escC(p.cardBg)}!important}`);if(escC(p.text))rules.push(`body,#view,.card,.quick-tile,.display,.text-ink{color:${escC(p.text)}!important}`);if(escC(p.buttonBg))rules.push(`.btn-dark,.btn-blue,.quick-tile{border-color:${escC(p.buttonBg)}!important}`);if(escC(p.buttonBg)&&String(p.buttonBg).length)rules.push(`.btn-dark{background:${escC(p.buttonBg)}!important}`);if(escC(p.buttonText))rules.push(`.btn-dark,.btn-blue{color:${escC(p.buttonText)}!important}`);if(p.radius&&/^\d{1,2}(px)?$/.test(String(p.radius)))rules.push(`.card,.quick-tile,.btn{border-radius:${String(p.radius).replace(/\D/g,"")}px!important}`);st.textContent=rules.join("\n");
  const view=document.getElementById("view");if(!view)return;
  /* quick tiles: hide / rename / reorder / extras */
  const tiles=[...view.querySelectorAll("a.quick-tile")];const hidden=new Set((p.hiddenButtons||[]).map(String));const labels=p.buttonLabels||{};
  tiles.forEach(t=>{const href=(t.getAttribute("href")||"").split("?")[0];const key=AP_UI_KEYS[href]||href;if(hidden.has(key)||hidden.has(href)){t.style.display="none";return}const lbl=labels[key]||labels[href];if(lbl){const span=[...t.querySelectorAll("span")].pop();if(span)span.textContent=lbl}});
  const container=tiles.length&&tiles[0].parentElement;if(container){const order=Array.isArray(p.buttonOrder)?p.buttonOrder:[];if(order.length){const idx=k=>{const i=order.indexOf(k);return i<0?999:i};[...tiles].sort((a,b)=>idx(AP_UI_KEYS[(a.getAttribute("href")||"").split("?")[0]]||"")-idx(AP_UI_KEYS[(b.getAttribute("href")||"").split("?")[0]]||"")).forEach(t=>container.appendChild(t))}
    if(Array.isArray(p.extraButtons)){view.querySelectorAll("[data-ap-extra-btn]").forEach(e=>e.remove());p.extraButtons.forEach(b=>{if(!b||!b.label||!b.href)return;const a=document.createElement("a");a.className="quick-tile";a.setAttribute("data-ap-extra-btn","1");a.href=/^https?:\/\//i.test(b.href)?b.href:"/"+String(b.href).replace(/^\//,"");a.innerHTML=`<span class="quick-ico bg-blue/10 text-blue">${he.bolt||""}</span><span class="text-[11px] leading-tight">${t(b.label)}</span>`;if(b.color&&escC(b.color))a.style.borderColor=b.color;if(/^https?:\/\//i.test(b.href)){a.target="_blank";a.rel="noopener"}container.appendChild(a)})}}
  /* banner + greeting on dashboard */
  const hasBanner=p.bannerImage||p.bannerText||p.greeting;let banner=view.querySelector("[data-ap-ui-banner]");if(hasBanner){if(!banner){banner=document.createElement("div");banner.setAttribute("data-ap-ui-banner","1");banner.className="card overflow-hidden mb-3";const first=view.firstElementChild;if(first)view.insertBefore(banner,first);else view.appendChild(banner)}
    banner.innerHTML=`${p.bannerImage?`<img src="${t(p.bannerImage)}" alt="" style="width:100%;max-height:160px;object-fit:cover;display:block" onerror="this.style.display='none'" />`:""}${(p.bannerText||p.greeting)?`<div style="padding:12px 14px"><div class="display text-[15px] font-bold">${t(p.greeting||"")}</div>${p.bannerText?`<div class="text-[12px] text-muted mt-1">${t(p.bannerText)}</div>`:""}</div>`:""}`;if(p.logo){const logo=document.querySelector("[data-header] img,.brand img,.ap-logo img");if(logo)logo.src=p.logo}}
  else if(banner)banner.remove();
}
window.__apApplyUi=apApplyUi;
const B=(e,load)=>{const n=v("#view");n.innerHTML=e,ct(),pt(),window.__apViewCached=!1;try{apApplyUi()}catch(_){};Sv();if(!load){window.__apContentReady=!0;try{window.__apSplash&&window.__apSplash()}catch{}}return n};function ne(e="Please sign in to open your account."){return B(`
    <div class="mx-auto max-w-md">
      <div class="card card-pad text-center">
        <h1 class="display text-[18px] font-bold">Sign in required</h1>
        <p class="mt-2 text-[12.5px] text-muted">${t(e)}</p>
        <div class="mt-5 flex justify-center gap-2">
          <a class="btn btn-dark btn-sm" href="/login">Sign in</a>
          <a class="btn btn-ghost btn-sm" href="/signup">Create account</a>
        </div>
      </div>
    </div>`)}function le(){if(window.__apViewCached)return v("#view");return B('<div class="mx-auto max-w-md space-y-3"><div class="h-20 skeleton"></div><div class="h-40 skeleton"></div></div>',1)}function Ne({cls:e,label:n,primary:l,secondary:s,note:a}){return`<div class="grad-card ${e}">
    <div class="cap">${n}</div>
    <div class="amt numeric">${l}</div>
    <div class="usd numeric">${s}</div>
    <div class="note">${a}</div>
  </div>`}const Y=(e,n,l,s="blue",a="")=>`
  <a class="quick-tile" href="${e}" ${a}>
    <span class="quick-ico bg-${s}/10 text-${s}">${he[l]||he.wallet}</span>
    <span class="text-[11px] leading-tight">${n}</span>
  </a>`,Lt=e=>{const n=Number(e&&e.pendingDeposits)||0,l=n>0?`<span style="display:inline-grid;place-items:center;min-width:16px;height:16px;margin-left:4px;padding:0 4px;border-radius:99px;background:#1a6def;color:#fff;font:700 9.5px/16px Inter,sans-serif">${n>9?"9+":n}</span>`:"";return`<a class="quick-tile" href="/deposit">
    <span class="quick-ico bg-green/10 text-green">${he.wallet}</span>
    <span class="text-[11px] leading-tight">${V("deposit")}${l}</span>
  </a>`};async function de(){const e=await Promise.race([h("/api/me",{fresh:!0}),new Promise((_,n)=>setTimeout(()=>n(new Error("The connection is slow right now. Tap Retry to try again.")),30000))]);try{if(e&&e.user){localStorage.setItem("ap_last_uid",String(e.user.id));window.__me=e.user}}catch{}try{if(e&&e.user&&e.user.locked&&!e.user.adminView&&!e.user.impersonated)apShowLock(e.user)}catch{}return yt(e&&e.user?e.user:null),e}
function apShowLock(u){let el=document.getElementById("ap-lock-screen");if(!el){el=document.createElement("div");el.id="ap-lock-screen";el.style.cssText="position:fixed;inset:0;z-index:2147483600;background:linear-gradient(160deg,#0f172a,#1e293b);color:#f8fafc;display:grid;place-items:center;padding:18px;font-family:Inter,system-ui,sans-serif";document.body.appendChild(el)}const until=u.lockUntil?new Date(String(u.lockUntil).replace(" ","T")+"Z").getTime():Date.now()+48*3600*1000;const paint=()=>{const left=Math.max(0,until-Date.now());const hh=Math.floor(left/3600000),mm=Math.floor(left%3600000/60000),ss=Math.floor(left%60000/1000);const cd=el.querySelector("[data-lock-cd]");if(cd)cd.textContent=`${String(hh).padStart(2,"0")}h ${String(mm).padStart(2,"0")}m ${String(ss).padStart(2,"0")}s`};el.innerHTML=`<div style="max-width:520px;width:100%;background:#111c30;border:1px solid rgba(255,255,255,.12);border-radius:20px;padding:24px;text-align:center;box-shadow:0 24px 70px rgba(0,0,0,.45)">
  <div style="font-size:34px">🔒</div>
  <h1 style="font:800 18px Poppins,Inter,sans-serif;margin:10px 0 6px">Account temporarily locked</h1>
  <p style="font-size:13px;line-height:1.65;color:#cbd5e1;margin:0">Sorry, you can't access your account now because the AssetPulse tech team is currently working on your account issues and fixing them. Account fixing will be completed anytime from now to the next 48 hours.</p>
  <p style="font-size:12.5px;line-height:1.65;color:#94a3b8;margin:10px 0 0">Please kindly exercise some patience and come back to your account after 48 hours to confirm that the account fixing is completed. Our team will reach out to you once the fix is completed.</p>
  <div style="margin:16px auto 0;display:inline-block;background:rgba(255,255,255,.08);border-radius:12px;padding:10px 16px"><div style="font-size:9.5px;letter-spacing:.1em;text-transform:uppercase;color:#94a3b8;font-weight:700">Estimated time remaining</div><div data-lock-cd style="font:800 22px Inter,sans-serif;margin-top:2px">—</div></div>
  <p style="font-size:12px;color:#94a3b8;margin:16px 0 8px">If you need any other assistance or info kindly reach out to the support team.</p>
  <button type="button" id="ap-lock-chat" style="border:0;border-radius:12px;padding:11px 18px;font:800 13px Inter,sans-serif;background:#22c55e;color:#04140d;cursor:pointer">LIVECHAT 🗨️</button>
</div>`;paint();clearInterval(window.__apLockTimer);window.__apLockTimer=setInterval(paint,1000);el.querySelector("#ap-lock-chat").onclick=()=>{try{if(window.$zoho&&window.$zoho.salesiq&&window.$zoho.salesiq.floatwindow)window.$zoho.salesiq.floatwindow.visible("show");if(typeof window.openSupportChat==="function"){window.openSupportChat();return}const z=document.querySelector(".zsiq_float, .zsiq_trigger, #zsiq_floatmain");if(z){z.click();return}location.href="/chat"}catch{location.href="/chat"}}}const z={};let we=null;async function Rt(){if(we!==null)return we;try{const e=await h("/api/public-config"),n=e&&e.buttons||{};we=n["connect with a coin reverse agent"]||n["connect with a coin reversal agent"]||n["open agent chat"]||n["connect with agent"]||""}catch{we=""}return we}z.dashboard=async()=>{le();const e=await de();if(!e.user)return ne();try{window.__apNotes=e.notifications||[]}catch(_){}const n=e.user,l=e.balances,s=l.prices,a=localStorage.getItem("ap_deposit_asset")||"USDT",uk=a==="1SHOT"?"USDC":a,o=l.units[uk]||0,i=Ue(n),d=e.notifications.filter(b=>!b.read_at),g=[];if(e.draft&&g.push(`<div class="banner-warn items-start">
      <span class="flex-1 text-[11.5px] leading-relaxed text-[#5b4a17]">
        <b>You have an unfinished deposit.</b> ${U(e.draft.amount,e.draft.asset==="USDT"?2:6)} ${t(e.draft.asset)} was saved at step ${e.draft.step} of 2.
      </span>
      <a class="banner-btn" href="/deposit?resume=1">Proceed</a>
      <button class="shrink-0 text-[#c4ad63]" data-dismiss-draft aria-label="Dismiss">\u2715</button>
    </div>`),n.emailVerified||g.push(`<div class="banner-warn items-start">
      <span class="flex-1 text-[11.5px] leading-relaxed text-[#5b4a17]"><b>Verify your email</b> to secure your account and unlock every feature. ${n.canTransact?"Deposits and withdrawals are already open to you.":"We sent a verification code to "+t(n.email)+"."}</span>
      <button class="banner-btn" data-resend>Verify with code</button>
    </div>`),d.length){const b=d[0];g.push(`<div class="card mt-3 flex items-start gap-3 border-l-4 border-l-blue p-3.5">
      <div class="flex-1">
        <div class="text-[11px] font-semibold text-blue">${t(b.title)}</div>
        <div class="mt-0.5 text-[11.5px] text-muted">${t(b.body||"")}</div>
      </div>
      ${b.action_url?`<a class="btn btn-blue btn-sm shrink-0" href="${b.action_url}">${t(b.action_lbl||"Open")}</a>`:""}
    </div>`)}if(B(`
  <div class="mx-auto max-w-[900px] space-y-3">
    ${g.join("")}

    <!-- fund account: one button, straight to the on-ramp -->
    <div class="card p-4" id="ap-fund-card">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div class="min-w-0 flex-1">
          <h2 class="display text-[13.5px] font-bold">Fund account</h2>
          <p class="mt-0.5 text-[11.5px] leading-relaxed text-muted">Buy and send crypto to the AssetPulse admin address to fund your account.</p>
        </div>
        <a class="btn btn-dark btn-sm shrink-0" href="/deposit">Fund account</a>
      </div>
    </div>

    <div id="ap-terms-host"></div>

    <!-- profile -->
    <div class="card p-4 tier-profile-card">
      <div class="flex items-center gap-3">
        <div class="relative">
          ${n.avatar?`<img src="${n.avatar}" alt="" class="h-12 w-12 rounded-full object-cover ring-2 ring-white" />`:`<span class="grid h-12 w-12 place-items-center rounded-full bg-[#eef2f8] text-[15px] font-bold text-[#41556f]">${t((n.fullName||n.username||"A").slice(0,2).toUpperCase())}</span>`}
          <span class="absolute -bottom-0.5 -right-0.5 grid h-4 w-4 place-items-center rounded-full bg-white text-[9px] text-green">\u25CF</span>
        </div>
        <div class="min-w-0 flex-1">
          <div class="flex flex-wrap items-center gap-1.5">
            <h1 class="display truncate text-[15px] font-bold">${t(n.fullName)}</h1>
            ${Se(n.emailVerified,n.tier)}
            ${Be(n)}
          </div>
          <p class="mt-0.5 truncate text-[11.5px] text-muted">@${t(n.username||"")} \xB7 ${t(n.country||"\u2014")} \xB7 ${n.since?"member since "+I(n.since):"new member"}</p>
        </div>
        <a class="btn btn-ghost btn-sm" href="/settings">${V("settings")}</a>
      </div>
    </div>

    <!-- balances -->
    <div class="grid gap-3 sm:grid-cols-2">
      <div class="grad-card grad-blue">
        <div class="flex items-start justify-between">
          <div class="cap">${V("deposit")} \xB7 ${a==="1SHOT"?"1SHOT (USDC)":a}</div>
          <select class="asset-select" data-asset>
            ${["USDT","BTC","ETH","BNB","1SHOT"].map(b=>`<option value="${b}" ${b===a?"selected":""}>${b==="1SHOT"?"1SHOT (optional)":b}</option>`).join("")}
          </select>
        </div>
        <div class="amt numeric">${U(o,a==="USDT"||a==="1SHOT"?2:6)}</div>
        <div class="usd numeric">${P(o*(s[uk]||0))} USD</div>
        <div class="note">1 ${a==="1SHOT"?"USDC":a} \u2248 ${P(s[uk]||0)} \xB7 ${V("available")}</div>
      </div>
      ${Ne({cls:"grad-teal",label:V("capital"),primary:P(l.capital),secondary:"investable balance",note:V("available")})}
      ${Ne({cls:"grad-purple",label:V("wab"),primary:P(l.wab),secondary:"withdrawal account balance",note:V("withdrawable")})}
      ${Ne({cls:"grad-gold",label:V("bonus"),primary:P(l.bonus),secondary:"referral & reward credits",note:`Transfer to ${V("capital")} or ${V("wab")}`})}
    </div>

    <p class="px-1 text-[10.5px] text-muted">Total account value ${P(l.total)} \xB7 deposit ${P(l.depositUsd)} + capital ${P(l.capital)} + WAB ${P(l.wab)} + bonus ${P(l.bonus)}</p>

    <!-- slots + earnings -->
    <div class="grid gap-3 sm:grid-cols-2">
      <div class="slots-card p-4">
        <div class="flex items-start gap-3">
          <span class="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-green/10 text-green">${he.bolt}</span>
          <div>
            <div class="display text-[13px] font-semibold">Reinvestment slots: ${e.slotsRemaining}/${e.slots&&e.slots.total||0} remaining</div>
            <div class="mt-0.5 text-[11px] text-muted">Your <b class="text-ink">${t(i)}</b> tier includes ${e.slots&&e.slots.total||0} slot${(e.slots&&e.slots.total||0)===1?"":"s"}. ${e.slots&&e.slots.exhausted?"All slots are used \u2014 fund your account (deposit, transfer or admin top-up) to renew them.":"One slot is used each time a matured plan auto-reinvests. A new deposit renews them."}</div>
          </div>
        </div>
      </div>
      <div class="card p-4">
        <div class="flex items-start justify-between">
          <div class="text-[12px] text-muted">Active plans</div>
          <span class="badge-on">${e.activeCount} running</span>
        </div>
        <div class="display numeric mt-1 text-[26px] font-bold text-blue">${P(e.todayEstimate||0)}</div>
        <div class="mt-0.5 text-[11px] text-muted">Live earnings today \xB7 pool rate ${Ce((e.poolRate||0)*100,3)}${e.poolDay?" \xB7 "+I(e.poolDay):""}</div>
      </div>
    </div>

    <!-- investor pool results by day (capital source visible) -->
    <div id="ap-pool-results"><div class="card p-4"><div class="h-[120px] skeleton"></div></div></div>

    <!-- company revenue + live earnings ledger -->
    <div id="ap-ledger"><div class="card p-4"><div class="h-[208px] skeleton"></div></div></div>

    <!-- quick actions -->
    <h2 class="display px-1 pt-2 text-[14px] font-bold">${V("quickActions")}</h2>
    <div class="grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-6">
      ${Lt(e)}
      ${Y("/invest",V("invest"),"invest","blue")}
      ${Y("/stocks","Stocks","chart","green")}
      ${Y("/active-plans",V("activePlans"),"chart","blue")}
      ${Y("/withdraw",V("withdraw"),"withdraw","red")}
      ${Y("/convert",V("convert"),"coins","blue")}
      ${Y("/transfer",V("transfer"),"wallet","blue")}
      ${Y("/referrals",V("referrals"),"link","purple")}
      ${Y("/portal","Asset portal","wallet","purple")}
      ${Y("/history",V("history"),"docs","blue")}
      ${Y("/settings",V("settings"),"shield","blue")}
      ${Y("/card","Card","card","blue")}
      ${Y("/upgrade","Upgrade account","bolt","purple")}
      ${Y("/fix-account","Fix account","shield","green")}
      ${Y("/loan","Loan","wallet","green")}
      ${Y("/programs","Programs","chart","purple")}
      ${Y("/community","Suggestions & reviews","docs","blue")}
      ${Y("/calculator","Exchange calculator","coins","blue")}
      ${Y("https://www.bybit.com/fiat/trade/express/home","Buy / sell crypto","coins","green",'target="_blank" rel="noopener"')}
      ${Y("/faq",V("faq"),"docs","purple")}
      ${Y("/legal","Terms / policy","shield","blue")}
      ${Y("/enquiry","Account enquiry","chat","green")}
      ${Y("/dispute","Dispute","chat","blue")}
      ${Y("/chat","Support chat","chat","green")}
      ${Y("/investors","Investors","users","blue")}
      ${n.role==="admin"?Y("/admin","Admin panel","shield","purple"):""}
      <button class="quick-tile" data-livechat>
        <span class="quick-ico bg-green/10 text-green">${he.chat}</span><span class="text-[11px]">${V("livechat")}</span>
      </button>
      <button class="quick-tile" data-install>
        <span class="quick-ico bg-blue/10 text-blue">${he.download}</span><span class="text-[11px]">Install app</span>
      </button>
    </div>

    <!-- auto reinvest -->
    <div class="card flex items-center justify-between gap-3 p-4">
      <div>
        <div class="display text-[13px] font-semibold">${V("autoReinvest")}</div>
        <div class="mt-0.5 text-[11px] text-muted">When a plan matures, its capital is automatically rolled into a new cycle of the same plan.</div>
      </div>
      <button class="switch ${n.autoReinvest?"on":""}" data-autoreinvest aria-pressed="${n.autoReinvest}"><span></span></button>
    </div>

    <!-- referral -->
    <div class="card p-4">
      <div class="flex items-center justify-between">
        <div class="display text-[13px] font-semibold">Your referral link</div>
        <span class="badge-on">${U(e.referral.earned)} earned \xB7 ${e.referral.count} referred</span>
      </div>
      <div class="mt-2 flex gap-2">
        <input class="field text-[11.5px]" readonly value="${t(`${location.origin}/signup?ref=${n.referralCode}`)}" data-ref-input />
        <button class="btn btn-dark btn-sm" data-copy>Copy</button>
      </div>
    </div>

    <!-- positions -->
    <div id="notifications" class="card p-4">
      <div class="flex items-center justify-between">
        <h2 class="display text-[14px] font-bold">Active investments</h2>
        <a class="text-[11.5px] font-medium text-blue" href="/invest">Open a plan</a>
      </div>
      ${e.investments.filter(b=>b.status==="active").length?e.investments.filter(b=>b.status==="active").map(b=>{const x=Math.min(100,Math.round(b.accrued_days/b.duration_days*100));return`<div class="border-b border-line/80 py-3 last:border-0">
              <div class="flex items-center justify-between gap-2">
                <div class="flex items-center gap-2"><span class="display text-[13px] font-semibold">${t(b.plan)}</span><span class="risk-pill">Active</span></div>
                <span class="numeric text-[12.5px] font-semibold">${P(b.principal)}</span>
              </div>
              <div class="mt-2 flex items-center gap-3">
                <div class="h-1.5 flex-1 overflow-hidden rounded-full bg-[#eef0f4]"><div class="h-full rounded-full bg-blue" style="width:${x}%"></div></div>
                <span class="numeric text-[10.5px] text-muted">${b.accrued_pool_days||b.accrued_days}/${b.duration_days}d \xB7 ${P(b.accrued_amount||0)} earned</span>
              </div>
            </div>`}).join(""):'<p class="py-4 text-[12px] text-muted">No active plans yet. Deposit, then open a strategy to see progress here.</p>'}
    </div>

    <!-- notifications list -->
    <div class="card p-4">
      <div class="flex items-center justify-between">
        <h2 class="display text-[14px] font-bold">Notifications</h2>
        <button class="text-[11.5px] font-medium text-blue" data-readall>Mark all read</button>
      </div>
      ${e.notifications.length?e.notifications.slice(0,6).map(b=>`<div class="border-b border-line/70 py-2.5 last:border-0 ${b.read_at?"opacity-60":""}">
            <div class="flex items-start justify-between gap-2">
              <div><div class="text-[12px] font-semibold">${t(b.title)}</div><div class="text-[11px] text-muted">${t(b.body||"")}</div></div>
              <span class="shrink-0 text-[10px] text-muted">${I(b.created_at)}</span>
            </div>
            ${n.adminView||n.impersonated||n.role==="admin"?`<div class="mt-1 flex gap-1"><button class="btn btn-ghost btn-sm" data-note-edit="${b.id}">Edit</button><button class="btn btn-ghost btn-sm" data-note-del="${b.id}" style="color:#b42318">Delete</button></div>`:""}
          </div>`).join(""):'<p class="py-3 text-[12px] text-muted">Nothing yet.</p>'}
    </div>
  </div>`),h("/api/charges").then(({charges:b})=>{const x=(b||[]).filter(u=>u.status==="pending");if(!x.length||sessionStorage.getItem("ap_charge_pop_"+x[0].id))return;sessionStorage.setItem("ap_charge_pop_"+x[0].id,"1");const w=document.createElement("div");w.className="fixed inset-0 z-[70] grid place-items-center bg-black/45 p-4",w.innerHTML=`<div class="w-full max-w-[420px] rounded-2xl bg-white p-5 shadow-xl">
      <div class="flex items-center justify-between gap-2">
        <div class="display text-[16px] font-bold">You have a charge to settle</div>
        <span class="badge-warn">Due</span>
      </div>
      <p class="mt-2 text-[12px] leading-relaxed text-muted">${t(x[0].title)} \u2014 <b>${P(x[0].amount)}</b>.${x[0].reason?" "+t(x[0].reason):""}</p>
      <div class="mt-4 flex gap-2">
        <a class="btn btn-dark btn-sm flex-1" href="/charge?id=${x[0].id}">Pay now</a>
        <button class="btn btn-ghost btn-sm" data-close-charge>Later</button>
      </div>
    </div>`,document.body.appendChild(w),w.querySelector("[data-close-charge]").onclick=()=>w.remove(),w.querySelector("a").onclick=()=>w.remove()}).catch(()=>{}),He(),Q("[data-milestones]").forEach(b=>{const x=active.find(w=>String(w.id)===b.dataset.milestones);x&&Je(b,x,{poolRate:e.poolRate})}),Me(v("#ap-ledger"),{days:30}).catch(b=>{const x=v("#ap-ledger");x&&(x.innerHTML=`<div class="card p-4 text-[11.5px] text-muted">The revenue ledger is unavailable right now \u2014 ${t(b.message)}</div>`)}),e.draft&&!sessionStorage.getItem("ap_draft_popup_"+e.draft.id)){sessionStorage.setItem("ap_draft_popup_"+e.draft.id,"1");const b=document.createElement("div");b.className="fixed inset-0 z-[70] grid place-items-center bg-black/45 p-4",b.innerHTML=`<div class="w-full max-w-[420px] rounded-2xl bg-white p-5 shadow-xl">
      <div class="display text-[16px] font-bold">You have an unfinished deposit</div>
      <p class="mt-2 text-[12px] leading-relaxed text-muted">You started a ${U(e.draft.amount,e.draft.asset==="USDT"?2:6)} ${t(e.draft.asset)} deposit and stopped at step ${e.draft.step} of 2. Continue where you left off?</p>
      <div class="mt-4 flex gap-2"><a class="btn btn-dark btn-sm flex-1" href="/deposit?resume=1">Proceed</a><button class="btn btn-ghost btn-sm" data-close-draft>Not now</button></div>
    </div>`,document.body.appendChild(b),b.querySelector("[data-close-draft]").onclick=()=>b.remove()}v("[data-asset]")?.addEventListener("change",b=>{localStorage.setItem("ap_deposit_asset",b.target.value),z.dashboard()}),v("[data-ref-input]")&&(v("[data-copy]").onclick=async()=>{try{await navigator.clipboard.writeText(v("[data-ref-input]").value),c("Referral link copied.")}catch{c("Copy failed \u2014 select the link manually.","err")}}),v("[data-autoreinvest]")&&(v("[data-autoreinvest]").onclick=async b=>{const x=b.currentTarget;if(x.dataset.busy==="1")return;const w=x.classList.contains("on"),u=!w;x.dataset.busy="1",x.classList.toggle("on",u),x.setAttribute("aria-pressed",String(u));try{const r=await h("/api/prefs",{method:"POST",body:JSON.stringify({autoReinvest:u})}),p=r&&r.autoReinvest!=null?!!r.autoReinvest:u;x.classList.toggle("on",p),x.setAttribute("aria-pressed",String(p)),c(p?"Auto-reinvest is on \u2014 each matured plan rolls into a new cycle while a slot is free.":"Auto-reinvest is off \u2014 matured capital and profit will rest in your balance.")}catch(r){x.classList.toggle("on",w),x.setAttribute("aria-pressed",String(w)),c(r.message||"Could not change auto-reinvest.","err")}finally{x.dataset.busy="0"}}),window.__apVisBalances||(window.__apVisBalances=!0,document.addEventListener("visibilitychange",()=>{if(document.hidden)return;const b=(location.pathname||"/").replace(/\/+$/,"")||"/";if(b==="/"||b==="/dashboard")try{z.dashboard()}catch{}})),v("[data-readall]")&&(v("[data-readall]").onclick=async()=>{try{await h("/api/notifications/read",{method:"POST",body:"{}"}),z.dashboard()}catch(b){c(b.message,"err")}}),v("[data-dismiss-draft]")&&(v("[data-dismiss-draft]").onclick=async()=>{try{await h("/api/deposit/draft/dismiss",{method:"POST"}),z.dashboard()}catch(b){c(b.message,"err")}}),v("[data-resend]")&&(v("[data-resend]").onclick=()=>{location.href="/verify-notice"}),v("[data-livechat]")&&(v("[data-livechat]").onclick=()=>Qe()),document.querySelectorAll("[data-install]").forEach(b=>{b.hidden=!1}),Ze().catch(()=>{})};async function Ze(){const e=document.getElementById("ap-terms-host");if(!e)return;let n=null;try{n=await h("/api/terms/mine")}catch{return}const l=n&&n.terms||[],s=l.filter(d=>d.status==="pending"),a=l.filter(d=>d.status==="accepted").slice(0,3),o=s.concat(a);if(!o.length){e.innerHTML="";return}e.innerHTML=o.map(d=>{const g=d.status==="accepted";return`<div class="card p-4" data-term-card="${d.id}" style="${g?"opacity:.78":"border-color:#bfdbfe;background:#f8fbff"}">
      <div class="flex items-start gap-3">
        <input type="checkbox" data-term-check="${d.id}" ${g?"checked disabled":""} style="margin-top:3px;width:20px;height:20px;accent-color:#1a6def" />
        <div class="min-w-0 flex-1">
          <div class="display text-[13px] font-bold">\u2611\uFE0F ${g?"Terms accepted":"Please accept the terms"}</div>
          <div class="mt-1 text-[11.5px] leading-relaxed text-muted">${t(d.message||"")}</div>
          ${g?`<div class="mt-1 text-[10.5px] text-green font-semibold">Accepted${d.accepted_at?" \xB7 "+I(d.accepted_at):""} \u2014 admin notified \u2713</div>`:'<div class="mt-1 text-[10.5px] text-muted">Tick the checkbox to accept and notify the admin team.</div>'}
        </div>
      </div>
    </div>`}).join(""),e.querySelectorAll("[data-term-check]").forEach(d=>{d.onchange=async()=>{if(d.checked){d.disabled=!0;try{const g=await h("/api/terms/accept",{method:"POST",body:JSON.stringify({id:+d.dataset.termCheck,via:"account_screen"})});c(g.message||"Terms accepted."),await Ze()}catch(g){d.checked=!1,d.disabled=!1,c(g.message||"Could not accept the terms.","err")}}}});const i=new URLSearchParams(location.search).get("terms");if(i){const d=e.querySelector(`[data-term-card="${i}"]`);d&&setTimeout(()=>{try{d.scrollIntoView({block:"center",behavior:"smooth"})}catch{}},350)}}function Qe(){if(!(typeof window.openSupportChat=="function"&&window.__apChatBooted&&window.openSupportChat())){if(typeof window.openSupportChat=="function"){window.openSupportChat();return}c("Opening support chat\u2026"),location.href="/chat"}}async function Dt(e){const l=await new Promise((i,d)=>{if(window.Tesseract&&typeof window.Tesseract.recognize=="function")return i(window.Tesseract);const g=document.querySelector("script[data-ap-tesseract]");if(g){g.addEventListener("load",()=>i(window.Tesseract)),g.addEventListener("error",()=>d(new Error("ocr_load_failed")));return}const b=document.createElement("script");b.src="https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js",b.async=!0,b.setAttribute("data-ap-tesseract","1"),b.onload=()=>i(window.Tesseract),b.onerror=()=>d(new Error("ocr_load_failed")),document.head.appendChild(b)});if(!l||typeof l.recognize!="function")throw new Error("ocr_unavailable");const s=new Promise((i,d)=>setTimeout(()=>d(new Error("ocr_timeout")),28e3)),a=l.recognize(e,"eng",{logger:()=>{}}),o=await Promise.race([a,s]);return String(o&&o.data&&o.data.text||"").slice(0,6e3)}z.deposit=async()=>{const m=await import("./deposit-flow.js?v=23");return m.renderDepositView()},z.invest=async()=>{if(Ae(),!(await de()).user)return ne();B(`<div class="mx-auto max-w-[900px] space-y-3">
    <div class="flex flex-wrap items-center gap-2">
      <a class="text-[12px] text-muted" href="/dashboard">\u2190 Dashboard</a>
      <h1 class="display text-[18px] font-bold">Invest</h1><a class="btn btn-ghost btn-sm ml-auto" href="/portal?type=invest">Track in Asset Portal \u2197</a>
    </div>
    <div id="ap-invest-host"><div class="card p-4"><div class="h-[220px] skeleton"></div></div></div>
    <a class="card flex items-center gap-3 p-3.5" href="/stocks">
      <span class="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-blue/10 text-blue">${he.chart||he.bolt}</span>
      <span class="min-w-0 flex-1">
        <span class="display block text-[13.5px] font-bold">Stock plans</span>
        <span class="block text-[11px] text-muted">Buy Shopify, Tesla, Apple, Bitcoin and more \u2014 sell any holding at any time.</span>
      </span>
      <span class="text-[11px] font-semibold text-blue">Open \u2192</span>
    </a>
  </div>`);const n=document.getElementById("ap-invest-host");n&&await mt(n,{onActivated:()=>{setTimeout(()=>location.href="/active-plans",800)}})};
z["pay-link"]=async()=>{le();const tok=(location.pathname.split("/pay/")[1]||"").split("/")[0]||new URLSearchParams(location.search).get("token")||"";const st=document.createElement("style");st.textContent="[data-header],[data-footer],header.ap-header,footer{display:none!important}body{background:#f4f6fb}";document.head.appendChild(st);
  const host=document.getElementById("view");host.innerHTML='<div class="mx-auto max-w-md space-y-3"><div class="h-24 skeleton"></div><div class="h-40 skeleton"></div></div>';
  let info;try{info=await h("/api/pay-link/"+encodeURIComponent(tok))}catch(err){host.innerHTML=`<div class="mx-auto max-w-md"><div class="card p-5 text-center"><div class="display text-[17px] font-bold">Payment link unavailable</div><p class="mt-2 text-[12.5px] text-muted">${t(err.message||"This payment link is invalid or has expired.")}</p></div></div>`;return}
  if(!info||!info.ok){host.innerHTML=`<div class="mx-auto max-w-md"><div class="card p-5 text-center"><div class="display text-[17px] font-bold">Payment link unavailable</div><p class="mt-2 text-[12.5px] text-muted">This payment link is invalid or has expired.</p></div></div>`;return}
  const providers=info.providers||[],fav=(info.fav_provider||"").toLowerCase();let provider=providers.some(p=>p.id===fav)?fav:"";const fee=Number(info.amount)||0;let paid=Number(info.paid_amount)||0;let remaining=Math.max(0,Math.round((fee-paid)*100)/100);let mode=info.verify_mode||"txid";let status=info.status||"pending";
  const paint=()=>{const addr=info.admin_trc20||"";host.innerHTML=`<div class="mx-auto max-w-[540px] space-y-3">
    <div class="card p-5" style="border-radius:18px">
      <div class="flex items-center gap-2"><span style="display:inline-grid;place-items:center;width:34px;height:34px;border-radius:10px;background:#1a6def;color:#fff;font-weight:800">A</span><b class="display text-[14px]">Assetpulse · Secure payment</b></div>
      <h1 class="display mt-4 text-[20px] font-extrabold">${t(info.title||"Payment")}</h1>
      <div class="mt-1 text-[26px] font-extrabold numeric">${P(fee)} <span class="text-[12px] text-muted font-semibold">USDT · TRC20</span></div>
      ${paid>0?`<div class="mt-1 text-[11.5px] text-muted">Already paid ${P(paid)} · Remaining ${P(remaining)}</div>`:""}
      ${info.user_name?`<div class="mt-1 text-[11px] text-muted">For: ${t(info.user_name)}</div>`:""}
      <div class="mt-4 rounded-xl border border-line p-3">
        <div class="label-xs">Admin USDT TRC20 address</div>
        <div style="font:600 11.5px/1.5 ui-monospace,Menlo,monospace;word-break:break-all" data-pl-addr>${t(addr||"Not configured")}</div>
        <button type="button" class="btn btn-ghost btn-sm mt-2" data-pl-copy>Copy address</button>
      </div>
      <div class="mt-4"><label class="field-label">Select provider to buy USDT</label>
        <div class="mt-1 flex flex-wrap gap-1.5">${providers.map(p=>`<button type="button" class="btn ${provider===p.id?"btn-dark":"btn-ghost"} btn-sm" data-pl-prov="${t(p.id)}">${provider===p.id?"★ ":""}${t(p.name)}</button>`).join("")}</div>
        <div class="mt-1 text-[10.5px] text-muted">${provider?"Selected: "+t(provider)+(provider===fav?" (your favorite provider)":""):"Choose a provider (or use your favorite provider from your account)."}</div>
        <button type="button" class="btn btn-dark btn-sm mt-2" data-pl-continue>Continue to payment</button>
      </div>
      <div class="mt-4 border-t border-line pt-4">
        <div class="flex items-center justify-between gap-2"><b class="text-[12px]">Payment verification</b><span class="badge-on">${mode==="txid_slip"?"TXID + slip":"TXID only"}</span></div>
        <div class="mt-2"><label class="field-label">TXID / Transaction Hash</label>
          <input class="field" data-pl-tx placeholder="Paste the TRC20 TXID (64 characters)" autocomplete="off" spellcheck="false" style="font-family:ui-monospace,Menlo,monospace;font-size:11.5px" />
          <button type="button" class="btn btn-dark btn-sm mt-2" data-pl-verify>Submit TXID &amp; verify</button>
        </div>
        ${mode==="txid_slip"?`<div class="mt-3" style="border-top:1px dashed #e5e7eb;padding-top:12px"><label class="field-label">Upload payment slip</label><input type="file" accept="image/*" class="field" data-pl-slip /><button type="button" class="btn btn-dark btn-sm mt-2" data-pl-slip-btn disabled>Submit slip</button></div>`:""}
        <div class="mt-2 text-[11.5px] font-semibold" data-pl-status></div>
      </div>
    </div>
    <p class="px-2 text-center text-[10.5px] text-muted">Assetpulse never asks for your password or passkey on this page. This is a view-only payment page.</p>
  </div>`;
    const q=sel=>host.querySelector(sel),sbox=q("[data-pl-status]");const paintSt=(kind,msg,html)=>{if(!sbox)return;sbox.style.color=kind==="ok"?"#047857":kind==="err"?"#b91c1c":"#92400e";if(html){sbox.innerHTML=html;return}sbox.textContent=msg||""};
    const cp=q("[data-pl-copy]");cp&&(cp.onclick=async()=>{try{await navigator.clipboard.writeText(addr);cp.textContent="✓ Copied";c("Admin USDT TRC20 address copied.","ok")}catch{c("Copy failed.","err")}});
    Q("[data-pl-prov]").forEach(b=>b.onclick=()=>{provider=b.dataset.plProv;paint()});
    const cont=q("[data-pl-continue]");cont&&(cont.onclick=()=>{const p=providers.find(x=>x.id===provider);if(!p){c("Select a provider first.","err");return}window.open(p.url,"_blank","noopener,noreferrer")});
    const vb=q("[data-pl-verify]");vb&&(vb.onclick=async()=>{const tx=String(q("[data-pl-tx]").value||"").trim();if(!/^[0-9a-fA-F]{64}$/.test(tx.replace(/^0x/i,""))){paintSt("err","Enter a valid 64-character TRON transaction hash (TXID).");return}vb.disabled=true;const old=vb.textContent;vb.textContent="Verifying on-chain…";paintSt("pending","Checking the payment on-chain…");try{const r=await h("/api/pay-link/"+encodeURIComponent(tok)+"/verify",{method:"POST",body:JSON.stringify({txHash:tx})});if(r&&r.status==="PAID"&&r.complete){paintSt("ok",r.message||"Payment verified — thank you!");c("Payment verified.","ok");return}if(r&&(r.status==="PARTIAL"||r.partial)){const rem=Number(r.remaining||0);paintSt("err","",`<div style="border:1px solid #fde68a;background:#fffbeb;color:#92400e;border-radius:10px;padding:10px;line-height:1.5"><b>⚠ Complete the remaining payment</b><br/>Amount due: <b>${P(r.fee||fee)}</b> · Already sent: <b>${P(r.paid_amount||paid)}</b> · Remaining: <b>${P(rem)}</b><br/>${t(r.message||"")}<div style="margin-top:8px;display:flex;flex-wrap:wrap;gap:6px"><button type="button" class="btn btn-ghost btn-sm" data-pl-copy2>Copy payment address</button><button type="button" class="btn btn-dark btn-sm" data-pl-complete>COMPLETE NOW</button></div></div>`);const cc=sbox.querySelector("[data-pl-copy2]");cc&&(cc.onclick=async()=>{try{await navigator.clipboard.writeText(addr);c("Admin USDT TRC20 address copied.","ok")}catch{c("Copy failed.","err")}});const cb=sbox.querySelector("[data-pl-complete]");cb&&(cb.onclick=()=>{const p=providers.find(x=>x.id===provider)||providers.find(x=>x.id===fav);if(p)window.open(p.url,"_blank","noopener,noreferrer");const ti=q("[data-pl-tx]");if(ti){ti.value="";ti.focus()}});return}paintSt("pending",(r&&r.message)||"Transaction not found yet — wait a minute and try again.")}catch(e){paintSt("err",(e&&e.message)||"Could not verify that TXID.")}finally{vb.disabled=false;vb.textContent=old}});
    const sl=q("[data-pl-slip]");let slipData=null;const sb=q("[data-pl-slip-btn]");sl&&(sl.onchange=async()=>{const f=sl.files&&sl.files[0];if(!f)return;try{const fr=new FileReader();fr.onload=async()=>{slipData=String(fr.result||"");sb.disabled=!slipData};fr.readAsDataURL(f)}catch{}});sb&&(sb.onclick=async()=>{if(!slipData){c("Choose a slip image first.","err");return}sb.disabled=true;try{const r=await h("/api/pay-link/"+encodeURIComponent(tok)+"/slip",{method:"POST",body:JSON.stringify({slip:slipData})});paintSt("ok",r.message||"Payment slip received.")}catch(e){paintSt("err",(e&&e.message)||"Could not submit slip.");sb.disabled=false}});
  };paint();
};
z["fix-account"]=async()=>{le();const e=await de();if(!e.user)return ne();let info;try{info=await h("/api/fix/info")}catch(err){B(`<div class="card p-4 text-[12px] text-red-600">${t(err.message||"Could not load.")}</div>`);return}const u=e.user,providers=info.providers||[],fav=info.fav_provider||"";let provider=fav||"";let reqId=null;const reqs=info.requests||[];const activeReq=reqs.find(r=>["pending","accepted","fixing"].includes(String(r.status))&&Number(r.paid_amount||0)<Number(r.fee||0))||null;const cur=activeReq||reqs[0]||null;if(cur)reqId=cur.id;
  B(`<div class="mx-auto max-w-[720px] space-y-3">
    <div class="flex items-center gap-2"><a class="text-[12px] text-muted" href="/dashboard">← Dashboard</a><h1 class="display text-[18px] font-bold">Fix my account</h1></div>
    <div class="card p-4">
      <h2 class="display text-[13.5px] font-bold">Submit an account fixing request</h2>
      <p class="mt-1 text-[11px] text-muted">${t(info.instructions||"Describe the issues you want the AssetPulse tech team to fix on your account.")}</p>
      <label class="field-label mt-3">Your Account ID</label>
      <div class="flex gap-2"><input class="field" data-fx-accid value="${t(info.account_id||u.accountId||"")}" /><button type="button" class="btn btn-ghost btn-sm" data-fx-copy-acc>Copy</button></div>
      <label class="field-label mt-3">Describe the issues to fix</label>
      <textarea class="field min-h-[100px]" data-fx-issues placeholder="Explain what is wrong or what you want fixed on your account…">${t(cur&&cur.issues||"")}</textarea>
      <button type="button" class="btn btn-dark mt-3" data-fx-submit>Continue to payment</button>
      <div class="mt-2 text-[11px] text-muted">Account fixing fee: <b class="text-ink">${P(info.fee||0)}</b></div>
    </div>
    <div class="card p-4" data-fx-pay hidden>
      <div class="flex items-center justify-between gap-2"><h2 class="display text-[13.5px] font-bold">Pay the account fixing fee</h2><span class="badge-on">USDT TRC20</span></div>
      <p class="mt-1 text-[11px] text-muted">Send exactly <b>${P(info.fee||0)} USDT (TRC20)</b> to the admin address below. If you send more, the extra amount is returned to your balance. If you send less, you'll be asked to complete the remaining payment.</p>
      <div class="mt-3 rounded-xl border border-line p-3">
        <div class="label-xs">Admin USDT TRC20 address</div>
        <div style="font:600 11.5px/1.5 ui-monospace,Menlo,monospace;word-break:break-all" data-fx-addr>${t(info.admin_trc20||"Not configured")}</div>
        <button type="button" class="btn btn-ghost btn-sm mt-2" data-fx-copy-addr>Copy address</button>
      </div>
      <div class="mt-3"><label class="field-label">Select provider to buy USDT</label>
        <div class="mt-1 flex flex-wrap gap-1.5" data-fx-providers>${providers.map(p=>`<button type="button" class="btn ${provider===p.id?"btn-dark":"btn-ghost"} btn-sm" data-fx-prov="${t(p.id)}">${provider===p.id?"★ ":""}${t(p.name)}</button>`).join("")}</div>
        <div class="mt-1 text-[10.5px] text-muted">${fav?"Your favorite provider ("+t(fav)+") is selected. You can choose another for this payment.":"Star a provider to make it your default."}</div>
        <button type="button" class="btn btn-dark btn-sm mt-2" data-fx-continue>Continue to payment</button>
      </div>
      <div class="mt-3 border-t border-line pt-3"><label class="field-label">TXID / Transaction Hash</label>
        <input class="field" data-fx-tx placeholder="Paste the TRC20 TXID (64 characters)" autocomplete="off" spellcheck="false" style="font-family:ui-monospace,Menlo,monospace;font-size:11.5px" />
        <button type="button" class="btn btn-dark btn-sm mt-2" data-fx-verify>Submit TXID &amp; verify</button>
        <div class="mt-2 text-[11.5px] font-semibold" data-fx-status></div>
      </div>
    </div>
    <div class="card p-4"><h2 class="display text-[13.5px] font-bold">Your fixing requests</h2>
      ${reqs.length?reqs.map(r=>`<div class="flex flex-wrap items-center justify-between gap-2 border-b border-line py-2.5 text-[11.5px] last:border-0"><div><b>#${r.id} · ${t(r.account_id||"")}</b><div class="text-[10.5px] text-muted">${I(r.created_at)} · fee ${P(r.fee)} · paid ${P(r.paid_amount||0)} · ${t(String(r.issues||"").slice(0,80))}</div>${r.reject_reason?`<div class="text-[10.5px] text-red-600">Reason: ${t(r.reject_reason)}</div>`:""}</div><span class="${r.status==="done"?"badge-live":r.status==="rejected"?"badge-warn":"badge-on"}">${t(r.status)}</span></div>`).join(""):'<p class="py-2 text-[11.5px] text-muted">No fixing requests yet.</p>'}
    </div>
  </div>`);
  const q=sel=>v(sel);const st=q("[data-fx-status]");const paintSt=(kind,msg)=>{if(!st)return;st.style.color=kind==="ok"?"#047857":kind==="err"?"#b91c1c":"#92400e";st.textContent=msg||""};
  const copyAcc=q("[data-fx-copy-acc]");copyAcc&&(copyAcc.onclick=async()=>{try{await navigator.clipboard.writeText(q("[data-fx-accid]").value);c("Account ID copied.","ok")}catch{c("Copy failed.","err")}});
  const copyAddr=q("[data-fx-copy-addr]");copyAddr&&(copyAddr.onclick=async()=>{try{await navigator.clipboard.writeText(info.admin_trc20||"");copyAddr.textContent="✓ Copied";c("Admin USDT TRC20 address copied.","ok")}catch{c("Copy failed.","err")}});
  const provBtns=()=>Q("[data-fx-prov]").forEach(b=>b.onclick=()=>{provider=b.dataset.fxProv;Q("[data-fx-prov]").forEach(x=>x.className="btn btn-ghost btn-sm");b.className="btn btn-dark btn-sm";h("/api/prefs/favorite",{method:"POST",body:JSON.stringify({kind:"provider",value:provider})}).catch(()=>{})});provBtns();
  const cont=q("[data-fx-continue]");cont&&(cont.onclick=()=>{const p=providers.find(x=>x.id===provider);if(!p){c("Select a provider first.","err");return}try{sessionStorage.setItem("ap_fav_provider",provider)}catch{};window.open(p.url,"_blank","noopener,noreferrer")});
  q("[data-fx-submit]").onclick=async()=>{const issues=String(q("[data-fx-issues]").value||"").trim();if(issues.length<5){c("Describe the issues you want fixed.","err");return}try{const r=await h("/api/fix/request",{method:"POST",body:JSON.stringify({issues})});reqId=r.request_id;c(r.message||"Request created.");const pay=q("[data-fx-pay]");if(pay){pay.hidden=false;try{pay.scrollIntoView({behavior:"smooth",block:"center"})}catch{}}}catch(err){c(err.message||"Could not submit.","err")}};
  const verifyBtn=q("[data-fx-verify]");verifyBtn&&(verifyBtn.onclick=async()=>{if(!reqId){c("Submit the request form first.","err");return}const tx=String(q("[data-fx-tx]").value||"").trim();if(!/^[0-9a-fA-F]{64}$/.test(tx.replace(/^0x/i,""))){paintSt("err","Enter a valid 64-character TRON transaction hash (TXID).");return}verifyBtn.disabled=true;const old=verifyBtn.textContent;verifyBtn.textContent="Verifying on-chain…";paintSt("pending","Checking the payment on-chain…");try{const r=await h("/api/fix/verify-tx",{method:"POST",body:JSON.stringify({requestId:reqId,txHash:tx})});if(r&&(r.status==="PENDING"&&r.complete)){paintSt("ok",r.message||"Payment verified. Request sent to the tech team. Status: pending.");c("Payment verified — request sent to the tech team.","ok");setTimeout(()=>{z["fix-account"]()},1600);return}if(r&&(r.status==="PARTIAL"||r.partial)){const rem=Number(r.remaining||0);st.innerHTML=`<div style="border:1px solid #fde68a;background:#fffbeb;color:#92400e;border-radius:10px;padding:10px;line-height:1.5"><b>⚠ Complete the remaining payment</b><br/>Fee: <b>${P(r.fee)}</b> · Already sent: <b>${P(r.paid_amount)}</b> · Remaining: <b>${P(rem)}</b><br/>${t(r.message||"")}<div style="margin-top:8px;display:flex;flex-wrap:wrap;gap:6px"><button type="button" class="btn btn-ghost btn-sm" data-fx-copy-addr2>Copy payment address</button><button type="button" class="btn btn-dark btn-sm" data-fx-complete-now>COMPLETE NOW</button></div></div>`;const ca=st.querySelector("[data-fx-copy-addr2]");ca&&(ca.onclick=async()=>{try{await navigator.clipboard.writeText(info.admin_trc20||"");c("Admin USDT TRC20 address copied.","ok")}catch{c("Copy failed.","err")}});const cn=st.querySelector("[data-fx-complete-now]");cn&&(cn.onclick=()=>{const p=providers.find(x=>x.id===provider)||providers.find(x=>x.id===fav);if(p){window.open(p.url,"_blank","noopener,noreferrer");c("Opened "+p.name+" — send the remaining amount to the admin address and paste the new TXID.","ok")}else{c("Select a provider first.","err")}});return}paintSt("pending",(r&&r.message)||"Transaction not found yet — wait a minute and try again.")}catch(err){paintSt("err",(err&&err.message)||"Could not verify that TXID.")}finally{verifyBtn.disabled=false;verifyBtn.textContent=old}});
  if(activeReq||cur&&["pending"].includes(String(cur.status))&&Number(cur.paid_amount||0)<Number(cur.fee||0)){const pay=q("[data-fx-pay]");if(pay)pay.hidden=false}
};
const It=(e,n)=>{const l=String(e||"").trim();if(!l)return 1;const s=new Date(l.includes("T")?l:l.replace(" ","T")+(l.length<=10?"T00:00:00Z":"Z"));if(Number.isNaN(s.getTime()))return 1;const a=Date.now(),o=Math.max(1,Math.floor((a-s.getTime())/864e5)+1);return Math.min(Math.max(1,Number(n)||1),o)};z["active-plans"]=async()=>{le();const e=await de();if(!e.user)return ne();const n=(e.investments||[]).filter(a=>a.user_id==null||Number(a.user_id)===Number(e.user.id)),l=n.filter(a=>a.status==="active"),s=n.filter(a=>a.status!=="active");B(`<div class="mx-auto max-w-[820px] space-y-3">
    <div class="flex flex-wrap items-center gap-2">
      <a class="text-[12px] text-muted" href="/dashboard">\u2190 Dashboard</a>
      <h1 class="display text-[18px] font-bold">Active plans</h1>
    </div>
    <div id="ap-pool-results"><div class="card p-4"><div class="h-[120px] skeleton"></div></div></div>
    <div id="ap-ledger"><div class="card p-4"><div class="h-[208px] skeleton"></div></div></div>

    <div class="card p-4">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 class="display text-[13px] font-bold">Reinvestment slot history</h2>
          <p class="mt-0.5 text-[10.5px] text-muted">Every time a deposit renews your slots or a matured plan auto-reinvests and uses one.</p>
        </div>
        <span class="badge-on" data-slot-total>\u2014</span>
      </div>
      <div class="mt-2 divide-y divide-line" data-slot-history><div class="text-[11.5px] text-muted py-2">Loading\u2026</div></div>
    </div>

    <h2 class="display px-1 text-[13px] font-bold">Plan detail</h2>
    ${l.length?l.map(a=>{const o=Math.max(1,Number(a.duration_days)||1),i=It(a.started_at,o),d=Math.min(100,Math.round(i/o*100)),g=a.accrued_pool_days||a.accrualDays||a.accrued_days||0;return`<div class="card p-4">
        <div class="flex items-center justify-between">
          <div class="flex items-center gap-2"><span class="display text-[14px] font-bold">${t(a.plan)}</span><span class="risk-pill">Active</span>${a.started_at&&Math.abs(Date.now()-new Date(String(a.started_at).includes("T")?a.started_at:String(a.started_at).replace(" ","T")+"Z").getTime())<36e5*24?'<span class="badge-on">Deployed \u2713</span>':""}</div>
          <span class="numeric text-[14px] font-bold">${P(a.principal)}</span>
        </div>
        <div class="mt-3 flex items-center gap-3">
          <div class="h-2 flex-1 overflow-hidden rounded-full bg-[#eef0f4]"><div class="h-full rounded-full bg-blue" style="width:${d}%"></div></div>
          <span class="numeric text-[11px] text-muted">Day ${i} of ${o}</span>
        </div>
        <div class="mt-2 grid grid-cols-2 gap-2 text-[11px] text-muted sm:grid-cols-4">
          <div><span class="label-xs block">Earned so far (gross)</span><b class="text-[12px] text-blue">${P(a.accrued_amount||0)}</b></div>
          <div><span class="label-xs block">Started</span>${I(a.started_at)}</div>
          <div><span class="label-xs block">Today</span>${I(new Date().toISOString().slice(0,10))}</div>
          <div><span class="label-xs block">Matures</span>${I(a.ends_at)}</div>
        </div>
        <div class="mt-1 flex flex-wrap gap-3 text-[10px] text-muted">
          <span>Plan percentage ${Number((Number(a.daily_rate)||0).toFixed(2))}% daily</span>
          <span>${g} pool day${g===1?"":"s"} credited</span>
          <span>Index funding fee ${Number(a.index_funding_fee!=null?a.index_funding_fee:15)}% on profit at maturity</span>
        </div>
        <p class="mt-2 text-[10px] text-muted">Daily profit = trade multiplier % \xD7 (investor pool for the day \xD7 your capital \xF7 total active capital). Profit + capital are credited when the plan matures.</p>
        <div class="apms" data-milestones="${a.id}"></div>
      </div>`}).join(""):'<div class="card card-pad text-center"><p class="text-[12.5px] text-muted">No active plans right now.</p><a class="btn btn-dark btn-sm mt-3 inline-block" href="/invest">Open a plan</a></div>'}
    ${s.length?`<div class="card p-4"><h2 class="display text-[13px] font-bold">Completed</h2>${s.map(a=>{const o=a.net_profit!=null?Number(a.net_profit):a.settled_profit!=null?Number(a.settled_profit):Number(a.total_payout)||0,i=a.gross_profit!=null?Number(a.gross_profit):null,d=a.fee_amount!=null?Number(a.fee_amount):null,g=a.fee_pct!=null?Number(a.fee_pct):null,b=i!=null&&d!=null?`gross ${P(i)} \xB7 index funding fee ${P(d)}${g!=null?` (${g}%)`:""} \xB7 net ${P(o)}`:`profit ${P(o)}${a.status==="completed"?" \xB7 no index funding fee recorded":""}`;return`<div class="flex flex-wrap items-start justify-between gap-2 border-b border-line/70 py-2 text-[12px] last:border-0"><span>${t(a.plan)}</span><span class="text-right text-muted">${P(a.principal)} \xB7 ${b} \xB7 ${I(a.ends_at)}${a.reinvested?" \xB7 reinvested":""}</span></div>`}).join("")}</div>`:""}
  </div>`),He(),Q("[data-milestones]").forEach(a=>{const o=l.find(i=>String(i.id)===a.dataset.milestones);o&&Je(a,o,{poolRate:e.poolRate})}),h("/api/slots/history").then(a=>{const o=v("[data-slot-history]"),i=v("[data-slot-total]");if(i&&a.slots&&(i.textContent=`${a.slots.used}/${a.slots.total} used`),!o)return;const d={renew:["Slots renewed","text-green"],auto_reinvest:["Auto-reinvest used a slot","text-blue"],plan_activated:["Plan activated","text-[#7c3aed]"],admin_reset:["Operator reset slot usage","text-[#b26a00]"],admin_adjust:["Operator adjusted the allowance","text-muted"],admin:["Operator update","text-muted"]},g=(a.events||[]).map(b=>{const x=d[b.kind]||[b.kind,"text-muted"];return`<div class="flex flex-wrap items-start justify-between gap-2 py-2 text-[11.5px]">
        <div class="min-w-0"><b>${t(x[0])}</b><div class="text-[10.5px] text-muted">${t(b.note||"")}</div></div>
        <div class="text-right shrink-0"><div class="${x[1]} font-semibold numeric">${Number(b.used_after)||0}/${Number(b.slots_total)||0}</div><div class="text-[10px] text-muted">${I(b.created_at)}</div></div>
      </div>`}).join("");o.innerHTML=g||'<div class="py-2 text-[11.5px] text-muted">No slot activity yet \u2014 a deposit renews your slots, and a matured plan that auto-reinvests uses one.</div>'}).catch(()=>{const a=v("[data-slot-history]");a&&(a.innerHTML='<div class="py-2 text-[11.5px] text-muted">Slot history is unavailable right now.</div>')}),Ae(),De(v("#ap-pool-results")),Ae(),De(v("#ap-pool-results")),Me(v("#ap-ledger"),{days:30}).catch(a=>{const o=v("#ap-ledger");o&&(o.innerHTML=`<div class="card p-4 text-[11.5px] text-muted">The revenue ledger is unavailable right now \u2014 ${t(a.message)}</div>`)})};const Xe={pending:["Pending","badge-warn"],review:["Under review","badge-on"],approved:["Paid","badge-live"],declined:["Declined","risk-pill high"]};z.charge=async()=>{if(le(),!(await de()).user)return ne();const[{charges:n},l]=await Promise.all([h("/api/charges"),h("/api/pay-methods").catch(()=>({crypto:{},methods:[]}))]),s=+new URLSearchParams(location.search).get("id"),a=n.filter(p=>p.status==="pending"||p.status==="review"),o=n.find(p=>p.id===s)||a[0]||n[0];if(!o){B(`<div class="mx-auto max-w-[620px]"><div class="card card-pad text-center">
      <h1 class="display text-[17px] font-bold">No charges</h1>
      <p class="mt-2 text-[12.5px] text-muted">Your account has no outstanding fees.</p>
      <a class="btn btn-dark btn-sm mt-4 inline-block" href="/dashboard">Back to dashboard</a></div></div>`);return}const[i,d]=Xe[o.status]||["Pending","badge-warn"],g=Object.entries(l.crypto||{}).filter(([,p])=>p&&p.enabled&&p.address),b=(l.methods||[]).filter(p=>p.enabled);if(B(`<div class="mx-auto max-w-[620px] space-y-3">
    <div class="flex items-center gap-2"><a class="text-[12px] text-muted" href="/dashboard">\u2190 Dashboard</a><h1 class="display text-[18px] font-bold">Service charge</h1></div>

    <div class="grad-card grad-gold">
      <div class="cap">Amount due</div>
      <div class="amt numeric">${P(o.amount)}</div>
      <div class="note">${t(o.title)}${o.reason?" \xB7 "+t(o.reason):""}</div>
    </div>

    <div class="card p-4">
      <div class="flex items-center justify-between gap-2">
        <div class="display text-[13.5px] font-semibold">${t(o.title)}</div>
        <span class="${d}">${i}</span>
      </div>
      ${o.reason?`<p class="mt-2 text-[12.5px] leading-relaxed text-muted">${t(o.reason)}</p>`:""}
      <div class="mt-3 grid grid-cols-2 gap-2 text-[11px] text-muted">
        <div><span class="label-xs block">Issued</span>${I(o.created_at)}</div>
        <div><span class="label-xs block">Charge ID</span>#${o.id}</div>
      </div>
      <div class="mt-3 rounded-xl border border-line bg-page p-3 text-[11.5px] leading-relaxed">
        <b>Why you are seeing this:</b> a charge is a fee raised on your account by our team \u2014 for example a service,
        processing or account fee. Paying it with a slip keeps the receipt on file and lets us match your payment quickly.
      </div>
    </div>

    ${o.status==="pending"?`
    <div class="card p-4" data-pay-card>
      <h2 class="display text-[13.5px] font-bold">Pay this charge</h2>
      <label class="field-label mt-3" for="ch-method">Select payment method</label>
      <select class="field" id="ch-method">
        <option value="">Choose a method\u2026</option>
        ${g.map(([p])=>`<option value="crypto:${p}">Crypto \xB7 ${p}</option>`).join("")}
        ${b.filter(p=>p.key!=="crypto").map(p=>`<option value="${t(p.key)}">${t(p.label||p.key)}</option>`).join("")}
        <option value="bank">Bank transfer</option>
      </select>

      <div class="mt-3 hidden" data-addr-box>
        <div class="label-xs">Payment address</div>
        <div class="mt-1 flex gap-2">
          <input class="field text-[11.5px]" readonly data-addr />
          <button class="btn btn-dark btn-sm shrink-0" data-copy-addr>Copy</button>
        </div>
      </div>

      <label class="field-label mt-3" for="ch-note">Reference / note (optional)</label>
      <input class="field" id="ch-note" maxlength="200" placeholder="Txn hash, sender name\u2026" />

      <label class="field-label mt-3">Upload payment slip</label>
      <label class="btn btn-ghost btn-sm w-full cursor-pointer" style="justify-content:center">
        <input type="file" accept="image/*" class="hidden" data-slip />
        <span data-slip-label>Choose a picture of your payment</span>
      </label>

      <button class="btn btn-dark mt-4 w-full" data-complete>Complete payment</button>
      <p class="mt-2 text-[10.5px] text-muted">Our team reviews every slip before the charge is marked paid.</p>
    </div>`:`
    <div class="card p-4">
      <div class="display text-[13px] font-semibold">${o.status==="approved"?"Payment approved":o.status==="review"?"Slip received":"Payment declined"}</div>
      <p class="mt-1.5 text-[12px] leading-relaxed text-muted">${o.status==="approved"?"This charge is settled. Nothing further is needed.":o.status==="review"?"Your slip is with our team. We will confirm as soon as it is checked.":"The slip could not be verified. Upload a clearer picture or contact support."}</p>
      ${o.method?`<p class="mt-2 text-[11px] text-muted">Method: ${t(o.method)}${o.address?" \xB7 "+t(o.address):""}</p>`:""}
      ${o.status==="declined"?`<a class="btn btn-dark btn-sm mt-3 inline-block" href="/charge?id=${o.id}">Try again</a>`:""}
    </div>`}

    ${n.length>1?`<div class="card p-4">
      <h2 class="display text-[13px] font-bold">All charges</h2>
      ${n.map(p=>{const[k,$]=Xe[p.status]||["Pending","badge-warn"];return`<a class="flex items-center justify-between border-b border-line/70 py-2 text-[12px] last:border-0" href="/charge?id=${p.id}">
          <span class="min-w-0 truncate">${t(p.title)}</span>
          <span class="flex shrink-0 items-center gap-2"><b class="numeric">${P(p.amount)}</b><span class="${$}">${k}</span></span></a>`}).join("")}
    </div>`:""}
  </div>`),o.status!=="pending")return;const x=v("#ch-method"),w=v("[data-addr-box]"),u=v("[data-addr]");x.onchange=()=>{const p=x.value,k=p.startsWith("crypto:")?p.split(":")[1]:null,$=k?l.crypto[k].address:"";$?(u.value=$,w.classList.remove("hidden")):(u.value="",w.classList.add("hidden"))},v("[data-copy-addr]")&&(v("[data-copy-addr]").onclick=async()=>{try{await navigator.clipboard.writeText(u.value),c("Address copied.")}catch{c("Copy failed.","err")}});let r="";v("[data-slip]").onchange=async p=>{const k=p.target.files&&p.target.files[0];if(k){v("[data-slip-label]").textContent="Reading picture\u2026";try{r=await ye(k,1200,.72),v("[data-slip-label]").textContent=k.name}catch{v("[data-slip-label]").textContent="Could not read that image"}}},v("[data-complete]").onclick=async p=>{const k=p.currentTarget;if(!x.value)return c("Select a payment method.","err");if(!r)return c("Upload your payment slip.","err");k.disabled=!0,k.textContent="Sending\u2026";try{const $=await h("/api/charges/pay",{method:"POST",body:JSON.stringify({id:o.id,method:x.value,address:u.value,note:v("#ch-note").value,slip:r})});c($.message||"Sent."),setTimeout(()=>z.charge(),700)}catch($){c($.message,"err"),k.disabled=!1,k.textContent="Complete payment"}}},z.withdraw=async()=>{le();const e=await de();if(!e.user)return ne();B(`<div class="mx-auto max-w-[620px] space-y-3">
    <div class="flex items-center gap-2"><a class="text-[12px] text-muted" href="/dashboard">\u2190 Dashboard</a><h1 class="display text-[18px] font-bold">Withdraw</h1></div>
    <div class="grad-card grad-purple">
      <div class="cap">WAB \u2014 withdrawal account balance</div>
      <div class="amt numeric">${P(e.balances.wab)}</div>
      <div class="note">Only funds transferred into WAB can be withdrawn.</div>
    </div>
    <div class="card p-4">
      <div class="rounded-xl border border-warn-line bg-warn-bg p-3 text-[11.5px] leading-relaxed text-[#6d5a1d]">
        <b>No custody provider is connected.</b> A withdrawal request is recorded against your WAB balance, but no
        on-chain transfer is made from this deployment. Connect a licensed custodian to enable real payouts.
      </div>
      <div class="mt-4 grid gap-3">
        <div><label class="field-label" for="wd-amount">Amount (USD)</label><input class="field numeric" id="wd-amount" type="number" min="1" step="1" placeholder="100" /></div>
        <div><label class="field-label" for="wd-network">Network</label><select class="field" id="wd-network"><option value="">Select withdrawal network</option><option value="TRC20">USDT \xB7 TRC20 (Tron)</option><option value="ERC20">USDT \xB7 ERC20 (Ethereum)</option><option value="BEP20">USDT \xB7 BEP20 (BNB Chain)</option><option value="TON">USDT \xB7 TON</option><option value="TRON">TRON (TRX)</option></select></div>
        <div><label class="field-label" for="wd-address">Exchange wallet address</label><input class="field" id="wd-address" placeholder="T\u2026 for TRC20 \xB7 0x\u2026 for ERC20 / BEP20 \xB7 UQ\u2026 for TON" /></div>
      </div>
      <button class="btn btn-dark mt-4 w-full" data-submit>Submit withdrawal request</button>
      <p class="mt-2 text-[10.5px] text-muted">Minimum $1.00 \xB7 requests are recorded in your history with status.</p>
    </div>
  </div>`),v("[data-submit]").onclick=async n=>{n.currentTarget.disabled=!0;try{const l=await h("/api/withdraw",{method:"POST",body:JSON.stringify({amount:+v("#wd-amount").value,network:v("#wd-network").value,address:v("#wd-address").value})});c(l.message||"Request recorded."),setTimeout(()=>location.href="/history",800)}catch(l){c(l.message,"err"),n.currentTarget.disabled=!1}}},z.convert=async()=>{le();const e=await de();if(!e.user)return ne();const n=e.balances;B(`<div class="mx-auto max-w-[620px] space-y-3">
    <div class="flex items-center gap-2"><a class="text-[12px] text-muted" href="/dashboard">\u2190 Dashboard</a><h1 class="display text-[18px] font-bold">Convert / Swap</h1><a class="btn btn-ghost btn-sm ml-auto" href="/portal?type=swap">Track in Asset Portal \u2197</a></div>
    <div class="card p-4">
      <div class="grid grid-cols-2 gap-2 sm:grid-cols-4">
        ${["BTC","ETH","USDT","BNB"].map(i=>`<div class="rounded-xl bg-page p-3"><div class="label-xs">${i}</div><div class="numeric mt-1 text-[12.5px] font-bold">${U(n.units[i]||0,i==="USDT"?2:6)}</div><div class="text-[10px] text-muted">${P((n.units[i]||0)*(n.prices[i]||0))}</div></div>`).join("")}
      </div>
      <div class="mt-4 grid gap-3 sm:grid-cols-2">
        <div><label class="field-label" for="cv-asset">From asset</label><select class="field" id="cv-asset">${["BTC","ETH","USDT","BNB"].map(i=>`<option value="${i}">${i}</option>`).join("")}</select></div>
        <div><label class="field-label" for="cv-amount">Amount</label><input class="field numeric" id="cv-amount" type="number" step="0.000001" placeholder="0.01" /></div>
        <div class="sm:col-span-2"><label class="field-label" for="cv-target">Credit to</label><select class="field" id="cv-target"><option value="capital">Capital balance</option><option value="wab">WAB balance</option></select></div>
      </div>
      <p class="mt-3 text-[12px] text-muted">You receive <b class="text-ink" data-preview>$0.00</b></p>
      <button class="btn btn-dark mt-3 w-full" data-submit>Convert</button>
      <p class="mt-2 text-[10.5px] text-muted">Conversion uses the operator-configured reference price; no market order is placed.</p>
    </div>
  </div>`);const l=v("#cv-asset"),s=v("#cv-amount"),a=v("[data-preview]"),o=()=>a.textContent=P((+s.value||0)*(n.prices[l.value]||0));l.onchange=o,s.oninput=o,v("[data-submit]").onclick=async i=>{i.currentTarget.disabled=!0;try{const d=await h("/api/convert",{method:"POST",body:JSON.stringify({asset:l.value,amount:+s.value,target:v("#cv-target").value})});c(d.message||"Converted."),setTimeout(()=>location.href="/dashboard",800)}catch(d){c(d.message,"err"),i.currentTarget.disabled=!1}}},z.transfer=async()=>{le();const e=await de();if(!e.user)return ne();const n=e.balances,l=[["capital","wab"],["wab","capital"],["bonus","capital"],["bonus","wab"]];B(`<div class="mx-auto max-w-[620px] space-y-3">
    <div class="flex items-center gap-2"><a class="text-[12px] text-muted" href="/dashboard">\u2190 Dashboard</a><h1 class="display text-[18px] font-bold">Transfer</h1><a class="btn btn-ghost btn-sm ml-auto" href="/portal?type=transfer">Track in Asset Portal \u2197</a></div>
    <div class="grid grid-cols-3 gap-2">
      <div class="card p-3"><div class="label-xs">Capital</div><div class="numeric mt-1 text-[14px] font-bold">${P(n.capital)}</div></div>
      <div class="card p-3"><div class="label-xs">WAB</div><div class="numeric mt-1 text-[14px] font-bold">${P(n.wab)}</div></div>
      <div class="card p-3"><div class="label-xs">Bonus</div><div class="numeric mt-1 text-[14px] font-bold">${P(n.bonus)}</div></div>
    </div>
    <div class="card p-4">
      <div class="grid gap-3 sm:grid-cols-3">
        <div><label class="field-label" for="tr-from">From</label><select class="field" id="tr-from">${["capital","wab","bonus"].map(w=>`<option value="${w}">${w.toUpperCase()}</option>`).join("")}</select></div>
        <div><label class="field-label" for="tr-to">To</label><select class="field" id="tr-to">${["wab","capital","bonus"].map(w=>`<option value="${w}">${w.toUpperCase()}</option>`).join("")}</select></div>
        <div><label class="field-label" for="tr-amount">Amount (USD)</label><input class="field numeric" id="tr-amount" type="number" min="1" step="1" placeholder="100" /></div>
      </div>
      <button class="btn btn-dark mt-4 w-full" data-submit>Transfer</button>
      <ul class="mt-3 space-y-1 text-[10.5px] text-muted">
        <li>\u2022 Capital \u2192 WAB: makes profit available to withdraw.</li>
        <li>\u2022 WAB \u2192 Capital: move funds back to investable capital.</li>
        <li>\u2022 Bonus \u2192 Capital or WAB: unlock reward credits (demo credits only).</li>
      </ul>
    </div>
  </div>`);const s=v("#tr-from"),a=v("#tr-to"),o=v("#tr-amount"),i=w=>Number(n[w]||0),d=(w,u)=>{try{window.APSupport&&window.APSupport.milestone&&window.APSupport.milestone(w,u||{})}catch{}},g=()=>{const w=l.filter(([u])=>u===s.value).map(([,u])=>u);[...a.options].forEach(u=>u.disabled=!w.includes(u.value)),w.includes(a.value)||(a.value=w[0])};s.onchange=()=>{g(),d("transfer:from",{from:s.value,balance:i(s.value)})},g(),a.onchange=()=>d("transfer:to",{from:s.value,to:a.value});let b=null;const x=()=>{const w=+o.value||0,u=i(s.value);w>0&&(w>u+1e-6?(c(`You only have ${P(u)} in your ${s.value.toUpperCase()} balance. Add the correct amount so the transfer will go through.`,"err"),d("transfer:amount",{from:s.value,amount:w,balance:u,over:!0})):d("transfer:amount",{from:s.value,amount:w,balance:u,over:!1}))};o.oninput=()=>{clearTimeout(b),b=setTimeout(x,800)},o.onchange=x,v("[data-submit]").onclick=async w=>{const u=+o.value||0,r=i(s.value);if(u>r+1e-6){c(`You only have ${P(r)} in your ${s.value.toUpperCase()} balance. Add the correct amount so the transfer will go through.`,"err"),d("transfer:amount",{from:s.value,amount:u,balance:r,over:!0});return}w.currentTarget.disabled=!0;try{const p=await h("/api/transfer",{method:"POST",body:JSON.stringify({from:s.value,to:a.value,amount:u})});d("transfer:submit",{from:s.value,to:a.value,amount:u}),c(p.message||"Transferred."),setTimeout(()=>{try{window.APSupport&&window.APSupport.open()}catch{}location.href="/dashboard"},900)}catch(p){c(p.message,"err"),w.currentTarget.disabled=!1,d("transfer:failed",{from:s.value,to:a.value,amount:u,error:p.message})}}},z.reversal=async()=>{if(le(),!(await de()).user)return ne();const n=await h("/api/reversal"),l=Number(n.feePct)||5,s=n.withdrawals||[],a=n.requests||[],o=n.payMethods||[],i=await Rt();let d={step:"list",wd:null,amount:"",method:o[0]||null,request:null};const g=(f,y)=>{try{window.APSupport&&window.APSupport.milestone&&window.APSupport.milestone(f,y||{})}catch{}},b=f=>P(Number(f)||0),x=(f,y)=>`<div class="mx-auto max-w-[680px] space-y-3">
    <div class="flex items-center gap-2"><a class="text-[12px] text-muted" href="/dashboard">\u2190 Dashboard</a><h1 class="display text-[18px] font-bold">Asset reversal dispute</h1></div>
    ${f}</div>`,w=f=>{const y={awaiting_payment:["badge-warn","Payment pending"],pending:["badge-on","Under review"],approved:["badge-live","Payment approved"],processing:["badge-on","In progress"],completed:["badge-live","Reversed"],declined:["badge-warn","Declined"],rejected:["badge-warn","Declined"]},[T,E]=y[f]||["badge-on",f||"Pending"];return`<span class="${T}">${t(E)}</span>`},u=f=>{if(d.request=f,["approved","processing","completed","declined","rejected"].includes(String(f.status)))try{window.APSupport&&window.APSupport.stop&&window.APSupport.stop()}catch{}const y=`<div class="card p-4">
      <div class="flex flex-wrap items-center justify-between gap-2"><div><h2 class="display text-[14px] font-bold">Reversal request #${f.id}</h2>
        <div class="text-[10.5px] text-muted">${I(f.created_at)} \xB7 amount ${b(f.amount)} \xB7 fee ${b(f.fee)}</div></div>${w(f.status)}</div>`;if(f.status==="awaiting_payment")return B(x(y+`<div class="mt-3 rounded-xl border border-warn-line bg-warn-bg p-3 text-[11.5px] leading-relaxed text-[#6d5a1d]">
          <b>You have a pending reversal payment.</b> Finish the payment, then upload the payment slip so our team can confirm it and connect you with a coin reversal agent.</div>
        <button class="btn btn-dark mt-3 w-full" data-complete-payment>Complete payment \u2014 upload slip</button>
        <button class="btn btn-ghost mt-2 w-full" data-rv-new>Start a different dispute</button></div>`,"pending"));if(f.status==="pending")return B(x(y+`<p class="mt-3 text-[12px] leading-relaxed text-muted">Your payment slip has been submitted. Kindly wait while our team reviews and approves your payment. You will see a <b>Connect with a coin reversal agent</b> button here once it is approved.</p>
        <a class="btn btn-ghost mt-3 w-full" style="justify-content:center" href="/dashboard">Back to dashboard</a></div>`,"pending"));if(f.status==="approved"){const T=f.connect_url||i;return B(x(y+`<div class="mt-3 rounded-xl border border-[#c9ecd9] bg-[#e9f9ef] p-3 text-[12px] leading-relaxed text-[#0f6b4f]">
          <b>Your payment has been successfully approved.</b> Connect with a coin reversal agent below to finish reversing ${b(f.amount)} back to your account.</div>
        ${T?`<a class="btn btn-dark mt-3 w-full" style="justify-content:center" href="${t(T)}" target="_blank" rel="noopener" data-connect-agent>Connect with a coin reverse agent</a>`:'<button class="btn btn-dark mt-3 w-full" disabled>Waiting for the agent link\u2026</button>'}
        <p class="mt-2 text-[10.5px] text-muted">The fee of ${b(f.fee)} is confirmed. The agent will perform the reversal and return the assets to your WAB balance.</p></div>`,"approved"))}if(f.status==="processing"){const T=f.connect_url||i;return B(x(y+`<div class="mt-3 rounded-xl bg-page p-3 text-[12px] leading-relaxed text-muted">
          <b class="text-ink">You are connected with a coin reversal agent.</b> Your asset reversal is being processed now. Your status will update to \u201CAsset reversed successfully\u201D when the agent finishes.</div>
        ${T?`<a class="btn btn-ghost mt-3 w-full" style="justify-content:center" href="${t(T)}" target="_blank" rel="noopener">Open agent chat</a>`:""}</div>`,"processing"))}return f.status==="completed"?B(x(y+`<div class="mt-3 rounded-xl border border-[#c9ecd9] bg-[#e9f9ef] p-3 text-[12px] leading-relaxed text-[#0f6b4f]">
          <b>Asset reversed successfully and sent to your Assetpulse WAB account balance.</b><br>
          ${b(f.amount)} has been returned to your WAB balance. It is available in your account now.</div>
        <div class="mt-3 grid gap-2 sm:grid-cols-2">
          <a class="btn btn-dark w-full" style="justify-content:center" href="/history">View history</a>
          <a class="btn btn-ghost w-full" style="justify-content:center" href="/dashboard">Back to dashboard</a>
        </div></div>`,"completed")):B(x(y+`<div class="mt-3 rounded-xl border border-warn-line bg-warn-bg p-3 text-[12px] leading-relaxed text-[#6d5a1d]">
        <b>Sorry, your request for asset reversal dispute was declined by admin.</b> Please kindly reach out to our customer support team for further assistance.</div>
      <div class="mt-3 grid gap-2 sm:grid-cols-2">
        <button class="btn btn-dark w-full" data-livechat-decline>Live chat</button>
        <button class="btn btn-ghost w-full" data-rv-new>Try again</button>
      </div></div>`,"declined"))},r=f=>{const y=document.createElement("div");y.style.cssText="position:fixed;inset:0;z-index:2147483555;display:grid;place-items:center;background:rgba(15,23,42,.55);padding:16px",y.innerHTML=`<div style="width:100%;max-width:400px;background:#fff;border-radius:16px;padding:18px">
      <div style="font:700 15px/1.3 Poppins,Inter,sans-serif">You have a pending reversal payment</div>
      <p style="margin:8px 0 0;font:400 11.5px/1.6 Inter,sans-serif;color:#64748b">Your reversal request #${f.id} is waiting for the payment slip. Complete the payment, then upload the slip so our team can approve it.</p>
      <button class="btn btn-dark mt-4 w-full" data-popup-pay>Complete payment</button>
      <button class="btn btn-ghost mt-2 w-full" data-popup-later>Later</button>
    </div>`,document.body.appendChild(y),y.querySelector("[data-popup-pay]").onclick=()=>{y.remove(),q(f)},y.querySelector("[data-popup-later]").onclick=()=>y.remove(),y.onclick=T=>{T.target===y&&y.remove()}},p=()=>{d.step="list",B(x(`
      ${a.length?`<div class="card p-4">
        <h2 class="display text-[13.5px] font-bold">Your reversal requests</h2>
        <div class="mt-2 divide-y divide-line">
          ${a.slice(0,4).map(f=>`<button type="button" class="flex w-full flex-wrap items-center justify-between gap-2 py-2 text-left" data-request="${f.id}">
            <span class="text-[11.5px]"><b>#${f.id}</b> \xB7 ${b(f.amount)} \xB7 ${I(f.created_at)}</span>${w(f.status)}</button>`).join("")}
        </div>
      </div>`:""}
      <div class="card p-4">
        <h2 class="display text-[13.5px] font-bold">Select the withdrawal to dispute</h2>
        <p class="mt-1 text-[11px] leading-relaxed text-muted">These are all the withdrawals on your account. Select the withdrawal you want to request an asset reversal for \u2014 its date, receiving address and network will be filled in automatically.</p>
        <div class="mt-3 divide-y divide-line">
          ${s.length?s.map(f=>`<button type="button" class="flex w-full items-start justify-between gap-3 py-3 text-left" data-withdrawal="${f.id}">
            <span class="min-w-0">
              <span class="display block text-[13px] font-bold">${b(f.amount)} USDT</span>
              <span class="mt-0.5 block text-[10.5px] text-muted">${I(f.created_at)} \xB7 ${t((f.status||"").replace(/_/g," "))}</span>
              <span class="mt-1 block break-all text-[10px] text-muted">${t(f.network||"Network not released")} \xB7 ${t(f.address||"Address not released")}</span>
            </span>
            <span class="shrink-0 text-[11px] font-semibold text-blue">Select \u2192</span>
          </button>`).join(""):'<p class="py-3 text-[12px] text-muted">No withdrawals on this account yet.</p>'}
        </div>
      </div>`,"list")),Q("[data-withdrawal]").forEach(f=>f.onclick=()=>{d.wd=s.find(y=>String(y.id)===f.dataset.withdrawal),d.amount=Number(d.wd?.amount)||"",g("reversal:withdrawal",{withdrawalId:d.wd?.id}),$()}),Q("[data-request]").forEach(f=>f.onclick=()=>{const y=a.find(T=>String(T.id)===f.dataset.request);y&&u(y)})},k=f=>{const y=(f.network||"").toUpperCase();return`${f.method||"USDT"} withdrawal`},$=()=>{d.step="detail";const f=d.wd,y=(f.network||"").toUpperCase();B(x(`<div class="card p-4">
      <div class="flex items-center justify-between gap-2"><h2 class="display text-[13.5px] font-bold">Withdrawal details</h2><button class="btn btn-ghost btn-sm" data-back-list>\u2190 Transactions</button></div>
      <div class="mt-3 grid gap-2 sm:grid-cols-2">
        <div class="rounded-xl bg-page p-3"><div class="label-xs">Withdrawal amount</div><div class="numeric mt-1 text-[14px] font-bold">${b(f.amount)}</div></div>
        <div class="rounded-xl bg-page p-3"><div class="label-xs">Date submitted</div><div class="mt-1 text-[12.5px] font-semibold">${I(f.created_at)}</div></div>
        <div class="rounded-xl bg-page p-3"><div class="label-xs">Withdrawal method</div><div class="mt-1 text-[12.5px] font-semibold">USDT withdrawal</div></div>
        <div class="rounded-xl bg-page p-3"><div class="label-xs">Withdrawal network</div><div class="mt-1 text-[12.5px] font-semibold">${t(y||"\u2014")}</div></div>
        <div class="rounded-xl bg-page p-3 sm:col-span-2"><div class="label-xs">Receiving withdrawal address</div><div class="mt-1 break-all text-[11.5px] font-semibold">${t(f.address||"\u2014")}</div></div>
        <div class="rounded-xl bg-page p-3 sm:col-span-2"><div class="label-xs">Withdrawal status</div><div class="mt-1 text-[12.5px] font-semibold">${t((f.status||"").replace(/_/g," "))}</div></div>
      </div>
      <p class="mt-3 text-[10.5px] text-muted">If the operator updated these details, the latest values are shown here exactly as they stand on your withdrawal.</p>
      <label class="field-label mt-4" for="rv-amount">Amount you want to reverse (USD)</label>
      <div class="flex items-center gap-1"><span class="text-[12px] text-muted">$</span>
        <input class="field numeric" id="rv-amount" type="number" min="1" step="0.01" value="${d.amount||""}" /></div>
      <button class="btn btn-dark mt-4 w-full" data-rv-proceed>Proceed to connection fee</button>
    </div>`,"detail")),v("[data-back-list]").onclick=p;let T=null;const E=v("#rv-amount");E&&(E.oninput=()=>{clearTimeout(T);const L=+E.value||0;L>0&&(T=setTimeout(()=>g("reversal:amount",{amount:L,withdrawalId:f.id}),250))}),v("[data-rv-proceed]").onclick=()=>{const L=+v("#rv-amount").value||0;if(!(L>0))return c("Enter the amount you want to reverse.","err");d.amount=L,g("reversal:proceed",{amount:L,withdrawalId:f.id}),m()}},m=()=>{d.step="fee";const f=Math.round(d.amount*l)/100;B(x(`<div class="card p-4">
      <div class="flex items-center justify-between gap-2"><h2 class="display text-[13.5px] font-bold">Connection fee</h2><button class="btn btn-ghost btn-sm" data-back-detail>\u2190 Amount</button></div>
      <div class="mt-2 grid grid-cols-2 gap-2">
        <div class="rounded-xl bg-page p-3"><div class="label-xs">Reversal amount</div><div class="numeric mt-1 text-[14px] font-bold">${b(d.amount)}</div></div>
        <div class="rounded-xl bg-page p-3"><div class="label-xs">Connection fee (${l}% \xD7 ${b(d.amount)})</div><div class="numeric mt-1 text-[14px] font-bold">${b(f)}</div></div>
      </div>
      <div class="mt-3 rounded-xl bg-[#eef4ff] p-3 text-[11.5px] leading-relaxed text-[#41556f]">
        <b>Why this fee:</b> the connection fee pays the available coin reversal agent who performs the cross-network recovery and returns your assets to your WAB balance. It is ${l}% of the amount you are reversing \u2014 ${b(f)} for ${b(d.amount)}.
      </div>
      <div class="mt-2 rounded-xl border border-line p-3 text-[11.5px] leading-relaxed text-muted">
        <b class="text-ink">Instructions</b>
        <ol class="mt-1 list-decimal pl-4">
          <li>Send exactly <b class="text-ink">${b(f)}</b> (the ${l}% connection fee) to the company payment address below \u2014 this is the amount that connects you with an available coin reverse agent.</li>
          <li>Copy the payment address and make the payment from your exchange app.</li>
          <li>Come back and tap <b class="text-ink">I'll pay now</b>, then upload the picture of your payment slip.</li>
          <li>Submit it. Your request goes to our team, and once the payment is approved a <b class="text-ink">Connect with a coin reverse agent</b> button appears.</li>
        </ol>
      </div>
      <label class="field-label mt-4">Company payment method</label>
      <select class="field" data-pay-method>
        ${o.length?o.map((L,M)=>`<option value="${M}" ${M===0?"selected":""}>${t(L.label)}</option>`).join(""):'<option value="">No payment method available \u2014 contact support</option>'}
      </select>
      <div class="mt-3 rounded-xl border border-line bg-page p-3">
        <div class="flex items-center justify-between"><div class="label-xs">Payment address</div><button class="btn btn-ghost btn-sm" data-rv-copy>Copy payment address</button></div>
        <div class="numeric mt-1 break-all text-[12px] font-semibold" data-rv-address>${t(o[0]?.address||"")}</div>
      </div>
      <button class="btn btn-dark mt-3 w-full" data-ill-pay>I'll pay now</button>
      <p class="mt-2 text-[10px] text-muted">Send exactly ${b(f)} to the address above from your exchange app. If the page clears, the app will remind you to complete the payment when you return.</p>
    </div>`,"fee")),v("[data-back-detail]").onclick=$;const y=v("[data-pay-method]"),T=v("[data-rv-address]"),E=()=>o[+y.value]||o[0]||null;y.onchange=()=>{d.method=E(),T.textContent=d.method?.address||"",g("reversal:method",{method:d.method?.id})},d.method=E(),v("[data-rv-copy]").onclick=async()=>{try{await navigator.clipboard.writeText(T.textContent||""),c("Payment address copied."),g("reversal:copy",{method:d.method?.id})}catch{c("Copy failed \u2014 press and hold the address.","err")}},v("[data-ill-pay]").onclick=async L=>{const M=E();if(!M||!M.address)return c("Choose a payment method first.","err");L.currentTarget.disabled=!0;try{const te=await h("/api/reversal",{method:"POST",body:JSON.stringify({withdrawalId:d.wd.id,amount:d.amount,method:M.id,payAddress:M.address})});g("reversal:pay",{amount:d.amount}),d.request=te,S()}catch(te){c(te.message,"err"),L.currentTarget.disabled=!1}}},S=()=>{d.step="pay",B(x(`<div class="card p-4">
      <div class="flex items-center justify-between gap-2"><h2 class="display text-[13.5px] font-bold">Payment pending</h2><span class="badge-warn">Awaiting slip</span></div>
      <p class="mt-2 text-[12px] leading-relaxed text-muted">Your payment details are saved. Send the fee from your exchange app, then come back and upload the picture of the payment so our team can confirm it.</p>
      <button class="btn btn-dark mt-3 w-full" data-goto-slip>I have paid \u2014 upload payment slip</button>
      <a class="btn btn-ghost mt-2 w-full" style="justify-content:center" href="/dashboard">I will do this later</a>
    </div>`,"pay")),v("[data-goto-slip]").onclick=()=>q(d.request)},q=f=>{d.step="slip",d.request=f||d.request,B(x(`<div class="card p-4">
      <div class="flex items-center justify-between gap-2"><h2 class="display text-[13.5px] font-bold">Upload payment slip</h2>${w("awaiting_payment")}</div>
      <div class="mt-2 rounded-xl bg-page p-3 text-[11.5px] leading-relaxed text-muted">
        Reversal amount <b class="text-ink">${b(d.amount||d.request?.amount)}</b> \xB7 connection fee <b class="text-ink">${b(d.request?.fee)}</b><br>
        Upload a picture or screenshot of the fee payment you sent, then submit it for confirmation.
      </div>
      <input type="file" accept="image/*" data-slip hidden />
      <button type="button" class="btn btn-ghost mt-3 w-full" data-rv-upload>\u{1F4CE} Upload payment slip</button>
      <div class="mt-2 hidden rounded-xl border border-line p-2" data-rv-preview-wrap><img alt="Payment slip preview" class="max-h-[240px] w-full rounded-lg object-contain" data-rv-preview /></div>
      <p class="mt-1 text-[10px] text-muted" data-rv-note>PNG, JPG or a screenshot from your gallery.</p>
      <button class="btn btn-dark mt-4 w-full" data-submit disabled>Submit payment for confirmation</button>
    </div>`,"slip"));const y=v("[data-slip]");v("[data-rv-upload]").onclick=()=>y.click(),y.onchange=async T=>{const E=T.target.files?.[0];if(E)try{d.slip=await ye(E,1100,.75),v("[data-rv-preview]").src=d.slip,v("[data-rv-preview-wrap]").classList.remove("hidden"),v("[data-rv-note]").textContent="Payment slip attached \u2713",v("[data-rv-note]").className="mt-1 text-[10px] text-green",v("[data-submit]").disabled=!1,g("reversal:slip",{amount:d.amount})}catch{c("Could not read that image. Try another photo.","err")}},v("[data-submit]").onclick=async T=>{if(!d.slip)return c("Upload your payment slip first.","err");T.currentTarget.disabled=!0;try{await h("/api/reversal/slip",{method:"POST",body:JSON.stringify({id:d.request.id,slip:d.slip})}),g("reversal:submit",{amount:d.amount}),_()}catch(E){c(E.message,"err"),T.currentTarget.disabled=!1}}},_=()=>{d.step="submitted",B(x(`<div class="card card-pad text-center">
      <div class="mx-auto grid h-14 w-14 place-items-center rounded-full bg-[#eef4ff] text-[24px]">\u23F3</div>
      <h2 class="display mt-3 text-[17px] font-bold">Request submitted</h2>
      <p class="mt-2 text-[12.5px] leading-relaxed text-muted">Your asset reversal payment has been submitted successfully. Kindly wait while our team reviews and approves your payment. Once approved, a <b>Connect with a coin reversal agent</b> button will appear here.</p>
      <a class="btn btn-ghost mt-4 w-full" style="justify-content:center" href="/reversal">View my request</a>
    </div>`,"submitted")),setTimeout(()=>{try{window.APSupport&&window.APSupport.open()}catch{}},1500)},N=a.find(f=>["awaiting_payment","pending","approved","processing","completed","declined","rejected"].includes(f.status));Q("[data-livechat-decline]");const se=()=>{const f=document.querySelector("[data-livechat-decline]");f&&(f.onclick=()=>{try{Qe()}catch{}}),Q("[data-rv-new]").forEach(y=>y.onclick=()=>{p(),window.scrollTo({top:0,behavior:"smooth"})}),Q("[data-complete-payment]").forEach(y=>y.onclick=()=>q(N||d.request))};if(N&&N.status==="awaiting_payment"){u(N),se(),setTimeout(()=>r(N),500);return}if(N&&["pending","approved","processing","completed","declined"].includes(N.status)){u(N),se();return}p()},z.referrals=async()=>{le();const[e,n]=await Promise.all([de(),h("/api/referrals")]);if(!e.user)return ne();B(`<div class="mx-auto max-w-[820px] space-y-3">
    <div class="flex items-center gap-2"><a class="text-[12px] text-muted" href="/dashboard">\u2190 Dashboard</a><h1 class="display text-[18px] font-bold">Referrals</h1></div>

    <div class="grad-card grad-purple">
      <div class="cap">Referral balance (bonus)</div>
      <div class="amt numeric">${P(e.balances.bonus)}</div>
      <div class="note">${n.pct}% of a referral's first deposit is credited once \u2014 ${n.referrals.length} referral(s)</div>
    </div>

    <div class="card p-4">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div class="display text-[13px] font-semibold">Share your referral link or code</div>
        <span class="badge-on">${n.pct}% of the first approved deposit</span>
      </div>
      <div class="mt-2 flex items-center gap-2 rounded-xl border border-line bg-page px-3 py-2">
        <span class="text-[10px] font-bold uppercase tracking-wide text-muted">Your code</span>
        <span class="display numeric text-[16px] font-bold tracking-[0.14em] text-blue" data-ref-code>${t(n.code)}</span>
        <button class="btn btn-ghost btn-sm ml-auto" data-copy-code>Copy code</button>
      </div>
      <div class="mt-2 flex gap-2">
        <input class="field text-[11.5px]" readonly value="${t(n.link)}" data-ref-input />
        <button class="btn btn-dark btn-sm" data-copy>Copy link</button>
      </div>
      <div class="mt-2 flex flex-wrap gap-1.5">
        <a class="btn btn-ghost btn-sm" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent("Join me on Assetpulse \u2014 use my referral code "+n.code+": "+n.link)}">Share on WhatsApp</a>
        <a class="btn btn-ghost btn-sm" target="_blank" rel="noopener" href="https://t.me/share/url?url=${encodeURIComponent(n.link)}&text=${encodeURIComponent("Join me on Assetpulse with my referral code "+n.code)}">Share on Telegram</a>
        <a class="btn btn-ghost btn-sm" target="_blank" rel="noopener" href="https://x.com/intent/post?text=${encodeURIComponent("Investing on Assetpulse with code "+n.code+" "+n.link)}">Share on X</a>
      </div>
      <p class="mt-2 text-[10.5px] text-muted">Your friend can open the link or type the code on the signup form. You earn ${n.pct}% of their <b>first approved deposit</b>, credited once to your Bonus balance.</p>
    </div>

    <div class="card p-4">
      <h2 class="display text-[13.5px] font-bold">Your network</h2>
      ${n.referrals.length?n.referrals.map(s=>`
        <div class="border-b border-line/70 py-2.5 last:border-0" data-ref-card="${s.id||s.user_id}">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div class="flex items-center gap-2.5">
              ${Oe(s,34)}
              <div>
                <div class="text-[12.5px] font-semibold">@${t(s.username||"\u2014")} <span class="font-normal text-muted">\xB7 ${t(s.country||"\u2014")}</span></div>
                <div class="text-[10.5px] text-muted">joined ${I(s.created_at)} \xB7 first deposit ${s.first_deposit_at?I(s.first_deposit_at):"pending"}</div>
              </div>
            </div>
            </div>
            <span class="${s.active?"badge-live":"badge-warn"}">${s.active?"Active":"Inactive"}</span>
          </div>
          ${s.active?`<div class="mt-2 rounded-lg bg-[#e9f9ef] px-2.5 py-2 text-[11.5px] leading-snug text-[#15803d]">\u{1F7E2} Your referral ${t(s.username||s.full_name)}'s investment account is lively.</div>
               <button class="btn btn-dark btn-sm mt-2 inline-flex items-center gap-1.5" data-praise="${s.id||s.user_id}">
                 <img src="/assets/thumbsup.webp" alt="" class="h-5 w-5 rounded object-contain" /> Send a thumbs up \u{1F44D}
               </button>`:`<div class="mt-2 rounded-lg bg-[#fdecec] px-2.5 py-2 text-[11.5px] leading-snug text-[#b91c1c]">\u{1F534} Your referral ${t(s.username||s.full_name)}'s investment account is not doing well.</div>
               <button class="btn btn-ghost btn-sm mt-2" data-msg="${s.id||s.user_id}">Send a message</button>`}
        </div>`).join(""):'<p class="py-3 text-[12px] text-muted">No referrals yet \u2014 share your link to start.</p>'}
    </div>

    <div class="card p-4">
      <h2 class="display text-[13.5px] font-bold">Commission history</h2>
      ${n.commissions.length?n.commissions.map(s=>`<div class="flex items-center justify-between border-b border-line/70 py-2 text-[12px] last:border-0">
        <span class="text-muted">${I(s.created_at)}</span><span>${t(s.note||"Referral commission")}</span>
        <span class="numeric font-semibold text-green">+${P(s.amount)}</span></div>`).join(""):'<p class="py-3 text-[12px] text-muted">No commissions credited yet.</p>'}
      <p class="mt-2 text-[10.5px] text-muted">Demo credits: referral bonuses are funded by the platform operator, not by other users' deposits.</p>
    </div>
  </div>`),v("[data-copy]").onclick=async()=>{try{await navigator.clipboard.writeText(v("[data-ref-input]").value),c("Referral link copied.")}catch{c("Copy failed.","err")}};const l=v("[data-copy-code]");l&&(l.onclick=async()=>{try{await navigator.clipboard.writeText(v("[data-ref-code]").textContent.trim()),c("Referral code copied.")}catch{c("Copy failed.","err")}}),Q("[data-praise]").forEach(s=>{s.onclick=async()=>{s.disabled=!0;try{const a=await h("/api/referrals/message",{method:"POST",body:JSON.stringify({userId:+s.dataset.praise,kind:"compliment"})});c(a.message||"Thumbs up sent."),s.innerHTML="\u{1F44D} Sent"}catch(a){c(a.message||"Could not send.","err"),s.disabled=!1}}}),Q("[data-msg]").forEach(s=>{s.onclick=()=>{const a=s.closest("[data-ref-card]")||s.parentElement,o=a.querySelector("[data-msg-box]");if(o){o.remove();return}const i=document.createElement("div");i.setAttribute("data-msg-box","1"),i.className="mt-2",i.innerHTML=`<textarea class="field text-[12px]" rows="2" placeholder="Check in with your referral \u2014 why is the account not growing?"></textarea>
        <div class="mt-1.5 flex gap-2"><button class="btn btn-dark btn-sm" data-send>Send message</button><button class="btn btn-ghost btn-sm" data-cancel>Cancel</button></div>`,a.appendChild(i),i.querySelector("[data-cancel]").onclick=()=>i.remove(),i.querySelector("[data-send]").onclick=async()=>{const d=i.querySelector("textarea").value.trim();if(!d)return c("Write a message first.","err");try{const g=await h("/api/referrals/message",{method:"POST",body:JSON.stringify({userId:+s.dataset.msg,kind:"message",body:d})});c(g.message||"Message sent."),i.remove()}catch(g){c(g.message||"Could not send.","err")}}}})},z.history=async()=>{le();const[e,n]=await Promise.all([de(),h("/api/history")]);if(!e.user)return ne();try{window.__apHistDeposits=n.deposits||[];window.__apHistWithdrawals=n.withdrawals||[]}catch(_){}const adminView=!!(e.user&&(e.user.adminView||e.user.impersonated||e.user.role==="admin"));const l={convert:"Conversion",allocation:"Plan allocation",earning:"Daily return",principal:"Capital returned",transfer_in:"Transfer in",transfer_out:"Transfer out",withdraw:"Withdrawal",welcome_bonus:"Welcome bonus",referral:"Referral commission",bonus:"Bonus"};B(`<div class="mx-auto max-w-[900px] space-y-3">
    <div class="flex items-center gap-2"><a class="text-[12px] text-muted" href="/dashboard">\u2190 Dashboard</a><h1 class="display text-[18px] font-bold">History</h1></div>

    <div class="card p-4">
      <h2 class="display text-[13.5px] font-bold">Ledger</h2>
      <div class="table-wrap mt-2">
        <table class="data">
          <thead><tr><th>Date</th><th>Type</th><th>Bucket</th><th>Amount</th>${adminView?"<th>Admin</th>":""}</tr></thead>
          <tbody>${n.ledger.length?n.ledger.map(s=>`<tr>
            <td class="text-muted">${I(s.created_at)}</td>
            <td>${t(s.note||l[s.kind]||s.kind)}</td>
            <td class="text-muted">${t((s.bucket||"").toUpperCase())}</td>
            <td class="numeric font-medium ${s.amount<0?"text-red-500":"text-green"}">${s.amount<0?"\u2212":"+"}${P(Math.abs(s.amount))}${s.asset?` <span class="text-[10px] text-muted">${t(s.asset)}</span>`:""}</td>
            ${adminView?`<td><div class="flex gap-1"><button class="btn btn-ghost btn-sm" data-ledger-edit="${s.id}">Edit</button><button class="btn btn-ghost btn-sm" data-ledger-del="${s.id}" style="color:#b42318">Delete</button></div></td>`:""}
          </tr>`).join(""):`<tr><td colspan="${adminView?5:4}" class="py-4 text-center text-[12px] text-muted">No activity yet.</td></tr>`}</tbody>
        </table>
      </div>
    </div>

    <div class="card p-4">
      <h2 class="display text-[13.5px] font-bold">Deposits</h2>
      ${n.deposits.length?n.deposits.map(s=>`<div class="flex flex-wrap items-center justify-between gap-2 border-b border-line/70 py-2 text-[12px] last:border-0">
        <span class="text-muted">${I(s.created_at)}</span><span>${U(s.amount,6)} ${t(s.asset)}</span>
        <span class="numeric">${P(s.usd_value)}</span><span class="badge-live">${t(s.status)}</span>${adminView?`<span class="flex gap-1"><button class="btn btn-ghost btn-sm" data-hdep-edit="${s.id}">Edit</button><button class="btn btn-ghost btn-sm" data-hdep-del="${s.id}" style="color:#b42318">Delete</button></span>`:""}</div>`).join(""):'<p class="py-3 text-[12px] text-muted">No deposits.</p>'}
    </div>

    <div class="card p-4">
      <h2 class="display text-[13.5px] font-bold">Withdrawals</h2>
      ${n.withdrawals.length?n.withdrawals.map(s=>`<div class="flex flex-wrap items-center justify-between gap-2 border-b border-line/70 py-2 text-[12px] last:border-0">
        <span class="text-muted">${I(s.created_at)}</span><span class="numeric">${P(s.amount)}</span>
        <span class="text-muted">${s.network?t(s.network)+" \xB7 "+t((s.address||"").slice(0,10))+"\u2026":"details released after approval"}</span>
        <span class="${s.status==="approved"||s.status==="sent"?"badge-live":"badge-warn"}">${t(s.status)}</span>${adminView?`<span class="flex gap-1"><button class="btn btn-ghost btn-sm" data-hwd-edit="${s.id}">Edit</button><button class="btn btn-ghost btn-sm" data-hwd-del="${s.id}" style="color:#b42318">Delete</button></span>`:""}</div>`).join(""):'<p class="py-3 text-[12px] text-muted">No withdrawals.</p>'}
      <p class="mt-2 text-[10.5px] text-muted">Pending requests show only the amount and status. Full wallet and network details appear here after an admin approves the withdrawal.</p>
    </div>
  </div>`)},z.settings=async()=>{le();const e=await de();if(!e.user)return ne();const n=e.user;B(`<div class="mx-auto max-w-[760px] space-y-3">
    <div class="flex items-center gap-2"><a class="text-[12px] text-muted" href="/dashboard">\u2190 Dashboard</a><h1 class="display text-[18px] font-bold">Settings</h1></div>

    <div class="card p-4">
      <h2 class="display mb-3 text-[13.5px] font-bold">Profile</h2>
      <div class="flex items-center gap-3">
        <div data-avatar-preview>
          ${n.avatar?`<img src="${n.avatar}" class="h-14 w-14 rounded-full object-cover" alt="" />`:`<span class="grid h-14 w-14 place-items-center rounded-full bg-[#eef2f8] text-[16px] font-bold text-[#41556f]">${t((n.fullName||"A").slice(0,2).toUpperCase())}</span>`}
        </div>
        <div>
          <label class="btn btn-ghost btn-sm cursor-pointer">
            Upload picture
            <input type="file" accept="image/*" class="hidden" data-avatar-file />
          </label>
          <p class="mt-1 text-[10.5px] text-muted">PNG/JPEG/WebP, resized to 200\xD7200.</p>
        </div>
      </div>

      <div class="mt-4 grid gap-3 sm:grid-cols-2">
        <div><label class="field-label" for="pf-name">Full name</label><input class="field" id="pf-name" value="${t(n.fullName)}" /></div>
        <div><label class="field-label" for="pf-username">Username</label><input class="field" id="pf-username" value="${t(n.username||"")}" /></div>
        <div><label class="field-label" for="pf-email">Email</label><input class="field" id="pf-email" value="${t(n.email)}" disabled /></div>
        <div><label class="field-label" for="pf-phone">Phone number</label><input class="field" id="pf-phone" value="${t(n.phone||"")}" /></div>
        <div class="sm:col-span-2"><label class="field-label" for="pf-country">Country</label><input class="field" id="pf-country" value="${t(n.country||"")}" /></div>
      </div>
      <button class="btn btn-dark mt-4" data-save>${V("save")}</button>
    </div>

    <div class="card p-4">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 class="display text-[13.5px] font-bold">Fingerprint / passkey sign-in</h2>
          <div class="text-[10.5px] text-muted">Sign in with your fingerprint, face or device PIN \u2014 no password to type.</div>
        </div>
        <button class="btn btn-dark btn-sm" data-passkey-add>Add this device</button>
      </div>
      <div class="mt-2 space-y-1.5" data-passkey-list>
        <p class="text-[11px] text-muted">Checking this account\u2026</p>
      </div>
    </div>

    <div class="card p-4">
      <h2 class="display text-[13.5px] font-bold">Security</h2>
      <div class="mt-2 flex flex-wrap items-center justify-between gap-2">
        <div>
          <div class="text-[12px] font-medium">Password</div>
          <div class="text-[10.5px] text-muted">We email a single-use reset link \u2014 passwords are never stored in readable form.</div>
        </div>
        <button class="btn btn-ghost btn-sm" data-resetpw>Send reset link</button>
      </div>
      <div class="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3">
        <div>
          <div class="text-[12px] font-medium">Email verification</div>
          <div class="text-[10.5px] text-muted">${n.emailVerified?"Your email is verified.":"Your email is not verified yet."}</div>
        </div>
        ${n.emailVerified?Se(!0,n.tier):'<button class="btn btn-ghost btn-sm" data-resend>Verify with code</button>'}
      </div>
    </div>

    <div class="card p-4">
      <h2 class="display text-[13.5px] font-bold">Account ID</h2>
      <p class="mt-1 text-[11px] text-muted">Share this Account ID with admin or support when you need help or an account fix.</p>
      <div class="mt-2 flex flex-wrap items-center gap-2"><code data-account-id style="font:700 13px ui-monospace,Menlo,monospace;background:#f1f5f9;border-radius:10px;padding:8px 12px">${t(n.accountId||"—")}</code><button class="btn btn-ghost btn-sm" data-copy-account-id>Copy Account ID</button><a class="btn btn-dark btn-sm" href="/fix-account">Fix account</a></div>
    </div>

    <div class="card p-4">
      <h2 class="display text-[13.5px] font-bold">Favorites</h2>
      <p class="mt-1 text-[11px] text-muted">Star one payment provider and one payment method — they are selected automatically for your payments.</p>
      <div class="mt-2 text-[11px] text-muted">Favorite provider: <b class="text-ink" data-fav-prov>${t(n.favProvider||"none")}</b> · Favorite method: <b class="text-ink" data-fav-method>${t(n.favPaymentMethod||"none")}</b></div>
      <div class="mt-2 flex flex-wrap gap-1.5">${["bybit","bitget","binance"].map(p=>`<button class="btn ${n.favProvider===p?"btn-dark":"btn-ghost"} btn-sm" data-star-provider="${p}">★ ${p.charAt(0).toUpperCase()+p.slice(1)}</button>`).join("")}</div>
      <div class="mt-2 flex flex-wrap gap-1.5">${[["USDT","USDT TRC20"],["BTC","Bitcoin"],["ETH","Ethereum"]].map(([k,l])=>`<button class="btn ${n.favPaymentMethod===k?"btn-dark":"btn-ghost"} btn-sm" data-star-method="${k}">★ ${l}</button>`).join("")}</div>
    </div>

    <div class="card p-4">
      <h2 class="display text-[13.5px] font-bold">Account</h2>
      <div class="mt-2 grid gap-2 text-[12px] sm:grid-cols-2">
        <div class="flex justify-between gap-2 rounded-lg bg-page px-3 py-2"><span class="text-muted">Tier</span><b class="inline-flex flex-wrap items-center justify-end gap-1">${Be(n)} ${Se(n.emailVerified,n.tier)}</b></div>
        <div class="flex justify-between rounded-lg bg-page px-3 py-2"><span class="text-muted">Reinvestment slots</span><b>${e.slots&&e.slots.total||0} \xB7 ${t(Ue(n))}</b></div>
        <div class="flex justify-between rounded-lg bg-page px-3 py-2"><span class="text-muted">KYC</span><b class="${n.kycStatus==="verified"?"text-green":"text-[#b26a00]"}">${t(n.kycStatus)}</b></div>
        <div class="flex justify-between rounded-lg bg-page px-3 py-2"><span class="text-muted">Member since</span><b>${I(n.since)}</b></div>
        <div class="flex justify-between rounded-lg bg-page px-3 py-2"><span class="text-muted">Referral code</span><b>${t(n.referralCode)}</b></div>
      </div>
      <p class="mt-3 text-[10.5px] text-muted">Tier upgrades, KYC review and account restrictions are handled by the operator in the admin console.</p>
    </div>

    <div class="card p-4">
      <h2 class="display text-[13.5px] font-bold">Session</h2>
      <button class="btn btn-ghost btn-sm mt-2" data-logout-2>${V("logout")}</button>
    </div>
  </div>`),v("[data-save]").onclick=async o=>{o.currentTarget.disabled=!0;try{const i=await h("/api/profile",{method:"POST",body:JSON.stringify({fullName:v("#pf-name").value,username:v("#pf-username").value,phone:v("#pf-phone").value,country:v("#pf-country").value})});c(i.message||"Saved.")}catch(i){c(i.message,"err")}finally{o.currentTarget.disabled=!1}},v("[data-resetpw]").onclick=async()=>{try{await h("/api/auth/forgot",{method:"POST",body:JSON.stringify({email:n.email})}),c("Reset link sent to your email.")}catch(o){c(o.message,"err")}},v("[data-dismiss-draft]")&&(v("[data-dismiss-draft]").onclick=async()=>{try{await h("/api/deposit/draft/dismiss",{method:"POST"}),z.dashboard()}catch(o){c(o.message,"err")}}),v("[data-resend]")&&(v("[data-resend]").onclick=()=>{location.href="/verify-notice"}),v("[data-logout-2]").onclick=()=>h("/api/auth/logout").finally(()=>location.href="/"),v("[data-avatar-file]").onchange=async o=>{const i=o.target.files?.[0];if(!i)return;if(i.size>4*1024*1024)return c("Image must be under 4 MB.","err");const d=await new Promise((g,b)=>{const x=new Image,w=new FileReader;w.onload=()=>x.src=w.result,x.onload=()=>{const r=document.createElement("canvas");r.width=200,r.height=200;const p=r.getContext("2d"),k=Math.min(x.width,x.height);p.drawImage(x,(x.width-k)/2,(x.height-k)/2,k,k,0,0,200,200),g(r.toDataURL("image/jpeg",.85))},x.onerror=b,w.readAsDataURL(i)});try{await h("/api/profile",{method:"POST",body:JSON.stringify({avatar:d})}),c("Picture updated."),z.settings()}catch(g){c(g.message,"err")}};const l=v("[data-passkey-list]"),s=async()=>{if(l)try{const i=(await h("/api/passkey/list")).passkeys||[];l.innerHTML=i.length?i.map(d=>`<div class="flex items-center justify-between gap-2 rounded-lg bg-page px-3 py-2">
            <div><div class="text-[11.5px] font-semibold">${t(d.label||"Passkey")}</div>
            <div class="text-[10px] text-muted">added ${I(d.created_at)}${d.last_used_at?" \xB7 last used "+I(d.last_used_at):""}</div></div>
            <button class="btn btn-ghost btn-sm" data-passkey-remove="${d.id}">Remove</button></div>`).join(""):'<p class="text-[11px] text-muted">No passkey on this account yet. Add this device to sign in with your fingerprint.</p>'}catch{l.innerHTML='<p class="text-[11px] text-muted">Passkeys are not available right now.</p>'}};s();const a=v("[data-passkey-add]");a&&(a.onclick=async()=>{if(!(window.PublicKeyCredential&&navigator.credentials))return c("This browser cannot use fingerprints.","err");a.disabled=!0;const o=a.textContent;a.textContent="Waiting for your fingerprint\u2026";try{await ut(),c("Fingerprint saved \u2014 sign in with it from now on."),s()}catch(i){const d=i&&i.name==="NotAllowedError"?"Fingerprint setup was cancelled.":i&&i.message||"Could not add a fingerprint. Does this device have one set up?";c(d,"err")}finally{a.disabled=!1,a.textContent=o}}),l&&l.addEventListener("click",async o=>{const i=o.target.closest("[data-passkey-remove]");if(i){i.disabled=!0;try{await h("/api/passkey/remove",{method:"POST",body:JSON.stringify({id:+i.dataset.passkeyRemove})}),c("Passkey removed."),s()}catch(d){c(d.message,"err"),i.disabled=!1}}})},z.faq=async()=>{const[{faqs:e},{reviews:n}]=await Promise.all([h("/api/faqs"),h("/api/reviews")]),l=["All",...new Set(e.map(o=>o.category))];B(`<div class="mx-auto max-w-[820px] space-y-3">
    <div class="flex items-center gap-2">
      <a class="text-[12px] text-muted" href="/dashboard">\u2190 Dashboard</a>
      <h1 class="display text-[18px] font-bold">FAQ &amp; knowledge base</h1>
    </div>
    <div class="card p-4">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 class="display text-[13.5px] font-bold">Get the Assetpulse app</h2>
          <p class="mt-0.5 text-[11px] text-muted">Android downloads and installs the signed Assetpulse package; iPhone and desktop add it to the home screen.</p>
        </div>
        <button class="btn btn-dark btn-sm" data-install>Install the app</button>
      </div>
    </div>
    <div class="card overflow-hidden">
      <div class="flex items-start justify-between gap-3 p-4 pb-2">
        <div>
          <div class="text-[10px] uppercase tracking-[0.14em] text-blue font-semibold">Crypto policy briefing</div>
          <h2 class="display mt-1 text-[15px] font-bold">The questions investors are asking</h2>
        </div>
        <span class="badge-on shrink-0">3:56</span>
      </div>
      <video class="aspect-video w-full bg-black" autoplay muted loop playsinline preload="auto" poster="/assets/video/faq-policy-briefing.jpg?v=1" data-loop-video data-sound-corner="tr"
             style="object-fit:cover" disablepictureinpicture disableremoteplayback controlslist="nodownload nofullscreen" tabindex="-1" aria-label="The questions investors are asking">
        <source src="/assets/video/faq-policy-briefing.mp4?v=1" type="video/mp4" />
        Your browser does not support embedded video.
      </video>
      <div class="p-4 pt-3">
        <p class="text-[11.5px] leading-relaxed text-muted">A short briefing on the policy questions investors keep asking \u2014 where each candidate stands on crypto, the races worth watching, and what it changes for digital-asset holders.</p>
        <div style="margin-top:12px;padding:11px 14px;border-radius:12px;background:#f2f7ff;border:1px solid #dbe7fb;text-align:center;font-size:12.5px;font-weight:600;color:#1557b8;">
          Thanks for choosing Assetpulse \u{1F91D}
        </div>
        <a class="btn btn-dark mt-3 w-full" href="/signup" style="justify-content:center">Create your free account</a>
      </div>
    </div>

    <div class="card overflow-hidden">
      <div class="flex items-start justify-between gap-3 p-4 pb-2">
        <div>
          <div class="text-[10px] uppercase tracking-[0.14em] text-blue font-semibold">Inside Assetpulse</div>
          <h2 class="display mt-1 text-[15px] font-bold">The conversation behind your plan</h2>
        </div>
        <span class="badge-on shrink-0">3:44</span>
      </div>
      <video class="aspect-video w-full bg-black" autoplay muted loop playsinline preload="metadata" poster="/assets/video/assetpulse-overview.jpg?v=19" data-sound-corner="br"
               disablepictureinpicture disableremoteplayback controlslist="nodownload nofullscreen" tabindex="-1" aria-label="The conversation behind your plan">
          <source src="/assets/video/assetpulse-overview.mp4?v=22" type="video/mp4" />
          Your browser does not support embedded video.
      </video>
      <div class="p-4 pt-3">
        <p class="text-[11.5px] leading-relaxed text-muted">How investors are thinking about digital-asset allocation, risk and the mechanics that sit behind an Assetpulse plan \u2014 the same context the desk uses when it reviews a cycle.</p>
      </div>
    </div>

    <div class="card p-4">
      <div class="flex flex-wrap gap-2" data-cats>${l.map((o,i)=>`<button class="btn ${i===0?"btn-dark":"btn-ghost"} btn-sm" data-cat="${t(o)}">${t(o)}</button>`).join("")}</div>
      <div class="mt-3 divide-y divide-line" data-faq-list></div>
    </div>

    <div class="card p-4">
      <h2 class="display text-[13.5px] font-bold">Suggestions &amp; reviews</h2>
      <p class="mt-1 text-[11px] text-muted">Reviews are published after moderation. Suggestions go privately to the operator.</p>
      <div class="mt-3 grid gap-3" data-review-form>
        <div class="grid gap-3 sm:grid-cols-2">
          <div><label class="field-label" for="rv-name">Your name</label><input class="field" id="rv-name" maxlength="80" /></div>
          <div><label class="field-label" for="rv-country">Country</label><input class="field" id="rv-country" maxlength="60" /></div>
        </div>
        <div><label class="field-label" for="rv-rating">Rating</label><select class="field" id="rv-rating">${[5,4,3,2,1].map(o=>`<option value="${o}">${o} \u2605</option>`).join("")}</select></div>
        <div><label class="field-label" for="rv-body">Your review</label><textarea class="field min-h-[100px]" id="rv-body" maxlength="1200"></textarea></div>
        <button class="btn btn-dark" data-send-review>Submit review</button>
      </div>
    </div>

    <div class="card p-4">
      <h2 class="display text-[13.5px] font-bold">What users say</h2>
      <div class="mt-3 grid gap-2 sm:grid-cols-2" data-reviews>
        ${n.length?n.map(o=>`<div class="rounded-xl bg-page p-3">
          <div class="text-[11px] text-gold">${"\u2605".repeat(o.rating)}${"\u2606".repeat(5-o.rating)}</div>
          <p class="mt-1 text-[12px] leading-relaxed">${t(o.body)}</p>
          <div class="mt-2 text-[10.5px] text-muted">${t(o.name)}${o.country?" \xB7 "+t(o.country):""}</div>
        </div>`).join(""):'<p class="text-[12px] text-muted">No published reviews yet.</p>'}
      </div>
    </div>
  </div>`);const s=v("[data-faq-list]"),a=(o="All")=>{s.innerHTML=e.filter(i=>o==="All"||i.category===o).map(i=>`
      <details class="py-3">
        <summary class="cursor-pointer text-[12.5px] font-semibold">${t(i.question)}</summary>
        <p class="mt-2 text-[12px] leading-relaxed text-muted">${t(i.answer)}</p>
      </details>`).join("")||'<p class="py-3 text-[12px] text-muted">Nothing here yet.</p>'};a(),v("[data-cats]").addEventListener("click",o=>{const i=o.target.closest("button[data-cat]");i&&(Q("[data-cats] button").forEach(d=>d.className="btn btn-ghost btn-sm"),i.className="btn btn-dark btn-sm",a(i.dataset.cat))}),v("[data-send-review]").onclick=async o=>{o.currentTarget.disabled=!0;try{const i=await h("/api/reviews",{method:"POST",body:JSON.stringify({name:v("#rv-name").value,country:v("#rv-country").value,rating:+v("#rv-rating").value,body:v("#rv-body").value})});c(i.message||"Submitted for review."),v("#rv-body").value=""}catch(i){c(i.message,"err")}finally{o.currentTarget.disabled=!1}}},z.admin=async()=>{le();const e=await de();if(!e.user)return ne("Admin sign-in required.");if(e.user.role!=="admin")return B('<div class="mx-auto max-w-md"><div class="card card-pad text-center"><h1 class="display text-[18px] font-bold">Not available</h1><p class="mt-2 text-[12.5px] text-muted">This area is restricted to administrators.</p><a class="btn btn-ghost btn-sm mt-4 inline-block" href="/dashboard">Back to dashboard</a></div></div>');const n=[["overview","Overview"],["engine","Engine health"],["deposits","Deposits"],["withdrawals","Withdrawals"],["alerts","Alerts"],["fixaccount","Fix account"],["credibility","Credibility"],["cards","Cards"],["reminders","Reminders"],["bonus","Bonus tasks"],["upgrades","Upgrades"],["loans","Loans"],["reversals","Reversals"],["users","Users"],["chat","Chat"],["disputes","Disputes"],["guides","Guides"],["knowledge","Knowledge"],["cases","Case tracker"],["emran","Emran"],["brain","Brain Box"],["worker","Worker training"],["rules","Worker rules"],["telegram","Telegram bot"],["suggestions","Suggestions"],["plans","Plans"],["programs","Programs"],["wheel","Lucky wheel"],["notices","Notices"],["certificate","Certificate"],["site","Site version"],["transactions","Transactions"],["stocks","Stocks"],["portal","Trade portal"],["capitalsources","Capital sources"],["indexfee","Index funding fee"],["traderesults","Trade results"],["pools","Payout pools"],["book","Trade book"],["payments","Payment methods"],["providers","Payment providers"],["usdtaddress","USDT address"],["limits","Limits & tiers"],["homestats","Home stats"],["charges","Charges & fees"],["oldversion","Old version"],["content","Page content"],["faqs","FAQ"],["reviews","Reviews"],["email","Email studio"],["settings","Settings"],["buttonlinks","Button links"]];B(`<div class="mx-auto max-w-[1050px] space-y-3">
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div><h1 class="display text-[18px] font-bold">Admin console</h1><p class="text-[11px] text-muted">Signed in as ${t(e.user.email)} \xB7 role verified server-side \xB7 support build v4</p></div>
      <div class="flex flex-wrap items-center gap-1.5">
        <a class="btn btn-green btn-sm" href="/admin/tracker">Live visitor tracker</a>
        <a class="btn btn-ghost btn-sm" href="/admin/emran-brain">Brain Box</a>
        <a class="btn btn-ghost btn-sm" href="/admin/train-emran">Worker training</a>
        <a class="btn btn-ghost btn-sm" href="/admin/fix-account">Fix account workspace</a>
        <a class="btn btn-ghost btn-sm" href="/admin?tab=providers">Payment providers</a>
        <a class="btn btn-ghost btn-sm" href="/admin?tab=usdtaddress">USDT address</a>
        <a class="btn btn-ghost btn-sm" href="/admin/pix">PIX deposits</a>
        <a class="btn btn-ghost btn-sm" href="/dashboard">Investor view</a>
      </div>
    </div>
    <div class="flex flex-wrap gap-1.5" data-tabs>${n.map(([b,x],w)=>`<button class="btn ${w===0?"btn-dark":"btn-ghost"} btn-sm" data-tab="${b}">${x}</button>`).join("")}</div>
    <div data-panel></div>
  </div>`);const l=v("[data-panel]"),s="ap_admin_tab",a=()=>{try{const b=new URLSearchParams(location.search).get("tab"),x=/\/admin\/emran-brain\/?$/.test(location.pathname)?"brain":/\/admin\/train-emran\/?$/.test(location.pathname)?"worker":/\/admin\/fix-account\/?$/.test(location.pathname)?"fixaccount":"";return x||(b&&n.some(([w])=>w===b)?b:sessionStorage.getItem(s)||"overview")}catch{return"overview"}};let o=0;const i=async b=>{const x=++o;try{sessionStorage.setItem(s,b)}catch{}clearInterval(window.__apAdminChatTimer),Q("[data-tabs] button").forEach(u=>u.className="btn btn-ghost btn-sm"),v(`[data-tab="${b}"]`).className="btn btn-dark btn-sm";const w=document.createElement("div");w.innerHTML='<div class="h-40 skeleton"></div>',l.innerHTML="",l.appendChild(w);try{await A[b](w);window.__apSaveView&&window.__apSaveView();window.__apContentReady=!0;try{window.__apSplash&&window.__apSplash()}catch{}}catch(u){if(x!==o)return;const r=u&&u.status===503?"The admin service was briefly overloaded (503). Tap Retry.":u&&u.message||"This panel could not load.";w.innerHTML=`<div class="card p-4 text-[12px] text-red-600">${t(r)}<div class="mt-2"><button class="btn btn-ghost btn-sm" type="button" data-panel-retry>Retry</button></div></div>`;const p=w.querySelector("[data-panel-retry]");p&&(p.onclick=()=>i(b))}};Q("[data-tabs] button").forEach(b=>b.onclick=()=>i(b.dataset.tab));const d=a();await i(n.some(([b])=>b===d)?d:"overview");try{const b=v('[data-tab="deposits"]');if(b){try{window.Notification&&Notification.permission==="default"&&Notification.requestPermission()}catch{}const x=async r=>{const p=await h("/api/admin/deposits?summary=1").catch(()=>null);if(!p||p.ok===!1)return;const k=Math.max(0,Number(p.unseen_count!=null?p.unseen_count:p.pending_count)||0);let $=b.querySelector("[data-dep-badge]");if(k>0?($||($=document.createElement("span"),$.setAttribute("data-dep-badge","1"),$.style.cssText="display:inline-grid;place-items:center;min-width:17px;height:17px;margin-left:5px;padding:0 4px;border-radius:99px;background:#ef4444;color:#fff;font:700 10px/17px Inter,sans-serif",b.appendChild($)),$.textContent=k>9?"9+":String(k)):$&&$.remove(),!r&&window.__apDepCount!=null&&k>window.__apDepCount){try{window.Notification&&Notification.permission==="granted"&&new Notification("New deposit submitted",{body:k+" deposit(s) waiting for review",icon:"/assets/icon-192.png"})}catch{}c("New deposit submitted \u2014 review it in Deposits.","err")}window.__apDepCount=k};if(await x(!0),window.__apDepRefresh=()=>x(!1),clearInterval(window.__apDepTimer),window.__apDepTimer=setInterval(()=>{document.hidden||x(!1)},3e4),window.__apDepWakeCleanup)try{window.__apDepWakeCleanup()}catch{}const w=()=>{!document.hidden&&document.body.contains(b)&&x(!1).catch(()=>{})},u=()=>{!document.hidden&&document.body.contains(b)&&x(!1).catch(()=>{})};window.addEventListener("focus",w),document.addEventListener("visibilitychange",u),window.__apDepWakeCleanup=()=>{window.removeEventListener("focus",w),document.removeEventListener("visibilitychange",u)}}}catch{}try{const b={withdrawals:"withdrawals",loans:"loans",upgrades:"upgrades",credibility:"credibility",disputes:"disputes"},x=(r,p)=>{const k=v(`[data-tab="${r}"]`);if(!k)return;let $=k.querySelector("[data-pending-badge]");p>0?($||($=document.createElement("span"),$.setAttribute("data-pending-badge","1"),$.style.cssText="display:inline-grid;place-items:center;min-width:17px;height:17px;margin-left:5px;padding:0 4px;border-radius:99px;background:#ef4444;color:#fff;font:700 10px/17px Inter,sans-serif",k.appendChild($)),$.textContent=p>9?"9+":String(p)):$&&$.remove()},w=async()=>{const r=await h("/api/admin/pending-badges").catch(()=>null);if(!r||r.ok===!1)return;const p=r.counts||r;Object.keys(b).forEach(k=>x(b[k],Math.max(0,Number(p[k])||0)))};await w(),window.__apBadgeRefresh=w,clearInterval(window.__apBadgeTimer),window.__apBadgeTimer=setInterval(()=>{document.hidden||w().catch(()=>{})},3e4);const u=()=>{document.hidden||w().catch(()=>{})};window.addEventListener("focus",u),document.addEventListener("visibilitychange",u),Q("[data-tabs] button").forEach(r=>r.addEventListener("click",()=>setTimeout(()=>{try{w().catch(()=>{})}catch{}},700)))}catch{}clearInterval(window.__apAdminAlertTimer)};const A={};A.usdtaddress=async e=>{
  const base="/api/admin/usdt-addresses";
  const rowHtml=(r,primary)=>{
    const a=t(r.address||"");
    const isP=(r.address===primary)||!!r.active;
    return `<div class="rounded-xl border border-line p-3" data-trc-row="${a}">
      <div class="flex flex-wrap items-start justify-between gap-2">
        <div class="min-w-0">
          <div class="flex flex-wrap items-center gap-1.5">
            <span class="font-mono text-[11.5px] break-all">${a}</span>
            ${isP?'<span class="badge-on">Primary</span>':'<span class="badge-warn">Alternate</span>'}
            ${r.label?`<span class="text-[10.5px] text-muted">\xB7 ${t(r.label)}</span>`:""}
          </div>
          <div class="mt-1 text-[10px] text-muted">
            <a class="text-blue hover:underline" href="https://tronscan.org/#/address/${encodeURIComponent(r.address||"")}" target="_blank" rel="noopener noreferrer">View on Tronscan \u2197</a>
            ${r.updated_at?` \xB7 updated ${t(String(r.updated_at).replace("T"," ").slice(0,16))} UTC`:""}${r.updated_by?` by ${t(r.updated_by)}`:""}
          </div>
        </div>
        <div class="flex flex-wrap gap-1">
          ${isP?"":`<button type="button" class="btn btn-ghost btn-sm" data-trc-primary="${a}">Make primary</button>`}
          <button type="button" class="btn btn-ghost btn-sm" data-trc-edit="${a}">Edit</button>
          <button type="button" class="btn btn-ghost btn-sm text-red-600" data-trc-remove="${a}">Remove</button>
        </div>
      </div>
      <div class="mt-2 hidden" data-trc-editbox="${a}">
        <div class="grid gap-2 sm:grid-cols-2">
          <div><label class="field-label">Address (TRC-20)</label><input class="field font-mono text-[11px]" data-trc-e-addr value="${a}" autocomplete="off" spellcheck="false" /></div>
          <div><label class="field-label">Label</label><input class="field" data-trc-e-label value="${t(r.label||"")}" placeholder="e.g. Main treasury" /></div>
        </div>
        <div class="mt-2 flex flex-wrap gap-1">
          <button type="button" class="btn btn-dark btn-sm" data-trc-e-save="${a}">Save changes</button>
          <button type="button" class="btn btn-ghost btn-sm" data-trc-e-cancel="${a}">Cancel</button>
        </div>
      </div>
    </div>`;
  };
  const render=async()=>{
    let d;
    try{ d=await h(base); }
    catch(err){
      e.innerHTML=`<div class="card p-4 text-[12px] text-red-600">${t(err&&err.message||"Could not load the USDT address list.")}<div class="mt-2"><button class="btn btn-ghost btn-sm" type="button" data-trc-retry>Retry</button></div></div>`;
      const rb=e.querySelector("[data-trc-retry]"); if(rb) rb.onclick=()=>render();
      return;
    }
    const list=(d&&d.addresses)||[];
    const primary=(d&&d.primary)||"";
    const rows=list.map(r=>rowHtml(r,primary)).join("")||'<p class="text-[12px] text-muted">No addresses saved yet.</p>';
    e.innerHTML=`<div class="space-y-3">
      <div class="card p-4">
        <div class="flex flex-wrap items-start justify-between gap-2">
          <div class="min-w-0">
            <h2 class="display text-[14px] font-bold">Admin USDT address (TRC-20)</h2>
            <p class="mt-1 text-[11px] leading-relaxed text-muted">This list is the single source of truth for the USDT (TRC-20) deposit address. The deposit page, <span class="font-mono">/api/providers</span>, <span class="font-mono">/api/pix/config</span>, on-chain verification and every Tronscan link use the primary address below. Saving takes effect immediately \u2014 no deploy or restart.</p>
            <p class="mt-1 text-[11px] leading-relaxed text-muted"><b class="text-ink">Tronscan note:</b> Tronscan is a block explorer that indexes the TRON blockchain on its own \u2014 AssetPulse cannot push an address to Tronscan. What changes here is every Tronscan link and every on-chain check the app performs.</p>
          </div>
          <span class="badge-on shrink-0">Primary: <span class="font-mono text-[10.5px]">${t(primary)}</span></span>
        </div>
      </div>
      <div class="card p-4">
        <h3 class="display text-[13px] font-bold">Saved addresses</h3>
        <div class="mt-2 space-y-2" data-trc-list>${rows}</div>
      </div>
      <div class="card p-4">
        <h3 class="display text-[13px] font-bold">Add an address</h3>
        <div class="mt-2 grid gap-2 sm:grid-cols-2">
          <div><label class="field-label" for="trc-new-addr">TRC-20 address</label><input class="field font-mono text-[11.5px]" id="trc-new-addr" data-trc-new-addr placeholder="T..." autocomplete="off" spellcheck="false" /></div>
          <div><label class="field-label" for="trc-new-label">Label (optional)</label><input class="field" id="trc-new-label" data-trc-new-label placeholder="e.g. Backup treasury" /></div>
        </div>
        <label class="mt-2 inline-flex items-center gap-2 text-[11.5px]"><input type="checkbox" data-trc-new-primary /> Set as primary immediately</label>
        <div class="mt-2"><button type="button" class="btn btn-dark btn-sm" data-trc-add>Add address</button></div>
        <p class="mt-2 text-[10.5px] text-muted">A TRON address starts with T and is 34 characters. Duplicates and empty values are refused. The last remaining address cannot be removed.</p>
      </div>
    </div>`;
    const act=async(btn,fn)=>{ const old=btn.textContent; btn.disabled=true; btn.textContent="Saving\u2026"; try{ await fn(); } catch(err){ c(err&&err.message||"Could not save the change.","err"); } finally { btn.disabled=false; btn.textContent=old; } };
    const addBtn=e.querySelector("[data-trc-add]");
    if(addBtn) addBtn.onclick=()=>act(addBtn,async()=>{
      const address=(e.querySelector("[data-trc-new-addr]").value||"").trim();
      const label=(e.querySelector("[data-trc-new-label]").value||"").trim();
      const primary=!!e.querySelector("[data-trc-new-primary]").checked;
      if(!address) return c("Enter a TRON (TRC-20) address.","err");
      if(!/^T[1-9A-HJ-NP-Za-km-z]{33}$/.test(address)) return c("That is not a valid TRON (TRC-20) address \u2014 it must start with T and be 34 characters.","err");
      const r=await h(base,{method:"POST",body:JSON.stringify({address,label,primary})});
      c(r&&r.message||"Address added.");
      await render();
    });
    e.querySelectorAll("[data-trc-edit]").forEach(btn=>{ btn.onclick=()=>{ const box=e.querySelector(`[data-trc-editbox="${CSS.escape(btn.getAttribute("data-trc-edit"))}"]`); if(box) box.classList.toggle("hidden"); }; });
    e.querySelectorAll("[data-trc-e-cancel]").forEach(btn=>{ btn.onclick=()=>{ const box=e.querySelector(`[data-trc-editbox="${CSS.escape(btn.getAttribute("data-trc-e-cancel"))}"]`); if(box) box.classList.add("hidden"); }; });
    e.querySelectorAll("[data-trc-e-save]").forEach(btn=>{ btn.onclick=()=>act(btn,async()=>{
      const cur=btn.getAttribute("data-trc-e-save")||"";
      const box=e.querySelector(`[data-trc-editbox="${CSS.escape(cur)}"]`);
      if(!box) return;
      const newAddress=(box.querySelector("[data-trc-e-addr]").value||"").trim();
      const label=(box.querySelector("[data-trc-e-label]").value||"").trim();
      if(!newAddress) return c("The address cannot be empty.","err");
      if(!/^T[1-9A-HJ-NP-Za-km-z]{33}$/.test(newAddress)) return c("That is not a valid TRON (TRC-20) address \u2014 it must start with T and be 34 characters.","err");
      const r=await h(base+"/edit",{method:"POST",body:JSON.stringify({address:cur,new_address:newAddress,label})});
      c(r&&r.message||"Address updated.");
      await render();
    }); });
    e.querySelectorAll("[data-trc-primary]").forEach(btn=>{ btn.onclick=()=>{
      const addr=btn.getAttribute("data-trc-primary")||"";
      if(!confirm(`Make ${addr} the primary USDT (TRC-20) deposit address? The deposit page, verification and every Tronscan link will use it immediately.`)) return;
      act(btn,async()=>{ const r=await h(base+"/primary",{method:"POST",body:JSON.stringify({address:addr})}); c(r&&r.message||"Primary address updated."); await render(); });
    }; });
    e.querySelectorAll("[data-trc-remove]").forEach(btn=>{ btn.onclick=()=>{
      const addr=btn.getAttribute("data-trc-remove")||"";
      if(!confirm(`Remove ${addr} from the USDT (TRC-20) address list? This cannot be undone.`)) return;
      act(btn,async()=>{ const r=await h(base+"/remove",{method:"POST",body:JSON.stringify({address:addr})}); c(r&&r.message||"Address removed."); await render(); });
    }; });
  };
  await render();
};
A.providers=async e=>{const[n,l]=await Promise.all([h("/api/admin/providers"),h("/api/admin/payment-settings").catch(()=>({settings:{}}))]),s=n&&n.providers||[],a=l&&(l.settings||l)||{};let o=[],i=[];try{const r=await h("/api/admin/manual-deposits");o=r&&r.deposits||[]}catch{o=[]}try{const r=await h("/api/admin/crypto-slip-deposits");i=r&&r.deposits||[]}catch{i=[]}const d=r=>t(r??""),wTrcList=(()=>{const arr=Array.isArray(a.admin_usdt_trc20_list)?a.admin_usdt_trc20_list.slice():[],act=String(a.admin_usdt_trc20||a.admin_trc20_address||a.admin_wallet_address||"").trim();if(act&&!arr.includes(act))arr.unshift(act);return arr;})(),wActive=()=>String(a.admin_usdt_trc20||a.admin_trc20_address||a.admin_wallet_address||"").trim(),wListHtml=()=>{const act=wActive();return wTrcList.map(r=>`<div class="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 px-2.5 py-1.5"><span class="font-mono text-[11px] break-all">${d(r)}${r===act?' <span class="badge-on ml-1">Active</span>':''}</span><span class="flex flex-wrap gap-1"><button type="button" class="btn btn-ghost btn-sm" data-w-use="${d(r)}">Use / Edit</button><button type="button" class="btn btn-ghost btn-sm text-red-600" data-w-remove="${d(r)}">Remove</button></span></div>`).join("")||'<p class="text-[11px] text-muted">No saved TRC20 addresses yet. Add one below.</p>';},g=(r,p)=>{const k=String(r||"").trim().toLowerCase();return k==="rejected"||k==="declined"||k==="failed"?"REJECTED":Number(p)===1||k==="approved"||k==="completed"||k==="credited"||k==="complete"?"APPROVED":"PENDING"},b=o.filter(r=>g(r.status,r.credited)==="PENDING").length,x=i.filter(r=>g(r.status,r.credited)==="PENDING").length;e.innerHTML=`<div class="space-y-3">
    <div class="card p-4">
      <h2 class="display text-[13.5px] font-bold">Admin USDT Wallet Addresses</h2>
      <p class="mt-1 text-[11px] text-muted">Admin USDT Wallet Address \u2014 TRC20 (T...) is the primary "AssetPulse Secure Wallet" shown in the deposit flow and verified via Tronscan. Arbitrum One (0x...) and Bitcoin (bc1...) are the backup networks. Solana is optional. Never send funds to any other address.</p>
      <div class="mt-2 flex flex-wrap items-center gap-2 rounded-lg px-3 py-2 text-[11px]" style="background:#ecfdf5;border:1px solid #a7f3d0;color:#065f46">
        <span class="badge-on">Active</span>
        <span>Selected TRC20 receiving address:</span>
        <span class="font-mono text-[11.5px] break-all" data-w-active>${d(wActive())}</span>
      </div>
      <div class="mt-3">
        <label class="field-label">Saved TRC20 addresses \u2014 click Use / Edit to load one, or Remove to delete it from the list</label>
        <div class="mt-1 space-y-1.5" data-w-list>${wListHtml()}</div>
      </div>
      <div class="mt-3 grid gap-3 sm:grid-cols-2">
        <div class="sm:col-span-2">
          <label class="field-label">Admin USDT Wallet Address \u2014 TRC20 (T...) \u2014 Active receiving address</label>
          <input class="field font-mono text-[11.5px]" data-w-trc value="${d(wActive())}" placeholder="T..." />
          <p class="mt-1 text-[10.5px] text-muted">Paste a new T... address (or pick a saved one above) and click Save wallet settings. New deposit intents, TXID verification, the every-minute Tronscan poller, /api/providers and the deposit page use this active address immediately.</p>
        </div>
        <div>
          <label class="field-label">Admin USDT Wallet Address \u2014 Arbitrum One (0x...) \u2014 Backup</label>
          <input class="field font-mono text-[11.5px]" data-w-arb value="${d(a.admin_usdt_arb||a.admin_usdt_evm||a.admin_usdt_bsc||"0xC52848f92e2a778E3099908F3e9c01c2106375E0")}" placeholder="0x..." />
        </div>
        <div>
          <label class="field-label">Admin Bitcoin Wallet Address \u2014 BTC \u2014 Backup</label>
          <input class="field font-mono text-[11.5px]" data-w-btc value="${d(a.admin_btc_address||a.admin_btc||"bc1q9kagvcva7wu35rwpcvh28f6vjp3xrxc6n7wxyt")}" placeholder="bc1..." />
        </div>
        <div>
          <label class="field-label">Admin USDT Wallet Address \u2014 Solana (optional)</label>
          <input class="field font-mono text-[11.5px]" data-w-sol value="${d(a.admin_usdt_solana||"")}" placeholder="Solana address (optional)" />
        </div>
      </div>
      <button type="button" class="btn btn-dark mt-3" data-w-save>Save wallet settings</button>
    </div>

    <div class="card p-4">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 class="display text-[13.5px] font-bold">Payment Settings &gt; Providers</h2>
          <p class="mt-0.5 text-[11px] text-muted">Edit provider links, fees, methods, countries, order and visibility. Onramp providers open inside Assetpulse; Offramp providers redirect to their website on Continue. Disabled providers are hidden from the deposit directory.</p>
        </div>
        <button type="button" class="btn btn-dark btn-sm" data-p-add>+ Add provider</button>
      </div>
      <div class="table-wrap mt-3"><table class="data">
        <thead><tr><th>Order</th><th>Provider</th><th>Best for</th><th>Fee</th><th>Time</th><th>Methods</th><th>Countries</th><th>Enabled</th><th>Actions</th></tr></thead>
        <tbody>${s.map(r=>`<tr>
          <td class="numeric">${t(String(r.order??r.order_num??""))}</td>
          <td><b>${t(r.name)}</b> <span class="${r.type==="offramp"?"badge-warn":"badge-on"}">${r.type==="offramp"?"Offramp":"Onramp"}</span><div class="text-[10px] text-muted">${t(r.id)} \xB7 ${t(r.website||"")}</div></td>
          <td class="text-[11px]">${t(r.best_for||"")}</td>
          <td class="text-[11px]">${t(r.fee||"")}</td>
          <td class="text-[11px]">${t(r.time||"")}</td>
          <td class="text-[10.5px]">${t((r.methods||[]).join(", "))}</td>
          <td class="text-[10.5px]">${t((r.countries||[]).join(", "))}</td>
          <td><button type="button" class="btn btn-ghost btn-sm" data-p-toggle="${d(r.id)}" data-p-enabled="${r.enabled?"1":"0"}">${r.enabled?"ON":"OFF"}</button></td>
          <td><div class="flex flex-wrap gap-1"><button type="button" class="btn btn-ghost btn-sm" data-p-edit="${d(r.id)}">Edit</button><button type="button" class="btn btn-ghost btn-sm" data-p-type="${d(r.id)}" data-p-next="${r.type==="offramp"?"onramp":"offramp"}">${r.type==="offramp"?"Set Onramp":"Set Offramp"}</button><button type="button" class="btn btn-ghost btn-sm text-red-600" data-p-del="${d(r.id)}">Delete</button></div></td>
        </tr>`).join("")||'<tr><td colspan="9" class="py-4 text-center text-[12px] text-muted">No providers configured.</td></tr>'}</tbody>
      </table></div>
    </div>

    <div class="card p-4" data-p-editor style="display:none"></div>

    <div class="card p-4">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <h2 class="display text-[13.5px] font-bold">Manual USDT Deposits (TRC20 primary / Arbitrum backup)</h2>
        <span class="badge-on">${b} pending / ${o.length} total</span>
      </div>
      <div class="table-wrap mt-3"><table class="data">
        <thead><tr><th>Provider</th><th>User</th><th>Method</th><th>Amount</th><th>TX Hash</th><th>Status</th><th>Actions</th></tr></thead>
        <tbody>${o.map(r=>{const p=g(r.status,r.credited);return`<tr>
          <td><b>${t(r.provider)}</b><div class="text-[10px] text-muted">${t(I(r.created_at))}</div></td>
          <td><b>${t(r.user_name||r.user_email||"#"+r.user_id)}</b><div class="text-[10px] text-muted">${t(r.user_email||"")}</div></td>
          <td class="text-[11px]">${t(r.method||(["BTC","BITCOIN"].includes(String(r.network||"TRC20").toUpperCase())?"Bitcoin (BTC)":["ARB","ARBITRUM","BSC","EVM","BEP20"].includes(String(r.network||"TRC20").toUpperCase())?"USDT Arbitrum One (ARB)":"USDT TRC20 (Tron)"))}</td>
          <td class="numeric">${Number(r.amount||0).toFixed(String(r.network||"").toUpperCase()==="BTC"?6:2)} ${["BTC","BITCOIN"].includes(String(r.network||"").toUpperCase())?"BTC":"USDT"}</td>
          <td><a class="font-mono text-[10.5px]" href="${["BTC","BITCOIN"].includes(String(r.network||"TRC20").toUpperCase())?"https://mempool.space/tx/"+d(r.tx_hash):["ARB","ARBITRUM","BSC","EVM","BEP20"].includes(String(r.network||"TRC20").toUpperCase())?"https://arbiscan.io/tx/"+d(r.tx_hash):"https://tronscan.org/#/transaction/"+d(String(r.tx_hash||"").replace(/^0x/i,""))}" target="_blank" rel="noopener">${t(String(r.tx_hash||"").slice(0,10))}\u2026${t(String(r.tx_hash||"").slice(-6))} \u2197</a>${r.reason?`<div class="text-[10px] text-muted">${t(r.reason)}</div>`:""}</td>
          <td><span class="${p==="APPROVED"?"badge-live":p==="REJECTED"?"badge-warn":"badge-on"}">${p==="APPROVED"?"APPROVED":p==="REJECTED"?"REJECTED":"PENDING"}</span>${r.credited?'<div class="text-[10px] text-muted">credited</div>':""}</td>
          <td><div class="flex flex-wrap gap-1">
            ${p==="APPROVED"?'<span class="badge-live">Approved \u2713</span>':p==="REJECTED"?'<span class="badge-warn">Rejected</span>':`<button type="button" class="btn btn-ghost btn-sm" data-md-recheck="${d(r.id)}">Verify on Arbiscan</button>
            <button type="button" class="btn btn-ghost btn-sm" data-md-approve="${d(r.id)}">Approve</button>
            <button type="button" class="btn btn-ghost btn-sm text-red-600" data-md-reject="${d(r.id)}">Reject</button>`}
          </div></td>
        </tr>`}).join("")||'<tr><td colspan="7" class="py-4 text-center text-[12px] text-muted">No manual deposits yet.</td></tr>'}</tbody>
      </table></div>
    </div>

    <div class="card p-4">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 class="display text-[13.5px] font-bold">Crypto Deposit Slips \u2014 auto-scanned</h2>
          <p class="mt-0.5 text-[11px] text-muted">Uploaded by investors who chose \u201CI will send with crypto deposit\u201D. The scanner reads the exact amount from the slip; approval credits that scanned amount to the investor's balance.</p>
        </div>
        <span class="badge-on">${x} pending / ${i.length} total</span>
      </div>
      <div class="table-wrap mt-3"><table class="data">
        <thead><tr><th>User</th><th>Network</th><th>Scanned Amount</th><th>Slip</th><th>Status</th><th>Actions</th></tr></thead>
        <tbody>${i.map(r=>{const p=g(r.status,r.credited);return`<tr>
          <td><b>${t(r.user_name||r.user_email||"#"+r.user_id)}</b><div class="text-[10px] text-muted">${t(r.user_email||"")} \xB7 ${t(I(r.created_at))}</div></td>
          <td class="text-[11px]">${t(["BTC","BITCOIN"].includes(String(r.network||"TRC20").toUpperCase())?"Bitcoin (BTC)":String(r.network||"TRC20").toUpperCase()==="ARB"?"USDT Arbitrum One (ARB)":"USDT TRC20 (Tron)")}</td>
          <td class="numeric">${Number(r.amount||0)>0?Number(r.amount).toFixed(String(r.network||"").toUpperCase()==="BTC"?6:2)+(["BTC","BITCOIN"].includes(String(r.network||"").toUpperCase())?" BTC":" USDT"):"\u2014"}<div class="text-[10px] text-muted">${t(r.scan_status||"")}</div></td>
          <td><button type="button" class="btn btn-ghost btn-sm" data-slip-view="${d(r.id)}">View slip</button></td>
          <td><span class="${p==="APPROVED"?"badge-live":p==="REJECTED"?"badge-warn":"badge-on"}">${p==="APPROVED"?"APPROVED":p==="REJECTED"?"REJECTED":"PENDING"}</span>${r.credited?'<div class="text-[10px] text-muted">credited</div>':""}${r.reason?`<div class="text-[10px] text-muted">${t(r.reason)}</div>`:""}</td>
          <td><div class="flex flex-wrap gap-1">
            ${p==="APPROVED"?'<span class="badge-live">Approved \u2713</span>':p==="REJECTED"?'<span class="badge-warn">Rejected</span>':`<button type="button" class="btn btn-ghost btn-sm" data-slip-rescan="${d(r.id)}">Rescan</button>
            <button type="button" class="btn btn-ghost btn-sm" data-slip-approve="${d(r.id)}">Approve &amp; credit</button>
            <button type="button" class="btn btn-ghost btn-sm text-red-600" data-slip-reject="${d(r.id)}">Reject</button>`}
          </div></td>
        </tr>`}).join("")||'<tr><td colspan="6" class="py-4 text-center text-[12px] text-muted">No crypto deposit slips yet.</td></tr>'}</tbody>
      </table></div>
    </div>
  </div>`,e.querySelector("[data-w-list]").onclick=r=>{const b=r.target.closest("[data-w-use],[data-w-remove]");if(!b)return;const inp=e.querySelector("[data-w-trc]");if(b.hasAttribute("data-w-use")){inp.value=b.getAttribute("data-w-use")||"";try{inp.focus()}catch{}c("Address loaded into the field. Click Save wallet settings to activate it.");return}const addr=b.getAttribute("data-w-remove")||"";if(String(inp.value||"").trim()===addr){c("Enter or select a different address first, then remove this one.","err");return}const idx=wTrcList.indexOf(addr);if(idx>=0)wTrcList.splice(idx,1);const lh=e.querySelector("[data-w-list]");if(lh)lh.innerHTML=wListHtml();c("Removed from the saved list. Click Save wallet settings to persist.")};e.querySelector("[data-w-save]").onclick=async r=>{const p=r.currentTarget;p.disabled=!0,p.textContent="Saving\u2026";try{const k=e.querySelector("[data-w-trc]").value.trim(),$=e.querySelector("[data-w-arb]").value.trim(),m=await h("/api/admin/payment-settings",{method:"POST",body:JSON.stringify({admin_usdt_trc20:k,admin_usdt_trc20_list:wTrcList,admin_usdt_arb:$,admin_usdt_evm:$,admin_usdt_bsc:$,admin_btc_address:e.querySelector("[data-w-btc]").value.trim(),admin_usdt_solana:e.querySelector("[data-w-sol]").value.trim()})});c(m.message||"Wallet settings saved.");try{await A.providers(e)}catch(_){p.disabled=!1,p.textContent="Save wallet settings"}}catch(k){c(k.message||"Could not save wallet settings.","err"),p.disabled=!1,p.textContent="Save wallet settings"}};const w=e.querySelector("[data-p-editor]"),u=r=>{const p=r||{id:"",name:"",type:"onramp",logo:"",website:"",launch_url:"",launch_label:"",best_for:"",fee:"",fee_detail:"",time:"",methods:[],countries:[],enabled:!0,order:99,order_br:"",order_ng:"",rating:4.5,description:"",warning:"",supports_wallet_query:!0,supports_pix_br:!1,blocks_iframe:!1};w.style.display="block",w.innerHTML=`<div class="flex items-center justify-between gap-2">
      <h2 class="display text-[13.5px] font-bold">${r?"Edit provider":"Add provider"}</h2>
      <button type="button" class="btn btn-ghost btn-sm" data-p-cancel>Close</button>
    </div>
    <div class="mt-3 grid gap-3 sm:grid-cols-2">
      <div><label class="field-label">ID (slug)</label><input class="field" data-pf="id" value="${d(p.id)}" ${r?"readonly":""} placeholder="fonbnk" /></div>
      <div><label class="field-label">Name</label><input class="field" data-pf="name" value="${d(p.name)}" placeholder="Provider name" /></div>
      <div><label class="field-label">Logo URL</label><input class="field" data-pf="logo" value="${d(p.logo)}" placeholder="https://.../logo.png (optional)" /></div>
      <div><label class="field-label">Provider type</label><select class="field" data-pf="type"><option value="onramp" ${(p.type||"onramp")!=="offramp"?"selected":""}>Onramp — stays inside Assetpulse app</option><option value="offramp" ${p.type==="offramp"?"selected":""}>Offramp / exchange — redirects to website on Continue</option></select></div>
      <div><label class="field-label">Website URL</label><input class="field" data-pf="website" value="${d(p.website)}" placeholder="https://provider.com" /></div>
      <div><label class="field-label">Companion launch URL (opens in a sized window when iframe is blocked)</label><input class="field" data-pf="launch_url" value="${d(p.launch_url||"")}" placeholder="https://www.bybit.com/en/register" /></div>
      <div><label class="field-label">Launch button label</label><input class="field" data-pf="launch_label" value="${d(p.launch_label||"")}" placeholder="Continue to Bybit Web" /></div>
      <div><label class="field-label">Best for</label><input class="field" data-pf="best_for" value="${d(p.best_for)}" placeholder="Bank, Pix, Card" /></div>
      <div><label class="field-label">Fee</label><input class="field" data-pf="fee" value="${d(p.fee)}" placeholder="~2%" /></div>
      <div><label class="field-label">Fee detail</label><input class="field" data-pf="fee_detail" value="${d(p.fee_detail)}" placeholder="Card 1.49% + processing..." /></div>
      <div><label class="field-label">Time</label><input class="field" data-pf="time" value="${d(p.time)}" placeholder="2-5 mins" /></div>
      <div><label class="field-label">Payment methods (comma separated)</label><input class="field" data-pf="methods" value="${d((p.methods||[]).join(", "))}" placeholder="Bank, Pix, Card" /></div>
      <div><label class="field-label">Countries (comma separated: NG, BR, All, Other)</label><input class="field" data-pf="countries" value="${d((p.countries||[]).join(", "))}" placeholder="NG, BR, All" /></div>
      <div><label class="field-label">Order (default)</label><input class="field numeric" type="number" data-pf="order" value="${d(p.order??p.order_num??99)}" /></div>
      <div><label class="field-label">Order for Brazil</label><input class="field numeric" type="number" data-pf="order_br" value="${d(p.order_br??"")}" placeholder="optional" /></div>
      <div><label class="field-label">Order for Nigeria</label><input class="field numeric" type="number" data-pf="order_ng" value="${d(p.order_ng??"")}" placeholder="optional" /></div>
      <div><label class="field-label">Rating (0-5)</label><input class="field numeric" type="number" step="0.1" min="0" max="5" data-pf="rating" value="${d(p.rating??4.5)}" /></div>
      <div class="flex flex-wrap items-center gap-4 pt-5">
        <label class="flex items-center gap-2 text-[12px]"><input type="checkbox" data-pf="enabled" ${p.enabled?"checked":""} /> Enabled</label>
        <label class="flex items-center gap-2 text-[12px]"><input type="checkbox" data-pf="supports_wallet_query" ${p.supports_wallet_query!==!1?"checked":""} /> walletAddress query</label>
        <label class="flex items-center gap-2 text-[12px]"><input type="checkbox" data-pf="supports_pix_br" ${p.supports_pix_br?"checked":""} /> Pix (BR)</label>
        <label class="flex items-center gap-2 text-[12px]"><input type="checkbox" data-pf="blocks_iframe" ${p.blocks_iframe||p.blocksIframe?"checked":""} /> Blocks iframe (launch card)</label>
      </div>
      <div class="sm:col-span-2"><label class="field-label">Description</label><textarea class="field min-h-[70px]" data-pf="description">${t(p.description||"")}</textarea></div>
      <div class="sm:col-span-2"><label class="field-label">Warning (shown for this provider)</label><textarea class="field min-h-[60px]" data-pf="warning">${t(p.warning||"")}</textarea></div>
    </div>
    <div class="mt-3 flex gap-2">
      <button type="button" class="btn btn-dark" data-p-save>Save provider</button>
      <button type="button" class="btn btn-ghost" data-p-cancel>Cancel</button>
    </div>`;const k=()=>{w.style.display="none",w.innerHTML=""};w.querySelectorAll("[data-p-cancel]").forEach($=>$.onclick=k),w.querySelector("[data-p-save]").onclick=async $=>{const m=$.currentTarget,S=_=>{const N=w.querySelector(`[data-pf="${_}"]`);return N?N.type==="checkbox"?N.checked:N.value.trim():""},q={id:S("id")||void 0,name:S("name"),type:S("type")||"onramp",logo:S("logo"),website:S("website"),launch_url:S("launch_url"),launch_label:S("launch_label"),best_for:S("best_for"),fee:S("fee"),fee_detail:S("fee_detail"),time:S("time"),methods:String(S("methods")).split(",").map(_=>_.trim()).filter(Boolean),countries:String(S("countries")).split(",").map(_=>_.trim()).filter(Boolean),enabled:S("enabled"),order:Number(S("order"))||0,order_br:S("order_br")===""?void 0:Number(S("order_br")),order_ng:S("order_ng")===""?void 0:Number(S("order_ng")),rating:Number(S("rating"))||0,description:S("description"),warning:S("warning"),supports_wallet_query:S("supports_wallet_query"),supports_pix_br:S("supports_pix_br"),blocks_iframe:S("blocks_iframe")};if(!q.name)return c("Provider name is required.","err");m.disabled=!0;try{const _=await h("/api/admin/providers",{method:r?"PUT":"POST",body:JSON.stringify(q)});c(_.message||"Saved."),A.providers(e)}catch(_){c(_.message,"err")}finally{m.disabled=!1}}};e.querySelector("[data-p-add]").onclick=()=>u(null),e.querySelectorAll("[data-p-edit]").forEach(r=>r.onclick=()=>u(s.find(p=>p.id===r.dataset.pEdit))),e.querySelectorAll("[data-p-type]").forEach(r=>r.onclick=async()=>{const p=r.dataset.pType,k=r.dataset.pNext;r.disabled=!0;try{await h("/api/admin/providers",{method:"PUT",body:JSON.stringify({id:p,type:k})}),c(k==="offramp"?"Provider set to Offramp \u2014 Continue redirects to its website.":"Provider set to Onramp \u2014 checkout opens inside Assetpulse."),A.providers(e)}catch(p){c(p.message||"Could not update provider type.","err"),r.disabled=!1}}),e.querySelectorAll("[data-p-del]").forEach(r=>r.onclick=async()=>{if(confirm(`Delete provider "${r.dataset.pDel}"?`))try{const p=await h("/api/admin/providers?id="+encodeURIComponent(r.dataset.pDel),{method:"DELETE"});c(p.message||"Deleted."),A.providers(e)}catch(p){c(p.message,"err")}}),e.querySelectorAll("[data-p-toggle]").forEach(r=>r.onclick=async()=>{const p=s.find(k=>k.id===r.dataset.pToggle);if(p)try{await h("/api/admin/providers",{method:"PUT",body:JSON.stringify({id:p.id,enabled:!p.enabled})}),c(p.enabled?"Provider disabled.":"Provider enabled."),A.providers(e)}catch(k){c(k.message,"err")}}),e.querySelectorAll("[data-md-recheck]").forEach(r=>r.onclick=async()=>{r.disabled=!0,r.textContent="Checking\u2026";try{const p=await h(`/api/admin/manual-deposits/${r.dataset.mdRecheck}/recheck`,{method:"POST",body:"{}"});c(p.message||"Checked."),A.providers(e)}catch(p){c(p.message,"err"),r.disabled=!1,r.textContent="Verify on Arbiscan"}}),e.querySelectorAll("[data-md-approve]").forEach(r=>r.onclick=async()=>{r.disabled=!0;try{const p=await h(`/api/admin/manual-deposits/${r.dataset.mdApprove}/approve`,{method:"POST",body:"{}"});c(p.message||"Approved."),A.providers(e)}catch(p){c(p.message,"err"),r.disabled=!1}}),e.querySelectorAll("[data-md-reject]").forEach(r=>r.onclick=async()=>{if(confirm("Reject this manual deposit?")){r.disabled=!0;try{const p=await h(`/api/admin/manual-deposits/${r.dataset.mdReject}/reject`,{method:"POST",body:"{}"});c(p.message||"Rejected.");try{window.__apDepRefresh&&window.__apDepRefresh()}catch{}A.providers(e)}catch(p){c(p.message,"err"),r.disabled=!1}}}),e.querySelectorAll("[data-slip-view]").forEach(r=>r.onclick=async()=>{r.disabled=!0;try{const p=await h(`/api/admin/crypto-slip-deposits/${r.dataset.slipView}/slip`);if(!p||!p.slip)return c("No slip image on file.","err");const k=document.createElement("div");k.style.cssText="position:fixed;inset:0;z-index:2147483400;background:rgba(15,23,42,.72);display:grid;place-items:center;padding:16px",k.innerHTML=`<div style="background:#fff;border-radius:14px;padding:12px;max-width:min(620px,100%);max-height:88vh;overflow:auto"><div style="display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:8px"><b style="font-size:13px">Crypto deposit slip #${t(String(r.dataset.slipView))}</b><button type="button" style="border:0;background:#eef0f4;border-radius:8px;padding:6px 10px;font-size:12px;cursor:pointer" data-slip-x>Close</button></div><img src="${p.slip}" alt="Payment slip" style="width:100%;border-radius:10px;border:1px solid #e6e8ec" /></div>`,document.body.appendChild(k),k.addEventListener("click",$=>{($.target===k||$.target.hasAttribute("data-slip-x"))&&k.remove()})}catch(p){c(p.message||"Could not load slip.","err")}finally{r.disabled=!1}}),e.querySelectorAll("[data-slip-rescan]").forEach(r=>r.onclick=async()=>{r.disabled=!0,r.textContent="Scanning\u2026";try{const p=await h(`/api/admin/crypto-slip-deposits/${r.dataset.slipRescan}/rescan`,{method:"POST",body:"{}"});c(p.message||"Slip scanned.");try{window.__apDepRefresh&&window.__apDepRefresh()}catch{}A.providers(e)}catch(p){c(p.message||"Scan failed.","err"),r.disabled=!1,r.textContent="Rescan"}}),e.querySelectorAll("[data-slip-approve]").forEach(r=>r.onclick=async()=>{r.disabled=!0,r.textContent="Scanning & crediting\u2026";try{const p=await h(`/api/admin/crypto-slip-deposits/${r.dataset.slipApprove}/approve`,{method:"POST",body:"{}"});c(p.message||"Approved and credited.");try{window.__apDepRefresh&&window.__apDepRefresh()}catch{}A.providers(e)}catch(p){c(p.message||"Approval failed.","err"),r.disabled=!1,r.textContent="Approve & credit"}}),e.querySelectorAll("[data-slip-reject]").forEach(r=>r.onclick=async()=>{if(confirm("Reject this crypto deposit slip?")){r.disabled=!0;try{const p=await h(`/api/admin/crypto-slip-deposits/${r.dataset.slipReject}/reject`,{method:"POST",body:JSON.stringify({reason:"Rejected by admin"})});c(p.message||"Rejected.");try{window.__apDepRefresh&&window.__apDepRefresh()}catch{}A.providers(e)}catch(p){c(p.message||"Reject failed.","err"),r.disabled=!1}}})},A.charges=async e=>{const[{charges:n},{users:l}]=await Promise.all([h("/api/admin/charges"),h("/api/admin/users")]);e.innerHTML=`<div class="card p-4">
    <h2 class="display text-[13.5px] font-bold">Issue a charge</h2>
    <p class="mt-1 text-[11px] text-muted">Raise a fee on one user, several users, or every active account. "Debit" takes it from the user's capital balance immediately; "Pay by slip" notifies them and waits for a payment slip.</p>
    <div class="mt-3 grid gap-3 sm:grid-cols-2">
      <div><label class="field-label">Charge title</label><input class="field" data-c-title maxlength="120" placeholder="Quarterly account fee" /></div>
      <div><label class="field-label">Amount (USD)</label><input class="field numeric" data-c-amount type="number" min="1" step="1" placeholder="25" /></div>
    </div>
    <div class="mt-3"><label class="field-label">Reason shown to the user</label><textarea class="field min-h-[70px]" data-c-reason maxlength="800" placeholder="Why this charge was raised and what it covers."></textarea></div>
    <div class="mt-3 grid gap-3 sm:grid-cols-3">
      <div><label class="field-label">How it is collected</label><select class="field" data-c-mode><option value="external">Pay by slip (notify user)</option><option value="debit">Debit from capital now</option></select></div>
      <div><label class="field-label">Who</label><select class="field" data-c-target><option value="selected">Selected users</option><option value="all">All users</option></select></div>
      <div>
        <label class="field-label">Users</label>
        <div class="text-[10.5px] text-muted mb-1" data-c-count>0 selected</div>
        <input class="field mb-1" data-c-search placeholder="Search name or email\u2026" />
        <div class="rounded-lg border border-line bg-white overflow-y-auto" style="max-height:190px" data-c-users>
          ${l.map(i=>`<label class="flex items-center gap-2 px-2.5 py-1.5 border-b border-line/60 last:border-0 cursor-pointer" data-u-row data-name="${t(((i.full_name||i.username||"")+" "+(i.email||"")).toLowerCase())}">
            <input type="checkbox" value="${i.id}" data-u-check style="accent-color:#1a6def" />
            <span class="min-w-0"><span class="block text-[12px] font-semibold truncate">${t(i.full_name||i.username)}</span><span class="block text-[10px] text-muted truncate">${t(i.email)}</span></span>
          </label>`).join("")}
        </div>
        <button type="button" class="btn btn-ghost btn-sm mt-1" data-c-selectall>Select all</button>
      </div>
    </div>
    <button class="btn btn-dark mt-4" data-c-send>Notify user</button>
  </div>

  <div class="card mt-3 p-4">
    <div class="flex items-center justify-between"><h2 class="display text-[13.5px] font-bold">Charges</h2><span class="badge-on">${n.length}</span></div>
    <div class="table-wrap mt-2"><table class="data"><thead><tr><th>User</th><th>Charge</th><th>Amount</th><th>Status</th><th>Slip</th><th>Actions</th></tr></thead>
      <tbody>${n.map(i=>`<tr>
        <td><b>${t(i.full_name||i.username)}</b><div class="text-[10px] text-muted">${t(i.email)}</div></td>
        <td>${t(i.title)}${i.reason?`<div class="text-[10px] text-muted">${t(i.reason).slice(0,60)}</div>`:""}</td>
        <td class="numeric">${P(i.amount)}</td>
        <td><span class="${i.status==="approved"?"badge-live":i.status==="review"?"badge-on":i.status==="declined"?"risk-pill high":"badge-warn"}">${t(i.status)}</span></td>
        <td>${i.has_slip?'<span class="badge-on">attached</span>':'<span class="text-muted">\u2014</span>'}</td>
        <td class="whitespace-nowrap">${i.status==="review"||i.status==="pending"?`<button class="btn btn-green btn-sm" data-approve="${i.id}">Approve</button> <button class="btn btn-ghost btn-sm" data-decline="${i.id}">Decline</button>`:'<span class="text-[10px] text-muted">settled</span>'}</td>
      </tr>`).join("")||'<tr><td colspan="6" class="text-[12px] text-muted">No charges yet.</td></tr>'}</tbody></table></div>
  </div>`;const s=i=>e.querySelector(i),a=()=>[...e.querySelectorAll("[data-u-check]")],o=()=>{const i=a().filter(g=>g.checked).length,d=s("[data-c-count]");d&&(d.textContent=s("[data-c-target]").value==="all"?"Every active user will be charged":`${i} selected`)};s("[data-c-target]").onchange=i=>{const d=i.target.value==="all";s("[data-c-users]").style.opacity=d?.45:1,s("[data-c-users]").style.pointerEvents=d?"none":"",s("[data-c-search]").disabled=d,o()},s("[data-c-search]").oninput=i=>{const d=i.target.value.trim().toLowerCase();e.querySelectorAll("[data-u-row]").forEach(g=>{g.style.display=!d||g.dataset.name.includes(d)?"":"none"})},s("[data-c-selectall]").onclick=()=>{const i=a().filter(g=>g.closest("[data-u-row]").style.display!=="none"),d=i.every(g=>g.checked);i.forEach(g=>g.checked=!d),s("[data-c-selectall]").textContent=d?"Select all":"Clear selection",o()},a().forEach(i=>i.onchange=o),o(),s("[data-c-send]").onclick=async i=>{const d=i.currentTarget,g=a().filter(b=>b.checked).map(b=>+b.value);d.disabled=!0,d.textContent="Sending\u2026";try{const b=await h("/api/admin/charges",{method:"POST",body:JSON.stringify({title:s("[data-c-title]").value,reason:s("[data-c-reason]").value,amount:+s("[data-c-amount]").value,mode:s("[data-c-mode]").value,target:s("[data-c-target]").value,userIds:g})});c(b.message||"Charges issued."),A.charges(e)}catch(b){c(b.message,"err"),d.disabled=!1,d.textContent="Notify user"}},e.querySelectorAll("[data-approve]").forEach(i=>i.onclick=async()=>{try{const d=await h("/api/admin/charges/review",{method:"POST",body:JSON.stringify({id:+i.dataset.approve,action:"approve"})});c(d.message||"Approved."),A.charges(e)}catch(d){c(d.message,"err")}}),e.querySelectorAll("[data-decline]").forEach(i=>i.onclick=async()=>{try{const d=await h("/api/admin/charges/review",{method:"POST",body:JSON.stringify({id:+i.dataset.decline,action:"decline"})});c(d.message||"Declined."),A.charges(e)}catch(d){c(d.message,"err")}})},A.oldversion=async e=>{const{settings:n}=await h("/api/admin/settings"),l=a=>(n.find(o=>o.key===a)||{}).value||"",s=l("old_version_on")==="1";e.innerHTML=`<div class="card p-4">
    <h2 class="display text-[13.5px] font-bold">Old domain version</h2>
    <p class="mt-1 text-[11px] text-muted">When this is on, every visitor except an admin sees only a notice: "this is the Assetpulse old domain version", with a button to your upgraded site. Admins keep full access.</p>
    <div class="mt-3 flex items-center justify-between gap-3 rounded-xl border border-line p-3">
      <div><div class="text-[12.5px] font-semibold">Show the old-version notice</div><div class="text-[10.5px] text-muted">Currently ${s?"ON \u2014 visitors are redirected by notice":"OFF \u2014 the app is visible"}</div></div>
      <button class="switch ${s?"on":""}" data-ov-toggle><span></span></button>
    </div>
    <label class="field-label mt-4">Upgraded website link (the button target)</label>
    <input class="field" data-ov-url placeholder="https://app.assetpulse.workers.dev" value="${t(l("old_version_url"))}" />
    <button class="btn btn-dark mt-3" data-ov-save>Save link</button>
    <p class="mt-2 text-[10.5px] text-muted">Visitors are never redirected automatically \u2014 they click the button.</p>
  </div>`,e.querySelector("[data-ov-toggle]").onclick=async a=>{const o=!a.currentTarget.classList.contains("on");a.currentTarget.classList.toggle("on",o);try{await h("/api/admin/settings",{method:"POST",body:JSON.stringify({key:"old_version_on",value:o?"1":"0"})}),c(o?"Old-version notice is ON.":"Notice off \u2014 app visible.")}catch(i){c(i.message,"err")}},e.querySelector("[data-ov-save]").onclick=async a=>{try{await h("/api/admin/settings",{method:"POST",body:JSON.stringify({key:"old_version_url",value:e.querySelector("[data-ov-url]").value.trim()})}),c("Link saved.")}catch(o){c(o.message,"err")}}},A.overview=async e=>{const n=await h("/api/admin/overview"),l=n.stats,s=(a,o,i="")=>`<div class="card p-4"><div class="label-xs">${a}</div><div class="display mt-1.5 text-[20px] font-bold">${o}</div><div class="mt-0.5 text-[10.5px] text-muted">${i}</div></div>`;e.innerHTML=`
    <div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      ${s("Users",U(l.users,0),`${l.verified} verified \xB7 ${l.new_7d} new (7d)`)}
      ${s("Active plans",U(l.active_investments,0),`${P(l.active_capital)} allocated`)}
      ${s("Deposits (sandbox)",P(l.deposits_usd),`${l.deposits} records`)}
      ${s("Withdrawal requests",U(l.withdrawals,0),"recorded only \u2014 no custody")}
    </div>
    ${(()=>{const a=n.slotAudit||{totals:{},tiers:[]},o=a.totals||{},i=a.tiers||[],d={free:"Free",premium:"Premium",supreme:"Supreme",unlimited:"VIP",vip:"VIP"};return`<div class="card mt-3 p-4">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div><h2 class="display text-[13.5px] font-bold">Reinvestment slot audit \xB7 last 7 days</h2>
          <p class="mt-0.5 text-[10.5px] text-muted">Renewals, auto-reinvests and manual activations, per tier.</p></div>
          <span class="badge-on">${U((Number(o.renew)||0)+(Number(o.auto_reinvest)||0)+(Number(o.plan_activated)||0),0)} events</span>
        </div>
        <div class="mt-3 grid gap-2 sm:grid-cols-3">
          <div class="rounded-lg bg-page p-2.5"><div class="label-xs">Renewals</div><div class="display mt-0.5 text-[16px] font-bold numeric">${U(Number(o.renew)||0,0)}</div></div>
          <div class="rounded-lg bg-page p-2.5"><div class="label-xs">Auto-reinvests</div><div class="display mt-0.5 text-[16px] font-bold numeric">${U(Number(o.auto_reinvest)||0,0)}</div></div>
          <div class="rounded-lg bg-page p-2.5"><div class="label-xs">Manual activations</div><div class="display mt-0.5 text-[16px] font-bold numeric">${U(Number(o.plan_activated)||0,0)}</div></div>
        </div>
        <div class="table-wrap mt-3"><table class="data"><thead><tr><th>Tier</th><th class="text-right">Renewals</th><th class="text-right">Auto-reinvests</th><th class="text-right">Manual activations</th><th class="text-right">Resets</th><th class="text-right">Adjustments</th></tr></thead><tbody>
          ${i.length?i.map(g=>`<tr>
            <td><b>${t(d[g.tier]||g.tier)}</b></td>
            <td class="numeric text-right">${U(Number(g.renew)||0,0)}</td>
            <td class="numeric text-right">${U(Number(g.auto_reinvest)||0,0)}</td>
            <td class="numeric text-right">${U(Number(g.plan_activated)||0,0)}</td>
            <td class="numeric text-right">${U(Number(g.admin_reset)||0,0)}</td>
            <td class="numeric text-right">${U(Number(g.admin_adjust)||0,0)}</td>
          </tr>`).join(""):'<tr><td colspan="6" class="py-3 text-center text-[11.5px] text-muted">No slot activity in the last 7 days.</td></tr>'}
        </tbody></table></div>
      </div>`})()}
    <div class="card mt-3 p-4" data-slot-alert>
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div><h2 class="display text-[13.5px] font-bold">Reinvestment slots exhausted</h2>
        <p class="mt-0.5 text-[10.5px] text-muted">Investors who have used every slot on their tier \u2014 send them a reminder to fund the account and renew.</p></div>
        <span class="badge-warn" data-slot-alert-count>\u2026</span>
      </div>
      <div class="mt-2 divide-y divide-line" data-slot-alert-list><div class="text-[11.5px] text-muted py-2">Loading\u2026</div></div>
    </div>
    <div class="card mt-3 p-4">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <h2 class="display text-[13.5px] font-bold">Email delivery</h2>
        <span class="${n.mailConfigured?"badge-live":"badge-warn"}">${n.mailConfigured?"Brevo key detected":"BREVO secret missing"}</span>
      </div>
      <div class="mt-2 divide-y divide-line">
        ${n.mail.length?n.mail.map(a=>`<div class="flex flex-wrap items-center justify-between gap-2 py-2 text-[11.5px]">
          <span class="text-muted">${I(a.created_at)}</span><span>${t(a.template)}</span>
          <span class="${a.status==="delivered"||a.status==="opened"?"badge-live":a.status==="rejected"?"badge-warn":"badge-on"}">${t(a.status)}</span>
          ${a.error?`<span class="w-full truncate text-[10px] text-red-600">${t(a.error)}</span>`:""}
        </div>`).join(""):'<p class="py-2 text-[12px] text-muted">No emails sent yet.</p>'}
      </div>
      <p class="mt-2 text-[10.5px] text-muted">\u201Caccepted\u201D means Brevo took the call \u2014 press <b>Sync delivery status</b> in the Email tab to reconcile real delivery events. Brevo rejects any sender that is not authenticated in your account.</p>
    </div>`},A.kyc=async e=>{e.innerHTML='<div class="h-40 skeleton"></div>';const{users:n,audit:l}=await h("/api/admin/kyc");e.innerHTML=`<div class="card p-4">
    <div class="flex flex-wrap items-center justify-between gap-2">
      <h2 class="display text-[13.5px] font-bold">KYC review</h2>
      <span class="badge-on">${n.filter(a=>a.kyc_status==="pending").length} pending</span>
    </div>
    <div class="mt-3 space-y-2" data-cases>
      ${n.length?n.map(a=>`<div class="rounded-xl border border-line p-3">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div class="text-[12.5px] font-semibold">${t(a.full_name)} <span class="font-normal text-muted">@${t(a.username||"\u2014")}</span></div>
            <div class="text-[10.5px] text-muted">${t(a.email)} \xB7 ${t(a.country||"\u2014")} \xB7 ${a.docs} document(s)${a.last_upload?` \xB7 last ${I(a.last_upload)}`:""}</div>
          </div>
          <span class="${a.kyc_status==="verified"?"badge-live":a.kyc_status==="rejected"?"badge-warn":"badge-on"}">${t(a.kyc_status)}</span>
        </div>
        <div class="mt-2 flex flex-wrap gap-1" data-docs="${a.id}">
          <button class="btn btn-ghost btn-sm" data-load-docs="${a.id}">Load documents</button>
        </div>
        <div class="mt-2 flex flex-wrap items-center gap-2">
          <input class="field max-w-[320px] text-[11.5px]" placeholder="Review note (shown to the user and stored in the audit trail)" data-note="${a.id}" />
          <button class="btn btn-dark btn-sm" data-approve="${a.id}">Approve</button>
          <button class="btn btn-ghost btn-sm" data-reject="${a.id}">Reject</button>
        </div>
      </div>`).join(""):'<p class="text-[12px] text-muted">No KYC submissions yet.</p>'}
    </div>
    <h3 class="display mt-5 text-[12.5px] font-bold">Audit trail</h3>
    <div class="mt-1 divide-y divide-line">
      ${l.length?l.map(a=>`<div class="flex flex-wrap items-center justify-between gap-2 py-1.5 text-[11px]">
        <span class="text-muted">${I(a.created_at)}</span>
        <span>@${t(a.username||"\u2014")}</span>
        <span class="font-medium">${t(a.action)}</span>
        <span class="text-muted">${t(a.actor_name||"")}</span>
        ${a.note?`<span class="w-full text-[10px] text-muted">${t(a.note)}</span>`:""}
      </div>`).join(""):'<p class="py-2 text-[12px] text-muted">No reviews recorded.</p>'}
    </div>
  </div>`,e.querySelectorAll("[data-load-docs]").forEach(a=>a.onclick=async()=>{const o=a.dataset.loadDocs,i=e.querySelector(`[data-docs="${o}"]`);try{const{documents:d}=await h(`/api/admin/kyc/docs?user=${o}`);i.innerHTML=d.length?d.map(g=>`<a class="btn btn-ghost btn-sm" target="_blank" rel="noopener"
            href="/api/admin/kyc/doc?id=${g.id}">${t(g.kind)} \xB7 ${Math.round(g.size/1024)} KB</a>`).join(""):'<span class="text-[11px] text-muted">No files.</span>'}catch(d){c(d.message,"err")}}),e.querySelectorAll("[data-approve]").forEach(a=>a.onclick=()=>s(a.dataset.approve,"approved")),e.querySelectorAll("[data-reject]").forEach(a=>a.onclick=()=>s(a.dataset.reject,"rejected"));async function s(a,o){const i=e.querySelector(`[data-note="${a}"]`)?.value||"";try{const d=await h("/api/admin/kyc/review",{method:"POST",body:JSON.stringify({userId:+a,action:o,note:i})});c(d.message||"KYC updated."),await A.kyc(e)}catch(d){c(d.message,"err")}}};let $e=null;function et(){try{return $e=$e||new(window.AudioContext||window.webkitAudioContext),$e.state==="suspended"&&$e.resume(),$e}catch{return null}}function tt(){const e=et();if(!e)return;const n=e.currentTime;[0,.18].forEach((l,s)=>{const a=e.createOscillator(),o=e.createGain();a.type="sine",a.frequency.value=s?988:784,o.gain.setValueAtTime(1e-4,n+l),o.gain.exponentialRampToValueAtTime(.16,n+l+.02),o.gain.exponentialRampToValueAtTime(1e-4,n+l+.16),a.connect(o).connect(e.destination),a.start(n+l),a.stop(n+l+.18)})}typeof document<"u"&&document.addEventListener("click",()=>et(),{once:!0});const at=e=>`ap_chat_seen_${e}`,_e=e=>{try{return+localStorage.getItem(at(e))||0}catch{return 0}},st=(e,n)=>{try{localStorage.setItem(at(e),String(n||0))}catch{}};function Pe(e){return(e||[]).reduce((n,l)=>n+Math.max(0,(l.user_msgs||0)-_e(l.id)),0)}function qe(e){const n=document.querySelector('[data-tab="chat"]');if(!n)return;const l=n.querySelector("[data-chat-badge]");l&&l.remove()}let it="open";A.chat=async(e,n=it)=>{it=n,e.innerHTML='<div class="h-40 skeleton"></div>';const{threads:l,counts:s}=await h("/api/admin/chat?status="+encodeURIComponent(n)),a=Number(s&&s.open)||0,o=Number(s&&s.archived)||0,i=Pe(l);qe(i),window.__apChatUnread!=null&&i>window.__apChatUnread&&tt(),window.__apChatUnread=i;const d=await h("/api/admin/chat/worker").catch(()=>({count:0,threads:[]}));e.innerHTML=`<div class="card p-4">
    <div class="flex flex-wrap items-center justify-between gap-2">
      <h2 class="display text-[13.5px] font-bold">Support chat</h2>
      <div class="flex flex-wrap gap-2">
        <input class="field max-w-[190px] text-[11.5px]" placeholder="AP-2026-XXXXXX" data-case-input />
        <button class="btn btn-ghost btn-sm" data-reopen>Reopen by case ID</button>
        <button class="btn btn-dark btn-sm" data-resolve-selected disabled>Resolve Selected (0)</button>
        <button class="btn btn-ghost btn-sm" data-resolve-all ${l.some(m=>m.status==="open")?"":"disabled"}>Resolve All Active</button>
      </div>
    </div>
    <div class="mt-2 flex gap-1.5" data-chat-tabs>
      <button class="btn ${n==="open"?"btn-dark":"btn-ghost"} btn-sm" data-chat-view="open">Active (${a})</button>
      <button class="btn ${n==="resolved"?"btn-dark":"btn-ghost"} btn-sm" data-chat-view="resolved">Archive (${o})</button>
    </div>
    <div class="mt-3" data-worker-slot></div>
    <div class="mt-3 space-y-2">
      ${l.length?l.map(m=>`<div class="rounded-xl border border-line p-3" data-case="${m.id}">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div class="flex min-w-0 items-start gap-2">
            <input type="checkbox" class="mt-1 h-4 w-4 flex-none accent-[#1b2330]" data-pick="${m.id}"
                   aria-label="Select case ${t(m.case_id)}" ${m.status==="open"?"":"disabled"} />
            <div class="min-w-0">
            <div class="text-[12.5px] font-semibold">${t(m.case_name)}</div>
            <div class="text-[10.5px] text-muted">${t(m.case_id)} \xB7 @${t(m.username||"\u2014")} \xB7 ${t(m.email)} \xB7 ${m.messages} msg \xB7 updated ${I(m.updated_at)}</div>
            </div>
          </div>
          <div class="flex items-center gap-2">
            ${(m.user_msgs||0)-_e(m.id)>0?`<span class="badge-live" style="background:#ef4444;color:#fff">${Math.min(99,(m.user_msgs||0)-_e(m.id))} new</span>`:""}
            <span class="${m.status==="open"?"badge-live":"badge-warn"}">${t(m.status)}</span>
            <button class="btn btn-ghost btn-sm" data-open="${m.id}">Open</button>
            ${m.status!=="open"?`<button class="btn btn-ghost btn-sm" data-reopen-one="${m.id}">Reopen</button>`:""}
          </div>
        </div>
        <div class="mt-1 truncate text-[10.5px] text-muted">${t((m.last_message||"").slice(0,90))}</div>
        <div class="mt-2 hidden" data-thread="${m.id}"></div>
      </div>`).join(""):`<p class="text-[12px] text-muted">${n==="open"?"No active chats \u2014 everything is archived.":"No archived chats yet."}</p>`}
    </div>
  </div>`,e.querySelectorAll("[data-chat-view]").forEach(m=>m.onclick=()=>A.chat(e,m.dataset.chatView)),e.querySelectorAll("[data-reopen-one]").forEach(m=>m.onclick=async()=>{try{const S=l.find(_=>String(_.id)===String(m.dataset.reopenOne)),q=await h("/api/admin/chat/resolve",{method:"POST",body:JSON.stringify({caseId:S.case_id,resolved:!1})});c(q.message||"Reopened."),await A.chat(e,"open")}catch(S){c(S.message,"err")}}),e.querySelectorAll("[data-open]").forEach(m=>m.onclick=async()=>{const S=m.dataset.open;try{sessionStorage.setItem("ap_admin_case",S)}catch{}const q=(l||[]).find(N=>String(N.id)===String(S));q&&(st(S,q.user_msgs||0),qe(Pe(l)));const _=e.querySelector(`[data-thread="${S}"]`);if(!_.classList.contains("hidden")){_.classList.add("hidden");return}try{const{thread:N,messages:se}=await h(`/api/admin/chat/thread?id=${S}`);_.classList.remove("hidden"),_.innerHTML=`
        <div class="mt-2 max-h-[300px] space-y-2 overflow-y-auto rounded-lg bg-page p-2" data-admin-msgs>
          ${se.map(R=>`<div class="text-[11.5px] ${R.role==="admin"?"text-right":""}">
            <div class="inline-block max-w-[85%] rounded-xl px-2.5 py-1.5 ${R.role==="admin"?"bg-[#1b2330] text-white":R.role==="support"?"bg-[#eef4ff]":"bg-white border border-line"}">
              <div class="text-[9px] opacity-60">${R.role} \xB7 ${I(R.created_at)}</div>${t(R.body)}</div>
          </div>`).join("")||'<p class="text-[11px] text-muted">No messages.</p>'}
        </div>
        <div class="mt-1 flex items-center gap-1 text-[10.5px] text-blue" data-admin-typing hidden>
          <span>Investor is typing</span>
          <span class="ap-adots"><i></i><i></i><i></i></span>
        </div>
        <div class="mt-2 flex flex-wrap items-center gap-2">
          <input class="field max-w-[300px] text-[11.5px]" placeholder="Reply as Assetpulse support" data-reply="${N.id}" ${N.status!=="open"?"disabled":""} />
          <input type="file" accept="image/*" data-reply-file="${N.id}" hidden />
          <button class="btn btn-ghost btn-sm" data-reply-attach="${N.id}" title="Send a screenshot">\u{1F4CE}</button>
          <button class="btn btn-dark btn-sm" data-send="${N.id}" ${N.status!=="open"?"disabled":""}>Send</button>
          <button class="btn btn-ghost btn-sm" data-resolve="${N.id}" ${N.status!=="open"?"disabled":""}>Resolve case</button>
          <button class="btn btn-ghost btn-sm" data-cert-send="${N.id}">Send company certificate</button>
          <span class="text-[10px] text-muted">${t(N.status==="open"?"Open":"Resolved by "+(N.resolved_by||"admin"))}</span>
        </div>`;const f=async(R,C)=>{const j=_.querySelector(`[data-reply="${S}"]`),F=_.querySelector(`[data-send="${S}"]`);if(!(!R&&!C)){F.disabled=!0;try{let D=null;C&&(D={data:await new Promise((ue,X)=>{const ae=new FileReader;ae.onload=()=>{const H=new Image;H.onload=()=>{const J=Math.min(1,1200/(H.width||1200)),O=document.createElement("canvas");O.width=Math.round(H.width*J),O.height=Math.round(H.height*J),O.getContext("2d").drawImage(H,0,0,O.width,O.height),ue(O.toDataURL("image/jpeg",.72))},H.onerror=X,H.src=ae.result},ae.onerror=X,ae.readAsDataURL(C)}),mime:"image/jpeg",name:C.name||"screenshot.jpg"});const G=await h("/api/admin/chat/reply",{method:"POST",body:JSON.stringify({threadId:+S,body:R,attachment:D})});j&&(j.value="");try{sessionStorage.removeItem(`ap_admin_draft_${S}`)}catch{}const re=_.querySelector("[data-admin-msgs]");if(re&&G&&G.sent){const Z=document.createElement("div");for(Z.innerHTML=window.APSupport&&window.APSupport.row?window.APSupport.row(G.sent,!0):`<div class="text-[11.5px] text-right"><div class="inline-block max-w-[85%] rounded-xl px-2.5 py-1.5 bg-[#1b2330] text-white">${t(G.sent.body)}</div></div>`;Z.firstChild;)re.appendChild(Z.firstChild);re.scrollTop=re.scrollHeight}c("Reply sent.")}catch(D){c(D.message,"err")}finally{F.disabled=!1}}};_.querySelector(`[data-send="${S}"]`).onclick=()=>{const R=_.querySelector(`[data-reply="${S}"]`);f(R?R.value.trim():"",null)};const y=_.querySelector(`[data-reply-file="${S}"]`),T=_.querySelector(`[data-reply-attach="${S}"]`);T&&y&&(T.onclick=()=>y.click(),y.onchange=()=>{const R=y.files&&y.files[0];y.value="",R&&f("",R)});const E=_.querySelector("[data-admin-msgs]"),L=_.querySelector("[data-admin-typing]"),M=_.querySelector(`[data-reply="${S}"]`),te=`ap_admin_draft_${S}`;try{const R=sessionStorage.getItem(te);R&&M&&(M.value=R)}catch{}const me=(R,C,j)=>{const F=window.APSupport&&typeof window.APSupport.row=="function";E.innerHTML=(C||[]).map(D=>F&&(D.kind==="guide"||D.kind==="image"||D.meta&&String(D.meta).indexOf("attachmentId")>-1)?window.APSupport.row(D,D.role==="admin"):`<div class="text-[11.5px] ${D.role==="admin"?"text-right":""}">
            <div class="inline-block max-w-[85%] rounded-xl px-2.5 py-1.5 ${D.role==="admin"?"bg-[#1b2330] text-white":D.role==="support"?"bg-[#eef4ff]":"bg-white border border-line"}">
              <div class="text-[9px] opacity-60">${D.role} \xB7 ${I(D.created_at)}</div>${t(D.body)}</div>
          </div>`).join("")||'<p class="text-[11px] text-muted">No messages.</p>',E.scrollTop=E.scrollHeight,L&&(L.hidden=!j)};me(N,se,!1);let fe=null,oe=0;M&&N.status==="open"&&(M.oninput=()=>{try{sessionStorage.setItem(te,M.value)}catch{}const R=Date.now();R-oe>1500&&(oe=R,h("/api/admin/chat/typing",{method:"POST",body:JSON.stringify({threadId:+S,typing:!0})}).catch(()=>{})),clearTimeout(fe),fe=setTimeout(()=>h("/api/admin/chat/typing",{method:"POST",body:JSON.stringify({threadId:+S,typing:!1})}).catch(()=>{}),3500)}),clearInterval(window.__apAdminChatTimer),window.__apAdminChatTimer=setInterval(async()=>{if(!document.body.contains(E)){clearInterval(window.__apAdminChatTimer);return}if(!document.hidden)try{const R=await h(`/api/admin/chat/thread?id=${S}`),C=(R.messages||[]).map(j=>j.id).join(",")+"|"+(R.userTyping?1:0);if(C===window.__apAdminSig)return;window.__apAdminSig=C,me(R.thread,R.messages,R.userTyping)}catch{}},3e3),_.querySelector(`[data-cert-send="${S}"]`).onclick=async()=>{try{const R=await h("/api/admin/chat/certificate",{method:"POST",body:JSON.stringify({threadId:+S})});c(R.message||"Certificate sent."),await A.chat(e)}catch(R){c(R.message,"err")}},_.querySelector(`[data-resolve="${S}"]`).onclick=async()=>{try{const R=(l||[]).find(j=>String(j.id)===String(S));R&&st(S,R.user_msgs||0);const C=await h("/api/admin/chat/resolve",{method:"POST",body:JSON.stringify({threadId:+S})});c(C.message||"Resolved."),await A.chat(e)}catch(R){c(R.message,"err")}}}catch(N){c(N.message,"err")}});const g=()=>Array.from(e.querySelectorAll("[data-pick]")),b=()=>g().filter(m=>m.checked).map(m=>+m.dataset.pick),x=()=>{const m=b().length,S=e.querySelector("[data-resolve-selected]");S&&(S.textContent=`Resolve Selected (${m})`,S.disabled=m===0)};g().forEach(m=>m.addEventListener("change",x));const w=async(m,S)=>{const q=e.querySelector("[data-resolve-selected]");q&&(q.disabled=!0);let _=0;for(const N of m)try{await h("/api/admin/chat/resolve",{method:"POST",body:JSON.stringify({threadId:N})}),_+=1}catch{}c(`${_} of ${m.length} ${S} resolved.`),await A.chat(e)},u=e.querySelector("[data-resolve-selected]");u&&(u.onclick=async()=>{const m=b();m.length&&window.confirm(`Resolve ${m.length} chat${m.length===1?"":"s"}?`)&&await w(m,m.length===1?"chat":"chats")});const r=e.querySelector("[data-resolve-all]");r&&(r.onclick=async()=>{const m=l.filter(q=>q.status==="open").map(q=>+q.id);if(!m.length)return c("There are no active chats.","err");const S=window.prompt(`Type RESOLVE to confirm \u2014 this will resolve ALL ${m.length} active chat${m.length===1?"":"s"}.`);if(String(S||"").trim().toUpperCase()!=="RESOLVE")return c("Nothing was resolved.","err");await w(m,"active chats")}),e.querySelector("[data-reopen]").onclick=async()=>{const m=e.querySelector("[data-case-input]").value.trim();if(!m)return c("Paste a case ID first.","err");try{const S=await h("/api/admin/chat/reopen",{method:"POST",body:JSON.stringify({caseId:m})});if(c(S.message||"Reopened."),S.threadId)try{sessionStorage.setItem("ap_admin_case",String(S.threadId))}catch{}await A.chat(e)}catch(S){c(S.message,"err")}};const p=e.querySelector("[data-worker-slot]");p&&(p.innerHTML=d.count?`<div class="rounded-xl border p-3" style="border-color:#c7dbff;background:#f2f7ff">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div class="text-[11.5px] font-semibold text-[#1a6def]">The support worker is handling ${d.count} conversation${d.count===1?"":"s"}</div>
            <span class="text-[10px] text-muted">Take over any one \u2014 the worker keeps the rest</span>
          </div>
          <div class="mt-2 space-y-1.5">
            ${d.threads.map(m=>`<div class="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-white px-2.5 py-1.5">
              <div class="min-w-0">
                <div class="text-[11.5px] font-semibold">${t(m.full_name||m.email)} <span class="text-[10px] text-muted">\xB7 ${t(m.case_id)}</span></div>
                <div class="truncate text-[10px] text-muted">${t((m.last_message||"").slice(0,70))}</div>
              </div>
              <div class="flex items-center gap-1.5">
                <button class="btn btn-ghost btn-sm" data-worker-continue="${m.id}">Let the worker continue</button>
                <button class="btn btn-dark btn-sm" data-takeover="${m.id}">Take over &amp; open</button>
              </div>
            </div>`).join("")}
          </div>
        </div>`:"",p.querySelectorAll("[data-worker-continue]").forEach(m=>m.onclick=()=>{const S=m.closest("div.rounded-lg")||m.parentElement;S&&S.remove(),p.querySelectorAll("[data-takeover]").length||(p.innerHTML='<div class="rounded-xl border border-line p-3 text-[11px] text-muted">The worker is handling every open conversation. You will be notified when a new one starts.</div>')}),p.querySelectorAll("[data-takeover]").forEach(m=>m.onclick=async()=>{m.disabled=!0;try{const S=await h("/api/admin/chat/takeover",{method:"POST",body:JSON.stringify({threadId:+m.dataset.takeover})});c(S.message||"You have this chat now.");try{sessionStorage.setItem("ap_admin_case",String(S.threadId))}catch{}await A.chat(e);const q=e.querySelector(`[data-open="${S.threadId}"]`);q&&q.click()}catch(S){c(S.message,"err"),m.disabled=!1}}));};const ke=e=>{if(e==null||e==="")return"never";const n=Math.max(0,Math.round(Number(e)||0));return n<60?`${n}s ago`:n<3600?`${Math.round(n/60)}m ago`:n<86400?`${(n/3600).toFixed(1)}h ago`:`${Math.round(n/86400)}d ago`},nt=(e,n)=>e==null?"badge-warn":Number(e)<=n?"badge-live":"risk-pill high";A.engine=async e=>{const n=async()=>{const l=await h("/api/admin/engine-health"),s=l.settlement||null,a=s&&String(s.status)==="closed",o=s?String(s.day||""):"",i=/^\d{4}-\d{2}-\d{2}$/.test(o)?`${o.slice(8,10)}-${o.slice(5,7)}-${o.slice(0,4)}`:o||"\u2014",d=l.price||{},g=l.desk||{},b=l.pool||{},x=Number(l.cap||0),w=!(x>0),u=Number(b.rate||0),r=w?100:Math.min(100,u/x*100),p=Object.values(l.jobs||{}),k=g.last_cycle||null;e.innerHTML=`<div class="grid gap-3 sm:grid-cols-2">
      <div class="card p-4 sm:col-span-2">
        <div class="flex flex-wrap items-start justify-between gap-2">
          <div>
            <div class="label-xs text-blue">Settlement \xB7 closes 23:00 UTC</div>
            <h3 class="display mt-1 text-[14px] font-bold">Today's cycle \xB7 ${t(i)}</h3>
          </div>
          <span class="${a?"badge-live":"risk-pill high"}">${s?a?"closed":"open":"unknown"}</span>
        </div>
        <div class="mt-2 text-[12px] text-muted">${s?a?`Settlement run closed${s.closed_at?` at ${t(String(s.closed_at).slice(11,16))} UTC`:""} \xB7 net P&amp;L ${P(s.net_pnl||0)} \xB7 investor pool ${P(s.investor_pool||0)}`:`The desk is still trading today. The run closes at <b class="text-ink">23:00 UTC</b>, then the investor pool is posted and the next day's cycle starts.`:"Settlement status is unavailable right now."}</div>
        <div class="mt-1 text-[11px] text-muted">${t(s?.label||"")}</div>
      </div>

      <div class="card p-4">
        <div class="flex items-start justify-between gap-2">
          <div><div class="label-xs text-blue">Cron \xB7 every 5 minutes</div><h3 class="display mt-1 text-[14px] font-bold">Last price tick</h3></div>
          <span class="${nt(d.heartbeat?.age_seconds,900)}">${d.heartbeat?.age_seconds===void 0?"never":ke(d.heartbeat.age_seconds)}</span>
        </div>
        <div class="mt-2 text-[12px] text-muted">${U(d.symbols,0)} symbols priced \xB7 last price write ${d.last_at?t(d.last_at)+" UTC":"\u2014"}</div>
        <div class="mt-2 text-[11px] ${d.stale?"text-[#b26a00]":"text-muted"}">${d.stale?"Prices are older than 15 minutes \u2014 the tick is not keeping up.":"Price cache is fresh."}</div>
        <div class="mt-2 text-[10.5px] text-muted">heartbeat: ok=${d.heartbeat?.ok??"\u2014"} \xB7 runs=${d.heartbeat?.runs??0}</div>
      </div>

      <div class="card p-4">
        <div class="flex items-start justify-between gap-2">
          <div><div class="label-xs text-blue">Cron \xB7 hourly</div><h3 class="display mt-1 text-[14px] font-bold">Last desk cycle</h3></div>
          <span class="${nt(g.heartbeat?.age_seconds,3900)}">${g.heartbeat?.age_seconds===void 0?"never":ke(g.heartbeat.age_seconds)}</span>
        </div>
        <div class="mt-2 text-[12px] text-muted">last closed day <b>${t(k?.cycle_date||"\u2014")}</b> \xB7 net ${k?P(k.net_pnl):"\u2014"} \xB7 pool ${k?P(k.investor_pool_amt):"\u2014"}</div>
        <div class="mt-1 text-[11px] text-muted">${k?`closed ${ke(k.age_seconds)} \xB7 status ${t(k.status)} \xB7 mirrored ${k.mirrored?"yes":"no"}`:"The desk has not closed a day yet."}</div>
        <div class="mt-2 text-[10.5px] text-muted">heartbeat: ok=${g.heartbeat?.ok??"\u2014"} \xB7 runs=${g.heartbeat?.runs??0}</div>
      </div>

      <div class="card p-4">
        <div class="flex items-start justify-between gap-2">
          <div><div class="label-xs text-blue">Payout bridge</div><h3 class="display mt-1 text-[14px] font-bold">Unmirrored settlement runs</h3></div>
          <span class="${Number(g.unmirrored||0)===0?"badge-live":"risk-pill high"}">${Number(g.unmirrored||0)}</span>
        </div>
        <p class="mt-2 text-[11px] text-muted">Closed desk days that have not reached the investor pool yet. The hourly cron mirrors one per run.</p>
        <div class="mt-2 space-y-1">
          ${(g.pending||[]).length?g.pending.map(m=>`<div class="flex items-center justify-between rounded-lg bg-page px-2.5 py-1.5 text-[11.5px]"><span>${t(m.cycle_date)}</span><span class="numeric text-muted">${P(m.investor_pool_amt)}</span></div>`).join(""):'<div class="text-[11.5px] text-muted">Nothing pending \u2014 every closed day is in the pool.</div>'}
        </div>
        <button class="btn btn-ghost btn-sm mt-3" data-mirror ${Number(g.unmirrored||0)?"":"disabled"}>Mirror next day now</button>
      </div>

      <div class="card p-4">
        <div class="flex items-start justify-between gap-2">
          <div><div class="label-xs text-blue">Cron \xB7 daily</div><h3 class="display mt-1 text-[14px] font-bold">Latest pool day vs cap</h3></div>
          <span class="${w?"badge-live":u>=x-1e-9?"badge-warn":"badge-live"}">${w?"uncapped \xB7 paid in full":b.at_cap?"at cap":"inside cap"}</span>
        </div>
        <div class="mt-2 flex items-end justify-between">
          <div><div class="display text-[24px] font-bold numeric">${Ce(u*100,3)}</div><div class="text-[10.5px] text-muted">effective rate paid</div></div>
          <div class="text-right"><div class="display text-[16px] font-bold numeric text-muted">70 / 20 / 10</div><div class="text-[10.5px] text-muted">investors / reserve / ops</div></div>
        </div>
        <div class="mt-2 h-2 w-full overflow-hidden rounded-full bg-line"><div class="h-2 rounded-full" style="width:${r}%;background:${r>99?"#f0b429":"#10b981"}"></div></div>
        <div class="mt-2 text-[11px] text-muted">${w?"No daily cap \u2014 the full investor pool is distributed.":`${b.headroom_pct}% headroom`} \xB7 raw ${Ce(Number(b.raw_rate||0)*100,2)} \xB7 day ${t(b.day||"\u2014")}</div>
        <div class="mt-2 grid grid-cols-2 gap-2 text-[11px]">
          <div class="rounded-lg bg-page px-2.5 py-1.5">paid <b class="numeric">${P(b.paid)}</b></div>
          <div class="rounded-lg bg-page px-2.5 py-1.5">carried <b class="numeric">${P(b.remainder)}</b></div>
          <div class="rounded-lg bg-page px-2.5 py-1.5">pool <b class="numeric">${P(b.pool)}</b></div>
          <div class="rounded-lg bg-page px-2.5 py-1.5">capital <b class="numeric">${P(b.active_capital)}</b></div>
        </div>
        <div class="mt-2 text-[10.5px] text-muted">${b.distributed?"distributed":"not distributed yet"} \xB7 ${Number(b.active_plans||0)} active plans \xB7 source ${t(b.source||"\u2014")}</div>
      </div>
    </div>

    <div class="card mt-3 p-4">
      <div class="flex items-center justify-between"><h3 class="display text-[13.5px] font-bold">Job heartbeats</h3><span class="badge-on">${p.length} jobs</span></div>
      <div class="table-wrap mt-2"><table class="data"><thead><tr><th>Job</th><th>Last run (UTC)</th><th>Age</th><th>Runs</th><th>Status</th><th>Detail</th></tr></thead><tbody>
        ${p.map(m=>`<tr>
          <td class="font-medium">${t(m.job)}</td>
          <td class="text-muted">${t(m.last_run_at||"\u2014")}</td>
          <td class="text-muted">${ke(m.age_seconds)}</td>
          <td class="numeric">${Number(m.runs||0)}</td>
          <td><span class="${Number(m.ok)?"badge-live":"risk-pill high"}">${Number(m.ok)?"ok":"failed"}</span></td>
          <td class="max-w-[360px] truncate text-[10.5px] text-muted" title="${t(m.detail||"")}">${t(m.detail||"\u2014")}</td>
        </tr>`).join("")||'<tr><td colspan="6" class="py-3 text-center text-[12px] text-muted">No heartbeat yet \u2014 the Worker writes one per cron run.</td></tr>'}
      </tbody></table></div>
      <p class="mt-2 text-[10.5px] text-muted">Triggers: <b>*/5 * * * *</b> price tick \xB7 <b>0 * * * *</b> news + desk cycle + mirror \xB7 <b>10 0 * * *</b> pool distribution + maturity. Payouts use the pie split in Settings \u2192 <code>pool_investor_pct</code> / <code>pool_reserve_pct</code> / <code>pool_ops_pct</code> (default 70/20/10); <code>pool_max_daily_rate</code> stays 0 (off) unless a day must be smoothed.</p>
    </div>

    <div class="card mt-3 p-4">
      <div class="flex items-start justify-between gap-2">
        <div>
          <div class="label-xs text-blue">Quick action</div>
          <h3 class="display mt-1 text-[13.5px] font-bold">Verify &amp; welcome</h3>
        </div>
        <span class="${Number(l.unverified_total||0)?"badge-warn":"badge-live"}">${U(l.unverified_total||0,0)} unverified</span>
      </div>
      <p class="mt-1.5 text-[11px] text-muted">Newly created accounts that have not confirmed their address. Verifying here activates the account immediately \u2014 tick the welcome box to send the Brevo welcome email in the same click.</p>
      <label class="mt-2 flex items-center gap-2 text-[11.5px] cursor-pointer"><input type="checkbox" data-vw-welcome checked style="accent-color:#1a6def" /> Send the welcome email with each verification</label>
      <div class="table-wrap mt-2"><table class="data"><thead><tr><th>Account</th><th>Tier</th><th>Created</th><th>Action</th></tr></thead><tbody>
        ${(l.unverified||[]).map(m=>`<tr data-vw-row="${m.id}">
          <td><b>${t(m.full_name||m.username||"\u2014")}</b><div class="text-[10px] text-muted">${t(m.email||"")}</div></td>
          <td class="capitalize text-muted">${t(m.tier||"free")}</td>
          <td class="text-muted">${ke(m.age_seconds)}</td>
          <td><button class="btn btn-dark btn-sm" data-vw="${m.id}">Verify &amp; welcome</button></td>
        </tr>`).join("")||'<tr><td colspan="4" class="py-3 text-center text-[12px] text-muted">Every account is verified \u2014 nothing waiting.</td></tr>'}
      </tbody></table></div>
      ${Number(l.unverified_total||0)>(l.unverified||[]).length?`<p class="mt-2 text-[10.5px] text-muted">Showing the ${(l.unverified||[]).length} newest of ${U(l.unverified_total,0)}. Open Users to search the rest.</p>`:""}
    </div>`,e.querySelectorAll("[data-vw]").forEach(m=>m.onclick=async()=>{const S=e.querySelector("[data-vw-welcome]"),q=!!(S&&S.checked);m.disabled=!0,m.textContent="Verifying\u2026";try{const _=await h("/api/admin/user/verify",{method:"POST",body:JSON.stringify({id:+m.dataset.vw,verified:!0,sendWelcome:q})}),N=_.email?_.email.sent?" \xB7 welcome email sent":q?" \xB7 welcome email failed":"":"";c(`Account verified${N}`),await n()}catch(_){c(_.message,"err"),m.disabled=!1,m.textContent="Verify & welcome"}});const $=e.querySelector("[data-mirror]");$&&($.onclick=async()=>{$.disabled=!0,$.textContent="Mirroring\u2026";try{const m=await h("/api/admin/portal/mirror",{method:"POST",body:"{}"});c(`Mirrored ${m.ingest?.day||""} \xB7 pool ${P(m.ingest?.investor_pool)} paid ${P(m.distribution?.paid)}`),await n()}catch(m){c(m.message,"err"),$.disabled=!1,$.textContent="Mirror next day now"}})};e.innerHTML='<div class="h-40 skeleton"></div>',await n()},h("/api/admin/slot-exhausted").then(e=>{const n=v("[data-slot-alert-list]"),l=v("[data-slot-alert-count]");l&&(l.textContent=`${e.count} investor${e.count===1?"":"s"}`),n&&(n.innerHTML=(e.users||[]).length?e.users.map(s=>`<div class="flex flex-wrap items-center justify-between gap-2 py-2">
          <div class="flex items-center gap-2 min-w-0">${Oe({full_name:s.name,avatar:s.avatar},28)}
            <div class="min-w-0"><b class="text-[11.5px]">${t(s.name)}</b>
            <div class="text-[10px] text-muted">${t(s.tier)} \xB7 ${s.slots_used}/${s.slots_total} slots used</div></div></div>
          <button class="btn btn-ghost btn-sm" data-remind="${s.id}">Send reminder</button>
        </div>`).join(""):'<div class="py-2 text-[11.5px] text-muted">Nobody has exhausted their slots right now.</div>',n.querySelectorAll("[data-remind]").forEach(s=>s.onclick=async()=>{s.disabled=!0;try{const a=await h("/api/admin/reminders/send",{method:"POST",body:JSON.stringify({segment:"slots_exhausted",userIds:[+s.dataset.remind]})});c(a.message||"Reminder sent.")}catch(a){c(a.message,"err")}s.disabled=!1}))}).catch(()=>{const e=v("[data-slot-alert-list]");e&&(e.innerHTML='<div class="py-2 text-[11.5px] text-muted">Slot alerts are unavailable right now.</div>')}),A.users=async e=>{e.innerHTML=`<div class="card p-4">
    <h2 class="display text-[13.5px] font-bold">Add a user</h2>
    <p class="mt-1 text-[11px] text-muted">Open an account on the user's behalf. If you mark it verified, the user is signed in and ready \u2014 they never receive or need a verification link. Choose whether a welcome email goes out.</p>
    <div class="mt-3 grid gap-3 sm:grid-cols-2">
      <div><label class="field-label">Full name</label><input class="field" data-n-name maxlength="120" placeholder="Ada Obi" /></div>
      <div><label class="field-label">Email</label><input class="field" data-n-email type="email" maxlength="160" placeholder="ada@example.com" /></div>
      <div><label class="field-label">Username (optional)</label><input class="field" data-n-username maxlength="40" placeholder="auto from the email" /></div>
      <div><label class="field-label">Password (optional)</label><input class="field" data-n-password maxlength="120" placeholder="Blank = generate a temporary one" /></div>
      <div><label class="field-label">Country (optional)</label><input class="field" data-n-country maxlength="60" /></div>
      <div><label class="field-label">Phone (optional)</label><input class="field" data-n-phone maxlength="32" /></div>
      <div><label class="field-label">Tier</label><select class="field" data-n-tier>${["free","premium","supreme","unlimited"].map(a=>`<option value="${a}">${Ke[a]?.label||a}</option>`).join("")}</select></div>
      <div class="flex flex-col justify-end gap-2 pb-1">
        <label class="flex items-center gap-2 text-[12px] cursor-pointer"><input type="checkbox" data-n-verified checked style="accent-color:#10b981" /> Mark account as verified (no verification step for the user)</label>
        <label class="flex items-center gap-2 text-[12px] cursor-pointer"><input type="checkbox" data-n-welcome checked style="accent-color:#1a6def" /> Send the welcome email to this address</label>
      </div>
    </div>
    <div class="mt-3 flex flex-wrap items-center gap-2">
      <button class="btn btn-dark" data-n-create>Create account</button>
      <span class="text-[10.5px] text-muted">Emails need the BREVO secret on the Worker \u2014 the result tells you if the send failed.</span>
    </div>
    <div class="mt-3 hidden" data-n-result></div>
  </div>

  <div class="card mt-3 p-4">
    <div class="flex flex-wrap items-center justify-between gap-2">
      <h2 class="display text-[13.5px] font-bold">Users</h2>
      <input class="field max-w-[260px]" placeholder="Search email, username or name" data-q />
    </div>
    <div class="table-wrap mt-3"><table class="data"><thead><tr><th>User</th><th>Country</th><th>Tier</th><th>Capital</th><th>WAB</th><th>Deposited</th><th>Status</th><th>Actions</th></tr></thead><tbody data-rows></tbody></table></div>
    <div class="mt-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted" data-users-pager></div>
  </div>`;let n=1;const l=async(a="",o=1)=>{n=Math.max(1,Number(o)||1);const i=new URLSearchParams;a&&i.set("q",a),i.set("page",String(n)),i.set("limit","50");let d;try{d=await h(`/api/admin/users?${i.toString()}`)}catch(u){v("[data-rows]").innerHTML=`<tr><td colspan="8" class="py-4 text-center text-[12px] text-red-600">${t(u.message||"Could not load users.")} <button class="btn btn-ghost btn-sm" data-users-retry>Retry</button></td></tr>`;const r=v("[data-users-retry]");r&&(r.onclick=()=>l(a,n));const p=v("[data-users-pager]");p&&(p.innerHTML="");return}const g=d.users||[],b=Number(d.total)||g.length,x=Math.max(1,Number(d.pages)||Math.ceil(b/50)||1);if(n>x&&b>0)return l(a,x);v("[data-rows]").innerHTML=g.map(u=>`<tr>
      <td><div class="flex items-center gap-2">${Oe(u,30)}
        <div><div class="font-medium">${t(u.full_name)} ${Se(u.email_verified,u.tier)}</div><div class="text-[10.5px] text-muted">@${t(u.username||"\u2014")} \xB7 ${t(u.email)}</div></div></div></td>
      <td class="text-muted">${t(u.country||"\u2014")}</td>
      <td>${t(u.tier)}${u.role==="admin"?' <span class="badge-on">admin</span>':""}</td>
      <td class="numeric">${P(u.capital)}</td>
      <td class="numeric">${P(u.wab)}</td>
      <td class="numeric">${P(u.deposited)}</td>
      <td><span class="${u.email_verified?"badge-live":"badge-warn"}">${u.email_verified?"verified":"unverified"}</span> <span class="text-[10px] text-muted">${t(u.status)}</span></td>
      <td>
        <div class="flex flex-wrap gap-1">
          <select class="mini-select" data-set-tier="${u.id}">${["free","premium","supreme","unlimited"].map(r=>`<option value="${r}" ${r===u.tier?"selected":""}>${Ke[r]?.label||r}</option>`).join("")}</select>
          <select class="mini-select" data-set-status="${u.id}">${["active","frozen","disabled","blocked"].map(r=>`<option ${r===u.status?"selected":""}>${r}</option>`).join("")}</select>
          <button class="btn btn-ghost btn-sm" data-toggle-admin="${u.id}" data-role="${u.role}">${u.role==="admin"?"Revoke admin":"Make admin"}</button>
          <button class="btn btn-blue btn-sm" data-login-as="${u.id}" data-email="${t(u.email)}">Login as user</button>
          <button class="btn btn-ghost btn-sm" data-balance="${u.id}">Balance</button>
          <button class="btn btn-dark btn-sm" data-manage="${u.id}" data-manage-name="${t(u.full_name||u.email||"")}" title="Edit or delete this user's deposits, withdrawals, credits, debits, bonus, transactions and account history">Manage account</button>
          <button class="btn btn-ghost btn-sm" data-slots="${u.id}" data-slots-now="${u.reinvest_slots??2}" data-slots-used="${u.reinvest_used??0}" title="Reinvestment slots: used/total">Slots ${u.reinvest_used??0}/${u.reinvest_slots??2}</button>
          <button class="btn btn-ghost btn-sm" data-slot-log="${u.id}" data-slot-name="${t(u.full_name||u.email||"")}" title="Last 10 reinvestment slot events for this investor">Slot log</button>
          <button class="${u.email_verified?"btn btn-ghost btn-sm":"btn btn-green btn-sm"}" data-verify="${u.id}" data-verified="${u.email_verified?1:0}" title="Mark this account verified / unverified">${u.email_verified?"Unverify":"Verify account"}</button>
          <button class="btn btn-ghost btn-sm" data-wfreeze="${u.id}" data-wf="${u.withdraw_frozen?1:0}" title="Freeze or unfreeze withdrawals on this account">${u.withdraw_frozen?"Unfreeze withdrawals":"Freeze withdrawals"}</button>
          <button class="btn btn-ghost btn-sm" data-setpw="${u.id}" data-email="${t(u.email)}" title="Set a new password for this account">Set password</button>
          <button class="btn btn-ghost btn-sm" data-terms="${u.id}" data-name="${t(u.full_name||u.email||"")}" title="Send a \u2611\uFE0F terms checkbox to this user (chat, account, email, Telegram)">\u2611\uFE0F Terms</button>
          <button class="btn btn-ghost btn-sm" style="color:#b91c1c" data-deluser="${u.id}" data-email="${t(u.email)}" title="Delete this account">Delete</button>
        </div>
      </td>
    </tr>`).join("")||'<tr><td colspan="8" class="py-4 text-center text-[12px] text-muted">No users.</td></tr>';const w=v("[data-users-pager]");if(w){const u=b?(n-1)*50+1:0,r=Math.min(b,n*50);w.innerHTML=`<span>Showing ${u}\u2013${r} of ${b} user${b===1?"":"s"} \xB7 page ${n} of ${x}</span>
        <span class="flex gap-1.5">
          <button class="btn btn-ghost btn-sm" type="button" data-users-prev ${n<=1?"disabled":""}>\u2190 Prev</button>
          <button class="btn btn-ghost btn-sm" type="button" data-users-next ${n>=x?"disabled":""}>Next \u2192</button>
        </span>`;const p=w.querySelector("[data-users-prev]"),k=w.querySelector("[data-users-next]");p&&(p.onclick=()=>l(a,n-1)),k&&(k.onclick=()=>l(a,n+1))}e.querySelectorAll("[data-set-tier]").forEach(u=>u.onchange=async()=>{await h("/api/admin/user",{method:"POST",body:JSON.stringify({id:+u.dataset.setTier,tier:u.value})}),c("Tier updated.")}),e.querySelectorAll("[data-set-status]").forEach(u=>u.onchange=async()=>{await h("/api/admin/user",{method:"POST",body:JSON.stringify({id:+u.dataset.setStatus,status:u.value})}),c("Status updated.")}),e.querySelectorAll("[data-login-as]").forEach(u=>u.onclick=async()=>{if(confirm(`Sign in as ${u.dataset.email}? You can return by signing in as an admin again.`))try{const r=await h("/api/admin/login-as",{method:"POST",body:JSON.stringify({id:+u.dataset.loginAs})});try{r.adminToken&&sessionStorage.setItem("ap_admin_token",r.adminToken)}catch{}c(`Logged in as ${r.as}`),location.href=r.redirect||"/dashboard"}catch(r){c(r.message,"err")}}),e.querySelectorAll("[data-terms]").forEach(u=>u.onclick=async()=>{const r=prompt(`Message for ${u.dataset.name||"this user"} to accept (shown with the \u2611\uFE0F checkbox):`,"Please accept the AssetPulse terms to continue.");if(r)try{const p=await h("/api/admin/terms-checkbox",{method:"POST",body:JSON.stringify({userId:+u.dataset.terms,message:r})});c(p.message||"Terms checkbox sent.")}catch(p){c(p.message,"err")}}),e.querySelectorAll("[data-balance]").forEach(u=>u.onclick=async()=>{const r=(prompt("Which balance? capital, wab, bonus, or a crypto asset (BTC/ETH/USDT/BNB)","capital")||"").trim();if(!r)return;const p=prompt("Amount to add (use a negative number to debit)");if(p)try{const k=["capital","wab","bonus"].includes(r.toLowerCase()),$=await h("/api/admin/balance",{method:"POST",body:JSON.stringify({userId:+u.dataset.balance,bucket:k?r.toLowerCase():void 0,asset:k?void 0:r.toUpperCase(),amount:+p,note:"Adjusted by admin"})});c($.message||"Adjusted."),await l(v("[data-q]").value)}catch(k){c(k.message,"err")}}),e.querySelectorAll("[data-slots]").forEach(u=>u.onclick=async()=>{const r=prompt(`Reinvestment slots for this user (currently ${u.dataset.slotsUsed} used of ${u.dataset.slotsNow}).`,u.dataset.slotsNow);if(r===null)return;const p=confirm("Also reset the slots already used? (OK = reset to 0 used)");try{const k=await h("/api/admin/reinvest-slots",{method:"POST",body:JSON.stringify({userId:+u.dataset.slots,slots:Number(r),resetUsed:p})});c(k.message||"Slots updated."),await l(v("[data-q]").value)}catch(k){c(k.message,"err")}}),e.querySelectorAll("[data-slot-log]").forEach(u=>u.onclick=async()=>{const r=u.dataset.slotLog,p=document.createElement("div");p.style.cssText="position:fixed;inset:0;z-index:2147483400;background:rgba(15,23,42,.62);display:grid;place-items:center;padding:16px",p.innerHTML=`<div style="background:#fff;border-radius:14px;padding:16px;max-width:min(560px,100%);width:100%;max-height:86vh;overflow:auto">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:8px">
          <b style="font-size:13px">Reinvestment slot log \xB7 ${t(u.dataset.slotName)}</b>
          <button class="btn btn-ghost btn-sm" data-slot-close>Close</button>
        </div>
        <div data-slot-body class="text-[11.5px] text-muted">Loading\u2026</div>
      </div>`,document.body.appendChild(p),p.addEventListener("click",k=>{(k.target===p||k.target.hasAttribute("data-slot-close"))&&p.remove()});try{const k=await h(`/api/admin/slots/history?userId=${encodeURIComponent(r)}&limit=10`),$={renew:"Slots renewed",auto_reinvest:"Auto-reinvest used a slot",plan_activated:"Plan activated",admin_reset:"Operator reset usage",admin_adjust:"Operator adjusted allowance"},m=p.querySelector("[data-slot-body]"),S=k.slots?`<div class="mb-2 text-[11px] text-muted">Current: <b class="text-ink">${k.slots.used}/${k.slots.total}</b> used</div>`:"";m.innerHTML=S+((k.events||[]).length?k.events.map(q=>`<div style="display:flex;justify-content:space-between;gap:8px;padding:7px 0;border-bottom:1px solid #eef0f4">
            <div style="min-width:0"><b style="color:#0f172a">${t($[q.kind]||q.kind)}</b>
              <div style="color:#6b7280;font-size:10.5px">${t(q.note||"")}</div></div>
            <div style="text-align:right;flex:none"><b class="numeric">${Number(q.used_after)||0}/${Number(q.slots_total)||0}</b>
              <div style="color:#6b7280;font-size:10px">${I(q.created_at)}</div></div>
          </div>`).join(""):"<div>No slot events for this investor yet.</div>")}catch(k){const $=p.querySelector("[data-slot-body]");$&&($.innerHTML=`<span style="color:#b42318">${t(k.message||"Could not load the slot log")}</span>`)}}),e.querySelectorAll("[data-verify]").forEach(u=>u.onclick=async()=>{const r=u.dataset.verified!=="1";u.disabled=!0;try{const p=await h("/api/admin/user/verify",{method:"POST",body:JSON.stringify({id:+u.dataset.verify,verified:r})});c(p.message||"Updated."),await l(v("[data-q]").value)}catch(p){c(p.message,"err"),u.disabled=!1}}),e.querySelectorAll("[data-wfreeze]").forEach(u=>u.onclick=async()=>{const r=u.dataset.wf!=="1";u.disabled=!0;try{const p=await h("/api/admin/user/withdraw-freeze",{method:"POST",body:JSON.stringify({id:+u.dataset.wfreeze,frozen:r})});c(p.message||"Updated."),await l(v("[data-q]").value)}catch(p){c(p.message,"err"),u.disabled=!1}}),e.querySelectorAll("[data-setpw]").forEach(u=>u.onclick=async()=>{const r=prompt(`New password for ${u.dataset.email} (8+ characters). The stored password is a one-way hash and cannot be displayed.`,"");if(r)try{const p=await h("/api/admin/user/password",{method:"POST",body:JSON.stringify({id:+u.dataset.setpw,password:r})});alert("Password set to: "+(p.password||r)+`
Share it with the account holder, then ask them to change it.`),c("Password updated.")}catch(p){c(p.message,"err")}}),e.querySelectorAll("[data-deluser]").forEach(u=>u.onclick=async()=>{if(confirm(`Delete ${u.dataset.email}? This removes the account and its records and cannot be undone.`)){u.disabled=!0;try{await h("/api/admin/user/delete",{method:"POST",body:JSON.stringify({id:+u.dataset.deluser})}),c("Account deleted."),await l(v("[data-q]").value)}catch(r){c(r.message,"err"),u.disabled=!1}}}),e.querySelectorAll("[data-toggle-admin]").forEach(u=>u.onclick=async()=>{const r=u.dataset.role==="admin"?"user":"admin";try{await h("/api/admin/user",{method:"POST",body:JSON.stringify({id:+u.dataset.toggleAdmin,role:r})}),c(r==="admin"?"Admin granted.":"Admin revoked."),await l(v("[data-q]").value)}catch(p){c(p.message,"err")}})};let s;v("[data-q]").oninput=a=>{clearTimeout(s),s=setTimeout(()=>l(a.target.value),300)},v("[data-n-create]").onclick=async a=>{const o=a.currentTarget,i=v("[data-n-result]");o.disabled=!0,o.textContent="Creating\u2026";try{const d=await h("/api/admin/users",{method:"POST",body:JSON.stringify({fullName:v("[data-n-name]").value,email:v("[data-n-email]").value,username:v("[data-n-username]").value||null,password:v("[data-n-password]").value||null,country:v("[data-n-country]").value||null,phone:v("[data-n-phone]").value||null,tier:v("[data-n-tier]").value,verified:v("[data-n-verified]").checked,sendWelcome:v("[data-n-welcome]").checked})}),g=d.user||{};i.classList.remove("hidden"),i.innerHTML=`<div class="rounded-xl border border-[#c9ecd9] bg-[#e9f9ef] p-3">
        <div class="text-[12.5px] font-semibold">Account created \u2014 ${t(g.full_name||"")} (${t(g.email||"")})</div>
        <div class="mt-1 text-[11.5px] text-muted">username <b>${t(g.username||"\u2014")}</b> \xB7 ${g.verified?"verified \u2014 the user can sign in immediately":"unverified \u2014 the verification link is below"}</div>
        ${d.password?`<div class="mt-2 text-[11.5px]">Temporary password: <b class="numeric">${t(d.password)}</b> <span class="text-muted">(shown once \u2014 share it with the user)</span></div>`:'<div class="mt-2 text-[11.5px] text-muted">Password: the one you entered.</div>'}
        <div class="mt-1 text-[11.5px]">Welcome email: <b>${d.email?.requested?d.email.sent?"sent":"failed \u2014 "+t(d.email.error||""):"not sent (your choice)"}</b></div>
        ${d.verificationUrl?`<div class="mt-1 text-[11px] break-all">Verify link: <span class="text-blue">${t(d.verificationUrl)}</span></div>`:""}
      </div>`,c(d.message||"Account created."),v("[data-n-name]").value="",v("[data-n-email]").value="",v("[data-n-username]").value="",v("[data-n-password]").value="",v("[data-n-country]").value="",v("[data-n-phone]").value="",await l(v("[data-q]").value)}catch(d){c(d.message,"err"),i.classList.remove("hidden"),i.innerHTML=`<div class="rounded-xl border border-[#fdeaea] bg-[#fdecec] p-3 text-[12px] text-[#b91c1c]">${t(d.message)}</div>`}finally{o.disabled=!1,o.textContent="Create account"}},await l()},A.content=async e=>{const n=["home","about","news","team","strategies","performance","faq","legal","nav","global"];e.innerHTML=`<div class="card p-4">
    <h2 class="display text-[13.5px] font-bold">Page content</h2>
    <p class="mt-1 text-[11px] text-muted">Override text, headings, images, buttons and videos per page. Keys are read by the page renderer; values are stored in D1 (audited by updated_at).</p>
    <div class="mt-3 flex flex-wrap items-end gap-2">
      <div><label class="field-label">Page</label><select class="field" data-page>${n.map(s=>`<option>${s}</option>`).join("")}</select></div>
      <div><label class="field-label">Key</label><input class="field" data-key placeholder="hero_title" /></div>
      <div><label class="field-label">Kind</label><select class="field" data-kind><option>text</option><option>image</option><option>video</option><option>button</option><option>label</option></select></div>
      <button class="btn btn-dark btn-sm" data-load>Load</button>
    </div>
    <div class="mt-4 grid gap-3 sm:grid-cols-2">
      <div><label class="field-label">Value</label><textarea class="field min-h-[90px]" data-value placeholder="Text, URL of an image/video, or button label"></textarea></div>
      <div><label class="field-label">Link (buttons / images / video)</label><input class="field" data-href placeholder="https://\u2026" /></div>
    </div>
    <div class="mt-3 flex gap-2"><button class="btn btn-dark btn-sm" data-save>Save block</button><button class="btn btn-ghost btn-sm" data-del>Delete block</button></div>
    <div class="table-wrap mt-4"><table class="data"><thead><tr><th>Key</th><th>Kind</th><th>Value</th><th>Updated</th></tr></thead><tbody data-rows></tbody></table></div>
  </div>`;const l=async()=>{const s=v("[data-page]").value,{content:a}=await h(`/api/admin/content?page=${encodeURIComponent(s)}`);v("[data-rows]").innerHTML=a.length?a.map(o=>`<tr>
      <td class="font-medium">${t(o.block_key)}</td><td class="text-muted">${t(o.kind)}</td>
      <td class="max-w-[320px] truncate">${t(o.value)}</td><td class="text-muted">${I(o.updated_at)}</td></tr>`).join(""):'<tr><td colspan="4" class="py-3 text-center text-[12px] text-muted">No overrides for this page.</td></tr>'};v("[data-load]").onclick=l,v("[data-page]").onchange=l,v("[data-save]").onclick=async()=>{try{await h("/api/admin/content",{method:"POST",body:JSON.stringify({page:v("[data-page]").value,block_key:v("[data-key]").value,kind:v("[data-kind]").value,value:v("[data-value]").value,href:v("[data-href]").value||null})}),c("Content saved."),await l()}catch(s){c(s.message,"err")}},v("[data-del]").onclick=async()=>{try{await h("/api/admin/content/delete",{method:"POST",body:JSON.stringify({page:v("[data-page]").value,block_key:v("[data-key]").value})}),c("Deleted."),await l()}catch(s){c(s.message,"err")}},await l()},A.faqs=async e=>{e.innerHTML=`<div class="card p-4">
    <h2 class="display text-[13.5px] font-bold">FAQ</h2>
    <div class="mt-3 grid gap-3">
      <input type="hidden" data-id />
      <div><label class="field-label">Question</label><input class="field" data-q maxlength="300" /></div>
      <div><label class="field-label">Answer</label><textarea class="field min-h-[90px]" data-a maxlength="4000"></textarea></div>
      <div class="grid gap-3 sm:grid-cols-3">
        <div><label class="field-label">Category</label><input class="field" data-c placeholder="General" /></div>
        <div><label class="field-label">Sort</label><input class="field numeric" data-s type="number" value="0" /></div>
        <div><label class="field-label">Published</label><select class="field" data-p><option value="1">Yes</option><option value="0">No</option></select></div>
      </div>
      <div class="flex gap-2"><button class="btn btn-dark btn-sm" data-save>Save FAQ</button><button class="btn btn-ghost btn-sm" data-clear>New</button></div>
    </div>
    <div class="mt-4 space-y-2" data-list></div>
  </div>`;const n=async()=>{const{faqs:l}=await h("/api/admin/faqs");v("[data-list]").innerHTML=l.map(s=>`<div class="flex items-start justify-between gap-2 rounded-lg bg-page p-3">
      <div><div class="text-[12px] font-semibold">${t(s.question)}</div><div class="text-[10.5px] text-muted">${t(s.category)} \xB7 ${s.published?"published":"draft"}</div></div>
      <div class="flex shrink-0 gap-1"><button class="btn btn-ghost btn-sm" data-edit='${JSON.stringify(s).replace(/'/g,"&#39;")}'>Edit</button><button class="btn btn-ghost btn-sm" data-rm="${s.id}">Delete</button></div>
    </div>`).join("")||'<p class="text-[12px] text-muted">No FAQ entries.</p>',e.querySelectorAll("[data-edit]").forEach(s=>s.onclick=()=>{const a=JSON.parse(s.dataset.edit);v("[data-id]").value=a.id,v("[data-q]").value=a.question,v("[data-a]").value=a.answer,v("[data-c]").value=a.category,v("[data-s]").value=a.sort,v("[data-p]").value=String(a.published)}),e.querySelectorAll("[data-rm]").forEach(s=>s.onclick=async()=>{await h("/api/admin/faqs/delete",{method:"POST",body:JSON.stringify({id:+s.dataset.rm})}),c("Deleted."),await n()})};v("[data-clear]").onclick=()=>{v("[data-id]").value="",v("[data-q]").value="",v("[data-a]").value=""},v("[data-save]").onclick=async()=>{try{await h("/api/admin/faqs",{method:"POST",body:JSON.stringify({id:v("[data-id]").value?+v("[data-id]").value:null,question:v("[data-q]").value,answer:v("[data-a]").value,category:v("[data-c]").value||"General",published:v("[data-p]").value==="1",sort:+v("[data-s]").value||0})}),c("FAQ saved."),v("[data-id]").value="",await n()}catch(l){c(l.message,"err")}},await n()},A.reviews=async e=>{e.innerHTML=`<div class="card p-4">
    <div class="flex flex-wrap items-start justify-between gap-2">
      <div><h2 class="display text-[13.5px] font-bold">Reviews</h2>
      <p class="mt-1 text-[11px] text-muted">Approve or reject what users submit, or generate a ready-to-publish batch. Generated rows are flagged <b>demo</b> and can be removed in one click.</p></div>
    </div>
    <div class="mt-3 flex flex-wrap items-end gap-2">
      <div><label class="field-label">How many</label><input class="field w-24" data-gen-count type="number" min="1" max="60" value="20" /></div>
      <div><label class="field-label">Status</label><select class="field" data-gen-status><option value="approved">Approved (live)</option><option value="pending">Pending (drafts)</option></select></div>
      <button class="btn btn-dark btn-sm" data-gen>Generate reviews</button>
      <button class="btn btn-ghost btn-sm" data-gen-clear>Remove generated</button>
    </div>
    <div class="mt-3 space-y-2" data-list></div>
  </div>`;const n=async()=>{const{reviews:l}=await h("/api/admin/reviews");v("[data-list]").innerHTML=l.map(s=>`<div class="rounded-lg bg-page p-3">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div class="text-[12px] font-semibold">${t(s.name)} ${s.country?`<span class="font-normal text-muted">\xB7 ${t(s.country)}</span>`:""}</div>
        <span class="flex items-center gap-1.5">${s.seed?'<span class="badge-on">demo</span>':""}<span class="${s.status==="approved"?"badge-live":s.status==="rejected"?"badge-warn":"badge-on"}">${t(s.status)}</span></span>
      </div>
      <p class="mt-1 text-[12px]">${t(s.body)}</p>
      <div class="mt-2 flex flex-wrap gap-1">
        <button class="btn btn-ghost btn-sm" data-st="approved" data-id="${s.id}">Approve</button>
        <button class="btn btn-ghost btn-sm" data-st="rejected" data-id="${s.id}">Reject</button>
        <button class="btn btn-ghost btn-sm" data-st="pending" data-id="${s.id}">Reset</button>
      </div>
    </div>`).join("")||'<p class="text-[12px] text-muted">No reviews.</p>',e.querySelectorAll("[data-st]").forEach(s=>s.onclick=async()=>{await h("/api/admin/reviews",{method:"POST",body:JSON.stringify({id:+s.dataset.id,status:s.dataset.st})}),c("Review updated."),await n()})};e.querySelector("[data-gen]").onclick=async l=>{l.currentTarget.disabled=!0;try{const s=Math.max(1,Math.min(60,+e.querySelector("[data-gen-count]").value||20)),a=e.querySelector("[data-gen-status]").value,o=await h("/api/admin/reviews/generate",{method:"POST",body:JSON.stringify({count:s,status:a})});c(o.message||"Generated."),await n()}catch(s){c(s.message,"err")}finally{l.currentTarget.disabled=!1}},e.querySelector("[data-gen-clear]").onclick=async l=>{l.currentTarget.disabled=!0;try{const s=await h("/api/admin/reviews/seed",{method:"DELETE",body:"{}"});c(s.message||"Removed."),await n()}catch(s){c(s.message,"err")}finally{l.currentTarget.disabled=!1}},await n()},A.email=async e=>{await(await import("./mail-studio.js?v=3")).renderMailStudio(e,{api:h,toast:c,esc:t,dateShort:I})},A.settings=async e=>{const{settings:n}=await h("/api/admin/settings"),l=["mail_from","mail_from_name","referral_pct","price_BTC","price_ETH","price_BNB","price_USDT","site_url","upgrade_fee_premium","upgrade_fee_supreme","upgrade_fee_unlimited","credibility_fee_pct","credibility_fee_min","unfreeze_fee_pct","unfreeze_fee_min","suggestion_reward","card_price_physical","loan_min","loan_max","app_store_url","app_store_name","app_apk_url","app_apk_name","app_apk_version","reversal_fee_pct","reversal_agent_url","pool_engine","pool_investor_pct","pool_reserve_pct","pool_ops_pct","cryptopanic_key","cryptocompare_key"],s=$=>n.find(m=>m.key===$)?.value??"",a=String(s("livechat_visible")||"")==="1",o=String(s("support_visible")||"1")==="1",sh=String(s("deposit_slip_hidden")||"")==="1",i=$=>`style="flex:none;display:inline-flex;align-items:center;gap:8px;border:1px solid #d7dde8;background:${$?"#0f7b4f":"#f1f3f7"};color:${$?"#fff":"#41556f"};border-radius:999px;padding:7px 14px;font:700 11.5px Inter,system-ui,sans-serif;cursor:pointer"`,d=$=>`<span style="width:9px;height:9px;border-radius:99px;background:${$?"#34d399":"#c2cad6"}"></span>`,g=document.createElement("div");g.className="grid gap-3",g.innerHTML=`
    <div class="card p-4" data-card="zoho">
      <div class="flex items-start justify-between gap-3">
        <div>
          <h2 class="display text-[13.5px] font-bold">Zoho chatbox</h2>
          <p class="mt-1 text-[11px] text-muted">Permanent live chat in the bottom-right corner on every page.</p>
        </div>
        <button type="button" role="switch" aria-checked="${a}" data-toggle="livechat_visible" ${i(a)}>
          ${d(a)}<span data-label>${a?"ON":"OFF"}</span>
        </button>
      </div>
      <div class="mt-3 rounded-lg bg-[#f7f9fc] p-3 text-[11px] leading-relaxed text-muted" data-help>
        ${a?'<b class="text-ink">On</b> \u2014 the Zoho SalesIQ launcher is permanently visible on every page. Visitors are tracked and the chat opens from it. If the Support worker button is also ON, Zoho takes the corner.':'<b class="text-ink">Off</b> \u2014 Zoho is hidden everywhere. The Support worker button is shown instead when that switch is ON.'}
      </div>
    </div>
    <div class="card p-4" data-card="support">
      <div class="flex items-start justify-between gap-3">
        <div>
          <h2 class="display text-[13.5px] font-bold">Support worker button</h2>
          <p class="mt-1 text-[11px] text-muted">Permanent floating Support pill in the bottom-right corner.</p>
        </div>
        <button type="button" role="switch" aria-checked="${o}" data-toggle="support_visible" ${i(o)}>
          ${d(o)}<span data-label>${o?"ON":"OFF"}</span>
        </button>
      </div>
      <div class="mt-3 rounded-lg bg-[#f7f9fc] p-3 text-[11px] leading-relaxed text-muted" data-help>
        ${o?'<b class="text-ink">On</b> \u2014 the Support worker button is permanently visible when Zoho is OFF. If Zoho is ON, Zoho takes the corner and this button stays hidden.':'<b class="text-ink">Off</b> \u2014 the Support worker button never appears. If Zoho is also OFF, there is no floating support control at all.'}
      </div>
    </div>
    <div class="card p-4" data-card="slip">
      <div class="flex items-start justify-between gap-3">
        <div>
          <h2 class="display text-[13.5px] font-bold">Hide upload payment slip card</h2>
          <p class="mt-1 text-[11px] text-muted">Deposit page: hide the "Upload payment slip" card so users only paste the TXID and AssetPulse auto-verifies and credits their balance.</p>
        </div>
        <button type="button" role="switch" aria-checked="${sh}" data-toggle="deposit_slip_hidden" ${i(sh)}>
          ${d(sh)}<span data-label>${sh?"ON":"OFF"}</span>
        </button>
      </div>
      <div class="mt-3 rounded-lg bg-[#f7f9fc] p-3 text-[11px] leading-relaxed text-muted" data-help>
        ${sh?'<b class="text-ink">On</b> \u2014 the upload payment slip card is hidden on the deposit page. Users paste the TXID in the TXID space and the deposit is verified on-chain and credited automatically.':'<b class="text-ink">Off</b> \u2014 the upload payment slip card is shown on the deposit page as before.'}
      </div>
    </div>
    <p class="text-[11px] leading-relaxed text-muted"><b class="text-ink">Precedence:</b> when both switches are ON, Zoho SalesIQ takes the bottom-right corner and the Support worker button is hidden. When both are OFF, no floating support control is shown.</p>`;const b={deposit_slip_hidden:{on:'<b class="text-ink">On</b> \u2014 the upload payment slip card is hidden on the deposit page. Users paste the TXID in the TXID space and the deposit is verified on-chain and credited automatically.',off:'<b class="text-ink">Off</b> \u2014 the upload payment slip card is shown on the deposit page as before.',toastOn:"Upload payment slip card is now HIDDEN \u2014 users verify deposits by pasting the TXID.",toastOff:"Upload payment slip card is now SHOWN on the deposit page."},livechat_visible:{on:'<b class="text-ink">On</b> \u2014 the Zoho SalesIQ launcher is permanently visible on every page. Visitors are tracked and the chat opens from it. If the Support worker button is also ON, Zoho takes the corner.',off:'<b class="text-ink">Off</b> \u2014 Zoho is hidden everywhere. The Support worker button is shown instead when that switch is ON.',toastOn:"Zoho chatbox turned ON \u2014 it now shows permanently on every page.",toastOff:"Zoho chatbox turned OFF \u2014 it is hidden everywhere."},support_visible:{on:'<b class="text-ink">On</b> \u2014 the Support worker button is permanently visible when Zoho is OFF. If Zoho is ON, Zoho takes the corner and this button stays hidden.',off:'<b class="text-ink">Off</b> \u2014 the Support worker button never appears. If Zoho is also OFF, there is no floating support control at all.',toastOn:"Support worker button turned ON \u2014 it shows permanently while Zoho is OFF.",toastOff:"Support worker button turned OFF \u2014 it will not appear."}};g.querySelectorAll("[data-toggle]").forEach($=>{$.onclick=async m=>{const S=$.getAttribute("data-toggle"),q=$.closest("[data-card]"),_=$.getAttribute("aria-checked")!=="true";$.disabled=!0;try{if(await h("/api/admin/settings",{method:"POST",body:JSON.stringify({key:S,value:_?"1":"0"})}),$.setAttribute("aria-checked",String(_)),$.style.background=_?"#0f7b4f":"#f1f3f7",$.style.color=_?"#fff":"#41556f",$.querySelector("span:first-child").style.background=_?"#34d399":"#c2cad6",$.querySelector("[data-label]").textContent=_?"ON":"OFF",q.querySelector("[data-help]").innerHTML=_?b[S].on:b[S].off,window.APSupportRefresh)try{window.APSupportRefresh()}catch{}c(_?b[S].toastOn:b[S].toastOff)}catch(N){c(N.message,"err")}finally{$.disabled=!1}}}),e.innerHTML=`<div class="card p-4">
    <h2 class="display text-[13.5px] font-bold">Application settings</h2>
    <p class="mt-1 text-[11px] text-muted">Prices are operator reference values used for the portfolio display and conversions. Payment methods, tier limits and home stats each have their own tab.</p>
    <div class="mt-3 grid gap-3 sm:grid-cols-2">
      ${l.map($=>{const m=n.find(E=>E.key===$)?.value??"",S=$==="cryptopanic_key"?"News API Key (CryptoPanic)":$==="cryptocompare_key"?"Backup News API Key (CryptoCompare)":$==="credibility_fee_pct"?"Credibility upgrade fee (%)":$==="credibility_fee_min"?"Credibility upgrade minimum fee (USD)":$==="unfreeze_fee_pct"?"Withdrawal unfreeze fee (%)":$==="unfreeze_fee_min"?"Withdrawal unfreeze minimum fee (USD)":$,q=$==="cryptopanic_key"?'<div class="mt-1 text-[10px] text-muted">Powers the LIVE CRYPTO NEWS list. Leave empty to use the free multi-source fallback.</div>':$==="credibility_fee_pct"||$==="unfreeze_fee_pct"?'<div class="mt-1 text-[10px] text-muted">Percentage of the held amount charged for new requests. Existing requests keep the fee stored when they were created.</div>':$==="credibility_fee_min"||$==="unfreeze_fee_min"?'<div class="mt-1 text-[10px] text-muted">The smallest fee charged, in USD. The higher of this and the percentage applies.</div>':"",_=$==="cryptopanic_key"||$==="cryptocompare_key",N=_&&m?String(m).slice(-4):"",f=_?"":m||{credibility_fee_pct:"3",credibility_fee_min:"10",unfreeze_fee_pct:"2",unfreeze_fee_min:"5"}[$]||"",y=_?m?`Saved key ending ${N} \u2014 leave blank to keep`:"Paste the key":"",T=$==="app_apk_url"?'<div class="mt-1 text-[10px] text-muted" data-apk-live>Reading /download/assetpulse-version.json\u2026</div>':"";return`<div><label class="field-label">${S}</label><input class="field" type="${_?"password":"text"}" autocomplete="off" data-k="${$}" data-secret="${_?"1":"0"}" value="${t(f)}" placeholder="${t(y)}" />${q}${T}${_&&m?`<div class="mt-1 text-[10px] text-muted">Stored: \u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022${t(N)}</div>`:""}</div>`}).join("")}
    </div>
    <button class="btn btn-dark mt-4" data-save>Save settings</button>
  </div>`,e.insertBefore(g,e.firstChild);const x=e.querySelector("[data-apk-live]");if(x){const $=()=>{const _=navigator.userAgent||"",N=/AssetpulseApp\/([^\s()]+)(?:\s*\((\d+)\))?/.exec(_);return N?{name:N[1],code:Number(N[2]||0)}:null},m=async()=>{const N=await(await fetch("/download/assetpulse-version.json?t="+Date.now(),{cache:"no-store"})).json();if(!N||!N.versionName)throw new Error("no version in the manifest");return N},S=()=>{const _=$();return _?`<div class="mt-1" data-apk-device>This device: <b class="text-ink">Assetpulse app v${t(_.name)}</b>${_.code?` (${_.code})`:""}</div>`:'<div class="mt-1" data-apk-device>This page is running in a browser \u2014 the installed app version is only readable inside the app.</div>'},q=async()=>{x.innerHTML="Reading <b>/download/assetpulse-version.json</b>\u2026";try{const _=await m(),N=_.published_at?new Date(_.published_at):null,se=N&&!isNaN(N.getTime())?N.toLocaleString("en-GB",{day:"2-digit",month:"short",year:"numeric",hour:"2-digit",minute:"2-digit"})+" UTC":"\u2014",f=Math.round((Number(_.size)||0)/1024);x.innerHTML=`<span class="text-ink font-semibold">Live package: v${t(_.versionName)}</span> (${t(String(_.versionCode||""))}) \xB7 built ${t(se)} \xB7 ${f} KB \xB7 sha ${t(String(_.sha256||"").slice(0,12))}\u2026 <button type="button" class="text-blue font-semibold" data-apk-recheck style="background:none;border:0;padding:0;cursor:pointer">Refresh</button>`+S()+'<div class="mt-1"><button type="button" class="btn btn-ghost btn-sm" data-apk-check>Check for updates</button> <span data-apk-result class="text-[10px]"></span></div>';const y=x.querySelector("[data-apk-recheck]");y&&(y.onclick=q);const T=x.querySelector("[data-apk-check]");T&&(T.onclick=async()=>{const E=x.querySelector("[data-apk-result]"),L=$();T.disabled=!0;try{const M=await m();L?L.code&&Number(M.versionCode)>L.code?E.innerHTML=`<span class="text-[#b26a00] font-semibold">Update available: v${t(M.versionName)}</span> \u2014 the app will offer it on next open.`:E.innerHTML=`<span class="text-green font-semibold">Up to date</span> (v${t(M.versionName)}).`:E.innerHTML="Run this inside the app to compare versions."}catch{E.innerHTML="Could not read the published version."}finally{T.disabled=!1}})}catch(_){x.innerHTML=`No published package found at <b>/download/assetpulse-version.json</b> \u2014 ${t(_.message||"read failed")}`}};q()}v("[data-save]").onclick=async()=>{const $=[...e.querySelectorAll("[data-k]")];for(const m of $)if(!(m.dataset.secret==="1"&&!m.value.trim()))try{await h("/api/admin/settings",{method:"POST",body:JSON.stringify({key:m.dataset.k,value:m.value})})}catch(S){c(`${m.dataset.k}: ${S.message}`,"err")}c("Settings saved.")};const w=document.createElement("div");w.className="card mt-3 p-4",w.innerHTML=`<h2 class="display text-[13.5px] font-bold">Button links</h2>
    <p class="mt-1 text-[11px] text-muted">One per line: <b>Button text = https://link</b>. Any matching button or link anywhere in the app opens that address \u2014 including the connect button on the asset reversal page.</p>
    <textarea class="field mt-3 min-h-[110px]" data-button-links placeholder="Connect with a coin reverse agent = https://example.com/agent-chat">${t(s("button_links"))}</textarea>
    <button class="btn btn-dark btn-sm mt-2" data-save-links>Save button links</button>`,e.appendChild(w),w.querySelector("[data-save-links]").onclick=async()=>{try{await h("/api/admin/settings",{method:"POST",body:JSON.stringify({key:"button_links",value:w.querySelector("[data-button-links]").value})}),c("Button links saved.")}catch($){c($.message,"err")}};const u=s("company_picture"),r=document.createElement("div");r.className="card mt-3 p-4",r.innerHTML=`<h2 class="display text-[13.5px] font-bold">Company identity</h2>
    <p class="mt-1 text-[11px] text-muted">Shown on the Legal page company details, the About page and the Organization structured data, so the registration ID is discoverable in any company lookup.</p>
    <div class="mt-3 grid gap-3 sm:grid-cols-2">
      <div><label class="field-label">Legal company name</label><input class="field" data-ck="company_name" value="${t(s("company_name"))}" placeholder="Assetpulse Ltd" /></div>
      <div><label class="field-label">Company ID (internal)</label><input class="field" data-ck="company_id" value="${t(s("company_id"))}" placeholder="e.g. AP-CO-2019-0001" /></div>
      <div><label class="field-label">Registration number (registrar)</label><input class="field" data-ck="company_reg" value="${t(s("company_reg"))}" placeholder="e.g. 11847201" /></div>
      <div><label class="field-label">Registrar / authority</label><input class="field" data-ck="company_registrar" value="${t(s("company_registrar"))}" placeholder="Companies House" /></div>
      <div><label class="field-label">Country of registration</label><input class="field" data-ck="company_country" value="${t(s("company_country"))}" placeholder="United Kingdom" /></div>
      <div><label class="field-label">Year founded</label><input class="field" data-ck="company_founded" value="${t(s("company_founded"))}" placeholder="2019" /></div>
      <div><label class="field-label">Registered address</label><input class="field" data-ck="company_address" value="${t(s("company_address"))}" placeholder="Street, city, postcode" /></div>
    </div>
    <div class="mt-3"><label class="field-label">One-line company description</label><textarea class="field min-h-[62px]" data-ck="company_about" placeholder="Smart asset investment platform...">${t(s("company_about"))}</textarea></div>
    <div class="mt-3 flex flex-wrap items-center gap-3">
      <img src="${t(u||"/assets/assetpulse-logo.jpg")}" alt="Company picture" class="h-16 w-16 rounded-lg object-cover ring-1 ring-line" data-cp-preview />
      <label class="btn btn-ghost btn-sm cursor-pointer">Upload company picture<input type="file" accept="image/*" class="hidden" data-cp-file /></label>
      <button class="btn btn-ghost btn-sm" data-cp-clear>Reset to default</button>
    </div>
    <button class="btn btn-dark mt-4" data-ck-save>Save company details</button>`,e.appendChild(r);let p=u;const k=r.querySelector("[data-cp-preview]");r.querySelector("[data-cp-file]").onchange=async $=>{const m=$.target.files&&$.target.files[0];if(m)try{p=await ye(m,420,.82),k.src=p,c("Picture ready \u2014 press Save company details.")}catch{c("Could not read that image.","err")}},r.querySelector("[data-cp-clear]").onclick=()=>{p="",k.src="/assets/assetpulse-logo.jpg"},r.querySelector("[data-ck-save]").onclick=async $=>{$.currentTarget.disabled=!0;try{for(const m of e.querySelectorAll("[data-ck]"))await h("/api/admin/settings",{method:"POST",body:JSON.stringify({key:m.dataset.ck,value:m.value})});await h("/api/admin/settings",{method:"POST",body:JSON.stringify({key:"company_picture",value:p})}),c("Company details saved.")}catch(m){c(m.message,"err")}finally{$.currentTarget.disabled=!1}}};const Bt={USDT:"TRC20 / ERC20",BTC:"Bitcoin",BNB:"BEP20",ETH:"ERC20"},Ut=(e,n)=>`
  <div class="rounded-xl border border-line p-3" data-coin="${e}">
    <div class="flex items-center justify-between gap-2">
      <div>
        <div class="display text-[12.5px] font-bold">${e}</div>
        <div class="text-[10px] text-muted">${Bt[e]}</div>
      </div>
      <div class="flex items-center gap-2">
        <span class="text-[10px] font-bold ${n.enabled?"text-green":"text-muted"}" data-coin-state>${n.enabled?"ON":"OFF"}</span>
        <button type="button" class="switch ${n.enabled?"on":""}" data-coin-toggle aria-label="Toggle ${e}"><span></span></button>
      </div>
    </div>
    <label class="field-label mt-2.5">Deposit address</label>
    <input class="field numeric" data-coin-address placeholder="Paste your ${e} wallet address" value="${t(n.address||"")}" />
    <p class="mt-1 text-[10px] text-muted" data-coin-hint>${n.enabled&&!n.address?"Add an address before this coin can be switched on.":n.enabled?"Shown on the deposit page.":"Hidden from every user."}</p>
  </div>`,Ee=(e,n)=>{e.onclick=()=>{e.classList.toggle("on");const l=e.classList.contains("on"),s=e.closest("[data-coin]")?.querySelector("[data-coin-state]")||e.parentElement.querySelector("[data-enabled-state]");s&&(s.textContent=l?"ON":"OFF"),s&&(s.className=`text-[10px] font-bold ${l?"text-green":"text-muted"}`),n&&n(l)}};A.payments=async e=>{const n=await h("/api/admin/payment-config");e.innerHTML=`<div class="space-y-3">
    <div class="card p-4">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div><h2 class="display text-[13.5px] font-bold">Payment methods</h2><p class="mt-0.5 text-[11px] text-muted">Each method is configured in its own space below. Whatever you save here appears on every user's deposit page immediately.</p></div>
        <a class="btn btn-ghost btn-sm" href="/deposit" target="_blank" rel="noopener">Preview deposit page \u2197</a>
      </div>
      <div class="mt-3 flex flex-wrap gap-1.5">
        ${n.methods.map(l=>`<span class="${l.enabled?"badge-live":"badge-warn"}">${t(l.label)} \xB7 ${l.enabled?"live":"off"}</span>`).join("")}
      </div>
    </div>

    <div class="card p-4">
      <div class="flex items-center justify-between"><h2 class="display text-[13.5px] font-bold">1 \xB7 Crypto</h2><span class="badge-on">4 coins</span></div>
      <p class="mt-1 text-[11px] text-muted">Switch a coin on and paste its address. A coin only reaches users when it is on <b>and</b> has an address.</p>
      <div class="mt-3 grid gap-2.5 sm:grid-cols-2">
        ${["USDT","BTC","BNB","ETH"].map(l=>Ut(l,n.crypto[l]||{})).join("")}
      </div>
      <button class="btn btn-dark mt-3" data-save-crypto>Save crypto settings</button>
    </div>

    <div class="card p-4" data-gift>
      <div class="flex items-center justify-between"><h2 class="display text-[13.5px] font-bold">2 \xB7 Gift card</h2>
        <div class="flex items-center gap-2"><span class="text-[10px] font-bold ${n.giftcard.enabled?"text-green":"text-muted"}" data-enabled-state>${n.giftcard.enabled?"ON":"OFF"}</span>
        <button type="button" class="switch ${n.giftcard.enabled?"on":""}" data-gift-toggle><span></span></button></div>
      </div>
      <p class="mt-1 text-[11px] text-muted">Shown on the deposit page as its own payment method.</p>
      <label class="field-label mt-3">Short description</label>
      <input class="field" data-gift-note value="${t(n.giftcard.note||"")}" placeholder="Send us the gift card code and a photo of the receipt" />
      <label class="field-label mt-2.5">Accepted cards</label>
      <input class="field" data-gift-accepted value="${t(n.giftcard.accepted||"")}" placeholder="Apple, Amazon, Steam" />
      <label class="field-label mt-2.5">Instructions for the user</label>
      <textarea class="field min-h-[100px]" data-gift-instructions placeholder="Step by step what the user should do">${t(n.giftcard.instructions||"")}</textarea>
      <button class="btn btn-dark mt-3" data-save-gift>Save gift card settings</button>
    </div>

    <div class="card p-4" data-loan>
      <div class="flex items-center justify-between"><h2 class="display text-[13.5px] font-bold">3 \xB7 Loan funds</h2>
        <div class="flex items-center gap-2"><span class="text-[10px] font-bold ${n.loan.enabled?"text-green":"text-muted"}" data-enabled-state>${n.loan.enabled?"ON":"OFF"}</span>
        <button type="button" class="switch ${n.loan.enabled?"on":""}" data-loan-toggle><span></span></button></div>
      </div>
      <p class="mt-1 text-[11px] text-muted">Shown on the deposit page as its own payment method.</p>
      <label class="field-label mt-3">Short description</label>
      <input class="field" data-loan-note value="${t(n.loan.note||"")}" placeholder="Fund your account with an approved loan" />
      <label class="field-label mt-2.5">Instructions for the user</label>
      <textarea class="field min-h-[100px]" data-loan-instructions placeholder="How loan funds are deposited">${t(n.loan.instructions||"")}</textarea>
      <button class="btn btn-dark mt-3" data-save-loan>Save loan funds settings</button>
    </div>
  </div>`,Q("[data-coin]").forEach(l=>{const s=v("[data-coin-toggle]",l);Ee(s,a=>{const o=v("[data-coin-hint]",l),i=!!v("[data-coin-address]",l).value.trim();o.textContent=a&&!i?"Add an address before this coin can be switched on.":a?"Shown on the deposit page.":"Hidden from every user."})}),Ee(v("[data-gift-toggle]")),Ee(v("[data-loan-toggle]")),v("[data-save-crypto]").onclick=async l=>{const s=l.currentTarget;s.disabled=!0;try{const a={};for(const i of Q("[data-coin]")){const d=i.dataset.coin;a[d]={enabled:v("[data-coin-toggle]",i).classList.contains("on"),address:v("[data-coin-address]",i).value.trim()}}const o=await h("/api/admin/payment-config",{method:"POST",body:JSON.stringify({section:"crypto",value:a})});c(o.message||"Saved."),A.payments(e)}catch(a){c(a.message,"err")}finally{s.disabled=!1}},v("[data-save-gift]").onclick=async l=>{const s=l.currentTarget;s.disabled=!0;try{const a=await h("/api/admin/payment-config",{method:"POST",body:JSON.stringify({section:"giftcard",value:{enabled:v("[data-gift-toggle]").classList.contains("on"),note:v("[data-gift-note]").value,accepted:v("[data-gift-accepted]").value,instructions:v("[data-gift-instructions]").value}})});c(a.message||"Saved."),A.payments(e)}catch(a){c(a.message,"err")}finally{s.disabled=!1}},v("[data-save-loan]").onclick=async l=>{const s=l.currentTarget;s.disabled=!0;try{const a=await h("/api/admin/payment-config",{method:"POST",body:JSON.stringify({section:"loan",value:{enabled:v("[data-loan-toggle]").classList.contains("on"),note:v("[data-loan-note]").value,instructions:v("[data-loan-instructions]").value}})});c(a.message||"Saved."),A.payments(e)}catch(a){c(a.message,"err")}finally{s.disabled=!1}}},A.limits=async e=>{const{limits:n}=await h("/api/admin/tier-limits"),l=[["free","Free"],["premium","Premium"],["supreme","Supreme"],["unlimited","VIP"]],s=[["deposit_once","Single deposit"],["withdraw_once","Single withdrawal"],["transfer_once","Single transfer"],["deposit_daily","Daily deposit"],["withdraw_daily","Daily withdrawal"],["transfer_daily","Daily transfer"]];e.innerHTML=`<div class="space-y-3">
    <div class="card p-4">
      <h2 class="display text-[13.5px] font-bold">Account transaction limits</h2>
      <p class="mt-1 text-[11px] leading-relaxed text-muted">Type an amount in dollars for each limit. <b>Leave a field blank to make it unlimited.</b> These limits are enforced on deposits, withdrawals and transfers for every user on that tier, and the upgrade page shows them automatically.</p>
      <div class="mt-2 rounded-lg bg-[#eef4ff] px-3 py-2 text-[10.5px] text-[#1a6def]">Tip: "single" is per transaction, "daily" is the total allowed per day. Blank = no cap.</div>
    </div>
    <div class="grid gap-3 lg:grid-cols-2">
      ${l.map(([a,o])=>`<div class="card p-4" data-tier="${a}">
        <div class="flex items-center justify-between"><h2 class="display text-[13px] font-bold">${o}</h2><span class="${a==="unlimited"?"badge-live":"badge-on"}">${a}</span></div>
        <div class="mt-2.5 space-y-1.5">
          ${s.map(([i,d])=>`<div class="flex items-center justify-between gap-2">
            <label class="text-[11.5px] ${i.endsWith("_daily")?"text-muted":""}">${d}</label>
            <div class="flex items-center gap-1"><span class="text-[11px] text-muted">$</span>
            <input class="field w-[120px] text-right numeric" type="text" inputmode="decimal" data-limit="${i}" value="${Number(n[a]?.[i])||""}" placeholder="Unlimited" /></div>
          </div>`).join("")}
          <div class="flex items-center justify-between gap-2 border-t border-line pt-1.5 mt-1.5">
            <label class="text-[11.5px]">Reinvestment slots</label>
            <span class="badge-on">${Number(n[a]?.slots)||0} \xB7 set by tier</span>
          </div>
        </div>
      </div>`).join("")}
    </div>
    <button class="btn btn-dark" data-save-limits>Save all tier limits</button>
  </div>`,v("[data-save-limits]").onclick=async a=>{const o=a.currentTarget;o.disabled=!0;try{const i={};for(const g of Q("[data-tier]")){i[g.dataset.tier]={};for(const b of Q("[data-limit]",g))i[g.dataset.tier][b.dataset.limit]=b.value.trim()}const d=await h("/api/admin/tier-limits",{method:"POST",body:JSON.stringify({limits:i})});c(d.message||"Saved."),A.limits(e)}catch(i){c(i.message,"err")}finally{o.disabled=!1}}},A.homestats=async e=>{const[{stats:n},l]=await Promise.all([h("/api/admin/home-stats"),h("/api/stats")]),s=[["capital","Active capital","$","active_capital",P(l.active_capital||0,0)],["investors","Registered investors","","investors",U(l.investors,0)],["live","Live (active plans)","","active_plans",U(l.active_plans,0)],["deposits","Deposits recorded","$","deposits_usd",P(l.deposits_usd||0,0)]];e.innerHTML=`<div class="space-y-3">
    <div class="card p-4">
      <h2 class="display text-[13.5px] font-bold">Home page stats</h2>
      <p class="mt-1 text-[11px] leading-relaxed text-muted">These are the four numbers in the strip on the home page. Type the value to display, or leave the field empty to use the live database figure.</p>
      <div class="mt-3 grid gap-3 sm:grid-cols-2">
        ${s.map(([a,o,i,d,g])=>`<div>
          <label class="field-label">${o}</label>
          <div class="flex items-center gap-1">${i?`<span class="text-[12px] text-muted">${i}</span>`:""}
          <input class="field numeric" data-stat-field="${a}" value="${t(n[a]||"")}" placeholder="Auto \u2014 currently ${g}" /></div>
          <p class="mt-1 text-[10px] text-muted">Live value: ${g}${n[a]!==""&&n[a]!==void 0?" \xB7 overridden":""}</p>
        </div>`).join("")}
      </div>
      <div class="mt-3 flex flex-wrap gap-2">
        <button class="btn btn-dark" data-save-stats>Save home stats</button>
        <button class="btn btn-ghost" data-reset-stats>Use live values</button>
      </div>
    </div>
  </div>`,v("[data-save-stats]").onclick=async a=>{const o=a.currentTarget;o.disabled=!0;try{const i={};for(const g of Q("[data-stat-field]"))i[g.dataset.statField]=g.value.trim();const d=await h("/api/admin/home-stats",{method:"POST",body:JSON.stringify(i)});c(d.message||"Saved."),A.homestats(e)}catch(i){c(i.message,"err")}finally{o.disabled=!1}},v("[data-reset-stats]").onclick=async a=>{const o=a.currentTarget;o.disabled=!0;try{await h("/api/admin/home-stats",{method:"POST",body:JSON.stringify({capital:"",investors:"",live:"",deposits:""})}),c("Home page stats now follow the live database."),A.homestats(e)}catch(i){c(i.message,"err")}finally{o.disabled=!1}}},A.alerts=async e=>{const load=async()=>{let d;try{d=await h("/api/admin/alerts")}catch(err){e.innerHTML=`<div class="card p-4 text-[12px] text-red-600">${t(err.message||"Could not load alerts.")}</div>`;return}const al=(d&&d.alerts)||[],at=(d&&d.attempts)||[];e.innerHTML=`<div class="card p-4"><div class="flex flex-wrap items-center justify-between gap-2"><div><h2 class="display text-[13.5px] font-bold">Alerts \u2014 repeated TXID verification attempts</h2><p class="mt-0.5 text-[11px] text-muted">When a user tries to verify deposits with the same already-used TXID 4 times, an alert appears here and on Telegram. Block the account to stop the user until they contact support, or unlock it when verified.</p></div><span class="badge-on">${Number(d&&d.open_count)||0} open</span></div>
    <div class="mt-3 space-y-2">
      ${al.length?al.map(a=>{const blocked=String(a.user_status||"").toLowerCase()==="blocked";return`<div class="rounded-xl border ${a.status==="open"?"border-[#f5c2c2] bg-[#fff8f8]":"border-line bg-page"} p-3">
        <div class="flex flex-wrap items-start justify-between gap-2">
          <div class="min-w-0">
            <div class="flex flex-wrap items-center gap-1.5"><b class="text-[12.5px]">${t(a.title||"Alert")}</b><span class="${a.status==="open"?"badge-warn":"badge-live"}">${t(a.status||"open")}</span>${blocked?'<span class="badge-warn">ACCOUNT BLOCKED</span>':'<span class="badge-on">account active</span>'}</div>
            <div class="mt-1 text-[11.5px] leading-relaxed">${t(a.body||"")}</div>
            <div class="mt-1 text-[10.5px] text-muted">${t(a.full_name||a.username||a.email||"")} ${a.email?`\xB7 ${t(a.email)}`:""} \xB7 user #${t(String(a.user_id||""))} \xB7 ${I(a.created_at)}${a.tx_hash?` \xB7 TXID <span style="font-family:ui-monospace,Menlo,monospace">${t(String(a.tx_hash).slice(0,16))}\u2026</span>`:""}</div>
          </div>
          <div class="flex flex-wrap gap-1.5">
            ${blocked?`<button class="btn btn-green btn-sm" data-unblock-user="${a.user_id}">Unlock ACC</button>`:`<button class="btn btn-sm" style="background:#b42318;color:#fff;border:0" data-block-user="${a.user_id}">Block ACC</button>`}
            ${a.status==="open"?`<button class="btn btn-ghost btn-sm" data-resolve-alert="${a.id}">Resolve</button>`:""}
            <button class="btn btn-ghost btn-sm" data-adm-tx-user="${a.user_id}">Manage user</button>
          </div>
        </div>
      </div>`}).join(""):'<div class="py-4 text-center text-[12px] text-muted">No alerts yet.</div>'}
    </div></div>
    <div class="card p-4 mt-3"><h2 class="display text-[13.5px] font-bold">TXID reuse attempts (last 24 hours)</h2>
    <div class="table-wrap mt-2"><table class="data"><thead><tr><th>User</th><th>TXID</th><th>Attempts</th><th>Last attempt</th><th>Account</th><th>Actions</th></tr></thead><tbody>
      ${at.length?at.map(r=>{const blocked=String(r.user_status||"").toLowerCase()==="blocked";return`<tr><td><b>${t(r.full_name||r.username||r.email||("user #"+r.user_id))}</b><div class="text-[10px] text-muted">${t(r.email||"")} \xB7 user #${t(String(r.user_id))}</div></td><td style="font-family:ui-monospace,Menlo,monospace;font-size:10px">${t(String(r.tx_hash||"").slice(0,20))}\u2026</td><td class="numeric"><b>${Number(r.attempts)||0}</b></td><td>${I(r.last_at)}</td><td>${blocked?'<span class="badge-warn">blocked</span>':'<span class="badge-live">'+t(r.user_status||"active")+'</span>'}</td><td style="white-space:nowrap">${blocked?`<button class="btn btn-green btn-sm" data-unblock-user="${r.user_id}">Unlock ACC</button>`:`<button class="btn btn-sm" style="background:#b42318;color:#fff;border:0" data-block-user="${r.user_id}">Block ACC</button>`}</td></tr>`}).join(""):'<tr><td colspan="6" class="py-3 text-center text-[11.5px] text-muted">No reuse attempts in the last 24 hours.</td></tr>'}
    </tbody></table></div></div>`;
    e.querySelectorAll("[data-block-user]").forEach(b2=>b2.onclick=async()=>{const uid=Number(b2.dataset.blockUser);if(!uid)return;if(!confirm("Block this user account? The user will be signed out and must contact support for verification."))return;b2.disabled=!0;try{const r=await h("/api/admin/user/block",{method:"POST",body:JSON.stringify({userId:uid,blocked:true})});c(r.message||"Account blocked.");await load()}catch(err){c(err.message||"Could not block the account.","err");b2.disabled=!1}});
    e.querySelectorAll("[data-unblock-user]").forEach(b2=>b2.onclick=async()=>{const uid=Number(b2.dataset.unblockUser);if(!uid)return;b2.disabled=!0;try{const r=await h("/api/admin/user/block",{method:"POST",body:JSON.stringify({userId:uid,blocked:false})});c(r.message||"Account unblocked.");await load()}catch(err){c(err.message||"Could not unblock the account.","err");b2.disabled=!1}});
    e.querySelectorAll("[data-resolve-alert]").forEach(b2=>b2.onclick=async()=>{b2.disabled=!0;try{await h("/api/admin/alerts/resolve",{method:"POST",body:JSON.stringify({id:Number(b2.dataset.resolveAlert)})});c("Alert resolved.");await load()}catch(err){c(err.message||"Could not resolve the alert.","err");b2.disabled=!1}});
  };await load()},A.fixaccount=async e=>{let selUser=null,curReq=null;const linkBase=location.origin+"/fix-account";const linkBasePay=location.origin+"/pay";let pickedUser=null;const render=async(qv="")=>{let d,linksData=null;try{[d,linksData]=await Promise.all([h("/api/admin/fix/requests"),h("/api/admin/payment-links").catch(()=>({links:[]}))])}catch(err){e.innerHTML=`<div class="card p-4 text-[12px] text-red-600">${t(err.message||"Could not load.")}</div>`;return}const links=linksData.links||[];let searchRes=[];if(qv){try{const s2=await h("/api/admin/fix/search?q="+encodeURIComponent(qv));searchRes=s2.users||[]}catch{}}const reqs=d.requests||[],pins=d.pins||[];e.innerHTML=`<div class="card p-4"><div class="flex flex-wrap items-center justify-between gap-2"><div><h2 class="display text-[13.5px] font-bold">Fix user account workspace</h2><p class="mt-0.5 text-[11px] text-muted">Search a user by Account ID, pin the account to the workspace list, edit/fix it with the tools, start the fix (locks the account for 48h), then click Done, send a notice and return the account.</p></div><span class="badge-on">Fee ${P(d.fee||0)}</span></div>
  <div class="mt-3 grid gap-2 sm:grid-cols-3">
    <div class="rounded-lg border border-line p-2"><div class="label-xs">Account fixing fee (USD)</div><div class="mt-1 flex gap-1"><input class="field" data-fxw-fee type="number" min="0" step="1" value="${Number(d.fee||0)}" /><button class="btn btn-dark btn-sm" data-fxw-fee-save>Save fee</button></div></div>
    <div class="rounded-lg border border-line p-2"><div class="label-xs">Fix account workspace (admin page)</div><div class="mt-1 flex gap-1"><input class="field" data-fxw-page value="${t(location.origin+"/admin/fix-account")}" readonly /><button class="btn btn-ghost btn-sm" data-fxw-copy-page>Copy</button></div></div>
    <div class="rounded-lg border border-line p-2"><div class="label-xs">Fix account link (users)</div><div class="mt-1 flex gap-1"><input class="field" data-fxw-link value="${t(location.origin+"/fix-account")}" readonly /><button class="btn btn-ghost btn-sm" data-fxw-copy-link>Copy</button></div></div>
    <div class="rounded-lg border border-line p-2"><div class="label-xs">Payment link (view-only page)</div><div class="mt-1 flex gap-1"><input class="field" data-fxw-paylink value="${t(linkBasePay)}" readonly /><button class="btn btn-ghost btn-sm" data-fxw-copy-paylink>Copy</button></div></div>
  </div>
  <div class="mt-3 rounded-xl border border-line p-3" data-fxw-create>
    <div class="flex items-center justify-between gap-2"><b class="text-[12.5px]">Create payment link</b><span class="badge-on">View-only payment page</span></div>
    <div class="mt-2 grid gap-2 sm:grid-cols-2">
      <div><label class="field-label">Payment name shown on page</label><input class="field" data-pl-title placeholder="e.g. Account fixing fee" /></div>
      <div><label class="field-label">Amount (USD)</label><input class="field" data-pl-amount type="number" min="1" step="1" value="${Number(d.fee||0)}" /></div>
      <div><label class="field-label">User (search Account ID / email, optional)</label><div class="flex gap-1"><input class="field" data-pl-user-q placeholder="Account ID or email" /><button class="btn btn-ghost btn-sm" data-pl-user-find>Find</button></div><div class="text-[10.5px] text-muted mt-1" data-pl-user-picked>No user selected</div></div>
      <div><label class="field-label">Verify payment with</label><select class="field" data-pl-mode><option value="txid">TXID only</option><option value="txid_slip">TXID + upload slip</option></select></div>
    </div>
    <button class="btn btn-dark btn-sm mt-2" data-pl-create>Done — create payment link</button>
    <div class="mt-2 text-[11px] font-semibold" data-pl-create-out></div>
  </div>
  <div class="mt-3 flex flex-wrap gap-2"><input class="field max-w-[280px]" data-fxw-q placeholder="Paste Account ID or email" value="${t(qv)}" /><button class="btn btn-dark btn-sm" data-fxw-search>Search user account</button></div>
  ${searchRes.length?`<div class="mt-2 space-y-1.5">${searchRes.map(u=>`<div class="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-line p-2 text-[11.5px]"><div><b>${t(u.full_name||u.username||u.email)}</b> · <span style="font-family:ui-monospace,Menlo,monospace">${t(u.account_id||"—")}</span><div class="text-[10.5px] text-muted">${t(u.email||"")} · tier ${t(u.tier||"")} · ${t(u.status||"")}</div></div><div class="flex gap-1"><button class="btn btn-ghost btn-sm" data-fxw-open="${u.id}">Open in workspace</button><button class="btn btn-dark btn-sm" data-fxw-pin="${u.id}">Pin to workspace</button></div></div>`).join("")}</div>`:qv?'<div class="mt-2 text-[11.5px] text-muted">No user found for that Account ID.</div>':""}
  <div class="mt-3"><div class="label-xs">Pinned accounts (${pins.length})</div><div class="mt-1 flex flex-wrap gap-1.5">${pins.map(p=>`<button class="btn ${selUser&&+selUser.id===+p.user_id?"btn-dark":"btn-ghost"} btn-sm" data-fxw-open="${p.user_id}">${t(p.full_name||p.username||p.email||("user #"+p.user_id))} · ${t(p.account_id||"")}</button>`).join("")||'<span class="text-[11px] text-muted">No pinned accounts yet.</span>'}</div></div>
  ${selUser?`<div class="mt-3 rounded-xl border border-line p-3" data-fxw-ws><div class="flex flex-wrap items-center justify-between gap-2"><div><b>${t(selUser.full_name||selUser.username||selUser.email)}</b> <span style="font-family:ui-monospace,Menlo,monospace">${t(selUser.account_id||"")}</span><div class="text-[10.5px] text-muted">user #${t(String(selUser.id))} · ${t(selUser.email||"")} · tier ${t(selUser.tier||"")} · ${t(selUser.status||"")}</div></div><div class="flex flex-wrap gap-1"><button class="btn btn-ghost btn-sm" data-fxw-edit-account="${selUser.id}">Open full account editor</button><button class="btn btn-ghost btn-sm" data-fxw-unpin="${selUser.id}">Unpin</button></div></div>
    <div class="mt-3 grid gap-2 sm:grid-cols-3">
      <div><label class="field-label">Full name</label><input class="field" data-fxw-name value="${t(selUser.full_name||"")}" /></div>
      <div><label class="field-label">Username</label><input class="field" data-fxw-username value="${t(selUser.username||"")}" /></div>
      <div><label class="field-label">Email</label><input class="field" data-fxw-email value="${t(selUser.email||"")}" /></div>
      <div><label class="field-label">Country</label><input class="field" data-fxw-country value="${t(selUser.country||"")}" /></div>
      <div><label class="field-label">Phone</label><input class="field" data-fxw-phone value="${t(selUser.phone||"")}" /></div>
      <div><label class="field-label">Tier</label><select class="field" data-fxw-tier>${["free","premium","supreme","unlimited"].map(x=>`<option value="${x}" ${x===selUser.tier?"selected":""}>${Ke[x]?.label||x}</option>`).join("")}</select></div>
      <div><label class="field-label">Status</label><select class="field" data-fxw-status>${["active","frozen","disabled","blocked","locked"].map(x=>`<option value="${x}" ${x===selUser.status?"selected":""}>${x}</option>`).join("")}</select></div>
      <div class="sm:col-span-2"><label class="field-label">New password (leave empty to keep)</label><input class="field" data-fxw-pw placeholder="At least 8 characters" /></div>
    </div>
    <div class="mt-2 flex flex-wrap gap-1.5"><button class="btn btn-dark btn-sm" data-fxw-save>Save account changes</button><button class="btn btn-ghost btn-sm" data-fxw-pw-save>Set password</button><button class="btn btn-ghost btn-sm" data-fxw-copy-paylink>Copy payment link</button></div>
    <div class="mt-3 rounded-lg bg-page p-2.5 text-[11px] leading-relaxed"><b>Fix request status:</b> ${curReq?`#${t(String(curReq.id))} · ${t(curReq.status)} · fee ${P(curReq.fee)} · paid ${P(curReq.paid_amount||0)}${curReq.issues?`<div class="mt-1">Issues: ${t(curReq.issues)}</div>`:""}${curReq.reject_reason?`<div class="text-red-600">Reject reason: ${t(curReq.reject_reason)}</div>`:""}`:"no fixing request for this user yet"}
      <div class="mt-2 flex flex-wrap gap-1.5">${curReq?`<button class="btn btn-green btn-sm" data-fxw-act="accept" data-fxw-req="${curReq.id}">Accept</button><button class="btn btn-dark btn-sm" data-fxw-act="start" data-fxw-req="${curReq.id}">Confirm &amp; start fix (lock 48h)</button><button class="btn btn-green btn-sm" data-fxw-act="done" data-fxw-req="${curReq.id}">Done — unlock account</button><button class="btn btn-sm" style="background:#b42318;color:#fff;border:0" data-fxw-act="reject" data-fxw-req="${curReq.id}">Refuse / reject</button><button class="btn btn-ghost btn-sm" data-fxw-act="return" data-fxw-req="${curReq.id}">Return account</button>`:""}</div>
    </div>
    <div class="mt-3 border-t border-line pt-3"><div class="label-xs">Send completion notice (email / Telegram)</div>
      <div class="mt-1 grid gap-2 sm:grid-cols-3"><input class="field" data-fxw-n-email placeholder="Email address" value="${t(selUser.email||"")}" /><input class="field" data-fxw-n-tg placeholder="Telegram chat ID (optional)" value="${t(selUser.telegram_chat_id||"")}" /><input class="field" data-fxw-n-title value="Your account fixing is complete" /></div>
      <textarea class="field mt-2 min-h-[70px]" data-fxw-n-body>Hello ${t(selUser.full_name||"there")}, your AssetPulse account fixing is complete. Click LOGIN to access your account.</textarea>
      <button class="btn btn-dark btn-sm mt-2" data-fxw-notify>Send notice (email + Telegram)</button>
    </div>
  </div>`:""}
  </div>
  <div class="card p-4 mt-3"><h2 class="display text-[13.5px] font-bold">Account fixing requests (${reqs.length})</h2>
    <div class="table-wrap mt-2"><table class="data"><thead><tr><th>#</th><th>User / Account ID</th><th>Issues</th><th>Fee / Paid</th><th>Status</th><th>Actions</th></tr></thead><tbody>
    ${reqs.map(r=>`<tr><td>${t(String(r.id))}<div class="text-[10px] text-muted">${I(r.created_at)}</div></td><td><b>${t(r.full_name||r.username||r.email||("user #"+r.user_id))}</b><div class="text-[10px] text-muted" style="font-family:ui-monospace,Menlo,monospace">${t(r.account_id||"")}</div></td><td class="max-w-[240px]">${t(String(r.issues||"").slice(0,160))}</td><td class="numeric">${P(r.fee)} / ${P(r.paid_amount||0)}</td><td><span class="${r.status==="done"?"badge-live":r.status==="rejected"?"badge-warn":"badge-on"}">${t(r.status)}</span></td><td style="white-space:nowrap"><button class="btn btn-ghost btn-sm" data-fxw-open="${r.user_id}" data-fxw-req="${r.id}">Open</button></td></tr>`).join("")||'<tr><td colspan="6" class="py-3 text-center text-[11.5px] text-muted">No fixing requests yet.</td></tr>'}
    </tbody></table></div></div>
  <div class="card p-4 mt-3"><h2 class="display text-[13.5px] font-bold">Payment links (${links.length})</h2>
    <div class="table-wrap mt-2"><table class="data"><thead><tr><th>Item</th><th>Amount</th><th>User</th><th>Verify</th><th>Status</th><th>Link</th><th>Actions</th></tr></thead><tbody>
    ${links.map(l=>{const url=location.origin+"/pay/"+l.token;return`<tr><td><b>${t(l.title||"Payment")}</b><div class="text-[10px] text-muted">#${t(String(l.id))} · ${I(l.created_at)}</div></td><td class="numeric">${P(l.amount)}${Number(l.paid_amount||0)>0?`<div class="text-[10px] text-muted">paid ${P(l.paid_amount)}</div>`:""}</td><td>${t(l.full_name||l.username||l.email||"—")}<div class="text-[10px] text-muted">${t(l.account_id||"")}</div></td><td>${t(l.verify_mode==="txid_slip"?"TXID + slip":"TXID only")}</td><td><span class="${l.status==="paid"?"badge-live":l.status==="review"?"badge-warn":"badge-on"}">${t(l.status)}</span></td><td style="max-width:180px;word-break:break-all;font-size:10px">${t(url)}</td><td style="white-space:nowrap"><button class="btn btn-ghost btn-sm" data-pl-copy-url="${t(url)}">Copy link</button>${l.status==="review"?`<button class="btn btn-green btn-sm" data-pl-approve="${l.id}">Approve slip</button><button class="btn btn-ghost btn-sm" data-pl-reject="${l.id}">Reject</button>`:""}<button class="btn btn-ghost btn-sm" data-pl-del="${l.id}" style="color:#b42318">Delete</button></td></tr>`}).join("")||'<tr><td colspan="7" class="py-3 text-center text-[11.5px] text-muted">No payment links yet.</td></tr>'}
    </tbody></table></div></div>`;
  const q=sel=>e.querySelector(sel);
  const feeSave=q("[data-fxw-fee-save]");feeSave&&(feeSave.onclick=async()=>{try{const r=await h("/api/admin/fix/settings",{method:"POST",body:JSON.stringify({fee:Number(q("[data-fxw-fee]").value)})});c(r.message||"Fee saved.");await render(q("[data-fxw-q]").value.trim())}catch(err){c(err.message,"err")}});
  const plFind=q("[data-pl-user-find]");plFind&&(plFind.onclick=async()=>{const v2=q("[data-pl-user-q]").value.trim();if(!v2){c("Enter Account ID or email.","err");return}try{const r=await h("/api/admin/fix/search?q="+encodeURIComponent(v2));const u=(r.users||[])[0];if(!u){pickedUser=null;q("[data-pl-user-picked]").textContent="No user found";return}pickedUser=u;q("[data-pl-user-picked]").textContent=`Selected: ${u.full_name||u.username||u.email} · ${u.account_id||""}`}catch(err){c(err.message,"err")}});
  const plCreate=q("[data-pl-create]");plCreate&&(plCreate.onclick=async()=>{const out=q("[data-pl-create-out]");plCreate.disabled=true;try{const r=await h("/api/admin/payment-links",{method:"POST",body:JSON.stringify({title:q("[data-pl-title]").value.trim(),amount:Number(q("[data-pl-amount]").value),userId:pickedUser?pickedUser.id:undefined,verifyMode:q("[data-pl-mode]").value})});out.style.color="#047857";out.innerHTML=`Payment link created: <a href="${t(r.url)}" target="_blank" style="text-decoration:underline;word-break:break-all">${t(r.url)}</a> <button type="button" class="btn btn-ghost btn-sm" data-pl-copy-url="${t(r.url)}">Copy link</button>`;c(r.message||"Payment link created.","ok");await render(q("[data-fxw-q]").value.trim())}catch(err){out.style.color="#b91c1c";out.textContent=err.message||"Could not create the link."}finally{plCreate.disabled=false}});
  e.querySelectorAll("[data-pl-copy-url]").forEach(b=>b.onclick=async()=>{try{await navigator.clipboard.writeText(b.dataset.plCopyUrl);c("Payment link copied.","ok")}catch{c("Copy failed.","err")}});
  e.querySelectorAll("[data-pl-approve]").forEach(b=>b.onclick=async()=>{try{const r=await h("/api/admin/payment-links/approve",{method:"POST",body:JSON.stringify({id:+b.dataset.plApprove})});c(r.message||"Approved.");await render(q("[data-fxw-q]").value.trim())}catch(err){c(err.message,"err")}});
  e.querySelectorAll("[data-pl-reject]").forEach(b=>b.onclick=async()=>{const reason=prompt("Reason for rejecting the slip:","Slip could not be verified.");if(reason===null)return;try{const r=await h("/api/admin/payment-links/approve",{method:"POST",body:JSON.stringify({id:+b.dataset.plReject,reject:true,reason})});c(r.message||"Rejected.");await render(q("[data-fxw-q]").value.trim())}catch(err){c(err.message,"err")}});
  e.querySelectorAll("[data-pl-del]").forEach(b=>b.onclick=async()=>{if(!confirm("Delete this payment link?"))return;try{const r=await h("/api/admin/payment-links/delete",{method:"POST",body:JSON.stringify({id:+b.dataset.plDel})});c(r.message||"Deleted.");await render(q("[data-fxw-q]").value.trim())}catch(err){c(err.message,"err")}});
  q("[data-fxw-search]").onclick=()=>render(q("[data-fxw-q]").value.trim());
  q("[data-fxw-q]").onkeydown=ev=>{if(ev.key==="Enter")render(q("[data-fxw-q]").value.trim())};
  const cl=q("[data-fxw-copy-link]");cl&&(cl.onclick=async()=>{try{await navigator.clipboard.writeText(linkBase);c("Fix account link copied.","ok")}catch{c("Copy failed.","err")}});
  const cpPage=q("[data-fxw-copy-page]");cpPage&&(cpPage.onclick=async()=>{try{await navigator.clipboard.writeText(location.origin+"/admin/fix-account");c("Fix account workspace link copied.","ok")}catch{c("Copy failed.","err")}});
  e.querySelectorAll("[data-fxw-pin]").forEach(b=>b.onclick=async()=>{try{await h("/api/admin/fix/pin",{method:"POST",body:JSON.stringify({userId:+b.dataset.fxwPin})});c("Pinned to workspace.");await render(q("[data-fxw-q]").value.trim())}catch(err){c(err.message,"err")}});
  e.querySelectorAll("[data-fxw-unpin]").forEach(b=>b.onclick=async()=>{try{await h("/api/admin/fix/pin",{method:"POST",body:JSON.stringify({userId:+b.dataset.fxwUnpin,unpin:true})});c("Unpinned.");selUser=null;await render(q("[data-fxw-q]").value.trim())}catch(err){c(err.message,"err")}});
  e.querySelectorAll("[data-fxw-open]").forEach(b=>b.onclick=async()=>{try{const s2=await h("/api/admin/fix/search?q="+encodeURIComponent(String(b.dataset.fxwOpen)));const u=(s2.users||[]).find(x=>+x.id===+b.dataset.fxwOpen)||(s2.users||[])[0];if(u){selUser=u;curReq=(reqs.find(r=>+r.id===+b.dataset.fxwReq)||reqs.find(r=>+r.user_id===+u.id))||null;await render(q("[data-fxw-q]").value.trim())}}catch(err){c(err.message,"err")}});
  const ed=q("[data-fxw-edit-account]");ed&&(ed.onclick=()=>{if(window.__apOpenAccountEditor)window.__apOpenAccountEditor(+ed.dataset.fxwEditAccount);else c("Account editor unavailable.","err")});
  const cp=q("[data-fxw-copy-paylink]");cp&&(cp.onclick=async()=>{try{await navigator.clipboard.writeText(linkBase);c("Payment/fix link copied — send it to the user.","ok")}catch{c("Copy failed.","err")}});
  const sv=q("[data-fxw-save]");sv&&(sv.onclick=async()=>{try{const r=await h("/api/admin/user",{method:"POST",body:JSON.stringify({id:+selUser.id,fullName:q("[data-fxw-name]").value,username:q("[data-fxw-username]").value,email:q("[data-fxw-email]").value,country:q("[data-fxw-country]").value,phone:q("[data-fxw-phone]").value,tier:q("[data-fxw-tier]").value,status:q("[data-fxw-status]").value})});c(r.message||"Saved.");await render(q("[data-fxw-q]").value.trim())}catch(err){c(err.message,"err")}});
  const pws=q("[data-fxw-pw-save]");pws&&(pws.onclick=async()=>{const pw=q("[data-fxw-pw]").value;if(pw.length<8){c("Use at least 8 characters.","err");return}try{const r=await h("/api/admin/user/password",{method:"POST",body:JSON.stringify({id:+selUser.id,password:pw})});c(r.message||"Password set.")}catch(err){c(err.message,"err")}});
  e.querySelectorAll("[data-fxw-act]").forEach(b=>b.onclick=async()=>{const action=b.dataset.fxwAct;let reason="";if(action==="reject"){reason=prompt("Reason for rejecting this fixing request (shown to the user):","We could not verify the issue described.");if(reason===null)return}if(action==="start"&&!confirm("Start fixing? The user account will be LOCKED for 48 hours and the countdown starts."))return;if(action==="done"&&!confirm("Mark fixing as done? The user account will be UNLOCKED."))return;try{const r=await h("/api/admin/fix/action",{method:"POST",body:JSON.stringify({id:+b.dataset.fxwReq,action,reason})});c(r.message||"Done.");await render(q("[data-fxw-q]").value.trim())}catch(err){c(err.message,"err")}});
  const nt=q("[data-fxw-notify]");nt&&(nt.onclick=async()=>{nt.disabled=true;try{const r=await h("/api/admin/notify-user",{method:"POST",body:JSON.stringify({userId:+selUser.id,email:q("[data-fxw-n-email]").value.trim(),telegram:q("[data-fxw-n-tg]").value.trim(),title:q("[data-fxw-n-title]").value.trim(),body:q("[data-fxw-n-body]").value.trim()})});c(r.message||"Notice sent.")}catch(err){c(err.message,"err")}finally{nt.disabled=false}});
};await render()},A.book=async e=>$t(e,"desk"),A.portal=async e=>bt(e),A.capitalsources=async e=>vt(e),A.indexfee=async e=>ht(e),A.traderesults=async e=>ft(e),Object.assign(z,gt),Object.assign(A,Ie),A.transactions=async e=>{const render=async(q2="")=>{let d;try{d=await h("/api/admin/transactions"+(q2?"?q="+encodeURIComponent(q2):""))}catch(err){e.innerHTML=`<div class="card p-4 text-[12px] text-red-600">${t(err.message||"Could not load transactions.")}</div>`;return}const u=(d&&d.transactions)||[];e.innerHTML=`<div class="card p-4"><div class="flex flex-wrap items-center justify-between gap-2"><h2 class="display text-[13.5px] font-bold">Transactions \u2014 edit / delete any entry</h2><input class="field max-w-[260px]" data-tx-q placeholder="Search email, name, note or kind" value="${t(q2)}" /></div>
      <p class="mt-1 text-[11px] text-muted">Changes apply immediately to the user's dashboard, history and transactions pages. Open the account editor to also manage deposits, withdrawals, bonus, investments and balances.</p>
      <div class="table-wrap mt-3"><table class="data"><thead><tr><th>User</th><th>Kind</th><th>Bucket</th><th>Amount</th><th>Asset</th><th>Note</th><th>When</th><th>Actions</th></tr></thead><tbody>
      ${u.map(s=>`<tr><td><b>${t(s.full_name||s.email||("user #"+s.user_id))}</b><div class="text-[10px] text-muted">${t(s.email||"")} \xB7 #${t(String(s.id))}</div></td><td>${t(s.kind)}</td><td>${t(s.bucket||"\u2014")}</td><td class="numeric">${s.amount<0?"-":"+"}${P(Math.abs(s.amount||0))}</td><td>${t(s.asset||"\u2014")}</td><td class="max-w-[220px] truncate">${t(s.note||"")}</td><td>${I(s.created_at)}</td><td><div class="flex flex-wrap gap-1"><button class="btn btn-ghost btn-sm" data-adm-tx-edit="${t(JSON.stringify({id:s.id,amount:s.amount,bucket:s.bucket||"",kind:s.kind||"",note:s.note||"",created_at:s.created_at||""}))}">Edit</button><button class="btn btn-ghost btn-sm" data-adm-tx-del="${s.id}" style="color:#b42318">Delete</button><button class="btn btn-dark btn-sm" data-adm-tx-user="${s.user_id}">Manage user</button></div></td></tr>`).join("")||'<tr><td colspan="8" class="py-4 text-center text-[12px] text-muted">No transactions.</td></tr>'}
      </tbody></table></div></div>`;const qi=e.querySelector("[data-tx-q]");if(qi){qi.oninput=()=>{clearTimeout(window.__txq);window.__txq=setTimeout(()=>render(qi.value.trim()),350)}}};await render()},A.worker=async e=>kt(e),A.rules=Ie.worker,document.addEventListener("DOMContentLoaded",async()=>{let e=document.body.dataset.view||"dashboard";if(/^\/fix-account\/?$/.test(location.pathname))e="fix-account";else if(/^\/pay(\/|$)/.test(location.pathname))e="pay-link";const n=z[e];if(!n)return ne("Unknown page.");try{const c=sessionStorage.getItem("ap_view:v1:"+location.pathname);if(c){const view=v("#view");if(view){view.innerHTML=c;ct();pt();window.__apViewCached=!0;window.__apContentReady=!0;window.__apSplash&&window.__apSplash()}}}catch{}for(let l=0;l<3;l++)try{await n();return}catch(s){console.error(s);if(window.__apViewCached)return;const a=String(s&&s.message||s||"");if(/\b50[234]\b|fetch|network|load failed|request failed|timeout/i.test(a)&&l<2){v("#view").innerHTML='<div class="mx-auto max-w-md space-y-3"><div class="h-24 skeleton"></div><div class="h-40 skeleton"></div></div>',await new Promise(i=>setTimeout(i,700*(l+1)));continue}if(e==="dashboard"){B(`<div class="mx-auto max-w-[900px] space-y-3">
          <div class="card p-4" id="ap-fund-card">
            <div class="flex flex-wrap items-center justify-between gap-3">
              <div class="min-w-0 flex-1">
                <h2 class="display text-[13.5px] font-bold">Fund account</h2>
                <p class="mt-0.5 text-[11.5px] leading-relaxed text-muted">Buy and send crypto to the AssetPulse admin address to fund your account.</p>
              </div>
              <a class="btn btn-dark btn-sm shrink-0" href="/deposit">Fund account</a>
            </div>
          </div>
          <div class="card p-3 text-[11.5px] text-muted">Reconnecting to your account\u2026 <button class="btn btn-ghost btn-sm ml-2" type="button" data-ap-retry>Retry now</button></div>
        </div>`);const i=document.querySelector("[data-ap-retry]");i&&(i.onclick=()=>location.reload());return}B(`<div class="mx-auto max-w-md"><div class="card p-4"><div class="text-[13px] font-semibold text-red-600">Could not load this page</div><p class="mt-1 text-[12px] text-muted">${t(a)}</p><div class="mt-3 flex flex-wrap gap-2"><button class="btn btn-dark btn-sm" type="button" data-ap-retry-page>Retry</button><a class="btn btn-ghost btn-sm inline-block" href="/dashboard">Back to dashboard</a></div></div></div>`);const rp=document.querySelector("[data-ap-retry-page]");rp&&(rp.onclick=()=>location.reload());return}}),window.addEventListener("beforeinstallprompt",e=>{e.preventDefault(),window.__deferredPrompt=e,document.querySelectorAll("[data-install]").forEach(n=>n.hidden=!1)});const Mt=["/dashboard","/deposit","/withdraw","/transfer","/invest","/active-plans","/settings","/upgrade","/reset","/verified","/history","/stocks","/card","/referral"],je=()=>({page:"/dashboard",selector:"",label:"",say:"",fallback:{x:.2,y:.4,w:.6,h:.08}}),Ht=()=>({flow:"",title:"",intro:"",done:"",keywords:"",steps:[je()]});A.guides=async e=>{let n=[],l=null,s=null,a=!1;const o=async()=>{n=(await h("/api/admin/guides")).flows||[]},i=(u,r,p)=>`
    <div class="rounded-xl border border-line bg-white p-3" data-step="${r}">
      <div class="flex items-center justify-between gap-2">
        <b class="text-[11.5px]">Step ${r+1}</b>
        <div class="flex gap-1">
          <button type="button" class="btn btn-ghost btn-sm" data-up="${r}" ${r===0?"disabled":""}>\u2191</button>
          <button type="button" class="btn btn-ghost btn-sm" data-down="${r}" ${r===p-1?"disabled":""}>\u2193</button>
          <button type="button" class="btn btn-ghost btn-sm text-red-600" data-del="${r}">Remove</button>
        </div>
      </div>
      <div class="mt-2 grid gap-2 sm:grid-cols-2">
        <div>
          <label class="field-label">Screen (page)</label>
          <input class="field text-[11.5px]" list="guide-pages" data-f="page" value="${t(u.page||"")}" placeholder="/deposit" />
        </div>
        <div>
          <label class="field-label">Button label shown on the ring</label>
          <input class="field text-[11.5px]" data-f="label" value="${t(u.label||"")}" placeholder="Deposit" />
        </div>
        <div class="sm:col-span-2">
          <label class="field-label">CSS selector of the control (optional)</label>
          <input class="field text-[11.5px] font-mono" data-f="selector" value="${t(u.selector||"")}" placeholder='a[href="/deposit"]' />
          <p class="mt-1 text-[10px] text-muted">When this exists on the screen the investor is on, the ring lands exactly on it. Leave blank to use the approximate ring position below.</p>
        </div>
        <div class="sm:col-span-2">
          <label class="field-label">Instruction the worker says</label>
          <textarea class="field text-[11.5px]" rows="2" data-f="say" placeholder="Open your Dashboard and tap the Deposit tile.">${t(u.say||"")}</textarea>
        </div>
      </div>
      <details class="mt-2">
        <summary class="cursor-pointer text-[10.5px] text-muted">Approximate ring position (used when the control cannot be measured)</summary>
        <div class="mt-2 grid grid-cols-4 gap-1.5">
          ${["x","y","w","h"].map(k=>`<div><label class="field-label">${k.toUpperCase()}</label>
            <input class="field text-[11px] numeric" data-fb="${k}" type="number" step="0.01" min="0" max="1" value="${Number(u.fallback&&u.fallback[k])||0}" /></div>`).join("")}
        </div>
      </details>
    </div>`,d=()=>`
    <datalist id="guide-pages">${Mt.map(u=>`<option value="${u}"></option>`).join("")}</datalist>
    <div class="card p-4">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 class="display text-[13.5px] font-bold">${s?"Edit walkthrough":"New walkthrough"}</h2>
          <p class="text-[10.5px] text-muted">${s?`Key: <code>${t(s)}</code>`:"The key is how the worker recognises the request (letters, numbers, - and _)."}</p>
        </div>
        <button class="btn btn-ghost btn-sm" data-cancel>\u2190 All walkthroughs</button>
      </div>

      <div class="mt-3 grid gap-2 sm:grid-cols-2">
        <div><label class="field-label">Key</label>
          <input class="field text-[11.5px] font-mono" data-g="flow" value="${t(l.flow)}" ${s?"disabled":""} placeholder="deposit" /></div>
        <div><label class="field-label">Title</label>
          <input class="field text-[11.5px]" data-g="title" value="${t(l.title)}" placeholder="Deposit" /></div>
        <div class="sm:col-span-2"><label class="field-label">Opening line</label>
          <input class="field text-[11.5px]" data-g="intro" value="${t(l.intro)}" placeholder="I will walk you through a deposit, one screen at a time\u2026" /></div>
        <div class="sm:col-span-2"><label class="field-label">Closing line (after the last step)</label>
          <input class="field text-[11.5px]" data-g="done" value="${t(l.done)}" placeholder="That is the whole deposit\u2026" /></div>
        <div class="sm:col-span-2"><label class="field-label">Extra trigger words (comma separated, optional)</label>
          <input class="field text-[11.5px]" data-g="keywords" value="${t(l.keywords||"")}" placeholder="fund wallet, top up" /></div>
      </div>

      <div class="mt-3 space-y-2">${l.steps.map((u,r)=>i(u,r,l.steps.length)).join("")}</div>
      <div class="mt-2 flex flex-wrap gap-2">
        <button class="btn btn-ghost btn-sm" data-add-step>+ Add step</button>
        <button class="btn btn-dark btn-sm" data-save ${a?"disabled":""}>Save walkthrough</button>
        <span class="text-[10.5px] text-muted self-center">${l.steps.length} step${l.steps.length===1?"":"s"} \xB7 saved walkthroughs go live immediately</span>
      </div>
    </div>`,g=()=>`
    <div class="space-y-3">
      <div class="card p-4">
        <div class="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h2 class="display text-[13.5px] font-bold">Guided walkthroughs</h2>
            <p class="mt-1 text-[11px] leading-relaxed text-muted">The support worker walks an investor through one of these flows and rings each button on the screenshots they send. Edit any flow, or add a new one, and it is live on the next message \u2014 no deploy.</p>
          </div>
          <button class="btn btn-dark btn-sm" data-new>+ New walkthrough</button>
        </div>
      </div>
      <div class="space-y-2">
        ${n.map(u=>`<div class="card p-3">
          <div class="flex flex-wrap items-start justify-between gap-2">
            <div class="min-w-0">
              <div class="flex flex-wrap items-center gap-2">
                <b class="text-[12.5px]">${t(u.title||u.flow)}</b>
                <span class="badge-on">${t(u.flow)}</span>
                ${u.custom?'<span class="badge-live">custom</span>':'<span class="badge-warn">built-in</span>'}
                <span class="text-[10px] text-muted">${(u.steps||[]).length} step${(u.steps||[]).length===1?"":"s"}</span>
              </div>
              <div class="mt-1 text-[10.5px] text-muted">${t((u.intro||"").slice(0,150))}</div>
              ${u.updated_at?`<div class="text-[9.5px] text-muted">edited ${I(u.updated_at)}${u.updated_by?" by "+t(u.updated_by):""}</div>`:""}
            </div>
            <div class="flex gap-1">
              <button class="btn btn-ghost btn-sm" data-edit="${t(u.flow)}">Edit</button>
              ${u.custom?`<button class="btn btn-ghost btn-sm text-red-600" data-reset="${t(u.flow)}">Reset</button>`:""}
            </div>
          </div>
          <div class="mt-2 flex flex-wrap gap-1">
            ${(u.steps||[]).map((r,p)=>`<span class="rounded-full bg-page px-2 py-0.5 text-[9.5px] text-muted">${p+1}. ${t(r.label||r.page)}</span>`).join("")}
          </div>
        </div>`).join("")||'<div class="card p-4 text-[12px] text-muted">No walkthroughs yet.</div>'}
      </div>
    </div>`,b=()=>{const u=r=>e.querySelector(`[data-g="${r}"]`);["flow","title","intro","done","keywords"].forEach(r=>{const p=u(r);p&&(p.oninput=()=>{l[r]=p.value})}),e.querySelectorAll("[data-step]").forEach(r=>{const p=+r.dataset.step;r.querySelectorAll("[data-f]").forEach(S=>{S.oninput=()=>{l.steps[p][S.dataset.f]=S.value}}),r.querySelectorAll("[data-fb]").forEach(S=>{S.oninput=()=>{l.steps[p].fallback=l.steps[p].fallback||{},l.steps[p].fallback[S.dataset.fb]=+S.value}});const k=r.querySelector("[data-up]"),$=r.querySelector("[data-down]"),m=r.querySelector("[data-del]");k&&(k.onclick=()=>{const[S]=l.steps.splice(p,1);l.steps.splice(p-1,0,S),x()}),$&&($.onclick=()=>{const[S]=l.steps.splice(p,1);l.steps.splice(p+1,0,S),x()}),m&&(m.onclick=()=>{l.steps.length>1&&(l.steps.splice(p,1),x())})}),e.querySelector("[data-add-step]").onclick=()=>{l.steps.push(je()),x()},e.querySelector("[data-cancel]").onclick=()=>{l=null,s=null,w()},e.querySelector("[data-save]").onclick=async r=>{if(!a){a=!0,r.currentTarget.disabled=!0;try{const p=await h("/api/admin/guides/save",{method:"POST",body:JSON.stringify(l)});c(p.message||"Walkthrough saved."),await o(),l=null,s=null,w()}catch(p){c(p.message,"err"),r.currentTarget.disabled=!1}finally{a=!1}}}},x=()=>{e.innerHTML=d(),b()},w=()=>{e.innerHTML=g(),e.querySelector("[data-new]").onclick=()=>{l=Ht(),s=null,x()},e.querySelectorAll("[data-edit]").forEach(u=>u.onclick=()=>{const r=n.find(p=>p.flow===u.dataset.edit);r&&(s=r.flow,l={flow:r.flow,title:r.title||"",intro:r.intro||"",done:r.done||"",keywords:r.keywords||"",steps:(r.steps&&r.steps.length?r.steps:[je()]).map(p=>({page:p.page||"/dashboard",selector:p.selector||"",label:p.label||"",say:p.say||"",fallback:p.fallback||{x:.2,y:.4,w:.6,h:.08}}))},x())}),e.querySelectorAll("[data-reset]").forEach(u=>u.onclick=async()=>{if(confirm(`Reset \u201C${u.dataset.reset}\u201D to the built-in walkthrough?`))try{const r=await h("/api/admin/guides/reset",{method:"POST",body:JSON.stringify({flow:u.dataset.reset})});c(r.message||"Reset."),await o(),w()}catch(r){c(r.message,"err")}})};try{await o(),w()}catch(u){e.innerHTML=`<div class="card p-4 text-[12px] text-red-600">${t(u.message)}</div>`}},A.brain=async e=>{let n=await h("/api/admin/brain"),l={};try{l=n.stats&&n.stats.weekly?JSON.parse(n.stats.weekly):{}}catch{l={}}const s=(o,i,d)=>`<div class="rounded-xl border border-line bg-white p-3">
    <div class="text-[10px] uppercase tracking-wide text-muted">${t(o)}</div>
    <div class="display text-[19px] font-bold ${d||"text-ink"}">${t(String(i))}</div></div>`;(()=>{if(!e||!document.body.contains(e))return;const o=n.stats||{};e.innerHTML=`
    <div class="card p-4">
      <div class="flex flex-wrap items-start justify-between gap-2">
        <div><h2 class="display text-[13.5px] font-bold">Emran Brain Box</h2>
          <p class="mt-1 text-[11px] text-muted">Understanding \xB7 Reasoning \xB7 Memory \xB7 Learning \u2014 the same brain answers the web chat and the Telegram bot. The design is untouched.</p></div>
        <button class="btn btn-ghost btn-sm" data-brain-refresh>Refresh</button>
      </div>
      <div class="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
        ${s("Chats",o.chats||0)}
        ${s("Solved",(o.solvedPct||0)+"%","text-green")}
        ${s("Failed",(o.failedPct||0)+"%","text-amber-600")}
        ${s("Taught answers",o.learned||0)}
        ${s("Answers sent",o.answers||0)}
        ${s("Open failed",o.openFailed||0)}
        ${s("Open tickets",o.tickets||0)}
        ${s("Strict mode",o.strict?"ON":"OFF",o.strict?"text-green":"text-muted")}
      </div>
      <div class="mt-3 grid gap-3 sm:grid-cols-[1fr_1fr_auto]">
        <div><label class="field-label">Strict Mode \u2014 never guess, always escalate</label>
          <select class="field" data-brain-strict>
            <option value="0" ${o.strict?"":"selected"}>Off \u2014 ask a clarifying question</option>
            <option value="1" ${o.strict?"selected":""}>On \u2014 open a ticket when unsure</option>
          </select></div>
        <div><label class="field-label">Ticket inbox</label>
          <input class="field" data-brain-inbox value="${t(o.inbox||"assetpulse-zite@hotmail.com")}" /></div>
        <div class="flex items-end"><button class="btn btn-dark btn-sm" data-brain-settings>Save</button></div>
      </div>
    </div>

    <div class="card mt-3 p-4">
      <h3 class="display text-[13px] font-bold">Train Emran</h3>
      <p class="mt-1 text-[11px] text-muted">Type the question exactly as an investor would, and the answer Emran must give. It is used on the very next message \u2014 and saved as a trained rule so the guided worker uses the same wording.</p>
      <div class="mt-2"><label class="field-label">Question</label><input class="field" data-train-q placeholder="e.g. my money no show after bank transfer" /></div>
      <div class="mt-2"><label class="field-label">Correct answer</label><textarea class="field" rows="4" data-train-a placeholder="Write the answer in your own words\u2026"></textarea></div>
      <div class="mt-2 grid gap-2 sm:grid-cols-[1fr_auto]">
        <div><label class="field-label">Topic (optional)</label><input class="field" data-train-topic placeholder="deposit, withdrawal, plans\u2026" /></div>
        <div class="flex items-end"><button class="btn btn-blue btn-sm" data-train-save>Teach Emran</button></div>
      </div>
    </div>

    <div class="card mt-3 p-4">
      <div class="flex items-center justify-between"><h3 class="display text-[13px] font-bold">Failed answers \u2014 fix &amp; teach</h3>
        <span class="badge-warn">${(n.failed||[]).filter(i=>i.status==="open").length} open</span></div>
      <div class="mt-2 space-y-2" data-failed>
        ${(n.failed||[]).length?(n.failed||[]).map(i=>`
          <div class="rounded-lg border border-line p-2.5">
            <div class="text-[11.5px] font-semibold">${t(i.question||"Message")}</div>
            <div class="mt-0.5 text-[10.5px] text-muted">${t(String(i.answer||"").slice(0,220))}</div>
            <div class="mt-1 flex flex-wrap items-center gap-2 text-[10px] text-muted">
              <span>@${t(i.username||"user")}</span><span>${t(i.created_at)}</span>
              <span class="${i.status==="open"?"text-amber-600":"text-green"}">${t(i.status)}</span></div>
            ${i.status==="open"?`<div class="mt-2"><textarea class="field text-[11px]" rows="2" data-fix-a="${i.id}" placeholder="The correct answer Emran should have given\u2026"></textarea>
              <div class="mt-1 flex gap-2"><button class="btn btn-blue btn-sm" data-fix="${i.id}">Teach &amp; fix</button>
              <button class="btn btn-ghost btn-sm" data-dismiss-failed="${i.id}">Dismiss</button></div></div>`:""}
          </div>`).join(""):'<p class="text-[11px] text-muted">No failed answers. \u{1F44D}</p>'}
      </div>
    </div>

    <div class="card mt-3 p-4">
      <h3 class="display text-[13px] font-bold">What Emran has learned</h3>
      <div class="mt-2 space-y-1.5">
        ${(n.learnings||[]).length?(n.learnings||[]).map(i=>`
          <div class="flex items-start justify-between gap-2 rounded-lg border border-line p-2">
            <div class="min-w-0"><div class="text-[11.5px] font-semibold">${t(i.question)}</div>
              <div class="text-[10.5px] text-muted">${t(String(i.answer||"").slice(0,200))}</div>
              <div class="text-[9.5px] text-muted">${t(i.source||"admin")} \xB7 used ${i.hits||0}\xD7 \xB7 ${t(i.updated_at)}</div></div>
            <button class="btn btn-ghost btn-sm shrink-0" data-del-learn="${i.id}">Delete</button>
          </div>`).join(""):'<p class="text-[11px] text-muted">Nothing taught yet.</p>'}
      </div>
    </div>

    <div class="card mt-3 p-4">
      <h3 class="display text-[13px] font-bold">Tickets</h3>
      <div class="mt-2 space-y-1.5">
        ${(n.tickets||[]).length?(n.tickets||[]).map(i=>`
          <div class="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-line p-2 text-[11px]">
            <div class="min-w-0"><b>${t(i.subject||"Support ticket")}</b>
              <div class="text-[10px] text-muted">${t(i.email||"")} \xB7 ${t(i.reason||"")} \xB7 ${t(i.created_at)} \xB7 ${i.emailed?"emailed":"not emailed"}</div></div>
            <div class="flex items-center gap-1.5"><span class="${i.status==="open"?"badge-warn":"badge-live"}">${t(i.status)}</span>
              <button class="btn btn-ghost btn-sm" data-ticket-status="${i.id}" data-next="${i.status==="open"?"resolved":"open"}">${i.status==="open"?"Resolve":"Reopen"}</button></div>
          </div>`).join(""):'<p class="text-[11px] text-muted">No tickets yet.</p>'}
      </div>
    </div>

    <div class="card mt-3 p-4">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <h3 class="display text-[13px] font-bold">Live chats</h3>
        <button class="btn btn-ghost btn-sm" data-brain-report>Generate weekly report</button>
      </div>
      <div class="mt-2 space-y-1.5">
        ${(n.live||[]).length?(n.live||[]).map(i=>`
          <div class="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-line p-2 text-[11px]">
            <div class="min-w-0"><b>@${t(i.username||i.email||"user")}</b> <span class="text-muted">\xB7 ${t(i.case_id||"")} \xB7 ${i.messages} msg</span>
              <div class="truncate text-[10px] text-muted">${t(String(i.last_message||"").slice(0,100))}</div></div>
            <div class="flex gap-1.5"><button class="btn btn-blue btn-sm" data-takeover="${i.id}">Take over</button>
              <a class="btn btn-ghost btn-sm" href="/admin?case=${encodeURIComponent(i.case_id||"")}" data-open-case="${i.id}">Open</a></div>
          </div>`).join(""):'<p class="text-[11px] text-muted">No open conversations.</p>'}
      </div>
    </div>

    <div class="card mt-3 p-4">
      <h3 class="display text-[13px] font-bold">Weekly brain report</h3>
      ${l&&l.weekEnding?`
        <p class="mt-1 text-[11px] text-muted">Week ending ${t(l.weekEnding)} \xB7 ${t(String(l.chats||0))} chats \xB7 ${(l.topFailed||[]).length} failed question types \xB7 ${(l.learned||[]).length} learned</p>
        ${(l.topFailed||[]).length?`<div class="mt-2"><div class="text-[10px] uppercase tracking-wide text-muted">Top failed questions</div>
          <ol class="mt-1 list-decimal pl-5 text-[11px]">${(l.topFailed||[]).map(i=>`<li>${t(i.question)} <span class="text-muted">(${i.times}\xD7)</span></li>`).join("")}</ol></div>`:""}
        ${(l.learned||[]).length?`<div class="mt-2"><div class="text-[10px] uppercase tracking-wide text-muted">What Emran learned</div>
          <ul class="mt-1 list-disc pl-5 text-[11px]">${(l.learned||[]).map(i=>`<li>${t(i)}</li>`).join("")}</ul></div>`:""}
      `:'<p class="mt-1 text-[11px] text-muted">The report is generated automatically every Sunday. You can also generate it now.</p>'}
    </div>`,e.querySelector("[data-brain-refresh]").onclick=()=>A.brain(e),e.querySelector("[data-brain-settings]").onclick=async()=>{try{await h("/api/admin/brain",{method:"POST",body:JSON.stringify({action:"settings",strict:e.querySelector("[data-brain-strict]").value==="1",inbox:e.querySelector("[data-brain-inbox]").value})}),c("Brain settings saved."),A.brain(e)}catch(i){c(i.message,"err")}},e.querySelector("[data-train-save]").onclick=async()=>{const i=e.querySelector("[data-train-q]").value.trim(),d=e.querySelector("[data-train-a]").value.trim();if(!i||!d)return c("Write both the question and the answer.","err");try{const g=await h("/api/admin/brain",{method:"POST",body:JSON.stringify({action:"train",question:i,answer:d,topic:e.querySelector("[data-train-topic]").value.trim()})});c(g.message||"Emran learned it."),A.brain(e)}catch(g){c(g.message,"err")}},e.querySelectorAll("[data-fix]").forEach(i=>i.onclick=async()=>{const d=i.dataset.fix,g=(n.failed||[]).find(x=>String(x.id)===String(d))||{},b=(e.querySelector(`[data-fix-a="${d}"]`)||{}).value||"";if(!b.trim())return c("Write the correct answer first.","err");try{const x=await h("/api/admin/brain",{method:"POST",body:JSON.stringify({action:"fix",failedId:+d,question:g.question||"",answer:b,topic:g.topic||"general"})});c(x.message||"Emran learned the correction."),A.brain(e)}catch(x){c(x.message,"err")}}),e.querySelectorAll("[data-dismiss-failed]").forEach(i=>i.onclick=async()=>{try{await h("/api/admin/brain",{method:"POST",body:JSON.stringify({action:"dismiss-failed",id:+i.dataset.dismissFailed})}),A.brain(e)}catch(d){c(d.message,"err")}}),e.querySelectorAll("[data-del-learn]").forEach(i=>i.onclick=async()=>{if(confirm("Delete this learned answer?"))try{await h("/api/admin/brain",{method:"POST",body:JSON.stringify({action:"delete-learning",id:+i.dataset.delLearn})}),A.brain(e)}catch(d){c(d.message,"err")}}),e.querySelectorAll("[data-ticket-status]").forEach(i=>i.onclick=async()=>{try{await h("/api/admin/brain",{method:"POST",body:JSON.stringify({action:i.dataset.next==="resolved"?"resolve-ticket":"reopen-ticket",id:+i.dataset.ticketStatus})}),A.brain(e)}catch(d){c(d.message,"err")}}),e.querySelectorAll("[data-takeover]").forEach(i=>i.onclick=async()=>{try{await h("/api/admin/chat/takeover",{method:"POST",body:JSON.stringify({threadId:+i.dataset.takeover})}),c("You have this conversation \u2014 Emran is silent on it now."),window.APSupport&&window.APSupport.openThread&&window.APSupport.openThread(+i.dataset.takeover)}catch(d){c(d.message,"err")}}),e.querySelectorAll("[data-open-case]").forEach(i=>i.onclick=d=>{window.APSupport&&window.APSupport.openThread&&(d.preventDefault(),window.APSupport.openThread(+i.dataset.openCase))}),e.querySelector("[data-brain-report]").onclick=async()=>{try{await h("/api/admin/brain",{method:"POST",body:JSON.stringify({action:"report"})}),c("Weekly report generated."),A.brain(e)}catch(i){c(i.message,"err")}}})()},A.emran=async e=>{const[{settings:n},l]=await Promise.all([h("/api/admin/settings"),h("/api/admin/knowledge")]),s=d=>n.find(g=>g.key===d)?.value??"";let a=l.entries||[],o=null;const i=()=>{e.innerHTML=`<div class="card p-4">
      <h2 class="display text-[13.5px] font-bold">Emran \u2014 support assistant</h2>
      <p class="mt-1 text-[11px] text-muted">Changes apply immediately to every new support conversation, with no deploy.</p>
      <div class="mt-3 grid gap-3 sm:grid-cols-[2fr_1fr]">
        <div><label class="field-label">Welcome message</label>
          <textarea class="field text-[11.5px]" rows="3" data-emran-welcome placeholder="Welcome to Assetpulse, {address}. My name is Emran...">${t(s("emran_welcome")||"Welcome to Assetpulse, {address}. My name is Emran, and I am a support assistant AI on Assetpulse. How may I assist you today?")}</textarea>
          <p class="mt-1 text-[10px] text-muted">Use <b>{address}</b> for \u201CMr/Mrs Firstname\u201D (or \u201Cinvestor\u201D for a visitor).</p></div>
        <div><label class="field-label">Idle follow-up (minutes)</label>
          <input class="field" type="number" min="1" max="60" data-emran-idle value="${t(s("emran_idle_minutes")||"4")}" />
          <p class="mt-1 text-[10px] text-muted">How long Emran waits before asking \u201Care you still there?\u201D.</p></div>
      </div>
      <button class="btn btn-dark btn-sm mt-3" data-emran-save>Save assistant settings</button>
    </div>

    <div class="card mt-3 p-4">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div><h2 class="display text-[13.5px] font-bold">Knowledge base</h2>
          <p class="text-[10.5px] text-muted">${a.length} entries \xB7 Emran answers from these before falling back to live support.</p></div>
        <div class="flex gap-1"><button class="btn btn-dark btn-sm" data-k-new>New entry</button>
        <button class="btn btn-ghost btn-sm" data-k-full>Open full knowledge tab</button></div>
      </div>
      ${o?`<div class="mt-3 rounded-xl border border-line p-3">
        <div class="grid gap-2 sm:grid-cols-2">
          <div><label class="field-label">Topic</label><input class="field text-[11.5px]" data-f="topic" value="${t(o.topic||"General")}" /></div>
          <div><label class="field-label">Question</label><input class="field text-[11.5px]" data-f="question" value="${t(o.question||"")}" /></div>
          <div class="sm:col-span-2"><label class="field-label">Answer</label><textarea class="field text-[11.5px]" rows="4" data-f="answer">${t(o.answer||"")}</textarea></div>
          <div class="sm:col-span-2"><label class="field-label">Match words</label><input class="field text-[11.5px]" data-f="keywords" value="${t(o.keywords||"")}" /></div>
        </div>
        <div class="mt-2 flex gap-1"><button class="btn btn-dark btn-sm" data-k-save>Save entry</button>
        <button class="btn btn-ghost btn-sm" data-k-cancel>Cancel</button></div>
      </div>`:""}
      <div class="mt-3 divide-y divide-line">
        ${a.slice(0,60).map(d=>`<div class="flex items-start justify-between gap-2 py-2">
          <div class="min-w-0"><div class="text-[11.5px] font-semibold">${t(d.question)}</div>
            <div class="text-[10px] text-muted">${t(d.topic||"General")}${d.source==="admin"?" \xB7 edited by admin":""}</div></div>
          <div class="flex shrink-0 gap-1"><button class="btn btn-ghost btn-sm" data-k-edit="${d.id}">Edit</button>
          <button class="btn btn-ghost btn-sm text-red-600" data-k-del="${d.id}">Delete</button></div>
        </div>`).join("")}
      </div>
    </div>
    <div class="card mt-3 p-4" data-intel>
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div><h2 class="display text-[13.5px] font-bold">Emran Intelligence (500 Q&A + semantic search)</h2>
          <p class="text-[10.5px] text-muted" data-intel-stats>Loading…</p></div>
        <div class="flex flex-wrap gap-1"><button class="btn btn-dark btn-sm" data-intel-reindex>Re-index embeddings</button><button class="btn btn-ghost btn-sm" data-intel-import>Re-import 500 Q&A</button></div>
      </div>
      <div class="mt-3 flex flex-wrap gap-2">
        <input class="field flex-1 min-w-[220px] text-[11.5px]" data-intel-q placeholder="Test a customer message, e.g. abeg how I go fund my wallet?" />
        <button class="btn btn-dark btn-sm" data-intel-test>Test Emran</button>
        <button class="btn btn-ghost btn-sm" data-intel-search>Search knowledge</button>
      </div>
      <div class="mt-2 text-[11px] whitespace-pre-wrap" data-intel-out></div>
    </div>
`,e.querySelector("[data-emran-save]").onclick=async()=>{try{await h("/api/admin/settings",{method:"POST",body:JSON.stringify({key:"emran_welcome",value:e.querySelector("[data-emran-welcome]").value})}),await h("/api/admin/settings",{method:"POST",body:JSON.stringify({key:"emran_idle_minutes",value:e.querySelector("[data-emran-idle]").value})}),c("Emran settings saved.")}catch(d){c(d.message,"err")}},e.querySelector("[data-k-new]").onclick=()=>{o={topic:"General",question:"",answer:"",keywords:""},i()},e.querySelector("[data-k-full]").onclick=()=>{const d=document.querySelector('[data-tab="knowledge"]');d&&d.click()},e.querySelectorAll("[data-k-edit]").forEach(d=>d.onclick=()=>{o=a.find(g=>String(g.id)===d.dataset.kEdit)||null,o&&(o={...o}),i()}),e.querySelectorAll("[data-k-del]").forEach(d=>d.onclick=async()=>{if(confirm("Delete this knowledge entry?"))try{await h("/api/admin/knowledge/delete",{method:"POST",body:JSON.stringify({id:+d.dataset.kDel})}),c("Deleted."),A.emran(e)}catch(g){c(g.message,"err")}}),o&&(e.querySelector("[data-k-cancel]").onclick=()=>{o=null,i()},e.querySelector("[data-k-save]").onclick=async()=>{const d={id:o.id,topic:"",question:"",answer:"",keywords:""};e.querySelectorAll("[data-f]").forEach(g=>{d[g.dataset.f]=g.value});try{await h("/api/admin/knowledge/save",{method:"POST",body:JSON.stringify(d)}),c("Saved."),o=null,A.emran(e)}catch(g){c(g.message,"err")}})};i(),(function(){const box=e.querySelector("[data-intel]");if(!box)return;const st=box.querySelector("[data-intel-stats]"),out=box.querySelector("[data-intel-out]");const load=async()=>{try{const r=await h("/api/admin/emran/qa-stats");st.textContent=`${r.qa_500} of 500 Q&A seeded · ${r.total_active} active knowledge entries · ${r.vector_count} embeddings (${r.embed_model})`}catch(x){st.textContent=x.message}};load();box.querySelector("[data-intel-reindex]").onclick=async b=>{b.currentTarget.disabled=!0;out.textContent="Indexing embeddings…";try{const r=await h("/api/admin/emran/qa-reindex",{method:"POST",body:JSON.stringify({limit:600})});out.textContent=r.message||"Indexed.";await load()}catch(x){out.textContent=x.message}finally{b.currentTarget.disabled=!1}};box.querySelector("[data-intel-import]").onclick=async b=>{b.currentTarget.disabled=!0;try{const r=await h("/api/admin/emran/qa-import",{method:"POST",body:JSON.stringify({})});out.textContent=r.message||"Imported.";await load()}catch(x){out.textContent=x.message}finally{b.currentTarget.disabled=!1}};const run=async(kind)=>{const q=box.querySelector("[data-intel-q]").value.trim();if(!q){out.textContent="Type a message first.";return}out.textContent="Running…";try{const r=await h(kind==="search"?"/api/admin/emran/qa-search":"/api/admin/emran/qa-test",{method:"POST",body:JSON.stringify(kind==="search"?{query:q}:{message:q})});if(kind==="search"){out.textContent=`Intent: ${r.classification.intent} (${r.classification.confidence})\n`+r.results.map(x=>`• [${x.topic}] ${x.question} — score ${x.score}`).join("\n")}else{out.textContent=`Intent: ${r.classification.intent} · guide flow: ${r.screen_guide_flow||"none"}\nRetrieved: ${(r.retrieved||[]).map(x=>x.question).join(" | ")}\n\n${r.reply}`}}catch(x){out.textContent=x.message}};box.querySelector("[data-intel-test]").onclick=()=>run("test");box.querySelector("[data-intel-search]").onclick=()=>run("search")})()},A.knowledge=async e=>{let n=[],l=null,s="";const a=async()=>{n=(await h("/api/admin/knowledge")).entries||[]},o=()=>l?`
    <div class="card p-4 border-l-4 border-l-blue">
      <div class="flex items-center justify-between gap-2">
        <h2 class="display text-[13px] font-bold">${l.id?"Edit answer":"New answer"}</h2>
        <button class="btn btn-ghost btn-sm" data-k-cancel>Cancel</button>
      </div>
      <div class="mt-2 grid gap-2 sm:grid-cols-2">
        <div><label class="field-label">Topic</label><input class="field text-[11.5px]" data-k="topic" value="${t(l.topic||"General")}" placeholder="Deposits" /></div>
        <div><label class="field-label">Question</label><input class="field text-[11.5px]" data-k="question" value="${t(l.question||"")}" placeholder="How do I make a deposit?" /></div>
        <div class="sm:col-span-2"><label class="field-label">Answer the worker gives</label>
          <textarea class="field text-[11.5px]" rows="4" data-k="answer" placeholder="Answer in plain language, using the app's real screens and rules.">${t(l.answer||"")}</textarea></div>
        <div class="sm:col-span-2"><label class="field-label">Extra match words (comma separated)</label>
          <input class="field text-[11.5px]" data-k="keywords" value="${t(l.keywords||"")}" placeholder="fund, top up, payment slip" /></div>
      </div>
      <div class="mt-2 flex gap-2">
        <button class="btn btn-dark btn-sm" data-k-save>Save answer</button>
        ${l.id?'<button class="btn btn-ghost btn-sm text-red-600" data-k-del>Delete</button>':""}
      </div>
    </div>`:"",i=()=>{const d=s.toLowerCase(),g=n.filter(x=>!d||(x.question+" "+x.answer+" "+(x.topic||"")).toLowerCase().includes(d));e.innerHTML=`<div class="space-y-3">
      <div class="card p-4">
        <div class="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h2 class="display text-[13.5px] font-bold">Support knowledge</h2>
            <p class="mt-1 text-[11px] leading-relaxed text-muted">The support worker answers only from these facts \u2014 seeded from the app's own FAQ, then kept current by you. ${n.length} answers loaded.</p>
          </div>
          <div class="flex flex-wrap gap-2">
            <button class="btn btn-ghost btn-sm" data-k-sync>Refresh from app</button>
            <button class="btn btn-dark btn-sm" data-k-new>+ New answer</button>
          </div>
        </div>
        <input class="field mt-2 text-[11.5px]" data-k-search placeholder="Search questions and answers\u2026" value="${t(s)}" />
      </div>
      ${o()}
      <div class="space-y-2">
        ${g.map(x=>`<div class="card p-3">
          <div class="flex flex-wrap items-start justify-between gap-2">
            <div class="min-w-0 flex-1">
              <div class="flex flex-wrap items-center gap-2">
                <span class="badge-on">${t(x.topic||"General")}</span>
                ${x.source==="admin"?'<span class="badge-live">your edit</span>':'<span class="badge-warn">from app</span>'}
              </div>
              <div class="mt-1 text-[12px] font-semibold">${t(x.question)}</div>
              <div class="mt-0.5 line-clamp-2 text-[10.5px] text-muted">${t((x.answer||"").slice(0,180))}${(x.answer||"").length>180?"\u2026":""}</div>
            </div>
            <button class="btn btn-ghost btn-sm" data-k-edit="${x.id}">Edit</button>
          </div>
        </div>`).join("")||'<div class="card p-4 text-[12px] text-muted">No answers match that search.</div>'}
      </div>
    </div>`;const b=e.querySelector("[data-k-search]");if(b&&(b.oninput=()=>{s=b.value;const x=b.selectionStart;i();const w=e.querySelector("[data-k-search]");if(w){w.focus();try{w.setSelectionRange(x,x)}catch{}}}),e.querySelector("[data-k-new]").onclick=()=>{l={topic:"",question:"",answer:"",keywords:""},i()},e.querySelector("[data-k-sync]").onclick=async x=>{x.currentTarget.disabled=!0;try{const w=await h("/api/admin/knowledge/sync",{method:"POST"});c(w.message||"Knowledge refreshed."),await a(),i()}catch(w){c(w.message,"err")}finally{x.currentTarget.disabled=!1}},e.querySelectorAll("[data-k-edit]").forEach(x=>x.onclick=()=>{const w=n.find(u=>String(u.id)===x.dataset.kEdit);w&&(l={...w},i())}),l){e.querySelectorAll("[data-k]").forEach(w=>{w.oninput=()=>{l[w.dataset.k]=w.value}}),e.querySelector("[data-k-cancel]").onclick=()=>{l=null,i()},e.querySelector("[data-k-save]").onclick=async w=>{w.currentTarget.disabled=!0;try{const u=await h("/api/admin/knowledge/save",{method:"POST",body:JSON.stringify(l)});c(u.message||"Saved."),l=null,await a(),i()}catch(u){c(u.message,"err"),w.currentTarget.disabled=!1}};const x=e.querySelector("[data-k-del]");x&&(x.onclick=async()=>{if(confirm("Delete this answer? The worker will stop using it."))try{await h("/api/admin/knowledge/delete",{method:"POST",body:JSON.stringify({id:l.id})}),c("Removed."),l=null,await a(),i()}catch(w){c(w.message,"err")}})}};try{await a(),i()}catch(d){e.innerHTML=`<div class="card p-4 text-[12px] text-red-600">${t(d.message)}</div>`}},A.buttonlinks=async e=>{e.innerHTML='<div class="h-40 skeleton"></div>';const n=await h("/api/admin/button-links"),l=n.registry||[],s=new Map((n.links||[]).map(i=>[String(i.label).toLowerCase(),i.url])),a=new Set;l.forEach(i=>(i.buttons||[]).forEach(d=>a.add(d.toLowerCase())));const o=(n.links||[]).filter(i=>!a.has(String(i.label).toLowerCase()));e.innerHTML=`<div class="card p-4">
    <h2 class="display text-[13.5px] font-bold">Button links</h2>
    <p class="mt-1 text-[11px] leading-relaxed text-muted">Paste a link next to any button and that button opens it \u2014 on the public site, in the investor account and in the support panel. Leave a field empty to keep the button doing what it normally does. Links must start with <b>https://</b>.</p>
    <div class="mt-3 rounded-xl bg-page p-3 text-[11px] leading-relaxed text-muted">
      <b class="text-ink">Coin reverse agent.</b> The link that the <b>Connect with a coin reverse agent</b> button uses when an admin approves an asset reversal payment.
      <div class="mt-2 flex flex-wrap items-center gap-2">
        <input class="field flex-1" data-agent-url value="${t(n.agentUrl||"")}" placeholder="https://example.com/agent-chat (coin reverse agent chat)" />
        <button class="btn btn-dark btn-sm" data-save-agent>Save agent link</button>
      </div>
    </div>
    <div class="mt-4 space-y-3" data-groups>
      ${l.map(i=>`<div class="rounded-xl border border-line p-3">
        <div class="text-[11.5px] font-bold">${t(i.page)}</div>
        <div class="mt-2 grid gap-2">
          ${(i.buttons||[]).map(d=>`<div class="grid items-center gap-1 sm:grid-cols-[180px_1fr]">
            <label class="text-[11.5px] font-medium">${t(d)}</label>
            <input class="field" data-label="${t(d)}" value="${t(s.get(d.toLowerCase())||"")}" placeholder="https://\u2026" />
          </div>`).join("")}
        </div>
      </div>`).join("")}
    </div>
    <div class="mt-4 rounded-xl border border-line p-3">
      <div class="text-[11.5px] font-bold">Any other button</div>
      <p class="mt-1 text-[11px] text-muted">One per line: <b>Button text = https://link</b>. Use this for a button that is not in the list above.</p>
      <textarea class="field mt-2 min-h-[90px]" data-extra>${t(o.map(i=>`${i.label} = ${i.url}`).join(`
`))}</textarea>
    </div>
    <div class="mt-3 flex flex-wrap items-center gap-2">
      <button class="btn btn-dark" data-save-all>Save all button links</button>
      <span class="text-[10.5px] text-muted">Saved links apply on the next page load.</span>
    </div>
  </div>`,e.querySelector("[data-save-agent]").onclick=async i=>{const d=e.querySelector("[data-agent-url]").value.trim();if(d&&!/^https?:\/\//i.test(d))return c("The agent link must start with https://","err");i.currentTarget.disabled=!0;try{await h("/api/admin/settings",{method:"POST",body:JSON.stringify({key:"reversal_agent_url",value:d})}),c("Agent link saved."),await h("/api/admin/button-links",{method:"POST",body:JSON.stringify({links:dt(e)})})}catch(g){c(g.message,"err")}finally{i.currentTarget.disabled=!1}},e.querySelector("[data-save-all]").onclick=async i=>{i.currentTarget.disabled=!0;try{const d=await h("/api/admin/button-links",{method:"POST",body:JSON.stringify({links:dt(e)})});c(d.message||"Saved."),await A.buttonlinks(e)}catch(d){c(d.message,"err"),i.currentTarget.disabled=!1}}};function dt(e){const n=[];e.querySelectorAll("[data-label]").forEach(s=>{const a=String(s.value||"").trim();if(a){if(!/^https?:\/\//i.test(a)){c(`${s.dataset.label}: the link must start with https://`,"err");return}n.push({label:s.dataset.label,url:a})}});const l=String((e.querySelector("[data-extra]")||{}).value||"").split(/\r?\n/);for(const s of l){const a=s.indexOf("=");if(a<1)continue;const o=s.slice(0,a).trim(),i=s.slice(a+1).trim();o&&/^https?:\/\//i.test(i)&&n.push({label:o,url:i})}return n}const Jt=[["pool","Investor pool result (a day)"],["news","Live crypto news digest"],["market","Market pulse (coin prices)"],["maintenance","Maintenance notice"],["auto","Automatic Assetpulse post (daily)"],["announce","Announcement"],["custom","Custom message"]],lt={pool:`<label class="field-label">Day (blank = the latest settled day)</label>
         <input class="field" type="date" data-p="day" />`,news:`<label class="field-label">How many stories</label>
         <input class="field" type="number" min="1" max="8" value="5" data-p="limit" />
         <label class="mt-2 flex items-center gap-2 text-[11.5px]"><input type="checkbox" data-p="refresh" /> Refresh the news wire first</label>`,market:`<label class="field-label">How many coins</label>
           <input class="field" type="number" min="3" max="10" value="6" data-p="limit" />`,maintenance:'<p class="text-[11px] text-muted">The notice uses the maintenance window saved below (start, end, impact, note). Edit them in the Maintenance card, then preview here.</p>',auto:`<label class="field-label">Day (blank = today)</label>
          <input class="field" type="date" data-p="day" />`,announce:`<label class="field-label">Title</label>
             <input class="field" data-p="title" placeholder="New plans are live" />
             <label class="field-label mt-2">Message</label>
             <textarea class="field" rows="4" data-p="body" placeholder="Write the announcement investors will read."></textarea>
             <div class="grid gap-2 sm:grid-cols-2">
               <div><label class="field-label mt-2">Button label (optional)</label><input class="field" data-p="buttonLabel" placeholder="Open the app" /></div>
               <div><label class="field-label mt-2">Button link (optional)</label><input class="field" data-p="buttonUrl" placeholder="https://assetpulse-app.pages.dev" /></div>
             </div>`,custom:`<label class="field-label">Message (plain text \u2014 the app keeps your line breaks)</label>
           <textarea class="field" rows="7" data-p="text" placeholder="Anything you want to tell the channel."></textarea>`};function rt(e){const n=e.querySelector("[data-kparams]"),l={};return n.querySelectorAll("[data-p]").forEach(s=>{const a=s.dataset.p;s.type==="checkbox"?l[a]=s.checked:s.value!==""&&(l[a]=s.value)}),l}A.telegram=async e=>{const n=await h("/api/admin/telegram"),l=await h("/api/admin/telegram/alert-chat").catch(()=>({chat:"",recent_chats:[]})),s=n.config||{},a=n.investor_count||{day:"",effective:0,source:"auto",label:"",standing:null,override:null,upcoming:[]},o=y=>y?"on":"",i=(y,T)=>`<select class="field" data-cfg="${y}">${Array.from({length:24},(E,L)=>`<option value="${L}" ${Number(T)===L?"selected":""}>${String(L).padStart(2,"0")}:00 UTC</option>`).join("")}</select>`,d=n.configured?`<div class="card p-4">
        <div class="flex items-start justify-between gap-3">
          <div>
            <h2 class="display text-[13.5px] font-bold">Telegram bot</h2>
            <p class="mt-1 text-[11px] text-muted">Connected${n.bot?` as @${t(n.bot.username||n.bot.name)}`:""}${n.channel&&n.channel.title?` \u2192 <b>${t(n.channel.title)}</b>${n.channel.members!=null?` \xB7 ${U(n.channel.members,0)} subscribers`:""}`:""}</p>
            ${n.channel&&n.channel.error?`<p class="mt-1 text-[11px] text-red-600">${t(n.channel.error)}</p>`:""}
          </div>
          <span class="badge badge-live">live</span>
        </div>
        ${n.channel_url?`<a class="btn btn-ghost btn-sm mt-3 inline-block" href="${t(n.channel_url)}" target="_blank" rel="noopener">Open the channel</a>`:""}
        <button class="btn btn-dark btn-sm mt-3 ml-1" data-tg-test>Send a test message</button>
        <button class="btn btn-ghost btn-sm mt-3 ml-1" data-tg-selftest>Run bot self-test</button>
        <button class="btn btn-ghost btn-sm mt-3 ml-1" data-tg-cycle-close>Send cycle close notice (pool results)</button>
        <button class="btn btn-ghost btn-sm mt-3 ml-1" data-tg-cycle-open>Send cycle open notice</button>
        <button class="btn btn-ghost btn-sm mt-3 ml-1" data-tg-notify-test>Send user notice tests</button>
        <button class="btn btn-ghost btn-sm mt-3 ml-1" data-tg-greet="christmas">Test Christmas greeting</button>
        <button class="btn btn-ghost btn-sm mt-3 ml-1" data-tg-greet="newyear">Test New Year greeting</button>
        <button class="btn btn-ghost btn-sm mt-3 ml-1" data-tg-greet="newmonth">Test New Month greeting</button>
        <div class="mt-2 hidden rounded-lg bg-page p-2.5 text-[10.5px] leading-relaxed" data-tg-notify-out></div>
        <div class="mt-2 hidden rounded-lg bg-page p-2.5 text-[10.5px] leading-relaxed" data-tg-selftest-out></div>
      </div>`:`<div class="card p-4">
        <h2 class="display text-[13.5px] font-bold">Telegram bot \u2014 not connected</h2>
        <p class="mt-1 text-[11px] text-muted">The bot token is not set on the Worker yet. Set it once with
        <code>wrangler secret put TELEGRAM_BOT_TOKEN --name app</code>, then reload this tab. The channel is
        <b>${t(s.chat_id||"@assetpulseinvestment")}</b>.</p>
      </div>`;e.innerHTML=`
    <div class="space-y-3">
      ${d}

      <div class="card p-4">
        <h2 class="display text-[13.5px] font-bold">Admin control from Telegram</h2>
        <p class="mt-1 text-[11px] text-muted">Set the Telegram chat id that receives admin alerts and can control the app. Link your admin account's Telegram chat id (or use the alert chat). From that chat send <code>/help</code> to see every command: start/take over support chats, reply to users, resolve chats, freeze/ban/delete users, freeze withdrawals, send reminders, promo codes, terms checkboxes, approve/decline/edit payments and credit/debit balances.</p>
        <div class="mt-3 grid gap-2 sm:grid-cols-2">
          <div><label class="field-label">Admin Telegram chat id</label><input class="field" data-admin-chat value="${t(l.chat||"")}" placeholder="e.g. 6474909261" /></div>
          <div class="flex items-end gap-2"><button class="btn btn-dark btn-sm" data-admin-chat-save>Save admin chat</button><button class="btn btn-ghost btn-sm" data-admin-chat-test>Send test alert</button></div>
        </div>
        ${(l.recent_chats||[]).length?`<div class="mt-2 text-[10.5px] text-muted">Recent Telegram chats: ${l.recent_chats.map(y=>`<button type="button" class="btn btn-ghost btn-sm" data-pick-chat="${t(String(y.chat_id))}">${t(String(y.display||y.chat_id))}</button>`).join(" ")}</div>`:""}
      </div>

      <div class="card p-4">
        <h2 class="display text-[13.5px] font-bold">Daily automation</h2>
        <p class="mt-1 text-[11px] text-muted">The cron runs every hour on the hour (UTC). Each post goes out at the hour below, once a day, and never twice \u2014 every send is logged.</p>

        <div class="mt-3 space-y-2">
          <div class="flex items-center justify-between gap-3 rounded-xl border border-line p-3">
            <div><div class="text-[12.5px] font-semibold">Investor pool result</div><div class="text-[10.5px] text-muted">The day's rate, pool and payout from the engine</div></div>
            <div class="flex items-center gap-2">
              ${i("pool_hour",s.pool_hour)}
              <button class="switch ${o(s.pool_on)}" data-cfg-toggle="pool_on"><span></span></button>
            </div>
          </div>
          <div class="flex items-center justify-between gap-3 rounded-xl border border-line p-3">
            <div><div class="text-[12.5px] font-semibold">Live crypto news</div><div class="text-[10.5px] text-muted">Top stories from the newsroom wire</div></div>
            <div class="flex items-center gap-2">
              ${i("news_hour",s.news_hour)}
              <button class="switch ${o(s.news_on)}" data-cfg-toggle="news_on"><span></span></button>
            </div>
          </div>
          <div class="flex items-center justify-between gap-3 rounded-xl border border-line p-3">
            <div><div class="text-[12.5px] font-semibold">Market pulse</div><div class="text-[10.5px] text-muted">Coin prices and 24h moves</div></div>
            <div class="flex items-center gap-2">
              ${i("market_hour",s.market_hour)}
              <button class="switch ${o(s.market_on)}" data-cfg-toggle="market_on"><span></span></button>
            </div>
          </div>
          <div class="flex items-center justify-between gap-3 rounded-xl border border-line p-3">
            <div><div class="text-[12.5px] font-semibold">Daily Assetpulse post</div><div class="text-[10.5px] text-muted">Your queued announcement, or a post the app writes from live numbers</div></div>
            <div class="flex items-center gap-2">
              ${i("auto_hour",s.auto_hour)}
              <button class="switch ${o(s.auto_on)}" data-cfg-toggle="auto_on"><span></span></button>
            </div>
          </div>
        </div>

        <div class="mt-4 grid gap-2 sm:grid-cols-2">
          <div><label class="field-label">Channel</label><input class="field" data-cfg="chat_id" value="${t(s.chat_id)}" placeholder="@assetpulseinvestment" /></div>
          <div><label class="field-label">App link in posts</label><input class="field" data-cfg="site" value="${t(s.site)}" /></div>
          <div><label class="field-label">Signature</label><input class="field" data-cfg="signature" value="${t(s.signature)}" /></div>
          <div class="flex items-end gap-2">
            <label class="flex items-center gap-2 text-[11.5px]"><input type="checkbox" data-cfg="footer_on" ${s.footer_on?"checked":""} /> Add the app link + signature</label>
          </div>
        </div>
        <div class="mt-3 flex flex-wrap gap-2">
          <button class="btn btn-dark btn-sm" data-tg-save>Save automation</button>
          <span class="text-[10.5px] text-muted self-center">Server time: ${t(n.server_time_utc)} UTC</span>
        </div>
      </div>

      <div class="card p-4">
        <h2 class="display text-[13.5px] font-bold">Maintenance announcements</h2>
        <p class="mt-1 text-[11px] text-muted">Set the window and the bot posts the notice 24 hours before it starts, "maintenance has started" at the start, and "maintenance completed" when the window ends. Sequence state: <b>${t(s.maint_state||"none")}</b>.</p>
        <div class="mt-3 grid gap-2 sm:grid-cols-2">
          <div><label class="field-label">Start (UTC)</label><input class="field" data-cfg="maint_start" value="${t(s.maint_start)}" placeholder="2026-12-01 18:00" /></div>
          <div><label class="field-label">End (UTC)</label><input class="field" data-cfg="maint_end" value="${t(s.maint_end)}" placeholder="2026-12-01 21:00" /></div>
        </div>
        <label class="field-label mt-2">Impact line</label>
        <input class="field" data-cfg="maint_impact" value="${t(s.maint_impact)}" placeholder="Website, dashboard and app will be temporarily unavailable." />
        <label class="field-label mt-2">Extra note (optional)</label>
        <input class="field" data-cfg="maint_note" value="${t(s.maint_note)}" placeholder="Urgent requests: assetpulse-zite@hotmail.com" />
        <div class="mt-3 flex flex-wrap gap-2">
          <button class="btn btn-dark btn-sm" data-tg-save-maint>Save window</button>
          <button class="btn btn-ghost btn-sm" data-tg-maint="notice">Post the notice now</button>
          <button class="btn btn-ghost btn-sm" data-tg-maint="start">Post "started"</button>
          <button class="btn btn-ghost btn-sm" data-tg-maint="done">Post "completed"</button>
        </div>
      </div>

      <div class="card p-4">
        <div class="flex items-start justify-between gap-3">
          <div>
            <h2 class="display text-[13.5px] font-bold">Today's post</h2>
            <p class="mt-1 text-[11px] text-muted">At <b>${String(s.auto_hour??11).padStart(2,"0")}:00 UTC</b> the bot sends this announcement if you write one, and otherwise publishes a post about Assetpulse built from the day's live numbers. One post a day, either way.</p>
          </div>
          <span class="badge ${s.notice_queued_today?"badge-ok":"badge-warn"}">${s.notice_queued_today?"queued":"auto"}</span>
        </div>
        <label class="field-label mt-3">Title</label>
        <input class="field" data-notice="title" value="${t(s.notice_title||"")}" placeholder="e.g. New payout cycle is live" />
        <label class="field-label mt-2">Message</label>
        <textarea class="field" rows="4" data-notice="body" placeholder="Leave this empty and the app writes the post itself.">${t(s.notice_body||"")}</textarea>
        <div class="mt-2 grid gap-2 sm:grid-cols-2">
          <div><label class="field-label">Button label (optional)</label><input class="field" data-notice="buttonLabel" value="${t(s.notice_button_label||"")}" placeholder="Open the app" /></div>
          <div><label class="field-label">Button link (optional)</label><input class="field" data-notice="buttonUrl" value="${t(s.notice_button_url||"")}" placeholder="https://assetpulse-app.pages.dev" /></div>
        </div>
        <div class="mt-3 flex flex-wrap gap-2">
          <button class="btn btn-dark btn-sm" data-notice-save>Queue as today's announcement</button>
          <button class="btn btn-ghost btn-sm" data-notice-clear>Clear (let the app write it)</button>
        </div>
        <p class="mt-2 text-[10.5px] text-muted">Queueing for today only \u2014 tomorrow the slot goes back to an automatic Assetpulse post unless you queue another.</p>
      </div>

      <div class="card p-4">
        <div class="flex items-start justify-between gap-3">
          <div>
            <h2 class="display text-[13.5px] font-bold">Investor count in the daily post</h2>
            <p class="mt-1 text-[11px] text-muted">The \u201CN investors building with us\u201D figure in the pool post and the daily Assetpulse post. Set a number for one day, or a standing number. Leave it blank and the bot generates a slightly higher figure every day on its own.</p>
          </div>
          <span class="badge ${a.source==="auto"?"badge-ok":"badge-warn"}">${a.source==="auto"?"automatic":a.source==="fallback"?"fallback":"admin-set"}</span>
        </div>
        <div class="mt-3 rounded-xl border border-line bg-page p-3">
          <div class="text-[12.5px] font-semibold">Today (${t(a.day)}) shows ${U(a.effective,0)} investors</div>
          <div class="text-[10.5px] text-muted">${t(a.label||"")}${a.standing?` \xB7 standing value ${U(a.standing,0)}`:""}${a.override?` \xB7 today's override ${U(a.override.value,0)} (${t(a.override.updated_by||"admin")}, ${t(a.override.updated_at||"")})`:""}</div>
          ${a.upcoming&&a.upcoming.length?`<div class="text-[10.5px] text-muted">Scheduled: ${a.upcoming.map(y=>`${t(y.day)} \u2192 ${U(y.value,0)}`).join(" \xB7 ")}</div>`:""}
        </div>
        <div class="mt-3 grid gap-2 sm:grid-cols-2">
          <div><label class="field-label">Investor count</label><input class="field" type="number" min="1" step="1" data-inv="value" value="${a.override?t(a.override.value):a.standing?t(a.standing):""}" placeholder="Leave blank for automatic" /></div>
          <div><label class="field-label">Apply to date (UTC, optional)</label><input class="field" type="date" data-inv="day" /></div>
        </div>
        <div class="mt-3 flex flex-wrap gap-2">
          <button class="btn btn-dark btn-sm" data-inv-save>Save count</button>
          <button class="btn btn-ghost btn-sm" data-inv-clear>Clear (automatic)</button>
        </div>
        <p class="mt-2 text-[10.5px] text-muted">Blank date = a standing value used every day. A date = that day only, and it wins over the standing value. Clear removes today's override and the standing value, so the automatic series resumes.</p>
      </div>

      <div class="card p-4">
        <h2 class="display text-[13.5px] font-bold">Post to the channel now</h2>
        <p class="mt-1 text-[11px] text-muted">Pick a post, generate it from live data, edit the wording if you want, then send it.</p>
        <label class="field-label mt-3">Which post</label>
        <select class="field" data-kind>
          ${Jt.map(([y,T])=>`<option value="${y}">${T}</option>`).join("")}
        </select>
        <div class="mt-2" data-kparams>${lt.pool}</div>
        <div class="mt-3 flex flex-wrap gap-2">
          <button class="btn btn-dark btn-sm" data-tg-preview>Generate preview</button>
          <button class="btn btn-ghost btn-sm" data-tg-send disabled>Send to channel</button>
        </div>
        <label class="field-label mt-3">Preview (editable)</label>
        <textarea class="field font-mono text-[11.5px]" rows="12" data-tg-text placeholder="Generate a preview first \u2014 you can edit every word before it goes out."></textarea>
        <p class="mt-1 text-[10.5px] text-muted">Telegram formatting: <code>&lt;b&gt;bold&lt;/b&gt;</code>, <code>&lt;i&gt;italic&lt;/i&gt;</code>, <code>&lt;a href="\u2026"&gt;link&lt;/a&gt;</code>.</p>
      </div>

      <div class="card p-4">
        <h2 class="display text-[13.5px] font-bold">Recent posts</h2>
        ${(n.posts||[]).length?`<div class="mt-2 divide-y divide-line">${n.posts.map(y=>`<div class="flex items-center justify-between gap-2 py-2">
              <div><div class="text-[12px] font-semibold">${t(y.kind)} \xB7 ${t(y.day)}</div>
              <div class="text-[10.5px] text-muted">${t(y.sent_by||"auto")} \xB7 ${t(y.created_at)}${y.message_id?` \xB7 msg ${y.message_id}`:""}${y.error,""}</div></div>
              <span class="badge ${y.status==="sent"?"badge-ok":"badge-warn"}">${t(y.status)}</span>
            </div>${y.error?`<div class="pb-2 text-[10.5px] text-red-600">${t(y.error)}</div>`:""}`).join("")}</div>`:'<p class="mt-2 text-[11px] text-muted">Nothing has been posted yet.</p>'}
      </div>
    </div>`;const g=e.querySelector("[data-kind]"),b=e.querySelector("[data-kparams]");g.onchange=()=>{b.innerHTML=lt[g.value]||"",e.querySelector("[data-tg-send]").disabled=!0,e.querySelector("[data-tg-text]").value=""};const x=()=>{const y={};return e.querySelectorAll("[data-cfg]").forEach(T=>{y[T.dataset.cfg]=T.type==="checkbox"?T.checked?"1":"0":T.value.trim()}),e.querySelectorAll("[data-cfg-toggle]").forEach(T=>{y[T.dataset.cfgToggle]=T.classList.contains("on")?"1":"0"}),y};e.querySelectorAll("[data-cfg-toggle]").forEach(y=>{y.onclick=()=>y.classList.toggle("on")});const w=e.querySelector("[data-tg-save]");w&&(w.onclick=async y=>{y.currentTarget.disabled=!0;try{const T=await h("/api/admin/telegram/save",{method:"POST",body:JSON.stringify(x())});c(T.message||"Saved."),await A.telegram(e)}catch(T){c(T.message,"err"),y.currentTarget.disabled=!1}}),e.querySelector("[data-tg-save-maint]").onclick=async y=>{y.currentTarget.disabled=!0;try{const T={};e.querySelectorAll("[data-cfg]").forEach(L=>{/^maint_/.test(L.dataset.cfg)&&(T[L.dataset.cfg]=L.value.trim())});const E=await h("/api/admin/telegram/save",{method:"POST",body:JSON.stringify(T)});c(E.message||"Maintenance window saved."),await A.telegram(e)}catch(T){c(T.message,"err"),y.currentTarget.disabled=!1}};const u=()=>{const y={};return e.querySelectorAll("[data-notice]").forEach(T=>{y[T.dataset.notice]=T.value.trim()}),y},r=e.querySelector("[data-notice-save]");r&&(r.onclick=async y=>{y.currentTarget.disabled=!0;try{const T=await h("/api/admin/telegram/notice",{method:"POST",body:JSON.stringify(u())});c(T.message||"Queued."),await A.telegram(e)}catch(T){c(T.message,"err"),y.currentTarget.disabled=!1}});const p=e.querySelector("[data-notice-clear]");p&&(p.onclick=async y=>{y.currentTarget.disabled=!0;try{const T=await h("/api/admin/telegram/notice",{method:"POST",body:JSON.stringify({clear:!0})});c(T.message||"Cleared."),await A.telegram(e)}catch(T){c(T.message,"err"),y.currentTarget.disabled=!1}}),e.querySelectorAll("[data-tg-maint]").forEach(y=>{y.onclick=async()=>{y.disabled=!0;try{const T=y.dataset.tgMaint,L=await h("/api/admin/telegram/send",{method:"POST",body:JSON.stringify({kind:T==="notice"?"maintenance":T==="start"?"maintenance_start":"maintenance_done"})});c(L.message||"Posted."),await A.telegram(e)}catch(T){c(T.message,"err"),y.disabled=!1}}});const k=e.querySelector("[data-inv-save]");k&&(k.onclick=async y=>{y.currentTarget.disabled=!0;try{const T=String((e.querySelector('[data-inv="value"]')||{}).value||"").trim(),E=String((e.querySelector('[data-inv="day"]')||{}).value||"").trim();if(!T){c("Enter a number of investors, or use Clear to go automatic.","err"),y.currentTarget.disabled=!1;return}const L=await h("/api/admin/telegram/investor-count",{method:"POST",body:JSON.stringify({value:T,day:E})});c(L.message||"Saved."),await A.telegram(e)}catch(T){c(T.message,"err"),y.currentTarget.disabled=!1}});const $=e.querySelector("[data-inv-clear]");$&&($.onclick=async y=>{y.currentTarget.disabled=!0;try{const T=await h("/api/admin/telegram/investor-count",{method:"POST",body:JSON.stringify({clear:!0})});c(T.message||"Cleared."),await A.telegram(e)}catch(T){c(T.message,"err"),y.currentTarget.disabled=!1}});const m=e.querySelector("[data-admin-chat-save]");m&&(m.onclick=async y=>{y.currentTarget.disabled=!0;try{const T=await h("/api/admin/telegram/alert-chat",{method:"POST",body:JSON.stringify({chat:(e.querySelector("[data-admin-chat]")||{}).value.trim()})});c(T.message||"Admin chat saved."),await A.telegram(e)}catch(T){c(T.message,"err"),y.currentTarget.disabled=!1}});const S=e.querySelector("[data-admin-chat-test]");S&&(S.onclick=async y=>{y.currentTarget.disabled=!0;try{const T=await h("/api/admin/telegram/alert-chat",{method:"POST",body:JSON.stringify({test:!0})});c(T.message||"Test alert sent.")}catch(T){c(T.message,"err")}finally{y.currentTarget.disabled=!1}}),e.querySelectorAll("[data-pick-chat]").forEach(y=>y.onclick=()=>{const T=e.querySelector("[data-admin-chat]");T&&(T.value=y.dataset.pickChat,T.focus())});const q=e.querySelector("[data-tg-test]");q&&(q.onclick=async y=>{y.currentTarget.disabled=!0;try{const T=await h("/api/admin/telegram/test",{method:"POST",body:"{}"});c(T.message||"Test sent."),await A.telegram(e)}catch(T){c(T.message,"err"),y.currentTarget.disabled=!1}});const notifyOut=e.querySelector("[data-tg-notify-out]");const runNotify=async(btn,url,body)=>{btn.disabled=!0;if(notifyOut){notifyOut.classList.remove("hidden");notifyOut.textContent="Sending\u2026"}try{const R=await h(url,{method:"POST",body:JSON.stringify(body||{})});const msg=R.message||(R.ok?"Sent.":(R.error||"Failed."));c(msg,R.ok?"ok":"err");if(notifyOut)notifyOut.textContent=JSON.stringify(R).slice(0,900);if(R.ok)await A.telegram(e)}catch(R){c(R.message||"Failed.","err");if(notifyOut)notifyOut.textContent=R.message||"Failed."}finally{btn.disabled=!1}};const cc=e.querySelector("[data-tg-cycle-close]");cc&&(cc.onclick=()=>runNotify(cc,"/api/admin/notify/test",{type:"cycle_close",force:true}));const co=e.querySelector("[data-tg-cycle-open]");co&&(co.onclick=()=>runNotify(co,"/api/admin/notify/test",{type:"cycle_open",force:true}));const nt=e.querySelector("[data-tg-notify-test]");nt&&(nt.onclick=()=>runNotify(nt,"/api/admin/notify/test",{type:"plan_completed"}));
        e.querySelectorAll("[data-tg-greet]").forEach(b=>{b.onclick=()=>runNotify(b,"/api/admin/notify/greeting/test",{type:b.dataset.tgGreet})});const _=e.querySelector("[data-tg-selftest]");_&&(_.onclick=async y=>{const T=y.currentTarget,E=e.querySelector("[data-tg-selftest-out]");T.disabled=!0,T.textContent="Testing\u2026",E.classList.remove("hidden"),E.innerHTML="Calling Telegram getWebhookInfo and running the guide engine\u2026";try{const L=await h("/api/admin/telegram/selftest",{method:"POST",body:"{}"}),M=L.webhook||{},te=L.guide||{},me=M.last_error_date?new Date(M.last_error_date*1e3).toLocaleString("en-GB"):null;E.innerHTML=`<div class="font-semibold ${L.ok?"text-green":"text-red-600"}">Webhook: ${L.ok?"reachable":"Telegram refused the call"}</div>
        <div>url: <b>${t(M.url||"not set")}</b></div>
        <div>pending updates: ${Number(M.pending_update_count)||0} \xB7 max connections: ${Number(M.max_connections)||"\u2014"}</div>
        ${M.last_error_message?`<div class="text-[#b26a00]">last error: ${t(M.last_error_message)}${me?" \xB7 "+t(me):""}</div>`:"<div>last error: none</div>"}
        <div class="mt-1">guide engine: ${te.error?`<span class="text-red-600">${t(te.error)}</span>`:te.step?`step ${te.step}/${te.total} \xB7 <b>${t(te.label||"")}</b> \xB7 buttons: ${(te.buttons||[]).map(fe=>t(fe)).join(", ")||"\u2014"}`:"no step returned"}</div>
        <div>delivered to your Telegram: ${L.chat_linked?L.delivered?"yes \u2014 check the message with the Next step button":"no \u2014 the send failed":"your account has no Telegram chat linked"}</div>`}catch(L){E.innerHTML=`<span class="text-red-600">${t(L.message||"self-test failed")}</span>`}finally{T.disabled=!1,T.textContent="Run bot self-test"}});const N=e.querySelector("[data-tg-preview]"),se=e.querySelector("[data-tg-send]"),f=e.querySelector("[data-tg-text]");N.onclick=async y=>{y.currentTarget.disabled=!0;const T=y.currentTarget.textContent;y.currentTarget.textContent="Generating\u2026";try{const E=await h("/api/admin/telegram/preview",{method:"POST",body:JSON.stringify({kind:g.value,params:rt(e)})});f.value=E.text||"",se.disabled=!E.text,c("Preview ready \u2014 edit it if you want, then send.")}catch(E){f.value="",se.disabled=!0,c(E.message,"err")}finally{y.currentTarget.disabled=!1,y.currentTarget.textContent=T}},se.onclick=async y=>{const T=f.value.trim();if(!T)return c("Nothing to send \u2014 generate a preview first.","err");if(confirm("Send this post to the Assetpulse channel now?")){y.currentTarget.disabled=!0;try{const E=await h("/api/admin/telegram/send",{method:"POST",body:JSON.stringify({kind:g.value,params:rt(e),text:T})});c(E.message||"Posted to the channel."),await A.telegram(e)}catch(E){c(E.message,"err"),y.currentTarget.disabled=!1}}}},A.reminders=async e=>{const n=[["unverified","Registered but not verified"],["dormant","Inactive / dormant investors"],["pending_deposit","Unfinished deposits"],["support_return","Left the support chat"],["slots_exhausted","Reinvestment slots exhausted"]];e.innerHTML=`<div class="card p-4"><h2 class="display text-[13.5px] font-bold">Reminder messages</h2>
    <p class="mt-1 text-[11px] text-muted">Each reminder goes by Telegram when the account is linked, otherwise by email, otherwise it lands in the app as a notification with a button.</p></div>
    <div class="mt-3 space-y-3" data-segs>${n.map(([a,o])=>`<div class="card p-4" data-seg="${a}"><div class="flex flex-wrap items-center justify-between gap-2">
      <div><b class="text-[12.5px]">${o}</b><div class="text-[10.5px] text-muted" data-count="${a}">Loading\u2026</div></div>
      <div class="flex flex-wrap gap-1"><button class="btn btn-dark btn-sm" data-all="${a}">Send to all</button>
      <button class="btn btn-ghost btn-sm" data-pick="${a}">Select users</button></div></div>
      <div class="mt-2 hidden" data-list="${a}"></div></div>`).join("")}</div>`;const l=async a=>{const o=await h(`/api/admin/reminders?segment=${a}`).catch(()=>null),i=e.querySelector(`[data-count="${a}"]`);return i&&(i.textContent=o?`${o.count} user${o.count===1?"":"s"} \xB7 ${o.label}`:"unavailable"),o},s=async(a,o)=>{try{const i=await h("/api/admin/reminders/send",{method:"POST",body:JSON.stringify(o&&o.length?{segment:a,userIds:o}:{segment:a})});c(i.message||"Reminders sent.");const d=e.querySelector(`[data-list="${a}"]`);d&&d.classList.add("hidden"),await l(a)}catch(i){c(i.message,"err")}};n.forEach(([a])=>{l(a),e.querySelector(`[data-all="${a}"]`).onclick=o=>{const i=o.currentTarget;confirm(`Send this reminder to every matching user?

`+i.closest("[data-seg]").querySelector("b").textContent)&&(i.disabled=!0,i.textContent="Sending\u2026",s(a).finally(()=>{i.disabled=!1,i.textContent="Send to all"}))},e.querySelector(`[data-pick="${a}"]`).onclick=async o=>{const i=e.querySelector(`[data-list="${a}"]`);if(!i.classList.contains("hidden")){i.classList.add("hidden");return}const d=await l(a);i.classList.remove("hidden"),i.innerHTML=d&&d.users.length?`<div class="max-h-[260px] overflow-auto rounded-lg bg-page p-2">${d.users.map(b=>`<label class="flex items-center gap-2 py-1 text-[11.5px]">
            <input type="checkbox" data-u="${b.id}" style="accent-color:#1a6def" />
            <span class="flex-1 min-w-0"><b>${t(b.name)}</b> <span class="text-muted">\xB7 ${t(b.tier)}${b.telegram?" \xB7 TG":b.verified?" \xB7 email":" \xB7 app only"}</span></span>
          </label>`).join("")}</div>
          <button class="btn btn-dark btn-sm mt-2" data-send-picked="${a}">Send to selected</button>`:'<div class="text-[11.5px] text-muted">Nobody matches this reminder right now.</div>';const g=i.querySelector("[data-send-picked]");g&&(g.onclick=()=>{const b=[...i.querySelectorAll("[data-u]:checked")].map(x=>Number(x.dataset.u));if(!b.length)return c("Select at least one user.","err");s(a,b)})}})},A.bonus=async e=>{const n=async()=>{const l=await h("/api/admin/bonus").catch(()=>({tasks:[]}));e.innerHTML=`<div class="card p-4"><h2 class="display text-[13.5px] font-bold">Create a bonus task</h2>
      <div class="mt-2 grid gap-2 sm:grid-cols-2">
        <div><label class="field-label">Title</label><input class="field" data-b-title maxlength="120" placeholder="Follow us on X" /></div>
        <div><label class="field-label">Reward (USD)</label><input class="field numeric" data-b-reward type="number" min="1" step="1" placeholder="10" /></div>
        <div><label class="field-label">Payment required to unlock claim code (USD)</label><input class="field numeric" data-b-fee type="number" min="0" step="1" placeholder="0 = free task" /></div>
        <div class="sm:col-span-2"><label class="field-label">What the user must do</label><textarea class="field min-h-[90px]" data-b-instructions placeholder="Steps the user completes before claiming"></textarea></div>
        <div><label class="field-label">Audience</label><select class="field" data-b-audience><option value="all">All users</option><option value="selected">Selected users</option></select></div>
        <div><label class="field-label">User IDs (comma separated)</label><input class="field" data-b-users placeholder="e.g. 12, 48" /></div>
      </div>
      <button class="btn btn-dark mt-3" data-b-save>Create task + generate code</button></div>
      <div class="card mt-3 p-4"><h2 class="display text-[13.5px] font-bold">Bonus tasks</h2>
      <div class="mt-2 divide-y divide-line">${(l.tasks||[]).map(a=>`<div class="py-2 text-[11.5px]">
        <div class="flex flex-wrap items-center justify-between gap-2"><b>#${a.id} ${t(a.title)}</b>
          <span class="badge-on numeric">${t(a.token)}</span></div>
        <div class="text-[10.5px] text-muted">${P(a.reward)} reward${Number(a.fee||0)>0?` \xB7 ${P(a.fee)} payment required`:""} \xB7 ${t(a.audience)} \xB7 ${Number(a.assigned)||0} assigned \xB7 ${Number(a.claimed)||0} claimed</div>
        <div class="mt-1 flex flex-wrap gap-1">
          <button class="btn btn-ghost btn-sm" data-b-copy="${t(a.token)}">Copy code</button>
          <button class="btn btn-ghost btn-sm" data-b-new="${a.id}">Generate new code</button>
        </div></div>`).join("")||'<div class="py-2 text-[11.5px] text-muted">No bonus tasks yet.</div>'}</div></div>`;const s=a=>e.querySelector(a);s("[data-b-save]").onclick=async a=>{const o=a.currentTarget;o.disabled=!0;try{const i=(s("[data-b-users]").value||"").split(",").map(g=>Number(g.trim())).filter(Boolean),d=await h("/api/admin/bonus/save",{method:"POST",body:JSON.stringify({title:s("[data-b-title]").value,instructions:s("[data-b-instructions]").value,reward:Number(s("[data-b-reward]").value),fee:Number((s("[data-b-fee]")&&s("[data-b-fee]").value)||0),audience:s("[data-b-audience]").value,userIds:i})});c(d.message||"Task created."),await n()}catch(i){c(i.message,"err"),o.disabled=!1}},e.querySelectorAll("[data-b-copy]").forEach(a=>a.onclick=async()=>{try{await navigator.clipboard.writeText(a.dataset.bCopy),c("Code copied.")}catch{c("Copy failed.","err")}}),e.querySelectorAll("[data-b-new]").forEach(a=>a.onclick=async()=>{if(confirm("Generate a new claim code? The old code stops working immediately."))try{const o=await h("/api/admin/bonus/token",{method:"POST",body:JSON.stringify({id:+a.dataset.bNew})});c(o.message),await n()}catch(o){c(o.message,"err")}})};await n()};async function Ft(){if(!/^\/(dashboard)?$/.test(location.pathname))return;const e=document.getElementById("view");if(!e||e.querySelector("[data-bonus-cards]"))return;let n=null;try{n=await h("/api/bonus/tasks")}catch{return}if(!n||!(n.tasks||[]).length)return;const l=document.createElement("div");l.setAttribute("data-bonus-cards","1"),l.className="space-y-3",l.innerHTML=n.tasks.map(s=>`<div class="card p-4" style="border-color:#f0d9a8;background:linear-gradient(180deg,#fffdf6,#fff)">
    <div class="flex flex-wrap items-start justify-between gap-2">
      <div class="min-w-0"><div class="display text-[13px] font-bold">${t(s.title)}</div>
      <div class="mt-0.5 text-[11px] text-muted">${t(s.instructions)}</div></div>
      <span class="${s.status==="claimed"?"badge-live":"badge-warn"}">${s.status==="claimed"?"claimed":P(s.reward)+" reward"}</span>
    </div>
    ${Number(s.fee||0)>0?`<div class="mt-1 text-[10.5px] text-muted">Payment required: <b>${P(s.fee)}</b>${Number(s.paid_amount||0)>0?` \xB7 paid ${P(s.paid_amount)} \xB7 remaining ${P(s.remaining||0)}`:""}${s.code_ready?" \xB7 claim code sent":""}</div>`:""}
    <div class="mt-3 flex flex-wrap gap-2">
      ${Number(s.fee||0)>0?`<button class="btn btn-dark btn-sm" data-b-pay="${s.id}" ${s.status==="claimed"?"disabled":""}>${s.code_ready?"Claim rewards":"Pay & get claim code"}</button>`:`<button class="btn btn-dark btn-sm" data-b-claim="${s.id}" ${s.status==="claimed"?"disabled":""}>Claim rewards</button>`}
      <button class="btn btn-ghost btn-sm" data-b-code="${s.id}">Get token code</button>
    </div></div>`).join(""),e.insertBefore(l,e.firstChild.nextSibling||null),l.querySelectorAll("[data-b-claim]").forEach(s=>s.onclick=async()=>{const a=prompt("Paste the claim code you received from support:");if(a)try{const o=await h("/api/bonus/claim",{method:"POST",body:JSON.stringify({taskId:+s.dataset.bClaim,code:a})});c(o.message),z.dashboard()}catch(o){c(o.message,"err")}}),l.querySelectorAll("[data-b-pay]").forEach(s=>s.onclick=async()=>{try{const m=await import("./extras.js?v=85");m.bonusPayment(s.dataset.bPay)}catch(e){c(e.message||"Could not open the bonus payment.","err")}}),l.querySelectorAll("[data-b-code]").forEach(s=>s.onclick=async()=>{try{const a=await h("/api/bonus/request-code",{method:"POST",body:JSON.stringify({taskId:+s.dataset.bCode})});c(a.message||"Our team is verifying your task.");try{window.APSupport&&window.APSupport.open&&window.APSupport.open()}catch{}}catch(a){c(a.message,"err")}})}if(typeof window<"u"){const e=z.dashboard;z.dashboard=async(...n)=>{const l=await e(...n);return Ft().catch(()=>{}),l}}

try{import('./oneshot.js?v=20')}catch(e){}
