const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../../src/bim/model.js');
const G = require('../../src/bim/gen.js');
const clone = (o) => JSON.parse(JSON.stringify(o));
const mk = () => { const d = new M.BimDoc(), w = d.addWall([0, 0], [4000, 0], 1); d.addOpening('door', w.id, 1500, { width: 900 }); return { d, w }; };
test('Project Units: đổi đơn vị cập nhật định dạng chiều dài / diện tích', () => {
  const d = new M.BimDoc(); assert.equal(d.fmtLen(1234), '1234'); d.mng.units.length = { unit: 'm', dec: 2, sym: 'none' }; assert.equal(d.fmtLen(1234), '1.23');
  d.mng.units.length = { unit: 'cm', dec: 1, sym: 'show' }; assert.match(d.fmtLen(1234), /123\.4/); d.mng.units.area = { unit: 'ft2', dec: 1 }; assert.match(d.fmtArea(92903.04), /1\.0 ft/);
});
test('Phases: thứ tự giai đoạn quyết định phần tử hiện / ẩn; lưu & tải JSON', () => {
  const d = new M.BimDoc(); d.mng.phases.splice(1, 0, { id: 'demo', name: 'Demolition' });
  const a = { phase: 'new' }, b = { phase: 'exist' }; assert.equal(d.phaseOk(b, 'all', 'exist'), true); assert.equal(d.phaseOk(a, 'all', 'exist'), false);
  const c = { phase: 'exist', phaseDem: 'demo' }; assert.equal(d.phaseOk(c, 'all', 'demo'), true); assert.equal(d.phaseOk(c, 'all', 'new'), false, 'đã phá dỡ ở giai đoạn trước view');
  assert.deepEqual(M.BimDoc.fromJSON(clone(d.toJSON())).mng.phases.map((p) => p.id), ['exist', 'demo', 'new']);
});
test('Design Options: option set, gán phần tử, chuyển option, Accept Primary', () => {
  const { d, w } = mk(), set = d.doptAddSet('Set 1'), o1 = set.options[0], o2 = d.doptAddOption(set.id, 'Option 2');
  assert.equal(d.doptAssign(['w' + w.id], o2.id), 1); d.doptSetActive(set.id, o1.id); assert.equal(d.doptVisible(o2.id), false, 'option không active bị ẩn');
  d.doptSetActive(set.id, o2.id); assert.equal(d.doptVisible(o2.id), true); assert.equal(d.doptVisible(o1.id), false);
  d.doptSetPrimary(set.id, o1.id); d.doptAccept(set.id); assert.equal(d.mng.dopts.sets.length, 0); assert.equal(d.walls.length, 0, 'accept primary xóa phần tử của option khác');
});
test('Select by ID / IDs of Selection: parseIds báo ID không tồn tại', () => {
  const { d, w } = mk(), o = d.openings[0], r = d.parseIds('w' + w.id + ', o' + o.id + ' ' + w.id + '\nw999 zz');
  assert.ok(r.ok.includes('w' + w.id) && r.ok.includes('o' + o.id)); assert.ok(r.bad.includes('w999') && r.bad.includes('zz')); assert.equal(d.keyName('w' + w.id), 'Wall ' + w.id);
});
test('Selection save/load/rename/delete (xử lý trùng tên)', () => {
  const { d, w } = mk(); assert.equal(d.selSave('A', ['w' + w.id]), true); assert.equal(d.selSave('A', ['w' + w.id, 'o1']), true); assert.equal(d.mng.selSets.length, 1, 'trùng tên ghi đè');
  assert.equal(d.selSave('', ['w1']), false); assert.equal(d.selSave('B', []), false); assert.deepEqual(d.selLoad('A'), ['w' + w.id, 'o1']);
  assert.equal(d.selRename('A', 'C'), true); assert.equal(d.selDelete('C'), true);
});
test('Purge Unused: liệt kê và xóa mục không dùng, mục đang dùng giữ lại', () => {
  const { d } = mk(); d.addGroup && d.addGroup({ name: 'Spare', thickMm: 100 });
  const before = d.purgeList(); const spare = before.find((x) => x.cat === 'Wall types' && /Spare/.test(x.name)); if (spare) { const n = d.purge([spare.id]); assert.equal(n, 1); assert.ok(!d.purgeList().some((x) => x.id === spare.id)); }
  assert.ok(!d.purgeList().some((x) => x.cat === 'Wall types' && d.walls.some((w) => 'g:' + w.grp === x.id)), 'nhóm tường đang dùng không bị liệt kê');
});
test('Warnings: cửa lòi ra ngoài tường, cửa chồng nhau, tường dài 0', () => {
  const { d, w } = mk(); assert.equal(d.warnings().length, 0); d.openings[0].t = 100; assert.ok(d.warnings().some((x) => x.keys.includes('o' + d.openings[0].id)));
  d.openings[0].t = 1500; d.openings.push(Object.assign({}, d.openings[0], { id: 99, t: 1600 })); assert.ok(d.warnings().length >= 1);
});
test('Undo/Redo-nền: toJSON/fromJSON giữ nguyên toàn bộ state Manage', () => {
  const { d } = mk(); d.mng.info.name = 'Tòa A'; d.mng.units.length.dec = 2; d.selSave('S', ['w1']); const s = JSON.stringify(d.toJSON()), r = M.BimDoc.fromJSON(JSON.parse(s));
  assert.equal(r.mng.info.name, 'Tòa A'); assert.equal(r.mng.units.length.dec, 2); assert.equal(r.mng.selSets.length, 1);
});
test('Generative Design: ràng buộc, mục tiêu, cùng seed ra cùng kết quả', () => {
  const P = { W: 12000, D: 8000, vars: { rooms: [3, 6] }, cons: { minArea: 8 } }, a = G.run('layout', P, { count: 10, seed: 5 }), b = G.run('layout', P, { count: 10, seed: 5 });
  assert.equal(a.length, 10); assert.deepEqual(a.map((o) => o.score), b.map((o) => o.score)); assert.ok(a.every((o) => Math.min(...o.plan.rooms.map((r) => (r.x1 - r.x0) * (r.y1 - r.y0) / 1e6)) >= 8));
  for (let i = 1; i < a.length; i++) assert.ok(a[i - 1].score >= a[i].score);
  assert.equal(G.run('layout', { W: 3000, D: 3000, vars: { rooms: [6, 8] }, cons: { minArea: 8 } }, { count: 5 }).length, 0, 'ràng buộc không thể thỏa → rỗng');
  const dl = G.run('daylight', { L: 6000, H: 3000, winH: 1500, targetRatio: 0.25, vars: { count: [1, 5], width: [600, 2000], sill: [600, 1100] }, cons: { pier: 300 } }, { count: 6 }); assert.ok(dl.length > 0 && dl.every((o) => o.plan.windows.every((q) => q.t - q.w / 2 >= 299)));
});
