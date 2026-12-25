import {CHARS,ARENAS,MODES,INFO} from '/shared/roster.js';
const $=id=>document.getElementById(id),g=$('cv').getContext('2d'),sock=io();
let S=null,parts=[],rings=[],shake=0,flash=0,banner=null,sel=null,cursor=null,prev={},ease={},pos={},trail={};
const opts=(el,a)=>el.innerHTML=a.map((n,i)=>`<option value="${i}">${n}</option>`).join('');
opts($('mode'),MODES);opts($('arena'),ARENAS.map(a=>a.n));
sock.on('connect',()=>sock.emit('host',{...JSON.parse(sessionStorage.room||'{}'),origin:location.origin},r=>{
  sessionStorage.room=JSON.stringify({code:r.code,key:r.key});$('qr').src=r.qr;$('code').textContent=r.code;$('url').textContent=r.url;}));
$('mode').onchange=$('arena').onchange=()=>sock.emit('setup',{mode:+$('mode').value,arena:+$('arena').value});
$('start').onclick=()=>sock.emit('start');
$('menu').onclick=()=>sock.emit('menu');
$('again').onclick=()=>sock.emit('rematch');
sock.on('lobby',l=>{
  sel=l.phase==='select'?l.players:null;$('lobby').hidden=l.phase!=='lobby';if(!l.playing){$('result').hidden=true;S=null;pos={};}
  $('mode').value=l.mode;$('arena').value=l.arena;
  const on=l.players.filter(p=>p.on).length;$('count').textContent=`${on}/8 players connected`;$('start').disabled=on<2;
  $('list').innerHTML=l.players.map(p=>`<div style="color:${CHARS[p.char].c}">P${p.num} ${p.name}: ${CHARS[p.char].n}${p.on?'':' (reconnecting)'}</div>`).join('');
});
sock.on('lobby',l=>{for(const p of l.players){if(prev[p.id]!==p.char+':'+p.ready){prev[p.id]=p.char+':'+p.ready;cursor=p.id;if(p.ready)flash=.25;}}});
sock.on('over',o=>{$('title').textContent=o.title;$('rows').innerHTML=o.rows.map(r=>`<div>${r[0]}: ${r[1]} KOs</div>`).join('');$('result').hidden=false;$('again').focus();});
function burst(x,y,c,n,v){for(let i=0;i<n&&parts.length<500;i++){const a=Math.random()*7,s=Math.random()*v;parts.push({x,y,c,vx:Math.cos(a)*s,vy:Math.sin(a)*s,l:.3+Math.random()*.4});}}
sock.on('state',s=>{S=s;for(const e of s.events){
  if(e.t==='hit'){burst(e.x,e.y,e.c,14,600);shake=Math.max(shake,e.d);}
  else if(e.t==='wave')rings.push({...e,r:20,max:e.d});
  else if(e.t==='beam')rings.push({...e,life:.3});
  else if(e.t==='ult'){banner={text:e.d,c:e.c,l:1.2};flash=.5;shake=25;burst(e.x,e.y,e.c,60,800);}
  else{burst(e.x,e.y,e.c,e.t==='ko'||e.t==='boom'?70:12,e.t==='dust'?200:800);if(e.t==='boom'){rings.push({...e,r:30,max:e.d});shake=30;flash=.3;}}
}});
const line=(c,w,...p)=>{g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)g.lineTo(p[i],p[i+1]);g.stroke();};
const circle=(x,y,r,c,fill)=>{g.beginPath();g.arc(x,y,r,0,7);if(fill){g.fillStyle=c;g.fill();}else{g.strokeStyle=c;g.lineWidth=8;g.stroke();}};
// limb: two segments; angles from straight down, positive = forward
function limb(x,y,a,b,len,c){const mx=x+Math.sin(a)*len,my=y+Math.cos(a)*len,ex=mx+Math.sin(b)*len,ey=my+Math.cos(b)*len;line(c,10,x,y,mx,my,ex,ey);return[ex,ey];}
function fighter(f,p,t){
  const C=CHARS[f.char],run=Math.abs(f.vx)>30,air=f.vy!==0,w=Math.sin(t*16),br=Math.sin(t*3)*3;
  let lean=run?.3:0,L=[.3,.05],R=[-.3,-.4],A=[.5,1.9],B=[.1,1.7];
  if(run){L=[w*.9,w*.9-.6];R=[-w*.9,-w*.9-.6];A=[-w,-w+1.2];B=[w,w+1.2];}
  if(air){L=[1.1,-.3];R=[-.2,-1.1];A=[2.2,2.8];B=[-1.2,-.6];}
  if(f.act==='a0'){A=[1.57,1.57];lean=.25;}
  if(f.act==='a1'){B=[1.6,1.6];lean=.45;}
  if(f.act==='a2'){L=[1.8,1.8];lean=-.4;}
  if(f.act==='special'){A=B=[1.5,1.6];lean=.2;}
  if(f.act==='dash'){lean=1;A=B=[-1.4,-1.5];}
  if(f.act==='ult'){A=[2.6,3];B=[-2.6,-3];}
  if(f.block){A=[1.2,3];B=[1,2.8];lean=-.1;}
  if(f.stun){lean=-.6;A=[-1,-1.8];B=[-.5,-1.2];}
  if(f.id){const e=ease[f.id]||(ease[f.id]=[...L,...R,...A,...B,lean]),to=[...L,...R,...A,...B,lean];to.forEach((v,i)=>e[i]+=(v-e[i])*.4);L=[e[0],e[1]];R=[e[2],e[3]];A=[e[4],e[5]];B=[e[6],e[7]];lean=e[8];}
  g.save();g.translate(p.x,p.y);g.scale(f.face,1);
  if(f.dead){g.rotate(-1.5);g.globalAlpha=Math.max(.15,f.dead/3);}
  else if(f.inv>0)g.globalAlpha=.65;
  g.shadowColor=C.c;g.shadowBlur=f.ult>=100||f.act?22:0;
  const hy=-58+(run?Math.abs(w)*5:br),cx=Math.sin(lean)*45,cy=hy-Math.cos(lean)*45;
  limb(0,hy,...L,30,C.c);limb(0,hy,...R,30,C.c);
  line(C.c,11,0,hy,cx,cy);limb(cx,cy,...B,26,C.c);
  circle(cx*1.4,cy-22,18,C.c,true);circle(cx*1.4+8,cy-25,4,'#fff',true);
  gear(f.char,cx*1.4,cy-22,C.c);
  line(C.c,5,cx*1.4-10,cy-28,cx*1.4-45-(run?20:0),cy-28+w*8);
  const[hx,hh]=limb(cx,cy,...A,26,C.c);
  if(C.w){const d=f.act[0]==='a'?0:-.8,ex=hx+Math.cos(d)*75,ey=hh+Math.sin(d)*75;line('#fff',6,hx,hh,ex,ey);if(C.w==='scythe')line(C.c,9,ex,ey,ex+10,ey+25,ex-12,ey+45);}
  if(f.act[0]==='a'){g.globalAlpha=.5;g.beginPath();g.arc(cx,cy,95,-.8,.8);g.strokeStyle='#fff';g.lineWidth=14;g.stroke();}
  if(f.block){g.globalAlpha=.6;circle(15,-70,75,C.c);}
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
function scene(a,t){
  const A=ARENAS[a],gr=g.createLinearGradient(0,0,0,900);gr.addColorStop(0,A.sky[0]);gr.addColorStop(1,A.sky[1]);g.fillStyle=gr;g.fillRect(-50,-50,1700,1000);
  for(let i=0;i<18;i++){const x=i*97%1600;
    if(a===0){if(i<8){g.fillStyle='#2a1c38';g.fillRect(i*220,450,30,330);g.fillRect(i*220-40,450,110,22);}}
    if(a===1)circle(x,780-(t*90+i*131)%700,4+i%4,'#ffa12b',true);
    if(a===2){g.fillStyle='#0b0b25';g.fillRect(i*95,300+i*67%300,80,600);g.fillStyle=i%2?'#ff2bd6':'#20e8ff';for(let y=0;y<8;y++)g.fillRect(i*95+15,330+i*67%300+y*55,12,18);}
    if(a===3)for(let k=0;k<3;k++)circle((x+t*20+k*45)%1800-90,120+i*83%550,35,'#ffffff55',true);}
  g.fillStyle=A.floor;g.fillRect(-50,780,1700,170);if(a===1)line('#ff5a00',8,0,830,300,810,700,860,1100,815,1600,850);
  for(const[x,y,w]of A.p){g.fillStyle=A.floor;g.fillRect(x,y,w,24);line('#fff9',4,x,y,x+w,y);}
}
let last=performance.now();
(function draw(now){
  requestAnimationFrame(draw);const dt=Math.min(.05,(now-last)/1000)||0,t=now/1000;last=now;
  if(sel){g.lineCap='round';select(t);}
  g.save();g.lineCap='round';if(shake>.5){g.translate((Math.random()-.5)*shake,(Math.random()-.5)*shake);shake*=.86;}
  if(!sel)  scene(S?S.arena:+$('arena').value,t);
  if(S){
    for(const f of S.f){
      const p=pos[f.id]||(pos[f.id]={x:f.x,y:f.y}),k=Math.hypot(f.x-p.x,f.y-p.y)>200?1:.5;p.x+=(f.x-p.x)*k;p.y+=(f.y-p.y)*k;
      const q=trail[f.id]||(trail[f.id]=[]);q.push([p.x,p.y-60]);if(q.length>8)q.shift();
      if(f.act==='dash'||f.act==='ult'){g.globalAlpha=.4;line(CHARS[f.char].c,35,...q.flat());g.globalAlpha=1;}
      if(f.ult>=100&&!f.dead)burst(p.x+Math.random()*40-20,p.y-30,CHARS[f.char].c,1,120);
      fighter(f,p,t);
      g.textAlign='center';g.font='900 26px system-ui';g.fillStyle='#fff';g.fillText(f.name,p.x,p.y-155);
    }
    for(const s of S.shots){circle(s.x,s.y,s.r,s.c,true);circle(s.x,s.y,s.r/2,'#fff',true);burst(s.x,s.y,s.c,2,100);}
  }
  rings=rings.filter(r=>{
    if(r.t==='beam'){r.life-=dt;line(r.c,r.d.w*r.life*4,r.x,r.y,r.x+r.d.f*1600,r.y);line('#fff',r.d.w*r.life,r.x,r.y,r.x+r.d.f*1600,r.y);return r.life>0;}
    r.r+=1400*dt;circle(r.x,r.y,r.r,r.c);return r.r<r.max;});
  parts=parts.filter(p=>{p.l-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=600*dt;if(p.l<=0)return false;g.fillStyle=p.c;g.fillRect(p.x,p.y,7,7);return true;});
  g.restore();
  if(S){S.f.forEach((f,i)=>{const w=1600/S.f.length,x=i*w+8;g.textAlign='left';g.fillStyle='#000a';g.fillRect(x,10,w-16,75);
      g.fillStyle=CHARS[f.char].c;g.font='900 22px system-ui';g.fillText(`${f.name} ${f.kills} KO`,x+8,34,w-32);
      g.fillStyle=f.hp>30?'#3ee66b':'#ff3b3b';g.fillRect(x+8,42,(w-32)*f.hp/100,18);g.fillStyle='#ffd23f';g.fillRect(x+8,66,(w-32)*f.ult/100,9);});
    g.textAlign='center';g.fillStyle='#fff';g.font='900 56px Impact';g.fillText(S.time,800,145);}
  if(S&&S.intro>0){g.fillStyle='#000a';g.fillRect(0,300,1600,300);
    S.f.forEach((f,i)=>{const x=1600*(i+.5)/S.f.length;text(`P${i+1} ${f.name}`,x,520,32,CHARS[f.char].c,'center',1500/S.f.length);text(CHARS[f.char].n,x,560,26,'#fff','center',1500/S.f.length);});
    text(S.intro>1?Math.ceil(S.intro-1):'FIGHT!',800,440,130,'#ffd23f');}
  if(flash>0){g.fillStyle=`rgba(255,255,255,${flash})`;g.fillRect(0,0,1600,900);flash-=dt*2;}
  if(banner&&(banner.l-=dt)>0){g.fillStyle='#000b';g.fillRect(0,190,1600,110);g.fillStyle=banner.c;g.textAlign='center';g.font='italic 900 70px Impact';g.fillText(banner.text,800,270);}
})(last);
