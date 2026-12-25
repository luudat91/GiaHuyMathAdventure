// ================== CỬA HÀNG (mua đồ bằng xu 🪙) ==================
// Mỗi món có id cố định: khi mua lưu S.inv[id] = thời điểm mua, khi dùng lưu S.equip[slot] = id. Không đổi hoặc dùng lại id cũ.
// Món chưa chọn ở một ô (slot) thì nhân vật dùng đồ theo cấp bậc.
const SLOT_OF={band:'head',helmet:'head',hat:'head',crown:'head',pirate:'head',spacehelm:'head',halo:'head',cap:'head',ears:'head',
  santa:'head',bunny:'head',beanie:'head',flowers:'head',chef:'head',viking:'head',tophat:'head',propeller:'head',antenna:'head',bowhead:'head',
  horns:'head',spiky:'hair',flame:'hair',cape:'back',wings:'back',scarf:'back',tail:'back',
  tattered:'back',fur:'back',batwings:'back',jetpack:'back',streamer:'back',kingmantle:'back',butterfly:'back',backpack:'back',shell:'back',leafcape:'back',
  sword:'weapon',staff:'weapon',bow:'weapon',hammer:'weapon',spear:'weapon',lsword:'weapon',
  axe:'weapon',mace:'weapon',dagger:'weapon',katana:'weapon',scythe:'weapon',wand:'weapon',lollipop:'weapon',trident:'weapon',firesword:'weapon',icesword:'weapon',
  shield:'off',shield2:'off',kite:'off',heart:'off',starshield:'off',wood:'off',bubble:'off',leaf:'off',gear:'off',crystal:'off',rune:'off',fireshield:'off'};
const SHOP_TABS=[
  {k:'skin',n:'Trang phục',ic:'🎨'},{k:'weapon',n:'Vũ khí',ic:'⚔️'},{k:'off',n:'Khiên',ic:'🛡️'},{k:'head',n:'Mũ',ic:'👑'},
  {k:'back',n:'Áo choàng',ic:'🦸'},{k:'aura',n:'Hào quang',ic:'✨'},{k:'pet',n:'Thú cưng',ic:'🐾'}];
const SHOP_ITEMS=[
  {id:'w-sword', slot:'weapon',n:'Kiếm Thép',          acc:'sword', price:40, d:'Chém thẳng tay, mỗi đòn đánh có vệt chém trắng vung qua.'},
  {id:'w-bow',   slot:'weapon',n:'Cung Gỗ',            acc:'bow',   price:60, d:'Bắn từ xa: đòn Đá xoáy đổi thành phát bắn mũi tên lao tới đối thủ.'},
  {id:'w-staff', slot:'weapon',n:'Gậy Phép Băng',      acc:'staff', price:90, d:'Dùng phép: quả cầu sáng trên đầu gậy như đang dồn năng lượng.'},
  {id:'w-hammer',slot:'weapon',n:'Búa Sấm Sét',        acc:'hammer',price:150, d:'Giáng búa từ trên cao xuống, có vệt sáng khi vung.'},
  {id:'w-spear', slot:'weapon',n:'Thương Rồng',        acc:'spear', price:200, d:'Đâm thương thẳng tới đối thủ, có vệt sáng khi vung.'},
  {id:'w-lsword',slot:'weapon',n:'Kiếm Ánh Sáng',      acc:'lsword',price:320, d:'Chém bằng lưỡi kiếm phát sáng xanh, có vệt sáng khi vung.'},
  {id:'w-axe',   slot:'weapon',n:'Rìu Chiến',          acc:'axe',   price:70, d:'Bổ rìu mạnh từ trên xuống.'},
  {id:'w-mace',  slot:'weapon',n:'Chùy Gai',           acc:'mace',  price:110, d:'Đập chùy gai nặng, va chạm mạnh.'},
  {id:'w-dagger',slot:'weapon',n:'Dao Găm Bạc',        acc:'dagger',price:50, d:'Đâm nhanh, gọn bằng dao găm nhỏ.'},
  {id:'w-katana',slot:'weapon',n:'Katana Đỏ',          acc:'katana',price:180, d:'Rút nhanh rồi chém một đường ngang sắc gọn.'},
  {id:'w-scythe',slot:'weapon',n:'Lưỡi Hái Bóng Đêm',  acc:'scythe',price:160, d:'Quét lưỡi hái theo vòng cung như gặt lúa.'},
  {id:'w-wand',  slot:'weapon',n:'Đũa Thần Sao',       acc:'wand',  price:120, d:'Vẩy đũa phép tạo ra ngôi sao ma thuật.'},
  {id:'w-lolli', slot:'weapon',n:'Kẹo Mút Khổng Lồ',   acc:'lollipop',price:50, d:'Đập chiếc kẹo mút to màu sắc, vui nhộn.'},
  {id:'w-trident',slot:'weapon',n:'Đinh Ba Đại Dương',  acc:'trident',price:240, d:'Phóng đinh ba ba mũi như sóng biển.'},
  {id:'w-fire',  slot:'weapon',n:'Kiếm Lửa',           acc:'firesword',price:280, d:'Chém bằng lưỡi kiếm rực lửa.'},
  {id:'w-ice',   slot:'weapon',n:'Kiếm Băng',          acc:'icesword',price:260, d:'Chém bằng lưỡi kiếm băng sắc lạnh, lấp lánh.'},
  {id:'o-shield',slot:'off',   n:'Khiên Tròn',         acc:'shield',price:80, d:'Đỡ đòn bằng mặt khiên tròn kim loại.'},
  {id:'o-dragon',slot:'off',   n:'Khiên Rồng',         acc:'shield2',price:220, d:'Chắn đòn bằng lớp vảy rồng cứng, ánh vàng sáng.'},
  {id:'o-kite',  slot:'off',   n:'Khiên Diều Xanh',    acc:'kite',  price:50, d:'Khiên nhẹ hình diều, dễ xoay đỡ đòn.'},
  {id:'o-heart', slot:'off',   n:'Khiên Trái Tim',     acc:'heart', price:70, d:'Trái tim phát sáng che chắn cho con.'},
  {id:'o-star',  slot:'off',   n:'Khiên Sao Vàng',     acc:'starshield',price:120, d:'Khiên sao vàng lấp lánh, chắn đòn bằng ánh sáng dịu.'},
  {id:'o-wood',  slot:'off',   n:'Khiên Gỗ Sồi',       acc:'wood',  price:60, d:'Khiên gỗ sồi dày, chắc chắn.'},
  {id:'o-bubble',slot:'off',   n:'Khiên Bong Bóng',    acc:'bubble',price:90, d:'Lớp bong bóng mỏng bảo vệ con, nhẹ như không.'},
  {id:'o-leaf',  slot:'off',   n:'Khiên Lá Thần',      acc:'leaf',  price:80, d:'Lá thần xanh bao quanh che chắn cho con.'},
  {id:'o-gear',  slot:'off',   n:'Khiên Bánh Răng',    acc:'gear',  price:150, d:'Khiên cơ khí với bánh răng quay quanh.'},
  {id:'o-crystal',slot:'off',  n:'Khiên Pha Lê',       acc:'crystal',price:200, d:'Pha lê trong suốt, chắn đòn bằng tinh thể sáng.'},
  {id:'o-rune',  slot:'off',   n:'Khiên Phù Chú',      acc:'rune',  price:230, d:'Khiên khắc phù chú ma thuật bảo vệ con.'},
  {id:'o-fire',  slot:'off',   n:'Khiên Lửa Rực',      acc:'fireshield',price:280, d:'Ngọn lửa bao quanh con, đỡ đòn như ngọn lửa.'},
  {id:'h-cap',   slot:'head',  n:'Mũ Lưỡi Trai',       acc:'cap',   price:30},
  {id:'h-ears',  slot:'head',  n:'Tai Mèo',            acc:'ears',  price:40},
  {id:'h-helmet',slot:'head',  n:'Mũ Sắt',             acc:'helmet',price:60},
  {id:'h-pirate',slot:'head',  n:'Mũ Cướp Biển',       acc:'pirate',price:70},
  {id:'h-hat',   slot:'head',  n:'Mũ Phù Thủy',        acc:'hat',   price:90},
  {id:'h-space', slot:'head',  n:'Mũ Phi Hành Gia',    acc:'spacehelm',price:150},
  {id:'h-halo',  slot:'head',  n:'Vòng Thiên Thần',    acc:'halo',  price:200},
  {id:'h-crown', slot:'head',  n:'Vương Miện',         acc:'crown', price:300},
  {id:'h-santa', slot:'head',  n:'Mũ Ông Già Noel',    acc:'santa', price:60},
  {id:'h-bunny', slot:'head',  n:'Tai Thỏ Ngọc',       acc:'bunny', price:50},
  {id:'h-beanie',slot:'head',  n:'Mũ Len Cam',         acc:'beanie',price:35},
  {id:'h-flower',slot:'head',  n:'Vòng Hoa Xuân',      acc:'flowers',price:45},
  {id:'h-chef',  slot:'head',  n:'Mũ Đầu Bếp',         acc:'chef',  price:55},
  {id:'h-viking',slot:'head',  n:'Mũ Viking',          acc:'viking',price:110},
  {id:'h-tophat',slot:'head',  n:'Mũ Quý Ông',         acc:'tophat',price:120},
  {id:'h-prop',  slot:'head',  n:'Mũ Chong Chóng',     acc:'propeller',price:80},
  {id:'h-antenna',slot:'head', n:'Ăng-ten Robot',      acc:'antenna',price:70},
  {id:'h-bow',   slot:'head',  n:'Nơ Hồng',            acc:'bowhead',price:65},
  {id:'b-scarf', slot:'back',  n:'Khăn Quàng Ninja',   acc:'scarf', price:40},
  {id:'b-cape',  slot:'back',  n:'Áo Choàng Siêu Nhân',acc:'cape',  price:60},
  {id:'b-wings', slot:'back',  n:'Cánh Thiên Thần',    acc:'wings', price:250},
  {id:'b-tattered',slot:'back', n:'Áo Choàng Rách',     acc:'tattered',price:50},
  {id:'b-fur',   slot:'back',  n:'Áo Lông Thú',        acc:'fur',   price:90},
  {id:'b-bat',   slot:'back',  n:'Cánh Dơi',           acc:'batwings',price:180},
  {id:'b-jet',   slot:'back',  n:'Ba Lô Phản Lực',     acc:'jetpack',price:260},
  {id:'b-stream',slot:'back',  n:'Dải Lụa Bay',        acc:'streamer',price:60},
  {id:'b-king',  slot:'back',  n:'Áo Choàng Vua',      acc:'kingmantle',price:200},
  {id:'b-fly',   slot:'back',  n:'Cánh Bướm',          acc:'butterfly',price:150},
  {id:'b-pack',  slot:'back',  n:'Ba Lô Phiêu Lưu',    acc:'backpack',price:110},
  {id:'b-shell', slot:'back',  n:'Mai Rùa',            acc:'shell', price:130},
  {id:'b-leaf',  slot:'back',  n:'Áo Lá Cây',          acc:'leafcape',price:70},
  {id:'a-gold',  slot:'aura',  n:'Hào Quang Vàng',     aura:'gold', price:120},
  {id:'a-blue',  slot:'aura',  n:'Hào Quang Băng',     aura:'blue', price:150},
  {id:'a-green', slot:'aura',  n:'Hào Quang Rừng Xanh',aura:'green',price:150},
  {id:'a-pink',  slot:'aura',  n:'Hào Quang Hoa',      aura:'pink', price:150},
  {id:'a-dark',  slot:'aura',  n:'Hào Quang Bóng Tối', aura:'dark', price:200},
  {id:'a-fire',  slot:'aura',  n:'Hào Quang Lửa',      aura:'fire', price:150},
  {id:'a-violet',slot:'aura',  n:'Hào Quang Tím',      aura:'violet',price:150},
  {id:'a-teal',  slot:'aura',  n:'Hào Quang Ngọc Lam', aura:'teal', price:150},
  {id:'a-orange',slot:'aura',  n:'Hào Quang Cam',      aura:'orange',price:170},
  {id:'a-silver',slot:'aura',  n:'Hào Quang Bạc',      aura:'silver',price:200},
  {id:'a-lime',  slot:'aura',  n:'Hào Quang Chanh',    aura:'lime', price:170},
  {id:'a-navy',  slot:'aura',  n:'Hào Quang Đêm Xanh', aura:'navy', price:200},
  {id:'a-ice',   slot:'aura',  n:'Hào Quang Sương Giá',aura:'ice',  price:220},
  {id:'a-magenta',slot:'aura', n:'Hào Quang Hồng Đậm', aura:'magenta',price:250},
  {id:'a-aurora',slot:'aura',  n:'Hào Quang Cực Quang',aura:'aurora',price:300},
  {id:'p-dog',   slot:'pet',   n:'Cún Con',            pet:'🐶',    price:100},
  {id:'p-cat',   slot:'pet',   n:'Mèo Mun',            pet:'🐱',    price:100},
  {id:'p-rabbit',slot:'pet',   n:'Thỏ Trắng',          pet:'🐰',    price:120},
  {id:'p-fox',   slot:'pet',   n:'Cáo Lửa',            pet:'🦊',    price:150},
  {id:'p-panda', slot:'pet',   n:'Gấu Trúc',           pet:'🐼',    price:180},
  {id:'p-dragon',slot:'pet',   n:'Rồng Con',           pet:'🐲',    price:300},
  {id:'p-unicorn',slot:'pet',  n:'Kỳ Lân',             pet:'🦄',    price:350},
  {id:'p-turtle',slot:'pet',   n:'Rùa Xanh',           pet:'🐢',    price:80},
  {id:'p-frog',  slot:'pet',   n:'Ếch Vui Vẻ',         pet:'🐸',    price:90},
  {id:'p-penguin',slot:'pet',  n:'Chim Cánh Cụt',      pet:'🐧',    price:120},
  {id:'p-chick', slot:'pet',   n:'Gà Con',             pet:'🐥',    price:80},
  {id:'p-koala', slot:'pet',   n:'Gấu Koala',          pet:'🐨',    price:150},
  {id:'p-owl',   slot:'pet',   n:'Cú Thông Thái',      pet:'🦉',    price:170},
  {id:'p-octo',  slot:'pet',   n:'Bạch Tuộc',          pet:'🐙',    price:200},
  {id:'p-tiger', slot:'pet',   n:'Hổ Con',             pet:'🐯',    price:220},
  {id:'p-monkey',slot:'pet',   n:'Khỉ Nghịch Ngợm',    pet:'🐵',    price:130},
  {id:'p-hamster',slot:'pet',  n:'Chuột Hamster',      pet:'🐹',    price:100},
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
  look.acc=dedupeSlots(look.acc.concat(extra));
  return look;
}
const hasShield = look => look.acc.some(a=>SLOT_OF[a]==='off');
// Mỗi vị trí (mũ, lưng, vũ khí...) chỉ giữ một món; món ghi sau cùng thắng để tránh các đồ đè lên nhau
const dedupeSlots = list => list.filter((a,i)=>!SLOT_OF[a] || list.slice(i+1).every(b=>SLOT_OF[b]!==SLOT_OF[a]));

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
  if(e.skin!=null) return skinLook(SKINS[e.skin]);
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
         : sel.none ? 'Dùng đồ theo cấp bậc của con.' : ([sel.d, sel.slot==='weapon'?'Sát thương vẫn theo kỹ năng, vũ khí chỉ đổi hình và hiệu ứng.':'', EFFECT_TXT[sel.slot]].filter(Boolean).join(' ') || 'Trang trí cho nhân vật.');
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
