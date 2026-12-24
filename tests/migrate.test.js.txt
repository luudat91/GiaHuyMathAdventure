// Chạy: node --test tests
const test = require('node:test');
const assert = require('node:assert');
const { migrate, DATA_VERSION, V1_LEVEL_IDS, isValidData, dataVersion } = require('../js/storage.js');

// Dữ liệu theo đúng cấu trúc v1 (GiaHuy_DaiChienCuuChuong.html)
const v1 = () => ({
  name:'Gia Huy', nick:'Huy Tia Chớp', stars:420, stickers:0,
  facts:{'7x8':{c:5,w:3,box:2}}, sound:true, best:{'6,7':18},
  levels:{0:3,1:2,5:3,6:1,25:2}, sel:[6,7,8,9], log:[{t:1,mode:'battle',label:'Màn 1',result:'Thắng',ok:8,wrong:1,sec:90,miss:['7x8']}],
  days:{'2026-12-20':{sec:600,q:40,ok:35}}, logic:{seq:{c:3,w:1}}, logicLv:2, logicCats:[],
  owned:{0:[1,2,3]}, ach:{t7:111,lv0:222,lv5:333,lv25:444,boss3:555}, skin:1, bestStreak:4,
  div:{6:{c:10,w:2},13:{c:4,w:4}}, welcomed:true, unlockAll:false,
});

test('v1 sang v2: tiến độ màn chuyển từ số thứ tự sang id cố định', () => {
  const d = migrate(v1());
  assert.strictEqual(d.v, DATA_VERSION);
  assert.deepStrictEqual(d.levels, {'mul-2345':3,'mul-6':2,'mul-boss':3,'div-t':1,'div-final':2});
});

test('v1 sang v2: thống kê phép chia vào skills, thành tích màn đổi khóa', () => {
  const d = migrate(v1());
  assert.deepStrictEqual(d.skills, {'div-t':{c:10,w:2},'div-d2boss':{c:4,w:4}});
  assert.strictEqual(d.div, undefined);
  assert.deepStrictEqual(d.ach, {t7:111,'lv:mul-2345':222,'lv:mul-boss':333,'lv:div-final':444,boss3:555});
});

test('v1 sang v2: giữ nguyên sao, phép nhân, nhật ký, thẻ và tặng xu bằng số sao', () => {
  const src = v1(), d = migrate(src);
  assert.strictEqual(d.stars, 420);
  assert.strictEqual(d.coins, 420);
  assert.deepStrictEqual(d.facts, src.facts);
  assert.deepStrictEqual(d.log, src.log);
  assert.deepStrictEqual(d.owned, src.owned);
  assert.strictEqual(d.skin, 1);
  assert.strictEqual(d.welcomed, true);
});

test('bản v1 rất cũ chỉ có stickers vẫn nhận lại thẻ', () => {
  const src = v1(); delete src.owned; src.stickers = 5;
  assert.deepStrictEqual(migrate(src).owned, {0:[0,1,2,3,4]});
});

test('file sao lưu v1 (có bọc data) đọc được', () => {
  const file = JSON.parse(JSON.stringify({app:'SieuNhanCuuChuong',version:1,exported:'2026-12-20T00:00:00Z',data:v1()}));
  assert.ok(isValidData(file.data));
  assert.strictEqual(dataVersion(file.data), 1);
  assert.strictEqual(migrate(file.data).levels['mul-boss'], 3);
});

test('dữ liệu v2 không bị migrate lần nữa', () => {
  const once = migrate(v1()), twice = migrate(JSON.parse(JSON.stringify(once)));
  assert.deepStrictEqual(twice, once);
});

test('không làm thay đổi dữ liệu gốc khi migrate', () => {
  const src = v1(), copy = JSON.parse(JSON.stringify(src));
  migrate(src);
  assert.deepStrictEqual(src, copy);
});

test('từ chối dữ liệu hỏng hoặc từ phiên bản mới hơn', () => {
  assert.throws(() => migrate({name:'x'}));
  assert.throws(() => migrate(null));
  assert.throws(() => migrate(Object.assign(v1(), {v:DATA_VERSION+1})));
});

test('LEVELS còn đủ 26 id của v1 và không có id trùng', () => {
  assert.strictEqual(V1_LEVEL_IDS.length, 26);
  const src = require('fs').readFileSync(require('path').join(__dirname,'..','js','levels.js'),'utf8');
  const ids = [...src.matchAll(/\{id:'([^']+)'/g)].map(m=>m[1]);
  assert.strictEqual(new Set(ids).size, ids.length);
  assert.deepStrictEqual(V1_LEVEL_IDS.filter(id=>!ids.includes(id)), []);
});
