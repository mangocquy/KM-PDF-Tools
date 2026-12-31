const test = require('node:test');
const assert = require('node:assert/strict');
const T = require('../../src/bim/topo.js');
const sq = (a) => [[[0, 0], [a, 0], [a, a], [0, a]]];
const near = (x, y, e) => assert.ok(Math.abs(x - y) < e, x + ' vs ' + y);
test('Sketch: toposolid phẳng, diện tích / thể tích / elevation', () => {
  const L = sq(10000), t = T.init(L, 0), m = T.metrics(L, t, 1200); near(m.area, 100, 0.01); near(m.volume, 120, 0.01); assert.equal(m.top, 0); near(m.bottom, -1200, 1e-6); near(m.perimeter, 40000, 1e-6);
  near(T.elevationAt(m.mesh, 3000, 4000), 0, 1e-9);
});
test('Add Point: nội suy theo mặt, nhập cao độ tuyệt đối, <varies>', () => {
  const L = sq(10000), t = T.init(L, 0); const i = T.addPoint(t, L, 5000, 5000, 2000); assert.ok(i >= 0); const m = T.metrics(L, t, 1200); assert.equal(m.top, null, '<varies>'); near(T.elevationAt(m.mesh, 5000, 5000), 2000, 1e-6);
  const z = T.elevationAt(m.mesh, 2500, 2500); assert.ok(z > 100 && z < 2000, 'nội suy giữa biên (0) và đỉnh (2000)');
  assert.equal(T.addPoint(t, L, 20000, 5, 0), -1, 'ngoài biên bị từ chối'); const j = T.addPoint(t, L, 7000, 3000, null); near(t.pts[j][2], T.elevationAt(m.mesh, 7000, 3000), 1e-6);
  assert.ok(m.surfaceArea > m.area, 'mặt dốc có diện tích bề mặt lớn hơn diện tích chiếu');
});
test('Add Split Line: cạnh tam giác bám đường gãy (taluy)', () => {
  const L = sq(10000), t = T.init(L, 0), a = T.addPoint(t, L, 2000, 5000, 3000), b = T.addPoint(t, L, 8000, 5000, 3000); assert.ok(T.addSplit(t, a, b)); assert.equal(T.addSplit(t, b, a), false);
  const m = T.build(L, t); for (const x of [3000, 5000, 7000]) near(T.elevationAt(m, x, 5000), 3000, 5); near(T.elevationAt(m, 5000, 5100), T.elevationAt(m, 5000, 5100), 1e-9);
  assert.ok(Math.abs(T.elevationAt(m, 5000, 5000) - 3000) < 5);
});
test('Reset Shape: đưa về phẳng', () => { const L = sq(10000), t = T.init(L, 500); T.addPoint(t, L, 5000, 5000, 4000); T.reset(t, L, 500); assert.equal(T.metrics(L, t, 1000).top, 500); assert.equal(t.splits.length, 0); });
test('Đường đồng mức: sinh theo bước, cắt đúng cao độ', () => {
  const L = sq(10000), t = T.init(L, 0); T.addPoint(t, L, 5000, 5000, 3000); const c = T.contours(T.build(L, t), 1000); assert.deepEqual(c.map((q) => q.z), [1000, 2000]); assert.ok(c.every((q) => q.segs.length > 3));
});
test('CSV: parse đơn vị + gốc, tạo toposolid từ điểm (bao lồi)', () => {
  const csv = 'X,Y,Z\n0,0,10\n20,0,12\n20,20,14\n0,20,11\n10,10,13\n', P = T.parseCSV(csv, { unit: 'm' }); assert.equal(P.length, 5); assert.deepEqual(P[1], [20000, 0, 12000]);
  const { loops, tin } = T.fromPoints(P), m = T.metrics(loops, tin, 1000); near(m.area, 400, 0.01); near(T.elevationAt(m.mesh, 10000, 10000), 13000, 1e-6); assert.equal(m.top, null);
  assert.equal(T.parseCSV('0 0 5', { unit: 'mm', ox: 10 })[0][0], -10);
});
test('DXF: POINT / LWPOLYLINE (cao độ 38) → điểm', () => {
  const dxf = ['0', 'POINT', '10', '1', '20', '2', '30', '3', '0', 'LWPOLYLINE', '38', '5', '10', '0', '20', '0', '10', '4', '20', '0', '0', 'EOF'].join('\n'), P = T.parseDXF(dxf, { unit: 'm' });
  assert.deepEqual(P[0], [1000, 2000, 3000]); assert.deepEqual(P.slice(1), [[0, 0, 5000], [4000, 0, 5000]]);
});
test('Simplify: giảm điểm, giữ biên và đầu mút đường gãy, sai số nhỏ', () => {
  const L = sq(10000), t = T.init(L, 0); for (let i = 1; i < 6; i++) for (let j = 1; j < 6; j++) T.addPoint(t, L, i * 1600, j * 1600, (i + j) * 100); const n0 = t.pts.length, s = T.simplify(t, L, 30);
  assert.ok(s.pts.length < n0 && s.pts.length >= 4 + 7); assert.equal(s.pts.filter((p) => p[3] === 1).length, 4); const m0 = T.build(L, t), m1 = T.build(L, s); near(T.elevationAt(m1, 5000, 5000), T.elevationAt(m0, 5000, 5000), 300);
});
test('Excavate: trừ thể tích hố móng; không đào khi đáy hố cao hơn mặt đất', () => {
  const L = sq(20000), t = T.init(L, 0), m = T.build(L, t), pit = [[5000, 5000], [10000, 5000], [10000, 9000], [5000, 9000]];
  near(T.excavation(m, pit, -1000, 1200), 5 * 4 * 1, 0.2, 'hố 5×4 m sâu 1 m = 20 m³'); near(T.excavation(m, pit, 500, 1200), 0, 1e-9); near(T.excavation(m, pit, -5000, 1200), 5 * 4 * 1.2, 0.2, 'đào hết bề dày 1.2 m');
});
test('Sub-divide: vùng phụ nằm trong biên, tính diện tích', () => { const L = sq(10000), sub = [[2000, 2000], [6000, 2000], [6000, 5000], [2000, 5000]]; assert.ok(sub.every((p) => T.inLoops(p[0], p[1], L))); near(Math.abs(T.polyArea(sub)) / 1e6, 12, 1e-9); });

/* ---- tích hợp với BimDoc ---- */
{
  const { BimDoc } = require('../../src/bim/model.js'); const TP = require('../../src/bim/topo.js');
  test('BimDoc: toposolid shaped metrics, contours and level shift', () => {
    const d = new BimDoc(), f = d.addFloor([[0, 0], [10000, 0], [10000, 10000], [0, 10000]], { base: d.levels[0].id, sub: 'topo', thick: 1500, off: 0, color: '#8aa968' });
    assert.equal(d.topoShaped(f), false); let M = d.topoMetrics(f); assert.equal(Math.round(M.area), 100); assert.equal(Math.round(M.volume), 150); assert.equal(M.top, 0);
    TP.addPoint(d.topoTin(f), [f.pts], 5000, 5000, 2000, { base: 0 }); assert.equal(d.topoShaped(f), true); M = d.topoMetrics(f); assert.equal(M.top, null); assert.ok(M.slope > 10); assert.ok(d.topoContours(f).length >= 5);
    f.off = 500; d.topoTin(f); assert.equal(Math.round(d.topoTin(f).pts[4][2]), 2500);
    const g = d.addFloor([[6000, 6000], [9000, 6000], [9000, 9000], [6000, 9000]], { base: d.levels[0].id, off: -2000, thick: 300 }); f.excav = ['f' + g.id]; M = d.topoMetrics(f); assert.ok(M.excavation > 0);
  });
}

test('removePoint: xóa điểm trong, bỏ đường gãy liên quan, dồn chỉ số; điểm biên không xóa được', () => {
  const TP = require('../../src/bim/topo.js'), assert = require('node:assert/strict'), tin = TP.init([[[0, 0], [10000, 0], [10000, 10000], [0, 10000]]], 0);
  const a = TP.addPoint(tin, [[[0, 0], [10000, 0], [10000, 10000], [0, 10000]]], 3000, 3000, 500), b = TP.addPoint(tin, [[[0, 0], [10000, 0], [10000, 10000], [0, 10000]]], 6000, 6000, 800), c = TP.addPoint(tin, [[[0, 0], [10000, 0], [10000, 10000], [0, 10000]]], 7000, 2000, 300);
  TP.addSplit(tin, a, b); TP.addSplit(tin, b, c); assert.equal(TP.removePoint(tin, 0), false, 'điểm biên giữ lại'); assert.equal(TP.removePoint(tin, a), true);
  assert.equal(tin.pts.length, 6); assert.deepEqual(tin.splits, [[a, a + 1]], 'đường gãy của điểm xóa bị bỏ, chỉ số dồn lại');
});
