// name,color,speed,power,weight,special,ultimate,weapon
export const CHARS=`Flame Warrior,#ff5a1f,430,1.15,1,slam,nova,
Thunder Ninja,#ffe83b,580,.85,.85,dash,frenzy,
Shadow Assassin,#a45cff,520,1,.85,blink,frenzy,blade
Ice Guardian,#6fe3ff,370,1,1.25,ice,meteors,
Void Mage,#d13cff,390,1.05,.95,pull,nova,
Wind Fighter,#5dffb0,540,.9,.85,shot,frenzy,
Earth Brawler,#c98b4a,340,1.3,1.35,slam,meteors,
Light Knight,#fff3b0,400,1,1.15,guard,beam,blade
Cyber Fighter,#00f0d0,450,1,1,laser,beam,
Dragon Warrior,#ff2e4d,420,1.15,1.05,shot,beam,
Psychic,#ff7ad9,430,1,.9,pull,meteors,
Reaper,#b9c6d8,410,1.2,1,dash,nova,scythe`.split('\n').map(r=>{const[n,c,sp,pw,wt,s,u,w]=r.split(',');return{n,c,sp:+sp,pw:+pw,wt:+wt,s,u,w}});
// platforms: [x,y,width]
export const ARENAS=[
{n:'Training Grounds',sky:['#3b2a55','#e08a5b'],floor:'#5a3b28',p:[[250,560,300],[1050,560,300]]},
{n:'Volcanic Arena',sky:['#160404','#8a1c06'],floor:'#2a1512',p:[[180,580,260],[670,430,260],[1160,580,260]]},
{n:'Cyber City',sky:['#050522','#3a1064'],floor:'#10102a',p:[[150,600,340],[1110,600,340],[620,400,360]]},
{n:'Sky Temple',sky:['#2468c9','#bfe6ff'],floor:'#d8cfb8',p:[[130,610,280],[470,460,240],[890,460,240],[1190,610,280],[680,300,240]]}];
export const MODES=['Free-for-All','Team Battle','Last Stickman Standing','Score Battle'];
// fighting style, special name, ultimate name
export const INFO=`Explosive brawler|Magma Slam|Inferno Nova
Lightning rushdown|Volt Dash|Storm Frenzy
Teleporting killer|Shadow Step|Night Flurry
Heavy zoner|Freeze Shard|Glacier Fall
Gravity control|Void Pull|Singularity
Fast aerial|Air Blade|Cyclone
Slow powerhouse|Quake Slam|Rockfall
Defensive blade|Holy Guard|Dawn Beam
Ranged tech|Pulse Laser|Orbital Beam
All-round power|Dragon Orb|Dragon Breath
Crowd control|Mind Grip|Mind Rain
Reach and damage|Reap Dash|Soul Burst`.split('\n').map(r=>r.split('|'));
