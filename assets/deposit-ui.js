export const PROVIDER_DEFAULTS=[{id:"fonbnk",name:"Fonbnk",logo:"https://www.google.com/s2/favicons?sz=64&domain=fonbnk.com",website:"https://pay.fonbnk.com",best_for:"NGN Bank, BRL Pix, Airtime",fee:"~1%",fee_detail:"",time:"1-5 mins",methods:["Bank","Pix","Mobile Money"],countries:["NG","BR"],enabled:!0,order:1,order_br:1,order_ng:1,rating:4.8,description:"Fast local bank, Pix and mobile money checkout with low fees.",warning:"",supports_wallet_query:!0,supports_pix_br:!0},{id:"moonpay",name:"MoonPay",logo:"https://www.google.com/s2/favicons?sz=64&domain=moonpay.com",website:"https://buy.moonpay.com",best_for:"Card, Apple Pay",fee:"~4%",fee_detail:"",time:"2-5 mins",methods:["Card","Apple Pay","Google Pay"],countries:["All"],enabled:!0,order:2,order_br:5,order_ng:4,rating:4.5,description:"Global card and wallet checkout for buying crypto quickly.",warning:"",supports_wallet_query:!0,supports_pix_br:!1},{id:"transak",name:"Transak",logo:"https://www.google.com/s2/favicons?sz=64&domain=transak.com",website:"https://global.transak.com",best_for:"Bank, Card",fee:"~2%",fee_detail:"",time:"3-10 mins",methods:["Bank","Card"],countries:["All"],enabled:!0,order:3,order_br:4,order_ng:2,rating:4.6,description:"Bank transfer and card purchases in 150+ countries.",warning:"",supports_wallet_query:!0,supports_pix_br:!0},{id:"ramp",name:"Ramp Network",logo:"https://www.google.com/s2/favicons?sz=64&domain=ramp.network",website:"https://app.ramp.network",best_for:"EU/US Card",fee:"~2.9%",fee_detail:"",time:"2-5 mins",methods:["Card","Bank"],countries:["Other"],enabled:!0,order:4,order_br:9,order_ng:9,rating:4.6,description:"Card and bank checkout for EU and US customers.",warning:"",supports_wallet_query:!0,supports_pix_br:!1},{id:"mercuryo",name:"Mercuryo",logo:"https://www.google.com/s2/favicons?sz=64&domain=mercuryo.io",website:"https://exchange.mercuryo.io",best_for:"Apple Pay, Card",fee:"~3.5%",fee_detail:"",time:"2-5 mins",methods:["Card","Apple Pay"],countries:["All"],enabled:!0,order:5,order_br:6,order_ng:5,rating:4.4,description:"Apple Pay and card checkout with fast delivery.",warning:"",supports_wallet_query:!0,supports_pix_br:!1},{id:"banxa",name:"Banxa",logo:"https://www.google.com/s2/favicons?sz=64&domain=banxa.com",website:"https://checkout.banxa.com",best_for:"Bank, Card",fee:"~3%",fee_detail:"",time:"5-10 mins",methods:["Bank","Card"],countries:["All"],enabled:!1,order:6,order_br:8,order_ng:8,rating:4.3,description:"Bank and card purchases with global coverage.",warning:"",supports_wallet_query:!0,supports_pix_br:!1},{id:"alchemypay",name:"Alchemy Pay",logo:"https://www.google.com/s2/favicons?sz=64&domain=alchemypay.org",website:"https://ramp.alchemypay.org",launch_url:"https://ramp.alchemypay.org",launch_label:"Continue with Alchemy Pay",best_for:"Pix, LatAm Card",fee:"~2%",fee_detail:"",time:"2-5 mins",methods:["Pix","Card"],countries:["All"],enabled:!0,order:7,order_br:3,order_ng:9,rating:4.5,description:"Pix and Latin America card checkout.",warning:"",supports_wallet_query:!0,supports_pix_br:!0},{id:"paybis",name:"Paybis",logo:"https://www.google.com/s2/favicons?sz=64&domain=paybis.com",website:"https://paybis.com",best_for:"Brazil Pix + Card, First Purchase 0% Fee",fee:"Card ~6% / Pix ~1%",fee_detail:"Card 1.49% + 4.5-8.5% processing; Bank/Pix ~0.99% + network",time:"2-15 mins",methods:["Pix","Card","Bank Transfer","Apple Pay","Google Pay"],countries:["NG","BR","All"],enabled:!0,order:8,order_br:2,order_ng:3,rating:4.7,description:"Buy with Pix or Card. First card purchase 0% service fee. KYC 2.5 mins.",warning:"Paybis may not be available in all Brazil regions. If Paybis blocks you, go Back to Providers and choose Fonbnk for Pix.",supports_wallet_query:!1,supports_pix_br:!0},{id:"bybit",name:"Bybit",type:"offramp",logo:"https://www.google.com/s2/favicons?sz=64&domain=bybit.com",website:"https://www.bybit.com",launch_url:"https://www.bybit.com/en/register",launch_label:"Continue to Bybit Web",best_for:"P2P, Card, Bank Transfer",fee:"P2P fees vary",fee_detail:"Buy crypto via Bybit P2P or card and withdraw to the AssetPulse address.",time:"5-15 mins",methods:["P2P","Bank Transfer","Card"],countries:["All"],enabled:!0,order:9,order_br:10,order_ng:10,rating:4.6,description:"Buy USDT on Bybit and send it to the AssetPulse admin wallet address.",warning:"",supports_wallet_query:!1,supports_pix_br:!1,blocks_iframe:!0},{id:"bitget",name:"Bitget",type:"offramp",logo:"https://www.google.com/s2/favicons?sz=64&domain=bitget.com",website:"https://www.bitget.com",launch_url:"https://www.bitget.com/register",launch_label:"Continue to Bitget P2P Web",best_for:"P2P, Card, Bank Transfer",fee:"P2P fees vary",fee_detail:"Buy crypto via Bitget P2P or card and withdraw to the AssetPulse address.",time:"5-15 mins",methods:["P2P","Bank Transfer","Card"],countries:["All"],enabled:!0,order:10,order_br:11,order_ng:11,rating:4.6,description:"Buy USDT on Bitget and send it to the AssetPulse admin wallet address.",warning:"",supports_wallet_query:!1,supports_pix_br:!1,blocks_iframe:!0},{id:"binance",name:"Binance",type:"offramp",logo:"https://www.google.com/s2/favicons?sz=64&domain=binance.com",website:"https://www.binance.com",launch_url:"https://www.binance.com/en/register",launch_label:"Continue to Binance Web",best_for:"P2P, Card, Bank Transfer",fee:"P2P fees vary",fee_detail:"Buy crypto via Binance P2P, card or bank transfer and withdraw to the AssetPulse address.",time:"5-15 mins",methods:["P2P","Bank Transfer","Card"],countries:["All"],enabled:!0,order:11,order_br:12,order_ng:12,rating:4.7,description:"Buy USDT on Binance and send it to the AssetPulse admin wallet address.",warning:"",supports_wallet_query:!1,supports_pix_br:!1,blocks_iframe:!0},{id:"onramp",name:"Onramp",logo:"https://www.google.com/s2/favicons?sz=64&domain=onramp.money",website:"https://onramp.money/main/buy/?appId=1&mode=embedded&isRestricted=false",launch_url:"https://onramp.money/main/buy/?appId=1&mode=embedded&isRestricted=false",launch_label:"Continue with Onramp",best_for:"BRL Pix, NGN Bank, UPI, Mobile Money",fee:"~1-3%",fee_detail:"Fee shown in quote before pay. Varies by rail.",time:"2-10 mins",methods:["Pix","Bank Transfer","UPI","Mobile Money"],countries:["All"],enabled:!0,order:12,order_br:13,order_ng:13,rating:4.5,description:"Buy USDT with Pix, bank transfer, UPI or mobile money on Onramp Money. 75+ countries, 480+ tokens. Pay in local currency, USDT is sent directly to AssetPulse Admin wallet. No exchange account needed.",warning:"",supports_wallet_query:!0,supports_pix_br:!0}],DEPOSIT_I18N={en:{title:"Fund Your AssetPulse Account",subtitle:"Choose a provider below. You will sign up on the provider, verify your ID on the provider, buy crypto with Bank / Card / Pix, then send it to AssetPulse.",country:"Country",paymentMethod:"Payment Method",chooseProvider:"Choose Provider",searchProvider:"Search provider...",noProvider:"No provider for this filter. Try All Payment Methods.",noSearch:"No provider matches your search.",continueWith:"Continue with {provider} \u2192",payWithPix:"Pay with Pix",withdrawTo:"Withdraw to AssetPulse",copyAddress:"Copy Address",adminWarning:"Always copy Admin Address from AssetPulse Bottom Sheet. Do not type it manually.",disclaimer:"AssetPulse does not process payments. Payments, KYC, and crypto purchases are handled directly by the provider you choose (Fonbnk, MoonPay, Transak, Ramp, Mercuryo, Banxa, Alchemy Pay, Paybis). AssetPulse only receives your crypto at the address shown. Never send crypto to any other address.",bestFor:"Best for",fee:"Fee",time:"Time",rating:"Rating",methods:"Payment methods",countries:"Countries",allMethods:"All",bankTransfer:"Bank Transfer",card:"Card",pix:"Pix",all:"All",verifyTitle:"Did you send your crypto?",providerUsed:"Provider Used",amountSent:"Amount Sent (USDT)",txHash:"Transaction Hash (TX ID)",submitVerification:"Submit payment slip",retry:"Retry",pendingMsg:"TX not found yet, wait 2 mins and tap Retry.",paymentSlipLabel:"Payment slip (image or PDF)",paymentSlipChoose:"Upload payment slip",paymentSlipHint:"PNG, JPG, WebP or PDF, up to 10 MB. Upload a clear screenshot or receipt of the payment showing the amount you sent.",paymentSlipBadType:"Upload an image (PNG, JPG, WebP) or a PDF of the payment slip.",paymentSlipTooLarge:"That file is too large \u2014 keep the payment slip under 10 MB.",paymentSlipReadError:"Could not read that file. Please choose another.",paymentSlipRequired:"Upload your payment slip first.",paymentSlipSubmitting:"Uploading your payment slip\u2026",paymentSlipSubmittedTitle:"Payment slip received \u2014 pending admin approval",paymentSlipSubmitted:"Your payment slip for {amount} via {provider} was sent to the AssetPulse admin team.",paymentSlipPending:"No transaction hash is needed. An admin reviews the slip and credits your deposit balance once approved \u2014 you will get a notification.",paymentSlipSubmittedBtn:"Pending admin approval",backToProviders:"Back to Providers",backToDeposit:"\u2190 Back to providers",recentDeposits:"Recent deposits",other:"Other",sendUsdtTo:"Send your USDT to this address:",network:"Network: USDT TRC20 (Tron)",sendOnlyWarning:"Send ONLY USDT on TRC20 (Tron), not another network, or funds will be lost.",networkTrc20:"USDT \xB7 TRC20 (Tron) \u2014 default",networkArb:"USDT \xB7 Arbitrum One (ARB) \u2014 backup",networkBtc:"Bitcoin (BTC) \u2014 backup",networkSolana:"USDT \xB7 Solana (SOL) \u2014 optional",networkTrc20Short:"TRC20",networkArbShort:"ARB",networkBtcShort:"BTC",networkSolanaShort:"Solana",networkTrc20Note:"TRC20 (Tron) is the primary network. Use Arbitrum only as a backup if TRC20 is unavailable.",networkArbNote:"Arbitrum One is the backup network \u2014 use TRC20 (Tron) by default.",networkBtcNote:"Bitcoin is a backup network \u2014 use TRC20 (Tron) by default.",networkSolanaNote:"Solana is optional \u2014 use TRC20 (Tron) by default.",sendOnlyWarningTrc20:"Send ONLY USDT on TRC20 (Tron), not another network, or funds will be lost.",sendOnlyWarningArb:"Send ONLY USDT on Arbitrum One (ARB), not another network, or funds will be lost.",sendOnlyWarningBtc:"Send ONLY Bitcoin (BTC) on the Bitcoin network, not another network, or funds will be lost.",sendOnlyWarningSolana:"Send ONLY USDT on Solana (SOL), not another network, or funds will be lost.",copyForProviderTrc20:"Copy for provider \u2014 paste this address as the USDT (TRC20 / Tron) payout wallet inside {provider}.",copyForProviderArb:"Copy for provider \u2014 paste this address as the USDT (Arbitrum One) payout wallet inside {provider}.",copyForProviderBtc:"Copy for provider \u2014 paste this address as the Bitcoin (BTC) payout wallet inside {provider}.",copyForProviderSolana:"Copy for provider \u2014 paste this address as the USDT (Solana) payout wallet inside {provider}.",networkLabel:"Network",secureWallet:"AssetPulse Secure Wallet",copyForProvider:"Copy for provider \u2014 paste this address as the USDT (TRC20 / Tron) payout wallet inside {provider}.",backToProvidersBar:"\u2190 Back to Providers",secureCheckout:"\u{1F512} Secure Checkout - AssetPulse - Buying on {provider}",backToAssetPulse:"\u2715 Back to AssetPulse",showAdminAddress:"Show Admin Address - Copy",needHelp:"Need Help?",iHaveSent:"I Have Sent - Verify Deposit",leaveTitle:"Leave secure checkout?",leaveBody:"Leave secure checkout? Your progress on {provider} stays in your provider account.",cancel:"Cancel",confirm:"Confirm",embeddedBlocked:"This provider blocks embedding in a web page. Open this checkout in the AssetPulse mobile app, or tap Retry. Your AssetPulse session stays open.",openProviderWindow:"Open {provider} in a new window",launchCardTitle:"Continue on {provider}",launchCardBody:"This exchange blocks in-app embedding, so it opens in a sized companion browser window right beside AssetPulse.",copyAdminAddressFirst:"Copy your AssetPulse admin wallet address before you withdraw from {provider}.",doneUploadSlip:"Done \u2014 Upload Payment Slip",companionBlocked:"The companion window was blocked. Tap the button again or allow pop-ups for this site.",walletAddressLabel:"AssetPulse admin wallet address",launchStepOne:"1. Open the exchange in the companion window and buy USDT.",launchStepTwo:"2. Withdraw USDT to the AssetPulse admin address below.",launchStepThree:"3. Come back and upload your payment slip.",copy:"Copy",copied:"Copied.",copyFailed:"Copy failed \u2014 press and hold the address to copy it.",verifiedTitle:"Deposit verified and credited",failedTitle:"Verification failed",pendingTitle:"Verification pending",status:"Status",payWithBank:"Pay with Bank Transfer",cryptoDepositBtn:"I will send with crypto deposit",cryptoSlipTitle:"Crypto deposit \u2014 upload payment slip",cryptoSlipIntro:"Send USDT to the AssetPulse wallet address shown above, then upload a clear picture of your payment or payment slip. We scan it automatically to read the exact amount you sent.",cryptoSlipNetwork:"Network used",cryptoSlipUpload:"Upload payment slip",cryptoSlipChoose:"Choose picture",cryptoSlipSubmit:"Upload slip for confirmation",cryptoSlipScanning:"Scanning your payment slip for the amount\u2026",cryptoSlipNeedClear:"We could not see the deposit amount in that picture. Please upload a clearer picture that clearly shows the amount you sent.",cryptoSlipPending:"Payment slip received. We detected {amount} USDT sent. Your deposit is waiting for admin approval, then the exact amount will be credited to your balance.",cryptoSlipRejected:"This payment slip was declined. {reason}",cryptoSlipApproved:"Approved and credited: {amount} USDT was added to your balance.",cryptoSlipFileHint:"PNG, JPG or WebP. Make sure the amount is clearly visible.",cryptoSlipDetected:"Detected amount: {amount} USDT",cryptoSlipDetectedLabel:"Amount detected (USDT)",cryptoSlipDetecting:"Reading the amount on your payment slip\u2026",cryptoSlipScanFailed:"We could not read the amount from that picture right now. Please try again or upload a clearer picture."},pt:{title:"Financie sua conta AssetPulse",subtitle:"Escolha um provedor abaixo. Voc\xEA se cadastra no provedor, verifica sua identidade no provedor, compra cripto com Bank / Card / Pix e envia para a AssetPulse.",country:"Pa\xEDs",paymentMethod:"M\xE9todo de pagamento",chooseProvider:"Escolher Provedor",searchProvider:"Buscar provedor...",noProvider:"Nenhum provedor para este filtro. Tente Todos os M\xE9todos de Pagamento.",noSearch:"Nenhum provedor encontrado na busca.",continueWith:"Continuar com {provider} \u2192",payWithPix:"Pagar com Pix",withdrawTo:"Sacar para AssetPulse",copyAddress:"Copiar Endere\xE7o",adminWarning:"Sempre copie o Endere\xE7o Admin do Bottom Sheet da AssetPulse. N\xE3o digite manualmente.",disclaimer:"A AssetPulse n\xE3o processa pagamentos. Pagamentos, KYC e compras de cripto s\xE3o feitos diretamente pelo provedor escolhido (Fonbnk, MoonPay, Transak, Ramp, Mercuryo, Banxa, Alchemy Pay, Paybis). A AssetPulse s\xF3 recebe sua cripto no endere\xE7o exibido. Nunca envie cripto para outro endere\xE7o.",bestFor:"Melhor para",fee:"Taxa",time:"Tempo",rating:"Avalia\xE7\xE3o",methods:"M\xE9todos de pagamento",countries:"Pa\xEDses",allMethods:"Todos",bankTransfer:"Transfer\xEAncia Banc\xE1ria",card:"Cart\xE3o",pix:"Pix",all:"Todos",verifyTitle:"Voc\xEA enviou sua cripto?",providerUsed:"Provedor usado",amountSent:"Valor enviado (USDT)",txHash:"Hash da transa\xE7\xE3o (TX ID)",submitVerification:"Enviar comprovante",retry:"Tentar novamente",pendingMsg:"TX ainda n\xE3o encontrada, aguarde 2 minutos e toque em Tentar novamente.",paymentSlipLabel:"Comprovante de pagamento (imagem ou PDF)",paymentSlipChoose:"Enviar comprovante",paymentSlipHint:"PNG, JPG, WebP ou PDF, at\xE9 10 MB. Envie uma captura ou recibo n\xEDtido do pagamento mostrando o valor enviado.",paymentSlipBadType:"Envie uma imagem (PNG, JPG, WebP) ou um PDF do comprovante.",paymentSlipTooLarge:"Arquivo muito grande \u2014 o comprovante deve ter at\xE9 10 MB.",paymentSlipReadError:"N\xE3o foi poss\xEDvel ler o arquivo. Escolha outro.",paymentSlipRequired:"Envie primeiro o comprovante de pagamento.",paymentSlipSubmitting:"Enviando seu comprovante\u2026",paymentSlipSubmittedTitle:"Comprovante recebido \u2014 aguardando aprova\xE7\xE3o do administrador",paymentSlipSubmitted:"Seu comprovante de {amount} via {provider} foi enviado \xE0 equipe administrativa da AssetPulse.",paymentSlipPending:"N\xE3o \xE9 necess\xE1rio hash da transa\xE7\xE3o. Um administrador revisa o comprovante e credita seu saldo ap\xF3s aprovar \u2014 voc\xEA ser\xE1 notificado.",paymentSlipSubmittedBtn:"Aguardando aprova\xE7\xE3o",backToProviders:"Voltar aos Provedores",backToDeposit:"\u2190 Voltar aos provedores",recentDeposits:"Dep\xF3sitos recentes",other:"Outro",sendUsdtTo:"Envie sua USDT para este endere\xE7o:",network:"Rede: USDT TRC20 (Tron)",sendOnlyWarning:"Envie SOMENTE USDT na rede TRC20 (Tron), n\xE3o em outra rede, ou os fundos ser\xE3o perdidos.",networkTrc20:"USDT \xB7 TRC20 (Tron) \u2014 padr\xE3o",networkArb:"USDT \xB7 Arbitrum One (ARB) \u2014 backup",networkBtc:"Bitcoin (BTC) \u2014 backup",networkSolana:"USDT \xB7 Solana (SOL) \u2014 opcional",networkTrc20Short:"TRC20",networkArbShort:"ARB",networkBtcShort:"BTC",networkSolanaShort:"Solana",networkTrc20Note:"TRC20 (Tron) \xE9 a rede principal. Use Arbitrum apenas como backup se a TRC20 estiver indispon\xEDvel.",networkArbNote:"Arbitrum One \xE9 a rede de backup \u2014 use TRC20 (Tron) por padr\xE3o.",networkBtcNote:"Bitcoin \xE9 uma rede de backup \u2014 use TRC20 (Tron) por padr\xE3o.",networkSolanaNote:"Solana \xE9 opcional \u2014 use TRC20 (Tron) por padr\xE3o.",sendOnlyWarningTrc20:"Envie SOMENTE USDT na rede TRC20 (Tron), n\xE3o em outra rede, ou os fundos ser\xE3o perdidos.",sendOnlyWarningArb:"Envie SOMENTE USDT na rede Arbitrum One (ARB), n\xE3o em outra rede, ou os fundos ser\xE3o perdidos.",sendOnlyWarningBtc:"Envie SOMENTE Bitcoin (BTC) na rede Bitcoin, n\xE3o em outra rede, ou os fundos ser\xE3o perdidos.",sendOnlyWarningSolana:"Envie SOMENTE USDT na rede Solana (SOL), n\xE3o em outra rede, ou os fundos ser\xE3o perdidos.",copyForProviderTrc20:"Copiar para o provedor \u2014 cole este endere\xE7o como carteira de recebimento USDT (TRC20 / Tron) dentro do {provider}.",copyForProviderArb:"Copiar para o provedor \u2014 cole este endere\xE7o como carteira de recebimento USDT (Arbitrum One) dentro do {provider}.",copyForProviderBtc:"Copiar para o provedor \u2014 cole este endere\xE7o como carteira de recebimento Bitcoin (BTC) dentro do {provider}.",copyForProviderSolana:"Copiar para o provedor \u2014 cole este endere\xE7o como carteira de recebimento USDT (Solana) dentro do {provider}.",networkLabel:"Rede",secureWallet:"Carteira Segura AssetPulse",copyForProvider:"Copiar para o provedor \u2014 cole este endere\xE7o como carteira de recebimento USDT (TRC20 / Tron) dentro do {provider}.",backToProvidersBar:"\u2190 Voltar aos Provedores",secureCheckout:"\u{1F512} Checkout Seguro - AssetPulse - Comprando no {provider}",backToAssetPulse:"\u2715 Voltar para AssetPulse",showAdminAddress:"Mostrar Endere\xE7o Admin - Copiar",needHelp:"Precisa de ajuda?",iHaveSent:"J\xE1 Enviei - Verificar Dep\xF3sito",leaveTitle:"Sair do checkout seguro?",leaveBody:"Sair do checkout seguro? Seu progresso no {provider} permanece na sua conta do provedor.",cancel:"Cancelar",confirm:"Confirmar",embeddedBlocked:"Este provedor bloqueia a incorpora\xE7\xE3o em uma p\xE1gina web. Abra este checkout no app mobile AssetPulse ou toque em Tentar novamente. Sua sess\xE3o AssetPulse continua aberta.",openProviderWindow:"Abrir {provider} em uma nova janela",copy:"Copiar",copied:"Copiado.",copyFailed:"Falha ao copiar \u2014 pressione e segure o endere\xE7o para copiar.",verifiedTitle:"Dep\xF3sito verificado e creditado",failedTitle:"Falha na verifica\xE7\xE3o",pendingTitle:"Verifica\xE7\xE3o pendente",status:"Status",payWithBank:"Pagar com Transfer\xEAncia Banc\xE1ria",cryptoDepositBtn:"Vou enviar com dep\xF3sito em cripto",cryptoSlipTitle:"Dep\xF3sito em cripto \u2014 enviar comprovante",cryptoSlipIntro:"Envie USDT para o endere\xE7o da carteira AssetPulse mostrado acima e depois envie uma foto n\xEDtida do pagamento ou comprovante. A leitura do valor exato enviado \xE9 autom\xE1tica.",cryptoSlipNetwork:"Rede usada",cryptoSlipUpload:"Enviar comprovante",cryptoSlipChoose:"Escolher imagem",cryptoSlipSubmit:"Enviar comprovante para confirma\xE7\xE3o",cryptoSlipScanning:"Lendo o valor no seu comprovante\u2026",cryptoSlipNeedClear:"N\xE3o foi poss\xEDvel ver o valor do dep\xF3sito nessa imagem. Envie uma foto mais n\xEDtida que mostre claramente o valor enviado.",cryptoSlipPending:"Comprovante recebido. Detectamos {amount} USDT enviados. Seu dep\xF3sito aguarda aprova\xE7\xE3o do administrador; depois o valor exato ser\xE1 creditado no seu saldo.",cryptoSlipRejected:"Este comprovante foi recusado. {reason}",cryptoSlipApproved:"Aprovado e creditado: {amount} USDT foram adicionados ao seu saldo.",cryptoSlipFileHint:"PNG, JPG ou WebP. Certifique-se de que o valor esteja bem vis\xEDvel.",cryptoSlipDetected:"Valor detectado: {amount} USDT",cryptoSlipDetectedLabel:"Valor detectado (USDT)",cryptoSlipDetecting:"Lendo o valor no seu comprovante\u2026",cryptoSlipScanFailed:"N\xE3o foi poss\xEDvel ler o valor nessa imagem agora. Tente novamente ou envie uma foto mais n\xEDtida."}};export function tDep(o,a,e={}){let n=(DEPOSIT_I18N[o]||DEPOSIT_I18N.en)[a]??DEPOSIT_I18N.en[a]??a;for(const[s,i]of Object.entries(e))n=n.replace(new RegExp("\\{"+s+"\\}","g"),String(i));return n}export function detectDepositLang(o,a=!0){let e="";try{e=String(localStorage.getItem("ap_lang")||"").toLowerCase()}catch{}return e==="pt-br"?"pt":"en"}export function paymentMethodsForCountry(o){return o==="BR"?[["all","All"],["pix","Pix"],["card","Card"],["bank","Bank Transfer"]]:o==="OTHER"?[["all","All"],["card","Card"],["bank","Bank Transfer"]]:[["all","All"],["bank","Bank Transfer"],["card","Card"]]}function D(o){if(Array.isArray(o))return o;if(typeof o=="string"){try{const a=JSON.parse(o);if(Array.isArray(a))return a}catch{}return o.split(",").map(a=>a.trim()).filter(Boolean)}return[]}function _(o,a=""){let e=String(o??"").trim();if(!e)return String(a??"").trim();if(e.includes("`")||e.includes("**")){const t=String(a??"").trim();if(t)return t;e=e.replace(/`+/g,"").replace(/\*\*+/g,"")}return e.replace(/\s+/g," ").trim()}export function normalizeProvider(o,a=0){const e=PROVIDER_DEFAULTS.find(s=>s.id===String(o&&(o.id||o.slug||"")).toLowerCase())||PROVIDER_DEFAULTS[a%PROVIDER_DEFAULTS.length]||{},t=Object.assign({},e,o||{});t.id=String(t.id||t.slug||e.id||"provider-"+a).toLowerCase(),t.name=String(t.name||e.name||t.id),t.website=_(t.website||t.url||e.website||""),t.logo=_(t.logo||t.logo_url||"",e.logo||""),t.best_for=_(t.best_for||t.bestFor||"",e.best_for||""),t.fee=_(t.fee||"",e.fee||""),t.fee_detail=_(t.fee_detail||t.feeDetail||"",e.fee_detail||""),t.time=_(t.time||"",e.time||""),t.methods=D(t.methods).length?D(t.methods):D(e.methods),t.countries=D(t.countries).length?D(t.countries):D(e.countries),t.enabled=!(t.enabled===!1||t.enabled===0||t.enabled==="0"||t.enabled==="false"),t.order=Number(t.order??t.order_num??e.order??99),t.order_br=Number(t.order_br??e.order_br??t.order),t.order_ng=Number(t.order_ng??e.order_ng??t.order),t.rating=Number(t.rating??e.rating??4.5),t.description=_(t.description||"",e.description||""),t.warning=_(t.warning||"",e.warning||""),t.supports_wallet_query===void 0&&(t.supports_wallet_query=e.supports_wallet_query!==!1),t.supports_pix_br===void 0&&(t.supports_pix_br=!!e.supports_pix_br),t.launch_url=_(t.launch_url||t.launchUrl||e.launch_url||""),t.launch_label=_(t.launch_label||t.launchLabel||"",e.launch_label||"");const n=t.blocks_iframe!==void 0?t.blocks_iframe:t.blocksIframe!==void 0?t.blocksIframe:e.blocks_iframe;t.blocks_iframe=n===!0||n===1||n==="1"||n==="true"||n==="on";const y=String(t.type||t.provider_type||t.providerType||t.mode||"").trim().toLowerCase(),id=String(t.id||"").toLowerCase();return t.type=y==="offramp"||y==="exchange"||y==="redirect"||y==="external"||y==="cex"||!y&&["bybit","bitget","binance","okx","kucoin","coinbase","kraken","gate","mexc","htx"].includes(id)?"offramp":"onramp",t}export function normalizeProviders(o){return!Array.isArray(o)||!o.length?PROVIDER_DEFAULTS.map((a,e)=>normalizeProvider(a,e)):o.map((a,e)=>normalizeProvider(a,e))}function oe(o,a){if(!a||a==="ALL")return!0;const e=(o.countries||[]).map(t=>String(t).toUpperCase());return e.includes("ALL")?!0:a==="OTHER"?e.includes("OTHER")||e.includes("ALL"):e.includes(a)}function re(o,a,e){if(!a||a==="all")return!0;const t=(o.methods||[]).map(n=>String(n).toLowerCase());return a==="pix"?t.some(n=>n.includes("pix"))||e==="BR"&&o.supports_pix_br:a==="bank"?t.some(n=>n.includes("bank")):a==="card"?t.some(n=>n.includes("card")||n.includes("apple pay")||n.includes("google pay")):t.includes(a)}export function effectiveOrder(o,a){return a==="BR"&&Number.isFinite(o.order_br)?o.order_br:a==="NG"&&Number.isFinite(o.order_ng)?o.order_ng:o.order}export function filterProviders(o,{country:a="NG",method:e="all",search:t="",includeDisabled:n=!1}={}){const s=String(t||"").trim().toLowerCase();return o.filter(i=>n||i.enabled).filter(i=>oe(i,a)).filter(i=>re(i,e,a)).filter(i=>s?[i.name,i.best_for,i.fee,i.time,i.description,...i.methods||[],...i.countries||[]].join(" ").toLowerCase().includes(s):!0).sort((i,p)=>effectiveOrder(i,a)-effectiveOrder(p,a)||i.name.localeCompare(p.name))}export function monogramColor(o){const a=["#7c3aed","#1a6def","#0ea5e9","#10b981","#f59e0b","#ef4444","#ec4899","#14b8a6"];let e=0;const t=String(o||"A");for(let n=0;n<t.length;n++)e=e*31+t.charCodeAt(n)>>>0;return a[e%a.length]}export function providerLogoHtml(o,a=36){const e=String(o.name||"P").split(/\s+/).map(i=>i[0]).join("").slice(0,2).toUpperCase()||"P",t=monogramColor(o.name),n=`width:${a}px;height:${a}px;min-width:${a}px;border-radius:${Math.round(a*.26)}px`,s=`<span class="ap-plogo-mono" style="${n};background:${t};color:#fff;font-weight:800;font-size:${Math.max(10,Math.round(a*.36))}px;display:inline-grid;place-items:center">${e}</span>`;return o.logo?`<span class="ap-plogo" style="${n};display:inline-grid;place-items:center;overflow:hidden;background:#fff;border:1px solid #e6e8ec"><img src="${String(o.logo).replace(/"/g,"&quot;")}" alt="${String(o.name||"").replace(/"/g,"&quot;")}" style="width:100%;height:100%;object-fit:contain" onerror="this.style.display='none';this.nextElementSibling.style.display='inline-grid'" /><span class="ap-plogo-mono" style="${n};display:none;background:${t};color:#fff;font-weight:800;font-size:${Math.max(10,Math.round(a*.36))}px;place-items:center">${e}</span></span>`:s}export function providerMetaTags(o){const a=(o.methods||[]).slice(0,5).map(e=>`<span class="ap-chip">${String(e).replace(/[<>&]/g,"")}</span>`).join("");return`<div class="ap-meta-row"><span class="ap-meta"><b>${o.fee}</b></span><span class="ap-meta">\u23F1 ${o.time}</span><span class="ap-meta">\u2605 ${Number(o.rating).toFixed(1)}</span></div><div class="ap-chips">${a}</div>`}let Y=!1;export function injectDepositStyles(){if(Y||typeof document>"u")return;Y=!0;const o=document.createElement("style");o.id="ap-deposit-ui-styles",o.textContent=`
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
  `,document.head.appendChild(o)}export function createProviderDropdown(o,a={}){const e={providers:a.providers||[],value:a.value||"",search:"",open:!1,label:a.label||"",placeholder:a.placeholder||"Choose Provider",searchPlaceholder:a.searchPlaceholder||"Search provider...",t:a.t||(r=>r),allowOther:!!a.allowOther,onChange:a.onChange||(()=>{}),disabled:!!a.disabled};injectDepositStyles(),o.classList.add("ap-dd"),o.innerHTML=`
    ${e.label?`<label class="ap-dep-label">${f(e.label)}</label>`:""}
    <button type="button" class="ap-dd-trigger" aria-haspopup="listbox" aria-expanded="false">
      <span class="ap-dd-trigger-main"></span>
      <span class="ap-dd-chevron">\u25BE</span>
    </button>
    <div class="ap-dd-menu" role="dialog">
      <div class="ap-dd-menu-head"><span>${f(e.label||e.placeholder)}</span><button type="button" class="ap-ib-btn" data-dd-close>\u2715</button></div>
      <div class="ap-dd-search-wrap"><input class="ap-dd-search" type="search" placeholder="${K(e.searchPlaceholder)}" autocomplete="off" /></div>
      <div class="ap-dd-list" role="listbox"></div>
    </div>`;const t=o.querySelector(".ap-dd-trigger"),n=o.querySelector(".ap-dd-trigger-main"),s=o.querySelector(".ap-dd-menu"),i=o.querySelector(".ap-dd-search"),p=o.querySelector(".ap-dd-list"),b=()=>e.providers.find(r=>r.id===e.value)||(e.allowOther&&e.value==="other"?{id:"other",name:e.t("other")||"Other",fee:"",best_for:"",methods:[],rating:0}:null),w=()=>{const r=b();if(!r)n.innerHTML=`<span class="ap-dd-trigger-text"><span class="ap-dd-trigger-sub" style="font-size:12.5px">${f(e.placeholder)}</span></span>`;else{const d=r.id==="other"?"":`${r.best_for?`${r.best_for} \xB7 `:""}${r.fee||""}`;n.innerHTML=`${r.id==="other"?"":providerLogoHtml(r,32)}<span class="ap-dd-trigger-text"><span class="ap-dd-trigger-name">${f(r.name)}</span>${d?`<span class="ap-dd-trigger-sub">${f(d)}</span>`:""}</span>`}},h=()=>{const r=e.search.trim().toLowerCase();let d=e.providers;if(r){const c=e.providers.filter(v=>String(v.name||"").toLowerCase().startsWith(r));if(c.length)d=c;else{const v=k=>String(k.name||"").toLowerCase().split(/[\s/_-]+/).some(E=>E.startsWith(r)),T=e.providers.filter(v);T.length?d=T:d=e.providers.filter(k=>[k.name,k.best_for,k.fee,k.time,k.description,...k.methods||[]].join(" ").toLowerCase().includes(r))}}if(!e.providers.length){p.innerHTML=`<div class="ap-dd-empty">${f(a.emptyText||"No provider for this filter. Try All Payment Methods.")}</div>`;return}if(!d.length){p.innerHTML=`<div class="ap-dd-empty">${f(e.t("noSearch")||"No provider matches your search.")}</div>`;return}if(p.innerHTML=d.map(c=>{const v=c.id===e.value,T=(c.methods||[]).slice(0,4).map(k=>`<span class="ap-chip">${f(k)}</span>`).join("");return`<div class="ap-dd-row ${v?"selected":""}" role="option" aria-selected="${v}" data-id="${K(c.id)}">
        ${providerLogoHtml(c,34)}
        <div class="ap-dd-row-main">
          <div class="ap-dd-row-top"><span class="ap-dd-row-name">${f(c.name)}</span>${c.best_for?`<span class="ap-meta">${f(c.best_for)}</span>`:""}</div>
          <div class="ap-meta-row"><span class="ap-meta"><b>${f(c.fee||"\u2014")}</b></span><span class="ap-meta">\u23F1 ${f(c.time||"\u2014")}</span><span class="ap-meta">\u2605 ${Number(c.rating||0).toFixed(1)}</span></div>
          <div class="ap-chips">${T}</div>
        </div>
        <span class="ap-dd-row-check">${v?"\u2713":""}</span>
      </div>`}).join(""),e.allowOther){const c=e.value==="other";p.insertAdjacentHTML("beforeend",`<div class="ap-dd-row ${c?"selected":""}" role="option" aria-selected="${c}" data-id="other">
        <span class="ap-plogo-mono" style="width:34px;height:34px;min-width:34px;border-radius:9px;background:#64748b;color:#fff;font-weight:800;font-size:12px;display:inline-grid;place-items:center">?</span>
        <div class="ap-dd-row-main"><div class="ap-dd-row-top"><span class="ap-dd-row-name">${f(e.t("other")||"Other")}</span></div><div class="ap-dd-row-best">${f(e.t("other")||"Other")}</div></div>
        <span class="ap-dd-row-check">${c?"\u2713":""}</span>
      </div>`)}},y=()=>{e.disabled||(e.open=!0,o.classList.add("open"),t.setAttribute("aria-expanded","true"),h(),setTimeout(()=>{try{i.focus()}catch{}},30))},l=()=>{e.open=!1,o.classList.remove("open"),t.setAttribute("aria-expanded","false"),e.search="",i.value=""};t.onclick=r=>{r.stopPropagation(),e.open?l():y()},i.oninput=()=>{e.search=i.value,h()},i.onclick=r=>r.stopPropagation(),o.querySelector("[data-dd-close]").onclick=r=>{r.stopPropagation(),l()},p.onclick=r=>{const d=r.target.closest(".ap-dd-row");if(!d)return;const c=d.dataset.id;e.value=c,w(),l();const v=b();e.onChange(c,v)};const x=r=>{e.open&&!o.contains(r.target)&&l()},g=r=>{r.key==="Escape"&&e.open&&(l(),r.stopPropagation())};return document.addEventListener("click",x),document.addEventListener("keydown",g),w(),{getValue:()=>e.value,setValue:(r,d=!1)=>{e.value=r||"",w(),h(),d&&e.onChange(e.value,b())},setProviders:(r,d)=>{e.providers=r||[],d&&(a.emptyText=d),w(),h()},setLabel:r=>{e.label=r;const d=o.querySelector(".ap-dep-label");d&&(d.textContent=r)},setTexts:r=>{e.t=r||e.t,i.placeholder=e.t("searchProvider")||"Search provider...",h()},open:y,close:l,destroy:()=>{document.removeEventListener("click",x),document.removeEventListener("keydown",g),o.innerHTML="",o.classList.remove("ap-dd","open")}}}function f(o){return String(o??"").replace(/[&<>"']/g,a=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[a])}function K(o){return f(o).replace(/`/g,"&#96;")}export async function copyToClipboard(o){try{if(navigator.clipboard&&navigator.clipboard.writeText)return await navigator.clipboard.writeText(o),!0}catch{}try{const a=document.createElement("textarea");a.value=o,a.setAttribute("readonly",""),a.style.position="fixed",a.style.left="-9999px",document.body.appendChild(a),a.select();const e=document.execCommand("copy");return a.remove(),e}catch{return!1}}let B=null,U=null,J=null;function F(o){const a=String(o&&o.id||"").toLowerCase();if(a==="bybit"||a==="bitget"||a==="binance")return!0;const e=[o&&o.website,o&&o.launch_url,o&&o.launchUrl,o&&o.url].filter(Boolean);for(const n of e){let s="";try{s=new URL(String(n),typeof location<"u"?location.href:"https://assetpulse-app.pages.dev/").hostname.toLowerCase()}catch{}if(/(^|\.)(bybit|bitget|binance)\.com$/.test(s))return!0}const t=e.map(n=>String(n)).join(" ").toLowerCase();return/(^|[^a-z0-9-])([a-z0-9-]+\.)*(bybit|bitget|binance)\.com([^a-z0-9-]|$)/.test(t)}function te(o){const p=String(o&&(o.type||o.provider_type||o.providerType)||"").trim().toLowerCase();if(p==="onramp"||p==="internal"||p==="embedded"||p==="in-app")return!1;const a=o&&(o.blocks_iframe!==void 0?o.blocks_iframe:o.blocksIframe);return a===!0||a===1||a==="1"||a==="true"||a==="on"?!0:F(o)}const X={trc20:{key:"trc20",asset:"USDT",addressKey:"walletTrc20",alchemy:"TRX",onramp:"trc20",transak:"tron",mercuryo:"TRON",fonbnk:"TRON",banxa:"TRON",ramp:"TRON_USDT",moonpay:"usdt_trx"},arb:{key:"arb",asset:"USDT",addressKey:"walletArb",alchemy:"ARBITRUM",onramp:"arb",transak:"arbitrum",mercuryo:"ARBITRUM",fonbnk:"ARBITRUM",banxa:"ARBITRUM",ramp:"ARBITRUM_USDT",moonpay:"usdt_arb"},btc:{key:"btc",asset:"BTC",addressKey:"walletBtc",alchemy:"BTC",onramp:"btc",transak:"bitcoin",mercuryo:"BITCOIN",fonbnk:"BITCOIN",banxa:"BITCOIN",ramp:"BTC_BTC",moonpay:"btc"},solana:{key:"solana",asset:"USDT",addressKey:"walletSolana",alchemy:"SOL",onramp:"sol",transak:"solana",mercuryo:"SOLANA",fonbnk:"SOLANA",banxa:"SOLANA",ramp:"SOLANA_USDT",moonpay:"usdt_sol"}};function ae(o){const a=o||{},e=String(a.id||"").trim().toLowerCase(),t=["alchemypay","onramp","transak","mercuryo","moonpay","ramp","fonbnk","paybis","banxa"];if(t.includes(e))return e;const n=[a.website,a.launch_url,a.launchUrl,a.url].filter(Boolean).map(String).join(" ");let s="";try{s=new URL(String(a.launch_url||a.launchUrl||a.website||a.url||""),typeof location<"u"?location.href:"https://assetpulse-app.pages.dev/").hostname.toLowerCase()}catch{}const i=(s+" "+n).toLowerCase();for(const p of t)if(i.includes(p))return p;return/alchemy\s*pay/.test(String(a.name||"").toLowerCase())?"alchemypay":/onramp/.test(String(a.name||"").toLowerCase())?"onramp":e||"generic"}function ne(o){const a=String(o||"trc20").trim().toLowerCase();return a==="arb"||a==="arbitrum"||a==="evm"||a==="erc20"?"arb":a==="btc"||a==="bitcoin"?"btc":a==="solana"||a==="sol"?"solana":"trc20"}function ie(o){if(o==null||o==="")return"";const a=Number(o);return!Number.isFinite(a)||a<=0?"":String(Math.round(a*100)/100)}export function buildProviderTargetUrl(o,a={}){const e=o||{},t=a||{},n=ae(e),s=ne(t.network),i=X[s]||X.trc20,p=String(t.address||t[i.addressKey]||t.walletTrc20||t.walletArb||t.walletBtc||t.walletSolana||"").trim(),b=String(t.fiatCurrency||t.currency||t.fiat||"").trim().toUpperCase(),w=ie(t.fiatAmount!==void 0?t.fiatAmount:t.amount!==void 0?t.amount:t.amountFiat),h=String(t.lang||"").trim().toLowerCase(),y=typeof location<"u"&&location.origin&&/^https?:\/\//i.test(location.origin)?location.origin:"https://assetpulse-app.pages.dev",l=i.asset,x=String(e.launch_url||e.launchUrl||e.website||e.url||"").trim();let g;try{const d=n==="onramp"?"https://onramp.money/main/buy/":n==="alchemypay"?"https://ramp.alchemypay.org/":y+"/";g=new URL(x||d,d)}catch{return x}const r=(d,c)=>{c==null||String(c)===""||g.searchParams.set(d,String(c))};if(n==="alchemypay"){const d=g.searchParams.get("appId")||"",c="AP-"+Date.now().toString(36).toUpperCase()+"-"+Math.random().toString(36).slice(2,8).toUpperCase();return g=new URL("https://ramp.alchemypay.org/",y),r("crypto",l),r("network",i.alchemy),r("address",p),r("fiat",b),r("fiatAmount",w),r("showTable","buy"),r("cryptoCurrency",l),r("walletAddress",p),r("fiatCurrency",b),r("merchantOrderNo",c),d&&r("appId",d),g.toString()}if(n==="onramp"){const d=g.searchParams.get("appId")||"1";return g=new URL("https://onramp.money/main/buy/",y),r("appId",d),r("mode","embedded"),r("origin",y),r("appURL",y+"/"),r("isRestricted","false"),r("clientHeight","760"),r("walletAddress",p),r("coinCode",l.toLowerCase()),r("network",i.onramp),r("fiatAmount",w),r("fiatCurrency",b),h&&r("lang",h==="pt"?"pt":h),g.toString()}return n==="transak"?(r("walletAddress",p),r("cryptoCurrency",l),r("cryptoCurrencyCode",l),r("network",i.transak),r("fiatAmount",w),r("fiatCurrency",b),r("productsAvailed","BUY"),g.toString()):n==="mercuryo"?(r("address",p),r("currency",l),r("network",i.mercuryo),r("type","buy"),r("fix_type","true"),r("fiat_currency",b),r("fiat_amount",w),r("fiatCurrency",b),r("fiatAmount",w),g.toString()):n==="moonpay"?(r("walletAddress",p),r("currencyCode",i.moonpay),r("defaultCurrencyCode",i.moonpay),b&&r("baseCurrencyCode",b.toLowerCase()),r("baseCurrencyAmount",w),g.toString()):n==="ramp"?(r("userAddress",p),r("asset",i.ramp),r("enabledCryptoAssets",i.ramp),r("outAsset",i.ramp),r("defaultFlow","ONRAMP"),r("enabledFlows","ONRAMP"),r("fiatCurrency",b),r("fiatValue",w),r("amount",w),g.toString()):n==="fonbnk"?(r("address",p),r("asset",l),r("network",i.fonbnk),w&&(r("amount",w),r("currency","local")),b&&r("currencyIsoCode",b),p&&r("freezeWallet","true"),w&&r("freezeAmount","true"),g.toString()):n==="paybis"?(r("cryptoAddress",p),r("walletAddress",p),r("currencyCodeFrom",b),r("currencyCodeTo",l),r("cryptoCurrency",l),r("amountFrom",w),r("fiatAmount",w),r("fiatCurrency",b),r("network",i.mercuryo),r("transactionFlow","buyCrypto"),g.toString()):n==="banxa"?(r("walletAddress",p),r("coinType",l),r("fiatType",b),r("fiatAmount",w),r("blockchain",i.banxa),g.toString()):(e.supports_wallet_query&&p&&(r("address",p),r("walletAddress",p),s&&r("network",s),r("fiatCurrency",b),r("fiatAmount",w)),g.toString())}let z=0,M=null;function Q(){if(z+=1,typeof M=="function")try{M()}catch{}M=null}function $(o){Q();const a=document.getElementById("fund-webview-panel"),e=document.getElementById("fund-webview-body");a&&(a.hidden=!0,a.style.display=""),e&&(e.innerHTML="");const t=document.getElementById("fund-webview-status"),n=document.getElementById("fund-webview-status-text"),s=document.getElementById("fund-webview-tools");t&&(t.hidden=!0),n&&(n.textContent=""),s&&(s.hidden=!0);try{document.documentElement.classList.remove("ap-ib-open")}catch{}window.__apFundWebviewOpen=!1;try{document.dispatchEvent(new CustomEvent("ap:internal-browser",{detail:{open:!1}}))}catch{}if(o)try{const i=window.AssetPulseAndroid;i&&typeof i.closeEmbeddedWebView=="function"&&i.closeEmbeddedWebView()}catch{}}export function closeProviderInTab(){window.__apFundWebviewClosed=null,$(!0);const o=B;if(B=null,U=null,o&&typeof o.onClose=="function")try{o.onClose("back")}catch{}}function V(){try{const o=window.AssetPulseAndroid||window.AndroidBridge||window.apAndroid;if(!o)return null;if(typeof o.openEmbeddedWebView=="function")return{bridge:o,mode:"embedded"};if(typeof o.openInternalBrowser=="function")return{bridge:o,mode:"internal"}}catch{}return null}function Z(o,a,e,t,n,s){const i=String(n.walletTrc20||(n.network!=="arb"&&n.network!=="btc"&&n.network!=="solana"?n.address:"")||"").trim(),p=String(n.walletArb||(n.network==="arb"||n.network==="evm"?n.address:"")||"").trim(),b=String(n.walletBtc||(n.network==="btc"?n.address:"")||"").trim(),w=String(n.walletSolana||(n.network==="solana"?n.address:"")||"").trim(),h=n.network==="btc"?"btc":n.network==="arb"?"arb":n.network==="solana"&&w?"solana":"trc20";window.__apInternalBrowserClosed=y=>{window.__apInternalBrowserClosed=null,$(!1);const l=B,x=U||a;if(B=null,U=null,y==="sent"){if(l&&typeof l.onSent=="function")try{l.onSent(x)}catch{}}else if(l&&typeof l.onClose=="function")try{l.onClose(y||"back")}catch{}};try{const y=o.openInternalBrowser(e,t,String(a.id||""),i,p,w,h);return y&&typeof y.catch=="function"&&y.catch(()=>{}),!0}catch{return window.__apInternalBrowserClosed=null,!1}}export function openProviderInTab(o,a={}){injectDepositStyles();const e=o||{},t=a||{},n=t.lang||"en",s=(u,m)=>tDep(n,u,m||{}),i=e.name||e.id||"Exchange",p=String(t.address||"").trim(),b=t.network||"trc20",w=s(b==="btc"?"networkBtc":b==="arb"?"networkArb":b==="solana"?"networkSolana":"networkTrc20"),h=buildProviderTargetUrl(e,{...t,address:p,network:b}),y=String(e.launch_label||e.launchLabel||"").trim()||`Continue to ${i}`,l=document.getElementById("fund-webview-panel"),x=document.getElementById("fund-webview-body"),g=document.getElementById("fund-webview-title"),r=document.getElementById("fund-webview-address"),d=document.getElementById("copy-webview-address"),c=document.getElementById("close-fund-webview"),v=document.getElementById("fund-webview-status"),T=document.getElementById("fund-webview-status-text"),k=document.getElementById("fund-webview-tools"),E=document.getElementById("fund-webview-logged-in");Q();const W=z,O=b==="btc"?"BTC":"USDT",j=[e.id,e.name,e.website,e.launch_url].join(" ").toLowerCase(),q=j.includes("bitget")||j.includes("bybit"),R=(u,m)=>{if(!(!v||!T)){if(!u){v.hidden=!0,T.textContent="";return}v.hidden=!1,T.textContent=u,v.classList.toggle("logged-in",!!m)}};if(!l||!x)return null;B=t,U=e,g&&(g.textContent=i),r&&(r.textContent=p||"\u2014"),k&&(k.hidden=!q),R(q?"Please login to "+i:"",!1),E&&(E.textContent="[I'm Logged In]",E.onclick=()=>{R("\u2705 You're logged in on "+i+" - Now buy "+O,!0);const u=F(e)?V():null;if(u&&u.mode==="embedded"&&typeof u.bridge.markProviderLoggedIn=="function")try{u.bridge.markProviderLoggedIn(i,O)}catch{}}),d&&(d.textContent="Copy",d.classList.remove("copied"),d.onclick=async()=>{const u=String(r&&r.textContent||p||"").trim();if(!u||u==="\u2014")return;const m=await copyToClipboard(u);if(window.APToast)try{window.APToast(s(m?"copied":"copyFailed"),m?"ok":"err")}catch{}d.textContent=m?"\u2713 Copied":"Copy failed",d.classList.toggle("copied",m),clearTimeout(J),J=setTimeout(()=>{d.textContent="Copy",d.classList.remove("copied")},1800)}),c&&(c.onclick=()=>{try{L()}catch{closeProviderInTab()}}),l.hidden=!1,l.style.display="flex",window.__apFundWebviewOpen=!0;try{document.documentElement.classList.add("ap-ib-open")}catch{}try{document.dispatchEvent(new CustomEvent("ap:internal-browser",{detail:{open:!0}}))}catch{}try{l.scrollIntoView({block:"start",behavior:"smooth"})}catch{}const L=()=>{const u=U||e;if($(!1),window.__apFundWebviewClosed=null,B=null,U=null,typeof t.onSent=="function")try{t.onSent(u)}catch{}},I=F(e)?V():null;if(I){if(x.innerHTML=`<div class="ap-webview-loading" role="status" aria-live="polite">
      <div class="ap-webview-spinner" aria-hidden="true"></div>
      <strong>${f(i)}</strong>
      <p>Opening secure checkout\u2026</p>
    </div>`,I.mode==="embedded"){window.__apFundWebviewClosed=u=>{if(window.__apFundWebviewClosed=null,u==="sent")L();else{$(!1);const m=B;if(B=null,U=null,m&&typeof m.onClose=="function")try{m.onClose(u||"back")}catch{}}};try{return I.bridge.openEmbeddedWebView(h,i,O,p),{panel:l,close:closeProviderInTab,finish:L}}catch{window.__apFundWebviewClosed=null}}else if(Z(I.bridge,e,h,i,t,s))return{panel:l,close:closeProviderInTab,finish:L}}const ee=()=>{x.innerHTML=`<div class="ap-webview-launch">
      <div class="ap-wv-card">
        <div class="ap-wv-step">${f(s("launchStepOne"))}</div>
        <button type="button" class="ap-wv-launch-btn" data-wv-launch>${f(y)} \u2197</button>
        <div data-wv-launch-note style="display:none;margin-top:8px;font-size:11px;color:#b45309"></div>
      </div>
      <div class="ap-wv-card addr">
        <div class="ap-wv-step">${f(s("launchStepTwo"))}</div>
        <p style="margin-bottom:8px">${f(s("copyAdminAddressFirst",{provider:i}))}</p>
        <div style="font-size:10px;text-transform:uppercase;letter-spacing:.06em;font-weight:700;color:#5f6b7a;margin-bottom:4px">${f(s("walletAddressLabel"))} \xB7 ${f(w)}</div>
        <div class="ap-wv-addr" data-wv-addr>${f(p||"\u2014")}</div>
        <div class="ap-wv-row">
          <button type="button" class="ap-wv-btn" data-wv-copy>${f(s("copyAddress"))}</button>
        </div>
      </div>
      <div class="ap-wv-card done">
        <div class="ap-wv-step">${f(s("launchStepThree"))}</div>
        <button type="button" class="ap-dep-purple" data-wv-done style="background:#16a34a">${f(s("doneUploadSlip"))}</button>
      </div>
      <div class="ap-dep-warn">${f(s("adminWarning"))}</div>
    </div>`;const u=x.querySelector("[data-wv-launch]");u&&(u.onclick=P=>{const C=F(e)?V():null;if(C){if(P.preventDefault(),C.mode==="embedded")try{C.bridge.openEmbeddedWebView(h,i,O,p);return}catch{}Z(C.bridge,e,h,i,t,s);return}P.preventDefault();let A=null;try{A=window.open(h,"ap_companion_"+String(e.id||"provider"),"width=520,height=780,menubar=no,toolbar=no,location=yes,resizable=yes,scrollbars=yes")}catch{A=null}const N=x.querySelector("[data-wv-launch-note]");if(A){try{A.opener=window,A.focus()}catch{}N&&(N.style.display="none")}else N&&(N.textContent=s("companionBlocked"),N.style.display="block")});const m=x.querySelector("[data-wv-copy]");m&&(m.onclick=async()=>{const P=await copyToClipboard(p);if(window.APToast)try{window.APToast(s(P?"copied":"copyFailed"),P?"ok":"err")}catch{}m.textContent=P?"\u2713 "+s("copied"):s("copyAddress"),m.classList.toggle("copied",P)});const S=x.querySelector("[data-wv-done]");S&&(S.onclick=L)};if(te(e))return ee(),{panel:l,close:closeProviderInTab,finish:L};x.innerHTML=`<iframe class="ap-fund-iframe" src="${f(h)}" title="${f(i)}" allow="clipboard-read; clipboard-write; camera; microphone; payment; geolocation" allowfullscreen sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-modals allow-downloads"></iframe>`;const H=x.querySelector("iframe");if(H){let u=!1,m=null,S=null;const P=i+" is still loading\u2026",C=()=>{W===z&&(m&&(clearTimeout(m),m=null),v&&T&&T.textContent===P&&R("",!1))},A=()=>{W===z&&(u=!0,C(),S&&clearTimeout(S),S=setTimeout(C,350))};H.addEventListener("load",A),m=setTimeout(()=>{W===z&&!u&&window.__apFundWebviewOpen&&!q&&R(P,!1)},8e3),M=()=>{m&&(clearTimeout(m),m=null),S&&(clearTimeout(S),S=null),H.removeEventListener("load",A)}}return{panel:l,close:closeProviderInTab,finish:L}}export function openFundWebview(o={}){return openProviderInTab(o.provider||{},o)}
