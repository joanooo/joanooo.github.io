// 共用的頁面鎖：用通行碼解開 data-src 的加密內容（{html, js}），每台裝置輸入一次就好
{
const me=document.currentScript,{src,name,title}=me.dataset,KEY='lock-'+name,b=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
const file=fetch(src,{cache:'no-cache'}).then(r=>{if(!r.ok)throw Error('load');return r.json()});file.catch(()=>{});
const box=document.createElement('div');box.id='lock';box.hidden=true;
box.innerHTML=`<style>#lock:not([hidden]){position:fixed;inset:0;z-index:999;display:grid;place-content:center;gap:14px;padding:20px;text-align:center;background:#0a0a0f;color:#eef0ff;font:16px/1.6 "Noto Sans TC","PingFang TC","Microsoft JhengHei",sans-serif}#lock h1{font-size:22px;margin:0;color:inherit}#lock p{margin:0;color:#a3adc2}#lock form{display:flex;gap:8px}#lock input{flex:1;min-width:0;min-height:44px;padding:0 12px;font:inherit;color:inherit;background:#12121c;border:1px solid #6366f180;border-radius:10px}#lock button{min-height:44px;padding:0 18px;font:inherit;color:#fff;background:#4f46e5;border:0;border-radius:10px;cursor:pointer}#lock :focus-visible{outline:2px solid #fff;outline-offset:2px}#lock [role=alert]{color:#fda4af;min-height:1.6em}</style>
<h1></h1><p>這頁有上鎖，每台裝置輸入一次通行碼就好。</p><form><input type="password" aria-label="通行碼" autocomplete="current-password" required><button>打開</button></form><p role="alert"></p>`;
box.querySelector('h1').textContent=title;document.body.append(box);
const open=async code=>{const f=await file,raw=await crypto.subtle.importKey('raw',new TextEncoder().encode(code.toLowerCase().replace(/[^a-z0-9]/g,'')),'PBKDF2',false,['deriveKey']);
  const k=await crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',salt:b(f.salt),iterations:f.iter},raw,{name:'AES-GCM',length:256},false,['decrypt']);
  const d=JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:b(f.iv)},k,b(f.data))));
  box.remove();document.body.insertAdjacentHTML('afterbegin',d.html);const s=document.createElement('script');s.textContent=d.js;document.body.append(s)};
const ask=m=>{box.hidden=false;box.querySelector('[role=alert]').textContent=m||'';box.querySelector('input').focus()};
const why=(e,m)=>e.name=='OperationError'?m:'讀不到內容，請檢查網路後重新整理';
box.querySelector('form').addEventListener('submit',async e=>{e.preventDefault();const c=box.querySelector('input').value;
  try{await open(c);try{localStorage.setItem(KEY,c)}catch{}}catch(x){ask(why(x,'通行碼不對，再試一次'))}});
let saved=null;try{saved=localStorage.getItem(KEY)}catch{}
if(saved)open(saved).catch(x=>ask(why(x,'通行碼換過了，請輸入新的')));else ask();
}
