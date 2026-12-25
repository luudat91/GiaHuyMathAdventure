// ================== DỮ LIỆU & LƯU TRỮ ==================

const $ = s => document.querySelector(s);
const rand = (a,b) => Math.floor(Math.random()*(b-a+1))+a;
const pick = arr => arr[Math.floor(Math.random()*arr.length)];
const shuffle = a => { for(let i=a.length-1;i>0;i--){ const j=Math.floor(Math.random()*(i+1)); [a[i],a[j]]=[a[j],a[i]]; } return a; };
const nm = () => S.name || 'bé';

// Mỗi phép nhân có "hộp nhớ" 0..5: đúng thì tăng, sai thì giảm -> câu hay sai sẽ được hỏi lại nhiều hơn
function getF(a,b){ return S.facts[a+'x'+b] || {c:0,w:0,box:0}; }
function record(a,b,ok){
  const k=a+'x'+b, f = S.facts[k] || (S.facts[k]={c:0,w:0,box:0});
  if(ok){ f.c++; f.box=Math.min(5,f.box+1); } else { f.w++; f.box=Math.max(0,f.box-2); }
  if(CUR){
    touch();
    if(ok) CUR.ok++;
    else { CUR.wrong++; if(!CUR.miss.includes(k)) CUR.miss.push(k); }
  }
  save();
}
function levelOf(f){
  if(f.c+f.w===0) return {cls:'b0',txt:'Chưa làm'};
  if(f.box<=1 && f.w>0) return {cls:'bw',txt:'Hay sai'};
  if(f.box<=2) return {cls:'b'+Math.max(1,f.box),txt:'Đang nhớ'};
  if(f.box<=4) return {cls:'b'+f.box,txt:'Khá thuộc'};
  return {cls:'b5',txt:'Thuộc lòng'};
}

// ================== NHẬT KÝ HỌC TẬP (cho bố mẹ) ==================
// Mỗi lượt chơi được ghi lại; thời gian học chỉ tính lúc bé thực sự thao tác (tối đa 60 giây giữa 2 lần bấm)
let CUR=null;
const MODE_NAME={quiz:'🎯 Đố vui',review:'💪 Ôn câu hay sai',battle:'⚔️ Đại chiến Stickman',time:'⏱️ Đua 60 giây',match:'🃏 Lật thẻ',learn:'📖 Học bảng',logic:'🧠 Thử thách tư duy'};
const pad2 = n => String(n).padStart(2,'0');
const dayKey = (d=new Date()) => d.getFullYear()+'-'+pad2(d.getMonth()+1)+'-'+pad2(d.getDate());
function sessionStart(mode,label){
  sessionEnd();
  const now=Date.now();
  CUR={t:now,mode,label,result:mode==='learn'?'Xem bảng':'Bỏ dở',ok:0,wrong:0,miss:[],ms:0,last:now,viewed:[]};
}
function setResult(t){ if(CUR) CUR.result=t; }
function touch(){ if(!CUR) return; const now=Date.now(); CUR.ms+=Math.min(now-CUR.last,60000); CUR.last=now; }
function sessionEnd(){
  if(!CUR) return;
  touch(); const c=CUR; CUR=null;
  const sec=Math.round(c.ms/1000);
  if(c.ok+c.wrong===0 && sec<15) return;
  const k=dayKey(new Date(c.t)), d=S.days[k]||(S.days[k]={sec:0,q:0,ok:0});
  d.sec+=sec; d.q+=c.ok+c.wrong; d.ok+=c.ok;
  S.bestStreak=Math.max(S.bestStreak||0, studyStreak());
  S.log.push({t:c.t,mode:c.mode,label:c.label,result:c.result,ok:c.ok,wrong:c.wrong,sec,miss:c.miss});
  if(S.log.length>2000) S.log.splice(0,S.log.length-2000);
  save();
}
window.addEventListener('pagehide',sessionEnd);
function mastery(t){ let s=0; for(let b=1;b<=10;b++) s+=getF(t,b).box; return Math.round(s/50*100); }

function pickFact(tables, avoid, only){
  const src = only || tables.flatMap(t=>Array.from({length:10},(_,i)=>({a:t,b:i+1})));
  const list=[];
  src.forEach(({a,b})=>{
    if(a+'x'+b===avoid && src.length>1) return;
    const f=getF(a,b);
    let w = 1 + (5-f.box)*2 + Math.min(f.w,5);
    if(!only && (b===1||b===10)) w*=0.35;
    list.push({a,b,w});
  });
  let r = Math.random()*list.reduce((s,x)=>s+x.w,0);
  for(const x of list){ r-=x.w; if(r<=0) return x; }
  return list[list.length-1];
}

function makeQ(a,b,allowMiss){
  if(allowMiss && b>1 && Math.random()<0.25)
    return {a,b,type:'miss',ans:b,html:`${a} × <span class="q">?</span> = ${a*b}`};
  const sw = Math.random()<0.3, x=sw?b:a, y=sw?a:b;
  return {a,b,type:'mul',ans:a*b,x,y,html:`${x} × ${y} = <span class="q">?</span>`};
}
function fillQ(q){ const s=$('#qText .q'); if(s){ s.textContent=q.ans; s.classList.add('filled'); } }

function choices(q){
  const {a,b,ans}=q; const set=new Set();
  let c = q.type==='mul'
    ? [a*(b+1),a*(b-1),(a+1)*b,(a-1)*b,ans+1,ans-1,ans+10,ans-10,ans+2]
    : [b+1,b-1,b+2,b-2,rand(1,10)];
  if(q.type==='mul' && ans>=12){ const r=+String(ans).split('').reverse().join(''); c.push(r); }
  c = shuffle(c.filter(v=>v>0 && v!==ans && (q.type!=='miss'||v<=10)));
  for(const v of c){ if(set.size>=3) break; set.add(v); }
  while(set.size<3){ const v = q.type==='mul' ? rand(1,10)*a : rand(1,10); if(v!==ans) set.add(v); }
  return shuffle([ans,...set]);
}

function hintFor(a,b){
  const p=a*b;
  if(b===1) return `Số nào nhân với 1 cũng bằng chính nó: ${a} × 1 = ${a}`;
  if(b===10) return `Nhân với 10 thì thêm số 0 vào sau: ${a} × 10 = ${p}`;
  if(a===7&&b===8) return `Nhớ dãy 5 - 6 - 7 - 8: <b>56 = 7 × 8</b>`;
  if(a===9) return `9 × ${b} = 10 × ${b} − ${b} = ${10*b} − ${b} = ${p}`;
  if(b===9) return `${a} × 9 = ${a} × 10 − ${a} = ${a*10} − ${a} = ${p}`;
  if(b===5) return `Nhân 5 = nhân 10 rồi chia đôi: ${a*10} : 2 = ${p}`;
  if(b===2) return `Nhân 2 là gấp đôi: ${a} + ${a} = ${p}`;
  if(b>5) return `${a} × ${b} = ${a} × 5 + ${a} × ${b-5} = ${a*5} + ${a*(b-5)} = ${p}`;
  return `${a} × ${b} = ${Array(b).fill(a).join(' + ')} = ${p}`;
}

// ================== ÂM THANH & GIỌNG ĐỌC ==================
let AC;
function tone(freq,dur,type='sine',when=0,vol=.18){
  if(!S.sound) return;
  try{
    AC = AC || new (window.AudioContext||window.webkitAudioContext)();
    const t=AC.currentTime+when, o=AC.createOscillator(), g=AC.createGain();
    o.type=type; o.frequency.value=freq;
    g.gain.setValueAtTime(vol,t); g.gain.exponentialRampToValueAtTime(.001,t+dur);
    o.connect(g); g.connect(AC.destination); o.start(t); o.stop(t+dur+.05);
  }catch(e){}
}
const SFX = {
  ok(){ tone(660,.12,'triangle'); tone(880,.12,'triangle',.1); tone(1320,.22,'triangle',.2); },
  bad(){ tone(240,.25,'sawtooth',0,.1); tone(170,.3,'sawtooth',.15,.1); },
  win(){ [523,659,784,1047,784,1047].forEach((f,i)=>tone(f,.28,'triangle',i*.14)); },
  lose(){ [400,350,300,220].forEach((f,i)=>tone(f,.3,'triangle',i*.2,.12)); },
  hit(){ tone(140,.15,'square',0,.12); tone(90,.25,'square',.06,.12); },
  flip(){ tone(720,.06,'sine',0,.1); },
  key(){ tone(520,.04,'square',0,.05); },
  tick(){ tone(1000,.05,'sine',0,.06); }
};
let viVoice=null;
function loadVoice(){ if('speechSynthesis' in window) viVoice = speechSynthesis.getVoices().find(v=>/^vi/i.test(v.lang)) || null; }
if('speechSynthesis' in window){ loadVoice(); speechSynthesis.onvoiceschanged = loadVoice; }
function say(text){
  if(!S.sound || !viVoice) return;
  speechSynthesis.cancel();
  const u=new SpeechSynthesisUtterance(text); u.voice=viVoice; u.lang=viVoice.lang; u.rate=.95;
  speechSynthesis.speak(u);
}
const NW=['không','một','hai','ba','bốn','năm','sáu','bảy','tám','chín','mười'];
function numVi(n){
  if(n<=10) return NW[n]; if(n===100) return 'một trăm';
  const t=Math.floor(n/10), u=n%10; const s = t===1 ? 'mười' : NW[t]+' mươi';
  if(u===0) return s; if(u===1) return s+(t===1?' một':' mốt'); if(u===5) return s+' lăm'; if(u===4&&t>1) return s+' tư';
  return s+' '+NW[u];
}
function sayFact(a,b){ say(`${numVi(a)} nhân ${numVi(b)} bằng ${numVi(a*b)}`); }
function toggleSound(){ S.sound=!S.sound; save(); $('#sndBtn').textContent=S.sound?'🔊':'🔇'; if(!S.sound && 'speechSynthesis' in window) speechSynthesis.cancel(); }

// ================== HIỆU ỨNG ==================
function toast(t){ const d=document.createElement('div'); d.className='toast'; d.innerHTML=t; document.body.appendChild(d); setTimeout(()=>d.remove(),1900); }
function anim(sel,cls){ const e=typeof sel==='string'?$(sel):sel; if(!e) return; e.classList.remove(cls); void e.offsetWidth; e.classList.add(cls); }
function flyStar(fromEl){
  if(!fromEl) return;
  const r=fromEl.getBoundingClientRect(), t=$('#starPill').getBoundingClientRect();
  const s=document.createElement('div'); s.className='fly'; s.textContent='⭐';
  s.style.left=(r.left+r.width/2-17)+'px'; s.style.top=(r.top+r.height/2-17)+'px';
  document.body.appendChild(s);
  requestAnimationFrame(()=>requestAnimationFrame(()=>{ s.style.left=(t.left+10)+'px'; s.style.top=(t.top)+'px'; s.style.transform='scale(.6)'; }));
  setTimeout(()=>s.remove(),750);
}
function confetti(n=45){
  const items=['🎉','⭐','🎊','✨','🌟','🍬','🎈'];
  for(let i=0;i<n;i++){
    const d=document.createElement('div'); d.className='conf'; d.textContent=pick(items);
    d.style.left=Math.random()*100+'vw'; d.style.animationDuration=(1.8+Math.random()*1.8)+'s'; d.style.animationDelay=(Math.random()*.6)+'s';
    document.body.appendChild(d); setTimeout(()=>d.remove(),4200);
  }
}
const PRAISE=['Giỏi quá! 🎉','Chính xác! ✨','Tuyệt vời! 🌟','Nhanh như tia chớp! ⚡','Đúng rồi! 👏','Thông minh ghê! 🧠','Quá xịn! 🚀','Chiến binh số 1! 🥇'];
const CHEER=['Không sao, nhớ mẹo này nhé! 💡','Sai một chút thôi, cố lên! 💪','Đọc lại phép tính nào! 📖','Lần sau chắc chắn đúng! 🌈'];
function bubble(t){ const b=$('#bub'); if(b){ b.innerHTML=t; anim(b,'starbump'); } }

// ================== NHÂN VẬT STICKMAN (vẽ bằng SVG) ==================
// o: {c: màu thân, a: màu phụ kiện, h: màu tóc, acc: [phụ kiện], pose: idle|attack|win|hurt, aura: gold|blue|dark, evil, flip}
function stick(o={}){
  const c=o.c||'#343a40', a=o.a||'#fa5252', h=o.h||c, A=new Set(o.acc||[]), SH=RIG.SHAPES, hero=!!o.hero, dk=hero?RIG.shade(c,-.45):null;
  const P={idle:{la:[31,66],ra:[69,66],ll:[38,106],rl:[62,106]},
           attack:{la:[34,60],ra:[86,47],ll:[30,106],rl:[72,104]},
           win:{la:[28,24],ra:[72,24],ll:[36,106],rl:[64,106]},
           hurt:{la:[26,52],ra:[64,72],ll:[44,106],rl:[60,106]}}[o.pose||'idle'];
  const [lx,ly]=P.la, [rx,ry]=P.ra;
  const AURA_ID={blue:'Blue',dark:'Dark',green:'Green',pink:'Pink',fire:'Fire',violet:'Violet',teal:'Teal',orange:'Orange',silver:'Silver',lime:'Lime',navy:'Navy',ice:'Ice',magenta:'Magenta',aurora:'Aurora'};
  let s=`<svg viewBox="0 -12 100 130" class="sman${o.flip?' flip':''}">`;
  if(A.has('aura')) s+=RIG.auraSVG(o.auraT||0, o.aura||'gold', `url(#aura${AURA_ID[o.aura]||'Gold'})`);
  if(A.has('wings')) s+=`<path d="M47 45 Q22 18 8 36 Q20 42 14 56 Q30 50 47 52Z" fill="#f8f9fa" stroke="${a}" stroke-width="2"/><path d="M53 45 Q78 18 92 36 Q80 42 86 56 Q70 50 53 52Z" fill="#f8f9fa" stroke="${a}" stroke-width="2"/>`;
  if(A.has('tail')) s+=`<path d="M50 74 Q30 92 16 80" stroke="${c}" stroke-width="5" fill="none" stroke-linecap="round"/><polygon points="10,72 20,76 13,84" fill="${a}"/>`;
  if(A.has('cape')) s+=`<path d="M45 42 Q26 80 30 100 L62 98 Q66 76 56 42Z" fill="${a}" opacity=".92"/>`;
  for(const k of RIG.BACK_ACC) if(A.has(k)) s+=RIG.svgShapes(SH[k](a));
  if(A.has('spiky')) s+=`<polygon points="36,24 26,6 41,13 44,-6 52,10 62,-4 61,12 76,6 65,26" fill="${h}" stroke="#e67700" stroke-width="1.5"/>`;
  if(A.has('flame')) s+=`<path d="M37 20 Q34 2 44 -6 Q44 6 50 4 Q52 -8 60 -10 Q58 4 64 6 Q68 14 63 22Z" fill="#ff922b"/><path d="M42 20 Q42 8 48 4 Q50 12 54 8 Q58 14 58 22Z" fill="#ffd43b"/>`;
  // thân
  const body=`<line x1="50" y1="36" x2="50" y2="76"/><line x1="50" y1="47" x2="${lx}" y2="${ly}"/><line x1="50" y1="47" x2="${rx}" y2="${ry}"/>
      <line x1="50" y1="76" x2="${P.ll[0]}" y2="${P.ll[1]}"/><line x1="50" y1="76" x2="${P.rl[0]}" y2="${P.rl[1]}"/>`;
  if(hero) s+=`<g stroke="${dk}" stroke-width="10.5" stroke-linecap="round" fill="none">${body}</g>`;
  s+=`<g stroke="${c}" stroke-width="7" stroke-linecap="round" fill="none">${body}</g>`;
  if(hero) s+=RIG.svgShapes(SH.belt(a))+(hero&&o.st&&RIG.STYLES[o.st]?RIG.svgShapes(RIG.STYLES[o.st](a,c,dk)):'')+`<ellipse cx="${P.ll[0]+1.5}" cy="${P.ll[1]+.5}" rx="5.5" ry="3" fill="${dk}"/><ellipse cx="${P.rl[0]+1.5}" cy="${P.rl[1]+.5}" rx="5.5" ry="3" fill="${dk}"/>`
    +`<circle cx="${lx}" cy="${ly}" r="4" fill="${c}" stroke="${dk}" stroke-width="1.8"/><circle cx="${rx}" cy="${ry}" r="4" fill="${c}" stroke="${dk}" stroke-width="1.8"/>`;
  // đầu
  s+= A.has('square') ? `<rect x="36" y="9" width="28" height="28" rx="5" fill="${c}"/><line x1="50" y1="9" x2="50" y2="0" stroke="${c}" stroke-width="3"/><circle cx="50" cy="-1" r="3" fill="#fa5252"/>`
                      : `<circle cx="50" cy="23" r="14" fill="${c}"${hero?` stroke="${dk}" stroke-width="2.2"`:''}/>`+(hero?RIG.svgShapes(SH.heroShine()):'');
  if(hero && !RIG.COVER.some(k=>A.has(k))) s+=RIG.svgShapes(SH.heroHair(h,dk));
  if(A.has('mask')) s+=`<rect x="36" y="18" width="28" height="9" rx="3" fill="${a}"/>`;
  // mắt
  if(hero) s+=RIG.svgShapes(SH.heroEyes(false))+RIG.svgShapes(SH.heroFace(o.pose==='hurt'));
  else {
    const ec=o.evil?'#ff6b6b':'#fff';
    s+=`<ellipse cx="45" cy="23" rx="3.4" ry="3.8" fill="${ec}"/><ellipse cx="56" cy="23" rx="3.4" ry="3.8" fill="${ec}"/>`;
    if(!o.evil) s+=`<circle cx="46" cy="23.5" r="1.8" fill="#212529"/><circle cx="57" cy="23.5" r="1.8" fill="#212529"/>`;
    s+= o.evil ? `<path d="M40 16 L49 20 M60 16 L52 20" stroke="#fff" stroke-width="2" stroke-linecap="round"/><path d="M44 31 L56 31" stroke="#fff" stroke-width="2" stroke-linecap="round"/>`
               : `<path d="M41 17 L48 18.5 M53 18.5 L60 17" stroke="#fff" stroke-width="1.8" stroke-linecap="round"/><path d="M45 29 Q50.5 33 56 29" stroke="#fff" stroke-width="1.8" fill="none" stroke-linecap="round"/>`;
  }
  if(A.has('ears')) s+=RIG.svgShapes(SH.ears(c));
  if(A.has('cap')) s+=RIG.svgShapes(SH.cap(a));
  // phụ kiện trên đầu
  if(A.has('band')) s+=`<path d="M38 15 L22 9 L26 16 L20 23 L38 19Z" fill="${a}"/><rect x="36" y="12" width="28" height="6" rx="2" fill="${a}"/><rect x="45" y="12.5" width="10" height="5" rx="1" fill="#ced4da" stroke="#868e96" stroke-width=".8"/>`;
  if(A.has('helmet')) s+=`<path d="M35 20 A15 15 0 0 1 65 20 Z" fill="#adb5bd" stroke="#495057" stroke-width="1.5"/><rect x="48" y="4" width="4" height="10" fill="#e03131"/>`;
  if(A.has('hat')) s+=`<polygon points="33,14 67,14 56,-14" fill="${a}"/><ellipse cx="50" cy="14" rx="20" ry="3.5" fill="${a}"/><text x="50" y="8" font-size="9" text-anchor="middle" fill="#fff">★</text>`;
  if(A.has('crown')) s+=`<polygon points="37,11 37,-1 43,5 50,-6 57,5 63,-1 63,11" fill="#fcc419" stroke="#e67700" stroke-width="1.5"/><circle cx="50" cy="5" r="2" fill="#e03131"/>`;
  if(A.has('horns')) s+=`<polygon points="39,13 31,-4 45,9" fill="#f1f3f5" stroke="#868e96"/><polygon points="61,13 69,-4 55,9" fill="#f1f3f5" stroke="#868e96"/>`;
  if(A.has('pirate')) s+=`<path d="M31 14 Q50 -6 69 14 Q50 7 31 14Z" fill="#212529"/><text x="50" y="10" font-size="8" text-anchor="middle" fill="#fff">☠</text>`;
  if(A.has('beard')) s+=`<path d="M41 29 Q50 50 59 29 Q50 34 41 29Z" fill="#f1f3f5"/>`;
  for(const k of RIG.HEAD_ACC) if(A.has(k)) s+=RIG.svgShapes(SH[k](a));
  // vũ khí
  if(A.has('sword')) s+=`<line x1="${rx}" y1="${ry}" x2="${rx+10}" y2="${ry-30}" stroke="#dee2e6" stroke-width="4" stroke-linecap="round"/><line x1="${rx-5}" y1="${ry-5}" x2="${rx+7}" y2="${ry-1}" stroke="#f08c00" stroke-width="3.5" stroke-linecap="round"/>`;
  if(A.has('staff')) s+=`<line x1="${rx-2}" y1="${ry+16}" x2="${rx+4}" y2="${ry-28}" stroke="#8d6e63" stroke-width="4" stroke-linecap="round"/><circle cx="${rx+4}" cy="${ry-31}" r="6.5" fill="url(#orbG)"/>`;
  if(A.has('shield')) s+=`<circle cx="${lx}" cy="${ly}" r="11" fill="#868e96" stroke="#495057" stroke-width="2.5"/><circle cx="${lx}" cy="${ly}" r="4" fill="#fcc419"/>`;
  if(A.has('bow')) s+=`<path d="M${rx-2} ${ry-18} Q${rx+16} ${ry} ${rx-2} ${ry+18}" stroke="#8d6e63" stroke-width="3.5" fill="none"/><line x1="${rx-2}" y1="${ry-18}" x2="${rx-2}" y2="${ry+18}" stroke="#adb5bd" stroke-width="1"/>`;
  for(const k of RIG.WEAPON_ACC) if(A.has(k)) s+=RIG.svgShapes(SH[k](rx,ry));
  for(const k of RIG.SHIELD_ACC) if(A.has(k)) s+=RIG.svgShapes(SH[k](lx,ly));
  if(A.has('bolt')) s+=`<polygon points="80,30 72,48 79,48 73,64 88,42 81,42 86,30" fill="#ffd43b" stroke="#f08c00" stroke-width="1"/>`;
  if(A.has('scarf')) s+=`<path d="M38 36 Q50 43 62 36 L62 41 Q50 47 38 41Z" fill="${a}"/><path d="M41 40 L26 56 L33 58 L45 42Z" fill="${a}"/>`;
  if(A.has('spacehelm')) s+=`<circle cx="50" cy="23" r="19" fill="rgba(165,216,255,.35)" stroke="#adb5bd" stroke-width="2.5"/><path d="M38 14 Q42 8 48 7" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round"/>`;
  if(A.has('halo')) s+=`<ellipse cx="50" cy="3" rx="12" ry="3.5" fill="none" stroke="#fcc419" stroke-width="3"/>`;
  if(o.pet) s+=`<text x="2" y="110" font-size="24">${o.pet}</text>`;
  return s+'</svg>';
}

// Cấp bậc của Huy: càng nhiều sao, nhân vật càng "xịn". Cấp tính từ S.stars nên thêm cấp mới không cần đổi dữ liệu.
const RANKS=[
  {min:0,   n:'Tân Binh',             acc:['band'], aura:'silver'},
  {min:40,  n:'Chiến Binh',           acc:['band','cape'], aura:'green'},
  {min:80,  n:'Ninja Tập Sự',         acc:['band','cape','shield'], aura:'lime'},
  {min:120, n:'Ninja Kiếm Sĩ',        acc:['band','cape','sword'], aura:'teal'},
  {min:180, n:'Hiệp Sĩ Khiên Bạc',    acc:['band','cape','sword','shield'], aura:'ice'},
  {min:250, n:'Siêu Chiến Binh',      acc:['band','cape','sword','spiky','aura'], aura:'violet'},
  {min:350, n:'Chiến Binh Sấm Sét',   acc:['band','cape','sword','spiky','aura','bolt'], aura:'pink'},
  {min:500, n:'Huyền Thoại',          acc:['band','cape','sword','spiky','aura','crown','bolt'], aura:'orange'},
  {min:700, n:'Hiệp Sĩ Rồng',         acc:['band','wings','sword','spiky','aura','crown','bolt'], aura:'fire'},
  {min:1000,n:'Thần Kiếm Ánh Sáng',   acc:['band','wings','lsword','shield','spiky','aura','crown','bolt']},
  {min:1500,n:'Đại Anh Hùng',         acc:['halo','wings','lsword','shield2','spiky','aura','bolt'],aura:'blue'},
  {min:2200,n:'Siêu Anh Hùng Vũ Trụ', acc:['crown','wings','lsword','shield2','spiky','aura','bolt'],aura:'pink'},
  {min:3000,n:'Vương Giả Ánh Sáng',  acc:['crown','halo','wings','lsword','shield2','aura','bolt'], aura:'violet'},
  {min:4000,n:'Chúa Lửa',            acc:['crown','horns','flame','lsword','shield2','spiky','aura'], aura:'fire'},
  {min:5200,n:'Băng Giáp Thần Long', acc:['helmet','wings','tail','lsword','shield2','aura','bolt'], aura:'teal'},
  {min:6500,n:'Thần Băng Giá',       acc:['crown','halo','lsword','shield2','spiky','aura'], aura:'ice'},
  {min:8000,n:'Hỏa Long Vương',      acc:['horns','wings','tail','flame','lsword','shield2','aura'], aura:'orange'},
  {min:10000,n:'Bạc Thần Tinh',      acc:['spacehelm','halo','wings','lsword','shield2','bolt','aura'], aura:'silver'},
  {min:12500,n:'Cực Quang Bất Diệt', acc:['crown','halo','wings','lsword','shield2','spiky','aura','bolt'], aura:'aurora'},
  {min:15000,n:'Lục Thần Hoàng',     acc:['helmet','halo','wings','lsword','shield2','spiky','aura'], aura:'lime'},
  {min:18000,n:'Hắc Long Ma Vương',  acc:['horns','wings','tail','lsword','shield2','flame','aura','crown'], aura:'navy'},
  {min:22000,n:'Thiên Đế Bất Bại',   acc:['crown','halo','wings','lsword','shield2','spiky','aura','bolt','flame'], aura:'magenta'},
];
const rankIdx = (st=S.stars) => RANKS.reduce((r,x,i)=>st>=x.min?i:r,0);
const nick = () => S.nick || 'Huy Tia Chớp';
// Trang phục: 7 bộ đầu mở khóa khi hoàn thành bộ thẻ, các bộ có id/price mua bằng xu ở Cửa hàng. Chỉ thêm vào cuối danh sách (S.skin lưu theo vị trí).
const SKINS=[
  {n:'Tia Chớp Xanh',  c:'#1864ab',a:'#f03e3e',h:'#fcc419',st:'lightning',x:['antenna']},
  {n:'Chiến Binh Đỏ',  c:'#c92a2a',a:'#212529',h:'#ffd43b',st:'armor',x:['horns']},
  {n:'Ninja Lá',       c:'#2b8a3e',a:'#1864ab',h:'#d8f5a2',st:'camo',x:['mask','leafcape']},
  {n:'Hiệp Sĩ Vàng',   c:'#e67700',a:'#7048e8',h:'#fff3bf',st:'chain',x:['helmet']},
  {n:'Pháp Sư Tím',    c:'#7048e8',a:'#f783ac',h:'#e5dbff',st:'star',x:['hat']},
  {n:'Robot Bạc',      c:'#495057',a:'#15aabf',h:'#c5f6fa',st:'mech',x:['antenna']},
  {n:'Rồng Đen',       c:'#212529',a:'#e03131',h:'#ff922b',st:'scale',x:['horns','tail']},
  {n:'Tối Thượng Vàng',c:'#f08c00',a:'#1864ab',h:'#ffffff',st:'checker',x:['kingmantle','crown']},
  {id:'sk-ice',     n:'Băng Giá',       c:'#0b7285',a:'#99e9f2',h:'#e3fafc',price:150,st:'wave',x:['streamer']},
  {id:'sk-sakura',  n:'Hoa Anh Đào',    c:'#c2255c',a:'#fcc2d7',h:'#fff0f6',price:150,st:'flower',x:['flowers','butterfly']},
  {id:'sk-forest',  n:'Thần Rừng',      c:'#2f9e44',a:'#ffd43b',h:'#8ce99a',price:150,st:'camo',x:['leafcape']},
  {id:'sk-sunset',  n:'Hoàng Hôn',      c:'#e8590c',a:'#5f3dc4',h:'#ffe066',price:200,st:'sash',x:['wings']},
  {id:'sk-galaxy',  n:'Thiên Hà',       c:'#364fc7',a:'#be4bdb',h:'#e5dbff',price:250,st:'diamond',x:['halo']},
  {id:'sk-shadow',  n:'Ninja Bóng Đêm', c:'#212529',a:'#7048e8',h:'#adb5bd',price:250,st:'hoodie',x:['mask','batwings']},
  {id:'sk-hero',    n:'Siêu Nhân Đỏ',   c:'#e03131',a:'#1971c2',h:'#ffd43b',price:300,st:'sash',x:['scarf','cape']},
  {id:'sk-gold',    n:'Hoàng Kim',      c:'#f59f00',a:'#e03131',h:'#fff9db',price:400,st:'checker',x:['crown','halo']},
  {id:'sk-rainbow', n:'Cầu Vồng',       c:'#7950f2',a:'#20c997',h:'#ffa94d',price:500,st:'rainbow',x:['bunny']},
  {id:'sk-diamond', n:'Kim Cương',      c:'#1098ad',a:'#f8f9fa',h:'#c5f6fa',price:600,st:'diamond',x:['halo','jetpack']},
  // Trang phục mới: st = hoạ tiết thân riêng (RIG.STYLES), khác hẳn về hình dáng chứ không chỉ đổi màu
  {id:'sk-chef',    n:'Đầu Bếp',        c:'#f8f9fa',a:'#e03131',h:'#343a40',price:180,st:'sash'},
  {id:'sk-sailor',  n:'Thủy Thủ',       c:'#1c7ed6',a:'#f8f9fa',h:'#ffd43b',price:200,st:'stripes'},
  {id:'sk-panda',   n:'Gấu Trúc',       c:'#f1f3f5',a:'#212529',h:'#212529',price:220,st:'hoodie'},
  {id:'sk-bee',     n:'Ong Vàng',       c:'#fcc419',a:'#212529',h:'#212529',price:230,st:'stripes'},
  {id:'sk-robot',   n:'Robot Hồng',     c:'#f783ac',a:'#15aabf',h:'#ffd8e6',price:260,st:'mech'},
  {id:'sk-knight',  n:'Hiệp Sĩ Giáp',   c:'#868e96',a:'#fcc419',h:'#495057',price:280,st:'armor'},
  {id:'sk-wizard',  n:'Pháp Sư Sao',    c:'#3b5bdb',a:'#ffd43b',h:'#dbe4ff',price:300,st:'star'},
  {id:'sk-dino',    n:'Khủng Long',     c:'#37b24d',a:'#ff922b',h:'#b2f2bb',price:320,st:'scale'},
  {id:'sk-samurai', n:'Samurai',        c:'#343a40',a:'#c92a2a',h:'#f1f3f5',price:350,st:'robe'},
  {id:'sk-astro',   n:'Phi Hành Gia',   c:'#f1f3f5',a:'#ff922b',h:'#1c7ed6',price:350,st:'flower'},
];
const skinOwned = i => i===0 || (!SKINS[i].id && colDone(i-1)) || !!(SKINS[i].id && S.inv[SKINS[i].id]);
const skin = () => SKINS[S.skin]||SKINS[0];
const rankLook = (R,k=skin()) => ({hero:true,c:k.c,a:k.a,h:k.h,st:k.st,aura:R.aura||'gold',auraT:RIG.auraTier(RANKS.indexOf(R)),acc:dedupeSlots(R.acc.concat(k.x||[]))});
// Ảnh xem trước trang phục: chỉ hiện đồ của chính bộ đó, không lẫn đồ cấp bậc
const skinLook = k => ({hero:true,c:k.c,a:k.a,h:k.h,st:k.st,acc:(k.x||[]).slice()});
const heroLook = (extra=[],tryItem=null) => { const L=rankLook(RANKS[rankIdx()]); L.acc=(skin().x||[]).slice(); if(!L.acc.includes('aura')) L.acc.push('aura'); return equipLook(L,extra,tryItem); };
function heroSVG(pose='idle',extra=[]){ return stick(Object.assign({pose},heroLook(extra))); }
function heroPose(sel,pose,ms=700){
  const e=$(sel); if(!e) return;
  e.innerHTML=heroSVG(pose);
  clearTimeout(e._t); e._t=setTimeout(()=>{ if(e.isConnected) e.innerHTML=heroSVG(); },ms);
}

// ================== SAO & THẺ CHIẾN BINH ==================
const CARDS=[
  {n:'Stick Tân Binh',c:'#495057',acc:[]},
  {n:'Ninja Xanh',c:'#1c7ed6',a:'#1864ab',acc:['band']},
  {n:'Ninja Đỏ',c:'#e03131',a:'#212529',acc:['band','mask']},
  {n:'Kiếm Sĩ Lá',c:'#2b8a3e',acc:['sword']},
  {n:'Pháp Sư Lửa',c:'#d9480f',a:'#f76707',acc:['hat','staff']},
  {n:'Pháp Sư Băng',c:'#0c8599',a:'#15aabf',acc:['hat','staff']},
  {n:'Hiệp Sĩ Thép',c:'#495057',acc:['helmet','shield','sword']},
  {n:'Áo Choàng Tím',c:'#7048e8',a:'#9775fa',acc:['cape']},
  {n:'Robot Stick',c:'#5c7cfa',acc:['square']},
  {n:'Cung Thủ Rừng Xanh',c:'#5c940d',acc:['bow','band'],a:'#82c91e'},
  {n:'Cướp Biển',c:'#862e9c',acc:['pirate','sword']},
  {n:'Võ Sĩ Lửa',c:'#c92a2a',acc:['flame']},
  {n:'Ninja Bóng Đêm',c:'#212529',a:'#495057',acc:['band','mask','sword']},
  {n:'Sư Phụ Râu Bạc',c:'#868e96',acc:['beard','staff']},
  {n:'Vua Stick',c:'#f08c00',a:'#c92a2a',acc:['crown','cape']},
  {n:'Robot Chiến Đấu',c:'#343a40',acc:['square','sword','shield']},
  {n:'Ninja Hồng',c:'#e64980',a:'#a61e4d',acc:['band','sword']},
  {n:'Chiến Binh Sừng',c:'#5f3dc4',acc:['horns','shield']},
  {n:'Chiến Binh Sấm Sét',c:'#1971c2',h:'#74c0fc',acc:['spiky','bolt']},
  {n:'Băng Hiệp',c:'#1098ad',h:'#99e9f2',aura:'blue',acc:['spiky','aura']},
  {n:'Hoàng Tử Kiếm',c:'#e8590c',acc:['crown','sword']},
  {n:'Siêu Chiến Binh Vàng',c:'#1864ab',h:'#fcc419',acc:['spiky','aura','band']},
  {n:'Chúa Tể Bóng Tối',c:'#212529',a:'#862e9c',aura:'dark',evil:true,acc:['horns','cape','aura']},
  {n:'HUYỀN THOẠI GIA HUY',c:'#1864ab',a:'#f03e3e',h:'#fcc419',acc:['band','cape','sword','spiky','aura','crown','bolt']},
];
// Mỗi bộ: 6 nhân vật × 4 hệ = 24 thẻ. Nhân vật càng về sau càng hiếm
function makeCol(name,icon,cost,bg,roles,vars){
  const cards=[];
  roles.forEach((r,ri)=>vars.forEach(v=>cards.push(Object.assign({n:`${r.n} ${v.n}`,acc:r.acc,r:ri<2?0:ri<4?1:ri<5?2:3},v.look))));
  return {name,icon,cost,bg,cards};
}
const COLS=[
  {name:'Chiến Binh Khởi Đầu',icon:'⚔️',cost:20,bg:'#e7f5ff',cards:CARDS.map((c,i)=>Object.assign({r:i<10?0:i<18?1:i<22?2:3},c))},
  makeCol('Học Viện Ninja','🥷',20,'#ebfbee',
    [{n:'Ninja Tập Sự',acc:['band']},{n:'Ninja Kiếm',acc:['band','sword']},{n:'Ninja Cung',acc:['band','bow']},{n:'Ninja Mặt Nạ',acc:['band','mask','sword']},{n:'Ninja Khăn Bay',acc:['scarf','band','sword']},{n:'Thủ Lĩnh Ninja',acc:['band','cape','sword','aura']}],
    [{n:'Gió',look:{c:'#2b8a3e',a:'#8ce99a',aura:'blue'}},{n:'Lửa',look:{c:'#c92a2a',a:'#ff922b',aura:'gold'}},{n:'Nước',look:{c:'#1864ab',a:'#74c0fc',aura:'blue'}},{n:'Bóng Đêm',look:{c:'#212529',a:'#862e9c',aura:'dark'}}]),
  makeCol('Hiệp Sĩ Vương Quốc','🛡️',25,'#fff9db',
    [{n:'Lính Gác',acc:['helmet','shield']},{n:'Kiếm Sĩ',acc:['helmet','sword']},{n:'Hiệp Sĩ Khiên',acc:['helmet','shield','sword']},{n:'Hoàng Tử',acc:['crown','sword','scarf']},{n:'Hiệp Sĩ Bay',acc:['helmet','wings','sword']},{n:'Nhà Vua',acc:['crown','cape','staff','aura']}],
    [{n:'Bạc',look:{c:'#495057',a:'#adb5bd',aura:'blue'}},{n:'Vàng',look:{c:'#e67700',a:'#ffd43b',aura:'gold'}},{n:'Ngọc Bích',look:{c:'#0b7285',a:'#3bc9db',aura:'blue'}},{n:'Hồng Ngọc',look:{c:'#a61e4d',a:'#f06595',aura:'gold'}}]),
  makeCol('Pháp Sư Nguyên Tố','🔮',25,'#f3f0ff',
    [{n:'Phù Thủy Nhí',acc:['hat']},{n:'Pháp Sư Gậy',acc:['hat','staff']},{n:'Pháp Sư Râu',acc:['hat','beard','staff']},{n:'Pháp Sư Áo Choàng',acc:['hat','cape','staff']},{n:'Pháp Sư Có Cánh',acc:['wings','staff','halo']},{n:'Đại Pháp Sư',acc:['hat','beard','staff','cape','aura']}],
    [{n:'Lửa',look:{c:'#d9480f',a:'#ff922b',aura:'gold'}},{n:'Băng',look:{c:'#1098ad',a:'#99e9f2',aura:'blue'}},{n:'Lá Cây',look:{c:'#2f9e44',a:'#94d82d',aura:'gold'}},{n:'Sấm Sét',look:{c:'#5f3dc4',a:'#ffd43b',aura:'gold'}}]),
  makeCol('Robot Vũ Trụ','🚀',30,'#e9ecef',
    [{n:'Robot Mini',acc:['square']},{n:'Robot Kiếm',acc:['square','sword']},{n:'Robot Khiên',acc:['square','shield']},{n:'Phi Hành Gia',acc:['spacehelm','scarf']},{n:'Robot Có Cánh',acc:['square','wings']},{n:'Robot Chỉ Huy',acc:['square','cape','bolt','aura']}],
    [{n:'Thép',look:{c:'#495057',a:'#adb5bd',aura:'blue'}},{n:'Đỏ',look:{c:'#c92a2a',a:'#ffa8a8',aura:'gold'}},{n:'Xanh',look:{c:'#1971c2',a:'#a5d8ff',aura:'blue'}},{n:'Vàng',look:{c:'#e67700',a:'#ffe066',aura:'gold'}}]),
  makeCol('Chiến Binh Rồng','🐉',30,'#fff4e6',
    [{n:'Võ Sĩ Rồng',acc:['tail']},{n:'Rồng Lửa',acc:['tail','flame']},{n:'Rồng Sừng',acc:['tail','horns']},{n:'Rồng Có Cánh',acc:['tail','wings']},{n:'Rồng Kiếm',acc:['tail','horns','sword','cape']},{n:'Rồng Thần',acc:['tail','wings','horns','aura']}],
    [{n:'Đỏ',look:{c:'#c92a2a',a:'#ffd43b',aura:'gold'}},{n:'Xanh Lục',look:{c:'#2b8a3e',a:'#c0eb75',aura:'gold'}},{n:'Xanh Biển',look:{c:'#1864ab',a:'#74c0fc',aura:'blue'}},{n:'Đen',look:{c:'#212529',a:'#e03131',aura:'dark'}}]),
  makeCol('Siêu Chiến Binh','💥',30,'#fff0f6',
    [{n:'Chiến Binh Tóc Dựng',acc:['spiky']},{n:'Chiến Binh Khăn Đỏ',acc:['spiky','scarf']},{n:'Chiến Binh Sấm',acc:['spiky','bolt']},{n:'Chiến Binh Thiên Thần',acc:['halo','wings']},{n:'Chiến Binh Hào Quang',acc:['spiky','cape','aura']},{n:'Chiến Binh Tối Thượng',acc:['spiky','cape','aura','bolt','crown']}],
    [{n:'Vàng',look:{c:'#1864ab',a:'#f03e3e',h:'#fcc419',aura:'gold'}},{n:'Xanh',look:{c:'#1864ab',a:'#4dabf7',h:'#74c0fc',aura:'blue'}},{n:'Đỏ',look:{c:'#862e9c',a:'#e03131',h:'#ff6b6b',aura:'gold'}},{n:'Bạc',look:{c:'#343a40',a:'#868e96',h:'#f1f3f5',aura:'blue'}}]),
];
const RARITY=[{n:'Thường',w:6},{n:'Hiếm',w:4},{n:'Siêu hiếm',w:2},{n:'Huyền thoại',w:1}];
const TOTAL_CARDS=COLS.reduce((s,c)=>s+c.cards.length,0);
const ownedOf = c => S.owned[c]||[];
const earnedCount = () => COLS.reduce((s,_,c)=>s+ownedOf(c).length,0);
const colDone = c => ownedOf(c).length>=COLS[c].cards.length;
const curCol = () => { for(let c=0;c<COLS.length;c++) if(!colDone(c)) return c; return -1; };
function cardCost(i){ let k=i; for(const col of COLS){ if(k<col.cards.length) return col.cost; k-=col.cards.length; } return Infinity; }
function starsForCards(n){ let s=0; for(let i=0;i<n;i++) s+=cardCost(i); return s; }
function cardsForStars(st){ let n=0, s=0; while(n<TOTAL_CARDS){ s+=cardCost(n); if(s>st) break; n++; } return n; }
// Rút thẻ ngẫu nhiên chưa có trong bộ hiện tại (thẻ hiếm ra ít hơn), không bao giờ trùng
function grantCard(){
  const c=curCol(); if(c<0) return null;
  const own=ownedOf(c), left=COLS[c].cards.map((cd,i)=>({i,w:RARITY[cd.r].w})).filter(x=>!own.includes(x.i));
  let r=Math.random()*left.reduce((s,x)=>s+x.w,0), pickI=left[left.length-1].i;
  for(const x of left){ r-=x.w; if(r<=0){ pickI=x.i; break; } }
  S.owned[c]=[...own,pickI];
  return {col:c,idx:pickI};
}

// Thẻ thành tích: chỉ nhận được khi đạt mục tiêu học tập
let _ach=null;
function ACH(){
  if(_ach) return _ach;
  const maxBest=()=>Math.max(0,...Object.values(S.best));
  const logicOk=()=>Object.values(S.logic).reduce((s,x)=>s+x.c,0);
  const TC={2:'#868e96',3:'#2b8a3e',4:'#1098ad',5:'#5c7cfa',6:'#7048e8',7:'#c92a2a',8:'#495057',9:'#0c8599'};
  const hero={c:'#1864ab',a:'#f03e3e',h:'#fcc419',aura:'gold'};
  const BOSSES=['mul-boss','div-d2boss','div-d3m','div-final','mul-sboss','div-uboss'];
  const ownedN=()=>Object.values(S.inv||{}).filter(Boolean).length;
  _ach=[
    ...[2,3,4,5,6,7,8,9].map(t=>({id:'t'+t,n:`Bậc Thầy Bảng ${t}`,d:`Thuộc bảng ${t} từ 80% trở lên`,b:'×'+t,prog:()=>mastery(t)+'%',ok:()=>mastery(t)>=80,look:{c:TC[t],a:'#fcc419',acc:['crown','staff']}})),
    ...LEVELS.map((L,i)=>({id:'lv:'+L.id,n:`Hạ Gục ${L.name}`,d:`Thắng màn ${i+1} trong Đại chiến Stickman`,b:'⚔️',ok:()=>lvStars(L)>0,look:L.look})).filter(a=>LEVELS.find(L=>'lv:'+L.id===a.id).boss||['lv:mul-2345','lv:mul-6','lv:mul-7','lv:mul-8','lv:mul-9'].includes(a.id)),
    {id:'divAll',n:'Huyền Thoại Phép Chia',d:`Thắng tất cả ${LEVELS.length} màn Đại chiến Stickman`,b:'➗',prog:()=>`${LEVELS.filter(L=>lvStars(L)>0).length}/${LEVELS.length} màn`,ok:()=>LEVELS.every(L=>lvStars(L)>0),look:Object.assign({acc:['crown','wings','cape','sword','aura']},hero)},
    {id:'boss3',n:'Chiến Thắng Hoàn Hảo',d:'Thắng Chúa Tể Bóng Tối đạt 3 ⭐',b:'👑',ok:()=>S.levels['mul-boss']===3,look:Object.assign({acc:['spiky','cape','sword','aura','crown']},hero)},
    ...[3,7,14,30].map(n=>({id:'st'+n,n:`Chuỗi ${n} Ngày`,d:`Học ${n} ngày liên tiếp`,b:'🔥'+n,prog:()=>`${S.bestStreak||0}/${n} ngày`,ok:()=>(S.bestStreak||0)>=n,look:{c:'#e8590c',a:'#ffd43b',acc:n>=14?['flame','aura','cape']:['flame'],aura:'gold'}})),
    {id:'time15',n:'Tay Nhanh Như Chớp',d:'Đua 60 giây: đúng từ 15 câu',b:'⏱️',prog:()=>`${maxBest()}/15`,ok:()=>maxBest()>=15,look:{c:'#1971c2',h:'#74c0fc',acc:['spiky','bolt']}},
    {id:'time25',n:'Tia Chớp Siêu Tốc',d:'Đua 60 giây: đúng từ 25 câu',b:'⚡',prog:()=>`${maxBest()}/25`,ok:()=>maxBest()>=25,look:Object.assign({acc:['spiky','bolt','aura']},hero)},
    {id:'lg50',n:'Nhà Thông Thái',d:'Thử thách tư duy: đúng tổng cộng 50 câu',b:'🧠',prog:()=>`${logicOk()}/50`,ok:()=>logicOk()>=50,look:{c:'#5f3dc4',a:'#9775fa',acc:['hat','beard','staff']}},
    {id:'lgpro',n:'Bộ Não Siêu Cấp',d:'Thử thách tư duy mức Khó: đúng 8/8 câu',b:'🏆',ok:()=>!!S.logicPerfect,look:{c:'#7048e8',a:'#fcc419',aura:'gold',acc:['halo','wings','staff','aura']}},
    {id:'s1000',n:'Triệu Phú Sao',d:'Tích lũy 1000 ⭐',b:'⭐',prog:()=>`${S.stars}/1000`,ok:()=>S.stars>=1000,look:{c:'#f08c00',a:'#fcc419',aura:'gold',acc:['crown','cape','aura']}},
    // Combo liên tiếp trong Đại chiến
    {id:'cmb5',n:'Combo Khởi Đầu',d:'Đúng liên tiếp 5 câu trong Đại chiến',b:'🔥5',prog:()=>`${S.bestCombo||0}/5`,ok:()=>(S.bestCombo||0)>=5,look:{c:'#e8590c',a:'#ffd43b',aura:'fire',acc:['flame','band']}},
    {id:'cmb10',n:'Combo Mười Đòn',d:'Đúng liên tiếp 10 câu trong Đại chiến',b:'🔥10',prog:()=>`${S.bestCombo||0}/10`,ok:()=>(S.bestCombo||0)>=10,look:{c:'#e8590c',a:'#ffd43b',aura:'fire',acc:['flame','spiky','cape']}},
    {id:'cmb15',n:'Combo Bất Diệt',d:'Đúng liên tiếp 15 câu trong Đại chiến',b:'🔥15',prog:()=>`${S.bestCombo||0}/15`,ok:()=>(S.bestCombo||0)>=15,look:{c:'#d9480f',a:'#ff922b',aura:'orange',acc:['flame','wings','aura']}},
    {id:'cmb20',n:'Combo Vô Song',d:'Đúng liên tiếp 20 câu trong Đại chiến',b:'🔥20',prog:()=>`${S.bestCombo||0}/20`,ok:()=>(S.bestCombo||0)>=20,look:{c:'#d9480f',a:'#fcc419',aura:'gold',acc:['crown','wings','flame','aura']}},
    // Dùng từng kỹ năng 5 lần khi trả lời đúng
    ...SKILLS.map((s,t)=>({id:'sk'+t,n:`Bậc Thầy ${s.n.slice(s.n.indexOf(' ')+1)}`,d:`Dùng ${s.n.slice(s.n.indexOf(' ')+1)} 5 lần`,b:s.n.split(' ')[0],prog:()=>`${(S.skillUse||{})[t]||0}/5`,ok:()=>((S.skillUse||{})[t]||0)>=5,look:{c:['#2b8a3e','#1971c2','#1c7ed6','#e8590c','#f08c00','#0c8599','#7048e8','#495057','#e03131','#d6336c'][t],a:'#fcc419',aura:'gold',acc:['band','cape']}})),
    // Đánh bại trùm
    {id:'bossAll',n:'Diệt Gọn Sáu Trùm',d:'Thắng cả 6 trùm, mỗi thế giới một trùm',b:'👑',prog:()=>`${BOSSES.filter(id=>S.levels[id]>0).length}/6`,ok:()=>BOSSES.every(id=>S.levels[id]>0),look:{c:'#862e9c',a:'#fcc419',aura:'gold',acc:['crown','horns','cape','aura']}},
    // Số màn đã thắng
    {id:'lc10',n:'Người Chinh Phục',d:'Thắng 10 màn Đại chiến Stickman',b:'⚔️10',prog:()=>`${LEVELS.filter(lvStars).length}/10`,ok:()=>LEVELS.filter(lvStars).length>=10,look:{c:'#1971c2',a:'#74c0fc',acc:['band','sword']}},
    {id:'lc30',n:'Đội Quân Bền Bỉ',d:'Thắng 30 màn Đại chiến Stickman',b:'⚔️30',prog:()=>`${LEVELS.filter(lvStars).length}/30`,ok:()=>LEVELS.filter(lvStars).length>=30,look:{c:'#1864ab',a:'#74c0fc',acc:['helmet','sword','cape']}},
    {id:'lc60',n:'Đại Tướng Chinh Chiến',d:'Thắng 60 màn Đại chiến Stickman',b:'⚔️60',prog:()=>`${LEVELS.filter(lvStars).length}/60`,ok:()=>LEVELS.filter(lvStars).length>=60,look:{c:'#1864ab',a:'#ffd43b',aura:'gold',acc:['helmet','lsword','cape','aura']}},
    // Thắng toàn bộ một thế giới
    ...WORLDS.map((W,k)=>{ const [a,b]=worldRange(k); return {id:'wd'+k,n:`Chinh Phục ${W.short}`,d:`Thắng mọi màn của ${W.short}`,b:W.ic,prog:()=>`${LEVELS.slice(a,b).filter(lvStars).length}/${b-a}`,ok:()=>LEVELS.slice(a,b).every(lvStars),look:{c:'#2b8a3e',a:'#fcc419',aura:'gold',acc:['cape','shield','aura']}}; }),
    // Cửa hàng và trang phục
    {id:'shop5',n:'Nhà Sưu Tầm',d:'Mua 5 món trong Cửa hàng',b:'🛒',prog:()=>`${ownedN()}/5`,ok:()=>ownedN()>=5,look:{c:'#5f3dc4',a:'#9775fa',acc:['hat','scarf']}},
    {id:'shop15',n:'Vua Cửa Hàng',d:'Mua 15 món trong Cửa hàng',b:'🛍️',prog:()=>`${ownedN()}/15`,ok:()=>ownedN()>=15,look:{c:'#5f3dc4',a:'#fcc419',aura:'violet',acc:['hat','scarf','aura']}},
    {id:'skin1',n:'Thay Đồ Mới',d:'Mặc một bộ trang phục khác',b:'🎨',ok:()=>S.skin>0,look:{c:'#c2255c',a:'#faa2c1',acc:['mask','scarf']}},
    // Cấp bậc và học đều
    {id:'rankTop',n:'Đỉnh Cao Cấp Bậc',d:`Đạt cấp bậc cao nhất (${RANKS[RANKS.length-1].n})`,b:'👑',prog:()=>`${rankIdx()+1}/${RANKS.length}`,ok:()=>rankIdx()===RANKS.length-1,look:{c:'#c2255c',a:'#faa2c1',aura:'magenta',acc:['crown','halo','wings','aura']}},
    {id:'st60',n:'Chuỗi 60 Ngày',d:'Học 60 ngày liên tiếp',b:'🔥60',prog:()=>`${S.bestStreak||0}/60`,ok:()=>(S.bestStreak||0)>=60,look:{c:'#e8590c',a:'#ffd43b',aura:'gold',acc:['flame','wings','cape','aura']}},
    {id:'s3000',n:'Tỷ Phú Sao',d:'Tích lũy 3000 ⭐',b:'🌟',prog:()=>`${S.stars}/3000`,ok:()=>S.stars>=3000,look:{c:'#f08c00',a:'#ffec99',aura:'gold',acc:['crown','halo','cape','aura','bolt']}},
  ];
  return _ach;
}
function checkAch(){
  for(const a of ACH()) if(!S.ach[a.id] && a.ok()){ S.ach[a.id]=Date.now(); pending.push({ach:a.id}); }
  save();
}

let pending=[];
function addStars(n){
  const oldRank=rankIdx();
  S.stars+=n;
  const target=cardsForStars(S.stars);
  while(earnedCount()<target){
    const g=grantCard(); if(!g) break;
    pending.push({card:g});
    if(colDone(g.col)) pending.push({done:g.col});
  }
  if(rankIdx()>oldRank) pending.unshift({rank:rankIdx()});
  save(); updateTop(); anim('#starPill','starbump');
}
function addCoins(n){ if(n<=0) return; S.coins=(S.coins||0)+n; if(G) G.coins=(G.coins||0)+n; save(); updateTop(); anim('#coinPill','starbump'); }
function updateTop(){ $('#starPill').textContent='⭐ '+S.stars; $('#coinPill').textContent='🪙 '+(S.coins||0); $('#sndBtn').textContent=S.sound?'🔊':'🔇'; $('#bIcon').innerHTML=heroSVG(); }
function cardTile(cd,own,label,sub,showName){
  return `<div class="cardS r${cd.r||0}${own?'':' no'}">${cd.b?`<span class="cbadge">${cd.b}</span>`:''}${stick(cd)}<div>${own||showName?label:'???'}</div>${sub?`<div class="csub">${sub}</div>`:''}</div>`;
}
const nextBtn = t => `<button class="btn green big" onclick="closeModal();setTimeout(showPendingStickers,300)">${t||'Yeah! 🎉'}</button>`;
function showPendingStickers(){
  if(!pending.length) return;
  const p=pending.shift();
  if(p.rank!=null){ SFX.win(); confetti(30);
    showModal(`<h2>⚡ LÊN CẤP! ⚡</h2><div class="bigS">${heroSVG('win')}</div>
      <h2>${esc(nick())} đã trở thành<br><span style="color:#e03131">${RANKS[p.rank].n}</span>!</h2>${nextBtn()}`); }
  else if(p.card){ SFX.flip();
    showModal(`<h2>🎁 Rương thẻ chiến binh!</h2><div class="chest" id="chest" onclick="openChest(${p.card.col},${p.card.idx})">🎁</div>
      <p style="font-size:19px;font-weight:800">Bấm vào rương để mở!</p>`); }
  else if(p.done!=null){ SFX.win(); confetti(60); const nx=COLS[p.done+1];
    showModal(`<h2>🏆 HOÀN THÀNH BỘ<br>"${COLS[p.done].name}"!</h2><div class="bigS">${stick(Object.assign({pose:'win',aura:'gold'},SKINS[p.done+1],{acc:['crown','cape','aura']}))}</div>
      <p style="font-size:18px;font-weight:700">🎨 Mở khóa trang phục mới: <b style="color:#e03131">${SKINS[p.done+1].n}</b><br>(Vào 🏆 Thành tích để thay đồ)</p>
      ${nx?`<p style="font-size:18px;font-weight:700">🔓 Mở khóa bộ sưu tập mới: ${nx.icon} <b>${nx.name}</b></p>`:'<p style="font-size:18px;font-weight:800">👑 Con đã sưu tầm ĐỦ TẤT CẢ các bộ thẻ!</p>'}${nextBtn()}`); }
  else if(p.ach){ SFX.win(); confetti(40); const a=ACH().find(x=>x.id===p.ach);
    showModal(`<h2>🏅 THẺ THÀNH TÍCH MỚI!</h2><div class="bigS">${stick(Object.assign({pose:'win'},a.look))}</div>
      <h2 style="color:#e67700">${a.b} ${a.n}</h2><p style="font-size:18px;font-weight:700">${a.d}</p>${nextBtn()}`); }
}
function openChest(c,i){
  const el=$('#chest'); if(!el||el.dataset.open) return; el.dataset.open=1;
  anim(el,'shakeC'); SFX.hit();
  setTimeout(()=>{
    const cd=COLS[c].cards[i], rr=RARITY[cd.r];
    if(cd.r>=2){ SFX.win(); confetti(cd.r===3?70:35); } else SFX.ok();
    showModal(`<div class="rar r${cd.r}">${'★'.repeat(cd.r+1)} ${rr.n.toUpperCase()} ${'★'.repeat(cd.r+1)}</div>
      <div class="bigS cardBig r${cd.r}">${stick(Object.assign({},cd,{pose:'win'}))}</div>
      <h2 style="color:#5f3dc4;margin-bottom:4px">${cd.n}</h2>
      <p style="font-size:16px;font-weight:700;margin-top:0">${COLS[c].icon} Bộ "${COLS[c].name}": ${ownedOf(c).length}/${COLS[c].cards.length} thẻ</p>${nextBtn()}`);
  },650);
}

// ================== ĐIỀU HƯỚNG ==================
let G=null; // trò chơi hiện tại
let readTimer=null;
function show(id){
  document.querySelectorAll('.screen').forEach(s=>s.classList.remove('active'));
  $('#'+id).classList.add('active'); window.scrollTo(0,0);
}
function stopAll(){
  if(G){ clearInterval(G.timer); clearInterval(G.tick); if(G.arena) G.arena.stop(); }
  G=null; clearTimeout(readTimer); readTimer=null;
  if('speechSynthesis' in window) speechSynthesis.cancel();
  sessionEnd();
}
function later(fn,ms){ const g=G; setTimeout(()=>{ if(G===g) fn(); },ms); }
function goHome(){ stopAll(); renderHome(); show('home'); }
function quit(){ goHome(); }
function showModal(html){ $('#mbox').innerHTML=html; $('#modal').classList.add('on'); }
function closeModal(){ $('#modal').classList.remove('on'); }

function renderHome(){
  const weak=[6,7,8,9].sort((x,y)=>mastery(x)-mastery(y))[0], N=esc(nick());
  const msgs=[
    `Chào <b>${N}</b>! Hôm nay mình chinh phục <b>bảng ${weak}</b> nhé! 💪`,
    `${N} ơi, cùng hạ gục <b>Chúa Tể Bóng Tối</b> nào! ⚔️`,
    `Mỗi ngày 10 phút, ${N} sẽ thuộc cửu chương nhanh như tia chớp! ⚡`,
    `Bí kíp: <b>7 × 8 = 56</b> — nhớ dãy 5, 6, 7, 8 nhé! 😉`,
    `Bí kíp: <b>9 × 6 = 54</b> — 5 + 4 = 9. Bảng 9 tổng các chữ số luôn bằng 9! ✨`,
    `Trả lời đúng 3 câu liên tiếp để tung <b>Chưởng Tia Chớp</b>! ⚡`
  ];
  $('#greet').innerHTML=pick(msgs);
  $('#homeHero').innerHTML=heroSVG();
  $('#nickTxt').innerHTML=`⚡ ${N.toUpperCase()} ⚡`;
  const ri=rankIdx(), R=RANKS[ri], NR=RANKS[ri+1];
  $('#rankTxt').textContent=`${esc(S.name||'Gia Huy')} • Cấp ${ri+1}: ${R.n}`;
  if(NR){ $('#rankNext').textContent=`⬆️ Còn ${NR.min-S.stars} ⭐ để lên cấp "${NR.n}"`; $('#rankBar').style.width=((S.stars-R.min)/(NR.min-R.min)*100)+'%'; }
  else { $('#rankNext').textContent=`👑 Đã đạt cấp cao nhất: ${R.n.toUpperCase()}!`; $('#rankBar').style.width='100%'; }
  const cc=curCol();
  if(cc<0){ $('#giftTxt').textContent='👑 Đã sưu tầm đủ tất cả các bộ thẻ chiến binh! Siêu quá!'; $('#giftBar').style.width='100%'; }
  else { const n=earnedCount(), lo=starsForCards(n), hi=starsForCards(n+1), col=`Bộ ${COLS[cc].icon} ${COLS[cc].name}: ${ownedOf(cc).length}/${COLS[cc].cards.length}`;
    // Sao có thể đã vượt mốc (ví dụ sau khi khôi phục): thẻ sẽ được cấp ở lần nhận ⭐ tiếp theo
    if(S.stars>=hi){ $('#giftTxt').textContent=`🎁 Đã đủ sao cho rương thẻ mới, sẽ mở ở lần nhận ⭐ tiếp theo • ${col}`; $('#giftBar').style.width='100%'; }
    else { $('#giftTxt').textContent=`🎁 Còn ${hi-S.stars} ⭐ để mở rương thẻ • ${col}`;
      $('#giftBar').style.width=Math.max(0,Math.min(100,(S.stars-lo)/(hi-lo)*100))+'%'; } }
}

// ================== CHỌN BẢNG ==================
let pickMode='quiz', sel=[...S.sel];
const MODE_TITLE={quiz:'🎯 Đố vui',time:'⏱️ Đua 60 giây',match:'🃏 Lật thẻ'};
function openPick(mode,preset){
  stopAll(); pickMode=mode; if(preset) sel=[...preset];
  $('#pickTitle').textContent=MODE_TITLE[mode];
  renderChips(); show('pick');
}
function renderChips(){
  const box=$('#chips'); box.innerHTML='';
  for(let t=2;t<=9;t++){
    const b=document.createElement('button');
    b.className='chip'+(sel.includes(t)?' on':'')+(t>=6?' hot':'');
    b.innerHTML=`× ${t}<span class="m">thuộc ${mastery(t)}%</span>`;
    b.onclick=()=>{ sel = sel.includes(t) ? sel.filter(x=>x!==t) : [...sel,t].sort(); SFX.key(); renderChips(); };
    box.appendChild(b);
  }
  $('#startBtn').disabled=!sel.length;
}
function quickSel(arr){ sel=[...arr]; renderChips(); }
function startPicked(){
  if(!sel.length) return;
  S.sel=[...sel]; save();
  if(pickMode==='quiz') startQuiz([...sel]);
  else if(pickMode==='time') startTime([...sel]);
  else startMatch([...sel]);
}

// ================== KẾT QUẢ ==================
function showResult({rating,title,text,btns,mascot}){
  const rs=$('#rStars'); rs.innerHTML='';
  for(let i=0;i<3;i++){ const s=document.createElement('span'); s.textContent='⭐'; if(i>=rating) s.className='off'; s.style.animationDelay=(i*.25)+'s'; rs.appendChild(s); }
  $('#rMascot').innerHTML=mascot||heroSVG(rating>=1?'win':'idle');
  $('#rTitle').innerHTML=title; $('#rText').innerHTML=text;
  const bx=$('#rBtns'); bx.innerHTML='';
  (btns||[]).concat([{t:'Về nhà 🏠',c:'gray',f:goHome}]).forEach(b=>{
    const e=document.createElement('button'); e.className='btn '+(b.c||''); e.innerHTML=b.t; e.onclick=b.f; bx.appendChild(e);
  });
  show('result');
  if(rating>=2){ SFX.win(); confetti(); } else if(rating===0) SFX.lose();
  checkAch();
  setTimeout(showPendingStickers,1200);
}
const TITLES=['Không sao, mình luyện tiếp nhé! 🌱','Khá lắm, cố thêm chút nữa! 💪','Giỏi lắm! 👏','Nhanh như tia chớp! ⚡'];

function renderChoices(q,cb){
  const box=$('#answers'); box.innerHTML=''; box.classList.remove('locked');
  choices(q).forEach((v,i)=>{ const b=document.createElement('button'); b.className='abtn c'+i; b.textContent=v; b.onclick=()=>cb(v,b); box.appendChild(b); });
}
function markRight(ans){ $('#answers').classList.add('locked'); document.querySelectorAll('#answers .abtn').forEach(b=>{ if(+b.textContent.replace(/\D/g,'')===ans) b.classList.add('right'); }); }
function showNext(fn,label='Tiếp tục ➜'){
  const b=document.createElement('button'); b.className='btn green'; b.style.marginTop='10px'; b.innerHTML=label;
  b.onclick=()=>{ b.disabled=true; fn(); }; $('#fb').appendChild(b);
}
function wrongBox(q,prefix=''){
  return `${prefix}<span style="color:#2b8a3e">${q.a} × ${q.b} = ${q.a*q.b}</span><div class="hint">💡 ${hintFor(q.a,q.b)}</div>`;
}
function nextFact(tables){
  const i=G.queue.findIndex(x=>x.at<=G.count);
  const f = i>=0 ? G.queue.splice(i,1)[0] : pickFact(tables,G.last,G.only);
  G.last=f.a+'x'+f.b; G.count++;
  return f;
}

// ================== CHẾ ĐỘ ĐỐ VUI ==================
function startQuiz(tables,only){
  stopAll();
  G={mode:'quiz',tables,only:only||null,count:0,done:0,total:10,score:0,streak:0,best:0,earned:0,queue:[],last:null,lock:false,extra:0};
  if(only) sessionStart('review',only.map(f=>f.a+'×'+f.b).join(', '));
  else sessionStart('quiz','Bảng '+tables.join(', '));
  $('#play').innerHTML=`
    <div class="hud"><button class="iconbtn" onclick="quit()">✖</button><div class="bar"><div id="prog"></div></div><div class="pill" id="cnt">1/10</div><div class="pill" id="streak">🔥 0</div></div>
    <div class="mrow"><div class="mascot sm" id="mas">${heroSVG()}</div><div class="bubble" id="bub">${esc(nick())} ơi, chọn đáp án đúng nhé!</div></div>
    <div class="card qcard"><div id="qText" class="qtext"></div><div id="fb" class="feedback"></div></div>
    <div id="answers" class="answers"></div>`;
  show('play'); nextQuiz();
}
function nextQuiz(){
  // câu sai sẽ được hỏi lại; nếu còn câu cần ôn thì thêm tối đa 3 câu
  if(G.done>=G.total){
    if(G.queue.length && G.extra<3){ G.total++; G.extra++; G.queue.forEach(x=>x.at=0); }
    else return endQuiz();
  }
  const f=nextFact(G.tables);
  G.q=makeQ(f.a,f.b,true); G.lock=false;
  $('#prog').style.width=(G.done/G.total*100)+'%';
  $('#cnt').textContent=(G.done+1)+'/'+G.total;
  $('#qText').innerHTML=G.q.html; $('#fb').innerHTML='';
  renderChoices(G.q,onQuiz);
}
function onQuiz(v,btn){
  if(G.lock) return; G.lock=true;
  const q=G.q, ok=v===q.ans;
  record(q.a,q.b,ok); fillQ(q); G.done++;
  if(ok){
    btn.classList.add('right'); $('#answers').classList.add('locked');
    G.score++; G.streak++; G.best=Math.max(G.best,G.streak);
    let st=1; if(G.streak%5===0){ st+=2; toast('🔥 Chuỗi '+G.streak+' câu! +2 ⭐'); }
    G.earned+=st; addStars(st); flyStar(btn);
    SFX.ok(); sayFact(q.a,q.b); bubble(pick(PRAISE)); heroPose('#mas','win',900);
    later(nextQuiz,1200);
  } else {
    btn.classList.add('wrong'); markRight(q.ans); G.streak=0;
    SFX.bad(); bubble(pick(CHEER)); sayFact(q.a,q.b); heroPose('#mas','hurt',900);
    $('#fb').innerHTML=wrongBox(q);
    G.queue.push({a:q.a,b:q.b,at:G.count+2});
    showNext(nextQuiz);
  }
  $('#streak').textContent='🔥 '+G.streak;
}
function endQuiz(){
  const tables=G.tables, only=G.only, pct=G.score/G.total;
  const r = pct>=.9?3 : pct>=.7?2 : pct>=.4?1 : 0;
  const bonus = r===3?3:0; if(bonus) addStars(bonus);
  const text=`Đúng <b>${G.score}/${G.total}</b> câu • Chuỗi dài nhất 🔥${G.best}<br>Nhận được <b>${G.earned+bonus} ⭐</b>`;
  setResult(`${G.score}/${G.total} câu đúng`);
  stopAll();
  showResult({rating:r,title:TITLES[r],text,btns:[{t:'Chơi lại 🔁',c:'green',f:()=>startQuiz(tables,only)}]});
}

// ================== CHẾ ĐỘ ĐẠI CHIẾN STICKMAN ==================
// ---------- Bài tập phép chia lớp 3: số có 2, 3 chữ số chia cho số có 1 chữ số ----------
const fmtQR = (q,r) => r ? `${q} dư ${r}` : `${q}`;
// Chia theo cách "đặt tính" của sách giáo khoa: lần lượt từ trái sang phải
function divSteps(a,b){
  const ds=String(a).split('').map(Number), lines=[];
  let cur=0, q='', started=false;
  ds.forEach((d,i)=>{
    cur=cur*10+d;
    if(!started && cur<b && i<ds.length-1) return;
    const qd=Math.floor(cur/b), m=qd*b, rem=cur-m;
    const head = !started
      ? (i===0 ? `<b>${cur}</b> chia ${b} được <b>${qd}</b>, viết ${qd}` : `${ds[0]} không chia được cho ${b}, lấy <b>${cur}</b>; ${cur} chia ${b} được <b>${qd}</b>, viết ${qd}`)
      : `Hạ ${d}, được <b>${cur}</b>; ${cur} chia ${b} được <b>${qd}</b>, viết ${qd}`;
    lines.push(`${head}; ${qd} nhân ${b} bằng ${m}; ${cur} trừ ${m} bằng ${rem}.`);
    cur=rem; q+=qd; started=true;
  });
  return {q:+q, r:cur, lines};
}
function divSol(a,b){
  const {q,r,lines}=divSteps(a,b);
  return `📝 <b>Đặt tính rồi tính</b> (chia lần lượt từ trái sang phải):<br>${lines.map(l=>'• '+l).join('<br>')}<br>Vậy ${a} : ${b} = <b>${fmtQR(q,r)}</b><br>✅ Thử lại: ${q} × ${b}${r?` + ${r}`:''} = ${a}`;
}
// Đáp án nhiễu là các lỗi bé hay mắc: quên số dư, số dư lớn hơn số chia, bỏ sót chữ số 0 ở thương
function qrOpts(q,r,b,f=fmtQR){
  const ans=f(q,r), traps=[], others=[];
  if(r>0) traps.push(f(q,0));
  if(q>0) traps.push(f(q-1,r+b));
  const s=String(q); if(s.length>1 && s.slice(1).includes('0')){ const dz=+s.replace(/0/g,''); if(dz&&dz!==q) traps.push(f(dz,r)); }
  others.push(f(q+1,r), f(Math.max(0,q-1),r), f(q,r+1<b?r+1:Math.max(0,r-1)), f(q+10,r), f(q+2,r));
  const set=new Set();
  for(const x of shuffle(traps).slice(0,2).concat(shuffle(others))){ if(set.size>=3) break; if(x!==ans) set.add(x); }
  return shuffle([ans,...set]);
}
function numVi3(n){
  if(n<=100) return numVi(n);
  const h=Math.floor(n/100), t=n%100, s=NW[h]+' trăm';
  return t===0 ? s : t<10 ? s+' linh '+NW[t] : s+' '+numVi(t);
}
function mkDiv(a,b){
  const {q,r}=divSteps(a,b);
  return {html:`${a} : ${b} = <span class="q">?</span>`, ans:fmtQR(q,r), fill:fmtQR(q,r), opts:qrOpts(q,r,b), sol:divSol(a,b), a, b, q, r,
    say:`${numVi3(a)} chia ${numVi(b)} bằng ${numVi3(q)}${r?' dư '+numVi(r):''}`};
}
const strOpts = (ans,traps) => numOpts(ans,traps).map(String);
const DT={
  t(){ const b=rand(2,9), q=rand(2,9); return mkDiv(b*q,b); },
  t69(){ const b=rand(6,9), q=rand(2,9); return mkDiv(b*q,b); },
  tr(){ const b=rand(3,9), q=rand(2,9), r=rand(1,b-1); return mkDiv(b*q+r,b); },
  d2a(){ let b,q; do{ b=rand(2,4); const m=Math.floor(9/b); q=rand(1,m)*10+rand(0,m); }while(q*b>99); return mkDiv(q*b,b); },
  d2b(){ let b,a; do{ b=rand(2,8); a=b*rand(10,Math.floor(99/b)); }while(Math.floor(a/10)%b===0); return mkDiv(a,b); },
  d2r(){ let b,a; do{ b=rand(2,9); a=b*rand(10,40)+rand(1,b-1); }while(a>99); return mkDiv(a,b); },
  d2m(){ return DT[pick(['d2a','d2b','d2r','d2r'])](); },
  d2rem(){
    const p=DT[pick(['d2b','d2r','d2r','tr'])](), b=p.b;
    const o=new Set([p.r]); o.add(b); for(const x of shuffle([...Array(b).keys()])){ if(o.size>=4) break; o.add(x); } let k=b+1; while(o.size<4) o.add(k++);
    return {html:`${p.a} : ${p.b} → dư <span class="q">?</span>`, ans:String(p.r), fill:String(p.r), opts:shuffle([...o].map(String)),
      sol:`${divSol(p.a,p.b)}<br>Số dư là <b>${p.r}</b> (số dư luôn <b>bé hơn</b> số chia ${b}).`, say:p.say};
  },
  d2boss(){ return DT[pick(['d2b','d2r','d2r','tr','d2rem'])](); },
  d3a(){ let b,q; do{ b=rand(2,4); const m=Math.floor(9/b); q=rand(1,m)*100+rand(0,m)*10+rand(0,m); }while(q*b>999||String(q).slice(1).includes('0')); return mkDiv(q*b,b); },
  d3b(){ let b,q; do{ b=rand(2,8); q=rand(100,Math.floor(999/b)); }while(String(q).includes('0')); return mkDiv(q*b,b); },
  d3c(){ const b=rand(3,9), q=rand(Math.ceil(100/b),99); return mkDiv(q*b,b); },
  d3z(){ let b,q; do{ b=rand(2,9); const h=rand(1,Math.max(1,Math.floor(9/b))); q = Math.random()<.6 ? h*100+rand(1,9) : h*100+rand(1,9)*10; }while(q*b>999); return mkDiv(q*b,b); },
  d3r(){ let b,q,r; do{ b=rand(2,9); q=rand(100,Math.floor(998/b)); r=rand(1,b-1); }while(q*b+r>999||q<100); return mkDiv(q*b+r,b); },
  d3cr(){ let b,q,r; do{ b=rand(3,9); q=rand(Math.ceil(100/b),99); r=rand(1,b-1); }while(q*b+r<100); return mkDiv(q*b+r,b); },
  d3zr(){ let b,q,r; do{ b=rand(2,9); q=rand(1,Math.max(1,Math.floor(9/b)))*100+rand(1,9); r=rand(1,b-1); }while(q*b+r>999); return mkDiv(q*b+r,b); },
  d3m(){ return DT[pick(['d3b','d3c','d3z','d3r','d3cr','d3zr'])](); },
  findx(){
    const t=rand(0,2), b=rand(2,9);
    if(t===0){ const q=rand(Math.ceil(100/b),Math.floor(999/b)), x=q*b;
      return {small:true, html:`<span class="q">x</span> : ${b} = ${q}`, ans:String(x), fill:String(x), opts:strOpts(x,[q+b, x+b, x-b]),
        sol:`Muốn tìm <b>số bị chia</b>, ta lấy thương nhân với số chia:<br>x = ${q} × ${b} = <b>${x}</b>`}; }
    if(t===1){ const q=rand(Math.ceil(100/b),Math.floor(999/b)), a=q*b;
      return {small:true, html:`${a} : <span class="q">x</span> = ${q}`, ans:String(b), fill:String(b), opts:strOpts(b,[b+1,b-1,b+2]),
        sol:`Muốn tìm <b>số chia</b>, ta lấy số bị chia chia cho thương:<br>x = ${a} : ${q} = <b>${b}</b><br>(Thử lại: ${q} × ${b} = ${a})`}; }
    const q=rand(Math.ceil(100/b),Math.floor(999/b)), a=q*b;
    return {small:true, html:`<span class="q">x</span> × ${b} = ${a}`, ans:String(q), fill:String(q), opts:strOpts(q,[q+1,q-1,q+10,a-b]),
      sol:`Muốn tìm <b>thừa số chưa biết</b>, ta lấy tích chia cho thừa số đã biết: x = ${a} : ${b}<br>${divSol(a,b)}`};
  },
  word(){
    const t=rand(0,4); let text, ans, opts, sol;
    if(t===0){ const b=rand(2,9), q=rand(12,Math.floor(999/b)), a=q*b;
      text=`Có ${a} quả cam xếp đều vào ${b} thùng. Hỏi mỗi thùng có bao nhiêu quả cam?`; ans=String(q); opts=strOpts(q,[q+1,q-1,a-b]);
      sol=`Mỗi thùng có: ${a} : ${b} = <b>${q}</b> (quả cam)<br>${divSol(a,b)}`; }
    else if(t===1){ const b=rand(4,9); let a; do{ a=rand(20,99); }while(a%b===0); const q=Math.floor(a/b), r=a%b;
      text=`Có ${a} bạn đi tham quan, mỗi xe chở được ${b} bạn. Hỏi cần <b>ít nhất</b> bao nhiêu xe để chở hết các bạn?`; ans=String(q+1); opts=strOpts(q+1,[q,q+2]);
      sol=`${a} : ${b} = ${q} (dư ${r})<br>${q} xe chở được ${q*b} bạn, còn ${r} bạn cần thêm 1 xe nữa.<br>Cần ít nhất: ${q} + 1 = <b>${q+1}</b> xe`; }
    else if(t===2){ const b=rand(3,9); let a; do{ a=rand(50,300); }while(a%b===0); const q=Math.floor(a/b), r=a%b, f=(x,y)=>`${x} bộ, thừa ${y}m`;
      text=`Có ${a}m vải, mỗi bộ quần áo may hết ${b}m. Hỏi may được nhiều nhất bao nhiêu bộ và còn thừa mấy mét vải?`; ans=f(q,r); opts=qrOpts(q,r,b,f);
      sol=`${divSol(a,b)}<br>Vậy may được <b>${q} bộ</b>, còn thừa <b>${r}m</b> vải.`; }
    else if(t===3){ const b=rand(4,9); let a; do{ a=rand(100,300); }while(a%b===0); const q=Math.floor(a/b), r=a%b;
      text=`Quyển truyện có ${a} trang. Mỗi ngày Huy đọc ${b} trang. Hỏi cần <b>ít nhất</b> bao nhiêu ngày để đọc hết quyển truyện?`; ans=String(q+1); opts=strOpts(q+1,[q,q+2]);
      sol=`${a} : ${b} = ${q} (dư ${r})<br>Đọc ${q} ngày còn thiếu ${r} trang, cần thêm 1 ngày nữa: ${q} + 1 = <b>${q+1}</b> ngày`; }
    else { const b=rand(2,9), q=rand(11,Math.floor(999/b)), a=q*b;
      text=`Đàn gà có ${a} con, trong đó <b>1/${b}</b> số gà là gà trống. Hỏi có bao nhiêu con gà trống?`; ans=String(q); opts=strOpts(q,[a-q, q+b]);
      sol=`1/${b} của ${a} là: ${a} : ${b} = <b>${q}</b> (con)<br>${divSol(a,b)}`; }
    return {small:true, word:true, html:text, ans, fill:null, opts, sol};
  },
  check(){
    const b=rand(3,9);
    if(Math.random()<.4){ const q=rand(20,Math.floor(990/b)), r=rand(1,b-1), a=q*b+r;
      return {small:true, html:`Một số chia cho ${b} được ${q}, dư ${r}. Số đó là bao nhiêu?`, ans:String(a), opts:strOpts(a,[q*b, q*b-r, a+b]),
        sol:`<b>Số bị chia = thương × số chia + số dư</b><br>${q} × ${b} + ${r} = ${q*b} + ${r} = <b>${a}</b>`}; }
    const p=DT[pick(['d3r','d3zr','d3cr','d3b'])](), ok=Math.random()<.5;
    let shown=p.ans, why='';
    if(!ok){
      const w=[]; if(p.q>0) w.push([fmtQR(p.q-1,p.r+p.b),`Số dư ${p.r+p.b} <b>không được lớn hơn hoặc bằng</b> số chia ${p.b}.`]);
      w.push([fmtQR(p.q+1,p.r),`Thử lại: ${p.q+1} × ${p.b}${p.r?` + ${p.r}`:''} = ${(p.q+1)*p.b+p.r}, không bằng ${p.a}.`]);
      if(p.r>0) w.push([fmtQR(p.q,0),`Phép chia này còn <b>dư ${p.r}</b>, không phải chia hết.`]);
      const s=String(p.q); if(s.slice(1).includes('0')) w.push([fmtQR(+s.replace(/0/g,''),p.r),'Thương bị <b>bỏ sót chữ số 0</b>.']);
      [shown,why]=pick(w);
    }
    return {small:true, html:`Phép chia sau <b>đúng hay sai</b>?<br><span style="font-size:1.5em;color:#364fc7">${p.a} : ${p.b} = ${shown}</span>`,
      ans:ok?'Đúng ✔':'Sai ✘', opts:['Đúng ✔','Sai ✘'], sol:`${ok?'Phép chia <b>ĐÚNG</b>.':`Phép chia <b>SAI</b>. ${why}`}<br>${p.sol}`};
  },
  final(){ return DT[pick(['d3r','d3zr','d3cr','d3z','findx','word','check'])](); },
};

const lvDesc = L => L.div ? L.desc : 'Bảng '+L.tables.join(', ');
const enemySVG = (L,pose='idle') => stick(Object.assign({flip:true,pose},L.look));
const lvStars = L => S.levels[L.id]||0;
// Màn đã thắng và mọi màn nằm trước màn xa nhất đã thắng luôn mở, nên màn mới chèn vào giữa không bị khóa
const lastWon = () => LEVELS.reduce((r,L,i)=>lvStars(L)?i:r,-1);
const unlocked = i => !!S.unlockAll || i===0 || i<=lastWon() || lvStars(LEVELS[i-1])>0;
const worldOf = i => WORLDS.reduce((r,w,k)=>i>=w.from?k:r,0);
const worldRange = k => [WORLDS[k].from, k+1<WORLDS.length?WORLDS[k+1].from:LEVELS.length];
// Màn bé đang chơi tới: màn ngay sau màn đã thắng xa nhất
const curLevel = () => {
  const last=lastWon();
  if(last+1<LEVELS.length) return last+1;
  const i=LEVELS.findIndex((L,k)=>unlocked(k)&&!lvStars(L)); return i<0?LEVELS.length-1:i;
};
let mapW=null, mapWalk=null;
const MAP_TOP=150, MAP_ROW=140;
function mapPos(k,n){ return {x:k===n-1?50:50+30*Math.sin(k*Math.PI/2), y:MAP_TOP+k*MAP_ROW+(k===n-1?20:0)}; }
function openMap(w){
  stopAll();
  if(w!=null) mapW=w; else if(mapW==null) mapW=worldOf(curLevel());
  const W=WORLDS[mapW], [a,b]=worldRange(mapW), n=b-a, cur=curLevel();
  $('#wtabs').innerHTML=WORLDS.map((x,k)=>{ const [p,q]=worldRange(k), done=LEVELS.slice(p,q).filter(lvStars).length, lk=!unlocked(p);
    return `<button class="wtab${k===mapW?' on':''}${lk?' lock':''}" onclick="mapTab(${k})"><span class="ic">${lk?'🔒':x.ic}</span>${x.short}<small>${done}/${q-p} màn</small></button>`; }).join('');
  const P=LEVELS.slice(a,b).map((_,k)=>mapPos(k,n)), H=P[n-1].y+110;
  const seg=(p1,p2)=>{ const my=(p1.y+p2.y)/2; return `M${p1.x} ${p1.y}C${p1.x} ${my} ${p2.x} ${my} ${p2.x} ${p2.y}`; };
  const start={x:50,y:MAP_TOP-62};
  const all=seg(start,P[0])+P.slice(1).map((p,k)=>seg(P[k],p)).join('');
  const gold=P.slice(1).map((p,k)=>lvStars(LEVELS[a+k])?seg(P[k],p):'').join('');
  const ns='vector-effect="non-scaling-stroke" fill="none" stroke-linecap="round"';
  let h=`<div class="wmap" style="height:${H}px;background:${W.map.bg}">
    <svg class="road" viewBox="0 0 100 ${H}" preserveAspectRatio="none" aria-hidden="true">
      <path d="${all}" stroke="rgba(0,0,0,.12)" stroke-width="30" ${ns} transform="translate(0 5)"/>
      <path d="${all}" stroke="${W.map.road}" stroke-width="26" ${ns}/>
      <path d="${all}" stroke="rgba(255,255,255,.6)" stroke-width="4" stroke-dasharray="4 14" ${ns}/>
      ${gold?`<path d="${gold}" stroke="#fcc419" stroke-width="8" ${ns}/>`:''}
    </svg>
    <div class="whead"><b>${W.n}</b><small>${W.d}</small></div>
    <div class="mflag" style="left:50%;top:${start.y}px">🚩 Xuất phát</div>
    <div class="deco castle" style="left:82%;top:${P[n-1].y-10}px">🏰</div>`;
  P.forEach((p,k)=>{
    if(k===n-1) return;
    const side=p.x>50?16:p.x<50?84:(k%4===0?14:86);
    h+=`<div class="deco" style="left:${side}%;top:${p.y+MAP_ROW/2}px">${W.map.deco[(k+mapW)%W.map.deco.length]}</div>`;
  });
  P.forEach((p,k)=>{
    const i=a+k, L=LEVELS[i], st=lvStars(L), lk=!unlocked(i), boss=k===n-1;
    const cls='node'+(boss?' boss':'')+(lk?' lock':'')+(st?' done':'')+(i===cur&&!lk&&!st?' cur':'');
    const r=boss?55:40;
    h+=`<button class="${cls}" style="left:${p.x}%;top:${p.y}px;background:${L.bg}" aria-label="Màn ${i+1}: ${L.name}" onclick="mapNode(${i})">
        <span class="nimg">${lk?'🔒':enemySVG(L)}</span><span class="nnum">${boss?'👑':i+1}</span></button>
      <div class="nlbl" style="left:${p.x}%;top:${p.y+r+6}px">${boss?'TRÙM: ':''}${L.name}<div class="st">${'⭐'.repeat(st)}<i>${'⭐'.repeat(3-st)}</i></div></div>`;
  });
  const heroAt=i=>{ const p=P[i-a]; return `left:calc(${p.x}% ${p.x>50?'-':'+'} 62px);top:${p.y+30}px`; };
  const hi=cur>=a&&cur<b?cur:(cur>=b?b-1:null);
  const walk=mapWalk!=null&&mapWalk===hi&&mapWalk-1>=a; mapWalk=null;
  if(hi!=null) h+=`<div class="mhero" id="mhero" style="${heroAt(walk?hi-1:hi)}">${heroSVG()}</div>`;
  $('#wmap').innerHTML=h+'</div>';
  show('map');
  const node=$('#wmap .node.cur')||$('#wmap .node.boss.done');
  if(node && node.getBoundingClientRect().bottom>window.innerHeight) node.scrollIntoView({block:'center'});
  if(walk) setTimeout(()=>{ const m=$('#mhero'); if(m){ m.style.cssText=heroAt(hi); SFX.ok(); } },400);
}
function mapTab(k){
  if(!unlocked(WORLDS[k].from)){ SFX.bad(); toast(`🔒 Đánh bại trùm ${LEVELS[WORLDS[k].from-1].name} để mở thế giới này!`); return; }
  openMap(k);
}
function mapNode(i){
  const L=LEVELS[i], st=lvStars(L);
  if(!unlocked(i)){ SFX.bad(); toast(`🔒 Thắng màn ${i}: ${LEVELS[i-1].name} để mở khóa!`); return; }
  showModal(`<div class="minfo center">${L.boss?'<span class="tagB">👑 TRÙM</span>':''}
    <div class="monE">${enemySVG(L)}</div>
    <h2>Màn ${i+1}: ${L.name}</h2>
    <p>${lvDesc(L)}</p><p>❤️ ${enemyHp(i)} máu • ⏱️ ${L.time} giây/câu</p>
    <div style="font-size:28px">${'⭐'.repeat(st)}<span style="opacity:.25">${'⭐'.repeat(3-st)}</span></div>
    <div class="row"><button class="btn gray" onclick="closeModal()">Để sau</button><button class="btn green big" onclick="closeModal();startBattle(${i})">Chiến! ⚔️</button></div></div>`);
}
// Combo: đúng liên tiếp đủ số câu thì ra kỹ năng tương ứng. // dmg tính theo thang máu (máu đối thủ: xem enemyHp).
const HP_UNIT=15;
// Máu đối thủ: nhân theo thế giới (+25% mỗi thế giới) và tăng dần theo vị trí trong thế giới (+3% mỗi màn). Trùm không tăng theo vị trí nhưng x1.25.
const enemyHp = i => { const L=LEVELS[i], k=worldOf(i), p=i-WORLDS[k].from, g=L.hp*HP_UNIT*1.5*(1+0.25*k); return Math.round(L.boss? g*1.25 : g*(1+0.03*p)); };
const SKILLS=[{from:1,n:'👊 Đấm liên hoàn',dmg:15,d:'Đòn đầu theo vũ khí đang cầm: đấm, chém, đâm hoặc bắn 3 phát liên tiếp.'},{from:2,n:'🦶 Đá xoáy',dmg:20,d:'Đòn xoay hoặc quét theo vũ khí. Cầm cung, gậy, đũa hay đinh ba thì bắn một phát.'},{from:3,n:'⚔️ Kiếm ánh sáng',dmg:25,d:'Lao tới đánh mạnh theo vũ khí. Cầm cung, gậy, đũa hay đinh ba thì bắn tầm xa.'},{from:4,n:'🔥 Cầu lửa',dmg:30,d:'Phóng đạn hoặc quả cầu theo vũ khí đang cầm.'},{from:5,n:'⚡ Tia sét',dmg:35,d:'Triệu hồi sét đánh xuống đối thủ.'},{from:6,n:'🌪️ Lốc xoáy',dmg:40,d:'Tạo lốc xoáy cuốn đối thủ.'},{from:7,n:'👥 Phân thân',dmg:45,d:'Tạo 3 bản sao cùng tấn công.'},{from:8,n:'☄️ Thiên thạch',dmg:50,d:'Triệu hồi thiên thạch rơi xuống.'},{from:9,n:'🐉 Rồng lửa',dmg:70,d:'Triệu hồi rồng phun lửa thiêu đối thủ.'},{from:10,n:'💥 Tuyệt chiêu',dmg:100,d:'Tấn công toàn màn hình, làm chậm thời gian và rung màn hình.'}];
const skillTier=streak=>{ let t=0; SKILLS.forEach((s,k)=>{ if(streak>=s.from) t=k; }); return t; };
// Vũ khí đang cầm (khóa WFX), dùng cho bảng kỹ năng và trận đấu
const equippedWeapon=()=>(heroLook().acc||[]).find(a=>RIG.WFX[a])||'melee';
// Bảng giới thiệu kỹ năng, mở từ nút 📖 trên bản đồ
function openSkillGuide(){
  showModal(`<div class="minfo"><h2>📖 Kỹ năng chiến đấu</h2>
    <p class="note">Trả lời đúng liên tiếp để mở kỹ năng mạnh hơn. Sai một câu thì chuỗi về 0, nhưng con vẫn chơi tiếp.</p>
    <div class="skillList">${SKILLS.map((s,t)=>`<div class="skillRow"><div class="skillN">${t<4?RIG.skillName(equippedWeapon(),t):s.n}<small>${s.from===1?'Đúng 1 câu':`Đúng ${s.from} câu liên tiếp`}</small></div><div class="skillD">${s.d}<b>${s.dmg} HP</b></div></div>`).join('')}</div>
    <div class="row"><button class="btn green" onclick="closeModal()">Đã hiểu! 👍</button></div></div>`);
}
function startBattle(i){
  stopAll();
  const L=LEVELS[i]; mapW=worldOf(i);
  const look=heroLook(), max=enemyHp(i);
  // Màn đã 3 ⭐ thì không nhận thêm xu nữa (sao vẫn nhận)
  G={mode:'battle',lv:i,L,hp:max,max,hearts:3,count:0,earned:0,coins:0,noCoin:lvStars(L)>=3,weapon:equippedWeapon(),queue:[],last:null,lock:false,streak:0,shield:hasShield(look)?1:0,pet:look.pet||'',petHint:look.pet?1:0};
  sessionStart('battle',`Màn ${i+1}: ${L.name} (${lvDesc(L)})`);
  $('#play').innerHTML=`
    <div class="hud"><button class="iconbtn" onclick="openMap()">✖</button><div class="pill" style="flex:1;text-align:center">Màn ${i+1}: ${L.name}</div><div class="pill" id="hearts"></div></div>
    <div class="arena" id="arena" style="background:${L.bg}">
      <canvas class="arenaCv" id="arenaCv" aria-hidden="true"></canvas>
      <div class="fighter"><div class="hplabel">⚡ ${esc(nick())}</div><div class="hplabel" id="combo">&nbsp;</div></div>
      <div class="fighter" id="monBox"><div class="hpbar"><div id="hp" style="width:100%"></div></div><div class="hplabel" id="hpTxt"></div></div>
    </div>
    <div class="tbar"><div id="tleft"></div></div>
    <div class="card qcard">${L.div?`<div class="lcat">${lvDesc(L)}${L.paper||L.div.startsWith('d3')||['findx','word','check','final'].includes(L.div)?' • 📝 Có thể đặt tính ra giấy nháp':''}</div>`:''}<div id="qText" class="qtext"></div><div id="fb" class="feedback"></div></div>
    <div id="answers" class="answers${L.div?' lg':''}"></div>
    ${G.pet?`<div class="row"><button class="btn purple" id="petBtn" onclick="usePet()">${G.pet} Gợi ý giúp con (1 lần)</button></div>`:''}`;
  updBattle(); show('play');
  G.arena=RIG.arena($('#arenaCv'),{hero:look,enemy:L.look,boss:!!L.boss});
  toast(`⚔️ ${L.name} xuất hiện!`);
  later(nextBattle,600);
}
// Thú cưng gạch bớt 1 đáp án sai, 1 lần mỗi trận
function usePet(){
  if(!G||G.mode!=='battle'||G.lock||!G.petHint||!G.q) return;
  const ans=String(G.q.ans), left=[...document.querySelectorAll('#answers .abtn:not(.gone)')];
  if(left.length<=2){ toast('Câu này chỉ có 2 lựa chọn, con tự suy nghĩ nhé! 💪'); return; }
  const wrong=left.filter(b=>(b.dataset.v!=null?b.dataset.v:b.textContent.trim())!==ans);
  if(!wrong.length) return;
  const b=pick(wrong); b.classList.add('gone'); b.disabled=true;
  G.petHint=0; const pb=$('#petBtn'); if(pb){ pb.disabled=true; pb.textContent=`${G.pet} Đã giúp rồi`; }
  G.arena.petCheer(); SFX.flip();
}
function updBattle(){
  $('#hearts').textContent='❤️'.repeat(G.hearts)+'🤍'.repeat(3-G.hearts)+(G.shield?' 🛡️':'');
  $('#hp').style.width=(G.hp/G.max*100)+'%';
  $('#hpTxt').textContent=`Máu: ${G.hp}/${G.max}`;
}
function nextBattle(){
  G.lock=false;
  if(G.L.div){
    const i=G.queue.findIndex(x=>x.at<=G.count); G.count++;
    G.q = i>=0 ? G.queue.splice(i,1)[0].q : DT[G.L.mix?pick(G.L.mix):G.L.div]();
    G.q.div=true;
    $('#qText').className='qtext'+(G.q.small?' sm':''); $('#qText').innerHTML=G.q.html; $('#fb').innerHTML='';
    const box=$('#answers'); box.innerHTML=''; box.classList.remove('locked');
    G.q.opts.forEach((v,k)=>{ const b=document.createElement('button'); b.className='abtn c'+k; b.textContent=v; b.dataset.v=v; b.onclick=()=>onBattle(v,b); box.appendChild(b); });
  } else {
    const f=nextFact(G.L.tables);
    G.q=makeQ(f.a,f.b,G.lv>0);
    $('#qText').innerHTML=G.q.html; $('#fb').innerHTML='';
    renderChoices(G.q,onBattle);
  }
  startTimer(G.L.time,()=>onBattle(null,null));
}
function recordDiv(i,ok){
  const id=LEVELS[i].id, st=S.skills[id]||(S.skills[id]={c:0,w:0});
  if(ok) st.c++; else st.w++;
  if(CUR){ touch(); if(ok) CUR.ok++; else { CUR.wrong++; const n='Chia: '+LEVELS[i].desc; if(!CUR.miss.includes(n)) CUR.miss.push(n); } }
  save();
}
function startTimer(sec,onEnd){
  clearInterval(G.timer);
  const g=G, t0=Date.now(); let warned=false;
  G.timer=setInterval(()=>{
    if(G!==g){ clearInterval(g.timer); return; }
    const left=Math.max(0,sec-(Date.now()-t0)/1000);
    const w=left/sec*100; const bar=$('#tleft');
    bar.style.width=w+'%'; bar.style.backgroundPosition=(100-w)+'% 0';
    if(left<4 && !warned){ warned=true; SFX.tick(); }
    if(left<=0){ clearInterval(G.timer); onEnd(); }
  },100);
}
function onBattle(v,btn){
  if(G.lock) return; G.lock=true; clearInterval(G.timer);
  const q=G.q, ok=v===q.ans, speak=()=>q.div?(q.say&&say(q.say)):sayFact(q.a,q.b);
  if(q.div){
    recordDiv(G.lv,ok);
    const s=$('#qText .q'); if(s&&q.fill!=null){ s.textContent=q.fill; s.classList.add('filled'); }
  } else { record(q.a,q.b,ok); fillQ(q); }
  if(ok){
    btn.classList.add('right'); $('#answers').classList.add('locked');
    G.streak++; const tier=skillTier(G.streak), sk=SKILLS[tier], lethal=G.hp<=sk.dmg;
    S.bestCombo=Math.max(S.bestCombo||0,G.streak); S.skillUse=S.skillUse||{}; S.skillUse[tier]=(S.skillUse[tier]||0)+1; save();
    SFX.ok(); speak();
    $('#combo').textContent = G.streak>=2 ? `🔥 Combo x${G.streak}` : '\u00a0';
    if(tier>=1){
      const badge=document.createElement('div'); badge.className='skill'; badge.textContent=RIG.skillName(G.weapon,tier)+'!';
      $('#arena').appendChild(badge); setTimeout(()=>badge.remove(),1100);
    }
    G.arena.setPower(tier>=7);
    G.arena.heroAttack({tier,dmg:sk.dmg,lethal,weapon:G.weapon},()=>SFX.hit());
    G.hp=Math.max(0,G.hp-sk.dmg); const sp=G.L.sp||1; G.earned+=sp; addStars(sp); if(!G.noCoin) addCoins(1); flyStar(btn); updBattle();
    if(q.div && q.word) $('#fb').innerHTML=`<div class="sol">✔ Đúng rồi!</div>`;
    if(G.hp<=0) later(winBattle,tier>=9?2600:tier>=7?2000:1600);
    else later(nextBattle,q.div&&q.word?1600:1200);
  } else {
    if(btn) btn.classList.add('wrong');
    G.streak=0; $('#combo').textContent='\u00a0';
    if(q.div){ $('#answers').classList.add('locked'); document.querySelectorAll('#answers .abtn').forEach(b=>{ if(b.dataset.v===q.ans) b.classList.add('right'); }); }
    else markRight(q.ans);
    SFX.bad(); speak();
    const blocked=G.shield>0;
    G.arena.setPower(false); G.arena.enemyAttack(null,blocked);
    if(blocked){ G.shield--; toast('🛡️ Khiên đã đỡ đòn! Con không bị mất tim.'); } else G.hearts--;
    updBattle();
    $('#fb').innerHTML = q.div ? `${v===null?'⏰ Hết giờ! ':''}<div class="hint" style="text-align:left">${q.sol}</div>` : wrongBox(q, v===null?'⏰ Hết giờ! ':'');
    G.queue.push(q.div ? {q,at:G.count+2} : {a:q.a,b:q.b,at:G.count+2});
    if(G.hearts<=0) showNext(loseBattle,'Xem kết quả ➜'); else showNext(nextBattle);
  }
}
function winBattle(){
  const i=G.lv, L=G.L, r=G.hearts, wasLocked=!unlocked(i+1)&&i+1<LEVELS.length, noCoin=G.noCoin;
  S.levels[L.id]=Math.max(lvStars(L),r); save();
  const winStars=r*2+1; // thưởng thắng trận: 3/5/7 ⭐ tùy số tim còn lại
  addStars(winStars); if(!noCoin) addCoins([0,10,15,20][r]+(L.boss?10:0)); const earned=G.earned+winStars, coins=G.coins;
  setResult(`Thắng (còn ${r} ❤️)`);
  stopAll();
  const btns=[{t:'Chơi lại 🔁',c:'orange',f:()=>startBattle(i)},{t:'Bản đồ 🗺️',c:'purple',f:()=>openMap()}];
  if(i+1<LEVELS.length) btns.unshift({t:'Màn tiếp ▶',c:'green',f:()=>startBattle(i+1)});
  if(wasLocked){ mapWalk=i+1; mapW=worldOf(i+1); }
  let text=`<b>${esc(nick())}</b> đã hạ gục <b>${L.name}</b>!<br>Còn ${'❤️'.repeat(r)} • Nhận <b>${earned} ⭐</b>${noCoin?' (màn đã 3 ⭐ nên không nhận thêm 🪙)':` và <b>${coins} 🪙</b>`}`;
  if(wasLocked) text+=`<br>🔓 Đã mở khóa màn ${i+2}: <b>${LEVELS[i+1].name}</b>`;
  const NW_=WORLDS.find(w=>w.from===i+1); if(wasLocked&&NW_) text+=`<br>🗺️ Mở ra <b>${NW_.n}</b>!`;
  if(i===LEVELS.length-1) text+=`<br>🏆 <b>${esc(nick())}</b> là <b>HUYỀN THOẠI PHÉP CHIA</b>!`;
  showResult({rating:r,title:r===3?'Chiến thắng hoàn hảo! 🏆':'Chiến thắng! 🎉',text,btns,mascot:heroSVG('win')});
}
function loseBattle(){
  const i=G.lv, L=G.L, hp=G.hp, earned=G.earned, coins=G.coins;
  setResult(`Thua (đối thủ còn ${hp} máu)`);
  stopAll();
  const got=`<br>Vẫn nhận được <b>${earned} ⭐</b>${coins?` và <b>${coins} 🪙</b>`:''}`;
  showResult({rating:0,title:`${L.name} còn ${hp} máu!`,mascot:enemySVG(L,'win'),
    text:L.div ? `Lấy giấy nháp <b>đặt tính</b> cẩn thận, nhớ <b>số dư luôn bé hơn số chia</b>, rồi quay lại phục thù nhé, ${esc(nick())}! 💪${got}`
               : `Ôn lại bảng ${L.tables.join(', ')} một chút rồi quay lại phục thù nhé, ${esc(nick())}! 💪${got}`,
    btns: (L.div ? [{t:'Thử lại 🔁',c:'green',f:()=>startBattle(i)}] : [{t:'Thử lại 🔁',c:'green',f:()=>startBattle(i)},{t:'📖 Ôn bảng',c:'',f:()=>openLearn(L.tables[0])}]).concat([{t:'Bản đồ 🗺️',c:'purple',f:()=>openMap()}])});
}

// ================== CHẾ ĐỘ ĐUA 60 GIÂY ==================
const TIME_LIMIT=60;
function startTime(tables){
  stopAll();
  G={mode:'time',tables,score:0,wrong:0,input:'',count:0,queue:[],last:null,lock:false,end:Date.now()+TIME_LIMIT*1000,earned:0};
  sessionStart('time','Bảng '+tables.join(', '));
  const keys=[1,2,3,4,5,6,7,8,9,'⌫',0,'OK'].map(k=>`<button class="key ${k==='⌫'?'del':k==='OK'?'ok':''}" onclick="press('${k}')">${k}</button>`).join('');
  $('#play').innerHTML=`
    <div class="hud"><button class="iconbtn" onclick="quit()">✖</button><div class="pill" id="tLeft">⏱️ ${TIME_LIMIT}s</div><div class="bar"><div id="prog" style="width:100%;background:linear-gradient(90deg,#40c057,#94d82d)"></div></div><div class="pill" id="tScore">✅ 0</div></div>
    <div class="card qcard" id="tCard"><div id="qText" class="qtext"></div><div id="fb" class="feedback"></div></div>
    <div class="keypad">${keys}</div>`;
  show('play'); nextTime();
  const g=G;
  G.tick=setInterval(()=>{
    if(G!==g){ clearInterval(g.tick); return; }
    const left=Math.max(0,(G.end-Date.now())/1000);
    $('#tLeft').textContent='⏱️ '+Math.ceil(left)+'s';
    $('#prog').style.width=(left/TIME_LIMIT*100)+'%';
    if(left<=0){ clearInterval(G.tick); endTime(); }
  },200);
}
function nextTime(){
  const f=nextFact(G.tables);
  G.q=makeQ(f.a,f.b,false); G.input=''; G.lock=false;
  drawTime();
}
function drawTime(){ $('#qText').innerHTML=`${G.q.x} × ${G.q.y} = <span class="q">${G.input||'?'}</span>`; }
function press(k){
  if(!G||G.mode!=='time'||G.lock) return;
  SFX.key();
  if(k==='⌫'){ G.input=G.input.slice(0,-1); drawTime(); return; }
  if(k==='OK'){ if(G.input) checkTime(); return; }
  if(G.input.length>=3) return;
  G.input+=k; drawTime();
  if(G.input.length>=String(G.q.ans).length) checkTime();
}
function checkTime(){
  const q=G.q, ok=+G.input===q.ans;
  record(q.a,q.b,ok); G.lock=true;
  if(ok){
    G.score++; G.earned++; addStars(1); SFX.ok(); anim('#tCard','flashG');
    $('#tScore').textContent='✅ '+G.score;
    if(G.score%5===0) toast(pick(PRAISE));
    later(nextTime,250);
  } else {
    G.wrong++; SFX.bad(); anim('#tCard','flashR');
    $('#fb').innerHTML=`<span style="color:#2b8a3e">${q.x} × ${q.y} = ${q.ans}</span>`;
    G.queue.push({a:q.a,b:q.b,at:G.count+3});
    later(()=>{ $('#fb').innerHTML=''; nextTime(); },1400);
  }
}
document.addEventListener('keydown',e=>{
  if(!G||G.mode!=='time') return;
  if(/^[0-9]$/.test(e.key)) press(e.key);
  else if(e.key==='Backspace') press('⌫');
  else if(e.key==='Enter') press('OK');
});
function endTime(){
  const tables=G.tables, score=G.score, wrong=G.wrong, earned=G.earned, key=tables.join(',');
  const old=S.best[key]||0, rec=score>old;
  if(rec){ S.best[key]=score; save(); }
  const r = score>=20?3 : score>=12?2 : score>=5?1 : 0;
  setResult(`${score} câu đúng / ${TIME_LIMIT} giây`+(rec&&score>0?' (kỷ lục)':''));
  stopAll();
  showResult({rating:r,title:rec&&score>0?'🏅 KỶ LỤC MỚI!':TITLES[r],
    text:`Bảng ${key}: đúng <b>${score}</b> câu trong ${TIME_LIMIT} giây (sai ${wrong})<br>Kỷ lục: <b>${Math.max(old,score)}</b> • Nhận <b>${earned} ⭐</b>`,
    btns:[{t:'Chơi lại 🔁',c:'green',f:()=>startTime(tables)}]});
}

// ================== CHẾ ĐỘ LẬT THẺ ==================
function startMatch(tables){
  stopAll();
  const facts=[], used=new Set(); let guard=0;
  while(facts.length<6 && guard++<1000){
    const f=pickFact(tables); const p=f.a*f.b;
    if(f.b===1 || used.has(p)) continue;
    used.add(p); facts.push(f);
  }
  const cards=shuffle(facts.flatMap((f,i)=>[{id:i,t:`${f.a} × ${f.b}`,k:'qq',f},{id:i,t:String(f.a*f.b),k:'aa',f}]));
  G={mode:'match',tables,cards,open:[],pairs:facts.length,matched:0,moves:0,lock:false,earned:0};
  sessionStart('match','Bảng '+tables.join(', '));
  $('#play').innerHTML=`
    <div class="hud"><button class="iconbtn" onclick="quit()">✖</button><div class="pill" style="flex:1;text-align:center">🃏 Lật 2 thẻ: phép tính + kết quả</div><div class="pill" id="mv">👆 0</div></div>
    <div class="mrow"><div class="mascot sm" id="mas">${heroSVG()}</div><div class="bubble" id="bub">Tìm cặp thẻ giống nhau nhé!</div></div>
    <div class="mgrid">${cards.map((c,i)=>`<div class="mcard" data-i="${i}" onclick="flipCard(${i})"><div class="in"><div class="f back">❓</div><div class="f front ${c.k}">${c.t}</div></div></div>`).join('')}</div>`;
  show('play');
}
function flipCard(i){
  if(!G||G.mode!=='match'||G.lock) return;
  const c=G.cards[i]; if(c.done||G.open.includes(i)) return;
  const el=document.querySelector(`.mcard[data-i="${i}"]`);
  el.classList.add('open'); SFX.flip(); G.open.push(i);
  if(G.open.length<2) return;
  G.moves++; $('#mv').textContent='👆 '+G.moves;
  const [x,y]=G.open, A=G.cards[x], B=G.cards[y], ex=document.querySelector(`.mcard[data-i="${x}"]`);
  G.open=[];
  if(A.id===B.id){
    A.done=B.done=true; G.matched++;
    ex.classList.add('done'); el.classList.add('done');
    record(A.f.a,A.f.b,true); G.earned++; addStars(1); flyStar(el);
    SFX.ok(); sayFact(A.f.a,A.f.b); bubble(`${pick(PRAISE)} ${A.f.a} × ${A.f.b} = ${A.f.a*A.f.b}`); heroPose('#mas','win',900);
    if(G.matched===G.pairs) later(endMatch,1000);
  } else {
    G.lock=true;
    later(()=>{ ex.classList.remove('open'); el.classList.remove('open'); G.lock=false; },900);
  }
}
function endMatch(){
  const tables=G.tables, moves=G.moves, r = moves<=9?3 : moves<=13?2 : 1;
  addStars(r); const earned=G.earned+r;
  setResult(`Hoàn thành, ${moves} lượt lật`);
  stopAll();
  showResult({rating:r,title:TITLES[r],text:`Hoàn thành với <b>${moves}</b> lượt lật • Nhận <b>${earned} ⭐</b>`,
    btns:[{t:'Chơi lại 🔁',c:'green',f:()=>startMatch(tables)}]});
}

// ================== THỬ THÁCH TƯ DUY (lớp 3: cộng trừ nhân chia) ==================
// Mỗi dạng bài sinh đề ngẫu nhiên theo mức 1 (Dễ: 1 bước), 2 (Vừa: 2 bước), 3 (Khó: bẫy tư duy)
// Đề trả về: {html, ans, traps (đáp án sai thường gặp), opts?, hint, sol, fill?}
const LOGIC_CATS={
  seq:{n:'Dãy số quy luật',i:'🔢'},
  findx:{n:'Tìm số chưa biết',i:'❓'},
  word:{n:'Toán có lời văn',i:'📖'},
  sign:{n:'Điền dấu',i:'➕'},
  expr:{n:'Tính biểu thức',i:'🧮'},
  symbol:{n:'Đố hình',i:'🧩'},
  remain:{n:'Chia có dư',i:'➗'},
  backward:{n:'Tính ngược',i:'🔄'},
};
const LV_NAME=['','Dễ','Vừa','Khó'];
const NAMES=['Huy','Ninja Đỏ','Robot Thép','bạn An','bạn Mai','Pháp Sư Băng'];
const ITEMS=['phi tiêu','viên ngọc','thẻ chiến binh','quả táo','viên kẹo','cái bút','quyển truyện','viên bi'];
const qq='<span class="q">?</span>', qx='<span class="q">x</span>';
const cap = s => s.charAt(0).toUpperCase()+s.slice(1);
function two(){ const a=pick(NAMES); let b; do{ b=pick(NAMES); }while(b===a); return [a,b]; }
const OPS={'+':(a,b)=>a+b,'−':(a,b)=>a-b,'×':(a,b)=>a*b,':':(a,b)=>(b&&a%b===0)?a/b:null};
const INV={'+':'−','−':'+','×':':',':':'×'};
const isMD = o => o==='×'||o===':';
// Tính biểu thức theo đúng thứ tự: nhân chia trước, cộng trừ sau. Trả về null nếu chia không hết hoặc ra số âm
function evalOps(n,o){
  const nums=[n[0]], ops=[];
  for(let i=0;i<o.length;i++){
    if(isMD(o[i])){ const v=OPS[o[i]](nums.pop(),n[i+1]); if(v==null) return null; nums.push(v); }
    else { ops.push(o[i]); nums.push(n[i+1]); }
  }
  let v=nums[0];
  for(let i=0;i<ops.length;i++){ v=OPS[ops[i]](v,nums[i+1]); if(v<0) return null; }
  return v;
}
function ltr(n,o){ let v=n[0]; for(let i=0;i<o.length;i++){ v=OPS[o[i]](v,n[i+1]); if(v==null||v<0) return null; } return v; }
function steps3(n,o){
  if(!isMD(o[0]) && isMD(o[1])){ const m=OPS[o[1]](n[1],n[2]); return `Nhân, chia trước: ${n[1]} ${o[1]} ${n[2]} = ${m}<br>Rồi: ${n[0]} ${o[0]} ${m} = ${OPS[o[0]](n[0],m)}`; }
  const m=OPS[o[0]](n[0],n[1]); return `${isMD(o[0])||!isMD(o[1])?'Tính từ trái sang phải':'Tính'}: ${n[0]} ${o[0]} ${n[1]} = ${m}<br>Rồi: ${m} ${o[1]} ${n[2]} = ${OPS[o[1]](m,n[2])}`;
}
function numOpts(ans,traps=[]){
  const s=new Set();
  shuffle(traps.filter(v=>Number.isInteger(v)&&v>=0&&v!==ans)).slice(0,2).forEach(v=>s.add(v));
  for(const v of shuffle([ans+1,ans-1,ans+2,ans-2,ans+10,ans-10,ans+5])){ if(s.size>=3) break; if(v>=0&&v!==ans) s.add(v); }
  let k=3; while(s.size<3){ if(!s.has(ans+k)) s.add(ans+k); k++; }
  return shuffle([ans,...s]);
}

const LG={
  seq(L){
    let t=[], mi=-1, rule, hint, calc;
    const k=rand(0,2);
    if(L===1){
      const d=rand(2,9), up=Math.random()<.6, s=up?rand(1,30):rand(4*d+5,99);
      for(let i=0;i<5;i++) t.push(up?s+i*d:s-i*d);
      rule=`Mỗi số ${up?'hơn':'kém'} số đứng trước <b>${d}</b> đơn vị`;
      hint=`Lấy hai số đứng cạnh nhau, xem chúng ${up?'hơn':'kém'} nhau bao nhiêu.`;
      calc=`${t[3]} ${up?'+':'−'} ${d} = ${t[4]}`;
    } else if(L===2){
      if(k===0){ const m=rand(2,3), s=rand(1,m===2?6:3); for(let i=0;i<5;i++) t.push(s*m**i);
        rule=`Mỗi số <b>gấp ${m} lần</b> số đứng trước`; hint='Thử lấy số sau chia cho số trước xem!'; calc=`${t[3]} × ${m} = ${t[4]}`; }
      else if(k===1){ const a=rand(2,5), b=rand(a+1,9), s=rand(1,20); t=[s]; for(let i=1;i<6;i++) t.push(t[i-1]+(i%2?a:b));
        rule=`Các số lần lượt cộng thêm <b>${a}</b>, rồi <b>${b}</b>, rồi ${a}, rồi ${b}...`; hint='Khoảng cách giữa các số không đều, nhưng lặp đi lặp lại!'; calc=`${t[4]} + ${a} = ${t[5]}`; }
      else { const d=rand(3,12), s=rand(2,40); for(let i=0;i<6;i++) t.push(s+i*d); mi=rand(1,4);
        rule=`Mỗi số hơn số đứng trước <b>${d}</b> đơn vị`; hint='Số bị che nằm ở giữa: nhìn hai số bên cạnh nó!'; calc=`${t[mi-1]} + ${d} = ${t[mi]}`; }
    } else {
      if(k===0){ const d0=rand(1,3), inc=rand(1,2), s=rand(1,10), st=[]; t=[s];
        for(let i=1;i<6;i++){ const d=d0+inc*(i-1); st.push('+'+d); t.push(t[i-1]+d); }
        rule=`Khoảng cách giữa các số tăng dần: ${st.join(', ')}`; hint='Viết khoảng cách giữa các số ra, rồi tìm quy luật của khoảng cách!'; calc=`${t[4]} + ${d0+inc*4} = ${t[5]}`; }
      else if(k===1){ const c=Math.random()<.5?1:-1, s=rand(c>0?1:2,4); t=[s]; for(let i=1;i<5;i++) t.push(t[i-1]*2+c);
        rule=`Mỗi số = số đứng trước <b>× 2 ${c>0?'+ 1':'− 1'}</b>`; hint='Thử nhân số đứng trước với 2 rồi so sánh với số sau.'; calc=`${t[3]} × 2 ${c>0?'+':'−'} 1 = ${t[4]}`; }
      else { const a=rand(1,9), b=rand(30,60), d1=rand(2,5), d2=rand(2,5);
        for(let i=0;i<7;i++) t.push(i%2===0 ? a+(i/2)*d1 : b-((i-1)/2)*d2);
        rule=`Có 2 dãy xen kẽ nhau: các số ở vị trí 1, 3, 5, 7 tăng ${d1} (${a}, ${a+d1}, ${a+2*d1}...); các số ở vị trí 2, 4, 6 giảm ${d2} (${b}, ${b-d2}, ${b-2*d2})`;
        hint='Thử nhìn cách một số: số thứ 1, thứ 3, thứ 5...'; calc=`${t[4]} + ${d1} = ${t[6]}`; }
    }
    if(mi<0) mi=t.length-1;
    const ans=t[mi];
    return {ans,hint,fill:[ans],html:`<div class="ltext">Tìm số thích hợp thay cho dấu ? trong dãy số:</div><div class="leq">${t.map((v,i)=>i===mi?qq:v).join(', ')}</div>`,
      sol:`${rule}.<br>${calc}. Vậy số cần tìm là <b>${ans}</b>.`};
  },

  findx(L){
    let eq, ans, hint, sol, traps=[];
    if(L<3){
      const t=rand(0, L===1?3:5), big=L===2;
      if(t===0){ const x=rand(big?100:5,big?500:60), a=rand(big?50:5,big?400:39), b=x+a; eq=`${qx} + ${a} = ${b}`; ans=x;
        hint='Muốn tìm số hạng chưa biết, ta lấy <b>tổng trừ đi số hạng đã biết</b>.'; sol=`x = ${b} − ${a} = <b>${x}</b>`; traps=[b+a]; }
      else if(t===1){ const x=rand(big?200:20,big?900:99), a=rand(5,x-5), b=x-a; eq=`${qx} − ${a} = ${b}`; ans=x;
        hint='Muốn tìm số bị trừ, ta lấy <b>hiệu cộng với số trừ</b>.'; sol=`x = ${b} + ${a} = <b>${x}</b>`; traps=[Math.abs(b-a)]; }
      else if(t===2){ const a=rand(2,9), x=rand(2,10), b=a*x; eq=`${qx} × ${a} = ${b}`; ans=x;
        hint='Muốn tìm thừa số chưa biết, ta lấy <b>tích chia cho thừa số đã biết</b>.'; sol=`x = ${b} : ${a} = <b>${x}</b>`; traps=[b-a]; }
      else if(t===3){ const a=rand(2,9), b=rand(2,10), x=a*b; eq=`${qx} : ${a} = ${b}`; ans=x;
        hint='Muốn tìm số bị chia, ta lấy <b>thương nhân với số chia</b>.'; sol=`x = ${b} × ${a} = <b>${x}</b>`; traps=[a+b]; }
      else if(t===4){ const a=rand(100,900), x=rand(10,a-10), b=a-x; eq=`${a} − ${qx} = ${b}`; ans=x;
        hint='Muốn tìm số trừ, ta lấy <b>số bị trừ trừ đi hiệu</b>.'; sol=`x = ${a} − ${b} = <b>${x}</b>`; traps=[a+b]; }
      else { const x=rand(2,9), b=rand(2,10), a=x*b; eq=`${a} : ${qx} = ${b}`; ans=x;
        hint='Muốn tìm số chia, ta lấy <b>số bị chia chia cho thương</b>.'; sol=`x = ${a} : ${b} = <b>${x}</b>`; traps=[a-b]; }
    } else {
      const t=rand(0,3), a=rand(2,9), x=rand(2,10);
      if(t===0){ const c=rand(2,30), d=x*a+c; eq=`${qx} × ${a} + ${c} = ${d}`; ans=x;
        hint=`Coi <b>x × ${a}</b> là một số chưa biết, tìm nó trước!`; sol=`x × ${a} = ${d} − ${c} = ${d-c}<br>x = ${d-c} : ${a} = <b>${x}</b>`; traps=[(d+c)/a, d-c]; }
      else if(t===1){ const c=rand(1,x*a-1), d=x*a-c; eq=`${qx} × ${a} − ${c} = ${d}`; ans=x;
        hint=`Coi <b>x × ${a}</b> là số bị trừ, tìm nó trước!`; sol=`x × ${a} = ${d} + ${c} = ${d+c}<br>x = ${d+c} : ${a} = <b>${x}</b>`; traps=[(d-c)/a, d+c]; }
      else if(t===2){ const c=rand(2,30), X=x*a, d=x+c; eq=`${qx} : ${a} + ${c} = ${d}`; ans=X;
        hint=`Coi <b>x : ${a}</b> là một số chưa biết, tìm nó trước!`; sol=`x : ${a} = ${d} − ${c} = ${x}<br>x = ${x} × ${a} = <b>${X}</b>`; traps=[x, (d+c)*a]; }
      else { const c=rand(1,9), d=(x+c)*a; eq=`(${qx} + ${c}) × ${a} = ${d}`; ans=x;
        hint=`Tìm <b>x + ${c}</b> trước bằng cách lấy ${d} chia cho ${a}.`; sol=`x + ${c} = ${d} : ${a} = ${x+c}<br>x = ${x+c} − ${c} = <b>${x}</b>`; traps=[x+c, x+2*c]; }
    }
    return {html:`<div class="ltext">Tìm ${qx}:</div><div class="leq">${eq}</div>`, ans, traps, hint, sol, fill:[ans]};
  },

  word(L){
    const [p1,p2]=two(), it=pick(ITEMS), t=rand(0, L===1?4:5);
    let text, ans, traps=[], hint, sol;
    if(L===1){
      if(t===0){ const a=rand(2,10), k=rand(2,9); text=`${cap(p1)} có ${a} ${it}. ${cap(p2)} có số ${it} <b>gấp ${k} lần</b> ${p1}. Hỏi ${p2} có bao nhiêu ${it}?`;
        ans=a*k; traps=[a+k]; hint=`"Gấp ${k} lần" nghĩa là lấy số đó <b>nhân với ${k}</b>.`; sol=`Số ${it} của ${p2} là: ${a} × ${k} = <b>${ans}</b>`; }
      else if(t===1){ const a=rand(2,10), k=rand(2,9); text=`${cap(p1)} có ${a*k} ${it}. Số ${it} của ${p2} bằng số ${it} của ${p1} <b>giảm đi ${k} lần</b>. Hỏi ${p2} có bao nhiêu ${it}?`;
        ans=a; traps=[a*k-k]; hint=`"Giảm đi ${k} lần" nghĩa là lấy số đó <b>chia cho ${k}</b>.`; sol=`Số ${it} của ${p2} là: ${a*k} : ${k} = <b>${a}</b>`; }
      else if(t===2){ const a=rand(2,10), k=rand(2,9); text=`Có ${a*k} ${it} chia đều cho ${k} bạn. Hỏi mỗi bạn được bao nhiêu ${it}?`;
        ans=a; traps=[a*k-k]; hint='"Chia đều" thì dùng phép <b>chia</b>.'; sol=`Mỗi bạn được: ${a*k} : ${k} = <b>${a}</b> ${it}`; }
      else if(t===3){ const b=rand(10,99), a=rand(b+10,400), more=Math.random()<.5;
        text=`${cap(p1)} có ${a} ${it}. ${cap(p2)} có <b>${more?'nhiều':'ít'} hơn</b> ${p1} ${b} ${it}. Hỏi ${p2} có bao nhiêu ${it}?`;
        ans=more?a+b:a-b; traps=[more?a-b:a+b]; hint=`"${more?'Nhiều':'Ít'} hơn" thì làm phép <b>${more?'cộng':'trừ'}</b>.`; sol=`Số ${it} của ${p2} là: ${a} ${more?'+':'−'} ${b} = <b>${ans}</b>`; }
      else { const a=rand(2,9), k=rand(2,10); text=`Mỗi hộp có ${a} ${it}. Hỏi ${k} hộp như thế có tất cả bao nhiêu ${it}?`;
        ans=a*k; traps=[a+k]; hint=`${k} hộp, mỗi hộp ${a} ${it} → dùng phép <b>nhân</b>.`; sol=`${k} hộp có: ${a} × ${k} = <b>${ans}</b> ${it}`; }
    } else if(L===2){
      if(t===0){ const a=rand(4,9), k=rand(3,9), c=rand(3,a*k-5); text=`Mỗi hộp có ${a} ${it}. ${cap(p1)} mua ${k} hộp rồi tặng bạn ${c} ${it}. Hỏi ${p1} còn lại bao nhiêu ${it}?`;
        ans=a*k-c; traps=[a*k, a*k+c]; hint=`Bước 1: tính số ${it} mua được. Bước 2: trừ đi số đã tặng.`; sol=`Số ${it} mua được: ${a} × ${k} = ${a*k}<br>Còn lại: ${a*k} − ${c} = <b>${ans}</b> ${it}`; }
      else if(t===1){ const a=rand(10,200), b=rand(5,50); text=`${cap(p1)} có ${a} ${it}, ${p2} có nhiều hơn ${p1} ${b} ${it}. Hỏi <b>cả hai bạn</b> có tất cả bao nhiêu ${it}?`;
        ans=2*a+b; traps=[a+b, 2*a]; hint=`Tìm số ${it} của ${p2} trước, rồi cộng số ${it} của cả hai.`; sol=`${cap(p2)} có: ${a} + ${b} = ${a+b}<br>Cả hai có: ${a} + ${a+b} = <b>${ans}</b> ${it}`; }
      else if(t===2){ const kid=pick(['Huy','bạn An','bạn Mai']), a=rand(6,9), k=rand(4,5); text=`Năm nay ${kid} ${a} tuổi, tuổi bố <b>gấp ${k} lần</b> tuổi ${kid}. Hỏi bố hơn ${kid} bao nhiêu tuổi?`;
        ans=a*k-a; traps=[a*k, a+k]; hint=`Tính tuổi bố trước, rồi lấy tuổi bố trừ tuổi ${kid}.`; sol=`Tuổi bố: ${a} × ${k} = ${a*k} tuổi<br>Bố hơn ${kid}: ${a*k} − ${a} = <b>${ans}</b> tuổi`; }
      else if(t===3){ const g=rand(2,9), d=rand(2,9); text=`Trong sân có ${g} con gà và ${d} con chó. Hỏi có tất cả bao nhiêu cái chân?`;
        ans=g*2+d*4; traps=[(g+d)*2, (g+d)*4]; hint='Mỗi con gà có 2 chân, mỗi con chó có 4 chân.'; sol=`Chân gà: ${g} × 2 = ${g*2}<br>Chân chó: ${d} × 4 = ${d*4}<br>Tất cả: ${g*2} + ${d*4} = <b>${ans}</b> cái chân`; }
      else if(t===4){ const k=rand(3,9), per=rand(3,9), m=rand(2,k-1), n=k*per; text=`Có ${n} ${it} chia đều vào ${k} hộp. ${cap(p1)} lấy đi ${m} hộp. Hỏi ${p1} lấy bao nhiêu ${it}?`;
        ans=per*m; traps=[n-m, per+m]; hint=`Tìm số ${it} trong 1 hộp trước.`; sol=`Mỗi hộp có: ${n} : ${k} = ${per} ${it}<br>${m} hộp có: ${per} × ${m} = <b>${ans}</b> ${it}`; }
      else { const a=rand(2,9), k=rand(2,9); text=`${cap(p1)} có ${a*k} ${it}, ${p2} có ${a} ${it}. Hỏi số ${it} của ${p1} <b>gấp mấy lần</b> số ${it} của ${p2}?`;
        ans=k; traps=[a*k-a]; hint='Muốn biết số lớn gấp mấy lần số bé, ta lấy <b>số lớn chia cho số bé</b>.'; sol=`${a*k} : ${a} = <b>${k}</b> (lần)`; }
    } else {
      if(t===0){ const k=rand(3,6); let n; do{ n=rand(15,45); }while(n%k===0); const q=Math.floor(n/k), r=n%k;
        text=`Lớp có ${n} bạn đi chơi thuyền. Mỗi thuyền chở được ${k} bạn. Hỏi cần <b>ít nhất</b> bao nhiêu thuyền để chở hết các bạn?`;
        ans=q+1; traps=[q, q+2]; hint='Chia xong mà còn dư thì những bạn còn dư cũng phải có thuyền chứ!';
        sol=`${n} : ${k} = ${q} (dư ${r})<br>${q} thuyền chở được ${q*k} bạn, còn ${r} bạn cần thêm 1 thuyền nữa.<br>Cần ít nhất: ${q} + 1 = <b>${ans}</b> thuyền`; }
      else if(t===1){ const d=rand(2,5), s=rand(3,9), len=d*s;
        text=`Trồng cây một bên đường dài ${len}m, cứ ${d}m trồng một cây, <b>hai đầu đường đều có cây</b>. Hỏi trồng được bao nhiêu cây?`;
        ans=s+1; traps=[s, s-1]; hint='Vẽ thử: 🌳—🌳—🌳 có 2 khoảng nhưng có tới 3 cây!';
        sol=`Số khoảng cách: ${len} : ${d} = ${s}<br>Hai đầu đều có cây nên số cây nhiều hơn số khoảng là 1: ${s} + 1 = <b>${ans}</b> cây<br>🌳${'—🌳'.repeat(s)}`; }
      else if(t===2){ const k=rand(3,8), m=rand(2,6);
        text=`Cưa một khúc gỗ thành ${k} đoạn, mỗi lần cưa mất ${m} phút. Hỏi cưa xong mất bao nhiêu phút?`;
        ans=(k-1)*m; traps=[k*m, (k+1)*m]; hint=`Cưa 1 lần được 2 đoạn. Vậy muốn có ${k} đoạn thì cần cưa mấy lần?`;
        sol=`Số lần cưa: ${k} − 1 = ${k-1} lần<br>Thời gian: ${k-1} × ${m} = <b>${ans}</b> phút`; }
      else if(t===3){ const a=rand(3,15), b=rand(3,15), kid=pick(['Huy','Bạn An','Bạn Mai']);
        text=`Các bạn xếp thành một hàng dọc. ${kid} đứng thứ ${a} tính từ đầu hàng và đứng thứ ${b} tính từ cuối hàng. Hỏi hàng có bao nhiêu bạn?`;
        ans=a+b-1; traps=[a+b, a+b+1]; hint=`${kid} đã được đếm 2 lần rồi đấy!`;
        sol=`${a} + ${b} = ${a+b}, nhưng ${kid} được đếm 2 lần nên bớt đi 1:<br>${a+b} − 1 = <b>${ans}</b> bạn`; }
      else if(t===4){ const k=rand(2,6), per=rand(3,9), n=k*per;
        text=`${cap(p1)} có ${n} ${it}. ${cap(p1)} cho bạn <b>1/${k}</b> số ${it} đó. Hỏi ${p1} còn lại bao nhiêu ${it}?`;
        ans=n-per; traps=[per, n-k]; hint=`Tìm 1/${k} của ${n} trước: lấy ${n} chia cho ${k}.`;
        sol=`1/${k} của ${n} là: ${n} : ${k} = ${per}<br>Còn lại: ${n} − ${per} = <b>${ans}</b> ${it}`; }
      else { const s=rand(8,20), f=rand(3,6);
        text=`Mỗi đoạn cầu thang giữa hai tầng có ${s} bậc. Hỏi đi từ tầng 1 lên tầng ${f} phải bước bao nhiêu bậc?`;
        ans=(f-1)*s; traps=[f*s, (f+1)*s]; hint='Từ tầng 1 lên tầng 2 chỉ đi qua 1 đoạn cầu thang thôi!';
        sol=`Từ tầng 1 lên tầng ${f} phải đi qua ${f} − 1 = ${f-1} đoạn cầu thang<br>${f-1} × ${s} = <b>${ans}</b> bậc`; }
    }
    return {html:`<div class="ltext">${text}</div>`, ans, traps, hint, sol};
  },

  sign(L){
    const O=['+','−','×',':'];
    if(L===1){
      let a, b, res;
      do{ b=rand(2,9); a=b*rand(2,9); res=O.map(o=>OPS[o](a,b)); }while(new Set(res).size<4);
      const i=rand(0,3);
      return {ans:O[i], opts:[...O], fill:[O[i]], hint:'Thử lần lượt từng dấu xem dấu nào cho kết quả đúng!',
        html:`<div class="ltext">Điền dấu (+, −, ×, :) thích hợp vào ô trống:</div><div class="leq">${a} ${qq} ${b} = ${res[i]}</div>`,
        sol:`${a} <b>${O[i]}</b> ${b} = ${res[i]}`};
    }
    for(let tries=0;tries<500;tries++){
      const n=[rand(2,9),rand(2,9),rand(2,9)];
      let o=[pick(O),pick(O)];
      if(L===3){ o=[pick(['+','−']),pick(['×',':'])]; n[0]=rand(10,50); }
      else if(Math.random()<.5) n[0]=rand(10,40);
      const v=evalOps(n,o); if(v==null||v>200) continue;
      const combos=[]; for(const x of O) for(const y of O) combos.push({k:`${x}  và  ${y}`,w:evalOps(n,[x,y])});
      if(combos.filter(c=>c.w===v).length!==1) continue;
      const key=`${o[0]}  và  ${o[1]}`;
      return {ans:key, opts:shuffle([key,...shuffle(combos.filter(c=>c.w!==v)).slice(0,3).map(c=>c.k)]), fill:o,
        hint:'Nhớ quy tắc: <b>nhân, chia trước — cộng, trừ sau</b>!',
        html:`<div class="ltext">Điền 2 dấu (+, −, ×, :) vào ô trống, theo thứ tự từ trái sang phải:</div><div class="leq">${n[0]} ${qq} ${n[1]} ${qq} ${n[2]} = ${v}</div>`,
        sol:`${n[0]} <b>${o[0]}</b> ${n[1]} <b>${o[1]}</b> ${n[2]} = ${v}<br>${steps3(n,o)}`};
    }
    return LG.sign(1);
  },

  expr(L){
    for(let tries=0;tries<500;tries++){
      let n, o, par=0;
      const t=rand(0,2);
      if(L===1){ if(t<2){ n=[rand(10,60),rand(5,40),rand(2,30)]; o=['+','−']; } else { n=[rand(2,9),rand(2,9),rand(2,20)]; o=['×',pick(['+','−'])]; } }
      else if(L===2){
        if(t===0){ n=[rand(5,50),rand(2,9),rand(2,9)]; o=['+','×']; }
        else if(t===1){ const b=rand(2,9), c=rand(2,9); n=[rand(b*c+1,b*c+60),b,c]; o=['−','×']; }
        else { const c=rand(2,9); n=[rand(5,50),c*rand(2,9),c]; o=['+',':']; }
      } else {
        if(t===0){ n=[rand(2,20),rand(2,20),rand(2,6)]; o=['+','×']; par=1; }
        else if(t===1){ const c=rand(1,8); n=[rand(2,9),rand(c+2,c+9),c]; o=['×','−']; par=2; }
        else { const a=rand(11,40), b=rand(2,5); n=[a,b,rand(5,Math.min(50,a*b-1))]; o=['×','−']; }
      }
      let v, trap, html, sol;
      if(par===1){ const m=OPS[o[0]](n[0],n[1]); v=OPS[o[1]](m,n[2]); trap=evalOps(n,o);
        html=`(${n[0]} ${o[0]} ${n[1]}) ${o[1]} ${n[2]}`; sol=`Tính trong ngoặc trước: ${n[0]} ${o[0]} ${n[1]} = ${m}<br>Rồi: ${m} ${o[1]} ${n[2]} = <b>${v}</b>`; }
      else if(par===2){ const m=OPS[o[1]](n[1],n[2]); v=OPS[o[0]](n[0],m); trap=evalOps(n,o);
        html=`${n[0]} ${o[0]} (${n[1]} ${o[1]} ${n[2]})`; sol=`Tính trong ngoặc trước: ${n[1]} ${o[1]} ${n[2]} = ${m}<br>Rồi: ${n[0]} ${o[0]} ${m} = <b>${v}</b>`; }
      else { v=evalOps(n,o); trap=ltr(n,o); html=`${n[0]} ${o[0]} ${n[1]} ${o[1]} ${n[2]}`; sol=steps3(n,o)+` → <b>${v}</b>`; }
      if(v==null||v<0||v>500) continue;
      const hint = par ? 'Biểu thức có dấu ngoặc: tính <b>trong ngoặc trước</b>.' : (!isMD(o[0])&&isMD(o[1])) ? 'Nhớ: <b>nhân, chia trước — cộng, trừ sau</b>!' : 'Tính lần lượt <b>từ trái sang phải</b>.';
      return {ans:v, traps:[trap], hint, sol, html:`<div class="ltext">Tính giá trị của biểu thức:</div><div class="leq">${html} = ${qq}</div>`, fill:[v]};
    }
    return LG.findx(1);
  },

  symbol(L){
    const [A,B,C]=shuffle(['⚡','🗡️','🛡️','⭐','💎','🔥']), a=rand(2,9), b=rand(2,9);
    let eqs, ans, ask, sol, hint, traps=[];
    if(L===1){
      if(Math.random()<.5){ eqs=[`${A} + ${A} = ${2*a}`]; sol=`${A} = ${2*a} : 2 = <b>${a}</b>`; hint=`Hai hình ${A} giống nhau cộng lại được ${2*a}.`; traps=[2*a, a+2]; }
      else { const k=rand(3,5); eqs=[`${A} × ${k} = ${a*k}`]; sol=`${A} = ${a*k} : ${k} = <b>${a}</b>`; hint=`Số nào nhân với ${k} được ${a*k}?`; traps=[a*k-k]; }
      ans=a; ask=A;
    } else if(L===2){
      eqs=[`${A} + ${A} = ${2*a}`, `${A} × ${B} = ${a*b}`]; ans=b; ask=B; traps=[a*b-a, a];
      sol=`Dòng 1: ${A} = ${2*a} : 2 = ${a}<br>Dòng 2: ${B} = ${a*b} : ${a} = <b>${b}</b>`; hint=`Tìm ${A} ở dòng thứ nhất trước!`;
    } else {
      const c=rand(1,b-1);
      eqs=[`${A} + ${A} + ${A} = ${3*a}`, `${A} × ${B} = ${a*b}`, `${B} − ${C} = ${b-c}`]; ans=c; ask=C; traps=[b, b+c, b-c];
      sol=`Dòng 1: ${A} = ${3*a} : 3 = ${a}<br>Dòng 2: ${B} = ${a*b} : ${a} = ${b}<br>Dòng 3: ${C} = ${b} − ${b-c} = <b>${c}</b>`; hint='Giải lần lượt từ dòng trên xuống dòng dưới!';
    }
    return {ans, traps, hint, sol, html:`<div class="ltext">Mỗi hình là một số. Hãy tìm số của hình ${ask}</div><div class="leq sym">${eqs.join('<br>')}</div><div class="ltext center" style="font-size:30px">${ask} = ?</div>`};
  },

  remain(L){
    let html, ans, traps=[], hint, sol;
    if(L===1){
      const k=rand(3,9), q=rand(2,9), r=rand(1,k-1), n=k*q+r;
      html=`<div class="ltext">Tìm số dư trong phép chia:</div><div class="leq">${n} : ${k} = ${q} (dư ${qq})</div>`;
      ans=r; traps=[k-r, q]; hint=`Lấy ${k} × ${q} rồi xem ${n} còn thừa ra bao nhiêu.`;
      sol=`${k} × ${q} = ${k*q}<br>${n} − ${k*q} = ${r}<br>Vậy ${n} : ${k} = ${q} (dư <b>${r}</b>)`;
      return {html, ans, traps, hint, sol, fill:[r]};
    }
    const k=rand(3,9);
    if(L===2){
      if(Math.random()<.5){ html=`<div class="ltext">Trong phép chia cho ${k}, số dư <b>lớn nhất</b> có thể là bao nhiêu?</div>`;
        ans=k-1; traps=[k, k+1]; hint='Số dư luôn <b>bé hơn</b> số chia.'; sol=`Số dư phải bé hơn ${k}, nên số dư lớn nhất là ${k} − 1 = <b>${k-1}</b>`; }
      else { const q=rand(3,12), r=rand(1,k-1); html=`<div class="ltext">Một số chia cho ${k} được ${q}, dư ${r}. Tìm số đó.</div>`;
        ans=k*q+r; traps=[k*q, k*q-r]; hint='Số bị chia = thương × số chia + số dư.'; sol=`${q} × ${k} + ${r} = ${k*q} + ${r} = <b>${ans}</b>`; }
    } else {
      if(Math.random()<.5){ const r=rand(1,k-1); let n=10; while(n%k!==r) n++;
        const list=[]; for(let v=r; v<=n; v+=k) list.push(v);
        html=`<div class="ltext">Tìm số <b>bé nhất có hai chữ số</b> mà khi chia cho ${k} thì dư ${r}.</div>`;
        ans=n; traps=[10+r, n+k]; hint=`Viết các số chia ${k} dư ${r}: bắt đầu từ ${r}, cứ cộng thêm ${k}...`;
        sol=`Các số chia ${k} dư ${r}: ${list.join(', ')}, ...<br>Số bé nhất có hai chữ số là <b>${n}</b>`; }
      else { const q=Math.floor(99/k), r=99%k; ans=q*k;
        html=`<div class="ltext">Tìm số <b>lớn nhất có hai chữ số</b> chia hết cho ${k}.</div>`;
        traps=[ans-k, 99, 90]; hint=`Số lớn nhất có hai chữ số là 99. Thử chia 99 cho ${k} xem!`;
        sol=`99 : ${k} = ${q}${r?` (dư ${r})`:''}<br>${r?`99 − ${r} = `:''}<b>${ans}</b> (vì ${q} × ${k} = ${ans})`; }
    }
    return {html, ans, traps, hint, sol};
  },

  backward(L){
    const x=rand(2,20); let v=x; const ops=[];
    for(let i=0;i<L;i++){
      const ch=['+','−','×'], divs=[2,3,4,5].filter(d=>v%d===0);
      if(divs.length && i>0) ch.push(':');
      let o=pick(ch), k;
      if(o==='+') k=rand(2,30);
      else if(o==='−'){ if(v<4){ o='+'; k=rand(2,30); } else k=rand(1,Math.min(v-1,30)); }
      else if(o==='×'){ k=rand(2,5); if(v*k>300){ o='+'; k=rand(2,20); } }
      else k=pick(divs);
      v=OPS[o](v,k); ops.push([o,k]);
    }
    const W={'+':'cộng thêm','−':'trừ đi','×':'nhân với',':':'chia cho'};
    const who=pick(['Huy','Ninja Đỏ','Robot Thép','Pháp Sư Băng']);
    let cur=v; const lines=[];
    for(let i=ops.length-1;i>=0;i--){ const [o,k]=ops[i], nv=OPS[INV[o]](cur,k); lines.push(`${cur} ${INV[o]} ${k} = ${nv}`); cur=nv; }
    let wrong=v; for(let i=ops.length-1;i>=0;i--){ const w=OPS[ops[i][0]](wrong,ops[i][1]); wrong=w==null?-1:w; }
    return {ans:x, traps:[wrong], hint:`Đi ngược lại: bắt đầu từ ${v}, làm phép tính <b>ngược</b> (cộng ↔ trừ, nhân ↔ chia).`,
      html:`<div class="ltext">${who} nghĩ ra một số. Lấy số đó ${ops.map(([o,k])=>`<b>${W[o]} ${k}</b>`).join(', rồi ')} thì được <b>${v}</b>. Hỏi ${who} đã nghĩ ra số nào?</div>`,
      sol:`Làm ngược từ kết quả ${v} trở về:<br>${lines.join('<br>')}<br>Số đã nghĩ là <b>${x}</b>`};
  },
};

let logicLv=1, logicCats=[];
function openLogic(){
  stopAll();
  logicLv=S.logicLv||1;
  logicCats=(S.logicCats&&S.logicCats.length)?S.logicCats.filter(k=>LOGIC_CATS[k]):Object.keys(LOGIC_CATS);
  renderLogicPick(); show('logicPick');
}
function renderLogicPick(){
  const L=[['🥉','Dễ','1 bước tính'],['🥈','Vừa','2 bước tính'],['🥇','Khó','Bẫy tư duy, suy luận']];
  $('#lvlBox').innerHTML=L.map((x,i)=>`<button class="lvbtn${logicLv===i+1?' on':''}" onclick="logicLv=${i+1};SFX.key();renderLogicPick()">${x[0]} ${x[1]}<small>${x[2]}</small></button>`).join('');
  $('#catBox').innerHTML=Object.entries(LOGIC_CATS).map(([k,c])=>{ const s=S.logic[k];
    return `<button class="chip2${logicCats.includes(k)?' on':''}" onclick="togCat('${k}')">${c.i} ${c.n}${s&&s.c+s.w?`<br><small>Đúng ${s.c}/${s.c+s.w}</small>`:''}</button>`; }).join('');
  $('#logicStart').disabled=!logicCats.length;
}
function togCat(k){ logicCats=logicCats.includes(k)?logicCats.filter(x=>x!==k):[...logicCats,k]; SFX.key(); renderLogicPick(); }
function allCats(){ logicCats=Object.keys(LOGIC_CATS); renderLogicPick(); }
function recordLogic(cat,ok){
  const st=S.logic[cat]||(S.logic[cat]={c:0,w:0});
  if(ok) st.c++; else st.w++;
  if(CUR){ touch(); if(ok) CUR.ok++; else { CUR.wrong++; const n=LOGIC_CATS[cat].n; if(!CUR.miss.includes(n)) CUR.miss.push(n); } }
  save();
}
const LOGIC_COIN=[0,2,4,6]; // xu mỗi câu đúng: Dễ, Vừa, Khó
function startLogic(lv,cats){
  lv=lv||logicLv; cats=cats||[...logicCats];
  if(!cats.length) return;
  S.logicLv=lv; S.logicCats=cats; save();
  stopAll();
  const order=[]; while(order.length<8) order.push(...shuffle([...cats])); order.length=8;
  G={mode:'logic',lv,cats,order,i:0,total:8,score:0,streak:0,earned:0,coins:0,lock:false,hintUsed:false};
  sessionStart('logic',`Mức ${LV_NAME[lv]}: ${cats.length===Object.keys(LOGIC_CATS).length?'tất cả dạng':cats.map(k=>LOGIC_CATS[k].n).join(', ')}`);
  $('#play').innerHTML=`
    <div class="hud"><button class="iconbtn" onclick="quit()">✖</button><div class="bar"><div id="prog"></div></div><div class="pill" id="cnt">1/8</div><div class="pill" id="streak">🔥 0</div></div>
    <div class="mrow"><div class="mascot sm" id="mas">${heroSVG()}</div><div class="bubble" id="bub">Suy nghĩ thật kỹ nhé, ${esc(nick())}! 🧠</div></div>
    <div class="card qcard"><div id="lcat" class="lcat"></div><div id="qText"></div>
      <div class="row" style="margin-top:6px"><button class="btn orange" id="hintBtn" onclick="logicHint()">💡 Gợi ý</button>${viVoice?'<button class="btn" onclick="readQ()">🔊 Đọc đề</button>':''}</div>
      <div id="lhint"></div><div id="fb" class="feedback"></div></div>
    <div id="answers" class="answers lg"></div>`;
  show('play'); nextLogic();
}
function nextLogic(){
  if(G.i>=G.total) return endLogic();
  const cat=G.order[G.i], p=LG[cat](G.lv);
  p.cat=cat; if(!p.opts) p.opts=numOpts(p.ans,p.traps);
  G.p=p; G.lock=false; G.hintUsed=false;
  $('#prog').style.width=(G.i/G.total*100)+'%'; $('#cnt').textContent=(G.i+1)+'/'+G.total;
  $('#lcat').textContent=`${LOGIC_CATS[cat].i} ${LOGIC_CATS[cat].n} • Mức ${LV_NAME[G.lv]}`;
  $('#qText').innerHTML=p.html; $('#lhint').innerHTML=''; $('#fb').innerHTML=''; $('#hintBtn').disabled=false;
  bubble(pick([`Suy nghĩ thật kỹ nhé, ${esc(nick())}! 🧠`,'Đọc kỹ đề bài nào! 📖','Bình tĩnh, từng bước một! 🐢','Câu này thử thách đây! ⚡','Bí quá thì bấm 💡 Gợi ý nhé!']));
  const box=$('#answers'); box.innerHTML=''; box.classList.remove('locked');
  p.opts.forEach((v,i)=>{ const b=document.createElement('button'); b.className='abtn c'+i; b.textContent=v; b.dataset.v=String(v); b.onclick=()=>onLogic(String(v),b); box.appendChild(b); });
  window.scrollTo(0,0);
}
function logicHint(){
  if(!G||G.mode!=='logic'||G.lock||G.hintUsed) return;
  G.hintUsed=true; touch(); SFX.key();
  $('#lhint').innerHTML=`<div class="hint">💡 ${G.p.hint}</div>`; $('#hintBtn').disabled=true;
}
function readQ(){
  const t=$('#qText').innerText.replace(/×/g,' nhân ').replace(/ : /g,' chia ').replace(/−/g,' trừ ').replace(/\+/g,' cộng ').replace(/=/g,' bằng ').replace(/\?/g,' mấy ');
  say(t);
}
function onLogic(v,btn){
  if(G.lock) return; G.lock=true;
  const p=G.p, ok=v===String(p.ans);
  recordLogic(p.cat,ok); G.i++;
  const qs=document.querySelectorAll('#qText .q');
  (p.fill||[]).forEach((f,i)=>{ if(qs[i]){ qs[i].textContent=f; qs[i].classList.add('filled'); } });
  $('#answers').classList.add('locked');
  document.querySelectorAll('#answers .abtn').forEach(b=>{ if(b.dataset.v===String(p.ans)) b.classList.add('right'); });
  $('#hintBtn').disabled=true;
  if(ok){
    G.score++; G.streak++; const st=G.hintUsed?1:2; G.earned+=st; addStars(st); const coin=LOGIC_COIN[G.lv]*(G.hintUsed?0.5:1); addCoins(coin); flyStar(btn);
    SFX.ok(); bubble(pick(PRAISE)); heroPose('#mas','win',900);
    $('#fb').innerHTML=`<div class="sol">✔ Đúng rồi! +${st} ⭐ +${coin} 🪙<br>${p.sol}</div>`;
  } else {
    btn.classList.add('wrong'); G.streak=0;
    SFX.bad(); bubble(pick(CHEER)); heroPose('#mas','hurt',900);
    $('#fb').innerHTML=`<div class="hint" style="text-align:left">📝 <b>Lời giải:</b><br>${p.sol}</div>`;
  }
  $('#streak').textContent='🔥 '+G.streak;
  showNext(nextLogic, G.i>=G.total?'Xem kết quả ➜':'Câu tiếp ➜');
}
function endLogic(){
  const lv=G.lv, cats=G.cats, sc=G.score, tot=G.total;
  const r = sc>=7?3 : sc>=5?2 : sc>=3?1 : 0, bonus = r===3?3:0;
  if(bonus) addStars(bonus);
  const earned=G.earned+bonus;
  const coins=G.coins;
  if(lv===3 && sc===tot) S.logicPerfect=true;
  setResult(`${sc}/${tot} câu đúng`);
  stopAll();
  const btns=[{t:'Chơi lại 🔁',c:'green',f:()=>startLogic(lv,cats)}];
  if(lv<3 && r>=2) btns.unshift({t:`Thử mức ${LV_NAME[lv+1]} ▶`,c:'purple',f:()=>startLogic(lv+1,cats)});
  showResult({rating:r, title:r===3?'Bộ não siêu cấp! 🧠⚡':TITLES[r], btns,
    text:`Mức <b>${LV_NAME[lv]}</b>: đúng <b>${sc}/${tot}</b> câu<br>Nhận <b>${earned} ⭐</b> và <b>${coins} 🪙</b> để mua đồ`});
}

// ================== HỌC BẢNG ==================
const TIPS={
  2:'✌️ Nhân 2 là <b>gấp đôi</b>: 2 × 7 = 7 + 7 = 14.<br>Kết quả luôn là số chẵn: 2, 4, 6, 8, 10...',
  3:'🔺 Đếm thêm 3: 3, 6, 9, 12, 15, 18, 21, 24, 27, 30.<br>Mẹo: 3 × n = 2 × n + n → 3 × 7 = 14 + 7 = 21.',
  4:'🍀 Nhân 4 = <b>gấp đôi rồi gấp đôi nữa</b>: 4 × 6 → 12 → 24.',
  5:'🖐️ Kết quả luôn tận cùng là <b>0 hoặc 5</b>.<br>Mẹo: nhân 10 rồi chia đôi: 5 × 8 = 80 : 2 = 40.',
  6:'🐙 <b>6 × số chẵn</b> → chữ số cuối giống số đó: 6×2=1<b>2</b>, 6×4=2<b>4</b>, 6×6=3<b>6</b>, 6×8=4<b>8</b>.<br>Mẹo: 6 × n = 5 × n + n → 6 × 7 = 35 + 7 = <b>42</b>.<br>🔄 Đổi chỗ: 6 × 3 = 3 × 6 — bé đã thuộc bảng 2-5 thì đã biết sẵn nhiều câu rồi!',
  7:'🦖 Nhớ dãy <b>5 - 6 - 7 - 8</b>: <b>56 = 7 × 8</b>.<br>Vần vui: "Bảy bảy <b>bốn chín</b>" (7×7=49), "Bảy sáu <b>bốn hai</b>" (7×6=42).<br>Mẹo: 7 × n = 5 × n + 2 × n → 7 × 6 = 30 + 12 = 42.',
  8:'🤖 Nhân 8 = <b>gấp đôi 3 lần</b>: 8 × 7 → 14 → 28 → 56.<br>Chữ số cuối giảm dần: 8, 6, 4, 2, 0, 8, 6, 4, 2, 0.<br>Mẹo: 8 × n = 10 × n − 2 × n → 8 × 6 = 60 − 12 = 48.',
  9:'🐉 Số chục <b>tăng 1</b>, số đơn vị <b>giảm 1</b>: 09, 18, 27, 36, 45, 54, 63, 72, 81, 90.<br>Tổng 2 chữ số luôn bằng <b>9</b>: 9×7 = 63 (6+3=9).<br>Mẹo: 9 × n = 10 × n − n → 9 × 7 = 70 − 7 = 63.<br>✋ <b>Bấm vào một dòng</b> để xem mẹo bàn tay thần kỳ!'
};
let learnT=6, hideAns=false, learnSel=0;
function openLearn(t){
  stopAll(); if(t) learnT=t; learnSel=0; sessionStart('learn','Bảng '+learnT); renderLearn(); show('learn');
}
function renderLearn(){
  if(CUR && CUR.mode==='learn'){
    touch();
    if(!CUR.viewed.includes(learnT)) CUR.viewed.push(learnT);
    CUR.label='Bảng '+CUR.viewed.join(', ');
  }
  const tabs=$('#ltabs'); tabs.innerHTML='';
  for(let t=2;t<=9;t++){
    const b=document.createElement('button'); b.className='tab'+(t===learnT?' on':'')+(t>=6?' hot':'');
    b.textContent='× '+t; b.onclick=()=>{ clearTimeout(readTimer); readTimer=null; $('#readBtn').textContent='🔊 Đọc cả bảng'; learnT=t; learnSel=0; SFX.key(); renderLearn(); };
    tabs.appendChild(b);
  }
  const box=$('#ltable'); box.innerHTML='';
  for(let b=1;b<=10;b++){
    const r=document.createElement('button');
    r.className='lrow'+(b===learnSel?' sel':'')+(hideAns?' hidden':'');
    r.innerHTML=`${learnT} × ${b} = <span class="ans">${learnT*b}</span>`;
    r.onclick=()=>{ if(hideAns) r.classList.toggle('hidden'); selRow(b); };
    box.appendChild(r);
  }
  $('#ltip').innerHTML=TIPS[learnT];
  $('#hideBtn').textContent=hideAns?'👀 Hiện đáp án':'🙈 Che đáp án';
  renderExtra();
}
function selRow(b){
  learnSel=b; sayFact(learnT,b); SFX.key(); touch();
  document.querySelectorAll('#ltable .lrow').forEach((r,i)=>r.classList.toggle('sel',i+1===b));
  renderExtra();
}
function renderExtra(){
  const t=learnT, b=learnSel;
  let h=`<div class="fnote">Đếm thêm ${t}:</div><div class="strip">`;
  for(let i=1;i<=10;i++) h+=`<span class="${b&&i<=b?'on':''}">${t*i}</span>`;
  h+='</div>';
  if(t===9 && b>=1){
    h+='<div class="fingers">';
    for(let i=1;i<=10;i++) h+=`<div class="fg${i===b?' down':''}${i===6?' gap':''}">${i}</div>`;
    h+=`</div><div class="fnote">Gập ngón thứ <b>${b}</b>: bên trái còn <b>${b-1}</b> ngón (= ${b-1} chục), bên phải còn <b>${10-b}</b> ngón (= ${10-b} đơn vị) → 9 × ${b} = <b style="color:#e8590c">${9*b}</b></div>`;
  } else if(b>=1){
    h+=`<div class="hint" style="text-align:center">💡 ${hintFor(t,b)}</div>`;
  }
  $('#lextra').innerHTML=h;
}
function toggleHide(){ hideAns=!hideAns; renderLearn(); }
function readAll(){
  if(readTimer){ clearTimeout(readTimer); readTimer=null; $('#readBtn').textContent='🔊 Đọc cả bảng'; return; }
  $('#readBtn').textContent='⏹ Dừng đọc';
  let b=1;
  const step=()=>{
    if(!$('#learn').classList.contains('active')||b>10){ readTimer=null; $('#readBtn').textContent='🔊 Đọc cả bảng'; return; }
    const rows=document.querySelectorAll('#ltable .lrow'); if(hideAns) rows[b-1].classList.remove('hidden');
    selRow(b); b++; readTimer=setTimeout(step,2300);
  };
  step();
}

// ================== THÀNH TÍCH ==================
let colTab=null;
function setSkin(i){ S.skin=i; save(); updateTop(); SFX.ok(); toast(`🎨 Đã mặc trang phục "${SKINS[i].n}"`); openProgress(colTab); }
function openProgress(tab){
  const y=window.scrollY;
  stopAll(); checkAch();
  if(tab!==undefined) colTab=tab; else colTab=Math.max(0,curCol());
  const nAch=Object.keys(S.ach).length, A=ACH();
  let h=`<div class="card center"><div style="font-size:40px;font-weight:900">⭐ ${S.stars}</div>
    <div style="font-weight:700">🃏 Thẻ chiến binh: ${earnedCount()}/${TOTAL_CARDS} • 🏅 Thẻ thành tích: ${nAch}/${A.length} • 🎨 Trang phục: ${SKINS.filter((_,i)=>skinOwned(i)).length}/${SKINS.length}</div></div>`;
  h+=`<div class="card"><h2>🃏 Bộ sưu tập thẻ</h2><div class="tabs">${COLS.map((C,i)=>{ const lk=i>0&&!colDone(i-1);
      return `<button class="tab${colTab===i?' on':''}" onclick="openProgress(${i})">${lk?'🔒':C.icon} ${ownedOf(i).length}/${C.cards.length}</button>`; }).join('')}
    <button class="tab${colTab==='ach'?' on':''}" onclick="openProgress('ach')">🏅 ${nAch}/${A.length}</button></div>`;
  if(colTab==='ach'){
    h+=`<h3 class="center">🏅 Thẻ Thành Tích</h3><p class="center note">Thẻ thành tích không đổi bằng sao được, con phải <b>đạt mục tiêu học tập</b> mới nhận được!</p>
      <div class="stk2">${A.map(a=>{ const own=!!S.ach[a.id];
        return cardTile(Object.assign({b:a.b,r:3},a.look),own,a.n,own?'✅ '+a.d:a.d+(a.prog?`<br>👉 Hiện tại: ${a.prog()}`:''),true); }).join('')}</div>`;
  } else {
    const C=COLS[colTab], lk=colTab>0&&!colDone(colTab-1), own=ownedOf(colTab);
    h+=`<h3 class="center">${C.icon} ${C.name}</h3>
      <p class="center note">${lk?`🔒 Hoàn thành bộ "${COLS[colTab-1].name}" để mở khóa bộ này.`:`Mỗi rương thẻ cần ${C.cost} ⭐ • Hoàn thành bộ này → mở khóa trang phục <b>${SKINS[colTab+1].n}</b>`}</p>
      <div class="stk2" style="background:${C.bg};padding:8px;border-radius:16px">${C.cards.map((cd,i)=>cardTile(cd,own.includes(i),cd.n,RARITY[cd.r].n)).join('')}</div>`;
  }
  h+=`<div class="legend"><span class="rl r0">Thường</span><span class="rl r1">Hiếm</span><span class="rl r2">Siêu hiếm</span><span class="rl r3">Huyền thoại</span></div></div>`;
  h+=`<div class="card"><h2>🎨 Trang phục của ${esc(nick())}</h2><div class="stk2">${SKINS.map((k,i)=>{ const un=skinOwned(i);
      return `<div class="cardS skin${S.skin===i?' on':''}${un?'':' no'}"${un?` onclick="setSkin(${i})"`:''}>${stick(skinLook(k))}<div>${un||k.price?k.n:'???'}</div><div class="csub">${S.skin===i?'✅ Đang mặc':un?'Bấm để mặc':k.price?`🛒 ${k.price} 🪙 ở Cửa hàng`:`Hoàn thành bộ ${COLS[i-1].icon} để mở`}</div></div>`; }).join('')}</div>
    <div class="row"><button class="btn orange" onclick="openShop('skin')">🛒 Cửa hàng</button></div></div>`;
  h+=`<div class="card"><h2>⚡ Cấp bậc của ${esc(nick())}</h2><div class="stk2">${RANKS.map((R,i)=>{ const own=S.stars>=R.min;
      return `<div class="cardS${own?'':' no'}">${stick(rankLook(R))}<div>${R.n}<br>${R.min} ⭐</div></div>`; }).join('')}</div></div>`;
  h+=`<div class="card"><h2>📊 Mức độ thuộc bảng</h2>`;
  for(let t=2;t<=9;t++){ const m=mastery(t); h+=`<div class="tm"><span style="width:70px">${t>=6?'⭐':''}× ${t}</span><div class="bar"><div style="width:${m}%"></div></div><span style="width:50px;text-align:right">${m}%</span></div>`; }
  h+=`<p class="center" style="font-weight:700;margin-bottom:6px">Bảng chi tiết (ô đỏ = hay sai, cần ôn thêm)</p><div class="mgridP"><div class="h"></div>`;
  for(let b=1;b<=10;b++) h+=`<div class="h">${b}</div>`;
  for(let t=2;t<=9;t++){
    h+=`<div class="h">× ${t}</div>`;
    for(let b=1;b<=10;b++){
      const f=getF(t,b);
      h+=`<div class="${levelOf(f).cls}" title="Đúng ${f.c} • Sai ${f.w}">${t*b}</div>`;
    }
  }
  h+=`</div><div class="legend"><span class="b0">Chưa làm</span><span class="bw">Hay sai</span><span class="b2">Đang nhớ</span><span class="b4">Khá thuộc</span><span class="b5">Thuộc lòng</span></div></div>`;
  const bests=Object.entries(S.best);
  if(bests.length) h+=`<div class="card"><h2>⏱️ Kỷ lục 60 giây</h2>${bests.map(([k,v])=>`<div class="tm">Bảng ${k}: <b>${v}</b> câu</div>`).join('')}</div>`;
  h+=`<div class="card center"><button class="btn purple big" onclick="openReport()">👨‍👩‍👧 Báo cáo học tập cho bố mẹ</button></div>`;
  $('#progBody').innerHTML=h; show('progress');
  if(tab!==undefined) window.scrollTo(0,y);
  setTimeout(showPendingStickers,400);
}

// ================== BÁO CÁO CHO BỐ MẸ ==================
let histLimit=30;
const WD=['CN','T2','T3','T4','T5','T6','T7'];
const esc = s => String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
function fmtDur(sec){ if(sec<60) return sec+' giây'; const m=Math.floor(sec/60), s=sec%60; return m+' phút'+(s?' '+s+' giây':''); }
const pctTxt = (ok,q) => q ? Math.round(ok/q*100)+'%' : '–';
const fmtTime = t => { const d=new Date(t); return pad2(d.getDate())+'/'+pad2(d.getMonth()+1)+' '+pad2(d.getHours())+':'+pad2(d.getMinutes()); };
const factTxt = k => /^\d+x\d+$/.test(k) ? k.replace('x',' × ') : k;
function weakFacts(n=10){
  const score=f=>f.w/(f.c+f.w) + f.w*0.1 - f.box*0.1;
  return Object.entries(S.facts).map(([k,f])=>{ const [a,b]=k.split('x').map(Number); return Object.assign({a,b},f); })
    .filter(f=>f.w>0).sort((x,y)=>score(y)-score(x)).slice(0,n);
}
function studyStreak(){
  let n=0; const d=new Date();
  if(!S.days[dayKey(d)]) d.setDate(d.getDate()-1);
  while(S.days[dayKey(d)]){ n++; d.setDate(d.getDate()-1); }
  return n;
}
function statBox(title,big,small,bg){ return `<div class="stat" style="background:${bg}"><div class="st">${title}</div><div class="sb">${big}</div><div class="ss">${small}</div></div>`; }
function openReport(){ stopAll(); histLimit=30; renderReport(); show('report'); }
function renderReport(){
  const zero={sec:0,q:0,ok:0}, today=S.days[dayKey()]||zero, w={sec:0,q:0,ok:0}, days=[];
  for(let i=6;i>=0;i--){ const d=new Date(); d.setDate(d.getDate()-i); const x=S.days[dayKey(d)]||zero; days.push({d,x}); w.sec+=x.sec; w.q+=x.q; w.ok+=x.ok; }
  const all=Object.values(S.days).reduce((a,x)=>({sec:a.sec+x.sec,q:a.q+x.q,ok:a.ok+x.ok}),{sec:0,q:0,ok:0});
  let h=`<div class="card"><h2>📅 Tổng quan của ${esc(nm())}</h2><div class="stats">
    ${statBox('Hôm nay',fmtDur(today.sec),`${today.q} câu • đúng ${pctTxt(today.ok,today.q)}`,'#e7f5ff')}
    ${statBox('7 ngày qua',fmtDur(w.sec),`${w.q} câu • đúng ${pctTxt(w.ok,w.q)}`,'#ebfbee')}
    ${statBox('Chuỗi ngày học',studyStreak()+' ngày 🔥','liên tiếp','#fff4e6')}
    ${statBox('Từ trước tới nay',fmtDur(all.sec),`${S.log.length} lượt • ${all.q} câu • đúng ${pctTxt(all.ok,all.q)}`,'#f3f0ff')}
  </div></div>`;

  const maxSec=Math.max(600,...days.map(o=>o.x.sec));
  h+=`<div class="card"><h2>📈 7 ngày gần nhất</h2><div class="chart">${days.map(({d,x})=>`
    <div class="col"><div class="val">${x.sec?Math.max(1,Math.round(x.sec/60))+' phút':''}</div>
      <div class="bwrap"><div class="barv" style="height:${x.sec/maxSec*100}%"></div></div>
      <div class="lbl">${WD[d.getDay()]}<br>${pad2(d.getDate())}/${pad2(d.getMonth()+1)}</div>
      <div class="acc">${x.q?pctTxt(x.ok,x.q)+' đúng':''}</div></div>`).join('')}</div>
    <p class="center note">Cột = số phút học trong ngày • % = tỉ lệ trả lời đúng</p></div>`;

  const weak=weakFacts(10);
  h+=`<div class="card"><h2>🔴 10 câu bé hay sai nhất</h2>`;
  if(!weak.length) h+=`<p class="center note">Chưa có câu sai nào. Tuyệt vời! 🎉</p>`;
  else h+=`<div class="wlist">${weak.map((f,i)=>{ const L=levelOf(f); return `<div class="witem"><span class="wn">${i+1}</span><b>${f.a} × ${f.b} = ${f.a*f.b}</b><span class="wc">Sai ${f.w}/${f.c+f.w} lần</span><span class="tag ${L.cls}">${L.txt}</span></div>`; }).join('')}</div>
    <div class="row"><button class="btn purple" onclick="startReview()">💪 Cho bé luyện ngay các câu này</button></div>`;
  h+='</div>';

  const lg=Object.entries(LOGIC_CATS).map(([k,c])=>({c,s:S.logic[k]||{c:0,w:0}}));
  h+=`<div class="card"><h2>🧠 Thử thách tư duy</h2>`;
  if(!lg.some(x=>x.s.c+x.s.w)) h+=`<p class="center note">Bé chưa làm bài tư duy nào.</p>`;
  else h+=lg.map(({c,s})=>{ const n=s.c+s.w; return `<div class="tm"><span style="width:210px">${c.i} ${c.n}</span><div class="bar"><div style="width:${n?s.c/n*100:0}%"></div></div><span style="width:130px;text-align:right">${n?`đúng ${s.c}/${n} (${pctTxt(s.c,n)})`:'chưa làm'}</span></div>`; }).join('')
    +`<p class="center note">Dạng nào tỉ lệ đúng thấp, bố mẹ có thể chọn riêng dạng đó ở mức Dễ để bé luyện thêm.</p>`;
  h+='</div>';

  const dv=LEVELS.map((L,i)=>({L,i,s:S.skills[L.id]})).filter(x=>x.L.div);
  h+=`<div class="card"><h2>➗ Phép chia (Đại chiến Stickman)</h2>`;
  h+= dv.some(x=>x.s) ? dv.filter(x=>x.s).map(({L,i,s})=>{ const n=s.c+s.w;
      return `<div class="tm"><span style="width:260px">Màn ${i+1}: ${L.desc}</span><div class="bar"><div style="width:${s.c/n*100}%"></div></div><span style="width:130px;text-align:right">đúng ${s.c}/${n} (${pctTxt(s.c,n)})</span></div>`; }).join('')
    : `<p class="center note">Bé chưa chơi màn phép chia nào (từ Thế giới 2 trở đi).</p>`;
  h+=`<p class="center note">Các màn phép chia mở khóa lần lượt sau khi bé thắng Chúa Tể Bóng Tối (trùm Thế giới 1).<br>Nếu muốn bé luyện phép chia ngay, bố mẹ có thể mở khóa tất cả các màn:</p>
    <div class="row"><button class="btn ${S.unlockAll?'gray':'purple'}" onclick="S.unlockAll=!S.unlockAll;save();renderReport();toast(S.unlockAll?'🔓 Đã mở khóa tất cả các màn':'🔒 Các màn mở khóa lần lượt như cũ')">${S.unlockAll?'🔒 Khóa lại (mở lần lượt)':'🔓 Mở khóa tất cả các màn'}</button></div></div>`;

  const logs=S.log.slice().reverse();
  h+=`<div class="card"><h2>📒 Nhật ký từng lượt chơi</h2>`;
  if(!logs.length) h+=`<p class="center note">Chưa có lượt chơi nào.</p>`;
  else {
    h+=`<div class="tblwrap"><table class="hist"><thead><tr><th>Thời gian</th><th>Chế độ</th><th>Nội dung</th><th>Kết quả</th><th>Đúng</th><th>Sai</th><th>Thời lượng</th><th>Câu sai</th></tr></thead><tbody>
      ${logs.slice(0,histLimit).map(e=>`<tr><td>${fmtTime(e.t)}</td><td>${MODE_NAME[e.mode]||esc(e.mode)}</td><td>${esc(e.label)}</td><td>${esc(e.result)}</td><td class="ok">${e.ok}</td><td class="ng">${e.wrong}</td><td>${fmtDur(e.sec)}</td><td class="ng">${(e.miss||[]).map(factTxt).join(', ')}</td></tr>`).join('')}
      </tbody></table></div>`;
    if(logs.length>histLimit) h+=`<div class="row"><button class="btn gray" onclick="histLimit+=30;renderReport()">Xem thêm (còn ${logs.length-histLimit} lượt)</button></div>`;
  }
  h+='</div>';

  h+=shopReport();
  h+=`<div class="card"><h2>💾 Xuất báo cáo &amp; sao lưu</h2>
    <div class="row"><button class="btn green" onclick="exportLog()">📄 Nhật ký học (Excel)</button><button class="btn green" onclick="exportFacts()">📄 Đúng/sai từng phép nhân (Excel)</button></div>
    <div class="row"><button class="btn" onclick="backup()">💾 Sao lưu dữ liệu</button><button class="btn orange" onclick="$('#restoreIn').click()">📂 Khôi phục từ file sao lưu</button></div>
    <p class="note">• File báo cáo mở bằng Excel hoặc Google Sheets.<br>• Dữ liệu chỉ lưu trong trình duyệt trên máy này. Nên <b>sao lưu</b> định kỳ (VD mỗi tuần) để không bị mất khi xóa lịch sử trình duyệt, đổi trình duyệt hoặc đổi máy.</p></div>`;

  h+=`<div class="card"><h2>💡 Gợi ý cho bố mẹ</h2><div class="tip">
    • Cho bé chơi <b>10–15 phút mỗi ngày</b>, đều đặn hiệu quả hơn chơi dồn. Theo dõi "Chuỗi ngày học" ở trên.<br>
    • Thứ tự gợi ý: <b>📖 Học bảng</b> → <b>🃏 Lật thẻ</b> → <b>🎯 Đố vui</b> → <b>⚔️ Đại chiến Stickman</b> → <b>⏱️ Đua 60 giây</b>. Khi bé đã thuộc bảng, chơi thêm <b>🧠 Thử thách tư duy</b> (bắt đầu từ mức Dễ).<br>
    • Ở Thử thách tư duy, hãy khuyến khích bé <b>đọc kỹ đề, tự giải trước</b> rồi mới bấm "Gợi ý". Sau mỗi câu, cùng bé đọc phần <b>lời giải</b>.<br>
    • Game tự ghi nhớ câu bé hay sai và <b>hỏi lại nhiều hơn</b>. Dùng nút "Cho bé luyện ngay các câu này" để ôn tập trung.<br>
    • Thời lượng chỉ tính lúc bé thực sự thao tác (bỏ qua lúc bé để máy rồi đi chỗ khác).<br>
    • Có thể đổi ⭐ lấy phần thưởng thật (VD: 100 ⭐ = 1 cây kem 🍦) để bé thêm động lực!</div>
    <div class="row"><button class="btn" onclick="askName()">✏️ Đổi tên / biệt danh</button><button class="btn red" onclick="resetAll()">🗑️ Xóa toàn bộ dữ liệu</button></div></div>`;
  $('#reportBody').innerHTML=h;
}
function startReview(){
  const w=weakFacts(10).map(f=>({a:f.a,b:f.b}));
  if(w.length) startQuiz([...new Set(w.map(f=>f.a))],w);
}

// Excel: dùng UTF-16LE + phân cách bằng Tab để mở đúng tiếng Việt với mọi cài đặt vùng (Region) của Windows
function excelBlob(rows){
  const txt=rows.map(r=>r.map(v=>String(v==null?'':v).replace(/[\t\r\n]+/g,' ')).join('\t')).join('\r\n');
  const buf=new Uint16Array(txt.length+1); buf[0]=0xFEFF;
  for(let i=0;i<txt.length;i++) buf[i+1]=txt.charCodeAt(i);
  return new Blob([buf],{type:'text/csv;charset=utf-16le'});
}
function download(name,blob){
  const a=document.createElement('a'); a.href=URL.createObjectURL(blob); a.download=name;
  document.body.appendChild(a); a.click();
  setTimeout(()=>{ URL.revokeObjectURL(a.href); a.remove(); },1000);
}
const fileTag = () => (nm().replace(/[^\p{L}\p{N}]+/gu,'_')||'Be')+'_'+dayKey();
const plainMode = m => (MODE_NAME[m]||m).replace(/^\S+\s/,'');
function exportLog(){
  const rows=[['NHẬT KÝ HỌC CỬU CHƯƠNG - '+nm()],[],
    ['Ngày','Giờ','Chế độ','Nội dung','Kết quả','Số câu đúng','Số câu sai','Tỉ lệ đúng','Thời lượng (giây)','Các câu sai']];
  S.log.forEach(e=>{ const d=new Date(e.t);
    rows.push([dayKey(d),pad2(d.getHours())+':'+pad2(d.getMinutes()),plainMode(e.mode),e.label,e.result,e.ok,e.wrong,pctTxt(e.ok,e.ok+e.wrong),e.sec,(e.miss||[]).map(factTxt).join(', ')]); });
  rows.push([],['THỐNG KÊ THEO NGÀY'],['Ngày','Thời gian học (phút)','Số câu','Số câu đúng','Tỉ lệ đúng']);
  Object.keys(S.days).sort().forEach(k=>{ const x=S.days[k]; rows.push([k,Math.round(x.sec/60),x.q,x.ok,pctTxt(x.ok,x.q)]); });
  download(`NhatKy_CuuChuong_${fileTag()}.csv`,excelBlob(rows)); toast('📄 Đã xuất nhật ký');
}
function exportFacts(){
  const rows=[['KẾT QUẢ TỪNG PHÉP NHÂN - '+nm()],[],['Bảng','Phép tính','Kết quả','Số lần đúng','Số lần sai','Tỉ lệ đúng','Mức độ']];
  for(let t=2;t<=9;t++) for(let b=1;b<=10;b++){ const f=getF(t,b); rows.push([t,`${t} × ${b}`,t*b,f.c,f.w,pctTxt(f.c,f.c+f.w),levelOf(f).txt]); }
  rows.push([],['Bảng','% thuộc']);
  for(let t=2;t<=9;t++) rows.push([t,mastery(t)+'%']);
  rows.push([],['THỬ THÁCH TƯ DUY'],['Dạng bài','Số câu đúng','Số câu sai','Tỉ lệ đúng']);
  Object.entries(LOGIC_CATS).forEach(([k,c])=>{ const s=S.logic[k]||{c:0,w:0}; rows.push([c.n,s.c,s.w,pctTxt(s.c,s.c+s.w)]); });
  rows.push([],['PHÉP CHIA (ĐẠI CHIẾN STICKMAN)'],['Màn','Dạng bài','Số câu đúng','Số câu sai','Tỉ lệ đúng','Sao đạt được']);
  LEVELS.forEach((L,i)=>{ if(!L.div) return; const s=S.skills[L.id]||{c:0,w:0}; rows.push([i+1,L.desc,s.c,s.w,pctTxt(s.c,s.c+s.w),lvStars(L)+'/3']); });
  download(`KetQua_CuuChuong_${fileTag()}.csv`,excelBlob(rows)); toast('📄 Đã xuất bảng kết quả');
}
function backup(){
  const data={app:'SieuNhanCuuChuong',version:DATA_VERSION,exported:new Date().toISOString(),data:S};
  download(`SaoLuu_CuuChuong_${fileTag()}.json`,new Blob([JSON.stringify(data)],{type:'application/json'}));
  toast('💾 Đã sao lưu');
}
// Đọc được file sao lưu của mọi phiên bản cũ (v1 trở đi), chuyển sang cấu trúc mới trước khi ghi đè
function restore(input){
  const file=input.files[0]; input.value=''; if(!file) return;
  const rd=new FileReader();
  rd.onload=()=>{
    let obj, data, next;
    try{
      obj=JSON.parse(rd.result); data=obj&&isValidData(obj.data)?obj.data:obj;
      if(!isValidData(data)) throw new Error('bad');
    }catch(e){ alert('File không hợp lệ. Hãy chọn file SaoLuu_CuuChuong_....json'); return; }
    if(dataVersion(data)>DATA_VERSION){ alert('File sao lưu này từ phiên bản game mới hơn. Hãy mở bản game mới nhất để khôi phục.'); return; }
    try{ next=migrate(data); }catch(e){ alert('Không chuyển được dữ liệu từ file sao lưu này. Dữ liệu hiện tại vẫn được giữ nguyên.'); return; }
    const when=obj.exported?new Date(obj.exported).toLocaleString('vi-VN'):'?';
    if(!confirm(`Khôi phục dữ liệu của "${next.name||'bé'}" (sao lưu lúc ${when}, phiên bản ${dataVersion(data)})?\nDữ liệu hiện tại sẽ bị thay thế.`)) return;
    S=next; _ach=null; save(); updateTop(); renderReport(); goHome(); toast('✅ Đã khôi phục dữ liệu');
  };
  rd.readAsText(file);
}
function resetAll(){
  if(!confirm('Xóa toàn bộ sao, thẻ chiến binh, nhật ký và tiến bộ của bé?\n(Nên bấm "Sao lưu dữ liệu" trước)')) return;
  S=Object.assign(defs(),{name:S.name,nick:S.nick,welcomed:true}); _ach=null; save(); updateTop(); openReport();
}
function askName(){
  showModal(`<div class="mascot" style="display:inline-block">${heroSVG('win')}</div><h2>Tên &amp; biệt danh chiến binh</h2>
    <input id="nameIn" maxlength="20" placeholder="Tên của bé" value="${esc(S.name)}">
    <input id="nickIn" maxlength="24" placeholder="Biệt danh (VD: Huy Tia Chớp)" value="${esc(nick())}">
    <button class="btn green big" onclick="saveName()">Lưu ▶</button>`);
  setTimeout(()=>{ const i=$('#nameIn'); i.focus(); ['#nameIn','#nickIn'].forEach(s=>$(s).onkeydown=e=>{ if(e.key==='Enter') saveName(); }); },100);
}
function saveName(){
  const clean=s=>s.trim().replace(/[<>&"]/g,'');
  S.name=clean($('#nameIn').value)||'Gia Huy'; S.nick=clean($('#nickIn').value)||'Huy Tia Chớp';
  save(); closeModal(); updateTop(); goHome();
}
function welcome(){
  S.welcomed=true; save();
  showModal(`<h2>🎁 Món quà dành tặng<br><span style="color:#1864ab;font-size:34px">${esc(S.name)}</span></h2>
    <div class="bigS">${heroSVG('win',['aura'])}</div>
    <p style="font-size:19px;font-weight:700;line-height:1.5">Từ hôm nay, con là chiến binh<br><span class="nick">⚡ ${esc(nick())} ⚡</span><br>
    Hãy dùng sức mạnh <b>cửu chương</b> để hạ gục các Stickman bóng tối, lên cấp và sưu tầm thẻ chiến binh nhé!</p>
    <p style="font-size:16px;color:#868e96">— Bố mẹ yêu con ❤️ —</p>
    <button class="btn green big" onclick="closeModal()">Chiến thôi! ⚔️</button>`);
  SFX.win(); confetti(40);
}

