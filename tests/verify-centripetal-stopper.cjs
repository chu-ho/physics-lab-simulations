'use strict';
// 甩橡皮塞：以取樣軌跡的二階差分檢查 m·a = T(沿繩) + mg（合力 = 向心力）、繩長幾何、週期取樣、
// 圓錐角 cosφ = m/M、半徑 L sinφ、縮放律 P ∝ √(mL/M)、M ≫ m 的水平近似、M ≤ m 的安全處理、端點有限。
const assert = require('node:assert/strict');
const M = require('../mechanics-models.js');
require('../models/centripetal-stopper.js');
const def = M.defs.find(d => d.id === 'centripetal-stopper');
const { K, TOP } = M.CentripetalStopper;
const base = M.defaults(def);
const run = o => def.build({ ...base, ...o });
const near = (a, b, tol, msg = '') => assert.ok(Math.abs(a - b) <= tol * Math.max(1e-9, Math.abs(b)), `${msg} ${a} ≠ ${b}`);
const g = 9.81;
let cases = 0;
const pos = (sim, t) => {
  const q = sim.sample(t);
  return [q.x / K, (q.y - TOP) / K, q.z / K]; // 以管口為原點，單位 m
};

// 1. 牛頓第二定律：二階差分加速度 × m = 張力 Mg（指向管口）+ 重力；且合力水平、大小 = mω²r
for (const [m, Mg, L] of [
  [15, 150, 0.6],
  [5, 500, 1],
  [50, 55, 0.2],
  [20, 40, 0.8],
  [30, 300, 0.45]
]) {
  const sim = run({ m, M: Mg, L }),
    S = sim.solution,
    slow = sim.slow;
  for (const frac of [0.13, 0.37, 0.71]) {
    const tp = sim.duration * frac,
      h = 1e-4 * slow;
    const p0 = pos(sim, tp - h),
      p1 = pos(sim, tp),
      p2 = pos(sim, tp + h);
    const acc = p1.map((c, i) => (p2[i] - 2 * c + p0[i]) / ((h / slow) * (h / slow)));
    const len = Math.hypot(...p1);
    near(len, L, 1e-12, 'string length');
    const T = (Mg / 1000) * g,
      force = p1.map(c => (-c / len) * T);
    force[1] -= (m / 1000) * g;
    for (let i = 0; i < 3; i++) assert.ok(Math.abs((m / 1000) * acc[i] - force[i]) < 1e-5 * T, `axis ${i}`);
    assert.ok(Math.abs(force[1]) < 1e-12 * T); // 鉛直合力為零
    near(Math.hypot(force[0], force[2]), S.m * S.omega ** 2 * S.radius, 1e-9, 'centripetal');
  }
  // 圓錐角與半徑（由取樣幾何求）
  const p1 = pos(sim, 0.3 * sim.duration);
  near(Math.acos(-p1[1] / L), Math.acos(m / Mg), 1e-9, 'cone angle');
  near(Math.hypot(p1[0], p1[2]), L * Math.sqrt(1 - (m / Mg) ** 2), 1e-9, 'radius');
  // 週期：取樣位置每隔 P 重複，半週期時位置相反
  const P = 2 * Math.PI * Math.sqrt(((m / 1000) * L) / ((Mg / 1000) * g));
  near(sim.sample(0).period, P, 1e-12);
  const a = pos(sim, 0.2 * slow * P),
    b = pos(sim, 1.2 * slow * P),
    c = pos(sim, 0.7 * slow * P);
  for (let i = 0; i < 3; i += 2) {
    assert.ok(Math.abs(a[i] - b[i]) < 1e-9);
    assert.ok(Math.abs(a[i] + c[i]) < 1e-9);
  }
  near(sim.events.at(-1).t / slow, 10 * P, 1e-12);
  assert.ok(P * slow >= 0.6 - 1e-12);
  cases++;
}

// 2. 縮放律：M ×4 ⇒ P ÷2；L ×4 ⇒ P ×2；m ×4 ⇒ P ×2；圓錐角與 L 無關
const P0 = run({ m: 10, M: 100, L: 0.25 }).solution.period;
near(run({ m: 10, M: 400, L: 0.25 }).solution.period, P0 / 2, 1e-12);
near(run({ m: 10, M: 100, L: 1 }).solution.period, P0 * 2, 1e-12);
near(run({ m: 40, M: 400, L: 0.25 }).solution.period, P0 / 1, 1e-12);
near(run({ m: 40, M: 100, L: 0.25 }).solution.period, P0 * 2, 1e-12);
near(run({ L: 0.2 }).sample(0).coneAngle, run({ L: 1 }).sample(0).coneAngle, 1e-12);
cases++;

// 3. M ≫ m：φ → 90°，課本水平近似 T ≈ mv²/L 誤差 = (m/M)²
{
  const S = run({ m: 5, M: 500, L: 1 }).solution;
  const approx = (S.m * S.speed ** 2) / S.L;
  near(1 - approx / S.T, (5 / 500) ** 2, 1e-9);
  assert.ok(S.phi > (89 * Math.PI) / 180);
  cases++;
}

// 4. M ≤ m：無法轉動，明確提示且所有讀值有限
for (const [m, Mg] of [
  [50, 10],
  [30, 30],
  [20, 15]
]) {
  const sim = run({ m, M: Mg });
  assert.equal(sim.solution.valid, false);
  assert.ok(sim.events[0].label.includes('M ≤ m'));
  for (const t of [0, 1, sim.duration]) {
    const q = sim.sample(t);
    for (const key of ['x', 'y', 'z', ...[...def.metrics, ...def.plotMetrics].map(mm => mm.key)]) assert.ok(Number.isFinite(q[key]), key);
    assert.equal(q.period, 0);
  }
  cases++;
}

// 5. 端點組合
assert.ok(def.metrics.length <= 3);
let slowest = 0;
for (const m of [5, 50])
  for (const Mg of [10, 50, 55, 500])
    for (const L of [0.2, 1]) {
      const t0 = Date.now(),
        sim = run({ m, M: Mg, L });
      slowest = Math.max(slowest, Date.now() - t0);
      assert.ok(sim.duration > 0 && sim.duration <= 180);
      for (let i = 0; i <= 20; i++) {
        const q = sim.sample((sim.duration * i) / 20);
        for (const key of ['x', 'y', 'z', 'vx', 'vz', 'fx', 'fz', ...[...def.metrics, ...def.plotMetrics].map(mm => mm.key)])
          assert.ok(Number.isFinite(q[key]), key);
        const b = sim.bounds;
        for (const [j, key] of ['x', 'y', 'z'].entries()) assert.ok(q[key] >= b.min[j] - 1e-9 && q[key] <= b.max[j] + 1e-9, 'bounds ' + key);
      }
      cases++;
    }
assert.ok(slowest < 300);
console.log(
  `PASS centripetal-stopper: finite-difference m·a = T + mg, string length, cone angle cosφ = m/M, radius L sinφ, sampled period 2π√(mL/Mg), scaling laws, horizontal approximation error (m/M)², M ≤ m safe handling, finite sweep (${cases} cases, slowest build ${slowest} ms)`
);
