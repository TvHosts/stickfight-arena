import {CHARS,ARENAS} from '../shared/roster.js';
export const W=1600,H=900,FLOOR=780,DT=1/60;
export const BIT={l:1,r:2,j:4,a:8,b:16,s:32,u:64,d:128,c:256};
export function createMatch(players,mode,arena){
  return {mode,arena,time:120,intro:4,shots:[],events:[],over:null,f:players.map((p,i)=>spawn({id:p.id,name:p.name,char:p.char,team:mode===1?i%2:i,kills:0,prev:0},i,players.length))};
}
function spawn(f,i,n){return Object.assign(f,{x:150+1300*(i+.5)/n,y:450,vx:0,vy:0,face:i<n/2?1:-1,hp:100,en:100,ult:f.ult||0,cd:0,dcd:0,stun:0,fly:0,inv:1.5,dead:0,act:'',t:0,dur:0,chain:0,cn:0,guard:0,done:false,block:false})}
const foes=(m,f)=>m.f.filter(o=>o!==f&&!o.dead&&o.team!==f.team);
const fx=(m,t,x,y,c,d)=>m.events.push({t,x:x|0,y:y|0,c,d});
const act=(f,a,d)=>{f.act=a;f.t=0;f.dur=d;f.done=false;};
// light beats smash, smash beats block, block beats light
function hit(m,s,t,dmg,kx,ky,stun,o={}){
  if(t.dead||t.inv>0||m.over)return false;
  const C=CHARS[s.char],front=Math.sign(s.x-t.x||1)===t.face;
  if(t.block&&front&&!o.br){
    if(t.guard<.18&&!o.far){s.stun=.6;s.vx=-kx*.6;act(s,'',0);t.en=Math.min(100,t.en+30);fx(m,'clash',(s.x+t.x)/2,t.y-70,'#fff');m.stop=.12;return false;}
    t.hp-=dmg*.1;t.en=Math.max(0,t.en-dmg*2);t.vx=kx*.3;fx(m,'block',t.x,t.y-70,'#8cf');
  }else{
    dmg*=C.pw;t.hp-=dmg;const k=1/CHARS[t.char].wt;t.vx=kx*k;t.vy=ky*k;t.stun=stun;t.fly=o.launch?stun:0;act(t,'',0);
    s.ult=Math.min(100,s.ult+dmg*1.4);t.ult=Math.min(100,t.ult+dmg);m.stop=o.launch?.11:.05;
    m.events.push({t:'hit',x:t.x|0,y:(t.y-70)|0,c:C.c,d:dmg,s:s.id});
  }
  if(t.hp<=0){t.hp=0;t.dead=3;s.kills++;fx(m,'ko',t.x,t.y-70,CHARS[t.char].c);}
  return true;
}
const area=(m,f,x,y,r,dmg,push,o)=>foes(m,f).forEach(q=>{if(Math.hypot(q.x-x,q.y-70-y)<r)hit(m,f,q,dmg,Math.sign(q.x-x||1)*push,-push*.4,.45,o)});
const shot=(m,f,o)=>m.shots.push({o:f.id,x:f.x+f.face*50,y:f.y-75,vx:f.face*1000,vy:0,r:22,dmg:11,life:1.3,c:CHARS[f.char].c,...o});
function beam(m,f,w,dmg){fx(m,'beam',f.x,f.y-75,CHARS[f.char].c,{f:f.face,w});
  foes(m,f).forEach(o=>{if((o.x-f.x)*f.face>0&&Math.abs(o.y-f.y)<w)hit(m,f,o,dmg,f.face*900,-150,.5,{far:1,launch:1})});}
function special(m,f){
  const k=CHARS[f.char].s,c=CHARS[f.char].c;
  if(k==='shot')shot(m,f,{});
  if(k==='ice')shot(m,f,{dmg:8,freeze:.8});
  if(k==='laser')beam(m,f,45,11);
  if(k==='slam'||k==='guard'){if(k==='guard')f.inv=.6;area(m,f,f.x,f.y-70,190,12,900,{launch:1});fx(m,'wave',f.x,f.y-70,c,190);}
  if(k==='pull'){foes(m,f).forEach(o=>{if(Math.hypot(o.x-f.x,o.y-f.y)<320)hit(m,f,o,6,(f.x-o.x)*3,(f.y-o.y)*3,.3,{far:1})});fx(m,'wave',f.x,f.y-70,c,320);}
  if(k==='dash'){f.vx=f.face*1700;f.inv=.2;area(m,f,f.x+f.face*140,f.y-70,150,13,600);}
  if(k==='blink'){fx(m,'smoke',f.x,f.y-70,c);f.x=Math.max(40,Math.min(W-40,f.x+f.face*330));f.inv=.25;}
}
function ultimate(m,f){
  const k=CHARS[f.char].u,c=CHARS[f.char].c;
  if(k==='nova'){area(m,f,f.x,f.y-70,400,32,1400,{br:1,launch:1});fx(m,'boom',f.x,f.y-70,c,400);}
  if(k==='beam')beam(m,f,130,32);
  if(k==='meteors')foes(m,f).forEach(o=>shot(m,f,{x:o.x,y:-60,vx:0,vy:1100,r:45,dmg:28,life:1.6}));
  if(k==='frenzy'){f.vx=f.face*1400;area(m,f,f.x+f.face*120,f.y-70,230,28,1300,{br:1,launch:1});fx(m,'wave',f.x,f.y-70,c,230);}
}
export function step(m,inputs){
  if(m.over)return;
  if(m.stop>0){m.stop-=DT;return;}
  if(m.intro>0){m.intro-=DT;for(const i of inputs.values())i.hit=0;return;}
  m.time-=DT;
  m.f.forEach((f,i)=>{
    const inp=inputs.get(f.id)||{held:0,hit:0},held=inp.held,press=inp.hit;inp.hit=0;
    const C=CHARS[f.char],ix=inp.x||0,iy=inp.y||0;
    for(const k of['stun','inv','chain','fly'])f[k]=Math.max(0,f[k]-DT);
    if(f.dead){
      if(m.mode===0||m.mode===3){f.dead-=DT;if(f.dead<=0){spawn(f,i,m.f.length);return;}}
      f.vy+=2000*DT;
    }
    if(f.act&&(f.t+=DT)>=f.dur)act(f,'',0);
    const free=!f.dead&&!f.stun&&!f.act;
    const blk=free&&!!(held&BIT.b)&&f.en>0;f.guard=blk?f.guard+DT:0;f.block=blk;
    if(free&&!blk){
      if(press&BIT.u&&f.ult>=100){f.ult=0;f.inv=.8;act(f,'ult',.75);fx(m,'ult',f.x,f.y-70,C.c,`${f.name}: ${C.n}`);}
      else if(press&BIT.s&&f.en>=40){f.en-=40;act(f,'special',.45);}
      else if(press&BIT.d&&f.en>=30){f.en-=30;f.inv=.15;act(f,'step',.2);const n=Math.hypot(ix,iy)||1;f.vx=(ix||iy?ix/n:f.face)*1500;f.vy=iy/n*1500;fx(m,'dust',f.x,f.y-70,'#fff');}
      else if(press&BIT.j&&f.en>=20){f.en-=20;act(f,'sm',.62);}
      else if(press&BIT.a&&f.en>=8){f.en-=8;f.cn=f.chain?f.cn:0;act(f,'a'+f.cn,.3);f.vx=f.face*520;f.vy=iy*420;}
      else if(held&BIT.c){f.en=Math.min(100,f.en+45*DT);f.ult=Math.min(100,f.ult+7*DT);f.vx*=.8;f.vy*=.8;f.charge=true;}
    }
    f.charging=free&&!f.act&&!!(held&BIT.c);
    if(!f.dead&&!f.stun){
      if(!f.act||f.act==='sm'){
        const sp=C.sp*(f.block||f.charging?.2:f.act?.35:1.15);
        f.vx+=(ix*sp-f.vx)*.16;f.vy+=(iy*sp-f.vy)*.16;
        if(ix&&!f.act&&!f.block)f.face=Math.sign(ix);
      }else if(f.act!=='step'){f.vx*=.9;f.vy*=.9;}
    }else if(!f.dead){f.vx*=f.fly?.975:.9;f.vy*=.94;}
    // strikes only connect with what is actually in front of you
    const sw=f.act==='sm';
    if(!f.done&&((f.act[0]==='a'&&f.t>.08)||(sw&&f.t>.3))){
      f.done=true;const last=f.act==='a2';let got=false;
      for(const o of foes(m,f)){const dx=(o.x-f.x)*f.face;
        if(dx>-20&&dx<(C.w?150:120)+(sw?25:0)&&Math.abs(o.y-f.y)<85)got=hit(m,f,o,sw?14:last?8:4,f.face*(sw?1500:last?1100:260),sw?-400:iy*300,sw?.6:last?.4:.28,{br:sw,launch:sw||last})||got;}
      if(got&&!sw){f.cn=(f.cn+1)%3;f.chain=last?0:.55;f.dur=last?.45:.2;}else if(!got){f.chain=0;f.dur=sw?.85:.5;}
    }
    if(!f.done&&f.act==='special'&&f.t>.18){f.done=true;special(m,f);}
    if(!f.done&&f.act==='ult'&&f.t>.45){f.done=true;ultimate(m,f);}
    if(!f.act&&!f.block&&!f.charging&&!f.stun)f.en=Math.min(100,f.en+22*DT);
    f.x+=f.vx*DT;f.y+=f.vy*DT;
    if(f.x<30||f.x>W-30){f.x=Math.max(30,Math.min(W-30,f.x));if(f.fly){fx(m,'boom',f.x,f.y-70,'#fff',120);f.fly=0;}f.vx*=-.6;}
    if(f.y<190){f.y=190;f.vy=0;}
    if(f.y>FLOOR){f.y=FLOOR;if(f.fly&&f.vy>500){fx(m,'dust',f.x,f.y,'#ddd');f.vy*=-.5;}else f.vy=0;}
    f.cd=Math.max(0,3*(1-f.en/40));f.dcd=Math.max(0,1-f.en/30);
  });
  m.shots=m.shots.filter(s=>{
    s.x+=s.vx*DT;s.y+=s.vy*DT;s.life-=DT;
    const f=m.f.find(p=>p.id===s.o);
    const t=foes(m,f).find(o=>Math.hypot(o.x-s.x,o.y-60-s.y)<s.r+35);
    if(t){hit(m,f,t,s.dmg,Math.sign(s.vx)*450,-300,s.freeze||.3);return false;}
    if(s.vy&&s.y>FLOOR){fx(m,'boom',s.x,FLOOR,s.c,100);return false;}
    return s.life>0;
  });
  const alive=m.f.filter(f=>!f.dead),teams=new Set(alive.map(f=>f.team));
  const best=[...m.f].sort((a,b)=>b.kills-a.kills||b.hp-a.hp)[0];
  const elim=(m.mode===1||m.mode===2)&&teams.size<=1;
  if(elim||m.time<=0||(m.mode===3&&best.kills>=10)){
    const w=elim?alive[0]:best;
    m.over=!w?'Draw':m.mode===1?(elim||teams.size===1?`Team ${w.team?'Blue':'Red'} wins`:'Time up: draw'):`${w.name} wins`;
  }
}
