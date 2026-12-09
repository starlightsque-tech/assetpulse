/* Assetpulse — Admin → Train Emran
   The operator's brain-training desk. Everything here writes into the same
   brain the support worker and the Telegram bot answer from:

     • Save & Train Emran        → POST /api/admin/brain {action:'train'}
     • Fix a failed answer       → POST /api/admin/brain {action:'fix'}
     • Delete a training         → POST /api/admin/brain {action:'delete-learning'}
     • Disable / Enable          → the rule is removed from the live brain and
                                   kept in a server-side "disabled" register, so
                                   Enable puts exactly the same answer back.
     • Upload a .txt file        → every pair is trained one by one.
     • Strict Mode               → POST /api/admin/brain {action:'settings'}

   The page reuses the console's own cards and fields — no new design language. */

import { api, toast, esc } from './app.js?v=60';

const CATEGORIES = ['Deposit', 'Withdrawal', 'Plans', 'Login', 'Bonus', 'Security', 'General'];
const LANGUAGES = ['English', 'Pidgin'];
const DISABLED_KEY = 'brain_disabled';
const DEFAULT_INBOX = 'assetpulse-zite@hotmail.com';

const splitTopic = (topic) => {
  const raw = String(topic || 'General');
  const parts = raw.split('·').map((s) => s.trim());
  const category = CATEGORIES.find((c) => c.toLowerCase() === (parts[0] || '').toLowerCase()) || 'General';
  const language = (parts[1] || '').toLowerCase() === 'pidgin' ? 'Pidgin' : 'English';
  return { category, language };
};
const makeTopic = (category, language) => `${category}${language === 'Pidgin' ? ' · Pidgin' : ''}`;

/* Parse a training file. Accepts the three formats operators actually send:
     Q: question            question | answer          question
     A: answer                                          answer
   blank line between pairs. */
export function parseTrainingFile(text) {
  const clean = String(text || '').replace(/\r\n?/g, '\n').trim();
  if (!clean) return [];
  const pairs = [];
  const push = (q, a) => {
    const question = String(q || '').replace(/^\s*(?:\d+[.)]|[-*])\s*/, '').trim();
    const answer = String(a || '').trim();
    if (question && answer) pairs.push({ question, answer });
  };

  // "question | answer" lines
  const pipeLines = clean.split('\n').filter((l) => /\|/.test(l));
  if (pipeLines.length && pipeLines.length >= clean.split(/\n\s*\n/).length) {
    pipeLines.forEach((l) => {
      const i = l.indexOf('|');
      push(l.slice(0, i), l.slice(i + 1));
    });
    if (pairs.length) return pairs;
  }

  // Q:/A: blocks
  const blocks = clean.split(/\n\s*\n/);
  blocks.forEach((block) => {
    const qm = block.match(/(?:^|\n)\s*(?:Q|Question)\s*[:.-]\s*([\s\S]*?)(?=\n\s*(?:A|Answer)\s*[:.-]|$)/i);
    const am = block.match(/(?:^|\n)\s*(?:A|Answer)\s*[:.-]\s*([\s\S]*)$/i);
    if (qm && am) { push(qm[1], am[1]); return; }
    const lines = block.split('\n').filter((l) => l.trim());
    if (lines.length >= 2) push(lines[0], lines.slice(1).join('\n'));
  });
  return pairs;
}

function injectStyles() {
  if (document.getElementById('te-styles')) return;
  const st = document.createElement('style');
  st.id = 'te-styles';
  st.textContent = `
  .te-switch{width:46px;height:26px;border-radius:999px;background:#cbd5e1;border:0;position:relative;flex:0 0 auto;cursor:pointer;transition:background .18s ease}
  .te-switch span{position:absolute;top:3px;left:3px;width:20px;height:20px;border-radius:999px;background:#fff;box-shadow:0 1px 3px rgba(15,23,42,.28);transition:left .18s ease}
  .te-switch.on{background:#16a34a}
  .te-switch.on span{left:23px}
  .te-pill{display:inline-flex;align-items:center;gap:4px;border-radius:999px;padding:2px 8px;font-size:10px;font-weight:600}
  .te-pill.cat{background:#eef4ff;color:#1a6def}
  .te-pill.lang{background:#f1f5f9;color:#475569}
  .te-pill.off{background:#fef3c7;color:#92400e}
  .te-row{display:flex;align-items:flex-start;justify-content:space-between;gap:8px;padding:10px 0;border-bottom:1px solid var(--line,#e5e7eb)}
  .te-row:last-child{border-bottom:0}
  .te-drop{border:1.5px dashed #c7d2e0;border-radius:14px;padding:14px;text-align:center;background:#f8fafc;cursor:pointer}
  .te-drop.hot{border-color:#1a6def;background:#eef5ff}
  .te-big{min-height:110px}
  `;
  document.head.appendChild(st);
}

export async function renderTrainEmran(panel) {
  injectStyles();

  const state = {
    learnings: [],
    failed: [],
    stats: {},
    strict: true,
    inbox: DEFAULT_INBOX,
    disabled: [],
    search: '',
    draft: { id: null, question: '', answer: '', category: 'Deposit', language: 'English' },
    fixDraft: {},
    upload: { name: '', pairs: [], busy: false, done: 0 },
    busy: false,
    notice: '',
  };

  const stat = (label, value, tone) => `<div class="rounded-xl border border-line bg-white p-3">
    <div class="text-[10px] uppercase tracking-wide text-muted">${esc(label)}</div>
    <div class="display text-[19px] font-bold ${tone || 'text-ink'}">${esc(String(value))}</div></div>`;

  async function load() {
    const [brain, settings] = await Promise.all([
      api('/api/admin/brain'),
      api('/api/admin/settings').catch(() => ({ settings: [] })),
    ]);
    state.stats = brain.stats || {};
    state.learnings = brain.learnings || [];
    state.failed = brain.failed || [];
    state.strict = state.stats.strict == null ? true : !!state.stats.strict;
    state.inbox = state.stats.inbox || DEFAULT_INBOX;
    const row = (settings.settings || []).find((s) => s.key === DISABLED_KEY);
    try { state.disabled = row && row.value ? JSON.parse(row.value) : []; } catch (_) { state.disabled = []; }
    if (!Array.isArray(state.disabled)) state.disabled = [];
  }

  const allTrainings = () => {
    const live = state.learnings.map((l) => ({ ...l, enabled: true }));
    const off = state.disabled.map((l) => ({ ...l, enabled: false, hits: 0, source: l.source || 'disabled' }));
    return [...live, ...off];
  };

  const filtered = () => {
    const q = state.search.trim().toLowerCase();
    if (!q) return allTrainings();
    return allTrainings().filter((t) => `${t.question} ${t.answer} ${t.topic || ''} ${t.category || ''}`.toLowerCase().includes(q));
  };

  const total = () => allTrainings().length;
  const fixedCount = () => {
    if (state.stats.fixed != null) return state.stats.fixed;
    const fromFailed = (state.failed || []).filter((f) => f.status && f.status !== 'open').length;
    const fromLearn = state.learnings.filter((l) => /fix|failed/i.test(String(l.source || ''))).length;
    return Math.max(fromFailed, fromLearn);
  };
  const accuracy = () => {
    if (state.stats.solvedPct != null) return Math.round(Number(state.stats.solvedPct) || 0);
    const answers = Number(state.stats.answers || 0);
    const open = Number(state.stats.openFailed || 0);
    if (!answers) return 100;
    return Math.max(0, Math.min(100, Math.round(((answers - open) / answers) * 100)));
  };

  /* ----------------------------------------------------------- actions */

  async function post(action, payload) {
    return api('/api/admin/brain', { method: 'POST', body: JSON.stringify({ action, ...payload }) });
  }

  async function saveDisabledRegister() {
    await api('/api/admin/settings', {
      method: 'POST',
      body: JSON.stringify({ key: DISABLED_KEY, value: JSON.stringify(state.disabled) }),
    });
  }

  async function saveTraining() {
    const d = state.draft;
    const q = d.question.trim();
    const a = d.answer.trim();
    if (!q || !a) { toast('Write both the question and the correct answer.', 'err'); return; }
    if (state.busy) return;
    state.busy = true; paint();
    try {
      if (d.id) {
        // editing an existing rule: drop the old one so the new wording wins
        const old = allTrainings().find((t) => String(t.id) === String(d.id));
        try { await post('delete-learning', { id: +d.id }); } catch (_) {}
        if (old && old.enabled === false) {
          state.disabled = state.disabled.filter((x) => String(x.id) !== String(d.id));
          try { await saveDisabledRegister(); } catch (_) {}
        }
      }
      const r = await post('train', {
        question: q,
        answer: a,
        topic: makeTopic(d.category, d.language),
      });
      state.notice = r.message || 'Emran learned it. It now answers this exact question first.';
      toast(state.notice);
      state.draft = { id: null, question: '', answer: '', category: d.category, language: d.language };
      await load();
    } catch (err) { toast(err.message, 'err'); }
    state.busy = false; paint();
  }

  async function disableTraining(row) {
    if (!confirm('Disable this training? Emran will stop using this answer until you enable it again.')) return;
    try {
      await post('delete-learning', { id: +row.id });
      state.disabled = state.disabled.filter((x) => String(x.id) !== String(row.id));
      state.disabled.push({ id: row.id, question: row.question, answer: row.answer, topic: row.topic || '', source: 'disabled', disabled_at: new Date().toISOString() });
      await saveDisabledRegister();
      toast('Training disabled.');
      await load(); paint();
    } catch (err) {
      /* never lose an answer because the register could not be written */
      try { await post('train', { question: row.question, answer: row.answer, topic: row.topic || '' }); } catch (_) {}
      toast('Could not disable safely, so the training was kept. ' + err.message, 'err');
      try { await load(); paint(); } catch (_) {}
    }
  }

  async function enableTraining(row) {
    try {
      await post('train', { question: row.question, answer: row.answer, topic: row.topic || '' });
      state.disabled = state.disabled.filter((x) => String(x.id) !== String(row.id));
      try { await saveDisabledRegister(); } catch (_) {}
      toast('Training enabled — Emran is using it again.');
      await load(); paint();
    } catch (err) { toast(err.message, 'err'); }
  }

  async function deleteTraining(row) {
    if (!confirm('Delete this training for good?')) return;
    try {
      if (row.enabled !== false) await post('delete-learning', { id: +row.id });
      state.disabled = state.disabled.filter((x) => String(x.id) !== String(row.id));
      try { await saveDisabledRegister(); } catch (_) {}
      toast('Training deleted.');
      if (String(state.draft.id) === String(row.id)) state.draft = { id: null, question: '', answer: '', category: 'Deposit', language: 'English' };
      await load(); paint();
    } catch (err) { toast(err.message, 'err'); }
  }

  async function setStrict(next) {
    state.strict = next;
    paint();
    try {
      await post('settings', { strict: next, inbox: state.inbox || DEFAULT_INBOX });
      toast(next ? 'Strict Mode ON — Emran will hand over instead of guessing.' : 'Strict Mode off — Emran may ask a clarifying question.');
    } catch (err) {
      state.strict = !next;
      paint();
      toast(err.message, 'err');
    }
  }

  async function fixFailed(row) {
    const answer = String(state.fixDraft[row.id] || '').trim();
    if (!answer) { toast('Type the correct answer first.', 'err'); return; }
    try {
      const r = await post('fix', {
        failedId: +row.id,
        question: row.question || '',
        answer,
        topic: row.topic || 'General',
      });
      toast(r.message || 'Fixed — Emran learned the correct answer.');
      delete state.fixDraft[row.id];
      await load(); paint();
    } catch (err) { toast(err.message, 'err'); }
  }

  async function importFile() {
    if (!state.upload.pairs.length || state.upload.busy) return;
    state.upload.busy = true; state.upload.done = 0; paint();
    const d = state.draft;
    for (const pair of state.upload.pairs) {
      try {
        await post('train', { question: pair.question, answer: pair.answer, topic: makeTopic(d.category, d.language) });
        state.upload.done += 1;
      } catch (_) { /* keep going — report what landed at the end */ }
      paint();
    }
    state.upload.busy = false;
    const done = state.upload.done;
    state.notice = `Imported ${done} of ${state.upload.pairs.length} Q&A pairs.`;
    toast(state.notice);
    state.upload = { name: '', pairs: [], busy: false, done: 0 };
    await load(); paint();
  }

  /* ------------------------------------------------------------- paint */

  function paint() {
    const list = filtered();
    const d = state.draft;
    const pct = accuracy();
    const offCount = state.disabled.length;
    const openFailed = state.failed.filter((f) => !f.status || f.status === 'open');

    panel.innerHTML = `
    <div class="space-y-3">
      <div class="card p-4">
        <div class="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h2 class="display text-[15px] font-bold">Train Emran</h2>
            <p class="mt-1 text-[11px] leading-relaxed text-muted">This is Emran's brain. Anything you save here is used <b>first</b> on the very next question — it overrides the old answer for the same question, in the web chat and the Telegram bot.</p>
          </div>
          <div class="flex gap-1">
            <button class="btn btn-ghost btn-sm" data-refresh>Refresh</button>
            <a class="btn btn-ghost btn-sm" href="/admin?tab=brain">Brain Box</a>
          </div>
        </div>
        <div class="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
          ${stat('Total trainings', total())}
          ${stat('Failed fixed', fixedCount(), 'text-green')}
          ${stat('Accuracy', pct + '%', pct >= 80 ? 'text-green' : 'text-amber-600')}
          ${stat('Disabled', offCount, offCount ? 'text-amber-600' : 'text-muted')}
        </div>
        ${state.notice ? `<div class="mt-3 rounded-lg bg-[#e7f8f0] px-3 py-2 text-[11px] text-[#0f7a52]">${esc(state.notice)}</div>` : ''}
      </div>

      <div class="card p-4">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div class="min-w-0">
            <h3 class="display text-[13px] font-bold">Strict Mode</h3>
            <p class="mt-0.5 text-[10.5px] leading-relaxed text-muted">When ON, Emran never guesses. If the question is not in the brain or the FAQs it says <i>“I want to give you correct info, let me forward to human team”</i> and opens a ticket.</p>
          </div>
          <div class="flex items-center gap-2">
            <span class="text-[11px] font-semibold ${state.strict ? 'text-green' : 'text-muted'}" data-strict-label>${state.strict ? 'ON' : 'OFF'}</span>
            <button class="te-switch ${state.strict ? 'on' : ''}" data-strict role="switch" aria-checked="${state.strict}" aria-label="Strict Mode"><span></span></button>
          </div>
        </div>
      </div>

      <div class="card p-4" id="te-train-form">
        <div class="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h3 class="display text-[13px] font-bold">${d.id ? 'Edit training' : 'Train Emran — paste question and correct answer'}</h3>
            <p class="mt-1 text-[10.5px] text-muted">${d.id ? 'Saving replaces the old answer for this question.' : 'Type it exactly the way an investor would ask it.'}</p>
          </div>
          ${d.id ? '<button class="btn btn-ghost btn-sm" data-cancel-edit>Cancel edit</button>' : ''}
        </div>
        <div class="mt-2 grid gap-2 sm:grid-cols-2">
          <div class="sm:col-span-2">
            <label class="field-label" for="te-q">Question</label>
            <textarea class="field te-big text-[12px]" id="te-q" data-f="question" placeholder="e.g. My deposit is not showing after I sent crypto">${esc(d.question)}</textarea>
          </div>
          <div class="sm:col-span-2">
            <label class="field-label" for="te-a">Correct answer</label>
            <textarea class="field te-big text-[12px]" id="te-a" data-f="answer" placeholder="Write the exact answer Emran must give…">${esc(d.answer)}</textarea>
          </div>
          <div>
            <label class="field-label" for="te-cat">Category</label>
            <select class="field" id="te-cat" data-f="category">${CATEGORIES.map((c) => `<option value="${c}" ${d.category === c ? 'selected' : ''}>${c}</option>`).join('')}</select>
          </div>
          <div>
            <label class="field-label" for="te-lang">Language</label>
            <select class="field" id="te-lang" data-f="language">${LANGUAGES.map((l) => `<option value="${l}" ${d.language === l ? 'selected' : ''}>${l}</option>`).join('')}</select>
          </div>
        </div>
        <div class="mt-3 flex flex-wrap items-center gap-2">
          <button class="btn btn-blue" data-save ${state.busy ? 'disabled' : ''}>${state.busy ? 'Training…' : d.id ? 'Save & retrain Emran' : 'Save & Train Emran'}</button>
          <span class="text-[10.5px] text-muted">Used on the very next question.</span>
        </div>
      </div>

      <div class="card p-4">
        <h3 class="display text-[13px] font-bold">Upload training file</h3>
        <p class="mt-1 text-[10.5px] leading-relaxed text-muted">Drop a .txt with your Q&amp;A. Accepted: <b>Q:</b>/<b>A:</b> pairs, <b>question | answer</b> lines, or a question line followed by its answer — one blank line between pairs. Category and language above are applied to every pair.</p>
        <input type="file" accept=".txt,text/plain" data-file hidden />
        <div class="te-drop mt-2" data-drop>
          <div class="text-[12px] font-semibold">${state.upload.name ? esc(state.upload.name) : 'Tap to choose a .txt file'}</div>
          <div class="mt-0.5 text-[10.5px] text-muted">${state.upload.pairs.length ? `${state.upload.pairs.length} Q&A pairs found` : 'or drop the file here'}</div>
        </div>
        ${state.upload.pairs.length ? `<div class="mt-2 max-h-[180px] overflow-y-auto rounded-lg border border-line">
          ${state.upload.pairs.slice(0, 40).map((p, i) => `<div class="border-b border-line px-2 py-1.5 text-[10.5px] ${i === state.upload.done - 1 ? 'bg-[#e7f8f0]' : ''}">
            <b>${esc(p.question.slice(0, 90))}</b><div class="text-muted">${esc(p.answer.slice(0, 110))}</div></div>`).join('')}
          ${state.upload.pairs.length > 40 ? `<div class="px-2 py-1.5 text-[10px] text-muted">…and ${state.upload.pairs.length - 40} more</div>` : ''}
        </div>` : ''}
        <div class="mt-2 flex flex-wrap items-center gap-2">
          <button class="btn btn-dark btn-sm" data-import ${state.upload.busy || !state.upload.pairs.length ? 'disabled' : ''}>${state.upload.busy ? `Training ${state.upload.done}/${state.upload.pairs.length}…` : `Train Emran on ${state.upload.pairs.length || 0} answer${state.upload.pairs.length === 1 ? '' : 's'}`}</button>
          ${state.upload.pairs.length ? '<button class="btn btn-ghost btn-sm" data-clear-file>Clear</button>' : ''}
        </div>
      </div>

      <div class="card p-4">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 class="display text-[13px] font-bold">All trainings</h3>
            <p class="text-[10.5px] text-muted">${total()} total · ${state.learnings.length} live · ${offCount} disabled</p>
          </div>
          <div class="w-full sm:w-[260px]">
            <input class="field text-[11.5px]" data-search placeholder="Search question, answer, category…" value="${esc(state.search)}" />
          </div>
        </div>
        <div class="mt-2">
          ${list.length ? list.map((t) => {
            const meta = splitTopic(t.topic);
            return `<div class="te-row ${t.enabled === false ? 'opacity-70' : ''}">
              <div class="min-w-0 flex-1">
                <div class="flex flex-wrap items-center gap-1.5">
                  <span class="te-pill cat">${esc(meta.category)}</span>
                  <span class="te-pill lang">${esc(meta.language)}</span>
                  ${t.enabled === false ? '<span class="te-pill off">disabled</span>' : ''}
                  ${t.hits ? `<span class="text-[9.5px] text-muted">used ${t.hits}×</span>` : ''}
                </div>
                <div class="mt-1 text-[11.5px] font-semibold">${esc(t.question)}</div>
                <div class="mt-0.5 text-[10.5px] leading-relaxed text-muted">${esc(String(t.answer || '').slice(0, 190))}${String(t.answer || '').length > 190 ? '…' : ''}</div>
              </div>
              <div class="flex shrink-0 flex-wrap justify-end gap-1">
                <button class="btn btn-ghost btn-sm" data-edit="${esc(t.id)}">Edit</button>
                ${t.enabled === false
                  ? `<button class="btn btn-ghost btn-sm text-green" data-enable="${esc(t.id)}">Enable</button>`
                  : `<button class="btn btn-ghost btn-sm" data-disable="${esc(t.id)}">Disable</button>`}
                <button class="btn btn-ghost btn-sm text-red-600" data-del="${esc(t.id)}">Delete</button>
              </div>
            </div>`;
          }).join('') : '<p class="py-3 text-[11.5px] text-muted">No training matches that search.</p>'}
        </div>
      </div>

      <div class="card p-4">
        <div class="flex items-center justify-between gap-2">
          <div>
            <h3 class="display text-[13px] font-bold">Failed answers</h3>
            <p class="text-[10.5px] text-muted">Questions investors rated 👎 or that Emran could not answer. Fix one and it becomes a training instantly.</p>
          </div>
          <span class="badge-warn">${openFailed.length} open</span>
        </div>
        <div class="mt-2 space-y-2">
          ${state.failed.length ? state.failed.map((f) => `<div class="rounded-xl border border-line p-3 ${f.status && f.status !== 'open' ? 'opacity-70' : ''}">
            <div class="text-[11.5px] font-semibold">${esc(f.question || 'Message')}</div>
            <div class="mt-0.5 text-[10.5px] text-muted">${esc(String(f.answer || '').slice(0, 240))}</div>
            <div class="mt-1 flex flex-wrap items-center gap-2 text-[10px] text-muted">
              <span>@${esc(f.username || 'user')}</span>
              <span>${esc(f.created_at || '')}</span>
              <span class="${!f.status || f.status === 'open' ? 'text-amber-600' : 'text-green'}">${esc(f.status || 'open')}</span>
            </div>
            ${!f.status || f.status === 'open' ? `<div class="mt-2">
              <textarea class="field text-[11px]" rows="2" data-fix="${esc(f.id)}" placeholder="Type the correct answer Emran should have given…">${esc(state.fixDraft[f.id] || '')}</textarea>
              <div class="mt-1 flex gap-2">
                <button class="btn btn-blue btn-sm" data-fix-save="${esc(f.id)}">Save & teach Emran</button>
                <button class="btn btn-ghost btn-sm" data-dismiss="${esc(f.id)}">Dismiss</button>
              </div>
            </div>` : ''}
          </div>`).join('') : '<p class="text-[11.5px] text-muted">No failed answers. Emran is doing well. 👍</p>'}
        </div>
      </div>
    </div>`;

    /* ---- wiring ---- */
    panel.querySelector('[data-refresh]').onclick = async () => { state.notice = ''; try { await load(); paint(); } catch (err) { toast(err.message, 'err'); } };
    panel.querySelector('[data-strict]').onclick = () => setStrict(!state.strict);

    panel.querySelectorAll('[data-f]').forEach((el) => {
      el.oninput = () => { state.draft[el.dataset.f] = el.value; };
      el.onchange = () => { state.draft[el.dataset.f] = el.value; };
    });
    panel.querySelector('[data-save]').onclick = saveTraining;
    const cancelEdit = panel.querySelector('[data-cancel-edit]');
    if (cancelEdit) cancelEdit.onclick = () => { state.draft = { id: null, question: '', answer: '', category: state.draft.category, language: state.draft.language }; paint(); };

    const search = panel.querySelector('[data-search]');
    search.oninput = () => {
      state.search = search.value;
      const pos = search.selectionStart;
      paint();
      const s2 = panel.querySelector('[data-search]');
      if (s2) { s2.focus(); try { s2.setSelectionRange(pos, pos); } catch (_) {} }
    };

    panel.querySelectorAll('[data-edit]').forEach((b) => (b.onclick = () => {
      const row = allTrainings().find((t) => String(t.id) === b.dataset.edit);
      if (!row) return;
      const meta = splitTopic(row.topic);
      state.draft = { id: row.id, question: row.question || '', answer: row.answer || '', category: meta.category, language: meta.language };
      paint();
      const form = panel.querySelector('#te-train-form');
      if (form) form.scrollIntoView({ block: 'start', behavior: 'smooth' });
    }));
    panel.querySelectorAll('[data-disable]').forEach((b) => (b.onclick = () => {
      const row = allTrainings().find((t) => String(t.id) === b.dataset.disable);
      if (row) disableTraining(row);
    }));
    panel.querySelectorAll('[data-enable]').forEach((b) => (b.onclick = () => {
      const row = allTrainings().find((t) => String(t.id) === b.dataset.enable);
      if (row) enableTraining(row);
    }));
    panel.querySelectorAll('[data-del]').forEach((b) => (b.onclick = () => {
      const row = allTrainings().find((t) => String(t.id) === b.dataset.del);
      if (row) deleteTraining(row);
    }));

    const fileInput = panel.querySelector('[data-file]');
    const drop = panel.querySelector('[data-drop]');
    const readFile = (file) => {
      if (!file) return;
      if (!/\.txt$/i.test(file.name) && !/^text\//.test(file.type)) { toast('Please choose a .txt file.', 'err'); return; }
      const reader = new FileReader();
      reader.onload = () => {
        const pairs = parseTrainingFile(String(reader.result || ''));
        if (!pairs.length) { toast('No Q&A pairs found in that file.', 'err'); return; }
        state.upload = { name: file.name, pairs, busy: false, done: 0 };
        paint();
      };
      reader.readAsText(file);
    };
    drop.onclick = () => fileInput.click();
    fileInput.onchange = (e) => readFile(e.target.files && e.target.files[0]);
    drop.ondragover = (e) => { e.preventDefault(); drop.classList.add('hot'); };
    drop.ondragleave = () => drop.classList.remove('hot');
    drop.ondrop = (e) => { e.preventDefault(); drop.classList.remove('hot'); readFile(e.dataTransfer.files && e.dataTransfer.files[0]); };
    const importBtn = panel.querySelector('[data-import]');
    if (importBtn) importBtn.onclick = importFile;
    const clearFile = panel.querySelector('[data-clear-file]');
    if (clearFile) clearFile.onclick = () => { state.upload = { name: '', pairs: [], busy: false, done: 0 }; paint(); };

    panel.querySelectorAll('[data-fix]').forEach((el) => (el.oninput = () => { state.fixDraft[el.dataset.fix] = el.value; }));
    panel.querySelectorAll('[data-fix-save]').forEach((b) => (b.onclick = () => {
      const row = state.failed.find((f) => String(f.id) === b.dataset.fixSave);
      if (row) fixFailed(row);
    }));
    panel.querySelectorAll('[data-dismiss]').forEach((b) => (b.onclick = async () => {
      try { await post('dismiss-failed', { id: +b.dataset.dismiss }); toast('Dismissed.'); await load(); paint(); }
      catch (err) { toast(err.message, 'err'); }
    }));
  }

  try {
    await load();
    paint();
  } catch (err) {
    panel.innerHTML = `<div class="card p-4 text-[12px] text-red-600">${esc(err.message)}</div>`;
  }
}
