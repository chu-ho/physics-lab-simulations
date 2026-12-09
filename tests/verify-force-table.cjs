'use strict';
// 力桌：平衡時向量和為零、餘弦定理、拉密（正弦）定理、旋轉／鏡射／交換對稱、自動模式小環回中央、
// 自訂模式偏離時小環朝合力方向移動並停在插銷邊（與獨立的靜力平衡搜尋比對）、端點有限。
const assert = require('node:assert/strict');
const M = require('../mechanics-models.js');
require('../models/force-table.js');
const def = M.defs.find(d => d.id === 'force-table');
const FT = M.ForceTable;
const base = M.defaults(def);
const run = o => def.build({ ...base, ...o });
const near = (a, b, tol, msg = '') => assert.ok(Math.abs(a - b) <= tol, `${msg} ${a} ≠ ${b} (tol ${tol})`);
const g = M.helpers.G;
const N = m => (m / 1000) * g;
const rad = d => (d * Math.PI) / 180;
const angDiff = (a, b) => Math.abs(((a - b + 540) % 360) - 180);
let cases = 0;

// 1–3. 平衡力：分量和為零、餘弦定理、拉密定理
for (const m1 of [20, 130, 500])
  for (const m2 of [20, 260, 500])
    for (const th1 of [0, 37, 200, 359])
      for (const th2 of [0, 90, 151, 300]) {
        const f1 = { F: N(m1), theta: th1 },
          f2 = { F: N(m2), theta: th2 },
          eq = FT.equilibrant(f1, f2);
        const sx = f1.F * Math.cos(rad(th1)) + f2.F * Math.cos(rad(th2)) + eq.F * Math.cos(rad(eq.theta)),
          sy = f1.F * Math.sin(rad(th1)) + f2.F * Math.sin(rad(th2)) + eq.F * Math.sin(rad(eq.theta));
        near(sx, 0, 1e-12, 'sum x');
        near(sy, 0, 1e-12, 'sum y');
        near(eq.F ** 2, f1.F ** 2 + f2.F ** 2 + 2 * f1.F * f2.F * Math.cos(rad(th2 - th1)), 1e-12, 'cosine law');
        near(eq.mass, eq.F / g, 1e-15);
        // 拉密：每力 / sin(另兩力夾角) 相等（排除共線）
        const a23 = rad(angDiff(th2, eq.theta)),
          a31 = rad(angDiff(eq.theta, th1)),
          a12 = rad(angDiff(th1, th2));
        if (Math.min(Math.sin(a23), Math.sin(a31), Math.sin(a12)) > 1e-3) {
          const k1 = f1.F / Math.sin(a23),
            k2 = f2.F / Math.sin(a31),
            k3 = eq.F / Math.sin(a12);
          near(k1, k2, 1e-9 * k1, 'Lami 1-2');
          near(k1, k3, 1e-9 * k1, 'Lami 1-3');
        }
        // 4. 對稱：旋轉 δ ⇒ θ₃ + δ；鏡射 θ → −θ ⇒ θ₃ → −θ₃；交換兩力不變
        for (const delta of [17, 90, 233]) {
          const r = FT.equilibrant({ F: f1.F, theta: th1 + delta }, { F: f2.F, theta: th2 + delta });
          near(r.F, eq.F, 1e-12);
          if (eq.F > 1e-9) near(angDiff(r.theta, eq.theta + delta), 0, 1e-8);
        }
        const mir = FT.equilibrant({ F: f1.F, theta: 360 - th1 }, { F: f2.F, theta: 360 - th2 });
        near(mir.F, eq.F, 1e-12);
        if (eq.F > 1e-9) near(angDiff(mir.theta, -eq.theta), 0, 1e-8);
        const sw = FT.equilibrant(f2, f1);
        near(sw.F, eq.F, 1e-15);
        cases++;
      }
// 已知例：200 g @0°、150 g @90° ⇒ 250 g @216.87°；等大夾 120° ⇒ 平衡力同大小
{
  const eq = FT.equilibrant({ F: N(200), theta: 0 }, { F: N(150), theta: 90 });
  near(eq.mass * 1000, 250, 1e-9);
  near(eq.theta, 180 + (Math.atan2(150, 200) * 180) / Math.PI, 1e-9);
  const e2 = FT.equilibrant({ F: 1, theta: 10 }, { F: 1, theta: 130 });
  near(e2.F, 1, 1e-12);
  near(e2.theta, 250, 1e-9);
  // 夾角 0 → F1+F2，夾角 180 → |F1−F2|
  near(FT.equilibrant({ F: 2, theta: 40 }, { F: 3, theta: 40 }).F, 5, 1e-12);
  near(FT.equilibrant({ F: 2, theta: 40 }, { F: 3, theta: 220 }).F, 1, 1e-12);
}

// 5. 自動模式：掛平衡力前小環被兩力拉到插銷邊、偏向兩力合力方向；掛上後回到中央，ΣF = 0
for (const [m1, th1, m2, th2] of [
  [200, 0, 150, 90],
  [500, 30, 100, 300],
  [120, 170, 340, 45],
  [300, 0, 300, 180]
]) {
  const sim = run({ mode: 0, m1, th1, m2, th2 });
  const before = sim.sample(FT.T_ADD - 0.01),
    end = sim.sample(FT.DURATION);
  if (sim.net12.F > 0.05) {
    near(before.offset, FT.R_MAX * 1000, 1e-6, 'at pin');
    assert.ok(angDiff((Math.atan2(before.ringY, before.ringX) * 180) / Math.PI, sim.net12.theta) < 3, 'toward resultant');
    assert.ok(before.pinForce > 0);
  } else near(before.offset, 0, 1e-9, 'collinear balanced pair');
  assert.ok(end.offset < 1e-2, 'returns to centre: ' + end.offset);
  assert.ok(end.offset < before.offset || before.offset < 1e-9);
  near(end.netF, 0, 1e-12);
  assert.ok(end.stringNet < 1e-3);
  assert.ok(sim.endLabel.includes('回到中央'));
  near(end.F3, sim.equilibrant.F, 1e-15);
  cases++;
}

// 6. 自訂模式：完全平衡時小環不動；偏離時初期位移平行於合力，最後停在插銷邊、切向力為零
{
  const bal = run({ mode: 1, m1: 200, th1: 0, m2: 200, th2: 120, m3: 200, th3: 240 });
  near(bal.net3.F, 0, 1e-12);
  for (const t of [0, 1, 4, 8]) near(bal.sample(t).offset, 0, 1e-9);
  cases++;
}
// 獨立靜力：在半徑 R_MAX 的圓上找繩拉力切向分量為零、徑向向外（壓插銷）的穩定點
function restAngle(forces) {
  const tangential = phi => {
    const x = FT.R_MAX * Math.cos(phi),
      y = FT.R_MAX * Math.sin(phi);
    let fx = 0,
      fy = 0;
    for (const f of forces) {
      const dx = FT.R * Math.cos(rad(f.theta)) - x,
        dy = FT.R * Math.sin(rad(f.theta)) - y,
        d = Math.hypot(dx, dy);
      fx += (f.F * dx) / d;
      fy += (f.F * dy) / d;
    }
    return { t: -fx * Math.sin(phi) + fy * Math.cos(phi), r: fx * Math.cos(phi) + fy * Math.sin(phi) };
  };
  const roots = [];
  const n = 3600;
  for (let i = 0; i < n; i++) {
    let a = (2 * Math.PI * i) / n,
      b = (2 * Math.PI * (i + 1)) / n;
    let fa = tangential(a).t;
    // 穩定點：切向力由正變負（往回推）
    if (fa > 0 && tangential(b).t <= 0) {
      for (let k = 0; k < 60; k++) {
        const m = (a + b) / 2;
        if (tangential(m).t > 0) a = m;
        else b = m;
      }
      if (tangential(a).r > 0) roots.push((a * 180) / Math.PI);
    }
  }
  return roots;
}
for (const [m1, th1, m2, th2, m3, th3] of [
  [200, 0, 150, 90, 250, 210],
  [200, 0, 150, 90, 250, 227],
  [300, 45, 300, 135, 100, 270],
  [500, 0, 20, 90, 300, 180],
  [100, 300, 400, 10, 380, 160]
]) {
  const sim = run({ mode: 1, m1, th1, m2, th2, m3, th3 });
  assert.ok(sim.net3.F > 0.02);
  // 初期：位移方向與名目合力（由中心算）一致（等效質量各向同性 ⇒ 初加速度平行合力）
  const early = sim.sample(0.03);
  assert.ok(early.offset > 0 && early.offset < FT.R_MAX * 1000);
  assert.ok(angDiff((Math.atan2(early.ringY, early.ringX) * 180) / Math.PI, sim.net3.theta) < 0.5, 'early direction');
  // 小環到插銷邊後的速度方向分量與合力同向
  const end = sim.sample(FT.DURATION);
  near(end.offset, FT.R_MAX * 1000, 1e-6, 'rests on pin');
  assert.ok(end.pinForce > 0);
  const phi = (Math.atan2(end.ringY, end.ringX) * 180) / Math.PI;
  const roots = restAngle(sim.forces);
  assert.ok(roots.some(r => angDiff(r, phi) < 0.2), `rest angle ${phi} vs ${roots}`);
  // 停靠點偏向合力方向；偏 1 cm 時繩方向改變約 3°，合力小時停靠角可差數度
  assert.ok(angDiff(phi, sim.net3.theta) < 10, 'rest near resultant direction');
  // 停止時實際繩拉力合力 = 插銷正向力（徑向）
  near(end.stringNet, end.pinForce, 1e-3 * Math.max(1, end.pinForce));
  cases++;
}

// 7. 參數端點組合全部有限
const keys = [...def.metrics, ...def.plotMetrics].map(m => m.key).concat(['x', 'y', 'z', 'vx', 'vy', 'vz', 'fx', 'fy', 'fz']);
const combos = def.params.reduce((acc, p) => acc.flatMap(a => [p.min, p.max].map(v => [...a, v])), [[]]);
let worst = 0;
for (const combo of combos) {
  const p = Object.fromEntries(def.params.map((q, i) => [q.id, combo[i]]));
  const t0 = performance.now();
  const sim = def.build(p);
  worst = Math.max(worst, performance.now() - t0);
  for (let i = 0; i <= 20; i++) {
    const s = sim.sample((sim.duration * i) / 20);
    for (const key of keys) assert.ok(Number.isFinite(s[key]), key + JSON.stringify(p));
    assert.ok(s.offset <= FT.R_MAX * 1000 + 1e-9);
  }
  cases++;
}
assert.ok(def.metrics.length <= 3);
for (const p of def.params) near((p.value - p.min) / p.step, Math.round((p.value - p.min) / p.step), 1e-7);
console.log(
  `PASS force-table: zero vector sum, cosine law, Lami/sine law, rotation/mirror/swap symmetry, auto mode returns to centre, manual imbalance moves along resultant & rests at independent static angle, finite corners (${cases} cases, build ≤ ${worst.toFixed(1)} ms)`
);
