'use strict';
// 磁鐵的磁力線：圓柱磁鐵場對照軸上解析式、遠場磁偶極、∇·B = 0 與數值 Biot–Savart；
// 磁力線方向（外部 N→S、內部 S→N）、閉合、疊加、對稱、磁針停在 B 方向。
const assert = require('node:assert/strict');
const M = require('../mechanics-models.js');
const def = M.defs.find(d => d.id === 'magnet-field-lines');
assert.ok(def, 'magnet-field-lines registered');
const F = M.MagnetField;
const close = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, `${msg}: ${a} vs ${b} (tol ${tol})`);
let cases = 0;

// 1. 軸上 Bz = (Br/2)[(z+b)/√((z+b)²+a²) − (z−b)/√((z−b)²+a²)]，內外皆成立；軸上 Bρ = 0。
for (const shape of F.SHAPES)
  for (const z of [0, 0.3, 0.9 * shape.b, 1.1 * shape.b, 2 * shape.b + 1, 8]) {
    const { a, b } = shape,
      Br = 1.2,
      exact = (Br / 2) * ((z + b) / Math.hypot(z + b, a) - (z - b) / Math.hypot(z - b, a)),
      [Brho, Bz] = F.cylinderField(a, b, Br, 0, z);
    close(Bz, exact, 1e-9 + 1e-9 * Math.abs(exact), `${shape.name} on-axis Bz at z=${z}`);
    close(Brho, 0, 1e-12, `${shape.name} on-axis Bρ`);
    cases++;
  }

// 2. 遠場等於磁偶極 m = M·V：B = (μ₀/4π)(3(m·r̂)r̂ − m)/r³。
for (const shape of F.SHAPES)
  for (const th of [0.3, 0.8, 1.3, Math.PI / 2, 2.2]) {
    const { a, b } = shape,
      Br = 1,
      r = 80,
      k = (Br * Math.PI * a * a * 2 * b) / (4 * Math.PI),
      rho = r * Math.sin(th),
      z = r * Math.cos(th),
      [Brho, Bz] = F.cylinderField(a, b, Br, rho, z),
      Brad = (2 * k * Math.cos(th)) / r ** 3,
      Bth = (k * Math.sin(th)) / r ** 3,
      eRho = Brad * Math.sin(th) + Bth * Math.cos(th),
      eZ = Brad * Math.cos(th) - Bth * Math.sin(th),
      scale = Math.hypot(eRho, eZ);
    close(Brho, eRho, 0.01 * scale, `${shape.name} far-field Bρ θ=${th}`);
    close(Bz, eZ, 0.01 * scale, `${shape.name} far-field Bz θ=${th}`);
    cases++;
  }

// 3. ∇·B = (1/ρ)∂(ρBρ)/∂ρ + ∂Bz/∂z = 0（磁鐵內外）。
for (const shape of F.SHAPES)
  for (const [fr, fz] of [
    [0.4, 0.3],
    [0.5, 1.6],
    [1.7, 0.2],
    [2.5, 2.5],
    [0.8, -0.7]
  ]) {
    const { a, b } = shape,
      rho = fr * a,
      z = fz * b,
      h = 1e-5,
      f = (r, zz) => F.cylinderField(a, b, 1, r, zz),
      div = ((rho + h) * f(rho + h, z)[0] - (rho - h) * f(rho - h, z)[0]) / (2 * h * rho) + (f(rho, z + h)[1] - f(rho, z - h)[1]) / (2 * h),
      mag = Math.hypot(...f(rho, z));
    assert.ok(Math.abs(div) < 1e-5 * (1 + mag / Math.min(a, b)), `${shape.name} div B at (${rho}, ${z}) = ${div}`);
    cases++;
  }

// 4. 獨立對照：等效表面電流 K = M 的數值 Biot–Savart（線圈疊加，迴圈場用數值積分）。
function loopField(R, I, rho, z) {
  // 單一圓形電流（μ₀I/4π 已含在 I 中），沿 φ 數值積分 dB = I dl × r / |r|³
  let Bx = 0,
    Bz = 0;
  const N = 720;
  for (let i = 0; i < N; i++) {
    const p = ((i + 0.5) * 2 * Math.PI) / N,
      dl = [(-R * Math.sin(p) * 2 * Math.PI) / N, (R * Math.cos(p) * 2 * Math.PI) / N, 0],
      r = [rho - R * Math.cos(p), -R * Math.sin(p), z],
      d3 = Math.hypot(...r) ** 3;
    Bx += (I * (dl[1] * r[2] - dl[2] * r[1])) / d3;
    Bz += (I * (dl[0] * r[1] - dl[1] * r[0])) / d3;
  }
  return [Bx, Bz];
}
for (const shape of F.SHAPES)
  for (const [rho, z] of [
    [shape.a * 1.6, shape.b * 0.5],
    [shape.a * 0.5, shape.b * 1.8],
    [shape.a * 3, shape.b * 3]
  ]) {
    const { a, b } = shape,
      Br = 1,
      slices = 400;
    let Brho = 0,
      Bz = 0;
    // 每片厚 dz 的表面電流 K dz = (Br/μ₀) dz；μ₀/4π · K dz = Br dz/(4π)
    for (let i = 0; i < slices; i++) {
      const zc = -b + ((i + 0.5) * 2 * b) / slices,
        [br, bz] = loopField(a, (Br * (2 * b)) / slices / (4 * Math.PI), rho, z - zc);
      Brho += br;
      Bz += bz;
    }
    const [eRho, eZ] = F.cylinderField(a, b, Br, rho, z),
      scale = Math.hypot(eRho, eZ);
    close(Brho, eRho, 0.01 * scale, `${shape.name} Biot–Savart Bρ at (${rho}, ${z})`);
    close(Bz, eZ, 0.01 * scale, `${shape.name} Biot–Savart Bz at (${rho}, ${z})`);
    cases++;
  }

// 5. 平面上的場：單一磁鐵，旋轉後場隨之旋轉；內部 B 由 S 指向 N，外部赤道面 B 與 N 方向相反。
const base = M.defaults(def);
for (const angle of [0, 35, 90, 210]) {
  const p = { ...base, count: 1, shape1: 0, x1: 1, y1: -2, angle1: angle, Br1: 1 },
    [m] = F.magnetsFrom(p),
    inside = F.fieldAt([m], m.x, m.y),
    eq = F.fieldAt([m], m.x - 5 * m.uy, m.y + 5 * m.ux);
  assert.equal(inside.inside, 0, 'center is inside magnet');
  assert.ok(inside.Bx * m.ux + inside.By * m.uy > 0.9, 'B inside points S→N, magnitude ≈ Br·b/√(a²+b²)');
  assert.ok(eq.Bx * m.ux + eq.By * m.uy < 0, 'equatorial B opposes N direction');
  close(Math.abs(eq.Bx * m.uy - eq.By * m.ux), 0, 1e-9, 'equatorial B parallel to axis');
  // 與 0° 的結果旋轉後一致
  const ref = F.fieldAt(F.magnetsFrom({ ...p, angle1: 0, x1: 0, y1: 0 }), 3, 1.5),
    th = (angle * Math.PI) / 180,
    px = 1 + 3 * Math.cos(th) - 1.5 * Math.sin(th),
    py = -2 + 3 * Math.sin(th) + 1.5 * Math.cos(th),
    got = F.fieldAt([m], px, py);
  close(got.Bx, ref.Bx * Math.cos(th) - ref.By * Math.sin(th), 1e-9, 'rotated Bx');
  close(got.By, ref.Bx * Math.sin(th) + ref.By * Math.cos(th), 1e-9, 'rotated By');
  cases++;
}

// 6. 疊加：兩磁鐵的場 = 各自場相加；N 對 N 時中點 |B| ≈ 0，N 對 S 時中點 B 由 N 指向 S。
{
  const attract = { ...base, count: 2, shape1: 0, shape2: 0, x1: -4.5, y1: 0, angle1: 0, x2: 4.5, y2: 0, angle2: 0, Br1: 1.2, Br2: 1.2 },
    repel = { ...attract, angle2: 180 },
    ma = F.magnetsFrom(attract),
    mr = F.magnetsFrom(repel);
  const sum = F.fieldAt(ma, 0.7, 2.3),
    a0 = F.fieldAt([ma[0]], 0.7, 2.3),
    a1 = F.fieldAt([ma[1]], 0.7, 2.3);
  close(sum.Bx, a0.Bx + a1.Bx, 1e-12, 'superposition Bx');
  close(sum.By, a0.By + a1.By, 1e-12, 'superposition By');
  const midA = F.fieldAt(ma, 0, 0),
    midR = F.fieldAt(mr, 0, 0);
  assert.ok(midA.Bx > 0.05, 'N facing S: gap field points from N (left) to S (right)');
  assert.ok(midR.B < 1e-12, 'N facing N: midpoint field vanishes by symmetry');
  cases += 2;
}

// 7. 磁力線：沿 B 方向追蹤，單一磁鐵的線全部閉合（或離開視窗）且穿過磁鐵內部時由 S 指向 N；
//    條數隨剩磁增加；兩磁鐵共用的線不重複。
for (const shape of [0, 1]) {
  const p = { ...base, count: 1, shape1: shape, x1: 0, y1: 0, angle1: 0, Br1: 1.2, density: 10 },
    sim = def.build(p),
    [m] = sim.magnets;
  assert.ok(sim.lines.length >= 4, 'enough field lines');
  for (const line of sim.lines) {
    const pts = line.points;
    if (line.closed) close(Math.hypot(pts[0][0] - pts.at(-1)[0], pts[0][1] - pts.at(-1)[1]), 0, 0.6, 'closed loop returns');
    // 每段方向和該處 B 同向
    for (let i = 1; i < pts.length; i += 7) {
      const mid = [(pts[i][0] + pts[i - 1][0]) / 2, (pts[i][1] + pts[i - 1][1]) / 2],
        f = sim.field(...mid),
        d = [pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]];
      if (f.B > 0 && Math.hypot(...d) > 1e-6) assert.ok(d[0] * f.Bx + d[1] * f.By > 0, 'line follows +B');
    }
    // 穿過中央剖面處沿 +x（S→N）
    for (let i = 1; i < pts.length; i++)
      if (pts[i - 1][0] < 0 !== pts[i][0] < 0 && Math.abs(pts[i][1]) < m.a) assert.ok(pts[i][0] > pts[i - 1][0], 'inside S→N');
  }
  const closedFraction = sim.lines.filter(l => l.closed).length / sim.lines.length;
  assert.ok(closedFraction > 0.3, 'many loops close inside the window');
  const weak = def.build({ ...p, Br1: 0.4 });
  assert.ok(weak.lines.length < sim.lines.length, 'weaker magnet → fewer lines');
  cases++;
}
{
  // 等通量起點：條數 ≈ 通量 / 單位通量
  const p = { ...base, count: 1, shape1: 0, x1: 0, y1: 0, angle1: 0, Br1: 1.2, density: 12 },
    sim = def.build(p);
  close(sim.lines.length, 12, 1, 'reference bar gets `density` lines');
  const two = def.build({ ...base, count: 2, density: 10 }),
    single = def.build({ ...base, count: 1, density: 10 });
  assert.ok(two.lines.length < 2 * single.lines.length, 'shared lines between attracting magnets are not duplicated');
  cases++;
}

// 8. 磁針：最後停在 B 方向；|B| 越大擺得越快；事件時間合理。
{
  const p = { ...base, count: 1, shape1: 0, x1: 0, y1: 0, angle1: 0, compassX: 0, compassY: 5, needleOffset: 60 },
    sim = def.build(p),
    end = sim.sample(sim.duration);
  close(end.fieldAngle, 180, 0.01, 'equatorial field points −x');
  close(Math.abs(end.deviation), 0, 1, 'needle settles along B');
  close(sim.sample(0).deviation, 60, 1e-9, 'initial offset is measured from B');
  assert.ok(sim.events.length === 1 && sim.events[0].t > 0 && sim.events[0].t < sim.duration, 'settle event');
  const near = def.build({ ...p, compassY: 2.5 }),
    zeroCross = s => {
      for (let t = 0.002; t < 3; t += 0.002) if (Math.abs(s.sample(t).deviation) < 5) return t;
      return Infinity;
    };
  assert.ok(near.sample(0).Bmag > sim.sample(0).Bmag, 'closer is stronger');
  assert.ok(zeroCross(near) < zeroCross(sim), 'stronger field swings the needle faster');
  // 小角度週期：T = 2π/√(ω₀²B/1mT − γ²/4)
  const small = F.needleMotion(sim.sample(0).Bmag / 1e3, 0, 0.05),
    w = Math.sqrt(F.NEEDLE_RATE ** 2 * sim.sample(0).Bmag - F.DAMP ** 2 / 4),
    crossings = [];
  for (let i = 1; i < small.states.length; i++)
    if (small.states[i - 1][0] > 0 && small.states[i][0] <= 0) crossings.push(i * F.DT);
  close(crossings[1] - crossings[0], (2 * Math.PI) / w, 0.01, 'small-angle period');
  cases++;
}

// 8a. 預設偏離 0：t = 0（暫停）時磁針就對準所在處 B，移動磁鐵或磁針後仍對準，不產生靜止事件。
{
  for (const mod of [{}, { x2: 3, y2: 6, angle2: 135 }, { compassX: -7, compassY: 4 }, { count: 3, angle1: 250 }]) {
    const sim = def.build({ ...base, ...mod }),
      s0 = sim.sample(0);
    assert.equal(base.needleOffset, 0, 'default needle offset is 0');
    close(s0.deviation, 0, 1e-9, 'paused needle follows B ' + JSON.stringify(mod));
    close(Math.abs(sim.sample(sim.duration).deviation), 0, 1e-6, 'stays aligned');
    assert.equal(sim.events.length, 0, 'no settle event when already aligned');
  }
  cases++;
}

// 8b. 共用場景拖曳把手：位置、平面座標換算（場景 (x, 0, −y)）與旋轉角
{
  const p = { ...base, count: 2, x1: -4, y1: 2, angle1: 30, compassX: 1.5, compassY: -3 },
    sim = def.build(p),
    [compass, ring1, body1] = sim.dragHandles,
    m = sim.magnets[0];
  assert.equal(sim.dragHandles.length, 1 + 2 * sim.magnets.length, 'compass + ring/body per magnet');
  assert.deepEqual(compass.hit, [1.5, 0.03, 3], 'compass handle at scene (x, h, −y)');
  assert.deepEqual(compass.toParams([2, 0, -4]), { compassX: 2, compassY: 4 }, 'compass plane→params');
  assert.deepEqual(body1.hit, [-4, 0, -2], 'body handle at magnet center');
  assert.equal(body1.extra.length, 2, 'body grabbable along its axis');
  assert.deepEqual(body1.toParams([3, 0, -1]), { x1: 3, y1: 1 }, 'body plane→params');
  const r = m.b + 1.1;
  close(ring1.hit[0], -4 + r * Math.cos(Math.PI / 6), 1e-12, 'ring handle beyond N end (x)');
  close(-ring1.hit[2], 2 + r * Math.sin(Math.PI / 6), 1e-12, 'ring handle beyond N end (y)');
  close(ring1.toParams(ring1.hit).angle1, 30, 1e-9, 'ring at its own spot keeps angle');
  close(ring1.toParams([-4, 0, -(2 - 5)]).angle1, 270, 1e-9, 'ring dragged to −y gives 270°');
  for (const h of sim.dragHandles) assert.deepEqual(h.plane.normal, [0, 1, 0], 'drag on horizontal plane');
  cases++;
}

// 9. 參數與回傳讀值
assert.ok(def.params.length >= 18 && def.metrics.length === 3, 'params/metrics');
for (const p of def.params.filter(q => /^(shape|x|y|angle|Br)\d$/.test(q.id))) assert.ok(p.preservePlayback, p.id + ' keeps playback when dragged');
const sim = def.build(base),
  s = sim.sample(1);
for (const key of ['Bmag', 'fieldAngle', 'needleAngle', 'deviation', 'theta'])
  assert.ok(Number.isFinite(s[key]), key + ' finite');
assert.ok(sim.filings.length > 1500 && sim.grid.length === 1600 && sim.arrows.length === 169, 'visual layers');
cases++;

console.log(
  `PASS magnet-field-lines: on-axis exact, far-field dipole, div B = 0, Biot–Savart cross-check, rotation, superposition/null point, closed S→N lines with flux seeding, needle settling and period (${cases} cases)`
);
