
export const state = { settings: new Map(), rows: new Map(), today: '2026-12-07' };
const __name = (f, n) => f;
const num2 = (v) => Number(v) || 0;
const today2 = () => state.today;
async function tgSetting(env, key, fallback = null) {
  return state.settings.has(key) ? state.settings.get(key) : fallback;
}
var investorSchemaReady = false;
async function ensureInvestorCount(env) {
  if (investorSchemaReady) return;
  try {
    await env.DB.prepare(
      `CREATE TABLE IF NOT EXISTS investor_count_daily (
         day TEXT PRIMARY KEY,
         value INTEGER NOT NULL,
         source TEXT NOT NULL DEFAULT 'auto',
         updated_by TEXT,
         updated_at TEXT NOT NULL DEFAULT (datetime('now')))`
    ).run();
    investorSchemaReady = true;
  } catch (_) {
  }
}
__name(ensureInvestorCount, "ensureInvestorCount");
function investorDaySeed(day) {
  let h = 2166136261;
  const s2 = String(day || "");
  for (let i = 0; i < s2.length; i++) {
    h ^= s2.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}
__name(investorDaySeed, "investorDaySeed");
function investorStep(day, base) {
  const seed = investorDaySeed(day);
  const rate = 5e-4 + seed % 1500 / 1e6;
  return Math.max(1, Math.round(base * rate) + seed % 7);
}
__name(investorStep, "investorStep");
async function investorSeedValue(env) {
  try {
    const marketing = num2(await tgSetting(env, "stat_investors", ""));
    if (marketing > 0) return Math.round(marketing);
  } catch (_) {
  }
  try {
    const row = await env.DB.prepare(
      `SELECT COUNT(*) AS v FROM users WHERE COALESCE(role, 'investor') <> 'admin'`
    ).first();
    return Math.max(1, num2(row && row.v));
  } catch (_) {
    return 1;
  }
}
__name(investorSeedValue, "investorSeedValue");
async function resolveInvestorCount(env, day) {
  const want = /^\d{4}-\d{2}-\d{2}$/.test(String(day || "")) ? String(day) : today2();
  try {
    await ensureInvestorCount(env);
    const adminRow = await env.DB.prepare(
      `SELECT value FROM investor_count_daily WHERE day = ? AND source = 'admin'`
    ).bind(want).first();
    if (adminRow && num2(adminRow.value) > 0) {
      return { value: Math.max(1, Math.round(num2(adminRow.value))), source: "admin-day", day: want };
    }
    const standing = Math.round(num2(await tgSetting(env, "tg_investor_count", "")));
    if (standing > 0) return { value: standing, source: "admin-standing", day: want };
    const stored = await env.DB.prepare(
      `SELECT value FROM investor_count_daily WHERE day = ?`
    ).bind(want).first();
    if (stored && num2(stored.value) > 0) {
      return { value: Math.max(1, Math.round(num2(stored.value))), source: "auto", day: want };
    }
    const prev = await env.DB.prepare(
      `SELECT day, value FROM investor_count_daily WHERE day < ? ORDER BY day DESC LIMIT 1`
    ).bind(want).first();
    let value;
    if (prev && num2(prev.value) > 0) {
      value = Math.round(num2(prev.value));
      const from = Date.parse(`${String(prev.day).slice(0, 10)}T00:00:00Z`);
      const to = Date.parse(`${want}T00:00:00Z`);
      const gap = Number.isFinite(from) && Number.isFinite(to) ? Math.min(400, Math.max(1, Math.round((to - from) / 864e5))) : 1;
      let cursor = from;
      for (let i = 0; i < gap; i++) {
        cursor += 864e5;
        const key = new Date(cursor).toISOString().slice(0, 10);
        value += investorStep(key, value);
      }
    } else {
      value = await investorSeedValue(env);
    }
    value = Math.max(1, Math.round(value));
    await env.DB.prepare(
      `INSERT OR IGNORE INTO investor_count_daily (day, value, source) VALUES (?, ?, 'auto')`
    ).bind(want, value).run();
    const settled = await env.DB.prepare(
      `SELECT value, source FROM investor_count_daily WHERE day = ?`
    ).bind(want).first();
    return {
      value: settled && num2(settled.value) > 0 ? Math.round(num2(settled.value)) : value,
      source: settled && settled.source === "admin" ? "admin-day" : "auto",
      day: want
    };
  } catch (e) {
    console.warn("investor count fallback:", String(e && e.message || e).slice(0, 200));
    let fallback = 1;
    try {
      fallback = Math.max(1, Math.round(num2(await tgSetting(env, "stat_investors", ""))));
    } catch (_) {
      fallback = 1;
    }
    return { value: fallback, source: "fallback", day: want };
  }
}
__name(resolveInvestorCount, "resolveInvestorCount");
async function investorCountStatus(env) {
  const day = today2();
  const effective = await resolveInvestorCount(env, day);
  let standing = 0;
  let override = null;
  let upcoming = [];
  try {
    standing = Math.round(num2(await tgSetting(env, "tg_investor_count", "")));
  } catch (_) {
    standing = 0;
  }
  try {
    await ensureInvestorCount(env);
    override = await env.DB.prepare(
      `SELECT day, value, updated_by, updated_at FROM investor_count_daily
        WHERE day = ? AND source = 'admin'`
    ).bind(day).first();
    const { results } = await env.DB.prepare(
      `SELECT day, value, updated_by, updated_at FROM investor_count_daily
        WHERE source = 'admin' AND day > ? ORDER BY day ASC LIMIT 5`
    ).bind(day).all();
    upcoming = results || [];
  } catch (_) {
    override = null;
    upcoming = [];
  }
  return {
    day,
    effective: effective.value,
    source: effective.source,
    label: effective.source === "admin-day" ? "admin-set for today" : effective.source === "admin-standing" ? "admin-set standing value" : effective.source === "auto" ? "automatic (varies daily)" : "fallback (settings read failed)",
    standing: standing || null,
    override: override || null,
    upcoming
  };
}
__name(investorCountStatus, "investorCountStatus");
export { resolveInvestorCount, investorCountStatus };
