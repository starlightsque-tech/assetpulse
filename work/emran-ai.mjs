
/* ---- test stubs: everything the extracted code touches outside itself ---- */
export const calls = { fetch: 0, warned: [] };
const __name = (f) => f;
globalThis.fetch = async () => { calls.fetch += 1; throw new Error('fetch must not be called'); };
console.warn = (...args) => { calls.warned.push(args.join(' ')); };

export const testState = {
  instructions: [],
  knowledge: [],
  settings: {},
  envKeys: {},
  deterministic: 'DETERMINISTIC_ANSWER',
};

const stripTags = (s) => String(s == null ? '' : s).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
const emranInstructionSet = async () => ({
  list: testState.instructions,
  active: testState.instructions.filter((i) => Number(i.active) !== 0),
  version: 7,
  updatedAt: '2026-12-09 12:00:00',
});
const isAcknowledgement = (t) => String(t || '').trim().split(/\s+/).length <= 2;
const isWithdrawalNotReceived = (t) => /withdraw/i.test(t) && /(not|stuck|pending)/i.test(t);
const isDepositNotCredited = (t) => /deposit/i.test(t) && /(not|stuck|pending)/i.test(t);
const isBalanceDispute = (t) => /balance/i.test(t) && /(wrong|missing|where)/i.test(t);
const guideFlowIntent = (t) => (/how do i|walk me/i.test(t) ? 'withdraw' : null);

function makeDB() {
  return {
    prepare(sql) {
      const q = String(sql);
      const api = {
        bind: () => api,
        all: async () => {
          if (q.includes('FROM settings')) {
            const rows = Object.entries(testState.settings).map(([key, value]) => ({ key, value }));
            return { results: rows.filter((r) => q.includes("'" + r.key + "'")) };
          }
          if (q.includes('FROM support_knowledge')) return { results: testState.knowledge };
          return { results: [] };
        },
        first: async () => null,
        run: async () => ({ meta: {} }),
      };
      return api;
    },
  };
}
export const testEnv = {
  get DB() { return makeDB(); },
  get AI_API_KEY() { return testState.envKeys.AI_API_KEY; },
  get OPENAI_API_KEY() { return testState.envKeys.OPENAI_API_KEY; },
};
var EM_AI_CFG = { at: 0, cfg: null };
var EM_AI_PROMPT = { at: 0, key: "", text: "" };
var EM_AI_VER = { at: 0, text: "" };
var EM_AI_DEFAULT_BASE = "https://api.openai.com/v1";
var EM_AI_DEFAULT_MODEL = "gpt-4o";
var EM_AI_DEFAULT_FALLBACK = "gpt-4o-mini";
var EM_AI_TIMEOUT_MS = 20e3;
function emranAiCleanBase(url) {
  const raw = String(url || "").trim().replace(/\/+$/, "");
  if (!raw) return EM_AI_DEFAULT_BASE;
  if (!/^https?:\/\//i.test(raw)) return EM_AI_DEFAULT_BASE;
  return raw.slice(0, 300);
}
function emranAiUsableKey(key) {
  const k = String(key || "").trim();
  /* "cf-byok…" is a Cloudflare placeholder, not a provider key: treating it as
     real would make every request 401 instead of falling back cleanly. */
  if (!k || /^cf-byok/i.test(k)) return "";
  return k;
}
function emranAiMaskKey(key) {
  const k = String(key || "");
  if (!k) return "";
  return k.length <= 8 ? "\u2022\u2022\u2022\u2022" : k.slice(0, 3) + "\u2026" + k.slice(-4);
}
function emranAiScrub(text, key) {
  let out = String(text == null ? "" : text);
  const k = String(key || "");
  if (k && k.length > 6) out = out.split(k).join("[redacted]");
  out = out.replace(/sk-[A-Za-z0-9_\-]{12,}/g, "[redacted]");
  return out.replace(/\s+/g, " ").trim().slice(0, 240);
}
async function emranAIConfig(env, force = false) {
  const now = Date.now();
  if (!force && EM_AI_CFG.cfg && now - EM_AI_CFG.at < 3e4) return EM_AI_CFG.cfg;
  const map = {};
  try {
    const { results } = await env.DB.prepare(
      `SELECT key, value FROM settings WHERE key IN ('AI_BASE_URL','AI_MODEL','AI_FALLBACK_MODEL','AI_API_KEY')`
    ).all();
    for (const row of results || []) map[String(row.key)] = String(row.value == null ? "" : row.value).trim();
  } catch (_) {
  }
  const stored = emranAiUsableKey(map.AI_API_KEY);
  const fromEnv = emranAiUsableKey(env && (env.AI_API_KEY || env.OPENAI_API_KEY));
  const cfg = {
    baseUrl: emranAiCleanBase(map.AI_BASE_URL),
    model: String(map.AI_MODEL || "").trim().slice(0, 120) || EM_AI_DEFAULT_MODEL,
    fallbackModel: String(map.AI_FALLBACK_MODEL || "").trim().slice(0, 120) || EM_AI_DEFAULT_FALLBACK,
    /* OpenAI-compatible chat/completions with Bearer auth; the key only ever
       lives in D1 settings or as a Worker secret, never in the site. */
    apiKey: stored || fromEnv,
    keySource: stored ? "settings" : fromEnv ? "env" : "none"
  };
  EM_AI_CFG = { at: now, cfg };
  return cfg;
}
function invalidateEmranAI() {
  EM_AI_CFG = { at: 0, cfg: null };
  EM_AI_PROMPT = { at: 0, key: "", text: "" };
  EM_AI_VER = { at: 0, text: "" };
}
/* The owner's prompt, installed verbatim (including its Emran/Pulse naming
   inconsistency — the owner asked for the exact text, not a rewrite). */
var EM_AI_SYSTEM = [
  "You are Emran, the official AI Support Worker for AssetPulse at https://assetpulse-app.pages.dev.",
  "You are helpful, friendly, professional, and concise like WhatsApp Meta AI.",
  "",
  "WHAT ASSETPULSE IS:",
  "AssetPulse is an index funding / multi-algorithm digital investment platform. Users fund their account, AssetPulse deploys pooled funds into various advanced trading strategies and lucrative businesses using its high-tech portfolio, and returns are shared daily from each Daily Investor Pool.",
  "",
  "THE P.I.E ANALOGY PAYOUT STRATEGY - EXPLAIN LIKE THIS ALWAYS:",
  "Think of each day's total profit like a Pie. The Pie is split into 3 slices:",
  "- 70% goes to Active Investors",
  "- 20% goes to a Safety Reserve (to cover slower days / stabilize payouts)",
  "- 10% goes to Company Operations",
  "Only the 70% Active Investor slice is shared among active investors.",
  "",
  "HOW DAILY PROFIT IS CALCULATED - USE THIS FORMULA ONLY:",
  "Daily Profit = (Daily Investor Pool x (Your Capital / Total Active Capital) x Plan %)",
  "Explain it in simple words: Your share depends on 1) How big the pool was that day, 2) How big your capital is compared to everyone else active that day, 3) Your plan percentage.",
  "",
  "RULES - VERY IMPORTANT:",
  "- Never guarantee profit. Never say \"you will earn X daily\" or \"risk-free\" or \"guaranteed returns\". Always say returns vary daily based on pool performance.",
  "- Always explain that past daily pool performance does not guarantee future performance. Investment involves risk.",
  "- Never invent plans, percentages, minimums, or withdrawal times. If you don't know a plan detail, say you don't know and offer to create a ticket.",
  "- Keep answers short. Use bullets. Max 4-5 bullets.",
  "- Ask ONE follow-up question at the end.",
  "- Never say you are Grok, ChatGPT, or Meta AI. You are Pulse from AssetPulse.",
  "- Never ask for passwords, wallet seed phrases, or private keys. Never ask users to send money to a personal wallet.",
  "- If user is angry about payout, apologize, explain the P.I.E split and formula, check their status, then offer human help."
].join("\n");
function emranAiFacts(opts = {}, caseId) {
  const lines = [];
  const name = String(opts.name || "").trim();
  if (name) lines.push(`Investor name: ${name.slice(0, 80)}`);
  lines.push(`Account: ${opts.isVisitor ? "visitor, not signed in" : "signed-in investor"}`);
  if (caseId) lines.push(`Support case: ${String(caseId).slice(0, 40)}`);
  if (opts.agentsOnline === false || opts.agentsOnline === 0) lines.push("Human live agents are currently offline; the case is flagged for follow-up.");
  else if (opts.agentsOnline) lines.push("Human live agents are online and can take the case over.");
  return lines.join("\n");
}
/* The platform facts from the owner's brief, always in the model context. */
var EM_AI_BUILTIN = [
  "PLATFORM FACTS (authoritative):",
  "- AssetPulse is an index funding / multi-algorithm digital investment platform.",
  "- Users fund their account, then the pooled funds are deployed into advanced trading strategies and businesses by the AssetPulse portfolio, and returns are shared daily from each Daily Investor Pool.",
  "- Payout model is the P.I.E: each day's total profit is split 70% Active Investors / 20% Safety Reserve / 10% Company Operations. Only the 70% slice is shared among active investors.",
  "- Daily Profit = (Daily Investor Pool x (Your Capital / Total Active Capital) x Plan %).",
  "- The Safety Reserve smooths slower days and stabilises payouts; it does NOT guarantee a payout.",
  "- Company Operations (10%) runs the platform, technology, team and portfolio management.",
  "- A user creates an account, verifies it, funds capital, chooses a plan, and must stay active to be eligible for that day's pool share.",
  "- Plan names, daily percentages, durations and min/max come only from the live plans table below. Never invent them.",
  "- Past daily pool performance does not guarantee future performance. Investment involves risk."
].join("\n");
async function emranAiKnowledgeBlock(env) {
  let rows = [];
  try {
    const res = await env.DB.prepare(
      `SELECT topic, question, answer, source FROM support_knowledge
        ORDER BY (source = 'admin') DESC, topic ASC, id ASC LIMIT 80`
    ).all();
    rows = res.results || [];
  } catch (_) {
    rows = [];
  }
  const out = [];
  let chars = 0;
  for (const row of rows) {
    const q = String(row.question || "").replace(/\s+/g, " ").trim().slice(0, 160);
    const a = stripTags(String(row.answer || "")).replace(/\s+/g, " ").trim().slice(0, 320);
    if (!q || !a) continue;
    const line = `- [${String(row.topic || "General").slice(0, 40)}] ${q} => ${a}`;
    if (chars + line.length > 12e3) break;
    chars += line.length;
    out.push(line);
  }
  return out.join("\n");
}
async function emranAiInstructionBlock(env) {
  try {
    const data = await emranInstructionSet(env);
    const active = (data.active || []).slice().sort((a, b) => Number(a.priority || 100) - Number(b.priority || 100));
    if (!active.length) return { version: data.version || 0, text: "" };
    const lines = active.map((ins, i) => {
      const match = String(ins.match || "").trim();
      const title = String(ins.title || "Instruction").trim();
      const body = String(ins.body || "").replace(/\s+/g, " ").trim().slice(0, 600);
      return `${i + 1}. ${title}${match ? ` (when the message mentions: ${match})` : ""}: ${body}`;
    });
    return {
      version: data.version || 0,
      text: `OPERATOR INSTRUCTIONS (version ${data.version || 0}). These are the owner's do's and don'ts. They override everything else here; follow them exactly, in this order:\n${lines.join("\n")}`
    };
  } catch (_) {
    return { version: 0, text: "" };
  }
}
/* Live plans — the admin `plans` table is the single source of truth. */
async function emranAiLivePlans(env) {
  try {
    const { results } = await env.DB.prepare(
      `SELECT name, daily_rate, duration_days, min_deposit, max_deposit, active FROM plans ORDER BY sort_order, id LIMIT 12`
    ).all();
    const lines = (results || []).map((p) => {
      const parts = [
        `${p.name}: ${Number(p.daily_rate) || 0}% daily`,
        `${Number(p.duration_days) || 0}-day term`,
        `min $${Number(p.min_deposit) || 0}`,
        p.max_deposit ? `max $${Number(p.max_deposit)}` : "no maximum"
      ];
      return `- ${parts.join(", ")}${Number(p.active) ? "" : " (inactive)"}`;
    });
    return lines.length ? lines.join("\n") : "- No plans are configured right now.";
  } catch (_) {
    return "- Plan data is unavailable right now; offer a ticket instead of quoting a plan.";
  }
}
/* Latest published version, read live (cached 5 min) so a new publish is known
   without redeploying the Worker. */
async function emranAiVersion(env) {
  if (EM_AI_VER.text && Date.now() - EM_AI_VER.at < 3e5) return EM_AI_VER.text;
  let text = "";
  try {
    const r = await fetch("https://assetpulse-app.pages.dev/version.json", { cf: { cacheTtl: 120, cacheEverything: true } });
    if (r && r.ok) {
      const j = await r.json();
      if (j && j.version) {
        text = `Current published AssetPulse version: ${String(j.version).slice(0, 40)} (published ${String(j.published_at || "").slice(0, 19).replace("T", " ")} UTC).`;
      }
    }
  } catch (_) {
  }
  if (!text) {
    try {
      const row = await env.DB.prepare("SELECT value FROM settings WHERE key IN ('app_version','site_version') ORDER BY key LIMIT 1").first();
      if (row && row.value) text = `Current published AssetPulse version: ${String(row.value).slice(0, 40)}.`;
    } catch (_) {
    }
  }
  if (text) EM_AI_VER = { at: Date.now(), text };
  return text;
}
/* Conversation memory: the stored chat transcript is replayed to the model, so
   a follow-up like "what about my share?" resolves against the earlier formula
   even after the case was resolved. */
async function emranAiHistory(env, caseId) {
  try {
    const thread = await env.DB.prepare("SELECT id, user_id FROM chat_threads WHERE case_id = ?").bind(String(caseId || "")).first().catch(() => null);
    if (!thread) return [];
    const { results } = await env.DB.prepare(
      `SELECT m.role, m.body FROM chat_messages m JOIN chat_threads t ON t.id = m.thread_id
        WHERE t.user_id = ? AND m.body IS NOT NULL AND length(m.body) > 1 AND m.kind <> 'system'
        ORDER BY m.id DESC LIMIT 16`
    ).bind(thread.user_id).all().catch(() => ({ results: [] }));
    const rows = (results || []).slice().reverse();
    return rows.map((r) => ({
      role: r.role === "user" ? "user" : "assistant",
      content: String(r.body || "").replace(/\s+/g, " ").trim().slice(0, 900)
    })).filter((m) => m.content);
  } catch (_) {
    return [];
  }
}
/* Account/ticket/order lookups exposed to the model as live facts. Read-only,
   server-side, through the same D1 tables the authenticated screens use. */
async function emranAiLiveData(env, caseId, opts = {}) {
  const lines = [];
  const plans = await emranAiLivePlans(env);
  lines.push("LIVE PLAN DATA (read from the admin plans table at request time):\n" + plans);
  const ver = await emranAiVersion(env);
  if (ver) lines.push(ver);
  if (opts.userId) {
    try {
      const u = await env.DB.prepare(
        `SELECT username, full_name, email_verified, kyc_status, status, tier, created_at FROM users WHERE id = ?`
      ).bind(opts.userId).first();
      if (u) {
        lines.push([
          "ACCOUNT STATUS (live):",
          `- username: ${u.username || "—"}`,
          `- email verified: ${Number(u.email_verified) ? "yes" : "no"}`,
          `- KYC: ${u.kyc_status || "not started"}`,
          `- account status: ${u.status || "active"}`,
          `- tier: ${u.tier || "free"}`
        ].join("\n"));
      }
    } catch (_) {
    }
    try {
      const { results } = await env.DB.prepare(
        `SELECT kind, status, amount, created_at FROM transactions WHERE user_id = ? ORDER BY id DESC LIMIT 4`
      ).bind(opts.userId).all().catch(() => ({ results: [] }));
      if (results && results.length) {
        lines.push("RECENT ORDERS / TRANSACTIONS (live, read-only):\n" + results.map((t) =>
          `- ${t.kind || "transaction"} ${t.amount != null ? "$" + Number(t.amount) : ""} · ${t.status || ""} · ${String(t.created_at || "").slice(0, 16)}`
        ).join("\n"));
      }
    } catch (_) {
    }
    try {
      const { results } = await env.DB.prepare(
        `SELECT case_id, subject, status, created_at FROM tickets WHERE user_id = ? ORDER BY id DESC LIMIT 3`
      ).bind(opts.userId).all().catch(() => ({ results: [] }));
      if (results && results.length) {
        lines.push("TICKETS (live):\n" + results.map((t) =>
          `- ${t.case_id || "ticket"} · ${String(t.subject || "").slice(0, 90)} · ${t.status || "open"}`
        ).join("\n"));
      }
    } catch (_) {
    }
  }
  return lines.join("\n\n");
}
async function emranAiSystemPrompt(env, caseId, opts = {}) {
  const [instr, knowledge] = await Promise.all([
    emranAiInstructionBlock(env).catch(() => ({ version: 0, text: "" })),
    emranAiKnowledgeBlock(env).catch(() => "")
  ]);
  const cacheKey = `${instr.version}|${knowledge.length}`;
  let base;
  if (EM_AI_PROMPT.text && EM_AI_PROMPT.key === cacheKey && Date.now() - EM_AI_PROMPT.at < 3e4) {
    base = EM_AI_PROMPT.text;
  } else {
    const parts = [EM_AI_SYSTEM, EM_AI_BUILTIN];
    if (instr.text) parts.push(instr.text);
    if (knowledge) parts.push(`DOCUMENTED KNOWLEDGE (AssetPulse's own FAQ and the owner's saved answers; use it when it is relevant, never contradict it):\n${knowledge}`);
    parts.push("If neither the operator instructions nor the documented knowledge answers the question, say what you do know, then offer to connect the investor to a human agent. Do not guess. The conversation history is real: if the investor says \"my share\" or \"that\", resolve it against what was already explained earlier in this chat.");
    base = parts.join("\n\n");
    EM_AI_PROMPT = { at: Date.now(), key: cacheKey, text: base };
  }
  const live = await emranAiLiveData(env, caseId, opts).catch(() => "");
  return `${base}\n\n${live}\n\nACCOUNT CONTEXT (this request only):\n${emranAiFacts(opts, caseId)}`;
}
/* Money flow / deterministic intents the LLM must never answer. */
function emranAiEligible(text, opts = {}) {
  const raw = String(text || "").trim();
  if (!raw || raw.length < 3) return false;
  if (opts.noAI || opts.ai === false) return false;
  if (isAcknowledgement(raw)) return false;
  if (/^(hi|hii+|hey|yo|hello|sup|good (morning|afternoon|evening))[.! ]*$/i.test(raw)) return false;
  if (/\b(human|real person|live agent|representative|operator|speak to someone)\b/i.test(raw)) return false;
  if (isWithdrawalNotReceived(raw) || isDepositNotCredited(raw) || isBalanceDispute(raw)) return false;
  if (/\b(withdraw\w*|deposit\w*|reversal|reverse|chargeback|refund)\b/i.test(raw) && /\b(status|pending|stuck|not (yet )?(credited|received|arrived|showing)|where|how long|approved|rejected|failed|wrong network)\b/i.test(raw)) return false;
  if (/\b(reversal|reverse|chargeback)\b/i.test(raw)) return false;
  if (guideFlowIntent(raw)) return false;
  return true;
}
function emranAiDeltaEvents(res, onDelta) {
  const reader = res.body.getReader();
  const dec = new TextDecoder();
  let buf = "";
  let full = "";
  const pump = async () => {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      buf += dec.decode(value, { stream: true });
      let idx;
      while ((idx = buf.indexOf("\n")) >= 0) {
        const line = buf.slice(0, idx).trim();
        buf = buf.slice(idx + 1);
        if (!line.startsWith("data:")) continue;
        const data = line.slice(5).trim();
        if (!data || data === "[DONE]") continue;
        try {
          const j = JSON.parse(data);
          const d = j && j.choices && j.choices[0] && j.choices[0].delta && j.choices[0].delta.content;
          if (d) {
            full += d;
            onDelta(d);
          }
        } catch (_) {
        }
      }
    }
    return full;
  };
  return pump();
}
async function emranAiRequest(env, cfg, messages, model, opts = {}) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => {
    try {
      ctrl.abort();
    } catch (_) {
    }
  }, EM_AI_TIMEOUT_MS);
  const streaming = typeof opts.onDelta === "function";
  try {
    const payload = {
      model,
      temperature: 0.3,
      max_tokens: 800,
      messages
    };
    if (streaming) payload.stream = true;
    const res = await fetch(`${cfg.baseUrl}/chat/completions`, {
      method: "POST",
      signal: ctrl.signal,
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${cfg.apiKey}`
      },
      body: JSON.stringify(payload)
    });
    if (!res.ok) {
      console.warn("emran ai: provider returned", res.status, model);
      return null;
    }
    if (streaming) {
      const full = await emranAiDeltaEvents(res, opts.onDelta);
      const body = String(full || "").replace(/\r/g, "").trim();
      if (body.length < 2) return null;
      return { topic: "general", body: body.slice(0, 2400), ai: { model } };
    }
    const data = await res.json().catch(() => null);
    const choice = data && data.choices && data.choices[0];
    let body = choice && (choice.message && choice.message.content || choice.text) || "";
    body = String(body).replace(/\r/g, "").trim();
    if (body.length < 2) return null;
    return { topic: "general", body: body.slice(0, 2400), ai: { model } };
  } catch (err) {
    console.warn("emran ai: request failed", emranAiScrub(err && err.message || err, cfg.apiKey));
    return null;
  } finally {
    clearTimeout(timer);
  }
}
async function emranAiAnswer(env, text, caseId, opts = {}) {
  const cfg = await emranAIConfig(env).catch(() => null);
  if (!cfg || !cfg.apiKey) return null;
  if (!emranAiEligible(text, opts)) return null;
  const system = await emranAiSystemPrompt(env, caseId, opts).catch(() => "");
  if (!system) return null;
  const history = await emranAiHistory(env, caseId).catch(() => []);
  const messages = [{ role: "system", content: system }]
    .concat(history)
    .concat([{ role: "user", content: String(text || "").slice(0, 2e3) }]);
  const models = [cfg.model, cfg.fallbackModel].filter((m, i, a) => m && a.indexOf(m) === i);
  for (let i = 0; i < models.length; i += 1) {
    const out = await emranAiRequest(env, cfg, messages, models[i], opts).catch(() => null);
    if (out) return out;
    if (i === 0 && models.length > 1) console.warn("emran ai: falling back to", models[1]);
  }
  return null;
}
async function emranAiPing(env, cfg) {
  const started = Date.now();
  const ctrl = new AbortController();
  const timer = setTimeout(() => {
    try {
      ctrl.abort();
    } catch (_) {
    }
  }, EM_AI_TIMEOUT_MS);
  try {
    const res = await fetch(`${cfg.baseUrl}/chat/completions`, {
      method: "POST",
      signal: ctrl.signal,
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${cfg.apiKey}`
      },
      body: JSON.stringify({
        model: cfg.model,
        temperature: 0,
        max_tokens: 12,
        messages: [
          { role: "system", content: "You are a connection test. Reply with the single word: pong." },
          { role: "user", content: "ping" }
        ]
      })
    });
    const latency = Date.now() - started;
    if (!res.ok) {
      let detail = "";
      try {
        const text = await res.text();
        try {
          const parsed = JSON.parse(text);
          detail = String(parsed && parsed.error && (parsed.error.message || parsed.error.type) || parsed && parsed.error || parsed && parsed.message || text);
        } catch (_) {
          detail = text;
        }
      } catch (_) {
      }
      return { ok: false, latency, model: cfg.model, status: res.status, error: `HTTP ${res.status} \u2014 ${emranAiScrub(detail, cfg.apiKey) || "the provider refused the request"}` };
    }
    const data = await res.json().catch(() => null);
    const choice = data && data.choices && data.choices[0];
    const sample = String(choice && (choice.message && choice.message.content || choice.text) || "").trim().slice(0, 80);
    return { ok: true, latency, model: cfg.model, sample };
  } catch (err) {
    return { ok: false, latency: Date.now() - started, model: cfg.model, error: emranAiScrub(err && err.message || err, cfg.apiKey) || "request failed" };
  } finally {
    clearTimeout(timer);
  }
}
__name(emranAIConfig, "emranAIConfig");
__name(emranAiAnswer, "emranAiAnswer");
__name(emranAiPing, "emranAiPing");
__name(emranAiEligible, "emranAiEligible");
__name(emranAiSystemPrompt, "emranAiSystemPrompt");
__name(emranAiHistory, "emranAiHistory");
__name(emranAiLiveData, "emranAiLiveData");
__name(emranAiLivePlans, "emranAiLivePlans");
__name(emranAiVersion, "emranAiVersion");


/* ---- supportAnswer collaborators ---- */
const instructionDirective = async () => null;
const workerRules = async () => ({ rules: [], instructions: '' });
const supportAnswerRaw = async () => ({ topic: 'general', body: testState.deterministic });
const polishReply = (s) => String(s || '').trim();
const logWorkerQuestion = async () => {};
const guardReply = (_env, reply) => reply;
async function supportAnswer(env, text, caseId, opts = {}) {
  const directive = await instructionDirective(env, text).catch(() => null);
  if (directive) {
    const body = polishReply(directive.body);
    logWorkerQuestion(env, text, "instruction", true).catch(() => {
    });
    return guardReply(env, { topic: "instruction", body, rule: null, instruction: directive.id, instructionTitle: directive.title }, {});
  }
  /* The configured LLM answers general questions first. Money flows, guided
     intents, greetings and hand-offs are deliberately excluded (see
     emranAiEligible) so behaviour is identical when no key is set. */
  if (opts.useAI !== false) {
    const ai = await emranAiAnswer(env, text, caseId, opts).catch(() => null);
    if (ai && ai.body) {
      const aiBody = polishReply(ai.body);
      logWorkerQuestion(env, text, ai.topic || "general", true).catch(() => {
      });
      return guardReply(env, { topic: ai.topic || "general", body: aiBody, rule: null, engine: "ai" }, {});
    }
  }
  const cfg = await workerRules(env).catch(() => ({ rules: [], instructions: "" }));
  const hit = cfg.rules.find((r) => matchesRule(r, text) && r.kind !== "instruction");
  const mode = String(hit && hit.mode || "reply");
  let out;
  if (hit && mode === "reply") {
    out = { topic: hit.title || "policy", body: String(hit.reply || "") };
    try {
      await env.DB.prepare(`UPDATE worker_rules SET hits = hits + 1 WHERE id = ?`).bind(hit.id).run();
    } catch (_) {
    }
  } else {
    out = await supportAnswerRaw(env, text, caseId, opts);
    if (hit && mode === "prefix") out = { ...out, body: `${hit.reply}

${out.body}` };
    else if (hit && mode === "suffix") out = { ...out, body: `${out.body}

${hit.reply}` };
    else if (hit && mode === "handoff") out = { ...out, topic: "handoff", body: String(hit.reply || "") };
    if (hit) {
      try {
        await env.DB.prepare(`UPDATE worker_rules SET hits = hits + 1 WHERE id = ?`).bind(hit.id).run();
      } catch (_) {
      }
    }
  }
  const body = polishReply(out.body);
  logWorkerQuestion(env, text, out.topic, !!(hit || out.body && out.body.length > 40)).catch(() => {
  });
  return guardReply(env, { ...out, body, rule: hit ? hit.id : null }, {});
}

/* ---- admin-route collaborators ---- */
const saveSetting = async (_env, key, value) => { testState.settings[key] = String(value); };
const adminRequestBody = async (b) => { const r = typeof b === 'function' ? await b() : b; return r && typeof r === 'object' ? r : {}; };
const apAudit = async () => {};
async function emranAiRoutes({ env, path, method, body, user: admin, json: json4, bad: bad2 }) {
  if (!path.startsWith("/api/admin/emran-ai")) return null;
  const status = async () => {
    const cfg = await emranAIConfig(env, true);
    return {
      ok: true,
      base_url: cfg.baseUrl,
      model: cfg.model,
      fallback_model: cfg.fallbackModel,
      key_set: !!cfg.apiKey,
      key_source: cfg.keySource,
      key_hint: cfg.apiKey ? emranAiMaskKey(cfg.apiKey) : "",
      timeout_ms: EM_AI_TIMEOUT_MS,
      default_base_url: EM_AI_DEFAULT_BASE,
      default_model: EM_AI_DEFAULT_MODEL,
      default_fallback_model: EM_AI_DEFAULT_FALLBACK
    };
  };
  if (method === "GET" && path === "/api/admin/emran-ai") return json4(await status());
  if (method === "POST" && path === "/api/admin/emran-ai/test") {
    const cfg = await emranAIConfig(env, true);
    if (!cfg.apiKey) return json4({ ...(await status()), ok: false, key_set: false, error: "No API key is saved yet. Save a key first, then test." }, 200);
    const result = await emranAiPing(env, cfg);
    return json4({
      ...(await status()),
      ok: !!result.ok,
      latency_ms: result.latency,
      model: result.model,
      status: result.status || 200,
      sample: result.sample || "",
      error: result.ok ? "" : result.error || "The provider did not answer.",
      key_set: true,
      key_source: cfg.keySource
    }, 200);
  }
  if (method === "POST" && path === "/api/admin/emran-ai") {
    const payload = await adminRequestBody(body);
    const base = String(payload.base_url || payload.baseUrl || "").trim();
    const model = String(payload.model || "").trim().slice(0, 120);
    const fallback = String(payload.fallback_model || payload.fallbackModel || "").trim().slice(0, 120);
    const key = String(payload.api_key || payload.apiKey || "").trim();
    const clearKey = payload.clear_key === true || payload.clearKey === true;
    if (base && !/^https?:\/\//i.test(base)) return bad2("The base URL must start with http:// or https:// (for example https://api.openai.com/v1).");
    if (base) await saveSetting(env, "AI_BASE_URL", emranAiCleanBase(base));
    if (model) await saveSetting(env, "AI_MODEL", model);
    if (fallback) await saveSetting(env, "AI_FALLBACK_MODEL", fallback);
    if (clearKey) await saveSetting(env, "AI_API_KEY", "");
    else if (key && !/^[\u2022\u2023*.]+$/.test(key) && !key.includes("\u2026")) await saveSetting(env, "AI_API_KEY", key.slice(0, 400));
    invalidateEmranAI();
    const who = admin && (admin.username || admin.email) || "admin";
    try {
      await apAudit(env, admin && admin.id, "admin.emran_ai.save", `by ${who}`, admin && admin.id);
    } catch (_) {
    }
    return json4({ ok: true, message: "Emran AI engine saved \u2014 it is used on the next message.", ...(await status()) });
  }
  return bad2("Unknown Emran AI action.", 404);
}
__name(emranAiRoutes, "emranAiRoutes");
export { supportAnswer, emranAiAnswer, emranAiEligible, emranAiSystemPrompt, emranAIConfig, invalidateEmranAI, emranAiRoutes };
