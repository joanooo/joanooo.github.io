{
const $=i=>document.getElementById(i),esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const iso=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const D=s=>new Date(s+'T00:00:00'),md=s=>+s.slice(5,7)+'/'+ +s.slice(8),day=s=>Math.round(D(s)/864e5);
const today=()=>iso(new Date());
const A='2026-12-29',Z='2027-07-31',X=s=>Math.max(0,Math.min(100,(day(s)-day(A))/(day(Z)-day(A))*100));
const T={};PLAN.forEach(g=>g.tracks.forEach(t=>{t.g=g.g;t.c=g.c;T[t.id]=t}));
// 把 n 件平均放進 from～to 的可用日
const spread=(n,from,to)=>{const w=[];for(let d=D(from);iso(d)<=to;d.setDate(d.getDate()+1))if(d.getDay()&&!REST.includes(iso(d)))w.push(iso(d));
  if(!w.length)w.push(to);return Array.from({length:n},(_,i)=>w[Math.min(w.length-1,Math.floor((i+1)*w.length/n)-1<0?0:Math.ceil((i+1)*w.length/n)-1)])};
for(const t of Object.values(T)){const auto=typeof t.items[0]=='string',due=auto&&spread(t.items.length,t.from,t.to);
  t.base=t.items.map((x,i)=>({id:'i'+(i+1),t:auto?x:x[0],d:auto?due[i]:x[1]}));t.end=t.base.map(x=>x.d).sort().at(-1)}
// 已經準備好練習內容的項目，在旁邊放「練習」連結
const LINK={ev:{i1:'study.html#ev'},eg:{i1:'study.html#eg'},jg:{i1:'study.html#kana'},jv:{i1:'study.html#jv'}};
const S={},srv={},pend={},busy={},open={};let ready=false,off=false,db=null,filter='全部',dead='';
const mix=(a,b)=>{const o={...a};for(const k in b)o[k]=b[k]&&typeof b[k]=='object'&&!Array.isArray(b[k])?mix(o[k]||{},b[k]):b[k];return o};
const calc=t=>{const s=S[t.id]||{},done=s.done||{};
  let it=t.base.map(x=>({...x}));for(const [id,e] of Object.entries(s.extra||{}).sort((a,b)=>a[0]<b[0]?-1:1))if(e&&e.t)it.push({id,t:e.t,d:e.d,x:1});
  if(s.re&&s.re.from){const m=it.filter(x=>!x.x&&(s.re.ids||[]).includes(x.id)),end=t.end>s.re.from?t.end:s.re.from,q=spread(m.length,s.re.from,end);m.forEach((x,i)=>x.d=q[i])}
  it.forEach(x=>x.done=done[x.id]||'');it=it.map((x,i)=>[x,i]).sort((a,b)=>a[0].d<b[0].d?-1:a[0].d>b[0].d?1:a[1]-b[1]).map(a=>a[0]);
  const now=today(),k=it.filter(x=>x.done).length,past=it.filter(x=>x.d<now).length,by=it.filter(x=>x.d<=now).length,left=it.filter(x=>!x.done);
  const start=it.find(x=>x.d>=A)?.d||A,diff=k<past?k-past:k>by?k-by:0;
  const st=!left.length?['ahead','全部完成']:diff<0?['late','落後 '+-diff+' 件']:diff>0?['ahead','超前 '+diff+' 件']:!by?['even',md(start)+' 開始']:k<by?['even','今天還有 '+(by-k)+' 件']:['ahead','跟上進度'];
  return{it,k,n:it.length,by,left,st,diff,start,reach:!left.length?it.at(-1).d:k?it[k-1].d:null}};
const li=(t,x)=>`<li class="${x.done?'d':x.d<today()?'o':''}"><label><input type="checkbox" id="${t.id}-${x.id}" data-t="${t.id}" data-i="${esc(x.id)}" ${x.done?'checked':''}><span>${esc(x.t)}</span><time datetime="${x.done||x.d}">${x.done?md(x.done)+' 完成':md(x.d)+' 截止'}</time></label>${LINK[t.id]?.[x.id]?`<a class="go" href="${LINK[t.id][x.id]}" aria-label="練習 ${esc(x.t)}">練習</a>`:''}${x.x?`<button data-del="${esc(x.id)}" data-t="${t.id}" aria-label="刪除 ${esc(x.t)}">刪除</button>`:''}</li>`;
const card=t=>{const c=calc(t),o=open[t.id],l=c.it.filter(x=>x.done).reduce((m,x)=>!m||x.done>=m.done?x:m,null);return`<div class="h"><h3>${t.name}</h3><span class="st ${c.st[0]}">${c.st[1]}</span></div><p class="goal">${t.goal}</p>
<div class="bar" role="progressbar" aria-label="${t.name}" aria-valuemin="0" aria-valuemax="${c.n}" aria-valuenow="${c.k}"><b style="width:${c.k/c.n*100}%"></b>${c.by<c.n?`<i style="left:${c.by/c.n*100}%"></i>`:''}</div>
<div class="n"><span>${c.k}／${c.n} 件</span><span>今天應到 ${c.by} 件</span></div>
${l&&!o?`<p class="last">截至 ${md(l.done)}：${esc(l.t)}</p>`:''}
<ul class="${o?'all':''}">${(o?c.it:c.left.slice(0,3)).map(x=>li(t,x)).join('')}</ul>
<div class="act"><button data-open="${t.id}" aria-expanded="${!!o}">${o?'收起':'看全部、加項目'}</button>${c.diff<0?`<button data-re="${t.id}">從今天重排剩下的</button>`:''}${S[t.id]?.re?.from?`<button data-un="${t.id}">恢復原本日期</button>`:''}</div>
${o?`<form class="add" data-add="${t.id}"><input type="text" id="n-${t.id}" maxlength="80" placeholder="加一件自己的事" aria-label="項目名稱" required><input type="date" id="d-${t.id}" value="${today()}" aria-label="日期" required><button>加入</button></form>`:''}`};
const drawCard=id=>{const e=$('t-'+id);if(!e)return;const ul=e.querySelector('ul'),y=ul?.scrollTop,f=document.activeElement,fid=e.contains(f)?f.id:'',v=$('n-'+id)?.value,dv=$('d-'+id)?.value;
  e.innerHTML=card(T[id]);const u=e.querySelector('ul');if(u&&y)u.scrollTop=y;if(v){$('n-'+id).value=v}if(dv&&$('d-'+id))$('d-'+id).value=dv;if(fid)$(fid)?.focus({preventScroll:true})};
const AT='progress-at',stamp=()=>{const s=localStorage.getItem(AT);if(!s)return'';const d=new Date(s);return`截至 <b>${d.getMonth()+1}/${d.getDate()} ${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}</b>，`};
const drawTop=()=>{let k=0,n=0,late=0,ahead=0,td=0;const now=today();
  $('rows').innerHTML=Object.values(T).map(t=>{const c=calc(t);k+=c.k;n+=c.n;c.diff<0?late++:c.diff>0&&ahead++;for(const x of c.it)if(x.done===now)td++;
    const a=X(c.start),b=X(c.it.at(-1).d);return`<button class="r" data-go="${t.id}" style="--c:${t.c}" aria-label="${t.name}，${c.st[1]}"><span>${t.name}</span><div class="lane"><u style="left:${a}%;width:${Math.max(1,b-a)}%"></u>${c.reach&&c.reach>=A?`<b style="left:${Math.min(a,X(c.reach))}%;width:${Math.max(1.5,X(c.reach)-Math.min(a,X(c.reach)))}%"></b>`:''}${t.mark?`<em style="left:${X(t.mark)}%"></em>`:''}</div></button>`}).join('');
  $('grid').innerHTML=['01','02','03','04','05','06','07'].map(m=>`<div class="mon" style="left:${X('2027-'+m+'-01')}%">${+m}月</div>`).join('')+`<div id="now" style="left:${X(now)}%"><i>今天 ${md(now)}</i></div>`;
  $('sum').innerHTML=dead?esc(dead):!ready?'讀取進度中…':`${stamp()}完成 <b>${k}</b>／${n} 件，今天勾了 <b>${td}</b> 件${late?`，<b>${late}</b> 項落後`:''}${ahead?`，<b>${ahead}</b> 項超前`:''}${off?'。目前連不上同步，變更先存在這台，連上會自動補送':''}`};
const drawAll=()=>{$('nav').innerHTML=['全部',...PLAN.map(g=>g.g)].map(g=>`<button data-f="${g}" aria-pressed="${g==filter}">${g}</button>`).join('');
  $('list').innerHTML=PLAN.filter(g=>filter=='全部'||g.g==filter).map(g=>`<section><h2>${g.g}</h2><div class="g">${g.tracks.map(t=>`<article class="t" id="t-${t.id}" style="--c:${t.c}">${card(t)}</article>`).join('')}</div></section>`).join('');drawTop()};
let tm;const toast=(m,un)=>{const e=$('toast');e.firstElementChild.textContent=m;$('undo').hidden=!un;$('undo').onclick=()=>{e.hidden=true;un&&un()};e.hidden=false;clearTimeout(tm);tm=setTimeout(()=>e.hidden=true,6000)};
// 每個項目一份文件，一次只送一筆寫入
const flush=async id=>{if(busy[id]||!pend[id])return;busy[id]=pend[id];pend[id]=null;const r=db.doc('tracks/'+id);
  try{if(srv[id])await r.update(busy[id]);else await r.set(mix({},busy[id]));srv[id]=mix(srv[id]||{},busy[id])}
  catch(e){pend[id]=null;S[id]=srv[id]||{};drawCard(id);drawTop();toast(e&&e.name=='QuotaExceededError'?'空間滿了，這次沒有存到':'這次沒有存到，請再試一次')}
  busy[id]=null;if(pend[id])flush(id)};
const save=(id,p)=>{if(!db||!ready){toast(dead||'還在讀取進度，請等一下再勾');drawCard(id);return false}S[id]=mix(S[id]||{},p);pend[id]=mix(pend[id]||{},p);drawCard(id);drawTop();flush(id);return true};
document.addEventListener('change',e=>{const {t,i}=e.target.dataset;if(!i||e.target.type!='checkbox')return;const on=e.target.checked,old=S[t]?.done?.[i]||null,x=calc(T[t]).it.find(x=>x.id==i);
  if(save(t,{done:{[i]:on?today():null}}))toast((on?'完成：':'取消完成：')+x.t,()=>save(t,{done:{[i]:old}}))});
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;
  if(d.f){filter=d.f;drawAll()}
  else if(d.go){filter='全部';drawAll();$('t-'+d.go).scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'})}
  else if(d.open){open[d.open]=!open[d.open];drawCard(d.open);const u=$('t-'+d.open).querySelector('.all'),f=u?.querySelector('li:not(.d)');if(f)u.scrollTop=f.offsetTop-u.offsetTop-46;$('t-'+d.open).querySelector('[data-open]').focus({preventScroll:true})}
  else if(d.re){const old=S[d.re]?.re||null,ids=calc(T[d.re]).left.filter(x=>!x.x).map(x=>x.id);if(save(d.re,{re:{from:today(),ids}}))toast('剩下的已從今天重新排開',()=>save(d.re,{re:old||{from:null,ids:[]}}))}
  else if(d.un){const old=S[d.un].re;if(save(d.un,{re:{from:null,ids:[]}}))toast('已恢復原本日期',()=>save(d.un,{re:old}))}
  else if(d.del){const old=S[d.t].extra[d.del];if(save(d.t,{extra:{[d.del]:null}}))toast('已刪除：'+old.t,()=>save(d.t,{extra:{[d.del]:old}}))}});
document.addEventListener('submit',e=>{const id=e.target.dataset.add;if(!id)return;e.preventDefault();const n=$('n-'+id),t=n.value.trim(),d=$('d-'+id).value;if(!t||!d)return;
  if(!db||!ready){toast(dead||'還在讀取進度，請等一下');return}n.value='';save(id,{extra:{['x'+Date.now().toString(36)]:{t,d}}});toast('已加入：'+t)});
// 進度存在資料庫，手機和電腦共用。這個瀏覽器也留一份（KEY）和還沒送出的變更（WAIT），沒網路時照樣能勾，連上再補送。
const KEY='progress-v1',WAIT='progress-wait',FB=window.FBTEST||'https://firestore.googleapis.com/v1',DOCS='projects/joanooo/databases/(default)/documents';
const get=(k,d)=>JSON.parse(localStorage.getItem(k)||'null')||d,set=(k,v)=>localStorage.setItem(k,JSON.stringify(v));
const load=()=>{const all=get(KEY,{});for(const id in T){S[id]=all[id]||{};srv[id]=all[id]||{}}};
const queue=(id,p)=>set(WAIT,[...get(WAIT,[]),{n:Date.now().toString(36)+Math.random().toString(36).slice(2,8),id,p}]);
const store={doc:p=>{const id=p.split('/')[1],w=async v=>{queue(id,v);const all=get(KEY,{});all[id]=mix(all[id]||{},v);set(KEY,all);localStorage.setItem(AT,new Date().toISOString());sync()};return{set:w,update:w}}};
// 同步功能上線前就在這個瀏覽器勾的：只送出和搬過來的紀錄不一樣的部分
const carry=()=>{const old=get(KEY,null);if(!old||localStorage.getItem(WAIT)!==null)return;
  for(const id in old){const a=old[id],b=SEED[id]||{},p={};
    for(const f of ['done','extra'])for(const k in a[f]||{})if(JSON.stringify(a[f][k])!==JSON.stringify((b[f]||{})[k]))(p[f]=p[f]||{})[k]=a[f][k];
    if(a.re)p.re=a.re;if(Object.keys(p).length)queue(id,p)}};
let going=false,again=false;
// Firestore 的欄位格式互轉
const enc=v=>v==null?{nullValue:null}:Array.isArray(v)?{arrayValue:{values:v.map(enc)}}:typeof v=='object'?{mapValue:{fields:Object.fromEntries(Object.entries(v).map(([k,x])=>[k,enc(x)]))}}:{stringValue:String(v)};
const decode=v=>v.mapValue?fields(v.mapValue.fields):v.arrayValue?(v.arrayValue.values||[]).map(decode):v.stringValue??null;
const fields=f=>Object.fromEntries(Object.entries(f||{}).map(([k,x])=>[k,decode(x)]));
const once=async()=>{const sent=get(WAIT,[]),c=new AbortController(),t=setTimeout(()=>c.abort(),15000),name=DOCS+'/progress/'+SYNCKEY;let r,at;
  const call=async(u,o)=>{const q=await fetch(FB+'/'+u,{signal:c.signal,...o});if(!q.ok)throw Error('sync '+q.status);return q.json()};
  try{if(sent.length){let all={};for(const x of sent)all=mix(all,{[x.id]:x.p});
      // 只更新有動到的欄位，兩台同時勾不同項目也不會互相蓋掉
      const paths=[];for(const id in all)for(const f in all[id])if(f=='re')paths.push(id+'.re');else for(const k in all[id][f])paths.push(id+'.'+f+'.'+k);
      await call(DOCS+':commit',{method:'POST',body:JSON.stringify({writes:[{update:{name,fields:enc(all).mapValue.fields},updateMask:{fieldPaths:paths}}]})})}
    const got=await call(name);r=fields(got.fields);at=got.updateTime}finally{clearTimeout(t)}
  const ids=new Set(sent.map(x=>x.n)),rest=get(WAIT,[]).filter(x=>!ids.has(x.n));for(const x of rest)r[x.id]=mix(r[x.id]||{},x.p);
  const snap=()=>localStorage.getItem(KEY)+localStorage.getItem(AT),before=snap();set(WAIT,rest);set(KEY,r);if(at&&!rest.length)localStorage.setItem(AT,at);return before!==snap()};
const show=()=>{load();if(document.activeElement?.closest?.('.add'))drawTop();else Object.keys(T).forEach(drawCard),drawTop()};
const sync=async()=>{if(going){again=true;return}going=true;
  try{const ch=navigator.locks?await navigator.locks.request('progress-sync',once):await once(),was=off;off=false;if(ch)show();else if(was)drawTop()}
  catch(e){console.warn(e);if(!off){off=true;drawTop()}}
  going=false;if(again){again=false;sync()}};
const boot=()=>{try{carry();if(!get(KEY,null))set(KEY,SEED);if(localStorage.getItem(WAIT)===null)set(WAIT,[]);load();db=store;ready=true}
  catch(e){dead='這個瀏覽器不允許儲存，沒辦法記錄進度'}
  drawAll();if(!ready)return;sync();
  setInterval(()=>{if(!document.hidden)sync()},20000);addEventListener('online',sync);document.addEventListener('visibilitychange',()=>{if(!document.hidden)sync()})};
addEventListener('storage',e=>{if(e.key===KEY&&ready)show()});
let last=today();setInterval(()=>{if(today()!=last){last=today();drawAll()}},60000);document.addEventListener('visibilitychange',()=>{if(!document.hidden&&today()!=last){last=today();drawAll()}});
boot();
}
