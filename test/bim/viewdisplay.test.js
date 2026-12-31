const test = require('node:test'); const assert = require('node:assert/strict'); const V = require('../../src/bim/viewdisplay.js');
const W = { id: 'w1', category: 'wall' }, D = { id: 'o1', category: 'door' }, F = { id: 'f1', category: 'floor' }, vis = (v, el, c) => V.evaluate(el, v, c).visible;
const base = () => ({ display: V.normalize({}) });
test('mặc định: mọi thứ hiện, style hiddenLine, detail medium', () => { const r = V.evaluate(W, base()); assert.equal(r.visible, true); assert.equal(r.visualStyle, 'hiddenLine'); assert.equal(r.detailLevel, 'medium'); });
test('ẩn vĩnh viễn theo phần tử / category', () => {
  let v = V.ops.hideElements(base(), ['w1']); assert.equal(vis(v, W), false); assert.equal(vis(v, D), true);
  v = V.ops.hideCategory(base(), 'door'); assert.equal(vis(v, D), false); assert.equal(vis(v, W), true);
});
test('Reveal Hidden: phần tử ẩn vĩnh viễn hiện dạng ghost, phần tử thường không đổi; tắt thì ẩn lại', () => {
  let v = V.ops.hideElements(base(), ['w1']); v = V.ops.toggleReveal(v, true); const g = V.evaluate(W, v); assert.equal(g.visible, true); assert.equal(g.isRevealGhost, true); assert.equal(V.evaluate(D, v).isRevealGhost, false);
  v = V.ops.toggleReveal(v, false); assert.equal(vis(v, W), false);
});
test('Reveal Hidden đứng trên Temporary Hide/Isolate và VG (ghost vẫn hiện)', () => {
  let v = V.ops.hideElements(base(), ['w1']); v = V.ops.setTemp(v, 'isolateElement', ['o1'], []); v = V.ops.toggleReveal(v, true); assert.equal(V.evaluate(W, v).isRevealGhost, true);
});
test('Temporary Hide/Isolate: 4 chế độ', () => {
  let v = V.ops.setTemp(base(), 'isolateElement', ['w1'], []); assert.equal(vis(v, W), true); assert.equal(vis(v, D), false);
  v = V.ops.setTemp(base(), 'isolateCategory', [], ['door']); assert.equal(vis(v, D), true); assert.equal(vis(v, W), false);
  v = V.ops.setTemp(base(), 'hideElement', ['w1'], []); assert.equal(vis(v, W), false); assert.equal(vis(v, D), true);
  v = V.ops.setTemp(base(), 'hideCategory', [], ['door']); assert.equal(vis(v, D), false); assert.equal(vis(v, W), true);
});
test('Reset Temporary không chạm phần ẩn vĩnh viễn', () => {
  let v = V.ops.hideElements(base(), ['f1']); v = V.ops.setTemp(v, 'hideElement', ['w1'], []); v = V.ops.resetTemp(v); assert.equal(vis(v, W), true); assert.equal(vis(v, F), false); assert.equal(v.display.tempHideIsolate.active, false);
});
test('Apply Hide/Isolate to View: hide → vĩnh viễn; isolate → ẩn phần còn lại; xoá lớp tạm', () => {
  const all = [W, D, F]; let v = V.ops.setTemp(base(), 'hideElement', ['w1'], []); v = V.ops.applyTemp(v, all); assert.deepEqual(v.display.hiddenElementIds, ['w1']); assert.equal(v.display.tempHideIsolate.active, false);
  v = V.ops.setTemp(base(), 'isolateElement', ['w1'], []); v = V.ops.applyTemp(v, all); assert.equal(vis(v, W), true); assert.equal(vis(v, D), false); assert.equal(vis(v, F), false);
  v = V.ops.setTemp(base(), 'isolateCategory', [], ['door']); v = V.ops.applyTemp(v, all); assert.equal(vis(v, D), true); assert.equal(vis(v, W), false);
});
test('VG: visible=false ẩn; halftone / transparency / màu ghi đè; ẩn vĩnh viễn thắng VG', () => {
  let v = V.ops.setVG(base(), 'wall', { visible: false }); assert.equal(vis(v, W), false);
  v = V.ops.setVG(base(), 'wall', { halftone: true, transparency: 40, lineColor: '#f00' }); const r = V.evaluate(W, v); assert.equal(r.halftone, true); assert.equal(r.opacity, 0.6); assert.equal(r.styleOverride.lineColor, '#f00');
});
test('Phase / Design Option lọc trước tất cả', () => {
  const v = V.ops.toggleReveal(V.ops.hideElements(base(), ['w1']), true); assert.equal(V.evaluate(W, v, { phaseOk: () => false }).visible, false); assert.equal(V.evaluate(D, base(), { optionOk: () => false }).visible, false);
});
test('Visual Style / Detail Level: đổi không đụng dữ liệu khác; giá trị sai bị bỏ', () => {
  let v = V.ops.hideElements(base(), ['w1']); const before = JSON.stringify(v.display.hiddenElementIds);
  v = V.ops.setVisualStyle(v, 'realistic'); v = V.ops.setDetailLevel(v, 'fine'); assert.equal(JSON.stringify(v.display.hiddenElementIds), before); assert.equal(V.evaluate(F, v).visualStyle, 'realistic'); assert.equal(V.evaluate(F, v).detailLevel, 'fine');
  assert.equal(V.ops.setVisualStyle(v, 'xyz'), v); assert.equal(V.detailSpec('fine').layers, true); assert.equal(V.detailSpec('coarse').layers, false);
  for (const s of V.STYLES) assert.ok(V.styleSpec(s)); assert.equal(V.styleSpec('wireframe').faces, false); assert.equal(V.styleSpec('realistic').edges, false);
});
test('ops không đột biến view gốc (Undo/Redo an toàn)', () => { const v0 = base(), s = JSON.stringify(v0); V.ops.hideElements(v0, ['w1']); V.ops.setTemp(v0, 'hideElement', ['w1'], []); assert.equal(JSON.stringify(v0), s); });

test('bóng đổ: Wireframe luôn không có bóng dù shadowsEnabled = true; style khác theo công tắc', () => {
  const VD = require('../../src/bim/viewdisplay.js'), mk = (visualStyle, g) => ({ display: { visualStyle, graphicDisplay: g } });
  assert.equal(VD.canShowShadows(mk('wireframe', { shadowsEnabled: true, castShadows: true, ambientShadows: true })), false);
  for (const s of ['hiddenLine', 'shaded', 'consistentColors', 'textures', 'realistic']) { assert.equal(VD.canShowShadows(mk(s, { shadowsEnabled: true })), true, s + ' bật'); assert.equal(VD.canShowShadows(mk(s, { shadowsEnabled: false })), false, s + ' tắt'); assert.equal(VD.canShowShadows(mk(s, { castShadows: true })), true); assert.equal(VD.canShowShadows(mk(s, { ambientShadows: true })), true); }
  assert.equal(VD.evaluate({}, mk('wireframe', { shadowsEnabled: true })).canShowShadows, false); assert.equal(VD.evaluate({}, mk('shaded', { shadowsEnabled: true })).canShowShadows, true);
});
test('bóng đổ: chuyển qua lại các style không làm mất cấu hình shadow, Undo/Redo giữ nguyên', () => {
  const VD = require('../../src/bim/viewdisplay.js'); let v = VD.ops.setGraphic({ display: VD.normalize({}) }, { shadowsEnabled: true, castShadows: true, ambientShadows: true, sun: { azimuth: 200 } });
  const keep = JSON.stringify(v.display.graphicDisplay), w = VD.ops.setVisualStyle(v, 'wireframe'), back = VD.ops.setVisualStyle(w, 'shaded');
  assert.equal(JSON.stringify(w.display.graphicDisplay), keep); assert.equal(VD.canShowShadows(w), false); assert.equal(JSON.stringify(back.display.graphicDisplay), keep); assert.equal(VD.canShowShadows(back), true);
  assert.equal(JSON.stringify(v.display.graphicDisplay), keep, 'bản gốc không bị sửa (Undo/Redo an toàn)');
});
