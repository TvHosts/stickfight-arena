import {CHARS,ARENAS,MODES,INFO} from '/shared/roster.js';
import {createMatch,step,BIT,DT} from '/server/engine.js';
let V=null,demo=null,acc=0;
const $=id=>document.getElementById(id),g=$('cv').getContext('2d'),sock=io();
let S=null,parts=[],rings=[],shake=0,flash=0,banner=null,sel=null,cursor=null,prev={},ease={},pos={},trail={},combos={},hp={},ko=0;
const cam={x:800,y:450,z:1},FL=780;
const opts=(el,a)=>el.innerHTML=a.map((n,i)=>`<option value="${i}">${n}</option>`).join('');
opts($('mode'),MODES);opts($('arena'),ARENAS.map(a=>a.n));
sock.on('connect',()=>sock.emit('host',{...JSON.parse(sessionStorage.room||'{}'),origin:location.origin},r=>{
  sessionStorage.room=JSON.stringify({code:r.code,key:r.key});$('qr').src=r.qr;$('code').textContent=r.code;$('url').textContent=r.url;}));
$('mode').onchange=$('arena').onchange=()=>sock.emit('setup',{mode:+$('mode').value,arena:+$('arena').value});
$('start').onclick=()=>sock.emit('start');
$('menu').onclick=()=>sock.emit('menu');
$('again').onclick=()=>sock.emit('rematch');
sock.on('lobby',l=>{
  sel=l.phase==='select'?l.players:null;$('lobby').hidden=l.phase!=='lobby';if(!l.playing){$('result').hidden=true;S=null;pos={};combos={};hp={};ko=0;banner=null;}
  $('mode').value=l.mode;$('arena').value=l.arena;
  const on=l.players.filter(p=>p.on).length;$('count').textContent=`${on}/8 players connected`;$('start').disabled=on<2;
  $('list').innerHTML=l.players.map(p=>`<div style="color:${CHARS[p.char].c}">P${p.num} ${p.name}: ${CHARS[p.char].n}${p.on?'':' (reconnecting)'}</div>`).join('');
});
sock.on('lobby',l=>{for(const p of l.players){if(prev[p.id]!==p.char+':'+p.ready){prev[p.id]=p.char+':'+p.ready;cursor=p.id;if(p.ready)flash=.25;}}});
sock.on('over',o=>{$('title').textContent=o.title;$('rows').innerHTML=o.rows.map(r=>`<div>${r[0]}: ${r[1]} KOs</div>`).join('');$('result').hidden=false;$('again').focus();});
function burst(x,y,c,n,v){for(let i=0;i<n*.35&&parts.length<90;i++){const a=Math.random()*7,s=Math.random()*v;parts.push({x,y,c,vx:Math.cos(a)*s,vy:Math.sin(a)*s,l:.3+Math.random()*.4});}}
sock.on('state',s=>{S=s;effects(s);});
function effects(s){for(const e of s.events){
  if(e.t==='hit'){burst(e.x,e.y,e.c,14,600);rings.push({t:'star',x:e.x,y:e.y,c:e.c,life:.18});const h=combos[e.s];combos[e.s]={n:h&&h.l>0?h.n+1:1,l:1.5};shake=Math.max(shake,e.d);}
  else if(e.t==='vanish'){rings.push({t:'zip',x:e.x,y:e.y,c:e.c,d:e.d,life:.22});burst(e.x,e.y,'#fff',8,300);}
  else if(e.t==='clash'){rings.push({t:'wave',x:e.x,y:e.y,c:'#fff',r:20,max:360});burst(e.x,e.y,e.c,60,1100);flash=.45;shake=30;}
  else if(e.t==='wave')rings.push({...e,r:20,max:e.d});
  else if(e.t==='beam')rings.push({...e,life:.3});
  else if(e.t==='ult'){banner={text:e.d,c:e.c,l:1.2};flash=.5;shake=25;burst(e.x,e.y,e.c,60,800);}
  else{if(e.t==='ko')ko=1.2;burst(e.x,e.y,e.c,e.t==='ko'||e.t==='boom'?70:12,e.t==='dust'?200:800);if(e.t==='boom'){rings.push({...e,r:30,max:e.d});shake=30;flash=.3;}}
}}
// menu runs a real CPU fight behind it
function attract(dt){
  if(!demo||demo.over){const c=Math.random()*12|0;demo=createMatch([{id:'d0',name:'',char:c},{id:'d1',name:'',char:(c+5)%12}],0,+$('arena').value);demo.intro=0;}
  demo.arena=+$('arena').value;
  for(acc+=dt;acc>DT;acc-=DT){
    const inp=new Map(demo.f.map((f,i)=>{const r=Math.random(),o=demo.f[1-i],dx=o.x-f.x,dy=o.y-f.y,close=Math.abs(dx)<130,hit=f.ult>=100?BIT.u:close&&r<.07?BIT.a:close&&r<.085?BIT.j:r<.09?BIT.s:r<.096?BIT.d:0;return[f.id,{held:close&&o.act&&Math.random()<.3?BIT.b:0,hit,x:Math.abs(dx)>90?Math.sign(dx):dx>0?.1:-.1,y:Math.abs(dy)>30?Math.sign(dy):0}];}));
    step(demo,inp);effects(demo);demo.events=[];
  }
}
const line=(c,w,...p)=>{g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)g.lineTo(p[i],p[i+1]);g.stroke();};
const circle=(x,y,r,c,fill)=>{g.beginPath();g.arc(x,y,r,0,7);if(fill){g.fillStyle=c;g.fill();}else{g.strokeStyle=c;g.lineWidth=8;g.stroke();}};
// skin, hair, outfit
const LOOK=['#ffd2a6,#ff7a1a,#c92a12','#f1c49a,#ffe83b,#2b2f4a','#d9b8a0,#6a35c9,#22182f','#e8f6ff,#9ff0ff,#2477b8','#b98ae0,#e9d5ff,#3d1466','#ffd9b3,#5dffb0,#146b52','#c58a5c,#3b2314,#7a4a22','#ffe0bd,#fff3b0,#e8e8f0','#d8d8e4,#00f0d0,#263844','#f0b98d,#ff2e4d,#f08a12','#ffd6e8,#ff7ad9,#5b2a6e','#cfd6df,#f4f7fb,#14141c'].map(r=>r.split(','));
const INK='#0c0814';
// two-segment limb with dark outline and a glove or boot
function limb(x,y,a,b,len,c,end){const mx=x+Math.sin(a)*len,my=y+Math.cos(a)*len,ex=mx+Math.sin(b)*len,ey=my+Math.cos(b)*len;
  line(INK,19,x,y,mx,my,ex,ey);line(c,12,x,y,mx,my,ex,ey);circle(ex,ey,11,INK,true);circle(ex,ey,8,end,true);return[ex,ey];}
function aura(c,t){g.save();g.globalCompositeOperation='lighter';
  for(const[k,a]of[[1,.3],[.65,.45]]){g.globalAlpha=a;g.fillStyle=c;g.beginPath();g.moveTo(-60*k,5);
    for(let i=0;i<=8;i++){const x=(i-4)*15*k;g.lineTo(x-8,-50);g.lineTo(x*1.2,-(150+Math.sin(t*18+i*2)*30-Math.abs(i-4)*16)*k);}
    g.lineTo(60*k,5);g.fill();}g.restore();}
function fighter(f,p,t,dt=.016){
  const C=CHARS[f.char],[skin,hair,suit]=LOOK[f.char],a=f.act||'',k=a?f.t/f.dur:0,sp=Math.hypot(f.vx,f.vy),fwd=f.vx*f.face,bob=Math.sin(t*4+f.char)*4;
  let lean=Math.max(-.5,Math.min(1.25,fwd/450)),L=[.5,-.5],R=[-.15,-.8],A=[.7,2.2],B=[.2,1.9];
  if(sp>200){L=[-.5,-.8];R=[-.9,-1.3];A=[1,1.9];B=[-1,-1.3];}
  if(a==='a0'){A=k<.25?[-.6,2]:[1.57,1.57];lean=.5;}
  if(a==='a1'){B=k<.25?[-.9,1.8]:[1.6,1.6];A=[-.7,1];lean=.7;}
  if(a==='a2'){L=k<.25?[.3,-1.5]:[1.8,1.8];R=[-.7,-1];lean=-.4;}
  if(a==='sm'){if(f.t<.3){A=[-2.6,-3];B=[-2.3,-2.8];lean=-.5;}else{A=[1.2,.7];B=[1,.5];lean=.9;}}
  if(a==='special'){A=B=f.t<.18?[-1.2,1.6]:[1.55,1.57];}
  if(a==='step'){lean=1.3;A=B=[-1.4,-1.5];L=[-1,-1.2];R=[-1.3,-1.5];}
  if(a==='ult'||f.charging){A=[-.9,.4];B=[.9,-.4];L=[.7,.1];R=[-.7,-.1];lean=0;}
  if(f.block){A=[1.2,3];B=[1,2.8];lean=-.15;}
  if(f.stun){lean=-.8;A=[-1.6,-2.2];B=[-.9,-1.6];L=[1.2,.5];R=[.5,-.3];}
  const to=[...L,...R,...A,...B,lean],e=ease[f.id]||(ease[f.id]=[...to]),q=1-Math.exp(-dt*(a?38:14));
  if(f.id)to.forEach((v,i)=>e[i]+=(v-e[i])*q);else to.forEach((v,i)=>e[i]=v);
  g.save();g.translate(p.x,p.y+(f.stun?0:bob));g.scale(f.face,1);
  if(f.dead){g.translate(0,-30);g.rotate(-1.5);}else if(f.fly){g.translate(0,-60);g.rotate(-t*14);g.translate(0,60);}
  if(f.ult>=100||f.charging||a==='ult'){g.globalAlpha=.4;const h=170+Math.sin(t*20)*15;poly(C.c,[[-55,10],[-40,-90],[-60,-120],[-15,-130],[0,-h],[18,-125],[55,-135],[38,-80],[55,10]]);g.globalAlpha=1;}
  const hy=-56,cx=Math.sin(e[8])*42,cy=hy-Math.cos(e[8])*42,hx=cx*1.35,top=cy-23;
  const w=Math.sin(t*(sp>200?22:7)+f.char),tail=40+Math.min(80,sp/9);
  poly(C.c,[[cx,cy-6],[cx-tail*.6,cy+4+w*10-f.vy*.03],[cx-tail-20,cy+18-w*16-f.vy*.07],[cx-tail*.5,cy+26+w*8],[cx-4,cy+12]]);
  limb(-3,hy,e[2],e[3],29,suit,C.c);limb(cx,cy,e[6],e[7],24,skin,C.c);
  line(INK,30,0,hy,cx,cy);line(suit,23,0,hy,cx,cy);
  limb(3,hy,e[0],e[1],29,suit,C.c);
  circle(hx,top,21,INK,true);circle(hx,top,18,skin,true);
  g.save();g.translate(hx,top);g.scale(1.3,1.3);gear(f.char,0,-3,hair);g.restore();
  line(INK,5,hx+3,top-3,hx+15,top+1);
  const[x,y]=limb(cx,cy,e[4],e[5],24,skin,C.c);
  if(C.w){const d=a[0]==='a'||a==='sm'?0:-.8,ex=x+Math.cos(d)*80,ey=y+Math.sin(d)*80;line(INK,11,x,y,ex,ey);line('#fff',5,x,y,ex,ey);}
  if((a[0]==='a'&&k>.2&&k<.7)||(a==='sm'&&f.t>.3&&f.t<.45)){const r=a==='sm'?125:95;g.beginPath();g.arc(cx,cy,r,-1.2,.8);g.strokeStyle=C.c;g.lineWidth=a==='sm'?34:18;g.stroke();g.strokeStyle='#fff';g.lineWidth=6;g.stroke();}
  if(a==='sm'&&f.t<.3)circle(x,y,12+f.t*60,'#ffd23f',true);
  if(f.block){g.globalAlpha=.35;circle(12,-70,78,'#8cf',true);g.globalAlpha=1;}
  g.restore();
}
// headgear gives each fighter its own silhouette: point list around the head
const GEAR=[[-16,-8,-20,-42,-4,-24,4,-48,10,-22,22,-34,16,-8],[-20,-10,20,-10,20,-2,-48,4],[-24,12,-18,-24,4,-34,22,-10,4,-18],[-18,-12,-22,-38,-6,-20,0,-44,6,-20,22,-38,18,-12],
[-44,-10,0,-18,44,-10,8,-20,0,-52,-8,-20],[-12,-16,-46,-30,-8,-26,-30,-48,14,-16],[-24,-6,-20,-24,20,-24,24,-6],[-14,-18,0,-46,14,-18],[-20,-14,22,-14,26,0,0,-4],[-16,-12,-30,-40,-2,-20,12,-20,34,-40,18,-10],[-6,-28,0,-40,6,-28,0,-20],[-30,18,-22,-30,8,-36,26,-6,6,-20,-10,-8]];
function gear(i,x,y,c){g.beginPath();const q=GEAR[i];for(let k=0;k<q.length;k+=2)g.lineTo(x+q[k],y+q[k+1]);g.closePath();g.fillStyle=c;g.fill();g.strokeStyle='#fff';g.lineWidth=2;g.stroke();}
function text(s,x,y,size,c='#fff',align='center',max){g.font=`italic 900 ${size}px Impact,sans-serif`;g.textAlign=align;g.fillStyle=c;g.fillText(s,x,y,max);}
const dummy=(char,act='')=>({char,act,vx:0,vy:0,face:1,hp:100,ult:0,inv:0});
function model(f,x,y,k,t){g.save();g.translate(x,y);g.scale(k,k);fighter(f,{x:0,y:0},t);g.restore();}
function select(t){
  g.fillStyle='#0d0922';g.fillRect(0,0,1600,900);text('Choose your fighter',540,80,64,'#ffd23f');
  CHARS.forEach((C,i)=>{
    const x=40+i%4*250,y=110+Math.floor(i/4)*220,on=sel.filter(p=>p.char===i);
    g.fillStyle=C.c+(on.length?'55':'22');g.fillRect(x,y,238,208);
    model(dummy(i),x+119,y+170,1,t+i);text(C.n,x+119,y+198,26);
    on.forEach((p,k)=>{const col=CHARS[p.num-1].c,m=4+k*7+Math.sin(t*6)*2;g.strokeStyle=col;g.lineWidth=6;g.strokeRect(x+m,y+m,238-m*2,208-m*2);text(`P${p.num}`,x+14+k*44,y+34,28,col,'left');});
  });
  const p=sel.find(p=>p.id===cursor)||sel[0];if(!p)return;
  const C=CHARS[p.char],I=INFO[p.char],gr=g.createRadialGradient(1320,330,20,1320,330,330);gr.addColorStop(0,C.c+'88');gr.addColorStop(1,'#0d0922');
  g.fillStyle=gr;g.fillRect(1050,20,530,750);
  model(dummy(p.char,t%4<1?'a'+Math.floor(t/4)%3:''),1310,500,3,t);
  if(Math.random()<.4)burst(1220+Math.random()*200,500,C.c,1,150);
  text(C.n,1320,85,56,C.c);text(I[0],1320,550,30);
  text(`Special: ${I[1]}`,1320,590,28);text(`Ultimate: ${I[2]}`,1320,625,28);
  [['Attack',C.pw/1.3],['Speed',C.sp/580],['Weight',C.wt/1.35]].forEach(([n,v],i)=>{const y=660+i*34;text(n,1180,y+16,24,'#fff','right');g.fillStyle='#fff3';g.fillRect(1200,y,320,18);g.fillStyle=C.c;g.fillRect(1200,y,320*v,18);});
  sel.forEach((p,i)=>{const x=20+i*196,col=CHARS[p.num-1].c;g.fillStyle=p.ready?col:'#221a48';g.fillRect(x,795,186,88);
    text(`P${p.num} ${p.name}`,x+93,832,28,p.ready?'#000':col,'center',170);text(p.ready?'Ready':'Choosing',x+93,868,26,p.ready?'#000':'#fff');});
}
const PAL=[['#ffb04a','#7a2f55','#3f5a6e','#1c2b3c'],['#ff7a1f','#5a1020','#4a2430','#1d0d14'],['#d4389a','#160a3a','#33306e','#101030'],['#bfe8ff','#2f6fc4','#4f7890','#22405a']];
function poly(c,pts,o=g){o.beginPath();for(const[x,y]of pts)o.lineTo(x,y);o.closePath();o.fillStyle=c;o.fill();o.strokeStyle=INK;o.lineWidth=5;o.stroke();}
const cache={};
function layers(a){return cache[a]||(cache[a]=[0,1,2].map(l=>{const cv=document.createElement('canvas');cv.width=2600;cv.height=900;const o=cv.getContext('2d'),pts=[[0,900]];
  for(let i=0;i<16;i++){const x=i*170,h=(i*i*53+l*97+a*31)%230,b=540+l*100;pts.push([x,b-h],[x+55,b-h-70],[x+120,b-h+30],[x+125,b-30]);}
  pts.push([2600,900]);o.globalAlpha=.55+l*.18;poly(PAL[a][l+1],pts,o);return cv;}));}
const bg={};
function scene(a){
  if(!bg[a]){const c=bg[a]=document.createElement('canvas');c.width=1400;c.height=720;const o=c.getContext('2d'),P=PAL[a],gr=o.createLinearGradient(0,0,0,600);
    gr.addColorStop(0,P[1]);gr.addColorStop(1,P[0]);o.fillStyle=gr;o.fillRect(0,0,1400,720);o.fillStyle='#ffe9a866';o.beginPath();o.arc(950,270,110,0,7);o.fill();
    layers(a).forEach((l,i)=>o.drawImage(l,-300-i*170,0,2080,720));}
  g.drawImage(bg[a],-90-(cam.x-800)*.1,0,1780,900);
}
function stage(a){
  const P=PAL[a];poly(P[2],[[-100,FL],[1700,FL],[1700,1000],[-100,1000]]);line(P[0],7,-100,FL+7,1700,FL+7);
  for(let i=0;i<14;i++)line(a===1?'#ff6a00':INK,a===1?7:4,i*130,FL+25,i*130+45,FL+60,i*130+20,FL+110);
  for(const[x,y,w]of []){poly(P[3],[[x,y],[x+w,y],[x+w-25,y+38],[x+w*.6,y+55],[x+30,y+32]]);line(P[0],6,x+4,y+4,x+w-4,y+4);}
}
function follow(){
  const a=V.f.filter(f=>!f.dead),xs=a.map(f=>f.x),ys=a.map(f=>f.y);if(!a.length)return;
  const x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys);
  const z=Math.max(1,Math.min(2.1,1600/(x1-x0+600),900/(y1-y0+420))),hw=800/z,hh=450/z;
  const tx=Math.max(hw,Math.min(1600-hw,(x0+x1)/2)),ty=Math.max(hh,Math.min(900-hh,(y0+y1)/2-40));
  cam.z+=(z-cam.z)*.07;cam.x+=(tx-cam.x)*.1;cam.y+=(ty-cam.y)*.1;
}
function big(s,x,y,size,c){g.font=`italic 900 ${size}px Impact,sans-serif`;g.textAlign='center';g.lineJoin='round';g.lineWidth=size/6;g.strokeStyle=INK;g.strokeText(s,x,y);g.fillStyle=c;g.fillText(s,x,y);}
function hud(dt){
  const rows=Math.ceil(S.f.length/2);
  S.f.forEach((f,i)=>{const right=i%2,y=16+Math.floor(i/2)*(rows>2?108:116),c=CHARS[f.char].c;
    g.save();if(right){g.translate(1600,0);g.scale(-1,1);}
    poly('#ffb21f',[[14,y],[92,y],[92,y+78],[14,y+78]]);g.fillStyle=LOOK[f.char][2];g.fillRect(19,y+5,68,68);
    circle(53,y+48,20,LOOK[f.char][0],true);gear(f.char,53,y+45,LOOK[f.char][1]);
    const bar=(yy,h,len,v,col)=>{poly('#000a',[[100,yy],[100+len,yy],[90+len,yy+h],[100,yy+h]]);g.fillStyle=col;g.fillRect(102,yy+3,(len-14)*v,h-6);};
    const h=hp[f.id]??f.hp;hp[f.id]=h+(f.hp-h)*Math.min(1,dt*4);
    bar(y+6,28,480,hp[f.id]/100,'#ff4b3a');g.fillStyle=f.hp>30?'#57e65f':'#ffd23f';g.fillRect(102,y+9,466*f.hp/100,22);bar(y+38,18,340,f.ult/100,'#38c6ff');bar(y+60,12,260,f.en/100,'#ffd23f');
    g.restore();
    text(`P${i+1} ${f.name}  ${f.kills} KO`,right?1500:100,y+98,26,c,right?'right':'left');
    const h2=combos[f.id];if(h2&&(h2.l-=dt)>0&&h2.n>1)big(`${h2.n} Hits!`,right?1470:130,y+135,48+Math.min(20,h2.n),'#ff7a1f');});
  poly('#1b1a2e',[[725,0],[875,0],[850,82],[750,82]]);big(`${Math.floor(S.time/60)}:${String(S.time%60).padStart(2,'0')}`,800,60,50,'#fff');
}
let last=performance.now();
(function draw(now){
  requestAnimationFrame(draw);const dt=Math.min(.05,(now-last)/1000)||0,t=now/1000;last=now;g.lineCap='round';
  V=S;if(!S&&!$('lobby').hidden&&!sel){attract(dt);V=demo;}
  if(V)follow();else Object.assign(cam,{x:800,y:450,z:1});
  g.setTransform(.8,0,0,.8,0,0);g.save();
  if(shake>.5){g.translate((Math.random()-.5)*shake,(Math.random()-.5)*shake);shake*=.86;}
  if(sel)select(t);
  else{
    const a=V?V.arena:+$('arena').value,ult=V&&V.f.some(f=>f.act==='ult'),rush=V&&V.f.some(f=>f.fly>0);
    scene(a,t);
    g.translate(V===demo?1180:800,450);g.scale(cam.z,cam.z);g.translate(-cam.x,-cam.y);
    stage(a);
    if(ult||rush){g.fillStyle=ult?'#05020fbb':'#05020f55';g.fillRect(-200,-200,2000,1300);for(let i=0;i<10;i++){const y=Math.random()*900,x=Math.random()*1600;line(i%3?'#ffb34788':'#fff8',3,x,y,x+350,y+60);}}
    if(V){
      for(const f of V.f){
        const p=pos[f.id]||(pos[f.id]={x:f.x,y:f.y}),j=Math.hypot(f.x-p.x,f.y-p.y)>250?1:1-Math.exp(-dt*28);p.x+=(f.x+f.vx*.015-p.x)*j;p.y+=(f.y+f.vy*.015-p.y)*j;
        const q=trail[f.id]||(trail[f.id]=[]);q.push([p.x,p.y-60]);if(q.length>6)q.shift();
        if(f.act==='step'||f.fly){g.globalAlpha=.45;line(CHARS[f.char].c,30,...q.flat());line('#fff',8,...q.flat());g.globalAlpha=1;}
        fighter(f,p,t,dt);
        const c=CHARS[f.char].c;poly(c,[[p.x,p.y-188],[p.x+10,p.y-174],[p.x,p.y-160],[p.x-10,p.y-174]]);
      }
      for(const s of V.shots){line(s.c,s.r*1.4,s.x-s.vx*.07,s.y-s.vy*.07,s.x,s.y);circle(s.x,s.y,s.r,s.c,true);circle(s.x,s.y,s.r*.6,'#fff',true);burst(s.x,s.y,s.c,2,100);}
    }
  }
  rings=rings.filter(r=>{
    if(r.t==='beam'){r.life-=dt;const k=Math.max(0,r.life*3.3);for(const[w,c]of[[2,r.c],[1.1,r.c],[.45,'#fff']])line(c,r.d.w*w*k,r.x+r.d.f*40,r.y,r.x+r.d.f*1600,r.y);return r.life>0;}
    if(r.t==='star'){r.life-=dt;for(let i=0;i<10;i++){const q=i*.63+r.x,n=(i%2?70:150)*(1.2-r.life*4);line(i%2?r.c:'#fff',r.life*60,r.x,r.y,r.x+Math.cos(q)*n,r.y+Math.sin(q)*n);}circle(r.x,r.y,Math.max(0,r.life*200),'#fff',true);return r.life>0;}
    if(r.t==='zip'){r.life-=dt;for(const[w,c]of[[34,r.c],[8,'#fff']])line(c,w*Math.max(0,r.life*4.5),r.x,r.y,r.d.x,r.d.y);return r.life>0;}
    r.r+=1400*dt;circle(r.x,r.y,r.r,r.c);return r.r<r.max;});
  parts=parts.filter(p=>{p.l-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=600*dt;if(p.l<=0)return false;line(p.c,5,p.x,p.y,p.x-p.vx*.03,p.y-p.vy*.03);return true;});
  g.globalCompositeOperation='source-over';
  g.restore();
  if(S){
    g.save();g.translate(40,22);g.scale(.95,.95);hud(dt);g.restore();
    if(ko>0){ko-=dt;for(let i=0;i<9;i++)circle(560+i*60,430+(i%2?35:-20),95,'#d8d2c8cc',true);big('K.O.',800,430,220,'#ff7a1f');}
    if(S.intro>0){S.f.forEach((f,i)=>{const x=1600*(i+.5)/S.f.length;big(CHARS[f.char].n,x,650,34,CHARS[f.char].c);});big(S.intro>1?Math.ceil(S.intro-1):'FIGHT!',800,440,180,'#ff9a1f');}
  }
  if(flash>0){g.fillStyle=`rgba(255,255,255,${flash})`;g.fillRect(0,0,1600,900);flash-=dt*2;}
  if(banner&&(banner.l-=dt)>0){g.fillStyle='#000a';g.fillRect(0,690,1600,120);big(banner.text,800,775,76,banner.c);}
})(last);
addEventListener('keydown',e=>{const d={ArrowRight:1,ArrowLeft:-1}[e.key];if(!d)return;
  const a=[...document.querySelectorAll('.screen:not([hidden]) :is(select,button:not(:disabled))')];if(!a.length)return;
  e.preventDefault();a[(a.indexOf(document.activeElement)+d+a.length)%a.length].focus();});
addEventListener('click',()=>document.documentElement.requestFullscreen?.().catch(()=>{}),{once:true});
