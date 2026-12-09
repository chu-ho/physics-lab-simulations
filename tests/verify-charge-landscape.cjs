'use strict';
// 多電荷電位地形：獨立電位／電場（E = −∇V）、電力線方向、試探電荷 RK4 能量守恆、獨立積分比對、
// 正負試探電荷受力方向、停止事件與所有組合的讀值有限。
const assert = require('node:assert/strict');
const M = require('../mechanics-models.js');
const def = M.defs.find(d => d.id === 'charge-landscape');
const base = M.defaults(def);
const run = o => def.build({ ...base, ...o });
const CL = M.ChargeLandscape;
const K = 8.9875517923e9;
const near = (a, b, tol = 1e-9) => assert.ok(Math.abs(a - b) <= tol * Math.max(1, Math.abs(b)), `${a} ≠ ${b}`);
let cases = 0;

// 1. 電位為各電荷 kQ/r 之和；E = −∇V（中央差分）
for (let config = 0; config <= 4; config++)
  for (const Q of [1, 3, 5]) {
    const sim = run({ config, Q });
    for (const [x, y] of [
      [0.3, 2.1],
      [-3.2, -1.7],
      [4.4, 0.9],
      [0, -0.6]
    ]) {
      const f = sim.at(x, y);
      let V = 0;
      for (const [n, cx, cy] of CL.CONFIGS[config].charges) V += (K * n * Q * 1e-9) / Math.hypot(x - cx, y - cy);
      near(f.V, V, 1e-12);
      const h = 1e-5;
      near(f.Ex, -(sim.at(x + h, y).V - sim.at(x - h, y).V) / (2 * h), 1e-6);
      near(f.Ey, -(sim.at(x, y + h).V - sim.at(x, y - h).V) / (2 * h), 1e-6);
    }
    // 電力線：每條線上電位沿方向單調（順 E 走電位下降）
    for (const line of sim.lines) {
      const pts = line.points.filter(([x, y]) => sim.at(x, y).near > 0.2);
      for (let i = 5; i < pts.length; i += 5) {
        const dV = sim.at(...pts[i]).V - sim.at(...pts[i - 5]).V;
        assert.ok(line.dir > 0 ? dV < 1e-9 : dV > -1e-9, 'field line must run downhill in V');
      }
    }
    cases++;
  }

// 2. 偶極中垂線 V = 0；同號等量中央 E = 0、V > 0
const dip = run({ config: 1 });
near(dip.at(0, 2.3).V, 0, 1e-12);
const same = run({ config: 2 });
assert.ok(same.at(0, 0).E < 1e-9 && same.at(0, 0).V > 0);

// 3. 能量守恆：K + qV 沿軌跡固定（以最大動能為尺度）
for (let config = 0; config <= 4; config++)
  for (const testSign of [-1, 1])
    for (const [startX, startY, speed, angle] of [
      [-1.5, 1.2, 0, 0],
      [2.5, -2, 0.3, 135],
      [0.5, 3.5, 0.12, 270]
    ]) {
      const sim = run({ config, testSign, startX, startY, speed, angle });
      let Kmax = 1e-6;
      for (let i = 0; i < sim.states.length; i++) {
        const s = sim.states[i];
        Kmax = Math.max(Kmax, 0.5 * CL.MASS * (s[2] ** 2 + s[3] ** 2) * 1e9);
      }
      for (let i = 0; i < sim.states.length; i += 50) {
        const q = sim.sample(i * CL.DT);
        assert.ok(Math.abs(q.drift) <= 1e-6 * Kmax + 1e-9, `energy drift ${q.drift} config ${config}`);
        near(q.energyU, sim.testCharge * q.potential * 1e9, 1e-12);
      }
      for (const key of [...def.metrics, ...def.plotMetrics].map(m => m.key))
        for (const t of [0, sim.duration / 2, sim.duration]) assert.ok(Number.isFinite(sim.sample(t)[key]), key);
      cases++;
    }

// 4. 獨立積分（較小步長 Velocity-Verlet）比對位置
{
  const sim = run({ config: 1, startX: 0, startY: 1, speed: 0 });
  const charges = sim.charges,
    q = sim.testCharge,
    m = CL.MASS;
  const acc = (x, y) => {
    let ax = 0,
      ay = 0;
    for (const c of charges) {
      const dx = x - c.x,
        dy = y - c.y,
        r = Math.hypot(dx, dy);
      ax += (K * c.q * q * dx) / (m * r ** 3);
      ay += (K * c.q * q * dy) / (m * r ** 3);
    }
    return [ax, ay];
  };
  let x = 0,
    y = 1,
    vx = 0,
    vy = 0,
    a = acc(x, y);
  const h = 2e-4,
    T = Math.min(4, sim.duration);
  for (let i = 0; i < Math.round(T / h); i++) {
    vx += (h / 2) * a[0];
    vy += (h / 2) * a[1];
    x += h * vx;
    y += h * vy;
    a = acc(x, y);
    vx += (h / 2) * a[0];
    vy += (h / 2) * a[1];
  }
  const s = sim.sample(T);
  near(s.px, x, 1e-5);
  near(s.py, y, 1e-5);
  // 正電荷由偶極中垂線出發，受力朝 +x（由正電荷指向負電荷）
  assert.ok(sim.sample(0).pfx > 0);
  assert.ok(run({ config: 1, startX: 0, startY: 1, testSign: -1 }).sample(0).pfx < 0);
}

// 5. 正試探電荷由靜止釋放必往低電位走；負電荷往高電位走
for (const testSign of [-1, 1]) {
  const sim = run({ config: 4, testSign, startX: 0, startY: 2, speed: 0 });
  const V0 = sim.sample(0).potential,
    V1 = sim.sample(Math.min(2, sim.duration)).potential;
  assert.ok(testSign > 0 ? V1 < V0 : V1 > V0);
}

// 6. 停止事件：直接朝負電荷衝去會撞上；單一正電荷推開正試探電荷會離開視窗
const hit = run({ config: 1, startX: 0, startY: 0.0, testSign: 1, speed: 0 });
assert.equal(hit.outcome, 'hit');
assert.ok(hit.sample(hit.duration).py === 0 && Math.abs(Math.abs(hit.sample(hit.duration).px) - 1.5) <= CL.STOP_R + 1e-9);
assert.ok(hit.events.some(e => e.label.includes('撞上')));
const esc = run({ config: 0, startX: 1, startY: 0, speed: 0.5, angle: 0, Q: 5 });
assert.equal(esc.outcome, 'escape');
for (const p of def.params) assert.ok(p.value >= p.min && p.value <= p.max);
console.log(`PASS charge-landscape: superposed V, E = −∇V, downhill field lines, K+qV conservation, Verlet match, force sign, hit/escape events (${cases} cases)`);
