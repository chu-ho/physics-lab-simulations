'use strict';
// 衝量與 F–t 圖：以獨立 RK4 積分 m ẍ = −(kx + cẋ)（F ≥ 0 單向接觸）比對接觸時間、分離速度與峰值；
// 以 Simpson 數值積分感測器讀數 F(t) 驗證 ∫F dt = m(v₀ − v_f)；無阻尼極限 t = π√(m/k)、F_max = v₀√(km)；
// 恢復係數隨阻尼單調下降、衝量與 k 無關；能量收支；縮放律；端點有限。
const assert = require('node:assert/strict');
const M = require('../mechanics-models.js');
require('../models/impulse-ft.js');
const def = M.defs.find(d => d.id === 'impulse-ft');
const base = M.defaults(def);
const run = o => def.build({ ...base, ...o });
const near = (a, b, tol, what = '') =>
  assert.ok(Math.abs(a - b) <= tol * Math.max(1e-9, Math.abs(b)), `${what}: ${a} ≠ ${b}`);
const { T_IN, T_OUT, DURATION } = M.ImpulseFt;
let cases = 0;

// 獨立 RK4：從接觸開始積分，直到感測器讀數 kx + cẋ 由正變負（線性內插分離時刻）
function rk4Collision(m, k, zeta, v0, dt) {
  const c = 2 * zeta * Math.sqrt(k * m),
    f = s => [s[1], -(k * s[0] + c * s[1]) / m];
  let s = [0, v0],
    t = 0,
    peak = c * v0,
    peakT = 0;
  for (let i = 0; i < 1e7; i++) {
    const k1 = f(s),
      k2 = f([s[0] + (dt / 2) * k1[0], s[1] + (dt / 2) * k1[1]]),
      k3 = f([s[0] + (dt / 2) * k2[0], s[1] + (dt / 2) * k2[1]]),
      k4 = f([s[0] + dt * k3[0], s[1] + dt * k3[1]]);
    const n = [s[0] + (dt / 6) * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]), s[1] + (dt / 6) * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1])];
    const F0 = k * s[0] + c * s[1],
      F1 = k * n[0] + c * n[1];
    if (F1 < 0 && i > 0) {
      const a = F0 / (F0 - F1);
      return { ts: t + a * dt, v: s[1] + a * (n[1] - s[1]), peak, peakT };
    }
    s = n;
    t += dt;
    if (F1 > peak) {
      peak = F1;
      peakT = t;
    }
  }
  throw new Error('no separation');
}

// 1. 與 RK4 比對（接觸時間、分離速度、峰值）
for (const [m, k, zeta, v0] of [
  [0.5, 150, 0.1, 0.6],
  [0.2, 2000, 0, 1],
  [1, 100, 0.3, 0.2],
  [0.75, 800, 0.45, 0.85],
  [0.3, 400, 0.6, 0.5]
]) {
  const sim = run({ m, k, zeta, v0 }),
    h = sim.hit,
    ref = rk4Collision(m, k, zeta, v0, h.ts / 20000);
  near(h.ts, ref.ts, 1e-4, 'contact time');
  near(h.vSep, ref.v, 1e-4, 'separation velocity');
  near(h.peak, ref.peak, 1e-4, 'peak force');
  // 模型取樣與分離後速度一致
  near(sim.sample(DURATION).velocity, ref.v, 1e-4, 'final velocity');
  cases++;
}

// 2. ∫F dt（對感測器讀數做 Simpson 積分，用實際時間）= m(v₀ − v_f) = 曲線下面積，也等於 −Δp
for (const [m, k, zeta, v0] of [
  [0.5, 150, 0.1, 0.6],
  [0.2, 2000, 0, 1],
  [1, 300, 0.5, 0.4],
  [0.65, 1200, 0.25, 0.95]
]) {
  const sim = run({ m, k, zeta, v0 }),
    N = 4000;
  let J = 0;
  for (let i = 0; i <= N; i++) {
    const w = i === 0 || i === N ? 1 : i % 2 ? 4 : 2,
      s = sim.sample(T_IN + ((T_OUT - T_IN) * i) / N);
    J += w * s.force;
  }
  J *= sim.hit.ts / (3 * N);
  const end = sim.sample(DURATION);
  near(J, m * (v0 - end.velocity), 2e-4, 'impulse integral');
  near(end.impulse, J, 2e-4, 'impulse readout');
  near(end.deltaP, -J, 2e-4, 'momentum change');
  // 比較圖（positionPlot，橫軸 ms）的面積也是同一衝量
  let Jplot = 0;
  const ms = sim.positionPlot.max,
    n2 = 20000;
  for (let i = 0; i < n2; i++) Jplot += sim.positionPlot.series[0].value(((i + 0.5) * ms) / n2) * (ms / n2 / 1000);
  near(Jplot, J, 2e-3, 'plot area');
  cases++;
}

// 3. 無阻尼極限：t = π√(m/k)、F_max = v₀√(km)、e = 1、J = 2mv₀；峰值在一半接觸時間
for (const [m, k, v0] of [
  [0.2, 100, 0.2],
  [1, 2000, 1],
  [0.5, 600, 0.7]
]) {
  const h = run({ m, k, v0, zeta: 0 }).hit;
  near(h.ts, Math.PI * Math.sqrt(m / k), 1e-12, 'undamped contact');
  near(h.peak, v0 * Math.sqrt(k * m), 1e-6, 'undamped peak');
  near(h.restitution, 1, 1e-12, 'elastic');
  near(h.impulse, 2 * m * v0, 1e-12, 'elastic impulse');
  near(h.tPeak, h.ts / 2, 1e-5, 'peak at half');
  cases++;
}

// 4. 軟／硬緩衝器：同 ζ 時衝量與 e 不隨 k 改變；峰值 ∝ √k、接觸時間 ∝ 1/√k
for (const zeta of [0, 0.2, 0.4]) {
  const soft = run({ k: 100, zeta }).hit,
    hard = run({ k: 1600, zeta }).hit;
  near(soft.impulse, hard.impulse, 1e-12, 'same impulse');
  near(soft.restitution, hard.restitution, 1e-12, 'same e');
  near(soft.ts / hard.ts, 4, 1e-9, 'time scaling');
  near(hard.peak / soft.peak, 4, 1e-6, 'peak scaling');
  // 比較圖第二條曲線就是比較用緩衝器
  const sim = run({ k: 100, kCompare: 1600, zeta });
  near(sim.other.ts, hard.ts, 1e-12, 'compare buffer');
  cases++;
}

// 5. 恢復係數隨阻尼單調下降；與 RK4 獨立得到的 −v_f/v₀ 一致；e 只與 ζ 有關（不隨 m、v₀）
let previous = 1.0000001;
for (let zeta = 0; zeta <= 0.6001; zeta += 0.05) {
  const e = run({ zeta }).hit.restitution;
  assert.ok(e < previous, `e decreasing at ζ=${zeta}`);
  previous = e;
  const ref = rk4Collision(0.4, 500, zeta, 0.9, 1e-6);
  near(e, -ref.v / 0.9, 1e-4, 'e vs RK4');
  near(run({ zeta, m: 0.9, v0: 0.3 }).hit.restitution, e, 1e-12, 'e independent of m, v0');
  cases++;
}

// 6. 能量收支：任一時刻 動能 + 彈簧位能 + 阻尼消耗 = ½mv₀²；阻尼器 ∫cv²dt + 分離時彈簧能 = ½mv₀²(1 − e²)
for (const [m, k, zeta, v0] of [
  [0.5, 150, 0.1, 0.6],
  [0.9, 900, 0.35, 0.3],
  [0.2, 2000, 0.6, 1]
]) {
  const sim = run({ m, k, zeta, v0 }),
    Ki = 0.5 * m * v0 * v0;
  for (const t of [0, 2, 3.5, 5, 6, 8.9, 10, 12]) {
    const s = sim.sample(t);
    near(s.kinetic + s.springEnergy + s.dissipated, Ki, 1e-9, 'energy sum');
  }
  const h = sim.hit;
  // 接觸中段：阻尼消耗讀值 = 由取樣速度數值積分 ∫c v² dt
  const tMid = 6,
    n = 4000,
    c = 2 * zeta * Math.sqrt(k * m),
    tauMid = ((tMid - T_IN) / (T_OUT - T_IN)) * h.ts;
  let W = 0;
  for (let i = 0; i <= n; i++) {
    const w = i === 0 || i === n ? 1 : i % 2 ? 4 : 2,
      v = sim.sample(T_IN + ((tMid - T_IN) * i) / n).velocity;
    W += w * c * v * v;
  }
  W *= tauMid / (3 * n);
  near(sim.sample(tMid).dissipated, W, 1e-6, 'damper work so far');
  near(h.damp + 0.5 * k * h.xSep ** 2, Ki * (1 - h.restitution ** 2), 1e-6, 'energy budget');
  // 分離後彈簧端單調回復，不會拉住滑車
  let prev = Infinity;
  for (let t = T_OUT; t <= DURATION; t += 0.25) {
    const c = sim.sample(t).compressionMm;
    assert.ok(c <= prev + 1e-12);
    prev = c;
    assert.equal(sim.sample(t).force, 0);
  }
  cases++;
}

// 7. 單向接觸、事件順序、離開距離 = e × 接近距離、端點組合全部有限
for (const m of [0.2, 1])
  for (const v0 of [0.2, 1])
    for (const k of [100, 2000])
      for (const zeta of [0, 0.6])
        for (const kCompare of [100, 2000]) {
          const sim = run({ m, v0, k, zeta, kCompare });
          for (let i = 1; i < sim.events.length; i++) assert.ok(sim.events[i].t >= sim.events[i - 1].t);
          for (let i = 0; i <= 120; i++) {
            const s = sim.sample((DURATION * i) / 120);
            assert.ok(s.force >= 0);
            for (const key of ['x', 'y', 'z', 'vx', 'vy', 'vz', 'fx', 'fy', 'fz', ...def.metrics.map(q => q.key), ...def.plotMetrics.map(q => q.key)])
              assert.ok(Number.isFinite(s[key]), key);
            assert.ok(s.x >= sim.bounds.min[0] && s.x <= sim.bounds.max[0], 'cart inside bounds');
          }
          // 最大壓縮小於彈簧自然長
          assert.ok(sim.hit.state(sim.hit.ts / 2).x < M.ImpulseFt.SPRING);
          const a = sim.sample(T_IN).x - sim.sample(0).x,
            b = sim.sample(T_OUT).x - sim.sample(DURATION).x;
          near(b, sim.hit.restitution * a, 1e-9, 'retreat distance');
          cases++;
        }
// 8. 量綱縮放：v₀ 加倍 ⇒ 衝量、峰值加倍，接觸時間不變
const one = run({}).hit,
  two = run({ v0: 2 * base.v0 }).hit;
near(two.impulse, 2 * one.impulse, 1e-12, 'impulse ∝ v0');
near(two.peak, 2 * one.peak, 1e-6, 'peak ∝ v0');
near(two.ts, one.ts, 1e-12, 'time independent of v0');
assert.ok(def.metrics.length <= 3);
for (const p of def.params) assert.ok(Number.isInteger(Math.round(((p.value - p.min) / p.step) * 1e9) / 1e9) && p.value >= p.min && p.value <= p.max);
const t0 = performance.now();
run({});
const ms = performance.now() - t0;
console.log(
  `PASS impulse-ft: RK4 contact/separation/peak match, Simpson ∫F dt = Δp, undamped π√(m/k) & v0√(km), soft-vs-hard same impulse, e(ζ) monotone, energy budget, endpoints finite (${cases} cases, build ${ms.toFixed(1)} ms)`
);
