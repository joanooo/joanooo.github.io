// 計畫內容加密放在 data/progress.enc.json，通行碼正確才解得開，解開後才載入 progress.js
{
const KEY='progress-code',$=i=>document.getElementById(i),b=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
const norm=s=>s.toLowerCase().replace(/[^a-z0-9]/g,'');
const file=fetch('../data/progress.enc.json',{cache:'no-cache'}).then(r=>{if(!r.ok)throw Error('load');return r.json()});file.catch(()=>{});
const open=async code=>{const f=await file,raw=await crypto.subtle.importKey('raw',new TextEncoder().encode(norm(code)),'PBKDF2',false,['deriveKey']);
  const k=await crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',salt:b(f.salt),iterations:f.iter},raw,{name:'AES-GCM',length:256},false,['decrypt']);
  // 同一組通行碼再算出一把同步金鑰，資料庫規則認這把鑰匙才給讀寫
  const sk=await crypto.subtle.importKey('raw',new TextEncoder().encode(norm(code)),'PBKDF2',false,['deriveBits']);
  const d=JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:b(f.iv)},k,b(f.data))));
  const bits=await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:new TextEncoder().encode('joanoo-progress-sync-v1'),iterations:600000},sk,256);
  window.SYNCKEY=[...new Uint8Array(bits)].map(x=>x.toString(16).padStart(2,'0')).join('');
  window.PLAN=d.PLAN;window.REST=d.REST;window.SEED=d.SEED;
  $('lock').hidden=true;document.body.classList.remove('locked');
  const s=document.createElement('script');s.src='../js/tools/progress.js?v=3';document.body.append(s)};
const why=e=>e.name=='OperationError'?'通行碼不對，再試一次':'讀不到計畫內容，請檢查網路後重新整理';
const ask=m=>{$('lock').hidden=false;$('lockmsg').textContent=m||''};
document.querySelector('#lock form').addEventListener('submit',async e=>{e.preventDefault();const c=$('code').value;$('lockmsg').textContent='';
  try{await open(c);try{localStorage.setItem(KEY,c)}catch{}}catch(x){ask(why(x))}});
let saved=null;try{saved=localStorage.getItem(KEY)}catch{}
if(saved)open(saved).catch(x=>ask(x.name=='OperationError'?'通行碼換過了，請輸入新的':why(x)));else ask();
}
