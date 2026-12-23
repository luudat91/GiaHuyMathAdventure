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
  const ONCE = {
    attack: {dur:.45, keys:[[0,IDLE],[.25,WIND],[.5,STRIKE],[.75,STRIKE],[1,IDLE]]},
    skill:  {dur:.95, keys:[[0,IDLE],[.2,CROUCH],[.45,JUMP],[.62,BLAST],[.85,BLAST],[1,IDLE]]},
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
    green:['#ebfbee','#40c057','#40c057'], pink:['#fff0f6','#f783ac','#f783ac']};
  const ellD = (cx,cy,rx,ry) => `M${cx-rx} ${cy} a${rx} ${ry} 0 1 0 ${2*rx} 0 a${rx} ${ry} 0 1 0 ${-2*rx} 0Z`;
  const starD = (cx,cy,R,r) => { let d=''; for(let i=0;i<10;i++){ const t=-Math.PI/2+i*Math.PI/5, k=i%2?r:R; d+=(i?'L':'M')+(cx+Math.cos(t)*k).toFixed(1)+' '+(cy+Math.sin(t)*k).toFixed(1); } return d+'Z'; };
  // Hình dùng chung cho SVG (stick) và canvas, toạ độ theo khung SVG 100x130. Mỗi phần: {d, f: màu tô, s: màu viền, w: độ dày, o: độ mờ}
  const COVER = ['hat','helmet','spacehelm','pirate','cap','spiky','flame'];
  const SHAPES = {
    cap: a => [{d:'M35 17 Q35 4 50 4 Q65 4 65 17Z',f:a},{d:'M60 15 Q72 13 76 17 Q66 19 58 17Z',f:shade(a,-.25)}],
    ears: c => [{d:'M37 14 L37 -3 L47 8Z',f:c},{d:'M63 14 L63 -3 L53 8Z',f:c},{d:'M39 10 L39 1 L45 8Z',f:'#ffc9c9'},{d:'M61 10 L61 1 L55 8Z',f:'#ffc9c9'}],
    hammer: (x,y) => [{d:`M${x-2} ${y+8} L${x+6} ${y-26}`,s:'#8d6e63',w:4},{d:`M${x-4} ${y-38} L${x+16} ${y-33} L${x+13} ${y-21} L${x-7} ${y-26}Z`,f:'#868e96',s:'#495057',w:2},{d:`M${x+5} ${y-35} L${x+2} ${y-29} L${x+6} ${y-29} L${x+3} ${y-23}`,s:'#ffd43b',w:1.8}],
    spear: (x,y) => [{d:`M${x-5} ${y+16} L${x+10} ${y-40}`,s:'#a5673f',w:3.5},{d:`M${x+7} ${y-37} L${x+14} ${y-56} L${x+15} ${y-35}Z`,f:'#dee2e6',s:'#868e96',w:1.2},{d:ellD(x+9.5,y-34,2.6,2.6),f:'#e03131'}],
    lsword: (x,y) => { const b=`M${x} ${y} L${x+12} ${y-38}`; return [{d:b,s:'#74c0fc',w:9,o:.35},{d:b,s:'#d0ebff',w:5},{d:b,s:'#fff',w:2},{d:`M${x-6} ${y-5} L${x+8} ${y-1}`,s:'#fcc419',w:3.5}]; },
    shield2: (x,y) => [{d:ellD(x,y,13,13),f:'#c92a2a',s:'#fcc419',w:3},{d:starD(x,y,6.5,2.8),f:'#fcc419'}],
    heroHair: (h,dk) => [{d:'M37 17 Q37 5 49 5 Q46 8 47 11 Q52 3 61 7 Q57 9 58 12 Q64 10 64 18 Q58 11 50 12 Q43 11 37 17Z',f:h,s:dk,w:1.2}],
    heroEyes: blink => blink ? [{d:'M41 23.5 L48 23.5 M53 23.5 L60 23.5',s:'#1c1c3c',w:2}] :
      [{d:ellD(44.5,23,4,4.7),f:'#fff'},{d:ellD(56.5,23,4,4.7),f:'#fff'},{d:ellD(45.6,23.6,2.4,3),f:'#1c1c3c'},{d:ellD(57.6,23.6,2.4,3),f:'#1c1c3c'},
       {d:ellD(46.4,22.2,1,1),f:'#fff'},{d:ellD(58.4,22.2,1,1),f:'#fff'}],
    heroFace: hurt => [{d:'M40 16.8 L48 17.8 M53 17.8 L61 16.8',s:'#fff',w:2},{d:hurt?'M46 31 Q51 27.5 56 31':'M46 30 Q51 33.5 56 30',s:'#fff',w:1.8},
      {d:ellD(40.5,28.8,2.6,1.5),f:'#ff8787',o:.6},{d:ellD(60.5,28.8,2.6,1.5),f:'#ff8787',o:.6}],
    heroShine: () => [{d:ellD(44,15.5,4.5,2.4),f:'#fff',o:.28}],
    belt: a => [{d:'M44 70 L56 70',s:a,w:4.5},{d:'M54 71 L59 79 M54 71 L56.5 80',s:a,w:2.2}],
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
  function auraBlob(ctx,kind,t,cx,cy,rx,ry){
    const C=AURA[kind]||AURA.gold, k=1+Math.sin(t*9)*.05;
    ctx.save(); ctx.translate(cx,cy); ctx.scale(rx/ry*k,k);
    const g=ctx.createRadialGradient(0,0,0,0,0,ry);
    g.addColorStop(0,rgba(C[0],.9)); g.addColorStop(.55,rgba(C[1],.55)); g.addColorStop(1,rgba(C[2],0));
    ctx.fillStyle=g; circ(ctx,0,0,ry); ctx.fill(); ctx.restore();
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
      if(A.has('aura')) auraBlob(ctx,look.aura||'gold',t,50,58,44,62);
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
    });
    // vũ khí theo bàn tay (toạ độ SVG gốc: tay trước ở (69,66) góc 45°, tay sau ở (31,66) góc -45°)
    inHand(J.rh,J.rfa,45,69,66,()=>{
      if(A.has('sword')){ stroke(ctx,'M69 66 L79 36','#dee2e6',4); stroke(ctx,'M64 61 L76 65','#f08c00',3.5); if(st.swing){ ctx.globalAlpha*=.35; stroke(ctx,'M79 36 Q96 52 84 74','#fff',5); ctx.globalAlpha/=.35; } }
      if(A.has('staff')){
        stroke(ctx,'M67 82 L73 38','#8d6e63',4);
        const g=ctx.createRadialGradient(73,35,0,73,35,6.5); g.addColorStop(0,'#fff'); g.addColorStop(.6,'#74c0fc'); g.addColorStop(1,'#1c7ed6');
        ctx.fillStyle=g; circ(ctx,73,35,6.5); ctx.fill();
      }
      for(const k of ['hammer','spear','lsword']) if(A.has(k)){ ctx.save(); ctx.translate(69,66); ctx.rotate(.3); ctx.translate(-69,-66); drawShapes(ctx,SHAPES[k](69,66)); ctx.restore(); }
      if(st.swing && (A.has('lsword')||A.has('hammer')||A.has('spear'))){ ctx.globalAlpha*=.35; stroke(ctx,'M79 30 Q98 52 84 76','#fff',6); ctx.globalAlpha/=.35; }
    });
    inHand(J.lh,J.lfa,-45,31,66,()=>{
      if(A.has('shield')){ ctx.fillStyle='#868e96'; circ(ctx,31,66,11); ctx.fill(); ctx.strokeStyle='#495057'; ctx.lineWidth=2.5; ctx.stroke(); ctx.fillStyle='#fcc419'; circ(ctx,31,66,4); ctx.fill(); }
      if(A.has('shield2')) drawShapes(ctx,SHAPES.shield2(31,66));
    });
    // cung luôn dựng đứng trong tay sau
    inHand(J.lh,-45,-45,31,66,()=>{
      if(A.has('bow')){ stroke(ctx,'M33 48 Q15 66 33 84','#8d6e63',3.5); stroke(ctx,'M33 48 L33 84','#adb5bd',1); }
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
      blinkAt:1+Math.random()*3,walk:null,x:0,home:0,s:1,petJump:0};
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
  function actorX(ac){ return ac.walk ? lerp(ac.walk.from,ac.home,ease(clamp01(ac.walk.t/ac.walk.dur))) : ac.home; }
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
    drawFigure(ctx,ac.look,p,J,{t:ac.t,flash:ac.flash>0&&((ac.flash*30|0)%2===0),blink,power:ac.power,hurt:on==='hurt'||on==='dead',swing:on==='attack'&&ac.once.t>.1&&ac.once.t<.3,wind:ac.walk?6:0});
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
    if(!ctx) return {heroAttack:(p,l,f)=>f&&f(),enemyAttack:(f)=>f&&f(),petCheer:noop,setPower:noop,heroWin:noop,stop:noop};
    const hero=makeActor(opt.hero,1,false), enemy=makeActor(opt.enemy,-1,!!opt.boss);
    const parts=[], projs=[], texts=[], rings=[], bolts=[], timers=[];
    let W=0,H=0,dpr=1,ground=0,running=true,last=0,shake=0,hitStop=0,first=true;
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
    const COL={blue:['#ffffff','#74c0fc','#1c7ed6'],gold:['#ffffff','#ffd43b','#f08c00'],dark:['#f3d9fa','#9c36b5','#5f3dc4']};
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
      for(let i=projs.length-1;i>=0;i--){ const p=projs[i]; p.t+=dt;
        const u=Math.min(1,p.t/p.dur), e=u*u;
        p.x=lerp(p.x0,p.x1,e); p.y=lerp(p.y0,p.y1,e)-Math.sin(u*Math.PI)*12;
        p.trail.unshift([p.x,p.y]); if(p.trail.length>9) p.trail.pop();
        if(u>=1){ projs.splice(i,1); p.onArrive&&p.onArrive(); } }
      for(let i=parts.length-1;i>=0;i--){ const q=parts[i]; q.life-=dt; q.vy+=520*dt; q.x+=q.vx*dt; q.y+=q.vy*dt; if(q.life<=0) parts.splice(i,1); }
      for(let i=rings.length-1;i>=0;i--){ const r=rings[i]; r.life-=dt; r.r=lerp(r.max,6,r.life/.35); if(r.life<=0) rings.splice(i,1); }
      for(let i=texts.length-1;i>=0;i--){ const x=texts[i]; x.life-=dt; x.y-=60*dt; if(x.life<=0) texts.splice(i,1); }
      for(let i=bolts.length-1;i>=0;i--){ bolts[i].life-=dt; if(bolts[i].life<=0) bolts.splice(i,1); }
    }
    function draw(){
      ctx.setTransform(dpr,0,0,dpr,0,0); ctx.clearRect(0,0,W,H);
      if(shake>.2) ctx.translate((Math.random()-.5)*shake,(Math.random()-.5)*shake);
      ctx.fillStyle='rgba(0,0,0,.05)'; ctx.fillRect(-20,ground,W+40,H-ground+20);
      drawActor(ctx,enemy,ground); drawActor(ctx,hero,ground);
      for(const b of bolts){ ctx.save(); ctx.globalAlpha=Math.min(1,b.life/.15); ctx.strokeStyle='#fff9db'; ctx.shadowColor='#fcc419'; ctx.shadowBlur=18; ctx.lineWidth=5; ctx.lineJoin='round';
        ctx.beginPath(); b.pts.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y)); ctx.stroke(); ctx.lineWidth=2; ctx.strokeStyle='#fff'; ctx.stroke(); ctx.restore(); }
      for(const p of projs){
        const C=COL[p.kind], r=p.kind==='gold'?16:11;
        p.trail.forEach(([x,y],i)=>{ ctx.globalAlpha=(1-i/p.trail.length)*.35; ctx.fillStyle=C[1]; circ(ctx,x,y,r*(1-i/p.trail.length*.6)); ctx.fill(); });
        ctx.globalAlpha=1;
        const g=ctx.createRadialGradient(p.x,p.y,0,p.x,p.y,r*2.2); g.addColorStop(0,C[0]); g.addColorStop(.35,C[1]); g.addColorStop(1,rgba(C[2],0));
        ctx.fillStyle=g; circ(ctx,p.x,p.y,r*2.2); ctx.fill();
      }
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
        update(dt); draw();
      }
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
    return {
      // Bé trả lời đúng: đánh thường hoặc tung tuyệt chiêu (combo), lethal = đòn kết liễu
      heroAttack(power,lethal,onHit){
        play(hero,power?'skill':'attack');
        const hit=()=>{ onHit&&onHit(); impact(enemy,power?'gold':'blue',power||lethal,power?'-1 💥':'-1');
          if(lethal){ play(enemy,'dead'); after(.5,()=>{ const [x,y]=chest(enemy,ground); burst(x,y,40,['#ffd43b','#fff','#ff922b','#e03131'],300); }); after(.4,()=>{ hero.state='win'; }); }
          else play(enemy,'hurt'); };
        if(power){
          after(.55,()=>{ fire(hero,enemy,'gold',.28,hit);
            const [x,y]=chest(enemy,ground), pts=[[x+(Math.random()-.5)*40,-10]];
            for(let k=1;k<=6;k++) pts.push([x+(Math.random()-.5)*36,lerp(-10,y,k/6)]);
            after(.26,()=>bolts.push({pts,life:.3})); });
        } else after(.2,()=>fire(hero,enemy,'blue',.24,hit));
      },
      // Bé trả lời sai hoặc hết giờ: quái phản đòn nhẹ, không phạt nặng. blocked: khiên đỡ đòn, không mất tim
      enemyAttack(onHit,blocked){
        play(enemy,'attack');
        after(.2,()=>fire(enemy,hero,'dark',.24,()=>{ onHit&&onHit();
          if(blocked){ play(hero,'block'); impact(hero,'blue',false,'🛡️'); hero.flash=0; }
          else { impact(hero,'dark',false,'💔'); play(hero,'hurt'); } }));
      },
      petCheer(){ hero.petJump=.6; const [x,y]=chest(hero,ground); texts.push({x:x-hero.s*44,y:y-hero.s*10,txt:'💡',life:.9,col:'#f08c00',size:30}); },
      setPower(on){ hero.power=!!on; },
      heroWin(){ hero.state='win'; },
      stop(){ running=false; },
    };
  }
  return {arena, joints, IDLE, SHAPES, COVER, shade, svgShapes};
})();
