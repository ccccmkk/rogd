// 규칙만 있는 파일. 그림과 소리는 V(view)가 맡는다. 그래서 화면 없이도 돌려 볼 수 있다(tools/sim.js)
const MW=44,MH=34;
let G={},V={};
const ri=n=>Math.random()*n|0, at=(x,y)=>x>=0&&y>=0&&x<G.w&&y<G.h&&G.map[y][x]===1;
const newHero=()=>({x:0,y:0,hp:150,maxHp:150,baseAtk:12,baseDef:2,bonusAtk:0,bonusDef:0,xp:0,nextXp:20,lv:1,gold:0,view:7,skills:{},perks:{},techs:[],eq:[],fate:false,fx:1,fy:0});
const atkOf=p=>p.baseAtk+p.bonusAtk+(p.skills.arcane?p.skills.arcane*Math.floor(G.floor/2):0), defOf=p=>p.baseDef+p.bonusDef;
const power=p=>Math.floor(p.maxHp*.4)+(p.baseAtk+p.bonusAtk)*4+defOf(p)*7, bossPower=f=>({10:330,20:640,30:1050}[f]||f*33);
function newRun(){ G={floor:1,p:newHero(),turn:0,combo:0,deaths:0,save:1,cleared:0,start:Date.now(),kills:0,over:false,revive:0,noHit:true,cds:{}}; genFloor(); }
function addPerk(k){ const p=G.p; if(k.sk) p.skills[k.sk]=(p.skills[k.sk]||0)+k.v; else k.f(p); p.perks[k.name]=(p.perks[k.name]||0)+1; }

// ── 층 만들기 ──
function genFloor(){
  Object.assign(G,{w:MW,h:MH,map:Array.from({length:MH},()=>new Uint8Array(MW)),seen:Array.from({length:MH},()=>new Uint8Array(MW)),mons:[],items:[],shops:[],gamblers:[],boss:null,tele:null,hole:null,sense:0,stealth:0,scan:false,pots:[],spikes:[],bombs:[],guard:0,guardCd:0,cds:G.cds||{},fury:false,qte:false,bossHit:0,torches:[]});
  if(G.floor%10===0) genBoss(); else genRooms();
  look(); V.floor?.();
}
function genRooms(){
  const rooms=[],tries=14+G.floor,put=(x,y)=>G.map[y][x]=1;
  for(let i=0;i<tries*3&&rooms.length<Math.min(11,6+(G.floor/4|0));i++){
    const w=5+ri(5),h=4+ri(4),x=2+ri(MW-w-4),y=3+ri(MH-h-5);
    if(rooms.some(r=>!(x+w+2<r.x||x>r.x+r.w+2||y+h+2<r.y||y>r.y+r.h+2))) continue;
    for(let b=y;b<y+h;b++) for(let a=x;a<x+w;a++) put(a,b); rooms.push({x,y,w,h,cx:x+(w>>1),cy:y+(h>>1)});
  }
  if(rooms.length<4){ G.map.forEach(r=>r.fill(0)); return genRooms(); }
  for(let i=0;i<rooms.length-1;i++) link(rooms[i],rooms[i+1]);
  if(rooms.length>5) link(rooms[0],rooms[2+ri(rooms.length-3)]); // 고리 길 하나: 도망칠 데가 생긴다
  function link(a,b){ for(let x=Math.min(a.cx,b.cx);x<=Math.max(a.cx,b.cx);x++) put(x,a.cy); for(let y=Math.min(a.cy,b.cy);y<=Math.max(a.cy,b.cy);y++) put(b.cx,y); }
  const p=G.p,z=ZONES[zoneOf(G.floor)],last=rooms[rooms.length-1]; p.x=rooms[0].cx; p.y=rooms[0].cy; G.stairs={x:last.cx,y:last.cy};
  const free=(x,y)=>at(x,y)&&!(x===p.x&&y===p.y)&&!(x===G.stairs.x&&y===G.stairs.y)&&![...G.items,...G.shops,...G.gamblers,...G.mons,...G.pots,...G.spikes,...(G.hole?[G.hole]:[])].some(o=>o.x===x&&o.y===y);
  const spot=r=>{ for(let i=0;i<30;i++){ const x=r.x+ri(r.w),y=r.y+ri(r.h); if(free(x,y)) return {x,y}; } return null; };
  if(Math.random()<.2){ const s=spot(rooms[1+ri(rooms.length-2)]); if(s) G.hole=s; }
  rooms.forEach((r,i)=>{
    for(let k=0;k<2;k++) if(G.map[r.y-1]?.[r.x+1+ri(r.w-2)]===0&&Math.random()<.7){ const x=r.x+1+ri(r.w-2); if(!G.map[r.y-1][x]) G.torches.push({x,y:r.y-1}); }
    if(!i) return; let s;
    if(Math.random()<.72+G.floor/140&&(s=spot(r))) elite(spawn(s.x,s.y,z.mons[ri(z.mons.length)]));
    if(Math.random()<.34+G.floor/90&&(s=spot(r))) spawn(s.x,s.y,z.mons[ri(z.mons.length)]);
    if(G.floor>5&&Math.random()<G.floor/110&&(s=spot(r))) spawn(s.x,s.y,z.mons[ri(z.mons.length)]);
    for(let k=ri(3);k>0;k--){ const x=Math.random()<.5?r.x:r.x+r.w-1,y=Math.random()<.5?r.y:r.y+r.h-1; if(free(x,y)&&at(x-1,y)!==at(x+1,y)&&at(x,y-1)!==at(x,y+1)) G.pots.push({x,y,t:Math.random()<.6?'pot':'crate'}); } // 항아리는 길을 막지 않게 방 구석에만
    if(G.floor>2&&Math.random()<.24){ const ph=ri(4),v=Math.random()<.5,c=v?r.x+1+ri(r.w-2):r.y+1+ri(r.h-2); for(let k=0;k<(v?r.h:r.w);k++){ const x=v?c:r.x+k,y=v?r.y+k:c; if(free(x,y)) G.spikes.push({x,y,ph}); } }
    if(Math.random()<.45&&(s=spot(r))) G.items.push({...s,t:Math.random()<.62?'gold':'chest'});
  });
  let s; if(Math.random()<.4&&(s=spot(rooms[1]))) G.shops.push(s); if(Math.random()<.2&&(s=spot(rooms[rooms.length>>1]))) G.gamblers.push(s);
}
function genBoss(){
  const x0=(MW-19)/2|0,y0=(MH-15)/2|0; for(let y=y0;y<y0+15;y++) for(let x=x0;x<x0+19;x++) if(!((x===x0||x===x0+18)&&(y===y0||y===y0+14))) G.map[y][x]=1;
  G.arena={x:x0,y:y0,w:19,h:15}; for(const d of[3,9,15]) G.torches.push({x:x0+d,y:y0-1});
  const p=G.p,f=G.floor,d=BOSS[f]; p.x=x0+2; p.y=y0+7; G.stairs={x:x0+16,y:y0+7};
  if(G.cleared>=f){ G.shops.push({x:x0+9,y:y0+7}); return; }
  G.boss={...d,x:x0+9,y:y0+7-(d.size>>1),maxHp:d.hp,i:0,rest:2,groggy:0,gauge:0}; G.noHit=true;
}
// 층이 깊을수록 정예가 자주 나온다. 잡으면 골드 더미를 떨군다
function elite(m){ if(G.floor<3||Math.random()>.07+G.floor/160) return; const e=ELITE[ri(ELITE.length)]; m.el=e.id; m.elc=e.c; m.name=e.name+' '+m.name; m.hp=m.maxHp=Math.floor(m.hp*(e.id==='tough'?2.1:1.4)); m.atk=Math.floor(m.atk*1.15); m.xp=Math.floor(m.xp*2.2); if(e.id==='leech') m.drain=2; }
function spawn(x,y,id,o={}){ const t=MON[id],f=G.floor,d=DIR[ri(4)],m={...t,id,x,y,fx:d[0],fy:d[1],hp:Math.floor(t.hp+f*4+f*f*.28),atk:Math.floor(t.atk+f*1.2+f*f*.07),def:Math.floor(t.def+f*.27),stun:0,wind:0,cd:2+ri(3),...o}; m.maxHp=m.hp; G.mons.push(m); return m; }

// ── 시야와 길찾기 ──
function look(){
  const p=G.p,r=p.view+(G.sense>0?5:0); G.vis=new Set(); G.r=r;
  for(let y=-r-1;y<=r+1;y++) for(let x=-r-1;x<=r+1;x++){
    if(x*x+y*y>(r+.5)**2) continue; const tx=p.x+x,ty=p.y+y; if(tx<0||ty<0||tx>=G.w||ty>=G.h) continue;
    const n=Math.max(Math.abs(x),Math.abs(y)); let ok=true; for(let i=1;i<n&&ok;i++) if(!at(Math.round(p.x+x*i/n),Math.round(p.y+y*i/n))) ok=false;
    if(ok){ G.vis.add(ty*G.w+tx); G.seen[ty][tx]=1; }
  }
}
const visible=(x,y)=>G.vis.has(y*G.w+x);
const DIR=[[1,0],[-1,0],[0,1],[0,-1]];
function flood(sx,sy,block){ const d=new Int16Array(G.w*G.h).fill(-1),q=[sy*G.w+sx]; d[q[0]]=0; for(let i=0;i<q.length;i++){ const c=q[i],x=c%G.w,y=c/G.w|0; for(const[a,b]of DIR){ const n=(y+b)*G.w+x+a; if(at(x+a,y+b)&&d[n]<0&&!(block&&block(x+a,y+b))){ d[n]=d[c]+1; q.push(n); } } } return d; }
const inBoss=(x,y)=>{ const b=G.boss; return b&&x>=b.x&&x<b.x+b.size&&y>=b.y&&y<b.y+b.size; };
// 눌러서 이동: 본 칸만 지나 목적지까지 가는 길
function pathTo(tx,ty){ return route(tx,ty,true)||route(tx,ty,false); } // 가시는 돌아갈 길이 있으면 피한다
function route(tx,ty,safe){
  if(!at(tx,ty)||!G.seen[ty][tx]) return null; const p=G.p,bad=(x,y)=>!G.seen[y][x]||(safe&&(x!==tx||y!==ty)&&G.spikes.some(o=>o.x===x&&o.y===y))||((x!==tx||y!==ty)&&(G.mons.some(m=>m.x===x&&m.y===y)||[...G.pots,...G.shops,...G.gamblers,G.hole||{}].some(o=>o.x===x&&o.y===y)||(inBoss(x,y)&&!inBoss(tx,ty))));
  const d=flood(tx,ty,(x,y)=>bad(x,y)&&!(x===p.x&&y===p.y)); let c=p.y*G.w+p.x; if(d[c]<0) return null; const out=[];
  while(d[c]>0){ const x=c%G.w,y=c/G.w|0,n=DIR.map(([a,b])=>[a,b,(y+b)*G.w+x+a]).find(([, ,k])=>d[k]===d[c]-1); out.push([n[0],n[1]]); c=n[2]; } return out;
}

// ── 싸움 ──
function strike(def,hpRatio){ // 한 번 때릴 때의 피해. 치명타와 곱셈은 모두 여기서 정한다
  const p=G.p; let d=Math.max(1,atkOf(p)+ri(6)-Math.floor(def)),crit=false; d*=1+Math.min(G.combo,10)*.05; if(G.fury){ d*=4; G.fury=false; crit=true; } if(p.skills.execute&&hpRatio<.3) d*=1+.6*p.skills.execute; if(Math.random()<(p.skills.crit||0)){ d*=1.6+Math.max(0,p.skills.crit-1); crit=true; } return [Math.floor(d),crit];
}
function leech(){ const p=G.p,s=p.skills; let h=0; if(Math.random()<(s.lifesteal||0)) h+=8; if(Math.random()<(s.vamp||0)) h+=10; if(h&&p.hp<p.maxHp){ p.hp=Math.min(p.maxHp,p.hp+h); V.heal?.(h); } }
// 어느 쪽에서 치느냐로 피해가 갈린다. 자는 적은 기습, 뒤는 급소, 방패 든 기사의 앞은 막힌다
function angle(m,src){
  const p=G.p,sk=p.skills,open=m.stun>0||m.wind; let k=1,tag=''; if(src&&src!=='dash') return [open?1+(sk.weak||0):1,''];
  const dx=Math.sign(m.x-p.x),dy=Math.sign(m.y-p.y),back=dx===m.fx&&dy===m.fy,front=dx===-m.fx&&dy===-m.fy;
  if(!m.awake){ k=1.8+(sk.back||0); tag='기습'; } else if(back){ k=1.6+(sk.back||0); tag='급소'; } else if(m.guard&&front&&!open){ k=.3; tag='막힘'; }
  if(m.parried){ k*=1.5; m.parried=0; tag=tag||'반격'; } return [k*(open?1+(sk.weak||0):1),tag];
}
function hitMon(m,mult=1,src){
  let [d,c]=strike(m.def,m.hp/m.maxHp); const [k,tag]=angle(m,src); d=Math.max(1,Math.floor(d*mult*k)); const twice=tag!=='막힘'&&Math.random()<(G.p.skills.double||0); if(twice) d=Math.floor(d*1.8); m.awake=true; m.hp-=d; if(tag!=='막힘') G.combo++; G.best=Math.max(G.best||0,G.combo); V.hitMon?.(m,d,c||tag==='급소'||tag==='기습',twice,src,tag); leech(); if(m.hp<=0) kill(m); return d;
}
function kill(m){
  G.mons=G.mons.filter(o=>o!==m); G.kills++; G.p.xp+=m.xp; V.kill?.(m);
  const drop=(m.loot||0)*2+(m.el?60+G.floor*6:0); if(drop){ G.p.gold+=drop; V.gold?.(drop,m); } if(m.el==='bomb') G.bombs.push({x:m.x,y:m.y,t:2,d:m.atk*1.6});
  if(m.split&&!m.small) for(const[a,b]of DIR.slice().sort(()=>Math.random()-.5).slice(0,2)){ const x=m.x+a,y=m.y+b; if(at(x,y)&&!busy(x,y)) spawn(x,y,m.id,{small:1,hp:Math.max(4,m.maxHp*.35|0),xp:3,atk:Math.max(1,m.atk*.6|0)}); }
}
function hitBoss(mult=1,src){
  const b=G.boss,p=G.p; let [d,c]=strike(b.def,b.hp/b.maxHp); d*=mult; if(b.rest>0||b.groggy>0) d*=1.35; if(b.groggy>0) d*=1.3; if(G.qte){ d*=2; G.qte=false; c=true; } if(Math.random()<(p.skills.double||0)) d*=1.8; d=Math.max(1,Math.floor(d));
  b.hp-=d; G.combo++; G.best=Math.max(G.best||0,G.combo); V.hitBoss?.(b,d,c,src); leech();
  if(!b.groggy&&++b.gauge>=9){ b.gauge=0; b.groggy=4; G.tele=null; V.groggy?.(b); }
  if(b.hp<=0) killBoss();
}
function killBoss(){
  const b=G.boss,p=G.p,f=G.floor; G.boss=null; G.tele=null; G.mons=[]; G.save=f; G.cleared=f; V.killBoss?.(b,G.noHit); p.xp+=f*24; p.gold+=f*60; p.hp=p.maxHp;
  if(!p.fate){ p.fate=true; V.log?.('운명의 패를 얻었다. 이제 선택지가 네 장'); }
  const a=G.arena; for(let i=0;i<14;i++){ const x=a.x+1+ri(a.w-2),y=a.y+1+ri(a.h-2); if(at(x,y)&&!(x===p.x&&y===p.y)&&!(x===G.stairs.x&&y===G.stairs.y)&&!G.items.some(o=>o.x===x&&o.y===y)) G.items.push({x,y,t:Math.random()<.78?'gold':'chest'}); }
  G.shops.push({x:a.x+9,y:a.y+3}); G.items=G.items.filter(o=>!(o.x===a.x+9&&o.y===a.y+3)); const t=freshTech(); if(t) learn(t);
}
function hurt(d,m,kind){
  const p=G.p,boss=m&&m===G.boss;
  if(G.guard&&kind!=='trap'){ d*=boss?.35:.2; if(m&&!boss){ m.stun=Math.max(m.stun||0,kind?2:1); m.parried=1; } if(boss&&!m.groggy) m.gauge+=2; G.guardCd=Math.min(G.guardCd,2); G.combo++; V.parry?.(m); d=Math.max(1,Math.floor(d)); p.hp-=d; if(p.skills.riposte&&m&&!boss&&G.mons.includes(m)) hitMon(m,1.2*p.skills.riposte,'riposte'); return d; } if(Math.random()<Math.min(.6,p.skills.dodge||0)){ V.dodge?.(m); return 0; }
  d=Math.max(1,Math.floor(d)); p.hp-=d; G.combo=0; if(G.boss) G.noHit=false; if(m?.drain) m.hp=Math.min(m.maxHp,m.hp+d*m.drain); V.hurt?.(d,m,kind); return d;
}
const freshTech=()=>{ const a=TECHS.filter(t=>!G.p.techs.includes(t.id)); return a[ri(a.length)]; };
const SLOTS=3; // 한 번에 끼울 수 있는 기술 수
function equip(id){ const p=G.p,i=p.eq.indexOf(id); if(i>=0){ p.eq.splice(i,1); return true; } if(p.eq.length>=SLOTS||!p.techs.includes(id)) return false; p.eq.push(id); G.cds[id]=Math.max(G.cds[id]||0,3); return true; } // 갓 끼운 기술은 세 턴 뒤부터 쓴다
function learn(t){ G.p.techs.push(t.id); if(G.p.eq.length<SLOTS) G.p.eq.push(t.id); V.learn?.(t); }
const busy=(x,y,me)=>(x===G.p.x&&y===G.p.y)||G.pots.some(o=>o.x===x&&o.y===y)||G.mons.some(m=>m!==me&&m.x===x&&m.y===y)||inBoss(x,y);

// ── 플레이어 행동 ──
function move(dx,dy){
  if(G.over||G.pause) return false; const p=G.p,x=p.x+dx,y=p.y+dy; p.fx=dx; p.fy=dy; 
  if(!at(x,y)){ V.wall?.(dx,dy); return false; }
  if(inBoss(x,y)){ V.swing?.(dx,dy); hitBoss(); if(G.boss) V.mayQte?.(); tick(); return true; }
  const m=G.mons.find(o=>o.x===x&&o.y===y); if(m){ V.swing?.(dx,dy); hitMon(m); tick(); return true; }
  const q=G.pots.findIndex(o=>o.x===x&&o.y===y); if(q>=0){ V.swing?.(dx,dy); smash(G.pots.splice(q,1)[0]); tick(); return true; }
  const px=p.x,py=p.y; p.x=x; p.y=y; V.step?.(px,py); look();
  let i=G.shops.findIndex(o=>o.x===x&&o.y===y); if(i>=0){ G.shops.splice(i,1); tick(); if(!G.over) V.shop?.(); return true; }
  i=G.gamblers.findIndex(o=>o.x===x&&o.y===y); if(i>=0){ G.gamblers.splice(i,1); tick(); if(!G.over) V.gamble?.(); return true; }
  i=G.items.findIndex(o=>o.x===x&&o.y===y); if(i>=0) take(i);
  if(G.hole&&G.hole.x===x&&G.hole.y===y){ V.hole?.(Math.min(5,Math.ceil((G.floor+1)/10)*10-G.floor)); return true; }
  if(!G.boss&&x===G.stairs.x&&y===G.stairs.y){ if(G.floor>=LAST){ G.over=true; V.win?.(); return true; } goFloor(G.floor+1); return true; }
  tick(); return true;
}
function smash(o){ const p=G.p,r=Math.random(); V.smash?.(o); if(r<.4){ const n=Math.floor((10+G.floor)*(1+(p.skills.lucky||0))); p.gold+=n; V.gold?.(n,o); } else if(r<.55){ const h=Math.floor(p.maxHp*.1); p.hp=Math.min(p.maxHp,p.hp+h); V.heal?.(h); } }
// 막기: 이번 턴에 들어오는 공격을 받아 내고 상대를 굳힌다. 연달아 쓸 수는 없다
function guard(){ if(G.over||G.pause) return false; if(G.guardCd>0){ tick(); return true; } G.guard=1; G.guardCd=5-Math.min(2,G.p.skills.quick||0); V.guard?.(); tick(); return true; }
function goFloor(f){ const p=G.p; G.floor=f; p.hp=Math.min(p.maxHp,p.hp+Math.floor(p.maxHp*.08)); genFloor(); }
function take(i){
  const o=G.items.splice(i,1)[0],p=G.p; if(o.t==='gold'){ const n=Math.floor((35+G.floor*2)*(1+(p.skills.lucky||0))); p.gold+=n; V.gold?.(n,o); return; }
  V.chest?.(o); if(!p.fate&&Math.random()<.15){ p.fate=true; V.log?.('운명의 패를 얻었다. 이제 선택지가 네 장'); }
  const t=Math.random()<.3&&freshTech(); if(t) learn(t); else V.pickPerk?.('보물 상자');
}
// 기술 쓰기: 버튼을 눌렀을 때만 나간다. 칠 적이 없으면 턴을 쓰지 않고 까닭을 돌려준다
function useTech(id){
  const t=TECHS.find(k=>k.id===id),p=G.p; if(!t||G.over||G.pause||!p.eq.includes(id)) return ''; if(G.cds[id]>0) return `${G.cds[id]}턴 뒤에 쓸 수 있다`;
  if(id==='dash'){ const d=[[p.fx,p.fy],...DIR].find(([a,b])=>{ let x=p.x,y=p.y; for(let i=0;i<8;i++){ x+=a; y+=b; if(inBoss(x,y)||G.mons.some(m=>m.x===x&&m.y===y)) return visible(x,y); if(!at(x,y)||[...G.pots,...G.shops,...G.gamblers,...G.items,G.hole||{},G.stairs].some(o=>o.x===x&&o.y===y)) return false; } return false; }); if(!d) return '곧게 보이는 적이 없다'; [p.fx,p.fy]=d; }
  if((id==='twin'||id==='whirl')&&!targets(id).length&&!nearBoss(id)) return '닿는 적이 없다'; if(id==='scan'&&G.scan) return '이미 다 보인다'; if(id==='fury'&&G.fury) return '이미 힘을 모았다';
  G.cds[id]=t.cd+1; cast(t); if(!G.over) tick(); return '';
}
const targets=id=>G.mons.filter(id==='twin'?m=>Math.abs(m.x-G.p.x)+Math.abs(m.y-G.p.y)<=2:m=>Math.max(Math.abs(m.x-G.p.x),Math.abs(m.y-G.p.y))<=1);
const nearBoss=id=>{ const b=G.boss,p=G.p; if(!b) return false; const dx=Math.max(b.x-p.x,0,p.x-b.x-b.size+1),dy=Math.max(b.y-p.y,0,p.y-b.y-b.size+1); return id==='twin'?dx+dy<=2:Math.max(dx,dy)<=1; };
function cast(t){
  const p=G.p; V.cast?.(t);
  if(t.id==='dash'){ // 바라보는 줄의 첫 적 앞까지 순간 이동해 벤다
    let x=p.x,y=p.y,m=null,b=false; for(let i=0;i<8;i++){ const nx=x+p.fx,ny=y+p.fy; if(!at(nx,ny)) break; if(inBoss(nx,ny)){ b=true; break; } m=G.mons.find(o=>o.x===nx&&o.y===ny); if(m) break; if([...G.shops,...G.gamblers,...G.items,G.hole||{},G.stairs].some(o=>o.x===nx&&o.y===ny)) break; x=nx; y=ny; }
    if(m||b){ const ox=p.x,oy=p.y; p.x=x; p.y=y; look(); V.dash?.(ox,oy); if(m) hitMon(m,2,'dash'); else hitBoss(1.6,'dash'); }
  } else if(t.id==='twin'||t.id==='whirl'){
    const k=t.id==='twin'?1.2:1.6; V.whirl?.(t.id); for(const m of targets(t.id)) hitMon(m,k,t.id); if(nearBoss(t.id)) hitBoss(k,t.id);
  } else if(t.id==='fury'){ p.hp=Math.max(1,p.hp-Math.floor(p.maxHp*.15)); G.fury=true; }
  else if(t.id==='sense'){ G.sense=5; look(); } else if(t.id==='stealth') G.stealth=5; else if(t.id==='scan') G.scan=true;
  else if(t.id==='taunt') G.mons.forEach(m=>{ if(Math.abs(m.x-p.x)+Math.abs(m.y-p.y)<=4) m.stun=3; });
  level();
}
function level(){ const p=G.p; if(G.over||G.pause||p.xp<p.nextXp) return; p.xp-=p.nextXp; p.lv++; p.nextXp=22+p.lv*17; p.baseAtk+=2; p.baseDef+=p.lv%2; p.maxHp+=6; p.hp=Math.min(p.maxHp,p.hp+Math.floor(p.maxHp*.2)); V.levelUp?.(); V.pickPerk?.(`레벨 ${p.lv} 달성`); }

// ── 한 턴 ──
function tick(){
  if(G.over) return; const p=G.p; G.turn++; if(p.skills.regen&&p.hp<p.maxHp&&(G.boss||G.mons.some(m=>m.awake&&visible(m.x,m.y)))) p.hp=Math.min(p.maxHp,p.hp+p.skills.regen);
  if(G.sense>0&&--G.sense===0) look(); const frozen=G.stealth>0; if(frozen) G.stealth--;
  if(G.boss) bossTurn();
  if(!frozen&&!G.over){ const d=flood(p.x,p.y); for(const m of [...G.mons]){ if(p.hp<=0) break; act(m,d); if(m.el==='fast'&&G.turn%2&&p.hp>0&&G.mons.includes(m)&&!m.wind) act(m,d); } }
  hazards(); G.guard=0; if(G.guardCd>0) G.guardCd--; for(const k in G.cds) if(G.cds[k]>0) G.cds[k]--;
  if(p.hp<=0){ p.hp=0; G.over=true; G.combo=0; V.dead?.(); return; }
  V.turn?.(); level();
}
const spikeUp=o=>(G.turn+o.ph)%4; // 3이면 다음 턴에 솟는다, 0이면 지금 솟아 있다
function hazards(){
  const p=G.p; for(const b of [...G.bombs]) if(--b.t<=0){ G.bombs=G.bombs.filter(o=>o!==b); V.blast?.(b); const in3=o=>Math.max(Math.abs(o.x-b.x),Math.abs(o.y-b.y))<=1; for(const m of G.mons.filter(in3)){ m.hp-=Math.floor(b.d*1.5); if(m.hp<=0) kill(m); } if(in3(p)&&p.hp>0) hurt(b.d-defOf(p)*.72,null,'bomb'); }
  if(G.spikes.length) for(const o of G.spikes) if(spikeUp(o)===0){ const d=6+G.floor*1.6; if(p.x===o.x&&p.y===o.y&&p.hp>0){ hurt(d,null,'trap'); } const m=G.mons.find(q=>q.x===o.x&&q.y===o.y&&q.ai!=='wander'); if(m){ m.hp-=Math.floor(d*1.6); V.trap?.(m); if(m.hp<=0) kill(m); } }
}
const face=(m,x,y)=>{ const a=x-m.x,b=y-m.y; if(Math.abs(a)>=Math.abs(b)&&a){ m.fx=Math.sign(a); m.fy=0; } else if(b){ m.fx=0; m.fy=Math.sign(b); } };
function windup(m,cells,k){ m.wind={cells:cells.filter(([x,y])=>at(x,y)),k}; V.windup?.(m); }
function act(m,d){
  if(m.stun>0){ m.stun--; return; } const p=G.p,here=d[m.y*G.w+m.x],gap=Math.abs(m.x-p.x)+Math.abs(m.y-p.y),see=visible(m.x,m.y); if(m.cd>0) m.cd--; m.parried=0;
  if(here<0||(here>12&&!m.awake)) return; if(see&&!m.awake){ if(gap>5&&Math.random()<.5) return; m.awake=true; face(m,p.x,p.y); V.notice?.(m); return; } if(!m.awake) return; if(m.slow&&G.turn%2&&gap>1) return;
  const dmg=k=>Math.max(m.atk*k*.25,m.atk*k-defOf(p)*.72); // 방어가 아무리 높아도 넷 중 하나는 들어온다
  if(m.wind){ // 미리 보여 준 공격을 실행한다. 자리를 비켰으면 빗나간다
    const w=m.wind; m.wind=0; const on=w.cells.some(([x,y])=>x===p.x&&y===p.y);
    if(w.k==='lunge'&&w.cells.length){ const [ex,ey]=w.cells[w.cells.length-1],land=on?w.cells[0]:[ex,ey]; if(!busy(land[0],land[1],m)&&!(on&&land[0]===p.x&&land[1]===p.y)){ const ox=m.x,oy=m.y; m.x=land[0]; m.y=land[1]; V.monMove?.(m,ox,oy,1); } }
    V.shot?.(m,w,on); if(on) hurt(dmg({swing:1.7,slam:1.9}[w.k]||1.4),m,w.k); m.cd=2; return;
  }
  // 도둑: 한 번 훔치면 등을 보이고 달아난다
  if(m.loot){ if((m.run=(m.run||0)+1)>14&&!see){ G.mons=G.mons.filter(o=>o!==m); return; } const o=DIR.map(([a,b])=>[m.x+a,m.y+b]).filter(([x,y])=>at(x,y)&&!busy(x,y,m)).sort((a,b)=>d[b[1]*G.w+b[0]]-d[a[1]*G.w+a[0]])[0]; if(o&&G.turn%4){ const ox=m.x,oy=m.y; face(m,...o); [m.x,m.y]=o; V.monMove?.(m,ox,oy); } return; }
  const sx=Math.sign(p.x-m.x),sy=Math.sign(p.y-m.y),line=(m.x===p.x||m.y===p.y)&&see;
  if(m.raise&&m.cd<=0&&see&&gap>2&&G.mons.filter(o=>o.raised).length<2&&Math.random()<.4){ const c=DIR.map(([a,b])=>[m.x+a,m.y+b]).find(([x,y])=>at(x,y)&&!busy(x,y)); if(c){ const q=spawn(...c,'skeleton',{awake:true,raised:1,xp:4}); q.hp=q.maxHp=Math.floor(q.hp*.5); face(q,p.x,p.y); m.cd=7; V.raise?.(m,q); return; } }
  if(m.blink&&m.cd<=0&&see&&gap>1&&gap<=6){ const c=[[p.x-p.fx,p.y-p.fy],...DIR.map(([a,b])=>[p.x+a,p.y+b])].find(([x,y])=>at(x,y)&&!busy(x,y,m)); if(c){ const ox=m.x,oy=m.y; [m.x,m.y]=c; face(m,p.x,p.y); m.cd=m.blink; V.blink?.(m,ox,oy); return; } }
  if((m.ai==='shoot'||m.ai==='lunge')&&line&&gap>1&&gap<=(m.ai==='shoot'?5:3)&&Math.random()<.65){ face(m,p.x,p.y); const n=m.ai==='shoot'?6:3,cells=[],ray=(a,b,o=0)=>{ for(let i=1;i<=n;i++){ const x=m.x+a*i+(b?o:0),y=m.y+b*i+(a?o:0); if(!at(x,y)) break; if(!cells.some(c=>c[0]===x&&c[1]===y)) cells.push([x,y]); } }; ray(sx,sy); if(m.wide){ ray(sx,sy,1); ray(sx,sy,-1); } if(m.cross) DIR.forEach(([a,b])=>ray(a,b)); return windup(m,cells,m.ai); }
  if(gap===1){
    if(m.guard){ const off=sx!==m.fx||sy!==m.fy; if(off&&!m.turning){ m.turning=1; return; } m.turning=0; if(off){ face(m,p.x,p.y); V.turnTo?.(m); return; } } else face(m,p.x,p.y); // 기사는 한 박자 늦게 돌아선다
    if(m.swing&&m.cd<=0&&Math.random()<.55){ const x=m.x+sx,y=m.y+sy; return windup(m,sx?[[x,y],[x,y-1],[x,y+1]]:[[x,y],[x-1,y],[x+1,y]],'swing'); }
    if(m.slam&&m.cd<=0&&Math.random()<.6){ const c=[]; for(let b=-1;b<2;b++) for(let a=-1;a<2;a++) if(a||b) c.push([m.x+a,m.y+b]); return windup(m,c,'slam'); }
    V.monHit?.(m); const got=hurt(dmg(1),m); if(got&&!G.guard&&m.ai==='thief'&&p.gold>0&&Math.random()<.5){ m.loot=Math.min(p.gold,15+G.floor*3); p.gold-=m.loot; V.steal?.(m,m.loot); } return; }
  let opt=DIR.map(([a,b])=>[m.x+a,m.y+b]).filter(([x,y])=>at(x,y)&&!busy(x,y,m)&&d[y*G.w+x]>=0); if(!opt.length) return;
  if(m.ai==='wander'&&Math.random()<.4) opt=[opt[ri(opt.length)]]; else opt.sort((a,b)=>d[a[1]*G.w+a[0]]-d[b[1]*G.w+b[0]]);
  if(m.ai==='shoot'&&gap<=3&&Math.random()<.45) opt.reverse(); const ox=m.x,oy=m.y; face(m,...opt[0]); [m.x,m.y]=opt[0]; V.monMove?.(m,ox,oy);
}
// 보스: 정해진 순서로 공격을 예고하고, 큰 공격 뒤에는 반드시 쉰다
function bossTurn(){
  const b=G.boss,p=G.p,f=G.floor,a=G.arena; if(!b) return; const inA=(x,y)=>at(x,y),cx=b.x+(b.size-1)/2,cy=b.y+(b.size-1)/2,near=Math.max(b.x-p.x,p.x-b.x-b.size+1,b.y-p.y,p.y-b.y-b.size+1);
  if(b.groggy>0){ b.groggy--; return; }
  if(G.tele){ if(--G.tele.t>0) return V.teleTick?.(); const t=G.tele; G.tele=null; const on=t.cells.has(p.y*G.w+p.x); V.boom?.(t,on); if(on) hurt(Math.max((f*4.3+14)*.3,f*4.3+14-defOf(p)*.75),b,'boom'); b.rest=b.rage?2:3; return; }
  if(!b.rage&&b.hp<b.maxHp*.5){ b.rage=true; b.rest=1; V.rage?.(b); return; }
  if(b.rest>0){ b.rest--; if(near>2&&b.rest<2) step(); return; }
  if(near===1&&Math.random()<.35){ V.bossHit?.(b); hurt(Math.max((f*2.7+8)*.3,f*2.7+8-defOf(p)*.75),b); return; }
  const k=b.seq[b.i++%b.seq.length],cells=new Set(),put=(x,y)=>{ if(inA(x,y)&&!inBoss(x,y)) cells.add(y*G.w+x); };
  if(k==='brood'){ let n=0; for(let i=0;i<40&&n<2&&G.mons.length<4;i++){ const x=b.x-2+ri(b.size+4),y=b.y-2+ri(b.size+4); if(at(x,y)&&!busy(x,y)){ spawn(x,y,b.add,{awake:true,small:1,xp:6}).hp*=.6; n++; } } V.brood?.(b); b.rest=2; return; }
  let t=2; if(k==='slam') for(let y=b.y-2;y<b.y+b.size+2;y++) for(let x=b.x-2;x<b.x+b.size+2;x++) put(x,y);
  if(k==='spot') for(let y=-1;y<2;y++) for(let x=-1;x<2;x++) put(p.x+x,p.y+y);
  if(k==='cross'){ for(let i=0;i<a.w;i++) put(a.x+i,p.y); for(let i=0;i<a.h;i++) put(p.x,a.y+i); }
  if(k==='donut'){ t=3; for(let y=a.y;y<a.y+a.h;y++) for(let x=a.x;x<a.x+a.w;x++) if(Math.max(Math.abs(x-cx),Math.abs(y-cy))>b.size/2+1) put(x,y); }
  if(k==='cone'){ t=3; const dx=p.x-cx,dy=p.y-cy,h=Math.abs(dx)>=Math.abs(dy),s=Math.sign(h?dx:dy)||1; for(let i=1;i<9;i++) for(let j=-(1+(i>>1));j<=1+(i>>1);j++) h?put(Math.round(cx+s*(b.size/2+i-.5)),Math.round(cy+j)):put(Math.round(cx+j),Math.round(cy+s*(b.size/2+i-.5))); }
  if(b.rage&&k!=='spot'&&k!=='donut') for(let y=-1;y<2;y++) for(let x=-1;x<2;x++) if(!x||!y) put(p.x+x,p.y+y); // 절반 아래로 내려가면 발밑까지 노린다
  G.tele={k,cells,t,max:t}; V.tele?.(b,G.tele);
  function step(){ const sx=Math.sign(p.x-cx),sy=Math.sign(p.y-cy),h=Math.abs(p.x-cx)>=Math.abs(p.y-cy),x=b.x+(h?sx:0),y=b.y+(h?0:sy); for(let j=0;j<b.size;j++) for(let i=0;i<b.size;i++) if(!at(x+i,y+j)||(x+i===p.x&&y+j===p.y)||G.mons.some(m=>m.x===x+i&&m.y===y+j)) return; const ox=b.x,oy=b.y; b.x=x; b.y=y; V.bossMove?.(b,ox,oy); }
}

// ── 저장 ──
const pack=()=>({v:2,floor:G.floor,save:G.save,cleared:G.cleared,deaths:G.deaths,turn:G.turn,kills:G.kills,start:G.start,best:G.best||0,p:{...G.p}});
function unpack(o){ if(!o||o.v!==2||!o.p||!(o.floor>=1&&o.floor<=LAST)) return false; const p={...newHero(),...o.p}; if(!['hp','maxHp','baseAtk','baseDef','bonusAtk','bonusDef','xp','nextXp','lv','gold'].every(k=>Number.isFinite(p[k]))) return false; if(p.hp<=0) p.hp=p.maxHp; p.techs=(p.techs||[]).filter(t=>TECHS.some(k=>k.id===t)); p.eq=(o.p.eq||p.techs).filter(t=>p.techs.includes(t)).slice(0,SLOTS); G={...o,p,combo:0,over:false,pause:false,cds:{},revive:0}; genFloor(); return true; }
const OLD={a:'0',k:'1',z:'2',x:'3',m:'4',e:'5',o:'6',q:'7',u:'8',y:'9',p:'.',d:','};
function readCode(s){ // 새 코드는 D2., 나머지는 예전 글자 코드
  s=s.trim(); if(s.startsWith('D2.')) return unpack(JSON.parse(decodeURIComponent(escape(atob(s.slice(3))))));
  const [core,perk]=s.toLowerCase().replace(/-/g,'').split('').map(c=>OLD[c]||c).join('').split('|'),c=core.split(',').map(Number); if(c.length<10||c.some(n=>!Number.isFinite(n))) return false;
  const p=newHero(); G={p,floor:1}; (perk||'').split(',').forEach(e=>{ const [i,n]=e.split(':').map(Number); if(PERKS[i]) for(let k=0;k<Math.min(n,99);k++) addPerk(PERKS[i]); });
  p.lv=c[1]; Object.assign(p,{gold:c[2],baseAtk:c[3],baseDef:c[4],bonusAtk:c[5],bonusDef:c[6],xp:c[7],nextXp:20+c[1]*14,hp:c[9]||p.maxHp}); return unpack({v:2,floor:c[0],save:c[8]||1,cleared:0,deaths:0,turn:0,kills:0,start:Date.now(),p});
}
const makeCode=()=>'D2.'+btoa(unescape(encodeURIComponent(JSON.stringify(pack()))));
