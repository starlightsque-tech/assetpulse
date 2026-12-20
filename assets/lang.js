/* AssetPulse shared UI language resolver.
   Priority:
     1. localStorage 'ap_lang' (set by the AssetPulse language selector)
     2. device / browser language (navigator.languages / navigator.language)
     3. English
   Page language is NEVER derived from account country, currency or IP. */
export const SUPPORTED_LANGS = ['en', 'pt-BR', 'es', 'fr', 'de', 'ar', 'zh'];

function hasLang(list, code) {
  return !list || list.indexOf(code) !== -1;
}

/* Normalize a language tag to one of the supported codes for the caller.
   `supported` is an optional array, e.g. ['en', 'pt'] for pages that only
   ship English and Portuguese translations. */
export function normalizeLang(raw, supported) {
  const v = String(raw || '').trim().toLowerCase();
  if (!v) return '';
  const pick = (pt) => {
    if (pt) {
      if (hasLang(supported, 'pt')) return 'pt';
      if (hasLang(supported, 'pt-BR')) return 'pt-BR';
      return '';
    }
    if (v.startsWith('en')) return hasLang(supported, 'en') ? 'en' : '';
    if (v.startsWith('es')) return hasLang(supported, 'es') ? 'es' : '';
    if (v.startsWith('fr')) return hasLang(supported, 'fr') ? 'fr' : '';
    if (v.startsWith('de')) return hasLang(supported, 'de') ? 'de' : '';
    if (v.startsWith('ar')) return hasLang(supported, 'ar') ? 'ar' : '';
    if (v.startsWith('zh')) return hasLang(supported, 'zh') ? 'zh' : '';
    return '';
  };
  return pick(v === 'pt' || v.startsWith('pt-') || v.startsWith('pt_'));
}

export function deviceLang(supported) {
  const list = [];
  try {
    if (typeof navigator !== 'undefined') {
      if (Array.isArray(navigator.languages)) list.push(...navigator.languages);
      if (navigator.language) list.push(navigator.language);
    }
  } catch (_) {}
  for (const raw of list) {
    const code = normalizeLang(raw, supported);
    if (code) return code;
  }
  return 'en';
}

export function resolveLang(supported) {
  let saved = '';
  try { saved = String(localStorage.getItem('ap_lang') || '').trim(); } catch (_) {}
  if (saved) {
    const code = normalizeLang(saved, supported);
    if (code) return code;
    return 'en';
  }
  return deviceLang(supported);
}
