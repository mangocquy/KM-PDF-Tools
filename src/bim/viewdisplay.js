/* Hệ chế độ hiển thị khung nhìn (chuẩn Revit): logic thuần, không đụng DOM/three.
   view.display = { visualStyle, detailLevel, cropEnabled, cropRegionVisible, annotationCrop, cropBox, revealHidden,
                    hiddenElementIds, hiddenCategories, tempHideIsolate{active,mode,elementIds,categories},
                    graphicDisplay{castShadows, ambientShadows, sketchyLines, depthCueing, sun{azimuth,elevation,intensity}, background{type}}, vgOverrides }
   Thứ tự đánh giá: Phase/Design Option → ẩn vĩnh viễn (có Reveal) → Temporary Hide/Isolate → VG category → Detail Level + Visual Style. */
(function (root) {
  'use strict';
  const STYLES = ['wireframe', 'hiddenLine', 'shaded', 'consistentColors', 'realistic', 'textures'], DETAILS = ['coarse', 'medium', 'fine'], MODES = ['isolateElement', 'isolateCategory', 'hideElement', 'hideCategory'];
  const uniq = (a) => Array.from(new Set(a));
  function normalize(d) {
    d = d || {}; const g = d.graphicDisplay || {}, t = d.tempHideIsolate || {};
    return {
      visualStyle: STYLES.includes(d.visualStyle) ? d.visualStyle : 'hiddenLine', detailLevel: DETAILS.includes(d.detailLevel) ? d.detailLevel : 'medium',
      cropEnabled: !!d.cropEnabled, cropRegionVisible: !!d.cropRegionVisible, annotationCrop: !!d.annotationCrop, cropBox: d.cropBox || null,
      revealHidden: !!d.revealHidden, hiddenElementIds: (d.hiddenElementIds || []).slice(), hiddenCategories: (d.hiddenCategories || []).slice(),
      tempHideIsolate: { active: !!t.active && MODES.includes(t.mode), mode: MODES.includes(t.mode) ? t.mode : null, elementIds: (t.elementIds || []).slice(), categories: (t.categories || []).slice() },
      graphicDisplay: { shadowsEnabled: !!g.shadowsEnabled, castShadows: !!g.castShadows, ambientShadows: !!g.ambientShadows, sketchyLines: !!g.sketchyLines, depthCueing: !!g.depthCueing, sun: Object.assign({ azimuth: 135, elevation: 45, intensity: 1 }, g.sun || {}), background: Object.assign({ type: 'none' }, g.background || {}) },
      vgOverrides: Object.assign({}, d.vgOverrides || {})
    };
  }
  /* element: {id, category, phase?, demolishedPhase?, designOption?}; ctx: {phaseOk(el)->bool, optionOk(el)->bool} (tuỳ chọn) */
  /* Bóng đổ: không bao giờ có ở Wireframe (dù cờ vẫn bật và vẫn được giữ trong state); các style khác cần công tắc shadowsEnabled hoặc castShadows / ambientShadows */
  function canShowShadows(view) { const d = normalize(view && view.display ? view.display : view), g = d.graphicDisplay; return d.visualStyle !== 'wireframe' && !!(g.shadowsEnabled || g.castShadows || g.ambientShadows); }
  function evaluate(el, view, ctx) {
    const d = normalize(view && view.display ? view.display : view), c = ctx || {}, res = { visible: true, isRevealGhost: false, halftone: false, opacity: 1, detailLevel: d.detailLevel, visualStyle: d.visualStyle, styleOverride: null, canShowShadows: canShowShadows(d) };
    const hide = () => { res.visible = false; res.isRevealGhost = false; return res; };
    if ((c.phaseOk && !c.phaseOk(el)) || (c.optionOk && !c.optionOk(el))) return hide();
    const perm = d.hiddenElementIds.includes(el.id) || d.hiddenCategories.includes(el.category);
    if (perm) { if (d.revealHidden) { res.isRevealGhost = true; res.halftone = true; res.opacity = 0.5; res.styleOverride = { lineColor: '#ff00ff' }; return res; } return hide(); }
    const t = d.tempHideIsolate;
    if (t.active) {
      const inId = t.elementIds.includes(el.id), inCat = t.categories.includes(el.category);
      if (t.mode === 'isolateElement' && !inId) return hide(); if (t.mode === 'isolateCategory' && !inCat) return hide();
      if (t.mode === 'hideElement' && inId) return hide(); if (t.mode === 'hideCategory' && inCat) return hide();
    }
    const vg = d.vgOverrides[el.category];
    if (vg) { if (vg.visible === false) return hide(); if (vg.halftone) res.halftone = true; if (vg.transparency) res.opacity = Math.max(0, 1 - vg.transparency / 100); const so = {}; for (const k of ['lineColor', 'lineWeight', 'fillColor']) if (vg[k] !== undefined) so[k] = vg[k]; if (Object.keys(so).length) res.styleOverride = so; }
    return res;
  }
  /* ---- thao tác trạng thái (trả bản sao mới, không đột biến) ---- */
  const withD = (view, fn) => { const d = normalize(view.display); fn(d); return Object.assign({}, view, { display: d }); };
  const ops = {
    setVisualStyle: (v, s) => (STYLES.includes(s) ? withD(v, (d) => { d.visualStyle = s; }) : v),
    setDetailLevel: (v, s) => (DETAILS.includes(s) ? withD(v, (d) => { d.detailLevel = s; }) : v),
    toggleReveal: (v, on) => withD(v, (d) => { d.revealHidden = on === undefined ? !d.revealHidden : !!on; }),
    hideElements: (v, ids) => withD(v, (d) => { d.hiddenElementIds = uniq(d.hiddenElementIds.concat(ids)); }),
    hideCategory: (v, cat) => withD(v, (d) => { d.hiddenCategories = uniq(d.hiddenCategories.concat(cat)); }),
    unhideElements: (v, ids) => withD(v, (d) => { d.hiddenElementIds = d.hiddenElementIds.filter((x) => !ids.includes(x)); }),
    unhideCategory: (v, cat) => withD(v, (d) => { d.hiddenCategories = d.hiddenCategories.filter((x) => x !== cat); }),
    setTemp: (v, mode, elementIds, categories) => withD(v, (d) => { d.tempHideIsolate = { active: MODES.includes(mode), mode: MODES.includes(mode) ? mode : null, elementIds: (elementIds || []).slice(), categories: (categories || []).slice() }; }),
    resetTemp: (v) => withD(v, (d) => { d.tempHideIsolate = { active: false, mode: null, elementIds: [], categories: [] }; }),
    /* chốt tạm thời thành vĩnh viễn: hide → thêm vào danh sách ẩn; isolate → ẩn mọi thứ còn lại (cần allElements: [{id,category}]) */
    applyTemp: (v, all) => withD(v, (d) => {
      const t = d.tempHideIsolate; if (!t.active) return;
      if (t.mode === 'hideElement') d.hiddenElementIds = uniq(d.hiddenElementIds.concat(t.elementIds));
      else if (t.mode === 'hideCategory') d.hiddenCategories = uniq(d.hiddenCategories.concat(t.categories));
      else if (t.mode === 'isolateElement') d.hiddenElementIds = uniq(d.hiddenElementIds.concat((all || []).filter((e) => !t.elementIds.includes(e.id)).map((e) => e.id)));
      else if (t.mode === 'isolateCategory') { const cats = uniq((all || []).map((e) => e.category)).filter((c) => !t.categories.includes(c)); d.hiddenCategories = uniq(d.hiddenCategories.concat(cats)); }
      d.tempHideIsolate = { active: false, mode: null, elementIds: [], categories: [] };
    }),
    setGraphic: (v, patch) => withD(v, (d) => { d.graphicDisplay = Object.assign({}, d.graphicDisplay, patch, { sun: Object.assign({}, d.graphicDisplay.sun, (patch || {}).sun || {}), background: Object.assign({}, d.graphicDisplay.background, (patch || {}).background || {}) }); }),
    setVG: (v, cat, patch) => withD(v, (d) => { d.vgOverrides[cat] = Object.assign({}, d.vgOverrides[cat], patch); })
  };
  /* mức chi tiết → thông số dựng hình (độ dày lớp hiện, ký hiệu): dùng chung 2D/3D */
  const detailSpec = (lv) => ({ coarse: { layers: false, fittings: false }, medium: { layers: false, fittings: true }, fine: { layers: true, fittings: true } }[lv] || { layers: false, fittings: true });
  /* kiểu hiển thị → cách vẽ */
  const styleSpec = (s) => ({
    wireframe: { faces: false, hiddenEdges: true, edges: true, lighting: false, colors: 'none', textures: false },
    hiddenLine: { faces: true, hiddenEdges: false, edges: true, lighting: false, colors: 'white', textures: false },
    shaded: { faces: true, hiddenEdges: false, edges: true, lighting: true, colors: 'material', textures: false },
    consistentColors: { faces: true, hiddenEdges: false, edges: true, lighting: false, colors: 'material', textures: false },
    textures: { faces: true, hiddenEdges: false, edges: true, lighting: false, colors: 'material', textures: true },
    realistic: { faces: true, hiddenEdges: false, edges: false, lighting: true, colors: 'material', textures: true }
  }[s] || null);
  const api = { STYLES, DETAILS, MODES, normalize, canShowShadows, evaluate, ops, detailSpec, styleSpec };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else (root.KMBim = root.KMBim || {}).viewdisplay = api;
})(typeof window !== 'undefined' ? window : globalThis);
