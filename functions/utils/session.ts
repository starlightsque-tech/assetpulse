/**
 * Session helpers for the Pages Functions drop-in.
 *
 * The hosting app issues an HttpOnly `ap_session` cookie backed by a `sessions`
 * row; this reads it the same way so a logged-in investor is already signed in
 * for the PIX flow. `Authorization: Bearer <session token>` is accepted for
 * scripted clients.
 */

export interface Env {
  DB: D1Database;
  ADMIN_TRON_WALLET: string;
  ADMIN_BTC_WALLET?: string;
  BLOCKSTREAM_API_URL?: string;
  TRONGRID_API_KEY?: string;
  GUARDARIAN_WIDGET_TOKEN?: string;
  ADMIN_EMAILS?: string;
  SESSION_COOKIE?: string;
}

export interface SessionUser {
  id: number;
  email: string | null;
  role: string;
  referred_by: number | null;
  first_deposit_at: string | null;
}

const json = (body: unknown, status = 200, extra: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...extra },
  });

export const ok = (body: Record<string, unknown> = {}, status = 200) => json({ ok: true, ...body }, status);
export const fail = (error: string, status = 400, extra: Record<string, unknown> = {}) =>
  json({ ok: false, error, ...extra }, status);

function parseCookies(header: string | null): Record<string, string> {
  const out: Record<string, string> = {};
  for (const part of String(header || '').split(';')) {
    const i = part.indexOf('=');
    if (i < 0) continue;
    const k = part.slice(0, i).trim();
    if (k) out[k] = decodeURIComponent(part.slice(i + 1).trim());
  }
  return out;
}

export function sessionToken(request: Request, env: Env): string {
  const name = env.SESSION_COOKIE || 'ap_session';
  const fromCookie = parseCookies(request.headers.get('cookie'))[name];
  if (fromCookie) return fromCookie;
  const auth = String(request.headers.get('authorization') || '');
  const m = auth.match(/^Bearer\s+(.+)$/i);
  return m ? m[1].trim() : '';
}

export async function currentUser(request: Request, env: Env): Promise<SessionUser | null> {
  const token = sessionToken(request, env);
  if (!token) return null;
  try {
    return await env.DB.prepare(
      `SELECT u.id, u.email, u.role, u.referred_by, u.first_deposit_at
         FROM sessions s JOIN users u ON u.id = s.user_id
        WHERE s.token = ? AND s.expires_at > datetime('now') AND u.status != 'disabled'
        LIMIT 1`
    )
      .bind(token)
      .first<SessionUser>();
  } catch {
    return null;
  }
}

export async function requireUser(request: Request, env: Env) {
  const user = await currentUser(request, env);
  if (!user) return { user: null, error: fail('Please sign in to continue.', 401) };
  return { user, error: null };
}

export async function requireAdmin(request: Request, env: Env) {
  const user = await currentUser(request, env);
  if (!user) return { user: null, error: fail('Please sign in to continue.', 401) };
  if (String(user.role || '').toLowerCase() !== 'admin') return { user: null, error: fail('Forbidden.', 403) };
  const allow = String(env.ADMIN_EMAILS || '')
    .split(/[,\s;]+/)
    .map((x) => x.trim().toLowerCase())
    .filter(Boolean);
  if (allow.length && !allow.includes(String(user.email || '').toLowerCase())) {
    return { user: null, error: fail('Forbidden.', 403) };
  }
  return { user, error: null };
}

export async function readJson<T = any>(request: Request): Promise<T> {
  try {
    return (await request.json()) as T;
  } catch {
    return {} as T;
  }
}

export const asNumber = (v: unknown, fallback = NaN): number => {
  const n = typeof v === 'number' ? v : parseFloat(String(v ?? '').replace(',', '.'));
  return Number.isFinite(n) ? n : fallback;
};

/**
 * Guardarian hosted checkout URL.
 *
 * Confirmed against docs.guardarian.com/docs/checkout/widget-parameters:
 * the partner widget is
 *   https://guardarian.com/calculator/v2?partner_id=…&signature=…&default_from_amount=…
 *     &default_fiat_currency=BRL&default_crypto_currency=USDT&default_crypto_network=TRON
 * and `partner_id` + `signature` are REQUIRED by Guardarian for every widget URL.
 *
 * With no partner account the only keyless, zero-KYB entry point Guardarian
 * documents is the public retail page https://guardarian.com/buy-usdt. It takes
 * the same `default_*` prefill names on a best-effort basis but does NOT accept
 * a payout address, so the customer pastes the address in Guardarian's own
 * checkout — this flow shows it, with a copy button and a "double-check" step,
 * before opening it.
 */
export const PIX_ASSETS = [
  { ticker: 'BTC', network: 'BTC', kind: 'btc', page: 'buy-btc' },
  { ticker: 'USDT', network: 'TRON', kind: 'trc20', page: 'buy-usdt' },
] as const;

export type PixAssetKey = 'BTC' | 'USDT';

export function pixAsset(key: unknown) {
  const want = String(key || 'USDT').trim().toUpperCase();
  return PIX_ASSETS.find((a) => a.ticker === want) || null;
}

export function pixAssetWallet(env: Env, ticker: 'BTC' | 'USDT'): string {
  return String(ticker === 'BTC' ? env.ADMIN_BTC_WALLET || '' : env.ADMIN_TRON_WALLET || '').trim();
}

/**
 * Hosted Guardarian URL for one of exactly two crypto assets: BTC (on-chain)
 * and USDT (TRC-20 on TRON). `default_*` preselects the asset the customer
 * chose; the fiat rail list is deliberately not restricted, so Guardarian's
 * bank transfer / card / PIX / ACH / SEPA / Google Pay rails stay available.
 */
export function guardarianCheckoutUrl(
  env: Env,
  brl: number,
  assetKey: PixAssetKey = 'USDT',
): { url: string; mode: string; prefill: boolean } {
  const asset = pixAsset(assetKey) || PIX_ASSETS[1];
  const amount = String(Math.max(1, Math.round(Number(brl) || 0)));
  const params = new URLSearchParams({
    default_fiat_currency: 'BRL',
    default_crypto_currency: asset.ticker,
    default_crypto_network: asset.network,
    default_from_amount: amount,
    from_amount: amount,
    crypto_currencies_list: JSON.stringify(PIX_ASSETS.map((a) => ({ ticker: a.ticker, network: a.network }))),
    redirects_successful: 'https://assetpulse-app.pages.dev/pix-deposit?paid=1',
    redirects_cancelled: 'https://assetpulse-app.pages.dev/pix-deposit?cancelled=1',
  });

  const token = String(env.GUARDARIAN_WIDGET_TOKEN || '').trim();
  if (token.includes(':')) {
    const idx = token.indexOf(':');
    params.set('partner_id', token.slice(0, idx));
    params.set('signature', token.slice(idx + 1));
    params.set('create_nav_behaviour', 'new_tab');
    return { url: `https://guardarian.com/calculator/v2?${params.toString()}`, mode: 'partner-widget', prefill: true };
  }
  if (token) {
    params.set('partner_id', token);
    params.set('create_nav_behaviour', 'new_tab');
    return { url: `https://guardarian.com/calculator/v2?${params.toString()}`, mode: 'partner-widget-unsigned', prefill: false };
  }
  return { url: `https://guardarian.com/${asset.page}?${params.toString()}`, mode: 'public-zero-kyb', prefill: false };
}
