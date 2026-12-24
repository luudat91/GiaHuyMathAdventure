// ================== DỮ LIỆU & LƯU TRỮ ==================
// Giữ nguyên khóa của v1 để tiến độ trên máy của bé được dùng tiếp khi mở bản mới ở cùng địa chỉ web.
const KEY = 'sieunhan_cuuchuong_v1';
const KEY_BAD = KEY + '_loi';
const DATA_VERSION = 2;
// v1 lưu tiến độ theo số thứ tự màn. Danh sách này cố định theo thứ tự 26 màn của v1, không được sửa.
const V1_LEVEL_IDS = ['mul-2345','mul-6','mul-7','mul-8','mul-9','mul-boss',
  'div-t','div-tr','div-d2a','div-d2b','div-d2r','div-d2m','div-d2rem','div-d2boss',
  'div-d3a','div-d3b','div-d3c','div-d3z','div-d3r','div-d3cr','div-d3zr','div-d3m',
  'div-findx','div-word','div-check','div-final'];

const defs = () => ({v:DATA_VERSION, name:'Gia Huy', nick:'Huy Tia Chớp', stars:0, coins:0, stickers:0, facts:{}, skills:{}, sound:true, best:{}, levels:{}, sel:[6,7,8,9], log:[], days:{}, logic:{}, logicLv:1, logicCats:[], owned:{}, ach:{}, skin:0, bestStreak:0, inv:{}, equip:{}, bestCombo:0, skillUse:{}});

const isObj = x => !!x && typeof x === 'object' && !Array.isArray(x);
const isValidData = d => isObj(d) && isObj(d.facts);
const dataVersion = d => Math.max(1, Math.floor(Number(d && d.v)) || 1);
const v1Id = k => /^\d+$/.test(k) ? V1_LEVEL_IDS[+k] : null;

// Mỗi bước nhận dữ liệu version n và trả về version n+1
const MIGRATIONS = {
  1(d){
    if(!d.owned && d.stickers > 0) d.owned = {0:Array.from({length:Math.min(d.stickers,24)},(_,i)=>i)};
    const levels = {};
    Object.entries(isObj(d.levels) ? d.levels : {}).forEach(([k,st])=>{
      const id = v1Id(k) || k;
      levels[id] = Math.max(levels[id]||0, Number(st)||0);
    });
    d.levels = levels;
    const skills = isObj(d.skills) ? d.skills : {};
    Object.entries(isObj(d.div) ? d.div : {}).forEach(([k,s])=>{
      const id = v1Id(k);
      if(id && isObj(s)) skills[id] = {c:Number(s.c)||0, w:Number(s.w)||0};
    });
    d.skills = skills; delete d.div;
    const ach = {};
    Object.entries(isObj(d.ach) ? d.ach : {}).forEach(([k,t])=>{
      const m = /^lv(\d+)$/.exec(k), id = m && v1Id(m[1]);
      ach[id ? 'lv:'+id : k] = t;
    });
    d.ach = ach;
    // Xu là tiền tệ mới để mua sắm; tặng bé số xu bằng số sao đã tích lũy ở v1
    if(d.coins == null) d.coins = Math.max(0, Number(d.stars)||0);
    return d;
  },
};

function migrate(data){
  if(!isValidData(data)) throw new Error('invalid');
  let d = JSON.parse(JSON.stringify(data)), v = dataVersion(d);
  if(v > DATA_VERSION) throw new Error('newer');
  while(v < DATA_VERSION){ d = MIGRATIONS[v](d); v++; }
  d = Object.assign(defs(), d);
  d.v = DATA_VERSION;
  if(!d.name || d.name === 'Huy') d.name = 'Gia Huy';
  return d;
}

function loadState(){
  if(typeof localStorage === 'undefined') return defs();
  let txt = null, raw = null;
  try { txt = localStorage.getItem(KEY); raw = txt ? JSON.parse(txt) : null; } catch(e){ raw = null; }
  if(!txt) return defs();
  const keepCopy = k => { try { if(!localStorage.getItem(k)) localStorage.setItem(k, txt); } catch(e){} };
  if(!isValidData(raw)){ keepCopy(KEY_BAD); return defs(); }
  if(dataVersion(raw) > DATA_VERSION){
    // Dữ liệu từ bản mới hơn: giữ một bản sao rồi dùng tạm, không xóa trường lạ
    keepCopy(KEY_BAD);
    return Object.assign(defs(), raw);
  }
  try {
    const d = migrate(raw);
    // Giữ nguyên bản dữ liệu cũ trước khi nâng cấp, phòng khi cần quay lại
    if(dataVersion(raw) < DATA_VERSION) keepCopy(KEY + '_ban_v' + dataVersion(raw));
    return d;
  } catch(e){ keepCopy(KEY_BAD); return Object.assign(defs(), raw); }
}

let S = loadState();
function save(){ try { localStorage.setItem(KEY, JSON.stringify(S)); } catch(e){} }

if(typeof module !== 'undefined' && module.exports) module.exports = {KEY, DATA_VERSION, V1_LEVEL_IDS, defs, migrate, isValidData, dataVersion, loadState};
