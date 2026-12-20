export interface Env { DB:D1Database; ADMIN_USDT_TRC20_ADDRESS:string; ADMIN_BTC_ADDRESS:string; TRONGRID_API_KEY?:string; TELEGRAM_BOT_TOKEN?:string; TELEGRAM_CHAT_ID?:string; RESEND_API_KEY?:string; ADMIN_ALERT_EMAIL?:string; }
const USDT="TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t";
export default {
 async scheduled(_event:ScheduledEvent,env:Env,ctx:ExecutionContext){ctx.waitUntil(cycle(env))},
 async fetch(_req:Request,env:Env){await cycle(env);return new Response("Watcher cycle completed")}
};
async function cycle(env:Env){await env.DB.prepare("UPDATE invoices SET status='EXPIRED' WHERE status='PENDING' AND datetime(created_at,'+45 minutes')<=datetime('now')").run();await Promise.allSettled([tron(env),bitcoin(env)])}
async function used(env:Env,hash:string){return env.DB.prepare("SELECT id FROM invoices WHERE tx_hash=?").bind(hash).first()}
async function mark(env:Env,d:{id:string;title:string;asset:string;usd:number;received:string;hash:string;url:string}){
 const r=await env.DB.prepare("UPDATE invoices SET status='PAID',tx_hash=?,paid_at=datetime('now') WHERE id=? AND status='PENDING' AND tx_hash IS NULL").bind(d.hash,d.id).run();if(!r.success)return;
 const jobs:Promise<Response>[]=[];
 if(env.TELEGRAM_BOT_TOKEN&&env.TELEGRAM_CHAT_ID)jobs.push(fetch(`https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/sendMessage`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({chat_id:env.TELEGRAM_CHAT_ID,text:`AssetPulse payment confirmed\n${d.title}\n${d.asset}\nExpected $${d.usd.toFixed(2)}\nReceived ${d.received}\n${d.url}`})}));
 if(env.RESEND_API_KEY&&env.ADMIN_ALERT_EMAIL)jobs.push(fetch("https://api.resend.com/emails",{method:"POST",headers:{Authorization:`Bearer ${env.RESEND_API_KEY}`,"Content-Type":"application/json"},body:JSON.stringify({from:"AssetPulse <onboarding@resend.dev>",to:[env.ADMIN_ALERT_EMAIL],subject:`AssetPulse payment: $${d.usd.toFixed(2)}`,text:`${d.title}\n${d.asset}\n${d.received}\n${d.url}`})}));
 await Promise.allSettled(jobs);
}
async function trc20Address(env:Env){
 // Same source of truth as the app Worker: the admin-managed list in settings,
 // falling back to the env default. This watcher needs its own deploy to pick
 // up this change.
 try{
  const row=await env.DB.prepare("SELECT value FROM settings WHERE key='admin_usdt_trc20_addresses'").first<{value:string}>();
  if(row&&row.value){try{const arr=JSON.parse(row.value);if(Array.isArray(arr)){const act=arr.find((r:{address?:string;active?:boolean})=>r&&r.active&&/^T[1-9A-HJ-NP-Za-km-z]{33}$/.test(String(r.address||"")));if(act)return String(act.address);}}catch{}}
  const legacy=await env.DB.prepare("SELECT value FROM settings WHERE key='admin_usdt_trc20'").first<{value:string}>();
  if(legacy&&/^T[1-9A-HJ-NP-Za-km-z]{33}$/.test(String(legacy.value||"")))return String(legacy.value);
 }catch{}
 return env.ADMIN_USDT_TRC20_ADDRESS;
}
async function tron(env:Env){
 const q=await env.DB.prepare("SELECT id,title,expected_amount_usd,created_at FROM invoices WHERE asset='USDT_TRC20' AND status='PENDING'").all<{id:string;title:string;expected_amount_usd:number;created_at:string}>();const adminAddr=await trc20Address(env);if(!q.results?.length||!adminAddr)return;
 const h:Record<string,string>={Accept:"application/json"};if(env.TRONGRID_API_KEY)h["TRON-PRO-API-KEY"]=env.TRONGRID_API_KEY;
 // Confirm this TronGrid endpoint, pagination and response schema with current provider docs.
 const url=`https://api.trongrid.io/v1/accounts/${encodeURIComponent(adminAddr)}/transactions/trc20?only_to=true&only_confirmed=true&contract_address=${USDT}&limit=50&order_by=block_timestamp,desc`;
 const res=await fetch(url,{headers:h});if(!res.ok)return;const data=await res.json() as {data?:Array<{transaction_id:string;value:string;block_timestamp:number}>};const pending=[...q.results];
 for(const tx of data.data||[]){if(!tx.transaction_id||await used(env,tx.transaction_id))continue;const amount=Number(tx.value)/1e6;const idx=pending.findIndex(i=>Number(tx.block_timestamp)>=new Date(i.created_at.replace(" ","T")+"Z").getTime()-60000&&Math.abs(i.expected_amount_usd-amount)<=0.01);if(idx<0)continue;const i=pending.splice(idx,1)[0];await mark(env,{id:i.id,title:i.title,asset:"USDT TRC20",usd:i.expected_amount_usd,received:`${amount.toFixed(6)} USDT`,hash:tx.transaction_id,url:`https://tronscan.org/#/transaction/${tx.transaction_id}`})}
}
async function bitcoin(env:Env){
 const q=await env.DB.prepare("SELECT id,title,expected_amount_usd,created_at FROM invoices WHERE asset='BTC' AND status='PENDING'").all<{id:string;title:string;expected_amount_usd:number;created_at:string}>();if(!q.results?.length||!env.ADMIN_BTC_ADDRESS)return;
 const [pr,tr]=await Promise.all([fetch("https://mempool.space/api/v1/prices"),fetch(`https://mempool.space/api/address/${encodeURIComponent(env.ADMIN_BTC_ADDRESS)}/txs`)]);if(!pr.ok||!tr.ok)return;const price=Number((await pr.json() as {USD?:number}).USD);if(!price)return;const txs=await tr.json() as Array<{txid:string;status?:{confirmed?:boolean;block_time?:number};vout?:Array<{scriptpubkey_address?:string;value?:number}>}>;const pending=[...q.results];
 for(const tx of txs.slice(0,50)){if(!tx.txid||!tx.status?.confirmed||await used(env,tx.txid))continue;const sats=(tx.vout||[]).reduce((n,o)=>n+(o.scriptpubkey_address===env.ADMIN_BTC_ADDRESS?Number(o.value||0):0),0);if(!sats)continue;const btc=sats/1e8,usd=btc*price,time=Number(tx.status.block_time)*1000;const idx=pending.findIndex(i=>time>=new Date(i.created_at.replace(" ","T")+"Z").getTime()-300000&&Math.abs(i.expected_amount_usd-usd)<=0.01);if(idx<0)continue;const i=pending.splice(idx,1)[0];await mark(env,{id:i.id,title:i.title,asset:"Bitcoin",usd:i.expected_amount_usd,received:`${btc.toFixed(8)} BTC (~$${usd.toFixed(2)})`,hash:tx.txid,url:`https://mempool.space/tx/${tx.txid}`})}
}
