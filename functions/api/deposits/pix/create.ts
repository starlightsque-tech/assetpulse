/**
 * POST /api/deposits/pix/create
 *
 * Body: { fiat_amount_brl: number }
 * Auth: ap_session cookie (or Authorization: Bearer <session token>)
 *
 * Inserts a `pending` pix_deposits row and returns the Guardarian hosted
 * checkout URL. Zero-KYB: no Guardarian API key and no webhook are needed —
 * the customer pays in Guardarian's own checkout and the money lands in the
 * AssetPulse admin TRON wallet, which is what verify-tx later proves on-chain.
 */

import { requireUser, readJson, asNumber, ok, fail, guardarianCheckoutUrl, pixAsset, pixAssetWallet, type Env } from '../../../utils/session';

const MIN_BRL = 50;
const MAX_BRL = 50000;
const MAX_PER_DAY = 10;

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  const { user, error } = await requireUser(request, env);
  if (error) return error;

  const body = await readJson<{ fiat_amount_brl?: unknown; asset?: unknown }>(request);
  const brl = asNumber(body.fiat_amount_brl);
  if (!Number.isFinite(brl) || brl < MIN_BRL) return fail(`Minimum deposit is R$ ${MIN_BRL}.`, 400);
  if (brl > MAX_BRL) return fail(`Maximum deposit is R$ ${MAX_BRL}.`, 400);

  const asset = pixAsset(body.asset) || pixAsset('USDT');
  if (!asset) return fail('Choose Bitcoin (BTC) or USDT (TRC-20).', 400);
  const admin = pixAssetWallet(env, asset.ticker as 'BTC' | 'USDT');
  if (asset.kind === 'trc20' && !/^T[1-9A-HJ-NP-Za-km-z]{33}$/.test(admin)) {
    return fail('ADMIN_TRON_WALLET is not configured on this deployment.', 503);
  }
  if (asset.kind === 'btc' && !/^(bc1|[13])[a-zA-HJ-NP-Z0-9]{25,90}$/.test(admin)) {
    return fail('ADMIN_BTC_WALLET is not configured on this deployment.', 503);
  }

  // Rate limit: 10 new PIX deposits per user per rolling 24 hours.
  const recent = await env.DB.prepare(
    `SELECT COUNT(*) AS n FROM pix_deposits
      WHERE user_id = ? AND created_at > datetime('now','-1 day')`
  )
    .bind(user!.id)
    .first<{ n: number }>();
  if (Number(recent?.n || 0) >= MAX_PER_DAY) {
    return fail('Daily limit reached — 10 PIX deposits per day.', 429);
  }

  const ins = await env.DB.prepare(
    `INSERT INTO pix_deposits (user_id, fiat_amount_brl, asset, network, status)
     VALUES (?, ?, ?, ?, 'pending')`
  )
    .bind(user!.id, Math.round(brl * 100) / 100, asset.ticker, asset.kind === 'btc' ? 'BTC' : 'TRC20')
    .run();

  const id = ins.meta?.last_row_id ?? null;
  const { url, mode, prefill } = guardarianCheckoutUrl(env, brl, asset.ticker as 'BTC' | 'USDT');

  return ok({
    deposit_id: id,
    status: 'pending',
    asset: asset.ticker,
    network: asset.kind === 'btc' ? 'BTC' : 'TRC20',
    fiat_amount_brl: Math.round(brl * 100) / 100,
    currency: 'BRL',
    estimated_usdt: Math.round((brl / 5.5) * 100) / 100, // indicative only
    checkout_url: url,
    checkout_mode: mode,
    prefill_supported: prefill,
    admin_wallet: admin,
    fiat_rails: ['bank_transfer', 'card', 'pix', 'ach', 'sepa', 'google_pay'],
    notice: prefill
      ? `Guardarian opens with the amount and ${asset.ticker}/${asset.network} preselected.`
      : `Guardarian has no keyless way to prefill the payout address: paste the AssetPulse ${asset.ticker} wallet shown on this page into Guardarian checkout.`,
  });
};
