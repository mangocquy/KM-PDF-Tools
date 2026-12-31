/* Quan hệ Host–Hosted: tường là host, mọi vật gắn tường (cửa, cửa sổ, lỗ mở, wcut, fixture, finish, mep) chỉ lưu tham chiếu cục bộ (u = o.t, w, h, sill, offsetN...).
   Mọi vị trí/góc thế giới được suy diễn từ tường chủ — không lưu (x,y) tĩnh. Thuần JS, chạy được trong Node. */
(function (root) {
  'use strict';
  const THROUGH = new Set(['door', 'window', 'opening', 'wcut']);
  const DEF = { hostMode: 'through', faceSide: 'center', offsetN: 0, flipFacing: false, flipHand: false, constrain: { minEndMargin: 0, onExceed: 'clamp' } };
  /* chuẩn hóa vật gắn tường về schema HostedItem (không sửa object gốc): u = t (alias), hostWallId = wall */
  function normalize(item) {
    const hostMode = item.hostMode || (THROUGH.has(item.kind) ? 'through' : 'surface');
    return Object.assign({}, DEF, item, { hostMode, hostWallId: item.hostWallId !== undefined ? item.hostWallId : item.wall, u: item.u !== undefined ? item.u : item.t, w: item.w || 0, sill: item.sill || 0, constrain: Object.assign({}, DEF.constrain, item.constrain) });
  }
  /* khung cục bộ của tường tại chiều dài cung s: điểm trên trục tim, tiếp tuyến T, pháp tuyến trái N */
  function frameAt(doc, wall, s) {
    const L = doc.length(wall); s = Math.max(0, Math.min(L, s));
    if (wall.bulge) { const A = doc.arcInfo(wall); if (A && A.ell) { const t = doc.ellParam(A, s / (A.L || 1)), r = doc.ellPt(A.ell, t, 0); return { p: r.p, T: r.T, N: [-r.T[1], r.T[0]] }; }
      if (A) { const sg = A.sw >= 0 ? 1 : -1, th = A.a0 + sg * s / A.r, p = [A.c[0] + A.r * Math.cos(th), A.c[1] + A.r * Math.sin(th)], T = [-Math.sin(th) * sg, Math.cos(th) * sg]; return { p, T, N: [-T[1], T[0]] }; } }
    const T = [(wall.b[0] - wall.a[0]) / L, (wall.b[1] - wall.a[1]) / L]; return { p: [wall.a[0] + T[0] * s, wall.a[1] + T[1] * s], T, N: [-T[1], T[0]] };
  }
  /* độ lệch pháp tuyến (về phía N trái) của mặt neo so với trục tim: interior = +T/2, exterior = -T/2 (ext = bên phải a→b) */
  function faceShift(doc, wall, faceSide) { const T = doc.group(wall.grp).thickMm; return faceSide === 'interior' ? T / 2 : faceSide === 'exterior' ? -T / 2 : 0; }
  /* getHostedWorldTransform(wall, item, doc): {x, y, z, angle, T, N}; z = cao độ đáy so với chân tường (sill) */
  function getHostedWorldTransform(wall, item, doc) {
    const it = normalize(item), f = frameAt(doc, wall, it.u), d = faceShift(doc, wall, it.faceSide) + it.offsetN, fl = it.flipFacing ? -1 : 1;
    const base = doc.wallZ ? (doc.wallZ(wall).z0 || 0) : 0;
    return { x: f.p[0] + f.N[0] * d, y: f.p[1] + f.N[1] * d, z: base + it.sill, angle: Math.atan2(f.T[1], f.T[0]), T: f.T, N: [f.N[0] * fl, f.N[1] * fl], hostMode: it.hostMode };
  }
  /* biên hợp lệ của u: [w/2 + margin, L - w/2 - margin]; null nếu tường ngắn hơn thân đối tượng */
  function uRange(item, L) { const it = normalize(item), h = it.w / 2 + (it.constrain.minEndMargin || 0); return L >= 2 * h ? [h, L - h] : null; }
  function clampU(item, L) { const r = uRange(item, L); if (!r) return null; const it = normalize(item); return Math.max(r[0], Math.min(r[1], it.u)); }
  /* đổi độ dày: through giữ nguyên u (khung/lỗ mở lấy độ dày tường hiện tại khi dựng); surface neo theo mặt → faceShift tính theo độ dày hiện tại nên mặt neo tự dịch ±Δthickness/2 và vật bám sát mặt tường mới, offsetN (khoảng cách từ mặt) giữ nguyên */
  const api = { normalize, frameAt, faceShift, getHostedWorldTransform, uRange, clampU, THROUGH };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else (root.KMBim = root.KMBim || {}).hosted = api;
})(typeof window !== 'undefined' ? window : globalThis);
