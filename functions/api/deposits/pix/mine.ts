/** GET /api/deposits/pix/mine — the caller's own PIX deposits. */
import { requireUser, ok, type Env } from '../../../utils/session';

export const onRequestGet: PagesFunction<Env> = async ({ request, env }) => {
  const { user, error } = await requireUser(request, env);
  if (error) return error;
  const { results } = await env.DB.prepare(
    `SELECT id, fiat_amount_brl, usdt_received, payout_hash, status, amount_warning, verify_note, created_at, verified_at, approved_at
       FROM pix_deposits WHERE user_id = ? ORDER BY id DESC LIMIT 20`
  )
    .bind(user!.id)
    .all();
  return ok({ deposits: results || [] });
};
