/* A real SQLite-backed D1 shim (node:sqlite) so the deployed Worker bundle can
   be exercised for real — statements, constraints, errors — with no network. */
import { DatabaseSync } from 'node:sqlite';

const norm = (v) => {
  if (v === undefined) return null;
  if (typeof v === 'boolean') return v ? 1 : 0;
  if (v instanceof Date) return v.toISOString();
  return v;
};

class Stmt {
  constructor(db, sql, params = []) {
    this.db = db;
    this.sql = sql;
    this.params = params;
  }
  bind(...args) { return new Stmt(this.db, this.sql, args.map(norm)); }
  _st() { return this.db.prepare(this.sql); }
  async first(col) {
    const row = this._st().get(...this.params);
    if (!row) return null;
    if (col) return row[col] == null ? null : row[col];
    return row;
  }
  async all() {
    const rows = this._st().all(...this.params);
    return { results: rows, meta: {} };
  }
  async run() {
    const info = this._st().run(...this.params);
    return { success: true, meta: { last_row_id: Number(info.lastInsertRowid || 0), changes: Number(info.changes || 0) } };
  }
}

export function makeD1(file) {
  const db = new DatabaseSync(file);
  db.exec('PRAGMA journal_mode = WAL;');
  return {
    _db: db,
    prepare: (sql) => new Stmt(db, sql),
    async batch(list) {
      const out = [];
      for (const s of list) out.push(await s.run ? await s.run() : s);
      return out;
    },
    exec: (sql) => db.exec(sql),
  };
}
