/** GET /api/pix/config — public settings the PIX pages need (no secrets). */
import { ok, PIX_ASSETS, pixAssetWallet, type Env } from '../../utils/session';

const MIN_BRL = 50;
const MAX_BRL = 50000;
const MAX_PER_DAY = 10;
const BRL_PER_USD = 5.5;

export const onRequestGet: PagesFunction<Env> = async ({ env }) =>
  ok({
    admin_wallet: String(env.ADMIN_TRON_WALLET || ''),
    admin_wallets: {
      BTC: pixAssetWallet(env, 'BTC'),
      USDT: pixAssetWallet(env, 'USDT'),
    },
    assets: PIX_ASSETS.map((a) => ({
      ticker: a.ticker,
      network: a.network,
      kind: a.kind,
      address: pixAssetWallet(env, a.ticker),
      explorer: a.kind === 'btc' ? 'mempool' : 'tronscan',
    })),
    fiat_rails: 'unrestricted (Guardarian: bank transfer, card, PIX, ACH, SEPA, Google Pay)',
    min_brl: MIN_BRL,
    max_brl: MAX_BRL,
    per_day: MAX_PER_DAY,
    brl_per_usd: BRL_PER_USD,
    network: 'TRON',
    asset: 'USDT',
    provider: 'guardarian',
    trongrid_key_configured: !!env.TRONGRID_API_KEY,
  });
