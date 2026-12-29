const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../../src/bim/model.js');
global.KMBim = { model: M };
const I = require('../../src/bim/ifc.js');

function scene() {
  const d = new M.BimDoc();
  for (const w of [[0, 0, 6000, 0], [6000, 0, 6000, 4000], [6000, 4000, 0, 4000], [0, 4000, 0, 0]]) d.addWall([w[0], w[1]], [w[2], w[3]]);
  d.addOpening('door', 1, 3000, {}); d.addOpening('window', 2, 1500, {});
  d.addFloor([[0, 0], [6000, 0], [6000, 4000], [0, 4000]], {}); d.addRoom([[0, 0], [6000, 0], [6000, 4000], [0, 4000]], { name: 'Phòng khách' });
  return d;
}

test('IfcGUID: 22 ký tự hợp lệ, ổn định, khác nhau giữa các element, giữ qua lưu/mở', () => {
  const d = scene(), g1 = d.ifcGuid('w1'), g2 = d.ifcGuid('w2');
  assert.match(g1, M.IFC_GUID_RE); assert.notEqual(g1, g2); assert.equal(d.ifcGuid('w1'), g1);
  const e = M.BimDoc.fromJSON(JSON.parse(JSON.stringify(d.toJSON()))); assert.equal(e.ifcGuid('w1'), g1);
  assert.equal(d.ifcSet('w1', { guid: '0b3wZaojX6QBmvEJhaRzVC' }), true); assert.equal(d.ifcGuid('w1'), '0b3wZaojX6QBmvEJhaRzVC');
  assert.equal(d.ifcSet('w1', { guid: 'bad' }), false); assert.equal(d.ifcSet('w1', { guid: '' }), true); assert.equal(d.ifcGuid('w1'), g1);
});

test('tham số IFC mặc định theo loại element, đổi lớp/kiểu, kiểm tra hợp lệ', () => {
  const d = scene();
  assert.equal(d.ifcInfo('w1').effAs, 'IfcWall'); assert.equal(d.ifcInfo('o1').effAs, 'IfcDoor'); assert.equal(d.ifcInfo('o2').effAs, 'IfcWindow'); assert.equal(d.ifcInfo('f1').effAs, 'IfcSlab'); assert.equal(d.ifcInfo('m1').effAs, 'IfcSpace');
  assert.equal(d.ifcSet('w1', { pre: 'PARTITIONING' }), true); assert.equal(d.ifcInfo('w1').effPre, 'PARTITIONING');
  assert.equal(d.ifcSet('w1', { pre: 'LINTEL' }), false);
  assert.equal(d.ifcSet('w1', { as: 'IfcBeam' }), true); assert.equal(d.ifcInfo('w1').effAs, 'IfcBeam'); assert.equal(d.ifcInfo('w1').effPre, 'NOTDEFINED');
  assert.equal(d.ifcSet('w1', { as: 'IfcNope' }), false); assert.equal(d.ifcSet('w1', { exp: 'maybe' }), false);
  assert.equal(d.ifcSet('w1', { exp: 'no' }), true); assert.equal(d.ifcInfo('w1').on, false); assert.equal(d.ifcSet('w1', { exp: 'type', as: '', pre: '' }), true); assert.deepEqual(d.ifc.w1, undefined);
});

test('xuất IFC4: đủ loại element, GUID khớp, đối tượng ẩn không xuất, tiếng Việt mã hoá', () => {
  const d = scene(); d.ifcSet('f1', { exp: 'no' }); d.ifcSet('w2', { as: 'IfcBuildingElementProxy', pre: 'ELEMENT' });
  const r = I.exportIfc(d, { now: 1700000000 }), t = r.text;
  assert.match(t, /^ISO-10303-21;/); assert.match(t, /FILE_SCHEMA\(\('IFC4'\)\)/); assert.match(t, /END-ISO-10303-21;\n$/);
  assert.equal(r.stats.IfcWall, 3); assert.equal(r.stats.IfcBuildingElementProxy, 1); assert.equal(r.stats.IfcSlab, undefined); assert.equal(r.stats.IfcDoor, 1); assert.equal(r.stats.IfcWindow, 1); assert.equal(r.stats.IfcSpace, 1);
  assert.ok(t.includes("'" + d.ifcGuid('w1') + "'")); assert.ok(t.includes('IFCRELVOIDSELEMENT') && t.includes('IFCRELFILLSELEMENT') && t.includes('IFCBUILDINGSTOREY'));
  assert.ok(t.includes('Ph\\X2\\00F2\\X0\\ng kh\\X2\\00E1\\X0\\ch'), 'tên có dấu phải mã hoá \\X2\\');
  assert.ok(!/[^\x00-\x7f]/.test(t), 'file chỉ chứa ASCII');
  const ids = [...t.matchAll(/^#(\d+)=/gm)].map((m) => +m[1]); assert.equal(new Set(ids).size, ids.length);
  for (const m of t.matchAll(/#(\d+)/g)) assert.ok(+m[1] <= ids.length, 'tham chiếu thực thể không tồn tại #' + m[1]);
});
