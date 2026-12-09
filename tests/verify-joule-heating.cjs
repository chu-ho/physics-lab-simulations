'use strict';
// 焦耳定律量熱：解析指數解對照獨立 RK4 積分；無散熱時 ΔT = I²Rt/(mc+C)、推算比熱 = 4186、J = 4.186；
// 能量收支（電能 = 吸熱 + 以數值積分求得的散熱）；I 加倍初始升溫率 4 倍、R 加倍 2 倍；關閉電流後指數冷卻；端點有限。
const assert = require('node:assert/strict');
const M = require('../mechanics-models.js');
require('../models/joule-heating.js');
const def = M.defs.find(d => d.id === 'joule-heating');
const base = M.defaults(def);
const run = o => def.build({ ...base, ...o });
const near = (a, b, tol = 1e-9, msg = '') =>
  assert.ok(Math.abs(a - b) <= tol * Math.max(1, Math.abs(b)), `${msg} ${a} ≠ ${b}`);
const c = 4186;
let cases = 0;

// 1. 解析解 vs 獨立 RK4：H dT/dt = P·[t < t關] − k(T − T₀)
function rk4(p, tEnd, n = 20000) {
  const H = p.m * c + p.C,
    P = p.current ** 2 * p.R;
  let T = p.ambient,
    heat = 0; // 散熱累積 ∫k(T − T₀)dt（梯形）
  // 在關閉電流處分段積分，避免步長跨過不連續點
  const pieces = [
    [0, Math.min(tEnd, p.offTime), P],
    [Math.min(tEnd, p.offTime), tEnd, 0]
  ];
  for (const [a, b, source] of pieces) {
    if (b <= a) continue;
    const f = T => (source - p.k * (T - p.ambient)) / H,
      h = (b - a) / n;
    for (let i = 0; i < n; i++) {
      const k1 = f(T),
        k2 = f(T + (h / 2) * k1),
        k3 = f(T + (h / 2) * k2),
        k4 = f(T + h * k3),
        next = T + (h / 6) * (k1 + 2 * k2 + 2 * k3 + k4);
      heat += (h / 2) * p.k * (T - p.ambient + next - p.ambient);
      T = next;
    }
  }
  return { T, heat };
}
for (const current of [0.5, 2, 2.5])
  for (const k of [0, 0.05, 0.5])
    for (const [m, C] of [
      [0.05, 0],
      [0.2, 40],
      [0.5, 200]
    ])
      for (const offTime of [60, 180]) {
        const p = { ...base, current, k, m, C, offTime, R: 7.5 },
          sim = def.build(p);
        for (const tEnd of [30, offTime, 150, 180]) {
          const ref = rk4(p, tEnd),
            s = sim.sample(tEnd);
          near(s.T, ref.T, 1e-6, 'T');
          // 3. 能量收支：電能 = 吸熱 + 散熱（散熱用數值積分，不用模型的差值）
          near(s.electric, s.absorbed + ref.heat, 1e-5, 'energy');
          near(s.lost, ref.heat, 1e-5, 'lost');
          near(s.electric, current * current * 7.5 * Math.min(tEnd, offTime), 1e-12);
        }
        cases++;
      }

// 2. 無散熱：ΔT = I²Rt/(mc+C) 直線；推算 c = 4186、J = 4.186；關閉後溫度不變
for (const [current, R, m, C] of [
  [2, 5, 0.2, 40],
  [0.5, 10, 0.05, 0],
  [2.5, 1, 0.5, 200]
]) {
  const sim = run({ current, R, m, C, k: 0, offTime: 120 });
  for (const t of [1, 30, 90, 120]) {
    const s = sim.sample(t);
    near(s.dT, (current * current * R * t) / (m * c + C), 1e-12);
    near(s.cEstimate, c, 1e-9);
    near(s.jEstimate, 4.186, 1e-12);
    near(s.lost, 0, 1e-9);
  }
  near(sim.sample(180).dT, sim.sample(120).dT, 1e-12);
  near(sim.sample(0).cEstimate, c, 1e-9);
  cases++;
}

// 4. 初始升溫率 ∝ I²R：I 加倍 → 4 倍；R 加倍 → 2 倍（以極短時間的差分量測）
{
  const r = o => run(o).sample(0.01).dT / 0.01;
  near(r({ current: 2.4 }) / r({ current: 1.2 }), 4, 1e-4);
  near(r({ R: 10 }) / r({ R: 5 }), 2, 1e-4);
  near(run({ current: 2.4 }).sample(0).rate / run({ current: 1.2 }).sample(0).rate, 4, 1e-12);
  cases++;
}

// 5. 冷卻：關閉後 ln ΔT 為直線，斜率 −k/H；有散熱時推算比熱偏大、推算值隨時間增大
for (const k of [0.05, 0.3]) {
  const p = { ...base, k, offTime: 60 },
    sim = def.build(p),
    H = p.m * c + p.C,
    a = sim.sample(80).dT,
    b = sim.sample(170).dT;
  near(Math.log(b / a) / 90, -k / H, 1e-9);
  assert.ok(sim.sample(80).rate < 0 && sim.sample(80).power === 0);
  assert.ok(sim.sample(30).cEstimate > c && sim.sample(59).cEstimate > sim.sample(30).cEstimate);
  near(sim.sample(100).cEstimate, sim.sample(60).cEstimate, 1e-12); // 關閉後沿用加熱段的推算
  // 事件：關閉電流
  near(sim.events[0].t, 60, 1e-12);
  cases++;
}
// 長時間趨近穩態 ΔT∞ = P/k
{
  const sim = run({ k: 0.5, m: 0.05, C: 0, offTime: 180 }),
    P = base.current ** 2 * base.R;
  near(sim.sample(180).dT, (P / 0.5) * (1 - Math.exp((-0.5 * 180) / (0.05 * c))), 1e-12);
  assert.ok(sim.sample(180).dT < P / 0.5);
  cases++;
}

// 6. 端點：所有讀值有限
for (const q of def.params)
  for (const v of [q.min, q.max]) {
    const sim = run({ [q.id]: v });
    for (let i = 0; i <= 36; i++) {
      const s = sim.sample((i / 36) * sim.duration);
      for (const key of ['x', 'y', 'z', ...def.metrics.map(m => m.key), ...def.plotMetrics.map(m => m.key)])
        assert.ok(Number.isFinite(s[key]), key);
    }
    cases++;
  }
assert.ok(def.metrics.length <= 3);
const t0 = performance.now();
run({});
const ms = performance.now() - t0;
assert.ok(ms < 300);
console.log(
  `PASS joule-heating: analytic exponential vs RK4, no-loss ΔT=I²Rt/(mc+C) & c/J recovery, energy balance with integrated loss, I×2→rate×4, exponential cooling, endpoints (${cases} cases, build ${ms.toFixed(2)} ms)`
);
