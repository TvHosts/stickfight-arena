import {CHARS,ARENAS} from '../shared/roster.js';
export const W=1600,H=900,FLOOR=780,DT=1/60;
export const BIT={l:1,r:2,j:4,a:8,b:16,s:32,u:64,d:128,c:256};
export function createMatch(players,mode,arena){
  return {mode,arena,time:120,intro:4,shots:[],events:[],over:null,f:players.map((p,i)=>spawn({id:p.id,name:p.name,char:p.char,team:mode===1?i%2:i,kills:0,prev:0},i,players.length))};
}
function spawn(f,i,n){return Object.assign(f,{x:150+1300*(i+.5)/n,y:FLOOR,vx:0,vy:0,face:i<n/2?1:-1,hp:100,ult:f.ult||0,cd:0,dcd:0,atk:0,combo:0,chain:0,stun:0,inv:1.5,dead:0,air:0,fly:0,links:0,act:'',actT:0,block:false,jumps:0,done:false})}
const foes=(m,f)=>m.f.filter(o=>o!==f&&!o.dead&&o.team!==f.team);
const fx=(m,t,x,y,c,d)=>m.events.push({t,x,y,c,d});
function hit(m,s,t,dmg,kx,ky,stun=.25){
  if(t.dead||t.inv>0||m.over)return;
  const C=CHARS[s.char],blk=t.block&&Math.sign(s.x-t.x||1)===t.face;
  dmg*=C.pw*(blk?.2:.75);if(!blk)m.stop=dmg>8?.12:.045;const k=(blk?.25:1)/CHARS[t.char].wt;
  t.hp-=dmg;t.vx=kx*k;t.vy=ky*k;
  if(!blk){t.stun=stun;t.act='';}
  s.ult=Math.min(100,s.ult+dmg*1.3);t.ult=Math.min(100,t.ult+dmg*.7);
  m.events.push({t:blk?'block':'hit',x:t.x,y:t.y-70,c:C.c,d:dmg,s:s.id});
  if(t.hp<=0){t.hp=0;t.dead=3;s.kills++;fx(m,'ko',t.x,t.y-70,CHARS[t.char].c);}
}
const cx=x=>Math.max(40,Math.min(W-40,x));
const near=(m,f)=>foes(m,f).sort((a,b)=>Math.hypot(a.x-f.x,a.y-f.y)-Math.hypot(b.x-f.x,b.y-f.y))[0];
// homing rush: each press vanishes to the foe; the 6th hit launches, one chase allowed
function strike(m,f){
  const t=near(m,f),c=CHARS[f.char].c;
  if(!f.chain){f.combo=-1;f.links=0;}
  f.combo=(f.combo+1)%6;const end=f.combo===5;
  f.chain=.7;f.atk=end?.4:.15;f.act='a'+f.combo%3;f.actT=.15;f.air=.35;
  if(!t||Math.hypot(t.x-f.x,t.y-f.y)>(f.links?1500:520)){f.vx=f.face*900;f.chain=0;return;}
  f.face=Math.sign(t.x-f.x)||f.face;
  const x=cx(t.x-f.face*70);
  if(Math.hypot(x-f.x,t.y-f.y)>60)fx(m,'vanish',f.x,f.y-70,c,{x,y:t.y-70});
  f.x=x;f.y=t.y;f.vy=0;f.vx=f.face*90;
  if(t.act[0]==='a'&&t.actT>.07&&!t.stun){fx(m,'clash',(f.x+t.x)/2,f.y-70,c);f.vx=-f.face*1000;t.vx=f.face*1000;f.act=t.act='';f.atk=t.atk=.35;f.chain=t.chain=0;return;}
  hit(m,f,t,end?12:4,f.face*(end?1600:90),end?-650:-60,end?.7:.33);
  t.air=end?0:.35;t.fly=end?.7:0;
  if(end&&++f.links>1)f.chain=0;
}
const area=(m,f,x,y,r,dmg,push,stun)=>foes(m,f).forEach(o=>{if(Math.hypot(o.x-x,o.y-70-y)<r)hit(m,f,o,dmg,Math.sign(o.x-x||1)*push,-push*.6,stun)});
const shot=(m,f,o)=>m.shots.push({o:f.id,x:f.x+f.face*50,y:f.y-75,vx:f.face*900,vy:0,r:22,dmg:13,life:1.6,c:CHARS[f.char].c,...o});
function beam(m,f,w,dmg){
  fx(m,'beam',f.x,f.y-75,CHARS[f.char].c,{f:f.face,w});
  foes(m,f).forEach(o=>{if((o.x-f.x)*f.face>0&&Math.abs(o.y-f.y)<w)hit(m,f,o,dmg,f.face*700,-250,.4)});
}
function special(m,f){
  const k=CHARS[f.char].s,c=CHARS[f.char].c;f.cd=3;f.act='special';f.actT=.35;f.done=false;
  if(k==='shot')shot(m,f,{});
  if(k==='ice')shot(m,f,{dmg:9,freeze:1.1});
  if(k==='laser')beam(m,f,60,12);
  if(k==='slam'){area(m,f,f.x,f.y-40,230,16,700);fx(m,'wave',f.x,f.y,c,230);}
  if(k==='guard'){f.inv=1.2;area(m,f,f.x,f.y-70,170,9,800);fx(m,'wave',f.x,f.y-70,c,170);}
  if(k==='pull'){foes(m,f).forEach(o=>{if(Math.abs(o.x-f.x)<450)hit(m,f,o,9,(f.x-o.x)*2.5,-350,.5)});fx(m,'wave',f.x,f.y-70,c,450);}
  if(k==='dash'){f.act='dash';f.actT=.22;f.hitSet=new Set();}
  if(k==='blink'){const o=foes(m,f).sort((a,b)=>Math.abs(a.x-f.x)-Math.abs(b.x-f.x))[0];
    fx(m,'smoke',f.x,f.y-70,c);
    if(o){f.x=Math.max(40,Math.min(W-40,o.x-o.face*75));f.y=o.y;f.face=Math.sign(o.x-f.x)||1;hit(m,f,o,15,f.face*500,-300);}}
}
function ultimate(m,f){
  const k=CHARS[f.char].u,c=CHARS[f.char].c;f.ult=0;f.act='ult';f.actT=k==='frenzy'?1.2:.8;f.inv=f.actT;f.done=false;f.tick=0;
  fx(m,'ult',f.x,f.y-70,c,`${f.name}: ${CHARS[f.char].n}`);
}
function ultStep(m,f){
  const k=CHARS[f.char].u,c=CHARS[f.char].c;f.tick-=DT;
  if(k==='frenzy'){if(f.tick<=0){f.tick=.18;area(m,f,f.x+f.face*60,f.y-70,190,6,150,.35);fx(m,'wave',f.x,f.y-70,c,190);}return;}
  if(f.done||f.actT>.4)return;f.done=true;
  if(k==='nova'){area(m,f,f.x,f.y-70,420,35,1100,.6);fx(m,'boom',f.x,f.y-70,c,420);}
  if(k==='beam')beam(m,f,150,34);
  if(k==='meteors')foes(m,f).forEach(o=>shot(m,f,{x:o.x,y:-40,vx:0,vy:1300,r:45,dmg:28,life:1.5}));
}
export function step(m,inputs){
  if(m.over)return;
  if(m.stop>0){m.stop-=DT;return;}
  if(m.intro>0){m.intro-=DT;for(const i of inputs.values())i.hit=0;return;}
  m.time-=DT;
  m.f.forEach((f,i)=>{
    const inp=inputs.get(f.id)||{held:0,hit:0},held=inp.held,press=inp.hit;inp.hit=0;
    const C=CHARS[f.char];
    for(const k of['cd','dcd','atk','stun','inv','chain','actT','air','fly'])f[k]=Math.max(0,f[k]-DT);
    if(f.dead){
      if(m.mode===0||m.mode===3){f.dead-=DT;if(f.dead<=0){f.dead=0;spawn(f,i,m.f.length);}}
      else f.dead=Math.max(.01,f.dead-DT);
    }
    if(!f.actT)f.act='';
    const free=!f.dead&&!f.stun;
    if(f.stun&&!f.dead&&press&BIT.d&&f.ult>=25){const o=near(m,f);if(o){
      f.ult-=25;f.stun=0;f.inv=.35;const x=cx(o.x-o.face*80);fx(m,'vanish',f.x,f.y-70,'#fff',{x,y:o.y-70});f.x=x;f.y=o.y;f.vy=0;f.face=o.face;f.air=.25;}}
    f.block=free&&!f.act&&!!(held&BIT.b);
    const ch=free&&!!(held&BIT.c)&&!f.block&&f.vy===0&&(!f.act||f.act==='charge');
    if(ch){f.act='charge';f.actT=.05;f.vx=0;f.ult=Math.min(100,f.ult+28*DT);}
    else if(free&&press&BIT.d&&!f.dcd&&!f.act){f.act='step';f.actT=.16;f.dcd=.45;f.air=.2;f.block=false;fx(m,'dust',f.x,f.y,'#ddd');}
    else if(free&&!f.act&&!f.block){
      const d=inp.x||0;
      f.vx=d*C.sp;if(d)f.face=Math.sign(d);
      if(press&BIT.j&&f.jumps<3){f.vy=-950;f.jumps++;fx(m,'dust',f.x,f.y,'#ddd');}
      if(press&BIT.u&&f.ult>=100)ultimate(m,f);
      else if(press&BIT.s&&!f.cd)special(m,f);
      else if(press&BIT.a&&!f.atk)strike(m,f);
    } else if(f.block||f.act==='ult'||f.dead)f.vx*=.8;
    if(f.act==='step')f.vx=f.face*1100;
    if(f.act==='ult')ultStep(m,f);
    if(f.act==='dash'){f.vx=f.face*1500;f.vy=0;foes(m,f).forEach(o=>{if(!f.hitSet.has(o)&&Math.hypot(o.x-f.x,o.y-f.y)<90){f.hitSet.add(o);hit(m,f,o,16,f.face*600,-400,.4);}});}
    if(f.stun)f.vx*=f.fly?.985:.94;
    if(f.fly&&(f.x<=31||f.x>=W-31)){f.vx*=-.7;f.fly=0;fx(m,'boom',f.x,f.y-70,'#fff',150);}
    const oy=f.y;if(f.air&&f.vy>=0)f.vy=0;else f.vy+=2600*DT;f.x=Math.max(30,Math.min(W-30,f.x+f.vx*DT));f.y+=f.vy*DT;
    let ground=f.y>=FLOOR?FLOOR:null;
    if(f.vy>=0)for(const[px,py,pw]of ARENAS[m.arena].p)if(oy<=py&&f.y>=py&&f.x>px&&f.x<px+pw)ground=py;
    if(ground!==null){f.y=ground;f.vy=0;f.jumps=0;}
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
