/* Hệ điểm nguyên thủy & hệ tọa độ BIM (thuần JS, không phụ thuộc DOM/Three.js).
   Internal Origin (0,0,0) cố định; Project Base Point (PBP) và Survey Point chỉ là phép tịnh tiến + xoay áp lên tọa độ nội bộ, nên không bao giờ dời mô hình (giữ độ chính xác số học). */
(function (root) {
  'use strict';
  const rot = (x, y, a) => { const c = Math.cos(a), s = Math.sin(a); return [x * c - y * s, x * s + y * c]; };
  const P3 = (p) => ({ x: p.x !== undefined ? p.x : p[0], y: p.y !== undefined ? p.y : p[1], z: (p.z !== undefined ? p.z : p[2]) || 0 });
  const KINDS = {
    datum: ['InternalOrigin', 'ProjectBasePoint', 'SurveyPoint', 'Level', 'GridIntersectionPoint', 'ReferencePoint'],
    geometry: ['Vertex', 'Corner', 'Endpoint', 'Midpoint', 'Center', 'ControlPoint', 'Normal', 'Apex'],
    interaction: ['SnapPoint', 'GripPoint', 'InsertionPoint', 'PivotPoint', 'HostAnchorPoint', 'RoomCalcPoint', 'ClashPoint', 'SamplePoint'],
  };
  const ALL = new Set([].concat(KINDS.datum, KINDS.geometry, KINDS.interaction));
  const SNAP = ['endpoint', 'midpoint', 'center', 'intersection', 'perpendicular', 'nearest'];
  const GRIP = ['a', 'b', 'radius', 'zgrip'];
  /* điểm có kiểu: { kind, x, y, z, ...extra } (mm) */
  function makePoint(kind, p, extra) {
    if (!ALL.has(kind)) throw new Error('Unknown point kind: ' + kind); const q = P3(p || [0, 0, 0]);
    if (kind === 'SnapPoint' && extra && extra.snap && !SNAP.includes(extra.snap)) throw new Error('Unknown snap: ' + extra.snap);
    if (kind === 'GripPoint' && extra && extra.grip && !GRIP.includes(extra.grip)) throw new Error('Unknown grip: ' + extra.grip);
    return Object.assign({ kind, x: q.x, y: q.y, z: q.z }, extra || {});
  }
  const internalOrigin = () => makePoint('InternalOrigin', [0, 0, 0]);
  class CoordSystem {
    /* pbp: {x,y,z}: vị trí PBP trong tọa độ nội bộ. angleToTrueNorth (rad): góc trục Y dự án lệch so với hướng Bắc.
       survey: {east,north,elevation, px,py,pz}: Survey Point nằm tại tọa độ DỰ ÁN (px,py,pz) và có tọa độ trắc địa east/north/elevation. clipped: Survey Point bị "clip" (không dời theo khi dời PBP). */
    constructor(o) { o = o || {}; this.pbp = Object.assign({ x: 0, y: 0, z: 0, angleToTrueNorth: 0 }, o.pbp); this.survey = Object.assign({ east: 0, north: 0, elevation: 0, px: 0, py: 0, pz: 0, clipped: false }, o.survey); }
    internalToProject(p) { const q = P3(p), b = this.pbp; return { x: q.x - b.x, y: q.y - b.y, z: q.z - b.z }; }
    projectToInternal(p) { const q = P3(p), b = this.pbp; return { x: q.x + b.x, y: q.y + b.y, z: q.z + b.z }; }
    projectToSurvey(p) { const q = P3(p), s = this.survey, r = rot(q.x - s.px, q.y - s.py, this.pbp.angleToTrueNorth); return { x: s.east + r[0], y: s.north + r[1], z: s.elevation + (q.z - s.pz) }; }
    surveyToProject(p) { const q = P3(p), s = this.survey, r = rot(q.x - s.east, q.y - s.north, -this.pbp.angleToTrueNorth); return { x: s.px + r[0], y: s.py + r[1], z: s.pz + (q.z - s.elevation) }; }
    internalToSurvey(p) { return this.projectToSurvey(this.internalToProject(p)); }
    surveyToInternal(p) { return this.projectToInternal(this.surveyToProject(p)); }
  }
  const api = { CoordSystem, makePoint, internalOrigin, KINDS, SNAP, GRIP };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else (root.KMBim = root.KMBim || {}).coords = api;
})(typeof window !== 'undefined' ? window : globalThis);
