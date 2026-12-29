// 改寫自 joanooo.github.io 的 js/index.js：同樣的四色流星，頁面看不到時會暫停。
{
const cv=document.getElementById('meteors'),x=cv.getContext('2d'),still=matchMedia('(prefers-reduced-motion:reduce)');
const colors=['147,197,253','196,181,253','186,230,253','221,214,254'],R=Math.random;
let w,h,ms=[],raf=0,last=0;
const born=m=>{const s=Math.floor(R()*4),small=w<480;
  [m.x,m.y]=s==0?[R()*w,-20]:s==1?[w+20,R()*h]:s==2?[R()*w,h+20]:[-20,R()*h];
  const a=Math.atan2(h/2+(R()-.5)*h*.8-m.y,w/2+(R()-.5)*w*.8-m.x),v=(small?1.2:1.5)+R()*3;
  return Object.assign(m,{dx:Math.cos(a),dy:Math.sin(a),v,len:(small?40:60)+R()*100,lw:.5+R()*1.5,al:.4+R()*.6,life:0,max:80+R()*80,c:colors[Math.floor(R()*4)]})};
const size=()=>{const nw=innerWidth,nh=innerHeight,d=Math.min(2,devicePixelRatio||1),re=nw!==w;w=nw;h=nh;cv.width=w*d;cv.height=h*d;x.setTransform(d,0,0,d,0,0);
  if(re)ms=Array.from({length:w<480?10:w<1024?15:20},()=>{const m=born({});m.life=R()*m.max;m.x+=m.dx*m.v*m.life;m.y+=m.dy*m.v*m.life;return m})};
const frame=t=>{raf=requestAnimationFrame(frame);const k=Math.min(3,(t-last)/16.7||1);last=t;x.clearRect(0,0,w,h);
  for(const m of ms){m.x+=m.dx*m.v*k;m.y+=m.dy*m.v*k;m.life+=k;if(m.life>m.max)born(m);
    const p=m.life/m.max,a=m.al*(p<.2?p/.2:p>.7?1-(p-.7)/.3:1),tx=m.x-m.dx*m.len,ty=m.y-m.dy*m.len,g=x.createLinearGradient(tx,ty,m.x,m.y);
    g.addColorStop(0,`rgba(${m.c},0)`);g.addColorStop(.6,`rgba(${m.c},${a*.4})`);g.addColorStop(1,`rgba(${m.c},${a})`);
    x.beginPath();x.moveTo(tx,ty);x.lineTo(m.x,m.y);x.strokeStyle=g;x.lineWidth=m.lw;x.lineCap='round';x.stroke();
    x.beginPath();x.arc(m.x,m.y,m.lw+.6,0,7);x.fillStyle=`rgba(${m.c},${a})`;x.fill()}};
const run=()=>{cancelAnimationFrame(raf);x.clearRect(0,0,w,h);if(!document.hidden&&!still.matches)raf=requestAnimationFrame(t=>{last=t;frame(t)})};
size();run();addEventListener('resize',size);document.addEventListener('visibilitychange',run);still.addEventListener('change',run);
}
