// ================== CỬA HÀNG (mua đồ bằng xu 🪙) ==================
// Mỗi món có id cố định: khi mua lưu S.inv[id] = thời điểm mua, khi dùng lưu S.equip[slot] = id. Không đổi hoặc dùng lại id cũ.
// Món chưa chọn ở một ô (slot) thì nhân vật dùng đồ theo cấp bậc.
const SLOT_OF={band:'head',helmet:'head',hat:'head',crown:'head',pirate:'head',spacehelm:'head',halo:'head',cap:'head',ears:'head',
  spiky:'hair',flame:'hair',cape:'back',wings:'back',scarf:'back',
  sword:'weapon',staff:'weapon',bow:'weapon',hammer:'weapon',spear:'weapon',lsword:'weapon',shield:'off',shield2:'off'};
const SHOP_TABS=[
  {k:'skin',n:'Trang phục',ic:'🎨'},{k:'weapon',n:'Vũ khí',ic:'⚔️'},{k:'off',n:'Khiên',ic:'🛡️'},{k:'head',n:'Mũ',ic:'👑'},
  {k:'back',n:'Áo choàng',ic:'🦸'},{k:'aura',n:'Hào quang',ic:'✨'},{k:'pet',n:'Thú cưng',ic:'🐾'}];
const SHOP_ITEMS=[
  {id:'w-sword', slot:'weapon',n:'Kiếm Thép',          acc:'sword', price:40},
  {id:'w-bow',   slot:'weapon',n:'Cung Gỗ',            acc:'bow',   price:60},
  {id:'w-staff', slot:'weapon',n:'Gậy Phép Băng',      acc:'staff', price:90},
  {id:'w-hammer',slot:'weapon',n:'Búa Sấm Sét',        acc:'hammer',price:150},
  {id:'w-spear', slot:'weapon',n:'Thương Rồng',        acc:'spear', price:200},
  {id:'w-lsword',slot:'weapon',n:'Kiếm Ánh Sáng',      acc:'lsword',price:320},
  {id:'o-shield',slot:'off',   n:'Khiên Tròn',         acc:'shield',price:80},
  {id:'o-dragon',slot:'off',   n:'Khiên Rồng',         acc:'shield2',price:220},
  {id:'h-cap',   slot:'head',  n:'Mũ Lưỡi Trai',       acc:'cap',   price:30},
  {id:'h-ears',  slot:'head',  n:'Tai Mèo',            acc:'ears',  price:40},
  {id:'h-helmet',slot:'head',  n:'Mũ Sắt',             acc:'helmet',price:60},
  {id:'h-pirate',slot:'head',  n:'Mũ Cướp Biển',       acc:'pirate',price:70},
  {id:'h-hat',   slot:'head',  n:'Mũ Phù Thủy',        acc:'hat',   price:90},
  {id:'h-space', slot:'head',  n:'Mũ Phi Hành Gia',    acc:'spacehelm',price:150},
  {id:'h-halo',  slot:'head',  n:'Vòng Thiên Thần',    acc:'halo',  price:200},
  {id:'h-crown', slot:'head',  n:'Vương Miện',         acc:'crown', price:300},
  {id:'b-scarf', slot:'back',  n:'Khăn Quàng Ninja',   acc:'scarf', price:40},
  {id:'b-cape',  slot:'back',  n:'Áo Choàng Siêu Nhân',acc:'cape',  price:60},
  {id:'b-wings', slot:'back',  n:'Cánh Thiên Thần',    acc:'wings', price:250},
  {id:'a-gold',  slot:'aura',  n:'Hào Quang Vàng',     aura:'gold', price:120},
  {id:'a-blue',  slot:'aura',  n:'Hào Quang Băng',     aura:'blue', price:150},
  {id:'a-green', slot:'aura',  n:'Hào Quang Rừng Xanh',aura:'green',price:150},
  {id:'a-pink',  slot:'aura',  n:'Hào Quang Hoa',      aura:'pink', price:150},
  {id:'a-dark',  slot:'aura',  n:'Hào Quang Bóng Tối', aura:'dark', price:200},
  {id:'p-dog',   slot:'pet',   n:'Cún Con',            pet:'🐶',    price:100},
  {id:'p-cat',   slot:'pet',   n:'Mèo Mun',            pet:'🐱',    price:100},
  {id:'p-rabbit',slot:'pet',   n:'Thỏ Trắng',          pet:'🐰',    price:120},
  {id:'p-fox',   slot:'pet',   n:'Cáo Lửa',            pet:'🦊',    price:150},
  {id:'p-panda', slot:'pet',   n:'Gấu Trúc',           pet:'🐼',    price:180},
  {id:'p-dragon',slot:'pet',   n:'Rồng Con',           pet:'🐲',    price:300},
  {id:'p-unicorn',slot:'pet',  n:'Kỳ Lân',             pet:'🦄',    price:350},
];
const ITEM={}; SHOP_ITEMS.forEach(x=>{ ITEM[x.id]=x; });
const EFFECT_TXT={off:'🛡️ Đỡ 1 câu sai mỗi trận: con không bị mất tim.', pet:'💡 Trong trận, bấm nút thú cưng để gạch bớt 1 đáp án sai (1 lần mỗi trận).'};

function applyItem(look,it){
  if(it.none) return;
  if(it.slot==='pet') look.pet=it.pet;
  else if(it.slot==='aura'){ if(!look.acc.includes('aura')) look.acc.push('aura'); look.aura=it.aura; }
  else look.acc=look.acc.filter(a=>SLOT_OF[a]!==it.slot).concat(it.acc);
}
// Ghép đồ đang dùng vào dáng nhân vật theo cấp bậc. tryItem: món đang mặc thử trong cửa hàng ({slot, none:true} = bỏ món ở ô đó)
function equipLook(look,extra=[],tryItem=null){
  const eq=S.equip||{};
  Object.keys(eq).forEach(sl=>{ const it=ITEM[eq[sl]]; if(it && S.inv[it.id] && !(tryItem && tryItem.slot===sl)) applyItem(look,it); });
  if(tryItem) applyItem(look,tryItem);
  look.acc=look.acc.concat(extra);
  return look;
}
const hasShield = look => look.acc.includes('shield') || look.acc.includes('shield2');

// ---------- Màn hình cửa hàng ----------
let shopTab='skin', shopSel=null;
function openShop(tab){
  stopAll(); shopTab=tab||shopTab; shopSel=null;
  renderShop(); show('shop');
}
function shopEntries(){
  if(shopTab==='skin') return SKINS.map((k,i)=>({key:'skin:'+i,skin:i,n:k.n,price:k.price}));
  const none={key:'none:'+shopTab,slot:shopTab,none:true,n:shopTab==='pet'?'Không mang thú cưng':'Theo cấp bậc'};
  return [none].concat(SHOP_ITEMS.filter(x=>x.slot===shopTab).map(x=>Object.assign({key:x.id},x)));
}
function entryLook(e){
  if(!e) return heroLook();
  if(e.skin!=null) return equipLook(rankLook(RANKS[rankIdx()],SKINS[e.skin]));
  return heroLook([],e);
}
const entryOwned = e => e.skin!=null ? skinOwned(e.skin) : e.none ? true : !!S.inv[e.id];
const entryOn = e => e.skin!=null ? S.skin===e.skin : e.none ? !(S.equip||{})[e.slot] : (S.equip||{})[e.slot]===e.id;
function renderShop(){
  const list=shopEntries(), sel=shopSel&&list.find(e=>e.key===shopSel);
  const lookSel=entryLook(sel);
  let act='', info='';
  if(sel){
    const own=entryOwned(sel), on=entryOn(sel);
    info = sel.skin!=null ? (SKINS[sel.skin].price?'Trang phục mua bằng xu.':`Mở khóa khi hoàn thành bộ thẻ ${COLS[sel.skin-1]?COLS[sel.skin-1].icon:''} ở 🏆 Thành tích.`)
         : sel.none ? 'Dùng đồ theo cấp bậc của con.' : (EFFECT_TXT[sel.slot]||'Trang trí cho nhân vật.');
    if(on) act=`<button class="btn gray" disabled>✅ Đang dùng</button>`;
    else if(own) act=`<button class="btn green" onclick="shopEquip()">Dùng ngay ✨</button>`;
    else if(sel.price) act=`<button class="btn orange" onclick="shopBuy()">Mua ${sel.price} 🪙</button>`;
    else act=`<button class="btn gray" disabled>🔒 Chưa mở khóa</button>`;
  }
  const tabs=SHOP_TABS.map(t=>`<button class="tab${shopTab===t.k?' on':''}" onclick="shopTab='${t.k}';shopSel=null;renderShop()">${t.ic} ${t.n}</button>`).join('');
  const grid=list.map(e=>{ const own=entryOwned(e), on=entryOn(e);
    const sub = on ? '✅ Đang dùng' : own ? '✔ Đã có' : e.price ? `${e.price} 🪙` : '🔒 Bộ thẻ';
    return `<div class="cardS skin${on?' on':''}${shopSel===e.key?' pick':''}" onclick="shopSel='${e.key}';renderShop()">
      ${stick(Object.assign({pose:'idle'},entryLook(e)))}<div>${e.n}</div><div class="csub${!own&&e.price&&e.price>(S.coins||0)?' poor':''}">${sub}</div></div>`; }).join('');
  $('#shopBody').innerHTML=`
    <div class="card shopTop">
      <div class="mascot shopPrev">${stick(Object.assign({pose:'win'},lookSel))}</div>
      <div class="shopInfo"><div class="coinBig">🪙 ${S.coins||0} xu</div>
        <h3>${sel?sel.n:'Chọn một món để mặc thử'}</h3>
        <p class="note">${sel?info:'Xu kiếm được khi trả lời đúng trong ⚔️ Đại chiến. Bấm vào món đồ để xem trước trên người nhân vật.'}</p>
        <div class="row" style="justify-content:flex-start">${act}</div></div>
    </div>
    <div class="tabs">${tabs}</div>
    <div class="card"><div class="stk2">${grid}</div></div>`;
}
function shopBuy(){
  const e=shopEntries().find(x=>x.key===shopSel); if(!e||!e.price||entryOwned(e)) return;
  const coins=S.coins||0;
  if(coins<e.price){ SFX.bad(); toast(`🪙 Còn thiếu ${e.price-coins} xu. Chơi ⚔️ Đại chiến để kiếm thêm nhé!`); return; }
  showModal(`<div class="mascot" style="display:inline-block">${stick(Object.assign({pose:'win'},entryLook(e)))}</div>
    <h2>Mua <span style="color:#e8590c">${e.n}</span>?</h2><p style="font-size:19px;font-weight:700">Giá ${e.price} 🪙 • Con đang có ${coins} 🪙</p>
    <div class="row"><button class="btn gray" onclick="closeModal()">Để sau</button><button class="btn green big" onclick="closeModal();shopDoBuy()">Mua! 🛒</button></div>`);
}
function shopDoBuy(){
  const e=shopEntries().find(x=>x.key===shopSel); if(!e||!e.price||entryOwned(e)||(S.coins||0)<e.price) return;
  S.coins-=e.price;
  S.inv[e.skin!=null?SKINS[e.skin].id:e.id]=Date.now();
  shopEquip(true);
  SFX.win(); confetti(25); toast(`🎉 Đã mua ${e.n}!`);
}
function shopEquip(quiet){
  const e=shopEntries().find(x=>x.key===shopSel); if(!e||!entryOwned(e)) return;
  if(e.skin!=null) S.skin=e.skin;
  else { S.equip=S.equip||{}; if(e.none) delete S.equip[e.slot]; else S.equip[e.slot]=e.id; }
  save(); updateTop(); if(!quiet){ SFX.ok(); toast(`✨ Đã dùng ${e.n}`); }
  renderShop();
}
// Dòng tóm tắt cho Góc bố mẹ
function shopReport(){
  const bought=Object.entries(S.inv||{}).sort((x,y)=>y[1]-x[1]).map(([id,t])=>{ const it=ITEM[id]||SKINS.find(k=>k.id===id); return it?`${it.n} (${fmtTime(t)})`:null; }).filter(Boolean);
  return `<div class="card"><h2>🛒 Xu và cửa hàng</h2><p class="center" style="font-weight:700">Bé đang có <b>${S.coins||0} 🪙</b> • Đã mua ${bought.length} món</p>
    ${bought.length?`<p class="note">${bought.join(' • ')}</p>`:''}
    <p class="note">• Xu chỉ kiếm được khi bé trả lời đúng trong Đại chiến. Đồ mua chủ yếu để trang trí. Khiên đỡ 1 câu sai mỗi trận, thú cưng gạch bớt 1 đáp án sai 1 lần mỗi trận. Không có món nào giúp bỏ qua câu hỏi.</p></div>`;
}
