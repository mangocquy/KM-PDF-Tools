const test = require('node:test'), assert = require('node:assert/strict'), F = require('../../src/bim/family.js');
const near = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) <= e, a + ' ≈ ' + b);

test('công thức: số học, ưu tiên toán tử, hàm, so sánh, if, chuỗi', () => {
  const s = { W: 900, H: 2100, Tag: 'abc', Yes: true };
  near(F.evaluate('1 + 2 * 3', s), 7); near(F.evaluate('(1 + 2) * 3', s), 9); near(F.evaluate('-W / 2', s), -450); near(F.evaluate('2 ^ 3 ^ 2', s), 512); near(F.evaluate('W % 400', s), 100);
  near(F.evaluate('max(W, H) - min(W, H)', s), 1200); near(F.evaluate('round(10 / 3, 2)', s), 3.33); near(F.evaluate('roundup(10 / 3)', s), 4); near(F.evaluate('sqrt(16) + abs(-2)', s), 6); near(F.evaluate('sin(90) + cos(0)', s), 2);
  near(F.evaluate('if(W > 800, 1, 0)', s), 1); near(F.evaluate('if(W > 800 and H < 2000, 1, 2)', s), 2); near(F.evaluate('if(not Yes, 1, 2)', s), 2); assert.equal(F.evaluate('Tag = "abc"', s), true); assert.equal(F.evaluate('W <> 900', s), false);
  near(F.evaluate('pi', s), Math.PI); assert.equal(F.evaluate('"a" + Tag', s), 'aabc');
  assert.throws(() => F.evaluate('1 +', s)); assert.throws(() => F.evaluate('W / 0', s)); assert.throws(() => F.evaluate('Nope * 2', s), /Nope/); assert.throws(() => F.evaluate('foo(1)', s)); assert.throws(() => F.evaluate('2 $ 3', s));
  assert.deepEqual(F.idsIn('if(A > B, C, 1) + pi').sort(), ['A', 'B', 'C']);
});

test('family: tham số type/instance, formula (không phụ thuộc thứ tự), type override, instance override', () => {
  const f = F.makeFamily({ name: 'T', category: 'Furniture', params: [{ name: 'Half', kind: 'length', value: 0, formula: 'Width / 2' }, { name: 'Width', kind: 'length', value: 1000 }, { name: 'Open', kind: 'yesno', value: false, inst: true }, { name: 'Tw', kind: 'length', value: 0, formula: 'Half * 2 + 1' }],
    types: [{ name: 'A', v: {} }, { name: 'B', v: { Width: 600 } }], geom: [] });
  assert.deepEqual(F.validate(f), []); let r = F.resolveParams(f, 'A', {}); near(r.vals.Half, 500); near(r.vals.Tw, 1001); assert.equal(r.vals.Open, false);
  r = F.resolveParams(f, 'B', { Open: true, Width: 9999 }); near(r.vals.Half, 300); assert.equal(r.vals.Open, true); near(r.vals.Width, 600, 1e-9);   // Width là type param: instance không ghi đè được
  assert.equal(F.resolveParams(f, 'không có', {}).vals.Width, 1000);
});

test('family: kiểm tra lỗi — tên sai, trùng, từ khoá, tham chiếu vòng, công thức hỏng, tham số không tồn tại, thiếu type', () => {
  const bad = (o) => F.validate(F.makeFamily(o));
  assert.ok(bad({ params: [{ name: '1x', kind: 'length' }] }).some((e) => /không hợp lệ/.test(e)));
  assert.ok(bad({ params: [{ name: 'A' }, { name: 'A' }] }).some((e) => /Trùng tên tham số/.test(e)));
  assert.ok(bad({ params: [{ name: 'max' }] }).some((e) => /từ khoá/.test(e)));
  assert.ok(bad({ params: [{ name: 'A', formula: 'B + 1' }, { name: 'B', formula: 'A + 1' }] }).some((e) => /vòng/.test(e)));
  assert.ok(bad({ params: [{ name: 'A', formula: '1 +' }] }).some((e) => /Công thức A/.test(e)));
  assert.ok(bad({ params: [{ name: 'A' }], geom: [{ shape: 'box', x0: 'Zed' }] }).some((e) => /Zed/.test(e)));
  assert.ok(F.validate({ name: 'x', category: 'Furniture', params: [], types: [], geom: [] }).some((e) => /ít nhất một type/.test(e)));
  assert.ok(F.validate(Object.assign(F.makeFamily({ name: 'x' }), { types: [{ name: 'a', v: {} }, { name: 'a', v: {} }] })).some((e) => /Trùng tên type/.test(e)));
  assert.ok(bad({ category: 'Walls' }).length === 0, 'category lạ rơi về Generic Models');
});

test('family: dựng hình — box, cylinder, prism, visibility theo yes/no, bbox, bỏ khối lỗi', () => {
  const f = F.makeFamily({ name: 'G', category: 'Generic Models', params: [{ name: 'W', kind: 'length', value: 400 }, { name: 'Show', kind: 'yesno', value: true, inst: true }],
    geom: [{ id: 'a', shape: 'box', x0: '-W / 2', x1: 'W / 2', y0: '-100', y1: '100', z0: '0', z1: '500' }, { id: 'b', shape: 'cyl', cx: '0', cy: '0', r: '50', z0: '500', z1: '600', seg: 12, vis: 'Show' },
      { id: 'c', shape: 'prism', pts: [['0', '0'], ['0', '100'], ['100', '100']], z0: '0', z1: '10' }, { id: 'd', shape: 'box', x0: 'Oops', x1: '1', y0: '0', y1: '1', z0: '0', z1: '1' }] });
  let b = F.build(f, f.types[0].name, {}); assert.equal(b.solids.length, 3); assert.equal(b.errors.length, 1); assert.ok(/Oops/.test(b.errors[0]));
  near(b.bbox.w, 400); near(b.bbox.d, 200); near(b.bbox.h, 600); near(b.bbox.x0, -200); const cyl = b.solids.find((s) => s.id === 'b'); assert.equal(cyl.poly.length, 12);
  const pr = b.solids.find((s) => s.id === 'c'); let a = 0; for (let i = 0; i < 3; i++) { const p = pr.poly[i], q = pr.poly[(i + 1) % 3]; a += p[0] * q[1] - q[0] * p[1]; } assert.ok(a > 0, 'prism luôn ngược chiều kim đồng hồ');
  b = F.build(f, f.types[0].name, { Show: false }); assert.equal(b.solids.length, 2); assert.equal(b.solids.some((s) => s.id === 'b'), false);
  const rev = F.makeFamily({ name: 'R', geom: [{ shape: 'box', x0: '10', x1: '-10', y0: '5', y1: '-5', z0: '300', z1: '0' }] }); const rb = F.build(rev, rev.types[0].name, {}); near(rb.bbox.w, 20); near(rb.bbox.h, 300);
});

test('family: màu — hex, tên vật liệu, tham số material', () => {
  const f = F.makeFamily({ name: 'M', params: [{ name: 'Mat', kind: 'material', value: 'Wood', inst: true }], geom: [{ id: 'a', shape: 'box', x0: '0', x1: '1', y0: '0', y1: '1', z0: '0', z1: '1', color: '#112233' }, { id: 'b', shape: 'box', x0: '0', x1: '1', y0: '0', y1: '1', z0: '1', z1: '2', color: 'Mat' }] });
  const b = F.build(f, f.types[0].name, { Mat: 'Marble' }); assert.equal(b.solids[0].color, '#112233'); assert.equal(b.solids[1].mat, 'Marble'); assert.equal(b.solids[1].color, null);
});

test('file .kbf: lưu / đọc vòng tròn, từ chối file lạ / phiên bản mới / family lỗi', () => {
  const f = F.SAMPLES()[0], t = F.serialize(f), g = F.parseFile(t); assert.equal(g.name, f.name); assert.deepEqual(g.params, f.params); assert.deepEqual(g.types, f.types); assert.equal(g.geom.length, f.geom.length);
  const a = F.build(f, '1200 x 600', {}), c = F.build(g, '1200 x 600', {}); assert.deepEqual(a.bbox, c.bbox);
  assert.throws(() => F.parseFile('{"a":1}'), /không phải file family/); assert.throws(() => F.parseFile('xx'), /JSON lỗi/); assert.throws(() => F.parseFile('{"kbf":99,"family":{}}'), /mới hơn/);
  assert.throws(() => F.parseFile(JSON.stringify({ kbf: 1, family: { name: 'x', category: 'Furniture', params: [{ name: '9', kind: 'length' }], types: [{ name: 't', v: {} }], geom: [] } })), /Tên tham số/);
  assert.throws(() => F.serialize(Object.assign({}, f, { params: [{ name: '9', kind: 'length', value: 0 }] })));
});

test('family mẫu: tất cả hợp lệ, mọi type dựng không lỗi, kích thước đổi theo type', () => {
  for (const f of F.SAMPLES()) { assert.deepEqual(F.validate(f), [], f.name); for (const t of f.types) { const b = F.build(f, t.name, {}); assert.deepEqual(b.errors, [], f.name + '/' + t.name); assert.ok(b.solids.length > 0); } }
  const desk = F.SAMPLES()[0]; near(F.build(desk, '1200 x 600', {}).bbox.w, 1200); near(F.build(desk, '1600 x 750', {}).bbox.w, 1600); near(F.build(desk, '1600 x 750', {}).bbox.h, 760);
  assert.equal(F.build(desk, '1400 x 650', { Has_Drawer: false }).solids.length, F.build(desk, '1400 x 650', { Has_Drawer: true }).solids.length - 1);
  const col = F.SAMPLES().find((f) => f.category === 'Columns'); assert.equal(F.build(col, '400', { Is_Round: true }).solids[0].poly.length, 28); assert.equal(F.build(col, '400', { Is_Round: false }).solids[0].poly.length, 4);
  assert.ok(F.SAMPLES().some((f) => f.category === 'Doors') && F.SAMPLES().some((f) => f.category === 'Windows'));
});

const M = require('../../src/bim/model.js');
test('project: nạp family, đặt instance, đổi type / tham số instance, lưu-đọc trong .kbm, cập nhật family, xoá khi không dùng', () => {
  const d = new M.BimDoc(), f = F.SAMPLES()[0]; assert.ok(d.loadFamily(f).ok); assert.equal(d.loadFamily(f).err, 'exists'); assert.ok(d.loadFamily(f, { replace: true }).replaced); assert.equal(d.family(f.name).rev, 2);
  const c = d.addFamComp(f.name, '1600 x 750', [2000, 1000], { rot: 30 }); assert.equal(c.kind, 'fam'); near(c.w, 1600); near(c.h, 760); assert.equal(d.compParts(c).length, 6);
  assert.equal(d.setFamInst(c.id, 'Has_Drawer', false), true); assert.equal(d.compParts(c).length, 5); assert.equal(d.setFamInst(c.id, 'Width', 5), false, 'type param không sửa ở instance'); assert.equal(d.setFamInst(c.id, 'Half', 5), false, 'param công thức không sửa');
  assert.equal(d.setFamType(c.id, '1200 x 600'), true); near(c.w, 1200); assert.equal(d.setFamType(c.id, 'không có'), false);
  const ol = d.compOutline(c); near(Math.hypot(ol[1][0] - ol[0][0], ol[1][1] - ol[0][1]), 1200, 1e-6); const z = d.compZ(c); near(z.z1 - z.z0, 750);
  const e = M.BimDoc.fromJSON(JSON.parse(JSON.stringify(d.toJSON()))); assert.equal(e.comps[0].fam, f.name); assert.equal(e.compParts(e.comps[0]).length, 5); assert.equal(e.familyNames().length, 1);
  assert.equal(d.removeFamily(f.name), false, 'đang dùng thì không xoá');
  const g = JSON.parse(JSON.stringify(d.family(f.name))); g.name = 'Ban_moi'; g.types = [{ name: 'Mới', v: { Width: 2000 } }]; assert.ok(d.updateFamily(f.name, g).ok); assert.equal(c.fam, 'Ban_moi'); assert.equal(c.ftype, 'Mới'); near(d.compOutline(c).length, 4); assert.ok(d.family(f.name) === null);
  const cp = d.addComp('fam', [0, 0], Object.assign({}, JSON.parse(JSON.stringify(c)))); assert.ok(cp && cp.id !== c.id && cp.fam === 'Ban_moi');
  d.removeComp(c.id); d.removeComp(cp.id); assert.equal(d.removeFamily('Ban_moi'), true); assert.equal(d.addFamComp('Ban_moi', 'x', [0, 0]), null);
  assert.ok(d.compParts({ kind: 'fam', fam: 'Mất', ftype: 'x', p: [0, 0], base: 1 }).length === 0, 'thiếu family không làm hỏng');
  assert.equal(d.loadFamily({ name: 'x' }).err, 'invalid');
});

test('cửa/cửa sổ family gắn tường: lỗ mở theo Width/Height/Sill, đổi type, hình 3D, lưu-đọc', () => {
  const d = new M.BimDoc(); d.addWall([0, 0], [6000, 0]); const door = F.SAMPLES().find((f) => f.category === 'Doors'), win = F.SAMPLES().find((f) => f.category === 'Windows');
  d.loadFamily(door); d.loadFamily(win); const wid = d.walls[0].id;
  const o = d.addFamOpening(door.name, '1000 x 2200', wid, 1500); assert.ok(o); assert.equal(o.kind, 'door'); near(o.w, 1000); near(o.h, 2200); near(o.sill, 0);
  const parts = d.openingFamParts(o); assert.equal(parts.length, 4); const xs = parts.flatMap((q) => q.poly.map((p) => p[0])); near(Math.min(...xs), 1000, 1); near(Math.max(...xs), 2000, 1); near(Math.max(...parts.map((q) => q.z1)) - Math.min(...parts.map((q) => q.z0)), 2200, 1);
  const w2 = d.addFamOpening(win.name, '1800 x 1500', wid, 4200); assert.ok(w2); near(w2.sill, 900); assert.equal(w2.kind, 'window'); assert.ok(d.openingFamParts(w2).some((q) => q.glass));
  assert.equal(d.addFamOpening(win.name, '1800 x 1500', wid, 4300), null, 'chồng cửa kia → từ chối');
  assert.equal(d.setOpenFamType(o.id, '800 x 2100'), true); near(o.w, 800); near(o.h, 2100);
  assert.equal(d.setOpenFamType(o.id, 'không có'), false); assert.equal(d.setOpenFamInst(o.id, 'Wall_Thick', 5), false); assert.equal(d.setOpenFamInst(o.id, 'Width', 5), false);
  assert.equal(d.addFamOpening('Ban_lam_viec', 'x', wid, 100), null, 'family không có host tường');
  assert.equal(d.familyUses(door.name), 1); assert.equal(d.removeFamily(door.name), false);
  const e = M.BimDoc.fromJSON(JSON.parse(JSON.stringify(d.toJSON()))); assert.equal(e.openings.length, 2); assert.equal(e.openingFamParts(e.openings[0]).length, 4);
  const g = JSON.parse(JSON.stringify(d.family(door.name))); g.types.find((t) => t.name === '800 x 2100').v.Width = 850; assert.ok(d.updateFamily(door.name, g).ok); near(o.w, 850, 1e-6);
});
