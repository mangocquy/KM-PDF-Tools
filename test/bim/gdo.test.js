const test = require('node:test'); const assert = require('node:assert/strict'); const G = require('../../src/bim/gdo.js');
const ctx = (o) => Object.assign({ style: 'shaded', is3d: true, dist: 20, radius: 5, camYaw: 0, dpr: 1 }, o || {});
const near = (a, b, e) => assert.ok(Math.abs(a - b) <= (e || 1e-9), a + ' ≈ ' + b);

test('mặc định giống Revit: không sketchy, không depth cueing, nền None, 0 % trong suốt, silhouettes none', () => {
  const g = G.normalize({}); assert.equal(g.sketchy, false); assert.equal(g.dcShow, false); assert.equal(g.bgType, 'none'); assert.equal(g.transp, 0); assert.equal(g.sil, 'none');
  assert.equal(g.sketchJit, 4); assert.equal(g.sketchExt, 4); assert.equal(g.dcStart, 0); assert.equal(g.dcEnd, 100); assert.equal(g.scheme, 'ext-sun'); assert.equal(g.expMode, 'auto'); assert.equal(g.rpc, 'all-billboard');
});
test('normalize kẹp giá trị và bỏ giá trị lạ', () => {
  const g = G.normalize({ transp: 250, sil: 'zzz', sketchJit: -5, sketchExt: 99, dcStart: 80, dcEnd: 20, scheme: 'x', bgTop: 'red', sunPct: 'abc', expVal: 99 });
  assert.equal(g.transp, 100); assert.equal(g.sil, 'none'); assert.equal(g.sketchJit, 0); assert.equal(g.sketchExt, 10);
  assert.equal(g.dcStart, 20); assert.equal(g.dcEnd, 80, 'start > end → đổi chỗ'); assert.equal(g.scheme, 'ext-sun'); assert.equal(g.bgTop, '#6f9ee0'); assert.equal(g.sunPct, 50); assert.equal(g.expVal, 21);
});
test('chuyển khoá cũ: bg, sketchAmt, depthCue', () => {
  assert.equal(G.normalize({ bg: 'sky' }).bgType, 'sky'); assert.equal(G.normalize({ bg: 'gray' }).bgType, 'solid'); assert.equal(G.normalize({ bg: 'auto' }).bgType, 'none'); assert.equal(G.normalize({ bg: 'white' }).bgType, 'none');
  assert.equal(G.normalize({ sketchAmt: 2 }).sketchJit, 4); assert.equal(G.normalize({ depthCue: true }).dcShow, true);
  assert.equal(G.normalize({ bg: 'sky', bgType: 'gradient' }).bgType, 'gradient', 'khoá mới thắng khoá cũ');
});
test('availability: Wireframe tắt edges / transparency / silhouettes / shadows / lighting, bật Depth Cueing', () => {
  const a = G.availability('wire', true); assert.equal(a.showEdges, false); assert.equal(a.transp, false); assert.equal(a.sil, false); assert.equal(a.cast, false); assert.equal(a.lighting, false); assert.equal(a.depthShow, true); assert.equal(a.sketchy, true);
});
test('availability: Realistic bật Lighting + Realistic group, tắt Depth Cueing (ô xám như Revit)', () => {
  const a = G.availability('realistic', true); assert.equal(a.lighting, true); assert.equal(a.realistic, true); assert.equal(a.depthShow, false); assert.equal(a.cast, true); assert.equal(a.showEdges, true);
  assert.equal(G.availability('shaded', true).realistic, false);
});
test('availability: Hidden Line không có Lighting nhưng có Transparency, Shadows, Depth Cueing', () => {
  const a = G.availability('hidden', true); assert.equal(a.lighting, false); assert.equal(a.transp, true); assert.equal(a.cast, true); assert.equal(a.depthShow, true); assert.equal(a.showEdges, false);
});
test('availability: view 2D (mặt bằng) không có Shadows / Lighting / Background; Artificial Lights cần có đèn', () => {
  const a = G.availability('shaded', false); assert.equal(a.cast, true); assert.equal(a.lighting, false); assert.equal(a.background, false);
  assert.equal(G.availability('realistic', true, false).artificial, false); assert.equal(G.availability('realistic', true, true).artificial, true);
});
test('derive: Transparency → opacity, tắt ở Wireframe', () => {
  const g = G.normalize({ transp: 40 }); near(G.derive(g, ctx()).opacity, 0.6); assert.equal(G.derive(g, ctx({ style: 'wire' })).opacity, 1);
  assert.ok(G.derive(G.normalize({ transp: 100 }), ctx()).opacity >= 0.03, '100 % vẫn còn một chút để chọn được');
});
test('derive: Silhouettes → bề dày nét', () => {
  assert.equal(G.derive(G.normalize({ sil: 'thin' }), ctx()).silPx, 1); assert.equal(G.derive(G.normalize({ sil: 'wide' }), ctx()).silPx, 3.5); assert.equal(G.derive(G.normalize({ sil: 'wide' }), ctx({ style: 'wire' })).silPx, 0);
});
test('derive: Cast Shadows — auto chỉ bật ở Realistic; "1" / "0" ép; mặt bằng cũng có; Wireframe thì không', () => {
  assert.equal(G.derive(G.normalize({}), ctx({ style: 'realistic' })).castShadows, true); assert.equal(G.derive(G.normalize({}), ctx({ style: 'shaded' })).castShadows, false);
  assert.equal(G.derive(G.normalize({ shadows: '1' }), ctx({ style: 'shaded' })).castShadows, true); assert.equal(G.derive(G.normalize({ shadows: '0' }), ctx({ style: 'realistic' })).castShadows, false);
  assert.equal(G.derive(G.normalize({ shadows: '1' }), ctx({ is3d: false })).castShadows, true); assert.equal(G.derive(G.normalize({ shadows: '1' }), ctx({ style: 'wire' })).castShadows, false);
});
test('derive: Ambient Shadows chỉ khi bật và có thể dùng', () => {
  assert.equal(G.derive(G.normalize({ ambShadow: true }), ctx()).ambientShadows, true); assert.equal(G.derive(G.normalize({ ambShadow: true }), ctx({ style: 'wire' })).ambientShadows, false); assert.equal(G.derive(G.normalize({}), ctx()).ambientShadows, false);
});
test('derive: Smooth lines → supersampling (pixelRatio ≥ 2); tắt → như cũ', () => {
  assert.equal(G.derive(G.normalize({ smooth: true }), ctx({ dpr: 1 })).pixelRatio, 2); assert.equal(G.derive(G.normalize({ smooth: true }), ctx({ dpr: 2.5 })).pixelRatio, 2.5); assert.equal(G.derive(G.normalize({}), ctx({ dpr: 3 })).pixelRatio, 2); assert.equal(G.derive(G.normalize({}), ctx({ dpr: 1 })).pixelRatio, 1);
});
test('derive: Sketchy Lines — jitter (px) và extension theo thanh trượt 0–10', () => {
  const s = G.derive(G.normalize({ sketchy: true, sketchJit: 6, sketchExt: 3 }), ctx()).sketch; assert.equal(s.on, true); assert.equal(s.jitterPx, 3); assert.equal(s.extPx, 3);
  assert.equal(G.derive(G.normalize({ sketchy: true }), ctx({ is3d: false })).sketch.on, false); assert.equal(G.derive(G.normalize({}), ctx()).sketch.on, false);
});
test('derive: Depth Cueing — chỉ ở Wireframe/Hidden Line; Fade Start/End theo % chiều sâu; Fade Limit làm xa nhất mờ ít hơn', () => {
  const g = G.normalize({ dcShow: true, dcStart: 0, dcEnd: 100, dcLimit: 0 }), f = G.derive(g, ctx({ style: 'hidden' })).fog;
  assert.equal(f.on, true); near(f.near, 15); near(f.far, 25, 1e-6);
  assert.equal(G.derive(g, ctx({ style: 'realistic' })).fog.on, false, 'Realistic: ô xám'); assert.equal(G.derive(G.normalize({ dcShow: false }), ctx({ style: 'hidden' })).fog.on, false);
  const h = G.derive(G.normalize({ dcShow: true, dcStart: 50, dcEnd: 100 }), ctx({ style: 'wire' })).fog; near(h.near, 20);
  const l = G.derive(G.normalize({ dcShow: true, dcLimit: 50 }), ctx({ style: 'wire' })).fog; assert.ok(l.far > f.far, 'Fade Limit 50 % → sương mù tới đích chậm hơn');
});
test('derive: Lighting — Sun / Ambient / Shadows tỉ lệ quanh mặc định 50/25/50; interior làm môi trường tối hơn', () => {
  const d = G.derive(G.normalize({}), ctx()); near(d.sunF, 1); near(d.ambF, 1); near(d.shadowF, 1);
  const e = G.derive(G.normalize({ sunPct: 100, ambPct: 0, shPct: 0 }), ctx()); near(e.sunF, 2); near(e.ambF, 0.15); near(e.shadowF, 0);
  assert.ok(G.derive(G.normalize({ scheme: 'int-sun' }), ctx()).ambF < d.ambF);
});
test('derive: Lighting Scheme — "Artificial only" tắt Mặt Trời; Wireframe không dùng Lighting', () => {
  assert.equal(G.derive(G.normalize({ scheme: 'ext-art' }), ctx()).sunOn, false); assert.equal(G.derive(G.normalize({ scheme: 'ext-sun' }), ctx()).sunOn, true); assert.equal(G.derive(G.normalize({ scheme: 'ext-both' }), ctx()).sunOn, true);
  assert.equal(G.derive(G.normalize({ scheme: 'ext-art' }), ctx({ style: 'wire' })).sunOn, true, 'ngoài phạm vi Lighting thì không đổi');
});
test('derive: Sun azimuth "relative to view" cộng thêm góc nhìn', () => {
  assert.equal(G.derive(G.normalize({ sunAz: 100, sunRel: false }), ctx({ camYaw: 30 })).sunAz, 100); assert.equal(G.derive(G.normalize({ sunAz: 100, sunRel: true }), ctx({ camYaw: 30 })).sunAz, 130);
});
test('derive: Exposure — Automatic = 1; Manual: 14 = 1, nhỏ hơn thì sáng hơn; chỉ ở Realistic', () => {
  const r = ctx({ style: 'realistic' }); assert.equal(G.derive(G.normalize({}), r).exposure, 1); assert.equal(G.derive(G.normalize({ expMode: 'manual', expVal: 14 }), r).exposure, 1);
  assert.ok(G.derive(G.normalize({ expMode: 'manual', expVal: 7 }), r).exposure > 1); assert.ok(G.derive(G.normalize({ expMode: 'manual', expVal: 21 }), r).exposure < 1);
  assert.equal(G.derive(G.normalize({ expMode: 'manual', expVal: 3 }), ctx()).exposure, 1, 'ngoài Realistic không đổi');
});
test('derive: Color Correction — mặc định không có filter; đổi thì có filter', () => {
  const r = ctx({ style: 'realistic' }); assert.equal(G.derive(G.normalize({}), r).cssFilter, ''); assert.match(G.derive(G.normalize({ ccSat: 0 }), r).cssFilter, /saturate\(0\.000\)/); assert.equal(G.derive(G.normalize({ ccSat: 0 }), ctx()).cssFilter, '');
});
test('derive: Background — chỉ 3D; màu sương mù theo nền', () => {
  assert.equal(G.derive(G.normalize({ bgType: 'sky' }), ctx({ is3d: false })).bg.type, 'none'); assert.equal(G.derive(G.normalize({ bgType: 'sky' }), ctx()).bg.type, 'sky');
  assert.equal(G.derive(G.normalize({ bgType: 'solid', bgSolid: '#112233' }), ctx()).fogColor, '#112233'); assert.equal(G.derive(G.normalize({}), ctx()).fogColor, '#ffffff'); assert.equal(G.derive(G.normalize({ bgType: 'gradient', bgHor: '#abcdef' }), ctx()).fogColor, '#abcdef');
});
test('patchFrom chỉ giữ khoá GDO có trong form, đã kẹp', () => {
  const p = G.patchFrom({ transp: 500, sketchy: true, junk: 1 }); assert.deepEqual(Object.keys(p).sort(), ['sketchy', 'transp']); assert.equal(p.transp, 100); assert.equal(p.sketchy, true);
});
test('Realistic group chỉnh được ở mọi style 3D nhưng chỉ có tác dụng ở Realistic', () => {
  assert.equal(G.availability('shaded', true).realisticEdit, true); assert.equal(G.availability('shaded', true).realistic, false); assert.equal(G.availability('shaded', false).realisticEdit, false);
  assert.equal(G.derive(G.normalize({ expMode: 'manual', expVal: 5 }), ctx()).exposure, 1);
});
test('Shadow colour / opacity: mặc định 0,28 × thanh Shadows; kẹp 0–0,9', () => {
  const d = G.derive(G.normalize({}), ctx()); near(d.shadowOpacity, 0.28); assert.equal(d.shadowColor, '#1a2230');
  near(G.derive(G.normalize({ shPct: 100 }), ctx()).shadowOpacity, 0.56); near(G.derive(G.normalize({ shOpacity: 90, shPct: 100 }), ctx()).shadowOpacity, 0.9); assert.equal(G.normalize({ shColor: 'zz' }).shColor, '#1a2230');
});
test('canShowShadows (app): Wireframe luôn tắt dù cờ bật; style khác theo công tắc; cờ không mất khi đổi style', () => {
  const on = G.normalize({ shadows: '1' }), off = G.normalize({ shadows: '0' });
  assert.equal(G.canShowShadows(on, 'wire', true), false);
  for (const s of ['hidden', 'shaded', 'consistent', 'textures', 'realistic']) { assert.equal(G.canShowShadows(on, s, true), true, s); assert.equal(G.canShowShadows(off, s, true), false, s); assert.equal(G.derive(on, ctx({ style: s })).castShadows, true, s + ' derive'); }
  assert.equal(G.derive(on, ctx({ style: 'wire' })).castShadows, false); assert.equal(G.derive(on, ctx({ style: 'shaded' })).castShadows, true, 'quay lại style cũ: bóng hiện lại'); assert.equal(G.canShowShadows(on, 'shaded', false), false, 'view 2D: chưa có bóng');
});
