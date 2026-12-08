/* Offline test of the real resolver code lifted from worker/app-worker.js. */
import { state, resolveInvestorCount, investorCountStatus } from './rc.mjs';

state.settings.set('stat_investors', '120000');

const DB = {
  prepare(sql) {
    const norm = sql.replace(/\s+/g, ' ').trim();
    let args = [];
    return {
      bind(...a) { args = a; return this; },
      async first() {
        if (/FROM settings WHERE key/.test(norm)) return state.settings.has(args[0]) ? { value: state.settings.get(args[0]) } : null;
        if (norm.includes("source = 'admin'") && norm.includes('WHERE day = ?')) {
          const r = state.rows.get(args[0]); return r && r.source === 'admin' ? r : null;
        }
        if (norm.startsWith('SELECT value FROM investor_count_daily WHERE day = ?')) return state.rows.get(args[0]) || null;
        if (norm.includes('WHERE day < ? ORDER BY day DESC LIMIT 1')) {
          const days = [...state.rows.keys()].filter((d) => d < args[0]).sort();
          return days.length ? state.rows.get(days[days.length - 1]) : null;
        }
        if (norm.startsWith('SELECT value, source FROM investor_count_daily')) return state.rows.get(args[0]) || null;
        if (norm.includes('COUNT(*) AS v FROM users')) return { v: 246 };
        throw new Error('unhandled first: ' + norm);
      },
      async run() {
        if (norm.startsWith('CREATE TABLE')) return { success: true };
        if (norm.startsWith('INSERT OR IGNORE INTO investor_count_daily')) {
          const [day, value] = args;
          if (!state.rows.has(day)) state.rows.set(day, { day, value, source: 'auto' });
          return { success: true };
        }
        if (norm.startsWith('INSERT INTO investor_count_daily')) {
          const [day, value, who] = args;
          state.rows.set(day, { day, value, source: 'admin', updated_by: who, updated_at: '2026-12-07 17:00:00' });
          return { success: true };
        }
        if (norm.startsWith('DELETE FROM investor_count_daily')) { state.rows.delete(args[0]); return { success: true }; }
        throw new Error('unhandled run: ' + norm);
      },
      async all() {
        const days = [...state.rows.values()].filter((r) => r.source === 'admin' && r.day > args[0]).sort((a, b) => a.day.localeCompare(b.day)).slice(0, 5);
        return { results: days };
      },
    };
  },
};
const env = { DB };
const show = (label, r) => console.log(label.padEnd(30), JSON.stringify(r));

show('auto 2026-12-07', await resolveInvestorCount(env, '2026-12-07'));
show('auto 2026-12-08', await resolveInvestorCount(env, '2026-12-08'));
show('auto 2026-12-09', await resolveInvestorCount(env, '2026-12-09'));
show('auto 2026-12-08 again', await resolveInvestorCount(env, '2026-12-08'));
state.settings.set('tg_investor_count', '150000');
show('standing 2026-12-10', await resolveInvestorCount(env, '2026-12-10'));
state.rows.set('2026-12-10', { day: '2026-12-10', value: 151234, source: 'admin', updated_by: 'test' });
show('dated override 2026-12-10', await resolveInvestorCount(env, '2026-12-10'));
show('standing next day 12-11', await resolveInvestorCount(env, '2026-12-11'));
state.settings.delete('tg_investor_count');
state.rows.delete('2026-12-10');
show('auto after clear 12-11', await resolveInvestorCount(env, '2026-12-11'));
console.log('status', JSON.stringify(await investorCountStatus(env)));
