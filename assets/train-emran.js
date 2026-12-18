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

import { api, toast, esc } from './app.js?v=62';

const CATEGORIES = ['Deposit', 'Withdrawal', 'Plans', 'Login', 'Bonus', 'Security', 'General'];
const LANGUAGES = ['English', 'Pidgin'];
const DISABLED_KEY = 'brain_disabled';
const DEFAULT_INBOX = 'assetpulse-zite@hotmail.com';

/* Provider presets. The Worker's live chain is Groq primary → Cerebras
   automatic backup (both keys are Worker secrets); the fields below are the
   legacy single-provider D1 config, kept so ops can override everything.
   Every preset speaks the OpenAI chat/completions shape with Bearer auth. */
const AI_PRESETS = [
  { id: 'groq', label: 'Groq (primary, default)', base: 'https://api.groq.com/openai/v1', model: 'openai/gpt-oss-120b', fallback: 'openai/gpt-oss-20b', hint: 'openai/gpt-oss-120b (primary), openai/gpt-oss-20b (fallback) — Groq API keys start with gsk_' },
  { id: 'cerebras', label: 'Cerebras (automatic backup)', base: 'https://api.cerebras.ai/v1', model: 'gpt-oss-120b', fallback: 'qwen-3.8-27b', hint: 'gpt-oss-120b (primary), qwen-3.8-27b (fallback) — used automatically when Groq is down' },
  { id: 'openai', label: 'OpenAI', base: 'https://api.openai.com/v1', model: 'gpt-4o', fallback: 'gpt-4o-mini', hint: 'gpt-4o (primary), gpt-4o-mini (fallback)' },
  { id: 'grok', label: 'Grok / xAI', base: 'https://api.x.ai/v1', model: 'grok-4', fallback: 'grok-3-mini', hint: 'grok-4, grok-3-mini' },
  { id: 'openrouter', label: 'OpenRouter', base: 'https://openrouter.ai/api/v1', model: 'openai/gpt-4o-mini', hint: 'vendor/model ids' },
  { id: 'deepseek', label: 'DeepSeek', base: 'https://api.deepseek.com/v1', model: 'deepseek-chat', hint: 'deepseek-chat, deepseek-reasoner' },
  { id: 'custom', label: 'Custom', base: '', model: '', hint: 'any OpenAI-compatible /chat/completions' },
];
const presetFor = (base) => {
  const b = String(base || '').toLowerCase();
  if (b.includes('groq.com')) return 'groq';
  if (b.includes('cerebras.ai')) return 'cerebras';
  if (b.includes('x.ai')) return 'grok';
  if (b.includes('openrouter')) return 'openrouter';
  if (b.includes('deepseek')) return 'deepseek';
  if (b.includes('openai.com')) return 'openai';
  return b ? 'custom' : 'groq';
};
/* One phrase for every failure: the server's message plus the HTTP status. */
const errText = (err) => {
  const msg = String((err && err.message) || 'Request failed.').trim();
  const status = err && err.status ? ` (HTTP ${err.status})` : '';
  return `${msg}${status}`;
};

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
  .te-pill.ok{background:#dcfce7;color:#15803d}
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
    /* Emran's do's and don'ts — the `emran_instructions` rows the live prompt reads */
    instr: [],
    instrVersion: 0,
    instrDraft: { id: null, title: '', body: '', match: '', priority: 100, active: true },
    instrBusy: false,
    /* the AI engine settings (key is write-only — never echoed back) */
    ai: null,
    aiKey: '',
    aiBusy: false,
    aiTest: null,
    aiPreset: 'groq',
    aiError: '',
    /* CrewAI bridge health + the LLM it is actually using */
    crewai: null,
    crewaiBusy: false,
    crewaiTest: null,
  };

  const stat = (label, value, tone) => `<div class="rounded-xl border border-line bg-white p-3">
    <div class="text-[10px] uppercase tracking-wide text-muted">${esc(label)}</div>
    <div class="display text-[19px] font-bold ${tone || 'text-ink'}">${esc(String(value))}</div></div>`;

  async function load() {
    const [brain, settings, instr, ai] = await Promise.all([
      api('/api/admin/brain'),
      api('/api/admin/settings').catch(() => ({ settings: [] })),
      api('/api/admin/emran-instructions').catch((err) => ({ __err: err })),
      api('/api/admin/emran-ai').catch((err) => ({ __err: err })),
    ]);
    state.stats = brain.stats || {};
    state.learnings = brain.learnings || [];
    state.failed = brain.failed || [];
    state.strict = state.stats.strict == null ? true : !!state.stats.strict;
    state.inbox = state.stats.inbox || DEFAULT_INBOX;
    if (instr && !instr.__err) {
      state.instr = instr.instructions || [];
      state.instrVersion = instr.version || 0;
    } else {
      state.instr = [];
      state.instrError = instr && instr.__err ? instr.__err.message : '';
    }
    if (ai && !ai.__err) {
      const primaryP = (ai.providers || []).find((p) => p.primary) || (ai.providers || []).find((p) => p.name === ai.primary_provider);
      state.ai = {
        base_url: (primaryP && primaryP.base_url) || ai.base_url || 'https://api.groq.com/openai/v1',
        model: (primaryP && primaryP.model) || ai.model || 'openai/gpt-oss-120b',
        fallback_model: (primaryP && primaryP.fallback_model) || ai.fallback_model || 'openai/gpt-oss-20b',
        key_set: !!ai.key_set,
        key_source: ai.key_source || 'none',
        hint: ai.key_hint || '',
        default_base_url: ai.default_base_url || 'https://api.groq.com/openai/v1',
        default_model: ai.default_model || 'openai/gpt-oss-120b',
        providers: ai.providers || [],
        primary_provider: ai.primary_provider || 'groq',
        fault_provider: ai.fault_provider || 'none',
        crewai: ai.crewai || null,
      };
      state.crewai = ai.crewai || null;
      state.aiPreset = presetFor(state.ai.base_url);
    } else {
      state.ai = null;
      state.aiError = ai && ai.__err ? ai.__err.message : '';
    }
    const row = (settings.settings || []).find((s) => s.key === DISABLED_KEY);
    try { state.disabled = row && row.value ? JSON.parse(row.value) : []; } catch (_) { state.disabled = []; }
    if (!Array.isArray(state.disabled)) state.disabled = [];
  }

  async function reloadInstructions() {
    const d = await api('/api/admin/emran-instructions');
    state.instr = d.instructions || [];
    state.instrVersion = d.version || 0;
    state.instrError = '';
  }

  async function saveInstruction() {
    const d = state.instrDraft;
    const title = String(d.title || '').trim();
    const body = String(d.body || '').trim();
    if (!title) { toast('Give the instruction a short title (for example: Never quote a payout date).', 'err'); return; }
    if (!body) { toast('Write what Emran must do or must never do.', 'err'); return; }
    if (state.instrBusy) return;
    state.instrBusy = true; state.instrError = ''; paint();
    try {
      const r = await api('/api/admin/emran-instructions', {
        method: 'POST',
        body: JSON.stringify({
          id: d.id ? +d.id : 0,
          title,
          body,
          match: String(d.match || '').trim(),
          priority: Number.isFinite(Number(d.priority)) ? Number(d.priority) : 100,
          active: d.active !== false,
        }),
      });
      state.instrDraft = { id: null, title: '', body: '', match: '', priority: d.priority, active: true };
      state.instrError = '';
      toast(r.message || 'Instruction saved — Emran follows it on the next message.');
      await reloadInstructions();
    } catch (err) {
      state.instrError = `Instruction was NOT saved: ${errText(err)}`;
      toast(state.instrError, 'err');
    } finally {
      /* the button is only ever disabled while the request is in flight */
      state.instrBusy = false;
    }
    paint();
  }

  async function instructAction(payload, okText) {
    try {
      const r = await api('/api/admin/emran-instructions', { method: 'POST', body: JSON.stringify(payload) });
      state.instrError = '';
      toast(r.message || okText || 'Saved.');
      await reloadInstructions();
      paint();
    } catch (err) {
      state.instrError = `${okText || 'Change'} failed: ${errText(err)}`;
      toast(state.instrError, 'err');
      paint();
    }
  }

  async function moveInstruction(row, dir) {
    const ids = state.instr.map((x) => +x.id);
    const at = ids.indexOf(+row.id);
    const to = at + dir;
    if (at < 0 || to < 0 || to >= ids.length) return;
    ids.splice(to, 0, ids.splice(at, 1)[0]);
    /* reorder rewrites priority 10,20,30… so the list order is the prompt order */
    await instructAction({ action: 'reorder', ids }, 'Order saved.');
  }

  async function deleteInstruction(row) {
    if (!confirm(`Delete the instruction “${row.title}”? Emran stops following it immediately.`)) return;
    await instructAction({ action: 'delete', id: +row.id }, 'Instruction deleted.');
    if (String(state.instrDraft.id) === String(row.id)) state.instrDraft = { id: null, title: '', body: '', match: '', priority: 100, active: true };
  }

  async function saveAI() {
    if (!state.ai || state.aiBusy) return;
    state.aiBusy = true; state.aiTest = null; state.aiError = ''; paint();
    try {
      const payload = { base_url: state.ai.base_url, model: state.ai.model, fallback_model: state.ai.fallback_model || '' };
      if (state.aiPreset === 'groq' || state.aiPreset === 'cerebras') payload.primary_provider = state.aiPreset;
      if (state.aiKey.trim()) payload.api_key = state.aiKey.trim();
      const r = await api('/api/admin/emran-ai', { method: 'POST', body: JSON.stringify(payload) });
      state.aiKey = '';
      toast(r.message || 'Emran AI engine saved.');
      await load();
    } catch (err) {
      state.aiError = `AI engine was NOT saved: ${errText(err)}`;
      toast(state.aiError, 'err');
    } finally {
      state.aiBusy = false;
    }
    paint();
  }

  async function testCrewAI() {
    if (state.crewaiBusy) return;
    state.crewaiBusy = true;
    state.crewaiTest = { state: 'running' };
    paint();
    try {
      const r = await api('/api/admin/emran-ai/crewai/test', { method: 'POST', body: JSON.stringify({}) });
      state.crewai = r.crewai || state.crewai;
      state.crewaiTest = r.ok
        ? { state: 'ok', message: r.message || 'CrewAI bridge is reachable.' }
        : { state: 'err', message: r.message || 'CrewAI bridge did not answer.' };
      toast(state.crewaiTest.message, r.ok ? 'ok' : 'err');
    } catch (err) {
      state.crewaiTest = { state: 'err', message: errText(err) };
      toast(`CrewAI test failed: ${errText(err)}`, 'err');
    } finally {
      state.crewaiBusy = false;
    }
    paint();
  }

  async function testAI(provider) {
    if (!state.ai || state.aiBusy) return;
    state.aiBusy = true;
    state.aiTest = { state: 'running', provider: provider || 'auto' }; paint();
    try {
      const r = await api('/api/admin/emran-ai/test', { method: 'POST', body: JSON.stringify({ provider: provider || 'auto' }) });
      const first = (r.results || []).find((x) => x.ok) || (r.results || [])[0] || {};
      state.aiTest = r.ok
        ? { state: 'ok', latency: r.latency_ms, model: r.model, sample: r.sample || '', status: r.status || 200, provider: first.provider || provider || 'auto' }
        : { state: 'err', error: r.error || 'The provider did not answer.', status: r.status || 0, provider: first.provider || provider || 'auto' };
      toast(r.ok ? `Connected — answered in ${r.latency_ms} ms.` : `Test failed (${r.status ? 'HTTP ' + r.status : 'no answer'}): ${r.error || 'the provider refused the request'}`, r.ok ? 'ok' : 'err');
    } catch (err) {
      state.aiTest = { state: 'err', error: errText(err), status: err.status || 0 };
      toast(`Test failed: ${errText(err)}`, 'err');
    } finally {
      state.aiBusy = false;
    }
    paint();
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
    if (!panel || !document.body.contains(panel)) return;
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

      <div class="card p-4" id="te-ai-engine">
        <div class="flex flex-wrap items-start justify-between gap-2">
          <div class="min-w-0">
            <h3 class="display text-[13px] font-bold">Emran AI engine</h3>
            <p class="mt-1 text-[10.5px] leading-relaxed text-muted">CrewAI is Emran's primary answer engine and runs on Cloudflare Workers AI. The settings below are the native fallback engine used only if the bridge is unreachable. Money flows (deposit/withdrawal review, reversal, guided steps) never use either model.</p>
          </div>
          <span class="te-pill ${state.crewai && state.crewai.reachable ? 'ok' : 'off'}">${state.crewai && state.crewai.reachable ? 'CrewAI online' : 'CrewAI offline'}</span>
        </div>
        ${(() => {
          const c = state.crewai;
          const providerLabel = c && c.provider === 'workers-ai' ? 'Cloudflare Workers AI' : (c && c.provider ? String(c.provider) : 'not reported');
          const reach = c && c.reachable === true;
          return `<div class="mt-3 rounded-xl border border-line bg-page/40 p-3" id="te-crewai">
            <div class="flex flex-wrap items-start justify-between gap-2">
              <div class="min-w-0">
                <div class="text-[11.5px] font-bold">CrewAI bridge · Emran support worker</div>
                <p class="mt-0.5 text-[10.5px] leading-relaxed text-muted">${c && c.url_set ? `Connected to <b>${esc(c.url_hint || 'bridge')}</b> · LLM: <b>${esc(providerLabel)}</b>${c.model ? ` · <code>${esc(c.model)}</code>` : ''}` : 'The bridge URL is not configured on the app Worker yet.'}</p>
              </div>
              <span class="te-pill ${reach ? 'ok' : 'off'}">${reach ? 'reachable' : (c && c.reachable === false ? 'unreachable' : 'not checked')}</span>
            </div>
            <div class="mt-1.5 flex flex-wrap items-center gap-2 text-[10px] text-muted">
              <span>secret: <b>${c && c.secret_set ? 'set' : 'missing'}</b></span>
              ${c && c.service ? `<span>service: <b>${esc(c.service)}</b></span>` : ''}
              ${c && c.checked_at ? `<span>checked: ${esc(String(c.checked_at).replace('T', ' ').slice(0, 19))} UTC</span>` : ''}
            </div>
            <div class="mt-2 flex flex-wrap items-center gap-2">
              <button class="btn btn-ghost btn-sm" data-crewai-test ${state.crewaiBusy ? 'disabled' : ''}>${state.crewaiBusy ? 'Testing…' : 'Test CrewAI bridge'}</button>
              ${state.crewaiTest ? `<span class="text-[10.5px] ${state.crewaiTest.state === 'ok' ? 'text-green' : state.crewaiTest.state === 'err' ? 'text-[#b42318]' : 'text-muted'}">${esc(state.crewaiTest.message || '')}</span>` : ''}
            </div>
          </div>`;
        })()}
        <div class="mt-4 flex flex-wrap items-start justify-between gap-2">
          <div class="min-w-0">
            <h4 class="display text-[12px] font-bold">Native fallback engine</h4>
            <p class="mt-0.5 text-[10px] leading-relaxed text-muted">Used only when the CrewAI bridge is unavailable. Any OpenAI-compatible <code>/chat/completions</code> provider works.</p>
          </div>
          <span class="te-pill ${state.ai && state.ai.key_set ? 'ok' : 'off'}">${state.ai && state.ai.key_set ? 'key set' : 'no key — rules only'}</span>
        </div>
        ${!state.ai ? `<div class="mt-3 rounded-lg bg-[#fef3c7] px-3 py-2 text-[11px] text-[#92400e]">AI settings could not be loaded${state.aiError ? `: ${esc(state.aiError)}` : ''}. Emran still answers from the rule engine.</div>` : `
        <div class="mt-2 grid gap-2 sm:grid-cols-2">
          <div class="sm:col-span-2">
            <label class="field-label" for="te-ai-preset">Provider</label>
            <select class="field text-[12px]" id="te-ai-preset" data-ai-preset>
              ${AI_PRESETS.map((p) => `<option value="${p.id}" ${state.aiPreset === p.id ? 'selected' : ''}>${p.label}</option>`).join('')}
            </select>
            <p class="mt-1 text-[10px] text-muted">Choosing a provider fills the base URL and a suggested model. You still paste your own key.</p>
          </div>
          <div>
            <label class="field-label" for="te-ai-base">Base URL</label>
            <input class="field text-[12px]" id="te-ai-base" data-ai="base_url" placeholder="https://api.groq.com/openai/v1" value="${esc(state.ai.base_url)}" />
          </div>
          <div>
            <label class="field-label" for="te-ai-model">Model</label>
            <input class="field text-[12px]" id="te-ai-model" data-ai="model" placeholder="llama-3.3-70b-versatile" value="${esc(state.ai.model)}" />
            <p class="mt-1 text-[10px] text-muted">${esc((AI_PRESETS.find((p) => p.id === state.aiPreset) || AI_PRESETS[0]).hint || '')}</p>
          </div>
          <div>
            <label class="field-label" for="te-ai-fallback">Fallback model</label>
            <input class="field text-[12px]" id="te-ai-fallback" data-ai="fallback_model" placeholder="openai/gpt-oss-20b" value="${esc(state.ai.fallback_model || '')}" />
            <p class="mt-1 text-[10px] text-muted">Used when the primary model is unavailable or rate-limited.</p>
          </div>
          <div class="sm:col-span-2">
            <label class="field-label" for="te-ai-key">API key <span class="text-muted">(write-only)</span></label>
            <input class="field text-[12px]" id="te-ai-key" data-ai="api_key" type="password" autocomplete="new-password" spellcheck="false" placeholder="${state.ai.key_set ? 'A key is saved — paste a new one to replace it' : 'Paste the provider API key'}" value="${esc(state.aiKey)}" />
            <p class="mt-1 text-[10px] leading-relaxed text-muted">${state.ai.key_set ? `Key set (${esc(state.ai.key_source === 'env' ? 'from the server environment' : 'saved in settings')}${state.ai.hint ? `, ${esc(state.ai.hint)}` : ''}). It is never shown again.` : 'No key saved. Paste one and press Save to switch Emran onto the model.'}</p>
          </div>
        </div>
        ${state.ai.providers && state.ai.providers.length ? `<div class="mt-4 overflow-x-auto rounded-xl border border-line">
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
              ${state.ai.providers.map((p) => {
                const down = p.state === 'down';
                const active = p.state === 'active';
                const cls = down ? 'bg-[#fdecea] text-[#b42318]' : active ? 'bg-[#e7f8f0] text-[#0f7a52]' : 'bg-[#f1f5f9] text-[#475569]';
                return `<tr class="border-t border-line align-top ${active ? 'bg-[#f4fbf8]' : ''}">
                  <td class="px-2.5 py-2"><b>${esc(p.name)}</b>${p.primary ? ' <span class="te-pill ok">primary</span>' : ''}${p.faulted ? ' <span class="te-pill off">fault injected</span>' : ''}<div class="text-[9.5px] text-muted">${esc(p.base_url || '')}</div></td>
                  <td class="px-2.5 py-2">${esc(p.model || '')}<div class="text-[9.5px] text-muted">fallback: ${esc(p.fallback_model || '—')}</div></td>
                  <td class="px-2.5 py-2">${p.key_set ? `<b>set</b><div class="text-[9.5px] text-muted">${esc(p.key_hint || '')}</div>` : '<span class="text-[#b42318]">missing</span>'}</td>
                  <td class="px-2.5 py-2"><span class="inline-block rounded-full px-2 py-0.5 font-bold ${cls}">${esc(p.state)}</span>${down && p.cooldown_until ? `<div class="text-[9.5px] text-muted">until ${esc(String(p.cooldown_until).slice(11, 19))} UTC</div>` : ''}${down && p.last_error ? `<div class="text-[9.5px] text-[#b42318]">${esc(String(p.last_error).slice(0, 90))}</div>` : ''}</td>
                  <td class="px-2.5 py-2">${p.latency_ms ? esc(String(p.latency_ms)) + ' ms' : '—'}<div class="text-[9.5px] text-muted">${esc(p.last_ok_at ? 'ok ' + String(p.last_ok_at).slice(11, 19) + ' UTC' : 'not tested')}</div></td>
                  <td class="px-2.5 py-2"><button class="btn btn-ghost btn-sm" data-ai-provider-test="${esc(p.name)}" ${state.aiBusy ? 'disabled' : ''}>Test</button></td>
                </tr>`;
              }).join('')}
            </tbody>
          </table>
        </div>` : ''}
        ${state.aiError ? `<div class="mt-2 rounded-lg bg-[#fdecea] px-3 py-2 text-[11px] text-[#b42318]">${esc(state.aiError)}</div>` : ''}
        <div class="mt-3 flex flex-wrap items-center gap-2">
          <button class="btn btn-blue" data-ai-save ${state.aiBusy ? 'disabled' : ''}>${state.aiBusy ? 'Working…' : 'Save AI engine'}</button>
          <button class="btn btn-ghost" data-ai-test ${state.aiBusy ? 'disabled' : ''}>Test connection</button>
          <span class="text-[10.5px] text-muted">Test sends a single “ping” to the provider.</span>
        </div>
        ${state.aiTest ? `<div class="mt-2 rounded-lg px-3 py-2 text-[11px] ${state.aiTest.state === 'ok' ? 'bg-[#e7f8f0] text-[#0f7a52]' : state.aiTest.state === 'err' ? 'bg-[#fdecea] text-[#b42318]' : 'bg-[#eef4ff] text-[#1a6def]'}">${
          state.aiTest.state === 'running' ? 'Testing the provider…'
            : state.aiTest.state === 'ok' ? `${esc(String(state.aiTest.provider || 'auto').toUpperCase())} connected — model <b>${esc(state.aiTest.model || '')}</b> answered in <b>${esc(String(state.aiTest.latency))} ms</b>${state.aiTest.sample ? ` (“${esc(String(state.aiTest.sample).slice(0, 60))}”)` : ''}.`
              : `Test failed — ${esc(String(state.aiTest.error || '').slice(0, 220))}`
        }</div>` : ''}`}
      </div>

      <div class="card p-4" id="te-instructions">
        <div class="flex flex-wrap items-start justify-between gap-2">
          <div class="min-w-0">
            <h3 class="display text-[13px] font-bold">Do's &amp; don'ts for Emran</h3>
            <p class="mt-1 text-[10.5px] leading-relaxed text-muted">Standing instructions every reply must obey — the highest authority in Emran's prompt, above the FAQs and the learned answers. Order matters: the list is applied top to bottom. Example: <i>“Never quote a payout date. Tell the investor the payout team confirms it.”</i></p>
          </div>
          <span class="te-pill ${state.instr.length ? 'ok' : 'off'}">${state.instr.length} saved · v${esc(String(state.instrVersion || 0))}</span>
        </div>
        ${state.instrError ? `<div class="mt-2 rounded-lg bg-[#fdecea] px-3 py-2 text-[11px] text-[#b42318]">${esc(state.instrError)}</div>` : ''}
        <div class="mt-3 rounded-xl border border-line bg-page/40 p-3">
          <div class="text-[11.5px] font-bold">${state.instrDraft.id ? 'Edit instruction' : 'Add an instruction'}</div>
          <div class="mt-2 grid gap-2 sm:grid-cols-2">
            <div class="sm:col-span-2">
              <label class="field-label" for="te-ins-title">Title</label>
              <input class="field text-[12px]" id="te-ins-title" data-ins="title" maxlength="120" placeholder="e.g. Never quote a payout date" value="${esc(state.instrDraft.title)}" />
            </div>
            <div class="sm:col-span-2">
              <label class="field-label" for="te-ins-body">Instruction (what Emran must do / must never do)</label>
              <textarea class="field text-[12px]" id="te-ins-body" data-ins="body" rows="3" maxlength="4000" placeholder="Write the rule exactly as Emran must follow it…">${esc(state.instrDraft.body)}</textarea>
            </div>
            <div>
              <label class="field-label" for="te-ins-match">Only when the message mentions <span class="text-muted">(optional, comma separated)</span></label>
              <input class="field text-[12px]" id="te-ins-match" data-ins="match" maxlength="300" placeholder="payout, withdrawal date" value="${esc(state.instrDraft.match)}" />
            </div>
            <div>
              <label class="field-label" for="te-ins-priority">Priority <span class="text-muted">(lower = earlier)</span></label>
              <input class="field text-[12px] numeric" id="te-ins-priority" data-ins="priority" type="number" min="1" max="9999" step="1" value="${esc(String(state.instrDraft.priority == null ? 100 : state.instrDraft.priority))}" />
            </div>
          </div>
          <div class="mt-2 flex flex-wrap items-center gap-2">
            <button class="btn btn-dark btn-sm" data-ins-save ${state.instrBusy ? 'disabled' : ''}>${state.instrBusy ? 'Saving…' : state.instrDraft.id ? 'Save instruction' : 'Add instruction'}</button>
            ${state.instrDraft.id ? '<button class="btn btn-ghost btn-sm" data-ins-cancel>Cancel edit</button>' : ''}
            <span class="text-[10px] text-muted">Live on Emran's next message.</span>
          </div>
        </div>
        <div class="mt-2">
          ${state.instr.length ? state.instr.map((ins, i) => `<div class="te-row ${Number(ins.active) === 1 ? '' : 'opacity-60'}">
            <div class="min-w-0 flex-1">
              <div class="flex flex-wrap items-center gap-1.5">
                <span class="te-pill lang">#${i + 1}</span>
                <span class="te-pill cat">priority ${esc(String(ins.priority == null ? 100 : ins.priority))}</span>
                ${Number(ins.active) === 1 ? '<span class="te-pill ok">active</span>' : '<span class="te-pill off">paused</span>'}
                ${ins.match ? `<span class="te-pill lang">only: ${esc(String(ins.match).slice(0, 60))}</span>` : ''}
              </div>
              <div class="mt-1 text-[11.5px] font-semibold">${esc(ins.title)}</div>
              <div class="mt-0.5 text-[10.5px] leading-relaxed text-muted">${esc(String(ins.body || '').slice(0, 200))}${String(ins.body || '').length > 200 ? '…' : ''}</div>
              <div class="mt-0.5 text-[9.5px] text-muted">${ins.updated_by ? `by ${esc(ins.updated_by)} · ` : ''}${esc(ins.updated_at || '')}</div>
            </div>
            <div class="flex shrink-0 flex-wrap justify-end gap-1">
              <button class="btn btn-ghost btn-sm" data-ins-up="${esc(String(ins.id))}" ${i === 0 ? 'disabled' : ''} title="Move up">↑</button>
              <button class="btn btn-ghost btn-sm" data-ins-down="${esc(String(ins.id))}" ${i === state.instr.length - 1 ? 'disabled' : ''} title="Move down">↓</button>
              <button class="btn btn-ghost btn-sm" data-ins-edit="${esc(String(ins.id))}">Edit</button>
              <button class="btn btn-ghost btn-sm ${Number(ins.active) === 1 ? '' : 'text-green'}" data-ins-toggle="${esc(String(ins.id))}">${Number(ins.active) === 1 ? 'Disable' : 'Enable'}</button>
              <button class="btn btn-ghost btn-sm text-red-600" data-ins-del="${esc(String(ins.id))}">Delete</button>
            </div>
          </div>`).join('') : '<p class="py-3 text-[11.5px] text-muted">No instructions yet. Add the first do or don\'t above — until then Emran follows the FAQs and trained answers only.</p>'}
        </div>
      </div>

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

    /* ---- AI engine ---- */
    panel.querySelectorAll('[data-ai]').forEach((el) => {
      const f = el.dataset.ai;
      if (f === 'base_url') return; /* wired with the preset above */
      el.oninput = () => {
        if (f === 'api_key') state.aiKey = el.value;
        else if (state.ai) state.ai[f] = el.value;
      };
    });
    const aiPreset = panel.querySelector('[data-ai-preset]');
    if (aiPreset) aiPreset.onchange = () => {
      state.aiPreset = aiPreset.value;
      const p = AI_PRESETS.find((x) => x.id === state.aiPreset);
      if (p && p.id !== 'custom') {
        state.ai.base_url = p.base;
        state.ai.model = p.model;
        state.ai.fallback_model = p.fallback || '';
        const b = panel.querySelector('#te-ai-base');
        const m = panel.querySelector('#te-ai-model');
        const fb = panel.querySelector('#te-ai-fallback');
        if (b) b.value = p.base;
        if (m) m.value = p.model;
        if (fb) fb.value = p.fallback || '';
      }
      mapBaseToPreset();
    };
    const mapBaseToPreset = () => {
      const b = panel.querySelector('#te-ai-base');
      if (!b) return;
      b.oninput = () => {
        state.ai.base_url = b.value;
        const sel = panel.querySelector('[data-ai-preset]');
        state.aiPreset = presetFor(b.value);
        if (sel) sel.value = state.aiPreset;
      };
    };
    mapBaseToPreset();
    const crewaiTest = panel.querySelector('[data-crewai-test]');
    if (crewaiTest) crewaiTest.onclick = testCrewAI;
    const aiSave = panel.querySelector('[data-ai-save]');
    if (aiSave) aiSave.onclick = saveAI;
    const aiTest = panel.querySelector('[data-ai-test]');
    if (aiTest) aiTest.onclick = () => testAI('auto');
    panel.querySelectorAll('[data-ai-provider-test]').forEach((b) => {
      b.onclick = () => testAI(b.dataset.aiProviderTest);
    });

    /* ---- do's and don'ts ---- */
    panel.querySelectorAll('[data-ins]').forEach((el) => {
      el.oninput = () => { state.instrDraft[el.dataset.ins] = el.value; };
      el.onchange = () => { state.instrDraft[el.dataset.ins] = el.value; };
    });
    const insSave = panel.querySelector('[data-ins-save]');
    if (insSave) insSave.onclick = saveInstruction;
    const insCancel = panel.querySelector('[data-ins-cancel]');
    if (insCancel) insCancel.onclick = () => { state.instrDraft = { id: null, title: '', body: '', match: '', priority: 100, active: true }; paint(); };
    panel.querySelectorAll('[data-ins-edit]').forEach((b) => (b.onclick = () => {
      const row = state.instr.find((x) => String(x.id) === b.dataset.insEdit);
      if (!row) return;
      state.instrDraft = {
        id: row.id, title: row.title || '', body: row.body || '', match: row.match || '',
        priority: row.priority == null ? 100 : row.priority, active: Number(row.active) === 1,
      };
      paint();
      const form = panel.querySelector('#te-instructions');
      if (form) form.scrollIntoView({ block: 'start', behavior: 'smooth' });
    }));
    panel.querySelectorAll('[data-ins-toggle]').forEach((b) => (b.onclick = () => {
      const row = state.instr.find((x) => String(x.id) === b.dataset.insToggle);
      if (!row) return;
      instructAction({ action: 'toggle', id: +row.id, active: Number(row.active) === 1 ? 0 : 1 });
    }));
    panel.querySelectorAll('[data-ins-del]').forEach((b) => (b.onclick = () => {
      const row = state.instr.find((x) => String(x.id) === b.dataset.insDel);
      if (row) deleteInstruction(row);
    }));
    panel.querySelectorAll('[data-ins-up]').forEach((b) => (b.onclick = () => {
      const row = state.instr.find((x) => String(x.id) === b.dataset.insUp);
      if (row) moveInstruction(row, -1);
    }));
    panel.querySelectorAll('[data-ins-down]').forEach((b) => (b.onclick = () => {
      const row = state.instr.find((x) => String(x.id) === b.dataset.insDown);
      if (row) moveInstruction(row, 1);
    }));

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
