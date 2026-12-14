import React, { useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { PrivyProvider, usePrivy, useLoginWithEmail, useAddFunds, useCreateWallet, useIdentityToken } from '@privy-io/react-auth';

const APP_ID = 'cmxmdckq2002v0gjyra7ofd8j';
const ADMIN_TRON = 'TDU1sfxkTUP7KA1wcmks8BmbEA3nrHJsZk';
const ADMIN_EVM = '0xF7e042300E14245dD218708D048a8fBc2F9226e1';
const USDT_ETH = '0xdAC17F958D2ee523a2206206994597C13D831ec7';
const TOKEN_KEY = 'ap_privy_token';

const countries = [
  { code: 'BR', name: 'Brazil', currency: 'BRL', symbol: 'R$', rate: 5.5, methods: ['PIX', 'Card'] },
  { code: 'NG', name: 'Nigeria', currency: 'NGN', symbol: '₦', rate: 1550, methods: ['Bank', 'Card'] },
  { code: 'US', name: 'United States', currency: 'USD', symbol: '$', rate: 1, methods: ['Bank', 'Card'] },
  { code: 'MX', name: 'Mexico', currency: 'MXN', symbol: 'MX$', rate: 17.5, methods: ['Card', 'Bank'] },
  { code: 'OT', name: 'Other', currency: 'USD', symbol: '$', rate: 1, methods: ['Card'] },
];

const money = (n, d = 2) => Number(n || 0).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
const short = (a) => (a ? `${a.slice(0, 6)}…${a.slice(-4)}` : '—');

function tokenStore(token) {
  try { if (token) localStorage.setItem(TOKEN_KEY, token); } catch (_) {}
}
function tokenGet() {
  try { return localStorage.getItem(TOKEN_KEY) || ''; } catch (_) { return ''; }
}

async function syncSession(getAccessToken, identityToken) {
  const token = await getAccessToken();
  if (!token) throw new Error('Privy did not return an access token.');
  tokenStore(token);
  const headers = { authorization: `Bearer ${token}`, 'content-type': 'application/json' };
  if (identityToken) headers['x-privy-identity-token'] = identityToken;
  const r = await fetch('/api/privy/session', {
    method: 'POST',
    credentials: 'same-origin',
    headers,
    body: '{}',
  });
  const j = await r.json().catch(() => null);
  if (!r.ok || !j || !j.ok) throw new Error((j && j.error) || 'Could not link your Privy account.');
  return j;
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
  const { sendCode, loginWithCode, state } = useLoginWithEmail();
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [step, setStep] = useState('email');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [note, setNote] = useState('');
  const next = new URLSearchParams(location.search).get('next') || '/dashboard';

  useEffect(() => {
    if (!ready || !authenticated) return;
    let alive = true;
    setBusy(true);
    syncSession(getAccessToken, identityToken)
      .then(() => { if (alive) location.href = next; })
      .catch((e) => { if (alive) { setError(e.message); setBusy(false); } });
    return () => { alive = false; };
  }, [ready, authenticated]);

  async function send() {
    setError('');
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return setError('Enter a valid email address.');
    setBusy(true);
    try {
      await sendCode({ email });
      setStep('code');
      setNote(`We sent a 6-digit code to ${email}.`);
    } catch (e) {
      setError(String(e && (e.message || e)).slice(0, 200));
    } finally { setBusy(false); }
  }

  async function verify() {
    setError('');
    if (!/^\d{4,8}$/.test(code.trim())) return setError('Enter the code from your email.');
    setBusy(true);
    try {
      await loginWithCode({ code: code.trim() });
      setNote('Signed in — preparing your wallet…');
      // the authenticated effect finishes the job
    } catch (e) {
      setError(String(e && (e.message || e)).slice(0, 200));
      setBusy(false);
    }
  }

  if (!ready) return <div className="pv-card pv-center"><div className="pv-spinner" /><p className="pv-muted">Loading secure sign-in…</p></div>;

  if (authenticated) {
    return (
      <div className="pv-card pv-center">
        <div className="pv-spinner" />
        <h2 className="pv-h2">Setting up your account</h2>
        <p className="pv-muted">Linking {user && user.id ? 'your Privy identity' : 'your session'} and creating your AssetPulse wallet…</p>
        {error ? <div className="pv-error">{error}</div> : null}
        {error ? <button className="pv-btn pv-btn-ghost" onClick={() => logout().then(() => location.reload())}>Use another account</button> : null}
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
              onChange={(e) => setEmail(e.target.value)} placeholder="you@email.com" onKeyDown={(e) => e.key === 'Enter' && send()} />
          </Field>
          <button className="pv-btn" disabled={busy} onClick={send}>{busy ? 'Sending code…' : 'Continue with email'}</button>
          <div className="pv-or"><span />or<span /></div>
          <button className="pv-btn pv-btn-ghost" disabled={busy} onClick={() => login({ loginMethods: ['google'] })}>
            <span className="pv-g">G</span> Continue with Google
          </button>
          <p className="pv-fine">No password and no seed phrase. Privy secures the wallet; AssetPulse never sees your keys.</p>
        </>
      ) : (
        <>
          <p className="pv-note">{note}</p>
          <Field label="6-digit code">
            <input className="pv-input pv-code" inputMode="numeric" autoComplete="one-time-code" value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 8))} placeholder="000000"
              onKeyDown={(e) => e.key === 'Enter' && verify()} autoFocus />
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
    if (!authenticated) return;
    let alive = true;
    (async () => {
      try {
        const token = await getAccessToken();
        tokenStore(token);
        const headers = { authorization: `Bearer ${token}` };
        if (identityToken) headers['x-privy-identity-token'] = identityToken;
        const r = await fetch(path, { credentials: 'same-origin', headers });
        const j = await r.json().catch(() => null);
        if (!alive) return;
        if (!r.ok || !j || !j.ok) throw new Error((j && j.error) || 'Request failed');
        setData(j);
        setError('');
      } catch (e) {
        if (alive) setError(String(e && (e.message || e)));
      }
    })();
    return () => { alive = false; };
  }, [authenticated, path, tick, ...deps]);
  return { data, error, refresh: () => setTick((n) => n + 1) };
}

function WalletCard() {
  const { ready, authenticated, login, getAccessToken } = usePrivy();
  const { identityToken } = useIdentityToken();
  const [creating, setCreating] = useState(false);
  const { data, error, refresh } = usePrivyFetch('/api/privy/me');

  useEffect(() => {
    if (!ready || !authenticated) return;
    // keep the server cookie fresh on every app page that shows the card
    syncSession(getAccessToken, identityToken).catch(() => {});
  }, [ready, authenticated]);

  if (!ready) return <div className="pv-card pv-center"><div className="pv-spinner" /></div>;
  if (!authenticated) {
    return (
      <div className="pv-card">
        <h2 className="pv-h2">Your AssetPulse wallet</h2>
        <p className="pv-muted">Sign in with Privy to see your embedded wallet and USDT balance.</p>
        <a className="pv-btn" href="/login">Sign in</a>
      </div>
    );
  }

  const w = (data && data.wallets) || {};
  return (
    <div className="pv-card">
      <div className="pv-row">
        <div>
          <h2 className="pv-h2">Your embedded wallet</h2>
          <p className="pv-muted">No seed phrase. No browser extension. Created for you by Privy.</p>
        </div>
        <button className="pv-mini" onClick={refresh}>Refresh</button>
      </div>
      {error ? <div className="pv-error">{error}</div> : null}
      <div className="pv-wallets">
        <div className="pv-wallet">
          <span className="pv-chain">TRON · USDT</span>
          <strong>{money(w.tron_usdt, 2)} USDT</strong>
          <code>{data && data.wallet_tron ? data.wallet_tron : 'Provisioning…'}</code>
          {data && data.wallet_tron ? <Copy value={data.wallet_tron} label="Copy TRON address" /> : null}
        </div>
        <div className="pv-wallet">
          <span className="pv-chain">Ethereum · USDT</span>
          <strong>{money(w.evm_usdt, 2)} USDT</strong>
          <code>{data && data.wallet_evm ? data.wallet_evm : 'Provisioning…'}</code>
          {data && data.wallet_evm ? <Copy value={data.wallet_evm} label="Copy EVM address" /> : null}
        </div>
      </div>
      <div className="pv-actions">
        <a className="pv-btn pv-btn-sm" href="/deposit">Deposit with PIX / card</a>
        <a className="pv-btn pv-btn-ghost pv-btn-sm" href="/withdraw">Withdraw USDT</a>
      </div>
      {w.errors && w.errors.length ? <p className="pv-fine">Balance lookup note: {w.errors.join(' · ')}</p> : null}
    </div>
  );
}

/* --------------------------------------------------------------- onramp */

function Onramp() {
  const { ready, authenticated, login, getAccessToken, user } = usePrivy();
  const { addFunds } = useAddFunds();
  const [amount, setAmount] = useState('100');
  const [country, setCountry] = useState('BR');
  const [method, setMethod] = useState('PIX');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(null);
  const meta = useMemo(() => countries.find((c) => c.code === country) || countries[0], [country]);
  const usd = Math.max(0, Number(amount) || 0);
  const fiat = Math.round(usd * meta.rate);
  const fee = usd * 0.015;
  const net = Math.max(0, usd - fee - 1);

  useEffect(() => { setMethod(meta.methods[0]); }, [country]);

  async function fund(provider) {
    setError('');
    if (!(usd >= 10)) return setError('Minimum deposit is $10.');
    if (!authenticated) { login({ loginMethods: ['email', 'google'] }); return; }
    setBusy(true);
    try {
      const token = await getAccessToken();
      const result = await addFunds({
        destination: { address: ADMIN_EVM, chain: 'eip155:1', asset: USDT_ETH },
        fiat: {
          source: { defaultAsset: meta.currency.toLowerCase() },
          preferredPaymentMethod: method === 'Card' ? 'CREDIT_DEBIT_CARD' : 'BANK',
          preferredProvider: provider,
          defaultAmount: String(usd),
        },
      });
      const r = await fetch('/api/privy/deposits', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
        body: JSON.stringify({
          amount_usd: usd,
          amount_fiat: fiat,
          currency: meta.currency,
          country: meta.code,
          payment_method: method,
          provider,
        }),
      });
      const j = await r.json().catch(() => null);
      if (!r.ok || !j || !j.ok) throw new Error((j && j.error) || 'The deposit could not be recorded.');
      setDone({ provider, status: result && result.status, id: j.id });
    } catch (e) {
      setError(String(e && (e.message || e)).slice(0, 260));
    } finally { setBusy(false); }
  }

  if (!ready) return <div className="pv-card pv-center"><div className="pv-spinner" /></div>;
  if (done) {
    return (
      <div className="pv-card">
        <div className="pv-tick">✓</div>
        <h2 className="pv-h2">Deposit submitted for approval</h2>
        <p className="pv-muted">Your provider flow is {done.status || 'submitted'}. The USDT is sent to the AssetPulse admin wallet; your balance is credited after the team confirms it.</p>
        <div className="pv-explainer">
          <div><span>You paid</span><strong>{meta.symbol} {money(fiat, 0)} via {method}</strong></div>
          <div><span>You receive</span><strong>${money(usd, 2)} balance</strong></div>
          <div><span>USDT network</span><strong>Ethereum · admin wallet</strong></div>
        </div>
        <div className="pv-actions">
          <a className="pv-btn pv-btn-sm" href="/history">View history</a>
          <button className="pv-btn pv-btn-ghost pv-btn-sm" onClick={() => setDone(null)}>New deposit</button>
        </div>
        <p className="pv-fine">Deposit #{done.id} · status pending. Nothing is credited until an admin approves it.</p>
      </div>
    );
  }

  return (
    <div className="pv-card">
      <div className="pv-row">
        <div>
          <h2 className="pv-h2">Deposit with PIX, bank or card</h2>
          <p className="pv-muted">Fund straight from this page — no redirect to an exchange.</p>
        </div>
        <span className="pv-badge">Admin approval</span>
      </div>

      <div className="pv-grid">
        <Field label="You pay (USD)">
          <input className="pv-input" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value.replace(/[^0-9.]/g, ''))} placeholder="100" />
        </Field>
        <Field label="Country">
          <select className="pv-input" value={country} onChange={(e) => setCountry(e.target.value)}>
            {countries.map((c) => <option key={c.code} value={c.code}>{c.name}</option>)}
          </select>
        </Field>
      </div>

      <div className="pv-methods">
        {meta.methods.map((m) => (
          <button key={m} type="button" className={`pv-method ${method === m ? 'is-on' : ''}`} onClick={() => setMethod(m)}>
            <strong>{m}</strong>
            <span>{m === 'PIX' ? 'Instant bank transfer' : m === 'Bank' ? 'Local bank transfer' : 'Debit / credit card'}</span>
          </button>
        ))}
      </div>

      <div className="pv-explainer">
        <div><span>You pay</span><strong>{meta.symbol} {money(fiat, 0)} via {method}</strong></div>
        <div><span>Estimated USDT</span><strong>{money(net, 2)} USDT</strong></div>
        <div><span>Provider fee (est.)</span><strong>${money(fee, 2)} · 1.5%</strong></div>
        <div><span>Network fee (est.)</span><strong>$1.00</strong></div>
        <div><span>AssetPulse fee</span><strong>$0.00</strong></div>
      </div>
      <p className="pv-fine">Final quote and KYC are shown by the provider inside the secure funding window. PIX is routed through Meld; US cards through MoonPay or Stripe.</p>

      <div className="pv-adminwallet">
        <span>USDT is delivered to the AssetPulse admin wallet</span>
        <code title={ADMIN_EVM}>{short(ADMIN_EVM)}</code>
        <Copy value={ADMIN_EVM} label="Copy" />
      </div>

      <div className="pv-providers">
        <button className="pv-btn" disabled={busy} onClick={() => fund('meld')}>{busy ? 'Opening…' : 'Continue with Meld (PIX / bank)'}</button>
        <div className="pv-split">
          <button className="pv-btn pv-btn-ghost" disabled={busy} onClick={() => fund('moonpay')}>MoonPay</button>
          <button className="pv-btn pv-btn-ghost" disabled={busy} onClick={() => fund('stripe')}>Stripe</button>
        </div>
      </div>
      {country === 'NG' ? <div className="pv-warn">NGN bank rails are not exposed by Privy's onramp yet — use card, or deposit USDT on TRON below and paste the transaction hash.</div> : null}
      {error ? <div className="pv-error">{error}</div> : null}
      <p className="pv-fine">Not signed in? Continuing opens the Privy email / Google prompt. Your wallet is created automatically.</p>
    </div>
  );
}

/* ------------------------------------------------------------- withdraw */

function Withdraw() {
  const { ready, authenticated, login, getAccessToken } = usePrivy();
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
    if (!authenticated) return login({ loginMethods: ['email', 'google'] });
    if (!(Number(amount) >= 10)) return setErr('Minimum withdrawal is 10 USDT.');
    setBusy(true);
    try {
      const token = await getAccessToken();
      const r = await fetch('/api/privy/withdrawals', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
        body: JSON.stringify({ amount: Number(amount), network, address }),
      });
      const j = await r.json().catch(() => null);
      if (!r.ok || !j || !j.ok) throw new Error((j && j.error) || 'Withdrawal failed.');
      setMsg(`Withdrawal #${j.id} submitted. Your USDT is held until an admin sends it and records the transaction hash.`);
      setAmount(''); setAddress(''); refresh();
    } catch (e) { setErr(String(e && (e.message || e))); }
    finally { setBusy(false); }
  }

  if (!ready) return <div className="pv-card pv-center"><div className="pv-spinner" /></div>;

  const rows = (data && data.withdrawals) || [];
  return (
    <div className="pv-card">
      <h2 className="pv-h2">Withdraw USDT to an external wallet</h2>
      <p className="pv-muted">Admin approval is required. Funds are sent manually; this page never auto-signs a transaction.</p>
      <form onSubmit={submit}>
        <div className="pv-grid">
          <Field label="Amount (USDT)">
            <input className="pv-input" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value.replace(/[^0-9.]/g, ''))} placeholder="50" />
          </Field>
          <Field label="Network">
            <select className="pv-input" value={network} onChange={(e) => setNetwork(e.target.value)}>
              <option value="TRON">TRON (TRC20)</option>
              <option value="EVM">Ethereum (ERC20)</option>
            </select>
          </Field>
        </div>
        <Field label="Destination address" hint={network === 'TRON' ? 'Starts with T, 34 characters.' : 'Starts with 0x, 42 characters.'}>
          <input className="pv-input" value={address} onChange={(e) => setAddress(e.target.value.trim())} placeholder={network === 'TRON' ? 'T…' : '0x…'} />
        </Field>
        <button className="pv-btn" disabled={busy}>{busy ? 'Submitting…' : 'Request withdrawal'}</button>
      </form>
      {msg ? <div className="pv-ok">{msg}</div> : null}
      {err || error ? <div className="pv-error">{err || error}</div> : null}
      {rows.length ? (
        <div className="pv-list">
          <h3>Your withdrawal requests</h3>
          {rows.map((w) => (
            <div key={w.id} className="pv-listrow">
              <div><strong>{money(w.amount, 2)} USDT</strong><span>{w.network} · {short(w.address)}</span></div>
              <div className="pv-right">
                <span className={`pv-status ${w.status}`}>{w.status}</span>
                {w.tx_hash ? <a href={w.network === 'TRON' ? `https://tronscan.org/#/transaction/${w.tx_hash}` : `https://etherscan.io/tx/${w.tx_hash}`} target="_blank" rel="noopener">Tx ↗</a> : null}
              </div>
            </div>
          ))}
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
      {mode === 'login' ? <Login /> : mode === 'wallet' ? <WalletCard /> : mode === 'onramp' ? <Onramp /> : <Withdraw />}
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
