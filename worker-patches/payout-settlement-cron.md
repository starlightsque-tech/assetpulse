# Payout settlement — 10-minute cron + payout lock

_Applied 2026-12-02 against the `app` Worker (version 321)._

The Worker source is not in this repository. These are the exact changes made to
the deployed bundle, so a future wrangler deploy from source can reproduce them.

## 1. Trigger

```
schedules: 0 * * * *  |  */10 * * * *  |  */30 * * * *  |  */5 * * * *
```

The old `10 0 * * *` daily trigger was replaced by `*/10 * * * *`.

## 2. `scheduled()` — dedicated settlement branch

```js
const payoutTick = cron === "*/10 * * * *";

if (payoutTick) {
  const tick = { days: 0, plans: 0, paid: 0, settled: 0, reinvested: 0 };
  try {
    await ensureEngine(env);
    const paid = await distributePending(env, 60);
    for (const d of paid || []) {
      tick.days += 1;
      tick.plans += Number(d?.plans) || 0;
      tick.paid = Math.round((tick.paid + (Number(d?.paid) || 0)) * 1e8) / 1e8;
    }
  } catch (e) { tick.distribute_error = String(e && e.message || e).slice(0, 300); }
  try {
    const settled = await settleMatured(env);
    tick.settled = (settled || []).length;
    tick.reinvested = (settled || []).filter((x) => x.reinvested).length;
  } catch (e) { tick.settle_error = String(e && e.message || e).slice(0, 300); }
  await beat(env, "daily_payout", { ok: !tick.distribute_error && !tick.settle_error, detail: tick });
}
```

`CRON_JOBS` now records `daily_payout` as `*/10 * * * *` with a 25-minute
staleness window (was 1500).

## 3. Payout lock (database)

Postgres objects on the app schema:

```sql
create table public.payout_locks (
  investment_id bigint primary key,
  user_id bigint, plan_id bigint, amount numeric,
  locked_at timestamptz not null default now()
);
create function public.ap_payout_lock() returns trigger ... -- inserts the lock row
create trigger trg_payout_lock after update of status on public.investments
  for each row when (new.status = 'completed' and old.status is distinct from 'completed')
  execute function public.ap_payout_lock();
```

A second settlement of the same investment aborts on the primary key, on top of
the existing `UPDATE ... WHERE status = 'active'` claim and the
`payout_settlements(investment_id)` unique index.

## 4. Postgres fixes found by the regression

```sql
-- deposit approval / balance top-up: "column reference amount is ambiguous"
... ON CONFLICT (user_id, asset) DO UPDATE SET amount = asset_balances.amount + excluded.amount

-- settlement: ON CONFLICT target had no unique constraint
create unique index payout_settlements_investment_uidx on public.payout_settlements(investment_id);

-- new sign-ups landed with NULL role/status/tier/reinvest_slots
alter table public.users alter column role set default 'investor';
alter table public.users alter column status set default 'active';
alter table public.users alter column tier set default 'free';
alter table public.users alter column reinvest_slots set default 2;
alter table public.users alter column reinvest_used set default 0;
alter table public.investments alter column status set default 'active';
```
