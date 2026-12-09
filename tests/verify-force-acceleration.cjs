'use strict';
// 牛頓第二定律 F–a：以取樣位移的二階差分求加速度、兩物體各自的自由體方程、光電閘時間反解、
// 總質量固定時 a ∝ m 精確線性（最小平方截距 0）、近似誤差 m/(M+m)、平衡摩擦與 μ 無關、未平衡時的截距 −μg。
const assert = require('node:assert/strict');
const M = require('../mechanics-models.js');
require('../models/force-acceleration.js');
const def = M.defs.find(d => d.id === 'force-acceleration');
const base = M.defaults(def);
const run = o => def.build({ ...base, ...o });
const near = (a, b, tol, msg = '') => assert.ok(Math.abs(a - b) <= tol * Math.max(1e-9, Math.abs(b)), `${msg} ${a} ≠ ${b}`);
const g = 9.81,
  D = 0.5;
let cases = 0;
const fit = pts => {
  const n = pts.length,
    sx = pts.reduce((a, p) => a + p[0], 0),
    sy = pts.reduce((a, p) => a + p[1], 0),
    sxx = pts.reduce((a, p) => a + p[0] * p[0], 0),
    sxy = pts.reduce((a, p) => a + p[0] * p[1], 0);
  const slope = (n * sxy - sx * sy) / (n * sxx - sx * sx);
  return { slope, icpt: (sy - slope * sx) / n, r: pts.map(p => p[1] - slope * p[0] - (sy - slope * sx) / n) };
};

// 1. 每次量測：取樣位移的二階差分 = a；自由體方程 Ma = T + Mg sinθ − μMg cosθ、ma = mg − T；光電閘時間
for (const o of [{}, { mode: 1 }, { compensate: 0, mu: 0.01 }, { mode: 1, compensate: 0, mu: 0.05, hang: 80 }, { cart: 0.2, piece: 50 }]) {
  const sim = run(o),
    p = { ...base, ...o };
  sim.trials.forEach((r, i) => {
    if (!r.moves) return;
    const t0 = i * sim.slot,
      tm = t0 + 0.5 * r.tGate,
      h = 1e-3;
    const x = t => sim.sample(t).displacement / 100;
    near((x(tm + h) - 2 * x(tm) + x(tm - h)) / (h * h), r.a, 1e-6, 'fd accel');
    near((x(tm + h) - x(tm - h)) / (2 * h), sim.sample(tm).speed, 1e-6, 'fd speed');
    const T = sim.sample(tm).tension,
      th = sim.theta;
    near(r.cart * r.a, T + r.cart * g * Math.sin(th) - p.mu * r.cart * g * Math.cos(th), 1e-9, 'cart FBD');
    near(r.hang * r.a, r.hang * g - T, 1e-9, 'hanger FBD');
    if (p.compensate) near(T, r.cart * r.a, 1e-9, 'T = Ma');
    // 以二分法找位移到 D 的時刻，與事件時間及 a = 2D/t² 比對
    let lo = t0,
      hi = t0 + Math.min(r.tStop, sim.runTime) - 1e-9;
    for (let k = 0; k < 80; k++) {
      const m = (lo + hi) / 2;
      if (x(m) >= D) hi = m;
      else lo = m;
    }
    near(hi - t0, r.tGate, 1e-9, 'gate time');
    near(sim.sample(t0 + r.tGate + 0.01).accelMeasured, r.a, 1e-9);
    near(sim.sample(tm).approxError / 100, (r.hang * g - T) / (r.hang * g), 1e-9, 'approx error');
    if (p.compensate) near(sim.sample(tm).approxError / 100, r.hang / (r.cart + r.hang), 1e-9, 'm/(M+m)');
    cases++;
  });
}

// 2. 模式 0、平衡摩擦：a ∝ mg 精確成正比，斜率 1/(M₀ + 6Δm)、截距 0；與 μ 無關
for (const [cart, piece, mu] of [
  [0.5, 10, 0.02],
  [0.2, 50, 0.1],
  [1, 5, 0],
  [0.75, 25, 0.06]
]) {
  const sim = run({ mode: 0, cart, piece, mu, compensate: 1 });
  const f = fit(sim.trials.map(r => [r.weight, r.a]));
  near(f.slope, 1 / (cart + (6 * piece) / 1000), 1e-9, 'slope');
  assert.ok(Math.abs(f.icpt) < 1e-12);
  f.r.forEach(e => assert.ok(Math.abs(e) < 1e-12));
  const ref = run({ mode: 0, cart, piece, mu: 0, compensate: 1 });
  sim.trials.forEach((r, i) => near(r.a, ref.trials[i].a, 1e-12, 'compensation'));
  // 近似 mg/M 一律高估，且誤差隨 m 增加
  let prev = 0;
  for (const r of sim.trials) {
    const rel = (r.aApprox - r.a) / r.a;
    assert.ok(rel > prev);
    prev = rel;
  }
  cases++;
}

// 3. 模式 0、未平衡摩擦：仍線性但截距 −μg、斜率 (1+μ)/(M₀+6Δm)（滑車上砝碼減少使摩擦變小）
{
  const mu = 0.04,
    sim = run({ mode: 0, compensate: 0, mu, piece: 10 });
  const moving = sim.trials.filter(r => r.moves);
  assert.ok(moving.length >= 3 && moving.length < 6);
  const f = fit(moving.map(r => [r.weight, r.a]));
  near(f.slope, (1 + mu) / (base.cart + 0.06), 1e-9);
  near(f.icpt, -mu * g, 1e-9);
  assert.ok(sim.events[0].label.includes('不動'));
  near(sim.sample(0.5).displacement + 1, 1, 1e-12);
  cases++;
}

// 4. 模式 1：a(M + m) = mg 為定值；a 對 1/M 不是直線（低於近似 mg/M），差異比例 = m/(M+m)
{
  const sim = run({ mode: 1, hang: 60 });
  sim.trials.forEach((r, i) => {
    near(r.cart, base.cart + 0.1 * i, 1e-12);
    near(r.a * (r.cart + r.hang), 0.06 * g, 1e-12);
    near(1 - r.a / r.aApprox, r.hang / (r.cart + r.hang), 1e-12);
  });
  const f = fit(sim.trials.map(r => [r.axis, r.a]));
  assert.ok(f.r.some(e => Math.abs(e) > 1e-5));
  cases++;
}

// 5. 端點組合：所有讀值有限、時長合理、metrics ≤ 3、build 耗時
assert.ok(def.metrics.length <= 3);
let slowest = 0;
for (const mode of [0, 1])
  for (const cart of [0.2, 1])
    for (const piece of [5, 50])
      for (const hang of [10, 100])
        for (const mu of [0, 0.1])
          for (const compensate of [0, 1]) {
            const t0 = Date.now(),
              sim = run({ mode, cart, piece, hang, mu, compensate });
            slowest = Math.max(slowest, Date.now() - t0);
            assert.ok(sim.duration > 0 && sim.duration <= 180);
            for (let i = 0; i <= 30; i++) {
              const q = sim.sample((sim.duration * i) / 30);
              for (const key of ['x', 'y', 'z', 'vx', 'vy', 'fx', 'fy', ...[...def.metrics, ...def.plotMetrics].map(m => m.key)])
                assert.ok(Number.isFinite(q[key]), key);
              assert.ok(q.displacement <= 58 + 1e-9);
            }
            cases++;
          }
assert.ok(slowest < 300);
console.log(
  `PASS force-acceleration: finite-difference a, two free-body equations, gate time 2D/t², exact a∝m at fixed total mass, approx error m/(M+m), friction compensation, −μg intercept, mode-1 a(M+m)=mg, finite sweep (${cases} cases, slowest build ${slowest} ms)`
);
