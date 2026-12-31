const test = require('node:test');
const assert = require('node:assert/strict');
const { CoordSystem, makePoint, internalOrigin } = require('../../src/bim/coords.js');
const near = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) < e, a + ' vs ' + b);
test('3 hệ tọa độ: round trip internal ↔ project ↔ survey', () => {
  const cs = new CoordSystem({ pbp: { x: 10000, y: -5000, z: 300, angleToTrueNorth: 0.4 }, survey: { east: 1200345.5, north: 540987.25, elevation: 12000, px: 100, py: 200, pz: 50 } });
  for (const p of [[0, 0, 0], [12345, 678, 3000], [-9999, 4321, -10]]) {
    const pr = cs.internalToProject(p), q = cs.projectToInternal(pr); near(q.x, p[0]); near(q.y, p[1]); near(q.z, p[2]);
    const sv = cs.internalToSurvey(p), b = cs.surveyToInternal(sv); near(b.x, p[0], 1e-5); near(b.y, p[1], 1e-5); near(b.z, p[2], 1e-5);
    const s2 = cs.projectToSurvey(pr), p2 = cs.surveyToProject(s2); near(p2.x, pr.x, 1e-5); near(p2.y, pr.y, 1e-5);
  }
});
test('PBP là gốc dự án; Survey Point ánh xạ đúng; gốc nội bộ không dời', () => {
  const cs = new CoordSystem({ pbp: { x: 1000, y: 2000, z: 0, angleToTrueNorth: Math.PI / 2 }, survey: { east: 500, north: 700, elevation: 9, px: 0, py: 0, pz: 0 } });
  const pb = cs.internalToProject([1000, 2000, 0]); near(pb.x, 0); near(pb.y, 0);
  const sv = cs.projectToSurvey([1000, 0, 0]); near(sv.x, 500); near(sv.y, 1700); near(sv.z, 9);
  assert.deepEqual([internalOrigin().x, internalOrigin().y, internalOrigin().z], [0, 0, 0]);
});
test('makePoint: kiểm tra kiểu điểm', () => {
  assert.equal(makePoint('GripPoint', [1, 2], { grip: 'a' }).kind, 'GripPoint');
  assert.throws(() => makePoint('Bogus', [0, 0])); assert.throws(() => makePoint('SnapPoint', [0, 0], { snap: 'zzz' }));
});
