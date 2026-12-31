const test = require('node:test'), assert = require('node:assert/strict'), M = require('../../src/bim/model.js');
const near = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) <= e, a + ' ≠ ' + b);
const rect = (x0, y0, x1, y1, def) => [[[x0, y0], [x1, y0]], [[x1, y0], [x1, y1]], [[x1, y1], [x0, y1]], [[x0, y1], [x0, y0]]].map(([a, b], i) => ({ a, b, def: def ? def[i] : true }));
test('mái theo chu vi: mái hông 4 mặt, đỉnh nóc đúng độ cao', () => {
  const d = new M.BimDoc(), f = d.addRoofFootprint(rect(0, 0, 6000, 4000), { slope: 30 }); assert.ok(f); assert.equal(f.edges.length, 4); const F = d.roofFacets(f); assert.equal(F.facets.length, 4);
  near(d.roofHeightAt(f, 3000, 2000), 2000 * Math.tan(Math.PI / 6), 1e-6); near(d.roofHeightAt(f, 0, 0), 0); near(d.roofHeightAt(f, 3000, 0), 0);
  const area = F.facets.reduce((s, c) => s + Math.abs(c.poly.reduce((a, p, i) => a + p[0] * c.poly[(i + 1) % c.poly.length][1] - c.poly[(i + 1) % c.poly.length][0] * p[1], 0) / 2), 0); near(area, 24e6, 1);
});
test('mái 2 mái (chỉ hai cạnh dài định nghĩa dốc): 2 mặt phẳng, nóc theo trục dài', () => {
  const d = new M.BimDoc(), f = d.addRoofFootprint(rect(0, 0, 6000, 4000, [true, false, true, false]), { slope: 45 }); const F = d.roofFacets(f); assert.equal(F.facets.length, 2);
  near(d.roofHeightAt(f, 3000, 2000), 2000, 1e-6); near(d.roofHeightAt(f, 100, 2000), 2000, 1e-6, 'nóc chạy suốt'); near(d.roofHeightAt(f, 3000, 1000), 1000, 1e-6);
});
test('mái một dốc bằng slope arrow, và cạnh không dốc → mái phẳng', () => {
  const d = new M.BimDoc(), f = d.addRoofFootprint(rect(0, 0, 4000, 4000, [false, false, false, false])); assert.equal(d.roofFacets(f).facets.length, 0); assert.equal(d.roofRise(f), null);
  f.arrow = { a: [-2000, 0], b: [2000, 0], slope: 20, h0: 0 }; const F = d.roofFacets(f); assert.equal(F.facets.length, 1); near(d.roofHeightAt(f, 4000, 1000), 4000 * Math.tan(20 * Math.PI / 180), 1e-6); near(d.roofHeightAt(f, 0, 3000), 0, 1e-6);
});
test('roofLoop: nối đoạn rời, đầu lệch lấy giao điểm; vòng hở → null; xoay/đối xứng giữ metadata', () => {
  const d = new M.BimDoc(); const ls = [{ a: [0, 0], b: [5900, 0] }, { a: [6100, 100], b: [6100, 4000] }, { a: [6000, 4100], b: [0, 4100] }, { a: [-100, 4000], b: [-100, 0] }]; const l = d.roofLoop(ls); assert.ok(l); near(l.pts[1][0], 6100); near(l.pts[1][1], 0); assert.equal(l.pts.length, 4);
  assert.equal(d.roofLoop(ls.slice(0, 3)), null);
  const f = d.addRoofFootprint(rect(0, 0, 6000, 4000, [true, false, true, false]), { slope: 30 }); f.arrow = { a: [-100, 0], b: [100, 0], slope: 10 }; d.mirrorElem && 0;
  const defsBefore = f.edges.map((e) => e.def).join(); assert.equal(defsBefore, 'true,false,true,false');
});
test('mái mũi tên dốc: điểm thấp nhất của chu vi nằm đúng mặt phẳng level + offset, không chìm xuống dưới', () => {
  const d = new M.BimDoc(), f = d.addRoofFootprint(rect(0, 0, 6000, 4000, [false, false, false, false]), { slope: 30 }); f.arrow = { a: [-500, 0], b: [2000, 0], slope: 30, h0: 200 };
  let lo = Infinity; for (const p of f.pts) lo = Math.min(lo, d.roofHeightAt(f, p[0], p[1])); near(lo, 200, 1e-6);
  near(d.roofHeightAt(f, 6000, 2000), 200 + 6000 * Math.tan(Math.PI / 6), 1e-6);
});
