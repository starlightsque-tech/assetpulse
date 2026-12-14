/** GET /api/pix/config — public settings the PIX pages need (no secrets). */
import { ok, type Env } from '../../utils/session';

const MIN_BRL = 50;
const MAX_BRL = 50000;
const MAX_PER_DAY = 10;
const BRL_PER_USD = 5.5;

export const onRequestGet: PagesFunction<Env> = async ({ env }) =>
  ok({
    admin_wallet: String(env.ADMIN_TRON_WALLET || ''),
    min_brl: MIN_BRL,
    max_brl: MAX_BRL,
    per_day: MAX_PER_DAY,
    brl_per_usd: BRL_PER_USD,
    network: 'TRON',
    asset: 'USDT',
    provider: 'guardarian',
    trongrid_key_configured: !!env.TRONGRID_API_KEY,
  });
