/* BIM tool 3D - hệ thống FAMILY (file .kbf, giống RFA của Revit): tham số (type / instance) + công thức + các type + hình khối tham số.
   Thuần dữ liệu, không phụ thuộc giao diện nên chạy được trong node để test. Đơn vị mm; hệ toạ độ cục bộ: x ngang (tâm 0), y sâu (tâm 0), z lên từ mặt sàn. */
(function (root) {
  'use strict';
  const FILE_VERSION = 1, EXT = '.kbf';
  /* nhóm (Category) của family tải được — giống Revit; tường/sàn/mái/trần/cầu thang/lan can là System Family nên KHÔNG có ở đây */
  const CATEGORIES = {
    'Doors': { host: 'wall', label: 'Cửa đi' }, 'Windows': { host: 'wall', label: 'Cửa sổ' },
    'Furniture': { host: 'none', label: 'Nội thất' }, 'Casework': { host: 'none', label: 'Tủ / kệ' }, 'Plumbing Fixtures': { host: 'none', label: 'Thiết bị vệ sinh' },
    'Electrical Fixtures': { host: 'none', label: 'Thiết bị điện' }, 'Lighting Fixtures': { host: 'none', label: 'Thiết bị chiếu sáng' }, 'Mechanical Equipment': { host: 'none', label: 'Thiết bị cơ khí' },
    'Specialty Equipment': { host: 'none', label: 'Thiết bị đặc biệt' }, 'Columns': { host: 'none', label: 'Cột' }, 'Planting': { host: 'none', label: 'Cây xanh' }, 'Mass': { host: 'none', label: 'Khối Mass' }, 'Entourage': { host: 'none', label: 'Môi trường' }, 'Generic Models': { host: 'none', label: 'Mô hình chung' },
  };
  const PKIND = ['length', 'number', 'integer', 'angle', 'yesno', 'text', 'material'];
  const ID_RE = /^[A-Za-z_][A-Za-z0-9_]*$/;

  /* ================= Bộ tính công thức (không dùng eval) ================= */
  function tokenize(src) {
    const t = []; let i = 0, s = String(src);
    while (i < s.length) {
      const ch = s[i]; if (/\s/.test(ch)) { i++; continue; }
      if (/[0-9.]/.test(ch)) { let j = i; while (j < s.length && /[0-9.]/.test(s[j])) j++; if ((s[j] === 'e' || s[j] === 'E') && /[-+0-9]/.test(s[j + 1] || '')) { j += 2; while (j < s.length && /[0-9]/.test(s[j])) j++; } const v = parseFloat(s.slice(i, j)); if (!Number.isFinite(v)) throw new Error('Số không hợp lệ: ' + s.slice(i, j)); t.push({ k: 'n', v }); i = j; continue; }
      if (/[A-Za-z_]/.test(ch)) { let j = i; while (j < s.length && /[A-Za-z0-9_]/.test(s[j])) j++; t.push({ k: 'id', v: s.slice(i, j) }); i = j; continue; }
      if (ch === '"' || ch === "'") { let j = i + 1; while (j < s.length && s[j] !== ch) j++; if (j >= s.length) throw new Error('Thiếu dấu đóng chuỗi'); t.push({ k: 's', v: s.slice(i + 1, j) }); i = j + 1; continue; }
      const two = s.substr(i, 2); if (['<=', '>=', '==', '!=', '<>', '&&', '||'].includes(two)) { t.push({ k: 'op', v: two }); i += 2; continue; }
      if ('+-*/^%(),<>=!'.includes(ch)) { t.push({ k: 'op', v: ch }); i++; continue; }
      throw new Error('Ký tự không hợp lệ: ' + ch);
    }
    return t;
  }
  const FN = {
    min: (...a) => Math.min(...a), max: (...a) => Math.max(...a), abs: Math.abs, sqrt: Math.sqrt, round: (x, n) => { const f = Math.pow(10, n || 0); return Math.round(x * f) / f; },
    roundup: (x, n) => { const f = Math.pow(10, n || 0); return Math.ceil(x * f - 1e-9) / f; }, rounddown: (x, n) => { const f = Math.pow(10, n || 0); return Math.floor(x * f + 1e-9) / f; },
    floor: Math.floor, ceil: Math.ceil, sin: (x) => Math.sin(x * Math.PI / 180), cos: (x) => Math.cos(x * Math.PI / 180), tan: (x) => Math.tan(x * Math.PI / 180), mod: (a, b) => a % b,
    pow: Math.pow, int: Math.trunc, sign: Math.sign, str: (x) => String(x), len: (x) => String(x).length,
  };
  const CONST = { pi: Math.PI, true: true, false: false, yes: true, no: false };
  /* parse → cây; evaluate(cây, phạm vi) */
  function parse(src) {
    const tk = tokenize(src); let p = 0; const pk = () => tk[p], isOp = (v) => tk[p] && tk[p].k === 'op' && tk[p].v === v, isId = (v) => tk[p] && tk[p].k === 'id' && tk[p].v.toLowerCase() === v;
    const bin = (sub, ops) => () => { let l = sub(); while (tk[p] && tk[p].k === 'op' && ops.includes(tk[p].v)) { const op = tk[p++].v; l = { t: 'b', op, l, r: sub() }; } return l; };
    function orE() { let l = andE(); while (isId('or') || isOp('||')) { p++; l = { t: 'b', op: 'or', l, r: andE() }; } return l; }
    function andE() { let l = notE(); while (isId('and') || isOp('&&')) { p++; l = { t: 'b', op: 'and', l, r: notE() }; } return l; }
    function notE() { if (isId('not') || isOp('!')) { p++; return { t: 'u', op: 'not', e: notE() }; } return cmpE(); }
    const cmpE = () => { let l = addE(); while (tk[p] && tk[p].k === 'op' && ['<', '>', '<=', '>=', '=', '==', '!=', '<>'].includes(tk[p].v)) { const op = tk[p++].v; l = { t: 'b', op, l, r: addE() }; } return l; };
    const addE = bin(() => mulE(), ['+', '-']), mulE = bin(() => unE(), ['*', '/', '%']);
    function unE() { if (isOp('-')) { p++; return { t: 'u', op: '-', e: unE() }; } if (isOp('+')) { p++; return unE(); } return powE(); }
    function powE() { const b = prim(); if (isOp('^')) { p++; return { t: 'b', op: '^', l: b, r: unE() }; } return b; }
    function prim() {
      const x = pk(); if (!x) throw new Error('Công thức chưa hoàn chỉnh');
      if (x.k === 'n') { p++; return { t: 'n', v: x.v }; } if (x.k === 's') { p++; return { t: 's', v: x.v }; }
      if (x.k === 'id') { p++; if (isOp('(')) { p++; const args = []; if (!isOp(')')) { do { args.push(orE()); if (isOp(',')) { p++; continue; } break; } while (true); } if (!isOp(')')) throw new Error('Thiếu dấu )'); p++; return { t: 'f', name: x.v, args }; } return { t: 'v', name: x.v }; }
      if (isOp('(')) { p++; const e = orE(); if (!isOp(')')) throw new Error('Thiếu dấu )'); p++; return e; }
      throw new Error('Không hiểu: ' + x.v);
    }
    const e = orE(); if (p < tk.length) throw new Error('Thừa: ' + tk[p].v); return e;
  }
  const ast = new Map();
  function evaluate(src, scope) {
    if (typeof src === 'number' || typeof src === 'boolean') return src; const key = String(src); if (!key.trim()) throw new Error('Công thức trống');
    let t = ast.get(key); if (!t) { t = parse(key); if (ast.size > 2000) ast.clear(); ast.set(key, t); }
    const run = (n) => {
      switch (n.t) {
        case 'n': case 's': return n.v;
        case 'v': { if (Object.prototype.hasOwnProperty.call(scope, n.name)) return scope[n.name]; const lc = n.name.toLowerCase(); if (Object.prototype.hasOwnProperty.call(CONST, lc)) return CONST[lc]; const e = new Error('Chưa có tham số: ' + n.name); e.unknown = n.name; throw e; }
        case 'u': { const v = run(n.e); return n.op === '-' ? -num(v) : !truthy(v); }
        case 'f': {
          const lc = n.name.toLowerCase(); if (lc === 'if') { if (n.args.length !== 3) throw new Error('if(điều kiện, đúng, sai)'); return truthy(run(n.args[0])) ? run(n.args[1]) : run(n.args[2]); }
          const f = FN[lc]; if (!f) throw new Error('Hàm không có: ' + n.name); return f(...n.args.map((a) => run(a)).map((v) => (typeof v === 'boolean' ? +v : v)));
        }
        case 'b': {
          if (n.op === 'and') return truthy(run(n.l)) && truthy(run(n.r)); if (n.op === 'or') return truthy(run(n.l)) || truthy(run(n.r));
          const a = run(n.l), b = run(n.r);
          switch (n.op) {
            case '+': return typeof a === 'string' || typeof b === 'string' ? String(a) + String(b) : num(a) + num(b); case '-': return num(a) - num(b); case '*': return num(a) * num(b);
            case '/': { const d = num(b); if (d === 0) throw new Error('Chia cho 0'); return num(a) / d; } case '%': return num(a) % num(b); case '^': return Math.pow(num(a), num(b));
            case '<': return num(a) < num(b); case '>': return num(a) > num(b); case '<=': return num(a) <= num(b); case '>=': return num(a) >= num(b);
            case '=': case '==': return a === b || (typeof a !== 'string' && typeof b !== 'string' && num(a) === num(b)); case '!=': case '<>': return !(a === b || (typeof a !== 'string' && typeof b !== 'string' && num(a) === num(b)));
          } return NaN;
        }
      } return NaN;
    };
    const v = run(t); if (typeof v === 'number' && !Number.isFinite(v)) throw new Error('Kết quả không hợp lệ'); return v;
  }
  const num = (v) => { if (typeof v === 'boolean') return +v; if (typeof v === 'string') { const n = parseFloat(v); if (!Number.isFinite(n)) throw new Error('Cần số, nhận chuỗi: ' + v); return n; } return v; };
  const truthy = (v) => (typeof v === 'string' ? !['', '0', 'false', 'no'].includes(v.toLowerCase()) : !!v);
  /* các tên tham số mà công thức dùng (để kiểm tra / sắp thứ tự) */
  function idsIn(src) { const out = new Set(); (function walk(n) { if (!n) return; if (n.t === 'v') out.add(n.name); for (const k of ['l', 'r', 'e']) if (n[k]) walk(n[k]); if (n.args) n.args.forEach(walk); })(parse(String(src))); return [...out].filter((x) => !Object.prototype.hasOwnProperty.call(CONST, x.toLowerCase())); }

  /* ================= Cấu trúc family ================= */
  const coerce = (kind, v) => {
    if (kind === 'yesno') return truthy(v); if (kind === 'text' || kind === 'material') return v === undefined || v === null ? '' : String(v);
    const n = typeof v === 'string' ? parseFloat(v) : +v; if (!Number.isFinite(n)) throw new Error('Cần số: ' + v); return kind === 'integer' ? Math.round(n) : n;
  };
  const defVal = (kind) => (kind === 'yesno' ? true : kind === 'text' || kind === 'material' ? '' : 0);
  function makeFamily(o) {
    o = o || {}; const f = { kbf: FILE_VERSION, name: o.name || 'Family 1', category: CATEGORIES[o.category] ? o.category : 'Generic Models', note: o.note || '', rev: 1, params: [], types: [], geom: [] };
    for (const p of o.params || []) f.params.push(normParam(p)); for (const t of o.types || []) f.types.push({ name: String(t.name), v: Object.assign({}, t.v) }); for (const g of o.geom || []) f.geom.push(normGeom(g));
    if (!f.types.length) f.types.push({ name: f.name, v: {} }); let n = 0; for (const g of f.geom) if (!g.id) g.id = 'g' + (++n); return f;
  }
  function normParam(p) { const kind = PKIND.includes(p.kind) ? p.kind : 'length'; return { name: String(p.name), kind, inst: !!p.inst, value: p.value === undefined ? defVal(kind) : coerce(kind, p.value), formula: p.formula ? String(p.formula) : '' }; }
  const GF = { box: ['x0', 'x1', 'y0', 'y1', 'z0', 'z1'], cyl: ['cx', 'cy', 'r', 'z0', 'z1'], prism: ['z0', 'z1'] };
  function normGeom(g) {
    const shape = GF[g.shape] ? g.shape : 'box', o = { id: g.id || '', name: g.name || '', shape, color: g.color === undefined ? '#b8b0a4' : String(g.color), vis: g.vis ? String(g.vis) : '' };
    for (const k of GF[shape]) o[k] = g[k] === undefined || g[k] === '' ? '0' : String(g[k]);
    if (shape === 'cyl') o.seg = Math.max(6, Math.min(48, Math.round(+g.seg) || 20)); if (shape === 'prism') o.pts = (g.pts || []).map((q) => [String(q[0]), String(q[1])]);
    return o;
  }
  /* kiểm tra cả family: trả về danh sách lỗi (chuỗi) — rỗng nghĩa là hợp lệ */
  function validate(f) {
    const err = [], names = new Set();
    if (!f || typeof f !== 'object') return ['Không phải family']; if (!String(f.name || '').trim()) err.push('Family chưa có tên'); if (!CATEGORIES[f.category]) err.push('Category không hợp lệ: ' + f.category);
    for (const p of f.params || []) { if (!ID_RE.test(p.name)) err.push('Tên tham số không hợp lệ (chỉ chữ, số, gạch dưới; không bắt đầu bằng số): ' + p.name); else if (names.has(p.name)) err.push('Trùng tên tham số: ' + p.name); names.add(p.name); if (!PKIND.includes(p.kind)) err.push('Kiểu tham số không hợp lệ: ' + p.name); if (CONST[String(p.name).toLowerCase()] !== undefined || FN[String(p.name).toLowerCase()] || ['if', 'and', 'or', 'not'].includes(String(p.name).toLowerCase())) err.push('Tên tham số trùng từ khoá: ' + p.name); }
    const tn = new Set(); for (const t of f.types || []) { if (!String(t.name || '').trim()) err.push('Có type chưa đặt tên'); else if (tn.has(t.name)) err.push('Trùng tên type: ' + t.name); tn.add(t.name); }
    if (!(f.types || []).length) err.push('Family cần ít nhất một type');
    const chk = (src, where) => { if (src === undefined || src === '') return; try { for (const id of idsIn(src)) if (!names.has(id)) err.push(where + ': chưa có tham số "' + id + '"'); } catch (e) { err.push(where + ': ' + e.message); } };
    for (const p of f.params || []) if (p.formula) chk(p.formula, 'Công thức ' + p.name);
    for (const g of f.geom || []) { const w = 'Khối ' + (g.name || g.id); for (const k of GF[g.shape] || []) chk(g[k], w + '.' + k); chk(g.vis, w + '.vis'); if (g.shape === 'prism') { if ((g.pts || []).length < 3) err.push(w + ': cần ≥ 3 điểm'); for (const q of g.pts || []) { chk(q[0], w); chk(q[1], w); } } if (typeof g.color === 'string' && ID_RE.test(g.color) && !names.has(g.color) && !/^#/.test(g.color)) { /* tên màu thô: cho phép */ } }
    // vòng lặp công thức
    const dep = {}; for (const p of f.params || []) { try { dep[p.name] = p.formula ? idsIn(p.formula) : []; } catch (e) { dep[p.name] = []; } }
    const st = {}; const visit = (n, path) => { if (st[n] === 2) return; if (st[n] === 1) { err.push('Công thức tham chiếu vòng: ' + path.concat(n).join(' → ')); return; } st[n] = 1; for (const d of dep[n] || []) if (dep[d]) visit(d, path.concat(n)); st[n] = 2; }; for (const n of Object.keys(dep)) visit(n, []);
    return err;
  }

  /* ================= Giải tham số + dựng hình ================= */
  /* giá trị mọi tham số cho một type + ghi đè instance. Trả {vals, errors} */
  function resolveParams(f, typeName, inst) {
    const t = (f.types || []).find((x) => x.name === typeName) || (f.types || [])[0] || { v: {} }, errors = [], vals = {}, byName = {};
    for (const p of f.params || []) { byName[p.name] = p; let v = p.value; if (!p.inst && t.v && t.v[p.name] !== undefined) v = t.v[p.name]; else if (p.inst && inst && inst[p.name] !== undefined) v = inst[p.name]; try { vals[p.name] = coerce(p.kind, v); } catch (e) { vals[p.name] = defVal(p.kind); errors.push(p.name + ': ' + e.message); } }
    const withF = (f.params || []).filter((p) => p.formula), pending = new Set(withF.map((p) => p.name));
    for (let pass = 0; pass <= withF.length && pending.size; pass++) {
      let progressed = false;
      for (const p of withF) {
        if (!pending.has(p.name)) continue; try { const deps = idsIn(p.formula).filter((d) => pending.has(d) && d !== p.name); if (deps.length) continue; vals[p.name] = coerce(p.kind, evaluate(p.formula, vals)); pending.delete(p.name); progressed = true; } catch (e) { errors.push('Công thức ' + p.name + ': ' + e.message); pending.delete(p.name); progressed = true; }
      }
      if (!progressed) { for (const n of pending) errors.push('Công thức ' + n + ': tham chiếu vòng'); break; }
    }
    return { vals, errors };
  }
  const circle = (cx, cy, r, seg) => { const o = []; for (let i = 0; i < seg; i++) { const a = i / seg * Math.PI * 2; o.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); } return o; };
  /* các khối đã tính: {id, name, poly (cục bộ, ngược chiều kim đồng hồ), z0, z1, color, mat} */
  function build(f, typeName, inst) {
    const { vals, errors } = resolveParams(f, typeName, inst), solids = [], ev = (s) => num(evaluate(s, vals));
    for (const g of f.geom || []) {
      try {
        if (g.vis && !truthy(evaluate(g.vis, vals))) continue; let poly, z0, z1;
        if (g.shape === 'box') { let x0 = ev(g.x0), x1 = ev(g.x1), y0 = ev(g.y0), y1 = ev(g.y1); if (x0 > x1) [x0, x1] = [x1, x0]; if (y0 > y1) [y0, y1] = [y1, y0]; poly = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]; z0 = ev(g.z0); z1 = ev(g.z1); }
        else if (g.shape === 'cyl') { const r = Math.abs(ev(g.r)); poly = circle(ev(g.cx), ev(g.cy), r, g.seg || 20); z0 = ev(g.z0); z1 = ev(g.z1); }
        else { poly = (g.pts || []).map((q) => [ev(q[0]), ev(q[1])]); if (poly.length < 3) continue; let a = 0; for (let i = 0; i < poly.length; i++) { const p = poly[i], q = poly[(i + 1) % poly.length]; a += p[0] * q[1] - q[0] * p[1]; } if (a < 0) poly.reverse(); z0 = ev(g.z0); z1 = ev(g.z1); }
        if (z0 > z1) [z0, z1] = [z1, z0]; if (z1 - z0 < 0.01) continue;
        let color = g.color || '#b8b0a4', mat = null; if (!/^#/.test(color)) { if (Object.prototype.hasOwnProperty.call(vals, color)) { mat = String(vals[color]); color = null; } else { mat = color; color = null; } }
        solids.push({ id: g.id, name: g.name, poly, z0, z1, color, mat });
      } catch (e) { errors.push((g.name || g.id) + ': ' + e.message); }
    }
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    for (const s of solids) { for (const [x, y] of s.poly) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } z0 = Math.min(z0, s.z0); z1 = Math.max(z1, s.z1); }
    const bbox = solids.length ? { x0, y0, x1, y1, z0, z1, w: x1 - x0, d: y1 - y0, h: z1 - z0 } : { x0: -250, y0: -250, x1: 250, y1: 250, z0: 0, z1: 500, w: 500, d: 500, h: 500 };
    return { vals, solids, bbox, errors };
  }

  /* ================= File .kbf ================= */
  function serialize(f) { const e = validate(f); if (e.length) throw new Error(e[0]); return JSON.stringify({ kbf: FILE_VERSION, family: f }, null, 1); }
  function parseFile(text) {
    let o; try { o = typeof text === 'string' ? JSON.parse(text) : text; } catch (e) { throw new Error('File .kbf không đọc được (JSON lỗi)'); }
    if (!o || o.kbf === undefined || !o.family) throw new Error('Đây không phải file family .kbf'); if (o.kbf > FILE_VERSION) throw new Error('File .kbf thuộc phiên bản mới hơn (' + o.kbf + ')');
    const f = makeFamily(Object.assign({}, o.family, { geom: (o.family.geom || []).map((g) => Object.assign({}, g)) })); f.rev = o.family.rev || 1; f.note = o.family.note || ''; const e = validate(f); if (e.length) throw new Error(e[0]); return f;
  }

  /* ================= Family mẫu (thư viện có sẵn) ================= */
  const L = (name, value, inst) => ({ name, kind: 'length', value, inst: !!inst });
  const SAMPLES = () => [
    makeFamily({ name: 'Ban_lam_viec', category: 'Furniture', note: 'Bàn làm việc có tuỳ chọn hộc kéo.',
      params: [L('Width', 1400), L('Depth', 650), L('Height', 750), L('Top_Thick', 35), L('Leg_Size', 50), { name: 'Has_Drawer', kind: 'yesno', value: true, inst: true }, { name: 'Top_Material', kind: 'material', value: 'Wood', inst: true }, L('Drawer_Width', 400), { name: 'Half', kind: 'length', value: 0, formula: 'Width / 2' }, { name: 'HalfD', kind: 'length', value: 0, formula: 'Depth / 2' }],
      types: [{ name: '1200 x 600', v: { Width: 1200, Depth: 600 } }, { name: '1400 x 650', v: { Width: 1400, Depth: 650 } }, { name: '1600 x 750', v: { Width: 1600, Depth: 750, Height: 760 } }],
      geom: [
        { id: 'top', name: 'Mặt bàn', shape: 'box', x0: '-Half', x1: 'Half', y0: '-HalfD', y1: 'HalfD', z0: 'Height - Top_Thick', z1: 'Height', color: 'Top_Material' },
        { id: 'l1', name: 'Chân 1', shape: 'box', x0: '-Half + 30', x1: '-Half + 30 + Leg_Size', y0: '-HalfD + 30', y1: '-HalfD + 30 + Leg_Size', z0: '0', z1: 'Height - Top_Thick', color: '#5b5b5f' },
        { id: 'l2', name: 'Chân 2', shape: 'box', x0: 'Half - 30 - Leg_Size', x1: 'Half - 30', y0: '-HalfD + 30', y1: '-HalfD + 30 + Leg_Size', z0: '0', z1: 'Height - Top_Thick', color: '#5b5b5f' },
        { id: 'l3', name: 'Chân 3', shape: 'box', x0: '-Half + 30', x1: '-Half + 30 + Leg_Size', y0: 'HalfD - 30 - Leg_Size', y1: 'HalfD - 30', z0: '0', z1: 'Height - Top_Thick', color: '#5b5b5f' },
        { id: 'l4', name: 'Chân 4', shape: 'box', x0: 'Half - 30 - Leg_Size', x1: 'Half - 30', y0: 'HalfD - 30 - Leg_Size', y1: 'HalfD - 30', z0: '0', z1: 'Height - Top_Thick', color: '#5b5b5f' },
        { id: 'dr', name: 'Hộc kéo', shape: 'box', x0: 'Half - 40 - Drawer_Width', x1: 'Half - 40', y0: '-HalfD + 20', y1: 'HalfD - 20', z0: 'Height - Top_Thick - 160', z1: 'Height - Top_Thick', color: '#8d7f6c', vis: 'Has_Drawer' }] }),
    makeFamily({ name: 'Ghe_an', category: 'Furniture', note: 'Ghế ăn 4 chân.',
      params: [L('Width', 450), L('Depth', 450), L('Seat_Height', 450), L('Back_Height', 900), L('Leg', 40), { name: 'Half', kind: 'length', value: 0, formula: 'Width / 2' }, { name: 'HalfD', kind: 'length', value: 0, formula: 'Depth / 2' }],
      types: [{ name: 'Tiêu chuẩn', v: {} }, { name: 'Cao (quầy bar)', v: { Seat_Height: 650, Back_Height: 1050 } }],
      geom: [
        { id: 'seat', name: 'Mặt ngồi', shape: 'box', x0: '-Half', x1: 'Half', y0: '-HalfD', y1: 'HalfD', z0: 'Seat_Height - 40', z1: 'Seat_Height', color: '#9b7b57' },
        { id: 'back', name: 'Tựa lưng', shape: 'box', x0: '-Half', x1: 'Half', y0: 'HalfD - 40', y1: 'HalfD', z0: 'Seat_Height', z1: 'Back_Height', color: '#9b7b57' },
        { id: 'l1', name: 'Chân 1', shape: 'box', x0: '-Half', x1: '-Half + Leg', y0: '-HalfD', y1: '-HalfD + Leg', z0: '0', z1: 'Seat_Height - 40', color: '#7a5f43' },
        { id: 'l2', name: 'Chân 2', shape: 'box', x0: 'Half - Leg', x1: 'Half', y0: '-HalfD', y1: '-HalfD + Leg', z0: '0', z1: 'Seat_Height - 40', color: '#7a5f43' },
        { id: 'l3', name: 'Chân 3', shape: 'box', x0: '-Half', x1: '-Half + Leg', y0: 'HalfD - Leg', y1: 'HalfD', z0: '0', z1: 'Seat_Height - 40', color: '#7a5f43' },
        { id: 'l4', name: 'Chân 4', shape: 'box', x0: 'Half - Leg', x1: 'Half', y0: 'HalfD - Leg', y1: 'HalfD', z0: '0', z1: 'Seat_Height - 40', color: '#7a5f43' }] }),
    makeFamily({ name: 'Cot_vuong_tron', category: 'Columns', note: 'Cột vuông hoặc tròn, đổi bằng tham số Is_Round.',
      params: [L('Size', 400), L('Height', 3000), { name: 'Is_Round', kind: 'yesno', value: false, inst: true }, { name: 'Half', kind: 'length', value: 0, formula: 'Size / 2' }],
      types: [{ name: '300', v: { Size: 300 } }, { name: '400', v: { Size: 400 } }, { name: '600', v: { Size: 600 } }],
      geom: [{ id: 'sq', name: 'Cột vuông', shape: 'box', x0: '-Half', x1: 'Half', y0: '-Half', y1: 'Half', z0: '0', z1: 'Height', color: '#b9a98f', vis: 'not Is_Round' }, { id: 'ro', name: 'Cột tròn', shape: 'cyl', cx: '0', cy: '0', r: 'Half', z0: '0', z1: 'Height', seg: 28, color: '#b9a98f', vis: 'Is_Round' }] }),
    makeFamily({ name: 'Den_tron', category: 'Lighting Fixtures', note: 'Đèn ốp trần tròn, đặt ở cao độ trần bằng Mounting_Height.',
      params: [L('Diameter', 300), L('Thick', 60), L('Mounting_Height', 2700, true), { name: 'R', kind: 'length', value: 0, formula: 'Diameter / 2' }],
      types: [{ name: 'D200', v: { Diameter: 200 } }, { name: 'D300', v: { Diameter: 300 } }, { name: 'D500', v: { Diameter: 500, Thick: 80 } }],
      geom: [{ id: 'body', name: 'Thân đèn', shape: 'cyl', cx: '0', cy: '0', r: 'R', z0: 'Mounting_Height - Thick', z1: 'Mounting_Height', seg: 28, color: '#f5f1d0' }] }),
    makeFamily({ name: 'Cua_di_1_canh', category: 'Doors', note: 'Cửa đi một cánh: khung + cánh. Width / Height / Sill quyết định lỗ mở trên tường.',
      params: [L('Width', 900), L('Height', 2100), L('Sill', 0, true), L('Frame', 60), L('Leaf_Thick', 40), L('Wall_Thick', 200, true), { name: 'Half', kind: 'length', value: 0, formula: 'Width / 2' }, { name: 'HW', kind: 'length', value: 0, formula: 'Wall_Thick / 2' }],
      types: [{ name: '800 x 2100', v: { Width: 800 } }, { name: '900 x 2100', v: { Width: 900 } }, { name: '1000 x 2200', v: { Width: 1000, Height: 2200 } }],
      geom: [
        { id: 'fl', name: 'Khung trái', shape: 'box', x0: '-Half', x1: '-Half + Frame', y0: '-HW', y1: 'HW', z0: '0', z1: 'Height', color: '#7a5f43' },
        { id: 'fr', name: 'Khung phải', shape: 'box', x0: 'Half - Frame', x1: 'Half', y0: '-HW', y1: 'HW', z0: '0', z1: 'Height', color: '#7a5f43' },
        { id: 'ft', name: 'Khung trên', shape: 'box', x0: '-Half + Frame', x1: 'Half - Frame', y0: '-HW', y1: 'HW', z0: 'Height - Frame', z1: 'Height', color: '#7a5f43' },
        { id: 'lf', name: 'Cánh', shape: 'box', x0: '-Half + Frame', x1: 'Half - Frame', y0: '-Leaf_Thick / 2', y1: 'Leaf_Thick / 2', z0: '0', z1: 'Height - Frame', color: '#b08a5e' }] }),
    makeFamily({ name: 'Cua_so_2_canh', category: 'Windows', note: 'Cửa sổ hai cánh: khung + kính. Sill là độ cao ngưỡng cửa.',
      params: [L('Width', 1200), L('Height', 1200), L('Sill', 900, true), L('Frame', 50), L('Glass_Thick', 10), L('Wall_Thick', 200, true), { name: 'Half', kind: 'length', value: 0, formula: 'Width / 2' }, { name: 'HW', kind: 'length', value: 0, formula: 'Wall_Thick / 2' }],
      types: [{ name: '1200 x 1200', v: {} }, { name: '1500 x 1200', v: { Width: 1500 } }, { name: '1800 x 1500', v: { Width: 1800, Height: 1500 } }],
      geom: [
        { id: 'fl', name: 'Khung trái', shape: 'box', x0: '-Half', x1: '-Half + Frame', y0: '-HW', y1: 'HW', z0: '0', z1: 'Height', color: '#e8e8e8' },
        { id: 'fr', name: 'Khung phải', shape: 'box', x0: 'Half - Frame', x1: 'Half', y0: '-HW', y1: 'HW', z0: '0', z1: 'Height', color: '#e8e8e8' },
        { id: 'fb', name: 'Khung dưới', shape: 'box', x0: '-Half + Frame', x1: 'Half - Frame', y0: '-HW', y1: 'HW', z0: '0', z1: 'Frame', color: '#e8e8e8' },
        { id: 'ft', name: 'Khung trên', shape: 'box', x0: '-Half + Frame', x1: 'Half - Frame', y0: '-HW', y1: 'HW', z0: 'Height - Frame', z1: 'Height', color: '#e8e8e8' },
        { id: 'mu', name: 'Đố giữa', shape: 'box', x0: '-Frame / 2', x1: 'Frame / 2', y0: '-HW + 20', y1: 'HW - 20', z0: 'Frame', z1: 'Height - Frame', color: '#e8e8e8' },
        { id: 'gl', name: 'Kính', shape: 'box', x0: '-Half + Frame', x1: 'Half - Frame', y0: '-Glass_Thick / 2', y1: 'Glass_Thick / 2', z0: 'Frame', z1: 'Height - Frame', color: '#bfe3f2' }] }),
    makeFamily({ name: 'Cay_xanh', category: 'Planting', note: 'Cây xanh tổng mặt bằng: thân + tán, đổi chiều cao và đường kính tán theo loại.',
      params: [L('Height', 6000), L('Crown_D', 4000), L('Trunk_D', 300), { name: 'CR', kind: 'length', value: 0, formula: 'Crown_D / 2' }, { name: 'TR', kind: 'length', value: 0, formula: 'Trunk_D / 2' }],
      types: [{ name: 'Cây bóng mát 6m', v: {} }, { name: 'Cây nhỏ 3m', v: { Height: 3000, Crown_D: 2000, Trunk_D: 150 } }, { name: 'Cây lớn 10m', v: { Height: 10000, Crown_D: 7000, Trunk_D: 450 } }],
      geom: [{ id: 'tr', name: 'Thân', shape: 'cyl', cx: '0', cy: '0', r: 'TR', z0: '0', z1: 'Height * 0.45', seg: 16, color: '#7a5a3a' }, { id: 'cr', name: 'Tán', shape: 'cyl', cx: '0', cy: '0', r: 'CR', z0: 'Height * 0.35', z1: 'Height', seg: 24, color: '#5d9a4a' }] }),
    makeFamily({ name: 'O_do_xe', category: 'Entourage', note: 'Ô đỗ xe: vạch sơn trên mặt đất, đổi kích thước theo loại xe.',
      params: [L('Width', 2500), L('Length', 5000), L('Line', 100), { name: 'HW', kind: 'length', value: 0, formula: 'Width / 2' }, { name: 'HL', kind: 'length', value: 0, formula: 'Length / 2' }],
      types: [{ name: 'Ô tô 2.5x5', v: {} }, { name: 'Xe máy 1x2', v: { Width: 1000, Length: 2000, Line: 60 } }, { name: 'Người khuyết tật 3.5x5', v: { Width: 3500 } }],
      geom: [{ id: 'l1', name: 'Vạch trái', shape: 'box', x0: '-HW', x1: '-HW + Line', y0: '-HL', y1: 'HL', z0: '0', z1: '15', color: '#f3f3f0' }, { id: 'l2', name: 'Vạch phải', shape: 'box', x0: 'HW - Line', x1: 'HW', y0: '-HL', y1: 'HL', z0: '0', z1: '15', color: '#f3f3f0' }, { id: 'l3', name: 'Vạch cuối', shape: 'box', x0: '-HW', x1: 'HW', y0: 'HL - Line', y1: 'HL', z0: '0', z1: '15', color: '#f3f3f0' }] }),
    makeFamily({ name: 'Khoi_Mass', category: 'Mass', note: 'Khối Mass khái niệm (hộp): đổi rộng, sâu, cao theo loại; dùng làm khối nghiên cứu hình khối.',
      params: [L('Width', 20000), L('Depth', 20000), L('Height', 30000), { name: 'HW', kind: 'length', value: 0, formula: 'Width / 2' }, { name: 'HD', kind: 'length', value: 0, formula: 'Depth / 2' }],
      types: [{ name: 'Khối 20x20x30', v: {} }, { name: 'Tháp 15x15x60', v: { Width: 15000, Depth: 15000, Height: 60000 } }, { name: 'Khối thấp 40x20x12', v: { Width: 40000, Depth: 20000, Height: 12000 } }],
      geom: [{ id: 'm', name: 'Khối', shape: 'box', x0: '-HW', x1: 'HW', y0: '-HD', y1: 'HD', z0: '0', z1: 'Height', color: '#9ec8e6' }] }),
  ];

  const api = { FILE_VERSION, EXT, CATEGORIES, PKIND, ID_RE, evaluate, idsIn, makeFamily, normParam, normGeom, validate, resolveParams, build, serialize, parseFile, SAMPLES, coerce, defVal, truthy };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else (root.KMBim = root.KMBim || {}).family = api;
})(typeof self !== 'undefined' ? self : globalThis);
