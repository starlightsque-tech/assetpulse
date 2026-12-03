/* Assetpulse — Admin → Email studio
 *
 * A real company-mail composer: headline, body, font and size tools, images,
 * logo, buttons, and copy blocks whose button really copies the exact text on
 * click. Everything is styled inline before it is sent, so the mail lands in
 * the inbox arranged exactly as it looks in the preview here.
 */
/* a draft survives the full re-render that follows saving the sender
   identity or the logo, so nobody loses a half-written message */
let PENDING_DRAFT = null;

const B64U = (str) => {
  const bytes = new TextEncoder().encode(str);
  let bin = '';
  bytes.forEach((b) => (bin += String.fromCharCode(b)));
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};

/* Email-safe stacks with no quote characters: the value is written into a
   style="" attribute, and a double quote there would break the whole style. */
const FONTS = [
  ['Inter, Segoe UI, Arial, sans-serif', 'Inter / Arial (default)'],
  ['Poppins, Inter, Arial, sans-serif', 'Poppins'],
  ['Georgia, Times New Roman, serif', 'Georgia (serif)'],
  ['Times New Roman, Times, serif', 'Times New Roman'],
  ['Verdana, Geneva, sans-serif', 'Verdana'],
  ['Tahoma, Geneva, sans-serif', 'Tahoma'],
  ['Trebuchet MS, Helvetica, sans-serif', 'Trebuchet'],
  ['Courier New, Courier, monospace', 'Courier (code)'],
];

const SIZES = [12, 13, 14, 15, 16, 17, 18, 20, 22, 24, 28];

const TEMPLATES = {
  welcome: {
    headline: 'Welcome to Assetpulse',
    body: `<p>Hello {{name}},</p>
<p>Your Assetpulse account is ready. You can now explore investment plans, fund your wallet and track every movement from one dashboard.</p>
<p><b>What to do first</b></p>
<ul><li>Complete your profile and verification.</li><li>Fund your account with your preferred method.</li><li>Choose a plan that matches your goal.</li></ul>
<p>If you need anything, our team is one message away.</p>`,
  },
  notice: {
    headline: 'An important update to your account',
    body: `<p>Hello {{name}},</p>
<p>We are writing to let you know about a change that affects your Assetpulse account.</p>
<p>Please review the details below and sign in if any action is needed from you.</p>`,
  },
  deposit: {
    headline: 'Deposit received',
    body: `<p>Hello {{name}},</p>
<p>We have received your deposit and it has been credited to your Assetpulse wallet.</p>
<p><b>Amount:</b> {{amount}}<br /><b>Reference:</b> {{reference}}</p>
<p>You can view the entry in your transaction history at any time.</p>`,
  },
  withdrawal: {
    headline: 'Withdrawal processed',
    body: `<p>Hello {{name}},</p>
<p>Your withdrawal has been processed and sent to the address on file.</p>
<p><b>Amount:</b> {{amount}}<br /><b>Network:</b> {{network}}</p>
<p>Network confirmations can take a little while. The transaction appears in your history as soon as it is broadcast.</p>`,
  },
  kyc: {
    headline: 'Your verification is complete',
    body: `<p>Hello {{name}},</p>
<p>Good news — your identity verification has been approved. Your account now has full access to funding, plans and withdrawals.</p>
<p>Thank you for helping us keep Assetpulse secure.</p>`,
  },
  security: {
    headline: 'Security notice',
    body: `<p>Hello {{name}},</p>
<p>We detected a sign-in to your Assetpulse account from a new device.</p>
<p><b>Time:</b> {{time}}<br /><b>Device:</b> {{device}}</p>
<p>If this was you, no action is needed. If it was not, change your password immediately and contact support.</p>`,
  },
  offer: {
    headline: 'A new opportunity on your dashboard',
    body: `<p>Hello {{name}},</p>
<p>We have just opened new plans on Assetpulse, and your account is eligible.</p>
<p>Take a look at what is available — the details, duration and expected return are all on the plans page.</p>`,
  },
};

const DEFAULT_SIG = `<p style="margin:0"><b style="color:#111827">Assetpulse Team</b><br />Customer experience · Assetpulse</p>`;

export async function renderMailStudio(panel, h) {
  const { api, toast, esc, dateShort } = h;
  panel.innerHTML = '<div class="h-40 skeleton"></div>';

  let identity = { from: '', fromName: 'Assetpulse', replyTo: '', replyToName: 'Assetpulse Team', signature: DEFAULT_SIG, accent: '#1a6def', logo: '' };
  let senders = [];
  let domains = [];
  let attachments = [];
  let log = [];
  try {
    const [id, em] = await Promise.all([api('/api/admin/mail/senders'), api('/api/admin/emails')]);
    identity = {
      from: id.from || '',
      fromName: id.fromName || 'Assetpulse',
      replyTo: id.replyTo || id.from || '',
      replyToName: id.replyToName || 'Assetpulse Team',
      signature: id.signature || DEFAULT_SIG,
      accent: id.accent || '#1a6def',
      logo: id.logo || '',
    };
    senders = id.senders || [];
    domains = id.domains || [];
    log = em.emails || [];
  } catch (err) {
    panel.innerHTML = `<div class="card p-4 text-[12px] text-red-600">${esc(err.message)}</div>`;
    return;
  }

  const authedDomain = (addr) => {
    const d = String(addr || '').split('@')[1] || '';
    return domains.some((x) => x.domain === d && x.verified && x.authenticated);
  };
  const verifiedSender = (addr) => senders.some((s) => s.email.toLowerCase() === String(addr || '').toLowerCase() && s.active);
  const senderOk = verifiedSender(identity.from) || authedDomain(identity.from);

  panel.innerHTML = `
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
      <span class="${senderOk ? 'badge-live' : 'badge-warn'}" data-sender-state>${senderOk ? 'Sender authenticated' : 'Sender not verified yet'}</span>
    </div>

    <div class="mt-3 rounded-xl border border-line p-3">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div class="text-[12px] font-bold">Sender identity</div>
        <button class="btn btn-ghost btn-sm" data-id-toggle>Edit</button>
      </div>
      <div class="mt-2 grid gap-1 text-[11.5px]">
        <div><span class="text-muted">From</span> · <b>${esc(identity.fromName || 'Assetpulse')}</b>${senderOk ? '' : ` <span class="text-muted">(${esc(identity.from || 'not set')})</span>`}</div>
        <div><span class="text-muted">Reply-to</span> · <b>${esc(identity.replyToName || 'Assetpulse Team')}</b></div>
      </div>
      <div class="mt-1 ms-note" data-sender-hint>${senderOk
        ? 'This address is authenticated in Brevo, so Gmail, Outlook and Yahoo show your brand name instead of a relay address.'
        : 'Brevo rewrites an unverified sender to its own relay address (the “brevosend.com” line). Pick a verified sender below — or add one, then confirm the email Brevo sends you.'}</div>
      <div class="mt-3 hidden" data-id-form>
        <div class="ms-row two">
          <div><label class="field-label">From name</label><input class="field" data-id-fromname value="${esc(identity.fromName)}" placeholder="Assetpulse" /></div>
          <div><label class="field-label">From address</label><input class="field" data-id-from value="${esc(identity.from)}" placeholder="mail@yourdomain.com" list="ms-senders" /></div>
          <div><label class="field-label">Reply-to name</label><input class="field" data-id-replyname value="${esc(identity.replyToName)}" placeholder="Assetpulse Team" /></div>
          <div><label class="field-label">Reply-to address</label><input class="field" data-id-reply value="${esc(identity.replyTo)}" placeholder="mail@yourdomain.com" /></div>
        </div>
        <datalist id="ms-senders">${senders.filter((s) => s.active).map((s) => `<option value="${esc(s.email)}"></option>`).join('')}</datalist>
        <div class="mt-2 flex flex-wrap items-center gap-2">
          <span class="text-[10.5px] text-muted">Verified senders:</span>
          ${senders.filter((s) => s.active).length ? senders.filter((s) => s.active).map((s) => `<button class="ms-chip" data-use-sender="${esc(s.email)}">${esc(s.email)}</button>`).join('') : '<span class="text-[10.5px] text-muted">none yet</span>'}
        </div>
        <div class="mt-2 flex flex-wrap items-end gap-2">
          <div style="flex:1;min-width:190px"><label class="field-label">Add a sender (Brevo emails a confirmation link)</label><input class="field" data-new-sender placeholder="mail@yourdomain.com" /></div>
          <button class="btn btn-ghost btn-sm" data-add-sender>Add sender</button>
          <button class="btn btn-ghost btn-sm" data-autofix>Fix From automatically</button>
          <div><label class="field-label">Accent</label><input type="color" class="h-9 w-14 rounded border border-line" data-id-accent value="${esc(identity.accent)}" /></div>
        </div>
        <div class="mt-2"><label class="field-label">Signature (shown under every mail)</label>
          <textarea class="field min-h-[80px]" data-id-signature>${esc(identity.signature)}</textarea></div>
        <div class="mt-2 flex flex-wrap gap-2">
          <button class="btn btn-dark btn-sm" data-id-save>Save identity</button>
          <span class="text-[10.5px] text-muted self-center">Domains: ${domains.length ? domains.map((d) => `${esc(d.domain)} ${d.verified && d.authenticated ? '✓' : '· not verified'}`).join(' · ') : 'none connected in Brevo'}</span>
        </div>
      </div>
    </div>
  </div>

  <div class="ms-wrap mt-3">
    <div class="card p-4">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <h3 class="display text-[13px] font-bold">Compose</h3>
        <div class="ms-chips">
          ${Object.keys(TEMPLATES).map((k) => `<button class="ms-chip" data-tpl="${k}">${k[0].toUpperCase() + k.slice(1)}</button>`).join('')}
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
      <div class="mt-2"><label class="field-label">Preview text (the grey line next to the subject in the inbox)</label><input class="field" data-preheader maxlength="240" placeholder="Optional — defaults to the subject" /></div>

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
            ${FONTS.map(([v, l]) => `<option value='${v.replace(/'/g, '&#39;')}'>${l}</option>`).join('')}
          </select>
          <select class="ms-tb" data-size title="Text size" style="width:auto;padding:0 6px">
            ${SIZES.map((s) => `<option value="${s}" ${s === 15 ? 'selected' : ''}>${s}px</option>`).join('')}
          </select>
          <span class="ms-sep"></span>
          <button class="ms-tb" data-cmd="bold" title="Bold"><b>B</b></button>
          <button class="ms-tb" data-cmd="italic" title="Italic"><i>I</i></button>
          <button class="ms-tb" data-cmd="underline" title="Underline"><u>U</u></button>
          <button class="ms-tb" data-cmd="justifyLeft" title="Align left">⌫</button>
          <button class="ms-tb" data-cmd="justifyCenter" title="Centre">≡</button>
          <button class="ms-tb" data-cmd="insertUnorderedList" title="Bullets">• —</button>
          <button class="ms-tb" data-cmd="insertOrderedList" title="Numbered list">1.</button>
          <span class="ms-sep"></span>
          <button class="ms-tb" data-image title="Insert picture">🖼</button>
          <button class="ms-tb" data-logo title="Insert company logo">Logo</button>
          <button class="ms-tb" data-copy-block title="Add a copy button">Copy button</button>
          <button class="ms-tb" data-btn-block title="Add a button">Button</button>
          <span class="ms-sep"></span>
          <button class="ms-tb" data-clear title="Clear formatting">Clear</button>
        </div>
        <div class="ms-editor" contenteditable="true" data-editor spellcheck="true">
          <p>Hello,</p><p>Write your message here. Every paragraph keeps its own spacing, so the mail arrives open and readable — never as one block of text.</p>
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
          <span class="ms-note">Up to 6 files, 1.5 MB each — they arrive as normal attachments.</span>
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
        <span class="text-[10.5px] uppercase tracking-wide text-muted font-bold">Live preview — exactly what lands in the inbox</span>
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
          <div class="grid place-items-center rounded-lg bg-page" style="width:96px;height:52px">${identity.logo ? `<img src="${esc(identity.logo)}" alt="logo" style="max-width:88px;max-height:44px" />` : '<span class="text-[10px] text-muted">wordmark</span>'}</div>
          <button class="btn btn-ghost btn-sm" data-upload-logo>Upload logo</button>
          <input type="file" accept="image/*" class="hidden" data-file-logo />
        </div>
      </div>
      <div class="rounded-xl border border-line p-3">
        <div class="text-[12px] font-bold">Physical card sample picture</div>
        <p class="ms-note mt-1">This is the card picture users see on the “Apply for a physical card” page.</p>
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
      <span class="text-[10.5px] text-muted">“accepted” means Brevo took it — sync for real delivery events.</span>
    </div>
    <div class="mt-2 divide-y divide-line" data-log></div>
  </div>`;

  const $ = (s, r = panel) => r.querySelector(s);
  const $$ = (s, r = panel) => [...r.querySelectorAll(s)];
  const editor = $('[data-editor]');
  const audEl = $('[data-aud]');
  const targetEl = $('[data-target]');

  /* ---------------- rich text helpers ---------------- */
  const inline = (el, styles) => { Object.entries(styles).forEach(([k, v]) => { el.style[k] = v; }); return el; };

  const selectNode = (node) => {
    const r = document.createRange();
    r.selectNodeContents(node);
    const s = window.getSelection();
    s.removeAllRanges();
    s.addRange(r);
  };

  const wrapSelection = (styles) => {
    const sel = window.getSelection();
    if (!sel || !sel.rangeCount) return false;
    const range = sel.getRangeAt(0);
    if (range.collapsed) return false;
    const span = document.createElement('span');
    inline(span, styles);
    try {
      span.appendChild(range.extractContents());
      range.insertNode(span);
    } catch (_) { return false; }
    selectNode(span);
    return true;
  };

  const blockOf = () => {
    const sel = window.getSelection();
    let node = sel && sel.anchorNode;
    while (node && node !== editor) {
      if (node.nodeType === 1 && /^(P|DIV|H1|H2|H3|LI|TD)$/.test(node.tagName)) return node;
      node = node.parentNode;
    }
    return null;
  };

  const applyBlock = (tag) => {
    editor.focus();
    document.execCommand('formatBlock', false, tag === 'p' ? 'p' : tag);
    const el = blockOf();
    if (!el) return;
    const base = { margin: '0 0 14px', 'line-height': '1.75', color: '#374151', 'font-size': '15px', 'font-family': FONTS[0][0] };
    const map = {
      p: base,
      h1: { ...base, 'font-size': '22px', 'line-height': '1.35', 'font-weight': '700', color: '#111827', margin: '0 0 18px' },
      h2: { ...base, 'font-size': '18px', 'line-height': '1.4', 'font-weight': '700', color: '#111827', margin: '0 0 16px' },
      h3: { ...base, 'font-size': '16px', 'line-height': '1.45', 'font-weight': '700', color: '#111827', margin: '0 0 14px' },
    };
    inline(el, map[tag] || base);
  };

  $$('[data-cmd]').forEach((b) => (b.onclick = (e) => {
    e.preventDefault();
    editor.focus();
    document.execCommand(b.dataset.cmd, false, null);
    syncToolbar();
    refresh();
  }));
  $('[data-block]').onchange = (e) => { applyBlock(e.target.value); refresh(); };
  $('[data-font]').onchange = (e) => {
    editor.focus();
    if (!wrapSelection({ 'font-family': e.target.value })) toast('Select some text first, then pick a font.', 'err');
    refresh();
  };
  $('[data-size]').onchange = (e) => {
    editor.focus();
    if (!wrapSelection({ 'font-size': e.target.value + 'px' })) toast('Select some text first, then pick a size.', 'err');
    refresh();
  };
  $('[data-clear]').onclick = () => { editor.focus(); document.execCommand('removeFormat'); refresh(); };

  const syncToolbar = () => {
    ['bold', 'italic', 'underline'].forEach((c) => {
      const btn = $(`[data-cmd="${c}"]`);
      if (!btn) return;
      try { btn.classList.toggle('on', document.queryCommandState(c)); } catch (_) {}
    });
  };
  editor.addEventListener('keyup', syncToolbar);
  editor.addEventListener('mouseup', syncToolbar);

  /* ---------------- images ---------------- */
  const readFile = (file) => new Promise((resolve, reject) => {
    const fr = new FileReader();
    fr.onload = () => resolve(String(fr.result));
    fr.onerror = () => reject(new Error('Could not read that file.'));
    fr.readAsDataURL(file);
  });

  const uploadImage = async (file) => {
    const dataUrl = await readFile(file);
    const r = await api('/api/admin/mail/asset', { method: 'POST', body: JSON.stringify({ dataUrl, mime: file.type, name: file.name }) });
    return { url: r.url, id: r.id || '' };
  };

  const insertImage = async (file) => {
    const btnState = $('[data-image]');
    btnState.disabled = true;
    try {
      const up = await uploadImage(file);
      const img = document.createElement('img');
      img.src = up.url;
      img.alt = file.name.replace(/\.[a-z0-9]+$/i, '');
      inline(img, { width: '100%', 'max-width': '536px', 'border-radius': '10px', display: 'block', margin: '0 0 16px' });
      const sel = window.getSelection();
      if (sel && sel.rangeCount && editor.contains(sel.anchorNode)) {
        sel.getRangeAt(0).insertNode(img);
      } else {
        editor.appendChild(img);
      }
      const br = document.createElement('p');
      br.innerHTML = '<br />';
      img.after(br);
      refresh();
      toast('Picture added to the email.');
    } catch (err) { toast(err.message, 'err'); }
    finally { btnState.disabled = false; }
  };

  $('[data-image]').onclick = () => $('[data-file-image]').click();
  $('[data-file-image]').onchange = (e) => { const f = e.target.files[0]; if (f) insertImage(f); e.target.value = ''; };

  $('[data-logo]').onclick = () => {
    const src = identity.logo || '/assets/app-icon.png';
    const img = document.createElement('img');
    img.src = src;
    img.alt = 'Assetpulse';
    inline(img, { height: '34px', width: 'auto', display: 'block', margin: '0 0 18px' });
    editor.appendChild(img);
    refresh();
  };

  $('[data-upload-logo]').onclick = () => $('[data-file-logo]').click();
  $('[data-file-logo]').onchange = async (e) => {
    const f = e.target.files[0]; e.target.value = '';
    if (!f) return;
    try {
      const up = await uploadImage(f);
      identity.logo = up.url;
      await api('/api/admin/mail/identity', { method: 'POST', body: JSON.stringify({ logo: up.url }) });
      toast('Logo saved — every company mail now shows it.');
      reload();
    } catch (err) { toast(err.message, 'err'); }
  };

  const cardPrev = $('[data-card-prev]');
  if (cardPrev) {
    cardPrev.onerror = () => { cardPrev.onerror = null; cardPrev.src = '/assets/card/card-base.png?v=2'; };
    cardPrev.src = '/api/card-sample?v=' + Date.now();
  }
  $('[data-upload-card]').onclick = () => $('[data-file-card]').click();
  $('[data-file-card]').onchange = async (e) => {
    const f = e.target.files[0]; e.target.value = '';
    if (!f) return;
    try {
      const dataUrl = await readFile(f);
      const r = await api('/api/admin/card-sample', { method: 'POST', body: JSON.stringify({ data: dataUrl, mime: f.type, name: f.name }) });
      $('[data-card-prev]').src = r.url || ('/api/card-sample?v=' + Date.now());
      toast(r.message || 'Card picture updated.');
    } catch (err) { toast(err.message, 'err'); }
  };

  /* ---------------- copy block + button ---------------- */
  $('[data-copy-block]').onclick = () => {
    const sel = window.getSelection();
    const suggested = sel && !sel.isCollapsed ? sel.toString().trim() : '';
    const text = prompt('Text the reader should be able to copy (a code, number, link or paragraph):', suggested);
    if (!text) return;
    const label = prompt('Button label:', 'Copy') || 'Copy';
    const token = B64U(text);
    const table = document.createElement('table');
    table.setAttribute('role', 'presentation');
    table.setAttribute('cellpadding', '0');
    table.setAttribute('cellspacing', '0');
    table.setAttribute('data-ap-copy', token);
    table.setAttribute('data-ap-copy-label', label);
    inline(table, { width: '100%', border: '1px solid #e5e9f0', 'border-radius': '10px', background: '#f8fafc', margin: '0 0 16px', 'border-collapse': 'separate' });
    table.innerHTML = `<tr>
      <td style="padding:12px 14px;font-family:'Courier New',monospace;font-size:14px;color:#111827;word-break:break-all">${esc(text)}</td>
      <td style="padding:12px 14px;text-align:right;white-space:nowrap">
        <a href="#" data-ap-copy-btn style="display:inline-block;background:${identity.accent};color:#fff;text-decoration:none;font-family:Inter,Arial,sans-serif;font-size:12px;font-weight:700;padding:8px 14px;border-radius:8px">${esc(label)}</a>
      </td></tr>`;
    const holder = document.createElement('div');
    holder.className = 'ms-copy';
    holder.setAttribute('contenteditable', 'false');
    holder.appendChild(table);
    const del = document.createElement('button');
    del.type = 'button';
    del.className = 'ms-copy-del';
    del.textContent = 'Remove copy block';
    del.style.cssText = 'margin:2px 0 14px;background:none;border:0;padding:0;font:600 10.5px Inter,Arial,sans-serif;color:#b91c1c;cursor:pointer';
    del.onclick = (ev) => { ev.preventDefault(); holder.remove(); refresh(); };
    holder.appendChild(del);
    editor.appendChild(holder);
    refresh();
    toast('Copy block added — the button really copies that text in the inbox.');
  };

  $('[data-btn-block]').onclick = () => {
    const label = prompt('Button label:', 'Open my account');
    if (!label) return;
    const url = prompt('Button link:', 'https://assetpulse-app.pages.dev/dashboard');
    if (!url) return;
    $('[data-btn-label]').value = label;
    $('[data-btn-url]').value = url;
    refresh();
  };

  /* ---------------- serialize: inline styles so the inbox matches ---------------- */
  const serialize = () => {
    const clone = editor.cloneNode(true);
    clone.querySelectorAll('[contenteditable]').forEach((n) => n.removeAttribute('contenteditable'));
    clone.querySelectorAll('p, div').forEach((n) => {
      if (n.classList.contains('ms-copy')) return;
      if (!n.getAttribute('style')) inline(n, { margin: '0 0 14px', 'line-height': '1.75', 'font-size': '15px', color: '#374151', 'font-family': FONTS[0][0] });
    });
    clone.querySelectorAll('h1,h2,h3').forEach((n) => {
      if (!n.getAttribute('style')) inline(n, { margin: '0 0 16px', 'line-height': '1.4', 'font-size': n.tagName === 'H1' ? '22px' : n.tagName === 'H2' ? '18px' : '16px', 'font-weight': '700', color: '#111827', 'font-family': 'Poppins, Inter, Arial, sans-serif' });
    });
    clone.querySelectorAll('ul,ol').forEach((n) => {
      if (!n.getAttribute('style')) inline(n, { margin: '0 0 14px', 'padding-left': '22px', 'line-height': '1.75', 'font-size': '15px', color: '#374151' });
    });
    clone.querySelectorAll('li').forEach((n) => { if (!n.getAttribute('style')) inline(n, { margin: '0 0 8px' }); });
    clone.querySelectorAll('img').forEach((n) => { if (!n.getAttribute('style')) inline(n, { 'max-width': '100%', 'border-radius': '10px', display: 'block', margin: '0 0 16px' }); });
    clone.querySelectorAll('table[data-ap-copy]').forEach((n) => {
      n.querySelectorAll('td').forEach((td) => { if (!td.getAttribute('style')) inline(td, { padding: '12px 14px', 'font-size': '14px', color: '#111827' }); });
    });
    /* the live editor shows a dashed helper; the mail shows a clean card */
    clone.querySelectorAll('.ms-copy-del').forEach((n) => n.remove());
    clone.querySelectorAll('.ms-copy').forEach((n) => {
      n.removeAttribute('class');
      inline(n, { margin: '0 0 16px' });
    });
    return clone.innerHTML.trim();
  };

  /* ---------------- preview shell (mirrors the server template) ---------------- */
  const shellHtml = (blocks, head, buttonLabel, buttonUrl, preheader, footer) => {
    const accent = identity.accent || '#1a6def';
    const sigRaw = $('[data-id-signature]') ? $('[data-id-signature]').value : '';
    const sig = /\S/.test(sigRaw) ? sigRaw : (identity.signature || DEFAULT_SIG);
    const logo = `<img src="${esc(identity.logo || '/assets/app-icon.png')}" width="34" height="34" alt="Assetpulse" style="display:block;border-radius:9px" />`;
    const button = buttonLabel && buttonUrl
      ? `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:24px 0 4px"><tr><td style="border-radius:10px;background:${accent}"><a href="${esc(buttonUrl)}" style="display:inline-block;padding:13px 24px;font-family:Arial,Helvetica,sans-serif;font-size:14.5px;font-weight:700;color:#fff;text-decoration:none;border-radius:10px">${esc(buttonLabel)}</a></td></tr></table>`
      : '';
    return `<!doctype html><html><head><meta charset="utf-8" /><meta name="viewport" content="width=device-width,initial-scale=1" /><meta name="color-scheme" content="light only" /><style>
body,table,td,p,a,h1,h2,h3{-webkit-text-size-adjust:100%;-ms-text-size-adjust:100%}
img{border:0;outline:none;text-decoration:none}
@media (max-width:600px){.ap-wrap{padding:0 !important}.ap-body{padding:22px 18px !important}}
</style></head>
<body style="margin:0;padding:0;background:#eef1f5;font-family:Arial,Helvetica,sans-serif;color:#25303f">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;font-size:1px;line-height:1px">${esc(preheader || head || '')}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#eef1f5"><tr><td align="center" class="ap-wrap" style="padding:26px 12px">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="width:100%;max-width:600px;border-collapse:separate">
<tr><td style="background:#171b22;border-radius:14px 14px 0 0;padding:18px 26px">
  <table role="presentation" cellpadding="0" cellspacing="0"><tr>
    <td style="padding-right:10px">${logo}</td>
    <td><span style="color:#ffffff;font-size:19px;font-weight:700;letter-spacing:-.2px;font-family:Arial,Helvetica,sans-serif">Asset<span style="color:#25a8f5">pulse</span></span></td>
  </tr></table>
</td></tr>
<tr><td class="ap-body" style="background:#ffffff;border:1px solid #e3e8ef;border-top:0;border-radius:0 0 14px 14px;padding:30px 28px 26px">
  ${head ? `<h1 style="font-family:Arial,Helvetica,sans-serif;font-size:21px;line-height:1.35;font-weight:700;color:#121a26;margin:0 0 18px">${esc(head)}</h1>` : ''}
  <div class="ap-content" style="font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.7;color:#3b4657;word-break:break-word">${blocks}</div>
  ${button}
  ${/\S/.test(sig) ? `<div style="margin:28px 0 0;padding-top:20px;border-top:1px solid #e3e8ef;font-family:Arial,Helvetica,sans-serif;font-size:13.5px;line-height:1.75;color:#5b6b82">${sig}</div>` : ''}
</td></tr>
<tr><td style="padding:18px 8px 4px;text-align:center">
  <p style="margin:0 0 6px;font-family:Arial,Helvetica,sans-serif;font-size:12px;line-height:1.6;color:#7b8494">You are receiving this email because you have an Assetpulse account.</p>
  <p style="margin:0;font-family:Arial,Helvetica,sans-serif;font-size:12px;line-height:1.6;color:#7b8494">Assetpulse · support@assetpulse.com · assetpulse-app.pages.dev</p>
</td></tr>
</table></td></tr></table></body></html>`;
  };

  const refresh = () => {
    const blocks = serialize();
    $('[data-count]').textContent = editor.innerText.trim().length + ' characters';
    const html = shellHtml(blocks, $('[data-headline]').value.trim(), $('[data-btn-label]').value.trim(), $('[data-btn-url]').value.trim(), $('[data-preheader]').value.trim());
    const frame = $('[data-preview]');
    frame.srcdoc = html;
    setTimeout(() => {
      try { frame.style.height = Math.max(620, frame.contentDocument.documentElement.scrollHeight + 16) + 'px'; } catch (_) {}
    }, 60);
  };

  editor.addEventListener('input', refresh);
  ['[data-headline]', '[data-subject]', '[data-preheader]', '[data-btn-label]', '[data-btn-url]', '[data-id-signature]'].forEach((sel) => {
    const el = $(sel);
    if (el) el.addEventListener('input', refresh);
  });

  /* ---------------- templates ---------------- */
  $$('[data-tpl]').forEach((b) => (b.onclick = () => {
    const tpl = TEMPLATES[b.dataset.tpl];
    if (!tpl) return;
    $('[data-headline]').value = tpl.headline;
    $('[data-subject]').value = $('[data-subject]').value || tpl.headline;
    editor.innerHTML = tpl.body.split('\n\n').join('');
    editor.querySelectorAll('p, ul, li').forEach((n) => {
      if (n.tagName === 'P') inline(n, { margin: '0 0 14px', 'line-height': '1.75', 'font-size': '15px', color: '#374151' });
      if (n.tagName === 'UL') inline(n, { margin: '0 0 14px', 'padding-left': '22px' });
      if (n.tagName === 'LI') inline(n, { margin: '0 0 8px' });
    });
    refresh();
  }));

  /* ---------------- audience ---------------- */
  audEl.onchange = () => {
    const v = audEl.value;
    targetEl.disabled = v === 'all';
    targetEl.placeholder = v === 'one' ? '42' : v === 'single' ? 'name@example.com' : 'not needed for this audience';
    if (targetEl.disabled) targetEl.value = '';
  };

  /* ---------------- attachments ---------------- */
  const paintAttachments = () => {
    $('[data-attach-list]').innerHTML = attachments.length
      ? attachments.map((a, i) => `<span class="ms-chip">${esc(a.name)} <button data-del-attach="${i}" style="border:0;background:none;color:#b91c1c;cursor:pointer;font-weight:700">×</button></span>`).join('')
      : '<span class="text-[10.5px] text-muted">No pictures attached.</span>';
    $$('[data-del-attach]').forEach((b) => (b.onclick = () => { attachments.splice(+b.dataset.delAttach, 1); paintAttachments(); }));
  };
  const reload = () => {
    PENDING_DRAFT = {
      html: editor.innerHTML,
      subject: $('[data-subject]').value,
      headline: $('[data-headline]').value,
      preheader: $('[data-preheader]').value,
      btnLabel: $('[data-btn-label]').value,
      btnUrl: $('[data-btn-url]').value,
      aud: audEl.value,
      target: targetEl.value,
      attachments: attachments.slice(),
    };
    renderMailStudio(panel, h);
  };

  if (PENDING_DRAFT) {
    const d = PENDING_DRAFT;
    PENDING_DRAFT = null;
    if (d.html) editor.innerHTML = d.html;
    const setv = (sel, v) => { const el = $(sel); if (el && v !== undefined && v !== null) el.value = v; };
    setv('[data-subject]', d.subject);
    setv('[data-headline]', d.headline);
    setv('[data-preheader]', d.preheader);
    setv('[data-btn-label]', d.btnLabel);
    setv('[data-btn-url]', d.btnUrl);
    if (d.aud) { audEl.value = d.aud; audEl.dispatchEvent(new Event('change')); }
    if (d.target) targetEl.value = d.target;
    if (d.attachments && d.attachments.length) attachments = d.attachments.slice();
  }

  paintAttachments();
  $('[data-attach]').onclick = () => $('[data-file-attach]').click();
  $('[data-file-attach]').onchange = async (e) => {
    const f = e.target.files[0]; e.target.value = '';
    if (!f) return;
    if (attachments.length >= 6) return toast('Six pictures is the maximum for one email.', 'err');
    try {
      const up = await uploadImage(f);
      attachments.push({ id: up.id, url: up.url, name: f.name });
      paintAttachments();
      toast('Picture attached.');
    } catch (err) { toast(err.message, 'err'); }
  };

  /* ---------------- identity form ---------------- */
  $('[data-id-toggle]').onclick = () => $('[data-id-form]').classList.toggle('hidden');
  $$('[data-use-sender]').forEach((b) => (b.onclick = () => { $('[data-id-from]').value = b.dataset.useSender; $('[data-id-reply]').value = b.dataset.useSender; }));
  $('[data-id-accent]').oninput = (e) => { identity.accent = e.target.value; refresh(); };
  $('[data-id-save]').onclick = async (e) => {
    e.currentTarget.disabled = true;
    try {
      const payload = {
        from: $('[data-id-from]').value.trim(),
        fromName: $('[data-id-fromname]').value.trim(),
        replyTo: $('[data-id-reply]').value.trim(),
        replyToName: $('[data-id-replyname]').value.trim(),
        signature: $('[data-id-signature]').value,
        accent: $('[data-id-accent]').value,
      };
      const r = await api('/api/admin/mail/identity', { method: 'POST', body: JSON.stringify(payload) });
      toast(r.message || 'Saved.');
      reload();
    } catch (err) { toast(err.message, 'err'); }
    finally { e.currentTarget.disabled = false; }
  };
  $('[data-autofix]').onclick = async (e) => {
    e.currentTarget.disabled = true;
    try {
      const r = await api('/api/admin/mail/autofix', { method: 'POST' });
      toast(r.message || 'Sender fixed.');
      reload();
    } catch (err) { toast(err.message, 'err'); }
    finally { e.currentTarget.disabled = false; }
  };
  $('[data-add-sender]').onclick = async (e) => {
    const email = $('[data-new-sender]').value.trim();
    if (!email) return;
    e.currentTarget.disabled = true;
    try {
      const r = await api('/api/admin/mail/sender', { method: 'POST', body: JSON.stringify({ email, name: $('[data-id-fromname]').value.trim() || 'Assetpulse' }) });
      toast(r.message || 'Sender added.');
      $('[data-new-sender]').value = '';
    } catch (err) { toast(err.message, 'err'); }
    finally { e.currentTarget.disabled = false; }
  };

  /* ---------------- send ---------------- */
  const payloadFor = () => ({
    audience: audEl.value,
    userId: audEl.value === 'one' ? +targetEl.value : null,
    to: audEl.value === 'single' ? targetEl.value.trim() : null,
    subject: $('[data-subject]').value.trim(),
    headline: $('[data-headline]').value.trim(),
    preheader: $('[data-preheader]').value.trim(),
    blocksHtml: serialize(),
    buttonLabel: $('[data-btn-label]').value.trim(),
    buttonUrl: $('[data-btn-url]').value.trim(),
    signature: $('[data-id-signature]').value,
    attachments: attachments.map((a) => ({ id: a.id, url: a.url, name: a.name })),
  });

  $('[data-test]').onclick = async (e) => {
    const p = payloadFor();
    if (!p.subject) return toast('Add a subject first.', 'err');
    e.currentTarget.disabled = true;
    $('[data-send-state]').textContent = 'Sending test…';
    try {
      const r = await api('/api/admin/mail/test', { method: 'POST', body: JSON.stringify({ subject: p.subject, headline: p.headline, preheader: p.preheader, blocksHtml: p.blocksHtml, buttonLabel: p.buttonLabel, buttonUrl: p.buttonUrl, signature: p.signature }) });
      toast(r.message || 'Test sent.');
      $('[data-send-state]').textContent = 'Test sent — check the inbox.';
    } catch (err) {
      toast(err.message, 'err');
      $('[data-send-state]').textContent = err.message;
    } finally { e.currentTarget.disabled = false; }
  };

  const paintLog = () => {
    $('[data-log]').innerHTML = log.slice(0, 20).map((m) => `<div class="flex flex-wrap items-center justify-between gap-2 py-2 text-[11px]">
      <span class="text-muted">${dateShort(m.created_at)}</span>
      <span class="truncate max-w-[190px]">${esc(m.to_email)}</span>
      <span class="truncate max-w-[220px] text-muted">${esc(m.subject)}</span>
      <span class="${m.status === 'delivered' || m.status === 'opened' ? 'badge-live' : m.status === 'rejected' ? 'badge-warn' : 'badge-on'}">${esc(m.status)}</span>
      ${m.error ? `<span class="w-full text-[10px] text-red-600">${esc(m.error)}</span>` : ''}
    </div>`).join('') || '<p class="py-2 text-[12px] text-muted">No sends yet.</p>';
  };
  paintLog();

  $('[data-sync]').onclick = async (e) => {
    e.currentTarget.disabled = true;
    try {
      const r = await api('/api/admin/email/sync', { method: 'POST' });
      toast(`Reconciled ${r.updated} message(s) against Brevo events.`);
      const em = await api('/api/admin/emails');
      log = em.emails || [];
      paintLog();
    } catch (err) { toast(err.message, 'err'); }
    finally { e.currentTarget.disabled = false; }
  };

  $('[data-send]').onclick = async (e) => {
    const p = payloadFor();
    if (!p.subject) return toast('Add a subject first.', 'err');
    if (!p.blocksHtml.replace(/<[^>]+>/g, '').trim() && !p.buttonLabel) return toast('Write a message first.', 'err');
    const audienceLabel = audEl.options[audEl.selectedIndex].text;
    if (!confirm(`Send “${p.subject}” to: ${audienceLabel}?`)) return;
    e.currentTarget.disabled = true;
    $('[data-send-state]').textContent = 'Sending…';
    try {
      const r = await api('/api/admin/email', { method: 'POST', body: JSON.stringify(p) });
      const msg = `Sent ${r.sent}/${r.total}${r.failed ? ` · ${r.failed} failed` : ''}`;
      toast(msg, r.sent ? 'ok' : 'err');
      $('[data-send-state]').textContent = r.failures?.length ? r.failures[0] : msg;
      const em = await api('/api/admin/emails');
      log = em.emails || [];
      paintLog();
    } catch (err) {
      toast(err.message, 'err');
      $('[data-send-state]').textContent = err.message;
    } finally { e.currentTarget.disabled = false; }
  };

  refresh();
}
