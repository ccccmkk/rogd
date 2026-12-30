// 던전 오디세이 자료. 숫자만 고치려면 여기를 보면 된다
const LAST=30;
// 퍽 순서는 옛 저장 코드와 맞물려 있어서 바꾸지 않는다. 새 퍽은 끝에 더한다
const PERKS=[
  {name:'예리한 칼날',desc:'공격 +5',ic:'sword',f:p=>p.bonusAtk+=5},
  {name:'강인한 심장',desc:'최대 체력 +50',ic:'heart',f:p=>{p.maxHp+=50;p.hp=Math.min(p.maxHp,p.hp+50);}},
  {name:'철벽의 가드',desc:'방어 +3',ic:'shield',f:p=>p.bonusDef+=3},
  {name:'필살의 일격',desc:'치명타 확률 +12%',ic:'target',sk:'crit',v:.12},
  {name:'생명 약탈',desc:'때릴 때 25% 확률로 8 회복',ic:'heart',sk:'lifesteal',v:.25},
  {name:'밝은 눈',desc:'시야 +2',ic:'eye',f:p=>p.view=Math.min(13,p.view+2)},
  {name:'재생의 기운',desc:'싸우는 동안 턴마다 3 회복',ic:'clover',sk:'regen',v:3},
  {name:'이중 타격',desc:'20% 확률로 두 번 공격',ic:'double',sk:'double',v:.2},
  {name:'처형자',desc:'체력 30% 아래인 적에게 피해 +60%',ic:'skull',sk:'execute',v:1},
  {name:'행운의 손',desc:'골드 획득 +60%',ic:'coin',sk:'lucky',v:.6},
  {name:'잔영의 발걸음',desc:'15% 확률로 회피',ic:'shard',sk:'dodge',v:.15},
  {name:'강철 피부',desc:'방어 +6',ic:'shield',f:p=>p.bonusDef+=6},
  {name:'광전사의 피',desc:'공격 +14, 방어 -4',ic:'flame',f:p=>{p.bonusAtk+=14;p.bonusDef=Math.max(0,p.bonusDef-4);}},
  {name:'아케인 파워',desc:'깊은 층일수록 공격이 오른다',ic:'star',sk:'arcane',v:1},
  {name:'흡혈의 이빨',desc:'때릴 때 40% 확률로 10 회복',ic:'horns',sk:'vamp',v:.4},
  {name:'그림자 칼',desc:'뒤에서 치는 피해 +50%',ic:'shard',sk:'back',v:.5},
  {name:'반격의 자세',desc:'막기에 성공하면 그 자리에서 되받아친다',ic:'shield',sk:'riposte',v:1},
  {name:'날랜 손목',desc:'막기를 한 턴 더 빨리 다시 쓴다',ic:'clover',sk:'quick',v:1},
  {name:'약점 간파',desc:'굳거나 힘을 모으는 적에게 피해 +40%',ic:'eye',sk:'weak',v:.4},
];
const A={ArrowUp:'↑',ArrowDown:'↓',ArrowLeft:'←',ArrowRight:'→'},U='ArrowUp',D='ArrowDown',L='ArrowLeft',R='ArrowRight';
// 기술은 전용 버튼으로만 나간다. cd는 다시 쓰기까지 걸리는 턴
const TECHS=[
  {id:'dash',name:'질풍 돌진',ic:'sword',cd:10,desc:'일곱 칸 안에 곧게 보이는 적까지 돌진해 피해 2배'},
  {id:'twin',name:'쌍격',ic:'double',cd:9,desc:'두 칸 안의 적 모두에게 피해 1.2배'},
  {id:'fury',name:'분노의 일격',ic:'flame',cd:15,desc:'체력 15%를 태워 다음 공격 4배'},
  {id:'whirl',name:'회오리 베기',ic:'star',cd:12,desc:'맞닿은 여덟 칸의 적에게 피해 1.6배'},
  {id:'sense',name:'마법 감지',ic:'eye',cd:14,desc:'5턴 동안 시야 +5'},
  {id:'stealth',name:'그림자 발걸음',ic:'shard',cd:18,desc:'5턴 동안 적이 움직이지 못한다'},
  {id:'scan',name:'보물 탐지',ic:'target',cd:20,desc:'이 층의 보물과 계단이 지도에 나온다'},
  {id:'taunt',name:'도발',ic:'horns',cd:14,desc:'네 칸 안의 적이 3턴 동안 굳는다'},
];
// ai: 없음=길을 찾아 쫓는다, wander=비틀거린다, lunge=도약, shoot=거리를 두고 쏜다, thief=훔쳐서 달아난다
// swing=앞 세 칸을 크게 휘두른다, slam=둘레 여덟 칸을 내려친다, guard=앞에서 맞으면 막는다, blink=뒤로 순간 이동, raise=해골을 일으킨다
const MON={
  rat:{name:'쥐',hp:10,atk:4,def:0,xp:5},bat:{name:'박쥐',hp:13,atk:5,def:0,xp:8,ai:'wander'},slime:{name:'슬라임',hp:26,atk:6,def:1,xp:10,split:1},goblin:{name:'고블린',hp:24,atk:8,def:0,xp:12,ai:'thief'},
  wolf:{name:'늑대인간',hp:36,atk:12,def:1,xp:22,ai:'lunge'},skeleton:{name:'스켈레톤',hp:32,atk:11,def:2,xp:20,ai:'shoot'},zombie:{name:'좀비',hp:64,atk:14,def:2,xp:25,slow:1},orc:{name:'오크',hp:52,atk:14,def:3,xp:30,swing:1},
  troll:{name:'트롤',hp:104,atk:20,def:5,xp:52,slow:1,slam:1},knight:{name:'어둠 기사',hp:70,atk:20,def:7,xp:50,guard:1},vampire:{name:'뱀파이어',hp:72,atk:22,def:4,xp:58,drain:1,blink:5},necro:{name:'네크로맨서',hp:62,atk:21,def:3,xp:62,ai:'shoot',raise:1},
  demon:{name:'악마',hp:108,atk:28,def:6,xp:78,ai:'lunge',swing:1},dragon:{name:'새끼 용',hp:140,atk:32,def:9,xp:105,ai:'shoot',wide:1},lich:{name:'리치',hp:112,atk:32,def:8,xp:110,ai:'shoot',cross:1,raise:1},shadow:{name:'그림자',hp:100,atk:36,def:6,xp:115,blink:3},
};
// 정예: 색이 다르고 한 가지 성질이 더 붙는다
const ELITE=[{id:'fast',name:'재빠른',c:0x7fd8ff},{id:'tough',name:'단단한',c:0xffd070},{id:'bomb',name:'터지는',c:0xff7a50},{id:'leech',name:'피 빠는',c:0xff70b0}];
const ZONES=[
  {name:'초원의 동굴',mons:['rat','bat','slime']},{name:'고블린 소굴',mons:['goblin','goblin','wolf','bat','slime']},{name:'화염 용암굴',mons:['orc','skeleton','zombie','goblin']},
  {name:'강철 요새',mons:['knight','troll','orc','skeleton']},{name:'어둠의 숲',mons:['vampire','necro','demon','troll']},{name:'신계의 정점',mons:['dragon','lich','shadow','demon']},
];
const zoneOf=f=>Math.min(5,(f-1)/5|0);
const BOSS={
  10:{id:'grog',name:'점액 군주 그로그',size:2,hp:980,def:5,seq:['slam','spot','brood'],add:'slime'},
  20:{id:'ignis',name:'용왕 이그니스',size:3,hp:3900,def:13,seq:['cone','slam','spot','donut'],add:'orc'},
  30:{id:'aeon',name:'신계의 수호자 아에온',size:3,hp:11000,def:25,seq:['cross','donut','spot','slam','brood','cross'],add:'shadow'},
};
const PAT={slam:'내려찍기',spot:'낙하',cone:'화염 숨결',donut:'도넛 장판',cross:'십자 심판',brood:'부하 소환'};
const SHOP=[
  {name:'체력 회복',price:50,desc:'체력 +60',ic:'heart',f:p=>p.hp=Math.min(p.maxHp,p.hp+60)},
  {name:'최대 체력 증가',price:150,desc:'최대 체력 +50',ic:'heart',f:p=>{p.maxHp+=50;p.hp=Math.min(p.maxHp,p.hp+50);}},
  {name:'공격력 강화',price:100,desc:'공격 +5',ic:'sword',f:p=>p.bonusAtk+=5},
  {name:'방어력 강화',price:80,desc:'방어 +3',ic:'shield',f:p=>p.bonusDef+=3},
  {name:'강화 재추첨',price:200,desc:'강화 하나를 고른다',ic:'gift',again:1},
  {name:'힘의 두루마리',price:300,desc:'공격 +10, 방어 +5',ic:'scroll',f:p=>{p.baseAtk+=10;p.baseDef+=5;}},
];
