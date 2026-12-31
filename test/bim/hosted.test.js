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

const H = require('../../src/bim/hosted.js');
test('getHostedWorldTransform: tường thẳng, di chuyển, xoay, đổi độ dày', () => {
  const d = new M.BimDoc(), w = d.addWall([0, 0], [8000, 0], 1), o = d.addOpening('door', w.id, 2000, { width: 900 });
  let t = d.hostedTransform(o); assert.ok(Math.abs(t.x - 2000) < 1e-6 && Math.abs(t.y) < 1e-6 && Math.abs(t.angle) < 1e-9);
  d.shiftWall(w.id, [500, 300]); t = d.hostedTransform(o); assert.ok(Math.abs(t.x - 2500) < 1e-6 && Math.abs(t.y - 300) < 1e-6);
  d.rotateWalls([w.id], 90); const c = d.wallsCenter([w.id]); t = d.hostedTransform(o); assert.ok(Math.abs(Math.abs(t.angle) - Math.PI / 2) < 1e-6);
  const T = d.group(w.grp).thickMm, it = { kind: 'fixture', wall: w.id, t: 1000, w: 100, faceSide: 'interior', offsetN: 50 }, p0 = d.hostedTransform(it), n = it.faceSide;
  const g = d.group(w.grp); g.thickMm = T + 100; const p1 = d.hostedTransform(it);
  assert.ok(Math.abs(Math.hypot(p1.x - p0.x, p1.y - p0.y) - 50) < 1e-6, 'surface bám mặt: dịch ±Δ/2');
  const th = d.hostedTransform(o); assert.ok(Math.abs(th.x - t.x) < 1e-6, 'through giữ nguyên u');
});
test('getHostedWorldTransform: tường cong, u = chiều dài cung', () => {
  const d = new M.BimDoc(), w = d.addArcWall([0, 0], [6000, 0], [3000, 1500]), L = d.length(w), o = d.addOpening('door', w.id, L / 2, { width: 900 }), t = d.hostedTransform(o);
  assert.ok(Math.abs(t.x - 3000) < 1 && Math.abs(t.y - 1500) < 1 && Math.abs(Math.cos(t.angle)) < 0.01 || Math.abs(t.angle) < 0.01);
});
test('biên u: không âm / vượt L, tường ngắn hơn thân → null', () => {
  const it = { kind: 'door', t: 100, w: 900 };
  assert.equal(H.clampU(it, 5000), 450); assert.equal(H.clampU({ kind: 'door', t: 4900, w: 900 }, 5000), 4550); assert.equal(H.clampU(it, 800), null);
  assert.equal(H.normalize({ kind: 'door', wall: 3, t: 5 }).hostMode, 'through'); assert.equal(H.normalize({ kind: 'fixture', wall: 3, t: 5 }).hostMode, 'surface');
});
test('xoay seam vòng elip/tròn kín: cửa và wcut đổi host và u, không mất vị trí thế giới', () => {
  const d = new M.BimDoc(), ws = d.addCircleWalls([0, 0], 3000, 0, 1), L = d.length(ws[0]);
  const o1 = d.addOpening('door', ws[0].id, L - 100, { width: 900 }); assert.ok(o1);
  const pos = (o) => { const t = d.hostedTransform(o); return [t.x, t.y]; }, before = pos(o1);
  const o2 = d.addOpening('window', ws[1].id, 200, { width: 1200 }); assert.ok(o2);
  const after = pos(o1); assert.ok(Math.hypot(after[0] - before[0], after[1] - before[1]) < 1, 'cửa giữ vị trí thật sau khi seam xoay');
  assert.ok(d.openings.every((o) => o.t - o.w / 2 >= -0.5 && o.t + o.w / 2 <= d.length(d.wall(o.wall)) + 0.5), 'u trong [w/2, L-w/2]');
});

test('seam elip kín: cửa vắt qua seam → seam xoay thật, mọi vật giữ vị trí thế giới (cả wcut)', () => {
  const d = new M.BimDoc(), ws = d.addEllipseWalls([0, 0], 4000, 2500, 0, 1), a0 = ws[0].a.slice();
  const wc = (c) => { const w = d.wall(c.wall), x = c.pts.map((p) => p[0]), f = H.frameAt(d, w, (Math.min(...x) + Math.max(...x)) / 2); return f.p; };
  const c = d.addWallCut(ws[1].id, [[1000, 500], [1800, 500], [1800, 1500], [1000, 1500]]), cw0 = wc(c);
  const o = d.addOpening('door', ws[0].id, d.length(ws[0]), { width: 900 }); assert.ok(o);
  assert.ok(Math.hypot(ws[0].a[0] - a0[0], ws[0].a[1] - a0[1]) > 1, 'seam đã xoay');
  const t = d.hostedTransform(o); assert.ok(Math.abs(t.x + 4000) < 2 && Math.abs(t.y) < 2, 'cửa đúng chỗ đặt (đầu trái elip)');
  const cw1 = wc(c); assert.ok(Math.hypot(cw1[0] - cw0[0], cw1[1] - cw0[1]) < 2, 'wcut giữ vị trí thật');
  for (const x of d.openings) { const L = d.length(d.wall(x.wall)); assert.ok(x.t - x.w / 2 >= -0.6 && x.t + x.w / 2 <= L + 0.6); }
});

test('xóa tường/cửa/wcut: cascade dim và tag tham chiếu', () => {
  const { d, w, c } = base(), o = d.openings[0];
  const dm = d.addDim({ kind: 'aligned', refs: [{ t: 'o', id: o.id, e: 1 }, { t: 'o', id: d.openings[1].id, e: 1 }], p: [3000, 600] }); assert.ok(dm);
  d.addNote('tag', { base: d.levels[0].id, target: 'o' + d.openings[1].id, p: [0, 0] }); d.addNote('tag', { base: d.levels[0].id, target: 'w' + w.id, p: [0, 0] });
  d.removeOpening(o.id); assert.equal(d.dims.length, 0); assert.equal(d.notes.filter((n) => n.kind === 'tag').length, 2 - 0);
  d.removeWalls([w.id]); assert.equal(d.notes.filter((n) => n.kind === 'tag').length, 0);
});
test('constrain.onExceed: shift đẩy vật vào trong, delete xóa, clamp chặn', () => {
  const { d, w } = base(); d.openings[0].constrain = { onExceed: 'shift' }; d.openings[1].constrain = { onExceed: 'delete' };
  d.removeWallCut(d.wcuts[0].id); const cl = d.clampEndpoint(w.id, 'b', [300, 0]); assert.ok(cl.clamped && Math.abs(cl.p[0] - 900) < 1e-6, 'shift: chặn ở độ rộng cửa; delete: không chặn');
  assert.ok(d.moveEndpoint(w.id, 'b', [1500, 0])); const n = d.enforceHosted(w.id);
  assert.equal(n, 1); assert.equal(d.openings.length, 1); const o = d.openings[0]; assert.ok(o.t >= 450 - 0.5 && o.t <= 1500 - 450 + 0.5);
});
