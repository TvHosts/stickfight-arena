import express from 'express';
import http from 'http';
import {Server} from 'socket.io';
import QRCode from 'qrcode';
import {randomUUID} from 'crypto';
import {fileURLToPath} from 'url';
import {createMatch,step,DT} from './engine.js';
import {CHARS,ARENAS,MODES} from '../shared/roster.js';
const dir=p=>fileURLToPath(new URL(p,import.meta.url));
const app=express(),srv=http.createServer(app),io=new Server(srv,{maxHttpBufferSize:2000});
app.get('/server/engine.js',(q,r)=>r.sendFile(dir('./engine.js')));
app.use(express.static(dir('../client')));app.use('/shared',express.static(dir('../shared')));
const rooms=new Map();
const lobby=r=>io.to(r.code).emit('lobby',{mode:r.mode,arena:r.arena,playing:!!r.match,phase:r.match?'fight':r.select?'select':'lobby',players:[...r.players.values()].map(({id,name,char,on,num,ready})=>({id,name,char,on,num,ready}))});
const int=(v,n)=>Number.isInteger(v)&&v>=0&&v<n?v:0;
io.on('connection',s=>{
  let room,me,host=false;
  s.on('host',async({code,key,origin}={},ack)=>{
    if(typeof ack!=='function')return;
    let r=rooms.get(code);
    if(!r||r.key!==key){
      do code=Math.random().toString(36).slice(2,6).toUpperCase();while(rooms.has(code));
      r={code,key:randomUUID(),mode:0,arena:0,players:new Map(),inputs:new Map(),match:null,seen:Date.now()};rooms.set(code,r);
    }
    room=r;host=true;s.join(r.code);
    const url=`${process.env.PUBLIC_URL||String(origin)}/pad.html?room=${r.code}`;
    ack({code:r.code,key:r.key,url,qr:await QRCode.toDataURL(url,{width:600,margin:1})});lobby(r);
  });
  s.on('join',({code,name,token}={},ack)=>{
    if(typeof ack!=='function'||me||host)return;
    const r=rooms.get(String(code).toUpperCase());
    if(!r)return ack({error:'Room not found. Scan the QR code on the TV again.'});
    let p=[...r.players.values()].find(p=>p.token===token);
    if(!p){
      if(r.players.size>=8)return ack({error:'This room is full.'});
      let num=1;while([...r.players.values()].some(p=>p.num===num))num++;
      p={id:randomUUID(),token:randomUUID(),num,char:num-1,name:''};r.players.set(p.id,p);
    }
    p.name=String(name||'').replace(/[<>&"']/g,'').trim().slice(0,12)||p.name||`Player ${p.num}`;
    p.on=true;p.sid=s.id;room=r;me=p;s.join(r.code);
    ack({token:p.token,num:p.num});lobby(r);
  });
  s.on('nav',({dx,dy}={})=>{
    if(!me||me.sid!==s.id||!room.select||room.match||me.ready)return;
    me.char=(me.char+Math.sign(dx|0)+4*Math.sign(dy|0)+12)%12;lobby(room);
  });
  s.on('pick',i=>{if(me&&me.sid===s.id&&room.select&&!room.match&&!me.ready){me.char=int(i,CHARS.length);lobby(room);}});
  s.on('ready',v=>{if(me&&me.sid===s.id&&room.select&&!room.match){me.ready=!!v;begin(room);lobby(room);}});
  s.on('input',v=>{
    if(!me||me.sid!==s.id||!v||!Number.isInteger(v.b))return;
    const i=room.inputs.get(me.id)||{held:0,hit:0},b=v.b&511;
    i.hit|=b&~i.held;i.held=b;i.x=Math.max(-1,Math.min(1,Number(v.x)||0));i.y=Math.max(-1,Math.min(1,Number(v.y)||0));room.inputs.set(me.id,i);
  });
  s.on('setup',({mode,arena}={})=>{if(host&&!room.match){room.mode=int(mode,MODES.length);room.arena=int(arena,ARENAS.length);lobby(room);}});
  s.on('start',()=>{
    if(!host||room.match||room.select||[...room.players.values()].filter(p=>p.on).length<2)return;
    room.select=true;room.players.forEach(p=>p.ready=false);lobby(room);
  });
  s.on('rematch',()=>{if(host&&room.match){room.match=null;room.select=true;begin(room);lobby(room);}});
  s.on('menu',()=>{if(host){room.match=null;room.select=false;for(const[id,p]of room.players)if(!p.on)room.players.delete(id);lobby(room);}});
  s.on('disconnect',()=>{
    if(!me||me.sid!==s.id)return;
    me.on=false;room.inputs.delete(me.id);
    if(!room.match)setTimeout(()=>{if(!me.on&&!room.match){room.players.delete(me.id);lobby(room);}},20000);
    begin(room);lobby(room);
  });
});
function begin(r){
  const ps=[...r.players.values()].filter(p=>p.on);
  if(!r.select||r.match||ps.length<2||!ps.every(p=>p.ready))return;
  r.inputs.clear();r.match=createMatch(ps,r.mode,r.arena);
}
let n=0;
setInterval(()=>{
  n++;
  for(const r of rooms.values()){
    if(io.sockets.adapter.rooms.has(r.code))r.seen=Date.now();else if(Date.now()-r.seen>600000){rooms.delete(r.code);continue;}
    const m=r.match;if(!m)continue;
    step(m,r.inputs);
    if(n%6===0)for(const f of m.f){const p=r.players.get(f.id);if(p?.on)io.to(p.sid).emit('me',{hp:f.hp,cd:f.cd,dcd:f.dcd,ult:f.ult,time:Math.ceil(m.time)});}
    if(n%2===0||m.over){
      io.to(r.code).volatile.emit('state',{time:Math.ceil(m.time),intro:m.intro,arena:m.arena,shots:m.shots,events:m.events,
        f:m.f.map(({hitSet,prev,...f})=>f)});
      m.events=[];
    }
    if(m.over&&!m.sent){m.sent=true;io.to(r.code).emit('over',{title:m.over,rows:[...m.f].sort((a,b)=>b.kills-a.kills).map(f=>[f.name,f.kills])});}
  }
},DT*1000);
srv.listen(process.env.PORT||3000,()=>console.log('StickFight on',process.env.PORT||3000));
