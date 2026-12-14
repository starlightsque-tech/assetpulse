/**
 * TRON helpers for the PIX deposit flow — zero dependencies, Web Crypto only.
 *
 * Why this exists: TronGrid reports TRC-20 `Transfer` events with the `to` field
 * ABI-encoded as 20 raw bytes ("0x" + 40 hex chars, no network prefix). The
 * wallet the money must land in is a Base58Check address ("T…", 34 chars). To
 * compare them safely we re-implement the two conversions Tron uses instead of
 * trusting a string comparison:
 *
 *   hex → Base58Check : 41 || 20 bytes  →  sha256(sha256(payload))[0..4]  →  base58
 *   Base58Check → hex :  base58 decode  →  strip 4-byte checksum          →  41-prefixed hex
 *
 * Tested against a known pair (see TRON_TEST_VECTORS at the bottom): the USDT
 * contract 0xa614f803b6fd780986a42c78ec9c7f77e6ded13c is
 * TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t.
 */

export const TRON_USDT_CONTRACT = 'TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t';
export const TRON_USDT_DECIMALS = 6;

const ALPHABET = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
const ALPHABET_MAP: Record<string, number> = {};
for (let i = 0; i < ALPHABET.length; i++) ALPHABET_MAP[ALPHABET[i]] = i;

/* --------------------------------------------------------------- base58 */

export function base58Encode(bytes: Uint8Array): string {
  if (!bytes.length) return '';
  const digits: number[] = [0];
  for (const byte of bytes) {
    let carry = byte;
    for (let i = 0; i < digits.length; i++) {
      carry += digits[i] << 8;
      digits[i] = carry % 58;
      carry = (carry / 58) | 0;
    }
    while (carry > 0) {
      digits.push(carry % 58);
      carry = (carry / 58) | 0;
    }
  }
  let out = '';
  for (let i = 0; i < bytes.length && bytes[i] === 0; i++) out += '1';
  for (let i = digits.length - 1; i >= 0; i--) out += ALPHABET[digits[i]];
  return out;
}

export function base58Decode(value: string): Uint8Array {
  const str = String(value || '').trim();
  if (!str) throw new Error('empty base58 string');
  const bytes: number[] = [0];
  for (const ch of str) {
    const num = ALPHABET_MAP[ch];
    if (num === undefined) throw new Error(`invalid base58 character ${JSON.stringify(ch)}`);
    let carry = num;
    for (let i = 0; i < bytes.length; i++) {
      carry += bytes[i] * 58;
      bytes[i] = carry & 0xff;
      carry >>= 8;
    }
    while (carry > 0) {
      bytes.push(carry & 0xff);
      carry >>= 8;
    }
  }
  for (let i = 0; i < str.length && str[i] === '1'; i++) bytes.push(0);
  return Uint8Array.from(bytes.reverse());
}

/* -------------------------------------------------------------- hashing */

export function hexToBytes(hex: string): Uint8Array {
  const clean = String(hex || '').replace(/^0x/i, '').trim();
  if (clean.length % 2 !== 0) throw new Error('hex string has an odd length');
  if (!/^[0-9a-f]*$/i.test(clean)) throw new Error('hex string contains non-hex characters');
  const out = new Uint8Array(clean.length / 2);
  for (let i = 0; i < out.length; i++) out[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16);
  return out;
}

export function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

export async function sha256(data: Uint8Array): Promise<Uint8Array> {
  const digest = await crypto.subtle.digest('SHA-256', data);
  return new Uint8Array(digest);
}

async function checksum(payload: Uint8Array): Promise<Uint8Array> {
  const first = await sha256(payload);
  const second = await sha256(first);
  return second.slice(0, 4);
}

/* ------------------------------------------------- TRON address conversion */

/**
 * TronGrid hex ("0x…", 40 hex chars, or the 41-prefixed 42-char form, or an
 * ABI-encoded 32-byte word) → Base58Check "T…" address.
 */
export async function hexToTronAddress(input: string): Promise<string> {
  let hex = String(input || '').replace(/^0x/i, '');
  if (hex.length === 64) hex = hex.slice(24);           // ABI word: 32 bytes, address in the low 20
  if (hex.length === 40) hex = '41' + hex;              // raw 20-byte address → add Tron prefix
  if (hex.length !== 42) throw new Error(`unexpected TRON address length ${hex.length} (expected 40 or 42 hex chars)`);
  if (!/^41[0-9a-fA-F]{40}$/.test(hex)) throw new Error('TRON address must start with the 0x41 network prefix');
  const payload = hexToBytes(hex);
  const sum = await checksum(payload);
  const full = new Uint8Array(25);
  full.set(payload, 0);
  full.set(sum, 21);
  return base58Encode(full);
}

/** Base58Check "T…" → 41-prefixed lowercase hex, checksum verified. */
export async function tronAddressToHex(address: string): Promise<string> {
  const raw = base58Decode(address);
  if (raw.length !== 25) throw new Error(`invalid TRON address length (${raw.length} bytes, expected 25)`);
  const payload = raw.slice(0, 21);
  const given = raw.slice(21);
  const want = await checksum(payload);
  for (let i = 0; i < 4; i++) {
    if (given[i] !== want[i]) throw new Error('TRON address checksum mismatch');
  }
  if (payload[0] !== 0x41) throw new Error('not a TRON address (missing 0x41 prefix)');
  return bytesToHex(payload);
}

/** Constant-time-ish equality for two addresses already normalised to hex. */
export function sameAddress(a: string, b: string): boolean {
  // TronGrid reports `to` as "0x…"; tronAddressToHex returns bare hex. Normalise
  // both (strip 0x, lowercase, add the Tron network prefix when 40 chars) before
  // comparing, otherwise a correct payment is rejected.
  const norm = (v: unknown) => {
    let h = String(v || '').trim().toLowerCase().replace(/^0x/, '');
    if (h.length === 64) h = h.slice(24);
    if (h.length === 40) h = '41' + h;
    return h;
  };
  const ra = String(a || '').trim();
  const rb = String(b || '').trim();
  // Both base58 ("T…")? Compare directly — decoding needs async Web Crypto.
  if (/^T/i.test(ra) && /^T/i.test(rb)) return ra === rb;
  const x = norm(ra);
  const y = norm(rb);
  if (x.length !== y.length || !x.length) return false;
  let diff = 0;
  for (let i = 0; i < x.length; i++) diff |= x.charCodeAt(i) ^ y.charCodeAt(i);
  return diff === 0;
}

/* ------------------------------------------------------------- TronGrid */

export interface TronTransfer {
  txHash: string;
  contract: string;
  eventName: string;
  fromHex: string;
  toHex: string;
  toAddress: string;
  value: number;
  usdt: number;
  blockNumber: number;
  blockTimestamp: number;
  confirmed: boolean;
}

export interface TronGridOptions {
  apiKey?: string;
  /** Base URL, overridable for tests / mock servers. */
  baseUrl?: string;
  /** Injected fetch, so tests can supply a mock without a network. */
  fetchImpl?: typeof fetch;
}

export class TronGridError extends Error {
  status: number;
  retryable: boolean;
  constructor(message: string, status = 502, retryable = false) {
    super(message);
    this.name = 'TronGridError';
    this.status = status;
    this.retryable = retryable;
  }
}

function headersFor(opts: TronGridOptions): Record<string, string> {
  const h: Record<string, string> = { accept: 'application/json' };
  if (opts.apiKey) h['TRON-PRO-API-KEY'] = opts.apiKey;
  return h;
}

async function getJson(url: string, opts: TronGridOptions): Promise<any> {
  const doFetch = opts.fetchImpl || fetch;
  let res: Response;
  try {
    res = await doFetch(url, { headers: headersFor(opts) });
  } catch (e: any) {
    throw new TronGridError(`TronGrid unreachable: ${e?.message || e}`, 502, true);
  }
  if (res.status === 429 || res.status === 403) {
    throw new TronGridError(
      'TronGrid rate limit reached (HTTP ' + res.status + '). No TRONGRID_API_KEY is configured, so the public rate limit applies.',
      429,
      true
    );
  }
  if (!res.ok) throw new TronGridError(`TronGrid responded ${res.status}`, 502, res.status >= 500);
  return res.json();
}

/**
 * Fetch the USDT TRC-20 Transfer event for a transaction id.
 *
 * Real endpoints (verified against developers.tron.network):
 *   GET  /v1/transactions/{txid}/events        → data[] { contract_address, event_name, result{to,value}, block_timestamp }
 *   POST /wallet/gettransactionbyid  {value}   → ret[0].contractRet === 'SUCCESS'
 */
export async function fetchUsdtTransfer(txHash: string, opts: TronGridOptions = {}): Promise<TronTransfer | null> {
  const base = (opts.baseUrl || 'https://api.trongrid.io').replace(/\/+$/, '');
  const hash = String(txHash || '').trim().toLowerCase();
  if (!/^[0-9a-f]{64}$/.test(hash)) throw new TronGridError('Transaction hash must be 64 hex characters.', 400);

  const events = await getJson(`${base}/v1/transactions/${hash}/events`, opts);
  const rows: any[] = Array.isArray(events?.data) ? events.data : [];

  // The USDT contract address as reported by TronGrid (base58, same as the contract).
  const row = rows.find((r) => {
    const contract = String(r?.contract_address || '');
    const name = String(r?.event_name || '');
    return name === 'Transfer' && contract === TRON_USDT_CONTRACT;
  });
  if (!row) return null;

  // Two independent confirmations: the node says the call succeeded, and the
  // event carries a block number.
  const confirmRes = await (opts.fetchImpl || fetch)(`${base}/wallet/gettransactionbyid`, {
    method: 'POST',
    headers: { ...headersFor(opts), 'content-type': 'application/json' },
    body: JSON.stringify({ value: hash }),
  }).catch(() => null);
  let contractRet: string | null = null;
  if (confirmRes && confirmRes.ok) {
    const j: any = await confirmRes.json().catch(() => null);
    contractRet = j?.ret?.[0]?.contractRet || null;
  }
  if (confirmRes && (confirmRes.status === 429 || confirmRes.status === 403)) {
    throw new TronGridError(
      'TronGrid rate limit reached while confirming the transaction. Retry in a minute.',
      429,
      true
    );
  }

  const toHex = String(row?.result?.to || '');
  const fromHex = String(row?.result?.from || '');
  const toAddress = await hexToTronAddress(toHex);
  const value = Number(row?.result?.value);
  if (!Number.isFinite(value) || value < 0) throw new TronGridError('TronGrid returned a non-numeric transfer value.', 502);

  return {
    txHash: String(row?.transaction_id || hash),
    contract: String(row?.contract_address || ''),
    eventName: String(row?.event_name || ''),
    fromHex,
    toHex,
    toAddress,
    value,
    usdt: value / 10 ** TRON_USDT_DECIMALS,
    blockNumber: Number(row?.block_number) || 0,
    blockTimestamp: Number(row?.block_timestamp) || 0,
    confirmed: contractRet === 'SUCCESS' && Number(row?.block_number) > 0,
  };
}

/* ------------------------------------------------------------- test data */

export const TRON_TEST_VECTORS = [
  // 20-byte hex → base58. Source: TronGrid itself (its TRC-20 endpoint reports
  // the same transfer with base58 `to`, its /events endpoint reports it in hex).
  { hex: '0xa614f803b6fd780986a42c78ec9c7f77e6ded13c', base58: 'TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t', label: 'USDT contract' },
  { hex: '0xab3411c5419aaa4db9d656cc091a76a73994ef67', base58: 'TRaSvi3WfhaCKNteFxRyCkYufzSHynPNCY', label: 'sender of tx f7a0f052…ac64fa' },
  // AssetPulse admin payout wallet, round-tripped both ways.
  { hex: '0x41265b26cf1370fa31303a48602766c4bd7718fb1c', base58: 'TDU1sfxkTUP7KA1wcmks8BmbEA3nrHJsZk', label: 'admin TRON wallet (41-prefixed)' },
];
