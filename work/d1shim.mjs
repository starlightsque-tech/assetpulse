/* Live D1 over the Cloudflare REST API — lets the real worker bundle run in
   Node against the production database without any write to the repo. */
const ACCOUNT = process.env.CF_ACCOUNT;
const DB = process.env.CF_D1_ID;
const TOKEN = process.env.CF_TOKEN;
const URL = `https://api.cloudflare.com/client/v4/accounts/${ACCOUNT}/d1/database/${DB}/query`;
let calls = 0;

export async function sql(stmt, params = []) {
  calls++;
  const res = await fetch(URL, {
    method: 'POST',
    headers: { authorization: `Bearer ${TOKEN}`, 'content-type': 'application/json' },
    body: JSON.stringify({ sql: stmt, params: params.map((p) => (p === undefined ? null : p)) }),
  });
  const j = await res.json();
  if (!j.success) throw new Error(`d1: ${JSON.stringify(j.errors).slice(0, 300)}`);
  return j.result[0];
}

export function makeDB() {
  const stmt = (query) => {
    let params = [];
    const api = {
      bind(...a) { params = a; return api; },
      async first() { const r = await sql(query, params); return (r.results && r.results[0]) || null; },
      async all() { const r = await sql(query, params); return { results: r.results || [], meta: r.meta }; },
      async run() { const r = await sql(query, params); return { success: true, meta: r.meta || {} }; },
    };
    return api;
  };
  return {
    prepare: stmt,
    async batch(list) { const out = []; for (const s of list) out.push(await s.run()); return out; },
    calls: () => calls,
  };
}
