/**
 * POST /api/deposits/pix/verify-tx
 *
 * Body: { deposit_id: number, tx_hash: string }
 * Auth: ap_session cookie (or Bearer <session token>) — the deposit must be
 *       owned by the caller.
 *
 * Verifies a TRON TRC-20 USDT transfer against TronGrid and, only if all five
 * checks pass, moves the deposit to `ready_to_approve`. Nothing is credited
 * here: an admin still has to approve it.
 *
 * The five checks
 *   1. replay      — the hash is not already attached to another deposit
 *   2. confirmed   — contractRet === 'SUCCESS' and the event has a block number,
 *                    and block_timestamp >= the deposit's created_at
 *   3. token       — contract == TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t, event 'Transfer'
 *   4. recipient   — the ABI `to` decoded to Base58 equals ADMIN_TRON_WALLET
 *   5. amount      — usdt = Number(result.value) / 1e6, and it is sanity-checked
 *                    against the BRL the user said they paid
 */

import {
  requireUser,
  readJson,
  ok,
  fail,
  pixAsset,
  pixAssetWallet,
  type Env,
} from '../../../utils/session';
import {
  fetchUsdtTransfer,
  tronAddressToHex,
  sameAddress,
  TronGridError,
  TRON_USDT_CONTRACT,
} from '../../../utils/tron';

const MAX_VERIFY_PER_HOUR = 20;
// BRL per USD used only to sanity-check the declared amount; the authoritative
// number is always the on-chain value.
const BRL_PER_USD = 5.5;
const TOLERANCE_LOW = 0.5;  // accept 50 % under (provider fees, FX drift)
const TOLERANCE_HIGH = 1.6; // flag anything 60 % over

interface Body {
  deposit_id?: unknown;
  tx_hash?: unknown;
}

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  const { user, error } = await requireUser(request, env);
  if (error) return error;

  const body = await readJson<Body>(request);
  const depositId = Number(body.deposit_id);
  const txHash = String(body.tx_hash || '').trim().toLowerCase();
  if (!Number.isInteger(depositId) || depositId <= 0) return fail('deposit_id is required.', 400);
  if (!/^[0-9a-f]{64}$/.test(txHash)) return fail('Enter the 64-character TRON transaction hash (TXID).', 400);

  const dep = await env.DB.prepare(
    'SELECT id, user_id, fiat_amount_brl, asset, network, status, created_at FROM pix_deposits WHERE id = ? AND user_id = ?'
  )
    .bind(depositId, user!.id)
    .first<{
      id: number;
      user_id: number;
      fiat_amount_brl: number;
      asset: string | null;
      network: string | null;
      status: string;
      created_at: string;
    }>();
  if (!dep) return fail('Deposit not found.', 404);
  if (dep.status === 'approved') return fail('This deposit is already approved.', 409);
  if (dep.status === 'ready_to_approve') return fail('This deposit is already verified and waiting for approval.', 409);

  // Cheap rate limit on verification attempts (each one costs a TronGrid call).
  const attempts = await env.DB.prepare(
    `SELECT COUNT(*) AS n FROM pix_deposits
      WHERE user_id = ? AND verify_note IS NOT NULL AND created_at > datetime('now','-1 hour')`
  )
    .bind(user!.id)
    .first<{ n: number }>();
  if (Number(attempts?.n || 0) > MAX_VERIFY_PER_HOUR) {
    return fail('Too many verification attempts — wait a few minutes.', 429);
  }

  // ---- 1. replay protection (before spending a TronGrid call) ------------
  const used = await env.DB.prepare('SELECT id FROM pix_deposits WHERE payout_hash = ? AND id <> ? LIMIT 1')
    .bind(txHash, depositId)
    .first<{ id: number }>();
  if (used) return fail('This transaction hash has already been used for another deposit.', 409, { check: 'replay' });

  /* The chain is chosen by the stored deposit, never by the browser. */
  const asset = pixAsset(dep.asset || dep.network || 'USDT') || pixAsset('USDT')!;
  const note = async (text: string) => {
    await env.DB.prepare('UPDATE pix_deposits SET verify_note = ? WHERE id = ?').bind(text.slice(0, 300), depositId).run().catch(() => {});
  };

  let received = 0;
  let toAddress = '';
  let blockNumber = 0;
  let blockTimestamp = 0;
  let confirmed = false;

  if (asset.kind === 'btc') {
    // ---- Bitcoin: public, keyless blockstream.info ----------------------
    const wallet = pixAssetWallet(env, 'BTC');
    if (!/^(bc1|[13])[a-zA-HJ-NP-Z0-9]{25,90}$/.test(wallet)) return fail('ADMIN_BTC_WALLET is not configured.', 503);
    const base = String(env.BLOCKSTREAM_API_URL || 'https://blockstream.info/api').replace(/\/+$/, '');
    let tx: any = null;
    let status: any = null;
    try {
      const r1 = await fetch(`${base}/tx/${txHash}`, { headers: { accept: 'application/json' } });
      if (r1.status === 404) return fail('That Bitcoin transaction was not found — check the TXID.', 422, { check: 'token' });
      if (r1.status === 429) return fail('The Bitcoin explorer is rate limiting us. Retry in a minute.', 429, { retryable: true, check: 'explorer' });
      if (!r1.ok) return fail(`Bitcoin explorer responded ${r1.status}.`, 502, { check: 'explorer' });
      tx = await r1.json();
      const r2 = await fetch(`${base}/tx/${txHash}/status`, { headers: { accept: 'application/json' } });
      if (r2.ok) status = await r2.json();
    } catch (_) {
      return fail('Could not reach the Bitcoin explorer. Try again shortly.', 502, { check: 'explorer' });
    }
    let sats = 0;
    for (const out of (tx?.vout || [])) {
      if (String(out?.scriptpubkey_address || '') === wallet) sats += Number(out.value) || 0;
    }
    if (!sats) {
      await note('no BTC output pays the admin wallet');
      return fail(`That transaction has no output paying the AssetPulse Bitcoin wallet (${wallet}).`, 422, { check: 'recipient' });
    }
    received = Math.round((sats / 1e8) * 1e8) / 1e8;
    toAddress = wallet;
    blockNumber = Number(status?.block_height) || 0;
    blockTimestamp = (Number(status?.block_time) || 0) * 1000;
    confirmed = status?.confirmed === true && blockNumber > 0;
  } else {
    const admin = pixAssetWallet(env, 'USDT');
    if (!/^T[1-9A-HJ-NP-Za-km-z]{33}$/.test(admin)) return fail('ADMIN_TRON_WALLET is not configured.', 503);
    const adminHex = await tronAddressToHex(admin);

    let transfer;
    try {
      transfer = await fetchUsdtTransfer(txHash, { apiKey: env.TRONGRID_API_KEY });
    } catch (e) {
      if (e instanceof TronGridError) return fail(e.message, e.status, { retryable: e.retryable, check: 'trongrid' });
      return fail('Could not reach TronGrid. Try again shortly.', 502, { check: 'trongrid' });
    }

    if (!transfer) {
      await note('no USDT Transfer event in this transaction');
      return fail(
        `No USDT (TRC-20) transfer found in that transaction. Check that you pasted the transaction hash, not an address.`,
        422,
        { check: 'token' }
      );
    }

    // ---- 3. token contract + event name --------------------------------
    if (transfer.contract !== TRON_USDT_CONTRACT || transfer.eventName !== 'Transfer') {
      await note('wrong token contract');
      return fail('That is not a USDT (TRC-20) transfer.', 422, { check: 'token' });
    }

    // ---- 4. recipient is the AssetPulse admin wallet --------------------
    if (!sameAddress(transfer.toHex, adminHex)) {
      await note('wrong recipient ' + transfer.toAddress);
      return fail(
        `That transfer went to ${transfer.toAddress}, not the AssetPulse wallet. Deposits sent elsewhere cannot be credited.`,
        422,
        { check: 'recipient' }
      );
    }

    received = Math.round(transfer.usdt * 1e6) / 1e6;
    toAddress = transfer.toAddress;
    blockNumber = transfer.blockNumber;
    blockTimestamp = transfer.blockTimestamp;
    confirmed = transfer.confirmed;
  }

  // ---- 2. confirmed + after the deposit was created ----------------------
  if (!confirmed) {
    await note('not confirmed yet');
    return fail('That transaction is not confirmed yet — wait for a block and try again.', 422, { check: 'confirmed' });
  }
  const createdAt = Date.parse(String(dep.created_at).replace(' ', 'T') + 'Z');
  if (Number.isFinite(createdAt) && blockTimestamp && blockTimestamp < createdAt - 5 * 60 * 1000) {
    await note('tx predates the deposit');
    return fail('That transaction is older than this deposit request — paste a fresh payment.', 422, { check: 'confirmed' });
  }

  // ---- 5. amount, from the on-chain output/event only --------------------
  if (!(received > 0)) {
    await note('zero value');
    return fail(`That transfer carries no ${asset.ticker}.`, 422, { check: 'amount' });
  }
  const expected = dep.fiat_amount_brl / BRL_PER_USD;
  const ratio = expected > 0 ? received / expected : 1;
  const warning = ratio < TOLERANCE_LOW || ratio > TOLERANCE_HIGH;
  const warningNote = warning
    ? `amount looks off: R$ ${dep.fiat_amount_brl.toFixed(2)} ≈ ${expected.toFixed(2)} ${asset.ticker}, received ${received.toFixed(6)} ${asset.ticker}`
    : `verified ${received.toFixed(6)} ${asset.ticker}`;

  const upd = await env.DB.prepare(
    `UPDATE pix_deposits
        SET status = 'ready_to_approve', payout_hash = ?, usdt_received = ?,
            verified_at = datetime('now'), verify_note = ?, amount_warning = ?
      WHERE id = ? AND user_id = ? AND status = 'pending'`
  )
    .bind(txHash, received, warningNote, warning ? 1 : 0, depositId, user!.id)
    .run();

  if (!(upd.meta?.changes > 0)) return fail('This deposit could not be verified (it may have changed). Reload and retry.', 409);

  return ok({
    deposit_id: depositId,
    status: 'ready_to_approve',
    asset: asset.ticker,
    network: asset.network,
    tx_hash: txHash,
    usdt_received: received,
    amount: received,
    unit: asset.ticker,
    to: toAddress,
    block_number: blockNumber,
    amount_warning: warning,
    message: warning
      ? 'Transaction verified and sent for admin review. The amount differs from the declared BRL — the team will confirm it.'
      : 'Transaction verified. An admin will credit your balance shortly.',
  });
};
