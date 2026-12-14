/**
 * GET /api/admin/deposits/pix
 *
 * Admin only. Returns the queue of verified deposits waiting for credit, plus
 * recently approved/rejected history.
 */

import { requireAdmin, ok, type Env } from '../../../utils/session';

interface Row {
  id: number;
  user_id: number;
  email: string | null;
  full_name: string | null;
  fiat_amount_brl: number;
  usdt_received: number | null;
  payout_hash: string | null;
  status: string;
  amount_warning: number;
  created_at: string;
  verified_at: string | null;
  approved_at: string | null;
  approved_by: string | null;
  first_deposit_at: string | null;
}

export const onRequestGet: PagesFunction<Env> = async ({ request, env }) => {
  const { error } = await requireAdmin(request, env);
  if (error) return error;

  const { results } = await env.DB.prepare(
    `SELECT d.id, d.user_id, u.email, u.full_name, d.fiat_amount_brl, d.usdt_received,
            d.payout_hash, d.status, d.amount_warning, d.created_at, d.verified_at,
            d.approved_at, d.approved_by, u.first_deposit_at
       FROM pix_deposits d LEFT JOIN users u ON u.id = d.user_id
      ORDER BY d.id DESC LIMIT 200`
  ).all<Row>();

  const rows = (results || []).map((r) => ({
    ...r,
    tronscan_url: r.payout_hash ? `https://tronscan.org/#/transaction/${r.payout_hash}` : null,
    // Preview only: approval decides, this is what the operator should expect.
    welcome_bonus_preview: !r.first_deposit_at ? 10 : 0,
    usdt_received: r.usdt_received == null ? null : Number(r.usdt_received),
  }));

  return ok({
    ready: rows.filter((r) => r.status === 'ready_to_approve'),
    approved: rows.filter((r) => r.status === 'approved'),
    rejected: rows.filter((r) => ['rejected', 'expired'].includes(r.status)),
    pending: rows.filter((r) => r.status === 'pending'),
  });
};
