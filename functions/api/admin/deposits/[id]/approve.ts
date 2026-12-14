/**
 * POST /api/admin/deposits/:id/approve
 *
 * Admin only. Approves a `ready_to_approve` PIX deposit and credits it in one
 * atomic D1 batch:
 *
 *   1. claim   UPDATE … WHERE id = ? AND status = 'ready_to_approve'  → 0 rows means
 *              "already approved": a second POST can never double-credit.
 *   2. deposit ledger row   bucket 'deposit', entry_type 'PIX_DEPOSIT'
 *   3. welcome bonus        bucket 'bonus',   entry_type 'WELCOME_BONUS' (only if the
 *                           user has no approved deposit yet; a unique partial index
 *                           on ledger(entry_type) also blocks a double claim)
 *   4. referral bonus       bucket 'capital', entry_type 'REFERRAL_BONUS',
 *                           ROUND(usdt * 0.085, 2), only when referred_by is set
 *
 * Balances are derived by summing ledger rows (see v_user_balances in schema.sql);
 * nothing is incremented in place.
 */

import { requireAdmin, ok, fail, type Env } from '../../../../utils/session';

const WELCOME_BONUS_USD = 10;
const REFERRAL_PCT = 0.085;
const REFERRAL_BUCKET = 'capital';

export const onRequestPost: PagesFunction<Env> = async ({ request, env, params }) => {
  const { user: admin, error } = await requireAdmin(request, env);
  if (error) return error;

  const id = Number(Array.isArray(params.id) ? params.id[0] : params.id);
  if (!Number.isInteger(id) || id <= 0) return fail('Invalid deposit id.', 400);

  const dep = await env.DB.prepare(
    `SELECT d.id, d.user_id, d.status, d.usdt_received, d.payout_hash, d.fiat_amount_brl,
            u.referred_by, u.first_deposit_at, u.email
       FROM pix_deposits d LEFT JOIN users u ON u.id = d.user_id
      WHERE d.id = ?`
  )
    .bind(id)
    .first<{
      id: number;
      user_id: number;
      status: string;
      usdt_received: number | null;
      payout_hash: string | null;
      fiat_amount_brl: number;
      referred_by: number | null;
      first_deposit_at: string | null;
      email: string | null;
    }>();

  if (!dep) return fail('Deposit not found.', 404);
  if (dep.status === 'approved') return fail('This deposit is already approved.', 409, { idempotent: true });
  if (dep.status !== 'ready_to_approve') {
    return fail(`This deposit is ${dep.status}, not ready_to_approve.`, 409);
  }

  const usdt = Number(dep.usdt_received);
  if (!Number.isFinite(usdt) || usdt <= 0) return fail('This deposit has no verified USDT amount.', 422);

  const reviewer = String(admin!.email || admin!.id);
  const isFirstDeposit = !dep.first_deposit_at;
  const referralAmount = dep.referred_by ? Math.round(usdt * REFERRAL_PCT * 100) / 100 : 0;

  // A single batch: D1 runs it as one transaction, so either every ledger row is
  // written or none is.
  const statements = [
    env.DB.prepare(
      `UPDATE pix_deposits
          SET status = 'approved', approved_by = ?, approved_at = datetime('now')
        WHERE id = ? AND status = 'ready_to_approve'`
    ).bind(reviewer, id),

    env.DB.prepare(
      `INSERT INTO ledger (user_id, bucket, kind, amount, asset, note, entry_type, reference_id, tx_hash, reviewer_id)
       SELECT ?, 'deposit', 'PIX_DEPOSIT', ?, 'USDT', ?, 'PIX_DEPOSIT', ?, ?, ?
        WHERE EXISTS (SELECT 1 FROM pix_deposits WHERE id = ? AND status = 'approved' AND approved_by = ?)`
    ).bind(
      dep.user_id,
      usdt,
      `PIX deposit R$ ${Number(dep.fiat_amount_brl || 0).toFixed(2)} · ${usdt.toFixed(2)} USDT`,
      id,
      dep.payout_hash,
      reviewer,
      id,
      reviewer
    ),
  ];

  if (isFirstDeposit) {
    statements.push(
      env.DB.prepare(
        `INSERT INTO ledger (user_id, bucket, kind, amount, asset, note, entry_type, reference_id, reviewer_id)
         SELECT ?, 'bonus', 'WELCOME_BONUS', ?, 'USDT', 'Welcome bonus — first deposit', 'WELCOME_BONUS', ?, ?
          WHERE NOT EXISTS (SELECT 1 FROM ledger WHERE user_id = ? AND entry_type = 'WELCOME_BONUS')`
      ).bind(dep.user_id, WELCOME_BONUS_USD, id, reviewer, dep.user_id)
    );
    statements.push(
      env.DB.prepare(`UPDATE users SET first_deposit_at = datetime('now') WHERE id = ? AND first_deposit_at IS NULL`).bind(
        dep.user_id
      )
    );
  }

  if (dep.referred_by && referralAmount > 0) {
    statements.push(
      env.DB.prepare(
        `INSERT INTO ledger (user_id, bucket, kind, amount, asset, note, entry_type, reference_id, reviewer_id)
         SELECT ?, ?, 'REFERRAL_BONUS', ?, 'USDT', ?, 'REFERRAL_BONUS', ?, ?
          WHERE NOT EXISTS (
            SELECT 1 FROM ledger WHERE user_id = ? AND entry_type = 'REFERRAL_BONUS' AND reference_id = ?
          )`
      ).bind(
        dep.referred_by,
        REFERRAL_BUCKET,
        referralAmount,
        `Referral bonus — ${REFERRAL_PCT * 100}% of deposit #${id}`,
        id,
        reviewer,
        dep.referred_by,
        id
      )
    );
  }

  let results: D1Result[];
  try {
    results = await env.DB.batch(statements);
  } catch (e: any) {
    return fail(`Approval failed and was rolled back: ${String(e?.message || e).slice(0, 160)}`, 500);
  }

  const changed = Number(results?.[0]?.meta?.changes || 0);
  if (!changed) {
    const again = await env.DB.prepare('SELECT status FROM pix_deposits WHERE id = ?').bind(id).first<{ status: string }>();
    return fail(`This deposit is already ${again?.status || 'settled'} — nothing was credited twice.`, 409, { idempotent: true });
  }

  const sums = await env.DB.prepare(
    `SELECT bucket, ROUND(COALESCE(SUM(amount),0), 2) AS total
       FROM ledger WHERE user_id = ? GROUP BY bucket`
  )
    .bind(dep.user_id)
    .all<{ bucket: string; total: number }>();

  return ok({
    id,
    status: 'approved',
    credited_usdt: usdt,
    welcome_bonus: isFirstDeposit ? WELCOME_BONUS_USD : 0,
    referral_bonus: referralAmount,
    balances: Object.fromEntries((sums.results || []).map((r) => [r.bucket, Number(r.total)])),
    message: `Deposit #${id} approved — ${usdt.toFixed(2)} USDT credited${
      isFirstDeposit ? ' plus the $10 welcome bonus' : ''
    }${referralAmount ? ` and ${referralAmount.toFixed(2)} USDT referral bonus` : ''}.`,
  });
};
