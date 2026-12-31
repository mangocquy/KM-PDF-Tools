const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../../src/bim/model.js');
function base() {
  const d = new M.BimDoc(), w = d.addWall([0, 0], [8000, 0], 1);
  d.addOpening('door', w.id, 2000, { width: 900 }); d.addOpening('window', w.id, 6500, { width: 1200 });
  const c = d.addWallCut(w.id, [[4000, 500], [4800, 500], [4800, 1500], [4000, 1500]]);
  return { d, w, c };
}
const ts = (d) => d.openings.map((o) => Math.round(o.t));
test('di chuyển / xoay tường: u giữ nguyên', () => {
  const { d, w } = base(); d.shiftWall(w.id, [500, 300]); assert.deepEqual(ts(d), [2000, 6500]);
  d.rotateWalls([w.id], 37); assert.deepEqual(ts(d), [2000, 6500]);
});
test('kéo đầu b: u giữ nguyên, kéo dài không lỗi', () => {
  const { d, w } = base(); assert.ok(d.moveEndpoint(w.id, 'b', [9000, 0])); assert.deepEqual(ts(d), [2000, 6500]);
});
test('kéo đầu a: phần tử đứng yên trong không gian thực (cả wcut)', () => {
  const { d, w, c } = base(); assert.ok(d.moveEndpoint(w.id, 'a', [-1000, 0]));
  assert.deepEqual(ts(d), [3000, 7500]); assert.equal(c.pts[0][0], 5000);
  assert.ok(d.moveEndpoint(w.id, 'a', [500, 0])); assert.deepEqual(ts(d), [1500, 6000]);
});
test('clampEndpoint chặn tại mép cửa, không âm / vượt L', () => {
  const { d, w } = base();
  const b = d.clampEndpoint(w.id, 'b', [3000, 0]); assert.ok(b.clamped); assert.ok(Math.abs(b.p[0] - 7100) < 1e-6);
  const a = d.clampEndpoint(w.id, 'a', [5000, 0]); assert.ok(a.clamped); assert.ok(Math.abs(a.p[0] - 1550) < 1e-6);
  assert.equal(d.clampEndpoint(w.id, 'b', [7500, 0]).clamped, false);
});
test('flip tường: u = L - u, wcut đối xứng', () => {
  const { d, w, c } = base(); d.flipWall(w.id); assert.deepEqual(ts(d), [6000, 1500]); assert.equal(c.pts[0][0], 4000);
  d.flipWall(w.id); assert.deepEqual(ts(d), [2000, 6500]); assert.equal(c.pts[0][0], 4000);
});
test('split tường: chuyển host + u_new; chặn khi cắt ngang thân', () => {
  const { d, w, c } = base(); assert.equal(d.splitWall(w.id, [2000, 0]), null); assert.equal(d.splitWall(w.id, [4400, 0]), null);
  const w2 = d.splitWall(w.id, [5500, 0]); assert.ok(w2);
  assert.equal(d.openings[1].wall, w2.id); assert.equal(Math.round(d.openings[1].t), 1000); assert.equal(d.openings[0].wall, w.id); assert.equal(c.wall, w.id);
});
test('xóa tường: cascade cửa và wcut', () => {
  const { d, w } = base(); d.removeWalls([w.id]); assert.equal(d.openings.length, 0); assert.equal(d.wcuts.length, 0);
});
test('tường cong: cửa theo chiều dài cung khi flip', () => {
  const d = new M.BimDoc(), w = d.addArcWall([0, 0], [6000, 0], [3000, 1500]), L = d.length(w);
  d.addOpening('door', w.id, L * 0.25, { width: 900 }); d.flipWall(w.id);
  assert.ok(Math.abs(d.openings[0].t - L * 0.75) < 1);
});
