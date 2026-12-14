/* Assetpulse — shared runtime: i18n, chrome, helpers, marketing + auth views */

import './video-controls.js?v=41';
import { apFetch } from './resilience.js?v=3';
import { verifiedMark } from './verified.js?v=1';
import { applyTierTheme, tierPill } from './tier.js?v=1';

export const SITE = {
  name: 'Assetpulse',
  email: 'support@assetpulse.com',
  facebook: 'https://www.facebook.com/share/1967pbAksD/',
  telegram: 'https://t.me/assetpulseinvestment',
  whatsapp: 'https://whatsapp.com/channel/0029Vb8SytDAInPe7HV0Hr1P',
};

/* -------------------------------------------------------------- i18n */

const DICT = {
  en: {
    home: 'Home', strategies: 'Strategies', performance: 'Performance', news: 'News', whatwedo: 'What We Do',
    team: 'Our Team', about: 'About', legal: 'Legal', faq: 'FAQ', panel: 'Dashboard', signin: 'Login',
    signup: 'Create account', logout: 'Log out', language: 'Language',
    deposit: 'Deposit', capital: 'Capital', wab: 'WAB', bonus: 'Bonus', balance: 'Balance',
    quickActions: 'Quick actions', invest: 'Invest', activePlans: 'Active plans', withdraw: 'Withdraw',
    convert: 'Convert / Swap', transfer: 'Transfer', referrals: 'Referrals', history: 'History',
    settings: 'Settings', reviews: 'Suggestions & reviews', livechat: 'Live chat', autoReinvest: 'Auto-reinvest',
    emailVerified: 'Verified', kyc: 'KYC', available: 'Available for investments', withdrawable: 'Withdrawable',
    viewDetails: 'View details', save: 'Save', amount: 'Amount', submit: 'Submit', cancel: 'Cancel',
    welcome: 'Welcome back', overview: 'Overview', notifications: 'Notifications', investors: 'Investors',
    luckyWheel: 'Lucky wheel',
  },
  'pt-BR': {
    home: 'Início', strategies: 'Estratégias', performance: 'Desempenho', news: 'Notícias', whatwedo: 'O Que Fazemos',
    team: 'Nossa Equipe', about: 'Sobre', legal: 'Jurídico', faq: 'Perguntas', panel: 'Painel', signin: 'Entrar',
    signup: 'Criar conta', logout: 'Sair', language: 'Idioma',
    deposit: 'Depósito', capital: 'Capital', wab: 'WAB', bonus: 'Bônus', balance: 'Saldo',
    quickActions: 'Ações rápidas', invest: 'Investir', activePlans: 'Planos ativos', withdraw: 'Sacar',
    convert: 'Converter / Trocar', transfer: 'Transferir', referrals: 'Indicações', history: 'Histórico',
    settings: 'Configurações', reviews: 'Sugestões e avaliações', livechat: 'Chat ao vivo', autoReinvest: 'Reinvestir automático',
    emailVerified: 'Verificado', kyc: 'KYC', available: 'Disponível para investir', withdrawable: 'Disponível para saque',
    viewDetails: 'Ver detalhes', save: 'Salvar', amount: 'Valor', submit: 'Enviar', cancel: 'Cancelar',
    welcome: 'Bem-vindo de volta', overview: 'Visão geral', notifications: 'Notificações',
  },
  es: {
    home: 'Inicio', strategies: 'Estrategias', performance: 'Rendimiento', news: 'Noticias', whatwedo: 'Qué Hacemos',
    team: 'Nuestro Equipo', about: 'Acerca', legal: 'Legal', faq: 'Preguntas', panel: 'Panel', signin: 'Entrar',
    signup: 'Crear cuenta', logout: 'Salir', language: 'Idioma',
    deposit: 'Depósito', capital: 'Capital', wab: 'WAB', bonus: 'Bono', balance: 'Saldo',
    quickActions: 'Acciones rápidas', invest: 'Invertir', activePlans: 'Planes activos', withdraw: 'Retirar',
    convert: 'Convertir / Cambiar', transfer: 'Transferir', referrals: 'Referidos', history: 'Historial',
    settings: 'Ajustes', reviews: 'Sugerencias y reseñas', livechat: 'Chat en vivo', autoReinvest: 'Reinvertir automático',
    emailVerified: 'Verificado', kyc: 'KYC', available: 'Disponible para invertir', withdrawable: 'Disponible para retirar',
    viewDetails: 'Ver detalles', save: 'Guardar', amount: 'Monto', submit: 'Enviar', cancel: 'Cancelar',
    welcome: 'Bienvenido de nuevo', overview: 'Resumen', notifications: 'Notificaciones',
  },
  fr: {
    home: 'Accueil', strategies: 'Stratégies', performance: 'Performance', news: 'Actualités', whatwedo: 'Ce que nous faisons',
    team: 'Notre équipe', about: 'À propos', legal: 'Mentions légales', faq: 'FAQ', panel: 'Tableau de bord', signin: 'Connexion',
    signup: 'Créer un compte', logout: 'Déconnexion', language: 'Langue',
    deposit: 'Dépôt', capital: 'Capital', wab: 'WAB', bonus: 'Bonus', balance: 'Solde',
    quickActions: 'Actions rapides', invest: 'Investir', activePlans: 'Plans actifs', withdraw: 'Retirer',
    convert: 'Convertir / Échanger', transfer: 'Transférer', referrals: 'Parrainages', history: 'Historique',
    settings: 'Paramètres', reviews: 'Suggestions et avis', livechat: 'Chat en direct', autoReinvest: 'Réinvestissement auto',
    emailVerified: 'Vérifié', kyc: 'KYC', available: 'Disponible pour investir', withdrawable: 'Disponible au retrait',
    viewDetails: 'Voir les détails', save: 'Enregistrer', amount: 'Montant', submit: 'Envoyer', cancel: 'Annuler',
    welcome: 'Bon retour', overview: 'Aperçu', notifications: 'Notifications',
  },
  de: {
    home: 'Start', strategies: 'Strategien', performance: 'Performance', news: 'Nachrichten', whatwedo: 'Was wir tun',
    team: 'Unser Team', about: 'Über uns', legal: 'Rechtliches', faq: 'FAQ', panel: 'Dashboard', signin: 'Anmelden',
    signup: 'Konto erstellen', logout: 'Abmelden', language: 'Sprache',
    deposit: 'Einzahlung', capital: 'Kapital', wab: 'WAB', bonus: 'Bonus', balance: 'Guthaben',
    quickActions: 'Schnellaktionen', invest: 'Investieren', activePlans: 'Aktive Pläne', withdraw: 'Auszahlen',
    convert: 'Umtauschen', transfer: 'Überweisen', referrals: 'Empfehlungen', history: 'Verlauf',
    settings: 'Einstellungen', reviews: 'Vorschläge & Bewertungen', livechat: 'Live-Chat', autoReinvest: 'Auto-Reinvest',
    emailVerified: 'Verifiziert', kyc: 'KYC', available: 'Für Investitionen verfügbar', withdrawable: 'Auszahlbar',
    viewDetails: 'Details ansehen', save: 'Speichern', amount: 'Betrag', submit: 'Senden', cancel: 'Abbrechen',
    welcome: 'Willkommen zurück', overview: 'Übersicht', notifications: 'Benachrichtigungen',
  },
  ar: {
    home: 'الرئيسية', strategies: 'الاستراتيجيات', performance: 'الأداء', news: 'الأخبار', whatwedo: 'ماذا نفعل',
    team: 'فريقنا', about: 'من نحن', legal: 'قانوني', faq: 'الأسئلة', panel: 'لوحة التحكم', signin: 'تسجيل الدخول',
    signup: 'إنشاء حساب', logout: 'خروج', language: 'اللغة',
    deposit: 'الإيداع', capital: 'رأس المال', wab: 'السحب', bonus: 'المكافأة', balance: 'الرصيد',
    quickActions: 'إجراءات سريعة', invest: 'استثمار', activePlans: 'الخطط النشطة', withdraw: 'سحب',
    convert: 'تحويل / تبديل', transfer: 'نقل', referrals: 'الإحالات', history: 'السجل',
    settings: 'الإعدادات', reviews: 'الاقتراحات والتقييمات', livechat: 'الدردشة المباشرة', autoReinvest: 'إعادة استثمار تلقائية',
    emailVerified: 'موثق', kyc: 'التحقق', available: 'متاح للاستثمار', withdrawable: 'متاح للسحب',
    viewDetails: 'عرض التفاصيل', save: 'حفظ', amount: 'المبلغ', submit: 'إرسال', cancel: 'إلغاء',
    welcome: 'مرحباً بعودتك', overview: 'نظرة عامة', notifications: 'الإشعارات',
  },
  zh: {
    home: '首页', strategies: '策略', performance: '业绩', news: '新闻', whatwedo: '我们做什么',
    team: '团队', about: '关于', legal: '法律', faq: '常见问题', panel: '仪表板', signin: '登录',
    signup: '创建账户', logout: '退出', language: '语言',
    deposit: '存款', capital: '本金', wab: '提现余额', bonus: '奖金', balance: '余额',
    quickActions: '快捷操作', invest: '投资', activePlans: '活跃计划', withdraw: '提现',
    convert: '兑换 / 转换', transfer: '转账', referrals: '推荐', history: '历史',
    settings: '设置', reviews: '建议与评价', livechat: '在线客服', autoReinvest: '自动复投',
    emailVerified: '已验证', kyc: '实名', available: '可用于投资', withdrawable: '可提现',
    viewDetails: '查看详情', save: '保存', amount: '金额', submit: '提交', cancel: '取消',
    welcome: '欢迎回来', overview: '概览', notifications: '通知',
  },
};

export const LANGS = [
  ['en', 'English'], ['pt-BR', 'Português (BR)'], ['es', 'Español'], ['fr', 'Français'],
  ['de', 'Deutsch'], ['ar', 'العربية'], ['zh', '中文'],
];

export function lang() {
  const saved = localStorage.getItem('ap_lang');
  return DICT[saved] ? saved : 'en';
}

export function t(key) {
  const d = DICT[lang()] || DICT.en;
  return d[key] ?? DICT.en[key] ?? key;
}

export function applyLang() {
  document.documentElement.lang = lang();
  document.documentElement.dir = lang() === 'ar' ? 'rtl' : 'ltr';
  document.querySelectorAll('[data-t]').forEach((el) => {
    const k = el.dataset.t;
    if (DICT[lang()]?.[k] || DICT.en[k]) el.textContent = t(k);
  });
}

/* ------------------------------------------------------------- helpers */

export const fmtUSD = (v, d = 2) =>
  '$' + Number(v || 0).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
export const fmtNum = (v, d = 2) =>
  Number(v || 0).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
export const pct = (v, d = 2) => `${Number(v || 0).toFixed(d)}%`;
export const compact = (v) => {
  const n = Number(v || 0);
  if (Math.abs(n) >= 1e9) return '$' + (n / 1e9).toFixed(2) + 'B';
  if (Math.abs(n) >= 1e6) return '$' + (n / 1e6).toFixed(1) + 'M';
  if (Math.abs(n) >= 1e3) return '$' + (n / 1e3).toFixed(1) + 'K';
  return '$' + n.toFixed(0);
};
export const dateShort = (iso) => {
  if (!iso) return '—';
  let s = String(iso).trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) s += 'T00:00:00Z';
  else if (/^\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}(:\d{2}(\.\d+)?)?$/.test(s)) s = s.replace(' ', 'T') + 'Z';
  else s = s.replace(' ', 'T');
  /* Postgres can return a short offset like +00; JS needs +00:00 */
  s = s.replace(/([+-]\d{2})$/, '$1:00');
  const d = new Date(s);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
};
export const esc = (s) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export async function api(path, opts = {}) {
  /* apFetch adds the degraded-mode behaviour: per-tab snapshots for reads,
     one retry on a transient error, an idempotency key for writes, and a
     queued (202) answer while D1 is over its daily limit. */
  return apFetch(path, opts);
}

export function toast(message, kind = 'ok') {
  let stack = document.getElementById('toast-stack');
  if (!stack) {
    stack = document.createElement('div');
    stack.id = 'toast-stack';
    document.body.appendChild(stack);
  }
  const el = document.createElement('div');
  el.className = `toast ${kind === 'err' ? 'err' : 'ok'}`;
  el.textContent = message;
  stack.appendChild(el);
  setTimeout(() => {
    el.style.transition = 'all .28s';
    el.style.opacity = '0';
    el.style.transform = 'translateY(6px)';
    setTimeout(() => el.remove(), 300);
  }, 4200);
}

const svg = (d, cls = 'w-4 h-4') =>
  `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;

export const ICONS = {
  globe: svg('<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.4 2.6 3.6 5.7 3.6 9S14.4 18.4 12 21c-2.4-2.6-3.6-5.7-3.6-9S9.6 5.6 12 3z"/>'),
  bell: svg('<path d="M18 8a6 6 0 10-12 0c0 7-3 8-3 8h18s-3-1-3-8"/><path d="M13.7 21a2 2 0 01-3.4 0"/>'),
  chat: svg('<path d="M21 12a8 8 0 01-8 8H8l-4 3v-4.6A8 8 0 0113 4a8 8 0 018 8z"/>'),
  menu: svg('<path d="M4 7h16M4 12h16M4 17h16"/>', 'w-5 h-5'),
  arrowRight: svg('<path d="M9 5l7 7-7 7"/>'),
  clock: svg('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>', 'w-3.5 h-3.5'),
  percent: svg('<path d="M19 5L5 19"/><circle cx="7.5" cy="7.5" r="2.5"/><circle cx="16.5" cy="16.5" r="2.5"/>', 'w-3.5 h-3.5'),
  dollar: svg('<path d="M12 2v20M17 6.5c0-2-2.2-3-5-3s-5 1-5 3.2c0 4.3 10 2.3 10 6.6 0 2.2-2.2 3.2-5 3.2s-5-1-5-3"/>', 'w-3.5 h-3.5'),
  shield: svg('<path d="M12 3l8 3.2v5.6c0 4.6-3.3 8.3-8 9.2-4.7-.9-8-4.6-8-9.2V6.2L12 3z"/><path d="M9 12.2l2.1 2.1L15.4 10"/>', 'w-5 h-5'),
  bolt: svg('<path d="M13 2L5 13h5l-1 9 8-11h-5l1-9z"/>', 'w-5 h-5'),
  chart: svg('<path d="M4 19V5M4 19h16"/><path d="M7.5 15.5l3.2-4.2 2.8 2.4 4-5.2"/>', 'w-5 h-5'),
  users: svg('<circle cx="9" cy="8.5" r="3.2"/><path d="M3.5 19.5a5.5 5.5 0 0111 0M16 6.2a3 3 0 010 5.6M17.5 19.5a5.2 5.2 0 00-2-4"/>', 'w-5 h-5'),
  cpu: svg('<rect x="6.5" y="6.5" width="11" height="11" rx="2"/><path d="M10 3v3.5M14 3v3.5M10 17.5V21M14 17.5V21M3 10h3.5M3 14h3.5M17.5 10H21M17.5 14H21"/>', 'w-5 h-5'),
  wallet: svg('<rect x="3.5" y="6.5" width="17" height="12" rx="2.6"/><path d="M3.5 10.5h17M16 14.5h1.5"/>', 'w-5 h-5'),
  docs: svg('<path d="M6 3.5h7l5 5V20a1 1 0 01-1 1H6a1 1 0 01-1-1V4.5a1 1 0 011-1z"/><path d="M13 3.5V9h5"/>', 'w-5 h-5'),
  link: svg('<path d="M9.5 14.5l5-5M8 11.5l-1.6 1.6a3.6 3.6 0 005.1 5.1l1.5-1.5M16 12.5l1.6-1.6a3.6 3.6 0 00-5.1-5.1L11 7.3"/>', 'w-5 h-5'),
  download: svg('<path d="M12 3v12M7 11l5 5 5-5M5 21h14"/>', 'w-4 h-4'),
  check: svg('<path d="M5 12.5l4.2 4.2L19 7"/>'),
};

/* ------------------------------------------------------------- install */

/* The Android build is hosted on its own Cloudflare Pages project (kept out of
   the app repo so clones and deploys stay small). The install button therefore
   always has somewhere to point, even when the browser never fires
   beforeinstallprompt (Safari, Firefox, in-app browsers). */
export const APK_URL = '/download/assetpulse-latest.apk';
const APK_NAME = 'Assetpulse.apk';

export function isInstalledApp() {
  try {
    return window.matchMedia('(display-mode: standalone)').matches ||
      window.matchMedia('(display-mode: fullscreen)').matches ||
      window.navigator.standalone === true ||
      /AssetpulseApp/i.test(navigator.userAgent || '') ||
      !!window.Capacitor;
  } catch (_) { return false; }
}

function isAndroid() { return /Android/i.test(navigator.userAgent || ''); }
function isIOS() { return /iPad|iPhone|iPod/i.test(navigator.userAgent || '') || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1); }

function startApkDownload() {
  const a = document.createElement('a');
  a.href = APK_URL;
  a.download = APK_NAME;
  a.rel = 'noopener';
  document.body.appendChild(a);
  a.click();
  a.remove();
}

function installHelp() {
  const box = document.createElement('div');
  box.style.cssText = 'position:fixed;inset:0;z-index:2147483000;display:grid;place-items:center;background:rgba(15,23,42,.55);padding:16px';
  box.innerHTML = `<div style="width:100%;max-width:420px;background:#fff;border-radius:16px;padding:20px">
    <div class="display text-[15px] font-bold">Install Assetpulse</div>
    <p class="mt-2 text-[11.5px] leading-relaxed text-muted">Add Assetpulse to your device for one-tap access:</p>
    <ul class="mt-2 space-y-1 text-[11px] text-muted">
      <li>• <b>Android:</b> download the APK, open it and tap <b>Install</b>. If asked, allow installs from this browser.</li>
      <li>• <b>iPhone / iPad:</b> Share → <b>Add to Home Screen</b>.</li>
      <li>• <b>Desktop:</b> the install icon in the address bar.</li>
    </ul>
    <button class="btn btn-dark btn-sm mt-4 w-full" data-apk-download>Download the Android app</button>
    <button class="btn btn-ghost btn-sm mt-2 w-full" data-x>Close</button>
  </div>`;
  document.body.appendChild(box);
  box.querySelector('[data-x]').onclick = () => box.remove();
  box.querySelector('[data-apk-download]').onclick = () => { startApkDownload(); box.remove(); };
  box.onclick = (e) => { if (e.target === box) box.remove(); };
}

/* One install path for every button on the site. The controller lives in
   /assets/install.js so there is exactly one invitation and one install flow
   (native install prompt first — no APK download, no "file might be harmful"). */
export async function installApp() {
  if (typeof window.installAssetPulse === 'function') return window.installAssetPulse();
  const a = document.createElement('a');
  a.href = APK_URL; a.download = APK_NAME; a.rel = 'noopener';
  document.body.appendChild(a); a.click(); a.remove();
}

/* Kept for callers; the invitation itself is rendered once, by install.js. */
export function maybeShowInstallPrompt() {
  if (isInstalledApp()) {
    document.querySelectorAll('[data-install-popup]').forEach((n) => n.remove());
  }
}

window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  window.__deferredPrompt = e;
  document.querySelectorAll('[data-install]').forEach((b) => { b.hidden = false; });
});
window.addEventListener('appinstalled', () => {
  window.__deferredPrompt = null;
  const pop = document.querySelector('[data-install-popup]');
  if (pop) pop.remove();
  try { localStorage.setItem('ap_install_dismiss', String(Date.now() + 365 * 86400000)); } catch (_) {}
  toast('Assetpulse is installed. Look for the icon on your home screen.', 'ok');
});

/* ------------------------------------------------------------- boot splash */

/* A branded loader instead of a half-painted page: the Assetpulse logo with a
   blue ring turning around it until the first screen is ready. It never shows
   the company ID or raw skeleton text, and it removes itself even if a network
   call is slow (hard cap), so it can never trap the visitor. */
(function bootSplash() {
  if (window.__apSplashDone) return;
  window.__apSplashDone = true;
  function paint() {
    if (document.getElementById('ap-splash')) return;
    var el = document.createElement('div');
    el.id = 'ap-splash';
    el.setAttribute('aria-hidden', 'true');
    el.style.cssText = 'position:fixed;inset:0;z-index:2147483500;display:grid;place-items:center;background:#f6f7f9;transition:opacity .28s ease';
    el.innerHTML = '<style>'
      + '@keyframes apSplashSpin{to{transform:rotate(360deg)}}'
      + '.ap-splash-ring{width:112px;height:112px;border-radius:999px;position:relative;display:grid;place-items:center;'
      + 'background:conic-gradient(from 0deg,rgba(26,109,239,0) 0deg,rgba(26,109,239,.15) 210deg,#1a6def 340deg,#1a6def 360deg);'
      + 'animation:apSplashSpin 1.05s linear infinite;box-shadow:0 10px 30px rgba(26,109,239,.14)}'
      + '.ap-splash-ring:after{content:"";position:absolute;inset:5px;border-radius:999px;background:#f6f7f9}'
      + '.ap-splash-logo{position:relative;z-index:2;width:74px;height:74px;border-radius:20px;background:#fff;'
      + 'box-shadow:0 6px 18px rgba(15,23,42,.12);display:grid;place-items:center;overflow:hidden}'
      + '.ap-splash-logo img{width:100%;height:100%;object-fit:contain}'
      + '@media (prefers-reduced-motion:reduce){.ap-splash-ring{animation:none}}'
      + '</style>'
      + '<div class="ap-splash-ring"><div class="ap-splash-logo"><img src="/assets/app-icon.png" alt="Assetpulse" /></div></div>';
    document.body.appendChild(el);
  }
  window.__apSplash = function done() {
    var el = document.getElementById('ap-splash');
    if (!el) return;
    el.style.opacity = '0';
    setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 320);
  };
  if (document.body) paint();
  else document.addEventListener('DOMContentLoaded', paint, { once: true });
  var finish = function () { setTimeout(function () { if (window.__apSplash) window.__apSplash(); }, 500); };
  if (document.readyState === 'complete') finish();
  else window.addEventListener('load', finish, { once: true });
  setTimeout(function () { if (window.__apSplash) window.__apSplash(); }, 5000);
})();

/* Admin → Button links: a label the operator maps to a URL opens that URL from
   any matching button or link in the app — on public pages, inside the investor
   account and in the support panel. Matching ignores arrows, emoji, case and
   extra spaces, so a rule for “Deposit” also catches “Deposit ↑”. */
(function buttonLinks() {
  let map = {};
  const key = (s) => String(s || '')
    .toLowerCase()
    .replace(/[\u2190-\u21ff\u2600-\u27bf\ufe0f\u2b00-\u2bff]/g, ' ')
    .replace(/\bhttps?:\/\/\S+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  fetch('/api/public-config', { headers: { accept: 'application/json' } })
    .then((r) => r.json())
    .then((c) => {
      const raw = (c && c.buttons) || {};
      Object.keys(raw).forEach((k) => { const n = key(k); if (n) map[n] = raw[k]; });
    })
    .catch(() => {});
  document.addEventListener('click', (e) => {
    const el = e.target && e.target.closest ? e.target.closest('a,button') : null;
    if (!el) return;
    const label = key(el.textContent);
    const url = label && (map[label] || map[label.replace(/[.!]+$/, '')]);
    if (!url) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    window.open(url, '_blank', 'noopener');
  }, true);
})();

/* Register the service worker on every visit. Besides push, this is what makes
   the app installable from the browser: no APK download, no "file might be
   harmful" warning, and Chrome puts the icon straight on the home screen. */
try {
  if ('serviceWorker' in navigator && !window.Capacitor) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(function () {});
    });
  }
} catch (_) {}

/* --------------------------------------------------------------- chrome */

const NAV = [
  ['/', 'home'], ['/plans', 'strategies'], ['/performance', 'performance'], ['/news', 'news'],
  ['/what-we-do', 'whatwedo'], ['/about#equipe', 'team'], ['/about', 'about'], ['/legal', 'legal'], ['/faq', 'faq'],
];

function langSelect() {
  return `<select class="lang-select" data-lang aria-label="Language">
    ${LANGS.map(([code, label]) => `<option value="${code}" ${code === lang() ? 'selected' : ''}>${label}</option>`).join('')}
  </select>`;
}

function siteNav(me, path) {
  const links = NAV.map(([href, key]) => {
    const base = href.split('#')[0];
    const active = base === path && !href.includes('#');
    return `<a class="nav-item" href="${href}" ${active ? 'aria-current="page"' : ''} data-t="${key}" data-cms="nav_${key}">${t(key)}</a>`;
  }).join('');
  const auth = me
    ? `<a class="nav-pill" href="${me.role === 'admin' ? '/admin' : '/dashboard'}" data-t="panel">${t('panel')}</a>
       <button class="nav-pill" data-logout data-t="logout">${t('logout')}</button>`
    : `<a class="nav-pill" href="/login" data-t="signin">${t('signin')}</a>
       <a class="nav-pill nav-pill-dark" href="/signup" data-t="signup">${t('signup')}</a>`;

  return `
  <header class="site-nav sticky top-0 z-50">
    <div class="mx-auto max-w-[1200px] px-3 sm:px-5">
      <div class="flex h-14 items-center gap-2">
        <a href="/" class="flex shrink-0 items-center gap-2">
          <img src="/assets/app-icon.png" alt="Assetpulse" class="h-9 w-9 rounded-md object-contain ring-1 ring-line" data-cms="brand_logo" data-cms-kind="image" />
          <span class="display text-[15px] font-bold" data-cms="brand_name">Assetpulse</span>
        </a>
        <nav class="ml-2 hidden items-center gap-0.5 xl:flex">${links}</nav>
        <div class="ml-auto hidden items-center gap-2 lg:flex">
          ${langSelect()}
          ${auth}
        </div>
        ${me ? '' : `<a class="nav-pill ml-auto lg:hidden" href="/login" data-t="signin" style="margin-right:6px">${t('signin')}</a>`}
        <button class="${me ? 'ml-auto ' : ''}grid h-9 w-9 place-items-center rounded-lg lg:hidden" data-burger aria-label="Menu">
          ${ICONS.menu}
        </button>
      </div>
    </div>
    <div class="hidden border-t border-line bg-white px-4 py-3 lg:hidden" data-mobile-menu>
      <div class="mb-2 flex items-center justify-between gap-2">
        <span class="text-[10px] font-bold uppercase tracking-[0.14em] text-muted">${me ? 'Account' : 'Sign in'}</span>
        ${me
          ? `<a class="nav-pill nav-pill-dark" href="${me.role === 'admin' ? '/admin' : '/dashboard'}">${t('panel')}</a>`
          : `<a class="nav-pill nav-pill-dark" href="/login">${t('signin')}</a>`}
      </div>
      <nav class="grid gap-1">${links}</nav>
      <div class="mt-3 flex flex-wrap items-center gap-2">${langSelect()}${auth}</div>
    </div>
  </header>`;
}


const ACCOUNT_LINKS = [
  ['/dashboard', 'Overview', 'chart'],
  ['/deposit', 'Deposit', 'deposit'],
  ['/invest', 'Invest', 'invest'],
  ['/stocks', 'Stocks', 'chart'],
  ['/active-plans', 'Active plans', 'bolt'],
  ['/withdraw', 'Withdraw', 'withdraw'],
  ['/convert', 'Convert', 'coins'],
  ['/transfer', 'Transfer', 'wallet'],
  ['/referrals', 'Referrals', 'link'],
  ['/history', 'History', 'docs'],
  ['/settings', 'Settings', 'shield'],
  ['/card', 'Card', 'wallet'],
  ['/upgrade', 'Upgrade', 'bolt'],
  ['/loan', 'Loan', 'coins'],
  ['/programs', 'Programs', 'users'],
  ['/investors', 'Investor portal', 'users'],
  ['/community', 'Suggestions & reviews', 'docs'],
  ['/calculator', 'Exchange rate', 'coins'],
  ['/faq', 'FAQ', 'docs'],
  ['/faq#reviews', 'Reviews', 'chat'],
  ['/legal', 'Terms', 'docs'],
];

function appHeader(me, title) {
  return `
  <header class="sticky top-0 z-50 bg-[#1b2330] text-white">
    <div class="mx-auto max-w-[1200px] px-3 sm:px-5">
      <div class="flex h-14 items-center gap-2">
        <button class="grid h-9 w-9 place-items-center rounded-lg hover:bg-white/10" data-burger aria-label="Menu">${ICONS.menu}</button>
        <span class="display text-[15px] font-semibold">${esc(title)}</span>
        ${me ? `<span class="ml-2 hidden min-w-0 items-center gap-1.5 rounded-lg bg-white/10 px-2 py-1 text-[10.5px] text-white/80 md:flex" title="${esc(me.email || '')} · ${esc(me.walletTron || me.walletEvm || '')}">
          <span class="max-w-[160px] truncate">${esc(me.email || '')}</span>
          ${me.walletTron || me.walletEvm ? `<span class="text-white/30">·</span><code class="text-[#f0cf6a]">${esc((me.walletTron || me.walletEvm).slice(0, 6))}…${esc((me.walletTron || me.walletEvm).slice(-4))}</code>` : ''}
        </span>` : ''}
        <div class="ml-auto flex items-center gap-1">
          ${me ? `<button class="hidden h-8 items-center rounded-lg px-2 text-[10.5px] text-white/70 hover:bg-white/10 hover:text-white sm:inline-flex" data-logout>Log out</button>` : ''}
          ${langSelect(true)}
          <a class="relative grid h-8 w-8 place-items-center rounded-lg hover:bg-white/10" href="/dashboard#notifications" title="${t('notifications')}">
            ${ICONS.bell}<span class="absolute right-1 top-1 hidden h-1.5 w-1.5 rounded-full bg-[#ff5b5b]" data-bell-dot></span>
          </a>
          ${me ? `<a class="hidden items-center rounded-lg px-1.5 py-1 hover:bg-white/10 sm:inline-flex" href="/settings" title="${t('settings')}">${tierPill(me, { compact: true })}</a>` : ''}
          <a class="grid h-8 w-8 place-items-center rounded-lg hover:bg-white/10" href="/settings" title="${t('settings')}">${ICONS.wallet}</a>
        </div>
      </div>
    </div>
    <div class="hidden max-h-[75vh] overflow-y-auto border-t border-white/10 bg-[#1b2330] px-3 pb-4 pt-3" data-mobile-menu>
      <div class="mb-2 flex items-center justify-between px-1">
        <span class="text-[10px] uppercase tracking-[0.14em] text-white/40">Account overview</span>
        <span class="flex flex-wrap items-center justify-end gap-1 text-[10px] text-white/40">@${esc(me?.username || "")}${me?.emailVerified ? verifiedMark(me.emailVerified, me.tier) : ''}${me ? tierPill(me, { compact: true }) : ''}</span>
      </div>
      <div class="grid grid-cols-4 gap-1.5">
        ${ACCOUNT_LINKS.map(([href, label, icon]) => `<a class="drawer-tile" href="${href}">
          <span class="text-[#8fb8ff]">${ICONS[icon] || ICONS.wallet}</span><span>${label}</span>
        </a>`).join('')}
        <button class="drawer-tile" data-livechat-drawer>
          <span class="text-[#8fb8ff]">${ICONS.chat}</span><span>Live chat</span>
        </button>
        <button class="drawer-tile" data-autoreinvest-drawer="1">
          <span class="text-[#8fb8ff]">${ICONS.bolt}</span><span>Auto-reinvest</span>
        </button>
        ${me?.role === 'admin' ? `<a class="drawer-tile" href="/admin"><span class="text-[#8fb8ff]">${ICONS.shield || ICONS.wallet}</span><span>Admin panel</span></a>` : ''}
      </div>
      <div class="mt-3 grid gap-1 border-t border-white/10 pt-2">
        ${NAV.slice(0, 5).map(([href, key]) => `<a class="rounded-lg px-3 py-1.5 text-[12px] text-white/70 hover:bg-white/10" href="${href}">${t(key)}</a>`).join('')}
      </div>
      <div class="mt-3 grid grid-cols-2 gap-2">
        <a class="btn btn-ghost btn-sm" href="/dashboard">Overview</a>
        <button class="btn btn-dark btn-sm" data-logout>${t('logout')}</button>
      </div>
    </div>
  </header>`;
}

export function footer() {
  return `
  <footer class="site-footer mt-12">
    <div class="mx-auto max-w-[1200px] px-4 sm:px-6 py-10">
      <div class="grid gap-8 md:grid-cols-[1.5fr_1fr_1fr]">
        <div>
          <div class="flex items-center gap-2">
            <img src="/assets/app-icon.png" alt="Assetpulse" class="h-8 w-8 rounded object-contain" />
            <span class="display text-[15px] font-semibold text-white">Assetpulse</span>
          </div>
          <p class="mt-3 max-w-sm text-[12px] leading-relaxed">
            Assetpulse is a digital-asset portfolio workspace: plan selection, split balances, statements and account
            controls — with a fully auditable ledger behind every number.
          </p>
          <a class="mt-3 inline-block text-[12px]" href="mailto:${SITE.email}">${SITE.email}</a>
          <div class="mt-4 flex items-center gap-2">
            <a class="soc" href="${SITE.facebook}" target="_blank" rel="noopener" aria-label="Facebook">
              <svg class="h-3.5 w-3.5" viewBox="0 0 24 24" fill="currentColor"><path d="M13.5 22v-8h2.7l.4-3.1h-3.1V8.9c0-.9.3-1.5 1.6-1.5h1.6V4.6c-.3 0-1.3-.1-2.4-.1-2.4 0-4 1.5-4 4.1v2.3H7.6V14h2.3v8h3.6z"/></svg>
            </a>
            <a class="soc" href="${SITE.telegram}" target="_blank" rel="noopener" aria-label="Telegram">
              <svg class="h-3.5 w-3.5" viewBox="0 0 24 24" fill="currentColor"><path d="M21.9 4.3L2.9 11.6c-1.1.4-1.1 1.1-.2 1.4l4.8 1.5 1.8 5.6c.2.6.4.8.8.8.4 0 .6-.2.9-.5l2.3-2.2 4.8 3.5c.9.5 1.5.2 1.7-.8l3.1-14.4c.3-1.2-.5-1.7-1-1.2zM8.7 14.4l9.3-5.9c.5-.3.9-.1.5.2l-7.9 7.2-.3 3-1.6-4.5z"/></svg>
            </a>
            <a class="soc" href="${SITE.whatsapp}" target="_blank" rel="noopener" aria-label="WhatsApp">
              <svg class="h-3.5 w-3.5" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2a10 10 0 00-8.6 15L2 22l5.2-1.4A10 10 0 1012 2zm5.3 14.1c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .1-1.7-.2-1.7-.7-3.5-2.5-4.3-4-.4-.7-.6-1.4-.4-2 .1-.5.6-1 .9-1.2.2-.2.4-.2.6-.2h.4c.2 0 .4 0 .5.4l.7 1.6c.1.2 0 .4-.1.5l-.4.5c-.1.2-.2.3 0 .5.5.9 1.4 1.6 2.3 2 .2.1.4.1.5 0l.6-.6c.2-.2.4-.1.5 0l1.5.8c.2.1.3.2.3.3 0 .1 0 .6-.1.9z"/></svg>
            </a>
          </div>
        </div>
        <div>
          <h4>Platform</h4>
          <ul class="mt-3 space-y-2">
            <li><a href="/" data-t="home">${t('home')}</a></li>
            <li><a href="/pricing">Pricing</a></li>
            <li><a href="#" data-install>Get the app</a></li>
            <li><a href="/plans" data-t="strategies">${t('strategies')}</a></li>
            <li><a href="/about">About</a></li>
            <li><a href="/performance" data-t="performance">${t('performance')}</a></li>
            <li><a href="/news" data-t="news">${t('news')}</a></li>
            <li><a href="/investors" data-t="investors">${t('investors')}</a></li>
            <li><a href="/faq" data-t="faq">${t('faq')}</a></li>
          </ul>
        </div>
        <div>
          <h4>Account &amp; policies</h4>
          <ul class="mt-3 space-y-2">
            <li><a href="/signup" data-t="signup">${t('signup')}</a></li>
            <li><a href="/login" data-t="signin">${t('signin')}</a></li>
            <li><a href="/dashboard">Dashboard</a></li>
            <li><a href="/legal#termos">Terms of service</a></li>
            <li><a href="/legal#privacidade">Privacy policy</a></li>
            <li><a href="/legal#risco">Risk disclosure</a></li>
          </ul>
        </div>
      </div>
      <div class="mt-8 flex flex-col gap-3 border-t border-white/10 pt-5 text-[11px] text-white/50 sm:flex-row sm:items-center sm:justify-between">
        <p data-cms="copyright">@2019 Assetpulse all right reserved</p>
      </div>
    </div>
  </footer>`;
}

export async function applyContent() {
  try {
    const page = location.pathname.replace(/^\//, '').replace(/\/$/, '') || 'home';
    const [local, global] = await Promise.all([api(`/api/content?page=${encodeURIComponent(page)}`), api('/api/content?page=global')]);
    const norm = (c) => (Array.isArray(c) ? c : Object.entries(c || {}).map(([k, v]) => ({ block_key: k, ...v })));
    const blocks = [...norm(global.content), ...norm(local.content)];
    for (const b of blocks) {
      const el = document.querySelector(`[data-cms="${page}:${b.block_key}"]`) || document.querySelector(`[data-cms="${CSS.escape(b.block_key)}"]`);
      if (!el) continue;
      if (b.kind === 'image' || b.kind === 'video') {
        if (b.kind === 'video') {
          const source = el.querySelector('source');
          if (source) source.src = b.value; else el.src = b.value;
          el.load?.();
        } else {
          el.src = b.value;
        }
      } else if (b.kind === 'html') {
        el.innerHTML = b.value;
      } else {
        el.textContent = b.value;
        if (b.href) { if (el.tagName === 'A') el.href = b.href; else if (el.dataset) el.dataset.href = b.href; }
      }
    }
  } catch (_) {}
}
window.applyContent = applyContent;

function injectChrome(me) {
  /* A page may load this module through more than one URL (e.g. app.js and
     app.js?v=55), which creates two instances and therefore two copies of the
     document click handlers — the mobile menu then opened and closed itself in
     the same tap. Wire the chrome exactly once per page load. */
  if (window.__apChromeWired) return;
  window.__apChromeWired = true;
  const path = location.pathname.replace(/\/$/, '') || '/';
  const headerSlot = document.querySelector('[data-header]');
  const footerSlot = document.querySelector('[data-footer]');
  const isApp = document.body.dataset.chrome === 'app';

  if (headerSlot) {
    headerSlot.outerHTML = isApp ? appHeader(me, document.body.dataset.title || t('overview')) : siteNav(me, path);
  }
  if (footerSlot) {
    if (me) footerSlot.remove();
    else footerSlot.outerHTML = footer();
  }

  applyLang();
  hydrateCountrySelects();
  applyContent();
  maybeShowInstallPrompt();

  document.addEventListener('change', (e) => {
    if (e.target.matches('[data-lang]')) {
      localStorage.setItem('ap_lang', e.target.value);
      location.reload();
    }
  });
  document.addEventListener('click', (e) => {
    if (e.target.closest('[data-burger]')) document.querySelector('[data-mobile-menu]')?.classList.toggle('hidden');
    if (e.target.closest('[data-livechat-drawer]')) {
      if (typeof window.openSupportChat === 'function') window.openSupportChat();
      else location.href = '/about#contato';
    }
    if (e.target.closest('[data-autoreinvest-drawer]')) location.href = '/dashboard#autoreinvest';
    const out = e.target.closest('[data-logout]');
    if (out) {
      e.preventDefault();
      api('/api/auth/logout', { method: 'POST' }).catch(() => {}).finally(() => { window.__me = null; try { sessionStorage.removeItem('ap_admin_token'); } catch (_) {} location.href = '/'; });
      return;
    }
    const inst = e.target.closest('[data-install]');
    if (inst) {
      e.preventDefault();
      installApp();
      return;
    }
    const pick = e.target.closest('[data-choose-plan]');
    if (pick) {
      e.preventDefault();
      // Elite / VIP: show the plan but require an upgraded account to activate
      if (pick.dataset.vip) {
        const tier = (window.__me && window.__me.user && window.__me.user.tier) || 'free';
        if (tier === 'free') {
          toast('This is a VIP plan — upgrade your account to activate it.', 'err');
          setTimeout(() => { location.href = '/upgrade'; }, 900);
          return;
        }
      }
      if (typeof window.__openPlanModal === 'function') window.__openPlanModal(pick.dataset.choosePlan);
      else location.href = `/invest?plan=${encodeURIComponent(pick.dataset.choosePlan)}`;
    }
  });
}

/* ------------------------------------------------------------------ chart */

export function areaChart(series, { field = 'tvl', color = '#1a6def', label = '' } = {}) {
  if (!series || series.length < 2) return '<div class="h-56 skeleton"></div>';
  const W = 900, H = 280, pad = { t: 14, r: 78, b: 24, l: 6 };
  const values = series.map((d) => Number(d[field]) || 0);
  const min = Math.min(...values), max = Math.max(...values), span = max - min || 1;
  const x = (i) => pad.l + (i * (W - pad.l - pad.r)) / (series.length - 1);
  const y = (v) => pad.t + (1 - (v - min) / span) * (H - pad.t - pad.b);
  const pts = values.map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`);
  const line = 'M' + pts.join('L');
  const area = `${line}L${x(series.length - 1).toFixed(1)},${H - pad.b}L${x(0).toFixed(1)},${H - pad.b}Z`;
  const gid = 'g' + Math.random().toString(36).slice(2, 7);
  const ticks = [max, min + span / 2, min]
    .map((v, i) => `<text x="${W - 4}" y="${y(v) + (i === 0 ? 12 : i === 2 ? -4 : 4)}" text-anchor="end" font-size="10" fill="#98a0ac">${compact(v)}</text>`)
    .join('');
  return `<svg class="chart-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(label)}">
    <defs><linearGradient id="${gid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="${color}" stop-opacity="0.22"/><stop offset="100%" stop-color="${color}" stop-opacity="0"/></linearGradient></defs>
    <path d="${area}" fill="url(#${gid})"/>
    <path d="${line}" fill="none" stroke="${color}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>
    <circle cx="${x(series.length - 1)}" cy="${y(values[values.length - 1])}" r="3.5" fill="${color}"/>
    ${ticks}
    <text x="${pad.l}" y="${H - 5}" font-size="10" fill="#98a0ac">${esc(series[0].day?.slice(5) || '')}</text>
    <text x="${W - 4}" y="${H - 5}" text-anchor="end" font-size="10" fill="#98a0ac">${esc(series[series.length - 1].day?.slice(5) || '')}</text>
  </svg>`;
}

const stars = (n = 4) =>
  `<span class="stars">${Array.from({ length: 5 }, (_, i) => `<span style="opacity:${i < n ? 1 : 0.22}">★</span>`).join('')}</span>`;

const VIP_PLAN_SLUGS = ['elite', 'vip', 'vip-plus'];
export const isVipPlan = (p) => VIP_PLAN_SLUGS.includes(String(p && p.slug));

/* percentages are shown without trailing zeros: 3, 3.5, 21, 49 */
const ratePct = (v) => `${Number((Number(v) || 0).toFixed(2))}%`;

export const planCard = (p) => {
  const riskCls = p.risk === 'Baixo' ? '' : p.risk === 'Alto' ? ' high' : ' med';
  const riskTxt = p.risk === 'Baixo' ? 'Low Risk' : p.risk === 'Alto' ? 'High Risk' : 'Medium Risk';
  /* the admin's daily rate is the source of truth; the card shows that DAILY
     percentage exactly as the admin set it in Plans (never daily × duration) */
  const daily = Number(p.daily_rate) || 0;
  const total = daily * (Number(p.duration_days) || 0);
  const est = ((Number(p.min_deposit) || 0) * total) / 100;
  return `
  <article class="plan-card">
    <div class="flex items-start justify-between">
      <div><h3 class="display text-[15px] font-bold">${esc(p.name)}</h3><span class="risk-pill${riskCls} mt-1.5">${riskTxt}</span></div>
      <div class="text-right leading-none"><div class="display text-[26px] font-bold tracking-tight">${ratePct(daily)}</div><div class="text-[9px] uppercase tracking-wide text-muted mt-1">Daily ROI</div></div>
    </div>
    <div class="mt-3">${stars(p.risk === 'Alto' ? 3 : 4)}</div>
    <div class="mt-3 grid grid-cols-2 gap-2">
      <div class="info-tile"><span class="mt-0.5 text-muted">${ICONS.clock}</span><span><span class="lbl block">Duration</span><span class="val">${p.duration_days} days</span></span></div>
      <div class="info-tile"><span class="mt-0.5 text-muted">${ICONS.percent}</span><span><span class="lbl block">Daily return</span><span class="val">${ratePct(daily)}</span></span></div>
      <div class="info-tile"><span class="mt-0.5 text-muted">${ICONS.dollar}</span><span><span class="lbl block">Min deposit</span><span class="val">${fmtUSD(p.min_deposit, 0)}</span></span></div>
      <div class="info-tile"><span class="mt-0.5 text-muted">${ICONS.dollar}</span><span><span class="lbl block">Max deposit</span><span class="val">${p.max_deposit ? fmtUSD(p.max_deposit, 0) : 'No limit'}</span></span></div>
    </div>
    <div class="est-box mt-2.5"><div class="cap">Illustrative return on ${fmtUSD(p.min_deposit, 0)} for ${p.duration_days} days</div><div class="val mt-0.5">${fmtUSD(est, 2)}</div></div>
    <button type="button" class="btn ${isVipPlan(p) ? 'btn-ghost' : 'btn-dark'} mt-3 w-full" data-choose-plan="${esc(p.slug)}" ${isVipPlan(p) ? 'data-vip="1"' : ''}>${isVipPlan(p) ? '🔒 VIP users' : 'Choose plan'}</button>
  </article>`;
};

/* --------------------------------------------------------------- boot */

async function getMe() {
  try {
    /* never a tab snapshot: the drawer pill must show the tier the server has
       right now, including one an admin approved seconds ago */
    const d = await api('/api/me', { fresh: true });
    return d.user;
  } catch (_) {
    return null;
  }
}

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(() => {}));
}


/* ------------------------------------------------- live chat (Zoho SalesIQ)
   SalesIQ is installed on every page and driven by /assets/chat.js. Only a
   safety net lives here: if chat.js failed to load, define the opener so the
   in-app livechat buttons still open the chat through Zoho's documented API. */

if (typeof window.openSupportChat !== 'function') {
  window.openSupportChat = function openSupportChat() {
    try {
      var S = window.$zoho && window.$zoho.salesiq;
      if (S && S.floatwindow && typeof S.floatwindow.visible === 'function') {
        S.floatwindow.visible('show');
        return true;
      }
      var btn = document.getElementById('zsiq_float');
      if (btn) { btn.click(); return true; }
    } catch (e) {}
    return false;
  };
}

const PAGES = {};


/* ------------------------------------------------ company identity (admin) */

/**
 * Fills every [data-company="key"] node from the settings an admin edits under
 * Admin → Settings → Company identity, and publishes an Organization JSON-LD
 * block carrying the registration ID, so a company lookup tool finds it.
 */
async function renderCompany() {
  try {
    const d = await api('/api/company');
    const c = (d && d.company) || {};
    document.querySelectorAll('[data-company]').forEach((el) => {
      const key = el.dataset.company;
      const value = c[key];
      if (el.tagName === 'IMG') { if (value) el.src = value; return; }
      if (value) { el.textContent = value; el.hidden = false; return; }
      const row = el.closest('[data-company-row]');
      if (row) row.hidden = true;
    });
    document.querySelectorAll('[data-company-logo], [data-company-picture]').forEach((img) => {
      if (c.company_picture) img.src = c.company_picture;
    });

    const ld = {
      '@context': 'https://schema.org',
      '@type': 'Organization',
      name: c.company_name || 'Assetpulse',
      url: location.origin,
      logo: c.company_picture || `${location.origin}/assets/app-icon.png`,
      ...(c.company_about ? { description: c.company_about } : {}),
      ...(c.company_founded ? { foundingDate: c.company_founded } : {}),
      ...(c.company_address ? { address: { '@type': 'PostalAddress', streetAddress: c.company_address, addressCountry: c.company_country || undefined } } : {}),
      ...((c.company_reg || c.company_id) ? {
        identifier: [
          ...(c.company_reg ? [{
            '@type': 'PropertyValue',
            name: 'Company registration number',
            propertyID: c.company_registrar || 'Company registry',
            value: c.company_reg,
          }] : []),
          ...(c.company_id ? [{
            '@type': 'PropertyValue',
            name: 'Company ID',
            value: c.company_id,
          }] : []),
        ],
      } : {}),
    };
    /* reuse the static Organization block baked into the page when there is
       one (crawlers see it without executing JavaScript); otherwise append. */
    let tag = document.querySelector('script[data-company-ld]');
    if (!tag) {
      tag = document.createElement('script');
      tag.type = 'application/ld+json';
      tag.dataset.companyLd = '1';
      document.head.appendChild(tag);
    }
    tag.textContent = JSON.stringify(ld);

    /* The company registration line belongs on legal/about pages only — it was
       leaking onto loading screens and every app page, so it is not painted in
       the shared footer any more. */
  } catch (_) {}
}

document.addEventListener('DOMContentLoaded', () => { renderCompany(); });

/* Page handlers are wired up BEFORE anything is awaited.
   A page module used to be called only after the /api/me round trip, so the
   sign-in form had no submit handler for the first second or two of its life.
   A fast tap in that window (password-manager autofill, then “Sign in”) fell
   through to the browser's native form submit, which reloads /login and throws
   the visitor back out — the repeated sign-out-then-in loop investors and
   admins reported. Binding here closes that window completely. */
document.addEventListener('DOMContentLoaded', () => {
  const mod = PAGES[document.body.dataset.page];
  if (!mod) return;
  Promise.resolve()
    .then(() => mod())
    .catch((err) => { console.error(err); toast(err.message || 'Failed to load.', 'err'); });
});

document.addEventListener('DOMContentLoaded', async () => {
  document.querySelectorAll('[data-newsletter]').forEach((form) => {
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        const r = await api('/api/newsletter', { method: 'POST', body: JSON.stringify({ email: form.email.value }) });
        toast(r.message || 'Subscribed.');
        form.reset();
      } catch (err) { toast(err.message, 'err'); }
    });
  });

  /* live values: anything an admin can change in the panel re-renders here */
  const paintLiveSettings = (cfg) => {
    document.querySelectorAll('[data-live-setting]').forEach((el) => {
      const key = el.dataset.liveSetting;
      let v = cfg && cfg[key];
      if (key === 'referral_pct' && v == null) v = 8.5;
      if (v == null) return;
      el.textContent = `${Number(v)}${el.dataset.liveSuffix || ''}`;
    });
  };

  const paintAppPct = () => {
    const el = document.querySelector('[data-app-pct]');
    if (!el) return;
    api('/api/revenue/series?days=7').then((d) => {
      const live = d && d.live;
      const pct = live ? Number(live.day_pct) : (d && d.today ? Number(d.today.net_return) : 0);
      const up = pct >= 0;
      el.textContent = `App today ${up ? '+' : ''}${pct.toFixed(2)}%`;
      el.style.borderColor = up ? 'rgba(16,185,129,.55)' : 'rgba(239,68,68,.55)';
      el.style.color = up ? '#a7f3d0' : '#fecaca';
    }).catch(() => {});
  };

  if (document.querySelector('[data-live-setting]') || document.querySelector('[data-app-pct]')) {
    api('/api/public-settings').then((cfg) => { window.__cfg = cfg; paintLiveSettings(cfg); }).catch(() => {});
    paintAppPct();
    setInterval(paintAppPct, 60000);
  }

  /* The header/footer account chrome needs the profile, so it paints last and
     never holds up a page handler. */
  window.__me = await getMe().catch(() => null);
  applyTierTheme(window.__me);
  injectChrome(window.__me);
  keepLoopVideosPlaying();
});

/* ---------------------------------------------------------- marketing */

PAGES.home = async () => {
  const [stats, plans, perf, news] = await Promise.allSettled([
    api('/api/stats'), api('/api/plans'), api('/api/performance?days=90'), api('/api/news?limit=3'),
  ]);

  if (stats.status === 'fulfilled') {
    const s = stats.value;
    const map = {
      investors: fmtNum(s.investors, 0), deposits: fmtUSD(s.deposits_usd || 0, 0),
      plans: fmtNum(s.active_plans, 0), capital: fmtUSD(s.active_capital || 0, 0),
    };
    document.querySelectorAll('[data-stat]').forEach((el) => (el.textContent = map[el.dataset.stat] ?? '—'));
  }

  if (plans.status === 'fulfilled') {
    const grid = document.querySelector('[data-plans-grid]');
    if (grid) grid.innerHTML = plans.value.plans.filter((p) => ['starter', 'growth', 'premium'].includes(p.slug)).map(planCard).join('');
  }

  if (perf.status === 'fulfilled') {
    const html = areaChart(perf.value.series, { field: 'tvl', label: 'Illustrative assets under management' });
    document.querySelectorAll('[data-home-chart]').forEach((el) => (el.innerHTML = html));
  }

  if (news.status === 'fulfilled') {
    const host = document.querySelector('[data-news-grid]');
    if (host) host.innerHTML = news.value.news.map((n) => `
      <a class="card card-pad block transition-shadow hover:shadow-md" href="/news?slug=${encodeURIComponent(n.slug)}">
        <div class="label-xs text-blue">${esc(n.category)} · ${dateShort(n.published_at)}</div>
        <h3 class="display mt-2 text-[15px] font-semibold leading-snug">${esc(n.title)}</h3>
        <p class="mt-2 line-clamp-3 text-[12.5px] leading-relaxed text-muted">${esc(n.summary)}</p>
      </a>`).join('');
  }
};

PAGES.plans = async () => {
  const { plans } = await api('/api/plans');
  const grid = document.querySelector('[data-plans-full]');
  if (grid) grid.innerHTML = plans.map(planCard).join('');
};

PAGES.performance = async () => {
  let days = 90;
  const chart = document.querySelector('[data-perf-chart]');
  const kpis = document.querySelector('[data-perf-kpis]');
  const tbody = document.querySelector('[data-perf-table] tbody');

  const load = async () => {
    const [{ series }, stats] = await Promise.all([api(`/api/performance?days=${days}`), api('/api/stats')]);
    const last = series[series.length - 1], first = series[0];
    kpis.innerHTML = [
      ['Registered investors (live)', fmtNum(stats.investors, 0), 'database'],
      ['Deposits recorded (sandbox)', fmtUSD(stats.deposits_usd || 0, 0), 'database'],
      ['Active plans', fmtNum(stats.active_plans, 0), 'database'],
      ['Active capital', fmtUSD(stats.active_capital || 0, 0), 'database'],
    ].map(([l, v, s]) => `<div class="card card-pad"><div class="label-xs">${l}</div><div class="display mt-1.5 text-xl font-bold">${v}</div><div class="mt-1 text-[11.5px] font-medium text-green">${s}</div></div>`).join('');
    chart.innerHTML = areaChart(series, { field: 'tvl', label: 'Illustrative AUM' });
    tbody.innerHTML = series.slice(-14).reverse().map((d) => `<tr><td class="text-muted">${dateShort(d.day)}</td><td class="numeric">${compact(d.tvl)}</td><td class="numeric text-muted">${compact(d.active_mining)}</td><td class="numeric text-muted">${compact(d.payouts)}</td><td class="numeric font-medium ${d.net_return >= 0 ? 'text-green' : 'text-red-500'}">${d.net_return >= 0 ? '+' : ''}${pct(d.net_return)}</td></tr>`).join('');
  };

  /* public revenue ledger: the company revenue trend with today's P/L colour.
     No live earnings counter or plan rows here — this page is read logged out. */
  const revHost = document.getElementById('ap-revenue');
  if (revHost) {
    import('./ledger-card.js?v=38')
      .then(({ renderLedgerCard, injectLedgerStyles }) => {
        injectLedgerStyles();
        return renderLedgerCard(revHost, { days: 30, showPlans: false, publicView: true, height: 216 });
      })
      .catch(() => { revHost.innerHTML = ''; });
  }

  document.querySelectorAll('[data-range]').forEach((b) => b.addEventListener('click', async () => {
    days = +b.dataset.range;
    document.querySelectorAll('[data-range]').forEach((x) => { x.className = 'btn btn-ghost btn-sm'; });
    b.className = 'btn btn-dark btn-sm';
    await load();
  }));
  await load();
};

function keepLoopVideosPlaying() {
  const kick = (v) => {
    if (!v || !v.paused) return;
    const p = v.play();
    if (p && p.catch) p.catch(() => {});
  };
  const scan = () => document.querySelectorAll('video[data-loop-video], video[autoplay][loop]:not([controls])').forEach(kick);
  scan();
  document.addEventListener('visibilitychange', () => { if (!document.hidden) scan(); });
  window.addEventListener('pageshow', scan);
  document.addEventListener('click', scan);
  setInterval(scan, 1500);
}

const relTime = (ms) => {
  const secs = Math.max(1, Math.round((Date.now() - (Number(ms) || Date.now())) / 1000));
  if (secs < 60) return `${secs}s ago`;
  const mins = Math.round(secs / 60);
  if (mins < 60) return `${mins} min ago`;
  const hrs = Math.round(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.round(hrs / 24)}d ago`;
};

async function renderLiveNews() {
  const list = document.querySelector('[data-live-list]');
  if (!list) return;
  const stamp = document.querySelector('[data-live-stamp]');
  const insights = document.querySelector('[data-live-insights]');
  try {
    /* the desk's cached wire first; the edge's own newsdata.io read if that is
       cold or out of credits (same shape, so the renderer does not care) */
    let d;
    try { d = await api('/api/news/live'); }
    catch (_) { d = await api('/api/news/crypto'); }
    if (stamp) {
      stamp.textContent = d.stale
        ? `last good batch · ${relTime(Date.parse(d.updated_at) || d.fetched_at)}`
        : `updated ${relTime(Date.parse(d.updated_at) || d.fetched_at)} · refreshes automatically`;
    }
    if (insights && d.insights) {
      const i = d.insights;
      const tone = i.tone === 'constructive' ? 'Constructive' : i.tone === 'cautious' ? 'Cautious' : 'Mixed';
      insights.innerHTML = `<div class="flex flex-wrap items-center gap-1.5">
        <span class="badge-live">${fmtNum(i.total, 0)} live stories</span>
        <span class="badge-on">${esc(tone)} tone</span>
        <span class="label-xs">▲ ${i.positive}% positive</span>
        <span class="label-xs">● ${i.neutral}% neutral</span>
        <span class="label-xs">▼ ${i.negative}% negative</span>
        ${(i.top_coins || []).map((c) => `<span class="label-xs" style="background:#eef4ff;border:1px solid #dbe7fb;border-radius:99px;padding:2px 8px;color:#1557b8">${esc(c.coin)}${c.count > 1 ? ` ×${c.count}` : ''}</span>`).join('')}
      </div>`;
    }
    const rows = d.articles || [];
    list.innerHTML = rows.length
      ? rows.map((a) => `<a class="card block overflow-hidden transition-shadow hover:shadow-md" href="${esc(a.link)}" target="_blank" rel="noopener noreferrer nofollow">
          ${a.image ? `<div class="aspect-[16/9] overflow-hidden bg-page"><img src="${esc(a.image)}" alt="" loading="lazy" referrerpolicy="no-referrer" class="h-full w-full object-cover" onerror="this.parentNode.style.display='none'" /></div>` : ''}
          <div class="p-3.5">
            <div class="label-xs text-blue">${esc(a.source)} · ${relTime(a.published_ms)}</div>
            <h3 class="display mt-1.5 text-[14px] font-semibold leading-snug">${esc(a.title)}</h3>
            ${a.description ? `<p class="mt-1.5 line-clamp-3 text-[12px] leading-relaxed text-muted">${esc(a.description)}</p>` : ''}
            <span class="mt-2 inline-block text-[11px] font-semibold text-blue">Read on ${esc(a.source)} ↗</span>
          </div>
        </a>`).join('')
      : `<p class="text-[12.5px] text-muted">The wire is quiet right now — check back in a moment.</p>`;
  } catch (err) {
    if (stamp) stamp.textContent = 'live wire unavailable';
    list.innerHTML = `<div class="card p-4 text-[12.5px] leading-relaxed text-muted">The live wire could not be reached just now. The newsroom notes below are unaffected — <button class="btn btn-ghost btn-sm" type="button" data-live-retry>try again</button></div>`;
    list.querySelector('[data-live-retry]')?.addEventListener('click', renderLiveNews);void err;
  }
}

/* Live video for the newsroom: who is on air, plus the desk's own briefings.
   The server decides what is live; the page only renders it. */
async function renderLiveVideo() {
  const area = document.querySelector('[data-live-video-area]');
  if (!area) return;
  const stage = area.querySelector('[data-video-stage]');
  const clips = area.querySelector('[data-video-clips]');
  const stamp = area.querySelector('[data-video-stamp]');
  let d;
  try {
    d = await api('/api/news/video');
  } catch (_) {
    /* The desk feed is unreachable (or D1 is over quota). The newsroom must
       still show video, so play the studio's own signed briefings and offer
       the live channels to open directly. Nothing here is labelled LIVE unless
       the server confirmed it. */
    const studio = [
      { src: '/assets/video/assetpulse-overview.mp4', poster: '/assets/video/assetpulse-overview.jpg', title: 'Inside the Assetpulse desk', note: 'How the mining portfolio, the trade centre and payouts fit together.' },
      { src: '/assets/video/performance-overview.mp4', poster: '/assets/video/performance-overview.jpg', title: 'Performance briefing', note: 'Where the investor pool comes from and how each day is settled.' },
      { src: '/assets/video/team-session.mp4', poster: '/assets/video/team-session.jpg', title: 'Desk session', note: 'The team walks through risk, reserves and the settlement calendar.' },
    ];
    const wires = [
      { name: 'Bloomberg Television', watch: 'https://www.youtube.com/@markets/live' },
      { name: 'Yahoo Finance', watch: 'https://www.youtube.com/@YahooFinance/live' },
      { name: 'CoinDesk', watch: 'https://www.youtube.com/@CoinDesk/live' },
    ];
    if (stamp) stamp.textContent = 'studio feed · live desk reconnecting';
    if (stage) {
      stage.innerHTML = `<div class="card overflow-hidden">
          <video class="aspect-video w-full bg-black" controls autoplay muted loop playsinline preload="metadata"
                 poster="${studio[0].poster}" data-loop-video>
            <source src="${studio[0].src}" type="video/mp4" />
          </video>
          <div class="p-3.5">
            <div class="flex flex-wrap items-center gap-2">
              <span class="label-xs">STUDIO</span>
              <span class="display text-[14px] font-semibold">${studio[0].title}</span>
            </div>
            <p class="mt-2 text-[11px] leading-relaxed text-muted">The live wire is reconnecting. Meanwhile, open a channel that is broadcasting now:</p>
            <div class="mt-2 flex flex-wrap gap-1.5">
              ${wires.map((w) => `<a class="btn btn-ghost btn-sm" href="${esc(w.watch)}" target="_blank" rel="noopener noreferrer nofollow">${esc(w.name)} ↗</a>`).join('')}
            </div>
            <button class="btn btn-ghost btn-sm mt-2" type="button" data-video-retry>Retry live desk</button>
          </div>
        </div>`;
      stage.querySelector('[data-video-retry]')?.addEventListener('click', renderLiveVideo);
    }
    if (clips) {
      clips.innerHTML = studio.map((c) => `<div class="card overflow-hidden">
          <video class="w-full bg-black" controls preload="none" playsinline poster="${esc(c.poster)}">
            <source src="${esc(c.src)}" type="video/mp4" />
          </video>
          <div class="p-3">
            <div class="label-xs text-blue">Desk briefing</div>
            <div class="mt-1 text-[12.5px] font-semibold leading-snug">${esc(c.title)}</div>
            <div class="mt-1 text-[11px] leading-relaxed text-muted">${esc(c.note)}</div>
          </div>
        </div>`).join('');
    }
    return;
  }
  const channels = d.channels || [];
  const live = channels.filter((c) => c.live);
  if (stamp) {
    stamp.textContent = live.length
      ? `${live.length} channel${live.length > 1 ? 's' : ''} live · checked ${relTime(Date.parse(d.updated_at) || Date.now())}`
      : `no channel on air · checked ${relTime(Date.parse(d.updated_at) || Date.now())}`;
  }
  const feature = d.feature || channels[0];
  /* The third-party live channels REFUSE to be embedded (Google answers the
     iframe with "Service unavailable … not available for your account"), which
     left investors staring at a Google error. The desk's own briefing always
     plays in the app, and every live channel opens on its own site — nothing
     is labelled LIVE unless the desk confirmed it. */
  const studio = { src: '/assets/video/assetpulse-overview.mp4', poster: '/assets/video/assetpulse-overview.jpg' };
  const player = feature
    ? `<div class="card overflow-hidden">
         <div class="p-3.5">
           <div class="flex flex-wrap items-center gap-2">
             ${feature.live ? '<span class="badge-live">LIVE</span>' : '<span class="label-xs">off air</span>'}
             <span class="display text-[14px] font-semibold">${esc(feature.name)}</span>
             <span class="label-xs">· ${esc(feature.topic)}</span>
           </div>
           <div class="mt-2 flex flex-wrap gap-1.5" data-video-channels>
             ${channels.map((c, i) => `<a data-video-pick="${i}" target="_blank" rel="noopener noreferrer nofollow"
                 href="${esc(c.watch || feature.watch)}"
                 class="btn ${i === 0 ? 'btn-dark' : 'btn-ghost'} btn-sm">${c.live ? '● ' : ''}${esc(c.name)} ↗</a>`).join('')}
           </div>
           <p class="mt-2 text-[11px] leading-relaxed text-muted">
             The desk briefing is available on the channel. ${feature.live ? esc(feature.name) + ' is on air now' : esc(feature.name) + ' is between programmes'} —
             open the channel to watch it live: <a class="font-semibold text-blue" href="${esc(feature.watch)}" target="_blank" rel="noopener noreferrer nofollow">watch on YouTube ↗</a>.
           </p>
         </div>
       </div>`
    : '<div class="card p-4 text-[12.5px] text-muted">The live desk list is empty right now.</div>';
  stage.innerHTML = player;
  /* channel buttons are plain links now — no embed to swap */

  const list = d.clips || [];
  clips.innerHTML = list.map((c) => `<div class="card overflow-hidden">
      <video class="w-full bg-black" controls preload="none" playsinline poster="${esc(c.poster)}">
        <source src="${esc(c.src)}" type="video/mp4" />
      </video>
      <div class="p-3">
        <div class="label-xs text-blue">Desk briefing</div>
        <div class="mt-1 text-[12.5px] font-semibold leading-snug">${esc(c.title)}</div>
        <div class="mt-1 text-[11px] leading-relaxed text-muted">${esc(c.note)}</div>
      </div>
    </div>`).join('');
}


/* Live crypto news — CryptoPanic first, CryptoCompare as the fallback.
   The Worker normalises both feeds, so the page only renders. */
const CN_STATE = { filter: 'all', items: [], offset: 0, more: false, fetchedAt: 0, timer: null, retry: null };

function cnAgo(ms) {
  const s = Math.max(0, Math.round((Date.now() - ms) / 1000));
  if (s < 60) return 'just now';
  const m = Math.round(s / 60);
  if (m < 60) return m + (m === 1 ? ' min ago' : ' mins ago');
  const h = Math.round(m / 60);
  if (h < 24) return h + (h === 1 ? ' hour ago' : ' hours ago');
  const d = Math.round(h / 24);
  return d + (d === 1 ? ' day ago' : ' days ago');
}

function cnBadge(sentiment) {
  const k = String(sentiment || 'neutral').toLowerCase();
  if (k === 'bullish' || k === 'positive') return '<span class="badge-live">Bullish</span>';
  if (k === 'bearish' || k === 'negative') return '<span class="badge-warn" style="color:#b91c1c;background:#fdeaea">Bearish</span>';
  return '<span class="label-xs" style="background:#eef0f4;border-radius:99px;padding:3px 8px;color:#6b7280">Neutral</span>';
}

function cnCard(n) {
  const host = (() => { try { return new URL(n.url).hostname.replace(/^www\./, ''); } catch (_) { return n.source_domain || ''; } })();
  const logo = host ? `<img src="https://www.google.com/s2/favicons?domain=${encodeURIComponent(host)}&sz=32" alt="" width="16" height="16" style="border-radius:4px" loading="lazy" onerror="this.style.display='none'">` : '';
  return `<div class="card p-3.5">
    <div class="flex items-center gap-2">
      ${logo}
      <span class="text-[10.5px] font-semibold text-muted">${esc(n.source || host || 'Crypto news')}</span>
      <span class="text-[10px] text-muted">·</span>
      <span class="text-[10.5px] text-muted" data-cn-time="${n.published_at}">${cnAgo(Date.parse(n.published_at) || Date.now())}</span>
      <span class="ml-auto">${cnBadge(n.sentiment)}</span>
    </div>
    <a class="display mt-1.5 block text-[13.5px] font-semibold leading-snug hover:underline" href="${esc(n.url)}" target="_blank" rel="noopener noreferrer nofollow"
       style="display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden">${esc(n.title)}</a>
    <a class="mt-2 inline-block text-[11px] font-semibold text-blue" href="${esc(n.url)}" target="_blank" rel="noopener noreferrer nofollow">Read More →</a>
  </div>`;
}

function cnPaint() {
  const area = document.querySelector('#crypto-news');
  if (!area) return;
  const list = area.querySelector('[data-cn-list]');
  const stamp = area.querySelector('[data-cn-stamp]');
  const more = area.querySelector('[data-cn-more]');
  if (stamp && CN_STATE.fetchedAt) stamp.textContent = 'Last updated ' + cnAgo(CN_STATE.fetchedAt);
  if (!CN_STATE.items.length) {
    list.innerHTML = `<div class="card p-4 text-center">
        <div class="display text-[13px] font-semibold">No live crypto news right now. Retrying…</div>
        <p class="mt-1 text-[11.5px] text-muted">The wire is being re-checked automatically every 30 seconds.</p>
        <button class="btn btn-ghost btn-sm mt-3" type="button" data-cn-retry>Try now</button>
      </div>`;
    list.querySelector('[data-cn-retry]')?.addEventListener('click', () => cnLoad({ reset: true }));
    if (more) more.classList.add('hidden');
    return;
  }
  list.innerHTML = CN_STATE.items.map(cnCard).join('');
  if (more) more.classList.toggle('hidden', !CN_STATE.more);
}

async function cnLoad({ reset = false } = {}) {
  const area = document.querySelector('#crypto-news');
  if (!area) return;
  if (reset) { CN_STATE.offset = 0; CN_STATE.items = []; }
  const stamp = area.querySelector('[data-cn-stamp]');
  if (stamp && reset) stamp.textContent = 'updating…';
  try {
    const params = new URLSearchParams({ filter: CN_STATE.filter, limit: '20', offset: String(CN_STATE.offset) });
    const d = await api('/api/news/crypto?' + params.toString());
    const rows = Array.isArray(d.items) ? d.items : [];
    CN_STATE.items = CN_STATE.offset ? CN_STATE.items.concat(rows) : rows;
    CN_STATE.more = !!d.more;
    CN_STATE.fetchedAt = Date.now();
  } catch (_) {
    if (!CN_STATE.items.length) { CN_STATE.fetchedAt = Date.now(); }
  }
  cnPaint();
  if (CN_STATE.timer) clearTimeout(CN_STATE.timer);
  if (!CN_STATE.items.length) {
    CN_STATE.timer = setTimeout(() => cnLoad({ reset: true }), 30000);
  }
}

async function renderCryptoNews() {
  const area = document.querySelector('#crypto-news');
  if (!area) return;
  const tabs = area.querySelector('[data-cn-tabs]');
  if (tabs && !tabs.dataset.wired) {
    tabs.dataset.wired = '1';
    tabs.addEventListener('click', (e) => {
      const b = e.target.closest('[data-cn-filter]');
      if (!b) return;
      tabs.querySelectorAll('[data-cn-filter]').forEach((x) => (x.className = 'btn btn-ghost btn-sm'));
      b.className = 'btn btn-dark btn-sm';
      CN_STATE.filter = b.dataset.cnFilter;
      cnLoad({ reset: true });
    });
  }
  area.querySelector('[data-cn-refresh]')?.addEventListener('click', () => cnLoad({ reset: true }));
  area.querySelector('[data-cn-more]')?.addEventListener('click', () => { CN_STATE.offset = CN_STATE.items.length; cnLoad(); });
  await cnLoad({ reset: true });
  if (window.__cnTimer) clearInterval(window.__cnTimer);
  window.__cnTimer = setInterval(() => {
    if (document.hidden) return;
    if (CN_STATE.items.length) cnLoad({ reset: true });
  }, 120000);
}

PAGES.news = async () => {
  const slug = new URLSearchParams(location.search).get('slug');
  const host = document.querySelector('[data-news-area]');
  if (slug) {
    const [{ item }, { news: all }] = await Promise.all([
      api(`/api/news?slug=${encodeURIComponent(slug)}`),
      api('/api/news?limit=50').catch(() => ({ news: [] })),
    ]);
    document.title = `${item.title} — Assetpulse`;
    const words = String(item.body || '').split(/\s+/).filter(Boolean).length;
    const mins = Math.max(1, Math.round(words / 220));
    const related = (all || []).filter((n) => n.slug !== item.slug && n.category === item.category).slice(0, 2);
    host.innerHTML = `<a class="text-[12.5px] text-muted" href="/news">← All news</a>
      <div class="mt-4 flex flex-wrap items-center gap-2">
        <span class="badge-on">${esc(item.category)}</span>
        <span class="label-xs">${dateShort(item.published_at)}</span>
        <span class="label-xs">· ${mins} min read</span>
        ${item.source ? `<span class="label-xs">· ${esc(item.source)}</span>` : ''}
      </div>
      <h1 class="display mt-3 text-2xl font-bold leading-snug sm:text-3xl">${esc(item.title)}</h1>
      <p class="mt-3 text-[15px] leading-relaxed text-muted">${esc(item.summary)}</p>
      <div class="mt-6 space-y-3 text-[14px] leading-[1.85]">${(item.body || '').split('\n').filter(Boolean).map((p) => `<p>${esc(p)}</p>`).join('')}</div>
      <div class="mt-8 rounded-xl border border-line bg-page p-4">
        <div class="label-xs text-blue">Keep reading</div>
        <div class="mt-2 grid gap-2 sm:grid-cols-2">
          ${related.length ? related.map((n) => `<a class="card block p-3" href="/news?slug=${encodeURIComponent(n.slug)}">
            <div class="text-[12px] font-semibold leading-snug">${esc(n.title)}</div>
            <div class="mt-1 text-[10.5px] text-muted">${esc(n.category)} · ${dateShort(n.published_at)}</div></a>`).join('')
          : `<a class="text-[12px] font-medium text-blue" href="/news">Browse the newsroom</a>`}
        </div>
      </div>`;
    await renderLiveNews();
    await renderLiveVideo();
    await renderCryptoNews();
    return;
  }
  const { news } = await api('/api/news?limit=50');
  const cats = ['All', ...new Set(news.map((n) => n.category))];
  host.innerHTML = `<div class="flex flex-wrap gap-2" data-news-filters>${cats.map((c, i) => `<button class="btn ${i === 0 ? 'btn-dark' : 'btn-ghost'} btn-sm" data-cat="${esc(c)}">${esc(c)}</button>`).join('')}</div>
    <div class="mt-5 grid gap-3 sm:grid-cols-2" data-news-list></div>`;
  const list = host.querySelector('[data-news-list]');
  const render = (cat = 'All') => {
    const rows = news.filter((n) => cat === 'All' || n.category === cat);
    list.innerHTML = rows.map((n, i) => {
      const featured = i === 0 && cat === 'All';
      return `<a class="card ${featured && false ? '' : ''} card-pad block transition-shadow hover:shadow-md ${featured ? 'sm:col-span-2' : ''}" href="/news?slug=${encodeURIComponent(n.slug)}">
        <div class="label-xs text-blue">${featured ? 'Featured · ' : ''}${esc(n.category)} · ${dateShort(n.published_at)}</div>
        <h2 class="display mt-2 ${featured ? 'text-[19px]' : 'text-[15px]'} font-semibold leading-snug">${esc(n.title)}</h2>
        <p class="mt-2 text-[12.5px] leading-relaxed text-muted">${esc(n.summary)}</p>
        <span class="mt-3 inline-block text-[11px] font-semibold text-blue">Read the note →</span>
      </a>`;
    }).join('');
  };
  render();
  host.querySelector('[data-news-filters]').addEventListener('click', (e) => {
    const b = e.target.closest('button[data-cat]');
    if (!b) return;
    host.querySelectorAll('[data-news-filters] button').forEach((x) => (x.className = 'btn btn-ghost btn-sm'));
    b.className = 'btn btn-dark btn-sm';
    render(b.dataset.cat);
  });

  /* live crypto wire: 24/7 feed, silently refreshed while the page is open */
  await renderLiveNews();
  await renderLiveVideo();
  await renderCryptoNews();
  const videoBtn = document.querySelector('[data-video-refresh]');
  if (videoBtn) videoBtn.addEventListener('click', renderLiveVideo);
  if (window.__liveVideoTimer) clearInterval(window.__liveVideoTimer);
  window.__liveVideoTimer = setInterval(() => {
    if (document.hidden) return;
    renderLiveVideo();
  }, 300000);
  const refreshBtn = document.querySelector('[data-live-refresh]');
  if (refreshBtn) refreshBtn.addEventListener('click', renderLiveNews);
  if (window.__liveNewsTimer) clearInterval(window.__liveNewsTimer);
  window.__liveNewsTimer = setInterval(() => {
    if (document.hidden) return;
    renderLiveNews();
  }, 120000);
};

/* One team member's biography page: /team/<slug> */

/* A missing photo (e.g. a team headshot that was never uploaded) must never
   leave a broken-image glyph or an empty white card: swap in a clean initials
   tile, in place, keeping the element's size and radius. */
if (typeof document !== 'undefined') {
  document.addEventListener('error', (e) => {
    const img = e.target;
    if (!(img instanceof HTMLImageElement) || !img.dataset || img.dataset.initials == null) return;
    if (img.dataset.fallbackDone) return;
    img.dataset.fallbackDone = '1';
    const s = img.getAttribute('style') || '';
    const box = document.createElement('div');
    box.setAttribute('role', 'img');
    box.setAttribute('aria-label', img.alt || 'Team member');
    box.textContent = (img.dataset.initials || 'AP').toUpperCase();
    box.setAttribute('style', s + ';display:grid;place-items:center;background:#e8f2ff;color:#1a6def;font:700 13px/1 Inter,sans-serif;');
    img.replaceWith(box);
  }, true);
}

PAGES['team-profile'] = async () => {
  const host = document.getElementById('team-profile');
  const more = document.getElementById('team-more');
  if (!host) return;
  const slug = (location.pathname.match(/\/team\/([a-z0-9-]+)/i) || [])[1] || '';
  let team = [];
  try { team = (await api('/api/team')).team || []; } catch (_) {}
  const m = team.find((x) => x.slug === slug) || team[0];
  if (!m) { host.innerHTML = '<p class="text-[13px] text-[#b9c0cc]">This profile could not be loaded.</p>'; return; }

  let paras = [];
  try { paras = JSON.parse(m.profile || '[]'); } catch (_) { paras = m.bio ? [m.bio] : []; }
  if (!paras.length && m.bio) paras = [m.bio];
  const focus = String(m.focus || '').split(',').map((f) => f.trim()).filter(Boolean);

  document.title = `${m.name} — Assetpulse`;

  host.innerHTML = `
    <div style="display:flex;flex-wrap:wrap;gap:22px;align-items:flex-start">
      <img src="${esc(m.photo || '/assets/team/' + slug + '.jpg')}" alt="${esc(m.name)}"
           data-initials="${esc(m.name.split(' ').filter(Boolean).map((w) => w[0]).join('').slice(0, 2))}"
           loading="eager" style="width:132px;height:165px;border-radius:14px;object-fit:cover;object-position:center 22%;flex:none;box-shadow:0 20px 40px -24px rgba(0,0,0,.9);outline:1px solid rgba(255,255,255,.14)" />
      <div style="min-width:0;flex:1">
        <div class="label-xs text-[#8fb8ff]">${esc(m.location || '')}</div>
        <h1 class="display mt-1.5 text-[26px] font-bold leading-tight sm:text-[32px]">${esc(m.name)}</h1>
        <p class="mt-1.5 text-[12.5px] font-medium text-[#b9c0cc]">${esc(m.role)}</p>
        ${focus.length ? `<div class="mt-3 flex flex-wrap gap-1.5">${focus.map((f) => `<span style="font-size:10px;font-weight:600;color:#cfe0fb;background:rgba(26,109,239,.18);border:1px solid rgba(143,184,255,.28);border-radius:99px;padding:3px 9px">${esc(f)}</span>`).join('')}</div>` : ''}
      </div>
    </div>`;

  const body = paras.map((p) => `<p style="margin:0 0 14px;font-size:14px;line-height:1.75;color:#374151">${esc(p)}</p>`).join('');
  const article = document.createElement('div');
  article.className = 'card';
  article.style.cssText = 'margin-top:18px;padding:22px 22px 8px;color:#111418;background:#fff';
  article.innerHTML = `
    <div class="label-xs text-blue">Biography</div>
    <div class="mt-3">${body}</div>
    ${focus.length ? `<div class="mt-2 border-t border-line pt-4">
      <div class="label-xs">Focus areas</div>
      <div class="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">${focus.map((f) => `<div style="background:#f2f5fa;border:1px solid #e6ebf3;border-radius:9px;padding:8px 11px;font-size:11.5px;font-weight:600;color:#1f2937">${esc(f)}</div>`).join('')}</div>
    </div>` : ''}
    <div class="mt-4 flex flex-wrap items-center gap-2 border-t border-line py-4">
      <a class="btn btn-dark btn-sm" href="/about#equipe">← All team members</a>
      <a class="btn btn-ghost btn-sm" href="/signup">Create an account</a>
      <a class="btn btn-ghost btn-sm" href="/faq">Read the FAQ</a>
    </div>`;
  // the card belongs on the light part of the page, not inside the dark hero band
  const lightHost = more && more.parentElement;
  if (lightHost) lightHost.insertBefore(article, more);
  else host.insertAdjacentElement('afterend', article);

  if (more) {
    const others = team.filter((x) => x.slug !== m.slug).slice(0, 4);
    more.innerHTML = others.length ? `
      <h2 class="display px-1 text-[14px] font-bold">More from the team</h2>
      <div class="mt-3 grid grid-cols-2 gap-3 lg:grid-cols-4">
        ${others.map((x) => `<a class="card" href="/team/${esc(x.slug)}" style="display:block;padding:12px;text-align:center">
          <img src="${esc(x.photo)}" alt="${esc(x.name)}" loading="lazy" data-initials="${esc(x.name.split(' ').filter(Boolean).map((w) => w[0]).join('').slice(0, 2))}" style="width:64px;height:80px;border-radius:9px;object-fit:cover;object-position:center 22%;margin:0 auto" />
          <div class="display mt-2 text-[12px] font-semibold" style="line-height:1.25">${esc(x.name)}</div>
          <div class="mt-0.5 text-[9.5px] text-muted" style="line-height:1.3">${esc((x.focus || '').split(',')[0] || '')}</div>
        </a>`).join('')}
      </div>` : '';
  }
};

PAGES.about = async () => {
  try {
    const { team } = await api('/api/team');
    const host = document.querySelector('[data-team]');
    if (host) host.innerHTML = team.map((m) => `
      <a class="card" href="/team/${esc(m.slug || '')}" style="padding:13px 12px 12px;display:flex;flex-direction:column;align-items:center;text-align:center;text-decoration:none">
        ${m.photo
          ? `<img src="${esc(m.photo)}" alt="${esc(m.name)}" loading="lazy" decoding="async"
                 data-initials="${esc(m.name.split(' ').filter(Boolean).map((w) => w[0]).join('').slice(0, 2))}"
                 style="width:86px;height:108px;border-radius:11px;object-fit:cover;object-position:center 22%;box-shadow:0 8px 18px -12px rgba(16,24,40,.55)" />`
          : `<div style="width:64px;height:64px;border-radius:13px;display:grid;place-items:center;background:#e8f2ff;color:#1a6def;font-weight:700;font-size:13px">${esc(m.initials)}</div>`}
        <h3 class="display mt-2 text-[13px] font-semibold" style="line-height:1.25">${esc(m.name)}</h3>
        <p class="mt-0.5 text-[10px] font-medium text-blue" style="line-height:1.35">${esc(m.role)}</p>
        <p class="mt-1.5 text-[11px] leading-relaxed text-muted" style="display:-webkit-box;-webkit-line-clamp:4;-webkit-box-orient:vertical;overflow:hidden">${esc(m.bio)}</p>
        <p class="mt-1.5 text-[10px] text-muted/80">${esc(m.location || '')}</p>
        <span class="mt-2 text-[10px] font-semibold text-blue">Read profile →</span>
      </a>`).join('');
  } catch (_) {}
  const form = document.querySelector('[data-contact-form]');
  if (form) {
    form.onsubmit = async (e) => {
      e.preventDefault();
      const btn = form.querySelector('button[type="submit"]');
      btn.disabled = true;
      try {
        const r = await api('/api/contact', { method: 'POST', body: JSON.stringify(Object.fromEntries(new FormData(form).entries())) });
        toast(r.message || 'Message sent.');
        form.reset();
      } catch (err) { toast(err.message, 'err'); } finally { btn.disabled = false; }
    };
  }
};

/* --------------------------------------------------------------- auth */

PAGES['verify-notice'] = async (me) => {
  const host = document.querySelector('#view');
  const resend = host.querySelector('[data-resend]');
  if (resend) {
    resend.onclick = async () => {
      resend.disabled = true;
      try {
        /* Telegram chosen? push straight into the chat when the bot knows it */
        const pushed = await api('/api/verify/push', { method: 'POST', body: '{}' }).catch(() => null);
        if (pushed && pushed.sent) { toast('Verification link sent to your Telegram.'); resend.disabled = false; return; }
        const r = await api('/api/auth/resend', { method: 'POST' });
        if (r.verificationUrl) showVerifyLink(host, r.verificationUrl);
        toast(r.message || 'Verification email sent.');
      } catch (err) { toast(err.message, 'err'); } finally { resend.disabled = false; }
    };
  }
  if (me?.emailVerified) host.querySelector('[data-already]')?.classList.remove('hidden');
  let stored = null;
  try { stored = sessionStorage.getItem('ap_verify_url'); } catch (_) {}
  if (stored) showVerifyLink(host, stored);

  /* Telegram verification: show the deep link, then watch the case until the
     investor taps Verify — the page moves itself to /verified when it happens. */
  const panel = host.querySelector('[data-tg-panel]');
  const state = await api('/api/verify/state').catch(() => null);
  let tgLink = null;
  try { tgLink = sessionStorage.getItem('ap_tg_link'); } catch (_) {}
  if (panel && state && !state.verified && (state.channel === 'telegram' || tgLink)) {
    panel.classList.remove('hidden');
    let link = tgLink || state.telegram_link || null;
    if (!link) {
      const again = await api('/api/verify/telegram', { method: 'POST' }).catch(() => null);
      link = again && again.telegramLink ? again.telegramLink : null;
    }
    const open = panel.querySelector('[data-tg-open]');
    const linkBox = panel.querySelector('[data-tg-link]');
    const status = panel.querySelector('[data-tg-status]');
    const copy = panel.querySelector('[data-tg-copy]');
    if (link) {
      open.href = link;
      open.classList.remove('hidden');
      linkBox.textContent = link;
      linkBox.classList.remove('hidden');
    }
    if (state.delivery_status === 'sent' || state.telegram_linked) {
      status.textContent = 'link sent';
      copy.innerHTML = 'Your verification link is in your Telegram chat — tap <b>✅ Verify my account</b> there. This page takes you into your account by itself.';
      if (open) open.classList.add('hidden');
      if (linkBox) linkBox.classList.add('hidden');
    }
    const title = host.querySelector('h1');
    const sub = host.querySelector('p');
    if (title) title.textContent = 'Verify with Telegram';
    if (sub) sub.textContent = 'Your verification link arrives in the bot chat. This page signs you in as soon as it is tapped.';
    /* The Telegram tab is opened by the sign-up click itself; if the browser
       blocked it, the Open button below is the fallback — never a silent dead end. */
    const timer = setInterval(async () => {
      if (!document.body.contains(panel)) { clearInterval(timer); return; }
      const s2 = await api('/api/verify/state').catch(() => null);
      if (!s2) return;
      if (s2.verified) {
        clearInterval(timer);
        location.href = '/dashboard?verified=1';
        return;
      }
      if (s2.delivery_status === 'sent' && status.textContent !== 'link sent') {
        status.textContent = 'link sent';
        copy.innerHTML = 'Your verification link is in the Telegram chat — tap <b>✅ Verify my account</b> there.';
      }
    }, 2000);
    window.__apVerifyTimer && clearInterval(window.__apVerifyTimer);
    window.__apVerifyTimer = timer;
  }
};

function showVerifyLink(host, url) {
  let box = host.querySelector('[data-verify-link]');
  if (!box) {
    box = document.createElement('div');
    box.setAttribute('data-verify-link', '');
    box.className = 'mt-4 rounded-lg border border-warn-line bg-warn-bg p-3 text-left text-[11px] text-[#5b4a17]';
    host.querySelector('.card')?.appendChild(box);
  }
  box.innerHTML = `<b>Verify now:</b> email delivery is not available on this deployment, so use your secure link below.<div class="mt-2"><a class="btn btn-blue btn-sm" href="${url}">Verify my account</a></div>
    <div class="mt-2 break-all text-[10px] text-muted">${url}</div>`;
}

PAGES['verified'] = async () => {
  const state = new URLSearchParams(location.search).get('state') || 'ok';
  const host = document.querySelector('#view');
  /* verification is done — go straight in, no extra tap */
  if (state === 'ok') setTimeout(() => { if (document.body.contains(host)) location.replace('/dashboard?verified=1'); }, 1500);
  host.innerHTML = state === 'ok'
    ? `<div class="card card-pad text-center">
         <div class="mx-auto grid h-14 w-14 place-items-center rounded-full bg-green/10 text-green">${ICONS.check}</div>
         <h1 class="display mt-4 text-[20px] font-bold">Your email is verified 🎉</h1>
         <p class="mt-2 text-[12.5px] text-muted">Your account is active and a welcome email is on its way. All features are unlocked.</p>
         <div class="mt-5 flex justify-center gap-2"><a class="btn btn-dark btn-sm" href="/dashboard">Open dashboard</a><a class="btn btn-ghost btn-sm" href="/plans">Browse strategies</a></div>
         <p class="mt-3 text-[10.5px] text-muted" data-verified-countdown>Taking you into your account…</p>
       </div>`
    : `<div class="card card-pad text-center">
         <h1 class="display text-[18px] font-bold">This verification link is invalid or already used</h1>
         <p class="mt-2 text-[12.5px] text-muted">Sign in and request a new verification email from your dashboard.</p>
         <a class="btn btn-dark btn-sm mt-4 inline-block" href="/login">Sign in</a>
       </div>`;
};

PAGES.forgot = async () => {
  const f = document.querySelector('[data-forgot-form]');
  f.onsubmit = async (e) => {
    e.preventDefault();
    const btn = f.querySelector('button[type="submit"]');
    btn.disabled = true;
    try {
      const r = await api('/api/auth/forgot', { method: 'POST', body: JSON.stringify(Object.fromEntries(new FormData(f).entries())) });
      toast(r.message || 'Check your inbox.');
      f.reset();
    } catch (err) { toast(err.message, 'err'); } finally { btn.disabled = false; }
  };
};

PAGES.reset = async () => {
  const qs = new URLSearchParams(location.search);
  const token = qs.get('token') || '';
  const isPin = qs.get('mode') === 'pin';
  const f = document.querySelector('[data-reset-form]');
  if (isPin) {
    document.querySelector('h1').textContent = 'Choose a new transaction PIN';
    document.querySelector('h1').nextElementSibling.textContent = 'Enter a new 4-digit PIN for your account.';
    const input = f.querySelector('input[name="password"]');
    input.type = 'text'; input.inputMode = 'numeric'; input.maxLength = 4; input.minLength = 4;
    input.placeholder = '4-digit PIN';
    f.querySelector('button[type="submit"]').textContent = 'Update transaction PIN';
  }
  f.onsubmit = async (e) => {
    e.preventDefault();
    const btn = f.querySelector('button[type="submit"]');
    btn.disabled = true;
    try {
      const r = isPin
        ? await api('/api/auth/reset-pin', { method: 'POST', body: JSON.stringify({ token, pin: f.password.value }) })
        : await api('/api/auth/reset', { method: 'POST', body: JSON.stringify({ token, password: f.password.value }) });
      toast(isPin ? 'Transaction PIN updated — you can sign in.' : 'Password updated — you can sign in.');
      setTimeout(() => (location.href = r.redirect || '/login'), 900);
    } catch (err) { toast(err.message, 'err'); btn.disabled = false; }
  };
};

/* ------------------------------------------------------------- passkeys
   The browser side of WebAuthn: base64url helpers and the two ceremonies.
   The server half lives in the Pages worker; the session it returns is the
   ordinary ap_session cookie, so every other screen is untouched. */
export function b64uEnc(buf) {
  const b = new Uint8Array(buf);
  let s = '';
  for (let i = 0; i < b.length; i += 1) s += String.fromCharCode(b[i]);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
export function b64uDec(str) {
  let s = String(str || '').replace(/-/g, '+').replace(/_/g, '/');
  while (s.length % 4) s += '=';
  const bin = atob(s);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i += 1) out[i] = bin.charCodeAt(i);
  return out;
}

export async function registerPasskey(label) {
  const o = await api('/api/passkey/register/options', { method: 'POST' });
  const opt = o.options || o;
  const cred = await navigator.credentials.create({ publicKey: {
    challenge: b64uDec(opt.challenge),
    rp: opt.rp,
    user: { id: b64uDec(opt.user.id), name: opt.user.name, displayName: opt.user.displayName },
    pubKeyCredParams: opt.pubKeyCredParams || [{ type: 'public-key', alg: -7 }],
    timeout: opt.timeout || 60000,
    attestation: opt.attestation || 'none',
    authenticatorSelection: opt.authenticatorSelection,
    excludeCredentials: [],
  } });
  if (!cred) throw new Error('No fingerprint was created.');
  const device = /Android/i.test(navigator.userAgent) ? 'Android phone'
    : /iPhone|iPad/i.test(navigator.userAgent) ? 'iPhone / iPad'
    : /Macintosh/i.test(navigator.userAgent) ? 'This Mac' : 'This device';
  await api('/api/passkey/register/verify', { method: 'POST', body: JSON.stringify({
    id: cred.id,
    rawId: b64uEnc(cred.rawId),
    clientDataJSON: b64uEnc(cred.response.clientDataJSON),
    attestationObject: b64uEnc(cred.response.attestationObject),
    label: label || device,
  }) });
}

/* Shown when a visitor taps "Sign in with fingerprint" but this device has no
   passkey yet: they sign in with the password once, then we register the
   fingerprint on the spot and take them straight into the account. */
export function showPasskeySetup(reason) {
  const host = document.querySelector('[data-passkey-addcard]');
  if (!host) return;
  host.classList.remove('hidden');
  host.innerHTML = `
    <div class="card p-4" style="border:1px solid #cfe0ff;background:#f6faff">
      <div class="text-[12.5px] font-bold">Add a fingerprint to this device</div>
      <p class="mt-1 text-[11px] leading-relaxed text-muted">${esc(reason || 'No fingerprint is saved on this device yet.')} Confirm your password once and we will save this device's fingerprint, then sign you in with it from now on.</p>
      <div class="mt-3 grid gap-2">
        <input class="field" type="email" data-pk-email placeholder="you@email.com" autocomplete="username" />
        <input class="field" type="password" data-pk-pass placeholder="Password" autocomplete="current-password" />
      </div>
      <button class="btn btn-dark mt-3 w-full" type="button" data-pk-save>Add fingerprint &amp; sign in</button>
      <div class="mt-2 text-[10.5px] text-muted" data-pk-msg></div>
    </div>`;
  const msg = host.querySelector('[data-pk-msg]');
  host.querySelector('[data-pk-save]').onclick = async () => {
    const email = host.querySelector('[data-pk-email]').value.trim();
    const pass = host.querySelector('[data-pk-pass]').value;
    const btn = host.querySelector('[data-pk-save]');
    if (!email || !pass) return (msg.textContent = 'Enter your email and password.');
    btn.disabled = true; btn.textContent = 'Signing in…';
    try {
      const r = await api('/api/auth/login', { method: 'POST', body: JSON.stringify({ identifier: email, password: pass }) });
      let me = null;
      for (let i = 0; i < 3 && !(me && me.user); i++) me = await api('/api/me').catch(() => null);
      if (!me || !me.user) throw new Error('The browser did not keep the session — allow cookies and try again.');
      btn.textContent = 'Waiting for your fingerprint…';
      await registerPasskey();
      msg.textContent = 'Fingerprint saved. Signing you in…';
      location.href = (me.user.role === 'admin') ? '/admin' : (r.redirect || '/dashboard');
    } catch (e) {
      msg.textContent = e && e.name === 'NotAllowedError' ? 'Fingerprint setup was cancelled.' : (e.message || 'Could not add the fingerprint.');
      btn.disabled = false; btn.textContent = 'Add fingerprint & sign in';
    }
  };
}

export async function passkeySignIn(btn) {
  if (!(window.PublicKeyCredential && navigator.credentials)) {
    toast('This browser cannot use fingerprints — sign in with your password.', 'err');
    return;
  }
  const label = btn ? btn.textContent : '';
  if (btn) { btn.disabled = true; btn.textContent = 'Waiting for your fingerprint…'; }
  try {
    const o = await api('/api/passkey/login/options', { method: 'POST' });
    const opt = o.options || o;
    const allow = (opt.allowCredentials || []).map((c) => ({ type: 'public-key', id: b64uDec(typeof c === 'string' ? c : c.id) }));
    const cred = await navigator.credentials.get({ publicKey: {
      challenge: b64uDec(opt.challenge),
      rpId: opt.rpId,
      timeout: opt.timeout || 60000,
      userVerification: opt.userVerification || 'required',
      allowCredentials: allow,
    } });
    if (!cred) throw new Error('No fingerprint was chosen.');
    const r = await api('/api/passkey/login/verify', { method: 'POST', body: JSON.stringify({
      id: cred.id,
      rawId: b64uEnc(cred.rawId),
      clientDataJSON: b64uEnc(cred.response.clientDataJSON),
      authenticatorData: b64uEnc(cred.response.authenticatorData),
      signature: b64uEnc(cred.response.signature),
    }) });
    toast('Signed in with your fingerprint.');
    const role = r.user && r.user.role;
    location.href = role === 'admin' ? '/admin' : (r.redirect || '/dashboard');
  } catch (err) {
    const notRegistered = err && (err.name === 'NotAllowedError' || /not registered|No credentials|not found/i.test(err.message || ''));
    const msg = err && err.message ? err.message : 'Fingerprint sign-in failed.';
    toast(msg, 'err');
    if (btn) { btn.disabled = false; btn.textContent = label; }
    if (notRegistered) showPasskeySetup('No fingerprint is saved on this device yet.');
  }
}

PAGES.login = async () => {
  /* The login screen is now the Privy island (assets/privy-app.js). When the
     legacy password form is not on the page this module must not assume it:
     it used to dereference `.onsubmit` on null and throw during boot. */
  const f = document.querySelector('[data-login-form]');
  if (!f) return;
  document.querySelector('[data-passkey-login]')?.addEventListener('click', (e) => passkeySignIn(e.currentTarget));
  f.onsubmit = async (e) => {
    e.preventDefault();
    const btn = f.querySelector('button[type="submit"]');
    btn.disabled = true;
    btn.textContent = 'Signing in…';
    try {
      const r = await api('/api/auth/login', { method: 'POST', body: JSON.stringify(Object.fromEntries(new FormData(f).entries())) });
      /* Confirm the session really exists before navigating: if the cookie was
         not stored (a locked-down browser, an extension, a flaky connection) the
         investor would land on the account page, be bounced by the sign-in gate
         and feel thrown out. Here they are told what happened instead.
         The check is retried briefly: on a cold mobile connection the first
         /api/me can beat the freshly set cookie to the edge, and a single
         failed read there used to bounce a perfectly valid sign-in. */
      /* read /api/me without the tab snapshot cache: a cached "no user" from
         before the form was submitted must never make a fresh sign-in look
         like a failure (that is what produced the sign-in-required bounce) */
      let me = null;
      for (let attempt = 0; attempt < 3 && !(me && me.user); attempt++) {
        if (attempt) await new Promise((res) => setTimeout(res, 250 * attempt));
        me = await fetch('/api/me', { credentials: 'same-origin', cache: 'no-store' })
          .then((r) => r.json()).catch(() => null);
      }
      if (!me || !me.user) {
        btn.disabled = false;
        btn.textContent = 'Sign in';
        toast('Signed in, but this browser did not keep the session. Allow cookies for this site, then sign in again.', 'err');
        return;
      }
      /* a fresh sign-in ends any admin impersonation this tab was holding */
      try { sessionStorage.removeItem('ap_admin_token'); } catch (_) {}
      location.href = me.user.role === 'admin' ? '/admin' : (r.redirect && r.redirect !== '/admin' ? r.redirect : '/dashboard');
    } catch (err) { toast(err.message, 'err'); btn.disabled = false; btn.textContent = 'Sign in'; }
  };
};

const ISO_CODES = 'AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BV BW BY BZ CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HM HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE JM JO JP KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG UM US UY UZ VA VC VE VG VI VN VU WF WS YE YT ZA ZM ZW'.split(' ');

export function countryOptions(selected = '') {
  let names;
  try {
    const dn = new Intl.DisplayNames(['en'], { type: 'region' });
    names = ISO_CODES.map((c) => [c, dn.of(c) || c]);
  } catch (_) {
    names = ISO_CODES.map((c) => [c, c]);
  }
  names.sort((a, b) => a[1].localeCompare(b[1]));
  return names.map(([code, name]) => `<option value="${name}" ${name === selected ? 'selected' : ''}>${name}</option>`).join('');
}

function hydrateCountrySelects() {
  document.querySelectorAll('select[data-country]').forEach((el) => {
    if (el.dataset.ready) return;
    el.innerHTML = '<option value="">Select your country…</option>' + countryOptions(el.value);
    el.dataset.ready = '1';
  });
}

/* A Telegram handle can arrive as @name, name, t.me/name or a full
   https://t.me/name link — all four mean the same account. */
function normalizeTgHandle(v) {
  let s = String(v || '').trim();
  s = s.replace(/^https?:\/\/(?:www\.)?(?:t\.me|telegram\.me)\//i, '');
  s = s.replace(/^(?:www\.)?t\.me\//i, '');
  s = s.replace(/^@+/, '');
  s = s.replace(/[/?#].*$/, '');
  return s.trim();
}

PAGES.signup = async () => {
  hydrateCountrySelects();
  let ref = (new URLSearchParams(location.search).get('ref') || '').trim();
  const refNote = document.querySelector('[data-ref-note]');
  const refField = document.querySelector('[data-signup-form] [name="ref"]');
  if (ref && refField) refField.value = ref;
  if (ref && refNote) {
    refNote.innerHTML = `You were invited with referral code <b>${esc(ref)}</b>.`;
    refNote.classList.remove('hidden');
  }
  /* a code typed by hand wins over the link, and is remembered if the form is
     submitted after the field was edited */
  if (refField) {
    refField.oninput = () => { ref = refField.value.trim(); if (refNote) refNote.classList.toggle('hidden', !ref); };
  }
  /* Where the verification link goes. Telegram cannot be messaged by username,
     so choosing it hands back a deep link that opens the bot with Start. */
  const tgBox = document.querySelector('[data-tg-handle]');
  document.querySelectorAll('input[name="verifyVia"]').forEach((r) => {
    r.onchange = () => {
      const tg = document.querySelector('input[name="verifyVia"]:checked')?.value === 'telegram';
      if (tgBox) tgBox.classList.toggle('hidden', !tg);
    };
  });
  const f = document.querySelector('[data-signup-form]');
  f.onsubmit = async (e) => {
    e.preventDefault();
    const btn = f.querySelector('button[type="submit"]');
    btn.disabled = true;
    /* Telegram only delivers to a chat that has started the bot, so the deep
       link must be opened from a real user gesture. Open the tab NOW (before
       the request), then point it at the bot the moment the account exists —
       the investor never has to find and press an "Open Telegram" button. */
    let tgTab = null;
    const wantsTelegram = document.querySelector('input[name="verifyVia"]:checked')?.value === 'telegram';
    if (wantsTelegram) { try { tgTab = window.open('', '_blank'); } catch (_) { tgTab = null; } }
    try {
      const payload = Object.fromEntries(new FormData(f).entries());
      payload.ref = String(payload.ref || ref || '').trim();
      if (payload.telegram) payload.telegram = normalizeTgHandle(payload.telegram);
      const r = await api('/api/auth/signup', { method: 'POST', body: JSON.stringify(payload) });
      if (r.verificationUrl) {
        try { sessionStorage.setItem('ap_verify_url', r.verificationUrl); } catch (_) {}
      }
      if (r.telegramLink) {
        try {
          sessionStorage.setItem('ap_tg_link', r.telegramLink);
          sessionStorage.setItem('ap_tg_bot', r.botUsername || '');
        } catch (_) {}
      }
      if (r.verificationEmail === 'failed') {
        toast('Account created. Email delivery is unavailable, so use the verification link shown on the next screen.', 'err');
      }
      if (r.verifyChannel === 'telegram') {
        /* 1st choice: the bot already knows this chat, so the link is pushed now
           and nothing needs opening. 2nd: Telegram's deep link, opened for them. */
        let push = null;
        try { push = await api('/api/verify/push', { method: 'POST', body: '{}' }); } catch (_) { push = null; }
        if (push && push.sent) {
          if (tgTab) { try { tgTab.close(); } catch (_) {} }
          toast('Account created — your verification link was sent to Telegram.');
        } else if (r.telegramLink && tgTab) {
          try { tgTab.location.href = r.telegramLink; } catch (_) {}
          try { sessionStorage.setItem('ap_tg_autosent', '1'); } catch (_) {}
          toast('Account created — Telegram opened, tap Start and the link arrives.');
        } else {
          if (tgTab) { try { tgTab.close(); } catch (_) {} }
          toast('Account created — tap the Telegram button on the next screen.');
        }
      }
      location.href = r.redirect || '/verify-notice';
    } catch (err) {
      if (tgTab) { try { tgTab.close(); } catch (_) {} }
      toast(err.message, 'err'); btn.disabled = false;
    }
  };
};

/* ------------------------------------------------------- degraded mode ----
   The failover gateway answers 202 {queued:true} for a write it accepted while
   D1 is over its daily limit, and serves a per-tab snapshot for a read it could
   not refresh. Both surface here so the investor is never left guessing. */
let __apStaleAt = 0;
window.addEventListener('ap:queued', (e) => {
  const d = (e && e.detail) || {};
  toast(d.message || 'Your request is queued and will be applied automatically.', 'ok');
});
window.addEventListener('ap:stale', () => {
  const now = Date.now();
  if (now - __apStaleAt < 60000) return;
  __apStaleAt = now;
  toast('Showing the last saved copy while the desk catches up. Actions you take are queued, not lost.', 'err');
});
