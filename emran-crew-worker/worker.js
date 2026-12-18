// AssetPulse Emran CrewAI bridge — Cloudflare Worker implementation.
// Mirrors the Python FastAPI service in ../emran-crew:
//   GET  /health               -> {ok, service, llm_configured, provider, model, ...}
//   POST /handle_offline_chat  -> {reply, tools_used, escalated, ticket_id, ticket_ref, source}
// Auth: X-Crew-Secret must match CREWAI_BRIDGE_SECRET (503 if secret unset, 401 if wrong).
// Tools call the AssetPulse app Worker internal endpoints:
//   POST /api/internal/crew/account-status  -> check_account_status
//   POST /api/internal/crew/escalate        -> escalate_to_admin
//   GET  /api/internal/crew/knowledge       -> live knowledge base

import RULES_MD from "./assetpulse_rules.md";

const DEFAULT_WORKER_URL = "https://app.assetpulse.workers.dev";
const DEFAULT_OPENAI_MODEL = "gpt-4o-mini";
const DEFAULT_OPENAI_BASE_URL = "https://api.openai.com/v1";
const DEFAULT_CF_MODEL = "@cf/meta/llama-3.3-70b-instruct-fp8-fast";
const SERVICE = "assetpulse-emran-crewai-bridge";
const SOURCE = "crewai";

const EMRAN_RULES = `You are Emran - Assetpulse Autonomous Support Worker.
STRICT DECISION RULES:
1. Use ONLY facts from the Assetpulse knowledge base, operator instructions and live tool results. Never invent account data, plans, fees or policy. Never guarantee profit.
2. If the user asks about their own account state (my balance, my KYC status, email verification status, my tier, my pending deposits/withdrawals, my open tickets, my recent ledger), call check_account_status(user_id) and ground your reply in the real returned data.
3. General how-to and FAQ questions (how to verify/KYC documents and timing, how plans/fees/profit/referrals/deposits/withdrawals/security work, what a term means) MUST be answered directly from the ASSETPULSE KNOWLEDGE BASE below. Do not escalate a general FAQ that the knowledge base answers, and do not call check_account_status for a general how-to question.
4. If the question is a dispute, complaint, manual financial override, refund, chargeback, unauthorized activity, or is genuinely outside the knowledge base / uncertain, call escalate_to_admin(user_id, issue_summary, priority) and tell the user a human admin will follow up with the ticket reference. Never promise a specific outcome.
5. Never guarantee profit, promise a fixed return, or invent figures, fees, dates, timelines or policies. State published plan rates and that returns vary / past performance does not guarantee future results. If the knowledge base does not state a processing time, say the team reviews it and you will be notified — do not invent hours or days.
6. Keep replies brief, polite and professional. Use short bullets where helpful. Never ask for passwords, OTPs, PINs or seed phrases.
7. If a tool fails, say you cannot confirm the detail and offer/perform escalation rather than guessing.
`;

const TOOLS = [
  {
    type: "function",
    function: {
      name: "check_account_status",
      description:
        "Return live AssetPulse account status for user_id: tier, KYC, email verification, balances, pending deposits/withdrawals, open tickets and recent ledger.",
      parameters: {
        type: "object",
        properties: {
          user_id: { type: "string", description: "AssetPulse user id" },
        },
        required: ["user_id"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "escalate_to_admin",
      description:
        "Escalate an investor dispute, manual override or uncertain issue to a human admin. Creates a real support ticket and returns its ticket_id/reference. priority is low, normal, high or urgent.",
      parameters: {
        type: "object",
        properties: {
          user_id: { type: "string", description: "AssetPulse user id" },
          issue_summary: { type: "string", description: "Brief summary of the investor issue" },
          priority: { type: "string", enum: ["low", "normal", "high", "urgent"] },
        },
        required: ["user_id", "issue_summary"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "knowledge_base",
      description:
        "Search the AssetPulse knowledge base (bundled support rules plus live admin-edited knowledge and instructions).",
      parameters: {
        type: "object",
        properties: {
          query: { type: "string", description: "Search query" },
        },
      },
    },
  },
];

function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json; charset=utf-8" },
  });
}

function workerUrl(env) {
  return String((env && env.ASSETPULSE_API_URL) || DEFAULT_WORKER_URL).trim().replace(/\/+$/, "");
}

function expectedSecret(env) {
  return String((env && env.CREWAI_BRIDGE_SECRET) || "").trim();
}

function constantTimeEqual(a, b) {
  const enc = new TextEncoder();
  const ab = enc.encode(a);
  const bb = enc.encode(b);
  if (ab.length !== bb.length) return false;
  let diff = 0;
  for (let i = 0; i < ab.length; i++) diff |= ab[i] ^ bb[i];
  return diff === 0;
}

function checkSecret(request, env) {
  const expected = expectedSecret(env);
  if (!expected) {
    return jsonResponse(
      { ok: false, error: "CREWAI_BRIDGE_SECRET is not configured on the bridge service." },
      503,
    );
  }
  const got = String(request.headers.get("x-crew-secret") || "").trim();
  if (!got) {
    return jsonResponse({ ok: false, error: "Missing X-Crew-Secret header." }, 401);
  }
  if (!constantTimeEqual(got, expected)) {
    return jsonResponse({ ok: false, error: "Invalid X-Crew-Secret header." }, 401);
  }
  return null;
}

function llmCandidates(env) {
  const out = [];
  /* Cloudflare Workers AI is the primary LLM for Emran (the AI binding is
     declared in wrangler.toml). OpenAI / Cloudflare REST stay as fallbacks so
     a provider incident never leaves investors without an answer. */
  if (env && env.AI && typeof env.AI.run === "function") {
    out.push({
      provider: "workers-ai",
      model: String((env && env.CLOUDFLARE_AI_MODEL) || DEFAULT_CF_MODEL).trim(),
      binding: env.AI,
    });
  }
  const cfAccount = String((env && env.CLOUDFLARE_ACCOUNT_ID) || "").trim();
  const cfToken = String((env && env.CLOUDFLARE_API_TOKEN) || "").trim();
  if (cfAccount && cfToken) {
    out.push({
      provider: "cloudflare",
      model: String((env && env.CLOUDFLARE_AI_MODEL) || DEFAULT_CF_MODEL).trim(),
      baseUrl: `https://api.cloudflare.com/client/v4/accounts/${cfAccount}/ai/v1`,
      apiKey: cfToken,
    });
  }
  const openaiKey = String((env && env.OPENAI_API_KEY) || "").trim();
  if (openaiKey) {
    out.push({
      provider: "openai",
      model: String((env && env.OPENAI_MODEL) || DEFAULT_OPENAI_MODEL).trim(),
      baseUrl: String((env && env.OPENAI_BASE_URL) || DEFAULT_OPENAI_BASE_URL).trim().replace(/\/+$/, ""),
      apiKey: openaiKey,
    });
  }
  return out;
}

function llmConfig(env) {
  const candidates = llmCandidates(env);
  return candidates.length ? candidates[0] : null;
}

// ---------------------------------------------------------------------------
// Worker internal tool HTTP calls
// ---------------------------------------------------------------------------
function workerHeaders(env) {
  const h = { "content-type": "application/json", accept: "application/json" };
  const secret = expectedSecret(env);
  if (secret) h["x-crew-secret"] = secret;
  return h;
}

async function workerFetch(env, path, init) {
  const url = `${workerUrl(env)}${path}`;
  if (env && env.ASSETPULSE && typeof env.ASSETPULSE.fetch === "function" && url.startsWith("https://app.assetpulse.workers.dev/")) {
    return env.ASSETPULSE.fetch(url, init);
  }
  return fetch(url, init);
}

async function postWorker(env, path, payload, timeoutMs = 12000) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => {
    try { ctrl.abort(); } catch (_) {}
  }, timeoutMs);
  try {
    const res = await workerFetch(env, path, {
      method: "POST",
      headers: workerHeaders(env),
      body: JSON.stringify(payload),
      signal: ctrl.signal,
    });
    const text = await res.text();
    let data;
    try { data = JSON.parse(text); } catch (_) { data = { ok: false, error: text.slice(0, 300) }; }
    if (!res.ok) {
      console.warn("worker internal call failed", path, res.status, text.slice(0, 200));
      if (data && typeof data === "object") {
        if (data.ok === undefined) data.ok = false;
        if (!data.error) data.error = `Worker returned HTTP ${res.status}`;
        return data;
      }
      return { ok: false, error: `Worker returned HTTP ${res.status}` };
    }
    return data && typeof data === "object" ? data : { ok: true, data };
  } catch (err) {
    console.warn("worker internal call error", path, String(err && err.message || err).slice(0, 200));
    return { ok: false, error: `Worker request failed: ${String(err && err.message || err).slice(0, 200)}` };
  } finally {
    clearTimeout(timer);
  }
}

async function getWorker(env, path, timeoutMs = 6000) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => {
    try { ctrl.abort(); } catch (_) {}
  }, timeoutMs);
  try {
    const res = await workerFetch(env, path, {
      method: "GET",
      headers: workerHeaders(env),
      signal: ctrl.signal,
    });
    if (!res.ok) return { ok: false, error: `Worker returned HTTP ${res.status}` };
    const data = await res.json().catch(() => null);
    return data && typeof data === "object" ? data : { ok: true };
  } catch (err) {
    return { ok: false, error: `Worker request failed: ${String(err && err.message || err).slice(0, 200)}` };
  } finally {
    clearTimeout(timer);
  }
}

function recordTool(ctx, name, result) {
  if (!ctx.toolsUsed.includes(name)) ctx.toolsUsed.push(name);
  if (name === "escalate_to_admin" && result && result.ok) {
    ctx.escalated = true;
    if (result.ticket_id != null) ctx.ticket_id = result.ticket_id;
    if (result.ticket_ref != null) ctx.ticket_ref = result.ticket_ref;
  }
}

async function callCheckAccountStatus(env, ctx, userId) {
  const payload = { user_id: userId };
  const out = await postWorker(env, "/api/internal/crew/account-status", payload);
  recordTool(ctx, "check_account_status", out);
  return out;
}

async function callEscalateToAdmin(env, ctx, userId, issueSummary, priority = "normal") {
  const payload = {
    user_id: userId,
    issue_summary: String(issueSummary || "").trim().slice(0, 1200),
    priority: String(priority || "normal").trim().toLowerCase(),
    source: "cloudflare-worker-bridge",
  };
  const out = await postWorker(env, "/api/internal/crew/escalate", payload);
  recordTool(ctx, "escalate_to_admin", out);
  return out;
}

async function loadLiveKnowledge(env) {
  const bundled = String(RULES_MD || "AssetPulse knowledge base unavailable.");
  const live = await getWorker(env, "/api/internal/crew/knowledge");
  if (!live || !live.ok) {
    return { source: "bundled", rules: bundled, liveText: "", live: false };
  }
  const entries = Array.isArray(live.entries) ? live.entries : [];
  const instructions = Array.isArray(live.instructions) ? live.instructions : [];
  const lines = [];
  for (const e of entries.slice(0, 160)) {
    if (!e || typeof e !== "object") continue;
    const q = String(e.question || "").trim();
    const a = String(e.answer || "").trim();
    if (q && a) lines.push(`- [${e.topic || "General"}] ${q} => ${a.slice(0, 700)}`);
  }
  const instLines = [];
  for (const ins of instructions.slice(0, 40)) {
    if (ins && typeof ins === "object" && ins.body) {
      instLines.push(`- ${ins.title || "Instruction"}: ${String(ins.body).slice(0, 500)}`);
    }
  }
  let liveText = "";
  if (lines.length) liveText += "LIVE WORKER KNOWLEDGE (admin-edited):\n" + lines.join("\n") + "\n\n";
  if (instLines.length) liveText += "OPERATOR INSTRUCTIONS (highest priority):\n" + instLines.join("\n") + "\n\n";
  return { source: "worker", rules: bundled, liveText, live: true };
}

function knowledgeBaseText(kb, query = "") {
  const text = `${kb.liveText || ""}\n${kb.rules || ""}`;
  const q = String(query || "").trim().toLowerCase();
  if (!q) return text.slice(0, 14000);
  const stop = new Set(["the", "and", "for", "with", "how", "what", "why", "can", "you", "your", "about", "does"]);
  const tokens = (q.match(/[a-z0-9]{3,}/g) || []).filter((t) => !stop.has(t));
  if (!tokens.length) return text.slice(0, 14000);
  const scored = [];
  for (const line of text.split("\n")) {
    const low = line.toLowerCase();
    let score = 0;
    for (const t of tokens) if (low.includes(t)) score++;
    if (score) scored.push([score, line]);
  }
  scored.sort((a, b) => b[0] - a[0]);
  const picked = scored.slice(0, 40).map((x) => x[1]).join("\n");
  return picked ? picked.slice(0, 12000) : text.slice(0, 12000);
}

async function executeTool(env, ctx, name, args) {
  const a = args && typeof args === "object" ? args : {};
  const userId = a.user_id != null ? a.user_id : ctx.userId;
  if (name === "check_account_status") {
    const out = await callCheckAccountStatus(env, ctx, userId);
    return out.ok ? JSON.stringify(out).slice(0, 6000) : JSON.stringify({ ok: false, error: out.error || "account status unavailable" });
  }
  if (name === "escalate_to_admin") {
    const out = await callEscalateToAdmin(env, ctx, userId, a.issue_summary || ctx.message, a.priority || "normal");
    return out.ok ? JSON.stringify(out) : JSON.stringify({ ok: false, error: out.error || "escalation failed" });
  }
  if (name === "knowledge_base") {
    const kb = await loadLiveKnowledge(env);
    return knowledgeBaseText(kb, a.query || "");
  }
  return JSON.stringify({ ok: false, error: `Unknown tool: ${name}` });
}

// ---------------------------------------------------------------------------
// LLM calls
// ---------------------------------------------------------------------------
async function callOpenAICompatible(cfg, messages) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => {
    try { ctrl.abort(); } catch (_) {}
  }, 45000);
  try {
    const res = await fetch(`${cfg.baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${cfg.apiKey}`,
      },
      body: JSON.stringify({
        model: cfg.model,
        messages,
        tools: TOOLS,
        tool_choice: "auto",
        temperature: 0.2,
        max_tokens: 900,
      }),
      signal: ctrl.signal,
    });
    const data = await res.json().catch(() => null);
    if (!res.ok) {
      const msg = data ? JSON.stringify(data).slice(0, 1200) : `HTTP ${res.status}`;
      throw new Error(`LLM provider error: ${String(msg).slice(0, 300)}`);
    }
    const msg = data && data.choices && data.choices[0] && data.choices[0].message;
    if (!msg) throw new Error("LLM provider returned no message");
    return msg;
  } finally {
    clearTimeout(timer);
  }
}

async function callWorkersAI(cfg, messages) {
  // Workers AI binding accepts OpenAI-style messages/tools for tool-capable models.
  let res;
  try {
    res = await cfg.binding.run(cfg.model, {
      messages,
      tools: TOOLS,
      tool_choice: "auto",
      temperature: 0.2,
      max_tokens: 900,
    });
  } catch (err) {
    throw new Error(`Workers AI error: ${String(err && err.message || err).slice(0, 300)}`);
  }
  if (!res) throw new Error("Workers AI returned no response");
  if (res.choices && res.choices[0] && res.choices[0].message) return res.choices[0].message;
  if (Array.isArray(res.tool_calls) && res.tool_calls.length) {
    return {
      role: "assistant",
      content: res.response || "",
      tool_calls: res.tool_calls.map((tc, i) => ({
        id: tc.id || `call_${i}`,
        type: "function",
        function: {
          name: tc.name || (tc.function && tc.function.name),
          arguments: JSON.stringify(tc.arguments || (tc.function && tc.function.arguments) || {}),
        },
      })),
    };
  }
  return { role: "assistant", content: String(res.response || "") };
}

async function callLLM(cfg, messages) {
  if (cfg.provider === "workers-ai") return callWorkersAI(cfg, messages);
  return callOpenAICompatible(cfg, messages);
}

// ---------------------------------------------------------------------------
// Decision-rule guards (mirror crew.py)
// ---------------------------------------------------------------------------
function escalationIntent(text) {
  return /\b(dispute|complaint|complain|manual (credit|debit|adjustment|override|refund|correction)|override (my|the) (balance|status|account)|chargeback|refund|unauthori[sz]ed|wrongly (debited|charged)|stolen|hacked|scam|fraud|cheated|legal|lawyer|police|regulator|manager|supervisor|escalate|compensation|outside (the )?knowledge|not in (the )?knowledge)\b/i.test(String(text || "").toLowerCase());
}

function accountIntent(text) {
  return /\b(balance|balances|kyc|verif(y|ication)|email verified|pending (deposit|withdrawal|items?|tickets?)|deposit status|withdrawal status|account status|my tier|my account|open tickets|how much (do i|have i|is in))\b/i.test(String(text || "").toLowerCase());
}

function normalizeHistory(history) {
  const out = [];
  if (!Array.isArray(history)) return out;
  for (const turn of history.slice(-12)) {
    if (!turn || typeof turn !== "object") continue;
    const roleRaw = String(turn.role || turn.sender || "user").toLowerCase();
    const role = roleRaw === "assistant" || roleRaw === "ai" || roleRaw === "emran" ? "assistant" : "user";
    const content = String(turn.content || turn.body || "").trim().slice(0, 800);
    if (content) out.push({ role, content });
  }
  return out;
}

async function handleOfflineChat(env, body) {
  const message = String((body && body.user_message) || "").trim();
  if (!message) return jsonResponse({ ok: false, error: "user_message is required", source: SOURCE }, 400);
  if (message.length > 8000) return jsonResponse({ ok: false, error: "user_message is too long", source: SOURCE }, 400);
  const userId = body.user_id != null ? body.user_id : null;

  const cfg = llmConfig(env);
  if (!cfg) {
    return jsonResponse(
      {
        ok: false,
        error:
          "No LLM provider is configured for the CrewAI bridge. Set OPENAI_API_KEY (or Cloudflare Workers AI).",
        code: "NO_LLM_KEY",
        source: SOURCE,
      },
      503,
    );
  }

  const kb = await loadLiveKnowledge(env);
  /* Keep the full base (as before) and append the lines most relevant to this
     message (FAQ/KYC/plans/fees) so general questions always get their facts. */
  const baseKb = ((kb.liveText || "") + "\n" + (kb.rules || "")).slice(0, 16000);
  const relevantKb = knowledgeBaseText(kb, message);
  const knowledgeText = (baseKb + "\n\nMOST RELEVANT KNOWLEDGE FOR THIS QUESTION:\n" + relevantKb).slice(0, 22000);
  const history = normalizeHistory(body.conversation_history);
  const historyText = history.length
    ? history.map((t) => `${t.role}: ${t.content}`).join("\n")
    : "(no previous messages)";

  const messages = [
    { role: "system", content: EMRAN_RULES },
    {
      role: "system",
      content:
        `Investor user_id: ${userId}\n` +
        `Use tools when required by the strict decision rules. For account-state questions call ` +
        `check_account_status with user_id ${userId}. For disputes/manual overrides/uncertain or ` +
        `out-of-KB answers call escalate_to_admin and tell the user a human admin will follow up. ` +
        `Return only the brief, polite final reply to the investor (include the ticket reference if escalated).\n\n` +
        `ASSETPULSE KNOWLEDGE BASE:\n${knowledgeText}`,
    },
    ...(history.length ? [{ role: "system", content: `Conversation history:\n${historyText}` }] : []),
    { role: "user", content: message },
  ];

  const ctx = {
    userId,
    message,
    toolsUsed: [],
    escalated: false,
    ticket_id: null,
    ticket_ref: null,
  };

  let reply = "";
  let activeCfg = cfg;
  const candidates = llmCandidates(env);
  const failedProviders = new Set();
  const runLLM = async () => {
    let lastErr = null;
    for (const candidate of candidates) {
      if (failedProviders.has(candidate.provider)) continue;
      try {
        const msg = await callLLM(candidate, messages);
        activeCfg = candidate;
        return msg;
      } catch (err) {
        lastErr = err;
        failedProviders.add(candidate.provider);
        if (candidates.length > 1) {
          console.warn(`LLM provider ${candidate.provider} failed, trying fallback:`, String(err && err.message || err).slice(0, 160));
        }
      }
    }
    throw lastErr || new Error("No LLM provider available");
  };
  try {
    const maxSteps = 5;
    for (let step = 0; step < maxSteps; step++) {
      const msg = await runLLM();
      const toolCalls = Array.isArray(msg.tool_calls) ? msg.tool_calls : [];
      if (!toolCalls.length) {
        reply = String(msg.content || "").trim();
        break;
      }
      messages.push({
        role: "assistant",
        content: msg.content || "",
        tool_calls: toolCalls,
      });
      for (const tc of toolCalls) {
        const fnName = tc.function ? tc.function.name : tc.name;
        let args = {};
        const rawArgs = tc.function ? tc.function.arguments : tc.arguments;
        if (typeof rawArgs === "string") {
          try { args = JSON.parse(rawArgs); } catch (_) { args = {}; }
        } else if (rawArgs && typeof rawArgs === "object") {
          args = rawArgs;
        }
        const resultText = await executeTool(env, ctx, fnName, args);
        messages.push({
          role: "tool",
          tool_call_id: tc.id || `call_${step}`,
          name: fnName,
          content: resultText,
        });
      }
    }
    if (!reply) {
      // One final pass without tools if the loop exhausted tool calls.
      const finalMsg = await runLLM();
      reply = String(finalMsg.content || "").trim();
    }
  } catch (err) {
    return jsonResponse(
      {
        ok: false,
        error: `CrewAI bridge could not complete the turn: ${String(err && err.message || err).slice(0, 300)}`,
        source: SOURCE,
      },
      502,
    );
  }

  if (!reply) {
    reply =
      "I am sorry, I could not complete that check just now. I have flagged your message so a human admin can follow up on your case.";
  }

  // Reliability guard: if the LLM skipped a required escalation, perform it now.
  if (escalationIntent(message) && !ctx.escalated) {
    const priority = /\b(urgent|asap|fraud|stolen|hacked)\b/i.test(message) ? "urgent" : "normal";
    const out = await callEscalateToAdmin(env, ctx, userId, message, priority);
    if (out && out.ok) {
      const ref = out.ticket_ref ? ` (reference ${out.ticket_ref})` : "";
      if (!/human|admin/i.test(reply)) {
        reply =
          `I have escalated this to a human admin, who will follow up on your case${ref}. ` +
          `I will not guess or promise an outcome here.`;
      }
    }
  }

  // If the model produced no account tool call for a clear account question, run the tool so
  // the caller sees real tool usage metadata.
  if (accountIntent(message) && !ctx.toolsUsed.includes("check_account_status")) {
    try { await callCheckAccountStatus(env, ctx, userId); } catch (_) {}
  }

  return jsonResponse({
    reply: String(reply).trim().slice(0, 4000),
    tools_used: ctx.toolsUsed,
    escalated: !!ctx.escalated,
    ticket_id: ctx.ticket_id,
    ticket_ref: ctx.ticket_ref,
    source: SOURCE,
    provider: activeCfg.provider,
    model: activeCfg.model,
  });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname.replace(/\/+$/, "") || "/";
    const method = request.method;

    if (path === "/health" && method === "GET") {
      const candidates = llmCandidates(env);
      const cfg = candidates.length ? candidates[0] : null;
      return jsonResponse({
        ok: true,
        service: SERVICE,
        crewai_available: true,
        runtime: "cloudflare-worker",
        llm_configured: !!cfg,
        provider: cfg ? cfg.provider : null,
        model: cfg ? cfg.model : null,
        llm_providers: candidates.map((c) => ({ provider: c.provider, model: c.model })),
        worker_url: workerUrl(env),
        secret_configured: !!expectedSecret(env),
      });
    }

    if (path === "/handle_offline_chat" && method === "POST") {
      const authError = checkSecret(request, env);
      if (authError) return authError;
      let body;
      try {
        body = await request.json();
      } catch (_) {
        return jsonResponse({ ok: false, error: "Invalid JSON body.", source: SOURCE }, 400);
      }
      if (!body || typeof body !== "object") {
        return jsonResponse({ ok: false, error: "Invalid JSON body.", source: SOURCE }, 400);
      }
      return handleOfflineChat(env, body);
    }

    if (path === "/" && method === "GET") {
      return jsonResponse({ ok: true, service: SERVICE, health: "/health" });
    }

    return jsonResponse({ ok: false, error: "Not found" }, 404);
  },
};
