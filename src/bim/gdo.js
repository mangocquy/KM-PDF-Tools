/* Graphic Display Options (kiểu Revit) — logic thuần, không đụng DOM / three.js.
   - DEFAULTS / normalize(vp): đọc thiết lập của một view (có chuyển đổi khoá cũ) → đối tượng đầy đủ
   - availability(style, is3d): mục nào bật / tắt theo Visual Style (giống ô xám của Revit)
   - patchFrom(form): kiểm tra + kẹp giá trị từ hộp thoại → patch lưu vào view
   - derive(g, ctx): đổi thiết lập thành tham số vẽ (độ trong suốt, bóng, sương mù Depth Cueing, ánh sáng, độ phơi sáng, nền…) */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else { root.KMBim = root.KMBim || {}; root.KMBim.gdo = api; }
})(typeof self !== 'undefined' ? self : this, function () {
  const STYLES = ['wire', 'hidden', 'shaded', 'consistent', 'textures', 'realistic'];
  /* Silhouettes: kiểu nét; px = bề dày nét viền trên màn hình */
  const SILHOUETTES = [['none', '<none>', 0], ['thin', 'Thin Lines', 1], ['medium', 'Medium Lines', 2], ['wide', 'Wide Lines', 3.5]];
  /* Lighting Scheme: sun = có Mặt Trời; art = có đèn nhân tạo; interior = trong nhà (ánh sáng môi trường yếu hơn) */
  const SCHEMES = [
    ['int-both', 'Interior: Sun and Artificial', { sun: true, art: true, interior: true }],
    ['int-sun', 'Interior: Sun only', { sun: true, art: false, interior: true }],
    ['int-art', 'Interior: Artificial only', { sun: false, art: true, interior: true }],
    ['ext-both', 'Exterior: Sun and Artificial', { sun: true, art: true, interior: false }],
    ['ext-sun', 'Exterior: Sun only', { sun: true, art: false, interior: false }],
    ['ext-art', 'Exterior: Artificial only', { sun: false, art: true, interior: false }]];
  const BACKGROUNDS = [['none', 'None'], ['sky', 'Sky'], ['gradient', 'Gradient'], ['solid', 'Solid Color'], ['image', 'Image']];
  const RPC = [['all-billboard', 'Override - All Billboard'], ['all-geometry', 'Override - All Geometry'], ['per-object', 'Per Object Setting']];
  const SUN_PRESETS = [['In-session, Lighting', 'In-session, Lighting']];

  const DEFAULTS = {
    smooth: false, transp: 0, sil: 'none',
    shadows: 'auto', ambShadow: false, shColor: '#1a2230', shOpacity: 28,
    sketchy: false, sketchJit: 4, sketchExt: 4,
    dcShow: false, dcStart: 0, dcEnd: 100, dcLimit: 0,
    scheme: 'ext-sun', sunName: 'In-session, Lighting', sunAz: -82, sunAlt: 50, sunRel: true /* mặc định: nguồn sáng cố định theo màn hình, quay view thì bóng vẫn đổ cùng một hướng trên màn hình */, sunPct: 50, ambPct: 25, shPct: 50,
    expMode: 'auto', expVal: 14, ccH: 0.25, ccS: 0.2, ccSat: 1, rpc: 'all-billboard',
    bgType: 'none', bgTop: '#6f9ee0', bgHor: '#eef3f8', bgGnd: '#9aa0a8', bgSolid: '#c9ced6', bgImg: '', bgFit: 'cover'
  };
  const KEYS = Object.keys(DEFAULTS);

  const clamp = (v, a, b, d) => { v = +v; if (!isFinite(v)) return d; return Math.max(a, Math.min(b, v)); };
  const color = (v, d) => (typeof v === 'string' && /^#[0-9a-fA-F]{6}$/.test(v) ? v.toLowerCase() : d);
  const oneOf = (v, list, d) => (list.some((x) => (Array.isArray(x) ? x[0] : x) === v) ? v : d);
  const bool = (v, d) => (v === undefined || v === null ? d : v === true || v === 1 || v === '1' || v === 'true');

  /* vp (thiết lập thô của view) → đối tượng đầy đủ, đã kẹp giá trị; chuyển các khoá của bản trước */
  function normalize(vp) {
    vp = vp || {}; const D = DEFAULTS, o = {};
    o.smooth = bool(vp.smooth, D.smooth);
    o.transp = clamp(vp.transp, 0, 100, D.transp);
    o.sil = oneOf(vp.sil, SILHOUETTES, D.sil);
    o.shadows = oneOf(vp.shadows, ['auto', '1', '0'], D.shadows);
    o.ambShadow = bool(vp.ambShadow, D.ambShadow); o.shColor = color(vp.shColor, D.shColor); o.shOpacity = clamp(vp.shOpacity, 0, 90, D.shOpacity);
    o.sketchy = bool(vp.sketchy, D.sketchy);
    o.sketchJit = clamp(vp.sketchJit !== undefined ? vp.sketchJit : (vp.sketchAmt !== undefined ? vp.sketchAmt * 2 : D.sketchJit), 0, 10, D.sketchJit);
    o.sketchExt = clamp(vp.sketchExt, 0, 10, D.sketchExt);
    o.dcShow = bool(vp.dcShow !== undefined ? vp.dcShow : vp.depthCue, D.dcShow);
    o.dcStart = clamp(vp.dcStart, 0, 100, D.dcStart); o.dcEnd = clamp(vp.dcEnd, 0, 100, D.dcEnd); if (o.dcEnd < o.dcStart) { const t = o.dcStart; o.dcStart = o.dcEnd; o.dcEnd = t; }
    o.dcLimit = clamp(vp.dcLimit, 0, 100, D.dcLimit);
    o.scheme = oneOf(vp.scheme, SCHEMES, D.scheme);
    o.sunName = typeof vp.sunName === 'string' && vp.sunName ? vp.sunName : D.sunName;
    o.sunAz = clamp(vp.sunAz, -360, 360, D.sunAz); o.sunAlt = clamp(vp.sunAlt, 1, 90, D.sunAlt); o.sunRel = bool(vp.sunRel, D.sunRel);
    o.sunPct = clamp(vp.sunPct, 0, 100, D.sunPct); o.ambPct = clamp(vp.ambPct, 0, 100, D.ambPct); o.shPct = clamp(vp.shPct, 0, 100, D.shPct);
    o.expMode = oneOf(vp.expMode, ['auto', 'manual'], D.expMode); o.expVal = clamp(vp.expVal, 0, 21, D.expVal);
    o.ccH = clamp(vp.ccH, 0, 1, D.ccH); o.ccS = clamp(vp.ccS, 0, 1, D.ccS); o.ccSat = clamp(vp.ccSat, 0, 2, D.ccSat);
    o.rpc = oneOf(vp.rpc, RPC, D.rpc);
    let bt = vp.bgType;
    if (bt === undefined && vp.bg !== undefined) bt = vp.bg === 'sky' ? 'sky' : vp.bg === 'gray' ? 'solid' : 'none'; /* khoá cũ: bg = auto|white|sky|gray */
    o.bgType = oneOf(bt, BACKGROUNDS, D.bgType);
    o.bgTop = color(vp.bgTop, D.bgTop); o.bgHor = color(vp.bgHor, D.bgHor); o.bgGnd = color(vp.bgGnd, D.bgGnd); o.bgSolid = color(vp.bgSolid, D.bgSolid);
    o.bgImg = typeof vp.bgImg === 'string' ? vp.bgImg : ''; o.bgFit = oneOf(vp.bgFit, ['cover', 'stretch'], D.bgFit);
    return o;
  }

  /* Mục nào dùng được theo Visual Style (ô xám trong Revit). hasLights: mô hình có đèn nhân tạo chưa */
  function availability(style, is3d, hasLights) {
    const st = STYLES.includes(style) ? style : 'shaded', solid = st !== 'wire', lit = st === 'shaded' || st === 'consistent' || st === 'textures' || st === 'realistic';
    return {
      showEdges: lit, smooth: true, transp: solid, sil: solid,
      cast: solid /* mặt bằng cũng có bóng đổ trên sàn */, ambient: solid && is3d,
      sketchy: true, depthShow: is3d && (st === 'wire' || st === 'hidden'),
      lighting: is3d && lit, artificial: is3d && lit && !!hasLights,
      realistic: is3d && st === 'realistic', realisticEdit: is3d /* chỉnh được ở mọi style 3D, chỉ có tác dụng khi Style = Realistic */, background: is3d
    };
  }

  /* Có đổ bóng Mặt Trời không (Automatic cũ: chỉ Realistic) */
  const castOn = (g, style) => g.shadows === '1' || (g.shadows === 'auto' && style === 'realistic');

  /* Bóng đổ có được vẽ không: Wireframe / view 2D không bao giờ; các style khác theo công tắc (Cast Shadows hoặc Ambient Shadows). Cờ vẫn được giữ trong view khi đổi style */
  const canShowShadows = (g, style, is3d) => style !== 'wire' && is3d !== false && (castOn(g, style) || g.ambShadow);

  /* Hộp thoại → patch lưu vào view; chỉ khoá của GDO, đã kẹp giá trị */
  function patchFrom(f) {
    const n = normalize(f), p = {};
    for (const k of KEYS) if (f[k] !== undefined) p[k] = n[k];
    return p;
  }

  /* Tham số vẽ suy ra từ thiết lập. ctx = { style, is3d, dist, radius, camYaw (độ), dpr, hasLights } */
  function derive(g, ctx) {
    const st = ctx.style, av = availability(st, ctx.is3d, ctx.hasLights), sch = SCHEMES.find((s) => s[0] === g.scheme)[2], out = {};
    out.opacity = av.transp && g.transp > 0 ? Math.max(0.03, 1 - g.transp / 100) : 1;
    out.silPx = av.sil ? SILHOUETTES.find((s) => s[0] === g.sil)[2] : 0;
    out.castShadows = av.cast && castOn(g, st);
    out.ambientShadows = av.ambient && g.ambShadow;
    const dpr = ctx.dpr || 1; out.pixelRatio = g.smooth ? Math.min(3, Math.max(dpr, 2)) : Math.min(dpr, 2);
    out.sketch = { on: av.sketchy && ctx.is3d && g.sketchy, jitterPx: g.sketchJit * 0.5, extPx: g.sketchExt };
    /* Depth Cueing: bắt đầu / kết thúc mờ theo % chiều sâu của mô hình trước camera; Fade Limit = mức nét còn lại ở xa nhất (0 = mờ hẳn) */
    const D0 = Math.max(0.01, ctx.dist - ctx.radius), D1 = Math.max(D0 + 0.02, ctx.dist + ctx.radius), keep = Math.max(0.05, 1 - g.dcLimit / 100);
    const near = D0 + (D1 - D0) * g.dcStart / 100, end = D0 + (D1 - D0) * g.dcEnd / 100;
    out.fog = { on: av.depthShow && g.dcShow, near, far: Math.max(near + 0.01, near + (end - near) / keep) };
    out.sunOn = av.lighting ? sch.sun : true; out.artificial = av.lighting && sch.art;
    out.sunF = av.lighting ? g.sunPct / 50 : 1;
    out.ambF = av.lighting ? (0.15 + 0.85 * (g.ambPct / 25)) * (sch.interior ? 0.6 : 1) : 1;
    out.shadowF = av.lighting ? g.shPct / 50 : 1;
    out.shadowColor = g.shColor; out.shadowOpacity = Math.max(0, Math.min(0.9, g.shOpacity / 100 * out.shadowF)); /* độ đậm bóng trên mặt hứng bóng = Shadow opacity × thanh Shadows (50 = giữ nguyên) */
    out.sunAz = g.sunAz + (g.sunRel ? (ctx.camYaw || 0) : 0); out.sunAlt = g.sunAlt;
    out.manualExposure = av.realistic && g.expMode === 'manual';
    out.exposure = out.manualExposure ? Math.max(0.2, Math.min(8, Math.pow(2, (14 - g.expVal) / 5))) : 1;
    const dh = g.ccH - DEFAULTS.ccH, ds = g.ccS - DEFAULTS.ccS, dsat = g.ccSat - DEFAULTS.ccSat;
    out.cssFilter = av.realistic && (Math.abs(dh) > 1e-6 || Math.abs(ds) > 1e-6 || Math.abs(dsat) > 1e-6) ? 'brightness(' + (1 + dh * 0.8).toFixed(3) + ') contrast(' + (1 - ds * 0.5).toFixed(3) + ') saturate(' + g.ccSat.toFixed(3) + ')' : '';
    out.bg = av.background ? { type: g.bgType, top: g.bgTop, hor: g.bgHor, gnd: g.bgGnd, solid: g.bgSolid, img: g.bgImg, fit: g.bgFit } : { type: 'none' };
    out.fogColor = out.bg.type === 'solid' ? out.bg.solid : out.bg.type === 'sky' || out.bg.type === 'gradient' ? out.bg.hor : '#ffffff';
    return out;
  }

  return { STYLES, SILHOUETTES, SCHEMES, BACKGROUNDS, RPC, SUN_PRESETS, DEFAULTS, KEYS, normalize, availability, castOn, canShowShadows, patchFrom, derive };
});
