/* AssetPulse — full currency directory for the deposit screen.
   Single-select searchable dropdown with a checkbox-style check on the active row.
   The default is derived from the country registered on the user's AssetPulse account. */

/* [code, name, symbol, primary ISO2, extra ISO2 countries] */
const RAW = [
  ['AED', 'UAE Dirham', 'د.إ', 'AE'],
  ['AFN', 'Afghan Afghani', '؋', 'AF'],
  ['ALL', 'Albanian Lek', 'L', 'AL'],
  ['AMD', 'Armenian Dram', '֏', 'AM'],
  ['ANG', 'Netherlands Antillean Guilder', 'ƒ', 'CW', 'SX'],
  ['AOA', 'Angolan Kwanza', 'Kz', 'AO'],
  ['ARS', 'Argentine Peso', '$', 'AR'],
  ['AUD', 'Australian Dollar', '$', 'AU', 'CX,CC,HM,KI,NF,TV'],
  ['AWG', 'Aruban Florin', 'ƒ', 'AW'],
  ['AZN', 'Azerbaijani Manat', '₼', 'AZ'],
  ['BAM', 'Bosnia-Herzegovina Convertible Mark', 'KM', 'BA'],
  ['BBD', 'Barbadian Dollar', '$', 'BB'],
  ['BDT', 'Bangladeshi Taka', '৳', 'BD'],
  ['BGN', 'Bulgarian Lev', 'лв', 'BG'],
  ['BHD', 'Bahraini Dinar', '.د.ب', 'BH'],
  ['BIF', 'Burundian Franc', 'FBu', 'BI'],
  ['BMD', 'Bermudan Dollar', '$', 'BM'],
  ['BND', 'Brunei Dollar', '$', 'BN'],
  ['BOB', 'Bolivian Boliviano', 'Bs.', 'BO'],
  ['BRL', 'Brazilian Real', 'R$', 'BR'],
  ['BSD', 'Bahamian Dollar', '$', 'BS'],
  ['BTN', 'Bhutanese Ngultrum', 'Nu.', 'BT'],
  ['BWP', 'Botswanan Pula', 'P', 'BW'],
  ['BYN', 'Belarusian Ruble', 'Br', 'BY'],
  ['BZD', 'Belize Dollar', '$', 'BZ'],
  ['CAD', 'Canadian Dollar', '$', 'CA'],
  ['CDF', 'Congolese Franc', 'FC', 'CD'],
  ['CHF', 'Swiss Franc', 'Fr', 'CH', 'LI'],
  ['CLP', 'Chilean Peso', '$', 'CL'],
  ['CNY', 'Chinese Yuan', '¥', 'CN'],
  ['COP', 'Colombian Peso', '$', 'CO'],
  ['CRC', 'Costa Rican Colón', '₡', 'CR'],
  ['CUP', 'Cuban Peso', '$', 'CU'],
  ['CVE', 'Cape Verdean Escudo', '$', 'CV'],
  ['CZK', 'Czech Koruna', 'Kč', 'CZ'],
  ['DJF', 'Djiboutian Franc', 'Fdj', 'DJ'],
  ['DKK', 'Danish Krone', 'kr', 'DK', 'FO,GL'],
  ['DOP', 'Dominican Peso', '$', 'DO'],
  ['DZD', 'Algerian Dinar', 'د.ج', 'DZ'],
  ['EGP', 'Egyptian Pound', '£', 'EG'],
  ['ERN', 'Eritrean Nakfa', 'Nfk', 'ER'],
  ['ETB', 'Ethiopian Birr', 'Br', 'ET'],
  ['EUR', 'Euro', '€', 'EU', 'AD,AT,BE,CY,EE,FI,FR,DE,GR,IE,IT,LV,LT,LU,MT,NL,PT,SK,SI,ES,HR,MC,SM,VA,XK,ME'],
  ['FJD', 'Fijian Dollar', '$', 'FJ'],
  ['FKP', 'Falkland Islands Pound', '£', 'FK'],
  ['GBP', 'British Pound', '£', 'GB', 'GG,IM,JE,GS,IO'],
  ['GEL', 'Georgian Lari', '₾', 'GE'],
  ['GHS', 'Ghanaian Cedi', '₵', 'GH'],
  ['GIP', 'Gibraltar Pound', '£', 'GI'],
  ['GMD', 'Gambian Dalasi', 'D', 'GM'],
  ['GNF', 'Guinean Franc', 'FG', 'GN'],
  ['GTQ', 'Guatemalan Quetzal', 'Q', 'GT'],
  ['GYD', 'Guyanaese Dollar', '$', 'GY'],
  ['HKD', 'Hong Kong Dollar', '$', 'HK'],
  ['HNL', 'Honduran Lempira', 'L', 'HN'],
  ['HTG', 'Haitian Gourde', 'G', 'HT'],
  ['HUF', 'Hungarian Forint', 'Ft', 'HU'],
  ['IDR', 'Indonesian Rupiah', 'Rp', 'ID'],
  ['ILS', 'Israeli New Shekel', '₪', 'IL', 'PS'],
  ['INR', 'Indian Rupee', '₹', 'IN', 'BT'],
  ['IQD', 'Iraqi Dinar', 'ع.د', 'IQ'],
  ['IRR', 'Iranian Rial', '﷼', 'IR'],
  ['ISK', 'Icelandic Króna', 'kr', 'IS'],
  ['JMD', 'Jamaican Dollar', '$', 'JM'],
  ['JOD', 'Jordanian Dinar', 'د.ا', 'JO'],
  ['JPY', 'Japanese Yen', '¥', 'JP'],
  ['KES', 'Kenyan Shilling', 'KSh', 'KE'],
  ['KGS', 'Kyrgystani Som', 'с', 'KG'],
  ['KHR', 'Cambodian Riel', '៛', 'KH'],
  ['KMF', 'Comorian Franc', 'CF', 'KM'],
  ['KPW', 'North Korean Won', '₩', 'KP'],
  ['KRW', 'South Korean Won', '₩', 'KR'],
  ['KWD', 'Kuwaiti Dinar', 'د.ك', 'KW'],
  ['KYD', 'Cayman Islands Dollar', '$', 'KY'],
  ['KZT', 'Kazakhstani Tenge', '₸', 'KZ'],
  ['LAK', 'Laotian Kip', '₭', 'LA'],
  ['LBP', 'Lebanese Pound', 'ل.ل', 'LB'],
  ['LKR', 'Sri Lankan Rupee', 'Rs', 'LK'],
  ['LRD', 'Liberian Dollar', '$', 'LR'],
  ['LSL', 'Lesotho Loti', 'L', 'LS'],
  ['LYD', 'Libyan Dinar', 'ل.د', 'LY'],
  ['MAD', 'Moroccan Dirham', 'د.م.', 'MA', 'EH'],
  ['MDL', 'Moldovan Leu', 'L', 'MD'],
  ['MGA', 'Malagasy Ariary', 'Ar', 'MG'],
  ['MKD', 'Macedonian Denar', 'ден', 'MK'],
  ['MMK', 'Myanmar Kyat', 'K', 'MM'],
  ['MNT', 'Mongolian Tugrik', '₮', 'MN'],
  ['MOP', 'Macanese Pataca', 'MOP$', 'MO'],
  ['MRU', 'Mauritanian Ouguiya', 'UM', 'MR'],
  ['MUR', 'Mauritian Rupee', '₨', 'MU'],
  ['MVR', 'Maldivian Rufiyaa', 'Rf', 'MV'],
  ['MWK', 'Malawian Kwacha', 'MK', 'MW'],
  ['MXN', 'Mexican Peso', '$', 'MX'],
  ['MYR', 'Malaysian Ringgit', 'RM', 'MY'],
  ['MZN', 'Mozambican Metical', 'MT', 'MZ'],
  ['NAD', 'Namibian Dollar', '$', 'NA'],
  ['NGN', 'Nigerian Naira', '₦', 'NG'],
  ['NIO', 'Nicaraguan Córdoba', 'C$', 'NI'],
  ['NOK', 'Norwegian Krone', 'kr', 'NO', 'SJ,BV'],
  ['NPR', 'Nepalese Rupee', '₨', 'NP'],
  ['NZD', 'New Zealand Dollar', '$', 'NZ', 'CK,NU,PN,TK'],
  ['OMR', 'Omani Rial', 'ر.ع.', 'OM'],
  ['PAB', 'Panamanian Balboa', 'B/.', 'PA'],
  ['PEN', 'Peruvian Sol', 'S/', 'PE'],
  ['PGK', 'Papua New Guinean Kina', 'K', 'PG'],
  ['PHP', 'Philippine Peso', '₱', 'PH'],
  ['PKR', 'Pakistani Rupee', '₨', 'PK'],
  ['PLN', 'Polish Zloty', 'zł', 'PL'],
  ['PYG', 'Paraguayan Guarani', '₲', 'PY'],
  ['QAR', 'Qatari Riyal', 'ر.ق', 'QA'],
  ['RON', 'Romanian Leu', 'lei', 'RO'],
  ['RSD', 'Serbian Dinar', 'дин', 'RS'],
  ['RUB', 'Russian Ruble', '₽', 'RU'],
  ['RWF', 'Rwandan Franc', 'FRw', 'RW'],
  ['SAR', 'Saudi Riyal', 'ر.س', 'SA'],
  ['SBD', 'Solomon Islands Dollar', '$', 'SB'],
  ['SCR', 'Seychellois Rupee', '₨', 'SC'],
  ['SDG', 'Sudanese Pound', 'ج.س.', 'SD'],
  ['SEK', 'Swedish Krona', 'kr', 'SE'],
  ['SGD', 'Singapore Dollar', '$', 'SG'],
  ['SHP', 'St. Helena Pound', '£', 'SH'],
  ['SLE', 'Sierra Leonean Leone', 'Le', 'SL'],
  ['SLL', 'Old Sierra Leonean Leone', 'Le', 'SL'],
  ['SOS', 'Somali Shilling', 'Sh', 'SO'],
  ['SRD', 'Surinamese Dollar', '$', 'SR'],
  ['SSP', 'South Sudanese Pound', '£', 'SS'],
  ['STN', 'São Tomé & Príncipe Dobra', 'Db', 'ST'],
  ['SVC', 'Salvadoran Colón', '₡', 'SV'],
  ['SYP', 'Syrian Pound', '£', 'SY'],
  ['SZL', 'Swazi Lilangeni', 'E', 'SZ'],
  ['THB', 'Thai Baht', '฿', 'TH'],
  ['TJS', 'Tajikistani Somoni', 'SM', 'TJ'],
  ['TMT', 'Turkmenistani Manat', 'T', 'TM'],
  ['TND', 'Tunisian Dinar', 'د.ت', 'TN'],
  ['TOP', 'Tongan Paʻanga', 'T$', 'TO'],
  ['TRY', 'Turkish Lira', '₺', 'TR'],
  ['TTD', 'Trinidad & Tobago Dollar', '$', 'TT'],
  ['TWD', 'New Taiwan Dollar', '$', 'TW'],
  ['TZS', 'Tanzanian Shilling', 'TSh', 'TZ'],
  ['UAH', 'Ukrainian Hryvnia', '₴', 'UA'],
  ['UGX', 'Ugandan Shilling', 'USh', 'UG'],
  ['USD', 'US Dollar', '$', 'US', 'AS,EC,FM,GU,IO,MH,MP,PW,PA,PR,SV,TL,UM,VG,VI,ZW'],
  ['UYU', 'Uruguayan Peso', '$', 'UY'],
  ['UZS', 'Uzbekistani Som', 'soʻm', 'UZ'],
  ['VED', 'Venezuelan Digital Bolívar', 'Bs.', 'VE'],
  ['VES', 'Venezuelan Bolívar', 'Bs.', 'VE'],
  ['VND', 'Vietnamese Dong', '₫', 'VN'],
  ['VUV', 'Vanuatu Vatu', 'VT', 'VU'],
  ['WST', 'Samoan Tala', 'WS$', 'WS'],
  ['XAF', 'Central African CFA Franc', 'FCFA', 'CM', 'CF,TD,CG,GQ,GA'],
  ['XAG', 'Silver Ounce', 'Ag', 'ZZ'],
  ['XAU', 'Gold Ounce', 'Au', 'ZZ'],
  ['XCD', 'East Caribbean Dollar', '$', 'AG', 'AI,DM,GD,KN,LC,MS,VC'],
  ['XDR', 'IMF Special Drawing Rights', 'SDR', 'ZZ'],
  ['XOF', 'West African CFA Franc', 'CFA', 'SN', 'BJ,BF,CI,GW,ML,NE,TG'],
  ['XPD', 'Palladium Ounce', 'Pd', 'ZZ'],
  ['XPF', 'CFP Franc', '₣', 'PF', 'NC,WF'],
  ['XPT', 'Platinum Ounce', 'Pt', 'ZZ'],
  ['YER', 'Yemeni Rial', '﷼', 'YE'],
  ['ZAR', 'South African Rand', 'R', 'ZA', 'LS,NA,SZ'],
  ['ZMW', 'Zambian Kwacha', 'ZK', 'ZM'],
  ['ZWL', 'Zimbabwean Dollar', '$', 'ZW'],
  ['BTC', 'Bitcoin', '₿', 'ZZ'],
  ['ETH', 'Ethereum', 'Ξ', 'ZZ'],
  ['USDT', 'Tether USD', '₮', 'ZZ'],
  ['USDC', 'USD Coin', '$', 'ZZ'],
  ['BNB', 'BNB', 'BNB', 'ZZ'],
  ['SOL', 'Solana', 'SOL', 'ZZ'],
  ['BOV', 'Bolivian Mvdol', 'BOV', 'BO'],
  ['CHE', 'WIR Euro', 'CHE', 'CH'],
  ['CHW', 'WIR Franc', 'CHW', 'CH'],
  ['CLF', 'Chilean Unidad de Fomento', 'UF', 'CL'],
  ['COU', 'Colombian Unidad de Valor Real', 'COU', 'CO'],
  ['MXV', 'Mexican Unidad de Inversion', 'MXV', 'MX'],
  ['USN', 'US Dollar Next Day', 'USN', 'US'],
  ['UYI', 'Uruguayan Peso en Unidades Indexadas', 'UYI', 'UY'],
  ['UYW', 'Uruguayan Unidad Previsional', 'UYW', 'UY'],
  ['XBA', 'EURCO Bond Unit', 'XBA', 'ZZ'],
  ['XBB', 'European Monetary Unit', 'XBB', 'ZZ'],
  ['XBC', 'European Unit of Account 9', 'XBC', 'ZZ'],
  ['XBD', 'European Unit of Account 17', 'XBD', 'ZZ'],
  ['XSU', 'Sucre', 'XSU', 'ZZ'],
  ['XTS', 'Testing Currency Code', 'XTS', 'ZZ'],
  ['XUA', 'ADB Unit of Account', 'XUA', 'ZZ'],
  ['XRP', 'XRP', 'XRP', 'ZZ'],
  ['ADA', 'Cardano', 'ADA', 'ZZ'],
  ['DOGE', 'Dogecoin', 'Ð', 'ZZ'],
  ['LTC', 'Litecoin', 'Ł', 'ZZ'],
  ['TRX', 'TRON', 'TRX', 'ZZ'],
  ['BCH', 'Bitcoin Cash', 'BCH', 'ZZ'],
  ['DOT', 'Polkadot', 'DOT', 'ZZ'],
  ['MATIC', 'Polygon', 'MATIC', 'ZZ'],
  ['LINK', 'Chainlink', 'LINK', 'ZZ'],
  ['AVAX', 'Avalanche', 'AVAX', 'ZZ'],
];

const flagOf = (iso) => {
  const s = String(iso || '').toUpperCase();
  if (!/^[A-Z]{2}$/.test(s) || s === 'ZZ' || s === 'EU') return s === 'EU' ? '🇪🇺' : '🌐';
  return String.fromCodePoint(...[...s].map((c) => 0x1f1e6 + c.charCodeAt(0) - 65));
};

export const CURRENCIES = RAW.map(([code, name, symbol, primary, extra]) => ({
  code,
  name,
  symbol,
  flag: flagOf(primary),
  countries: [primary, ...String(extra || '').split(',')].map((x) => x.trim().toUpperCase()).filter(Boolean),
}));

export const CURRENCY_BY_CODE = Object.fromEntries(CURRENCIES.map((c) => [c.code, c]));

const ALIASES = {
  usa: 'USD', 'united states of america': 'USD', america: 'USD', uk: 'GBP', 'great britain': 'GBP',
  'united kingdom': 'GBP', britain: 'GBP', uae: 'AED', 'united arab emirates': 'AED',
  'south korea': 'KRW', 'north korea': 'KPW', russia: 'RUB', 'czech republic': 'CZK', czechia: 'CZK',
  'ivory coast': 'XOF', "cote d'ivoire": 'XOF', "côte d'ivoire": 'XOF', 'congo': 'CDF',
  'dr congo': 'CDF', 'democratic republic of the congo': 'CDF', 'republic of the congo': 'XAF',
  'vietnam': 'VND', 'viet nam': 'VND', 'laos': 'LAK', 'syria': 'SYP', 'iran': 'IRR',
  'tanzania': 'TZS', 'bolivia': 'BOB', 'venezuela': 'VES', 'moldova': 'MDL', 'palestine': 'ILS',
  'hong kong': 'HKD', 'macau': 'MOP', 'macao': 'MOP', 'taiwan': 'TWD', 'cape verde': 'CVE',
  'swaziland': 'SZL', 'eswatini': 'SZL', 'burma': 'MMK', 'myanmar': 'MMK', 'holland': 'EUR',
  'the netherlands': 'EUR', 'netherlands': 'EUR', 'portugal': 'EUR', 'spain': 'EUR', 'france': 'EUR',
  'germany': 'EUR', 'italy': 'EUR', 'ireland': 'EUR', 'belgium': 'EUR', 'austria': 'EUR',
  'finland': 'EUR', 'greece': 'EUR', 'slovakia': 'EUR', 'slovenia': 'EUR', 'estonia': 'EUR',
  'latvia': 'EUR', 'lithuania': 'EUR', 'luxembourg': 'EUR', 'malta': 'EUR', 'cyprus': 'EUR',
  'croatia': 'EUR', 'kenya': 'KES', 'nigeria': 'NGN', 'ghana': 'GHS', 'south africa': 'ZAR',
};

let REGION_NAMES = null;
function regionDisplayNames() {
  if (REGION_NAMES) return REGION_NAMES;
  REGION_NAMES = {};
  try {
    const dn = new Intl.DisplayNames(['en'], { type: 'region' });
    for (const c of CURRENCIES) {
      for (const iso of c.countries) {
        if (iso === 'ZZ' || REGION_NAMES[iso]) continue;
        try { const n = dn.of(iso); if (n) REGION_NAMES[iso] = String(n).toLowerCase(); } catch (_) {}
      }
    }
  } catch (_) {}
  return REGION_NAMES;
}

export function findCurrencyForCountry(country) {
  const raw = String(country || '').trim();
  if (!raw) return 'USD';
  const lower = raw.toLowerCase();
  if (ALIASES[lower] && CURRENCY_BY_CODE[ALIASES[lower]]) return ALIASES[lower];
  const upper = raw.toUpperCase();
  if (CURRENCY_BY_CODE[upper]) return upper;
  for (const c of CURRENCIES) {
    if (c.countries.includes(upper)) return c.code;
  }
  /* "Nigeria - NGN" or "NGN (Nigeria)" */
  const token = raw.match(/\b([A-Z]{3})\b/);
  if (token && CURRENCY_BY_CODE[token[1]]) return token[1];
  const names = regionDisplayNames();
  for (const c of CURRENCIES) {
    for (const iso of c.countries) {
      if (names[iso] && names[iso] === lower) return c.code;
    }
  }
  for (const c of CURRENCIES) {
    for (const iso of c.countries) {
      const nm = names[iso];
      if (nm && nm.length >= 5 && lower.includes(nm)) return c.code;
    }
  }
  if (/portugal|brazil|brasil/i.test(raw)) return 'BRL';
  return 'USD';
}

export function currencyRegion(code) {
  const c = CURRENCY_BY_CODE[String(code || '').toUpperCase()];
  if (!c) return 'OTHER';
  if (c.code === 'NGN' || c.countries.includes('NG')) return 'NG';
  if (c.code === 'BRL' || c.countries.includes('BR')) return 'BR';
  return 'OTHER';
}

/* Single-select currency dropdown with a checkbox-style tick on the selected row. */
export function createCurrencyDropdown(host, opts = {}) {
  const state = {
    value: String(opts.value || 'USD').toUpperCase(),
    search: '',
    open: false,
    onChange: opts.onChange || (() => {}),
  };
  host.classList.add('ap-dd');
  host.innerHTML = `
    <label class="ap-dep-label" for="ap-currency-trigger">${opts.label || 'Currency'}</label>
    <button type="button" class="ap-dd-trigger" id="ap-currency-trigger" aria-haspopup="listbox" aria-expanded="false">
      <span class="ap-dd-trigger-main"></span>
      <span class="ap-dd-chevron">▾</span>
    </button>
    <div class="ap-dd-menu" role="dialog">
      <div class="ap-dd-menu-head"><span>${opts.label || 'Currency'}</span><button type="button" class="ap-ib-btn" data-cur-close>✕</button></div>
      <div class="ap-dd-search-wrap"><input class="ap-dd-search" type="search" placeholder="Search 183+ currencies..." autocomplete="off" /></div>
      <div class="ap-dd-list" role="listbox"></div>
    </div>`;
  const trigger = host.querySelector('.ap-dd-trigger');
  const triggerMain = host.querySelector('.ap-dd-trigger-main');
  const searchEl = host.querySelector('.ap-dd-search');
  const listEl = host.querySelector('.ap-dd-list');
  const menuHead = host.querySelector('.ap-dd-menu-head');

  const selected = () => CURRENCY_BY_CODE[state.value] || CURRENCY_BY_CODE.USD;
  const renderTrigger = () => {
    const c = selected();
    triggerMain.innerHTML = `<span class="ap-cur-flag">${c.flag}</span><span class="ap-dd-trigger-text"><span class="ap-dd-trigger-name">${c.code} · ${escapeHtml(c.name)}</span><span class="ap-dd-trigger-sub">${escapeHtml(c.symbol)} · ${c.countries[0] === 'ZZ' ? 'Global' : c.countries[0]}</span></span>`;
  };
  const renderList = () => {
    const q = state.search.trim().toLowerCase();
    const rows = CURRENCIES.filter((c) => !q || `${c.code} ${c.name} ${c.symbol}`.toLowerCase().includes(q));
    if (!rows.length) {
      listEl.innerHTML = '<div class="ap-dd-empty">No currency matches your search.</div>';
      return;
    }
    listEl.innerHTML = rows.map((c) => {
      const sel = c.code === state.value;
      return `<button type="button" class="ap-dd-row ap-cur-row ${sel ? 'selected' : ''}" role="option" aria-selected="${sel}" data-cur="${c.code}">
        <span class="ap-cur-flag">${c.flag}</span>
        <span class="ap-dd-row-main"><span class="ap-dd-row-top"><span class="ap-dd-row-name">${c.code} · ${escapeHtml(c.name)}</span></span><span class="ap-dd-row-best">${escapeHtml(c.symbol)}${c.countries[0] !== 'ZZ' ? ` · ${c.countries[0]}` : ''}</span></span>
        <span class="ap-cur-check" aria-hidden="true">${sel ? '✓' : ''}</span>
      </button>`;
    }).join('');
  };
  const setOpen = (open) => {
    state.open = open;
    host.classList.toggle('open', open);
    trigger.setAttribute('aria-expanded', open ? 'true' : 'false');
    if (open) {
      renderList();
      setTimeout(() => { try { searchEl.focus({ preventScroll: true }); } catch (_) {} }, 30);
    }
  };
  trigger.addEventListener('click', () => setOpen(!state.open));
  host.querySelector('[data-cur-close]').addEventListener('click', () => setOpen(false));
  searchEl.addEventListener('input', () => { state.search = searchEl.value; renderList(); });
  listEl.addEventListener('click', (e) => {
    const row = e.target.closest('[data-cur]');
    if (!row) return;
    state.value = row.dataset.cur;
    renderTrigger();
    setOpen(false);
    state.onChange(state.value);
  });
  document.addEventListener('click', (e) => { if (state.open && !host.contains(e.target)) setOpen(false); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && state.open) setOpen(false); });
  renderTrigger();
  renderList();
  return {
    getValue: () => state.value,
    setValue: (code) => { if (CURRENCY_BY_CODE[String(code || '').toUpperCase()]) { state.value = String(code).toUpperCase(); renderTrigger(); renderList(); } },
  };
}

function escapeHtml(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
