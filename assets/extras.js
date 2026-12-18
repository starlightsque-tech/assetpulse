/* Assetpulse — v5 portal views: KYC, cards, upgrades, loans, programs, chat, community, settings */
import { api, toast, esc, fmtUSD, fmtNum, dateShort, ICONS, applyContent, b64uEnc, b64uDec } from './app.js?v=62';
import { tierPill, tierNameOf } from './tier.js?v=1';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
/* percentage formatter — several portal cards render pool rates with pct()
   but this module never imported it (the admin Payout pools tab died with
   "pct is not defined"). */
const pct = (v, d = 2) => `${Number(v || 0).toFixed(d)}%`;

const view = (html) => {
  const host = $('#view');
  host.innerHTML = html;
  applyContent();
  return host;
};
const gate = () => view(`<div class="mx-auto max-w-md"><div class="card card-pad text-center">
  <h1 class="display text-[18px] font-bold">Sign in required</h1>
  <p class="mt-2 text-[12.5px] text-muted">Please sign in to open your account.</p>
  <div class="mt-4 flex justify-center gap-2"><a class="btn btn-dark btn-sm" href="/login">Sign in</a><a class="btn btn-ghost btn-sm" href="/signup">Create account</a></div>
</div></div>`);

const badge = (status) => {
  const map = {
    approved: 'badge-live', sent: 'badge-live', completed: 'badge-live', verified: 'badge-live', active: 'badge-live',
    processing: 'badge-warn', pending: 'badge-warn', under_review: 'badge-on', requirements: 'badge-warn', submitted: 'badge-on',
    declined: 'badge-warn', rejected: 'badge-warn', useful: 'badge-live', rewarded: 'badge-live', joined: 'badge-on',
    open: 'badge-on', resolved: 'badge-live', new: 'badge-on', frozen: 'badge-warn', disabled: 'badge-warn',
  };
  const key = String(status || '').trim().toLowerCase();
  const pretty = key === 'approved' || key === 'completed' ? 'Approved' : key === 'rejected' || key === 'declined' || key === 'failed' ? 'Rejected' : key === 'pending' || key === 'processing' ? 'Pending' : String(status || '').replace(/_/g, ' ');
  return `<span class="${map[key] || 'badge-on'}">${esc(pretty)}</span>`;
};
/* Canonical status for every admin deposit card: approved/rejected are final,
   anything else is pending. */
const depStatus = (raw, credited) => {
  const x = String(raw || '').trim().toLowerCase();
  if (x === 'rejected' || x === 'declined' || x === 'failed') return 'REJECTED';
  if (Number(credited) === 1 || x === 'approved' || x === 'completed' || x === 'credited' || x === 'complete') return 'APPROVED';
  return 'PENDING';
};

export const readImage = (file, max = 900, quality = 0.78) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, max / Math.max(img.width, img.height));
        const c = document.createElement('canvas');
        c.width = Math.round(img.width * scale);
        c.height = Math.round(img.height * scale);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        resolve(c.toDataURL('image/jpeg', quality));
      };
      img.onerror = reject;
      img.src = reader.result;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });

const style = document.createElement('style');
style.textContent = `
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
`;
document.head.appendChild(style);

/* ================================================================= KYC */

export async function kyc() {
  const d = await api('/api/kyc');
  if (!d.ok) return gate();
  const docs = d.documents || [];
  const kinds = [
    ['id', 'Government ID or passport', 'A clear photo of the photo page.'],
    ['address', 'Proof of address', 'Utility bill or bank statement, last 3 months.'],
    ['selfie', 'Selfie with your ID', 'Hold your ID next to your face in good light.'],
  ];
  const have = (k) => docs.find((x) => x.kind === k);

  view(`<div class="mx-auto max-w-[760px] space-y-3">
    <div class="flex items-center gap-2"><a class="text-[12px] text-muted" href="/dashboard">← Dashboard</a><h1 class="display text-[18px] font-bold">Identity verification</h1></div>
    <div class="card p-4">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div><div class="text-[12px] text-muted">Current status</div><div class="display mt-1 text-[18px] font-bold capitalize">${esc(d.status)}</div></div>
        ${badge(d.status === 'verified' ? 'verified' : d.status)}
      </div>
      <p class="mt-2 text-[11.5px] leading-relaxed text-muted">KYC keeps your account and withdrawals protected. Upload all three documents; our team reviews them and your status updates automatically.</p>
    </div>

    <div class="grid gap-3 sm:grid-cols-3">
      ${kinds.map(([k, title, hint]) => {
        const doc = have(k);
        return `<div class="card p-4">
          <div class="display text-[12.5px] font-semibold">${title}</div>
          <p class="mt-1 text-[10.5px] text-muted">${hint}</p>
          <div class="mt-2">${doc ? `${badge(doc.status)}<div class="mt-1 text-[10px] text-muted">${esc(doc.filename)} · ${Math.round(doc.size / 1024)} KB</div>` : '<span class="badge-warn">not uploaded</span>'}</div>
          <label class="btn btn-ghost btn-sm mt-3 cursor-pointer">${doc ? 'Replace file' : 'Upload'}
            <input type="file" class="hidden" accept="image/*,application/pdf" data-kyc="${k}" />
          </label>
        </div>`;
      }).join('')}
    </div>

    <div class="card p-4">
      <h2 class="display text-[13.5px] font-bold">Review activity</h2>
      <div class="timeline mt-3">
        ${(d.audit || []).length ? d.audit.map((a) => `<div class="row"><div class="text-[11.5px]"><b>${esc(a.action)}</b> — ${esc(a.note || '')}</div><div class="text-[10px] text-muted">${dateShort(a.created_at)} · ${esc(a.actor_name || 'system')}</div></div>`).join('') : '<p class="text-[11.5px] text-muted">Nothing yet.</p>'}
      </div>
    </div>
  </div>`);

  $$('[data-kyc]').forEach((input) => (input.onchange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 3 * 1024 * 1024) return toast('File must be under 3 MB.', 'err');
    const data = /pdf$/i.test(file.type) ? await new Promise((res) => { const r = new FileReader(); r.onload = () => res(r.result); r.readAsDataURL(file); }) : await readImage(file, 1400, 0.8);
    try {
      const r = await api('/api/kyc/upload', { method: 'POST', body: JSON.stringify({ kind: input.dataset.kyc, filename: file.name, mime: file.type || 'image/jpeg', data }) });
      toast(r.message || 'Uploaded.');
      kyc();
    } catch (err) { toast(err.message, 'err'); }
  }));
}

/* ================================================================ CARDS */

export async function card() {
  const d = await api('/api/cards');
  if (!d.ok) return gate();
  const cards = d.cards || [];
  const pendingApp = cards.find((c) => c.status === 'under_review' || c.status === 'processing');

  const shell = (inner) => `<div class="mx-auto max-w-[820px] space-y-3">
    <div class="flex items-center gap-2"><a class="text-[12px] text-muted" href="/dashboard">← Dashboard</a><h1 class="display text-[18px] font-bold">My cards</h1></div>
    ${inner}</div>`;

  if (!cards.length) {
    view(shell(`
      <div class="card p-4">
        <h2 class="display text-[14px] font-bold">Apply for an Assetpulse card</h2>
        <p class="mt-1 text-[11.5px] text-muted">Apply for the Assetpulse physical card. Applications are reviewed by our team within 48 hours.</p>
        <div class="mt-3 grid gap-3 sm:grid-cols-2">
          <div class="tier-card supreme">
            <div class="tier-head"><span class="tier-name">Physical card</span><span class="badge-on">${fmtUSD(d.prices?.physical || 25)}</span></div>
            <p class="text-[11.5px] text-muted">For investment payments, ATM withdrawals, crypto payments and online purchases.</p>
            <div class="mt-3">
              <div class="label-xs mb-1">How your card looks</div>
              <img src="${d.sample_url || '/assets/card/card-base.png?v=2'}" alt="Assetpulse physical card sample" loading="lazy"
                   style="display:block;width:100%;aspect-ratio:560/357;object-fit:cover;border-radius:12px;box-shadow:0 12px 26px -16px rgba(0,0,0,.55)" />
              <div class="mt-1 text-[10px] text-muted">Sample card — your name, card number and expiry date are printed on yours.</div>
            </div>
            <button class="btn btn-dark btn-sm mt-3 w-full" data-apply="physical">Apply for Assetpulse physical card</button>
          </div>
        </div>
      </div>
      <div class="card p-4" data-form hidden></div>
    `));
  } else {
    view(shell(cards.map(renderCard).join('') + (pendingApp ? '' : `
      <div class="card p-4">
        <div class="display text-[13px] font-bold">Need another card?</div>
        <div class="mt-2 flex flex-wrap gap-2">
          <button class="btn btn-ghost btn-sm" data-apply="physical">Apply for a physical card</button>
        </div>
      </div>
      <div class="card p-4" data-form hidden></div>`)));
  }

  const form = $('[data-form]');

  const openForm = () => {
    if (!form) return;
    form.hidden = false;
    form.innerHTML = `<h2 class="display text-[13.5px] font-bold">Physical card application</h2>
      <p class="mt-1 text-[10.5px] text-muted">The name, username, country and email must match your Assetpulse account exactly.</p>
      <div class="mt-3 grid gap-3 sm:grid-cols-2">
        <div><label class="field-label">Full name</label><input class="field" data-f="fullName" value="" placeholder="Exactly as on your ID" /></div>
        <div><label class="field-label">Username</label><input class="field" data-f="username" value="" placeholder="Your Assetpulse username" /></div>
        <div><label class="field-label">Country</label><input class="field" data-f="country" value="" placeholder="Country on your ID" /></div>
        <div><label class="field-label">Email</label><input class="field" data-f="email" value="" placeholder="Your account email" /></div>
        <div class="sm:col-span-2"><label class="field-label">Billing address</label><input class="field" data-f="billingAddress" placeholder="Street, city, postal code" /></div>
        <div class="sm:col-span-2"><label class="field-label">Account password</label><input class="field" type="password" data-f="password" placeholder="Confirm with your password" /></div>
      </div>
      <div class="mt-3 flex gap-2"><button class="btn btn-dark btn-sm" data-submit="physical">Submit application</button><button class="btn btn-ghost btn-sm" data-cancel>Cancel</button></div>`;
    $('[data-cancel]').onclick = () => (form.hidden = true);
    $('[data-submit]').onclick = async (e) => {
      const payload = { type: 'physical' };
      $$('[data-f]').forEach((el) => (payload[el.dataset.f] = el.value));
      e.currentTarget.disabled = true;
      try {
        const r = await api('/api/cards/apply', { method: 'POST', body: JSON.stringify(payload) });
        toast(r.message || 'Submitted.');
        card();
      } catch (err) { toast(err.message, 'err'); e.currentTarget.disabled = false; }
    };
  };

  $$('[data-apply]').forEach((b) => (b.onclick = () => openForm(b.dataset.apply)));

  $$('[data-card-act]').forEach((b) => (b.onclick = async () => {
    const id = +b.dataset.id;
    try {
      if (b.dataset.cardAct === 'toggle') await api('/api/cards/update', { method: 'POST', body: JSON.stringify({ id, action: 'toggle', active: !b.dataset.active }) });
      if (b.dataset.cardAct === 'auto') await api('/api/cards/update', { method: 'POST', body: JSON.stringify({ id, action: 'auto_renew', autoRenew: b.dataset.auto !== '1' }) });
      if (b.dataset.cardAct === 'renew') await api('/api/cards/update', { method: 'POST', body: JSON.stringify({ id, action: 'renew' }) });
      if (b.dataset.cardAct === 'pin') {
        const pin = prompt('Enter a new 4-digit card PIN');
        if (!pin) return;
        await api('/api/cards/update', { method: 'POST', body: JSON.stringify({ id, action: 'pin', pin }) });
      }
      toast('Card updated.');
      card();
    } catch (err) { toast(err.message, 'err'); }
  }));

  $$('[data-view-details]').forEach((b) => (b.onclick = () => {
    const box = document.getElementById(`cdetails-${b.dataset.viewDetails}`);
    if (box) box.hidden = !box.hidden;
  }));
}

function renderCard(c) {
  const steps = ['under_review', 'processing', 'completed'];
  const idx = c.status === 'rejected' ? -1 : steps.indexOf(c.status);
  const doneThrough = c.status === 'completed' ? 3 : idx;
  const dots = ['Under review', 'Processing', 'Completed']
    .map((label, i) => {
      const cls = i < doneThrough ? 'done' : i === idx ? (c.status === 'processing' || c.status === 'rejected' ? 'now' : 'wait') : '';
      return `<div class="pdot ${cls}"><span class="line"></span><span class="circle">${i < doneThrough ? '✓' : ''}</span><span class="lbl">${label}</span></div>`;
    })
    .join('');

  if (c.status !== 'completed') {
    return `<div class="card p-4">
      <div class="flex items-center justify-between gap-2">
        <div><div class="display text-[14px] font-bold capitalize">${esc(c.type)} card</div><div class="text-[10.5px] text-muted">Applied ${dateShort(c.created_at)}</div></div>
        ${badge(c.status === 'rejected' ? 'rejected' : c.status)}
      </div>
      <div class="progress-dots">${dots}</div>
      ${c.status === 'under_review' ? `<p class="mt-3 rounded-lg bg-[#eef4ff] p-2.5 text-[11.5px] leading-relaxed text-[#41556f]">Your ${esc(c.type)} card application request has been received by the Assetpulse team and is currently being reviewed by our team. Please kindly wait patiently while our team processes your request within 48hrs.</p>` : ''}
      ${c.status === 'processing' ? `<p class="mt-3 rounded-lg bg-warn-bg p-2.5 text-[11.5px] text-[#5b4a17]">Your application is being processed now. We will email you as soon as it is completed.</p>` : ''}
      ${c.status === 'rejected' ? `<p class="mt-3 rounded-lg bg-[#fdeaea] p-2.5 text-[11.5px] text-red-600">${esc(c.review_note || 'Your card application was declined. Contact support for details.')}</p>` : ''}
      <a class="btn btn-ghost btn-sm mt-3 inline-block" href="/chat" data-livechat>Chat with support</a>
    </div>`;
  }

  if (!c.ready) {
    return `<div class="card p-4">
      <div class="flex items-center justify-between gap-2"><div class="display text-[14px] font-bold capitalize">${esc(c.type)} card</div>${badge('completed')}</div>
      <div class="progress-dots">${dots}</div>
      <p class="mt-3 rounded-lg bg-green/10 p-2.5 text-[11.5px] leading-relaxed text-[#0f9b6c]">Your Assetpulse card application request has been reviewed and processed successfully. Kindly wait while our team gets your card ready and update you within 24hrs.</p>
    </div>`;
  }

  return `<div class="space-y-3">
    <div class="ap-cardface" style="position:relative;border-radius:16px;overflow:hidden;aspect-ratio:560/357;box-shadow:0 16px 34px -18px rgba(0,0,0,.55);background:#111 url('/assets/card/card-live.png?v=2') center/cover no-repeat">
      <div style="position:absolute;left:7%;top:49.5%;font:600 clamp(12px,4.2vw,23px)/1 'Inter',monospace;letter-spacing:.085em;color:#eef2f8;text-shadow:0 1px 3px rgba(0,0,0,.85)">${esc(c.card_number || '•••• •••• •••• ••••')}</div>
      <div style="position:absolute;left:7%;bottom:12%;font:600 clamp(9px,2.6vw,13px)/1.2 'Inter',sans-serif;letter-spacing:.10em;text-transform:uppercase;color:#e9edf4;text-shadow:0 1px 3px rgba(0,0,0,.85)">${esc(c.card_holder || 'CARD HOLDER')}</div>
      <div style="position:absolute;left:53%;bottom:12.5%;text-align:left;color:#cfd6e2">
        <div style="font:600 clamp(6px,1.8vw,8.5px)/1 'Inter',sans-serif;letter-spacing:.10em;text-shadow:0 1px 2px rgba(0,0,0,.8)">VALID THRU</div>
        <div style="font:600 clamp(10px,2.9vw,15px)/1.3 'Inter',sans-serif;letter-spacing:.06em;text-shadow:0 1px 3px rgba(0,0,0,.85)">${esc(c.card_expiry || '00/00')}</div>
      </div>
      <div style="position:absolute;right:6.5%;bottom:4.5%;display:flex;align-items:center;gap:6px;font:600 clamp(7px,1.9vw,9px)/1 'Inter',sans-serif;letter-spacing:.10em;color:#9aa4b5;text-shadow:0 1px 2px rgba(0,0,0,.8)">
        <span class="pulse-dot"></span>${c.active ? 'ACTIVE' : 'DEACTIVATED'}${c.auto_renew ? ' · AUTO-RENEW' : ''}
      </div>
    </div>
    <div class="card p-4">
      <div class="flex flex-wrap gap-2">
        <button class="btn btn-ghost btn-sm" data-view-details="${c.id}">View card details</button>
        <button class="btn btn-ghost btn-sm" data-card-act="toggle" data-id="${c.id}" data-active="${c.active ? 1 : 0}">${c.active ? 'Deactivate card' : 'Turn on card'}</button>
        <button class="btn btn-ghost btn-sm" data-card-act="auto" data-id="${c.id}" data-auto="${c.auto_renew ? 1 : 0}">${c.auto_renew ? 'Turn off auto-renewal' : 'Turn on auto-renewal'}</button>
        <button class="btn btn-ghost btn-sm" data-card-act="pin" data-id="${c.id}">Change card PIN</button>
        <button class="btn btn-ghost btn-sm" data-card-act="renew" data-id="${c.id}">Renew card</button>
      </div>
      <div id="cdetails-${c.id}" hidden class="mt-3 grid gap-2 rounded-lg bg-page p-3 text-[11.5px] sm:grid-cols-2">
        <div class="flex justify-between"><span class="text-muted">Card number</span><b class="numeric">${esc(c.card_number || '—')}</b></div>
        <div class="flex justify-between"><span class="text-muted">CVC</span><b class="numeric">${esc(c.card_cvc || '—')}</b></div>
        <div class="flex justify-between"><span class="text-muted">Expires</span><b>${esc(c.card_expiry || '—')}</b></div>
        <div class="flex justify-between"><span class="text-muted">Registered</span><b>${dateShort(c.created_at)}</b></div>
        <div class="flex justify-between"><span class="text-muted">Holder</span><b>${esc(c.card_holder || '—')}</b></div>
        <div class="flex justify-between"><span class="text-muted">Status</span><b>${c.active ? 'Active' : 'Inactive'}</b></div>
        <div class="flex justify-between sm:col-span-2"><span class="text-muted">Billing address</span><b>${esc(c.billing_address || '—')}</b></div>
      </div>
    </div>
  </div>`;
}

/* ============================================================== UPGRADE */

const TIER_META = {
  free: { name: 'Free', blurb: 'Default account for all new investors.', perk: 'Core investing, deposits and referrals' },
  premium: { name: 'Premium', blurb: 'Basic VIP — a classier, faster workspace.', perk: 'Priority support, wider limits, premium design' },
  supreme: { name: 'Supreme', blurb: 'VIP1 — priority processing.', perk: 'Higher one-time and daily limits, dedicated reviews' },
  unlimited: { name: 'VIP', blurb: 'VIP2 — the highest limits available.', perk: 'Highest one-time and daily limits' },
};

export async function upgrade() {
  const d = await api('/api/upgrade');
  if (!d.ok) return gate();
  const order = { free: 0, premium: 1, supreme: 2, unlimited: 3 };
  const pct = (v) => (v ? `$${Number(v).toLocaleString()}` : 'No limit');

  view(`<div class="mx-auto max-w-[900px] space-y-3">
    <div class="flex items-center gap-2"><a class="text-[12px] text-muted" href="/dashboard">← Dashboard</a><h1 class="display text-[18px] font-bold">Upgrade account</h1></div>

    <div class="tier-band ${d.current}">
      <div>
        <div class="text-[10px] uppercase tracking-[0.14em] opacity-70">Current account tier</div>
        <div class="display flex flex-wrap items-center gap-2 text-[20px] font-extrabold">${esc(d.currentName || TIER_META[d.current]?.name || d.current)} ${tierPill({ tier: d.current, tierName: d.currentName }, { compact: true })}</div>
        <div class="text-[11px] opacity-80">${esc(TIER_META[d.current]?.perk || '')}</div>
      </div>
      <span class="badge-live">active</span>
    </div>

    <div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      ${d.tiers.map((t) => {
        const lim = d.limits[t.id] || {};
        const current = t.id === d.current;
        const lower = (order[t.id] || 0) <= (order[d.current] || 0);
        return `<div class="tier-card ${t.id}">
          <div class="tier-head"><span class="tier-name">${esc(t.name)}</span>${current ? '<span class="badge-live">current</span>' : ''}</div>
          <div class="tier-fee">${t.fee ? `$${Number(t.fee).toLocaleString()}` : 'Free'}</div>
          <p class="mt-1 text-[10.5px] tier-muted" style="opacity:.8">${esc(t.blurb)}</p>
          <div class="mt-3 space-y-0.5">
            <div class="tier-row"><span>Deposit at once</span><b>${pct(lim.deposit_once)}</b></div>
            <div class="tier-row"><span>Withdraw at once</span><b>${pct(lim.withdraw_once)}</b></div>
            <div class="tier-row"><span>Transfer at once</span><b>${pct(lim.transfer_once)}</b></div>
            <div class="tier-row"><span>Daily deposit</span><b>${pct(lim.deposit_daily)}</b></div>
            <div class="tier-row"><span>Daily withdrawal</span><b>${pct(lim.withdraw_daily)}</b></div>
            <div class="tier-row"><span>Daily transfer</span><b>${pct(lim.transfer_daily)}</b></div>
            <div class="tier-row"><span>Reinvestment slots</span><b>${Number(lim.slots) || 0}</b></div>
          </div>
          ${current ? '<p class="mt-3 text-[10.5px] tier-muted">Your current tier.</p>' : lower ? '<p class="mt-3 text-[10.5px] tier-muted">Included in your tier.</p>' : `<button class="btn btn-sm mt-3 w-full ${t.id === 'unlimited' ? 'btn-dark' : 'btn-blue'}" data-tier="${t.id}">Upgrade — $${Number(t.fee).toLocaleString()}</button>`}
        </div>`;
      }).join('')}
    </div>

    <div class="card p-4" data-flow hidden></div>

    <div class="card p-4">
      <h2 class="display text-[13.5px] font-bold">Your upgrade requests</h2>
      ${(d.requests || []).length ? d.requests.map((r) => `<div class="flex flex-wrap items-center justify-between gap-2 border-b border-line py-2.5 last:border-0 text-[11.5px]">
        <div><b>${esc(r.from_tier)} → ${esc(r.to_tier)}</b><div class="text-[10.5px] text-muted">${dateShort(r.created_at)} · ${fmtUSD(r.fee)} · ${esc(r.method || '')} ${r.note ? `· ${esc(r.note)}` : ''}</div></div>
        ${badge(r.status)}
      </div>`).join('') : '<p class="py-2 text-[11.5px] text-muted">No upgrade requests yet.</p>'}
    </div>
  </div>`);

  $$('[data-tier]').forEach((b) => (b.onclick = () => {
    const t = d.tiers.find((x) => x.id === b.dataset.tier);
    const flow = $('[data-flow]');
    flow.hidden = false;
    flow.innerHTML = `<div class="flex items-center justify-between"><h2 class="display text-[13.5px] font-bold">Upgrade to ${esc(t.name)}</h2><button class="text-[11px] text-muted" data-close>✕</button></div>
      <p class="mt-1 text-[11.5px] text-muted">Step 1 — choose a payment method, step 2 — pay to the address shown, step 3 — upload the slip and submit.</p>
      <div class="mt-3 flex flex-wrap gap-2">${(d.methods || []).map((m) => `<button class="btn btn-ghost btn-sm" data-method="${esc(m.id)}">${esc(m.label)}</button>`).join('')}</div>
      <div class="mt-3" data-address></div>
      <div class="mt-3"><label class="field-label">Payment slip</label><input type="file" accept="image/*" class="field" data-slip /></div>
      <button class="btn btn-dark mt-3" data-submit-upgrade disabled>Submit upgrade request</button>`;
    flow.scrollIntoView({ behavior: 'smooth', block: 'center' });
    $('[data-close]').onclick = () => (flow.hidden = true);

    let method = null;
    let slip = null;
    const addr = $('[data-address]');
    const submit = $('[data-submit-upgrade]');

    $$('[data-method]').forEach((mb) => (mb.onclick = () => {
      method = mb.dataset.method;
      const addresses = d.addresses || {};
      const values = method === 'crypto'
        ? Object.entries(addresses).map(([k, v]) => `${k}: ${v}`).join('\n')
        : method === 'giftcard'
          ? (d.pay?.giftcard?.instructions || 'Send the gift card code in the reference field, then upload the receipt.')
          : method === 'loan'
            ? (d.pay?.loan?.instructions || 'Loan-funded upgrades are confirmed by the credit team.')
            : 'Contact support for the payment details of this method.';
      addr.innerHTML = `<div class="rounded-lg bg-page p-3"><div class="text-[10px] uppercase tracking-wide text-muted">Pay ${fmtUSD(t.fee)} via ${esc(method)}</div>
        <pre class="mt-1 whitespace-pre-wrap break-all text-[11.5px] font-medium">${esc(values)}</pre>
        <button class="btn btn-ghost btn-sm mt-2" data-copy-addr>Copy details</button></div>`;
      $('[data-copy-addr]').onclick = async () => { try { await navigator.clipboard.writeText(values); toast('Payment details copied.'); } catch { toast('Copy failed.', 'err'); } };
      submit.disabled = !(method && slip);
    }));

    $('[data-slip]').onchange = async (e) => {
      const f = e.target.files?.[0];
      if (!f) return;
      try { slip = await readImage(f, 1100, 0.75); submit.disabled = !(method && slip); } catch { toast('Could not read that image.', 'err'); }
    };

    submit.onclick = async () => {
      submit.disabled = true;
      try {
        const r = await api('/api/upgrade/request', { method: 'POST', body: JSON.stringify({ tier: t.id, method, address: addr.querySelector('pre')?.textContent, slip }) });
        toast(r.message || 'Submitted.');
        upgrade();
      } catch (err) { toast(err.message, 'err'); submit.disabled = false; }
    };
  }));
}

/* ================================================================= LOAN */

export async function loan() {
  const d = await api('/api/loans');
  if (!d.ok) return gate();
  const eligible = d.eligibility;
  view(`<div class="mx-auto max-w-[820px] space-y-3">
    <div class="flex items-center gap-2"><a class="text-[12px] text-muted" href="/dashboard">← Dashboard</a><h1 class="display text-[18px] font-bold">Loan centre</h1></div>

    <div class="grad-card grad-blue">
      <div class="cap">Your loan eligibility</div>
      <div class="amt numeric">${fmtUSD(eligible)}</div>
      <div class="usd">Based on your deposits (${fmtUSD(d.deposited)}), invested capital (${fmtUSD(d.invested)}) and account performance.</div>
      <div class="note">New accounts start at ${fmtUSD(d.base.min)}–${fmtUSD(d.base.max)}. Grow your account to raise your ceiling.</div>
    </div>

    <div class="card p-4">
      <h2 class="display text-[13.5px] font-bold">Apply for a loan</h2>
      <p class="mt-1 text-[11.5px] text-muted">Approved loans are credited straight to your Capital balance and can fund an investment plan.</p>
      <div class="mt-3 grid gap-3 sm:grid-cols-2">
        <div><label class="field-label">Amount (USD)</label><input class="field" type="number" min="${d.base.min}" max="${eligible}" data-loan-amount placeholder="${d.base.min} – ${eligible}" /></div>
        <div><label class="field-label">Purpose</label><input class="field" data-loan-purpose placeholder="e.g. grow my Growth plan" /></div>
      </div>
      <button class="btn btn-dark mt-3" data-loan-apply>Submit loan application</button>
    </div>

    <div class="card p-4">
      <h2 class="display text-[13.5px] font-bold">Loan applications</h2>
      ${(d.applications || []).length ? d.applications.map((a) => `<div class="border-b border-line py-2.5 last:border-0">
        <div class="flex flex-wrap items-center justify-between gap-2"><div><b class="text-[12.5px]">${fmtUSD(a.amount)}</b> <span class="text-[10.5px] text-muted">· ${esc(a.purpose || 'No purpose given')} · ${dateShort(a.created_at)}</span></div>${badge(a.status)}</div>
        ${a.requirements ? `<p class="mt-1 rounded-lg bg-warn-bg p-2 text-[11px] text-[#5b4a17]"><b>Requirements:</b> ${esc(a.requirements)}</p>` : ''}
        ${a.note ? `<p class="mt-1 text-[10.5px] text-muted">${esc(a.note)}</p>` : ''}
      </div>`).join('') : '<p class="py-2 text-[11.5px] text-muted">No loan applications yet.</p>'}
    </div>
  </div>`);

  $('[data-loan-apply]').onclick = async (e) => {
    e.currentTarget.disabled = true;
    try {
      const r = await api('/api/loans/apply', { method: 'POST', body: JSON.stringify({ amount: $('[data-loan-amount]').value, purpose: $('[data-loan-purpose]').value }) });
      toast(r.message || 'Submitted.');
      loan();
    } catch (err) { toast(err.message, 'err'); e.currentTarget.disabled = false; }
  };
}

/* ============================================================= PROGRAMS */

/* ================================================================= CHAT */

export async function chat() {
  const [d, shares] = await Promise.all([
    api('/api/chat'),
    api('/api/chat/shares').catch(() => ({ shares: [] })),
  ]);
  if (!d.ok) return gate();
  const t = d.openThread;

  view(`<div class="mx-auto max-w-[760px] space-y-3">
    <div class="flex items-center gap-2"><a class="text-[12px] text-muted" href="/dashboard">← Dashboard</a><h1 class="display text-[18px] font-bold">Support chat</h1></div>

    <div class="card p-4">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div><div class="text-[10px] uppercase tracking-wide text-muted">Open case</div><div class="display text-[13px] font-bold">${t ? esc(t.case_name) : 'No open case'}</div></div>
        ${t ? `<button class="btn btn-ghost btn-sm" data-copy-case="${esc(t.case_id)}">Case ID: ${esc(t.case_id)} · copy</button>` : ''}
      </div>
      <div class="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 rounded-lg bg-page px-2.5 py-2 text-[10.5px] text-muted" data-support-status>
        <span data-status-dot class="inline-block h-[7px] w-[7px] shrink-0 rounded-full bg-[#c9ced6]"></span>
        <span data-status-text>Checking operator availability…</span>
        <button class="btn btn-ghost btn-sm ml-auto hidden" data-push-enable>Enable alerts</button>
      </div>
      <div class="mt-3 flex gap-1.5 overflow-x-auto pb-1" data-quick>
        ${['Deposit Help', 'Withdraw Help', 'Forgot Password', 'Check Balance', 'Talk to Human'].map((q) => `<button class="btn btn-ghost btn-sm shrink-0" data-quick-q="${esc(q)}">${esc(q)}</button>`).join('')}
      </div>
      <div class="relative mt-1">
        <div class="space-y-2 overflow-y-auto overscroll-contain" style="height:calc(100dvh - 320px);min-height:320px;max-height:calc(100dvh - 260px)" data-msg-list>${chatMessagesHtml(d.messages || [], d.supportTyping)}</div>
        <button class="btn btn-dark btn-sm absolute bottom-3 right-3 hidden shadow-lg" data-jump-latest>↓ New messages · Jump to latest</button>
      </div>
      <div class="mt-3 flex items-center gap-2">
        <input class="field" data-msg placeholder="Write a message to support…" autocomplete="off" />
        <input type="file" accept="image/*" data-msg-file hidden />
        <button class="btn btn-ghost btn-sm" data-attach title="Send a screenshot">📎</button>
        <button class="btn btn-dark btn-sm" data-send>Send</button>
      </div>
      <p class="mt-1 text-[10px] text-muted">Send a screenshot with 📎 — the worker circles the exact button to tap and walks you to the next step.</p>
      <p class="mt-2 text-[10px] text-muted">The Assetpulse assistant answers first; a human operator sees everything you write and can take over this case at any time — when they do, the assistant stays quiet. When a case is resolved the messages are archived and only the case ID stays visible.</p>
    </div>

    <div class="card p-4">
      <h2 class="display text-[13.5px] font-bold">Shared case conversations</h2>
      ${(shares.shares || []).length ? shares.shares.map((s) => `<div class="flex flex-wrap items-center justify-between gap-2 border-b border-line py-2 last:border-0 text-[11.5px]">
        <div><b>${esc(s.case_name || s.case_id)}</b> <span class="text-muted">· ${esc(s.case_id)} · ${dateShort(s.created_at)}</span></div>
        <button class="btn btn-ghost btn-sm" data-open-share="${s.id}">Show chat session</button>
      </div>`).join('') : '<p class="py-2 text-[11.5px] text-muted">No conversations have been shared with you yet.</p>'}
      <div data-share-view></div>
    </div>

    <div class="card p-4">
      <h2 class="display text-[13.5px] font-bold">Past cases</h2>
      <div class="mt-2 flex flex-wrap gap-2">
        <input class="field flex-1" data-rollback-input placeholder="Paste a Case ID (GC-2026-123456) to reopen it" />
        <button class="btn btn-ghost btn-sm" data-rollback-find>Find Chat</button>
      </div>
      <div class="mt-1" data-rollback-msg></div>
      ${(d.history || []).length ? d.history.map((h) => `<div class="flex flex-wrap items-center justify-between gap-2 border-b border-line py-2 last:border-0 text-[11.5px]">
        <div>${esc(h.case_name)}<div class="text-[10px] text-muted">${esc(h.case_id)} · ${dateShort(h.resolved_at || h.updated_at)}</div></div>
        <div class="flex items-center gap-1.5"><span class="badge-live">resolved</span><button class="btn btn-ghost btn-sm" data-rollback-case="${esc(h.case_id)}">Rollback</button></div>
      </div>`).join('') : '<p class="py-2 text-[11.5px] text-muted">No resolved cases yet.</p>'}
    </div>
  </div>`);

  const rollback = async (caseId) => {
    const note = $('[data-rollback-msg]');
    if (note) note.innerHTML = '<span class="text-[11px] text-muted">Restoring the case…</span>';
    try {
      await api('/api/chat/rollback', { method: 'POST', body: JSON.stringify({ caseId }) });
      toast('Case ' + caseId + ' restored.');
      await chat();
    } catch (e) {
      if (note) note.innerHTML = `<span class="text-[11px] text-[#b91c1c]">${esc(e.message)}</span>`;
    }
  };
  $$('[data-rollback-case]').forEach((b) => (b.onclick = () => rollback(b.dataset.rollbackCase)));
  const rfind = $('[data-rollback-find]');
  if (rfind) rfind.onclick = () => {
    const v = ($('[data-rollback-input]')?.value || '').trim().toUpperCase();
    if (!v) { toast('Paste your Case ID first.', 'err'); return; }
    rollback(v);
  };

  const list = $('[data-msg-list]');
  const input = $('[data-msg]');
  let lastMessages = d.messages || [];
  let supportTyping = !!d.supportTyping;
  let sending = false;

  const jump = $('[data-jump-latest]');
  if (jump) jump.onclick = () => {
    list.scrollTop = list.scrollHeight;
    jump.classList.add('hidden');
  };

  /* Sticky bottom: repaint only follows the conversation when the reader is
     already at (or near) the bottom. Scrolling up to read older messages is
     never undone by the 3 s poll or the word-by-word stream. */
  function paint(messages, typing, opts) {
    if (!list) return;
    const force = !!(opts && opts.force);
    const prevTop = list.scrollTop;
    const nearBottom = list.scrollHeight - list.scrollTop - list.clientHeight < 80;
    const next = messages || lastMessages;
    const appended = next.length > lastMessages.length;
    lastMessages = next;
    supportTyping = !!typing;
    list.innerHTML = chatMessagesHtml(lastMessages, supportTyping);
    if (force || nearBottom) {
      list.scrollTop = list.scrollHeight;
      if (jump) jump.classList.add('hidden');
    } else {
      list.scrollTop = prevTop;
      if (jump && appended) jump.classList.remove('hidden');
    }
    bindCerts();
    bindTerms();
  }
  paint(lastMessages, supportTyping, { force: true });

  function bindTerms() {
    $$('[data-chat-terms]').forEach((cb) => (cb.onchange = async () => {
      if (!cb.checked || cb.disabled) return;
      cb.disabled = true;
      try {
        const r = await api('/api/terms/accept', { method: 'POST', body: JSON.stringify({ id: +cb.dataset.chatTerms, via: 'support_chat' }) });
        toast(r.message || 'Terms accepted.');
        const d2 = await api('/api/chat');
        lastMessages = d2.messages || [];
        paint(lastMessages, !!d2.supportTyping);
      } catch (err) { cb.checked = false; cb.disabled = false; toast(err.message || 'Could not accept the terms.', 'err'); }
    }));
  }
  function bindCerts() {
    $$('[data-cert]').forEach((b) => (b.onclick = async () => {
      try {
        const r = await api(`/api/chat/certificate?id=${b.dataset.cert}`);
        const box = document.createElement('div');
        box.className = 'fixed inset-0 z-[80] grid place-items-center bg-black/60 p-4';
        box.innerHTML = `<div class="w-full max-w-[560px] rounded-2xl bg-white p-4"><div class="flex items-center justify-between"><b class="text-[13px]">Assetpulse company certificate</b><button class="text-[18px] text-muted" data-x>✕</button></div><img src="${r.image}" class="mt-3 w-full rounded-lg" alt="Company certificate" /><p class="mt-2 text-[10px] text-muted">Viewed once. The button is now removed from the chat.</p></div>`;
        document.body.appendChild(box);
        box.querySelector('[data-x]').onclick = () => box.remove();
      } catch (err) { toast(err.message, 'err'); chat(); }
    }));
  }
  bindCerts();

  /* ---- operator availability: is a human here, and how fast do they answer ---- */
  (function initSupportStatus() {
    const box = document.querySelector('[data-support-status]');
    if (!box) return;
    const dot = box.querySelector('[data-status-dot]');
    const txt = box.querySelector('[data-status-text]');
    let timer = null;

    async function refresh() {
      try {
        const s = await api('/api/chat/status');
        const avg = s.avgFirstReplyMinutes == null
          ? 'no measured history yet'
          : `average first reply ${s.avgFirstReplyMinutes} min`;
        const caseBit = s.caseId ? ` · case ${esc(s.caseId)}` : '';
        dot.style.background = s.online ? '#16a34a' : '#c9ced6';
        if (s.online) {
          const who = s.agentsOnline === 1 ? 'A support operator is online' : `${s.agentsOnline} support operators are online`;
          txt.innerHTML = `<b class="text-[#111]">${who}</b> · ${avg}${caseBit}`;
        } else {
          txt.innerHTML = `No operator online right now · ${avg}${caseBit} — send your message and you'll be notified by email when a human replies`;
        }
      } catch (_) { /* status is best-effort; never block the chat on it */ }
    }

    /* ---- web push: opt-in, never an unprompted permission dialog ---- */
    (function initPush() {
      const btn = box.querySelector('[data-push-enable]');
      if (!btn) return;
      if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) return;

      const b64ToBytes = (s) => {
        const pad = '='.repeat((4 - (s.length % 4)) % 4);
        const raw = atob((s + pad).replace(/-/g, '+').replace(/_/g, '/'));
        const out = new Uint8Array(raw.length);
        for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
        return out;
      };

      async function registerAndSubscribe() {
        const reg = await navigator.serviceWorker.register('/sw.js', { scope: '/' });
        await navigator.serviceWorker.ready;
        const cfg = await api('/api/push/key');
        if (!cfg || !cfg.publicKey) throw new Error('Push is not configured yet.');
        let sub = await reg.pushManager.getSubscription();
        if (!sub) {
          sub = await reg.pushManager.subscribe({
            userVisibleOnly: true,
            applicationServerKey: b64ToBytes(cfg.publicKey),
          });
        }
        await api('/api/push/subscribe', { method: 'POST', body: JSON.stringify({ subscription: sub.toJSON() }) });
        return sub;
      }

      async function sync() {
        if (Notification.permission === 'denied') { btn.hidden = true; return; }
        if (Notification.permission === 'granted') {
          try { await registerAndSubscribe(); btn.hidden = true; } catch (_) { btn.hidden = true; }
          return;
        }
        btn.hidden = false;
      }

      btn.onclick = async () => {
        btn.disabled = true;
        try {
          const perm = await Notification.requestPermission();
          if (perm !== 'granted') { toast('Notifications were not allowed in this browser.', 'err'); return; }
          await registerAndSubscribe();
          toast('Alerts enabled — you will be notified when support replies.');
          btn.hidden = true;
        } catch (err) {
          toast(err.message || 'Could not enable notifications.', 'err');
          btn.hidden = false;
        } finally { btn.disabled = false; }
      };

      sync();
    })();

    refresh();
    timer = setInterval(refresh, 30000);
    /* the app re-renders views; stop polling once this node is gone */
    const guard = setInterval(() => {
      if (!document.body.contains(box)) { clearInterval(timer); clearInterval(guard); }
    }, 15000);
  })();

  /* A first message is what CREATES the case, so the composer must be wired
     before a thread exists. Only the "copy case ID" control needs a thread. */
  {
    const copyBtn = $('[data-copy-case]');
    if (copyBtn && t) copyBtn.onclick = async () => { try { await navigator.clipboard.writeText(t.case_id); toast('Case ID copied.'); } catch { toast('Copy failed.', 'err'); } };

    /* ---- the investor is typing: the operator console shows it live ---- */
    let typingOff = null;
    let lastPing = 0;
    const pingTyping = (typing) => api('/api/chat/typing', { method: 'POST', body: JSON.stringify({ typing }) }).catch(() => {});
    input.oninput = () => {
      const now = Date.now();
      if (now - lastPing > 1500) { lastPing = now; pingTyping(true); }
      clearTimeout(typingOff);
      typingOff = setTimeout(() => pingTyping(false), 3500);
    };

    /* ---- send: the assistant shows a typing indicator for 2 s ---- */
    const measureGuide = () => {
      const guide = window.APSupport && window.APSupport.lastGuideMeta ? window.APSupport.lastGuideMeta() : null;
      if (!guide) return { page: location.pathname, anchor: null, found: false };
      const page = location.pathname;
      const selectors = guide.selectors || (guide.selector ? [guide.selector] : []);
      if (guide.page && guide.page !== page) return { page, anchor: null, found: false };
      for (const sel of selectors) {
        let el = null;
        try { el = document.querySelector(sel); } catch (_) { el = null; }
        if (!el) continue;
        const r = el.getBoundingClientRect();
        if (!r.width || !r.height) continue;
        return { page, found: true, anchor: {
          x: +(r.left / innerWidth).toFixed(4), y: +(r.top / innerHeight).toFixed(4),
          w: +(r.width / innerWidth).toFixed(4), h: +(r.height / innerHeight).toFixed(4),
          cx: +((r.left + r.width / 2) / innerWidth).toFixed(4), cy: +((r.top + r.height / 2) / innerHeight).toFixed(4),
        } };
      }
      return { page, anchor: null, found: false };
    };

    const screenshotData = (file) => new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const img = new Image();
        img.onload = () => {
          const scale = Math.min(1, 1200 / (img.width || 1200));
          const c = document.createElement('canvas');
          c.width = Math.round(img.width * scale); c.height = Math.round(img.height * scale);
          c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
          resolve(c.toDataURL('image/jpeg', 0.72));
        };
        img.onerror = reject;
        img.src = reader.result;
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });

    const send = async (file) => {
      const text = input.value.trim();
      if ((!text && !file) || sending) return;
      const spot = file ? measureGuide() : null;
      sending = true;
      input.value = '';
      clearTimeout(typingOff);
      pingTyping(false);

      const started = Date.now();
      const optimistic = lastMessages.concat([{ id: 'pending', role: 'user', body: text || '📎 Screenshot', created_at: new Date().toISOString(),
        kind: file ? 'image' : 'text', meta: file && spot ? { localUrl: null, anchor: spot.anchor, label: 'Your screenshot' } : null }]);
      paint(optimistic, false, { force: true });

      try {
        let attachment = null;
        if (file) {
          const dataUrl = await screenshotData(file);
          attachment = { data: dataUrl, mime: 'image/jpeg', name: file.name || 'screenshot.jpg' };
        }
        const r = await api('/api/chat/message', { method: 'POST', body: JSON.stringify({
          body: text,
          attachment,
          page: spot ? spot.page : location.pathname,
          anchor: spot ? spot.anchor : null,
          found: !!(spot && spot.found),
        }) });
        if (r && r.auto) {
          /* BRAIN BOX — thinking, then the three bouncing dots, then the answer
             streams in word by word instead of landing all at once. */
          const hard = /deposit|withdraw|scam|legit|balance|password|human|network|why|how|guarantee|double/i.test(text) || text.length > 70;
          await new Promise((res) => setTimeout(res, hard ? 1200 : 700));
          paint(optimistic, 'assistant');
          const hold = Number(r && r.typingMs) || 1400;
          await new Promise((res) => setTimeout(res, Math.max(1000, hold)));
          const reply = r && r.reply ? String(r.reply) : '';
          if (reply && !(r.guide && r.guide.flow)) {
            const words = reply.split(/(\s+)/);
            const tmp = { id: 'stream', role: 'support', body: '', kind: 'auto', created_at: new Date().toISOString() };
            const base = optimistic.concat([tmp]);
            let i = 0;
            while (i < words.length) {
              i += 2;
              tmp.body = words.slice(0, i).join('');
              paint(base, false);
              await new Promise((res) => setTimeout(res, 55));
            }
          }
        }
        const nd = await api('/api/chat');
        paint(nd.messages || [], nd.supportTyping);
        if (r && r.handedOff) toast('A support operator has this case — the assistant will stay quiet.');
        else if (r && !r.auto) toast('Message sent.');
      } catch (err) {
        toast(err.message, 'err');
        paint(lastMessages, supportTyping);
      } finally {
        sending = false;
      }
    };
    $('[data-send]').onclick = () => send();
    $$('[data-quick-q]').forEach((b) => (b.onclick = () => {
      input.value = b.dataset.quickQ;
      send();
    }));
    const fileInput = $('[data-msg-file]');
    const attachBtn = $('[data-attach]');
    if (attachBtn && fileInput) {
      attachBtn.onclick = () => fileInput.click();
      fileInput.onchange = () => {
        const f = fileInput.files && fileInput.files[0];
        fileInput.value = '';
        if (f) send(f);
      };
    }
    input.onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); send(); } };

    /* ---- live thread: operator replies and "Support is typing…" ---- */
    clearInterval(window.__apChatTimer);
    window.__apChatTimer = setInterval(async () => {
      if (document.hidden || !document.body.contains(list)) { clearInterval(window.__apChatTimer); return; }
      if (document.querySelector('#modal-root.open') || document.activeElement === input) return;
      if (sending) return;
      try {
        const nd = await api('/api/chat');
        if (!nd.ok || !nd.openThread) return;
        const sig = (nd.messages || []).map((m) => m.id).join(',') + '|' + (nd.supportTyping ? 1 : 0);
        const cur = lastMessages.map((m) => m.id).join(',') + '|' + (supportTyping ? 1 : 0);
        if (sig === cur) return;
        paint(nd.messages || [], nd.supportTyping);
      } catch (_) {}
    }, 5000);
  }

  $$('[data-open-share]').forEach((b) => (b.onclick = async () => {
    try {
      const r = await api(`/api/chat/share?id=${b.dataset.openShare}`);
      $('[data-share-view]').innerHTML = `<div class="mt-3 rounded-lg border border-line p-3">
        <div class="text-[10px] uppercase tracking-wide text-muted">${esc(r.caseName)} · ${esc(r.caseId)}</div>
        <div class="mt-2 space-y-1.5">${(r.messages || []).map((m) => `<div class="${m.role === 'admin' || m.role === 'support' ? 'text-left' : 'text-right'}"><div class="inline-block max-w-[85%] rounded-lg px-2.5 py-1.5 text-[11.5px] ${m.role === 'admin' ? 'bg-page' : m.role === 'support' ? 'bg-[#eef4ff] text-[#0f172a]' : 'bg-[#1b2330] text-white'}">${esc(m.body)}</div></div>`).join('')}</div>
      </div>`;
    } catch (err) { toast(err.message, 'err'); }
  }));
}

/* One renderer for the thread, used by the first paint, after sending and by the
   live poll — so a bubble never changes shape depending on which path drew it. */
function chatMessagesHtml(messages, supportTyping) {
  const rows = (messages || []).map((m) => {
    const left = m.role === 'admin' || m.role === 'support';
    const tmeta = (() => { if (!m.meta) return {}; if (typeof m.meta === 'string') { try { return JSON.parse(m.meta); } catch (_) { return {}; } } return m.meta; })();
    if (m.kind === 'terms_checkbox' || tmeta.termsId) {
      const tid = tmeta.termsId || '';
      const accepted = m.terms_status === 'accepted';
      const label = tmeta.message || String(m.body || '').replace(/^☑️\s*Terms acceptance required:\s*/i, '');
      return `<div class="text-left" data-term-msg="${esc(tid)}">
        <div class="mb-0.5 text-[9.5px] font-semibold uppercase tracking-wide text-muted">Support team</div>
        <div class="inline-block max-w-[90%] rounded-xl border border-[#bfdbfe] bg-[#f5f9ff] px-3 py-2 text-[12px] text-[#0f172a]">
          <label style="display:flex;align-items:flex-start;gap:8px;cursor:${accepted ? 'default' : 'pointer'}">
            <input type="checkbox" data-chat-terms="${esc(String(tid))}" ${accepted ? 'checked disabled' : ''} style="margin-top:2px;width:18px;height:18px;accent-color:#1a6def" />
            <span>${esc(label)} ${accepted ? '<b style="color:#0f9b6c">— Accepted ✓</b>' : '<b>— tick to accept</b>'}</span>
          </label>
        </div>
        <div class="mt-0.5 text-[9.5px] text-muted">${dateShort(m.created_at)}</div>
      </div>`;
    }
    const rich = m.kind === 'guide' || m.kind === 'image' || (m.meta && String(m.meta).indexOf('attachmentId') > -1);
    if (rich && window.APSupport && typeof window.APSupport.row === 'function') {
      const cert = m.kind === 'certificate' ? '' : '';
      return window.APSupport.row(m, !left) + cert;
    }
    const cert = m.kind === 'certificate'
      ? (m.consumed_at
        ? '<div class="mt-2 text-[10px] text-muted">Certificate viewed — the button was removed after one view.</div>'
        : `<button class="btn btn-blue btn-sm mt-2" data-cert="${m.id}">View company certificate</button>`)
      : '';
    return `<div class="${left ? 'text-left' : 'text-right'}">
      ${m.role === 'support' ? '<div class="mb-0.5 text-[9.5px] font-semibold uppercase tracking-wide text-muted">Assetpulse assistant</div>' : ''}
      ${m.role === 'admin' ? '<div class="mb-0.5 text-[9.5px] font-semibold uppercase tracking-wide text-muted">Support team</div>' : ''}
      <div class="inline-block max-w-[85%] rounded-xl px-3 py-2 text-[12px] ${m.role === 'admin' ? 'bg-page' : m.role === 'support' ? 'bg-[#eef4ff] text-[#0f172a]' : 'bg-[#1b2330] text-white'}">${esc(m.body)}${cert}</div>
      <div class="mt-0.5 text-[9.5px] text-muted">${m.id === 'pending' ? 'sending…' : dateShort(m.created_at)}</div>
    </div>`;
  }).join('');

  const typing = supportTyping
    ? `<div class="text-left" data-typing-row>
         <div class="mb-0.5 text-[9.5px] font-semibold uppercase tracking-wide text-muted">${supportTyping === 'assistant' ? 'Assetpulse assistant' : 'Support team'}</div>
         <div class="inline-flex items-center gap-1.5 rounded-xl bg-[#eef4ff] px-3 py-2 text-[11.5px] text-[#41556f]">
           <span>${supportTyping === 'assistant' ? 'Support assistant is typing now — please wait a moment' : 'Our support team is typing now'}</span>
           <span class="ap-dots" aria-hidden="true"><i></i><i></i><i></i></span>
         </div>
       </div>`
    : '';

  const empty = !rows && !typing
    ? '<p class="py-3 text-[12px] text-muted">Start a case and our team will reply here. Every case gets its own case ID.</p>'
    : '';

  return `<style>
    .ap-dots{display:inline-flex;align-items:center;gap:2px;margin-left:1px}
    .ap-dots i{width:4px;height:4px;border-radius:99px;background:#7f97b8;display:block;animation:apDot 1.05s infinite ease-in-out}
    .ap-dots i:nth-child(2){animation-delay:.15s}
    .ap-dots i:nth-child(3){animation-delay:.3s}
    @keyframes apDot{0%,60%,100%{opacity:.35;transform:translateY(0)}30%{opacity:1;transform:translateY(-2px)}}
  </style>` + rows + typing + empty;
}

/* ============================================================ COMMUNITY */

export async function community() {
  const d = await api('/api/community');
  if (!d.ok) return gate();
  const avg = d.reviews.length ? (d.reviews.reduce((s, r) => s + r.rating, 0) / d.reviews.length).toFixed(1) : '—';
  view(`<div class="mx-auto max-w-[820px] space-y-3">
    <div class="flex items-center gap-2"><a class="text-[12px] text-muted" href="/dashboard">← Dashboard</a><h1 class="display text-[18px] font-bold">Suggestions &amp; reviews</h1></div>

    <div class="card p-4">
      <div class="flex items-center justify-between"><div><div class="text-[11px] text-muted">Community rating</div><div class="display text-[24px] font-bold">${avg} <span class="text-[12px] text-muted">/ 5</span></div></div><span class="badge-live">${d.reviews.length} approved reviews</span></div>
      <div class="mt-3 rounded-lg bg-page p-3">
        <div class="text-[11.5px] font-semibold">Leave a review</div>
        <div class="mt-2 flex gap-1" data-stars>${[1, 2, 3, 4, 5].map((i) => `<button class="text-[22px] leading-none text-[#f0b429]" data-star="${i}">★</button>`).join('')}</div>
        <textarea class="field mt-2" rows="3" data-review placeholder="Tell other investors how Assetpulse has worked for you…"></textarea>
        <button class="btn btn-dark btn-sm mt-2" data-submit-review>Submit review</button>
        <p class="mt-1 text-[10px] text-muted">Reviews appear publicly only after an admin approves them.</p>
      </div>
      <div class="mt-3 rounded-lg border border-line p-3">
        <div class="text-[11.5px] font-semibold">Send a suggestion to the team</div>
        <p class="text-[10.5px] text-muted">Suggestions are private — only admins can see them. If the team finds yours useful you get a reward in your Bonus balance.</p>
        <textarea class="field mt-2" rows="3" data-suggestion placeholder="What should we improve or add?"></textarea>
        <button class="btn btn-ghost btn-sm mt-2" data-submit-suggestion>Send suggestion</button>
      </div>
    </div>

    ${(d.myReviews || []).length ? `<div class="card p-4"><h2 class="display text-[13px] font-bold">My reviews</h2>
      ${d.myReviews.map((r) => `<div class="flex items-start justify-between gap-2 border-b border-line py-2 last:border-0"><div class="text-[11.5px]">${'★'.repeat(r.rating)} ${esc(r.body.slice(0, 90))}…</div>${badge(r.status)}</div>`).join('')}</div>` : ''}

    ${(d.suggestions || []).length ? `<div class="card p-4"><h2 class="display text-[13px] font-bold">My suggestions</h2>
      ${d.suggestions.map((s) => `<div class="border-b border-line py-2 last:border-0"><div class="flex items-center justify-between gap-2 text-[11.5px]"><span>${esc(s.body.slice(0, 110))}…</span>${badge(s.status)}</div>
      ${s.reward ? `<div class="text-[10.5px] text-green">+${fmtUSD(s.reward)} bonus reward</div>` : ''}</div>`).join('')}</div>` : ''}

    <div class="space-y-2">
      ${d.reviews.map((r) => `<div class="card p-4">
        <div class="flex items-center justify-between"><div class="text-[12px] font-semibold">${esc(r.name)} <span class="text-[10px] font-normal text-muted">· ${esc(r.country || '')}</span></div><span class="text-[#f0b429] text-[12px]">${'★'.repeat(r.rating)}</span></div>
        <p class="mt-1 text-[11.5px] leading-relaxed text-muted">${esc(r.body)}</p>
        <div class="mt-1 text-[9.5px] text-muted">${dateShort(r.created_at)}</div>
      </div>`).join('')}
    </div>
  </div>`);

  let stars = 5;
  $$('[data-star]').forEach((b) => (b.onclick = () => {
    stars = +b.dataset.star;
    $$('[data-star]').forEach((x) => (x.style.opacity = +x.dataset.star <= stars ? '1' : '.3'));
  }));
  $('[data-submit-review]').onclick = async (e) => {
    e.currentTarget.disabled = true;
    try {
      const me = await api('/api/me');
      const r = await api('/api/reviews', { method: 'POST', body: JSON.stringify({ name: me.user?.fullName, rating: stars, body: $('[data-review]').value }) });
      toast(r.message || 'Review submitted for approval.');
      community();
    } catch (err) { toast(err.message, 'err'); e.currentTarget.disabled = false; }
  };
  $('[data-submit-suggestion]').onclick = async (e) => {
    e.currentTarget.disabled = true;
    try {
      const r = await api('/api/suggestions', { method: 'POST', body: JSON.stringify({ body: $('[data-suggestion]').value }) });
      toast(r.message || 'Suggestion sent.');
      community();
    } catch (err) { toast(err.message, 'err'); e.currentTarget.disabled = false; }
  };
}

/* ============================================================== SETTINGS */

export async function settings() {
  const [d, lim] = await Promise.all([api('/api/me'), api('/api/limits')]);
  if (!d.user) return gate();
  const u = d.user;
  const tierName = tierNameOf(u);

  view(`<div class="mx-auto max-w-[820px] space-y-3">
    <div class="flex items-center gap-2"><a class="text-[12px] text-muted" href="/dashboard">← Dashboard</a><h1 class="display text-[18px] font-bold">Account settings</h1></div>

    <div class="tier-band ${u.tier}">
      <div><div class="text-[10px] uppercase tracking-[0.14em] opacity-70">Account tier</div><div class="display flex flex-wrap items-center gap-2 text-[18px] font-extrabold">${esc(tierName)} ${tierPill(u, { compact: true })}</div></div>
      <a class="btn btn-ghost btn-sm" href="/upgrade" ${u.tier !== 'free' ? 'hidden' : ''}>Upgrade</a>
    </div>

    <div class="card p-4">
      <h2 class="display mb-3 text-[13.5px] font-bold">Profile</h2>
      <div class="flex items-center gap-3">
        <div data-avatar-preview>
          ${u.avatar ? `<img src="${u.avatar}" class="h-14 w-14 rounded-full object-cover" alt="" />` : `<span class="grid h-14 w-14 place-items-center rounded-full bg-[#eef2f8] text-[16px] font-bold text-[#41556f]">${esc((u.fullName || 'A').slice(0, 2).toUpperCase())}</span>`}
        </div>
        <div>
          <label class="btn btn-ghost btn-sm cursor-pointer">Upload picture<input type="file" accept="image/*" class="hidden" data-avatar-file /></label>
          <p class="mt-1 text-[10.5px] text-muted">PNG/JPEG/WebP, cropped to a circle.</p>
        </div>
      </div>
      <div class="mt-4 grid gap-3 sm:grid-cols-2">
        <div><label class="field-label">Full name</label><input class="field" id="pf-name" value="${esc(u.fullName)}" /></div>
        <div><label class="field-label">Username</label><input class="field" id="pf-username" value="${esc(u.username || '')}" /></div>
        <div><label class="field-label">Email</label><div class="flex gap-1"><input class="field" id="pf-email" value="${esc(u.email)}" disabled /><button class="btn btn-ghost btn-sm shrink-0" data-change-email>Change</button></div></div>
        <div><label class="field-label">Phone number</label><input class="field" id="pf-phone" value="${esc(u.phone || '')}" /></div>
        <div class="sm:col-span-2"><label class="field-label">Country</label><input class="field" id="pf-country" value="${esc(u.country || '')}" /></div>
      </div>
      <button class="btn btn-dark mt-4" data-save>Save profile</button>
    </div>

    <div class="card p-4">
      <h2 class="display text-[13.5px] font-bold">Security</h2>
      <div class="mt-3 grid gap-3 sm:grid-cols-2">
        <div class="rounded-lg bg-page p-3">
          <div class="text-[11.5px] font-semibold">Transaction PIN</div>
          <p class="text-[10.5px] text-muted">${u.hasPin ? 'A PIN is set on this account.' : 'No PIN set yet.'}</p>
          <div class="mt-2 flex gap-2"><input class="field text-[12px]" data-pin placeholder="4-digit PIN" maxlength="4" inputmode="numeric" /><button class="btn btn-ghost btn-sm" data-save-pin>Save</button></div>
        </div>
        <div class="rounded-lg bg-page p-3">
          <div class="text-[11.5px] font-semibold">Password</div>
          <p class="text-[10.5px] text-muted">We email a single-use reset link.</p>
          <button class="btn btn-ghost btn-sm mt-2" data-resetpw>Send reset link</button>
        </div>
        <div class="rounded-lg bg-page p-3">
          <div class="text-[11.5px] font-semibold">Email verification</div>
          <p class="text-[10.5px] text-muted">${u.emailVerified ? 'Your email is verified.' : 'Your email is not verified yet.'}</p>
          ${u.emailVerified ? '<span class="badge-live mt-2">✓ verified</span>' : '<button class="btn btn-ghost btn-sm mt-2" data-resend>Resend link</button>'}
        </div>
      </div>
    </div>

    <div class="card p-4">
      <h2 class="display text-[13.5px] font-bold">Account limits</h2>
      <p class="mt-1 text-[10.5px] text-muted">One-time and daily limits for your ${esc(tierName)} account. Unlimited tiers show “no limit”.</p>
      <div class="mt-3 grid gap-2 sm:grid-cols-3 text-[11.5px]">
        ${['deposit', 'withdraw', 'transfer'].map((k) => `<div class="rounded-lg bg-page p-3">
          <div class="text-[10px] uppercase tracking-wide text-muted">${k}</div>
          <div class="mt-1">Once: <b>${lim.limits[`${k}_once`] ? fmtUSD(lim.limits[`${k}_once`]) : 'No limit'}</b></div>
          <div>Daily: <b>${lim.limits[`${k}_daily`] ? fmtUSD(lim.limits[`${k}_daily`]) : 'No limit'}</b></div>
          <div class="text-[10px] text-muted">Used today: ${fmtUSD(lim.used[k] || 0)}</div>
        </div>`).join('')}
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
          <p class="mt-0.5 text-[10.5px] text-muted">Sign in with your fingerprint, face or device PIN — no password to type.</p>
        </div>
        <button class="btn btn-dark btn-sm" data-passkey-add>Add this device</button>
      </div>
      <div class="mt-2 space-y-1.5" data-passkey-list><p class="text-[11px] text-muted">Checking this account…</p></div>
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
  </div>`);

  $('[data-save]').onclick = async (e) => {
    e.currentTarget.disabled = true;
    try {
      const r = await api('/api/profile', { method: 'POST', body: JSON.stringify({ fullName: $('#pf-name').value, username: $('#pf-username').value, phone: $('#pf-phone').value, country: $('#pf-country').value }) });
      toast(r.message || 'Saved.');
    } catch (err) { toast(err.message, 'err'); } finally { e.currentTarget.disabled = false; }
  };
  $('[data-forgot-pin]').onclick = async (e) => {
    e.currentTarget.disabled = true;
    try { const r = await api('/api/auth/forgot-pin', { method: 'POST', body: JSON.stringify({ email: u.email }) }); toast(r.message || 'Check your inbox.'); }
    catch (err) { toast(err.message, 'err'); } finally { e.currentTarget.disabled = false; }
  };
  $('[data-change-email]').onclick = async () => {
    const email = prompt('Enter your new email address', u.email);
    if (!email || email === u.email) return;
    const password = prompt('Confirm with your account password');
    if (!password) return;
    try {
      const r = await api('/api/profile/email', { method: 'POST', body: JSON.stringify({ email, password }) });
      toast(r.message || 'Email updated.');
      if (r.verificationUrl) {
        try { sessionStorage.setItem('ap_verify_url', r.verificationUrl); } catch (_) {}
      }
      settings();
    } catch (err) { toast(err.message, 'err'); }
  };
  $('[data-save-pin]').onclick = async (e) => {
    e.currentTarget.disabled = true;
    try { const r = await api('/api/pin', { method: 'POST', body: JSON.stringify({ pin: $('[data-pin]').value }) }); toast(r.message || 'Saved.'); settings(); }
    catch (err) { toast(err.message, 'err'); e.currentTarget.disabled = false; }
  };
  $('[data-resetpw]').onclick = async () => {
    try { await api('/api/auth/forgot', { method: 'POST', body: JSON.stringify({ email: u.email }) }); toast('Reset link sent to your email.'); }
    catch (err) { toast(err.message, 'err'); }
  };
  $('[data-resend]') && ($('[data-resend]').onclick = async () => {
    try { const r = await api('/api/auth/resend', { method: 'POST' }); toast(r.message || 'Sent.'); } catch (err) { toast(err.message, 'err'); }
  });
  $('[data-deactivate]').onclick = async () => {
    if (!confirm('Deactivate your account? You can reactivate it by signing in again.')) return;
    try { const r = await api('/api/account/status', { method: 'POST', body: JSON.stringify({ deactivate: true, confirm: true }) }); toast(r.message); setTimeout(() => (location.href = '/'), 1200); }
    catch (err) { toast(err.message, 'err'); }
  };
  $('[data-delete]').onclick = async () => {
    const password = prompt('Enter your password to confirm account deletion');
    if (!password) return;
    const confirmText = prompt('Type DELETE to permanently close your account');
    if (!confirmText) return;
    try { const r = await api('/api/account/delete', { method: 'POST', body: JSON.stringify({ password, confirmText }) }); toast(r.message); setTimeout(() => (location.href = '/'), 1200); }
    catch (err) { toast(err.message, 'err'); }
  };
  /* install buttons are handled centrally in app.js (installApp) */
  $('[data-logout]').onclick = () => api('/api/auth/logout').finally(() => (location.href = '/'));
  $('[data-avatar-file]').onchange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await readImage(file, 200, 0.85);
      await api('/api/profile', { method: 'POST', body: JSON.stringify({ avatar: dataUrl }) });
      toast('Picture updated.');
      settings();
    } catch (err) { toast(err.message, 'err'); }
  };

  /* ---------------------------------------------- fingerprint / passkey ---
     Registering this device stores a credential the login page can use with
     the ordinary session cookie. The list below shows what is registered. */
  const pkList = $('[data-passkey-list]');
  const paint = async () => {
    if (!pkList) return;
    let supported = true;
    try {
      if (window.PublicKeyCredential && PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable) {
        supported = await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
      } else supported = false;
    } catch (_) { supported = false; }
    try {
      const r = await api('/api/passkey/list');
      const rows = r.passkeys || [];
      pkList.innerHTML = (rows.length
        ? rows.map((k) => `<div class="flex items-center justify-between gap-2 rounded-lg bg-page px-3 py-2">
            <div><div class="text-[11.5px] font-semibold">${esc(k.label || 'Passkey')}</div>
            <div class="text-[10px] text-muted">added ${dateShort(k.created_at)}${k.last_used_at ? ' · last used ' + dateShort(k.last_used_at) : ''}</div></div>
            <button class="btn btn-ghost btn-sm" data-passkey-remove="${k.id}">Remove</button></div>`).join('')
        : '<p class="text-[11px] text-muted">No fingerprint on this account yet. Tap “Add this device”.</p>')
        + (supported ? '' : '<p class="mt-1 text-[10.5px] text-[#b26a00]">This browser did not report a built-in fingerprint reader. On a phone, open Assetpulse in Chrome/Safari; on a laptop with Windows Hello or Touch ID it works directly.</p>');
    } catch (err) {
      pkList.innerHTML = `<p class="text-[11px] text-[#b91c1c]">Could not read this account’s passkeys — ${esc(err.message || 'try again')}.</p>`;
    }
  };
  paint();

  const addBtn = $('[data-passkey-add]');
  if (addBtn) addBtn.onclick = async () => {
    const label0 = addBtn.textContent;
    if (!(window.PublicKeyCredential && navigator.credentials && navigator.credentials.create)) {
      return toast('This browser cannot create a passkey. Use Chrome on Android or Safari on iPhone.', 'err');
    }
    addBtn.disabled = true;
    addBtn.textContent = 'Waiting for your fingerprint…';
    try {
      const o = await api('/api/passkey/register/options');
      const cred = await navigator.credentials.create({ publicKey: {
        challenge: b64uDec(o.challenge),
        rp: o.rp,
        user: { id: b64uDec(o.user.id), name: o.user.name, displayName: o.user.displayName },
        pubKeyCredParams: o.pubKeyCredParams,
        timeout: o.timeout || 60000,
        attestation: o.attestation || 'none',
        authenticatorSelection: o.authenticatorSelection,
        excludeCredentials: (o.excludeCredentials || []).map((c) => ({ type: 'public-key', id: b64uDec(c.id), transports: c.transports })),
      } });
      if (!cred) throw new Error('No passkey was created.');
      const device = /Android/i.test(navigator.userAgent) ? 'Android phone'
        : /iPhone|iPad/i.test(navigator.userAgent) ? 'iPhone / iPad'
        : /Macintosh/i.test(navigator.userAgent) ? 'This Mac' : 'This device';
      await api('/api/passkey/register', { method: 'POST', body: JSON.stringify({ credential: {
        id: cred.id, rawId: b64uEnc(cred.rawId), type: cred.type, label: device,
        response: { clientDataJSON: b64uEnc(cred.response.clientDataJSON), attestationObject: b64uEnc(cred.response.attestationObject) },
      } }) });
      toast('Fingerprint added — sign in with it from now on.');
      paint();
    } catch (err) {
      const name = (err && err.name) || '';
      const msg = name === 'NotAllowedError' ? 'Fingerprint setup was cancelled or timed out. Try again and approve the prompt.'
        : name === 'InvalidStateError' ? 'This device is already registered on your account.'
        : name === 'SecurityError' ? 'The browser blocked the fingerprint prompt on this address.'
        : (err && err.message) || 'Could not add a fingerprint.';
      toast(msg, 'err');
    } finally {
      addBtn.disabled = false;
      addBtn.textContent = label0;
    }
  };

  if (pkList) pkList.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-passkey-remove]');
    if (!b) return;
    b.disabled = true;
    try { await api('/api/passkey/remove', { method: 'POST', body: JSON.stringify({ id: +b.dataset.passkeyRemove }) }); toast('Fingerprint removed.'); paint(); }
    catch (err) { toast(err.message, 'err'); b.disabled = false; }
  });
}

/* ============================================================== STOCKS */

const stockStyles = document.createElement('style');
stockStyles.textContent = `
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
`;
if (!document.getElementById('stk-styles')) {
  stockStyles.id = 'stk-styles';
  document.head.appendChild(stockStyles);
}

async function stocks() {
  const d = await api('/api/stocks');
  const list = d.stocks || [];
  const holdings = d.holdings || [];
  const s = d.summary || {};
  const active = holdings.filter((h) => h.status === 'active');
  const closed = holdings.filter((h) => h.status !== 'active');

  const tile = (label, value, cls = '') => `<div class="t"><div class="l">${label}</div><div class="v ${cls}">${value}</div></div>`;
  const logo = (url, sym) => `<img src="${esc(url || '')}" alt="${esc(sym)}" onerror="this.style.display='none'" />`;
  const pctStr = (n) => `${n >= 0 ? '+' : ''}${Number(n || 0).toFixed(2)}%`;
  const priceLine = (st) => `${fmtUSD(st.price)}${Number(st.price_change) ? ` <span class="${Number(st.price_change) >= 0 ? 'text-green' : 'text-red-600'}">${pctStr(st.price_change)}</span>` : ''}`;
  const srcTag = (st) => st.price_source && st.price_source !== 'manual'
    ? `<span class="badge-on">${esc(st.price_source === 'finnhub' ? 'Finnhub' : st.price_source === 'binance' ? 'Binance' : 'Bybit')} live</span>`
    : '';
  const synced = d.sync && d.sync.at ? new Date(d.sync.at) : null;

  view(`<div class="mx-auto max-w-[900px] space-y-3">
    <div class="flex flex-wrap items-center gap-2">
      <a class="text-[12px] text-muted" href="/invest">← Invest</a>
      <h1 class="display text-[18px] font-bold">Stock plans</h1>
      <span class="badge-on ml-auto">${list.length} stocks open</span>
    </div>

    <div class="stk-sum">
      ${tile('Portfolio value', fmtUSD(s.value || 0))}
      ${tile('Invested', fmtUSD(s.invested || 0))}
      ${tile('Your profit', fmtUSD(s.profit || 0), (s.profit || 0) >= 0 ? 'pos' : 'neg')}
    </div>

    <div class="card p-4">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div class="label-xs">Total payout if every plan closed now</div>
          <div class="display text-[24px] font-bold numeric">${fmtUSD(s.payout || 0)}</div>
        </div>
        <div class="text-right">
          <div class="text-[10.5px] text-muted">${s.active || 0} active plan${(s.active || 0) === 1 ? '' : 's'}</div>
          <div class="text-[10px] text-muted">${synced ? 'prices synced ' + synced.toLocaleTimeString() : 'live prices'}</div>
        </div>
      </div>
      <div class="mt-3 rounded-xl bg-page p-3 text-[11px] leading-relaxed text-muted">
        <b class="text-ink">Payout formula</b><br/>
        shares = amount ÷ entry price → gross gain = shares × (live price − entry price) →
        Assetpulse fee = gross gain × fee % → <b class="text-ink">your profit = (gross gain − fee) × plan %</b> →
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
            <span data-dd-label>Choose one or more stocks…</span>
            <span class="text-[10px] text-muted" data-dd-count></span>
          </button>
          <div class="stk-dd-list" data-dd-list hidden>
            ${list.length ? list.map((st) => `<label class="stk-opt">
              <input type="checkbox" value="${st.id}" data-price="${Number(st.price) || 0}" data-min="${Number(st.min_amount) || 0}" data-max="${Number(st.max_amount) || 0}" data-sym="${esc(st.symbol)}" />
              ${logo(st.logo, st.symbol)}
              <span class="min-w-0"><span class="n">${esc(st.name)}</span><span class="m">${esc(st.symbol)} · ${st.duration_days}d · fee ${Number(st.fee_percent) || 0}% · plan ${Number(st.plan_percentage) || 100}%</span></span>
              <span class="p numeric">${priceLine(st)}</span>
            </label>`).join('') : '<p class="p-3 text-[12px] text-muted">No stocks are open right now.</p>'}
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
          <div class="display text-[18px] font-bold numeric" data-stk-total>${fmtUSD(0)}</div>
          <div class="text-[10px] text-muted" data-stk-hint>Select a stock to see the total</div>
        </div>
      </div>

      <button class="btn btn-dark mt-3 w-full" data-stk-buy style="justify-content:center">Buy shares</button>
      <p class="mt-2 text-[10px] text-muted">Funds are taken from your capital balance (crypto holdings are converted automatically when capital is short). You can sell any holding at any time.</p>
    </div>

    <div class="card p-4">
      <div class="flex items-center justify-between">
        <h2 class="display text-[14px] font-bold">Active share holdings</h2>
        <span class="badge-on">${active.length}</span>
      </div>
      ${active.length ? `<div class="mt-3 grid gap-2 sm:grid-cols-2">${active.map((h) => {
        const st2 = list.find((x) => x.id === h.stock_id) || list.find((x) => x.symbol === h.symbol);
        const prog = Math.min(100, Math.round(h.progress || 0));
        return `<div class="stk-hold">
          <div class="stk-head">
            ${logo(st2 ? st2.logo : '', h.symbol)}
            <div class="min-w-0">
              <div class="display text-[13px] font-bold leading-tight">${esc(h.stock)}</div>
              <div class="text-[10px] text-muted">${esc(h.symbol)} · ${Number(h.shares || 0).toFixed(4)} shares · ${h.duration_days}d plan</div>
            </div>
            <button class="btn-sell ml-auto" data-sell="${h.id}" data-sym="${esc(h.symbol)}">Sell</button>
          </div>
          <div class="stk-bar"><i style="width:${prog}%"></i></div>
          <div class="flex items-center justify-between text-[10px] text-muted mt-1"><span>${h.days_elapsed} / ${h.duration_days} days</span><span>${prog}%</span></div>
          <div class="stk-meta">
            <div>Entry price<b class="numeric">${fmtUSD(h.entry_price)}</b></div>
            <div>Live price<b class="numeric">${fmtUSD(h.current_price)}</b></div>
            <div>Gross gain<b class="numeric ${h.gross_gain >= 0 ? 'text-green' : 'text-red-600'}">${fmtUSD(h.gross_gain)}</b></div>
            <div>Fee (${h.fee_percent}%)<b class="numeric">−${fmtUSD(h.fee)}</b></div>
            <div>Your profit (${h.plan_percentage}%)<b class="numeric ${h.user_profit >= 0 ? 'text-green' : 'text-red-600'}">${fmtUSD(h.user_profit)}</b></div>
            <div>Payout now<b class="numeric">${fmtUSD(h.payout_now)}</b></div>
          </div>
          <div class="mt-2 text-[10px] text-muted">Invested ${fmtUSD(h.amount)} · market value ${fmtUSD(h.market_value)} · matures ${dateShort(h.ends_at)}</div>
        </div>`;
      }).join('')}</div>` : '<p class="mt-2 text-[12.5px] text-muted">No active stock holdings yet. Choose a stock above to start.</p>'}
    </div>

    ${closed.length ? `<div class="card p-4">
      <h2 class="display text-[13.5px] font-bold">Closed holdings</h2>
      <div class="mt-2 divide-y divide-line">${closed.map((h) => `<div class="flex items-center justify-between gap-2 py-2 text-[12px]">
        <span class="min-w-0 truncate">${esc(h.symbol)} · ${esc(h.stock)}</span>
        <span class="shrink-0 text-right"><b class="numeric">${fmtUSD(h.payout || 0)}</b><span class="block text-[10px] text-muted">${h.status === 'sold' ? 'sold early' : 'matured'} · profit ${fmtUSD(h.profit || 0)} · ${dateShort(h.settled_at)}</span></span>
      </div>`).join('')}</div>
    </div>` : ''}
  </div>`);

  /* ------------------------------------------------ checkbox dropdown */
  const dd = $('[data-dd]');
  const ddList = $('[data-dd-list]');
  const boxes = $$('[data-dd-list] input[type="checkbox"]');
  const amountEl = $('#stk-amount');
  const totalEl = $('[data-stk-total]');
  const hintEl = $('[data-stk-hint]');
  const labelEl = $('[data-dd-label]');
  const countEl = $('[data-dd-count]');

  $('[data-dd-toggle]').onclick = () => {
    ddList.hidden = !ddList.hidden;
    $('[data-dd-toggle]').setAttribute('aria-expanded', String(!ddList.hidden));
  };
  document.addEventListener('click', (e) => {
    if (!dd.contains(e.target)) ddList.hidden = true;
  });

  const picked = () => boxes.filter((b) => b.checked);
  const refresh = () => {
    const sel = picked();
    const amt = Number(amountEl.value) || 0;
    countEl.textContent = sel.length ? `${sel.length} selected` : '';
    labelEl.textContent = sel.length ? sel.map((b) => b.dataset.sym).join(', ') : 'Choose one or more stocks…';
    totalEl.textContent = fmtUSD(amt * sel.length);
    if (!sel.length) { hintEl.textContent = 'Select a stock to see the total'; return; }
    const min = Math.max(...sel.map((b) => Number(b.dataset.min) || 0));
    const maxs = sel.map((b) => Number(b.dataset.max) || 0).filter((x) => x > 0);
    const max = maxs.length ? Math.min(...maxs) : 0;
    hintEl.textContent = `${sel.length} stock${sel.length === 1 ? '' : 's'} × ${fmtUSD(amt)}${max ? ` · max ${fmtUSD(max)}` : ''} · min ${fmtUSD(min)}`;
  };
  boxes.forEach((b) => (b.onchange = refresh));
  amountEl.oninput = refresh;
  refresh();

  $('[data-stk-buy]').onclick = async (e) => {
    const btn = e.currentTarget;
    const sel = picked();
    const amt = Number(amountEl.value) || 0;
    if (!sel.length) return toast('Select at least one stock.', 'err');
    if (!(amt > 0)) return toast('Enter an amount.', 'err');
    btn.disabled = true;
    btn.textContent = 'Placing order…';
    try {
      const r = await api('/api/stocks/buy', { method: 'POST', body: JSON.stringify({ stockIds: sel.map((b) => +b.value), amount: amt }) });
      toast(r.message || 'Purchase complete.');
      setTimeout(() => stocks(), 600);
    } catch (err) {
      toast(err.message, 'err');
      btn.disabled = false;
      btn.textContent = 'Buy shares';
    }
  };

  $$('[data-sell]').forEach((b) => (b.onclick = async () => {
    const sym = b.dataset.sym;
    if (!confirm(`Sell your ${sym} holding now? You receive principal plus your profit at the live price, credited to your capital balance.`)) return;
    b.disabled = true;
    b.textContent = 'Selling…';
    try {
      const r = await api('/api/stocks/sell', { method: 'POST', body: JSON.stringify({ holdingId: +b.dataset.sell }) });
      toast(r.message || 'Sold.');
      setTimeout(() => stocks(), 600);
    } catch (err) {
      toast(err.message, 'err');
      b.disabled = false;
      b.textContent = 'Sell';
    }
  }));
}

/* ============================================================ ADMIN TABS */

const tiny = (s) => `<span class="text-[10px] text-muted">${esc(s || '')}</span>`;

export const EXTRA_ADMIN_TABS = {
  /* Investor payout pool — the 70/20/10 split for every mirrored day, the
     per-plan daily returns and the maturity settlements booked that day. */
  pools: async (panel) => {
    const d = await api('/api/admin/payout-pools?days=30');
    const days = d.days || [];
    const engine = d.engine || {};
    const totals = d.totals || {};
    const pie = (day) => {
      const total = Number(day.split_total) || 0;
      if (!total) return `<div class="grid h-[104px] w-[104px] place-items-center rounded-full bg-page text-[10px] text-muted">no pool</div>`;
      const a = (Number(day.investor_pct) || 0), b = a + (Number(day.reserve_pct) || 0);
      return `<div class="h-[104px] w-[104px] rounded-full" title="Investor ${a.toFixed(1)}% · Reserve ${(Number(day.reserve_pct)||0).toFixed(1)}% · Treasury ${(Number(day.treasury_pct)||0).toFixed(1)}%"
        style="background:conic-gradient(#1a6def 0 ${a}%, #10b981 ${a}% ${b}%, #f0b429 ${b}% 100%)"></div>`;
    };
    panel.innerHTML = `<div class="space-y-3">
      <div class="card p-4">
        <div class="flex flex-wrap items-start justify-between gap-2">
          <div><h2 class="display text-[14px] font-bold">Investor payout pool</h2>
            <p class="mt-0.5 text-[11px] text-muted">Every mirrored day: 70% investor pool · 20% company reserve · 10% treasury. Per-plan daily returns and maturity settlements are read from the payout engine.</p></div>
          <span class="badge-live">${engine.uncapped ? 'uncapped — pool paid in full' : 'cap ' + pct(Number(engine.cap || 0) * 100, 2)}</span>
        </div>
        <div class="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
          ${[
            ['Investor pools (30d)', fmtUSD(totals.investor_pool)],
            ['Reserve', fmtUSD(totals.reserve)],
            ['Treasury', fmtUSD(totals.treasury)],
            ['Maturity payouts', fmtUSD(totals.maturity_total)],
          ].map(([l, v]) => `<div class="rounded-lg bg-page p-2.5"><div class="label-xs">${l}</div><div class="display mt-0.5 text-[15px] font-bold numeric">${v}</div></div>`).join('')}
        </div>
      </div>

      ${days.length ? days.map((day) => `<div class="card p-4">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div class="flex items-center gap-3">
            ${pie(day)}
            <div>
              <div class="display text-[13.5px] font-bold">${esc(day.day)}</div>
              <div class="text-[10.5px] text-muted">pool rate <b class="text-ink">${pct(Number(day.pool_rate) * 100, 4)}</b> · active capital ${fmtUSD(day.active_capital)}</div>
              <div class="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-[10.5px]">
                <span><span class="inline-block h-2 w-2 rounded-full" style="background:#1a6def"></span> Investor ${fmtUSD(day.investor_pool)} (${pct(day.investor_pct, 1)})</span>
                <span><span class="inline-block h-2 w-2 rounded-full" style="background:#10b981"></span> Reserve ${fmtUSD(day.reserve)} (${pct(day.reserve_pct, 1)})</span>
                <span><span class="inline-block h-2 w-2 rounded-full" style="background:#f0b429"></span> Treasury ${fmtUSD(day.treasury)} (${pct(day.treasury_pct, 1)})</span>
              </div>
            </div>
          </div>
          <div class="text-right">
            <div class="label-xs">Paid to plans</div>
            <div class="display text-[15px] font-bold numeric">${fmtUSD(day.returns_total)}</div>
            <div class="text-[10px] ${day.distributed ? 'text-green' : 'text-[#b26a00]'}">${day.distributed ? 'distributed' : 'pending distribution'}</div>
          </div>
        </div>

        <div class="mt-3 grid gap-2 sm:grid-cols-3">
          <div class="rounded-lg bg-page p-2.5"><div class="label-xs">Daily returns paid</div><div class="numeric text-[13px] font-bold">${fmtUSD(day.returns_total)}</div><div class="text-[10px] text-muted">${day.returns_plans} plan(s) · principal ${fmtUSD(day.returns_principal)}</div></div>
          <div class="rounded-lg bg-page p-2.5"><div class="label-xs">Maturity settlements</div><div class="numeric text-[13px] font-bold">${fmtUSD(day.maturity.total)}</div><div class="text-[10px] text-muted">${day.maturity.count} plan(s) · capital ${fmtUSD(day.maturity.principal)} + profit ${fmtUSD(day.maturity.profit)}</div></div>
          <div class="rounded-lg bg-page p-2.5"><div class="label-xs">Carried / remainder</div><div class="numeric text-[13px] font-bold">${fmtUSD(day.remainder)}</div><div class="text-[10px] text-muted">carried in ${fmtUSD(day.carried_in)}</div></div>
        </div>

        <div class="mt-3 table-wrap">
          <table class="data"><thead><tr><th>Plan</th><th>Plans</th><th>Principal</th><th>Daily return</th></tr></thead><tbody>
            ${day.per_plan.length ? day.per_plan.map((r) => `<tr><td>${esc(r.plan)}</td><td class="numeric">${r.plans}</td><td class="numeric">${fmtUSD(r.principal)}</td><td class="numeric font-semibold">${fmtUSD(r.returns)}</td></tr>`).join('') : '<tr><td colspan="4" class="py-2 text-center text-[11.5px] text-muted">No plan returns booked for this day.</td></tr>'}
          </tbody></table>
        </div>
      </div>`).join('') : `<div class="card p-6 text-center text-[12px] text-muted">No investor pool days have been mirrored yet. Close a desk cycle from Admin → Trade portal to create the first day.</div>`}
    </div>`;
  },


  /* Emran's training desk — the operator writes the rules; the worker obeys them
     on the very next message (no deploy, no Flow XO, no external bot). */
  worker: async (panel) => {
    const load = () => api('/api/admin/worker-rules');
    const loadInstr = () => api('/api/admin/emran-instructions').catch(() => ({ instructions: [], version: 0, updated_at: null }));
    let state = await load();
    let instr = await loadInstr();
    let editId = 0;

    const draw = () => {
      const r = state.rules || [];
      const q = state.questions || [];
      const unanswered = q.filter((x) => !x.answered);
      panel.innerHTML = `<div class="space-y-3">
        <div class="card p-4">
          <h2 class="display text-[14px] font-bold">Emran — worker training</h2>
          <p class="mt-0.5 text-[11px] text-muted">Everything here applies to the next message the worker sends. Standing instructions set the tone; rules force an approved answer — or shape how the chat is handled — whenever an investor's message contains one of the trigger words.</p>
          <p class="mt-1 text-[11px] text-muted">What Emran knows: <b>${Number((state.sources || {}).page) || 0}</b> facts learned from the app pages · <b>${Number((state.sources || {}).admin) || 0}</b> knowledge entries you edited · <b>${r.length}</b> rules · <b>${Number((state.sources || {}).app) || 0}</b> built-in entries.</p>
          <div class="mt-2 flex flex-wrap items-center gap-2">
            <button class="btn btn-dark btn-sm" data-learn-pages>Learn from app pages</button>
            <span class="text-[10.5px] text-muted">Reads the live pages, plans, limits and FAQ into Emran's answers. Nothing you typed above is overwritten.</span>
          </div>
        </div>

        <div class="card p-4">
          <div class="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h3 class="display text-[13px] font-bold">1 · Instruction list <span class="ml-1 rounded-full bg-[#1a6def]/10 px-2 py-[1px] text-[9.5px] uppercase tracking-wide text-[#1a6def]">wins over Q&amp;A</span></h3>
              <p class="mt-0.5 text-[11px] text-muted">Each rule runs on the very next message — no deploy. <b>These instructions override every learned answer and FAQ.</b> Write plain directives. Start a line with <code>Reply:</code> to send that exact answer when the keywords match; start with <code>Never say:</code> to block a phrase everywhere.</p>
            </div>
            <div class="text-right text-[10.5px] text-muted">version <b class="text-ink">v${Number(instr.version) || 0}</b><br>${instr.updated_at ? 'updated ' + esc(String(instr.updated_at).slice(0, 16)) : 'not edited yet'}</div>
          </div>
          <div class="mt-3 space-y-2">
            ${(instr.instructions || []).length ? instr.instructions.map((x, i) => `<div class="rounded-xl border border-line p-3 ${x.active ? '' : 'opacity-60'}" data-instr="${x.id}">
              <div class="flex flex-wrap items-start justify-between gap-2">
                <div class="min-w-0">
                  <b class="text-[12.5px]">${i + 1}. ${esc(x.title)}</b>
                  <span class="ml-2 text-[10px] ${x.active ? 'text-green' : 'text-muted'}">${x.active ? 'active' : 'paused'}</span>
                  <span class="ml-2 text-[10px] text-muted">priority ${x.priority}</span>
                  <div class="text-[10.5px] text-muted">when: ${esc(x.match || 'always')}${x.updated_by ? ' · by ' + esc(x.updated_by) : ''}</div>
                </div>
                <div class="flex flex-wrap gap-1">
                  <button class="btn btn-ghost btn-sm" data-instr-up="${x.id}" ${i === 0 ? 'disabled' : ''}>↑</button>
                  <button class="btn btn-ghost btn-sm" data-instr-down="${x.id}" ${i === (instr.instructions || []).length - 1 ? 'disabled' : ''}>↓</button>
                  <button class="btn btn-ghost btn-sm" data-instr-edit="${x.id}">Edit</button>
                  <button class="btn btn-ghost btn-sm" data-instr-toggle="${x.id}" data-active="${x.active ? 1 : 0}">${x.active ? 'Disable' : 'Enable'}</button>
                  <button class="btn btn-ghost btn-sm" data-instr-del="${x.id}">Delete</button>
                </div>
              </div>
              <p class="mt-1.5 whitespace-pre-wrap text-[11.5px] leading-relaxed text-muted">${esc(String(x.body || '').slice(0, 300))}${String(x.body || '').length > 300 ? '…' : ''}</p>
            </div>`).join('') : '<p class="text-[11.5px] text-muted">No instructions yet. Emran follows the built-in guide flow and FAQ until you add one.</p>'}
          </div>
          <div class="mt-4 rounded-xl bg-page p-3">
            <b class="text-[12px]" data-instr-form-title>${editId ? 'Edit instruction #' + editId : 'New instruction'}</b>
            <div class="mt-2 grid gap-2 sm:grid-cols-2">
              <div><label class="field-label">Title</label><input class="field" data-i-title placeholder="Deposit guide first" /></div>
              <div><label class="field-label">When (keywords, comma separated — blank = always)</label><input class="field" data-i-match placeholder="deposit, my deposit" /></div>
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
          <h3 class="display text-[13px] font-bold">1b · General note</h3>
          <p class="mt-0.5 text-[11px] text-muted">A free-form note that travels with every reply, in addition to the list above.</p>
          <textarea class="field min-h-[90px] text-[12px]" data-inst placeholder="Always be polite, calm and professional.&#10;Never promise a payout date or an exact profit figure.">${esc(state.instructions || '')}</textarea>
          <button class="btn btn-dark btn-sm mt-2" data-save-inst>Save note</button>
        </div>

        <div class="card p-4">
          <h3 class="display text-[13px] font-bold">2 · Rules</h3>
          <p class="mt-0.5 text-[11px] text-muted">Trigger words are comma separated and matched anywhere in the message (not case sensitive). Blank triggers = an instruction the operator keeps for reference.</p>
          <div class="mt-3 space-y-2">
            ${r.length ? r.map((x) => `<div class="rounded-xl border border-line p-3" data-rule="${x.id}">
              <div class="flex flex-wrap items-center justify-between gap-2">
                <div><b class="text-[12.5px]">${esc(x.title)}</b>
                  <span class="ml-2 text-[10.5px] ${x.active ? 'text-green' : 'text-muted'}">${x.active ? 'active' : 'paused'}</span>
                  <span class="ml-2 rounded-full bg-page px-2 py-[1px] text-[9.5px] uppercase tracking-wide text-muted">${esc({ reply: 'exact reply', prefix: 'said before', suffix: 'added after', handoff: 'hands to a human' }[x.mode] || 'exact reply')}</span>
                  <div class="text-[10.5px] text-muted">triggers: ${esc(x.match || '—')} · used ${x.hits}×</div></div>
                <div class="flex gap-1">
                  <button class="btn btn-ghost btn-sm" data-edit="${x.id}">Edit</button>
                  <button class="btn btn-ghost btn-sm" data-pause="${x.id}" data-active="${x.active ? 1 : 0}">${x.active ? 'Pause' : 'Activate'}</button>
                  <button class="btn btn-ghost btn-sm" data-del="${x.id}">Delete</button>
                </div>
              </div>
              <p class="mt-2 whitespace-pre-wrap text-[11.5px] leading-relaxed text-muted">${esc((x.reply || '').slice(0, 240))}${(x.reply || '').length > 240 ? '…' : ''}</p>
            </div>`).join('') : '<p class="text-[11.5px] text-muted">No rules yet.</p>'}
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
            <h3 class="display text-[13px] font-bold">3 · What investors asked that the worker could not answer</h3>
            <span class="badge-on">${unanswered.length} to train</span>
          </div>
          <p class="mt-0.5 text-[11px] text-muted">Real questions from the chat, newest first. Turn one into a rule and the worker answers it correctly next time.</p>
          <div class="mt-3 space-y-1.5">
            ${q.length ? q.slice(0, 25).map((x) => `<div class="flex flex-wrap items-center justify-between gap-2 border-b border-line py-2 last:border-0">
              <div><span class="text-[11.5px]">${esc(x.question)}</span>
                <span class="ml-2 text-[10px] text-muted">${esc(x.topic || '')} · asked ${x.asked}×</span></div>
              <div class="flex gap-1">
                <button class="btn btn-ghost btn-sm" data-train="${x.id}" data-q="${esc(x.question)}">Train</button>
                <button class="btn btn-ghost btn-sm" data-drop="${x.id}">Clear</button>
              </div>
            </div>`).join('') : '<p class="text-[11.5px] text-muted">Nothing waiting.</p>'}
          </div>
        </div>
        <div class="card p-4">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <h3 class="display text-[13px] font-bold">4 · Learning from your own replies</h3>
            <label class="flex items-center gap-2 text-[11.5px]"><input type="checkbox" data-learn-toggle ${state.learnReplies === false ? '' : 'checked'} /> Learning on</label>
          </div>
          <p class="mt-0.5 text-[11px] text-muted">When you answer a case by hand in Chat, the customer's question and your answer become a rule automatically — so the next investor asking the same thing gets your wording. Greetings and one-word replies teach nothing.</p>
          <div class="mt-3 space-y-1.5">
            ${(state.learning || []).length ? state.learning.map((x) => `<div class="border-b border-line py-2 last:border-0">
              <div class="text-[11.5px]"><b>Q:</b> ${esc(x.question)}</div>
              <div class="text-[11px] text-muted"><b>A:</b> ${esc(String(x.answer || '').slice(0, 200))}${String(x.answer || '').length > 200 ? '…' : ''}</div>
              <div class="mt-0.5 text-[10px] text-muted">${esc(x.taught_by || 'operator')} · ${esc(String(x.created_at || '').slice(0, 16))}</div>
            </div>`).join('') : '<p class="text-[11.5px] text-muted">Nothing learned from a case yet.</p>'}
          </div>
        </div>
      </div>`;

      panel.querySelector('[data-learn-pages]').onclick = async (e) => {
        const btn = e.currentTarget;
        btn.disabled = true; btn.textContent = 'Reading the app…';
        try {
          const r = await api('/api/admin/worker-rules', { method: 'POST', body: JSON.stringify({ action: 'learn-pages' }) });
          toast(r.message || 'Emran read the app pages.');
          state = await load(); draw();
        } catch (err) { toast(err.message, 'err'); btn.disabled = false; btn.textContent = 'Learn from app pages'; }
      };

      panel.querySelector('[data-learn-toggle]').onchange = async (e) => {
        try {
          await api('/api/admin/settings', { method: 'POST', body: JSON.stringify({ key: 'emran_learn_replies', value: e.currentTarget.checked ? '1' : '0' }) });
          toast(e.currentTarget.checked ? 'Emran will learn from your chat replies.' : 'Learning from your replies is off.');
        } catch (err) { toast(err.message, 'err'); }
      };

      const refreshInstr = async (r) => {
        if (r && r.message) toast(r.message);
        instr = await loadInstr();
        editId = 0;
        draw();
      };
      const panelInstrForm = () => ({
        title: panel.querySelector('[data-i-title]').value.trim(),
        match: panel.querySelector('[data-i-match]').value.trim(),
        body: panel.querySelector('[data-i-body]').value.trim(),
        priority: Number(panel.querySelector('[data-i-priority]').value) || 100,
        active: panel.querySelector('[data-i-active]').checked ? 1 : 0
      });
      const clearInstrForm = () => {
        editId = 0;
        ['[data-i-title]', '[data-i-match]', '[data-i-body]'].forEach((q) => { const el = panel.querySelector(q); if (el) el.value = ''; });
        const pr = panel.querySelector('[data-i-priority]'); if (pr) pr.value = '100';
        const ac = panel.querySelector('[data-i-active]'); if (ac) ac.checked = true;
        const ft = panel.querySelector('[data-instr-form-title]'); if (ft) ft.textContent = 'New instruction';
      };
      panel.querySelector('[data-i-save]').onclick = async (e) => {
        const payload = panelInstrForm();
        if (!payload.title || !payload.body) { toast('A title and the instruction text are required.', 'err'); return; }
        e.currentTarget.disabled = true;
        try {
          const r = await api('/api/admin/emran-instructions', { method: 'POST', body: JSON.stringify({ action: 'save', id: editId || undefined, ...payload }) });
          await refreshInstr(r);
        } catch (err) { toast(err.message, 'err'); e.currentTarget.disabled = false; }
      };
      panel.querySelector('[data-i-cancel]').onclick = () => clearInstrForm();
      panel.querySelectorAll('[data-instr-edit]').forEach((b) => (b.onclick = () => {
        const x = (instr.instructions || []).find((r) => String(r.id) === b.dataset.instrEdit);
        if (!x) return;
        editId = x.id;
        panel.querySelector('[data-i-title]').value = x.title || '';
        panel.querySelector('[data-i-match]').value = x.match || '';
        panel.querySelector('[data-i-body]').value = x.body || '';
        panel.querySelector('[data-i-priority]').value = x.priority || 100;
        panel.querySelector('[data-i-active]').checked = !!x.active;
        const ft = panel.querySelector('[data-instr-form-title]'); if (ft) ft.textContent = 'Edit instruction #' + x.id;
        panel.querySelector('[data-i-title]').focus();
      }));
      panel.querySelectorAll('[data-instr-toggle]').forEach((b) => (b.onclick = async () => {
        try { await refreshInstr(await api('/api/admin/emran-instructions', { method: 'POST', body: JSON.stringify({ action: 'toggle', id: +b.dataset.instrToggle, active: b.dataset.active !== '1' ? 1 : 0 }) })); }
        catch (err) { toast(err.message, 'err'); }
      }));
      panel.querySelectorAll('[data-instr-del]').forEach((b) => (b.onclick = async () => {
        if (!confirm('Delete this instruction?')) return;
        try { await refreshInstr(await api('/api/admin/emran-instructions', { method: 'POST', body: JSON.stringify({ action: 'delete', id: +b.dataset.instrDel }) })); }
        catch (err) { toast(err.message, 'err'); }
      }));
      const moveInstr = async (id, dir) => {
        const ids = (instr.instructions || []).map((x) => x.id);
        const i = ids.indexOf(id);
        const j = i + dir;
        if (i < 0 || j < 0 || j >= ids.length) return;
        const t = ids[i]; ids[i] = ids[j]; ids[j] = t;
        try { await refreshInstr(await api('/api/admin/emran-instructions', { method: 'POST', body: JSON.stringify({ action: 'reorder', ids }) })); }
        catch (err) { toast(err.message, 'err'); }
      };
      panel.querySelectorAll('[data-instr-up]').forEach((b) => (b.onclick = () => moveInstr(+b.dataset.instrUp, -1)));
      panel.querySelectorAll('[data-instr-down]').forEach((b) => (b.onclick = () => moveInstr(+b.dataset.instrDown, 1)));
      panel.querySelector('[data-i-run]').onclick = async (e) => {
        const box = panel.querySelector('[data-i-out]');
        const message = panel.querySelector('[data-i-test]').value.trim();
        if (!message) { toast('Type a message to test.', 'err'); return; }
        e.currentTarget.disabled = true;
        box.classList.remove('hidden');
        box.textContent = 'Running the live pipeline\u2026';
        try {
          const r = await api('/api/admin/emran-instructions', { method: 'POST', body: JSON.stringify({ action: 'test', message }) });
          box.innerHTML = '<div class="text-[10.5px] text-muted">matched: ' + esc(r.instruction ? ('instruction #' + r.instruction.id + ' \u00b7 ' + r.instruction.title) : (r.flow ? ('guide flow \u00b7 ' + r.flow) : (r.topic || 'general'))) + ' \u00b7 rules v' + esc(String(r.version || 0)) + '</div><div class="mt-1 whitespace-pre-wrap">' + esc(r.reply || '') + '</div>';
        } catch (err) { box.textContent = err.message; }
        finally { e.currentTarget.disabled = false; }
      };
      panel.querySelector('[data-save-inst]').onclick = async (e) => {
        e.currentTarget.disabled = true;
        try {
          await api('/api/admin/worker-rules', { method: 'POST', body: JSON.stringify({ action: 'instructions', instructions: panel.querySelector('[data-inst]').value }) });
          toast('Standing instructions saved.');
          state = await load();
        } catch (err) { toast(err.message, 'err'); } finally { e.currentTarget.disabled = false; }
      };

      panel.querySelector('[data-add]').onclick = async (e) => {
        const title = panel.querySelector('[data-f-title]').value.trim();
        const reply = panel.querySelector('[data-f-reply]').value.trim();
        if (!title || !reply) { toast('A rule needs a title and a reply.', 'err'); return; }
        e.currentTarget.disabled = true;
        try {
          await api('/api/admin/worker-rules', { method: 'POST', body: JSON.stringify({
            action: 'save', title, reply,
            match: panel.querySelector('[data-f-match]').value,
            priority: panel.querySelector('[data-f-priority]').value,
            active: panel.querySelector('[data-f-active]').checked ? 1 : 0,
            kind: 'answer',
            mode: panel.querySelector('[data-f-mode]').value,
          }) });
          toast('Rule added.');
          state = await load();
          draw();
        } catch (err) { toast(err.message, 'err'); e.currentTarget.disabled = false; }
      };

      panel.querySelectorAll('[data-del]').forEach((b) => (b.onclick = async () => {
        if (!confirm('Delete this rule?')) return;
        try { await api('/api/admin/worker-rules', { method: 'POST', body: JSON.stringify({ action: 'delete', id: +b.dataset.del }) }); toast('Rule removed.'); state = await load(); draw(); }
        catch (err) { toast(err.message, 'err'); }
      }));

      panel.querySelectorAll('[data-pause]').forEach((b) => (b.onclick = async () => {
        try {
          await api('/api/admin/worker-rules', { method: 'POST', body: JSON.stringify({ action: 'toggle', id: +b.dataset.pause, active: b.dataset.active !== '1' ? 1 : 0 }) });
          state = await load(); draw();
        } catch (err) { toast(err.message, 'err'); }
      }));

      panel.querySelectorAll('[data-edit]').forEach((b) => (b.onclick = () => {
        const rule = state.rules.find((x) => String(x.id) === b.dataset.edit);
        if (!rule) return;
        panel.querySelector('[data-f-title]').value = rule.title;
        panel.querySelector('[data-f-match]').value = rule.match || '';
        panel.querySelector('[data-f-reply]').value = rule.reply;
        panel.querySelector('[data-f-priority]').value = rule.priority;
        panel.querySelector('[data-f-mode]').value = rule.mode || 'reply';
        panel.querySelector('[data-f-active]').checked = !!rule.active;
        panel.querySelector('[data-f-title]').focus();
        toast('Editing "' + rule.title + '" — press Add rule to save as a new one.');
      }));

      panel.querySelectorAll('[data-train]').forEach((b) => (b.onclick = () => {
        panel.querySelector('[data-f-title]').value = b.dataset.q.slice(0, 80);
        panel.querySelector('[data-f-match]').value = b.dataset.q.toLowerCase().slice(0, 120);
        panel.querySelector('[data-f-reply]').value = '';
        panel.querySelector('[data-f-reply]').focus();
        panel.scrollIntoView({ block: 'start' });
        panel.querySelector('[data-f-reply]').scrollIntoView({ block: 'center' });
        toast('Write the approved answer, then press Add rule.');
      }));

      panel.querySelectorAll('[data-drop]').forEach((b) => (b.onclick = async () => {
        try { await api('/api/admin/worker-rules', { method: 'POST', body: JSON.stringify({ action: 'dismiss-question', id: +b.dataset.drop }) }); state = await load(); draw(); }
        catch (err) { toast(err.message, 'err'); }
      }));
    };

    draw();
  },

  deposits: async (panel) => {
    /* keep the tab badge honest the moment an admin acts, instead of waiting
       for the next 30-second poll */
    const refreshDepositBadge = async () => { try { if (typeof window.__apDepRefresh === 'function') await window.__apDepRefresh(); } catch (_) {} };
    const res = await api('/api/admin/deposits');
    const deposits = res.deposits || [];
    /* the count on the Deposits tab is only what the investor actually
       submitted and that still waits for approval — declined deposits and
       drafts never count */
    /* the server's pending_count covers every deposit source (generic, crypto
       slip, manual, provider slip) and excludes anything reviewed; fall back to
       the list only when the field is missing */
    const pending = Number.isFinite(Number(res.pending_count))
      ? Math.max(0, Number(res.pending_count))
      : deposits.filter((d) => ['processing', 'pending'].includes(String(d.status).toLowerCase())).length;
    const declined = deposits.filter((d) => ['declined', 'rejected'].includes(String(d.status))).length;
    panel.innerHTML = `<div class="card p-4"><div class="flex flex-wrap items-center justify-between gap-2"><h2 class="display text-[13.5px] font-bold">Deposits</h2>
      <div class="flex flex-wrap items-center gap-2">
        <span class="badge-on" title="Only deposits submitted by investors that are still waiting for approval are counted">${pending} awaiting approval</span>
        <button class="btn btn-ghost btn-sm" data-dep-del-declined ${declined ? '' : 'disabled'} style="color:#b42318;border-color:#f2c9c9">Delete all rejected${declined ? ` (${declined})` : ''}</button>
      </div></div>
      <div class="table-wrap mt-3"><table class="data"><thead><tr><th>User</th><th>Asset</th><th>Amount</th><th>USD</th><th>Method</th><th>Slip</th><th>Status</th><th>Actions</th></tr></thead><tbody>
      ${deposits.map((x) => `<tr>
        <td><b>${esc(x.full_name || x.email || 'user #' + x.user_id)}</b><div class="text-[10px] text-muted">${esc(x.email || 'no email')} · <span class="ap-id" style="font-family:ui-monospace,Menlo,monospace">#${esc(String(x.id))}</span></div></td>
        <td>${esc(x.asset)}</td><td class="numeric">${fmtNum(x.amount, x.asset === 'USDT' ? 2 : 6)}</td><td class="numeric">${fmtUSD(x.usd_value)}</td>
        <td>${esc(x.method || 'crypto')}</td>
        <td>${x.slip ? `<button class="btn btn-ghost btn-sm" data-slip="${x.id}">view slip</button>` : '—'}</td>
        <td>${badge(x.status)}${String(x.status) === 'declined' ? '<div class="text-[10px] text-muted">rejected</div>' : ''}</td>
        <td><div class="flex flex-wrap gap-1">
          ${['processing', 'pending'].includes(String(x.status)) ? `<button class="btn btn-green btn-sm" data-dep-ok="${x.id}">Approve</button><button class="btn btn-ghost btn-sm" data-dep-no="${x.id}">Reject</button>` : ''}
          ${x.status === 'approved' && !x.credited_at ? `<button class="btn btn-green btn-sm" data-dep-credit="${x.id}" title="Add this approved amount to the investor's balance now">Credit balance</button>` : ''}
          ${x.status === 'approved' && x.credited_at ? `<button class="btn btn-ghost btn-sm" data-dep-recredit="${x.id}" data-dep-usd="${Number(x.usd_value) || 0}" title="Credit again and show the investor's balance before and after">Re-credit &amp; verify</button>` : ''}
          <button class="btn btn-ghost btn-sm" data-dep-amt="${x.id}" data-dep-usd="${Number(x.usd_value) || 0}" data-dep-asset="${esc(String(x.asset || 'USDT'))}" title="Correct the amount stored on this deposit">Fix amount</button>
          <button class="btn btn-ghost btn-sm" data-dep-del="${x.id}" data-dep-label="${esc(String(x.amount))} ${esc(String(x.asset || 'USDT'))} · ${esc(String(x.status))}" style="color:#b42318;border-color:#f2c9c9" title="Delete this deposit record">Delete</button>
        </div></td>
      </tr>`).join('')}
      </tbody></table></div></div>`;
    /* Manual USDT deposits submitted from the Provider-Choice Directory */
    try {
      const mdRes = await api('/api/admin/manual-deposits');
      const mds = (mdRes && mdRes.deposits) || [];
      const wrap = document.createElement('div');
      wrap.className = 'card p-4 mt-3';
      const pendingMd = mds.filter((d) => depStatus(d.status, d.credited) === 'PENDING').length;
      wrap.innerHTML = `<div class="flex flex-wrap items-center justify-between gap-2"><h2 class="display text-[13.5px] font-bold">Manual USDT Deposits (TRC20 primary / Arbitrum backup)</h2><span class="badge-on">${pendingMd} pending / ${mds.length} total</span></div>
        <div class="table-wrap mt-3"><table class="data"><thead><tr><th>User</th><th>Provider</th><th>Method</th><th>Amount</th><th>TX Hash</th><th>Status</th><th>Actions</th></tr></thead><tbody>
        ${mds.map((d) => { const ds = depStatus(d.status, d.credited); return `<tr>
          <td><b>${esc(d.user_name || d.user_email || ('#' + d.user_id))}</b><div class="text-[10px] text-muted">${esc(d.user_email || '')}</div></td>
          <td><b>${esc(d.provider || 'Other')}</b><div class="text-[10px] text-muted">${esc(dateShort(d.created_at))}</div></td>
          <td class="text-[11px]">${esc(d.method || (['BTC','BITCOIN'].includes(String(d.network || 'TRC20').toUpperCase()) ? 'Bitcoin (BTC)' : (['ARB','ARBITRUM','BSC','EVM','BEP20'].includes(String(d.network || 'TRC20').toUpperCase()) ? 'USDT Arbitrum One (ARB)' : 'USDT TRC20 (Tron)')))}</td>
          <td class="numeric">${Number(d.amount || 0).toFixed(['BTC','BITCOIN'].includes(String(d.network || '').toUpperCase()) ? 6 : 2)} ${['BTC','BITCOIN'].includes(String(d.network || '').toUpperCase()) ? 'BTC' : 'USDT'}</td>
          <td><a class="font-mono text-[10.5px]" href="${['BTC','BITCOIN'].includes(String(d.network || 'TRC20').toUpperCase()) ? 'https://mempool.space/tx/' + esc(String(d.tx_hash || '')) : (['ARB','ARBITRUM','BSC','EVM','BEP20'].includes(String(d.network || 'TRC20').toUpperCase()) ? 'https://arbiscan.io/tx/' + esc(String(d.tx_hash || '')) : 'https://tronscan.org/#/transaction/' + esc(String(d.tx_hash || '').replace(/^0x/i, '')))}" target="_blank" rel="noopener">${esc(String(d.tx_hash || '').slice(0, 10))}…${esc(String(d.tx_hash || '').slice(-6))} ↗</a>${d.reason ? `<div class="text-[10px] text-muted">${esc(d.reason)}</div>` : ''}</td>
          <td><span class="${ds === 'APPROVED' ? 'badge-live' : ds === 'REJECTED' ? 'badge-warn' : 'badge-on'}">${ds === 'APPROVED' ? 'APPROVED' : ds === 'REJECTED' ? 'REJECTED' : 'PENDING'}</span>${Number(d.credited) ? '<div class="text-[10px] text-muted">credited</div>' : ''}</td>
          <td><div class="flex flex-wrap gap-1">
            ${ds === 'APPROVED' ? '<span class="badge-live">Approved ✓</span>' : ds === 'REJECTED' ? '<span class="badge-warn">Rejected</span>' : `<button type="button" class="btn btn-ghost btn-sm" data-md-recheck="${esc(String(d.id))}">Verify on Arbiscan</button>
            <button type="button" class="btn btn-green btn-sm" data-md-approve="${esc(String(d.id))}">Approve</button>
            <button type="button" class="btn btn-ghost btn-sm text-red-600" data-md-reject="${esc(String(d.id))}">Reject</button>`}
          </div></td>
        </tr>`; }).join('') || '<tr><td colspan="7" class="py-4 text-center text-[12px] text-muted">No manual deposits yet.</td></tr>'}
        </tbody></table></div>`;
      panel.appendChild(wrap);
      wrap.querySelectorAll('[data-md-recheck]').forEach((b) => (b.onclick = async () => {
        b.disabled = true; b.textContent = 'Checking…';
        try { const r = await api(`/api/admin/manual-deposits/${b.dataset.mdRecheck}/recheck`, { method: 'POST', body: '{}' }); toast(r.message || 'Checked.'); EXTRA_ADMIN_TABS.deposits(panel); }
        catch (err) { toast(err.message, 'err'); b.disabled = false; b.textContent = 'Verify on Arbiscan'; }
      }));
      wrap.querySelectorAll('[data-md-approve]').forEach((b) => (b.onclick = async () => {
        b.disabled = true;
        try { const r = await api(`/api/admin/manual-deposits/${b.dataset.mdApprove}/approve`, { method: 'POST', body: '{}' }); toast(r.message || 'Approved.'); await refreshDepositBadge(); EXTRA_ADMIN_TABS.deposits(panel); }
        catch (err) { toast(err.message, 'err'); b.disabled = false; }
      }));
      wrap.querySelectorAll('[data-md-reject]').forEach((b) => (b.onclick = async () => {
        if (!confirm('Reject this manual deposit?')) return;
        b.disabled = true;
        try { const r = await api(`/api/admin/manual-deposits/${b.dataset.mdReject}/reject`, { method: 'POST', body: '{}' }); toast(r.message || 'Rejected.'); await refreshDepositBadge(); EXTRA_ADMIN_TABS.deposits(panel); }
        catch (err) { toast(err.message, 'err'); b.disabled = false; }
      }));
    } catch (_) {}
    /* Crypto deposit slips uploaded through "I will send with crypto deposit" */
    try {
      const slRes = await api('/api/admin/crypto-slip-deposits');
      const slips = (slRes && slRes.deposits) || [];
      const sw = document.createElement('div');
      sw.className = 'card p-4 mt-3';
      const pendingSlips = slips.filter((d) => depStatus(d.status, d.credited) === 'PENDING').length;
      sw.innerHTML = `<div class="flex flex-wrap items-center justify-between gap-2"><h2 class="display text-[13.5px] font-bold">Crypto Deposit Slips — auto-scanned</h2><span class="badge-on">${pendingSlips} pending / ${slips.length} total</span></div>
        <div class="table-wrap mt-3"><table class="data"><thead><tr><th>User</th><th>Network</th><th>Scanned Amount</th><th>Slip</th><th>Status</th><th>Actions</th></tr></thead><tbody>
        ${slips.map((d) => { const ds = depStatus(d.status, d.credited); return `<tr>
          <td><b>${esc(d.user_name || d.user_email || ('#' + d.user_id))}</b><div class="text-[10px] text-muted">${esc(d.user_email || '')} · ${esc(dateShort(d.created_at))}</div></td>
          <td class="text-[11px]">${esc(['BTC','BITCOIN'].includes(String(d.network || 'TRC20').toUpperCase()) ? 'Bitcoin (BTC)' : (String(d.network || 'TRC20').toUpperCase() === 'ARB' ? 'USDT Arbitrum One (ARB)' : 'USDT TRC20 (Tron)'))}</td>
          <td class="numeric">${Number(d.amount || 0) > 0 ? Number(d.amount).toFixed(['BTC','BITCOIN'].includes(String(d.network || '').toUpperCase()) ? 6 : 2) + (['BTC','BITCOIN'].includes(String(d.network || '').toUpperCase()) ? ' BTC' : ' USDT') : '—'}<div class="text-[10px] text-muted">${esc(d.scan_status || '')}</div></td>
          <td><button type="button" class="btn btn-ghost btn-sm" data-cs-view="${esc(String(d.id))}">View slip</button></td>
          <td><span class="${ds === 'APPROVED' ? 'badge-live' : ds === 'REJECTED' ? 'badge-warn' : 'badge-on'}">${ds === 'APPROVED' ? 'APPROVED' : ds === 'REJECTED' ? 'REJECTED' : 'PENDING'}</span>${Number(d.credited) ? '<div class="text-[10px] text-muted">credited</div>' : ''}${d.reason ? `<div class="text-[10px] text-muted">${esc(d.reason)}</div>` : ''}</td>
          <td><div class="flex flex-wrap gap-1">
            ${ds === 'APPROVED' ? '<span class="badge-live">Approved ✓</span>' : ds === 'REJECTED' ? '<span class="badge-warn">Rejected</span>' : `<button type="button" class="btn btn-ghost btn-sm" data-cs-rescan="${esc(String(d.id))}">Rescan</button>
            <button type="button" class="btn btn-green btn-sm" data-cs-approve="${esc(String(d.id))}">Approve &amp; credit</button>
            <button type="button" class="btn btn-ghost btn-sm text-red-600" data-cs-reject="${esc(String(d.id))}">Reject</button>`}
          </div></td>
        </tr>`; }).join('') || '<tr><td colspan="6" class="py-4 text-center text-[12px] text-muted">No crypto deposit slips yet.</td></tr>'}
        </tbody></table></div>`;
      panel.appendChild(sw);
      sw.querySelectorAll('[data-cs-view]').forEach((b) => (b.onclick = async () => {
        b.disabled = true;
        try {
          const r = await api(`/api/admin/crypto-slip-deposits/${b.dataset.csView}/slip`);
          if (!r || !r.slip) return toast('No slip image on file.', 'err');
          const box = document.createElement('div');
          box.style.cssText = 'position:fixed;inset:0;z-index:2147483400;background:rgba(15,23,42,.72);display:grid;place-items:center;padding:16px';
          box.innerHTML = `<div style="background:#fff;border-radius:14px;padding:12px;max-width:min(620px,100%);max-height:88vh;overflow:auto"><div style="display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:8px"><b style="font-size:13px">Crypto deposit slip #${esc(String(b.dataset.csView))}</b><button type="button" style="border:0;background:#eef0f4;border-radius:8px;padding:6px 10px;font-size:12px;cursor:pointer" data-cs-x>Close</button></div><img src="${r.slip}" alt="Payment slip" style="width:100%;border-radius:10px;border:1px solid #e6e8ec" /></div>`;
          document.body.appendChild(box);
          box.addEventListener('click', (e) => { if (e.target === box || e.target.hasAttribute('data-cs-x')) box.remove(); });
        } catch (err) { toast(err.message || 'Could not load slip.', 'err'); } finally { b.disabled = false; }
      }));
      sw.querySelectorAll('[data-cs-rescan]').forEach((b) => (b.onclick = async () => {
        b.disabled = true; b.textContent = 'Scanning…';
        try { const r = await api(`/api/admin/crypto-slip-deposits/${b.dataset.csRescan}/rescan`, { method: 'POST', body: '{}' }); toast(r.message || 'Slip scanned.'); try { if (window.__apDepRefresh) window.__apDepRefresh(); } catch (_) {} EXTRA_ADMIN_TABS.deposits(panel); }
        catch (err) { toast(err.message || 'Scan failed.', 'err'); b.disabled = false; b.textContent = 'Rescan'; }
      }));
      sw.querySelectorAll('[data-cs-approve]').forEach((b) => (b.onclick = async () => {
        b.disabled = true; b.textContent = 'Scanning & crediting…';
        try { const r = await api(`/api/admin/crypto-slip-deposits/${b.dataset.csApprove}/approve`, { method: 'POST', body: '{}' }); toast(r.message || 'Approved and credited.'); await refreshDepositBadge(); EXTRA_ADMIN_TABS.deposits(panel); }
        catch (err) { toast(err.message || 'Approval failed.', 'err'); b.disabled = false; b.textContent = 'Approve & credit'; }
      }));
      sw.querySelectorAll('[data-cs-reject]').forEach((b) => (b.onclick = async () => {
        if (!confirm('Reject this crypto deposit slip?')) return;
        b.disabled = true;
        try { const r = await api(`/api/admin/crypto-slip-deposits/${b.dataset.csReject}/reject`, { method: 'POST', body: JSON.stringify({ reason: 'Rejected by admin' }) }); toast(r.message || 'Rejected.'); await refreshDepositBadge(); EXTRA_ADMIN_TABS.deposits(panel); }
        catch (err) { toast(err.message || 'Reject failed.', 'err'); b.disabled = false; }
      }));
    } catch (_) {}
    /* Provider deposits paid via a provider and submitted with a payment slip
       (image/PDF). No on-chain check: the admin reviews the slip and approves
       (credits the balance) or rejects it here. */
    try {
      const pdRes = await api('/api/admin/provider-deposits');
      const pds = (pdRes && pdRes.deposits) || [];
      const pendingPd = pds.filter((d) => depStatus(d.status, d.credited) === 'PENDING');
      const pw = document.createElement('div');
      pw.className = 'card p-4 mt-3';
      pw.innerHTML = `<div class="flex flex-wrap items-center justify-between gap-2"><h2 class="display text-[13.5px] font-bold">Provider deposits — payment slip review</h2><span class="badge-on">${pendingPd.length} pending / ${pds.length} total</span></div>
        <p class="mt-1 text-[11px] text-muted">Submitted after paying via a provider with a payment slip instead of a transaction hash. Approving credits the investor's balance; rejecting sends them the reason. No on-chain check is performed in this flow.</p>
        <div class="table-wrap mt-3"><table class="data"><thead><tr><th>User</th><th>Provider</th><th>Network</th><th>Amount</th><th>Slip</th><th>Submitted</th><th>Status</th><th>Actions</th></tr></thead><tbody>
        ${pds.map((d) => {
          const asset = String(d.asset || (['BTC','BITCOIN'].includes(String(d.network || '').toUpperCase()) ? 'BTC' : 'USDT')).toUpperCase() === 'BTC' ? 'BTC' : 'USDT';
          const netLabel = ['BTC','BITCOIN'].includes(String(d.network || '').toUpperCase()) ? 'Bitcoin (BTC)' : (String(d.network || '').toUpperCase() === 'ARB' ? 'USDT Arbitrum One (ARB)' : 'USDT TRC20 (Tron)');
          const pds2 = depStatus(d.status, d.credited);
          const done = pds2 === 'APPROVED';
          const rejected = pds2 === 'REJECTED';
          return `<tr>
            <td><b>${esc(d.user_name || d.user_email || ('#' + d.user_id))}</b><div class="text-[10px] text-muted">${esc(d.user_email || '')} · #${esc(String(d.id))}</div></td>
            <td><b>${esc(d.provider || 'Other')}</b></td>
            <td class="text-[11px]">${esc(netLabel)}</td>
            <td class="numeric">${Number(d.amount || 0).toFixed(asset === 'BTC' ? 6 : 2)} ${esc(asset)}${d.fiat_amount ? `<div class="text-[10px] text-muted">${esc(String(d.fiat_amount))} ${esc(String(d.fiat_currency || ''))}</div>` : ''}</td>
            <td>${d.has_slip ? `<button type="button" class="btn btn-ghost btn-sm" data-pd-slip="${esc(String(d.id))}">${String(d.slip_type || '').includes('pdf') ? '📄 View PDF' : 'View slip'}</button><div class="mt-1" data-pd-thumb="${esc(String(d.id))}"></div>` : '<span class="text-[10px] text-muted">no slip</span>'}</td>
            <td class="text-[11px]">${esc(dateShort(d.created_at))}</td>
            <td><span class="${done ? 'badge-live' : rejected ? 'badge-warn' : 'badge-on'}">${esc(done ? 'APPROVED' : (rejected ? 'REJECTED' : 'PENDING'))}</span>${Number(d.credited) ? '<div class="text-[10px] text-muted">credited</div>' : ''}${d.reason ? `<div class="text-[10px] text-muted">${esc(d.reason)}</div>` : ''}${d.reviewed_by ? `<div class="text-[10px] text-muted">by ${esc(d.reviewed_by)}</div>` : ''}</td>
            <td><div class="flex flex-wrap gap-1">
              ${done ? '<span class="badge-live">Approved ✓</span>' : (rejected ? '<span class="text-[10px] text-muted">Rejected</span>' : `<button type="button" class="btn btn-green btn-sm" data-pd-approve="${esc(String(d.id))}" data-pd-amount="${esc(String(d.amount || 0))}" data-pd-asset="${esc(asset)}">Approve &amp; credit</button>
              <button type="button" class="btn btn-ghost btn-sm text-red-600" data-pd-reject="${esc(String(d.id))}">Reject</button>`)}
            </div></td>
          </tr>`;
        }).join('') || '<tr><td colspan="8" class="py-4 text-center text-[12px] text-muted">No provider deposit slips yet.</td></tr>'}
        </tbody></table></div>`;
      panel.appendChild(pw);

      const openSlipModal = (id, slip, type, name) => {
        const isPdf = String(type || '').includes('pdf') || String(slip || '').startsWith('data:application/pdf');
        const box = document.createElement('div');
        box.style.cssText = 'position:fixed;inset:0;z-index:2147483400;background:rgba(15,23,42,.72);display:grid;place-items:center;padding:16px';
        box.innerHTML = `<div style="background:#fff;border-radius:14px;padding:12px;max-width:min(720px,100%);max-height:90vh;overflow:auto"><div style="display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:8px"><b style="font-size:13px">Provider deposit slip #${esc(String(id))}${name ? ' · ' + esc(name) : ''}</b><button type="button" style="border:0;background:#eef0f4;border-radius:8px;padding:6px 10px;font-size:12px;cursor:pointer" data-pd-x>Close</button></div>${isPdf ? `<iframe src="${slip}" title="Payment slip PDF" style="width:100%;height:min(72vh,640px);border:1px solid #e6e8ec;border-radius:10px"></iframe>` : `<img src="${slip}" alt="Payment slip" style="width:100%;border-radius:10px;border:1px solid #e6e8ec" />`}</div>`;
        document.body.appendChild(box);
        box.addEventListener('click', (e) => { if (e.target === box || e.target.hasAttribute('data-pd-x')) box.remove(); });
      };
      const loadSlip = async (id) => {
        const r = await api(`/api/admin/provider-deposits/${id}/slip`);
        if (!r || !r.slip) throw new Error('No payment slip is stored for this deposit.');
        return r;
      };
      pw.querySelectorAll('[data-pd-slip]').forEach((b) => (b.onclick = async () => {
        b.disabled = true;
        try {
          const r = await loadSlip(b.dataset.pdSlip);
          openSlipModal(b.dataset.pdSlip, r.slip, r.slip_type, r.slip_name);
        } catch (err) { toast(err.message || 'Could not load slip.', 'err'); } finally { b.disabled = false; }
      }));
      /* Thumbnails for pending rows, loaded one at a time so a long queue does not
         fire dozens of parallel requests. Clicking a thumbnail enlarges it. */
      (async () => {
        for (const d of pendingPd.slice(0, 12)) {
          if (!d.has_slip) continue;
          const host = pw.querySelector(`[data-pd-thumb="${d.id}"]`);
          if (!host || !document.body.contains(host)) continue;
          try {
            const r = await loadSlip(d.id);
            if (!document.body.contains(host)) continue;
            const isPdf = String(r.slip_type || '').includes('pdf');
            host.innerHTML = isPdf
              ? `<button type="button" style="border:1px solid #e6e8ec;background:#fff;border-radius:8px;padding:4px 8px;font-size:10.5px;cursor:pointer" data-pd-enlarge="${esc(String(d.id))}">📄 PDF</button>`
              : `<img src="${r.slip}" alt="Slip thumbnail" data-pd-enlarge="${esc(String(d.id))}" style="height:64px;max-width:96px;object-fit:cover;border-radius:8px;border:1px solid #e6e8ec;cursor:zoom-in;display:block" />`;
            const el = host.querySelector('[data-pd-enlarge]');
            if (el) el.onclick = () => openSlipModal(d.id, r.slip, r.slip_type, r.slip_name);
          } catch (_) {}
        }
      })();
      pw.querySelectorAll('[data-pd-approve]').forEach((b) => (b.onclick = async () => {
        const suggested = b.dataset.pdAmount || '';
        const typed = prompt(`Approve this provider deposit and credit the investor?\n\nAmount (${b.dataset.pdAsset || 'USDT'}):`, suggested);
        if (typed === null) return;
        const amount = Number(String(typed).replace(',', '.'));
        if (!(amount > 0)) return toast('Enter a valid amount to credit.', 'err');
        b.disabled = true; b.textContent = 'Crediting…';
        try {
          const r = await api(`/api/admin/provider-deposits/${b.dataset.pdApprove}/approve`, { method: 'POST', body: JSON.stringify({ amount }) });
          toast(r.message || 'Approved and credited.');
          await refreshDepositBadge();
          EXTRA_ADMIN_TABS.deposits(panel);
        } catch (err) { toast(err.message || 'Approval failed.', 'err'); b.disabled = false; b.textContent = 'Approve & credit'; }
      }));
      pw.querySelectorAll('[data-pd-reject]').forEach((b) => (b.onclick = async () => {
        const reason = prompt('Reason for rejecting this provider deposit (shown to the investor):', 'Payment slip could not be confirmed');
        if (reason === null) return;
        b.disabled = true;
        try {
          const r = await api(`/api/admin/provider-deposits/${b.dataset.pdReject}/reject`, { method: 'POST', body: JSON.stringify({ reason: reason || 'Rejected by admin' }) });
          toast(r.message || 'Rejected.');
          await refreshDepositBadge();
          EXTRA_ADMIN_TABS.deposits(panel);
        } catch (err) { toast(err.message || 'Reject failed.', 'err'); b.disabled = false; }
      }));
    } catch (_) {}
    panel.querySelectorAll('[data-slip]').forEach((b) => (b.onclick = () => {
      const row = deposits.find((d) => String(d.id) === String(b.dataset.slip));
      if (!row || !row.slip) return;
      const box = document.createElement('div');
      box.style.cssText = 'position:fixed;inset:0;z-index:2147483400;background:rgba(15,23,42,.72);display:grid;place-items:center;padding:16px';
      box.innerHTML = `<div style="background:#fff;border-radius:14px;padding:12px;max-width:min(560px,100%);max-height:88vh;overflow:auto">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:8px">
          <b style="font-size:13px">Payment slip · ${esc(row.full_name || row.email || '')} · #${esc(String(row.id))}</b>
          <button style="border:0;background:#eef0f4;border-radius:8px;padding:6px 10px;font-size:12px;cursor:pointer" data-slip-close>Close</button>
        </div>
        <img src="${row.slip}" alt="Payment slip" style="width:100%;border-radius:10px;border:1px solid #e6e8ec" />
        <div style="margin-top:8px;font-size:11px;color:#6b7280">${esc(row.asset)} ${esc(String(row.amount))} · ${esc(row.method || '')} · ${esc(row.status)}</div>
      </div>`;
      document.body.appendChild(box);
      box.addEventListener('click', (e) => { if (e.target === box || e.target.hasAttribute('data-slip-close')) box.remove(); });
    }));
    panel.querySelectorAll('[data-dep-ok]').forEach((b) => (b.onclick = () => reviewDeposit(b.dataset.depOk, 'approve', b)));
    panel.querySelectorAll('[data-dep-no]').forEach((b) => (b.onclick = () => reviewDeposit(b.dataset.depNo, 'reject', b)));
    panel.querySelectorAll('[data-dep-credit]').forEach((b) => (b.onclick = () => reviewDeposit(b.dataset.depCredit, 'credit', b)));
    panel.querySelectorAll('[data-dep-del]').forEach((b) => (b.onclick = () => deleteDeposit(b.dataset.depDel, b)));
    panel.querySelectorAll('[data-dep-amt]').forEach((b) => (b.onclick = () => fixAmount(b.dataset.depAmt, b.dataset.depUsd, b.dataset.depAsset, b)));
    panel.querySelectorAll('[data-dep-recredit]').forEach((b) => (b.onclick = () => reCredit(b.dataset.depRecredit, b.dataset.depUsd, b)));
    async function reCredit(id, usd, btn) {
      if (!confirm(`Re-credit deposit #${id}?\n\nUse this when the deposit shows approved but the investor's balance is still 0. The amount credited is the deposit's stored USD value ($${Number(usd || 0).toFixed(2)}). Do NOT use it twice on the same deposit — that would credit it twice.`)) return;
      if (btn) { btn.disabled = true; btn.textContent = 'Crediting…'; }
      try {
        const r = await api('/api/admin/deposits/review', { method: 'POST', body: JSON.stringify({ id: +id, action: 'force-credit' }) });
        toast(r.message || `Deposit #${id} re-credited.`);
        refreshDepositBadge();
        EXTRA_ADMIN_TABS.deposits(panel);
      } catch (err) {
        toast(err.message || 'The re-credit failed.', 'err');
        if (btn) { btn.disabled = false; btn.textContent = 'Re-credit & verify'; }
      }
    }
    async function fixAmount(id, current, asset, btn) {
      const value = prompt(`Deposit #${id} — enter the USD value stored for this deposit (${asset || 'USDT'}).`, String(current || ''));
      if (value === null) return;
      const usd = Number(String(value).replace(/[$,]/g, ''));
      if (!(usd > 0)) return toast('Enter a USD value greater than 0.', 'err');
      if (btn) { btn.disabled = true; btn.textContent = 'Saving…'; }
      try {
        const r = await api('/api/admin/deposits/amount', { method: 'POST', body: JSON.stringify({ id: +id, usd }) });
        toast(r.message || `Deposit #${id} amount updated.`);
        refreshDepositBadge();
        EXTRA_ADMIN_TABS.deposits(panel);
      } catch (err) {
        toast(err.message || 'The amount could not be saved.', 'err');
        if (btn) { btn.disabled = false; btn.textContent = 'Fix amount'; }
      }
    }
    const bulkBtn = panel.querySelector('[data-dep-del-declined]');
    if (bulkBtn) bulkBtn.onclick = async () => {
      const n = deposits.filter((d) => ['declined', 'rejected'].includes(String(d.status))).length;
      if (!n) return toast('There are no declined deposits to delete.');
      if (!confirm(`Delete ALL ${n} declined deposit${n === 1 ? '' : 's'}?\n\nThis removes ${n === 1 ? 'that record' : 'those records'} permanently. Approved deposits and deposits awaiting approval are not touched.`)) return;
      bulkBtn.disabled = true;
      bulkBtn.textContent = 'Deleting…';
      try {
        const r = await api('/api/admin/deposits/delete-declined', { method: 'POST', body: JSON.stringify({ confirm: true }) });
        toast(r.message || `${r.deleted || n} declined deposit(s) deleted.`);
        refreshDepositBadge();
        EXTRA_ADMIN_TABS.deposits(panel);
      } catch (err) {
        toast(err.message || 'The declined deposits could not be deleted.', 'err');
        bulkBtn.disabled = false;
        bulkBtn.textContent = `Delete all declined (${n})`;
      }
    };
    async function deleteDeposit(id, btn) {
      const row = deposits.find((d) => String(d.id) === String(id));
      if (!row) return;
      const label = `${fmtNum(row.amount, String(row.asset || '').toUpperCase() === 'USDT' ? 2 : 6)} ${row.asset || 'USDT'} · ${row.status} · ${row.full_name || row.email || 'user #' + row.user_id}`;
      if (!confirm(`Delete this deposit permanently?\n\n${label}\n\nThe record leaves the deposits list and the admin panel. An amount already credited to the investor's balance is not reversed.`)) return;
      if (btn) { btn.disabled = true; btn.textContent = 'Deleting…'; }
      try {
        const r = await api('/api/admin/deposits/delete', { method: 'POST', body: JSON.stringify({ id: +id }) });
        toast(r.message || 'Deposit deleted.');
        refreshDepositBadge();
        EXTRA_ADMIN_TABS.deposits(panel);
      } catch (err) {
        toast(err.message || 'That deposit could not be deleted.', 'err');
        if (btn) { btn.disabled = false; btn.textContent = 'Delete'; }
      }
    }
    async function reviewDeposit(id, action, btn) {
      const note = action === 'reject' ? prompt('Reason for rejecting (optional)') || '' : '';
      if (btn) { btn.disabled = true; btn.textContent = action === 'reject' ? 'Rejecting…' : action === 'credit' ? 'Crediting…' : 'Approving…'; }
      try {
        const r = await api('/api/admin/deposits/review', { method: 'POST', body: JSON.stringify({ id: +id, action, note }) });
        toast(r.message || 'Done.');
        await refreshDepositBadge();
        EXTRA_ADMIN_TABS.deposits(panel);
      } catch (err) {
        toast(err.message || 'That action failed — please try again.', 'err');
        if (btn) { btn.disabled = false; btn.textContent = action === 'reject' ? 'Reject' : action === 'credit' ? 'Credit balance' : 'Approve'; }
      }
    }
  },

  withdrawals: async (panel) => {
    const { withdrawals } = await api('/api/admin/withdrawals');
    const { verifications } = await api('/api/admin/withdrawal-verifications').catch(() => ({ verifications: [] }));
    const vopen = (verifications || []).filter((v) => v.status !== 'approved' && v.status !== 'rejected');
    panel.innerHTML = `${vopen.length ? `<div class="card p-4 mb-3" style="border:1px solid #f0d9a8;background:#fffdf6">
      <h2 class="display text-[13.5px] font-bold">Withdrawal limit verifications</h2>
      <p class="mt-1 text-[11px] text-muted">These investors are frozen because their request exceeded their tier limit. Confirm the fee payment, then unfreeze.</p>
      <div class="mt-2 space-y-2">${vopen.map((v) => `<div class="rounded-lg bg-white p-3" style="border:1px solid #eee3c8">
        <div class="flex flex-wrap items-center justify-between gap-2"><div><b class="text-[12px]">${esc(v.full_name || v.email)}</b> <span class="text-[10px] text-muted">· ${esc(v.email)}</span></div>${badge(v.status)}</div>
        <div class="mt-1 text-[11px] text-muted">Requested ${fmtUSD(v.amount)} · limit ${fmtUSD(v.limit_once, 0)} · fee ${fmtUSD(v.fee)} · ${esc(v.network || '')} ${esc(v.address || '')}</div>
        <div class="mt-2 flex flex-wrap gap-2">
          ${v.slip ? `<button class="btn btn-ghost btn-sm" data-vf-view="${v.id}">View slip</button>` : '<span class="text-[10px] text-muted">No slip uploaded yet</span>'}
          <button class="btn btn-green btn-sm" data-vf-ok="${v.id}">Confirm payment &amp; unfreeze</button>
          <button class="btn btn-ghost btn-sm" data-vf-no="${v.id}">Reject</button>
        </div>
      </div>`).join('')}</div></div>` : ''}
      <div class="card p-4"><h2 class="display text-[13.5px] font-bold">Withdrawals</h2>
      <p class="mt-1 text-[11px] text-muted">Pending requests are invisible to the user's notification feed until you approve them. You can correct the network and wallet address before approving.</p>
      <div class="table-wrap mt-3"><table class="data"><thead><tr><th>User</th><th>Amount</th><th>Network</th><th>Address</th><th>Submitted</th><th>Status</th><th>Actions</th></tr></thead><tbody>
      ${withdrawals.map((x) => `<tr><td><b>${esc(x.full_name)}</b><div class="text-[10px] text-muted">${esc(x.email)}</div></td>
      <td class="numeric">${fmtUSD(x.amount)}</td><td>${esc(x.network)}</td><td class="max-w-[200px] truncate">${esc(x.address)}</td><td class="text-[10.5px] text-muted">${dateShort(x.created_at)}</td><td>${badge(x.status)}</td>
      <td>${['pending','processing'].includes(x.status) ? `<div class="flex flex-wrap gap-1"><button class="btn btn-ghost btn-sm" data-wd-edit="${x.id}">Edit details</button><button class="btn btn-green btn-sm" data-wd-ok="${x.id}">Approve withdrawal</button><button class="btn btn-ghost btn-sm" data-wd-no="${x.id}">Decline</button></div>` : `<span class="text-[10px] text-muted">${dateShort(x.reviewed_at || x.updated_at || x.created_at)}</span>`}</td></tr>`).join('')}
      </tbody></table></div></div>`;
    panel.querySelectorAll('[data-wd-ok]').forEach((b) => (b.onclick = () => review(b.dataset.wdOk, 'approve')));
    panel.querySelectorAll('[data-wd-no]').forEach((b) => (b.onclick = () => review(b.dataset.wdNo, 'reject')));
    panel.querySelectorAll('[data-wd-edit]').forEach((b) => (b.onclick = async () => {
      const row = withdrawals.find((x) => x.id === +b.dataset.wdEdit);
      const network = prompt('Withdrawal network (TRON or TON)', row.network || 'TRON');
      if (!network) return;
      const address = prompt('Exchange wallet address', row.address || '');
      if (!address) return;
      const amount = prompt('Amount shown on the ledger (blank = keep)', String(row.amount));
      const note = prompt('Note shown on the ledger (blank = keep the automatic one)', row.note && row.note !== 'Awaiting admin review' ? row.note : '');
      const when = prompt('Approval date/time shown to the user (YYYY-MM-DD HH:MM, blank = now)', '');
      try {
        const r = await api('/api/admin/withdrawals/update', { method: 'POST', body: JSON.stringify({ id: +b.dataset.wdEdit, network, address, amount: amount === '' ? undefined : amount, note: note === '' ? undefined : note, reviewed_at: when || undefined }) });
        toast(r.message || 'Updated.');
        EXTRA_ADMIN_TABS.withdrawals(panel);
      } catch (err) { toast(err.message, 'err'); }
    }));
    panel.querySelectorAll('[data-vf-ok]').forEach((b) => (b.onclick = async () => {
      if (!confirm('Confirm the fee payment and unfreeze this investor?')) return;
      try { const r = await api('/api/admin/withdrawal-verifications/review', { method: 'POST', body: JSON.stringify({ id: +b.dataset.vfOk, action: 'approve' }) }); toast(r.message); try { window.__apBadgeRefresh && await window.__apBadgeRefresh(); } catch (_) {} EXTRA_ADMIN_TABS.withdrawals(panel); }
      catch (e) { toast(e.message, 'err'); }
    }));
    panel.querySelectorAll('[data-vf-no]').forEach((b) => (b.onclick = async () => {
      const note = prompt('Reason for rejecting (optional)') || '';
      try { const r = await api('/api/admin/withdrawal-verifications/review', { method: 'POST', body: JSON.stringify({ id: +b.dataset.vfNo, action: 'reject', note }) }); toast(r.message); try { window.__apBadgeRefresh && await window.__apBadgeRefresh(); } catch (_) {} EXTRA_ADMIN_TABS.withdrawals(panel); }
      catch (e) { toast(e.message, 'err'); }
    }));
    panel.querySelectorAll('[data-vf-view]').forEach((b) => (b.onclick = () => {
      const v = (verifications || []).find((x) => String(x.id) === String(b.dataset.vfView));
      if (!v || !v.slip) return;
      const w = window.open('', '_blank'); if (w) w.document.write(`<title>Payment slip</title><img src="${v.slip}" style="max-width:100%">`);
    }));
    async function review(id, action) {
      const note = action === 'reject' ? prompt('Reason for declining (optional)') || '' : '';
      try { const r = await api('/api/admin/withdrawals/review', { method: 'POST', body: JSON.stringify({ id: +id, action, note }) }); toast(r.message); try { window.__apBadgeRefresh && await window.__apBadgeRefresh(); } catch (_) {} EXTRA_ADMIN_TABS.withdrawals(panel); }
      catch (err) { toast(err.message, 'err'); }
    }
  },

  cards: async (panel) => {
    const { cards } = await api('/api/admin/cards');
    panel.innerHTML = `<div class="card p-4"><h2 class="display text-[13.5px] font-bold">Card applications</h2>
      <div class="space-y-2 mt-3">${cards.map((c) => `<div class="rounded-lg border border-line p-3">
        <div class="flex flex-wrap items-center justify-between gap-2"><div><b class="text-[12.5px]">${esc(c.full_name)}</b> ${tiny('· ' + c.type + ' · ' + c.email)}</div>${badge(c.status)}</div>
        <div class="mt-1 text-[10.5px] text-muted">Country: ${esc(c.country)} · Username: ${esc(c.username)} · Applied ${dateShort(c.created_at)}</div>
        ${c.status !== 'completed' ? `<div class="mt-2 flex flex-wrap gap-1">
          <button class="btn btn-ghost btn-sm" data-card-st="${c.id}" data-to="processing">Processing</button>
          <button class="btn btn-green btn-sm" data-card-st="${c.id}" data-to="completed">Completed</button>
          <button class="btn btn-ghost btn-sm" data-card-st="${c.id}" data-to="rejected">Reject</button></div>` : ''}
      </div>`).join('') || '<p class="text-[12px] text-muted">No card applications.</p>'}</div></div>`;
    panel.querySelectorAll('[data-card-st]').forEach((b) => (b.onclick = async () => {
      try { const r = await api('/api/admin/cards/review', { method: 'POST', body: JSON.stringify({ id: +b.dataset.cardSt, action: b.dataset.to }) }); toast(r.message); EXTRA_ADMIN_TABS.cards(panel); }
      catch (err) { toast(err.message, 'err'); }
    }));
  },

  upgrades: async (panel) => {
    const { upgrades } = await api('/api/admin/upgrades');

    const dataUrlToBlob = (raw) => {
      const m = /^data:([^;,]+)?(;base64)?,(.*)$/s.exec(String(raw || ''));
      if (!m) throw new Error('This slip is not a data URL.');
      const mime = m[1] || 'application/octet-stream';
      if (m[2]) {
        const bin = atob(m[3].replace(/\s+/g, ''));
        const bytes = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
        return { blob: new Blob([bytes], { type: mime }), mime };
      }
      return { blob: new Blob([decodeURIComponent(m[3])], { type: mime }), mime };
    };

    /* An in-panel lightbox. The old panel linked straight at the data: URL with
       target=_blank; mobile browsers/installed PWAs either blocked it or replaced
       the app frame with the raw data URL, which looked like being signed out.
       Everything below stays inside this document. */
    const openSlip = (u) => {
      let url = '';
      let revoke = false;
      try {
        if (/^data:/i.test(String(u.slip || ''))) {
          const { blob } = dataUrlToBlob(u.slip);
          url = URL.createObjectURL(blob);
          revoke = true;
        } else {
          url = String(u.slip || '');
        }
      } catch (err) {
        toast(err.message || 'Could not open this slip.', 'err');
        return;
      }
      if (!url) return;
      const mime = (/^data:([^;,]+)/i.exec(String(u.slip || '')) || [])[1] || '';
      const isPdf = /pdf/i.test(mime) || /\.pdf($|\?)/i.test(url);
      const ext = isPdf ? 'pdf' : /png/i.test(mime) ? 'png' : /webp/i.test(mime) ? 'webp' : 'jpg';
      const box = document.createElement('div');
      box.setAttribute('role', 'dialog');
      box.setAttribute('aria-modal', 'true');
      box.setAttribute('aria-label', 'Payment slip');
      box.style.cssText = 'position:fixed;inset:0;z-index:120;background:rgba(12,18,28,.72);display:flex;align-items:center;justify-content:center;padding:12px;overflow:auto';
      box.innerHTML = `<div style="width:min(760px,100%);max-height:92vh;display:flex;flex-direction:column;background:#fff;border-radius:14px;overflow:hidden;box-shadow:0 28px 70px -28px rgba(0,0,0,.6)">
        <div style="display:flex;flex-wrap:wrap;align-items:center;gap:6px;padding:11px 12px;border-bottom:1px solid #e6e8ec">
          <div style="flex:1 1 210px;min-width:0"><b style="font-size:12.5px;display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">Payment slip · ${esc(u.full_name || u.email || '')}</b>
            <span style="font-size:10px;color:#6b7280">Request #${esc(String(u.id))} · ${esc(u.to_tier || '')} · ${fmtUSD(u.fee)}</span></div>
          <div style="display:flex;flex-wrap:wrap;gap:6px;margin-left:auto">
            <button type="button" class="btn btn-ghost btn-sm" data-slip-open>Open original</button>
            <button type="button" class="btn btn-ghost btn-sm" data-slip-download>Download</button>
            <button type="button" class="btn btn-dark btn-sm" data-slip-close>Close</button>
          </div>
        </div>
        <div data-slip-body style="flex:1;min-height:0;background:#0b1220;display:flex;align-items:center;justify-content:center;padding:10px;overflow:auto"></div>
        <div style="padding:8px 12px;font-size:10px;color:#6b7280;border-top:1px solid #e6e8ec">Shown inside the admin console — the panel and your session stay where they are.</div>
      </div>`;
      document.body.appendChild(box);
      const body = box.querySelector('[data-slip-body]');
      if (isPdf) {
        const frame = document.createElement('iframe');
        frame.src = url;
        frame.title = 'Payment slip PDF';
        frame.style.cssText = 'width:100%;height:66vh;border:0;border-radius:8px;background:#fff';
        body.appendChild(frame);
      } else {
        const img = document.createElement('img');
        img.src = url;
        img.alt = 'Payment slip';
        img.style.cssText = 'max-width:100%;max-height:calc(92vh - 120px);object-fit:contain;border-radius:8px;background:#fff';
        body.appendChild(img);
      }
      const close = () => {
        if (revoke) { try { URL.revokeObjectURL(url); } catch (_) {} }
        box.remove();
        document.removeEventListener('keydown', onKey);
      };
      const onKey = (e) => { if (e.key === 'Escape') close(); };
      document.addEventListener('keydown', onKey);
      box.addEventListener('click', (e) => {
        if (e.target === box || e.target.closest('[data-slip-close]')) return close();
        if (e.target.closest('[data-slip-download]')) {
          const a = document.createElement('a');
          a.href = url;
          a.download = `payment-slip-${u.id}.${ext}`;
          document.body.appendChild(a);
          a.click();
          a.remove();
        }
        if (e.target.closest('[data-slip-open]')) {
          const w = window.open(url, '_blank', 'noopener');
          if (!w) toast('Your browser blocked the new tab — use Download instead.', 'err');
        }
      });
    };

    const renderUpgradeRow = (u, msg) => {
      const pending = u.status === 'pending';
      return `<div class="rounded-lg border border-line p-3" data-up-row="${esc(String(u.id))}">
        <div class="flex flex-wrap items-center justify-between gap-2"><div class="min-w-0"><b class="text-[12.5px]">${esc(u.full_name || u.username || 'User')}</b> ${tiny('· ' + (u.from_tier || '—') + ' → ' + (u.to_tier || '—') + ' · ' + fmtUSD(u.fee))}</div>${badge(u.status)}</div>
        <div class="text-[10.5px] text-muted">${esc(u.email || '')}${u.method ? ' · ' + esc(u.method) : ''} · ${dateShort(u.created_at)}</div>
        ${u.address ? `<div class="mt-1 break-all rounded-md bg-page px-2 py-1 text-[10px] text-muted">${esc(u.address)}</div>` : ''}
        <div class="mt-2 flex flex-wrap items-center gap-2">
          ${u.slip ? `<button type="button" class="btn btn-ghost btn-sm" data-up-slip="${esc(String(u.id))}">View payment slip</button>` : '<span class="text-[10px] text-muted">No payment slip uploaded</span>'}
          ${pending ? `<button type="button" class="btn btn-green btn-sm" data-up-ok="${esc(String(u.id))}">Approve upgrade</button><button type="button" class="btn btn-ghost btn-sm" data-up-no="${esc(String(u.id))}">Decline</button>` : ''}
        </div>
        ${pending ? `<div class="mt-2 hidden" data-up-reason-box><label class="field-label">Reason for declining (optional, shown to the user)</label><div class="flex flex-wrap gap-1"><input class="field" style="flex:1;min-width:180px" maxlength="300" data-up-reason placeholder="e.g. the amount did not match the requested plan" /><button type="button" class="btn btn-ghost btn-sm" data-up-reject-confirm="${esc(String(u.id))}">Confirm decline</button><button type="button" class="btn btn-ghost btn-sm" data-up-reject-cancel>Cancel</button></div></div>` : ''}
        <div class="mt-1.5 text-[10.5px] ${msg && msg.ok === false ? 'text-red-600' : 'text-green'}" data-up-msg>${msg ? esc(msg.text) : ''}</div>
      </div>`;
    };

    panel.innerHTML = `<div class="card p-4"><h2 class="display text-[13.5px] font-bold">Account upgrades</h2>
      <p class="mt-0.5 text-[10.5px] text-muted">Review the payment slip and act here — no page reload, no sign-out.</p>
      <div class="space-y-2 mt-3" data-up-list>${upgrades.map((u) => renderUpgradeRow(u)).join('') || '<p class="text-[12px] text-muted">No upgrade requests.</p>'}</div></div>`;

    const setRowMessage = (row, text, ok = true) => {
      const m = row && row.querySelector('[data-up-msg]');
      if (!m) return;
      m.textContent = text;
      m.className = `mt-1.5 text-[10.5px] ${ok ? 'text-green' : 'text-red-600'}`;
    };

    const act = async (id, action, note, btn) => {
      const row = btn.closest('[data-up-row]');
      if (!row || row.dataset.busy === '1') return;
      row.dataset.busy = '1';
      const buttons = [...row.querySelectorAll('button, input')];
      buttons.forEach((b) => (b.disabled = true));
      const idle = btn.textContent;
      btn.textContent = action === 'approve' ? 'Approving…' : 'Declining…';
      setRowMessage(row, action === 'approve' ? 'Approving this upgrade…' : 'Declining this request…');
      try {
        const r = await api('/api/admin/upgrades/review', { method: 'POST', body: JSON.stringify({ id: +id, action, note: note || undefined }) });
        let updated = null;
        try {
          const fresh = await api('/api/admin/upgrades');
          updated = (fresh.upgrades || []).find((x) => String(x.id) === String(id));
        } catch (_) {}
        if (!updated) {
          const local = upgrades.find((x) => String(x.id) === String(id)) || { id: +id };
          updated = { ...local, status: action === 'approve' ? 'approved' : 'rejected', note: note || local.note };
        }
        const holder = document.createElement('div');
        holder.innerHTML = renderUpgradeRow(updated);
        const next = holder.firstElementChild;
        row.replaceWith(next);
        setRowMessage(next, r.message || (action === 'approve' ? 'Upgrade approved.' : 'Request declined.'), true);
        toast(r.message || 'Upgrade request updated.');
        try { if (window.__apBadgeRefresh) await window.__apBadgeRefresh(); } catch (_) {}
      } catch (err) {
        buttons.forEach((b) => { if (b.isConnected) b.disabled = false; });
        if (btn.isConnected) btn.textContent = idle;
        row.dataset.busy = '';
        setRowMessage(row, err.message || 'Could not update this request. Please try again.', false);
      }
    };

    panel.addEventListener('click', (e) => {
      const slipBtn = e.target.closest('[data-up-slip]');
      if (slipBtn) {
        const u = upgrades.find((x) => String(x.id) === String(slipBtn.dataset.upSlip));
        if (u) openSlip(u);
        return;
      }
      const ok = e.target.closest('[data-up-ok]');
      if (ok) return act(ok.dataset.upOk, 'approve', '', ok);
      const no = e.target.closest('[data-up-no]');
      if (no) {
        const row = no.closest('[data-up-row]');
        const box = row && row.querySelector('[data-up-reason-box]');
        if (box) { box.classList.remove('hidden'); const input = box.querySelector('[data-up-reason]'); if (input) input.focus(); }
        return;
      }
      const cancel = e.target.closest('[data-up-reject-cancel]');
      if (cancel) {
        const row = cancel.closest('[data-up-row]');
        const box = row && row.querySelector('[data-up-reason-box]');
        if (box) box.classList.add('hidden');
        return;
      }
      const confirmNo = e.target.closest('[data-up-reject-confirm]');
      if (confirmNo) {
        const row = confirmNo.closest('[data-up-row]');
        const input = row && row.querySelector('[data-up-reason]');
        return act(confirmNo.dataset.upRejectConfirm, 'reject', input ? input.value.trim() : '', confirmNo);
      }
    });
  },

  loans: async (panel) => {
    const { loans } = await api('/api/admin/loans');
    panel.innerHTML = `<div class="card p-4"><h2 class="display text-[13.5px] font-bold">Loan applications</h2>
      <div class="space-y-2 mt-3">${loans.map((l) => `<div class="rounded-lg border border-line p-3">
        <div class="flex flex-wrap items-center justify-between gap-2"><div><b class="text-[12.5px]">${esc(l.full_name)}</b> ${tiny('· ' + fmtUSD(l.amount) + ' · eligibility ' + fmtUSD(l.eligibility))}</div>${badge(l.status)}</div>
        <div class="text-[10.5px] text-muted">${esc(l.email)} · ${esc(l.purpose || 'No purpose')} · ${dateShort(l.created_at)}</div>
        ${l.status !== 'approved' ? `<div class="mt-2 flex flex-wrap gap-1"><button class="btn btn-ghost btn-sm" data-loan-req="${l.id}">Requirements</button><button class="btn btn-green btn-sm" data-loan-ok="${l.id}">Grant loan</button><button class="btn btn-ghost btn-sm" data-loan-no="${l.id}">Decline</button></div>` : ''}
      </div>`).join('') || '<p class="text-[12px] text-muted">No loan applications.</p>'}</div></div>`;
    panel.querySelectorAll('[data-loan-ok]').forEach((b) => (b.onclick = () => act(b.dataset.loanOk, 'approve')));
    panel.querySelectorAll('[data-loan-no]').forEach((b) => (b.onclick = () => act(b.dataset.loanNo, 'reject')));
    panel.querySelectorAll('[data-loan-req]').forEach((b) => (b.onclick = () => act(b.dataset.loanReq, 'requirements')));
    async function act(id, action) {
      const note = action === 'requirements' ? prompt('Requirements to send the user') || '' : action === 'reject' ? prompt('Reason (optional)') || '' : '';
      try { const r = await api('/api/admin/loans/review', { method: 'POST', body: JSON.stringify({ id: +id, action, note }) }); toast(r.message); try { window.__apBadgeRefresh && await window.__apBadgeRefresh(); } catch (_) {} EXTRA_ADMIN_TABS.loans(panel); }
      catch (err) { toast(err.message, 'err'); }
    }
  },

  reversals: async (panel) => {
    const { requests } = await api('/api/admin/reversals');
    const label = { awaiting_payment: ['badge-warn', 'Awaiting payment'], pending: ['badge-on', 'Payment review'], approved: ['badge-live', 'Approved'], processing: ['badge-on', 'Agent connected'], completed: ['badge-live', 'Completed'], declined: ['badge-warn', 'Declined'], rejected: ['badge-warn', 'Declined'] };
    panel.innerHTML = `<div class="card p-4"><h2 class="display text-[13.5px] font-bold">Asset reversal disputes</h2>
      <p class="mt-1 text-[10.5px] text-muted">Approve the fee payment and attach the coin reversal agent link, mark the user connected when they join the agent, then complete it to return the amount to their WAB balance.</p>
      <div class="space-y-2 mt-3">${requests.map((r) => {
        const [cls, txt] = label[r.status] || ['badge-on', r.status];
        return `<div class="rounded-lg border border-line p-3">
          <div class="flex flex-wrap items-center justify-between gap-2"><div><b class="text-[12.5px]">${esc(r.full_name)}</b> ${tiny('· ' + fmtUSD(r.amount) + ' · fee ' + fmtUSD(r.fee))}</div><span class="${cls}">${esc(txt)}</span></div>
          <div class="text-[10.5px] text-muted">${esc(r.email)} · ${dateShort(r.created_at)}${r.method ? ' · ' + esc(r.method) : ''}${r.withdrawal_id ? ' · withdrawal #' + r.withdrawal_id : ''}</div>
          ${r.connect_url ? `<div class="truncate text-[10px] text-blue">link: ${esc(r.connect_url)}</div>` : ''}
          ${r.slip ? `<a class="text-[10px] text-blue underline" href="${r.slip}" target="_blank" rel="noopener">view payment slip</a>` : '<div class="text-[10px] text-muted">No payment slip yet</div>'}
          <div class="mt-2 flex flex-wrap gap-1">
            ${r.status === 'pending' ? `<button class="btn btn-green btn-sm" data-rv-ok="${r.id}">Approve payment + set agent link</button>` : ''}
            ${r.status === 'approved' ? `<button class="btn btn-dark btn-sm" data-rv-conn="${r.id}">Mark user as connected with agent</button>` : ''}
            ${r.status === 'processing' ? `<button class="btn btn-green btn-sm" data-rv-done="${r.id}">Mark reversal completed</button>` : ''}
            ${['pending','approved','processing'].includes(r.status) ? `<button class="btn btn-ghost btn-sm" data-rv-decline="${r.id}">Decline</button>` : ''}
          </div>
        </div>`;
      }).join('') || '<p class="text-[12px] text-muted">No reversal requests.</p>'}</div></div>`;
    const act = async (id, action) => {
      let link = '';
      if (action === 'approve') {
        link = prompt('Coin reversal agent chat link (https://…)') || '';
        if (!/^https?:\/\//i.test(link)) return toast('Enter a full https link for the agent chat.', 'err');
      }
      if (action === 'decline' && !confirm('Decline this reversal dispute? The user will see the decline notice with live chat and try again.')) return;
      try {
        const r = await api('/api/admin/reversals/review', { method: 'POST', body: JSON.stringify({ id: +id, action, link }) });
        toast(r.message); EXTRA_ADMIN_TABS.reversals(panel);
      } catch (err) { toast(err.message, 'err'); }
    };
    panel.querySelectorAll('[data-rv-ok]').forEach((b) => (b.onclick = () => act(b.dataset.rvOk, 'approve')));
    panel.querySelectorAll('[data-rv-conn]').forEach((b) => (b.onclick = () => act(b.dataset.rvConn, 'connected')));
    panel.querySelectorAll('[data-rv-done]').forEach((b) => (b.onclick = () => act(b.dataset.rvDone, 'complete')));
    panel.querySelectorAll('[data-rv-decline]').forEach((b) => (b.onclick = () => act(b.dataset.rvDecline, 'decline')));
  },

  suggestions: async (panel) => {
    const { suggestions } = await api('/api/admin/suggestions');
    panel.innerHTML = `<div class="card p-4"><h2 class="display text-[13.5px] font-bold">User suggestions <span class="badge-warn">private</span></h2>
      <div class="space-y-2 mt-3">${suggestions.map((s) => `<div class="rounded-lg border border-line p-3">
        <div class="flex flex-wrap items-center justify-between gap-2"><div><b class="text-[12.5px]">${esc(s.full_name)}</b> ${tiny('· ' + s.email + ' · ' + dateShort(s.created_at))}</div>${badge(s.status)}</div>
        <p class="mt-1 text-[11.5px]">${esc(s.body)}</p>
        ${s.status === 'new' ? `<div class="mt-2 flex gap-1"><button class="btn btn-green btn-sm" data-sug-ok="${s.id}">Great suggestion + reward</button><button class="btn btn-ghost btn-sm" data-sug-no="${s.id}">Close</button></div>` : ''}
      </div>`).join('') || '<p class="text-[12px] text-muted">No suggestions yet.</p>'}</div></div>`;
    panel.querySelectorAll('[data-sug-ok]').forEach((b) => (b.onclick = () => act(b.dataset.sugOk, 'useful')));
    panel.querySelectorAll('[data-sug-no]').forEach((b) => (b.onclick = () => act(b.dataset.sugNo, 'reject')));
    async function act(id, action) {
      try { const r = await api('/api/admin/suggestions/review', { method: 'POST', body: JSON.stringify({ id: +id, action }) }); toast(r.message); EXTRA_ADMIN_TABS.suggestions(panel); }
      catch (err) { toast(err.message, 'err'); }
    }
  },

  programs: async (panel) => {
    const d = await api('/api/admin/programs');
    panel.innerHTML = `<div class="card p-4"><div class="flex items-center justify-between"><h2 class="display text-[13.5px] font-bold">Affiliate programs</h2><button class="btn btn-dark btn-sm" data-new-prog>New program</button></div>
      <div class="space-y-2 mt-3">${d.programs.map((p) => `<div class="rounded-lg border border-line p-3">
        <div class="flex items-center justify-between gap-2"><b class="text-[12.5px]">${esc(p.name)}</b><span class="badge-on">${fmtUSD(p.reward)}</span></div>
        <p class="text-[10.5px] text-muted">${esc(p.description)}</p>
        <div class="mt-2 flex gap-1"><button class="btn btn-ghost btn-sm" data-edit-prog="${p.id}">Edit</button><button class="btn btn-ghost btn-sm" data-del-prog="${p.id}">Delete</button></div>
      </div>`).join('')}</div>
      <h3 class="display mt-4 text-[12.5px] font-bold">Submissions</h3>
      <div class="space-y-2 mt-2">${d.enrollments.map((e) => `<div class="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-line p-2.5 text-[11.5px]">
        <div><b>${esc(e.full_name)}</b> · ${esc(e.name)} ${tiny('· ' + e.email)}${e.proof ? `<div class="text-[10px] text-muted">${esc(e.proof)}</div>` : ''}</div>
        <div class="flex items-center gap-2">${badge(e.status)}${e.status !== 'rewarded' ? `<button class="btn btn-green btn-sm" data-enr-ok="${e.id}">Pay reward</button>` : ''}</div>
      </div>`).join('') || '<p class="text-[12px] text-muted">No submissions.</p>'}</div>
      <div data-prog-form></div></div>`;

    const form = panel.querySelector('[data-prog-form]');
    const openForm = (p = {}) => {
      form.innerHTML = `<div class="mt-3 rounded-lg bg-page p-3">
        <input type="hidden" data-p-id value="${p.id || ''}" />
        <div class="grid gap-2 sm:grid-cols-2"><input class="field" data-p-name placeholder="Name" value="${esc(p.name || '')}" /><input class="field" data-p-reward type="number" placeholder="Reward USD" value="${p.reward || ''}" /></div>
        <textarea class="field mt-2" data-p-desc placeholder="Description">${esc(p.description || '')}</textarea>
        <textarea class="field mt-2" data-p-tasks placeholder="Tasks">${esc(p.tasks || '')}</textarea>
        <button class="btn btn-dark btn-sm mt-2" data-save-prog>Save program</button></div>`;
      form.querySelector('[data-save-prog]').onclick = async () => {
        try {
          await api('/api/admin/programs', { method: 'POST', body: JSON.stringify({
            id: +form.querySelector('[data-p-id]').value || null,
            name: form.querySelector('[data-p-name]').value,
            reward: form.querySelector('[data-p-reward]').value,
            description: form.querySelector('[data-p-desc]').value,
            tasks: form.querySelector('[data-p-tasks]').value,
          }) });
          toast('Saved.'); EXTRA_ADMIN_TABS.programs(panel);
        } catch (err) { toast(err.message, 'err'); }
      };
    };
    panel.querySelector('[data-new-prog]').onclick = () => openForm();
    panel.querySelectorAll('[data-edit-prog]').forEach((b) => (b.onclick = () => openForm(d.programs.find((p) => p.id === +b.dataset.editProg))));
    panel.querySelectorAll('[data-del-prog]').forEach((b) => (b.onclick = async () => {
      try { await api('/api/admin/programs/delete', { method: 'POST', body: JSON.stringify({ id: +b.dataset.delProg }) }); EXTRA_ADMIN_TABS.programs(panel); }
      catch (err) { toast(err.message, 'err'); }
    }));
    panel.querySelectorAll('[data-enr-ok]').forEach((b) => (b.onclick = async () => {
      try { const r = await api('/api/admin/programs/review', { method: 'POST', body: JSON.stringify({ id: +b.dataset.enrOk, action: 'reward' }) }); toast(r.message); EXTRA_ADMIN_TABS.programs(panel); }
      catch (err) { toast(err.message, 'err'); }
    }));
  },

  plans: async (panel) => {
    const { plans } = await api('/api/admin/plans');
    panel.innerHTML = `<div class="card p-4"><div class="flex items-center justify-between"><h2 class="display text-[13.5px] font-bold">Investment plans</h2><button class="btn btn-dark btn-sm" data-new-plan>New plan</button></div>
      <div class="table-wrap mt-3"><table class="data"><thead><tr><th>Plan</th><th>Rate / day</th><th>Days</th><th>Min</th><th>Max</th><th>Active</th><th></th></tr></thead><tbody>
      ${plans.map((p) => `<tr><td><b>${esc(p.name)}</b><div class="text-[10px] text-muted">${esc(p.slug)} · ${esc(p.risk)}</div></td><td>${p.daily_rate}%</td><td>${p.duration_days}</td><td>${fmtUSD(p.min_deposit)}</td><td>${p.max_deposit ? fmtUSD(p.max_deposit) : '—'}</td><td>${p.active ? 'yes' : 'no'}</td><td><button class="btn btn-ghost btn-sm" data-edit-plan="${p.id}">Edit</button></td></tr>`).join('')}
      </tbody></table></div><div data-plan-form></div></div>`;
    const form = panel.querySelector('[data-plan-form]');
    const open = (p = {}) => {
      form.innerHTML = `<div class="mt-3 rounded-lg bg-page p-3">
        <input type="hidden" data-pl-id value="${p.id || ''}" />
        <div class="grid gap-2 sm:grid-cols-2">
          <div><label class="field-label">Name</label><input class="field" data-pl-name value="${esc(p.name || '')}" /></div>
          <div><label class="field-label">Risk</label><input class="field" data-pl-risk value="${esc(p.risk || 'Medium')}" /></div>
          <div><label class="field-label">Daily rate %</label><input class="field" type="number" step="0.01" data-pl-rate value="${p.daily_rate || ''}" /></div>
          <div><label class="field-label">Duration (days)</label><input class="field" type="number" data-pl-days value="${p.duration_days || ''}" /></div>
          <div><label class="field-label">Minimum deposit</label><input class="field" type="number" data-pl-min value="${p.min_deposit || ''}" /></div>
          <div><label class="field-label">Maximum deposit (blank = none)</label><input class="field" type="number" data-pl-max value="${p.max_deposit || ''}" /></div>
        </div>
        <button class="btn btn-dark btn-sm mt-2" data-save-plan>Save plan</button></div>`;
      form.querySelector('[data-save-plan]').onclick = async () => {
        try {
          const r = await api('/api/admin/plans', { method: 'POST', body: JSON.stringify({
            id: +form.querySelector('[data-pl-id]').value || null,
            name: form.querySelector('[data-pl-name]').value,
            risk: form.querySelector('[data-pl-risk]').value,
            daily_rate: form.querySelector('[data-pl-rate]').value,
            duration_days: form.querySelector('[data-pl-days]').value,
            min_deposit: form.querySelector('[data-pl-min]').value,
            max_deposit: form.querySelector('[data-pl-max]').value,
          }) });
          toast(r.message || 'Saved.'); EXTRA_ADMIN_TABS.plans(panel);
        } catch (err) { toast(err.message, 'err'); }
      };
    };
    panel.querySelector('[data-new-plan]').onclick = () => open();
    panel.querySelectorAll('[data-edit-plan]').forEach((b) => (b.onclick = () => open(plans.find((p) => p.id === +b.dataset.editPlan))));
  },

  stocks: async (panel) => {
    const d = await api('/api/admin/stocks');
    const rows = d.stocks || [];
    const t = d.totals || {};
    const sources = d.sources || [
      { id: 'finnhub', label: 'Finnhub' }, { id: 'binance', label: 'Binance' },
      { id: 'bybit', label: 'Bybit' }, { id: 'manual', label: 'Manual' },
    ];
    panel.innerHTML = `<div class="card p-4">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div><h2 class="display text-[13.5px] font-bold">Stock plans &amp; live prices</h2>
          <p class="text-[11px] text-muted">Equities are quoted from Finnhub; crypto and exchange rows from Binance and Bybit spot markets. The payout formula uses the live price against each holder's entry price.</p></div>
        <div class="flex flex-wrap gap-1.5">
          <button class="btn btn-ghost btn-sm" data-refresh-prices>Refresh live prices</button>
          <button class="btn btn-dark btn-sm" data-new-stock>New stock</button>
        </div>
      </div>
      <div class="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
        <div class="rounded-lg bg-page px-3 py-2"><div class="label-xs">Stocks</div><div class="display text-[15px] font-bold">${rows.length}</div></div>
        <div class="rounded-lg bg-page px-3 py-2"><div class="label-xs">Live holdings</div><div class="display text-[15px] font-bold">${fmtNum(t.active_count || 0, 0)}</div></div>
        <div class="rounded-lg bg-page px-3 py-2"><div class="label-xs">Stock capital</div><div class="display text-[15px] font-bold">${fmtUSD(t.active_amount || 0)}</div></div>
        <div class="rounded-lg bg-page px-3 py-2"><div class="label-xs">Open plans</div><div class="display text-[15px] font-bold">${rows.filter((x) => x.active).length}</div></div>
      </div>
      <div class="table-wrap mt-3"><table class="data"><thead><tr><th>Stock</th><th>Live price</th><th>Feed</th><th>Min / Max</th><th>Duration</th><th>Fee / Plan %</th><th>Holdings</th><th>Active</th><th></th></tr></thead><tbody>
      ${rows.map((s) => `<tr>
        <td><div class="flex items-center gap-2">${s.logo ? `<img src="${esc(s.logo)}" alt="" style="width:28px;height:28px;border-radius:8px;object-fit:cover;background:#f2f4f8" />` : ''}<div><b>${esc(s.name)}</b><div class="text-[10px] text-muted">${esc(s.symbol)}</div></div></div></td>
        <td class="numeric">${fmtUSD(s.price)}${Number(s.price_change) ? `<div class="text-[10px] ${Number(s.price_change) >= 0 ? 'text-green' : 'text-red-600'}">${Number(s.price_change) >= 0 ? '+' : ''}${Number(s.price_change).toFixed(2)}%</div>` : ''}</td>
        <td><div class="text-[11px] font-semibold">${esc(s.source_label || s.price_source || 'Manual')}</div><div class="text-[10px] text-muted">${s.price_symbol ? esc(s.price_symbol) : '—'}</div><div class="text-[9px] text-muted">${s.price_updated_at ? dateShort(s.price_updated_at) : 'never'}</div></td>
        <td class="numeric">${fmtUSD(s.min_amount)}${s.max_amount ? ' / ' + fmtUSD(s.max_amount) : ' / —'}</td>
        <td>${s.duration_days}d</td>
        <td class="numeric">${Number(s.fee_percent) || 0}% / ${Number(s.plan_percentage) || 100}%</td>
        <td>${s.active_holdings}/${s.holdings}</td>
        <td>${s.active ? '<span class="badge-live">on</span>' : '<span class="badge-warn">off</span>'}</td>
        <td class="whitespace-nowrap"><button class="btn btn-ghost btn-sm" data-edit-stock="${s.id}">Edit</button> <button class="btn btn-ghost btn-sm" data-del-stock="${s.id}">Delete</button></td>
      </tr>`).join('') || '<tr><td colspan="9" class="text-[12px] text-muted">No stocks yet.</td></tr>'}
      </tbody></table></div>
      <div data-stock-form></div>
    </div>`;

    const form = panel.querySelector('[data-stock-form]');
    const openForm = (s = {}) => {
      form.innerHTML = `<div class="mt-3 rounded-lg bg-page p-3">
        <div class="flex items-center justify-between"><b class="text-[12.5px]">${s.id ? 'Edit' : 'New'} stock plan</b><button class="btn btn-ghost btn-sm" data-close-stock>Close</button></div>
        <input type="hidden" data-s-id value="${s.id || ''}" />
        <div class="mt-2 grid gap-2 sm:grid-cols-2">
          <div><label class="field-label">Ticker symbol</label><input class="field" data-s-symbol value="${esc(s.symbol || '')}" placeholder="AAPL" maxlength="12" /></div>
          <div><label class="field-label">Stock name</label><input class="field" data-s-name value="${esc(s.name || '')}" placeholder="Apple Inc." maxlength="120" /></div>
          <div><label class="field-label">Share price (USD)</label><input class="field numeric" type="number" step="0.01" data-s-price value="${s.price ?? ''}" /></div>
          <div><label class="field-label">Duration (days)</label><input class="field" type="number" min="1" data-s-days value="${s.duration_days ?? 30}" /></div>
          <div><label class="field-label">Minimum amount (USD)</label><input class="field numeric" type="number" data-s-min value="${s.min_amount ?? 100}" /></div>
          <div><label class="field-label">Maximum amount (blank = none)</label><input class="field numeric" type="number" data-s-max value="${s.max_amount ?? ''}" /></div>
          <div><label class="field-label">Price feed</label><select class="field" data-s-source>
            ${sources.map((x) => `<option value="${x.id}" ${String(s.price_source || 'manual') === x.id ? 'selected' : ''}>${esc(x.label)}</option>`).join('')}
          </select></div>
          <div><label class="field-label">Feed symbol (AAPL, BTCUSDT…)</label><input class="field" data-s-feed value="${esc(s.price_symbol || '')}" placeholder="AAPL" maxlength="24" /></div>
          <div><label class="field-label">Assetpulse fee % (on the gain)</label><input class="field" type="number" step="0.1" data-s-fee value="${s.fee_percent ?? 10}" /></div>
          <div><label class="field-label">Stock plan % (share of net gain)</label><input class="field" type="number" step="0.1" data-s-plan value="${s.plan_percentage ?? 100}" /></div>
          <div><label class="field-label">Visible to investors</label><select class="field" data-s-active><option value="1" ${s.active === 0 ? '' : 'selected'}>Yes — shown on the stock plan</option><option value="0" ${s.active === 0 ? 'selected' : ''}>No — hidden</option></select></div>
        </div>
        <div class="mt-2 flex items-center gap-3">
          <img data-s-logo-prev src="${esc(s.logo || '')}" alt="" style="width:48px;height:48px;border-radius:12px;object-fit:cover;background:#fff;border:1px solid #e6e8ec" onerror="this.style.visibility='hidden'" />
          <label class="btn btn-ghost btn-sm cursor-pointer"><input type="file" accept="image/*" class="hidden" data-s-logo />Upload logo</label>
          <span class="text-[10px] text-muted">Square PNG/JPG works best. Left unchanged if you do not pick a file.</span>
        </div>
        <p class="mt-2 text-[10px] text-muted">Formula: shares = amount ÷ entry price · gross gain = shares × (live − entry) · fee = gain × fee % · your profit = (gain − fee) × plan % · payout = principal + profit.</p>
        <button class="btn btn-dark btn-sm mt-3" data-save-stock>Save stock plan</button>
      </div>`;
      let logo = s.logo || '';
      form.querySelector('[data-close-stock]').onclick = () => (form.innerHTML = '');
      form.querySelector('[data-s-logo]').onchange = async (e) => {
        const f = e.target.files?.[0];
        if (!f) return;
        try {
          logo = await readImage(f, 200, 0.9);
          const prev = form.querySelector('[data-s-logo-prev]');
          prev.src = logo;
          prev.style.visibility = 'visible';
        } catch (err) { toast('Could not read that image.', 'err'); }
      };
      form.querySelector('[data-s-save-stock]').onclick = async () => {
        const g = (sel) => form.querySelector(sel).value;
        try {
          const r = await api('/api/admin/stocks', { method: 'POST', body: JSON.stringify({
            id: +g('[data-s-id]') || null,
            symbol: g('[data-s-symbol]'), name: g('[data-s-name]'), price: g('[data-s-price]'),
            min_amount: g('[data-s-min]'), max_amount: g('[data-s-max]'), duration_days: g('[data-s-days]'),
            price_source: g('[data-s-source]'), price_symbol: g('[data-s-feed]'),
            fee_percent: g('[data-s-fee]'), plan_percentage: g('[data-s-plan]'),
            active: +g('[data-s-active]'), logo,
          }) });
          toast(r.message || 'Saved.');
          EXTRA_ADMIN_TABS.stocks(panel);
        } catch (err) { toast(err.message, 'err'); }
      };
    };
    panel.querySelector('[data-new-stock]').onclick = () => openForm();
    panel.querySelector('[data-refresh-prices]').onclick = async (e) => {
      const btn = e.currentTarget;
      btn.disabled = true; btn.textContent = 'Refreshing…';
      try {
        const r = await api('/api/admin/stocks/prices', { method: 'POST', body: '{}' });
        toast(r.message || 'Prices refreshed.');
        EXTRA_ADMIN_TABS.stocks(panel);
      } catch (err) { toast(err.message, 'err'); btn.disabled = false; btn.textContent = 'Refresh live prices'; }
    };
    panel.querySelectorAll('[data-edit-stock]').forEach((b) => (b.onclick = () => openForm(rows.find((x) => x.id === +b.dataset.editStock))));
    panel.querySelectorAll('[data-del-stock]').forEach((b) => (b.onclick = async () => {
      if (!confirm('Delete this stock plan? Stocks with live holdings are hidden instead of deleted.')) return;
      try { const r = await api('/api/admin/stocks/delete', { method: 'POST', body: JSON.stringify({ id: +b.dataset.delStock }) }); toast(r.message || 'Deleted.'); EXTRA_ADMIN_TABS.stocks(panel); }
      catch (err) { toast(err.message, 'err'); }
    }));
  },

  wheel: async (panel) => {
    const d = await api('/api/admin/wheel');
    panel.innerHTML = `<div class="card p-4">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div><h2 class="display text-[13.5px] font-bold">Jackpot lucky wheel</h2><p class="text-[11px] text-muted">Only Premium, Supreme and Unlimited tiers can spin. Leave the amount empty for a “no prize” slot.</p></div>
        <button class="btn btn-ghost btn-sm" data-toggle-wheel>${d.enabled ? 'Pause wheel' : 'Activate wheel'}</button>
      </div>
      <div class="mt-3 space-y-2">
        ${d.slots.map((sl, i) => `<div class="flex flex-wrap items-center gap-2 rounded-lg border border-line p-2.5">
          <span class="grid h-7 w-7 place-items-center rounded-full text-[11px] font-bold text-white" style="background:${sl.color || WHEEL_COLORS[i % WHEEL_COLORS.length]}">${i + 1}</span>
          <input class="field max-w-[130px] text-[11.5px]" data-slot-label="${sl.id}" value="${esc(sl.label)}" placeholder="Label" />
          <input class="field max-w-[110px] text-[11.5px]" data-slot-amount="${sl.id}" type="number" step="0.01" value="${sl.amount ?? ''}" placeholder="No prize" />
          <input class="field max-w-[90px] text-[11.5px]" data-slot-weight="${sl.id}" type="number" step="0.1" value="${sl.weight}" placeholder="Weight" />
          <label class="flex items-center gap-1 text-[10.5px] text-muted"><input type="checkbox" data-slot-active="${sl.id}" ${sl.active ? 'checked' : ''} /> active</label>
          <button class="btn btn-ghost btn-sm" data-slot-save="${sl.id}">Save</button>
          <button class="btn btn-ghost btn-sm" data-slot-del="${sl.id}">Delete</button>
        </div>`).join('') || '<p class="text-[12px] text-muted">No slots yet.</p>'}
      </div>
      <div class="mt-3 grid gap-2 rounded-lg bg-page p-3 sm:grid-cols-4">
        <input class="field text-[11.5px]" data-new-label placeholder="New slot label" />
        <input class="field text-[11.5px]" data-new-amount type="number" step="0.01" placeholder="Prize $ (blank = no prize)" />
        <input class="field text-[11.5px]" data-new-weight type="number" step="0.1" value="1" placeholder="Weight" />
        <button class="btn btn-dark btn-sm" data-add-slot>Add slot</button>
      </div>
      <h3 class="display mt-4 text-[12.5px] font-bold">Recent spins</h3>
      <div class="table-wrap mt-2"><table class="data"><thead><tr><th>User</th><th>Prize</th><th>Duration</th><th>Status</th><th>When</th></tr></thead><tbody>
        ${(d.spins || []).map((sp) => `<tr><td>${esc(sp.full_name || sp.username)}<div class="text-[10px] text-muted">${esc(sp.email)}</div></td>
        <td class="numeric">${sp.amount ? fmtUSD(sp.amount) : 'No prize'}</td><td>${sp.duration}s</td><td>${badge(sp.status)}</td><td>${dateShort(sp.created_at)}</td></tr>`).join('') || '<tr><td colspan="5" class="py-3 text-center text-[12px] text-muted">No spins yet.</td></tr>'}
      </tbody></table></div>
    </div>`;
    panel.querySelector('[data-toggle-wheel]').onclick = async () => {
      try { await api('/api/admin/wheel', { method: 'POST', body: JSON.stringify({ enabled: !d.enabled }) }); EXTRA_ADMIN_TABS.wheel(panel); }
      catch (err) { toast(err.message, 'err'); }
    };
    panel.querySelectorAll('[data-slot-save]').forEach((b) => (b.onclick = async () => {
      const id = b.dataset.slotSave;
      try {
        await api('/api/admin/wheel', { method: 'POST', body: JSON.stringify({
          id: +id,
          label: panel.querySelector(`[data-slot-label="${id}"]`).value,
          amount: panel.querySelector(`[data-slot-amount="${id}"]`).value,
          weight: panel.querySelector(`[data-slot-weight="${id}"]`).value,
          active: panel.querySelector(`[data-slot-active="${id}"]`).checked,
        }) });
        toast('Slot saved.'); EXTRA_ADMIN_TABS.wheel(panel);
      } catch (err) { toast(err.message, 'err'); }
    }));
    panel.querySelectorAll('[data-slot-del]').forEach((b) => (b.onclick = async () => {
      if (!confirm('Remove this slot from the wheel?')) return;
      try { await api('/api/admin/wheel/delete', { method: 'POST', body: JSON.stringify({ id: +b.dataset.slotDel }) }); EXTRA_ADMIN_TABS.wheel(panel); }
      catch (err) { toast(err.message, 'err'); }
    }));
    panel.querySelector('[data-add-slot]').onclick = async () => {
      try {
        await api('/api/admin/wheel', { method: 'POST', body: JSON.stringify({
          label: panel.querySelector('[data-new-label]').value,
          amount: panel.querySelector('[data-new-amount]').value,
          weight: panel.querySelector('[data-new-weight]').value || 1,
        }) });
        toast('Slot added.'); EXTRA_ADMIN_TABS.wheel(panel);
      } catch (err) { toast(err.message, 'err'); }
    };
  },

  notices: async (panel) => {
    const [opts, users] = await Promise.all([api('/api/admin/notices/options'), api('/api/admin/users')]);
    panel.innerHTML = `<div class="card p-4">
      <h2 class="display text-[13.5px] font-bold">Email &amp; notice centre</h2>
      <p class="mt-1 text-[11px] text-muted">Sends an in-app notification and the matching Brevo email.</p>
      <div class="mt-3 grid gap-2 sm:grid-cols-2">
        <div><label class="field-label">Template</label><select class="field" data-notice-template>${opts.templates.map((t) => `<option value="${t.id}">${esc(t.title)}</option>`).join('')}</select></div>
        <div><label class="field-label">Audience</label><select class="field" data-notice-audience><option value="one">One user</option><option value="all">All active users</option><option value="dormant">Dormant users (30+ days)</option></select></div>
        <div data-user-pick><label class="field-label">User</label><select class="field" data-notice-user>${(users.users || []).map((u) => `<option value="${u.id}">${esc(u.full_name)} · ${esc(u.email)}</option>`).join('')}</select></div>
        <div><label class="field-label">Note / details (optional)</label><input class="field" data-notice-note placeholder="e.g. maintenance 02:00–03:00 UTC" /></div>
      </div>
      <button class="btn btn-dark mt-3" data-send-notice>Send notice</button>
      <p class="mt-2 text-[10px] text-muted">Broadcasts are limited to 500 recipients per send and take a few seconds.</p>
    </div>`;
    const aud = panel.querySelector('[data-notice-audience]');
    aud.onchange = () => { panel.querySelector('[data-user-pick]').style.display = aud.value === 'one' ? '' : 'none'; };
    panel.querySelector('[data-send-notice]').onclick = async (e) => {
      e.currentTarget.disabled = true;
      try {
        const r = await api('/api/admin/notices', { method: 'POST', body: JSON.stringify({
          template: panel.querySelector('[data-notice-template]').value,
          audience: aud.value,
          userId: +panel.querySelector('[data-notice-user]')?.value || undefined,
          note: panel.querySelector('[data-notice-note]').value,
        }) });
        toast(r.message || 'Notice sent.');
      } catch (err) { toast(err.message, 'err'); } finally { e.currentTarget.disabled = false; }
    };
  },

  site: async (panel) => {
    const d = await api('/api/admin/site-version').catch(() => ({}));
    const fetchVersion = () => fetch('/version.json?t=' + Date.now(), {
      cache: 'no-store',
      headers: { 'cache-control': 'no-cache', pragma: 'no-cache' },
    }).then((r) => (r.ok ? r.json() : null)).catch(() => null);

    const vj = await fetchVersion();
    let last = { v: vj || {}, d: d || {}, checkedAt: Date.now(), ok: !!vj };

    const repoHref = (v) => String(v.repo_url || '').replace(/\.git$/, '');
    const commitHref = (v) => (v.git_commit ? `${repoHref(v)}/commit/${v.git_commit}` : '');
    const whenText = (v, d) => {
      const w = v.published_at || d.publishedAt;
      return w ? dateShort(w) : '—';
    };

    panel.innerHTML = `<div class="card p-4" data-site-card>
      <div class="flex flex-wrap items-start justify-between gap-2">
        <div class="min-w-0 flex-1">
          <h2 class="display text-[13.5px] font-bold">Site version &amp; release</h2>
          <p class="mt-1 text-[11px] text-muted">This panel updates automatically from <code>/version.json</code>, which every published build rewrites with its commit and deployment details.</p>
        </div>
        <span class="hidden shrink-0 rounded-full border border-line px-2 py-0.5 text-[9.5px] font-semibold text-green" data-site-live>● Live</span>
      </div>
      <div class="mt-3 grid gap-2 sm:grid-cols-2">
        <div class="rounded-lg bg-page p-3"><div class="label-xs">Latest published version</div><div class="display text-[16px] font-bold" data-f="version">—</div></div>
        <div class="rounded-lg bg-page p-3"><div class="label-xs">Published on</div><div class="text-[12px] font-semibold" data-f="published">—</div></div>
        <div class="rounded-lg bg-page p-3"><div class="label-xs">GitHub repository</div><div class="text-[11.5px] font-semibold break-all" data-f="repo">—</div></div>
        <div class="rounded-lg bg-page p-3"><div class="label-xs">Commit pushed</div><div class="text-[11.5px] font-semibold break-all" data-f="commit">—</div></div>
        <div class="rounded-lg bg-page p-3"><div class="label-xs">Cloudflare account ID</div><div class="text-[11.5px] font-semibold break-all" data-f="account">—</div></div>
        <div class="rounded-lg bg-page p-3"><div class="label-xs">Cloudflare Pages project</div><div class="text-[11.5px] font-semibold" data-f="project">—</div></div>
      </div>
      <div class="mt-3 flex flex-wrap gap-2">
        <a class="btn btn-dark btn-sm" data-site-download href="${esc((d && d.manifest && d.manifest.download) || '/download/assetpulse-site-latest.zip')}" download>Download site version</a>
        <button class="btn btn-ghost btn-sm" type="button" data-site-refresh>Refresh</button>
      </div>
      <p class="mt-2 text-[10px] text-muted">Archive contains the published site — pages, scripts, styles and data (large video media excluded). Build files: <span data-f="buildfiles">—</span>.</p>
      <p class="mt-1 text-[10px] text-muted" data-site-checked>Checking for updates…</p>
    </div>`;

    const card = panel.querySelector('[data-site-card]');
    const field = (name) => card.querySelector(`[data-f="${name}"]`);
    const checkedEl = card.querySelector('[data-site-checked]');
    const livePill = card.querySelector('[data-site-live]');

    /* Paint only when something actually changed, so polling never disturbs a
       button the operator is pressing or text they are selecting. */
    const paint = (v, dd, ok) => {
      const set = (name, html) => {
        const el = field(name);
        if (!el) return;
        if (el.dataset.html !== html) { el.innerHTML = html; el.dataset.html = html; }
      };
      const setText = (name, text) => {
        const el = field(name);
        if (!el) return;
        if (el.textContent !== text) el.textContent = text;
      };
      setText('version', v.version || dd.version || '—');
      setText('published', whenText(v, dd));
      set('repo', v.repo_url
        ? `<a class="text-blue" target="_blank" rel="noopener" href="${esc(v.repo_url)}">${esc(v.repo_url)}</a>`
        : '—');
      set('commit', v.git_commit
        ? `<a class="text-blue" target="_blank" rel="noopener" href="${esc(commitHref(v))}">${esc(String(v.git_commit).slice(0, 12))}</a>`
        : '—');
      setText('account', v.cloudflare_account_id || '—');
      setText('project', v.pages_project || 'assetpulse-app');
      setText('buildfiles', String((dd.manifest && dd.manifest.fileCount) || '—'));
      const dl = card.querySelector('[data-site-download]');
      if (dl) {
        const href = (dd.manifest && dd.manifest.download) || '/download/assetpulse-site-latest.zip';
        if (dl.getAttribute('href') !== href) dl.setAttribute('href', href);
      }
      const t = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
      if (checkedEl) {
        const msg = ok
          ? `Checked ${t} · auto-updates every 30s`
          : `Could not reach /version.json at ${t} — showing the last known version, retrying automatically.`;
        if (checkedEl.textContent !== msg) checkedEl.textContent = msg;
        checkedEl.className = ok ? 'mt-1 text-[10px] text-muted' : 'mt-1 text-[10px] text-amber-600';
      }
      if (livePill) livePill.classList.toggle('hidden', !ok);
    };

    paint(last.v, last.d, last.ok);

    /* Silent refresh: fetch /version.json, repaint in place. Returns true when
       something changed. On failure the last good values stay on screen. */
    const refresh = async (fromUser) => {
      const fresh = await fetchVersion();
      if (!card.isConnected) return false;
      if (!fresh) {
        last.ok = false;
        last.checkedAt = Date.now();
        paint(last.v, last.d, false);
        if (fromUser) toast('Could not reach /version.json — showing the last known version.', 'err');
        return false;
      }
      const keyOf = (v) => JSON.stringify([v.version, v.published_at, v.git_commit, v.repo_url, v.cloudflare_account_id, v.pages_project]);
      const changed = keyOf(fresh) !== keyOf(last.v);
      last.v = fresh;
      last.ok = true;
      last.checkedAt = Date.now();
      paint(last.v, last.d, true);
      return changed;
    };

    const rb = card.querySelector('[data-site-refresh]');
    if (rb) rb.onclick = async () => {
      rb.disabled = true;
      const changed = await refresh(true);
      rb.disabled = false;
      if (changed) toast('Version details updated.');
    };

    /* Auto-update: poll every 30s, plus an immediate check when the tab comes
       back into view, regains focus, or the network returns. No page reload. */
    if (window.__apSiteVerCleanup) { try { window.__apSiteVerCleanup(); } catch (_) {} }
    const timer = setInterval(() => {
      if (!card.isConnected) { cleanup(); return; }
      if (document.hidden) return;
      refresh(false);
    }, 30000);
    const onWake = () => { if (card.isConnected && !document.hidden) refresh(false); };
    const onVisible = () => { if (!document.hidden && card.isConnected) refresh(false); };
    const onOnline = () => { if (card.isConnected) refresh(false); };
    window.addEventListener('focus', onWake);
    window.addEventListener('online', onOnline);
    document.addEventListener('visibilitychange', onVisible);
    function cleanup() {
      clearInterval(timer);
      window.removeEventListener('focus', onWake);
      window.removeEventListener('online', onOnline);
      document.removeEventListener('visibilitychange', onVisible);
      if (window.__apSiteVerCleanup === cleanup) window.__apSiteVerCleanup = null;
    }
    window.__apSiteVerCleanup = cleanup;
  },

  certificate: async (panel) => {
    const st = await api('/api/admin/settings');
    const cur = st.settings.find((x) => x.key === 'company_certificate')?.value || '';
    panel.innerHTML = `<div class="card p-4">
      <h2 class="display text-[13.5px] font-bold">Company certificate</h2>
      <p class="mt-1 text-[11px] text-muted">Upload the certificate image. Admins can then drop a “View company certificate” button into any support chat — the user can open it once, then it disappears.</p>
      <div class="mt-3 flex flex-wrap items-center gap-3">
        ${cur ? `<img src="${cur}" class="h-28 rounded-lg border border-line object-contain" alt="certificate" />` : `<img src="/assets/company-certificate.svg" class="h-28 rounded-lg border border-line object-contain" alt="default certificate" />`}
        <label class="btn btn-ghost btn-sm cursor-pointer">Upload certificate<input type="file" accept="image/*" class="hidden" data-cert-file /></label>
      </div>
      <p class="mt-3 text-[10.5px] text-muted">The default certificate ships with the app. Upload your official document to replace it.</p>
    </div>`;
    panel.querySelector('[data-cert-file]').onchange = async (e) => {
      const f = e.target.files?.[0];
      if (!f) return;
      try {
        const image = await readImage(f, 1400, 0.82);
        const r = await api('/api/admin/certificate', { method: 'POST', body: JSON.stringify({ image }) });
        toast(r.message || 'Saved.');
        EXTRA_ADMIN_TABS.certificate(panel);
      } catch (err) { toast(err.message, 'err'); }
    };
  },

  cases: async (panel) => {
    panel.innerHTML = `<div class="card p-4"><h2 class="display text-[13.5px] font-bold">Chat case tracker</h2>
      <p class="mt-1 text-[11px] text-muted">Paste a case ID to show the full resolved conversation to its owner.</p>
      <div class="mt-3 grid gap-2 sm:grid-cols-3">
        <input class="field" data-case-id placeholder="Case ID e.g. AP-XXXXXX" />
        <input class="field" data-case-name placeholder="Case name shown to the user" />
        <button class="btn btn-dark btn-sm" data-share-case>Show chat session to user</button>
      </div>
      <div class="mt-3"><input class="field" data-case-q placeholder="Search by case ID, email or username" /></div>
      <div data-case-list class="mt-3"></div></div>`;
    const list = panel.querySelector('[data-case-list]');
    const load = async (q = '') => {
      const { cases } = await api(`/api/admin/cases${q ? `?q=${encodeURIComponent(q)}` : ''}`);
      list.innerHTML = `<div class="table-wrap"><table class="data"><thead><tr><th>Case</th><th>User</th><th>Name</th><th>Status</th><th>Messages</th><th>Updated</th></tr></thead><tbody>
        ${cases.map((c) => `<tr><td><b>${esc(c.case_id)}</b></td><td>${esc(c.full_name)}<div class="text-[10px] text-muted">${esc(c.email)}</div></td><td>${esc(c.case_name)}</td><td>${badge(c.status)}</td><td>${c.messages}</td><td>${dateShort(c.updated_at)}</td></tr>`).join('')}
      </tbody></table></div>`;
    };
    load();
    panel.querySelector('[data-case-q]').oninput = (e) => { clearTimeout(window.__cq); window.__cq = setTimeout(() => load(e.target.value), 350); };
    panel.querySelector('[data-share-case]').onclick = async () => {
      try {
        const r = await api('/api/admin/cases/share', { method: 'POST', body: JSON.stringify({ caseId: panel.querySelector('[data-case-id]').value, caseName: panel.querySelector('[data-case-name]').value }) });
        toast(r.message); load();
      } catch (err) { toast(err.message, 'err'); }
    };
  },

  transactions: async (panel) => {
    const { transactions } = await api('/api/admin/transactions');
    panel.innerHTML = `<div class="card p-4"><h2 class="display text-[13.5px] font-bold">Transactions</h2>
      <div class="table-wrap mt-3"><table class="data"><thead><tr><th>User</th><th>Kind</th><th>Bucket</th><th>Amount</th><th>Asset</th><th>Note</th><th>When</th></tr></thead><tbody>
      ${transactions.map((t) => `<tr><td>${esc(t.full_name)}<div class="text-[10px] text-muted">${esc(t.email)}</div></td><td>${esc(t.kind)}</td><td>${esc(t.bucket || '—')}</td><td class="numeric">${t.amount < 0 ? '-' : '+'}${fmtUSD(Math.abs(t.amount))}</td><td>${esc(t.asset || '—')}</td><td class="max-w-[260px] truncate">${esc(t.note || '')}</td><td>${dateShort(t.created_at)}</td></tr>`).join('')}
      </tbody></table></div></div>`;
  },
};


/* =============================================================== WITHDRAW */

/* ============================================================== REFERRALS */

export async function referrals() {
  const [d, r] = await Promise.all([api('/api/me'), api('/api/referrals')]);
  if (!d.user) return gate();
  const activeCount = r.referrals.filter((x) => x.active).length;
  const firstDeposits = r.referrals.filter((x) => x.first_deposit_at).length;

  view(`<div class="mx-auto max-w-[820px] space-y-3">
    <div class="flex items-center gap-2"><a class="text-[12px] text-muted" href="/dashboard">← Dashboard</a><h1 class="display text-[18px] font-bold">Referrals</h1></div>

    <div class="grad-card grad-purple">
      <div class="cap">Referral bonus balance</div>
      <div class="amt numeric">${fmtUSD(d.balances.bonus)}</div>
      <div class="note">${r.pct}% of a referral's first approved deposit · ${r.referrals.length} referral(s) · ${firstDeposits} first deposit(s) · ${activeCount} active</div>
    </div>

    <div class="grid grid-cols-3 gap-2">
      <div class="card p-3"><div class="label-xs">Referrals</div><div class="display text-[20px] font-bold">${r.referrals.length}</div></div>
      <div class="card p-3"><div class="label-xs">First deposits</div><div class="display text-[20px] font-bold">${firstDeposits}</div></div>
      <div class="card p-3"><div class="label-xs">Bonus rate</div><div class="display text-[20px] font-bold text-blue">${r.pct}%</div></div>
    </div>

    <div class="card p-4">
      <div class="display text-[13px] font-semibold">Your referral link</div>
      <div class="mt-2 flex gap-2"><input class="field text-[11.5px]" readonly value="${esc(r.link)}" data-ref-input /><button class="btn btn-dark btn-sm" data-copy>Copy</button></div>
      <p class="mt-2 text-[10.5px] text-muted">Bonus formula: ${r.pct}% × your referral's first deposit. Example: ${r.pct}% × $200 = ${fmtUSD(200 * r.pct / 100)} credited once to your bonus balance.</p>
    </div>

    <div class="card p-4">
      <h2 class="display text-[13.5px] font-bold">Your network</h2>
      ${r.referrals.length ? r.referrals.map((x) => `
        <div class="border-b border-line py-3 last:border-0">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div><div class="text-[12.5px] font-semibold">${esc(x.full_name || x.username)} <span class="font-normal text-muted">· @${esc(x.username || '—')} · ${esc(x.country || '—')}</span></div>
              <div class="text-[10.5px] text-muted">joined ${dateShort(x.created_at)} · first deposit ${x.first_deposit_at ? dateShort(x.first_deposit_at) : 'pending'}</div></div>
            ${badge(x.active ? 'active' : 'frozen')}
          </div>
          <div class="mt-2 rounded-lg p-2.5 text-[11px] ${x.active ? 'bg-[#e7f8f0] text-[#0f9b6c]' : 'bg-[#fdeaea] text-red-600'}">
            ${x.active
              ? `Your referral ${esc(x.full_name || x.username)}'s investment account is lively.`
              : `Your referral ${esc(x.full_name || x.username)}'s investment account is not doing well.`}
          </div>
          <div class="mt-2">
            ${x.active
              ? `<button class="btn btn-green btn-sm inline-flex items-center gap-2" data-compliment="${x.id || ''}" data-user="${x.user_id || ''}" data-name="${esc(x.full_name || x.username)}"><img class="thumb-sticker" src="/assets/thumbsup.jpg" alt="thumbs up" />Send a thumbs up</button>`
              : `<button class="btn btn-ghost btn-sm" data-msg-ref="${x.user_id || ''}" data-name="${esc(x.full_name || x.username)}">Send a message</button>`}
          </div>
        </div>`).join('') : '<p class="py-3 text-[12px] text-muted">No referrals yet — share your link to start earning.</p>'}
    </div>

    <div class="card p-4">
      <h2 class="display text-[13.5px] font-bold">Commission history</h2>
      ${r.commissions.length ? r.commissions.map((c) => `<div class="flex items-center justify-between border-b border-line py-2 text-[12px] last:border-0">
        <span class="text-muted">${dateShort(c.created_at)}</span><span class="flex-1 px-2">${esc(c.note || 'Referral commission')}</span>
        <span class="numeric font-semibold text-green">+${fmtUSD(c.amount)}</span></div>`).join('') : '<p class="py-3 text-[12px] text-muted">No commissions credited yet.</p>'}
    </div>
  </div>`);

  $('[data-copy]').onclick = async () => {
    try { await navigator.clipboard.writeText($('[data-ref-input]').value); toast('Link copied.'); } catch { toast('Copy failed.', 'err'); }
  };
  $$('[data-compliment]').forEach((b) => (b.onclick = async () => {
    try {
      const r2 = await api('/api/referrals/message', { method: 'POST', body: JSON.stringify({ userId: +b.dataset.user, kind: 'compliment' }) });
      toast(r2.message || 'Sent.');
    } catch (err) { toast(err.message, 'err'); }
  }));
  $$('[data-msg-ref]').forEach((b) => (b.onclick = () => {
    const box = document.createElement('div');
    box.className = 'fixed inset-0 z-50 grid place-items-center bg-black/40 p-4';
    box.innerHTML = `<div class="w-full max-w-[420px] rounded-2xl bg-white p-4">
      <div class="display text-[14px] font-bold">Message ${esc(b.dataset.name)}</div>
      <p class="mt-1 text-[11px] text-muted">Encourage your referral to keep growing their account.</p>
      <textarea class="field mt-2" rows="4" data-rm-body placeholder="Hi! I noticed your account isn't very active…"></textarea>
      <div class="mt-3 flex gap-2"><button class="btn btn-dark btn-sm flex-1" data-rm-send>Send</button><button class="btn btn-ghost btn-sm" data-rm-close>Cancel</button></div>
    </div>`;
    document.body.appendChild(box);
    box.querySelector('[data-rm-close]').onclick = () => box.remove();
    box.querySelector('[data-rm-send]').onclick = async () => {
      try {
        const r2 = await api('/api/referrals/message', { method: 'POST', body: JSON.stringify({ userId: +b.dataset.msgRef, kind: 'message', body: box.querySelector('[data-rm-body]').value }) });
        toast(r2.message || 'Sent.'); box.remove();
      } catch (err) { toast(err.message, 'err'); }
    };
  }));
}

/* ============================================================ CALCULATOR */

export async function calculator() {
  const pm = await api('/api/pay-methods');
  const prices = pm.prices || { BTC: 0, ETH: 0, BNB: 0, USDT: 1 };
  view(`<div class="mx-auto max-w-[620px] space-y-3">
    <div class="flex items-center gap-2"><a class="text-[12px] text-muted" href="/dashboard">← Dashboard</a><h1 class="display text-[18px] font-bold">Exchange rate calculator</h1></div>
    <div class="card p-4">
      <div class="grid gap-3 sm:grid-cols-2">
        <div><label class="field-label">Amount</label><input class="field numeric" type="number" data-calc-amount value="1" step="0.0001" /></div>
        <div><label class="field-label">Asset</label><select class="field" data-calc-asset>${['BTC', 'ETH', 'BNB', 'USDT'].map((a) => `<option>${a}</option>`).join('')}</select></div>
      </div>
      <div class="mt-4 rounded-xl bg-page p-4 text-center"><div class="label-xs">Value in USD</div><div class="display numeric mt-1 text-[28px] font-bold" data-calc-out>${fmtUSD(prices.BTC || 0)}</div></div>
      <p class="mt-2 text-[10.5px] text-muted">Rates are the platform's configured reference prices, updated by the operator in the admin console.</p>
    </div>
  </div>`);
  const amount = $('[data-calc-amount]');
  const asset = $('[data-calc-asset]');
  const out = $('[data-calc-out]');
  const refresh = () => { out.textContent = fmtUSD((+amount.value || 0) * (prices[asset.value] || 0)); };
  amount.oninput = refresh; asset.onchange = refresh; refresh();
}




/* ================================================================ WITHDRAW */

export async function withdraw() {
  const [d, hist] = await Promise.all([api('/api/me'), api('/api/withdrawals')]);
  if (!d.user) return gate();
  const wab = d.balances.wab;
  const approvedId = +new URLSearchParams(location.search).get('approved') || null;
  const rows = hist.withdrawals || [];
  const vd = await api('/api/withdraw/verification').catch(() => ({}));
  const frozen = !!vd.frozen;
  const ver = vd.verification || null;

  const pendingCard = (x) => `<div class="rounded-xl border border-warn-line bg-warn-bg p-3">
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex items-center gap-2"><span class="pulse-dot" style="background:#f0b429"></span><b class="text-[12px] text-[#5b4a17]">${fmtUSD(x.amount)} USDT withdrawal request submitted</b></div>
      <span class="badge-warn">pending</span>
    </div>
    <p class="mt-1 text-[10.5px] text-[#6d5a1d]">Your request is being reviewed by our team. You will be notified as soon as it is approved.</p>
  </div>`;

  const approvedCard = (x) => `<div class="rounded-xl border border-[#c9ecd9] bg-[#e7f8f0] p-3" data-approved="${x.id}">
    <div class="flex flex-wrap items-center justify-between gap-2">
      <b class="text-[12px] text-[#0f9b6c]">Congratulations! Your ${fmtUSD(x.amount)} withdrawal is approved.</b>
      <span class="badge-live">approved</span>
    </div>
    <p class="mt-1 text-[10.5px] text-[#0f6b4f]">Assets have been sent to your exchange wallet address.</p>
    <div class="mt-2 flex flex-wrap gap-2"><button class="btn btn-ghost btn-sm" data-wd-details="${x.id}">View withdrawal details</button><a class="btn btn-ghost btn-sm" href="/portal?tx=AP-${String(x.ledger_id || 0).padStart(6, '0')}">Track in Asset Portal ↗</a><button class="btn btn-ghost btn-sm" data-support>Support</button></div>
    <div id="wd-det-${x.id}" hidden class="mt-2 rounded-lg bg-white/70 p-3 text-[11.5px]">
      <div class="flex justify-between py-0.5"><span class="text-muted">Amount</span><b>${fmtUSD(x.amount)} USDT</b></div>
      <div class="flex justify-between py-0.5"><span class="text-muted">Network</span><b>${esc(x.network || '—')}</b></div>
      <div class="flex justify-between gap-3 py-0.5"><span class="text-muted">Wallet address</span><b class="break-all text-right">${esc(x.address || '—')}</b></div>
      <div class="flex justify-between py-0.5"><span class="text-muted">Approved on</span><b>${dateShort(x.reviewed_at || x.created_at)}</b></div>
      <div class="flex justify-between py-0.5"><span class="text-muted">Status</span><b>Approved — assets sent</b></div>
    </div>
  </div>`;

const formCard = `    <div class="card p-4">
      <h2 class="display text-[13.5px] font-bold">New withdrawal</h2>
      <div class="mt-3 grid gap-3 sm:grid-cols-2">
        <div><label class="field-label" for="wd-amount">Amount (USD)</label><input class="field numeric" id="wd-amount" type="number" min="0" data-wd-amount placeholder="0.00" /></div>
        <div><label class="field-label" for="wd-address">Exchange wallet address (USDT)</label><input class="field" id="wd-address" data-wd-address placeholder="Your USDT wallet address" /></div>
        <div class="sm:col-span-2"><label class="field-label" for="wd-network">Select withdrawal network</label>
          <select class="field" id="wd-network" data-wd-network><option value="">Choose a network…</option><option value="TRON">TRON</option><option value="TON">TON</option></select>
        </div>
      </div>
      <button class="btn btn-dark mt-4 w-full" data-wd-submit data-submit>Submit withdrawal</button>
      <p class="mt-2 text-[10.5px] text-muted">You will only receive a notification after our team reviews and approves the request.</p>
    </div>
`;
    const verifyCard = (v) => {
      if (!v) return `<div class="card p-4"><h2 class="display text-[13.5px] font-bold">Withdrawal access frozen</h2>
        <p class="mt-1 text-[11.5px] leading-relaxed text-muted">Withdrawals on this account are frozen pending a limit verification. Open support chat to request the verification.</p>
        <a class="btn btn-dark mt-3 w-full" href="/chat" style="justify-content:center">Request verification</a></div>`;
      const st = String(v.status || 'pending');
      return `<div class="card p-4" style="border:1px solid #f0d9a8;background:#fffdf6">
        <div class="flex flex-wrap items-center justify-between gap-2"><h2 class="display text-[13.5px] font-bold">Withdrawal access frozen</h2>${badge(st)}</div>
        <p class="mt-1 text-[11.5px] leading-relaxed text-[#6d5a1d]">Your ${fmtUSD(v.amount)} request is above your account's ${fmtUSD(v.limit_once, 0)} single-withdrawal limit. To lift the freeze, pay the verification fee below, upload the payment slip, and the team will unfreeze your withdrawals.</p>
        <div class="mt-3 rounded-lg bg-white p-3 text-[11.5px]" style="border:1px solid #eee3c8">
          <div class="flex justify-between py-0.5"><span class="text-muted">Verification fee</span><b>${fmtUSD(v.fee)} USDT</b></div>
          <div class="flex justify-between py-0.5"><span class="text-muted">Network</span><b>USDT · TRON (TRC20)</b></div>
          <div class="mt-1"><div class="text-muted">Payment address</div>
            <div class="mt-1 flex items-start gap-2"><code class="break-all text-[11px]" data-vf-addr>${esc(v.pay_address || 'Address will appear here — contact support')}</code>
            <button class="btn btn-ghost btn-sm" type="button" data-vf-copy>Copy</button></div>
          </div>
        </div>
        <div class="mt-2 rounded-lg bg-page p-2.5 text-[10.5px] leading-relaxed text-muted">
          Send exactly <b>${fmtUSD(v.fee)} USDT</b> on TRC20 to the address above. Then upload a picture of the transaction receipt. The fee is a one-time verification charge, not a withdrawal.
        </div>
        <input type="file" accept="image/*" class="hidden" data-vf-file />
        <div class="mt-3 flex flex-wrap gap-2">
          <button class="btn btn-dark btn-sm" type="button" data-vf-upload>Upload payment slip</button>
          <a class="btn btn-ghost btn-sm" href="/chat">Request verification in chat</a>
        </div>
        <div class="mt-2 text-[10.5px]" data-vf-note>${st === 'paid' ? 'Slip received — waiting for the team to confirm your payment.' : ''}</div>
      </div>`;
    };

  view(`<div class="mx-auto max-w-[680px] space-y-3">
    <div class="flex items-center gap-2"><a class="text-[12px] text-muted" href="/dashboard">← Dashboard</a><h1 class="display text-[18px] font-bold">Withdraw</h1></div>
    <div class="grad-card grad-purple">
      <div class="cap">WAB — withdrawal account balance</div>
      <div class="amt numeric">${fmtUSD(wab)}</div>
      <div class="note">Withdrawals are paid only from WAB. Transfer from Capital to WAB first if needed.</div>
    </div>
${frozen ? verifyCard(ver) : formCard}    <div class="card p-4"><h2 class="display text-[13px] font-bold">Withdrawal history</h2>
      ${rows.length ? rows.slice(0, 20).map((x) => x.status === 'pending' || x.status === 'processing' ? pendingCard(x) : x.status === 'approved' || x.status === 'sent' ? approvedCard(x) : `<div class="rounded-xl border border-warn-line bg-warn-bg p-3">
        <div class="flex items-center justify-between gap-2"><b class="text-[12px] text-[#5b4a17]">${fmtUSD(x.amount)} USDT · declined</b>${badge('declined')}</div>
        <p class="mt-1 text-[11px] text-[#6d5a1d]">Sorry, your withdrawal was declined. ${esc(x.review_note || '')} <b>Try again!</b> Or need help/assistance?</p>
        <div class="mt-2 flex gap-2"><button class="btn btn-blue btn-sm" data-wd-retry>Try again</button><a class="btn btn-ghost btn-sm" href="/portal?tx=AP-${String(x.ledger_id || 0).padStart(6, '0')}">Track ↗</a><button class="btn btn-ghost btn-sm" data-support>Support</button></div>
      </div>`).join('') : '<p class="py-2 text-[11.5px] text-muted">No withdrawals yet.</p>'}
    </div>
  </div>`);

  const wdSubmit = $('[data-wd-submit]');
  if (wdSubmit) wdSubmit.onclick = async (e) => {
    e.currentTarget.disabled = true;
    try {
      const r = await api('/api/withdraw', { method: 'POST', body: JSON.stringify({ amount: $('[data-wd-amount]').value, address: $('[data-wd-address]').value, network: $('[data-wd-network]').value }) });
      toast(r.message || (r.frozen ? 'Withdrawal access is frozen pending verification.' : 'Withdrawal request submitted.'));
      if (r.frozen) { withdraw(); return; }
    } catch (err) { toast(err.message, 'err'); e.currentTarget.disabled = false; }
  };
  const vfCopy = $('[data-vf-copy]');
  if (vfCopy) vfCopy.onclick = async () => {
    const addr = ($('[data-vf-addr]') || {}).textContent || '';
    try { await navigator.clipboard.writeText(addr.trim()); toast('Address copied.'); } catch (_) { toast('Copy the address manually.', 'err'); }
  };
  const vfFile = $('[data-vf-file]');
  const vfUpload = $('[data-vf-upload]');
  if (vfUpload && vfFile) vfUpload.onclick = () => vfFile.click();
  if (vfFile) vfFile.onchange = async () => {
    const f = vfFile.files && vfFile.files[0];
    if (!f || !ver) return;
    const note = $('[data-vf-note]');
    try {
      if (note) note.textContent = 'Preparing the picture…';
      const dataUrl = await new Promise((resolve, reject) => {
        const rd = new FileReader();
        rd.onload = () => {
          const img = new Image();
          img.onload = () => {
            const scale = Math.min(1, 900 / (img.width || 900));
            const c = document.createElement('canvas');
            c.width = Math.round(img.width * scale); c.height = Math.round(img.height * scale);
            c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
            resolve(c.toDataURL('image/jpeg', 0.72));
          };
          img.onerror = reject; img.src = rd.result;
        };
        rd.onerror = reject; rd.readAsDataURL(f);
      });
      const r = await api('/api/withdraw/verification/slip', { method: 'POST', body: JSON.stringify({ id: ver.id, slip: dataUrl }) });
      toast(r.message || 'Payment slip uploaded.');
      withdraw();
    } catch (e) { if (note) note.textContent = e.message || 'Could not upload the slip.'; }
  };
  $$('[data-wd-retry]').forEach((b) => (b.onclick = () => window.scrollTo({ top: 0, behavior: 'smooth' })));
  $$('[data-support]').forEach((b) => (b.onclick = () => {
    if (typeof window.openSupportChat === 'function' && window.openSupportChat()) return;
    location.href = '/chat';
  }));
  $$('[data-wd-details]').forEach((b) => (b.onclick = () => { const el = document.getElementById(`wd-det-${b.dataset.wdDetails}`); if (el) el.hidden = !el.hidden; }));
  if (approvedId) {
    const el = document.getElementById(`wd-det-${approvedId}`);
    if (el) el.hidden = false;
  }
}

/* ================================================================ PROGRAMS */

export async function programs() {
  const d = await api('/api/programs');
  if (!d.ok) return gate();
  const joined = new Map((d.enrollments || []).map((e) => [e.program_id, e]));
  view(`<div class="mx-auto max-w-[860px] space-y-3">
    <div class="flex items-center gap-2"><a class="text-[12px] text-muted" href="/dashboard">← Dashboard</a><h1 class="display text-[18px] font-bold">Affiliate programs</h1></div>

    <div class="grad-card grad-purple">
      <div class="cap">Affiliate program earnings (bonus)</div>
      <div class="amt numeric">${fmtUSD(d.bonus)}</div>
      <div class="note">Complete the tasks in any program group and the reward is paid into your Bonus balance.</div>
    </div>

    <div class="card p-4">
      <h2 class="display text-[13.5px] font-bold">How the affiliate program works</h2>
      <div class="mt-3 grid gap-2 sm:grid-cols-3 text-[11px]">
        <div class="rounded-lg bg-page p-3"><b>1. Join a group</b><p class="mt-1 text-muted">Pick the program that matches how you can promote Assetpulse.</p></div>
        <div class="rounded-lg bg-page p-3"><b>2. Complete the task</b><p class="mt-1 text-muted">Follow the task list, then submit your proof link or notes.</p></div>
        <div class="rounded-lg bg-page p-3"><b>3. Get paid in bonus</b><p class="mt-1 text-muted">Our team reviews the proof and credits the reward to your Bonus balance.</p></div>
      </div>
      <p class="mt-3 text-[10.5px] text-muted">Referral commissions are separate: you also earn ${'8.5%'} of every referral's first approved deposit. <a class="text-blue underline" href="/referrals">Open referrals</a></p>
    </div>

    <div class="grid gap-3 sm:grid-cols-2">
      ${(d.programs || []).map((p) => {
        const mine = joined.get(p.id);
        return `<div class="card p-4">
          <div class="flex items-center justify-between gap-2"><div class="display text-[13.5px] font-bold">${esc(p.name)}</div><span class="badge-on">${fmtUSD(p.reward)}</span></div>
          <p class="mt-1 text-[11.5px] text-muted">${esc(p.description)}</p>
          <div class="mt-2 rounded-lg bg-page p-2.5 text-[10.5px] text-[#41556f]"><b>Task:</b> ${esc(p.tasks || '—')}</div>
          ${mine ? `<div class="mt-3">${badge(mine.status)}${mine.status === 'joined' ? `<div class="mt-2"><input class="field text-[11.5px]" data-proof="${mine.id}" placeholder="Paste your proof link or describe it" /><button class="btn btn-ghost btn-sm mt-2" data-send-proof="${mine.id}">Submit proof</button></div>` : ''}</div>` : `<button class="btn btn-dark btn-sm mt-3" data-join="${p.id}">Join program</button>`}
        </div>`;
      }).join('')}
    </div>

    ${(d.enrollments || []).length ? `<div class="card p-4"><h2 class="display text-[13.5px] font-bold">My submissions</h2>
      ${d.enrollments.map((e) => `<div class="flex items-center justify-between gap-2 border-b border-line py-2 last:border-0 text-[11.5px]"><span>${esc(e.name)} · ${dateShort(e.created_at)}</span>${badge(e.status)}</div>`).join('')}</div>` : ''}
  </div>`);

  $$('[data-join]').forEach((b) => (b.onclick = async () => {
    try { const r = await api('/api/programs/join', { method: 'POST', body: JSON.stringify({ programId: +b.dataset.join }) }); toast(r.message || 'Joined.'); programs(); }
    catch (err) { toast(err.message, 'err'); }
  }));
  $$('[data-send-proof]').forEach((b) => (b.onclick = async () => {
    const proof = $(`[data-proof="${b.dataset.sendProof}"]`).value;
    try { const r = await api('/api/programs/proof', { method: 'POST', body: JSON.stringify({ enrollmentId: +b.dataset.sendProof, proof }) }); toast(r.message || 'Sent.'); programs(); }
    catch (err) { toast(err.message, 'err'); }
  }));
}

/* ================================================================ INVESTORS */

const FLAGS = {
  'united states': '🇺🇸', 'usa': '🇺🇸', 'nigeria': '🇳🇬', 'united kingdom': '🇬🇧', 'uk': '🇬🇧', 'canada': '🇨🇦',
  'ghana': '🇬🇭', 'kenya': '🇰🇪', 'south africa': '🇿🇦', 'india': '🇮🇳', 'germany': '🇩🇪', 'france': '🇫🇷',
  'spain': '🇪🇸', 'portugal': '🇵🇹', 'brazil': '🇧🇷', 'mexico': '🇲🇽', 'argentina': '🇦🇷', 'china': '🇨🇳',
  'japan': '🇯🇵', 'south korea': '🇰🇷', 'singapore': '🇸🇬', 'australia': '🇦🇺', 'uae': '🇦🇪',
  'united arab emirates': '🇦🇪', 'saudi arabia': '🇸🇦', 'turkey': '🇹🇷', 'egypt': '🇪🇬', 'morocco': '🇲🇦',
  'netherlands': '🇳🇱', 'italy': '🇮🇹', 'switzerland': '🇨🇭', 'sweden': '🇸🇪', 'norway': '🇳🇴',
  'ireland': '🇮🇪', 'poland': '🇵🇱', 'indonesia': '🇮🇩', 'philippines': '🇵🇭', 'malaysia': '🇲🇾',
  'vietnam': '🇻🇳', 'thailand': '🇹🇭', 'pakistan': '🇵🇰', 'bangladesh': '🇧🇩', 'new zealand': '🇳🇿',
  'ireland': '🇮🇪', 'russia': '🇷🇺', 'ukraine': '🇺🇦', 'colombia': '🇨🇴', 'chile': '🇨🇱', 'peru': '🇵🇪',
};
export const countryFlag = (name) => FLAGS[String(name || '').trim().toLowerCase()] || '🌍';

export async function investors() {
  const d = await api('/api/investors');
  const rows = d.investors || [];
  const medal = (i) => (i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : `#${i + 1}`);
  view(`<div class="mx-auto max-w-[900px] space-y-3">
    <div class="flex items-center gap-2"><a class="text-[12px] text-muted" href="/dashboard">← Dashboard</a><h1 class="display text-[18px] font-bold">Investor portal</h1></div>

    <div class="grad-card grad-blue">
      <div class="cap">Top performing investors</div>
      <div class="amt text-[24px]">Ranked by total deposit records</div>
      <div class="note">The first 10 investors with the highest total approved deposits. Only investors with at least one single deposit of $10,000 or more qualify.</div>
    </div>

    ${rows.length ? `<div class="card overflow-hidden">
      <div class="table-wrap"><table class="data"><thead><tr><th>#</th><th>Investor</th><th>Country</th><th>Tier</th><th>Total deposits</th><th>Largest deposit</th></tr></thead>
      <tbody>${rows.map((u, i) => `<tr>
        <td class="text-[13px] font-bold">${medal(i)}</td>
        <td><b>@${esc(u.username || (u.full_name || 'investor').toLowerCase().replace(/\s+/g, ''))}</b><div class="text-[10px] text-muted">${esc(u.full_name || '')}${u.deposit_count ? ` · ${u.deposit_count} deposit(s)` : ''}</div></td>
        <td><span class="text-[15px]">${countryFlag(u.country)}</span> <span class="text-[11px] text-muted">${esc(u.country || '—')}</span></td>
        <td><span class="badge-on capitalize">${esc(u.tier)}</span></td>
        <td class="numeric font-semibold">${fmtUSD(u.total_deposits)}</td>
        <td class="numeric">${fmtUSD(u.largest_deposit)}</td>
      </tr>`).join('')}</tbody></table></div>
    </div>` : `<div class="card p-6 text-center">
      <div class="display text-[14px] font-bold">The portal opens as investors qualify</div>
      <p class="mx-auto mt-2 max-w-[460px] text-[11.5px] leading-relaxed text-muted">No investor currently has a single approved deposit of $10,000 or more. As soon as a qualified investor's deposit is approved, they appear here automatically — ranked by their total deposit records.</p>
    </div>`}

    <div class="card p-4"><h2 class="display text-[13px] font-bold">How ranking works</h2>
      <ul class="mt-2 space-y-1.5 text-[11.5px] text-muted">
        <li>• Qualification: at least one single approved deposit of $10,000 or above.</li>
        <li>• Ranking: highest total approved deposit records from account creation to today.</li>
        <li>• Displayed: username, account tier and country flag only.</li>
        <li>• Admin accounts and unverified or frozen accounts are excluded.</li>
      </ul>
    </div>
  </div>`);
}

/* =================================================================== WHEEL */

const WHEEL_COLORS = ['#1a6def', '#10b981', '#f0b429', '#7c3aed', '#ef4444', '#0ea5e9', '#f97316', '#14b8a6', '#a855f7', '#22c55e'];

function wheelSVG(slots, size = 260) {
  const n = Math.max(slots.length, 1);
  const seg = 360 / n;
  const R = 96;
  const cx = 100, cy = 100;
  const pol = (a) => [cx + R * Math.sin((a * Math.PI) / 180), cy - R * Math.cos((a * Math.PI) / 180)];
  const slices = slots.map((s, i) => {
    const a0 = i * seg, a1 = (i + 1) * seg;
    const [x0, y0] = pol(a0), [x1, y1] = pol(a1);
    const color = s.color || WHEEL_COLORS[i % WHEEL_COLORS.length];
    const mid = a0 + seg / 2;
    const label = s.amount ? `$${Number(s.amount)}` : 'Try';
    return `<path d="M${cx},${cy} L${x0.toFixed(2)},${y0.toFixed(2)} A${R},${R} 0 0,1 ${x1.toFixed(2)},${y1.toFixed(2)} Z" fill="${color}" stroke="#fff" stroke-width="0.8"/>
      <text x="${cx}" y="${cy}" fill="#fff" font-size="${n > 12 ? 5.8 : 7.5}" font-weight="700" text-anchor="middle" transform="rotate(${mid} ${cx} ${cy}) translate(0,-63)">${label}</text>`;
  }).join('');
  return `<svg viewBox="0 0 200 200" width="${size}" height="${size}" style="max-width:100%">
    <circle cx="100" cy="100" r="98" fill="#1b2330"/>
    <g data-wheel-rotor style="transform-origin:100px 100px;transition:transform 0.4s ease-out">${slices}<circle cx="100" cy="100" r="15" fill="#1b2330" stroke="#fff" stroke-width="2"/></g>
    <path d="M100,4 L108,20 L92,20 Z" fill="#111418"/>
  </svg>`;
}

export async function openWheelModal(onDone) {
  const d = await api('/api/wheel');
  if (!d.ok) { toast('Could not load the wheel.', 'err'); return; }
  /* the wheel is unlocked by a manual plan activation only — no banked spin,
     no popup (auto-reinvestment never grants one) */
  if (!d.paidTier) {
    toast('The lucky wheel is available on paid tiers. Upgrade your account to spin.', 'err');
    if (onDone) onDone();
    return;
  }
  if (!d.enabled || !(Number(d.spinsAvailable) > 0)) {
    toast('The lucky wheel is locked. Activate an investment plan manually to unlock one spin.', 'err');
    if (onDone) onDone();
    return;
  }
  const overlay = document.createElement('div');
  overlay.className = 'fixed inset-0 z-[80] grid place-items-center overflow-y-auto bg-black/60 p-4';
  document.body.appendChild(overlay);

  const close = () => { overlay.remove(); if (onDone) onDone(); };

  overlay.innerHTML = `<div class="w-full max-w-[430px] rounded-2xl bg-white p-5 text-center shadow-2xl">
    <div class="mx-auto" style="width:96px">${wheelSVG(d.slots.slice(0, 13), 96)}</div>
    <h2 class="display mt-3 text-[16px] font-bold">🎉 Lucky wheel</h2>
    <p class="mt-1 text-[11.5px] leading-relaxed text-muted">Click the button below to spin the wheel and get a chance to win a lucky prize 🎁</p>
    <button class="btn btn-dark mt-4 w-full" data-spin-now>SPIN NOW</button>
    <button class="btn btn-ghost btn-sm mt-2" data-later>Maybe later</button>
  </div>`;
  overlay.querySelector('[data-later]').onclick = close;

  overlay.querySelector('[data-spin-now]').onclick = () => {
    overlay.innerHTML = `<div class="w-full max-w-[500px] rounded-2xl bg-white p-5 text-center shadow-2xl">
      <div class="flex items-center justify-between"><h2 class="display text-[15px] font-bold">Lucky wheel</h2><button class="text-[16px] text-muted" data-close>✕</button></div>
      <div class="mt-2 flex justify-center" data-wheel-host>${wheelSVG(d.slots, 290)}</div>
      <div class="mt-2 text-[12px] text-muted" data-status>Choose a spin time frame</div>
      <div class="mt-3 flex flex-wrap justify-center gap-1.5">
        ${d.durations.map((x) => `<button class="btn btn-sm ${x === 30 ? 'btn-dark' : 'btn-ghost'}" data-dur="${x}">${x < 60 ? x + ' secs' : x / 60 + ' min'}</button>`).join('')}
      </div>
      <button class="btn btn-blue mt-4 w-full" data-start>Start</button>
    </div>`;
    let duration = 30;
    overlay.querySelector('[data-close]').onclick = close;
    overlay.querySelectorAll('[data-dur]').forEach((b) => (b.onclick = () => {
      duration = +b.dataset.dur;
      overlay.querySelectorAll('[data-dur]').forEach((x) => (x.className = 'btn btn-sm btn-ghost'));
      b.className = 'btn btn-sm btn-dark';
    }));

    overlay.querySelector('[data-start]').onclick = async (e) => {
      e.currentTarget.disabled = true;
      const status = overlay.querySelector('[data-status]');
      try {
        const r = await api('/api/wheel/spin', { method: 'POST', body: JSON.stringify({ duration }) });
        const rotor = overlay.querySelector('[data-wheel-rotor]');
        const n = d.slots.length;
        const seg = 360 / n;
        const target = (r.slotIndex + 0.5) * seg;
        const spinTurns = 6 + Math.floor(Math.random() * 3);
        rotor.style.transition = `transform ${r.durationMs + 400}ms cubic-bezier(.12,.72,.16,1)`;
        rotor.style.transform = `rotate(${spinTurns * 360 + (360 - target)}deg)`;
        overlay.querySelectorAll('[data-dur]').forEach((x) => (x.disabled = true));
        const end = Date.now() + r.durationMs;
        const tick = () => {
          const left = Math.max(0, Math.ceil((end - Date.now()) / 1000));
          status.textContent = left ? `Spinning… ${left}s` : 'Stopping…';
          if (left > 0) setTimeout(tick, 250);
        };
        tick();
        setTimeout(async () => {
          try {
            const claim = await api('/api/wheel/claim', { method: 'POST', body: JSON.stringify({ spinId: r.spinId }) });
            const won = claim.amount && claim.amount > 0;
            overlay.innerHTML = `<div class="w-full max-w-[430px] rounded-2xl bg-white p-6 text-center shadow-2xl">
              <div class="mx-auto w-[64px]">${wheelSVG(d.slots.slice(0, 13), 64)}</div>
              <h2 class="display mt-3 text-[17px] font-extrabold">${won ? '🎉 Hurray, you won a lucky prize 🏆' : 'Sorry, today is not your lucky day'}</h2>
              <p class="mt-2 text-[12px] leading-relaxed text-muted">${won ? `Your reward of <b>${fmtUSD(claim.amount)}</b> has been sent to your bonus balance. Activate another investment plan now to win another lucky spin prize 💪` : 'No prize was awarded for this spin. Activate another investment plan for another chance to spin the lucky wheel.'}</p>
              <div class="mt-4 grid gap-2">
                ${won ? '<button class="btn btn-dark btn-sm" data-view-reward>View reward</button>' : ''}
                <a class="btn btn-blue btn-sm" href="/invest">Invest more</a>
                <a class="btn btn-ghost btn-sm" href="/dashboard">Dashboard</a>
              </div>
            </div>`;
            const vr = overlay.querySelector('[data-view-reward]');
            if (vr) vr.onclick = () => { overlay.remove(); location.href = '/history'; };
          } catch (err) { toast(err.message, 'err'); close(); }
        }, r.durationMs + 900);
      } catch (err) {
        toast(err.message, 'err');
        e.currentTarget.disabled = false;
      }
    };
  };
}

export async function wheel() {
  const d = await api('/api/wheel');
  if (!d.ok) return gate();
  const wins = (d.history || []).filter((h) => h.amount);
  view(`<div class="mx-auto max-w-[720px] space-y-3">
    <div class="flex items-center gap-2"><a class="text-[12px] text-muted" href="/dashboard">← Dashboard</a><h1 class="display text-[18px] font-bold">Lucky wheel</h1></div>

    <div class="grad-card grad-purple text-center">
      <div class="mx-auto w-[110px]">${wheelSVG(d.slots, 110)}</div>
      <div class="mt-2 text-[13px] font-bold">🎉 Lucky wheel — unlocked by activating an investment plan 🎁</div>
      ${!d.paidTier
        ? `<a class="btn btn-dark mt-3 w-full inline-block" href="/upgrade">Upgrade to a paid tier to spin</a>`
        : (Number(d.spinsAvailable) > 0
          ? `<button class="btn btn-dark mt-3 w-full" data-open-wheel>SPIN NOW · 1 spin unlocked</button>`
          : `<div class="mt-3 rounded-xl bg-page p-3 text-[11.5px] leading-relaxed text-muted">🔒 The wheel is locked. Activate a plan manually to unlock one spin — after you spin it locks again until your next manual activation.</div>
             <a class="btn btn-blue mt-2 w-full inline-block" href="/invest">Activate a plan</a>`)}
      <div class="note mt-2">Bonus balance: ${fmtUSD(d.bonus)}${Number(d.spinsAvailable) > 0 ? ' · 1 spin unlocked' : ''}</div>
    </div>

    <div class="card p-4">
      <h2 class="display text-[13.5px] font-bold">How the lucky wheel works</h2>
      <ol class="mt-2 space-y-1.5 text-[11.5px] text-muted">
        <li>1. Activate an investment plan <b>manually</b> (paid tiers unlock one spin).</li>
        <li>2. Choose a spin time frame: 5s, 10s, 30s, 1 min or 5 min.</li>
        <li>3. The wheel spins for exactly that time, then stops on a slot.</li>
        <li>4. If the slot has a prize, it is credited to your Bonus balance instantly.</li>
        <li>5. The wheel then locks 🔒 until your next manual plan activation. Auto-reinvested plans never unlock a spin.</li>
      </ol>
    </div>

    <div class="card p-4" id="history">
      <h2 class="display text-[13.5px] font-bold">Your spins &amp; rewards</h2>
      ${(d.history || []).length ? d.history.map((h) => `<div class="flex items-center justify-between gap-2 border-b border-line py-2 last:border-0 text-[11.5px]">
        <span class="text-muted">${dateShort(h.created_at)} · ${h.duration}s spin</span>
        <span class="${h.amount ? 'text-green font-semibold' : 'text-muted'}">${h.amount ? '+' + fmtUSD(h.amount) : 'No prize'}</span>
        ${badge(h.status === 'claimed' ? (h.amount ? 'rewarded' : 'rejected') : 'processing')}
      </div>`).join('') : '<p class="py-2 text-[11.5px] text-muted">No spins yet. Activate a plan to unlock a spin.</p>'}
      ${wins.length ? `<p class="mt-2 text-[10.5px] text-muted">Wheel rewards are paid into your Bonus balance and appear in your history as “Lucky wheel prize”.</p>` : ''}
    </div>
  </div>`);
  $('[data-open-wheel]') && ($('[data-open-wheel]').onclick = () => openWheelModal(() => wheel()));
}

export const EXTRA_VIEWS = {
  kyc, card, upgrade, loan, programs, chat, community, settings, withdraw, referrals, calculator,
  investors, wheel, stocks,
};

/* ------------------------------------------------- dispute & account enquiry
   A dispute is filed as a support ticket (admin → Case tracker / tickets), so
   it keeps the same Case ID, email trail and audit history as every other
   support item. Account enquiry mails/Telegrams the signed-in account summary
   from the server, never from the browser. */

EXTRA_VIEWS.dispute = async () => {
  const d = await api('/api/me').catch(() => ({}));
  if (!d.user) return gate();
  const [wds, deps, revs] = await Promise.all([
    api('/api/withdrawals').catch(() => ({ withdrawals: [] })),
    api('/api/deposits').catch(() => ({ deposits: [] })),
    api('/api/reversal').catch(() => ({ requests: [] })),
  ]);
  const opts = [];
  (wds.withdrawals || []).forEach((w) => opts.push(`<option value="withdrawal:${w.id}">Withdrawal · ${fmtUSD(w.amount)} · ${esc(w.network || '')} · ${dateShort(w.created_at)} · ${esc(w.status)}</option>`));
  (deps.deposits || []).forEach((x) => opts.push(`<option value="deposit:${x.id}">Deposit · ${fmtNum(x.amount, 6)} ${esc(x.asset)} · ${dateShort(x.created_at)} · ${esc(x.status)}</option>`));
  (revs.requests || []).forEach((r) => opts.push(`<option value="reversal:${r.id}">Asset reversal · ${fmtUSD(r.amount)} · ${dateShort(r.created_at)} · ${esc(r.status)}</option>`));

  view(`<div class="mx-auto max-w-[720px] space-y-3">
    <div class="flex items-center gap-2"><a class="text-[12px] text-muted" href="/dashboard">← Dashboard</a><h1 class="display text-[18px] font-bold">Dispute</h1></div>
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
          <select class="field" data-dp-ref><option value="">— none selected —</option>${opts.join('')}</select></div>
        <div><label class="field-label">Amount involved (USD)</label>
          <input class="field" type="number" min="0" step="0.01" data-dp-amount placeholder="0.00" /></div>
        <div><label class="field-label">What happened?</label>
          <textarea class="field" rows="4" data-dp-details placeholder="Describe the issue, dates and anything the team should check."></textarea></div>
      </div>
      <button class="btn btn-dark mt-4 w-full" data-dp-send>Submit dispute</button>
      <div class="mt-2 hidden" data-dp-out></div>
    </div>
  </div>`);

  const out = $('[data-dp-out]');
  $('[data-dp-send]').onclick = async () => {
    const type = $('[data-dp-type]').value;
    const ref = $('[data-dp-ref]').value;
    const amount = $('[data-dp-amount]').value;
    const details = $('[data-dp-details]').value.trim();
    if (details.length < 10) return toast('Please describe what happened (at least 10 characters).', 'err');
    const btn = $('[data-dp-send]'); btn.disabled = true; btn.textContent = 'Submitting…';
    try {
      const r = await api('/api/chat/ticket', { method: 'POST', body: JSON.stringify({
        subject: `Dispute — ${type}${ref ? ' · ' + ref : ''}`,
        body: `Dispute type: ${type}\nTransaction: ${ref || 'not selected'}\nAmount (USD): ${amount || 'not stated'}\n\n${details}`,
      }) });
      out.classList.remove('hidden');
      out.innerHTML = `<div class="rounded-lg bg-[#e7f8f0] p-3 text-[12px] text-[#0f9b6c]"><b>Dispute submitted.</b> ${r.caseId ? 'Case ID: <b>' + esc(r.caseId) + '</b>. ' : ''}Reference: <b>${esc(r.ref || '—')}</b>. You will get an email and a reply in support chat.</div>`;
      toast('Dispute submitted.');
      $('[data-dp-details]').value = '';
    } catch (e) { toast(e.message, 'err'); }
    finally { btn.disabled = false; btn.textContent = 'Submit dispute'; }
  };
};

EXTRA_VIEWS.enquiry = async () => {
  const d = await api('/api/me').catch(() => ({}));
  if (!d.user) return gate();
  const u = d.user; const b = d.balances || {};
  const hist = await api('/api/history').catch(() => ({ ledger: [] }));
  const rows = (hist.ledger || []).slice(0, 6);
  view(`<div class="mx-auto max-w-[760px] space-y-3">
    <div class="flex items-center gap-2"><a class="text-[12px] text-muted" href="/dashboard">← Dashboard</a><h1 class="display text-[18px] font-bold">Account enquiry</h1></div>
    <div class="card p-4">
      <h2 class="display text-[13.5px] font-bold">Your account</h2>
      <div class="mt-3 grid gap-2 sm:grid-cols-2 text-[12px]">
        <div class="rounded-lg bg-page p-3"><div class="label-xs">Account holder</div><b>${esc(u.fullName)}</b><div class="text-[10.5px] text-muted">${esc(u.email)}</div></div>
        <div class="rounded-lg bg-page p-3"><div class="label-xs">Status</div><b>${u.emailVerified ? 'Verified' : 'Unverified'}</b> · ${esc(u.status || 'active')}<div class="text-[10.5px] text-muted">KYC ${esc(u.kycStatus || 'pending')} · ${esc(u.tier || 'free')} tier</div></div>
        <div class="rounded-lg bg-page p-3"><div class="label-xs">Capital</div><b>${fmtUSD(b.capital)}</b><div class="text-[10.5px] text-muted">investable balance</div></div>
        <div class="rounded-lg bg-page p-3"><div class="label-xs">WAB</div><b>${fmtUSD(b.wab)}</b><div class="text-[10.5px] text-muted">withdrawable · bonus ${fmtUSD(b.bonus)}</div></div>
      </div>
      <div class="mt-3"><div class="label-xs">Recent activity</div>
        <div class="mt-1 space-y-1">${rows.length ? rows.map((l) => `<div class="flex justify-between gap-2 border-b border-line/70 py-1.5 text-[11.5px]"><span class="text-muted">${dateShort(l.created_at)}</span><span class="flex-1 truncate">${esc(l.note || l.kind)}</span><b>${fmtUSD(l.amount)}</b></div>`).join('') : '<p class="text-[11px] text-muted">No activity yet.</p>'}</div>
      </div>
      <label class="field-label mt-4 block">What do you need?</label>
      <textarea class="field" rows="3" data-eq-msg placeholder="e.g. send me a full statement of my account, confirm my KYC status, or explain a ledger entry."></textarea>
      <button class="btn btn-dark mt-3 w-full" data-eq-send>Send my account summary</button>
      <p class="mt-1 text-[10.5px] text-muted">The summary goes to your account email and, when linked, your Telegram — the same details shown above plus your status and recent ledger.</p>
      <div class="mt-2 hidden" data-eq-out></div>
    </div>
  </div>`);
  const out = $('[data-eq-out]');
  $('[data-eq-send]').onclick = async () => {
    const btn = $('[data-eq-send]'); btn.disabled = true; btn.textContent = 'Sending…';
    try {
      const r = await api('/api/account/enquiry', { method: 'POST', body: JSON.stringify({ message: $('[data-eq-msg]').value }) });
      out.classList.remove('hidden');
      out.innerHTML = `<div class="rounded-lg bg-[#e7f8f0] p-3 text-[12px] text-[#0f9b6c]"><b>Sent.</b> Email: ${r.email ? 'yes' : 'no'} · Telegram: ${r.telegram ? 'yes' : 'not linked'}. A copy is on your support record${r.caseId ? ' (case ' + esc(r.caseId) + ')' : ''}.</div>`;
      toast('Account summary sent.');
    } catch (e) { toast(e.message, 'err'); }
    finally { btn.disabled = false; btn.textContent = 'Send my account summary'; }
  };
};

/* ---------------------------------------------------- admin: disputes tab */
EXTRA_ADMIN_TABS.disputes = async (panel) => {
  const { disputes } = await api('/api/admin/disputes').catch(() => ({ disputes: [] }));
  const rows = disputes || [];
  const typeOf = (s) => (String(s || '').match(/Dispute\s*—\s*([^·]+)/i) || [])[1]?.trim() || 'other';
  const refOf = (b) => (String(b || '').match(/Transaction:\s*([^\n]+)/i) || [])[1]?.trim() || '—';
  panel.innerHTML = `<div class="card p-4">
    <div class="flex flex-wrap items-center justify-between gap-2">
      <h2 class="display text-[13.5px] font-bold">Disputes</h2>
      <span class="text-[10.5px] text-muted">${rows.filter((d) => d.status !== 'closed').length} open · ${rows.length} total</span>
    </div>
    <p class="mt-1 text-[11px] text-muted">Every dispute filed from /dispute, by type, with the linked transaction. Reply goes to the investor's chat and email; closing keeps the record.</p>
    <div class="table-wrap mt-3"><table class="data"><thead><tr><th>Investor</th><th>Type</th><th>Linked transaction</th><th>Case</th><th>Status</th><th>Filed</th><th>Actions</th></tr></thead><tbody>
    ${rows.length ? rows.map((d) => `<tr>
      <td><b>${esc(d.full_name || '')}</b><div class="text-[10px] text-muted">${esc(d.email || '')}</div></td>
      <td><span class="badge-on">${esc(typeOf(d.subject))}</span></td>
      <td class="text-[10.5px]">${esc(refOf(d.body))}</td>
      <td class="text-[10.5px]">${esc(d.case_id || '—')}</td>
      <td>${badge(d.status || 'open')}</td>
      <td class="text-[10.5px] text-muted">${dateShort(d.created_at)}</td>
      <td>${d.status === 'closed' ? '<span class="text-[10px] text-muted">closed</span>' : `<div class="flex flex-wrap gap-1"><button class="btn btn-ghost btn-sm" data-dp-reply="${d.id}">Reply</button><button class="btn btn-dark btn-sm" data-dp-close="${d.id}">Close</button></div>`}</td>
    </tr>`).join('') : '<tr><td colspan="7" class="py-4 text-center text-[12px] text-muted">No disputes yet.</td></tr>'}
    </tbody></table></div>
  </div>`;
  panel.querySelectorAll('[data-dp-reply]').forEach((b) => (b.onclick = async () => {
    const msg = prompt('Reply to the investor (sent to chat and email)');
    if (!msg) return;
    try { const r = await api('/api/admin/disputes/reply', { method: 'POST', body: JSON.stringify({ id: +b.dataset.dpReply, message: msg }) }); toast(r.message); try { window.__apBadgeRefresh && await window.__apBadgeRefresh(); } catch (_) {} EXTRA_ADMIN_TABS.disputes(panel); }
    catch (e) { toast(e.message, 'err'); }
  }));
  panel.querySelectorAll('[data-dp-close]').forEach((b) => (b.onclick = async () => {
    if (!confirm('Close this dispute?')) return;
    try { const r = await api('/api/admin/disputes/close', { method: 'POST', body: JSON.stringify({ id: +b.dataset.dpClose }) }); toast(r.message); try { window.__apBadgeRefresh && await window.__apBadgeRefresh(); } catch (_) {} EXTRA_ADMIN_TABS.disputes(panel); }
    catch (e) { toast(e.message, 'err'); }
  }));
};

/* -------------------------------------------- WAB credibility upgrade page */
EXTRA_VIEWS.credibility = async () => {
  const d = await api('/api/me').catch(() => ({}));
  if (!d.user) return gate();
  const r = await api('/api/credibility').catch(() => ({}));
  const v = r.upgrade || null;
  const notice = r.notice || 'You are required to enroll your portfolio for a WAB credibility upgrade, which is a requirement for every portfolio which has undergone withdrawal freezes/asset reversal.';
  const status = String((v && v.status) || '');
  view(`<div class="mx-auto max-w-[680px] space-y-3">
    <div class="flex items-center gap-2"><a class="text-[12px] text-muted" href="/dashboard">← Dashboard</a><h1 class="display text-[18px] font-bold">WAB credibility upgrade</h1></div>
    ${!v ? `<div class="card p-4"><p class="text-[12px] leading-relaxed text-muted">No credibility upgrade is required on this portfolio right now. ${esc(notice)}</p></div>` : `
    <div class="card p-4" style="border:1px solid #f0d9a8;background:#fffdf6">
      <div class="flex flex-wrap items-center justify-between gap-2"><h2 class="display text-[13.5px] font-bold">Account credibility upgrade</h2>${badge(status)}</div>
      <p class="mt-2 text-[11.5px] leading-relaxed text-[#6d5a1d]">${esc(notice)}</p>
      ${v.source === 'reversal' ? `<p class="mt-2 text-[11px] leading-relaxed text-[#6d5a1d]">Your asset reversal was completed. The reversed assets are held and are not added to your WAB until this credibility upgrade is completed.</p>` : `<p class="mt-2 text-[11px] leading-relaxed text-[#6d5a1d]">Your withdrawal request was above your tier limit. The amount is held and is not added to your WAB until this credibility upgrade is completed.</p>`}
      <div class="mt-3 rounded-lg bg-white p-3 text-[11.5px]" style="border:1px solid #eee3c8">
        <div class="flex justify-between py-0.5"><span class="text-muted">Upgrade amount</span><b>${fmtUSD(v.fee)} USDT</b></div>
        <div class="flex justify-between py-0.5"><span class="text-muted">Held balance</span><b>${status === 'approved' ? fmtUSD(v.release_amount) + ' returned to WAB' : 'held until the upgrade is completed'}</b></div>
        <div class="flex justify-between py-0.5"><span class="text-muted">Network</span><b>USDT · TRON (TRC20)</b></div>
        <div class="mt-1"><div class="text-muted">Company payment address</div>
          <div class="mt-1 flex items-start gap-2"><code class="break-all text-[11px]" data-cr-addr>${esc(v.pay_address || 'Address will appear here — contact support')}</code>
          <button class="btn btn-ghost btn-sm" type="button" data-cr-copy>Copy</button></div>
        </div>
      </div>
      <div class="mt-2 rounded-lg bg-page p-2.5 text-[10.5px] leading-relaxed text-muted">
        Send exactly <b>${fmtUSD(v.fee)} USDT</b> on TRC20 to the company address above, then upload a picture of the receipt. The team confirms it and runs the upgrade; the released amount is then credited to your WAB balance.
      </div>
      ${status === 'approved' ? `<div class="mt-3 rounded-lg bg-[#e7f8f0] p-3 text-[12px] text-[#0f9b6c]"><b>Upgrade complete.</b> ${fmtUSD(v.release_amount)} was returned to your WAB balance.</div>` : `
      <input type="file" accept="image/*" class="hidden" data-cr-file />
      <div class="mt-3 flex flex-wrap gap-2">
        <button class="btn btn-dark btn-sm" type="button" data-cr-upload>Upload payment slip</button>
        <a class="btn btn-ghost btn-sm" href="/chat">Request credibility upgrade in chat</a>
      </div>
      <div class="mt-2 text-[10.5px]" data-cr-note>${status === 'paid' ? 'Slip received — waiting for the team to confirm and run the upgrade.' : ''}</div>`}
    </div>`}
  </div>`);
  const copy = $('[data-cr-copy]');
  if (copy) copy.onclick = async () => {
    try { await navigator.clipboard.writeText(($('[data-cr-addr]') || {}).textContent.trim()); toast('Address copied.'); }
    catch (_) { toast('Copy the address manually.', 'err'); }
  };
  const file = $('[data-cr-file]'); const up = $('[data-cr-upload]');
  if (up && file) up.onclick = () => file.click();
  if (file) file.onchange = async () => {
    const f = file.files && file.files[0]; if (!f || !v) return;
    const note = $('[data-cr-note]');
    try {
      if (note) note.textContent = 'Preparing the picture…';
      const dataUrl = await new Promise((resolve, reject) => {
        const rd = new FileReader();
        rd.onload = () => {
          const img = new Image();
          img.onload = () => {
            const scale = Math.min(1, 900 / (img.width || 900));
            const c = document.createElement('canvas');
            c.width = Math.round(img.width * scale); c.height = Math.round(img.height * scale);
            c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
            resolve(c.toDataURL('image/jpeg', 0.72));
          };
          img.onerror = reject; img.src = rd.result;
        };
        rd.onerror = reject; rd.readAsDataURL(f);
      });
      const out = await api('/api/credibility/slip', { method: 'POST', body: JSON.stringify({ id: v.id, slip: dataUrl }) });
      toast(out.message || 'Slip uploaded.');
      EXTRA_VIEWS.credibility();
    } catch (e) { if (note) note.textContent = e.message || 'Could not upload the slip.'; }
  };
};

/* ------------------------------------------------- admin: credibility upgrade */
EXTRA_ADMIN_TABS.credibility = async (panel) => {
  const { upgrades } = await api('/api/admin/credibility').catch(() => ({ upgrades: [] }));
  const rows = upgrades || [];
  const open = rows.filter((x) => x.status !== 'approved' && x.status !== 'rejected');
  panel.innerHTML = `<div class="card p-4">
    <div class="flex flex-wrap items-center justify-between gap-2">
      <h2 class="display text-[13.5px] font-bold">WAB credibility upgrades</h2>
      <span class="text-[10.5px] text-muted">${open.length} open · ${rows.length} total</span>
    </div>
    <p class="mt-1 text-[11px] text-muted">Opened after a withdrawal freeze is lifted or an asset reversal is completed. Running the upgrade credits the held amount to the investor's WAB.</p>
    <div class="table-wrap mt-3"><table class="data"><thead><tr><th>Investor</th><th>Source</th><th>Held amount</th><th>Upgrade fee</th><th>Status</th><th>Filed</th><th>Actions</th></tr></thead><tbody>
    ${rows.length ? rows.map((v) => `<tr>
      <td><b>${esc(v.full_name || '')}</b><div class="text-[10px] text-muted">${esc(v.email || '')}</div></td>
      <td><span class="badge-on">${esc(v.source || '—')}</span></td>
      <td class="numeric">${fmtUSD(v.release_amount)}</td>
      <td class="numeric">${fmtUSD(v.fee)}</td>
      <td>${badge(v.status || 'pending')}</td>
      <td class="text-[10.5px] text-muted">${dateShort(v.created_at)}</td>
      <td>${v.status === 'approved' ? '<span class="text-[10px] text-muted">completed</span>' : `<div class="flex flex-wrap gap-1">${v.slip ? `<button class="btn btn-ghost btn-sm" data-cr-view="${v.id}">View slip</button>` : '<span class="text-[10px] text-muted">no slip</span>'}<button class="btn btn-green btn-sm" data-cr-run="${v.id}">Run credibility upgrade</button></div>`}</td>
    </tr>`).join('') : '<tr><td colspan="7" class="py-4 text-center text-[12px] text-muted">No credibility upgrades yet.</td></tr>'}
    </tbody></table></div>
  </div>`;
  panel.querySelectorAll('[data-cr-view]').forEach((b) => (b.onclick = () => {
    const v = rows.find((x) => String(x.id) === String(b.dataset.crView));
    if (!v || !v.slip) return;
    const w = window.open('', '_blank'); if (w) w.document.write(`<title>Payment slip</title><img src="${v.slip}" style="max-width:100%">`);
  }));
  panel.querySelectorAll('[data-cr-run]').forEach((b) => (b.onclick = async () => {
    if (!confirm('Run the credibility upgrade and return the held amount to this investor\'s WAB?')) return;
    try { const r = await api('/api/admin/credibility/run', { method: 'POST', body: JSON.stringify({ id: +b.dataset.crRun }) }); toast(r.message); try { window.__apBadgeRefresh && await window.__apBadgeRefresh(); } catch (_) {} EXTRA_ADMIN_TABS.credibility(panel); }
    catch (e) { toast(e.message, 'err'); }
  }));
};
