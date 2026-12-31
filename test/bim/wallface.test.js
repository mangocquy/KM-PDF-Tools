const test = require('node:test'); const assert = require('node:assert/strict'); const W = require('../../src/bim/wallface.js');
const P = (ta, tb, z0, z1, o) => Object.assign({ ta, tb, zb: [z0, z0], zt: [z1, z1] }, o || {});
test('tường chữ nhật không cửa → 1 vòng 4 đỉnh', () => { const r = W.loops([P(0, 5000, 0, 3000)]); assert.equal(r.length, 1); assert.equal(r[0].outer.length, 4); assert.equal(r[0].holes.length, 0); assert.ok(W.area(r[0].outer) > 0); });
test('cửa sổ → 1 vòng ngoài 4 đỉnh + 1 lỗ 4 đỉnh (không có đường nối mảnh)', () => {
  const r = W.loops([P(0, 1000, 0, 3000), P(1000, 2000, 0, 900), P(1000, 2000, 2100, 3000), P(2000, 5000, 0, 3000)]);
  assert.equal(r.length, 1); assert.equal(r[0].outer.length, 4, 'outer ' + JSON.stringify(r[0].outer)); assert.equal(r[0].holes.length, 1); assert.equal(r[0].holes[0].length, 4); assert.ok(W.area(r[0].holes[0]) < 0);
  assert.equal(Math.abs(W.area(r[0].holes[0])), 1000 * 1200);
});
test('cửa đi chạm đáy → vòng ngoài có khấc (8 đỉnh), không có lỗ', () => {
  const r = W.loops([P(0, 1000, 0, 3000), P(1000, 2000, 2100, 3000), P(2000, 5000, 0, 3000)]);
  assert.equal(r.length, 1); assert.equal(r[0].holes.length, 0); assert.equal(r[0].outer.length, 8);
});
test('hai cửa sổ cạnh nhau và cửa đi cắt hẳn tường thành 2 vòng ngoài', () => {
  const r = W.loops([P(0, 1000, 0, 3000), P(2000, 3000, 0, 3000)]); assert.equal(r.length, 2);
});
test('mái dốc: đỉnh có cờ roof, đỉnh thẳng hàng ở đáy bị gộp', () => {
  const r = W.loops([{ ta: 0, tb: 2000, zb: [0, 0], zt: [3000, 3600], roof: true }, { ta: 2000, tb: 5000, zb: [0, 0], zt: [3600, 3600], roof: true }]);
  assert.equal(r.length, 1); const o = r[0].outer; assert.equal(o.length, 5, JSON.stringify(o)); assert.equal(o.filter((v) => v.roof).length, 3);
});
test('cửa sổ cắt qua đỉnh dốc: lỗ mở lên mép trên → vòng ngoài có khấc, không còn lỗ', () => {
  const r = W.loops([P(0, 1000, 0, 3000), P(1000, 2000, 0, 900), P(2000, 5000, 0, 3000)]); assert.equal(r[0].holes.length, 0); assert.equal(r[0].outer.length, 8);
});
