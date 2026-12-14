import React, { Component, useCallback, useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { PrivyProvider, usePrivy, useLoginWithEmail, useAddFunds, useIdentityToken } from '@privy-io/react-auth';

const APP_ID = 'cmxmdckq2002v0gjyra7ofd8j';
const ADMIN_TRON = 'TDU1sfxkTUP7KA1wcmks8BmbEA3nrHJsZk';
const ADMIN_EVM = '0xF7e042300E14245dD218708D048a8fBc2F9226e1';
const USDT_ETH = '0xdAC17F958D2ee523a2206206994597C13D831ec7';
const TOKEN_KEY = 'ap_privy_token';

/* Country → local currency + the payment methods AssetPulse offers.
   `hint` is the only payment hint Privy's funding API understands
   (BANK | CREDIT_DEBIT_CARD | APPLE_PAY | GOOGLE_PAY); PIX is a BRL bank rail
   that Meld selects inside its own flow, so it maps to BANK. */
const COUNTRIES = [
  { code: 'BR', name: 'Brazil', currency: 'BRL', symbol: 'R$', rate: 5.5, methods: [
    { id: 'pix', label: 'PIX', note: 'Instant bank transfer', hint: 'BANK', provider: 'meld' },
    { id: 'bank', label: 'Bank Transfer', note: 'TED / local bank', hint: 'BANK', provider: 'meld' },
    { id: 'card', label: 'Card', note: 'Debit / credit', hint: 'CREDIT_DEBIT_CARD', provider: 'moonpay' },
  ] },
  { code: 'NG', name: 'Nigeria', currency: 'NGN', symbol: '₦', rate: 1550, methods: [
    { id: 'bank', label: 'Bank Transfer', note: 'Local bank rails', hint: 'BANK', provider: 'meld' },
    { id: 'card', label: 'Card', note: 'Debit / credit', hint: 'CREDIT_DEBIT_CARD', provider: 'moonpay' },
  ] },
  { code: 'US', name: 'United States', currency: 'USD', symbol: '$', rate: 1, methods: [
    { id: 'bank', label: 'Bank Transfer', note: 'ACH / wire (Bridge)', hint: 'BANK', provider: 'meld' },
    { id: 'card', label: 'Card', note: 'Debit / credit', hint: 'CREDIT_DEBIT_CARD', provider: 'moonpay' },
  ] },
  { code: 'MX', name: 'Mexico', currency: 'MXN', symbol: 'MX$', rate: 17.5, methods: [
    { id: 'bank', label: 'Bank Transfer', note: 'SPEI', hint: 'BANK', provider: 'meld' },
    { id: 'card', label: 'Card', note: 'Debit / credit', hint: 'CREDIT_DEBIT_CARD', provider: 'moonpay' },
  ] },
  { code: 'OT', name: 'Other', currency: 'USD', symbol: '$', rate: 1, methods: [
    { id: 'card', label: 'Card', note: 'Debit / credit', hint: 'CREDIT_DEBIT_CARD', provider: 'moonpay' },
    { id: 'bank', label: 'Bank Transfer', note: 'Where supported', hint: 'BANK', provider: 'meld' },
  ] },
];

const money = (n, d = 2) => Number(n || 0).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
const short = (a) => (typeof a === 'string' && a.length > 10 ? `${a.slice(0, 6)}…${a.slice(-4)}` : (a || '—'));
const errText = (e) => String((e && (e.message || e)) || 'Something went wrong.').slice(0, 240);

function tokenStore(token) {
  try { if (token) localStorage.setItem(TOKEN_KEY, token); } catch (_) {}
}

function authHeaders(token, identityToken) {
  const h = { 'content-type': 'application/json' };
  if (token) h.authorization = `Bearer ${token}`;
  if (identityToken) h['x-privy-identity-token'] = identityToken;
  return h;
}

/* Link the Privy identity to the AssetPulse account. Throws a readable error
   instead of returning a half-populated object, so callers never dereference
   null. */
async function syncSession(getAccessToken, identityToken) {
  let token = null;
  try { token = await getAccessToken(); } catch (_) { token = null; }
  if (!token) throw new Error('Privy did not return an access token. Sign in again.');
  tokenStore(token);
  let r;
  try {
    r = await fetch('/api/privy/session', {
      method: 'POST',
      credentials: 'same-origin',
      headers: authHeaders(token, identityToken),
      body: '{}',
    });
  } catch (_) {
    throw new Error('The AssetPulse API is unreachable. Check your connection and retry.');
  }
  const j = await r.json().catch(() => null);
  if (!r.ok || !j || !j.ok) {
    throw new Error((j && j.error) || `Could not link your Privy account (HTTP ${r.status}).`);
  }
  if (!j.user) throw new Error('Your AssetPulse account could not be loaded. Contact support.');
  return j;
}

/* ------------------------------------------------------------ error guard */

class Guard extends Component {
  constructor(props) { super(props); this.state = { error: null }; }
  static getDerivedStateFromError(error) { return { error }; }
  componentDidCatch(error) { try { console.error('[privy-island]', error); } catch (_) {} }
  render() {
    if (this.state.error) {
      return (
        <div className="pv-card">
          <h2 className="pv-h2">This panel hit a problem</h2>
          <p className="pv-muted">The secure wallet panel could not finish loading. Your account and funds are unaffected.</p>
          <div className="pv-error">{errText(this.state.error)}</div>
          <div className="pv-actions">
            <button className="pv-btn pv-btn-sm" onClick={() => location.reload()}>Reload</button>
            <a className="pv-btn pv-btn-ghost pv-btn-sm" href="/dashboard">Dashboard</a>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

function Copy({ value, label }) {
  const [done, setDone] = useState(false);
  return (
    <button type="button" className="pv-copy" onClick={async () => {
      try { await navigator.clipboard.writeText(value || ''); setDone(true); setTimeout(() => setDone(false), 1400); } catch (_) {}
    }} title={value || ''}>
      {done ? 'Copied' : (label || 'Copy')}
    </button>
  );
}

function Field({ label, children, hint }) {
  return (
    <label className="pv-field">
      <span>{label}</span>
      {children}
      {hint ? <small>{hint}</small> : null}
    </label>
  );
}

/* ------------------------------------------------------------------ login */

function Login() {
  const { ready, authenticated, user, login, logout, getAccessToken } = usePrivy();
  const { identityToken } = useIdentityToken();
  const { sendCode, loginWithCode } = useLoginWithEmail();
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [step, setStep] = useState('email');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [note, setNote] = useState('');
  const next = useMemo(() => {
    try { return new URLSearchParams(location.search).get('next') || '/dashboard'; } catch (_) { return '/dashboard'; }
  }, []);

  useEffect(() => {
    if (!ready || !authenticated) return undefined;
    let alive = true;
    setBusy(true);
    syncSession(getAccessToken, identityToken)
      .then(() => { if (alive) location.href = next; })
      .catch((e) => { if (alive) { setError(errText(e)); setBusy(false); } });
    return () => { alive = false; };
  }, [ready, authenticated, next, identityToken]);

  async function send() {
    setError('');
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { setError('Enter a valid email address.'); return; }
    setBusy(true);
    try {
      await sendCode({ email });
      setStep('code');
      setNote(`We sent a 6-digit code to ${email}.`);
    } catch (e) {
      setError(errText(e));
    } finally { setBusy(false); }
  }

  async function verify() {
    setError('');
    if (!/^\d{4,8}$/.test(code.trim())) { setError('Enter the code from your email.'); return; }
    setBusy(true);
    try {
      await loginWithCode({ code: code.trim() });
      setNote('Signed in — preparing your wallet…');
    } catch (e) {
      setError(errText(e));
      setBusy(false);
    }
  }

  if (!ready) {
    return <div className="pv-card pv-center"><div className="pv-spinner" /><p className="pv-muted">Loading secure sign-in…</p></div>;
  }

  if (authenticated) {
    const emailShown = (user && (user.email || (user.linkedAccounts || []).map((a) => a && a.address).find(Boolean))) || '';
    return (
      <div className="pv-card pv-center">
        {error ? (
          <>
            <h2 className="pv-h2">We could not finish signing you in</h2>
            <p className="pv-muted">You are authenticated with Privy{emailShown ? ` as ${emailShown}` : ''}, but the AssetPulse account link failed.</p>
            <div className="pv-error">{error}</div>
            <div className="pv-actions" style={{ justifyContent: 'center' }}>
              <button className="pv-btn pv-btn-sm" onClick={() => { setError(''); syncSession(getAccessToken, identityToken).then(() => { location.href = next; }).catch((e) => setError(errText(e))); }}>Retry</button>
              <button className="pv-btn pv-btn-ghost pv-btn-sm" onClick={() => logout().then(() => location.reload())}>Use another account</button>
            </div>
          </>
        ) : (
          <>
            <div className="pv-spinner" />
            <h2 className="pv-h2">Setting up your account</h2>
            <p className="pv-muted">Creating your AssetPulse profile and embedded wallet — no seed phrase, no popup.</p>
          </>
        )}
      </div>
    );
  }

  return (
    <div className="pv-card">
      <div className="pv-brand">
        <img src="/assets/app-icon.png" alt="AssetPulse" />
        <div>
          <h1 className="pv-h1">Sign in to AssetPulse</h1>
          <p className="pv-muted">Email code or Google. A secure wallet is created automatically.</p>
        </div>
      </div>

      {step === 'email' ? (
        <>
          <Field label="Email address">
            <input className="pv-input" type="email" inputMode="email" autoComplete="email" value={email}
              onChange={(e) => setEmail(e.target.value)} placeholder="you@email.com"
              onKeyDown={(e) => { if (e.key === 'Enter') send(); }} />
          </Field>
          <button className="pv-btn" disabled={busy} onClick={send}>{busy ? 'Sending code…' : 'Continue with email'}</button>
          <div className="pv-or"><span />or<span /></div>
          <button className="pv-btn pv-btn-ghost" disabled={busy} onClick={() => login({ loginMethods: ['google'] })}>
            <span className="pv-g">G</span> Continue with Google
          </button>
          <p className="pv-fine">No password and no seed phrase. AssetPulse never sees your wallet keys.</p>
        </>
      ) : (
        <>
          <p className="pv-note">{note}</p>
          <Field label="6-digit code">
            <input className="pv-input pv-code" inputMode="numeric" autoComplete="one-time-code" value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 8))} placeholder="000000"
              onKeyDown={(e) => { if (e.key === 'Enter') verify(); }} autoFocus />
          </Field>
          <button className="pv-btn" disabled={busy} onClick={verify}>{busy ? 'Verifying…' : 'Verify and sign in'}</button>
          <button className="pv-btn pv-btn-link" onClick={() => { setStep('email'); setCode(''); setError(''); }}>Use a different email</button>
        </>
      )}

      {error ? <div className="pv-error">{error}</div> : null}
      <p className="pv-fine pv-bottom">By continuing you agree to the AssetPulse <a href="/legal">terms</a>. Wallet addresses are stored on your AssetPulse profile.</p>
    </div>
  );
}

/* ------------------------------------------------------------ wallet card */

function usePrivyFetch(path, deps = []) {
  const { authenticated, getAccessToken } = usePrivy();
  const { identityToken } = useIdentityToken();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [tick, setTick] = useState(0);
  useEffect(() => {
    if (!authenticated) { setData(null); return undefined; }
    let alive = true;
    (async () => {
      try {
        let token = null;
        try { token = await getAccessToken(); } catch (_) { token = null; }
        const r = await fetch(path, { credentials: 'same-origin', headers: authHeaders(token, identityToken) });
        const j = await r.json().catch(() => null);
        if (!alive) return;
        if (!r.ok || !j || j.ok === false) throw new Error((j && j.error) || `Request failed (HTTP ${r.status})`);
        setData(j);
        setError('');
      } catch (e) {
        if (alive) { setData(null); setError(errText(e)); }
      }
    })();
    return () => { alive = false; };
  }, [authenticated, path, tick, identityToken]);
  return { data, error, refresh: () => setTick((n) => n + 1) };
}

function WalletCard() {
  const { ready, authenticated, login, getAccessToken } = usePrivy();
  const { identityToken } = useIdentityToken();
  const [syncError, setSyncError] = useState('');
  const { data, error, refresh } = usePrivyFetch('/api/privy/me');

  useEffect(() => {
    if (!ready || !authenticated) return;
    syncSession(getAccessToken, identityToken).catch((e) => setSyncError(errText(e)));
  }, [ready, authenticated, identityToken]);

  if (!ready) return <div className="pv-card pv-center"><div className="pv-spinner" /></div>;
  if (!authenticated) {
    return (
      <div className="pv-card">
        <h2 className="pv-h2">Your AssetPulse wallet</h2>
        <p className="pv-muted">Sign in to see your embedded wallet and USDT balance. No extension, no seed phrase.</p>
        <a className="pv-btn" href="/login">Sign in</a>
      </div>
    );
  }

  const wallets = (data && data.wallets) || {};
  const tron = (data && data.wallet_tron) || '';
  const evm = (data && data.wallet_evm) || '';
  const pending = Number((data && data.pending_deposits) || 0);

  return (
    <div className="pv-card">
      <div className="pv-row">
        <div>
          <h2 className="pv-h2">Your embedded wallet</h2>
          <p className="pv-muted">Created for you, secured by AssetPulse. No seed phrase, no browser extension.</p>
        </div>
        <button className="pv-mini" onClick={refresh}>Refresh</button>
      </div>
      {syncError || error ? <div className="pv-error">{syncError || error}</div> : null}
      <div className="pv-wallets">
        <div className="pv-wallet">
          <span className="pv-chain">TRON · USDT</span>
          <strong>{money(wallets.tron_usdt, 2)} USDT</strong>
          <code>{tron || 'Provisioning…'}</code>
          {tron ? <Copy value={tron} label="Copy TRON address" /> : null}
        </div>
        <div className="pv-wallet">
          <span className="pv-chain">Ethereum · USDT</span>
          <strong>{money(wallets.evm_usdt, 2)} USDT</strong>
          <code>{evm || 'Provisioning…'}</code>
          {evm ? <Copy value={evm} label="Copy EVM address" /> : null}
        </div>
      </div>
      <div className="pv-actions">
        <a className="pv-btn pv-btn-sm" href="/deposit">Deposit</a>
        <a className="pv-btn pv-btn-ghost pv-btn-sm" href="/withdraw">Withdraw USDT</a>
        {pending > 0 ? <a className="pv-btn pv-btn-ghost pv-btn-sm" href="/history">{pending} pending deposit{pending === 1 ? '' : 's'}</a> : null}
      </div>
      {wallets.errors && wallets.errors.length ? <p className="pv-fine">Balance lookup note: {wallets.errors.join(' · ')}</p> : null}
    </div>
  );
}

/* --------------------------------------------------------------- onramp */

const STATUS_STEPS = ['Pending', 'Waiting admin approval', 'Approved'];

function StatusTrail({ status }) {
  const idx = status === 'approved' ? 2 : 1;
  return (
    <div className="pv-trail">
      {STATUS_STEPS.map((label, i) => (
        <span key={label} className={`pv-trail-step ${i <= idx ? 'is-on' : ''} ${i === 2 && status !== 'approved' ? 'is-pending' : ''}`}>
          <i>{i < idx ? '✓' : i + 1}</i>{label}
        </span>
      ))}
    </div>
  );
}

function Onramp() {
  const { ready, authenticated, login, getAccessToken } = usePrivy();
  const { identityToken } = useIdentityToken();
  const { addFunds } = useAddFunds();
  const [amount, setAmount] = useState('100');
  const [countryCode, setCountryCode] = useState('BR');
  const [methodId, setMethodId] = useState('pix');
  const [availability, setAvailability] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [recorded, setRecorded] = useState(null);

  const country = useMemo(
    () => COUNTRIES.find((c) => c.code === countryCode) || COUNTRIES[0],
    [countryCode]
  );
  const method = useMemo(
    () => country.methods.find((m) => m.id === methodId) || country.methods[0],
    [country, methodId]
  );

  useEffect(() => {
    const allowed = country.methods.some((m) => m.id === methodId);
    if (!allowed) setMethodId(country.methods[0].id);
  }, [country, methodId]);

  useEffect(() => {
    let alive = true;
    fetch('/api/privy/onramp', { headers: { accept: 'application/json' } })
      .then((r) => r.json())
      .then((j) => { if (alive && j && j.ok) setAvailability(j); })
      .catch(() => { if (alive) setAvailability({ enabled: false, providers: [], methods: [] }); });
    return () => { alive = false; };
  }, []);

  const usd = Math.max(0, Number(amount) || 0);
  const fiat = Math.round(usd * country.rate);
  const fee = usd * 0.015;
  const net = Math.max(0, usd - fee - 1);
  const canUseProvider = !!(availability && availability.enabled);

  const recordDeposit = useCallback(async (extra) => {
    let token = null;
    try { token = await getAccessToken(); } catch (_) { token = null; }
    const r = await fetch('/api/privy/deposits', {
      method: 'POST',
      credentials: 'same-origin',
      headers: authHeaders(token, identityToken),
      body: JSON.stringify(Object.assign({
        amount_usd: usd,
        amount_fiat: fiat,
        currency: country.currency,
        country: country.code,
        payment_method: method.id,
        provider: method.provider,
      }, extra || {})),
    });
    const j = await r.json().catch(() => null);
    if (!r.ok || !j || j.ok === false) throw new Error((j && j.error) || `The deposit could not be recorded (HTTP ${r.status}).`);
    return j;
  }, [usd, fiat, country, method, getAccessToken, identityToken]);

  async function start() {
    setError('');
    if (!(usd >= 10)) { setError('Minimum deposit is $10.'); return; }
    if (!authenticated) { login({ loginMethods: ['email', 'google'] }); return; }
    setBusy(true);

    /* The onramp leg is only attempted when Privy reports fiat on-ramp enabled.
       Otherwise AssetPulse records the deposit and settles it on TRON, in-page,
       so nobody is ever bounced to a provider website. */
    if (canUseProvider) {
      try {
        const result = await addFunds({
          destination: { address: ADMIN_EVM, chain: 'eip155:1', asset: USDT_ETH },
          fiat: {
            source: { defaultAsset: country.currency.toLowerCase() },
            preferredPaymentMethod: method.hint,
            /* Meld is the only provider AssetPulse opens: it hosts PIX, local
               bank rails and cards in an overlay, so the user is never bounced
               to a provider website. MoonPay/Stripe stay as fallbacks in the
               Privy dashboard only, not as a redirect target here. */
            preferredProvider: 'meld',
            defaultAmount: String(usd),
          },
        });
        const j = await recordDeposit({
          provider: 'meld',
          onramp_status: (result && result.status) || 'submitted',
        });
        setRecorded({ id: j.id, mode: 'provider', provider: 'meld' });
      } catch (e) {
        setError(`${errText(e)} — you can still complete this deposit by USDT (TRC20) below; nothing was charged.`);
      } finally { setBusy(false); }
      return;
    }

    try {
      const j = await recordDeposit({ provider: 'direct_usdt' });
      setRecorded({ id: j.id, mode: 'direct' });
    } catch (e) {
      setError(errText(e));
    } finally { setBusy(false); }
  }

  if (!ready) return <div className="pv-card pv-center"><div className="pv-spinner" /></div>;

  if (recorded) {
    return (
      <div className="pv-card">
        <div className="pv-tick">✓</div>
        <h2 className="pv-h2">Deposit created — {recorded.mode === 'provider' ? 'provider window opened' : 'complete the USDT transfer'}</h2>
        <StatusTrail status="processing" />
        <div className="pv-explainer">
          <div><span>You pay</span><strong>{country.symbol} {money(fiat, 0)} via {method.label}</strong></div>
          <div><span>You receive</span><strong>${money(usd, 2)} balance</strong></div>
          <div><span>Destination</span><strong>AssetPulse admin wallet (TRON)</strong></div>
        </div>
        {recorded.mode === 'direct' ? (
          <div className="pv-adminwallet">
            <span>Send the USDT (TRC20) to</span>
            <code title={ADMIN_TRON}>{ADMIN_TRON}</code>
            <Copy value={ADMIN_TRON} label="Copy" />
          </div>
        ) : null}
        <p className="pv-fine">
          Deposit #{recorded.id} is recorded. Your balance is credited only after an admin approves it in the AssetPulse console.
          {recorded.mode === 'direct' ? ' The admin matches your transaction hash on Tronscan.' : ''}
        </p>
        <div className="pv-actions">
          <a className="pv-btn pv-btn-sm" href="/history">View history</a>
          <button className="pv-btn pv-btn-ghost pv-btn-sm" onClick={() => setRecorded(null)}>New deposit</button>
        </div>
      </div>
    );
  }

  return (
    <div className="pv-card">
      <div className="pv-row">
        <div>
          <h2 className="pv-h2">Deposit into AssetPulse</h2>
          <p className="pv-muted">Pay with PIX, bank transfer or card. Everything happens on this page.</p>
        </div>
        <span className="pv-badge">Admin approval</span>
      </div>

      <div className="pv-grid">
        <Field label="Amount (USD)">
          <input className="pv-input" inputMode="decimal" value={amount}
            onChange={(e) => setAmount(e.target.value.replace(/[^0-9.]/g, ''))} placeholder="100" />
        </Field>
        <Field label="Country">
          <select className="pv-input" value={country.code} onChange={(e) => setCountryCode(e.target.value)}>
            {COUNTRIES.map((c) => <option key={c.code} value={c.code}>{c.name}</option>)}
          </select>
        </Field>
      </div>

      <div className="pv-methods" data-country={country.code}>
        {country.methods.map((m) => (
          <button key={m.id} type="button" data-method={m.id}
            className={`pv-method ${method.id === m.id ? 'is-on' : ''}`}
            onClick={() => setMethodId(m.id)}>
            <strong>{m.label}</strong>
            <span>{m.note}</span>
          </button>
        ))}
      </div>

      <div className="pv-explainer">
        <div><span>You pay</span><strong>{country.symbol} {money(fiat, 0)} via {method.label}</strong></div>
        <div><span>Estimated USDT</span><strong>{money(net, 2)} USDT</strong></div>
        <div><span>Provider fee (est.)</span><strong>${money(fee, 2)} · 1.5%</strong></div>
        <div><span>Network fee (est.)</span><strong>$1.00</strong></div>
        <div><span>AssetPulse fee</span><strong>$0.00</strong></div>
      </div>

      <div className="pv-adminwallet">
        <span>USDT is delivered to the AssetPulse admin wallet</span>
        <code title={ADMIN_TRON}>{short(ADMIN_TRON)}</code>
        <Copy value={ADMIN_TRON} label="Copy" />
      </div>

      <p className="pv-fine">
        {canUseProvider
          ? `A Meld window opens over this page with ${method.label} selected — you stay on AssetPulse. Final quote and identity checks are shown there.`
          : `Card and bank rails are being switched on by AssetPulse. Reserve the deposit now and settle it with USDT (TRC20) — the address is shown on the next screen. Nothing leaves this page.`}
      </p>

      <button className="pv-btn" disabled={busy} onClick={start}>
        {busy ? 'Working…' : canUseProvider ? `Continue with Meld · ${method.label}` : `Reserve $${money(usd, 0)} deposit`}
      </button>

      {country.code === 'NG' ? <div className="pv-warn">Naira bank rails are not exposed by the card providers yet — card works, and USDT (TRC20) always works.</div> : null}
      {error ? <div className="pv-error">{error}</div> : null}
      <p className="pv-fine">Signed out? Continuing opens AssetPulse sign-in. Your wallet is created automatically.</p>
    </div>
  );
}

/* ------------------------------------------------------------- withdraw */

function Withdraw() {
  const { ready, authenticated, login, getAccessToken } = usePrivy();
  const { identityToken } = useIdentityToken();
  const { data, error, refresh } = usePrivyFetch('/api/privy/withdrawals');
  const [amount, setAmount] = useState('');
  const [network, setNetwork] = useState('TRON');
  const [address, setAddress] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  async function submit(e) {
    e.preventDefault();
    setErr(''); setMsg('');
    if (!authenticated) { login({ loginMethods: ['email', 'google'] }); return; }
    if (!(Number(amount) >= 10)) { setErr('Minimum withdrawal is 10 USDT.'); return; }
    setBusy(true);
    try {
      let token = null;
      try { token = await getAccessToken(); } catch (_) { token = null; }
      const r = await fetch('/api/privy/withdrawals', {
        method: 'POST',
        credentials: 'same-origin',
        headers: authHeaders(token, identityToken),
        body: JSON.stringify({ amount: Number(amount), network, address }),
      });
      const j = await r.json().catch(() => null);
      if (!r.ok || !j || j.ok === false) throw new Error((j && j.error) || `Withdrawal failed (HTTP ${r.status}).`);
      setMsg(`Withdrawal #${j.id} submitted. Your USDT is held until an admin sends it and records the transaction hash.`);
      setAmount(''); setAddress('');
      refresh();
    } catch (e) { setErr(errText(e)); }
    finally { setBusy(false); }
  }

  if (!ready) return <div className="pv-card pv-center"><div className="pv-spinner" /></div>;
  const rows = (data && Array.isArray(data.withdrawals)) ? data.withdrawals : [];

  return (
    <div className="pv-card">
      <h2 className="pv-h2">Withdraw USDT to an external wallet</h2>
      <p className="pv-muted">Admin approval is required. Funds are sent manually; this page never signs a transaction on its own.</p>
      <form onSubmit={submit}>
        <div className="pv-grid">
          <Field label="Amount (USDT)">
            <input className="pv-input" inputMode="decimal" value={amount}
              onChange={(e) => setAmount(e.target.value.replace(/[^0-9.]/g, ''))} placeholder="50" />
          </Field>
          <Field label="Network">
            <select className="pv-input" value={network} onChange={(e) => setNetwork(e.target.value)}>
              <option value="TRON">TRON (TRC20)</option>
              <option value="EVM">Ethereum (ERC20)</option>
            </select>
          </Field>
        </div>
        <Field label="Destination address" hint={network === 'TRON' ? 'Starts with T, 34 characters.' : 'Starts with 0x, 42 characters.'}>
          <input className="pv-input" value={address}
            onChange={(e) => setAddress(e.target.value.trim())}
            placeholder={network === 'TRON' ? 'T…' : '0x…'} />
        </Field>
        <button className="pv-btn" disabled={busy}>{busy ? 'Submitting…' : 'Request withdrawal'}</button>
      </form>
      {msg ? <div className="pv-ok">{msg}</div> : null}
      {err || error ? <div className="pv-error">{err || error}</div> : null}
      {rows.length ? (
        <div className="pv-list">
          <h3>Your withdrawal requests</h3>
          {rows.map((w) => {
            const hash = w && w.tx_hash;
            const link = hash ? (w.network === 'TRON' ? `https://tronscan.org/#/transaction/${encodeURIComponent(hash)}` : `https://etherscan.io/tx/${encodeURIComponent(hash)}`) : null;
            return (
              <div key={String(w && w.id)} className="pv-listrow">
                <div><strong>{money(w && w.amount, 2)} USDT</strong><span>{String((w && w.network) || 'TRON')} · {short(w && w.address)}</span></div>
                <div className="pv-right">
                  <span className={`pv-status ${String((w && w.status) || 'processing')}`}>{String((w && w.status) || 'processing')}</span>
                  {link ? <a href={link} target="_blank" rel="noopener noreferrer">Tx ↗</a> : null}
                </div>
              </div>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}

/* ---------------------------------------------------------------- mount */

function PrivyShell({ mode }) {
  return (
    <PrivyProvider
      appId={APP_ID}
      config={{
        loginMethods: ['email', 'google'],
        appearance: {
          theme: 'dark',
          accentColor: '#d4af37',
          logo: 'https://assetpulse-app.pages.dev/assets/app-icon.png',
          showWalletLoginFirst: false,
          walletChainType: 'ethereum-and-solana',
          landingHeader: 'Sign in to AssetPulse',
        },
        embeddedWallets: {
          ethereum: { createOnLogin: 'all-users' },
          solana: { createOnLogin: 'all-users' },
        },
        legal: {
          termsAndConditionsUrl: 'https://assetpulse-app.pages.dev/legal',
          privacyPolicyUrl: 'https://assetpulse-app.pages.dev/legal',
        },
      }}
    >
      <Guard>
        {mode === 'login' ? <Login /> : mode === 'wallet' ? <WalletCard /> : mode === 'onramp' ? <Onramp /> : <Withdraw />}
      </Guard>
    </PrivyProvider>
  );
}

function mount() {
  document.querySelectorAll('[data-privy]').forEach((el) => {
    if (el.dataset.privyMounted) return;
    el.dataset.privyMounted = '1';
    createRoot(el).render(<PrivyShell mode={el.dataset.privy} />);
  });
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount);
else mount();
new MutationObserver(mount).observe(document.documentElement, { childList: true, subtree: true });
