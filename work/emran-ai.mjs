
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
const crewBridgeStatus = async () => ({ url_set: false, url_hint: '', secret_set: false, reachable: null, status: 0, checked_at: null });
const crewAccountStatus = async () => ({ ok: false });
const crewEscalate = async () => ({ ok: false });
const crewNativeTurn = async () => null;
const crewBridgeConfig = () => ({ url: '', secret: '' });
const crewBridgeCall = async () => null;
const crewBridgeEligible = () => false;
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
  get GROQ_API_KEY() { return testState.envKeys.GROQ_API_KEY; },
  get CEREBRAS_API_KEY() { return testState.envKeys.CEREBRAS_API_KEY; },
  get OPENAI_API_KEY() { return testState.envKeys.OPENAI_API_KEY; },
};
var EM_AI_CFG = { at: 0, cfg: null };
var EM_AI_PROMPT = { at: 0, key: "", text: "" };
var EM_AI_VER = { at: 0, text: "" };
var EM_AI_DEFAULT_BASE = "https://api.openai.com/v1";
var EM_AI_DEFAULT_MODEL = "gpt-4o";
var EM_AI_DEFAULT_FALLBACK = "gpt-4o-mini";
var EM_AI_TIMEOUT_MS = 2e4;
var EM_AI_PROVIDERS = [
  {
    name: "groq",
    baseUrl: "https://api.groq.com/openai/v1",
    keyEnv: "GROQ_API_KEY",
    model: "openai/gpt-oss-120b",
    fallbackModel: "openai/gpt-oss-20b"
  },
  {
    name: "cerebras",
    baseUrl: "https://api.cerebras.ai/v1",
    keyEnv: "CEREBRAS_API_KEY",
    model: "gpt-oss-120b",
    fallbackModel: "qwen-3.8-27b"
  },
  {
    name: "cloudflare",
    baseUrl: "",
    keyEnv: "CLOUDFLARE_API_TOKEN",
    model: "@cf/meta/llama-3.3-70b-instruct-fp8-fast",
    fallbackModel: "@cf/meta/llama-3.1-8b-instruct"
  }
];
var EM_AI_CF_BASE_PREFIX = "https://api.cloudflare.com/client/v4/accounts/";
function emranAiCloudflareBase(env) {
  const acct = String(env && env.CLOUDFLARE_ACCOUNT_ID || "").trim();
  const tok = emranAiUsableKey(env && env.CLOUDFLARE_API_TOKEN);
  if (!acct || !tok) return "";
  return `${EM_AI_CF_BASE_PREFIX}${acct}/ai/v1`;
}
var EM_AI_HEALTH_KEY = "AI_PROVIDER_HEALTH";
var EM_AI_HEALTH = { at: 0, data: null };
var EM_AI_MIN_BACKOFF_MS = 6e4;
var EM_AI_MAX_BACKOFF_MS = 3e5;
function emranAiHealthShape() {
  const out = { updated_at: (/* @__PURE__ */ new Date()).toISOString() };
  for (const p of EM_AI_PROVIDERS) {
    out[p.name] = { state: "standby", cooldown_until: 0, last_error: "", last_ok_at: "", latency_ms: 0, fails: 0 };
  }
  return out;
}
function emranAiHealthMerge(raw) {
  const base = emranAiHealthShape();
  if (!raw || typeof raw !== "object") return base;
  for (const p of EM_AI_PROVIDERS) {
    const v = raw[p.name];
    if (!v || typeof v !== "object") continue;
    base[p.name] = {
      state: v.state === "down" || v.state === "active" ? v.state : "standby",
      cooldown_until: Number(v.cooldown_until) || 0,
      last_error: String(v.last_error || "").slice(0, 240),
      last_ok_at: String(v.last_ok_at || "").slice(0, 40),
      latency_ms: Number(v.latency_ms) || 0,
      fails: Number(v.fails) || 0
    };
  }
  base.updated_at = String(raw.updated_at || base.updated_at).slice(0, 40);
  return base;
}
async function emranAiHealthGet(env, force = false) {
  const now = Date.now();
  if (!force && EM_AI_HEALTH.data && now - EM_AI_HEALTH.at < 5e3) return EM_AI_HEALTH.data;
  let raw = null;
  try {
    const row = await env.DB.prepare("SELECT value FROM settings WHERE key = ?").bind(EM_AI_HEALTH_KEY).first();
    if (row && row.value) raw = JSON.parse(String(row.value));
  } catch (_) {
  }
  const data = emranAiHealthMerge(raw);
  EM_AI_HEALTH = { at: now, data };
  return data;
}
async function emranAiHealthSave(env, data) {
  data.updated_at = (/* @__PURE__ */ new Date()).toISOString();
  EM_AI_HEALTH = { at: Date.now(), data };
  try {
    await saveSetting(env, EM_AI_HEALTH_KEY, JSON.stringify(data));
  } catch (_) {
  }
}
function emranAiHealthState(health, name, now) {
  const h = health && health[name];
  if (!h) return "standby";
  if (h.state === "down" && Number(h.cooldown_until) > now) return "down";
  return h.state === "active" ? "active" : "standby";
}
function emranAiCleanBase(url) {
  const raw = String(url || "").trim().replace(/\/+$/, "");
  if (!raw) return EM_AI_DEFAULT_BASE;
  if (!/^https?:\/\//i.test(raw)) return EM_AI_DEFAULT_BASE;
  return raw.slice(0, 300);
}
function emranAiUsableKey(key) {
  const k = String(key || "").trim();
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
  const fromEnv = emranAiUsableKey(env && (env.AI_API_KEY || env.OPENAI_API_KEY || env.OPEN_AI_KEY));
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
  EM_AI_HEALTH = { at: 0, data: null };
}
async function emranAiProviderSettings(env) {
  const out = { primary: "groq", fault: "none" };
  try {
    const { results } = await env.DB.prepare(
      `SELECT key, value FROM settings WHERE key IN ('AI_PRIMARY_PROVIDER','AI_FAULT_PROVIDER')`
    ).all();
    for (const row of results || []) {
      if (row.key === "AI_PRIMARY_PROVIDER") out.primary = String(row.value || "").trim().toLowerCase();
      if (row.key === "AI_FAULT_PROVIDER") out.fault = String(row.value || "").trim().toLowerCase();
    }
  } catch (_) {
  }
  if (out.primary !== "groq" && out.primary !== "cerebras") out.primary = "groq";
  if (out.fault !== "groq" && out.fault !== "cerebras") out.fault = "none";
  return out;
}
async function emranAiProviderChain(env, cfg) {
  const opts = await emranAiProviderSettings(env);
  const chain = [];
  for (const p of EM_AI_PROVIDERS) {
    const key = emranAiUsableKey(env && env[p.keyEnv]);
    if (!key) continue;
    if (p.name === "cloudflare") {
      const cfBase = emranAiCloudflareBase(env);
      if (!cfBase) continue;
      chain.push({
        name: p.name,
        baseUrl: cfBase,
        apiKey: key,
        keySource: "env",
        model: p.model,
        fallbackModel: p.fallbackModel,
        faulted: opts.fault === p.name
      });
      continue;
    }
    chain.push({
      name: p.name,
      baseUrl: p.baseUrl,
      apiKey: key,
      keySource: "env",
      model: p.model,
      fallbackModel: p.fallbackModel,
      faulted: opts.fault === p.name
    });
  }
  if (opts.primary === "cerebras") {
    const i = chain.findIndex((p) => p.name === "cerebras");
    if (i > 0) chain.unshift(chain.splice(i, 1)[0]);
  } else {
    const i = chain.findIndex((p) => p.name === "groq");
    if (i > 0) chain.unshift(chain.splice(i, 1)[0]);
  }
  const legacyBase = emranAiCleanBase(cfg && cfg.baseUrl);
  if (cfg && cfg.apiKey && !chain.some((p) => p.baseUrl === legacyBase)) {
    chain.push({
      name: "legacy",
      baseUrl: legacyBase,
      apiKey: cfg.apiKey,
      keySource: cfg.keySource,
      model: cfg.model,
      fallbackModel: cfg.fallbackModel,
      faulted: false
    });
  }
  return { chain, primary: opts.primary, fault: opts.fault };
}
function emranAiCandidates(chain, health, now) {
  const ready7 = chain.filter((p) => {
    if (p.faulted) return false;
    const h = health && health[p.name];
    if (h && h.state === "down" && Number(h.cooldown_until) > now) return false;
    return true;
  });
  if (ready7.length) return ready7;
  const unfaulted = chain.filter((p) => !p.faulted);
  return unfaulted.length ? unfaulted : chain;
}
async function emranAiMarkDown(env, provider, health, err) {
  const now = Date.now();
  const h = health[provider.name] || { state: "standby", fails: 0 };
  h.fails = Number(h.fails || 0) + 1;
  const backoff2 = Math.min(EM_AI_MAX_BACKOFF_MS, EM_AI_MIN_BACKOFF_MS * Math.pow(2, Math.max(0, h.fails - 1)));
  h.state = "down";
  h.cooldown_until = now + backoff2;
  h.last_error = emranAiScrub(err || "provider unavailable", provider.apiKey);
  health[provider.name] = h;
  await emranAiHealthSave(env, health);
  return backoff2;
}
async function emranAiMarkUp(env, provider, health, latency, primary) {
  const now = Date.now();
  const h = health[provider.name] || { state: "standby", fails: 0 };
  const was = h.state;
  const primaryNow = health[primary];
  const primaryDown = !!(primaryNow && primaryNow.state === "down" && Number(primaryNow.cooldown_until) > now);
  h.state = provider.name === primary || primaryDown ? "active" : "standby";
  h.fails = 0;
  h.cooldown_until = 0;
  h.last_ok_at = (/* @__PURE__ */ new Date()).toISOString();
  h.latency_ms = Number(latency) || 0;
  h.last_error = "";
  health[provider.name] = h;
  let changed = was !== h.state;
  for (const p of EM_AI_PROVIDERS) {
    const other = health[p.name];
    if (!other) continue;
    if (p.name !== provider.name && other.state === "active") {
      other.state = "standby";
      changed = true;
    }
  }
  if (!changed && was === "down") changed = true;
  if (changed) await emranAiHealthSave(env, health);
  else EM_AI_HEALTH = { at: now, data: health };
}
async function emranAiHealthProbe(env) {
  const cfg = await emranAIConfig(env).catch(() => null);
  const { chain, primary, fault } = await emranAiProviderChain(env, cfg);
  const health = await emranAiHealthGet(env, true);
  const now = Date.now();
  const out = [];
  for (const p of chain) {
    if (fault === p.name) continue;
    const h = health[p.name];
    if (!h || h.state !== "down" || Number(h.cooldown_until) > now) continue;
    const started = Date.now();
    const res = await emranAiPing(env, p).catch(() => null);
    if (res && res.ok) {
      await emranAiMarkUp(env, p, health, Date.now() - started, primary);
      out.push({ provider: p.name, ok: true, latency_ms: Date.now() - started });
    } else {
      await emranAiMarkDown(env, p, health, res && res.error || "probe failed");
      out.push({ provider: p.name, ok: false, error: res && res.error || "probe failed" });
    }
  }
  return out;
}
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
  '- Never guarantee profit. Never say "you will earn X daily" or "risk-free" or "guaranteed returns". Always say returns vary daily based on pool performance.',
  "- Always explain that past daily pool performance does not guarantee future performance. Investment involves risk.",
  "- Never invent plans, percentages, minimums, or withdrawal times. If you don't know a plan detail, say you don't know and offer to create a ticket.",
  "- Keep answers short. Use bullets. Max 4-5 bullets.",
  "- Ask ONE follow-up question at the end.",
  "- Never say you are Grok, ChatGPT, or Meta AI. You are Pulse from AssetPulse.",
  "- Never ask for passwords, wallet seed phrases, or private keys. Never ask users to send money to a personal wallet.",
  "- If user is angry about payout, apologize, explain the P.I.E split and formula, check their status, then offer human help.",
  "",
  "CREWAI DECISION RULES (strict):",
  "- Use only facts from the Assetpulse knowledge base, operator instructions and the live ACCOUNT STATUS block supplied with this request. Never invent account data, plan terms, fees or policy.",
  "- For any question about the investor's own account state (balance, KYC/verification, email verification, pending deposits/withdrawals, open tickets, tier), rely on the server-side check_account_status data in ACCOUNT STATUS and say exactly what it shows.",
  "- For disputes, complaints, manual financial overrides, refunds, chargebacks, unauthorized activity, or anything you are uncertain about or that is not covered by the knowledge base, call escalate_to_admin: tell the investor briefly that a human admin will follow up on their case, and never promise a specific outcome.",
  "- Keep replies brief, polite and professional."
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
    const active = (data.active || []).slice().sort((a, b2) => Number(a.priority || 100) - Number(b2.priority || 100));
    if (!active.length) return { version: data.version || 0, text: "" };
    const lines = active.map((ins, i) => {
      const match = String(ins.match || "").trim();
      const title = String(ins.title || "Instruction").trim();
      const body = String(ins.body || "").replace(/\s+/g, " ").trim().slice(0, 600);
      return `${i + 1}. ${title}${match ? ` (when the message mentions: ${match})` : ""}: ${body}`;
    });
    return {
      version: data.version || 0,
      text: `OPERATOR INSTRUCTIONS (version ${data.version || 0}). These are the owner's do's and don'ts. They override everything else here; follow them exactly, in this order:
${lines.join("\n")}`
    };
  } catch (_) {
    return { version: 0, text: "" };
  }
}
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
          `- username: ${u.username || "\u2014"}`,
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
        lines.push("RECENT ORDERS / TRANSACTIONS (live, read-only):\n" + results.map(
          (t2) => `- ${t2.kind || "transaction"} ${t2.amount != null ? "$" + Number(t2.amount) : ""} \xB7 ${t2.status || ""} \xB7 ${String(t2.created_at || "").slice(0, 16)}`
        ).join("\n"));
      }
    } catch (_) {
    }
    try {
      const { results } = await env.DB.prepare(
        `SELECT case_id, subject, status, created_at FROM tickets WHERE user_id = ? ORDER BY id DESC LIMIT 3`
      ).bind(opts.userId).all().catch(() => ({ results: [] }));
      if (results && results.length) {
        lines.push("TICKETS (live):\n" + results.map(
          (t2) => `- ${t2.case_id || "ticket"} \xB7 ${String(t2.subject || "").slice(0, 90)} \xB7 ${t2.status || "open"}`
        ).join("\n"));
      }
    } catch (_) {
    }
    try {
      const st = await crewAccountStatus(env, { user_id: opts.userId });
      if (st && st.ok) {
        const b2 = st.balances || {};
        const lines2 = [
          "ACCOUNT STATUS TOOL (check_account_status, live server-side result):",
          `- tier: ${st.user.tier} \xB7 account: ${st.user.status} \xB7 KYC: ${st.user.kyc_status} \xB7 email verified: ${st.user.email_verified ? "yes" : "no"}`,
          `- WAB: $${Number(b2.wab || 0).toFixed(2)} \xB7 Capital: $${Number(b2.capital || 0).toFixed(2)} \xB7 Bonus: $${Number(b2.bonus || 0).toFixed(2)} \xB7 Crypto deposit: $${Number(b2.deposit_usd || 0).toFixed(2)} \xB7 Total: $${Number(b2.total || 0).toFixed(2)}`,
          `- pending deposits: ${(st.pending_deposits || {}).count || 0} \xB7 pending withdrawals: ${(st.pending_withdrawals || {}).count || 0} \xB7 open tickets: ${(st.open_tickets || {}).count || 0}`
        ];
        if ((st.pending_deposits || {}).items && st.pending_deposits.items.length) {
          lines2.push("  pending deposits: " + st.pending_deposits.items.slice(0, 4).map((d) => `#${d.id} ${d.asset || ""} $${Number(d.usd_value != null ? d.usd_value : d.amount || 0).toFixed(2)} ${d.status}`).join("; "));
        }
        if ((st.pending_withdrawals || {}).items && st.pending_withdrawals.items.length) {
          lines2.push("  pending withdrawals: " + st.pending_withdrawals.items.slice(0, 4).map((w2) => `#${w2.id} $${Number(w2.amount || 0).toFixed(2)} ${w2.network || ""} ${w2.status}`).join("; "));
        }
        if (st.recent_ledger && st.recent_ledger.length) {
          lines2.push("  recent ledger: " + st.recent_ledger.slice(0, 5).map((l) => `${l.bucket || "account"} ${Number(l.amount || 0) >= 0 ? "+" : ""}${Number(l.amount || 0).toFixed(2)} ${String(l.kind || l.note || "").slice(0, 40)}`).join("; "));
        }
        lines.push(lines2.join("\n"));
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
    if (knowledge) parts.push(`DOCUMENTED KNOWLEDGE (AssetPulse's own FAQ and the owner's saved answers; use it when it is relevant, never contradict it):
${knowledge}`);
    parts.push('If neither the operator instructions nor the documented knowledge answers the question, say what you do know, then offer to connect the investor to a human agent. Do not guess. The conversation history is real: if the investor says "my share" or "that", resolve it against what was already explained earlier in this chat.');
    base = parts.join("\n\n");
    EM_AI_PROMPT = { at: Date.now(), key: cacheKey, text: base };
  }
  const live = await emranAiLiveData(env, caseId, opts).catch(() => "");
  return `${base}

${live}

ACCOUNT CONTEXT (this request only):
${emranAiFacts(opts, caseId)}`;
}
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
  const dec2 = new TextDecoder();
  let buf = "";
  let full = "";
  const pump = async () => {
    for (; ; ) {
      let chunk;
      try {
        chunk = await reader.read();
      } catch (_) {
        break;
      }
      const { done, value } = chunk || {};
      if (done) break;
      buf += dec2.decode(value, { stream: true });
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
async function emranAiRequest(env, cfg, messages2, model, opts = {}) {
  const ctrl = new AbortController();
  const timer2 = setTimeout(() => {
    try {
      ctrl.abort();
    } catch (_) {
    }
  }, EM_AI_TIMEOUT_MS);
  const streaming = typeof opts.onDelta === "function";
  let streamed = "";
  try {
    const payload = {
      model,
      temperature: 0.3,
      /* reasoning models need room: a tiny max_tokens comes back empty */
      max_tokens: 1600,
      messages: messages2
    };
    if (/gpt-oss/i.test(model)) payload.reasoning_effort = "low";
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
      return { error: `HTTP ${res.status}` };
    }
    if (streaming) {
      const full = await emranAiDeltaEvents(res, (d) => {
        streamed += d;
        opts.onDelta(d);
      });
      const body2 = String(full || streamed || "").replace(/\r/g, "").trim();
      if (body2.length < 2) {
        return streamed.trim().length >= 2 ? { topic: "general", body: streamed.trim().slice(0, 2400), ai: { model, partial: true } } : { error: "empty answer" };
      }
      return { topic: "general", body: body2.slice(0, 2400), ai: { model } };
    }
    const data = await res.json().catch(() => null);
    const choice = data && data.choices && data.choices[0];
    let body = choice && (choice.message && choice.message.content || choice.text) || "";
    body = String(body).replace(/\r/g, "").trim();
    if (body.length < 2) return { error: "empty answer" };
    return { topic: "general", body: body.slice(0, 2400), ai: { model } };
  } catch (err) {
    const msg2 = emranAiScrub(err && err.message || err, cfg.apiKey) || "request failed";
    console.warn("emran ai: request failed", msg2);
    if (streaming && streamed.trim().length >= 2) {
      return { topic: "general", body: streamed.trim().slice(0, 2400), ai: { model, partial: true } };
    }
    return { error: msg2 };
  } finally {
    clearTimeout(timer2);
  }
}
async function emranAiAnswer(env, text, caseId, opts = {}) {
  const cfg = await emranAIConfig(env).catch(() => null);
  if (!cfg) return null;
  if (!emranAiEligible(text, opts)) return null;
  const { chain, primary } = await emranAiProviderChain(env, cfg).catch(() => ({ chain: [], primary: "groq" }));
  if (!chain.length) return null;
  const system = await emranAiSystemPrompt(env, caseId, opts).catch(() => "");
  if (!system) return null;
  const history = await emranAiHistory(env, caseId).catch(() => []);
  const messages2 = [{ role: "system", content: system }].concat(history).concat([{ role: "user", content: String(text || "").slice(0, 2e3) }]);
  const health = await emranAiHealthGet(env).catch(() => emranAiHealthShape());
  const candidates = emranAiCandidates(chain, health, Date.now());
  let lastError = "";
  for (const provider of candidates) {
    const models = [provider.model, provider.fallbackModel].filter((m, i, a) => m && a.indexOf(m) === i);
    for (let i = 0; i < models.length; i += 1) {
      const started = Date.now();
      const out = await emranAiRequest(env, provider, messages2, models[i], opts).catch(() => ({ error: "request failed" }));
      if (out && out.body) {
        await emranAiMarkUp(env, provider, health, Date.now() - started, primary).catch(() => {
        });
        return {
          topic: out.topic || "general",
          body: out.body,
          ai: Object.assign({}, out.ai || {}, {
            model: models[i],
            provider: provider.name,
            latency_ms: Date.now() - started
          })
        };
      }
      lastError = out && out.error || "no answer";
      if (out && out.ai && out.ai.partial) {
        await emranAiMarkUp(env, provider, health, Date.now() - started, primary).catch(() => {
        });
        return out;
      }
      if (i === 0 && models.length > 1) console.warn("emran ai: falling back to", models[1]);
    }
    await emranAiMarkDown(env, provider, health, lastError).catch(() => {
    });
    console.warn("emran ai: provider down, trying backup after", provider.name);
  }
  return null;
}
async function emranAiPing(env, cfg) {
  const started = Date.now();
  const ctrl = new AbortController();
  const timer2 = setTimeout(() => {
    try {
      ctrl.abort();
    } catch (_) {
    }
  }, EM_AI_TIMEOUT_MS);
  try {
    const payload = {
      model: cfg.model,
      temperature: 0,
      max_tokens: 96,
      messages: [
        { role: "system", content: "You are a connection test. Reply with the single word: pong." },
        { role: "user", content: "ping" }
      ]
    };
    if (/gpt-oss/i.test(cfg.model)) payload.reasoning_effort = "low";
    const res = await fetch(`${cfg.baseUrl}/chat/completions`, {
      method: "POST",
      signal: ctrl.signal,
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${cfg.apiKey}`
      },
      body: JSON.stringify(payload)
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
    clearTimeout(timer2);
  }
}
__name(emranAiDeltaEvents, "emranAiDeltaEvents");
__name(emranAiRequest, "emranAiRequest");
__name(emranAiAnswer, "emranAiAnswer");
__name(emranAiPing, "emranAiPing");
__name(emranAiProviderChain, "emranAiProviderChain");
__name(emranAiProviderSettings, "emranAiProviderSettings");
__name(emranAiCandidates, "emranAiCandidates");
__name(emranAiHealthGet, "emranAiHealthGet");
__name(emranAiHealthSave, "emranAiHealthSave");
__name(emranAiHealthProbe, "emranAiHealthProbe");
__name(emranAiMarkDown, "emranAiMarkDown");
__name(emranAiMarkUp, "emranAiMarkUp");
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
    const body2 = polishReply(directive.body);
    logWorkerQuestion(env, text, "instruction", true).catch(() => {
    });
    return guardReply(env, { topic: "instruction", body: body2, rule: null, instruction: directive.id, instructionTitle: directive.title }, {});
  }
  if (opts.useAI !== false) {
    const ai = await emranAiAnswer(env, text, caseId, opts).catch(() => null);
    if (ai && ai.body) {
      const aiBody = polishReply(ai.body);
      logWorkerQuestion(env, text, ai.topic || "general", true).catch(() => {
      });
      return guardReply(env, {
        topic: ai.topic || "general",
        body: aiBody,
        rule: null,
        engine: "ai",
        provider: ai.ai && ai.ai.provider || "",
        model: ai.ai && ai.ai.model || "",
        latency_ms: ai.ai && ai.ai.latency_ms || 0
      }, {});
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
async function emranAiRoutes({ env, path, method, body, user: admin2, json: json4, bad: bad22 }) {
  if (!path.startsWith("/api/admin/emran-ai")) return null;
  const status = async () => {
    const cfg = await emranAIConfig(env, true);
    const chainInfo = await emranAiProviderChain(env, cfg).catch(() => ({ chain: [], primary: "groq", fault: "none" }));
    const health = await emranAiHealthGet(env, true).catch(() => emranAiHealthShape());
    const now = Date.now();
    const chain = chainInfo.chain || [];
    const seen = {};
    const providers = [];
    const addProvider = (p) => {
      if (!p || seen[p.name]) return;
      seen[p.name] = true;
      const h = health[p.name] || { state: "standby" };
      let state = emranAiHealthState(health, p.name, now);
      if (p.faulted) state = "down";
      else if (state !== "down" && p.name === chainInfo.primary) state = "active";
      providers.push({
        name: p.name,
        base_url: p.baseUrl,
        model: p.model,
        fallback_model: p.fallbackModel,
        key_set: !!p.apiKey,
        key_hint: p.apiKey ? emranAiMaskKey(p.apiKey) : "",
        key_source: p.keySource || "env",
        state,
        primary: p.name === chainInfo.primary,
        faulted: !!p.faulted,
        cooldown_until: state === "down" && Number(h.cooldown_until) ? new Date(Number(h.cooldown_until)).toISOString() : "",
        last_error: state === "down" ? emranAiScrub(h.last_error || "", p.apiKey) : "",
        last_ok_at: h.last_ok_at || "",
        latency_ms: Number(h.latency_ms) || 0,
        fails: Number(h.fails) || 0
      });
    };
    for (const def of EM_AI_PROVIDERS) {
      addProvider(chain.find((p) => p.name === def.name) || {
        name: def.name,
        baseUrl: def.baseUrl,
        model: def.model,
        fallbackModel: def.fallbackModel,
        apiKey: "",
        keySource: "env",
        faulted: chainInfo.fault === def.name
      });
    }
    for (const p of chain) addProvider(p);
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
      default_fallback_model: EM_AI_DEFAULT_FALLBACK,
      primary_provider: chainInfo.primary,
      fault_provider: chainInfo.fault,
      providers,
      crewai: await crewBridgeStatus(env).catch(() => ({ url_set: false, url_hint: "", secret_set: false, reachable: null, status: 0, checked_at: null }))
    };
  };
  const testOne = async (p) => {
    const r = await emranAiPing(env, p).catch((err) => ({
      ok: false,
      latency: 0,
      model: p.model,
      error: emranAiScrub(err && err.message || err, p.apiKey)
    }));
    const ok = !!(r && r.ok);
    return {
      provider: p.name,
      base_url: p.baseUrl,
      ok,
      latency_ms: Number(r && r.latency) || 0,
      model: r && r.model || p.model,
      status: r && r.status || 200,
      sample: ok ? String(r.sample || "").slice(0, 80) : "",
      error: ok ? "" : emranAiScrub(r && r.error || "The provider did not answer.", p.apiKey)
    };
  };
  if (method === "GET" && path === "/api/admin/emran-ai") return json4(await status());
  if (method === "POST" && path === "/api/admin/emran-ai/health/reset") {
    const health = emranAiHealthShape();
    health.groq = { state: "active", cooldown_until: 0, last_error: "", last_ok_at: "", latency_ms: 0, fails: 0 };
    await emranAiHealthSave(env, health);
    return json4({ ok: true, message: "Provider health reset \u2014 Groq is primary again.", ...await status() });
  }
  if (method === "POST" && path === "/api/admin/emran-ai/crewai/test") {
    const crewai = await crewBridgeStatus(env, true);
    return json4({ ok: !!crewai.reachable, crewai, message: crewai.url_set ? (crewai.reachable ? "CrewAI bridge is reachable." : "CrewAI bridge did not answer; the Worker native engine will be used.") : "CREWAI_URL is not set; the Worker native engine is active." });
  }
  if (method === "POST" && path === "/api/admin/emran-ai/fault") {
    const payload = await adminRequestBody(body);
    let p = String(payload.provider || payload.fault || "").trim().toLowerCase();
    if (payload.clear === true || p === "none" || p === "") p = "none";
    if (p !== "none" && p !== "groq" && p !== "cerebras") return bad22("Fault provider must be groq, cerebras or none.");
    await saveSetting(env, "AI_FAULT_PROVIDER", p === "none" ? "" : p);
    const who = admin2 && (admin2.username || admin2.email) || "admin";
    try {
      await apAudit(env, admin2 && admin2.id, "admin.emran_ai.fault", `${p || "none"} by ${who}`, admin2 && admin2.id);
    } catch (_) {
    }
    return json4({ ok: true, message: p === "none" ? "Fault injection cleared." : `Fault injection active: ${p} is treated as down.`, ...await status() });
  }
  if (method === "POST" && path === "/api/admin/emran-ai/test") {
    const payload = await adminRequestBody(body);
    const asked = String(payload.provider || payload.target || "auto").trim().toLowerCase();
    const cfg = await emranAIConfig(env, true);
    const chainInfo = await emranAiProviderChain(env, cfg);
    let targets;
    if (asked === "groq" || asked === "cerebras" || asked === "legacy") {
      targets = chainInfo.chain.filter((p) => p.name === asked);
      if (!targets.length && asked === "legacy" && cfg.apiKey) {
        targets = [{ name: "legacy", baseUrl: cfg.baseUrl, apiKey: cfg.apiKey, model: cfg.model, fallbackModel: cfg.fallbackModel }];
      }
    } else {
      targets = chainInfo.chain.filter((p) => p.name !== "legacy");
      if (!targets.length) targets = chainInfo.chain;
    }
    if (!targets.length) {
      return json4({ ...await status(), ok: false, key_set: false, error: "No API key is saved for that provider. Save a key first, then test.", results: [] }, 200);
    }
    const results = [];
    for (const p of targets) results.push(await testOne(p));
    const good = results.find((r) => r.ok) || null;
    const first = results[0] || {};
    return json4({
      ...await status(),
      ok: !!good,
      latency_ms: (good || first).latency_ms || 0,
      model: (good || first).model || "",
      status: (good || first).status || 200,
      sample: good ? good.sample || "" : "",
      error: good ? "" : first.error || "The provider did not answer.",
      provider: asked,
      results
    }, 200);
  }
  if (method === "POST" && path === "/api/admin/emran-ai") {
    const payload = await adminRequestBody(body);
    const base = String(payload.base_url || payload.baseUrl || "").trim();
    const model = String(payload.model || "").trim().slice(0, 120);
    const fallback = String(payload.fallback_model || payload.fallbackModel || "").trim().slice(0, 120);
    const key = String(payload.api_key || payload.apiKey || "").trim();
    const clearKey = payload.clear_key === true || payload.clearKey === true;
    const primary = String(payload.primary_provider || payload.primaryProvider || "").trim().toLowerCase();
    if (base && !/^https?:\/\//i.test(base)) return bad22("The base URL must start with http:// or https:// (for example https://api.openai.com/v1).");
    if (primary && primary !== "groq" && primary !== "cerebras") return bad22("The primary provider must be groq or cerebras.");
    if (base) await saveSetting(env, "AI_BASE_URL", emranAiCleanBase(base));
    if (model) await saveSetting(env, "AI_MODEL", model);
    if (fallback) await saveSetting(env, "AI_FALLBACK_MODEL", fallback);
    if (primary) await saveSetting(env, "AI_PRIMARY_PROVIDER", primary);
    if (clearKey) await saveSetting(env, "AI_API_KEY", "");
    else if (key && !/^[\u2022\u2023*.]+$/.test(key) && !key.includes("\u2026")) await saveSetting(env, "AI_API_KEY", key.slice(0, 400));
    if (payload.clear_health === true || payload.clearHealth === true) {
      const health = emranAiHealthShape();
      health.groq.state = "active";
      await emranAiHealthSave(env, health);
    }
    invalidateEmranAI();
    const who = admin2 && (admin2.username || admin2.email) || "admin";
    try {
      await apAudit(env, admin2 && admin2.id, "admin.emran_ai.save", `by ${who}`, admin2 && admin2.id);
    } catch (_) {
    }
    return json4({ ok: true, message: "Emran AI engine saved \u2014 it is used on the next message.", ...await status() });
  }
  return bad22("Unknown Emran AI action.", 404);
}
__name(emranAiRoutes, "emranAiRoutes");
export { supportAnswer, emranAiAnswer, emranAiEligible, emranAiSystemPrompt, emranAIConfig, invalidateEmranAI, emranAiRoutes, emranAiProviderChain, emranAiHealthGet, emranAiHealthSave, emranAiHealthProbe, emranAiMarkDown, emranAiMarkUp, EM_AI_PROVIDERS };
