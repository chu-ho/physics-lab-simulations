'use strict';
// 水波槽：色散關係（獨立二分法與淺水／深水極限）、反射方向由場的相位梯度量測並與入射角比較、硬壁法向斜率為零、
// 折射波向量量測驗證司乃耳定律與 |k₂|、單狹縫遠場由次波和掃描第一暗紋 sinθ = λ/a、a ≫ λ 幾乎直進、惠更斯包絡、波前位置。
const assert = require('node:assert/strict');
const M = require('../mechanics-models.js');
require('../models/ripple-tank.js');
const def = M.defs.find(d => d.id === 'ripple-tank');
const base = M.defaults(def);
const R = M.RippleTank;
const run = o => def.build({ ...base, ...o });
const near = (a, b, tol, msg = '') => assert.ok(Math.abs(a - b) <= tol, `${msg}: ${a} vs ${b}`);
let cases = 0;

// 獨立的色散求根：k ∈ [0, k_d / tanh(k_d h)] 二分（k_d = ω²/g）
function kBisect(omega, h) {
  const g = 9.81,
    kd = (omega * omega) / g;
  let lo = 0,
    hi = kd / Math.tanh(kd * h);
  for (let i = 0; i < 200; i++) {
    const mid = (lo + hi) / 2;
    if (g * mid * Math.tanh(mid * h) < omega * omega) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}
// 1. 色散關係
for (const f of [3, 6, 10])
  for (const h1 of [0.5, 1, 2]) {
    const sim = run({ f, h1, mode: 1, h2: 0.1 }),
      c = sim.ripple,
      w = 2 * Math.PI * f;
    near(c.k1, kBisect(w, h1 / 100), 1e-9 * c.k1, 'k1');
    near(c.k2, kBisect(w, 0.001), 1e-9 * c.k2, 'k2');
    near(sim.sample(0).speed1, (100 * w) / kBisect(w, h1 / 100), 1e-9, 'v = ω/k');
    near(sim.sample(0).lambda1 / 100, sim.sample(0).speed1 / 100 / f, 1e-12, 'v = fλ');
    cases++;
  }
{
  const w = 2 * Math.PI * 1; // 長波：kh ≪ 1 時 v → √(gh)
  near(w / R.waveNumber(w, 0.001), Math.sqrt(9.81 * 0.001), 1e-3 * Math.sqrt(9.81 * 0.001), 'shallow limit');
  const w2 = 2 * Math.PI * 10; // 深水：v → g/ω
  near(w2 / R.waveNumber(w2, 1), 9.81 / w2, 1e-9, 'deep limit');
  assert.ok(R.waveNumber(2 * Math.PI * 6, 0.003) > R.waveNumber(2 * Math.PI * 6, 0.01), 'shallower is slower');
}

// 由場在兩個時刻的值求複振幅 C（η = Re[C e^{−iωt}]），再以相位的有限差分求波向量
function complexAmp(fn, x, z, tp, omega) {
  const T = (2 * Math.PI) / omega,
    a = fn(x, z, tp),
    b = fn(x, z, tp + T / 4),
    c0 = Math.cos(omega * tp),
    s0 = Math.sin(omega * tp);
  // a = Re cos + Im sin；b = −Re sin + Im cos（ωT/4 = π/2）
  return [a * c0 - b * s0, a * s0 + b * c0];
}
function waveVector(fn, x, z, tp, omega, k) {
  const h = 1e-3 / k,
    ph = (dx, dz) => {
      const C = complexAmp(fn, x + dx, z + dz, tp, omega);
      return Math.atan2(C[1], C[0]);
    },
    wrap = d => Math.atan2(Math.sin(d), Math.cos(d));
  return [wrap(ph(h, 0) - ph(-h, 0)) / (2 * h), wrap(ph(0, h) - ph(0, -h)) / (2 * h)];
}

// 2. 反射：反射波 = 總場 − 入射平面波；量測的反射方向與法線夾角 = 入射角；|k| 不變；硬壁 ∂η/∂n = 0
for (const angle of [0, 15, 30, 45, 60])
  for (const f of [4, 8]) {
    const sim = run({ mode: 0, angle, f }),
      c = sim.ripple,
      tp = sim.duration / R.SLOW - 0.5 / f,
      n = [-Math.cos((angle * Math.PI) / 180), Math.sin((angle * Math.PI) / 180)],
      inc = (x, z, t) => Math.cos(c.k1 * (x - R.X0) - c.omega * t),
      refl = (x, z, t) => c.field(x, z, t) - inc(x, z, t),
      P = [R.BARRIER_X + 0.03 * n[0], 0.03 * n[1]];
    const k = waveVector(refl, P[0], P[1], tp, c.omega, c.k1),
      km = Math.hypot(k[0], k[1]);
    near(km, c.k1, 1e-4 * c.k1, 'reflected |k|');
    const reflAngle = (Math.acos((k[0] * n[0] + k[1] * n[1]) / km) * 180) / Math.PI;
    near(reflAngle, angle, 1e-3, 'reflection angle');
    near(sim.sample(0).keyAngle, angle, 1e-9, 'readout');
    // 障礙物上法向斜率為零（相對於 k·振幅）
    for (const s of [-0.03, 0, 0.04]) {
      const tdir = [n[1], -n[0]],
        B = [R.BARRIER_X + s * tdir[0], s * tdir[1]],
        e = 1e-6,
        dn = (c.field(B[0] + 2 * e * n[0], B[1] + 2 * e * n[1], tp) - c.field(B[0] + e * n[0], B[1] + e * n[1], tp)) / e;
      if (Math.abs(B[0]) < 0.095 && Math.abs(B[1]) < 0.095) assert.ok(Math.abs(dn) < 2e-3 * c.k1, 'Neumann wall ' + dn);
    }
    // 障礙物後方沒有水波
    assert.equal(c.field(R.BARRIER_X - 0.02 * n[0], -0.02 * n[1], tp), 0);
    cases++;
  }

// 3. 折射：量測淺水區波向量；sinθ₁/sinθ₂ = v₁/v₂（v 由二分法求）且 |k₂| 滿足色散關係
for (const angle of [15, 30, 45, 60])
  for (const h2 of [0.1, 0.3, 0.8]) {
    const sim = run({ mode: 1, angle, h2, f: 6 }),
      c = sim.ripple,
      tp = sim.duration / R.SLOW - 0.3 / 6,
      a = (angle * Math.PI) / 180,
      n = [Math.cos(a), Math.sin(a)],
      P = [0.03 * n[0], 0.03 * n[1]],
      w = 2 * Math.PI * 6,
      k2ref = kBisect(w, h2 / 100),
      k1ref = kBisect(w, 0.01);
    const k = waveVector(c.field, P[0], P[1], tp, c.omega, c.k2),
      km = Math.hypot(k[0], k[1]);
    near(km, k2ref, 1e-4 * k2ref, 'transmitted |k| obeys dispersion');
    const th2 = Math.acos((k[0] * n[0] + k[1] * n[1]) / km);
    near(Math.sin(a) / Math.sin(th2), w / k1ref / (w / k2ref), 2e-4, 'Snell');
    near(sim.sample(0).keyAngle, (th2 * 180) / Math.PI, 1e-2, 'refraction readout');
    // 深水側量到的仍是入射波
    const k1 = waveVector(c.field, -0.03 * n[0], -0.03 * n[1], tp, c.omega, c.k1);
    near(k1[0], k1ref, 1e-4 * k1ref);
    near(k1[1], 0, 1e-4 * k1ref);
    cases++;
  }

// 4. 單狹縫：遠場（R ≫ a²/λ）掃描 |Σ 次波| 的第一個極小，與 sinθ = λ/a 比較
function firstMinimum(c, Rfar) {
  const amp = th => {
    const U = c.slitAmplitude(R.SLIT_X + Rfar * Math.cos(th), Rfar * Math.sin(th));
    return Math.hypot(U.re, U.im);
  };
  let prev = amp(0),
    th = 0;
  const step = 1e-3;
  for (th = step; th < Math.PI / 2 - step; th += step) {
    const cur = amp(th),
      next = amp(th + step);
    if (cur <= prev && cur <= next) break;
    prev = cur;
  }
  if (th >= Math.PI / 2 - step) return null;
  let lo = th - step,
    hi = th + step;
  for (let i = 0; i < 60; i++) {
    const m1 = lo + (hi - lo) / 3,
      m2 = hi - (hi - lo) / 3;
    if (amp(m1) < amp(m2)) hi = m2;
    else lo = m1;
  }
  const t0 = (lo + hi) / 2;
  return { theta: t0, ratio: amp(t0) / amp(0), amp };
}
for (const [f, a] of [
  [4, 12],
  [6, 7],
  [6, 10],
  [10, 4],
  [10, 12],
  [8, 5.5]
]) {
  const sim = run({ mode: 2, f, a }),
    c = sim.ripple,
    lam = (2 * Math.PI) / kBisect(2 * Math.PI * f, 0.01),
    Rfar = (400 * (a / 100) ** 2) / lam + 50;
  const m = firstMinimum(c, Rfar);
  assert.ok(m, 'dark fringe exists for a > λ');
  near(Math.sin(m.theta), lam / (a / 100), 2e-3, 'first dark fringe sinθ = λ/a');
  assert.ok(m.ratio < 0.01, 'dark fringe nearly zero ' + m.ratio);
  near(sim.sample(0).keyAngle, (Math.asin(lam / (a / 100)) * 180) / Math.PI, 1e-6, 'dark readout');
  cases++;
}
{
  // 縫寬小於波長：沒有暗紋，往各方向擴散
  const sim = run({ mode: 2, f: 3, a: 1 }),
    c = sim.ripple;
  assert.ok(c.lambda1 > c.a);
  assert.equal(firstMinimum(c, 200), null);
  const U0 = c.slitAmplitude(R.SLIT_X + 200, 0),
    U80 = c.slitAmplitude(R.SLIT_X + 200 * Math.cos(1.2), 200 * Math.sin(1.2));
  assert.ok(Math.hypot(U80.re, U80.im) / Math.hypot(U0.re, U0.im) > 0.3, 'narrow slit spreads widely');
  // a ≫ λ：中央亮帶內的能量約 90%，且第一暗紋角很小（幾乎直進）
  const wide = run({ mode: 2, f: 10, a: 12 }).ripple,
    m = firstMinimum(wide, 400);
  assert.ok((m.theta * 180) / Math.PI < 8);
  let inside = 0,
    total = 0;
  for (let th = -Math.PI / 2; th <= Math.PI / 2; th += 5e-4) {
    const v = m.amp(Math.abs(th)) ** 2;
    total += v;
    if (Math.abs(th) <= m.theta) inside += v;
  }
  assert.ok(inside / total > 0.85, 'central lobe power ' + inside / total);
  // 寬縫近場：縫後中央的振幅接近入射平面波（振幅 1）
  const Un = wide.slitAmplitude(R.SLIT_X + 2 * wide.lambda1, 0);
  assert.ok(Math.abs(Math.hypot(Un.re, Un.im) - 1) < 0.25, 'wide slit near field ~ plane wave');
  cases += 2;
}

// 5. 惠更斯作圖：次波源在前一波前（半徑 v(t−T)）上，次波半徑 vT = λ；所有次波的包絡 = 目前波前；場只存在於波前內
for (const f of [3, 6, 10]) {
  const sim = run({ mode: 3, f }),
    c = sim.ripple;
  for (const frac of [0.5, 0.8, 1]) {
    const tp = (sim.duration * frac) / R.SLOW,
      hy = c.huygens(tp);
    near(hy.radius, c.c1 / f, 1e-12, 'wavelet radius vT');
    near(hy.front, c.c1 * tp, 1e-12);
    for (const q of hy.sources) near(Math.hypot(q[0] - R.SOURCE[0], q[1] - R.SOURCE[1]), c.c1 * (tp - 1 / f), 1e-12, 'source on previous front');
    // 以密集次波源數值求包絡：沿各方向最遠到達距離
    if (hy.previous <= 0) assert.equal(hy.sources.length, 0, 'no wavelets before one period');
    else for (const dir of [0, 0.3, -0.7]) {
      let reach = 0;
      for (let j = 0; j <= 2000; j++) {
        const phi = -1.3 + (2.6 * j) / 2000,
          sx = hy.previous * Math.cos(phi),
          sz = hy.previous * Math.sin(phi),
          u = [Math.cos(dir), Math.sin(dir)],
          along = sx * u[0] + sz * u[1],
          perp = -sx * u[1] + sz * u[0];
        if (Math.abs(perp) <= hy.radius) reach = Math.max(reach, along + Math.sqrt(hy.radius ** 2 - perp ** 2));
      }
      near(reach, hy.front, 2e-6, 'envelope = new front');
    }
    const u = [Math.cos(0.2), Math.sin(0.2)],
      pt = r => [R.SOURCE[0] + r * u[0], R.SOURCE[1] + r * u[1]];
    const out = pt(hy.front + 1e-6);
    if (Math.abs(out[0]) < 0.1) assert.equal(c.field(out[0], out[1], tp), 0, 'nothing beyond front');
  }
  cases++;
}

// 6. 波前位置：平面波前以相速度前進
{
  const sim = run({ mode: 1, angle: 0 }),
    c = sim.ripple,
    tp = 0.05 / c.c1;
  assert.equal(c.field(R.X0 + 0.0501, 0, tp), 0);
  assert.ok(Math.abs(c.field(R.X0 + 0.05 - 0.6 * c.lambda1, 0.01, tp)) > 0);
  near(sim.sample(tp * R.SLOW).frontCm, 5, 1e-9);
}

// 7. 參數端點與事件
assert.ok(def.metrics.length <= 3);
let slowest = 0;
for (const mode of [0, 1, 2, 3])
  for (const p of def.params)
    for (const v of [p.min, p.max]) {
      const t0 = Date.now(),
        sim = run({ mode, [p.id]: v });
      slowest = Math.max(slowest, Date.now() - t0);
      assert.ok(sim.duration > 0 && sim.duration <= 180);
      for (const ev of sim.events) assert.ok(ev.t >= 0 && ev.t <= sim.duration);
      for (let i = 0; i <= 8; i++) {
        const s = sim.sample((sim.duration * i) / 8);
        for (const key of ['x', 'y', 'z', ...def.metrics.map(m => m.key), ...def.plotMetrics.map(m => m.key)]) assert.ok(Number.isFinite(s[key]), key);
      }
      cases++;
    }
assert.ok(slowest < 300, 'build time');
for (const p of def.params) assert.ok(Number.isInteger(Math.round((p.value - p.min) / p.step * 1e9) / 1e9));
console.log(`PASS ripple-tank: dispersion bisection & limits, measured reflection angle = incidence, Neumann wall, Snell + |k2| from field, slit first dark sinθ=λ/a from wavelet sum, wide-slit straight, Huygens envelope, front speed (${cases} cases)`);
