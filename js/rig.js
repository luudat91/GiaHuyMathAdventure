// ================== STICKMAN KHUNG XƯƠNG (vẽ bằng canvas) ==================
// Dùng chung tham số look với stick() (SVG): {c, a, h, acc, aura, evil}. Phụ kiện vẽ theo đúng toạ độ SVG (khung 100x130),
// gắn vào đầu, thân hoặc bàn tay rồi xoay theo khớp, nên quái và trang phục giữ nguyên kiểu dáng.
const RIG = (()=>{
  const D2R = Math.PI/180;
  const lerp = (a,b,t) => a+(b-a)*t;
  const ease = t => t<.5 ? 2*t*t : 1-Math.pow(-2*t+2,2)/2;
  const clamp01 = t => Math.max(0,Math.min(1,t));
  const RM = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);

  // ---------- Tư thế ----------
  // Góc chi (độ): 0 = thẳng xuống, 90 = duỗi về phía trước, 180 = giơ lên. a1 = cánh tay/đùi, a2 = cẳng tay/cẳng chân (so với a1).
  // l = tay/chân phía sau, r = phía trước. lean, tilt, rot: độ theo chiều kim đồng hồ (dương = ngả về trước).
  const KEYS = ['lean','tilt','dx','dy','la1','la2','ra1','ra2','ll1','ll2','rl1','rl2','rot'];
  const IDLE = {lean:4,tilt:0,dx:0,dy:0,la1:-18,la2:55,ra1:22,ra2:40,ll1:-22,ll2:8,rl1:24,rl2:-8,rot:0};
  const P = o => Object.assign({},IDLE,o);
  const mix = (p,q,t) => { const r={}; for(const k of KEYS) r[k]=lerp(p[k],q[k],t); return r; };
  const keyed = (keys,u) => {
    for(let i=1;i<keys.length;i++) if(u<=keys[i][0]){
      const [t0,p0]=keys[i-1], [t1,p1]=keys[i];
      return mix(p0,p1,ease(clamp01((u-t0)/((t1-t0)||1))));
    }
    return keys[keys.length-1][1];
  };
  const LOOP = {
    idle: t => { const b=Math.sin(t*3.2); return P({lean:4+b*1.5,dy:b*.8,la1:-18+b*4,ra1:22-b*4,tilt:b}); },
    run: t => { const ph=t*13, s=Math.sin(ph), c=Math.cos(ph);
      return P({lean:14,dy:-Math.abs(s)*4,rl1:38*s,rl2:-45*Math.max(0,-c)-8,ll1:-38*s,ll2:-45*Math.max(0,c)-8,ra1:-45*s+10,ra2:75,la1:45*s-10,la2:75}); },
    win: t => { const s=Math.abs(Math.sin(t*5)), w=Math.sin(t*10)*12;
      return P({lean:0,dy:-s*16,la1:-155+w,la2:-10,ra1:155-w,ra2:10,ll1:-14,ll2:0,rl1:14,rl2:0}); },
  };
  const WIND   = P({lean:-8,dx:-4,ra1:-55,ra2:115,la1:25,la2:40});
  const STRIKE = P({lean:20,dx:30,ra1:92,ra2:-2,la1:-55,la2:30,rl1:48,rl2:-12,ll1:-35,ll2:12});
  const CROUCH = P({lean:12,ra1:-45,ra2:20,la1:-55,la2:20,rl1:45,rl2:-80,ll1:-5,ll2:-60});
  const JUMP   = P({lean:-6,dy:-46,ra1:172,ra2:0,la1:-172,la2:0,rl1:30,rl2:-65,ll1:-10,ll2:-55});
  const BLAST  = P({lean:16,dy:-30,ra1:92,ra2:-4,la1:84,la2:6,rl1:22,rl2:-35,ll1:-32,ll2:-20});
  const HURT   = P({lean:-22,dx:-14,tilt:-16,ra1:130,ra2:35,la1:-140,la2:-30,rl1:32,rl2:0,ll1:-8,ll2:0});
  const DEAD   = P({rot:-86,dx:-12,lean:-10,tilt:-20,ra1:150,ra2:20,la1:-150,la2:-20,rl1:12,rl2:0,ll1:-12,ll2:0});
  const BLOCK  = P({lean:-6,dx:-6,la1:88,la2:-8,ra1:10,ra2:50,rl1:30,ll1:-30});
  const KICK_UP  = P({lean:-4,dy:-18,ra1:-60,ra2:30,la1:-70,la2:20,rl1:105,rl2:-5,ll1:-18,ll2:10});
  const KICK_EXT = P({lean:8,dy:-22,ra1:-50,ra2:20,la1:-70,la2:20,rl1:120,rl2:0,ll1:-18,ll2:10});
  const SLASH_UP   = P({lean:-6,dx:-6,ra1:-150,ra2:-10,la1:-40,la2:10,rl1:30,rl2:-6,ll1:-30,ll2:10});
  const SLASH_DOWN = P({lean:26,dx:26,ra1:110,ra2:-5,la1:-50,la2:20,rl1:50,rl2:-10,ll1:-35,ll2:12});
  const ZAP    = P({lean:-2,dy:-6,ra1:172,ra2:-10,la1:-172,la2:-10,rl1:15,rl2:-20,ll1:-15,ll2:-20});
  const ONCE = {
    attack: {dur:.45, keys:[[0,IDLE],[.25,WIND],[.5,STRIKE],[.75,STRIKE],[1,IDLE]]},
    kick:   {dur:.7,  keys:[[0,IDLE],[.25,KICK_UP],[.45,KICK_EXT],[.7,KICK_EXT],[1,IDLE]]},
    slash:  {dur:.55, keys:[[0,IDLE],[.15,SLASH_UP],[.4,SLASH_DOWN],[.7,SLASH_DOWN],[1,IDLE]]},
    skill:  {dur:.95, keys:[[0,IDLE],[.2,CROUCH],[.45,JUMP],[.62,BLAST],[.85,BLAST],[1,IDLE]]},
    zap:    {dur:.9,  keys:[[0,IDLE],[.25,CROUCH],[.45,ZAP],[.85,ZAP],[1,IDLE]]},
    hurt:   {dur:.5,  keys:[[0,IDLE],[.2,HURT],[.55,HURT],[1,IDLE]]},
    block:  {dur:.55, keys:[[0,IDLE],[.2,BLOCK],[.65,BLOCK],[1,IDLE]]},
    dead:   {dur:1.1, keys:[[0,IDLE],[.22,HURT],[1,DEAD]], hold:true},
  };

  // ---------- Vẽ ----------
  const PATHS = new Map();
  const path = d => { let p=PATHS.get(d); if(!p){ p=new Path2D(d); PATHS.set(d,p); } return p; };
  const rgba = (hex,al) => { const n=parseInt(hex.slice(1),16); return `rgba(${n>>16&255},${n>>8&255},${n&255},${al})`; };
  // p < 0: tối hơn, p > 0: sáng hơn
  const shade = (hex,p) => { const n=parseInt(hex.slice(1),16), f=v=>Math.round(p<0?v*(1+p):v+(255-v)*p);
    return '#'+[n>>16&255,n>>8&255,n&255].map(v=>f(v).toString(16).padStart(2,'0')).join(''); };
  const AURA = {gold:['#fff9db','#fcc419','#fcc419'], blue:['#e7f5ff','#4dabf7','#4dabf7'], dark:['#f3d9fa','#862e9c','#c92a2a'],
    green:['#ebfbee','#40c057','#40c057'], pink:['#fff0f6','#f783ac','#f783ac'],
    fire:['#fff5f5','#ff6b6b','#e03131'], violet:['#f8f0fc','#9775fa','#7048e8'], teal:['#e6fcf5','#20c997','#0ca678'],
    orange:['#fff4e6','#ff922b','#e8590c'], silver:['#ffffff','#ced4da','#868e96'], lime:['#f4fce3','#94d82d','#74b816'],
    navy:['#d0ebff','#364fc7','#1c3fa0'], ice:['#e3fafc','#66d9e8','#15aabf'], magenta:['#fff0f6','#d6336c','#a61e4d'],
    aurora:['#e5dbff','#38d9a9','#3b5bdb']};
  const ellD = (cx,cy,rx,ry) => `M${cx-rx} ${cy} a${rx} ${ry} 0 1 0 ${2*rx} 0 a${rx} ${ry} 0 1 0 ${-2*rx} 0Z`;
  const starD = (cx,cy,R,r) => { let d=''; for(let i=0;i<10;i++){ const t=-Math.PI/2+i*Math.PI/5, k=i%2?r:R; d+=(i?'L':'M')+(cx+Math.cos(t)*k).toFixed(1)+' '+(cy+Math.sin(t)*k).toFixed(1); } return d+'Z'; };
  // Hình dùng chung cho SVG (stick) và canvas, toạ độ theo khung SVG 100x130. Mỗi phần: {d, f: màu tô, s: màu viền, w: độ dày, o: độ mờ}
  const COVER = ['hat','helmet','spacehelm','pirate','cap','spiky','flame','santa','beanie','chef','viking','tophat','propeller'];
  const SHAPES = {
    cap: a => [{d:'M35 17 Q35 4 50 4 Q65 4 65 17Z',f:a},{d:'M60 15 Q72 13 76 17 Q66 19 58 17Z',f:shade(a,-.25)}],
    ears: c => [{d:'M37 14 L37 -3 L47 8Z',f:c},{d:'M63 14 L63 -3 L53 8Z',f:c},{d:'M39 10 L39 1 L45 8Z',f:'#ffc9c9'},{d:'M61 10 L61 1 L55 8Z',f:'#ffc9c9'}],
    hammer: (x,y) => [{d:`M${x-2} ${y+8} L${x+6} ${y-26}`,s:'#8d6e63',w:4},{d:`M${x-4} ${y-38} L${x+16} ${y-33} L${x+13} ${y-21} L${x-7} ${y-26}Z`,f:'#868e96',s:'#495057',w:2},{d:`M${x+5} ${y-35} L${x+2} ${y-29} L${x+6} ${y-29} L${x+3} ${y-23}`,s:'#ffd43b',w:1.8}],
    spear: (x,y) => [{d:`M${x-5} ${y+16} L${x+10} ${y-40}`,s:'#a5673f',w:3.5},{d:`M${x+7} ${y-37} L${x+14} ${y-56} L${x+15} ${y-35}Z`,f:'#dee2e6',s:'#868e96',w:1.2},{d:ellD(x+9.5,y-34,2.6,2.6),f:'#e03131'}],
    lsword: (x,y) => { const b=`M${x} ${y} L${x+12} ${y-38}`; return [{d:b,s:'#74c0fc',w:9,o:.35},{d:b,s:'#d0ebff',w:5},{d:b,s:'#fff',w:2},{d:`M${x-6} ${y-5} L${x+8} ${y-1}`,s:'#fcc419',w:3.5}]; },
    shield2: (x,y) => [{d:ellD(x,y,13,13),f:'#c92a2a',s:'#fcc419',w:3},{d:starD(x,y,6.5,2.8),f:'#fcc419'}],
    // Mũ/tóc (toạ độ khung đầu, tâm (50,23))
    santa: () => [{d:'M35 14 Q48 8 63 -4 Q60 6 65 14Z',f:'#e03131'},{d:'M33 13 Q50 7 67 13 L67 18 Q50 13 33 18Z',f:'#fff'},{d:ellD(63,-5,3.5,3.5),f:'#fff'}],
    bunny: () => [{d:'M40 14 Q34 -18 42 -20 Q48 -16 46 14Z',f:'#fff',s:'#ced4da',w:1},{d:'M42 12 Q39 -10 42 -13 Q44 -8 44 12Z',f:'#ffc9c9'},
      {d:'M60 14 Q66 -18 58 -20 Q52 -16 54 14Z',f:'#fff',s:'#ced4da',w:1},{d:'M58 12 Q61 -10 58 -13 Q56 -8 56 12Z',f:'#ffc9c9'}],
    beanie: () => [{d:'M35 19 Q35 3 50 3 Q65 3 65 19Z',f:'#e8590c'},{d:'M35 12 L65 12 M35 16 L65 16',s:'#ffd8a8',w:1.6},{d:ellD(50,3,4,4),f:'#fff'}],
    flowers: () => [{d:'M34 14 Q40 6 50 7 Q60 6 66 14',s:'#40c057',w:1.8},{d:ellD(38,9,3.2,3.2),f:'#ff6b6b'},{d:ellD(50,5,3.6,3.6),f:'#ffd43b'},
      {d:ellD(62,9,3.2,3.2),f:'#da77f2'},{d:ellD(44,14,2.2,2.2),f:'#ff8787'},{d:ellD(57,14,2.2,2.2),f:'#fcc2d7'}],
    chef: () => [{d:'M36 16 Q28 2 38 -2 Q40 -12 50 -10 Q60 -12 62 -2 Q72 2 64 16Z',f:'#fff',s:'#ced4da',w:1},{d:'M36 13 L64 13 L64 19 L36 19Z',f:'#f1f3f5',s:'#ced4da',w:1}],
    viking: () => [{d:'M35 18 A15 15 0 0 1 65 18 Z',f:'#8d6e63',s:'#4e342e',w:1.5},{d:'M36 13 Q28 4 26 -8 Q34 0 40 4Z',f:'#fff9db',s:'#868e96',w:1},
      {d:'M64 13 Q72 4 74 -8 Q66 0 60 4Z',f:'#fff9db',s:'#868e96',w:1},{d:'M36 13 L64 13',s:'#fcc419',w:2}],
    tophat: () => [{d:'M38 14 L38 -12 L62 -12 L62 14Z',f:'#212529'},{d:ellD(50,14,20,3.5),f:'#212529'},{d:'M38 7 L62 7 L62 11 L38 11Z',f:'#e03131'}],
    propeller: () => [{d:'M35 17 Q35 6 50 6 Q65 6 65 17Z',f:'#ff922b'},{d:'M50 6 L50 1',s:'#495057',w:2},{d:ellD(43,0,7,2),f:'#ffd43b'},{d:ellD(57,0,7,2),f:'#ffd43b'},{d:ellD(50,1,2,2),f:'#e03131'}],
    antenna: () => [{d:'M42 12 L36 -8 M58 12 L64 -8',s:'#495057',w:2},{d:ellD(36,-9,3,3),f:'#fa5252'},{d:ellD(64,-9,3,3),f:'#fa5252'}],
    bowhead: () => [{d:'M64 12 L56 6 L56 18Z',f:'#f06595',s:'#a61e4d',w:1},{d:'M64 12 L72 6 L72 18Z',f:'#f06595',s:'#a61e4d',w:1},{d:ellD(64,12,2.4,2.4),f:'#c2255c'}],
    // Áo choàng/lưng (toạ độ thân, a = màu phụ của trang phục)
    tattered: () => [{d:'M45 40 Q24 70 25 100 L32 93 L37 101 L43 92 L49 101 L55 93 L61 100 L64 92 Q72 66 55 40Z',f:'#495057',s:'#343a40',w:1}],
    fur: () => [{d:'M44 40 Q28 74 30 98 L62 96 Q68 72 56 40Z',f:'#8d6e63'},{d:ellD(38,40,6,4.5),f:'#fff9db'},{d:ellD(50,38,7,4.5),f:'#fff9db'},{d:ellD(62,40,6,4.5),f:'#fff9db'}],
    batwings: () => [{d:'M47 44 Q28 22 6 30 Q12 36 8 44 Q16 42 18 50 Q28 44 36 52 Q42 50 47 54Z',f:'#343a40',s:'#212529',w:1},
      {d:'M53 44 Q72 22 94 30 Q88 36 92 44 Q84 42 82 50 Q72 44 64 52 Q58 50 53 54Z',f:'#343a40',s:'#212529',w:1}],
    jetpack: () => [{d:'M34 42 L42 42 L42 68 L34 68Z',f:'#adb5bd',s:'#495057',w:1.2},{d:'M58 42 L66 42 L66 68 L58 68Z',f:'#adb5bd',s:'#495057',w:1.2},
      {d:'M35 68 Q38 82 41 68Z',f:'#ff922b'},{d:'M59 68 Q62 82 65 68Z',f:'#ff922b'}],
    streamer: a => [{d:'M46 40 Q28 44 22 62 Q30 54 40 56',s:a,w:4},{d:'M54 40 Q72 44 78 62 Q70 54 60 56',s:a,w:4}],
    kingmantle: () => [{d:'M42 40 Q20 76 22 102 L66 102 Q70 74 58 40Z',f:'#7048e8'},{d:'M22 102 L66 102',s:'#fcc419',w:3},{d:'M40 40 Q50 48 60 40',s:'#fcc419',w:3}],
    butterfly: a => [{d:ellD(32,48,13,10),f:a,o:.9},{d:ellD(68,48,13,10),f:a,o:.9},{d:ellD(36,66,8,6),f:a,o:.8},{d:ellD(64,66,8,6),f:a,o:.8},
      {d:ellD(30,46,3,3),f:'#fff'},{d:ellD(70,46,3,3),f:'#fff'}],
    backpack: a => [{d:'M36 42 L64 42 L64 72 Q64 76 60 76 L40 76 Q36 76 36 72Z',f:a,s:'#495057',w:1.5},{d:'M40 58 L60 58 L60 70 L40 70Z',f:shade(a,-.2),s:'#495057',w:1}],
    shell: a => [{d:'M32 74 Q32 40 50 40 Q68 40 68 74Z',f:a,s:'#2b8a3e',w:1.5},{d:ellD(42,52,4,3),f:'#8ce99a',o:.7},{d:ellD(58,52,4,3),f:'#8ce99a',o:.7},{d:ellD(50,62,4,3),f:'#8ce99a',o:.7}],
    leafcape: () => [{d:'M45 40 Q22 60 26 96 Q40 88 48 98 Q58 84 62 96 Q70 70 56 40Z',f:'#2b8a3e'},{d:'M48 50 Q44 74 46 94',s:'#8ce99a',w:1.2}],
    // Vũ khí cầm tay phải (x,y = vị trí tay, vũ khí đi lên trên)
    axe: (x,y) => [{d:`M${x-2} ${y+8} L${x+6} ${y-30}`,s:'#8d6e63',w:4},{d:`M${x+5} ${y-30} Q${x+22} ${y-42} ${x+20} ${y-22} Q${x+14} ${y-24} ${x+5} ${y-20}Z`,f:'#adb5bd',s:'#495057',w:1.2}],
    mace: (x,y) => [{d:`M${x-2} ${y+8} L${x+6} ${y-26}`,s:'#8d6e63',w:4},{d:starD(x+6,y-34,10,6),f:'#495057'},{d:ellD(x+6,y-34,6,6),f:'#868e96',s:'#343a40',w:1.2}],
    dagger: (x,y) => [{d:`M${x-2} ${y+8} L${x+2} ${y-2}`,s:'#5c3d2e',w:4},{d:`M${x-6} ${y} L${x+8} ${y-4}`,s:'#fcc419',w:3},{d:`M${x+2} ${y-4} L${x+10} ${y-24} L${x+14} ${y-22} L${x+6} ${y-2}Z`,f:'#dee2e6',s:'#868e96',w:1}],
    katana: (x,y) => [{d:`M${x-3} ${y+6} L${x+1} ${y-3}`,s:'#212529',w:5},{d:`M${x-6} ${y-2} L${x+6} ${y-5}`,s:'#e03131',w:3.5},
      {d:`M${x+1} ${y-2} Q${x+18} ${y-30} ${x+24} ${y-50}`,s:'#dee2e6',w:3.5},{d:`M${x+1} ${y-2} Q${x+18} ${y-30} ${x+24} ${y-50}`,s:'#fff',w:1}],
    scythe: (x,y) => [{d:`M${x-2} ${y+12} L${x+10} ${y-44}`,s:'#6d4c41',w:3.5},{d:`M${x+10} ${y-44} Q${x+36} ${y-40} ${x+26} ${y-20}`,s:'#868e96',w:5},{d:`M${x+10} ${y-44} Q${x+34} ${y-40} ${x+26} ${y-20}`,s:'#e9ecef',w:1.6}],
    wand: (x,y) => [{d:`M${x-2} ${y+10} L${x+6} ${y-26}`,s:'#845ef7',w:3.5},{d:starD(x+7,y-32,6.5,2.8),f:'#ffd43b',s:'#f08c00',w:1}],
    lollipop: (x,y) => [{d:`M${x-1} ${y+6} L${x+5} ${y-24}`,s:'#fff',w:3.5},{d:ellD(x+7,y-32,9,9),f:'#ff8787',s:'#fff',w:2.5},{d:ellD(x+7,y-32,4.5,4.5),s:'#fff',w:1.4}],
    trident: (x,y) => [{d:`M${x+6} ${y+12} L${x+6} ${y-30}`,s:'#8d6e63',w:3.5},{d:`M${x+6} ${y-30} Q${x} ${y-30} ${x-1} ${y-44} M${x+6} ${y-30} Q${x+12} ${y-30} ${x+13} ${y-44} M${x+6} ${y-30} L${x+6} ${y-48}`,s:'#adb5bd',w:3}],
    firesword: (x,y) => { const b=`M${x} ${y} L${x+12} ${y-38}`; return [{d:b,s:'#ff922b',w:9,o:.35},{d:b,s:'#ffe066',w:5},{d:b,s:'#fff',w:2},{d:`M${x-6} ${y-5} L${x+8} ${y-1}`,s:'#e03131',w:3.5}]; },
    icesword: (x,y) => [{d:`M${x+1} ${y-4} L${x+7} ${y-40} L${x+13} ${y-4}Z`,f:'#a5d8ff',s:'#1c7ed6',w:1.2},{d:`M${x-5} ${y-4} L${x+15} ${y-4}`,s:'#4dabf7',w:3.5},{d:`M${x-2} ${y+6} L${x+2} ${y-4}`,s:'#495057',w:3.5}],
    // Khiên tay trái (x,y = tâm khiên)
    kite: (x,y) => [{d:`M${x-11} ${y-12} L${x+11} ${y-12} L${x+11} ${y+2} Q${x+10} ${y+12} ${x} ${y+16} Q${x-10} ${y+12} ${x-11} ${y+2}Z`,f:'#1c7ed6',s:'#fff',w:2}],
    heart: (x,y) => [{d:`M${x} ${y+10} C${x-14} ${y+2} ${x-12} ${y-12} ${x-5} ${y-11} C${x-2} ${y-11} ${x} ${y-8} ${x} ${y-5} C${x} ${y-8} ${x+2} ${y-11} ${x+5} ${y-11} C${x+12} ${y-12} ${x+14} ${y+2} ${x} ${y+10}Z`,f:'#f06595',s:'#a61e4d',w:1.5}],
    starshield: (x,y) => [{d:starD(x,y,12,5.5),f:'#ffd43b',s:'#f08c00',w:1.5},{d:ellD(x,y,3,3),f:'#e03131'}],
    wood: (x,y) => [{d:ellD(x,y,12,12),f:'#a0673f',s:'#5c3d2e',w:2.5},{d:`M${x-10} ${y-3} L${x+10} ${y-3} M${x-10} ${y+4} L${x+10} ${y+4}`,s:'#6d4220',w:1.5},{d:ellD(x,y,2,2),f:'#ced4da'}],
    bubble: (x,y) => [{d:ellD(x,y,12,12),f:'#a5f3fc',s:'#22b8cf',w:1.5,o:.55},{d:`M${x-6} ${y-4} Q${x-6} ${y-8} ${x-2} ${y-9}`,s:'#fff',w:2}],
    leaf: (x,y) => [{d:`M${x} ${y-13} Q${x+13} ${y-4} ${x} ${y+13} Q${x-13} ${y-4} ${x} ${y-13}Z`,f:'#40c057',s:'#2b8a3e',w:1.5},{d:`M${x} ${y-10} L${x} ${y+10}`,s:'#d8f5a2',w:1.2}],
    gear: (x,y) => [{d:starD(x,y,13,10),f:'#adb5bd',s:'#495057',w:1.2},{d:ellD(x,y,6,6),f:'#868e96'},{d:ellD(x,y,2.5,2.5),f:'#343a40'}],
    crystal: (x,y) => [{d:`M${x} ${y-13} L${x+11} ${y-6} L${x+11} ${y+6} L${x} ${y+13} L${x-11} ${y+6} L${x-11} ${y-6}Z`,f:'#66d9e8',s:'#0b7285',w:1.5},{d:`M${x} ${y-13} L${x} ${y+13} M${x-11} ${y-6} L${x+11} ${y+6}`,s:'#e3fafc',w:1,o:.8}],
    rune: (x,y) => [{d:ellD(x,y,12,12),f:'#7048e8',s:'#fcc419',w:2},{d:`M${x-4} ${y-5} L${x} ${y+5} L${x+4} ${y-5} M${x-2} ${y} L${x+2} ${y}`,s:'#fff',w:1.8}],
    fireshield: (x,y) => [{d:ellD(x,y,12,12),f:'#e8590c',s:'#ffd43b',w:2},{d:`M${x-6} ${y+4} Q${x-4} ${y-6} ${x} ${y-7} Q${x+3} ${y-2} ${x+6} ${y+4} Q${x} ${y+9} ${x-6} ${y+4}Z`,f:'#ffd43b'}],
    heroHair: (h,dk) => [{d:'M37 17 Q37 5 49 5 Q46 8 47 11 Q52 3 61 7 Q57 9 58 12 Q64 10 64 18 Q58 11 50 12 Q43 11 37 17Z',f:h,s:dk,w:1.2}],
    heroEyes: blink => blink ? [{d:'M41 23.5 L48 23.5 M53 23.5 L60 23.5',s:'#1c1c3c',w:2}] :
      [{d:ellD(44.5,23,4,4.7),f:'#fff'},{d:ellD(56.5,23,4,4.7),f:'#fff'},{d:ellD(45.6,23.6,2.4,3),f:'#1c1c3c'},{d:ellD(57.6,23.6,2.4,3),f:'#1c1c3c'},
       {d:ellD(46.4,22.2,1,1),f:'#fff'},{d:ellD(58.4,22.2,1,1),f:'#fff'}],
    heroFace: hurt => [{d:'M40 16.8 L48 17.8 M53 17.8 L61 16.8',s:'#fff',w:2},{d:hurt?'M46 31 Q51 27.5 56 31':'M46 30 Q51 33.5 56 30',s:'#fff',w:1.8},
      {d:ellD(40.5,28.8,2.6,1.5),f:'#ff8787',o:.6},{d:ellD(60.5,28.8,2.6,1.5),f:'#ff8787',o:.6}],
    heroShine: () => [{d:ellD(44,15.5,4.5,2.4),f:'#fff',o:.28}],
    belt: a => [{d:'M44 70 L56 70',s:a,w:4.5},{d:'M54 71 L59 79 M54 71 L56.5 80',s:a,w:2.2}],
  };
  // Danh sách phụ kiện theo vị trí: renderer (canvas và SVG) chỉ cần lặp qua các danh sách này
  const HEAD_ACC   = ['santa','bunny','beanie','flowers','chef','viking','tophat','propeller','antenna','bowhead'];
  const BACK_ACC   = ['tattered','fur','batwings','jetpack','streamer','kingmantle','butterfly','backpack','shell','leafcape'];
  const WEAPON_ACC = ['hammer','spear','lsword','axe','mace','dagger','katana','scythe','wand','lollipop','trident','firesword','icesword'];
  // Hiệu ứng trận của từng vũ khí: slash = kiểu vệt chém, shot = đạn ném xa khi đánh kỹ năng 2, proj = đạn phép khi tung cầu/quả cầu,
  // hit = màu va chạm, heavy = đòn nặng (rung và đẩy lùi mạnh hơn), w = độ dày vệt chém.
  const WFX = {
    melee:    {slash:'arc',  col:'#ffffff', glow:'#74c0fc', hit:'blue',  proj:'fire'},
    sword:    {slash:'arc',  col:'#ffffff', glow:'#74c0fc', hit:'blue',  proj:'fire'},
    bow:      {slash:'arc',  col:'#ffffff', glow:'#8d6e63', hit:'arrow', shot:'arrow', proj:'fire', ranged:1},
    staff:    {slash:'arc',  col:'#e5dbff', glow:'#9775fa', hit:'dark',  shot:'dark', proj:'dark', ranged:1},
    wand:     {slash:'arc',  col:'#fff9db', glow:'#ffd43b', hit:'gold',  shot:'gold', proj:'gold', ranged:1},
    lsword:   {slash:'arc',  col:'#e3fafc', glow:'#22d3ee', hit:'gold',  proj:'gold', w:14},
    firesword:{slash:'arc',  col:'#fff3bf', glow:'#ff6b35', hit:'fire',  proj:'fire'},
    icesword: {slash:'arc',  col:'#e7f5ff', glow:'#74c0fc', hit:'blue',  proj:'ice'},
    katana:   {slash:'thin', col:'#ffffff', glow:'#ff6b6b', hit:'fire',  proj:'fire'},
    dagger:   {slash:'thrust',col:'#ffffff',glow:'#adb5bd', hit:'blue',  proj:'fire'},
    spear:    {slash:'thrust',col:'#c3fae8',glow:'#0c8599', hit:'blue',  proj:'spear'},
    trident:  {slash:'thrust',col:'#a5d8ff',glow:'#1c7ed6', hit:'blue',  shot:'spear', proj:'spear', ranged:1},
    axe:      {slash:'heavy',col:'#dee2e6', glow:'#868e96', hit:'arrow', heavy:1, proj:'fire'},
    mace:     {slash:'heavy',col:'#ffd8a8', glow:'#e8590c', hit:'meteor',heavy:1, proj:'fire'},
    hammer:   {slash:'heavy',col:'#fff9db', glow:'#fcc419', hit:'gold',  heavy:1, proj:'gold'},
    scythe:   {slash:'wide', col:'#d0bfff', glow:'#7048e8', hit:'dark',  proj:'dark'},
    lollipop: {slash:'arc',  col:'#ffc9e5', glow:'#f783ac', hit:'pink',  proj:'pink'},
  };
  // span = nửa góc quét, rf = hệ số bán kính, w = độ dày, line = vệt thẳng (đâm)
  const SLASH = {arc:{span:1.1,rf:1}, thin:{span:.8,rf:1.05,w:4}, wide:{span:2.3,rf:1.2,w:9}, heavy:{span:.7,rf:1.3,w:18}, thrust:{span:0,rf:1,w:12,line:true}};
  // Chiêu 0–3 theo nhóm vũ khí: [tên, dáng, hiệu ứng]. Hiệu ứng: punch3 (đấm 3 cú), slash3 (3 nhát chém),
  // volley3 (3 phát đạn), thrust3 (3 nhát đâm vạch thẳng), kick (xoay/quét, hoặc bắn nếu có đạn), slash (lao chém, hoặc bắn nếu tầm xa), proj (phóng đạn phép).
  // Chiêu 4–9 dùng chung theo NAMES.
  const NAMES = ['👊 ĐẤM LIÊN HOÀN!','🦶 ĐÁ XOÁY!','⚔️ KIẾM ÁNH SÁNG!','🔥 CẦU LỬA!','⚡ TIA SÉT!','🌪️ LỐC XOÁY!','👥 PHÂN THÂN!','☄️ THIÊN THẠCH!','🐉 RỒNG LỬA!','💥 TUYỆT CHIÊU!'];
  const FAM = {
    fist:  [['👊 ĐẤM LIÊN HOÀN!','attack','punch3'],['🦶 ĐÁ XOÁY!','kick','kick'],['⚔️ KIẾM ÁNH SÁNG!','slash','slash'],['🔥 CẦU LỬA!','skill','proj']],
    blade: [['⚔️ CHÉM LIÊN HOÀN!','attack','slash3'],['🌀 XOAY KIẾM!','kick','kick'],['⚔️ CHÉM ÁNH SÁNG!','slash','slash'],['🌟 LƯỠI SÁNG PHÓNG!','skill','proj']],
    heavy: [['🪓 BỔ LIÊN HOÀN!','attack','slash3'],['💢 ĐẬP ĐẤT!','kick','kick'],['🔨 CÚ NỆN!','slash','slash'],['💥 SÓNG ĐẬP!','skill','proj']],
    pole:  [['🔱 ĐÂM LIÊN HOÀN!','attack','thrust3'],['🦶 QUÉT CHÂN!','kick','kick'],['🔱 ĐÂM XUYÊN!','slash','slash'],['🌟 PHÓNG MŨI THƯƠNG!','skill','proj']],
    bow:   [['🏹 BẮN LIÊN HOÀN!','attack','volley3'],['🏹 TÊN XOÁY!','kick','kick'],['🎯 TÊN XUYÊN!','slash','slash'],['🌟 TÊN LỬA!','skill','proj']],
    magic: [['✨ PHÉP LIÊN HOÀN!','attack','volley3'],['🔮 PHÉP XOÁY!','kick','kick'],['🪄 PHÉP BẮN!','slash','slash'],['🌟 CẦU PHÉP!','skill','proj']],
    trident: [['🔱 PHÓNG LIÊN HOÀN!','attack','volley3'],['🌊 XOÁY NƯỚC!','kick','kick'],['🔱 PHÓNG XUYÊN!','slash','slash'],['🌟 CỘT NƯỚC!','skill','proj']],
  };
  const FAM_OF = {blade:['sword','lsword','firesword','icesword','katana','dagger','scythe'], heavy:['axe','mace','hammer','lollipop'], pole:['spear'], bow:['bow'], magic:['staff','wand'], trident:['trident']};
  Object.keys(FAM_OF).forEach(f=>FAM_OF[f].forEach(w=>{ WFX[w].fam=f; }));
  const skillName=(weapon,tier)=> tier<4 ? FAM[(WFX[weapon]||WFX.melee).fam||'fist'][tier][0] : NAMES[tier];
  const SHIELD_ACC = ['shield2','kite','heart','starshield','wood','bubble','leaf','gear','crystal','rune','fireshield'];
  // Kiểu thân (look.st): hoạ tiết trên thân trang phục, vẽ sau dây lưng. a = màu phụ, c = màu thân, dk = màu tối
  const STYLES = {
    armor:   (a,c,dk) => [{d:'M44 40 Q50 44 56 40 L57 62 Q50 67 43 62Z',f:'#adb5bd',s:'#495057',w:1},{d:'M50 45 L50 64',s:'#868e96',w:1}],
    robe:    (a,c,dk) => [{d:'M42 40 Q50 52 58 40',s:a,w:2.2},{d:'M50 50 L50 74',s:a,w:1.4},{d:'M44 72 L56 72',s:a,w:1.6}],
    stripes: (a,c,dk) => [{d:'M45 46 L55 46 M45 53 L55 53 M45 60 L55 60 M45 67 L55 67',s:a,w:2}],
    sash:    (a,c,dk) => [{d:'M43 40 L58 70',s:a,w:3},{d:'M58 70 L62 76',s:a,w:2}],
    hoodie:  (a,c,dk) => [{d:'M46 62 L54 62 L54 67 Q50 70 46 67Z',f:shade(c,-.2),s:dk,w:.8},{d:'M48 42 L47 52 M52 42 L53 52',s:a,w:1}],
    mech:    (a,c,dk) => [{d:'M45 44 L55 44 L55 60 L45 60Z',f:'#adb5bd',s:'#495057',w:1},{d:ellD(50,52,1.6,1.6),f:a}],
    flower:  (a,c,dk) => [{d:ellD(50,54,4,4),f:a},{d:ellD(50,54,1.5,1.5),f:'#fff'}],
    star:    (a,c,dk) => [{d:starD(50,54,4.5,2),f:a,s:'#f08c00',w:.8}],
    scale:   (a,c,dk) => [{d:'M45 48 Q47.5 45.5 50 48 Q52.5 45.5 55 48 M45 55 Q47.5 52.5 50 55 Q52.5 52.5 55 55 M45 62 Q47.5 59.5 50 62 Q52.5 59.5 55 62',s:a,w:1.2}],
    // Kiểu thân cho trang phục cũ (mỗi bộ một kiểu riêng)
    lightning: (a,c,dk) => [{d:'M53 41 L45 53 L51 53 L46 66 L57 50 L51 50 L55 41Z',f:a,s:dk,w:.6}],
    chain:   (a,c,dk) => { const L=[]; for(let y=44;y<66;y+=5) for(let x=45;x<=55;x+=5) L.push({d:ellD(x+((y/5)%2?2.5:0),y,2.2,2.2),s:'#868e96',w:.8}); return L; },
    wave:    (a,c,dk) => [{d:'M43 46 Q46.5 43 50 46 Q53.5 49 57 46 M43 54 Q46.5 51 50 54 Q53.5 57 57 54 M43 62 Q46.5 59 50 62 Q53.5 65 57 62',s:a,w:1.4}],
    camo:    (a,c,dk) => [{d:ellD(46,48,3.5,2.5),f:a,o:.75},{d:ellD(55,56,4,2.8),f:a,o:.75},{d:ellD(47,64,3,2),f:a,o:.75}],
    diamond: (a,c,dk) => [{d:'M50 42 L56 52 L50 64 L44 52Z',f:a,s:'#fff',w:.8,o:.85}],
    checker: (a,c,dk) => [{d:'M44 42 L50 42 L50 48 L44 48Z',f:a},{d:'M50 48 L56 48 L56 54 L50 54Z',f:a},{d:'M44 54 L50 54 L50 60 L44 60Z',f:a},{d:'M50 60 L56 60 L56 66 L50 66Z',f:a}],
    rainbow: (a,c,dk) => [{d:'M44 52 Q50 46 56 52',s:'#ff6b6b',w:1.6},{d:'M43 56 Q50 49 57 56',s:'#ffd43b',w:1.6},{d:'M42 60 Q50 52 58 60',s:'#40c057',w:1.6},{d:'M41 64 Q50 55 59 64',s:'#4dabf7',w:1.6}],
  };
  const svgShapes = list => list.map(p=>`<path d="${p.d}" fill="${p.f||'none'}"${p.s?` stroke="${p.s}" stroke-width="${p.w}" stroke-linecap="round" stroke-linejoin="round"`:''}${p.o!=null?` opacity="${p.o}"`:''}/>`).join('');
  function drawShapes(ctx,list){
    for(const p of list){
      const al=ctx.globalAlpha; if(p.o!=null) ctx.globalAlpha=al*p.o;
      if(p.f){ ctx.fillStyle=p.f; ctx.fill(path(p.d)); }
      if(p.s){ ctx.strokeStyle=p.s; ctx.lineWidth=p.w; ctx.stroke(path(p.d)); }
      ctx.globalAlpha=al;
    }
  }
  function fill(ctx,d,col){ ctx.fillStyle=col; ctx.fill(path(d)); }
  function stroke(ctx,d,col,w){ ctx.strokeStyle=col; ctx.lineWidth=w; ctx.stroke(path(d)); }
  function rr(ctx,x,y,w,h,r){ ctx.beginPath(); ctx.moveTo(x+r,y); ctx.arcTo(x+w,y,x+w,y+h,r); ctx.arcTo(x+w,y+h,x,y+h,r); ctx.arcTo(x,y+h,x,y,r); ctx.arcTo(x,y,x+w,y,r); ctx.closePath(); }
  function circ(ctx,x,y,r){ ctx.beginPath(); ctx.arc(x,y,r,0,Math.PI*2); }
  function ell(ctx,x,y,rx,ry){ ctx.beginPath(); ctx.ellipse(x,y,Math.max(.01,rx),Math.max(.01,ry),0,0,Math.PI*2); }
  function txt(ctx,s,x,y,size,col){ ctx.font=`${size}px sans-serif`; ctx.textAlign='center'; ctx.textBaseline='alphabetic'; ctx.fillStyle=col; ctx.fillText(s,x,y); }
  // Hình hào quang theo bậc cấp: 0 oval mờ, 1 oval to hơn, 2 tia sao 10 cánh, 3 tia sao 16 cánh + sao nhỏ
  const auraTier = i => i>=15?3:i>=10?2:i>=5?1:0;
  const burstD = (cx,cy,rx,ry,n,out,inn) => { let d=''; for(let i=0;i<n*2;i++){ const t=-Math.PI/2+i*Math.PI/n, k=i%2?inn:out; d+=(i?'L':'M')+(cx+Math.cos(t)*rx*k).toFixed(1)+' '+(cy+Math.sin(t)*ry*k).toFixed(1); } return d+'Z'; };
  const SPARKS=[[-42,-38],[42,-38],[-40,38],[40,38]];
  // Bản SVG (khung 100x130, tâm 50,58). fill: url gradient của hào quang, kind: tên màu
  const auraSVG = (tier,kind,fill) => {
    const col=(AURA[kind]||AURA.gold)[1];
    if(!tier) return `<ellipse class="aura" cx="50" cy="58" rx="44" ry="62" fill="${fill}"/>`;
    if(tier===1) return `<ellipse class="aura" cx="50" cy="58" rx="50" ry="68" fill="${fill}"/>`;
    const n=tier===2?10:16;
    let s=`<path class="aura" d="${burstD(50,58,44,62,n,1.12,.8)}" fill="${fill}"/>`;
    if(tier===3) s+=SPARKS.map(([x,y])=>`<path d="${starD(50+x,58+y,4.5,1.8)}" fill="${col}"/>`).join('');
    return s;
  };
  function auraBlob(ctx,kind,t,cx,cy,rx,ry,tier=0){
    const C=AURA[kind]||AURA.gold, k=1+Math.sin(t*9)*.05;
    ctx.save(); ctx.translate(cx,cy);
    if(!tier) ctx.scale(rx/ry*k,k); else ctx.scale(k,k);
    const g=ctx.createRadialGradient(0,0,0,0,0,tier?ry*1.12:ry);
    g.addColorStop(0,rgba(C[0],.9)); g.addColorStop(.55,rgba(C[1],.55)); g.addColorStop(1,rgba(C[2],0));
    ctx.fillStyle=g; ctx.strokeStyle=C[1]; ctx.lineWidth=2;
    if(!tier){ circ(ctx,0,0,ry); ctx.fill(); }
    else if(tier===1){ ell(ctx,0,0,rx+6,ry+6); ctx.fill(); }
    else {
      ctx.fill(path(burstD(0,0,rx,ry,tier===2?10:16,1.12,.8)));
      if(tier===3){ ctx.fillStyle=C[1]; for(const [x,y] of SPARKS){ ctx.fill(path(starD(x,y,4.5,1.8))); } }
    }
    ctx.restore();
  }
  const dir = a => [Math.sin(a*D2R), Math.cos(a*D2R)];

  // Tính vị trí các khớp trong khung SVG từ tư thế p
  function joints(p){
    const hip=[50,76], ls=Math.sin(p.lean*D2R), lc=Math.cos(p.lean*D2R);
    const neck=[hip[0]+ls*40, hip[1]-lc*40], sh=[hip[0]+ls*29, hip[1]-lc*29];
    const limb=(o,a1,a2,l1,l2)=>{ const d1=dir(a1), m=[o[0]+d1[0]*l1,o[1]+d1[1]*l1], d2=dir(a1+a2); return [m,[m[0]+d2[0]*l2,m[1]+d2[1]*l2]]; };
    const [le,lh]=limb(sh,p.la1-p.lean,p.la2,14,14), [re,rh]=limb(sh,p.ra1-p.lean,p.ra2,14,14);
    const [lk,lf]=limb(hip,p.ll1,p.ll2,16,16), [rk,rf]=limb(hip,p.rl1,p.rl2,16,16);
    return {hip,neck,sh,le,lh,re,rh,lk,lf,rk,rf, lfa:p.la1+p.la2-p.lean, rfa:p.ra1+p.ra2-p.lean};
  }

  // Vẽ một nhân vật trong khung SVG (đã được biến đổi sẵn). st: {t, flash, blink, power, hurt, wind}
  function drawFigure(ctx,look,p,J,st){
    const fl=st.flash>0, c=fl?'#fff':(look.c||'#343a40'), a=fl?'#fff':(look.a||'#fa5252'), h=fl?'#fff':(look.h||c);
    const A=new Set(look.acc||[]), t=st.t, wv=Math.sin(t*7)*3+(st.wind||0);
    ctx.lineCap='round'; ctx.lineJoin='round';
    const inTorso=fn=>{ ctx.save(); ctx.translate(J.hip[0],J.hip[1]); ctx.rotate(p.lean*D2R); ctx.translate(-50,-76); fn(); ctx.restore(); };
    const inHead=fn=>{ ctx.save(); ctx.translate(J.neck[0],J.neck[1]); ctx.rotate((p.lean+p.tilt)*D2R); ctx.translate(-50,-36); fn(); ctx.restore(); };
    const inHand=(hand,fa,ref,ox,oy,fn)=>{ ctx.save(); ctx.translate(hand[0],hand[1]); ctx.rotate(-(fa-ref)*D2R); ctx.translate(-ox,-oy); fn(); ctx.restore(); };

    if(st.power) auraBlob(ctx,'gold',t,50,58,48,66);
    inTorso(()=>{
      if(A.has('aura')) auraBlob(ctx,look.aura||'gold',t,50,58,44,62,look.auraT||0);
      if(A.has('wings')){
        const f=1+Math.sin(t*8)*.1;
        ctx.save(); ctx.translate(50,48); ctx.scale(1,f); ctx.translate(-50,-48);
        for(const d of ['M47 45 Q22 18 8 36 Q20 42 14 56 Q30 50 47 52Z','M53 45 Q78 18 92 36 Q80 42 86 56 Q70 50 53 52Z']){ fill(ctx,d,fl?'#fff':'#f8f9fa'); stroke(ctx,d,a,2); }
        ctx.restore();
      }
      if(A.has('tail')){
        ctx.save(); ctx.translate(50,74); ctx.rotate(Math.sin(t*4)*.15); ctx.translate(-50,-74);
        stroke(ctx,'M50 74 Q30 92 16 80',c,5); fill(ctx,'M10 72 L20 76 L13 84Z',a); ctx.restore();
      }
      if(A.has('cape')){
        ctx.globalAlpha*=.92; ctx.fillStyle=a; ctx.beginPath();
        ctx.moveTo(45,42); ctx.quadraticCurveTo(26-wv,80,30-wv*1.6,100); ctx.lineTo(62-wv,98); ctx.quadraticCurveTo(66,76,56,42); ctx.closePath(); ctx.fill();
        ctx.globalAlpha/=.92;
      }
      for(const k of BACK_ACC) if(A.has(k)) drawShapes(ctx,SHAPES[k](a));
    });
    inHead(()=>{
      if(A.has('spiky')){ fill(ctx,'M36 24 L26 6 L41 13 L44 -6 L52 10 L62 -4 L61 12 L76 6 L65 26Z',h); stroke(ctx,'M36 24 L26 6 L41 13 L44 -6 L52 10 L62 -4 L61 12 L76 6 L65 26Z','#e67700',1.5); }
      if(A.has('flame')){
        const k=1+Math.sin(t*14)*.08;
        ctx.save(); ctx.translate(50,22); ctx.scale(1,k); ctx.translate(-50,-22);
        fill(ctx,'M37 20 Q34 2 44 -6 Q44 6 50 4 Q52 -8 60 -10 Q58 4 64 6 Q68 14 63 22Z','#ff922b');
        fill(ctx,'M42 20 Q42 8 48 4 Q50 12 54 8 Q58 14 58 22Z','#ffd43b'); ctx.restore();
      }
    });
    // thân, tay, chân (nhân vật chính có viền tối bao quanh)
    const limbs=()=>{ ctx.beginPath(); ctx.moveTo(J.hip[0],J.hip[1]); ctx.lineTo(J.neck[0],J.neck[1]);
      for(const [o,m,e] of [[J.sh,J.le,J.lh],[J.sh,J.re,J.rh],[J.hip,J.lk,J.lf],[J.hip,J.rk,J.rf]]){ ctx.moveTo(o[0],o[1]); ctx.lineTo(m[0],m[1]); ctx.lineTo(e[0],e[1]); } };
    const dk=look.hero?shade(look.c||'#343a40',-.45):null;
    if(look.hero){ ctx.strokeStyle=dk; ctx.lineWidth=10.5; limbs(); ctx.stroke(); }
    ctx.strokeStyle=c; ctx.lineWidth=7; limbs(); ctx.stroke();
    if(look.hero){
      inTorso(()=>drawShapes(ctx,SHAPES.belt(a)));
      if(look.st && STYLES[look.st]) inTorso(()=>drawShapes(ctx,STYLES[look.st](a,c,dk)));
      ctx.fillStyle=dk; for(const f of [J.lf,J.rf]){ ell(ctx,f[0]+1.5,f[1]+.5,5.5,3); ctx.fill(); }
      for(const f of [J.lh,J.rh]){ ctx.fillStyle=c; circ(ctx,f[0],f[1],4); ctx.fill(); ctx.strokeStyle=dk; ctx.lineWidth=1.8; ctx.stroke(); }
    }
    inHead(()=>{
      if(A.has('square')){ ctx.fillStyle=c; rr(ctx,36,9,28,28,5); ctx.fill(); stroke(ctx,'M50 9 L50 0',c,3); ctx.fillStyle='#fa5252'; circ(ctx,50,-1,3); ctx.fill(); }
      else { ctx.fillStyle=c; circ(ctx,50,23,14); ctx.fill(); if(look.hero){ ctx.strokeStyle=dk; ctx.lineWidth=2.2; ctx.stroke(); drawShapes(ctx,SHAPES.heroShine()); } }
      if(look.hero && !COVER.some(k=>A.has(k))) drawShapes(ctx,SHAPES.heroHair(h,dk));
      if(A.has('mask')){ ctx.fillStyle=a; rr(ctx,36,18,28,9,3); ctx.fill(); }
      if(look.hero){ drawShapes(ctx,SHAPES.heroEyes(st.blink)); drawShapes(ctx,SHAPES.heroFace(st.hurt)); }
      else {
        const ec=look.evil?'#ff6b6b':'#fff', ey=st.blink?.5:(st.hurt?2:3.8);
        ctx.fillStyle=ec; ell(ctx,45,23,3.4,ey); ctx.fill(); ell(ctx,56,23,3.4,ey); ctx.fill();
        if(!look.evil && !st.blink){ ctx.fillStyle='#212529'; circ(ctx,46,23.5,1.8); ctx.fill(); circ(ctx,57,23.5,1.8); ctx.fill(); }
        if(look.evil){ stroke(ctx,'M40 16 L49 20 M60 16 L52 20','#fff',2); stroke(ctx,st.hurt?'M44 32 Q50 28 56 32':'M44 31 L56 31','#fff',2); }
        else { stroke(ctx,'M41 17 L48 18.5 M53 18.5 L60 17','#fff',1.8); stroke(ctx,st.hurt?'M45 31 Q50.5 27 56 31':'M45 29 Q50.5 33 56 29','#fff',1.8); }
      }
      if(A.has('ears')) drawShapes(ctx,SHAPES.ears(c));
      if(A.has('cap')) drawShapes(ctx,SHAPES.cap(a));
      if(A.has('band')){
        ctx.fillStyle=a; ctx.beginPath(); ctx.moveTo(38,15); ctx.lineTo(22-wv,9+wv*.5); ctx.lineTo(26-wv*.5,16); ctx.lineTo(20-wv,23-wv*.3); ctx.lineTo(38,19); ctx.closePath(); ctx.fill();
        rr(ctx,36,12,28,6,2); ctx.fill(); ctx.fillStyle='#ced4da'; rr(ctx,45,12.5,10,5,1); ctx.fill(); ctx.strokeStyle='#868e96'; ctx.lineWidth=.8; ctx.stroke();
      }
      if(A.has('helmet')){ fill(ctx,'M35 20 A15 15 0 0 1 65 20 Z','#adb5bd'); stroke(ctx,'M35 20 A15 15 0 0 1 65 20 Z','#495057',1.5); ctx.fillStyle='#e03131'; ctx.fillRect(48,4,4,10); }
      if(A.has('hat')){ fill(ctx,'M33 14 L67 14 L56 -14Z',a); ctx.fillStyle=a; ell(ctx,50,14,20,3.5); ctx.fill(); txt(ctx,'★',50,8,9,'#fff'); }
      if(A.has('crown')){ fill(ctx,'M37 11 L37 -1 L43 5 L50 -6 L57 5 L63 -1 L63 11Z','#fcc419'); stroke(ctx,'M37 11 L37 -1 L43 5 L50 -6 L57 5 L63 -1 L63 11Z','#e67700',1.5); ctx.fillStyle='#e03131'; circ(ctx,50,5,2); ctx.fill(); }
      if(A.has('horns')) for(const d of ['M39 13 L31 -4 L45 9Z','M61 13 L69 -4 L55 9Z']){ fill(ctx,d,'#f1f3f5'); stroke(ctx,d,'#868e96',1); }
      if(A.has('pirate')){ fill(ctx,'M31 14 Q50 -6 69 14 Q50 7 31 14Z','#212529'); txt(ctx,'☠',50,10,8,'#fff'); }
      if(A.has('beard')) fill(ctx,'M41 29 Q50 50 59 29 Q50 34 41 29Z','#f1f3f5');
      for(const k of HEAD_ACC) if(A.has(k)) drawShapes(ctx,SHAPES[k](a));
    });
    // vũ khí theo bàn tay (toạ độ SVG gốc: tay trước ở (69,66) góc 45°, tay sau ở (31,66) góc -45°)
    inHand(J.rh,J.rfa,45,69,66,()=>{
      if(A.has('sword')){ stroke(ctx,'M69 66 L79 36','#dee2e6',4); stroke(ctx,'M64 61 L76 65','#f08c00',3.5); if(st.swing){ ctx.globalAlpha*=.35; stroke(ctx,'M79 36 Q96 52 84 74','#fff',5); ctx.globalAlpha/=.35; } }
      if(A.has('staff')){
        stroke(ctx,'M67 82 L73 38','#8d6e63',4);
        const g=ctx.createRadialGradient(73,35,0,73,35,6.5); g.addColorStop(0,'#fff'); g.addColorStop(.6,'#74c0fc'); g.addColorStop(1,'#1c7ed6');
        ctx.fillStyle=g; circ(ctx,73,35,6.5); ctx.fill();
      }
      for(const k of WEAPON_ACC) if(A.has(k)){ ctx.save(); ctx.translate(69,66); ctx.rotate(.3); ctx.translate(-69,-66); drawShapes(ctx,SHAPES[k](69,66)); ctx.restore(); }
      if(st.swing && (A.has('lsword')||A.has('hammer')||A.has('spear'))){ ctx.globalAlpha*=.35; stroke(ctx,'M79 30 Q98 52 84 76','#fff',6); ctx.globalAlpha/=.35; }
    });
    inHand(J.lh,J.lfa,-45,31,66,()=>{
      if(A.has('shield')){ ctx.fillStyle='#868e96'; circ(ctx,31,66,11); ctx.fill(); ctx.strokeStyle='#495057'; ctx.lineWidth=2.5; ctx.stroke(); ctx.fillStyle='#fcc419'; circ(ctx,31,66,4); ctx.fill(); }
      for(const k of SHIELD_ACC) if(A.has(k)) drawShapes(ctx,SHAPES[k](31,66));
    });
    // cung cầm ở tay trước (cùng tay với vũ khí), khiên ở tay sau
    inHand(J.rh,J.rfa,45,69,66,()=>{
      if(A.has('bow')){ stroke(ctx,'M67 48 Q85 66 67 84','#8d6e63',3.5); stroke(ctx,'M67 48 L67 84','#adb5bd',1); }
    });
    inTorso(()=>{
      if(A.has('bolt')){ ctx.save(); ctx.globalAlpha*=.75+Math.sin(t*12)*.25; fill(ctx,'M80 30 L72 48 L79 48 L73 64 L88 42 L81 42 L86 30Z','#ffd43b'); stroke(ctx,'M80 30 L72 48 L79 48 L73 64 L88 42 L81 42 L86 30Z','#f08c00',1); ctx.restore(); }
      if(A.has('scarf')){
        fill(ctx,'M38 36 Q50 43 62 36 L62 41 Q50 47 38 41Z',a);
        ctx.fillStyle=a; ctx.beginPath(); ctx.moveTo(41,40); ctx.lineTo(26-wv,56-wv*.4); ctx.lineTo(33-wv,58); ctx.lineTo(45,42); ctx.closePath(); ctx.fill();
      }
    });
    inHead(()=>{
      if(A.has('spacehelm')){ ctx.fillStyle='rgba(165,216,255,.35)'; circ(ctx,50,23,19); ctx.fill(); ctx.strokeStyle='#adb5bd'; ctx.lineWidth=2.5; ctx.stroke(); stroke(ctx,'M38 14 Q42 8 48 7','#fff',2); }
      if(A.has('halo')){ ctx.strokeStyle='#fcc419'; ctx.lineWidth=3; ell(ctx,50,3+Math.sin(t*3)*1.5,12,3.5); ctx.stroke(); }
    });
  }

  // ---------- Nhân vật ----------
  function makeActor(look,facing,big){
    return {look,facing,big,state:'idle',once:null,t:Math.random()*5,pose:Object.assign({},IDLE),alpha:1,flash:0,power:false,
      blinkAt:1+Math.random()*3,walk:null,x:0,home:0,s:1,petJump:0,nudge:0,glow:0};
  }
  function play(ac,name){ ac.once={name,t:0}; }
  function targetPose(ac){
    if(ac.once){ const O=ONCE[ac.once.name]; return keyed(O.keys,clamp01(ac.once.t/O.dur)); }
    return LOOP[ac.walk?'run':ac.state](ac.t);
  }
  function stepActor(ac,dt){
    ac.t+=dt; ac.flash=Math.max(0,ac.flash-dt); ac.petJump=Math.max(0,ac.petJump-dt);
    if(ac.once){ ac.once.t+=dt; const O=ONCE[ac.once.name]; if(ac.once.t>=O.dur && !O.hold) ac.once=null; }
    if(ac.walk){ ac.walk.t+=dt; if(ac.walk.t>=ac.walk.dur) ac.walk=null; }
    const tp=targetPose(ac), k=1-Math.exp(-dt*(ac.once?32:14));
    for(const key of KEYS) ac.pose[key]+= (tp[key]-ac.pose[key])*k;
    if(ac.once && ac.once.name==='dead') ac.alpha=Math.max(0,1-Math.max(0,ac.once.t-.7)/.6);
  }
  function actorX(ac){ return (ac.walk ? lerp(ac.walk.from,ac.home,ease(clamp01(ac.walk.t/ac.walk.dur))) : ac.home) + (ac.nudge||0) + (ac.lx||0); }
  // Điểm ngực của nhân vật trên canvas (dùng để bắn chưởng, hiện sát thương)
  function chest(ac,ground){ return [actorX(ac)+ac.facing*ac.s*ac.pose.dx, ground+ac.s*(ac.pose.dy-56)]; }
  function hand(ac,ground){ const J=joints(ac.pose), c=chest(ac,ground); return [c[0]+ac.facing*ac.s*(J.rh[0]-50), ground+ac.s*(ac.pose.dy+J.rh[1]-106)]; }

  function drawActor(ctx,ac,ground){
    if(ac.alpha<=0) return;
    const p=ac.pose, J=joints(p), s=ac.s, x=actorX(ac);
    const feet=Math.max(J.lf[1],J.rf[1]), lift=Math.max(0,-p.dy);
    // bóng dưới chân
    ctx.save(); ctx.globalAlpha=.18*ac.alpha*Math.max(.3,1-lift/60); ctx.fillStyle='#000';
    ell(ctx,x+ac.facing*s*p.dx,ground+2,s*(26-lift*.15),s*5); ctx.fill(); ctx.restore();
    ctx.save(); ctx.globalAlpha=ac.alpha;
    ctx.translate(x+ac.facing*s*p.dx, ground+s*(p.dy+106-feet));
    ctx.rotate(ac.facing*p.rot*D2R); ctx.scale(ac.facing*s,s); ctx.translate(-50,-106);
    const blink=((ac.t+ac.blinkAt)%3.4)<.12;
    const on=ac.once&&ac.once.name;
    drawFigure(ctx,ac.look,p,J,{t:ac.t,flash:ac.flash>0&&((ac.flash*30|0)%2===0),blink,power:ac.power,hurt:on==='hurt'||on==='dead',    swing:(on==='attack'&&ac.once.t>.1&&ac.once.t<.3)||(on==='slash'&&ac.once.t>.15&&ac.once.t<.5),wind:ac.walk?6:0});
    ctx.restore();
    if(ac.look.pet){
      const hop=Math.abs(Math.sin(ac.t*4))*4*s+Math.sin(Math.min(1,ac.petJump/.6)*Math.PI)*28*s, sz=Math.round(26*s);
      ctx.save(); ctx.globalAlpha=ac.alpha; ctx.fillStyle='#000'; ctx.font=`${sz}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`; ctx.textAlign='center'; ctx.textBaseline='bottom';
      ctx.fillText(ac.look.pet, x-ac.facing*s*44, ground+2-hop); ctx.restore();
    }
  }

  // ---------- Đấu trường ----------
  function arena(canvas,opt){
    const ctx=canvas.getContext && canvas.getContext('2d');
    const noop=()=>{};
    if(!ctx) return {heroAttack:(o,f)=>f&&f(),enemyAttack:(f)=>f&&f(),petCheer:noop,setPower:noop,heroWin:noop,stop:noop};
    const hero=makeActor(opt.hero,1,false), enemy=makeActor(opt.enemy,-1,!!opt.boss);
    const parts=[], projs=[], texts=[], rings=[], bolts=[], slashes=[], timers=[], clones=[], tornados=[], charges=[], pillars=[], lunges=[];
    let W=0,H=0,dpr=1,ground=0,running=true,last=0,shake=0,hitStop=0,slowT=0,first=true,flashA=0,flashCol='#fff';
    const flashAt=(col,a)=>{ flashCol=col; flashA=a; };
    function layout(){
      const w=canvas.clientWidth, h=canvas.clientHeight; if(!w||!h) return false;
      if(w!==W||h!==H){
        W=w; H=h; dpr=Math.min(2,window.devicePixelRatio||1);
        canvas.width=Math.round(W*dpr); canvas.height=Math.round(H*dpr);
        ground=H-22;
        const base=Math.min(H*.56,W*.34)/130;
        hero.s=base; enemy.s=base*(enemy.big?1.18:1);
        hero.home=W*.27; enemy.home=W*.73;
        if(first){ first=false; hero.walk={from:-60,t:0,dur:.6}; enemy.walk={from:W+80,t:0,dur:.6}; }
      }
      return true;
    }
    const after=(sec,fn)=>timers.push({t:sec,fn});
    function burst(x,y,n,cols,speed){
      n=RM?Math.ceil(n/2):n;
      for(let i=0;i<n;i++){ const a=Math.random()*Math.PI*2, v=speed*(.4+Math.random()*.8);
        parts.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-speed*.3,life:.5+Math.random()*.4,max:.9,size:2+Math.random()*4,col:cols[i%cols.length]}); }
    }
    function addShake(n){ if(!RM) shake=Math.max(shake,n); }
    function fire(from,to,kind,dur,onArrive){
      const [x0,y0]=hand(from,ground), [x1,y1]=chest(to,ground);
      projs.push({x0,y0,x1,y1,t:0,dur,kind,trail:[],onArrive});
    }
    const COL={blue:['#ffffff','#74c0fc','#1c7ed6'],gold:['#ffffff','#ffd43b','#f08c00'],dark:['#f3d9fa','#9c36b5','#5f3dc4'],fire:['#fff3bf','#ff922b','#e03131'],arrow:['#ffffff','#ced4da','#868e96'],meteor:['#ffe8cc','#ff922b','#495057'],dragon:['#fff3bf','#ff922b','#e03131'],ice:['#ffffff','#a5f3fc','#0c8599'],pink:['#ffffff','#faa2c1','#d6336c'],spear:['#ffffff','#66d9e8','#0c8599']};
    // Đẩy lùi đối thủ ra xa người đánh (nudge tự trả về dần trong update)
    function knock(t,big){ if(!RM) t.nudge=(t.nudge||0)-t.facing*t.s*(big?34:18); }
    // Nhân vật lao về phía đối thủ rồi lùi lại (dùng cho vũ khí cận chiến)
    // Vọt tới sát đối thủ (dừng trước tầm đánh), để lại bóng mờ và bụi, rồi lùi về
    function lunge(dur){
      if(RM) return;
      const dist=(enemy.home-hero.home)-enemy.s*70;
      burst(hero.home,ground-4,10,['#dee2e6','#adb5bd','#ffffff'],120);
      lunges.push({t:0,dur,dist,last:-1});
    }
    // Sét đánh xuống người đối thủ
    function strike(){
      const [x,y]=chest(enemy,ground), pts=[[x+(Math.random()-.5)*40,-10]];
      for(let k=1;k<=6;k++) pts.push([x+(Math.random()-.5)*36,lerp(-10,y,k/6)]);
      bolts.push({pts,life:.3});
    }
    function impact(target,kind,big,label){
      const [x,y]=chest(target,ground), C=COL[kind];
      burst(x,y,big?30:16,[C[0],C[1],C[2],'#fff'],big?260:170);
      rings.push({x,y,r:6,max:big?70:44,life:.35,col:C[1]});
      if(label) texts.push({x,y:y-target.s*30,txt:label,life:.9,col:'#e03131',size:big?40:32});
      target.flash=.18; hitStop=big?.09:.05; addShake(big?10:5);
    }
    function update(dt){
      for(let i=timers.length-1;i>=0;i--){ timers[i].t-=dt; if(timers[i].t<=0){ const f=timers[i].fn; timers.splice(i,1); f(); } }
      stepActor(hero,dt); stepActor(enemy,dt);
      hero.nudge*=Math.exp(-dt*9); enemy.nudge*=Math.exp(-dt*9); hero.glow=Math.max(0,hero.glow-dt); flashA=Math.max(0,flashA-dt*2.5);
      for(let i=lunges.length-1;i>=0;i--){ const l=lunges[i]; l.t+=dt; const p=Math.min(1,l.t/l.dur);
        // Vọt nhanh 35% đầu, giữ ở sát đối thủ, rồi lùi về
        const f=p<.35?1-Math.pow(1-p/.35,3):p<.6?1:1-Math.pow((p-.6)/.4,2);
        hero.lx=l.dist*f;
        if(p<.6 && l.t-l.last>.07){ l.last=l.t; clones.push({ac:Object.assign({},hero,{home:actorX(hero),lx:0,nudge:0,walk:null,once:null,pose:Object.assign({},hero.pose)}),life:.3}); }
        if(l.t>=l.dur){ lunges.splice(i,1); hero.lx=0; } }
      for(let i=slashes.length-1;i>=0;i--){ slashes[i].life-=dt; if(slashes[i].life<=0) slashes.splice(i,1); }
      for(let i=clones.length-1;i>=0;i--){ const c=clones[i]; c.life-=dt; stepActor(c.ac,dt); c.ac.alpha=Math.max(0,Math.min(.5,c.life*.8,(1.6-c.life)*4)); if(c.life<=0) clones.splice(i,1); }
      for(let i=tornados.length-1;i>=0;i--){ const t=tornados[i]; t.life-=dt; t.spin+=dt*14; if(t.life<=0) tornados.splice(i,1); }
      for(let i=projs.length-1;i>=0;i--){ const p=projs[i]; p.t+=dt;
        const u=Math.min(1,p.t/p.dur), e=u*u;
        p.x=lerp(p.x0,p.x1,e); p.y=lerp(p.y0,p.y1,e)-Math.sin(u*Math.PI)*12;
        p.trail.unshift([p.x,p.y]); if(p.trail.length>9) p.trail.pop();
        if(p.kind==='dragon') burst(p.x,p.y,2,COL.fire,90);
        if(u>=1){ projs.splice(i,1); p.onArrive&&p.onArrive(); } }
      for(let i=parts.length-1;i>=0;i--){ const q=parts[i]; q.life-=dt; q.vy+=520*dt; q.x+=q.vx*dt; q.y+=q.vy*dt; if(q.life<=0) parts.splice(i,1); }
      for(let i=rings.length-1;i>=0;i--){ const r=rings[i]; r.life-=dt; r.r=lerp(r.max,6,r.life/.35); if(r.life<=0) rings.splice(i,1); }
      for(let i=texts.length-1;i>=0;i--){ const x=texts[i]; x.life-=dt; x.y-=60*dt; if(x.life<=0) texts.splice(i,1); }
      for(let i=bolts.length-1;i>=0;i--){ bolts[i].life-=dt; if(bolts[i].life<=0) bolts.splice(i,1); }
      for(let i=charges.length-1;i>=0;i--){ charges[i].life-=dt; if(charges[i].life<=0) charges.splice(i,1); }
      for(let i=pillars.length-1;i>=0;i--){ pillars[i].life-=dt; if(pillars[i].life<=0) pillars.splice(i,1); }
    }
    function draw(){
      ctx.setTransform(dpr,0,0,dpr,0,0); ctx.clearRect(0,0,W,H);
      if(shake>.2) ctx.translate((Math.random()-.5)*shake,(Math.random()-.5)*shake);
      ctx.fillStyle='rgba(0,0,0,.05)'; ctx.fillRect(-20,ground,W+40,H-ground+20);
      drawActor(ctx,enemy,ground); for(const c of clones) drawActor(ctx,c.ac,ground); drawActor(ctx,hero,ground);
      // Lốc xoáy: các vòng cung xoay quanh đối thủ, rộng ở đỉnh và đáy, hẹp ở giữa
      for(const t of tornados){ const [x,y]=chest(enemy,ground), R=enemy.s*60;
        ctx.save(); ctx.globalAlpha=Math.min(1,t.life/.3); ctx.strokeStyle='#e6fcf5'; ctx.lineCap='round'; ctx.lineWidth=6; ctx.shadowColor='#0c8599'; ctx.shadowBlur=14;
        for(let k=0;k<5;k++){ const yy=y+(k-2)*enemy.s*22, rw=R*(.45+.5*Math.abs(k-2)/2), a=t.spin+k*1.3;
          ctx.beginPath(); ctx.ellipse(x,yy,rw,enemy.s*9,0,a,a+Math.PI*1.2); ctx.stroke(); }
        ctx.restore(); }
      for(const b of bolts){ ctx.save(); ctx.globalAlpha=Math.min(1,b.life/.15); ctx.strokeStyle='#fff9db'; ctx.shadowColor='#fcc419'; ctx.shadowBlur=18; ctx.lineWidth=5; ctx.lineJoin='round';
        ctx.beginPath(); b.pts.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y)); ctx.stroke(); ctx.lineWidth=2; ctx.strokeStyle='#fff'; ctx.stroke(); ctx.restore(); }
      for(const p of projs){
        const C=COL[p.kind], r={gold:16,fire:15,meteor:18,dragon:16}[p.kind]||11;
        p.trail.forEach(([x,y],i)=>{ ctx.globalAlpha=(1-i/p.trail.length)*.35; ctx.fillStyle=C[1]; circ(ctx,x,y,r*(1-i/p.trail.length*.6)); ctx.fill(); });
        ctx.globalAlpha=1;
        if(p.kind==='arrow'||p.kind==='spear'){
          // Mũi tên (hoặc đinh ba) xoay theo hướng bay (từ vị trí đầu đến vị trí sau)
          const sp=p.kind==='spear'?['#0c8599','#66d9e8']:['#495057','#868e96'];
          ctx.save(); ctx.translate(p.x,p.y); ctx.rotate(Math.atan2(p.y1-p.y0,p.x1-p.x0));
          ctx.lineCap='round'; ctx.strokeStyle=sp[0]; ctx.lineWidth=3; ctx.beginPath(); ctx.moveTo(-26,0); ctx.lineTo(6,0); ctx.stroke();
          ctx.strokeStyle='#fff'; ctx.lineWidth=2; ctx.beginPath(); ctx.moveTo(-26,0); ctx.lineTo(-34,-6); ctx.moveTo(-26,0); ctx.lineTo(-34,6); ctx.stroke();
          ctx.fillStyle=sp[1]; ctx.beginPath(); ctx.moveTo(12,0); ctx.lineTo(4,-5); ctx.lineTo(4,5); ctx.closePath(); ctx.fill(); ctx.restore();
          continue;
        }
        const g=ctx.createRadialGradient(p.x,p.y,0,p.x,p.y,r*2.2); g.addColorStop(0,C[0]); g.addColorStop(.35,C[1]); g.addColorStop(1,rgba(C[2],0));
        ctx.fillStyle=g; circ(ctx,p.x,p.y,r*2.2); ctx.fill();
        // Thiên thạch có lõi đen tối bên trong quầng lửa
        if(p.kind==='meteor'){ ctx.fillStyle='#343a40'; circ(ctx,p.x,p.y,r*.8); ctx.fill(); }
        if(p.kind==='dragon'){ ctx.save(); ctx.translate(p.x,p.y); ctx.scale(p.x1>=p.x0?-1:1,1); ctx.font=`${Math.round(H*.16)}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`; ctx.textAlign='center'; ctx.textBaseline='middle'; ctx.fillText('🐉',0,0); ctx.restore(); }
      }
      // Vòng sáng xanh bao quanh nhân vật khi khiên đỡ đòn
      if(hero.glow>0){ const [x,y]=chest(hero,ground), R=hero.s*90, g=ctx.createRadialGradient(x,y,R*.25,x,y,R);
        g.addColorStop(0,'rgba(116,192,252,0)'); g.addColorStop(.7,'rgba(116,192,252,.5)'); g.addColorStop(1,'rgba(116,192,252,0)');
        ctx.globalAlpha=Math.min(1,hero.glow/.5); ctx.fillStyle=g; circ(ctx,x,y,R); ctx.fill(); ctx.globalAlpha=1; }
      // Tuyệt chiêu tụ lực: quầng vàng-trắng lan dần quanh nhân vật
      for(const c of charges){ const [x,y]=chest(hero,ground), k=1-c.life/c.max, R=hero.s*(30+80*k);
        const g=ctx.createRadialGradient(x,y,0,x,y,R);
        g.addColorStop(0,'rgba(255,255,255,.95)'); g.addColorStop(.35,'rgba(255,212,59,.75)'); g.addColorStop(1,'rgba(255,146,43,0)');
        ctx.globalAlpha=Math.min(1,k*2.5); ctx.fillStyle=g; circ(ctx,x,y,R); ctx.fill(); ctx.globalAlpha=1; }
      // Cột ánh sáng đáp xuống đối thủ: thu hẹp dần khi tan
      for(const p of pillars){ const k=p.life/p.max, w=enemy.s*(34+26*k), [x]=chest(enemy,ground);
        const g=ctx.createLinearGradient(x-w,0,x+w,0);
        g.addColorStop(0,'rgba(255,212,59,0)'); g.addColorStop(.5,'rgba(255,255,255,.95)'); g.addColorStop(1,'rgba(255,212,59,0)');
        ctx.globalAlpha=Math.min(1,k*2); ctx.fillStyle=g; ctx.fillRect(x-w,-20,2*w,ground+20); ctx.globalAlpha=1; }
      // Vệt chém của kiếm: cung trắng sáng dày, kèm nền xanh
      for(const s of slashes){ ctx.save(); ctx.globalAlpha=Math.max(0,s.life/.3); ctx.strokeStyle=s.col; ctx.lineCap='round'; ctx.lineWidth=s.w;
        ctx.shadowColor=s.glow; ctx.shadowBlur=22;
        if(s.line){ ctx.beginPath(); ctx.moveTo(s.x0,s.y0); ctx.lineTo(s.x1,s.y1); ctx.stroke(); }
        else { ctx.beginPath(); ctx.arc(s.x,s.y,s.r,s.c-s.span,s.c+s.span); ctx.stroke();
          ctx.lineWidth=3; ctx.beginPath(); ctx.arc(s.x,s.y,s.r*.82,s.c-s.span*.82,s.c+s.span*.82); ctx.stroke(); }
        ctx.restore(); }
      // Nháy màn hình khi dùng kỹ năng mạnh
      if(flashA>0){ ctx.globalAlpha=flashA*.45; ctx.fillStyle=flashCol; ctx.fillRect(-20,-20,W+40,H+40); ctx.globalAlpha=1; }
      for(const r of rings){ ctx.globalAlpha=Math.max(0,r.life/.35); ctx.strokeStyle=r.col; ctx.lineWidth=5; circ(ctx,r.x,r.y,r.r); ctx.stroke(); }
      for(const q of parts){ ctx.globalAlpha=Math.max(0,q.life/q.max); ctx.fillStyle=q.col; circ(ctx,q.x,q.y,q.size); ctx.fill(); }
      ctx.globalAlpha=1;
      for(const x of texts){ ctx.globalAlpha=Math.min(1,x.life/.4); ctx.font=`900 ${x.size}px "Segoe UI",Arial,sans-serif`; ctx.textAlign='center'; ctx.textBaseline='middle';
        ctx.lineWidth=5; ctx.strokeStyle='#fff'; ctx.strokeText(x.txt,x.x,x.y); ctx.fillStyle=x.col; ctx.fillText(x.txt,x.x,x.y); }
      ctx.globalAlpha=1;
    }
    function frame(now){
      if(!running || !canvas.isConnected){ running=false; return; }
      let dt=last?Math.min(.05,(now-last)/1000):0; last=now;
      if(canvas.offsetParent!==null && layout()){
        shake*=Math.pow(.002,dt);
        if(hitStop>0){ hitStop-=dt; dt*=.08; }
        if(slowT>0){ slowT-=dt; dt*=.35; }
        update(dt); draw();
      }
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
    return {
      // Bé trả lời đúng. o = {tier 0–9, dmg, lethal, weapon 'bow'|'melee'}. Mỗi kỹ năng một dáng, hiệu ứng và chữ hiện riêng.
      heroAttack(o,onHit){
        const F=WFX[o.weapon]||WFX.melee, tier=o.tier, lethal=o.lethal, big=tier>=3||lethal||!!F.heavy;
        const T=FAM[F.fam||'fist'], names=NAMES;
        const fx=tier<4?T[tier][2]:'';
        const cols=['#2b8a3e','#1971c2','#1c7ed6','#e8590c','#f08c00','#0c8599','#7048e8','#495057','#e03131','#d6336c'];
        const flashCols=['','','#a5d8ff','#ff922b','#ffd43b','#63e6be','#b197fc','#ff922b','#e03131',''];
        const poses=['attack','kick','slash','skill','zap','kick','attack','skill','zap','skill'];
        // Đòn đấm, chém, ném và lốc xoáy dùng màu va chạm của vũ khí; các chiêu phép giữ màu riêng
        const hitKind=tier<=2||tier===5||tier===6?F.hit:['blue','blue','blue','fire','gold','blue','blue','fire','fire','gold'][tier];
        const hit=()=>{ onHit&&onHit();
          impact(enemy,hitKind,big,(tier>=3?'💥 ':'')+'-'+o.dmg);
          // Vũ khí nặng (rìu, búa, chùy) tạo sóng chấn động màu riêng khi trúng
          if(F.heavy){ const [x,y]=chest(enemy,ground); rings.push({x,y,r:10,max:enemy.s*120,life:.35,col:F.glow}); }
          knock(enemy,tier>=2||lethal);
          if(lethal){ play(enemy,'dead'); after(.5,()=>{ const [x,y]=chest(enemy,ground); burst(x,y,40,['#ffd43b','#fff','#ff922b','#e03131'],300); }); after(.4,()=>{ hero.state='win'; }); }
          else play(enemy,'hurt'); };
        // Bắn n phát đạn cách nhau gap giây; phát cuối gọi last để tính sát thương
        const volley=(n,first,gap,last)=>{ for(let k=0;k<n;k++) after(first+gap*k,()=>fire(hero,enemy,F.shot,.3,k===n-1?last:()=>impact(enemy,hitKind,false))); };
        texts.push({x:W/2,y:H*.32,txt:tier<4?T[tier][0]:names[tier],life:1.1,col:cols[tier],size:tier===9?50:tier>=7?34:tier>=3?30:tier>=2?26:22});
        if(tier===9) flashAt('#ffd43b',.7); else if(tier>=2) flashAt(flashCols[tier],tier>=3?.45:.3);
        play(hero,tier<4?T[tier][1]:poses[tier]);
        // Chiêu 0–3 theo nhóm vũ khí (fx); chiêu 4–9 dùng chung
        // Một nhát chém theo vệt của vũ khí; done được gọi sau nhát chém
        const slashAt=done=>{ const [x,y]=chest(enemy,ground), [hx,hy]=hand(hero,ground), st=SLASH[F.slash];
          slashes.push({x,y,r:enemy.s*90*st.rf,c:hero.facing>0?Math.PI:0,span:st.span,w:F.w||st.w||10,line:st.line,x0:hx,y0:hy,x1:x,y1:y,col:F.col,glow:F.glow,life:.3});
          burst(x,y,14,[F.col,F.glow],220); done&&done(); };
        if(fx==='punch3'){ lunge(.7); after(.16,()=>impact(enemy,hitKind,false)); after(.28,()=>impact(enemy,hitKind,false)); after(.42,hit); }
        else if(fx==='thrust3'){ lunge(.7); after(.16,()=>slashAt()); after(.28,()=>slashAt()); after(.42,()=>slashAt(hit)); }
        else if(fx==='slash3'){ lunge(.7); after(.16,()=>slashAt()); after(.28,()=>slashAt()); after(.42,()=>slashAt(hit)); }
        else if(fx==='volley3') volley(3,.16,.12,hit);
        else if(fx==='kick'){
          if(F.shot) after(.2,()=>fire(hero,enemy,F.shot,.3,hit));
          else after(.3,()=>{ const [x,y]=chest(enemy,ground); rings.push({x,y,r:10,max:enemy.s*90,life:.35,col:F.glow}); hit(); });
        }
        else if(fx==='slash'){
          if(F.ranged) volley(1,.22,0,hit);
          else { lunge(.5); after(.22,()=>slashAt(hit)); }
        }
        else if(fx==='proj') after(.2,()=>fire(hero,enemy,F.proj,.3,hit));
        else if(tier===4){ after(.2,strike); after(.3,hit); }
        else if(tier===5){ after(.25,()=>tornados.push({life:.9,max:.9,spin:0})); after(.6,hit); }
        else if(tier===6){
          // Ba bản sao đứng trước nhân vật, lần lượt xông vào đánh
          after(.2,()=>[-.05,.06,.14].forEach((dx,i)=>{
            const ac=makeActor(opt.hero,1,false); ac.s=hero.s; ac.home=hero.home+dx*W; ac.pose=Object.assign({},hero.pose);
            clones.push({ac,life:1.6});
            after(.14*i,()=>{ play(ac,'attack'); after(.12,()=>impact(enemy,hitKind,false)); });
          }));
          after(.7,hit);
        }
        else if(tier===7) after(.15,()=>{ const [x1,y1]=chest(enemy,ground); projs.push({x0:W*.85,y0:-40,x1,y1,t:0,dur:.55,kind:'meteor',trail:[],onArrive:hit}); });
        else if(tier===8) after(.2,()=>fire(hero,enemy,'dragon',.9,hit));
        else { slowT=.9; addShake(14); charges.push({life:.5,max:.5});
          // Tụ lực: các đốm sáng bắn ra quanh nhân vật trước khi cột sáng đáp xuống
          for(let k=0;k<4;k++) after(.08*k+.02,()=>{ const [x,y]=chest(hero,ground); burst(x,y,10,['#ffffff','#ffd43b','#ff922b'],150); });
          after(.3,()=>pillars.push({life:.8,max:.8}));
          after(.12,strike); after(.2,strike); after(.28,strike);
          after(.4,()=>{ const [x,y]=chest(enemy,ground); rings.push({x,y,r:10,max:enemy.s*150,life:.35,col:'#ffd43b'}); });
          after(.55,()=>{ hit(); addShake(18); const [x,y]=chest(enemy,ground);
            rings.push({x,y,r:10,max:W*.6,life:.35,col:'#ffffff'}); rings.push({x,y,r:10,max:W*.9,life:.35,col:'#ff922b'});
            burst(x,y,40,['#ffffff','#ffd43b','#ff922b','#e03131'],340); });
          after(.7,()=>texts.push({x:W/2,y:H*.44,txt:'⚡ BÁ KHÍ ⚡',life:1.2,col:'#e03131',size:38})); }
      },
      // Bé trả lời sai hoặc hết giờ: quái phản đòn nhẹ, không phạt nặng. blocked: khiên đỡ đòn, không mất tim
      enemyAttack(onHit,blocked){
        play(enemy,'attack');
        after(.2,()=>fire(enemy,hero,'dark',.24,()=>{ onHit&&onHit();
          if(blocked){ play(hero,'block'); impact(hero,'blue',false,'🛡️'); hero.glow=.5; }
          else { impact(hero,'dark',false,'💔'); knock(hero,false); play(hero,'hurt'); } }));
      },
      petCheer(){ hero.petJump=.6; const [x,y]=chest(hero,ground); texts.push({x:x-hero.s*44,y:y-hero.s*10,txt:'💡',life:.9,col:'#f08c00',size:30}); },
      setPower(on){ hero.power=!!on; },
      heroWin(){ hero.state='win'; },
      stop(){ running=false; },
    };
  }
  return {arena, joints, IDLE, SHAPES, COVER, HEAD_ACC, BACK_ACC, WEAPON_ACC, WFX, SHIELD_ACC, STYLES, shade, svgShapes, skillName, auraTier, auraSVG};
})();
