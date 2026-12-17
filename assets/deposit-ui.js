/* AssetPulse — deposit provider directory UI (custom dropdown, filters, i18n).
   Plain ES module, no dependencies. Mounted by assets/account.js VIEWS.deposit. */

export const PROVIDER_DEFAULTS = [
  { id: 'fonbnk', name: 'Fonbnk', logo: 'https://www.google.com/s2/favicons?sz=64&domain=fonbnk.com', website: 'https://pay.fonbnk.com', best_for: 'NGN Bank, BRL Pix, Airtime', fee: '~1%', fee_detail: '', time: '1-5 mins', methods: ['Bank', 'Pix', 'Mobile Money'], countries: ['NG', 'BR'], enabled: true, order: 1, order_br: 1, order_ng: 1, rating: 4.8, description: 'Fast local bank, Pix and mobile money checkout with low fees.', warning: '', supports_wallet_query: true, supports_pix_br: true },
  { id: 'moonpay', name: 'MoonPay', logo: 'https://www.google.com/s2/favicons?sz=64&domain=moonpay.com', website: 'https://buy.moonpay.com', best_for: 'Card, Apple Pay', fee: '~4%', fee_detail: '', time: '2-5 mins', methods: ['Card', 'Apple Pay', 'Google Pay'], countries: ['All'], enabled: true, order: 2, order_br: 5, order_ng: 4, rating: 4.5, description: 'Global card and wallet checkout for buying crypto quickly.', warning: '', supports_wallet_query: true, supports_pix_br: false },
  { id: 'transak', name: 'Transak', logo: 'https://www.google.com/s2/favicons?sz=64&domain=transak.com', website: 'https://global.transak.com', best_for: 'Bank, Card', fee: '~2%', fee_detail: '', time: '3-10 mins', methods: ['Bank', 'Card'], countries: ['All'], enabled: true, order: 3, order_br: 4, order_ng: 2, rating: 4.6, description: 'Bank transfer and card purchases in 150+ countries.', warning: '', supports_wallet_query: true, supports_pix_br: true },
  { id: 'ramp', name: 'Ramp Network', logo: 'https://www.google.com/s2/favicons?sz=64&domain=ramp.network', website: 'https://app.ramp.network', best_for: 'EU/US Card', fee: '~2.9%', fee_detail: '', time: '2-5 mins', methods: ['Card', 'Bank'], countries: ['Other'], enabled: true, order: 4, order_br: 9, order_ng: 9, rating: 4.6, description: 'Card and bank checkout for EU and US customers.', warning: '', supports_wallet_query: true, supports_pix_br: false },
  { id: 'mercuryo', name: 'Mercuryo', logo: 'https://www.google.com/s2/favicons?sz=64&domain=mercuryo.io', website: 'https://exchange.mercuryo.io', best_for: 'Apple Pay, Card', fee: '~3.5%', fee_detail: '', time: '2-5 mins', methods: ['Card', 'Apple Pay'], countries: ['All'], enabled: true, order: 5, order_br: 6, order_ng: 5, rating: 4.4, description: 'Apple Pay and card checkout with fast delivery.', warning: '', supports_wallet_query: true, supports_pix_br: false },
  { id: 'banxa', name: 'Banxa', logo: 'https://www.google.com/s2/favicons?sz=64&domain=banxa.com', website: 'https://checkout.banxa.com', best_for: 'Bank, Card', fee: '~3%', fee_detail: '', time: '5-10 mins', methods: ['Bank', 'Card'], countries: ['All'], enabled: false, order: 6, order_br: 8, order_ng: 8, rating: 4.3, description: 'Bank and card purchases with global coverage.', warning: '', supports_wallet_query: true, supports_pix_br: false },
  { id: 'alchemypay', name: 'Alchemy Pay', logo: 'https://www.google.com/s2/favicons?sz=64&domain=alchemypay.org', website: 'https://ramp.alchemypay.org', launch_url: 'https://ramp.alchemypay.org', launch_label: 'Continue with Alchemy Pay', best_for: 'Pix, LatAm Card', fee: '~2%', fee_detail: '', time: '2-5 mins', methods: ['Pix', 'Card'], countries: ['All'], enabled: true, order: 7, order_br: 3, order_ng: 9, rating: 4.5, description: 'Pix and Latin America card checkout.', warning: '', supports_wallet_query: true, supports_pix_br: true },
  { id: 'paybis', name: 'Paybis', logo: 'https://www.google.com/s2/favicons?sz=64&domain=paybis.com', website: 'https://paybis.com', best_for: 'Brazil Pix + Card, First Purchase 0% Fee', fee: 'Card ~6% / Pix ~1%', fee_detail: 'Card 1.49% + 4.5-8.5% processing; Bank/Pix ~0.99% + network', time: '2-15 mins', methods: ['Pix', 'Card', 'Bank Transfer', 'Apple Pay', 'Google Pay'], countries: ['NG', 'BR', 'All'], enabled: true, order: 8, order_br: 2, order_ng: 3, rating: 4.7, description: 'Buy with Pix or Card. First card purchase 0% service fee. KYC 2.5 mins.', warning: 'Paybis may not be available in all Brazil regions. If Paybis blocks you, go Back to Providers and choose Fonbnk for Pix.', supports_wallet_query: false, supports_pix_br: true },
  { id: 'bybit', name: 'Bybit', logo: 'https://www.google.com/s2/favicons?sz=64&domain=bybit.com', website: 'https://www.bybit.com/en/register', launch_url: 'https://www.bybit.com/en/register', launch_label: 'Continue to Bybit Web', best_for: 'P2P, Card, Bank Transfer', fee: 'P2P fees vary', fee_detail: 'Buy crypto via Bybit P2P or card and withdraw to the AssetPulse address.', time: '5-15 mins', methods: ['P2P', 'Bank Transfer', 'Card'], countries: ['All'], enabled: true, order: 9, order_br: 10, order_ng: 10, rating: 4.6, description: 'Buy USDT on Bybit and send it to the AssetPulse admin wallet address.', warning: '', supports_wallet_query: false, supports_pix_br: false, blocks_iframe: true },
  { id: 'bitget', name: 'Bitget', logo: 'https://www.google.com/s2/favicons?sz=64&domain=bitget.com', website: 'https://www.bitget.com/register', launch_url: 'https://www.bitget.com/register', launch_label: 'Continue to Bitget P2P Web', best_for: 'P2P, Card, Bank Transfer', fee: 'P2P fees vary', fee_detail: 'Buy crypto via Bitget P2P or card and withdraw to the AssetPulse address.', time: '5-15 mins', methods: ['P2P', 'Bank Transfer', 'Card'], countries: ['All'], enabled: true, order: 10, order_br: 11, order_ng: 11, rating: 4.6, description: 'Buy USDT on Bitget and send it to the AssetPulse admin wallet address.', warning: '', supports_wallet_query: false, supports_pix_br: false, blocks_iframe: true },
  { id: 'binance', name: 'Binance', logo: 'https://www.google.com/s2/favicons?sz=64&domain=binance.com', website: 'https://www.binance.com/en/register', launch_url: 'https://www.binance.com/en/register', launch_label: 'Continue to Binance Web', best_for: 'P2P, Card, Bank Transfer', fee: 'P2P fees vary', fee_detail: 'Buy crypto via Binance P2P, card or bank transfer and withdraw to the AssetPulse address.', time: '5-15 mins', methods: ['P2P', 'Bank Transfer', 'Card'], countries: ['All'], enabled: true, order: 11, order_br: 12, order_ng: 12, rating: 4.7, description: 'Buy USDT on Binance and send it to the AssetPulse admin wallet address.', warning: '', supports_wallet_query: false, supports_pix_br: false, blocks_iframe: true },
  { id: 'onramp', name: 'Onramp', logo: 'https://www.google.com/s2/favicons?sz=64&domain=onramp.money', website: 'https://onramp.money/main/buy/?appId=1&mode=embedded&isRestricted=false', launch_url: 'https://onramp.money/main/buy/?appId=1&mode=embedded&isRestricted=false', launch_label: 'Continue with Onramp', best_for: 'BRL Pix, NGN Bank, UPI, Mobile Money', fee: '~1-3%', fee_detail: 'Fee shown in quote before pay. Varies by rail.', time: '2-10 mins', methods: ['Pix', 'Bank Transfer', 'UPI', 'Mobile Money'], countries: ['All'], enabled: true, order: 12, order_br: 13, order_ng: 13, rating: 4.5, description: 'Buy USDT with Pix, bank transfer, UPI or mobile money on Onramp Money. 75+ countries, 480+ tokens. Pay in local currency, USDT is sent directly to AssetPulse Admin wallet. No exchange account needed.', warning: '', supports_wallet_query: true, supports_pix_br: true },
];

export const DEPOSIT_I18N = {
  en: {
    title: 'Fund Your AssetPulse Account',
    subtitle: 'Choose a provider below. You will sign up on the provider, verify your ID on the provider, buy crypto with Bank / Card / Pix, then send it to AssetPulse.',
    country: 'Country',
    paymentMethod: 'Payment Method',
    chooseProvider: 'Choose Provider',
    searchProvider: 'Search provider...',
    noProvider: 'No provider for this filter. Try All Payment Methods.',
    noSearch: 'No provider matches your search.',
    continueWith: 'Continue with {provider} →',
    payWithPix: 'Pay with Pix',
    withdrawTo: 'Withdraw to AssetPulse',
    copyAddress: 'Copy Address',
    adminWarning: 'Always copy Admin Address from AssetPulse Bottom Sheet. Do not type it manually.',
    disclaimer: 'AssetPulse does not process payments. Payments, KYC, and crypto purchases are handled directly by the provider you choose (Fonbnk, MoonPay, Transak, Ramp, Mercuryo, Banxa, Alchemy Pay, Paybis). AssetPulse only receives your crypto at the address shown. Never send crypto to any other address.',
    bestFor: 'Best for',
    fee: 'Fee',
    time: 'Time',
    rating: 'Rating',
    methods: 'Payment methods',
    countries: 'Countries',
    allMethods: 'All',
    bankTransfer: 'Bank Transfer',
    card: 'Card',
    pix: 'Pix',
    all: 'All',
    verifyTitle: 'Did you send your crypto?',
    providerUsed: 'Provider Used',
    amountSent: 'Amount Sent (USDT)',
    txHash: 'Transaction Hash (TX ID)',
    submitVerification: 'Submit payment slip',
    retry: 'Retry',
    pendingMsg: 'TX not found yet, wait 2 mins and tap Retry.',
    paymentSlipLabel: 'Payment slip (image or PDF)',
    paymentSlipChoose: 'Upload payment slip',
    paymentSlipHint: 'PNG, JPG, WebP or PDF, up to 10 MB. Upload a clear screenshot or receipt of the payment showing the amount you sent.',
    paymentSlipBadType: 'Upload an image (PNG, JPG, WebP) or a PDF of the payment slip.',
    paymentSlipTooLarge: 'That file is too large — keep the payment slip under 10 MB.',
    paymentSlipReadError: 'Could not read that file. Please choose another.',
    paymentSlipRequired: 'Upload your payment slip first.',
    paymentSlipSubmitting: 'Uploading your payment slip…',
    paymentSlipSubmittedTitle: 'Payment slip received — pending admin approval',
    paymentSlipSubmitted: 'Your payment slip for {amount} via {provider} was sent to the AssetPulse admin team.',
    paymentSlipPending: 'No transaction hash is needed. An admin reviews the slip and credits your deposit balance once approved — you will get a notification.',
    paymentSlipSubmittedBtn: 'Pending admin approval',
    backToProviders: 'Back to Providers',
    backToDeposit: '← Back to providers',
    recentDeposits: 'Recent deposits',
    other: 'Other',
    sendUsdtTo: 'Send your USDT to this address:',
    network: 'Network: USDT TRC20 (Tron)',
    sendOnlyWarning: 'Send ONLY USDT on TRC20 (Tron), not another network, or funds will be lost.',
    networkTrc20: 'USDT · TRC20 (Tron) — default',
    networkArb: 'USDT · Arbitrum One (ARB) — backup',
    networkBtc: 'Bitcoin (BTC) — backup',
    networkSolana: 'USDT · Solana (SOL) — optional',
    networkTrc20Short: 'TRC20',
    networkArbShort: 'ARB',
    networkBtcShort: 'BTC',
    networkSolanaShort: 'Solana',
    networkTrc20Note: 'TRC20 (Tron) is the primary network. Use Arbitrum only as a backup if TRC20 is unavailable.',
    networkArbNote: 'Arbitrum One is the backup network — use TRC20 (Tron) by default.',
    networkBtcNote: 'Bitcoin is a backup network — use TRC20 (Tron) by default.',
    networkSolanaNote: 'Solana is optional — use TRC20 (Tron) by default.',
    sendOnlyWarningTrc20: 'Send ONLY USDT on TRC20 (Tron), not another network, or funds will be lost.',
    sendOnlyWarningArb: 'Send ONLY USDT on Arbitrum One (ARB), not another network, or funds will be lost.',
    sendOnlyWarningBtc: 'Send ONLY Bitcoin (BTC) on the Bitcoin network, not another network, or funds will be lost.',
    sendOnlyWarningSolana: 'Send ONLY USDT on Solana (SOL), not another network, or funds will be lost.',
    copyForProviderTrc20: 'Copy for provider — paste this address as the USDT (TRC20 / Tron) payout wallet inside {provider}.',
    copyForProviderArb: 'Copy for provider — paste this address as the USDT (Arbitrum One) payout wallet inside {provider}.',
    copyForProviderBtc: 'Copy for provider — paste this address as the Bitcoin (BTC) payout wallet inside {provider}.',
    copyForProviderSolana: 'Copy for provider — paste this address as the USDT (Solana) payout wallet inside {provider}.',
    networkLabel: 'Network',
    secureWallet: 'AssetPulse Secure Wallet',
    copyForProvider: 'Copy for provider — paste this address as the USDT (TRC20 / Tron) payout wallet inside {provider}.',
    backToProvidersBar: '← Back to Providers',
    secureCheckout: '🔒 Secure Checkout - AssetPulse - Buying on {provider}',
    backToAssetPulse: '✕ Back to AssetPulse',
    showAdminAddress: 'Show Admin Address - Copy',
    needHelp: 'Need Help?',
    iHaveSent: 'I Have Sent - Verify Deposit',
    leaveTitle: 'Leave secure checkout?',
    leaveBody: 'Leave secure checkout? Your progress on {provider} stays in your provider account.',
    cancel: 'Cancel',
    confirm: 'Confirm',
    embeddedBlocked: 'This provider blocks embedding in a web page. Open this checkout in the AssetPulse mobile app, or tap Retry. Your AssetPulse session stays open.',
    openProviderWindow: 'Open {provider} in a new window',
    launchCardTitle: 'Continue on {provider}',
    launchCardBody: 'This exchange blocks in-app embedding, so it opens in a sized companion browser window right beside AssetPulse.',
    copyAdminAddressFirst: 'Copy your AssetPulse admin wallet address before you withdraw from {provider}.',
    doneUploadSlip: 'Done — Upload Payment Slip',
    companionBlocked: 'The companion window was blocked. Tap the button again or allow pop-ups for this site.',
    walletAddressLabel: 'AssetPulse admin wallet address',
    launchStepOne: '1. Open the exchange in the companion window and buy USDT.',
    launchStepTwo: '2. Withdraw USDT to the AssetPulse admin address below.',
    launchStepThree: '3. Come back and upload your payment slip.',
    copy: 'Copy',
    copied: 'Copied.',
    copyFailed: 'Copy failed — press and hold the address to copy it.',
    verifiedTitle: 'Deposit verified and credited',
    failedTitle: 'Verification failed',
    pendingTitle: 'Verification pending',
    status: 'Status',
    payWithBank: 'Pay with Bank Transfer',
    cryptoDepositBtn: 'I will send with crypto deposit',
    cryptoSlipTitle: 'Crypto deposit — upload payment slip',
    cryptoSlipIntro: 'Send USDT to the AssetPulse wallet address shown above, then upload a clear picture of your payment or payment slip. We scan it automatically to read the exact amount you sent.',
    cryptoSlipNetwork: 'Network used',
    cryptoSlipUpload: 'Upload payment slip',
    cryptoSlipChoose: 'Choose picture',
    cryptoSlipSubmit: 'Upload slip for confirmation',
    cryptoSlipScanning: 'Scanning your payment slip for the amount…',
    cryptoSlipNeedClear: 'We could not see the deposit amount in that picture. Please upload a clearer picture that clearly shows the amount you sent.',
    cryptoSlipPending: 'Payment slip received. We detected {amount} USDT sent. Your deposit is waiting for admin approval, then the exact amount will be credited to your balance.',
    cryptoSlipRejected: 'This payment slip was declined. {reason}',
    cryptoSlipApproved: 'Approved and credited: {amount} USDT was added to your balance.',
    cryptoSlipFileHint: 'PNG, JPG or WebP. Make sure the amount is clearly visible.',
    cryptoSlipDetected: 'Detected amount: {amount} USDT',
  },
  pt: {
    title: 'Financie sua conta AssetPulse',
    subtitle: 'Escolha um provedor abaixo. Você se cadastra no provedor, verifica sua identidade no provedor, compra cripto com Bank / Card / Pix e envia para a AssetPulse.',
    country: 'País',
    paymentMethod: 'Método de pagamento',
    chooseProvider: 'Escolher Provedor',
    searchProvider: 'Buscar provedor...',
    noProvider: 'Nenhum provedor para este filtro. Tente Todos os Métodos de Pagamento.',
    noSearch: 'Nenhum provedor encontrado na busca.',
    continueWith: 'Continuar com {provider} →',
    payWithPix: 'Pagar com Pix',
    withdrawTo: 'Sacar para AssetPulse',
    copyAddress: 'Copiar Endereço',
    adminWarning: 'Sempre copie o Endereço Admin do Bottom Sheet da AssetPulse. Não digite manualmente.',
    disclaimer: 'A AssetPulse não processa pagamentos. Pagamentos, KYC e compras de cripto são feitos diretamente pelo provedor escolhido (Fonbnk, MoonPay, Transak, Ramp, Mercuryo, Banxa, Alchemy Pay, Paybis). A AssetPulse só recebe sua cripto no endereço exibido. Nunca envie cripto para outro endereço.',
    bestFor: 'Melhor para',
    fee: 'Taxa',
    time: 'Tempo',
    rating: 'Avaliação',
    methods: 'Métodos de pagamento',
    countries: 'Países',
    allMethods: 'Todos',
    bankTransfer: 'Transferência Bancária',
    card: 'Cartão',
    pix: 'Pix',
    all: 'Todos',
    verifyTitle: 'Você enviou sua cripto?',
    providerUsed: 'Provedor usado',
    amountSent: 'Valor enviado (USDT)',
    txHash: 'Hash da transação (TX ID)',
    submitVerification: 'Enviar comprovante',
    retry: 'Tentar novamente',
    pendingMsg: 'TX ainda não encontrada, aguarde 2 minutos e toque em Tentar novamente.',
    paymentSlipLabel: 'Comprovante de pagamento (imagem ou PDF)',
    paymentSlipChoose: 'Enviar comprovante',
    paymentSlipHint: 'PNG, JPG, WebP ou PDF, até 10 MB. Envie uma captura ou recibo nítido do pagamento mostrando o valor enviado.',
    paymentSlipBadType: 'Envie uma imagem (PNG, JPG, WebP) ou um PDF do comprovante.',
    paymentSlipTooLarge: 'Arquivo muito grande — o comprovante deve ter até 10 MB.',
    paymentSlipReadError: 'Não foi possível ler o arquivo. Escolha outro.',
    paymentSlipRequired: 'Envie primeiro o comprovante de pagamento.',
    paymentSlipSubmitting: 'Enviando seu comprovante…',
    paymentSlipSubmittedTitle: 'Comprovante recebido — aguardando aprovação do administrador',
    paymentSlipSubmitted: 'Seu comprovante de {amount} via {provider} foi enviado à equipe administrativa da AssetPulse.',
    paymentSlipPending: 'Não é necessário hash da transação. Um administrador revisa o comprovante e credita seu saldo após aprovar — você será notificado.',
    paymentSlipSubmittedBtn: 'Aguardando aprovação',
    backToProviders: 'Voltar aos Provedores',
    backToDeposit: '← Voltar aos provedores',
    recentDeposits: 'Depósitos recentes',
    other: 'Outro',
    sendUsdtTo: 'Envie sua USDT para este endereço:',
    network: 'Rede: USDT TRC20 (Tron)',
    sendOnlyWarning: 'Envie SOMENTE USDT na rede TRC20 (Tron), não em outra rede, ou os fundos serão perdidos.',
    networkTrc20: 'USDT · TRC20 (Tron) — padrão',
    networkArb: 'USDT · Arbitrum One (ARB) — backup',
    networkBtc: 'Bitcoin (BTC) — backup',
    networkSolana: 'USDT · Solana (SOL) — opcional',
    networkTrc20Short: 'TRC20',
    networkArbShort: 'ARB',
    networkBtcShort: 'BTC',
    networkSolanaShort: 'Solana',
    networkTrc20Note: 'TRC20 (Tron) é a rede principal. Use Arbitrum apenas como backup se a TRC20 estiver indisponível.',
    networkArbNote: 'Arbitrum One é a rede de backup — use TRC20 (Tron) por padrão.',
    networkBtcNote: 'Bitcoin é uma rede de backup — use TRC20 (Tron) por padrão.',
    networkSolanaNote: 'Solana é opcional — use TRC20 (Tron) por padrão.',
    sendOnlyWarningTrc20: 'Envie SOMENTE USDT na rede TRC20 (Tron), não em outra rede, ou os fundos serão perdidos.',
    sendOnlyWarningArb: 'Envie SOMENTE USDT na rede Arbitrum One (ARB), não em outra rede, ou os fundos serão perdidos.',
    sendOnlyWarningBtc: 'Envie SOMENTE Bitcoin (BTC) na rede Bitcoin, não em outra rede, ou os fundos serão perdidos.',
    sendOnlyWarningSolana: 'Envie SOMENTE USDT na rede Solana (SOL), não em outra rede, ou os fundos serão perdidos.',
    copyForProviderTrc20: 'Copiar para o provedor — cole este endereço como carteira de recebimento USDT (TRC20 / Tron) dentro do {provider}.',
    copyForProviderArb: 'Copiar para o provedor — cole este endereço como carteira de recebimento USDT (Arbitrum One) dentro do {provider}.',
    copyForProviderBtc: 'Copiar para o provedor — cole este endereço como carteira de recebimento Bitcoin (BTC) dentro do {provider}.',
    copyForProviderSolana: 'Copiar para o provedor — cole este endereço como carteira de recebimento USDT (Solana) dentro do {provider}.',
    networkLabel: 'Rede',
    secureWallet: 'Carteira Segura AssetPulse',
    copyForProvider: 'Copiar para o provedor — cole este endereço como carteira de recebimento USDT (TRC20 / Tron) dentro do {provider}.',
    backToProvidersBar: '← Voltar aos Provedores',
    secureCheckout: '🔒 Checkout Seguro - AssetPulse - Comprando no {provider}',
    backToAssetPulse: '✕ Voltar para AssetPulse',
    showAdminAddress: 'Mostrar Endereço Admin - Copiar',
    needHelp: 'Precisa de ajuda?',
    iHaveSent: 'Já Enviei - Verificar Depósito',
    leaveTitle: 'Sair do checkout seguro?',
    leaveBody: 'Sair do checkout seguro? Seu progresso no {provider} permanece na sua conta do provedor.',
    cancel: 'Cancelar',
    confirm: 'Confirmar',
    embeddedBlocked: 'Este provedor bloqueia a incorporação em uma página web. Abra este checkout no app mobile AssetPulse ou toque em Tentar novamente. Sua sessão AssetPulse continua aberta.',
    openProviderWindow: 'Abrir {provider} em uma nova janela',
    copy: 'Copiar',
    copied: 'Copiado.',
    copyFailed: 'Falha ao copiar — pressione e segure o endereço para copiar.',
    verifiedTitle: 'Depósito verificado e creditado',
    failedTitle: 'Falha na verificação',
    pendingTitle: 'Verificação pendente',
    status: 'Status',
    payWithBank: 'Pagar com Transferência Bancária',
    cryptoDepositBtn: 'Vou enviar com depósito em cripto',
    cryptoSlipTitle: 'Depósito em cripto — enviar comprovante',
    cryptoSlipIntro: 'Envie USDT para o endereço da carteira AssetPulse mostrado acima e depois envie uma foto nítida do pagamento ou comprovante. A leitura do valor exato enviado é automática.',
    cryptoSlipNetwork: 'Rede usada',
    cryptoSlipUpload: 'Enviar comprovante',
    cryptoSlipChoose: 'Escolher imagem',
    cryptoSlipSubmit: 'Enviar comprovante para confirmação',
    cryptoSlipScanning: 'Lendo o valor no seu comprovante…',
    cryptoSlipNeedClear: 'Não foi possível ver o valor do depósito nessa imagem. Envie uma foto mais nítida que mostre claramente o valor enviado.',
    cryptoSlipPending: 'Comprovante recebido. Detectamos {amount} USDT enviados. Seu depósito aguarda aprovação do administrador; depois o valor exato será creditado no seu saldo.',
    cryptoSlipRejected: 'Este comprovante foi recusado. {reason}',
    cryptoSlipApproved: 'Aprovado e creditado: {amount} USDT foram adicionados ao seu saldo.',
    cryptoSlipFileHint: 'PNG, JPG ou WebP. Certifique-se de que o valor esteja bem visível.',
    cryptoSlipDetected: 'Valor detectado: {amount} USDT',
  },
};

export function tDep(lang, key, vars = {}) {
  const d = DEPOSIT_I18N[lang] || DEPOSIT_I18N.en;
  let s = d[key] ?? DEPOSIT_I18N.en[key] ?? key;
  for (const [k, v] of Object.entries(vars)) s = s.replace(new RegExp('\\{' + k + '\\}', 'g'), String(v));
  return s;
}

export function detectDepositLang(country, countryTouched = true) {
  if (country === 'BR') return 'pt';
  let nav = '';
  try { nav = String(navigator.language || (navigator.languages && navigator.languages[0]) || '').toLowerCase(); } catch (_) {}
  if (country !== 'NG' && country !== 'OTHER' && nav.startsWith('pt')) return 'pt';
  if (country === 'NG' && !countryTouched && nav.startsWith('pt')) return 'pt';
  return 'en';
}

export function paymentMethodsForCountry(country) {
  if (country === 'BR') return [['all', 'All'], ['pix', 'Pix'], ['card', 'Card'], ['bank', 'Bank Transfer']];
  if (country === 'OTHER') return [['all', 'All'], ['card', 'Card'], ['bank', 'Bank Transfer']];
  return [['all', 'All'], ['bank', 'Bank Transfer'], ['card', 'Card']];
}

function arr(v) {
  if (Array.isArray(v)) return v;
  if (typeof v === 'string') {
    try { const j = JSON.parse(v); if (Array.isArray(j)) return j; } catch (_) {}
    return v.split(',').map((s) => s.trim()).filter(Boolean);
  }
  return [];
}

function cleanProviderText(v, fallback = '') {
  let s = String(v ?? '').trim();
  if (!s) return String(fallback ?? '').trim();
  if (s.includes('`') || s.includes('**')) {
    const fb = String(fallback ?? '').trim();
    if (fb) return fb;
    s = s.replace(/`+/g, '').replace(/\*\*+/g, '');
  }
  return s.replace(/\s+/g, ' ').trim();
}

export function normalizeProvider(raw, idx = 0) {
  const base = PROVIDER_DEFAULTS.find((p) => p.id === String(raw && (raw.id || raw.slug || '')).toLowerCase()) || PROVIDER_DEFAULTS[idx % PROVIDER_DEFAULTS.length] || {};
  const p = Object.assign({}, base, raw || {});
  p.id = String(p.id || p.slug || base.id || ('provider-' + idx)).toLowerCase();
  p.name = String(p.name || base.name || p.id);
  p.website = cleanProviderText(p.website || p.url || base.website || '');
  p.logo = cleanProviderText(p.logo || p.logo_url || '', base.logo || '');
  p.best_for = cleanProviderText(p.best_for || p.bestFor || '', base.best_for || '');
  p.fee = cleanProviderText(p.fee || '', base.fee || '');
  p.fee_detail = cleanProviderText(p.fee_detail || p.feeDetail || '', base.fee_detail || '');
  p.time = cleanProviderText(p.time || '', base.time || '');
  p.methods = arr(p.methods).length ? arr(p.methods) : arr(base.methods);
  p.countries = arr(p.countries).length ? arr(p.countries) : arr(base.countries);
  p.enabled = !(p.enabled === false || p.enabled === 0 || p.enabled === '0' || p.enabled === 'false');
  p.order = Number(p.order ?? p.order_num ?? base.order ?? 99);
  p.order_br = Number(p.order_br ?? base.order_br ?? p.order);
  p.order_ng = Number(p.order_ng ?? base.order_ng ?? p.order);
  p.rating = Number(p.rating ?? base.rating ?? 4.5);
  p.description = cleanProviderText(p.description || '', base.description || '');
  p.warning = cleanProviderText(p.warning || '', base.warning || '');
  if (p.supports_wallet_query === undefined) p.supports_wallet_query = base.supports_wallet_query !== false;
  if (p.supports_pix_br === undefined) p.supports_pix_br = !!base.supports_pix_br;
  p.launch_url = cleanProviderText(p.launch_url || p.launchUrl || base.launch_url || '');
  p.launch_label = cleanProviderText(p.launch_label || p.launchLabel || '', base.launch_label || '');
  const blockRaw = p.blocks_iframe !== undefined ? p.blocks_iframe : (p.blocksIframe !== undefined ? p.blocksIframe : base.blocks_iframe);
  p.blocks_iframe = !!(blockRaw === true || blockRaw === 1 || blockRaw === '1' || blockRaw === 'true' || blockRaw === 'on');
  return p;
}

export function normalizeProviders(list) {
  if (!Array.isArray(list) || !list.length) return PROVIDER_DEFAULTS.map((p, i) => normalizeProvider(p, i));
  return list.map((p, i) => normalizeProvider(p, i));
}

function countryMatch(p, country) {
  if (!country || country === 'ALL') return true;
  const cs = (p.countries || []).map((c) => String(c).toUpperCase());
  if (cs.includes('ALL')) return true;
  if (country === 'OTHER') return cs.includes('OTHER') || cs.includes('ALL');
  return cs.includes(country);
}

function methodMatch(p, method, country) {
  if (!method || method === 'all') return true;
  const ms = (p.methods || []).map((m) => String(m).toLowerCase());
  if (method === 'pix') return ms.some((m) => m.includes('pix')) || (country === 'BR' && p.supports_pix_br);
  if (method === 'bank') return ms.some((m) => m.includes('bank'));
  if (method === 'card') return ms.some((m) => m.includes('card') || m.includes('apple pay') || m.includes('google pay'));
  return ms.includes(method);
}

export function effectiveOrder(p, country) {
  if (country === 'BR' && Number.isFinite(p.order_br)) return p.order_br;
  if (country === 'NG' && Number.isFinite(p.order_ng)) return p.order_ng;
  return p.order;
}

export function filterProviders(providers, { country = 'NG', method = 'all', search = '', includeDisabled = false } = {}) {
  const q = String(search || '').trim().toLowerCase();
  return providers
    .filter((p) => includeDisabled || p.enabled)
    .filter((p) => countryMatch(p, country))
    .filter((p) => methodMatch(p, method, country))
    .filter((p) => {
      if (!q) return true;
      return [p.name, p.best_for, p.fee, p.time, p.description, ...(p.methods || []), ...(p.countries || [])]
        .join(' ').toLowerCase().includes(q);
    })
    .sort((a, b) => effectiveOrder(a, country) - effectiveOrder(b, country) || a.name.localeCompare(b.name));
}

export function monogramColor(name) {
  const palette = ['#7c3aed', '#1a6def', '#0ea5e9', '#10b981', '#f59e0b', '#ef4444', '#ec4899', '#14b8a6'];
  let h = 0;
  const s = String(name || 'A');
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return palette[h % palette.length];
}

export function providerLogoHtml(p, size = 36) {
  const initials = String(p.name || 'P').split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase() || 'P';
  const bg = monogramColor(p.name);
  const style = `width:${size}px;height:${size}px;min-width:${size}px;border-radius:${Math.round(size * 0.26)}px`;
  const fallback = `<span class="ap-plogo-mono" style="${style};background:${bg};color:#fff;font-weight:800;font-size:${Math.max(10, Math.round(size * 0.36))}px;display:inline-grid;place-items:center">${initials}</span>`;
  if (p.logo) {
    return `<span class="ap-plogo" style="${style};display:inline-grid;place-items:center;overflow:hidden;background:#fff;border:1px solid #e6e8ec">` +
      `<img src="${String(p.logo).replace(/"/g, '&quot;')}" alt="${String(p.name || '').replace(/"/g, '&quot;')}" style="width:100%;height:100%;object-fit:contain" onerror="this.style.display='none';this.nextElementSibling.style.display='inline-grid'" />` +
      `<span class="ap-plogo-mono" style="${style};display:none;background:${bg};color:#fff;font-weight:800;font-size:${Math.max(10, Math.round(size * 0.36))}px;place-items:center">${initials}</span></span>`;
  }
  return fallback;
}

export function providerMetaTags(p) {
  const chips = (p.methods || []).slice(0, 5).map((m) => `<span class="ap-chip">${String(m).replace(/[<>&]/g, '')}</span>`).join('');
  return `<div class="ap-meta-row"><span class="ap-meta"><b>${p.fee}</b></span><span class="ap-meta">⏱ ${p.time}</span><span class="ap-meta">★ ${Number(p.rating).toFixed(1)}</span></div><div class="ap-chips">${chips}</div>`;
}

let stylesInjected = false;
export function injectDepositStyles() {
  if (stylesInjected || typeof document === 'undefined') return;
  stylesInjected = true;
  const st = document.createElement('style');
  st.id = 'ap-deposit-ui-styles';
  st.textContent = `
  .ap-dep { font-family: Inter, system-ui, sans-serif; color:#111418; }
  .ap-dep h1,.ap-dep h2,.ap-dep h3 { font-family: Poppins, Inter, sans-serif; margin:0; }
  .ap-dep-card { background:#fff; border:1px solid #e6e8ec; border-radius:16px; padding:16px; box-shadow:0 1px 2px rgba(16,24,40,.04),0 18px 40px -38px rgba(16,24,40,.5); }
  .ap-dep-label { display:block; font-size:10.5px; font-weight:700; text-transform:uppercase; letter-spacing:.08em; color:#5f6b7a; margin-bottom:6px; }
  .ap-dep-select { width:100%; border:1px solid #e6e8ec; border-radius:12px; background:#fff; padding:11px 12px; font-size:13px; color:#111418; outline:none; }
  .ap-dep-select:focus { border-color:#7c3aed; box-shadow:0 0 0 3px rgba(124,58,237,.12); }
  .ap-dep-purple { background:#7c3aed; color:#fff; border:0; border-radius:12px; padding:14px 18px; font-weight:700; font-size:14px; cursor:pointer; width:100%; transition:background .15s; }
  .ap-dep-purple:hover { background:#6d28d9; }
  .ap-dep-purple:disabled { opacity:.6; cursor:not-allowed; }
  .ap-dep-note { font-size:11px; line-height:1.55; color:#5f6b7a; }
  .ap-dep-warn { border:1px solid #f5d58a; background:#fff8e6; color:#6d5a1d; border-radius:12px; padding:10px 12px; font-size:11.5px; line-height:1.5; }
  .ap-dep-disclaimer { border:1px solid #e6e8ec; background:#f8fafc; color:#5f6b7a; border-radius:12px; padding:12px; font-size:10.8px; line-height:1.55; }
  .ap-dd { position:relative; }
  .ap-dd-trigger { display:flex; align-items:center; gap:10px; width:100%; border:1px solid #e6e8ec; border-radius:12px; background:#fff; padding:10px 12px; cursor:pointer; text-align:left; transition:border-color .15s, box-shadow .15s; }
  .ap-dd-trigger:hover { border-color:#c9b8f7; }
  .ap-dd.open .ap-dd-trigger { border-color:#7c3aed; box-shadow:0 0 0 3px rgba(124,58,237,.12); }
  .ap-dd-trigger-main { flex:1; min-width:0; display:flex; align-items:center; gap:10px; }
  .ap-dd-trigger-text { min-width:0; }
  .ap-dd-trigger-name { font-weight:700; font-size:13px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
  .ap-dd-trigger-sub { font-size:10.5px; color:#5f6b7a; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
  .ap-dd-chevron { color:#5f6b7a; font-size:12px; transition:transform .15s; }
  .ap-dd.open .ap-dd-chevron { transform:rotate(180deg); }
  .ap-dd-menu { display:none; position:absolute; z-index:999; left:0; right:0; top:calc(100% + 6px); background:#fff; border:1px solid #e6e8ec; border-radius:14px; box-shadow:0 18px 50px rgba(15,23,42,.18); overflow:hidden; }
  .ap-dd.open .ap-dd-menu { display:flex; flex-direction:column; }
  .ap-dd-search-wrap { padding:10px; border-bottom:1px solid #eef0f4; }
  .ap-dd-search { width:100%; border:1px solid #e6e8ec; border-radius:10px; padding:9px 11px; font-size:12.5px; outline:none; }
  .ap-dd-search:focus { border-color:#7c3aed; }
  .ap-dd-list { max-height:400px; overflow-y:auto; padding:6px; }
  .ap-dd-row { display:flex; align-items:flex-start; gap:10px; padding:10px; border-radius:10px; cursor:pointer; border:1px solid transparent; }
  .ap-dd-row:hover { background:#f8f7ff; }
  .ap-dd-row.selected { border-color:#d8c8fb; background:#f5f0ff; }
  .ap-dd-row-main { flex:1; min-width:0; }
  .ap-dd-row-top { display:flex; align-items:center; gap:6px; flex-wrap:wrap; }
  .ap-dd-row-name { font-weight:700; font-size:12.8px; }
  .ap-dd-row-best { font-size:10.5px; color:#5f6b7a; margin-top:1px; }
  .ap-dd-row-check { color:#7c3aed; font-weight:800; font-size:15px; }
  .ap-dd-empty { padding:18px 12px; text-align:center; font-size:12px; color:#5f6b7a; }
  .ap-meta-row { display:flex; flex-wrap:wrap; gap:6px; margin-top:5px; }
  .ap-meta { font-size:10px; color:#5f6b7a; background:#f1f3f7; border-radius:99px; padding:2px 7px; }
  .ap-meta b { color:#111418; }
  .ap-chips { display:flex; flex-wrap:wrap; gap:4px; margin-top:5px; }
  .ap-chip { font-size:9.5px; color:#41556f; background:#eef4ff; border-radius:6px; padding:2px 6px; }
  .ap-detail-head { display:flex; align-items:center; gap:12px; }
  .ap-detail-grid { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:10px; margin-top:12px; }
  @media(min-width:640px){ .ap-detail-grid { grid-template-columns:repeat(3,minmax(0,1fr)); } }
  .ap-detail-cell { background:#f8fafc; border:1px solid #eef0f4; border-radius:10px; padding:8px 10px; }
  .ap-detail-cell .k { font-size:9.5px; text-transform:uppercase; letter-spacing:.07em; color:#5f6b7a; font-weight:700; }
  .ap-detail-cell .v { font-size:11.5px; font-weight:600; margin-top:2px; }
  @media(max-width:640px){
    .ap-dd.open .ap-dd-menu { position:fixed; inset:0; top:0; left:0; right:0; bottom:0; z-index:9998; border-radius:16px 16px 0 0; max-height:100vh; animation:apDdSlideUp .22s ease-out; padding-top:6px; }
    .ap-dd.open .ap-dd-list { max-height:none; flex:1; overflow-y:auto; }
    .ap-dd-menu-head { display:flex; align-items:center; justify-content:space-between; padding:8px 12px 0; font-size:12px; font-weight:700; }
  }
  @media(min-width:641px){ .ap-dd-menu-head { display:none; }
    .ap-dd.open .ap-dd-menu { position:fixed; left:50%; top:50%; right:auto; bottom:auto; transform:translate(-50%,-50%); width:min(560px,calc(100vw - 32px)); max-height:80vh; }
  }
  @keyframes apDdSlideUp { from { transform:translateY(100%); } to { transform:translateY(0); } }
  .ap-ib-overlay { position:fixed; inset:0; z-index:9999; background:#fff; display:flex; flex-direction:column; font-family:Inter,system-ui,sans-serif; }
  .ap-ib-top { display:flex; align-items:center; gap:8px; padding:8px 10px; border-bottom:1px solid #e6e8ec; flex-wrap:wrap; }
  .ap-ib-btn { border:1px solid #e6e8ec; background:#fff; border-radius:8px; padding:6px 9px; font-size:11px; font-weight:600; color:#111418; cursor:pointer; white-space:nowrap; }
  .ap-ib-btn:hover { border-color:#7c3aed; color:#7c3aed; }
  .ap-ib-title { flex:1; min-width:160px; text-align:center; font-size:11.5px; font-weight:700; color:#111418; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
  .ap-ib-progress { height:2px; background:#7c3aed; width:0%; transition:width .4s ease; }
  .ap-ib-progress.indeterminate { width:45%; animation:apIbProgress 1.2s ease-in-out infinite; }
  @keyframes apIbProgress { 0% { margin-left:-45%; } 100% { margin-left:100%; } }
  .ap-ib-body { flex:1; min-height:0; display:flex; flex-direction:column; position:relative; }
  .ap-ib-body iframe { flex:1; width:100%; border:0; min-height:0; background:#fff; }
  .ap-ib-bottom { display:flex; align-items:center; gap:6px; padding:8px 10px; border-top:1px solid #e6e8ec; flex-wrap:wrap; background:#fff; }
  .ap-ib-bottom .ap-ib-btn { flex:1; min-width:120px; text-align:center; padding:9px 8px; }
  .ap-ib-bottom .ap-ib-primary { background:#7c3aed; border-color:#7c3aed; color:#fff; }
  .ap-ib-blocked { flex:1; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:12px; padding:24px; text-align:center; background:#f8fafc; }
  .ap-ib-blocked p { max-width:460px; font-size:13px; line-height:1.6; color:#334155; margin:0; }
  .ap-sheet-backdrop { position:fixed; inset:0; z-index:10000; background:rgba(15,23,42,.55); display:flex; align-items:flex-end; justify-content:center; padding:0; }
  .ap-sheet { width:100%; max-width:520px; background:#fff; border-radius:18px 18px 0 0; padding:18px 16px 22px; box-shadow:0 -12px 40px rgba(0,0,0,.22); animation:apDdSlideUp .2s ease-out; }
  @media(min-width:640px){ .ap-sheet-backdrop { align-items:center; padding:16px; } .ap-sheet { border-radius:18px; } }
  .ap-ib-modal { position:fixed; inset:0; z-index:10001; background:rgba(15,23,42,.55); display:grid; place-items:center; padding:16px; }
  .ap-ib-modal .box { width:100%; max-width:400px; background:#fff; border-radius:16px; padding:18px; }
  .ap-ib-addr { font-family:ui-monospace,Menlo,monospace; font-size:14px; font-weight:700; word-break:break-all; background:#f1f3f7; border-radius:10px; padding:12px; margin:10px 0; }
  .ap-ib-bottom { padding-bottom:calc(8px + env(safe-area-inset-bottom,0px)); }
  .ap-cur-flag { font-size:17px; line-height:1; width:24px; text-align:center; flex:0 0 24px; }
  .ap-cur-row { width:100%; background:transparent; text-align:left; font-family:inherit; }
  .ap-cur-check { width:22px; height:22px; flex:0 0 22px; border:1.5px solid #cbd5e1; border-radius:6px; display:grid; place-items:center; font-size:13px; font-weight:800; color:#fff; background:#fff; }
  .ap-dd-row.selected .ap-cur-check { background:#7c3aed; border-color:#7c3aed; color:#fff; }
  .ap-slip-box { border:1px dashed #c9b8f7; background:#faf8ff; border-radius:14px; padding:14px; margin-top:12px; }
  .ap-slip-preview { max-width:100%; max-height:260px; border-radius:12px; border:1px solid #e6e8ec; margin-top:10px; display:block; }
  .ap-slip-status { border-radius:12px; padding:11px 12px; font-size:12px; line-height:1.55; margin-top:12px; border:1px solid #fde68a; background:#fffbeb; color:#92400e; }
  .ap-slip-status.ok { border-color:#a7f3d0; background:#ecfdf5; color:#065f46; }
  .ap-slip-status.err { border-color:#fecaca; background:#fef2f2; color:#991b1b; }
  /* Fund Account embedded WebView drawer */
  .ap-fund-page { width: 100%; }
  .ap-fund-hero {
    position: relative;
    overflow: hidden;
    max-width: 1160px;
    margin: 0 auto 14px;
    padding: 38px 20px 42px;
    border-radius: 18px;
    text-align: center;
    color: #fff;
    background:
      radial-gradient(48rem 20rem at 85% -20%, rgba(26,109,239,.30), transparent 62%),
      radial-gradient(32rem 18rem at 8% 0%, rgba(124,58,237,.20), transparent 60%),
      #2b2e37;
    box-shadow: 0 18px 44px -34px rgba(15,23,42,.7);
  }
  .ap-fund-hero h1 {
    margin: 0;
    font-family: Poppins, Inter, sans-serif;
    font-size: clamp(26px, 4vw, 38px);
    font-weight: 800;
    letter-spacing: -.02em;
  }
  .ap-fund-hero p {
    max-width: 560px;
    margin: 8px auto 0;
    color: #c7ccd6;
    font-size: 13px;
    line-height: 1.55;
  }
  .ap-fund-shell { max-width: 1160px; margin: 0 auto; }
  @media (max-width: 640px) {
    .ap-fund-hero { padding: 26px 16px 30px; margin-bottom: 12px; border-radius: 14px; }
    .ap-fund-hero p { font-size: 12px; }
  }
  .ap-webview-panel {
    display: flex;
    flex-direction: column;
    width: 100%;
    min-height: 520px;
    max-height: none;
    margin-top: 12px;
    border: 1px solid #e6e8ec;
    border-radius: 18px;
    overflow: visible;
    background: #fff;
    color: #111418;
    font-family: Inter, system-ui, sans-serif;
    box-shadow: 0 1px 2px rgba(16,24,40,.04), 0 22px 55px -34px rgba(16,24,40,.45);
    scroll-margin-top: 76px;
    position: relative;
    isolation: isolate;
  }
  .ap-webview-panel[hidden] { display: none !important; }
  .ap-webview-header {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr) auto;
    align-items: center;
    gap: 14px;
    padding: 14px 18px;
    background: #fff;
    border-bottom: 1px solid #eef0f4;
    color: #111418;
    flex: 0 0 auto;
    position: relative;
    z-index: 3;
  }
  .ap-webview-status {
    flex: 0 0 auto;
    position: relative;
    z-index: 3;
    padding: 9px 14px;
    border-bottom: 1px solid #e6e8ec;
    background: #fef3c7;
    color: #92400e;
    font-size: 12px;
    font-weight: 700;
    line-height: 1.45;
  }
  .ap-webview-status.logged-in { background: #dcfce7; color: #065f46; }
  .ap-webview-status[hidden] { display: none !important; }
  .ap-webview-tools {
    flex: 0 0 auto;
    position: relative;
    z-index: 3;
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 8px 14px;
    border-bottom: 1px solid #e6e8ec;
    background: #fff;
  }
  .ap-webview-tools[hidden] { display: none !important; }
  .ap-webview-tools button {
    flex: 1;
    padding: 9px 12px;
    border: 1px solid #7c3aed;
    border-radius: 9px;
    background: #7c3aed;
    color: #fff;
    font-size: 12px;
    font-weight: 700;
    cursor: pointer;
  }
  .ap-webview-tools button:hover { background: #6d28d9; border-color: #6d28d9; }
  .ap-webview-header h4 {
    margin: 0;
    font-family: Poppins, Inter, sans-serif;
    font-size: 14.5px;
    font-weight: 800;
    color: #111418;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .ap-webview-header .ap-address-bar {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    min-width: 0;
    padding: 7px 10px;
    border: 1px solid #e6e8ec;
    border-radius: 10px;
    background: #f4f5f7;
    color: #5f6b7a;
    font-size: 11px;
  }
  .ap-address-bar .ap-address-label { white-space: nowrap; }
  .ap-webview-header .ap-address-bar code {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    padding: 0;
    border: 0;
    background: transparent;
    color: #111418;
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 11.5px;
    font-weight: 700;
  }
  .ap-webview-header .ap-address-bar button,
  #copy-webview-address {
    flex-shrink: 0;
    padding: 5px 10px;
    border: 0;
    border-radius: 6px;
    background: #2b2e37;
    color: #fff;
    font-size: 10.5px;
    font-weight: 700;
    white-space: nowrap;
    cursor: pointer;
  }
  .ap-webview-header .ap-address-bar button:hover,
  #copy-webview-address:hover { background: #1b2330; }
  #copy-webview-address.copied { background: #16a34a; }
  #close-fund-webview {
    flex-shrink: 0;
    padding: 8px 12px;
    border: 1px solid #e6e8ec;
    border-radius: 9px;
    background: #fff;
    color: #111418;
    font-size: 11.5px;
    font-weight: 700;
    white-space: nowrap;
    cursor: pointer;
  }
  #close-fund-webview:hover { border-color: #cbd5e1; background: #f8fafc; }
  .ap-webview-body {
    flex: 1 1 auto;
    position: relative;
    z-index: 1;
    min-height: 0;
    max-height: none;
    background: #fff;
    overflow-y: auto;
    overflow-x: hidden;
    -webkit-overflow-scrolling: touch;
    overscroll-behavior: contain;
    padding-top: 2px;
    padding-bottom: env(safe-area-inset-bottom, 0px);
    border-radius: 0 0 18px 18px;
  }
  .ap-fund-iframe {
    display: block;
    width: 100%;
    height: clamp(560px, calc(100dvh - 150px), 920px);
    min-height: 560px;
    max-height: none;
    border: 0;
    background: #fff;
    overflow: auto;
  }
  .ap-webview-loading {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 12px;
    min-height: 420px;
    padding: 32px 20px;
    text-align: center;
    color: #5f6b7a;
  }
  .ap-webview-loading strong { color: #111418; font-size: 15px; }
  .ap-webview-loading p { margin: 0; font-size: 12px; }
  .ap-webview-spinner {
    width: 34px;
    height: 34px;
    border: 3px solid #e6e8ec;
    border-top-color: #7c3aed;
    border-radius: 50%;
    animation: apWvSpin .8s linear infinite;
  }
  @keyframes apWvSpin { to { transform: rotate(360deg); } }
  .ap-webview-launch {
    max-width: 620px;
    margin: 0 auto;
    padding: 28px 20px 32px;
    display: flex;
    flex-direction: column;
    gap: 14px;
    color: #111418;
  }
  .ap-webview-launch h3 { margin: 0; font-size: 20px; font-weight: 800; font-family: Poppins, Inter, sans-serif; }
  .ap-webview-launch p { margin: 0; font-size: 12.5px; line-height: 1.6; color: #5f6b7a; }
  .ap-webview-launch .ap-wv-head { display: flex; align-items: flex-start; gap: 12px; text-align: left; }
  .ap-webview-launch .ap-wv-logo {
    width: 50px; height: 50px; flex: 0 0 50px;
    display: grid; place-items: center;
    border-radius: 15px;
    background: #f3e8ff; color: #5b21b6;
    font-size: 18px; font-weight: 800;
  }
  .ap-webview-launch .ap-wv-card { border: 1px solid #e6e8ec; border-radius: 14px; padding: 16px; background: #fafbfc; }
  .ap-webview-launch .ap-wv-card.addr { background: #fff; }
  .ap-webview-launch .ap-wv-card.done { background: #f0fdf4; border-color: #c9ecd9; }
  .ap-webview-launch .ap-wv-step { font-size: 11.5px; font-weight: 700; margin-bottom: 9px; color: #5b21b6; }
  .ap-webview-launch .ap-wv-card.addr .ap-wv-step { color: #111418; }
  .ap-webview-launch .ap-wv-card.done .ap-wv-step { color: #166534; }
  .ap-webview-launch .ap-wv-addr {
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 12px;
    word-break: break-all;
    background: #f8fafc;
    border: 1px solid #e6e8ec;
    border-radius: 10px;
    padding: 10px;
    color: #111418;
  }
  .ap-webview-launch .ap-wv-row { display: flex; gap: 8px; flex-wrap: wrap; margin-top: 10px; }
  .ap-webview-launch .ap-wv-btn {
    flex: 1;
    border: 1px solid #c9b8f7;
    color: #5b21b6;
    background: #faf8ff;
    border-radius: 10px;
    padding: 9px 10px;
    font-size: 11.5px;
    font-weight: 700;
    cursor: pointer;
  }
  .ap-webview-launch .ap-wv-btn:hover { border-color: #7c3aed; }
  .ap-webview-launch .ap-wv-launch-btn {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    width: 100%;
    padding: 13px 16px;
    border-radius: 12px;
    background: #2b2e37;
    color: #fff;
    font-size: 13px;
    font-weight: 700;
    text-decoration: none;
    transition: background .15s;
  }
  .ap-webview-launch .ap-wv-launch-btn:hover { background: #1b2330; color: #fff; }
  .ap-webview-launch .ap-wv-note { font-size: 11px; color: #b45309; margin-top: 8px; }
  @media (max-width: 640px) {
    .ap-webview-panel { min-height: 420px; border-radius: 14px; }
    .ap-webview-header {
      grid-template-columns: minmax(0, 1fr) auto;
      gap: 10px;
      padding: 12px;
    }
    .ap-webview-header h4 { grid-column: 1; grid-row: 1; font-size: 13.5px; }
    #close-fund-webview { grid-column: 2; grid-row: 1; padding: 7px 10px; }
    .ap-webview-header .ap-address-bar {
      grid-column: 1 / -1;
      grid-row: 2;
      justify-content: flex-start;
      flex-wrap: wrap;
      padding: 8px 10px;
      background: #f4f5f7;
    }
    .ap-webview-header .ap-address-bar code { white-space: normal; word-break: break-all; }
    .ap-webview-status { padding: 8px 12px; }
    .ap-webview-tools { padding: 8px 12px; }
    .ap-webview-panel { overflow: visible; max-height: none; }
    .ap-webview-body { min-height: 0; max-height: none; overflow-y: auto; -webkit-overflow-scrolling: touch; overscroll-behavior: contain; border-radius: 0 0 14px 14px; }
    .ap-fund-iframe { height: calc(100dvh - 180px); min-height: 520px; max-height: none; }
    .ap-webview-launch { padding: 20px 14px 24px; }
    .ap-webview-launch .ap-wv-head { flex-direction: column; }
  }
  html.ap-ib-open .apc-launcher, html.ap-ib-open .apc-panel, html.ap-ib-open #zsiq_float,
  html.ap-hide-floating-support .apc-launcher, html.ap-hide-floating-support .apc-panel, html.ap-hide-floating-support #zsiq_float { display:none!important; }
  `;
  document.head.appendChild(st);
}

/* Reusable custom provider dropdown. */
export function createProviderDropdown(host, opts = {}) {
  const state = {
    providers: opts.providers || [],
    value: opts.value || '',
    search: '',
    open: false,
    label: opts.label || '',
    placeholder: opts.placeholder || 'Choose Provider',
    searchPlaceholder: opts.searchPlaceholder || 'Search provider...',
    t: opts.t || ((k) => k),
    allowOther: !!opts.allowOther,
    onChange: opts.onChange || (() => {}),
    disabled: !!opts.disabled,
  };
  injectDepositStyles();
  host.classList.add('ap-dd');
  host.innerHTML = `
    ${state.label ? `<label class="ap-dep-label">${escapeHtml(state.label)}</label>` : ''}
    <button type="button" class="ap-dd-trigger" aria-haspopup="listbox" aria-expanded="false">
      <span class="ap-dd-trigger-main"></span>
      <span class="ap-dd-chevron">▾</span>
    </button>
    <div class="ap-dd-menu" role="dialog">
      <div class="ap-dd-menu-head"><span>${escapeHtml(state.label || state.placeholder)}</span><button type="button" class="ap-ib-btn" data-dd-close>✕</button></div>
      <div class="ap-dd-search-wrap"><input class="ap-dd-search" type="search" placeholder="${escapeAttr(state.searchPlaceholder)}" autocomplete="off" /></div>
      <div class="ap-dd-list" role="listbox"></div>
    </div>`;
  const trigger = host.querySelector('.ap-dd-trigger');
  const triggerMain = host.querySelector('.ap-dd-trigger-main');
  const menu = host.querySelector('.ap-dd-menu');
  const searchEl = host.querySelector('.ap-dd-search');
  const listEl = host.querySelector('.ap-dd-list');

  const selectedProvider = () => state.providers.find((p) => p.id === state.value) || (state.allowOther && state.value === 'other' ? { id: 'other', name: state.t('other') || 'Other', fee: '', best_for: '', methods: [], rating: 0 } : null);

  const renderTrigger = () => {
    const p = selectedProvider();
    if (!p) {
      triggerMain.innerHTML = `<span class="ap-dd-trigger-text"><span class="ap-dd-trigger-sub" style="font-size:12.5px">${escapeHtml(state.placeholder)}</span></span>`;
    } else {
      const sub = p.id === 'other' ? '' : `${p.best_for ? `${p.best_for} · ` : ''}${p.fee || ''}`;
      triggerMain.innerHTML = `${p.id === 'other' ? '' : providerLogoHtml(p, 32)}<span class="ap-dd-trigger-text"><span class="ap-dd-trigger-name">${escapeHtml(p.name)}</span>${sub ? `<span class="ap-dd-trigger-sub">${escapeHtml(sub)}</span>` : ''}</span>`;
    }
  };

  const renderList = () => {
    const q = state.search.trim().toLowerCase();
    let rows = state.providers;
    if (q) {
      const starts = state.providers.filter((p) => String(p.name || '').toLowerCase().startsWith(q));
      if (starts.length) rows = starts;
      else {
        const tokenHit = (p) => String(p.name || '').toLowerCase().split(/[\s/_-]+/).some((w) => w.startsWith(q));
        const byName = state.providers.filter(tokenHit);
        if (byName.length) rows = byName;
        else rows = state.providers.filter((p) => [p.name, p.best_for, p.fee, p.time, p.description, ...(p.methods || [])].join(' ').toLowerCase().includes(q));
      }
    }
    if (!state.providers.length) {
      listEl.innerHTML = `<div class="ap-dd-empty">${escapeHtml(opts.emptyText || 'No provider for this filter. Try All Payment Methods.')}</div>`;
      return;
    }
    if (!rows.length) {
      listEl.innerHTML = `<div class="ap-dd-empty">${escapeHtml(state.t('noSearch') || 'No provider matches your search.')}</div>`;
      return;
    }
    listEl.innerHTML = rows.map((p) => {
      const sel = p.id === state.value;
      const chips = (p.methods || []).slice(0, 4).map((m) => `<span class="ap-chip">${escapeHtml(m)}</span>`).join('');
      return `<div class="ap-dd-row ${sel ? 'selected' : ''}" role="option" aria-selected="${sel}" data-id="${escapeAttr(p.id)}">
        ${providerLogoHtml(p, 34)}
        <div class="ap-dd-row-main">
          <div class="ap-dd-row-top"><span class="ap-dd-row-name">${escapeHtml(p.name)}</span>${p.best_for ? `<span class="ap-meta">${escapeHtml(p.best_for)}</span>` : ''}</div>
          <div class="ap-meta-row"><span class="ap-meta"><b>${escapeHtml(p.fee || '—')}</b></span><span class="ap-meta">⏱ ${escapeHtml(p.time || '—')}</span><span class="ap-meta">★ ${Number(p.rating || 0).toFixed(1)}</span></div>
          <div class="ap-chips">${chips}</div>
        </div>
        <span class="ap-dd-row-check">${sel ? '✓' : ''}</span>
      </div>`;
    }).join('');
    if (state.allowOther) {
      const sel = state.value === 'other';
      listEl.insertAdjacentHTML('beforeend', `<div class="ap-dd-row ${sel ? 'selected' : ''}" role="option" aria-selected="${sel}" data-id="other">
        <span class="ap-plogo-mono" style="width:34px;height:34px;min-width:34px;border-radius:9px;background:#64748b;color:#fff;font-weight:800;font-size:12px;display:inline-grid;place-items:center">?</span>
        <div class="ap-dd-row-main"><div class="ap-dd-row-top"><span class="ap-dd-row-name">${escapeHtml(state.t('other') || 'Other')}</span></div><div class="ap-dd-row-best">${escapeHtml(state.t('other') || 'Other')}</div></div>
        <span class="ap-dd-row-check">${sel ? '✓' : ''}</span>
      </div>`);
    }
  };

  const open = () => {
    if (state.disabled) return;
    state.open = true;
    host.classList.add('open');
    trigger.setAttribute('aria-expanded', 'true');
    renderList();
    setTimeout(() => { try { searchEl.focus(); } catch (_) {} }, 30);
  };
  const close = () => {
    state.open = false;
    host.classList.remove('open');
    trigger.setAttribute('aria-expanded', 'false');
    state.search = '';
    searchEl.value = '';
  };

  trigger.onclick = (e) => { e.stopPropagation(); if (state.open) close(); else open(); };
  searchEl.oninput = () => { state.search = searchEl.value; renderList(); };
  searchEl.onclick = (e) => e.stopPropagation();
  host.querySelector('[data-dd-close]').onclick = (e) => { e.stopPropagation(); close(); };
  listEl.onclick = (e) => {
    const row = e.target.closest('.ap-dd-row');
    if (!row) return;
    const id = row.dataset.id;
    state.value = id;
    renderTrigger();
    close();
    const p = selectedProvider();
    state.onChange(id, p);
  };
  const onDocClick = (e) => { if (state.open && !host.contains(e.target)) close(); };
  const onKey = (e) => { if (e.key === 'Escape' && state.open) { close(); e.stopPropagation(); } };
  document.addEventListener('click', onDocClick);
  document.addEventListener('keydown', onKey);

  renderTrigger();
  return {
    getValue: () => state.value,
    setValue: (v, fire = false) => {
      state.value = v || '';
      renderTrigger();
      renderList();
      if (fire) state.onChange(state.value, selectedProvider());
    },
    setProviders: (list, emptyText) => { state.providers = list || []; if (emptyText) opts.emptyText = emptyText; renderTrigger(); renderList(); },
    setLabel: (label) => { state.label = label; const l = host.querySelector('.ap-dep-label'); if (l) l.textContent = label; },
    setTexts: (t) => { state.t = t || state.t; searchEl.placeholder = state.t('searchProvider') || 'Search provider...'; renderList(); },
    open, close,
    destroy: () => { document.removeEventListener('click', onDocClick); document.removeEventListener('keydown', onKey); host.innerHTML = ''; host.classList.remove('ap-dd', 'open'); },
  };
}

function escapeHtml(s) { return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
function escapeAttr(s) { return escapeHtml(s).replace(/`/g, '&#96;'); }

export async function copyToClipboard(text) {
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) { await navigator.clipboard.writeText(text); return true; }
  } catch (_) {}
  try {
    const ta = document.createElement('textarea');
    ta.value = text; ta.setAttribute('readonly', '');
    ta.style.position = 'fixed'; ta.style.left = '-9999px';
    document.body.appendChild(ta); ta.select();
    const ok = document.execCommand('copy');
    ta.remove();
    return ok;
  } catch (_) { return false; }
}


/* ==========================================================================
   Fund Account embedded WebView drawer
   --------------------------------------------------------------------------
   Renders the panel inside the Fund Account tab so the deposit address stays
   pinned at the top while the user interacts with the exchange below. When
   the app runs inside the /android wrapper, the native overlay WebView
   (window.AssetPulseAndroid.openEmbeddedWebView) is used instead.
   ========================================================================== */
let activeDrawerContext = null;
let activeDrawerProvider = null;
let copyFeedbackTimer = null;

function isNativeExchangeProvider(provider) {
  const id = String((provider && provider.id) || '').toLowerCase();
  if (id === 'bybit' || id === 'bitget' || id === 'binance') return true;
  const rawUrls = [
    provider && provider.website,
    provider && provider.launch_url,
    provider && provider.launchUrl,
    provider && provider.url,
  ].filter(Boolean);
  for (const raw of rawUrls) {
    let host = '';
    try {
      host = new URL(String(raw), typeof location !== 'undefined' ? location.href : 'https://assetpulse-app.pages.dev/').hostname.toLowerCase();
    } catch (_) {}
    if (/(^|\.)(bybit|bitget|binance)\.com$/.test(host)) return true;
  }
  const site = rawUrls.map((u) => String(u)).join(' ').toLowerCase();
  return /(^|[^a-z0-9-])([a-z0-9-]+\.)*(bybit|bitget|binance)\.com([^a-z0-9-]|$)/.test(site);
}

function providerBlocksIframe(provider) {
  const raw = provider && (provider.blocks_iframe !== undefined ? provider.blocks_iframe : provider.blocksIframe);
  if (raw === true || raw === 1 || raw === '1' || raw === 'true' || raw === 'on') return true;
  return isNativeExchangeProvider(provider);
}

const PROVIDER_NETWORK_PROFILES = {
  trc20: {
    key: 'trc20', asset: 'USDT', addressKey: 'walletTrc20',
    alchemy: 'TRX', onramp: 'trc20', transak: 'tron', mercuryo: 'TRON',
    fonbnk: 'TRON', banxa: 'TRON', ramp: 'TRON_USDT', moonpay: 'usdt_trx',
  },
  arb: {
    key: 'arb', asset: 'USDT', addressKey: 'walletArb',
    alchemy: 'ARBITRUM', onramp: 'arb', transak: 'arbitrum', mercuryo: 'ARBITRUM',
    fonbnk: 'ARBITRUM', banxa: 'ARBITRUM', ramp: 'ARBITRUM_USDT', moonpay: 'usdt_arb',
  },
  btc: {
    key: 'btc', asset: 'BTC', addressKey: 'walletBtc',
    alchemy: 'BTC', onramp: 'btc', transak: 'bitcoin', mercuryo: 'BITCOIN',
    fonbnk: 'BITCOIN', banxa: 'BITCOIN', ramp: 'BTC_BTC', moonpay: 'btc',
  },
  solana: {
    key: 'solana', asset: 'USDT', addressKey: 'walletSolana',
    alchemy: 'SOL', onramp: 'sol', transak: 'solana', mercuryo: 'SOLANA',
    fonbnk: 'SOLANA', banxa: 'SOLANA', ramp: 'SOLANA_USDT', moonpay: 'usdt_sol',
  },
};

function providerKind(provider) {
  const p = provider || {};
  const id = String(p.id || '').trim().toLowerCase();
  const known = ['alchemypay', 'onramp', 'transak', 'mercuryo', 'moonpay', 'ramp', 'fonbnk', 'paybis', 'banxa'];
  if (known.includes(id)) return id;
  const raw = [p.website, p.launch_url, p.launchUrl, p.url].filter(Boolean).map(String).join(' ');
  let host = '';
  try {
    host = new URL(String(p.launch_url || p.launchUrl || p.website || p.url || ''), typeof location !== 'undefined' ? location.href : 'https://assetpulse-app.pages.dev/').hostname.toLowerCase();
  } catch (_) {}
  const hay = (host + ' ' + raw).toLowerCase();
  for (const k of known) {
    if (hay.includes(k)) return k;
  }
  if (/alchemy\s*pay/.test(String(p.name || '').toLowerCase())) return 'alchemypay';
  if (/onramp/.test(String(p.name || '').toLowerCase())) return 'onramp';
  return id || 'generic';
}

function normalizeDepositNetwork(network) {
  const n = String(network || 'trc20').trim().toLowerCase();
  if (n === 'arb' || n === 'arbitrum' || n === 'evm' || n === 'erc20') return 'arb';
  if (n === 'btc' || n === 'bitcoin') return 'btc';
  if (n === 'solana' || n === 'sol') return 'solana';
  return 'trc20';
}

function normalizeFiatAmount(value) {
  if (value === undefined || value === null || value === '') return '';
  const n = Number(value);
  if (!Number.isFinite(n) || n <= 0) return '';
  return String(Math.round(n * 100) / 100);
}

export function buildProviderTargetUrl(provider, depositContext = {}) {
  const p = provider || {};
  const ctx = depositContext || {};
  const kind = providerKind(p);
  const netKey = normalizeDepositNetwork(ctx.network);
  const profile = PROVIDER_NETWORK_PROFILES[netKey] || PROVIDER_NETWORK_PROFILES.trc20;
  const address = String(ctx.address || ctx[profile.addressKey] || ctx.walletTrc20 || ctx.walletArb || ctx.walletBtc || ctx.walletSolana || '').trim();
  const fiatCurrency = String(ctx.fiatCurrency || ctx.currency || ctx.fiat || '').trim().toUpperCase();
  const fiatAmount = normalizeFiatAmount(ctx.fiatAmount !== undefined ? ctx.fiatAmount : (ctx.amount !== undefined ? ctx.amount : ctx.amountFiat));
  const lang = String(ctx.lang || '').trim().toLowerCase();
  const origin = (typeof location !== 'undefined' && location.origin && /^https?:\/\//i.test(location.origin))
    ? location.origin
    : 'https://assetpulse-app.pages.dev';
  const asset = profile.asset;
  const raw = String(p.launch_url || p.launchUrl || p.website || p.url || '').trim();

  let url;
  try {
    const fallbackBase = kind === 'onramp' ? 'https://onramp.money/main/buy/' : (kind === 'alchemypay' ? 'https://ramp.alchemypay.org/' : origin + '/');
    url = new URL(raw || fallbackBase, fallbackBase);
  } catch (_) {
    return raw;
  }
  const set = (key, value) => {
    if (value === undefined || value === null || String(value) === '') return;
    url.searchParams.set(key, String(value));
  };

  if (kind === 'alchemypay') {
    const appId = url.searchParams.get('appId') || '';
    const orderNo = 'AP-' + Date.now().toString(36).toUpperCase() + '-' + Math.random().toString(36).slice(2, 8).toUpperCase();
    url = new URL('https://ramp.alchemypay.org/', origin);
    set('crypto', asset);
    set('network', profile.alchemy);
    set('address', address);
    set('fiat', fiatCurrency);
    set('fiatAmount', fiatAmount);
    set('showTable', 'buy');
    /* Compatibility aliases used by some Alchemy Pay embed docs / older widgets. */
    set('cryptoCurrency', asset);
    set('walletAddress', address);
    set('fiatCurrency', fiatCurrency);
    set('merchantOrderNo', orderNo);
    if (appId) set('appId', appId);
    return url.toString();
  }

  if (kind === 'onramp') {
    const appId = url.searchParams.get('appId') || '1';
    url = new URL('https://onramp.money/main/buy/', origin);
    set('appId', appId);
    set('mode', 'embedded');
    set('origin', origin);
    set('appURL', origin + '/');
    set('isRestricted', 'false');
    set('clientHeight', '760');
    set('walletAddress', address);
    set('coinCode', asset.toLowerCase());
    set('network', profile.onramp);
    set('fiatAmount', fiatAmount);
    set('fiatCurrency', fiatCurrency);
    if (lang) set('lang', lang === 'pt' ? 'pt' : lang);
    return url.toString();
  }

  if (kind === 'transak') {
    set('walletAddress', address);
    set('cryptoCurrency', asset);
    set('cryptoCurrencyCode', asset);
    set('network', profile.transak);
    set('fiatAmount', fiatAmount);
    set('fiatCurrency', fiatCurrency);
    set('productsAvailed', 'BUY');
    return url.toString();
  }

  if (kind === 'mercuryo') {
    set('address', address);
    set('currency', asset);
    set('network', profile.mercuryo);
    set('type', 'buy');
    set('fix_type', 'true');
    set('fiat_currency', fiatCurrency);
    set('fiat_amount', fiatAmount);
    set('fiatCurrency', fiatCurrency);
    set('fiatAmount', fiatAmount);
    return url.toString();
  }

  if (kind === 'moonpay') {
    set('walletAddress', address);
    set('currencyCode', profile.moonpay);
    set('defaultCurrencyCode', profile.moonpay);
    if (fiatCurrency) set('baseCurrencyCode', fiatCurrency.toLowerCase());
    set('baseCurrencyAmount', fiatAmount);
    return url.toString();
  }

  if (kind === 'ramp') {
    set('userAddress', address);
    set('asset', profile.ramp);
    set('enabledCryptoAssets', profile.ramp);
    set('outAsset', profile.ramp);
    set('defaultFlow', 'ONRAMP');
    set('enabledFlows', 'ONRAMP');
    set('fiatCurrency', fiatCurrency);
    set('fiatValue', fiatAmount);
    set('amount', fiatAmount);
    return url.toString();
  }

  if (kind === 'fonbnk') {
    set('address', address);
    set('asset', asset);
    set('network', profile.fonbnk);
    if (fiatAmount) { set('amount', fiatAmount); set('currency', 'local'); }
    if (fiatCurrency) set('currencyIsoCode', fiatCurrency);
    if (address) set('freezeWallet', 'true');
    if (fiatAmount) set('freezeAmount', 'true');
    return url.toString();
  }

  if (kind === 'paybis') {
    set('cryptoAddress', address);
    set('walletAddress', address);
    set('currencyCodeFrom', fiatCurrency);
    set('currencyCodeTo', asset);
    set('cryptoCurrency', asset);
    set('amountFrom', fiatAmount);
    set('fiatAmount', fiatAmount);
    set('fiatCurrency', fiatCurrency);
    set('network', profile.mercuryo);
    set('transactionFlow', 'buyCrypto');
    return url.toString();
  }

  if (kind === 'banxa') {
    set('walletAddress', address);
    set('coinType', asset);
    set('fiatType', fiatCurrency);
    set('fiatAmount', fiatAmount);
    set('blockchain', profile.banxa);
    return url.toString();
  }

  if (p.supports_wallet_query && address) {
    set('address', address);
    set('walletAddress', address);
    if (netKey) set('network', netKey);
    set('fiatCurrency', fiatCurrency);
    set('fiatAmount', fiatAmount);
  }
  return url.toString();
}

let fundWebviewSession = 0;
let fundWebviewCleanup = null;

function resetFundWebviewLoading() {
  fundWebviewSession += 1;
  if (typeof fundWebviewCleanup === 'function') {
    try { fundWebviewCleanup(); } catch (_) {}
  }
  fundWebviewCleanup = null;
}

function hideFundWebviewPanel(callNativeClose) {
  resetFundWebviewLoading();
  const panel = document.getElementById('fund-webview-panel');
  const body = document.getElementById('fund-webview-body');
  if (panel) {
    panel.hidden = true;
    panel.style.display = '';
  }
  if (body) body.innerHTML = '';
  const st = document.getElementById('fund-webview-status');
  const stText = document.getElementById('fund-webview-status-text');
  const tl = document.getElementById('fund-webview-tools');
  if (st) st.hidden = true;
  if (stText) stText.textContent = '';
  if (tl) tl.hidden = true;
  try { document.documentElement.classList.remove('ap-ib-open'); } catch (_) {}
  window.__apFundWebviewOpen = false;
  try { document.dispatchEvent(new CustomEvent('ap:internal-browser', { detail: { open: false } })); } catch (_) {}
  if (callNativeClose) {
    try {
      const bridge = window.AssetPulseAndroid;
      if (bridge && typeof bridge.closeEmbeddedWebView === 'function') bridge.closeEmbeddedWebView();
    } catch (_) {}
  }
}

export function closeProviderInTab() {
  window.__apFundWebviewClosed = null;
  hideFundWebviewPanel(true);
  const ctx = activeDrawerContext;
  activeDrawerContext = null;
  activeDrawerProvider = null;
  if (ctx && typeof ctx.onClose === 'function') {
    try { ctx.onClose('back'); } catch (_) {}
  }
}

function nativeProviderBridge() {
  try {
    const b = window.AssetPulseAndroid || window.AndroidBridge || window.apAndroid;
    if (!b) return null;
    if (typeof b.openEmbeddedWebView === 'function') return { bridge: b, mode: 'embedded' };
    if (typeof b.openInternalBrowser === 'function') return { bridge: b, mode: 'internal' };
  } catch (_) {}
  return null;
}

function openLegacyNativeBrowser(bridge, p, targetUrl, providerName, ctx, t) {
  const trc20 = String(ctx.walletTrc20 || (ctx.network !== 'arb' && ctx.network !== 'btc' && ctx.network !== 'solana' ? ctx.address : '') || '').trim();
  const arb = String(ctx.walletArb || (ctx.network === 'arb' || ctx.network === 'evm' ? ctx.address : '') || '').trim();
  const btc = String(ctx.walletBtc || (ctx.network === 'btc' ? ctx.address : '') || '').trim();
  const sol = String(ctx.walletSolana || (ctx.network === 'solana' ? ctx.address : '') || '').trim();
  const network = ctx.network === 'btc' ? 'btc' : (ctx.network === 'arb' ? 'arb' : (ctx.network === 'solana' && sol ? 'solana' : 'trc20'));
  window.__apInternalBrowserClosed = (result) => {
    window.__apInternalBrowserClosed = null;
    hideFundWebviewPanel(false);
    const prev = activeDrawerContext;
    const used = activeDrawerProvider || p;
    activeDrawerContext = null;
    activeDrawerProvider = null;
    if (result === 'sent') {
      if (prev && typeof prev.onSent === 'function') { try { prev.onSent(used); } catch (_) {} }
    } else if (prev && typeof prev.onClose === 'function') {
      try { prev.onClose(result || 'back'); } catch (_) {}
    }
  };
  try {
    const out = bridge.openInternalBrowser(targetUrl, providerName, String(p.id || ''), trc20, arb, sol, network);
    if (out && typeof out.catch === 'function') out.catch(() => {});
    return true;
  } catch (_) {
    window.__apInternalBrowserClosed = null;
    return false;
  }
}

export function openProviderInTab(provider, depositContext = {}) {
  injectDepositStyles();
  const p = provider || {};
  const ctx = depositContext || {};
  const lang = ctx.lang || 'en';
  const t = (k, vars) => tDep(lang, k, vars || {});
  const providerName = p.name || p.id || 'Exchange';
  const address = String(ctx.address || '').trim();
  const network = ctx.network || 'trc20';
  const networkLabel = network === 'btc' ? t('networkBtc') : (network === 'arb' ? t('networkArb') : (network === 'solana' ? t('networkSolana') : t('networkTrc20')));
  const targetUrl = buildProviderTargetUrl(p, { ...ctx, address, network });
  const launchLabel = String(p.launch_label || p.launchLabel || '').trim() || `Continue to ${providerName}`;

  const panel = document.getElementById('fund-webview-panel');
  const body = document.getElementById('fund-webview-body');
  const titleEl = document.getElementById('fund-webview-title');
  const addrEl = document.getElementById('fund-webview-address');
  const copyBtn = document.getElementById('copy-webview-address');
  const closeBtn = document.getElementById('close-fund-webview');
  const statusEl = document.getElementById('fund-webview-status');
  const statusTextEl = document.getElementById('fund-webview-status-text');
  const toolsEl = document.getElementById('fund-webview-tools');
  const loggedInBtn = document.getElementById('fund-webview-logged-in');
  resetFundWebviewLoading();
  const session = fundWebviewSession;
  const coin = network === 'btc' ? 'BTC' : 'USDT';
  const providerKey = [p.id, p.name, p.website, p.launch_url].join(' ').toLowerCase();
  const isLoginWatchedProvider = providerKey.includes('bitget') || providerKey.includes('bybit');
  const setWebStatus = (text, loggedIn) => {
    if (!statusEl || !statusTextEl) return;
    if (!text) { statusEl.hidden = true; statusTextEl.textContent = ''; return; }
    statusEl.hidden = false;
    statusTextEl.textContent = text;
    statusEl.classList.toggle('logged-in', !!loggedIn);
  };
  if (!panel || !body) {
    /* Stay inside the AssetPulse tab: never escape to a new window/popup. */
    return null;
  }

  activeDrawerContext = ctx;
  activeDrawerProvider = p;
  if (titleEl) titleEl.textContent = providerName;
  if (addrEl) addrEl.textContent = address || '—';
  if (toolsEl) toolsEl.hidden = !isLoginWatchedProvider;
  if (isLoginWatchedProvider) {
    setWebStatus('Please login to ' + providerName, false);
  } else {
    setWebStatus('', false);
  }
  if (loggedInBtn) {
    loggedInBtn.textContent = "[I'm Logged In]";
    loggedInBtn.onclick = () => {
      setWebStatus("✅ You're logged in on " + providerName + ' - Now buy ' + coin, true);
      const nb = isNativeExchangeProvider(p) ? nativeProviderBridge() : null;
      if (nb && nb.mode === 'embedded' && typeof nb.bridge.markProviderLoggedIn === 'function') {
        try { nb.bridge.markProviderLoggedIn(providerName, coin); } catch (_) {}
      }
    };
  }
  if (copyBtn) {
    copyBtn.textContent = 'Copy';
    copyBtn.classList.remove('copied');
    copyBtn.onclick = async () => {
      const current = String((addrEl && addrEl.textContent) || address || '').trim();
      if (!current || current === '—') return;
      const ok = await copyToClipboard(current);
      if (window.APToast) { try { window.APToast(ok ? t('copied') : t('copyFailed'), ok ? 'ok' : 'err'); } catch (_) {} }
      copyBtn.textContent = ok ? '✓ Copied' : 'Copy failed';
      copyBtn.classList.toggle('copied', ok);
      clearTimeout(copyFeedbackTimer);
      copyFeedbackTimer = setTimeout(() => {
        copyBtn.textContent = 'Copy';
        copyBtn.classList.remove('copied');
      }, 1800);
    };
  }
  if (closeBtn) closeBtn.onclick = () => {
    /* Closing the exchange window returns the investor to the payment-slip
       verification section so they can upload proof after paying. */
    try { finish(); } catch (_) { closeProviderInTab(); }
  };

  panel.hidden = false;
  panel.style.display = 'flex';
  window.__apFundWebviewOpen = true;
  try { document.documentElement.classList.add('ap-ib-open'); } catch (_) {}
  try { document.dispatchEvent(new CustomEvent('ap:internal-browser', { detail: { open: true } })); } catch (_) {}
  try { panel.scrollIntoView({ block: 'start', behavior: 'smooth' }); } catch (_) {}

  const finish = () => {
    const used = activeDrawerProvider || p;
    hideFundWebviewPanel(false);
    window.__apFundWebviewClosed = null;
    activeDrawerContext = null;
    activeDrawerProvider = null;
    if (typeof ctx.onSent === 'function') {
      try { ctx.onSent(used); } catch (_) {}
    }
  };

  /* Android wrapper: only Bybit/Bitget/Binance use the native embedded WebView.
     Every other provider (Onramp, Alchemy Pay, etc.) stays in the AssetPulse
     in-tab panel (#fund-webview-panel iframe / launch card). Older installed
     APKs only expose openInternalBrowser — use it for exchanges too. */
  const native = isNativeExchangeProvider(p) ? nativeProviderBridge() : null;
  if (native) {
    body.innerHTML = `<div class="ap-webview-loading" role="status" aria-live="polite">
      <div class="ap-webview-spinner" aria-hidden="true"></div>
      <strong>${escapeHtml(providerName)}</strong>
      <p>Opening secure checkout…</p>
    </div>`;
    if (native.mode === 'embedded') {
      window.__apFundWebviewClosed = (result) => {
        window.__apFundWebviewClosed = null;
        if (result === 'sent') finish();
        else {
          hideFundWebviewPanel(false);
          const prev = activeDrawerContext;
          activeDrawerContext = null;
          activeDrawerProvider = null;
          if (prev && typeof prev.onClose === 'function') { try { prev.onClose(result || 'back'); } catch (_) {} }
        }
      };
      try {
        native.bridge.openEmbeddedWebView(targetUrl, providerName, coin, address);
        return { panel, close: closeProviderInTab, finish };
      } catch (_) {
        window.__apFundWebviewClosed = null;
      }
    } else if (openLegacyNativeBrowser(native.bridge, p, targetUrl, providerName, ctx, t)) {
      return { panel, close: closeProviderInTab, finish };
    }
  }

  const renderLaunchFallback = () => {
    body.innerHTML = `<div class="ap-webview-launch">
      <div class="ap-wv-head">
        <div class="ap-wv-logo" aria-hidden="true">${escapeHtml(providerName.slice(0, 2).toUpperCase())}</div>
        <div>
          <h3>${escapeHtml(t('launchCardTitle', { provider: providerName }))}</h3>
          <p>${escapeHtml(t('launchCardBody'))}</p>
        </div>
      </div>
      <div class="ap-wv-card">
        <div class="ap-wv-step">${escapeHtml(t('launchStepOne'))}</div>
        <button type="button" class="ap-wv-launch-btn" data-wv-launch>${escapeHtml(launchLabel)} ↗</button>
        <div data-wv-launch-note style="display:none;margin-top:8px;font-size:11px;color:#b45309"></div>
      </div>
      <div class="ap-wv-card addr">
        <div class="ap-wv-step">${escapeHtml(t('launchStepTwo'))}</div>
        <p style="margin-bottom:8px">${escapeHtml(t('copyAdminAddressFirst', { provider: providerName }))}</p>
        <div style="font-size:10px;text-transform:uppercase;letter-spacing:.06em;font-weight:700;color:#5f6b7a;margin-bottom:4px">${escapeHtml(t('walletAddressLabel'))} · ${escapeHtml(networkLabel)}</div>
        <div class="ap-wv-addr" data-wv-addr>${escapeHtml(address || '—')}</div>
        <div class="ap-wv-row">
          <button type="button" class="ap-wv-btn" data-wv-copy>${escapeHtml(t('copyAddress'))}</button>
        </div>
      </div>
      <div class="ap-wv-card done">
        <div class="ap-wv-step">${escapeHtml(t('launchStepThree'))}</div>
        <button type="button" class="ap-dep-purple" data-wv-done style="background:#16a34a">${escapeHtml(t('doneUploadSlip'))}</button>
      </div>
      <div class="ap-dep-warn">${escapeHtml(t('adminWarning'))}</div>
    </div>`;
    const launchLink = body.querySelector('[data-wv-launch]');
    if (launchLink) launchLink.onclick = (ev) => {
      const nb = isNativeExchangeProvider(p) ? nativeProviderBridge() : null;
      if (nb) {
        ev.preventDefault();
        if (nb.mode === 'embedded') {
          try { nb.bridge.openEmbeddedWebView(targetUrl, providerName, coin, address); return; } catch (_) {}
        }
        openLegacyNativeBrowser(nb.bridge, p, targetUrl, providerName, ctx, t);
        return;
      }
      /* Sized companion browser window beside AssetPulse; no app-install redirect. */
      ev.preventDefault();
      let win = null;
      try {
        win = window.open(targetUrl, 'ap_companion_' + String(p.id || 'provider'), 'width=520,height=780,menubar=no,toolbar=no,location=yes,resizable=yes,scrollbars=yes');
      } catch (_) { win = null; }
      const note = body.querySelector('[data-wv-launch-note]');
      if (win) {
        try { win.opener = window; win.focus(); } catch (_) {}
        if (note) note.style.display = 'none';
      } else if (note) {
        note.textContent = t('companionBlocked');
        note.style.display = 'block';
      }
    };
    const copy = body.querySelector('[data-wv-copy]');
    if (copy) copy.onclick = async () => {
      const ok = await copyToClipboard(address);
      if (window.APToast) { try { window.APToast(ok ? t('copied') : t('copyFailed'), ok ? 'ok' : 'err'); } catch (_) {} }
      copy.textContent = ok ? '✓ ' + t('copied') : t('copyAddress');
      copy.classList.toggle('copied', ok);
    };
    const done = body.querySelector('[data-wv-done]');
    if (done) done.onclick = finish;
  };

  if (providerBlocksIframe(p)) {
    renderLaunchFallback();
    return { panel, close: closeProviderInTab, finish };
  }

  /* Full buy-and-send flow stays inside this in-tab iframe. No
     allow-top-navigation* so a provider cannot navigate the AssetPulse tab
     away; allow-popups is kept for 3DS/KYC popups, allow-forms/scripts/
     same-origin and payment/clipboard permissions for the widget itself. */
  body.innerHTML = `<iframe class="ap-fund-iframe" src="${escapeHtml(targetUrl)}" title="${escapeHtml(providerName)}" allow="clipboard-read; clipboard-write; camera; microphone; payment; geolocation" allowfullscreen sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-modals allow-downloads"></iframe>`;
  const frameEl = body.querySelector('iframe');
  if (frameEl) {
    let loaded = false;
    let loadTimer = null;
    let postLoadTimer = null;
    const loadingText = providerName + ' is still loading…';
    const clearLoadingNotice = () => {
      if (session !== fundWebviewSession) return;
      if (loadTimer) { clearTimeout(loadTimer); loadTimer = null; }
      if (statusEl && statusTextEl && statusTextEl.textContent === loadingText) {
        setWebStatus('', false);
      }
    };
    const onFrameLoad = () => {
      if (session !== fundWebviewSession) return;
      loaded = true;
      clearLoadingNotice();
      /* Some widgets paint their first real screen just after the iframe
         load event; re-check shortly after so the notice can never stick. */
      if (postLoadTimer) clearTimeout(postLoadTimer);
      postLoadTimer = setTimeout(clearLoadingNotice, 350);
    };
    frameEl.addEventListener('load', onFrameLoad);
    /* Keep the iframe mounted even if a widget is slow: never swap an
       embeddable on-ramp provider to a companion window/launch card. */
    loadTimer = setTimeout(() => {
      if (session !== fundWebviewSession) return;
      if (!loaded && window.__apFundWebviewOpen && !isLoginWatchedProvider) {
        setWebStatus(loadingText, false);
      }
    }, 8000);
    fundWebviewCleanup = () => {
      if (loadTimer) { clearTimeout(loadTimer); loadTimer = null; }
      if (postLoadTimer) { clearTimeout(postLoadTimer); postLoadTimer = null; }
      frameEl.removeEventListener('load', onFrameLoad);
    };
  }
  return { panel, close: closeProviderInTab, finish };
}

/* Backwards-compatible wrapper for older callers that pass an options object. */
export function openFundWebview(opts = {}) {
  return openProviderInTab(opts.provider || {}, opts);
}
