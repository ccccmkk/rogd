// 던전 화면. 규칙(game.js)이 V.*로 알려 주는 일을 3D 공간의 도트로 보여 준다
import {T,load,cut,tex,cells,sprite,shadow,glow,Cubes,Rings,engine} from './hd.js';
const cv=$('view'),ov=$('over'),og=ov.getContext('2d'),fx=new Fx();
let E; try{ E=engine(cv,0x06030f); }catch(e){ $('nogl').hidden=false; throw e; }
const {scene,cam,r:gl}=E,PIT=Math.atan2(10.6,7.6),ST=1/Math.cos(PIT);
const [ie,ib,it,ip]=await Promise.all(['actors','boss','tiles','props'].map(n=>load(`img/${n}.png`)));
// 배우 시트: 한 줄에 앞 뒤 왼 오른쪽, 방향마다 걷기 네 장과 공격 한 장
const EN={},PR={},BS={},ec=cells(ie,20),pc=cells(ip,16),bc=cells(ib,64),SZ=1.42;
['hero','rat','bat','slime','goblin','orc','skeleton','zombie','wolf','troll','vampire','necro','demon','dragon','knight','lich','shadow','gambler','merchant'].forEach((n,i)=>EN[n]=[0,1,2,3].map(d=>ec.slice(i*20+d*5,i*20+d*5+5))); ['stairs','chest','gold','hole','torch','sp0','sp1','sword','pot','crate','grass'].forEach((n,i)=>PR[n]=pc[i]); ['grog','ignis','aeon'].forEach((n,i)=>BS[n]=[bc[i*2],bc[i*2+1]]);
const dirOf=(x,y)=>y>0?0:y<0?1:x<0?2:3;
const TL=[...Array(6)].map((_,z)=>[...Array(10)].map((_,k)=>cut(it,k*16,z*16,16))),FT=new Map();
// 바닥 한 칸은 네 귀퉁이를 따로 골라 붙인다. 벽과 닿는 쪽에 테두리가 생긴다
function floorTex(z,x,y){ const o=(a,b)=>at(x+a,y+b),k=[[-1,-1],[1,-1],[-1,1],[1,1]].map(([a,b])=>{ const h=o(a,0),v=o(0,b); return !h&&!v?0:h&&!v?1:!h?2:o(a,b)?4:3; }),h=hash(x,y),full=k.every(n=>n===4),key=z+(full&&h<14?'d'+h%2:k.join('')); if(!FT.has(key)){ const c=document.createElement('canvas'); c.width=c.height=16; const g=c.getContext('2d'); if(key[1]==='d') g.drawImage(TL[z][5+h%2],0,0); else k.forEach((n,i)=>{ const X=i%2*8,Y=(i>>1)*8; g.drawImage(TL[z][n],X,Y,8,8,X,Y,8,8); }); FT.set(key,tex(c)); } return [key,FT.get(key)]; }
const GLOW=[0xffc070,0xffb060,0xff7a30,0xa8c8ff,0x70ffd0,0xffe8b0],BG=[0x06030f,0x0a0408,0x120308,0x04060f,0x07031a,0x141a38];
const hemi=new T.HemisphereLight(0xc8d0ff,0x5a4878,2.1); scene.add(hemi); const sun=new T.DirectionalLight(0xd8dcff,1.1); sun.position.set(-3,8,5); scene.add(sun);
const lamp=new T.PointLight(0xffc890,16,10,1.3); scene.add(lamp); const TLs=[0,1,2,3].map(()=>{ const l=new T.PointLight(0xffa050,0,6,1.6); scene.add(l); return l; });
const cubes=new Cubes(scene,520),rings=new Rings(scene),world=new T.Group(); scene.add(world);
const o3=new T.Object3D(),col=new T.Color();
const boxG=(h,v)=>{ const g=new T.BoxGeometry(1,h,1); g.translate(0,h/2,0); const u=g.attributes.uv; for(let i=0;i<8;i++) u.setY(i,u.getY(i)*v+(1-v)); for(let i=16;i<24;i++) u.setY(i,u.getY(i)*v+(1-v)); return g; },HI=boxG(1.15,1),LO=boxG(.3,.26),FG=new T.PlaneGeometry(1,1); FG.rotateX(-Math.PI/2);
let tiles=[],ents=new Map(),tor=[],spk=[],zone=0,pillar=null;
const hash=(x,y)=>((x*73856093^y*19349663)>>>0)%97;
function build(){
  world.traverse(m=>{ if(m.isInstancedMesh) m.dispose(); m.material&&!Array.isArray(m.material)&&m.material.dispose?.(); }); world.clear(); ents.clear(); tiles=[]; tor=[]; spk=[]; pillar=null; zone=zoneOf(G.floor); const t=TL[zone].map(c=>tex(c)); gl.setClearColor(BG[zone]); hemi.intensity=zone===5?1.2:zone===3?1.7:2.1; dim=zone===5?.55:zone===3?.8:1;
  const L=m=>new T.MeshLambertMaterial({map:t[m]}),top=L(9),kinds={}; const put=(k,geo,mat,x,y)=>{ (kinds[k]??={geo,mat,a:[]}).a.push([x,y]); };
  for(let y=0;y<G.h;y++) for(let x=0;x<G.w;x++){
    if(at(x,y)){ const [k,m]=floorTex(zone,x,y); put('f'+k,FG,()=>new T.MeshLambertMaterial({map:m}),x,y); continue; }
    let near=false; for(let b=-1;b<2;b++) for(let a=-1;a<2;a++) if(at(x+a,y+b)) near=true; if(!near) continue;
    const low=at(x,y-1)||(!at(x,y+1)&&(at(x-1,y-1)||at(x+1,y-1))&&!at(x-1,y+1)&&!at(x+1,y+1)&&!at(x-1,y)&&!at(x+1,y)),k=hash(x,y)<16?8:7; put((low?'l':'h')+k,low?LO:HI,()=>{ const s=L(k); return [s,s,top,top,s,s]; },x,y);
  }
  for(const k in kinds){ const {geo,mat,a}=kinds[k],m=new T.InstancedMesh(geo,mat(),a.length); m.frustumCulled=false; a.forEach(([x,y],i)=>{ tiles.push({m,i,x,y,a:0,f:0}); o3.position.set(x,-60,y); o3.updateMatrix(); m.setMatrixAt(i,o3.matrix); m.setColorAt(i,col.setRGB(0,0,0)); }); world.add(m); }
  for(const s of G.torches){ const m=sprite(PR.torch,.9,ST*.8); m.position.set(s.x,.22,s.y+.56); const g=glow(2.4,GLOW[zone],.34); g.position.set(s.x,.95,s.y+.62); world.add(m,g); m.visible=g.visible=false; tor.push({...s,m,g,p:Math.random()*9}); }
  const flat=(c,o)=>{ const m=new T.Mesh(FG,new T.MeshBasicMaterial({map:tex(c),transparent:true,alphaTest:.4})); m.position.set(o.x,.02,o.y); world.add(m); return m; };
  const s=flat(PR.stairs,G.stairs); s.scale.setScalar(.98); const pm=new T.MeshBasicMaterial({color:0x7fdcff,transparent:true,opacity:.2,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide}),pg=new T.CylinderGeometry(.42,.42,3.4,8,1,true),pcz=pg.attributes.position,cc=[]; for(let i=0;i<pcz.count;i++){ const v=pcz.getY(i)>0?0:1; cc.push(v,v,v); } pg.setAttribute('color',new T.Float32BufferAttribute(cc,3)); pm.vertexColors=true; const pl=new T.Mesh(pg,pm); pl.position.set(G.stairs.x,1.7,G.stairs.y); world.add(pl); pillar={s,pl};
  if(G.hole) G.hole.m=flat(PR.hole,G.hole); for(const o of G.spikes){ const a=flat(PR.sp0,o),b=flat(PR.sp1,o); a.visible=b.visible=false; spk.push({o,a,b}); }
  snap=true;
}
let snap=true,dim=1; const TC=new T.Color();
// 엔티티: 규칙의 좌표를 부드럽게 따라간다
function ent(o,c,size,lift=0){ let e=ents.get(o); if(!e){ const m=sprite(c,size,ST),s=shadow(size*.3); e={o,m,s,x:o.x,y:o.y,bx:0,by:0,fl:0,sq:0,h:0,vh:0,ph:Math.random()*6,gh:1,lift,size,pop:0}; ents.set(o,e); world.add(m,s); } return e; }
const EV=[]; const later=(ms,f)=>EV.push([performance.now()+ms,f]);
const P0=()=>ents.get(G.p)||ent(G.p,EN.hero[0][0],SZ),pos=e=>[e.x+e.bx,e.y+e.by];
const scr=(x,y,z)=>{ const v=new T.Vector3(x,y,z).project(cam),b=ov; return [(v.x+1)/2*b.width/K,(1-v.y)/2*b.height/K]; };
let K=2; const say=(x,h,z,s,c,big)=>{ const [a,b]=scr(x,h,z); fx.text(a,b,s,c,big); };
const bossC=b=>[b.x+(b.size-1)/2,b.y+(b.size-1)/2],bossS=b=>b.id==='grog'?5.2:5;
const slashT=(()=>{ const c=document.createElement('canvas'); c.width=c.height=32; const g=c.getContext('2d'); for(let y=0;y<32;y++) for(let x=0;x<32;x++){ const d=Math.hypot(x-15.5,y-19),a=Math.atan2(y-19,x-15.5),w=5.5*Math.sin(Math.min(Math.PI,Math.max(0,-a))); if(a<0&&d<14.5&&d>14.5-w){ g.fillStyle=d>14.5-w*.4?'#ffffff':d>14.5-w*.75?'#9fe8ff':'#3f8cf0'; g.fillRect(x,y,1,1); } } return tex(c); })();
const slashes=[]; function slash(x,z,dx,dz,s=1.7,c=0xffffff){ const m=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:slashT,color:c,transparent:true,depthTest:false,side:T.DoubleSide})); m.rotation.set(-Math.PI/2+.35,0,Math.atan2(-dx,-dz)*1); m.position.set(x+dx*.75,.6,z+dz*.75); m.scale.setScalar(s); m.renderOrder=5; scene.add(m); slashes.push({m,t:0,s,f:slashes.length%2?-1:1}); }
const swT=tex(PR.sword),blades=[]; function blade(o,x,z,dx,dz){ const m=new T.Mesh(new T.PlaneGeometry(1,1).translate(0,.5,0),new T.MeshBasicMaterial({map:swT,transparent:true,alphaTest:.5,side:T.DoubleSide})); m.scale.setScalar(1.15); scene.add(m); blades.push({m,o,dx,dz,t:0}); }
const teleM=new T.InstancedMesh(FG,new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.55,depthWrite:false}),700); teleM.frustumCulled=false; teleM.count=0; teleM.setColorAt(0,col.set(1,1,1)); teleM.position.y=.03; scene.add(teleM);
const embers=[]; let ember=0;
Object.assign(V,{
  floor(){ build(); ui.floor(); },
  step(px,py){ SND.step([620,520,900,1700,480,2400][zone]); },
  wall(dx,dy){ SND.tone(110,0,.06,.2,'sine',70); buzz(6); const e=P0(); if(e){ e.bx=dx*.12; e.by=dy*.12; } },
  swing(dx,dy){ const e=P0(); if(!e) return; e.bx=dx*.5; e.by=dy*.5; e.sq=-.18; e.at=.2; blade(e,e.x,e.y,dx,dy); slash(e.x,e.y,dx,dy,1.7,G.fury?0xff7040:0xffffff); SND.whoosh(); },
  hitMon(m,d,c,tw,src,tag){ const e=ents.get(m); if(!e) return; const p=G.p,dx=Math.sign(m.x-p.x),dy=Math.sign(m.y-p.y),v=clamp(d/m.maxHp,.15,1); e.fl=1; e.sq=.3; e.bx=dx*(.2+v*.25); e.by=dy*(.2+v*.25); cubes.spray(e.x,.7,e.y,8+v*16,c?['#fff','#ffec74','#ff8c5c']:['#fff','#ffc048','#ec4c4c'],2.6+v*2,.07,{dx:dx*2,dz:dy*2}); fx.hit(c?.75:.22+v*.3,dx,dy); say(e.x,1.9,e.y,d+(tw?' ×2':''),c?'#ffec74':'#fff',c); if(c){ SND.crit(); fx.flash('#fff',.35); buzz(30); impact(); } else SND.hit(.6+v*.5); if(G.combo>1) later(50,()=>SND.combo(G.combo-2)); if(tag){ say(e.x,2.5,e.y,tag,tag==='막힘'?'#9ba7aa':'#ffd070',tag!=='막힘'); if(tag==='막힘'){ e.fl=.3; SND.tone(1900,0,.09,.25,'square',1200); cubes.spray(e.x-dx*.4,.8,e.y-dy*.4,7,['#fff','#ffd070'],2.4,.05); } } },
  kill(m){ const e=ents.get(m); if(!e) return; ents.delete(m); world.remove(e.m,e.s); const dx=Math.sign(m.x-G.p.x),dy=Math.sign(m.y-G.p.y); cubes.shatter(e.m.cv,e.x+e.bx,0,e.y+e.by,e.size*(m.small?.7:1),{step:1,keep:.7,dx:dx*2,dz:dy*2}); rings.add(e.x,.06,e.y,1.1,0xffd070); say(e.x,1.3,e.y,`+${m.xp} XP`,'#b4ec58'); },
  hitBoss(b,d,c,src){ const e=ents.get(b); if(!e) return; const [x,z]=bossC(b),px=clamp(G.p.x,b.x,b.x+b.size-1),pz=clamp(G.p.y,b.y,b.y+b.size-1),dx=Math.sign(x-G.p.x),dy=Math.sign(z-G.p.y),v=clamp(d/b.maxHp*6,.25,1); e.fl=.9; e.sq=.12+v*.1; e.bx=dx*.12; e.by=dy*.12; cubes.spray(px,.9,pz,14+v*14,c?['#fff','#ffec74','#ff8c5c']:['#fff','#ffc048','#ec4c4c'],4,.08); fx.hit(c?.9:.35+v*.25,dx,dy); say(px+dx*.3,2.4,pz,d,c?'#ffec74':b.rest||b.groggy?'#ffc048':'#fff',c); if(c){ SND.crit(); buzz(40); impact(); } else SND.hit(1); },
  groggy(b){ const [x,z]=bossC(b); say(x,3.6,z,'그로기!','#ffec74',1); rings.add(x,.1,z,3,0xffec74,.6); SND.up(); ui.log(`${b.name}의 자세가 무너졌다. 지금이 때릴 때`); },
  killBoss(b,clean){ const e=ents.get(b),[x,z]=bossC(b); ents.delete(b); fx.slow=1.1; fx.stop=260; fx.sh=12; SND.boom(); buzz([60,40,120]); const c=e.m.cv; world.remove(e.m,e.s); for(let i=0;i<3;i++) later(120+i*170,()=>{ rings.add(x,.1,z,2+i*1.5,GLOW[zone],.6); fx.flash('#fff',.5); }); cubes.shatter(c,x,0,z,e.size,{step:2,keep:.35,up:6,l:1.8,v:3.5}); later(700,()=>SND.fanfare()); ui.killBoss(b,clean); },
  hurt(d,m,k){ later(k==='boom'?0:110,()=>{ const e=P0(); if(!e) return; const v=clamp(d/G.p.maxHp*3,.2,1),[mx,my]=m?.size?bossC(m):[m?.x??e.x,m?.y??e.y],dx=Math.sign(e.x-mx),dy=Math.sign(e.y-my); e.fl=1; e.fr=1; e.sq=.25; e.bx=dx*.25; e.by=dy*.25; cubes.spray(e.x,.7,e.y,6+v*14,['#d92b3a','#8a1636','#ff8a7a'],2.6,.07); fx.hit(.25+v*.6,dx,dy); fx.flash('#ff2040',.16+v*.3); say(e.x,2,e.y,'-'+d,'#ff6a6a',v>.6); SND.hurt(); buzz(20+v*50); }); ui.hud(); ui.stop(); },
  dodge(){ later(90,()=>{ const e=P0(); e.bx=.35; say(e.x,2,e.y,'회피','#88dcff'); SND.whoosh(); }); },
  heal(h){ const e=P0(); later(80,()=>{ say(e.x,2,e.y,'+'+h,'#b4ec58'); cubes.spray(e.x,.4,e.y,5,['#b4ec58','#62c848'],.8,.06,{g:-1,b:0}); }); },
  guard(){ const e=P0(),p=G.p; if(!e) return; e.gd=.35; e.at=.3; rings.add(e.x+p.fx*.3,.7,e.y+p.fy*.3,.9,0x7fd8ff,.3); SND.tone(520,0,.07,.16,'triangle',760); buzz(8); },
  parry(m){ later(90,()=>{ const e=P0(),q=m&&ents.get(m); if(!e) return; const x=q?(e.x+q.x)/2:e.x,z=q&&!m.size?(e.y+q.y)/2:e.y; cubes.spray(x,.9,z,18,['#fff','#7fd8ff','#ffd070'],3.4,.06); rings.add(x,.8,z,1.4,0xffffff,.25); say(e.x,2.4,e.y,'막았다!','#7fd8ff',1); fx.hit(.5); fx.stop=Math.max(fx.stop||0,70); SND.tone(1600,0,.16,.3,'square',2100); SND.hit(.5); buzz([20,20,30]); if(q) q.bx+=Math.sign(q.x-e.x)*.3; }); },
  turnTo(m){ SND.hiss(0,.06,.12,900); }, steal(m,n){ const e=P0(); say(e.x,2.3,e.y,`-${n}G`,'#ffd070',1); ui.log(`${m.name}이 ${n}골드를 훔쳐 달아난다`); SND.no(); },
  raise(m,q){ rings.add(q.x,.08,q.y,1.2,0x7fe0c8,.5); cubes.spray(q.x,.1,q.y,14,['#7fe0c8','#f2eaf1'],1,.08,{up:3}); SND.magic(); }, blink(m,ox,oy){ const e=ents.get(m); cubes.spray(ox,.7,oy,12,['#523761','#3b3643'],1.4,.09); if(e){ e.x=m.x; e.y=m.y; e.pop=.2; } cubes.spray(m.x,.7,m.y,12,['#523761','#7d4f86'],1.4,.09); SND.magic(); ui.stop(); },
  smash(o){ cubes.shatter(PR[o.t],o.x,0,o.y,1.1,{step:2}); SND.hit(.3); SND.hiss(0,.08,.2,2400); fx.hit(.12,G.p.fx,G.p.fy); }, trap(m){ const e=ents.get(m); if(e){ e.fl=1; e.vh=3; say(e.x,1.9,e.y,'가시','#b9b3b8'); } }, blast(b){ cubes.spray(b.x,.4,b.y,40,['#fff','#ef914f','#d14b34'],4,.11,{up:4}); rings.add(b.x,.1,b.y,2.2,0xef914f,.4); fx.hit(.6); SND.boom(); }, rage(b){ const e=ents.get(b),[x,z]=bossC(b); e.fl=1; rings.add(x,.1,z,4,0xd14b34,.7); say(x,4,z,'격노','#ff6a4a',1); fx.hit(.7); SND.boom(); ui.log(`${b.name}: 공격이 빨라진다`); },
  monHit(m){ later(80,()=>{ const e=ents.get(m); if(!e) return; e.at=.22; const dx=Math.sign(G.p.x-m.x),dy=Math.sign(G.p.y-m.y); e.bx=dx*.55; e.by=dy*.55; slash(e.x,e.y,dx,dy,1.4,0xff6070); }); },
  monMove(m,ox,oy,jump){ const e=ents.get(m); if(!e) return; if(jump) e.vh=4; if(jump) SND.whoosh(); },
  notice(m){ const e=ents.get(m); later(30,()=>{ const q=ents.get(m); if(q){ q.vh=2.6; say(q.x,2,q.y,'!','#ffec74',1); } }); ui.stop(); SND.tone(990,0,.09,.12,'square'); },
  windup(m){ const e=ents.get(m); if(e){ e.sq=.18; e.at=.05; } SND.tone(300,0,.2,.14,'sawtooth',620); ui.stop(); },
  shot(m,w,on){ const [x,y]=w.cells[w.cells.length-1],e=ents.get(m),X=w.k==='shoot',C={necro:['#96ff8c','#62c848'],lich:['#88dcff','#e4fcff'],dragon:['#ffb430','#f45818'],skeleton:['#f8f8ff','#a4a0d0']}[m.id]||['#ff8c5c','#fff']; if(X){ const n=w.cells.length; w.cells.forEach(([a,b],i)=>later(i*24,()=>cubes.spray(a,.6,b,5,C,1,.09,{up:.4,l:.4,g:1}))); SND.magic(); } else if(w.k!=='lunge'){ if(e) e.at=.25; for(const [a,b] of w.cells) cubes.spray(a,.2,b,4,['#f2eaf1','#ef914f','#d14b34'],1.4,.08); rings.add(m.x,.1,m.y,w.k==='slam'?1.8:1.3,0xef914f,.3); fx.hit(w.k==='slam'?.5:.25); SND.boom(); } },
  boom(t,on){ const b=G.boss,[x,z]=bossC(b),e=ents.get(b); if(e){ e.sq=.35; if(t.k==='slam') e.vh=5; } const go=()=>{ const C=[['#b4ec58','#62c848','#1a6050'],['#ffb430','#f45818','#fff8a0'],['#ffec74','#fff','#88dcff']][b.id==='grog'?0:b.id==='ignis'?1:2]; let i=0; for(const c of t.cells){ const a=c%G.w,d=c/G.w|0; if(i++%2===0||t.cells.size<30) cubes.spray(a,.1,d,t.cells.size>70?2:4,C,1.4,.11,{up:3}); } fx.sh=Math.max(fx.sh,9*JUICE.shake); fx.zoom=.05; fx.flash(C[0],.3); rings.add(x,.08,z,b.size+2.5,C[0],.5); SND.boom(); buzz(60); }; go(); },
  tele(b,t){ ui.log(`${b.name}: ${PAT[t.k]}`); SND.tone(140,0,.5,.3,'sawtooth',90); SND.bell(); const e=ents.get(b); if(e) e.sq=-.2; ui.stop(); },
  teleTick(){ SND.tone(220,0,.12,.2,'square'); },
  bossHit(b){ later(80,()=>{ const e=ents.get(b); if(!e) return; const [x,z]=bossC(b); e.bx=Math.sign(G.p.x-x)*.5; e.by=Math.sign(G.p.y-z)*.5; }); },
  brood(b){ const [x,z]=bossC(b); rings.add(x,.08,z,3,0xb06cf0,.5); SND.magic(); ui.log(`${b.name}: 부하 소환`); },
  bossMove(b){ const e=ents.get(b); if(e) e.vh=2; SND.hiss(0,.12,.3,300); },
  gold(n,o){ const e=P0(); say(e.x,1.8,e.y,`+${n}G`,'#ffd93c'); cubes.spray(o.x,.3,o.y,10,['#ffd93c','#fff3a0','#c77a14'],1.6,.08,{up:2.4}); SND.coin(); ui.log(`골드 +${n}`); },
  chest(o){ cubes.shatter(PR.chest,o.x,0,o.y,1.1,{step:2}); rings.add(o.x,.1,o.y,1.6,0xffd93c,.5); SND.up(); fx.flash('#ffd93c',.2); },
  cast(t){ const e=P0(); say(e.x,2.4,e.y,t.name,'#7fdcff',1); rings.add(e.x,.08,e.y,1.5,0x7fdcff,.4); SND.magic(); ui.cast(t); },
  dash(ox,oy){ const e=P0(),p=G.p,n=6; for(let i=0;i<n;i++) later(i*18,()=>{ const a=sprite(EN.hero[dirOf(p.fx,p.fy)][3],SZ,ST); a.position.set(ox+(p.x-ox)*i/n,0,oy+(p.y-oy)*i/n); a.m=1; a.material.transparent=true; a.u.fc.value.set(0x40a8f0); a.u.fl.value=.7; a.u.op.value=.55; world.add(a); embers.push({a,t:0}); }); e.x=p.x; e.y=p.y; SND.whoosh(); fx.kx=p.fx*4; fx.ky=p.fy*4; },
  whirl(){ const e=P0(); for(const[a,b]of DIR) slash(e.x,e.y,a*.7,b*.7,2.2,0x88dcff); rings.add(e.x,.3,e.y,2,0x88dcff,.35); SND.whoosh(); e.spin=.3; },
  levelUp(){ const e=P0(); rings.add(e.x,.1,e.y,2.4,0xb4ec58,.7); cubes.spray(e.x,.2,e.y,30,['#b4ec58','#fff','#ffec74'],1.2,.08,{up:4,g:3,l:1.2}); SND.up(); fx.flash('#b4ec58',.25); },
  dead(){ later(200,()=>{ const e=P0(); if(!e) return; cubes.shatter(e.m.cv,e.x,0,e.y,SZ,{step:1,l:1.6}); e.m.visible=e.s.visible=false; fx.slow=.8; SND.down(); }); ui.dead(); },
  learn(t){ ui.learn(t); }, log(s){ ui.log(s); }, turn(){ ui.hud(); }, shop(){ ui.shop(); }, gamble(){ ui.gamble(); }, hole(n){ ui.hole(n); }, win(){ ui.win(); }, pickPerk(t){ ui.perk(t); }, mayQte(){ ui.mayQte(); },
});
V.revive=()=>{ const e=P0(); if(e){ e.m.visible=e.s.visible=true; rings.add(e.x,.1,e.y,4,0x7fdcff,.8); cubes.spray(e.x,.3,e.y,50,['#7fdcff','#fff'],3,.09,{up:4}); } SND.fanfare(); };
const w8=t=>Math.sin(t*20)>0; let imp=0; function impact(){ if(!CALM.matches) imp=.07; }
let cx=0,cz=0,dist=1,last=0,heat=0; const EASE=(a,b,k,dt)=>a+(b-a)*(1-Math.exp(-k*dt)),V3=new T.Vector3();
function lit(x,y){ const d=Math.hypot(x-lamp.position.x,y-lamp.position.z); let v=.62+Math.max(0,1-d/7)*.5; for(const t of tor) if(t.m.visible) v+=Math.max(0,1-Math.hypot(x-t.x,y-t.y-1)/3.4)*.28; return Math.min(1.2,v); }
function frame(now){
  requestAnimationFrame(frame); let raw=Math.min(.05,(now-last)/1000||0); last=now; if(!pillar) return; for(let i=0;i<EV.length;i++) if(EV[i][0]<=now) EV.splice(i--,1)[0][1]();
  const dt=fx.tick(raw),t=now/1000,p=G.p; if(imp>0) imp-=raw;
  // 있어야 할 것들을 맞춘다
  const live=new Set([p]); const he=ent(p,EN.hero[0][0],SZ); for(const m of G.mons){ live.add(m); ent(m,EN[m.id][0][0],(m.small?.72:m.id==='troll'?1.25:m.el?1.12:1)*SZ,m.id==='bat'?.35:m.id==='shadow'||m.id==='lich'?.12:0); } for(const o of G.items){ live.add(o); ent(o,PR[o.t],o.t==='gold'?.9:1.1); } for(const o of G.pots){ live.add(o); ent(o,PR[o.t],1.1).item=1; } for(const o of G.shops){ live.add(o); ent(o,EN.merchant[0][0],SZ); } for(const o of G.gamblers){ live.add(o); ent(o,EN.gambler[0][0],SZ); }
  if(G.boss){ live.add(G.boss); const b=G.boss,e=ent(b,BS[b.id][0],bossS(b)); e.boss=1; }
  for(const[o,e]of ents) if(!live.has(o)){ world.remove(e.m,e.s); e.m.material.dispose(); ents.delete(o); }
  for(const[o,e]of ents){
    const [ox,oy]=e.boss?bossC(o):[o.x,o.y]; e.x=EASE(e.x,ox,18,dt); e.y=EASE(e.y,oy,18,dt); e.bx=EASE(e.bx,0,15,dt); e.by=EASE(e.by,0,15,dt); e.fl=Math.max(0,e.fl-dt*6); e.sq=EASE(e.sq,0,12,dt); e.vh-=dt*22; e.h=Math.max(0,e.h+e.vh*dt); if(e.h===0) e.vh=0; e.pop=Math.min(1,e.pop+dt*5);
    const see=o===p||visible(Math.round(ox),Math.round(oy))||e.boss,was=!o.hp&&G.seen[Math.round(oy)]?.[Math.round(ox)]; if(!(o===p&&G.over)) e.m.visible=e.s.visible=see||!!was; if(e.item&&!see&&!was) e.m.visible=e.s.visible=false; if(!e.m.visible) continue;
    // 걷기: 실제로 움직인 거리만큼 발을 바꾼다
    const dist_=Math.abs(e.x-ox)+Math.abs(e.y-oy); if(e.at>0) e.at-=dt; if(e.gd>0) e.gd-=dt; const set=o===p?EN.hero:o.id&&!e.boss?EN[o.id]:null;
    if(set){ if(dist_>.04) e.wk=(e.wk||0)+dt*13; else if(e.wk%2) e.wk=Math.ceil(e.wk/2)*2%4; const idle=o.id==='bat'?t*9:o.id==='slime'?t*3+e.ph:0,f=e.at>0||o.wind&&w8(t)?4:idle&&!(o.stun>0)?idle%4|0:(e.wk||0)%4|0; e.m.swap(set[dirOf(o.fx??0,o.fy??1)][f]); } else if(e.boss) e.m.swap(BS[o.id][o.groggy>0?0:Math.sin(t*(o.rage?7:3))>0?1:0]);
    const br=e.item||!e.boss?0:Math.sin(t*2.4+e.ph)*.012,q=e.sq,pop=e.pop<1?Math.sin(e.pop*Math.PI*.5)*(1+.25*Math.sin(e.pop*Math.PI)):1; let sx=(1+q*.8-br)*pop,sy=(1-q+br+Math.min(.15,Math.abs(e.vh)*.03))*pop; if(e.spin>0){ e.spin-=dt; sx*=Math.cos(e.spin*42); } e.m.pose(sx,sy);
    const grog=e.boss&&G.boss.groggy>0?Math.sin(t*9)*.08:0,wind=o.wind?Math.sin(t*50)*.035:0; const lift=e.lift?e.lift+Math.sin(t*3+e.ph)*.08:o.t==='gold'?Math.sin(t*3+e.ph)*.03:0; e.m.position.set(e.x+e.bx+wind,e.h+lift-.05,e.y+e.by+.18+(e.boss?o.size*.28:0)); e.m.rotation.z=grog+(e.m.position.x-cam.position.x)*.81/cam.position.distanceTo(e.m.position); // 화면 가장자리에서도 똑바로 서 보이게 기울기를 되돌린다
     e.s.position.set(e.x+e.bx,.016,e.y+e.by+.2+(e.boss?o.size*.28:0));
    const b=see?lit(e.x,e.y):.3; const c=e.m.u.tint.value; c.setRGB(b*(o===p?1.08:1),b*.97,b*.97); if(o.stun>0||G.stealth>0&&o.hp&&o!==p) c.setRGB(.5,.55,.9); if(o===p&&G.fury) c.setRGB(1.3,.7,.6); if(o.el&&!(o.stun>0)){ TC.set(o.elc); const k=.32+Math.sin(t*4+e.ph)*.14; c.setRGB(b*(1-k)+TC.r*k*1.5,b*(1-k)+TC.g*k*1.5,b*(1-k)+TC.b*k*1.5); } if(o.loot) c.setRGB(1.25,1.1,.5); e.m.u.fl.value=e.fl>.25?Math.min(1,e.fl):0; if(!e.fr) e.m.u.fc.value.setRGB(1,1,1); else { e.m.u.fc.value.setRGB(1,.25,.3); if(e.fl<=0) e.fr=0; }
    if(o.hp!==undefined&&o.maxHp) e.gh=e.gt>0&&e.lh===o.hp?((e.gt-=dt),e.gh):e.lh!==o.hp?(e.lh=o.hp,e.gt=.4,e.gh):EASE(e.gh,Math.max(0,o.hp/o.maxHp),9,dt);
  }
  // 안개: 새로 본 칸은 아래에서 솟아오른다
  const dirty=new Set(); for(const q of tiles){ const see=visible(q.x,q.y),sn=G.seen[q.y][q.x],ta=sn?1:0,tf=see?1:sn?.2:0; if(q.a!==ta){ q.a=ta-q.a<.01?ta:EASE(q.a,ta,9,dt); const e=1-(1-q.a)**2; o3.position.set(q.x,q.a>.02?(e-1)*1.3:-60,q.y); o3.scale.set(1,1,1); o3.updateMatrix(); q.m.setMatrixAt(q.i,o3.matrix); q.m.instanceMatrix.needsUpdate=true; } if(Math.abs(q.f-tf)>.005){ q.f=EASE(q.f,tf,8,dt); if(Math.abs(q.f-tf)<=.005) q.f=tf; const f=q.f; q.m.setColorAt(q.i,col.setRGB(f*(f<.6?.7:1),f*(f<.6?.75:1),f)); q.m.instanceColor.needsUpdate=true; } }
  const showS=G.seen[G.stairs.y][G.stairs.x]||G.scan; pillar.s.visible=showS&&!G.boss; pillar.pl.visible=showS&&!G.boss; pillar.pl.material.opacity=.16+Math.sin(t*2.5)*.05; if(G.hole) G.hole.m.visible=!!G.seen[G.hole.y][G.hole.x];
  // 불빛
  const near=tor.filter(q=>q.m.visible=q.g.visible=!!G.seen[q.y][q.x]).sort((a,b)=>Math.hypot(a.x-he.x,a.y-he.y)-Math.hypot(b.x-he.x,b.y-he.y)); TLs.forEach((l,i)=>{ const q=near[i]; if(q){ const f=.85+Math.sin(t*9+q.p)*.09+Math.sin(t*23+q.p)*.06; l.position.set(q.x,1,q.y+1); l.color.set(GLOW[zone]); l.intensity=9*f*dim; q.g.material.opacity=.3*f; q.m.pose(1,.94+f*.08); } else l.intensity=0; });
  lamp.position.set(he.x,1.5,he.y+.4); lamp.intensity=(15+Math.sin(t*7)*.5)*dim; lamp.distance=G.r+3; lamp.color.set(G.fury?0xff6030:0xffc890);
  if((ember+=dt)>.12&&near[0]){ ember=0; const q=pick(near.slice(0,4)); cubes.add(q.x+rnd(-.1,.1),1,q.y+.65,rnd(-.2,.2),.8,rnd(-.1,.2),.045,pick(['#ffb430','#f45818','#fff8a0']),1,-.4,0); }
  for(const q of spk){ const u=spikeUp(q.o),v=!!G.seen[q.o.y][q.o.x]; q.b.visible=v&&u===0; q.a.visible=v&&u!==0; q.a.material.color.set(u===3?(Math.sin(t*20)>0?0xff8a60:0xffffff):0x9a94a8); }
  for(let i=0;i<blades.length;i++){ const q=blades[i]; q.t+=dt; const k=q.t/.18,x=q.o.x+q.o.bx,z=q.o.y+q.o.by; if(k>=1){ scene.remove(q.m); q.m.geometry.dispose(); q.m.material.dispose(); blades.splice(i--,1); continue; } const sw=(1-(1-k)**3)*2-1,base=q.dx?-q.dx*Math.PI/2:q.dz>0?Math.PI:0; q.m.position.set(x+q.dx*.35+(q.dx?0:.12),.55,z+(q.dz<0?-.25:.35)+q.dz*.15); q.m.rotation.set(-.6,0,base-sw*1.15); }
  // 예고 장판
  let n=0; const cell=(x,y,c,s)=>{ if(n<700){ o3.position.set(x,0,y); o3.scale.set(s,1,s); o3.updateMatrix(); teleM.setMatrixAt(n,o3.matrix); teleM.setColorAt(n++,col.set(c)); } }; if(G.tele){ const u=G.tele.t/G.tele.max,on=G.tele.t===1&&Math.sin(t*26)>0; for(const c of G.tele.cells) cell(c%G.w,c/G.w|0,on?0xff9080:0xe02040,.96-.3*(u-1/G.tele.max)*(.5+.5*Math.sin(t*6))); } for(const b of G.bombs) for(let y=-1;y<2;y++) for(let x=-1;x<2;x++) if(at(b.x+x,b.y+y)) cell(b.x+x,b.y+y,Math.sin(t*22)>0?0xffc048:0xe05020,.86); for(const m of G.mons) if(m.wind) for(const[x,y]of m.wind.cells) cell(x,y,Math.sin(t*22)>0?0xffc048:0xe05020,.8); o3.scale.set(1,1,1); teleM.count=n; teleM.instanceMatrix.needsUpdate=true; if(teleM.instanceColor) teleM.instanceColor.needsUpdate=true;
  cubes.tick(dt); rings.tick(dt); for(let i=0;i<slashes.length;i++){ const s=slashes[i]; s.t+=dt; const k=s.t/.17; if(k>=1){ scene.remove(s.m); s.m.material.dispose(); s.m.geometry.dispose(); slashes.splice(i--,1); } else { s.m.scale.set(s.s*(.8+k*.45)*s.f,s.s*(.8+k*.45),1); s.m.material.opacity=1-k*k; } }
  for(let i=0;i<embers.length;i++){ const e=embers[i]; e.t+=dt; e.a.u.op.value=.55*(1-e.t/.35); if(e.t>.35){ world.remove(e.a); embers.splice(i--,1); } }
  // 카메라: 늦게 따라가고, 가는 쪽을 조금 더 보여 준다. 보스가 있으면 뒤로 빠진다
  const b=G.boss,[bx,bz]=b?bossC(b):[0,0],tx=b?he.x*.6+bx*.4:he.x+p.fx*.7,tz=b?he.y*.6+bz*.4:he.y+p.fy*.7; if(snap){ cx=tx; cz=tz; snap=false; } cx=EASE(cx,tx,5.5,raw); cz=EASE(cz,tz,5.5,raw); const port=cam.aspect<1; dist=EASE(dist,(b?1.32:1)*(port?1.22:1.04),3,raw);
  const sh=fx.sh*.018,ax=(Math.random()-.5)*sh+fx.kx*.03,az=(Math.random()-.5)*sh+fx.ky*.03; cam.position.set(cx+ax,10.6*dist,cz+7.6*dist+az+.4); cam.lookAt(cx+ax,.2,cz+az+.1); const fv=32*(1-fx.zoom); if(cam.fov!==fv){ cam.fov=fv; cam.updateProjectionMatrix(); }
  cv.style.filter=imp>0?'grayscale(1) contrast(2.2)':''; gl.render(scene,cam); over();
  heat=b?2:G.mons.some(m=>m.awake&&visible(m.x,m.y))?1:0; SND.heat=heat;
}
function over(){
  const d=devicePixelRatio||1,b=ov.getBoundingClientRect(),w=b.width*d|0,h=b.height*d|0; if(ov.width!==w||ov.height!==h){ ov.width=w; ov.height=h; } K=Math.max(1,d*1.35); og.clearRect(0,0,w,h);
  for(const[o,e]of ents){ if(!o.hp||!o.maxHp||o===G.p||e.boss||!e.m.visible||(o.hp>=o.maxHp&&!o.awake)) continue; const [x,y]=scr(e.x+e.bx,e.size*1.4+e.h+e.lift,e.y+e.by),W=22,k=Math.max(0,o.hp/o.maxHp),X=Math.round(x-W/2)*K,Y=Math.round(y)*K; og.fillStyle='#180a22'; og.fillRect(X-K,Y-K,(W+2)*K,5*K); og.fillStyle='#fff3a0'; og.fillRect(X,Y,W*e.gh*K,3*K); og.fillStyle=k>.5?'#62c848':k>.25?'#f48c28':'#ec4c4c'; og.fillRect(X,Y,W*k*K,3*K); }
  fx.texts(og,x=>x*K,y=>y*K,K); if(fx.fl>0){ og.globalAlpha=fx.fl; og.fillStyle=fx.fc; og.fillRect(0,0,w,h); og.globalAlpha=1; }
}
// 화면을 누른 칸
const ray=new T.Raycaster(),pl=new T.Plane(new T.Vector3(0,1,0),0); window.pickTile=(x,y)=>{ const b=cv.getBoundingClientRect(); ray.setFromCamera(new T.Vector2((x-b.left)/b.width*2-1,1-(y-b.top)/b.height*2),cam); const v=ray.ray.intersectPlane(pl,V3); return v?[Math.round(v.x),Math.round(v.z)]:null; };
window.DBG={fx,ents,cubes,cam}; await document.fonts?.load('700 16px Galmuri','가1').catch(()=>{}); ui.boot(); requestAnimationFrame(frame);
