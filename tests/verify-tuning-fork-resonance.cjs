'use strict';
// 兩音叉共鳴：同頻無阻尼與簡正模態解析解比對、有阻尼失諧時與獨立的速度 Verlet 細步積分比對、
// 無阻尼總能（含耦合能）守恆、能量交換週期 2π/(Ω₊−Ω₋) ≈ 2π/(κω) 且與耦合成反比、
// 失諧時 B 最大能量隨失諧下降並符合 (K/ω)²/[(K/ω)²+Δω²]、有阻尼時總能遞減、參數端點有限。
const assert = require('node:assert/strict');
const M = require('../mechanics-models.js');
require('../models/tuning-fork-resonance.js');
const def = M.defs.find(d => d.id === 'tuning-fork-resonance');
const base = M.defaults(def);
const run = o => def.build({ ...base, ...o });
const near = (a, b, tol, msg = '') => assert.ok(Math.abs(a - b) <= tol, `${msg}: ${a} vs ${b}`);
let cases = 0;

// 1. 同頻、無阻尼：x₁,₂ = (v₀/2)[sin(Ω₁t)/Ω₁ ± sin(Ω₂t)/Ω₂]，Ω₁ = ω、Ω₂ = √(ω² + 2K)
for (const [f0, kappa] of [
  [440, 1.5],
  [256, 3],
  [512, 0.2]
]) {
  const sim = run({ f0, kappa, clip: 0, gamma: 0 }),
    w = 2 * Math.PI * f0,
    K = kappa * 1e-3 * w * w,
    O1 = w,
    O2 = Math.sqrt(w * w + 2 * K),
    v0 = w * 1;
  for (const t of [0.001, 0.37, 1.234, 5.5, 11.9]) {
    const s = sim.sample(t),
      A = Math.sin(O1 * t) / O1,
      B = Math.sin(O2 * t) / O2;
    near(s.xA, (v0 / 2) * (A + B), 3e-4, 'normal-mode xA');
    near(s.xB, (v0 / 2) * (A - B), 3e-4, 'normal-mode xB');
  }
  cases++;
}

// 2. 獨立積分器：速度 Verlet（阻尼項以隱式中點處理），步長 T/12000
function verlet(o, tEnd) {
  const w1 = 2 * Math.PI * o.f0,
    w2 = w1 * Math.sqrt(40 / (40 + o.clip)),
    K = o.kappa * 1e-3 * w1 * w1,
    g = o.gamma,
    h = 1 / (o.f0 * 12000),
    n = Math.round(tEnd / h);
  let x1 = 0,
    v1 = w1,
    x2 = 0,
    v2 = 0;
  const acc = (a, b) => [-w1 * w1 * a - K * (a - b), -w2 * w2 * b - K * (b - a)];
  let [a1, a2] = acc(x1, x2);
  const hh = tEnd / n;
  for (let i = 0; i < n; i++) {
    // 前半步顯式、後半步阻尼隱式：v(1 + γh) = v½ + (h/2)a(x_new)
    const vh1 = v1 + 0.5 * hh * (a1 - 2 * g * v1),
      vh2 = v2 + 0.5 * hh * (a2 - 2 * g * v2);
    x1 += hh * vh1;
    x2 += hh * vh2;
    [a1, a2] = acc(x1, x2);
    v1 = (vh1 + 0.5 * hh * a1) / (1 + g * hh);
    v2 = (vh2 + 0.5 * hh * a2) / (1 + g * hh);
  }
  return [x1, v1, x2, v2];
}
for (const o of [
  { f0: 440, clip: 0.6, kappa: 1.5, gamma: 0.3 },
  { f0: 300, clip: 2, kappa: 2.5, gamma: 1 },
  { f0: 512, clip: 0.1, kappa: 0.8, gamma: 0.05 }
]) {
  const sim = run(o),
    tEnd = 1.5,
    ref = verlet(o, tEnd),
    s = sim.sample(tEnd),
    w1 = 2 * Math.PI * o.f0;
  near(s.xA, ref[0], 2e-4, 'xA vs Verlet');
  near(s.xB, ref[2], 2e-4, 'xB vs Verlet');
  // 速度由內插狀態的數值微分取得，與 Verlet 的速度比較（以 ω·1mm 為尺度）
  const dt = 1e-7,
    vA = (sim.sample(tEnd).xA - sim.sample(tEnd - dt).xA) / dt;
  near(vA, ref[1], 2e-3 * w1, 'vA vs Verlet');
  cases++;
}

// 3. 無阻尼：總能（含耦合能）守恆；有阻尼：總能遞減
for (const o of [
  { clip: 0, kappa: 1.5 },
  { clip: 1.5, kappa: 3 },
  { clip: 3, kappa: 0.2, f0: 256 }
]) {
  const sim = run({ ...o, gamma: 0 });
  // 積分節點上直接由狀態計算（檢驗積分器）；任意時刻含 Hermite 內插誤差，容許稍寬
  const F = M.TuningForkResonance,
    E0 = 0.5 * sim.forks.w1 ** 2;
  for (let i = 0; i <= sim.run.n; i += 997) near((100 * F.energies(sim.forks, sim.run.S.subarray(4 * i, 4 * i + 4)).total) / E0, 100, 1e-3, 'energy conservation at nodes');
  for (let i = 0; i <= 240; i++) near(sim.sample((12 * i) / 240 + 1.3e-4).total, 100, 2e-3, 'energy conservation');
  const damped = run({ ...o, gamma: 0.4 });
  let last = Infinity;
  for (let i = 0; i <= 120; i++) {
    const e = damped.sample((12 * i) / 120).total;
    assert.ok(e <= last + 1e-6, 'damped energy must not increase');
    last = e;
  }
  near(damped.sample(12).total, 100 * Math.exp(-2 * 0.4 * 12), 1.5, 'damping rate e^{-2γt}');
  cases++;
}

// 4. 能量交換週期：由取樣的 E_B 找峰值間距
function peakTimes(sim, f0) {
  const dt = 1 / f0, // 每個載波週期取樣一次（E_B 在一週內近乎常數）
    vals = [];
  for (let t = 0; t <= 12; t += dt) vals.push([t, sim.sample(t).EB]);
  const out = [];
  for (let i = 1; i < vals.length - 1; i++) if (vals[i][1] > vals[i - 1][1] && vals[i][1] >= vals[i + 1][1] && vals[i][1] > 1) out.push(vals[i][0]);
  // 合併極近的鄰峰（載波殘餘漣漪）
  return out.filter((t, i) => i === 0 || t - out[i - 1] > 0.1);
}
const periods = {};
for (const kappa of [1, 2]) {
  const sim = run({ f0: 440, kappa, clip: 0, gamma: 0 }),
    p = peakTimes(sim, 440),
    w = 2 * Math.PI * 440,
    K = kappa * 1e-3 * w * w,
    expected = (2 * Math.PI) / (Math.sqrt(w * w + 2 * K) - w);
  assert.ok(p.length >= 3);
  const spacing = (p.at(-1) - p[0]) / (p.length - 1);
  near(spacing, expected, 0.005 * expected, 'exchange period');
  near(spacing, (2 * Math.PI) / (kappa * 1e-3 * w), 0.01 * spacing, 'weak-coupling ≈ 2π/(κω)');
  near(sim.forks.exchange, expected, 1e-9 * expected);
  near(p[0], expected / 2, 0.01 * expected, 'first full transfer at half period');
  near(sim.sample(p[0]).EB, 100, 0.5, 'complete transfer when tuned');
  periods[kappa] = spacing;
  cases++;
}
near(periods[1] / periods[2], 2, 0.02, 'period ∝ 1/coupling');

// 5. 失諧：B 的最大能量隨夾子質量下降，並符合 (K/ω)²/[(K/ω)² + Δω²]
let prev = Infinity;
for (const clip of [0, 0.05, 0.1, 0.2, 0.4, 1, 3]) {
  const sim = run({ f0: 440, kappa: 1, clip, gamma: 0 }),
    c = sim.forks;
  let maxB = 0;
  for (let t = 0; t <= 12; t += 1 / 1760) maxB = Math.max(maxB, sim.sample(t).EB);
  assert.ok(maxB <= prev + 1e-6, 'max E_B decreases with detuning');
  prev = maxB;
  const Kw = c.K / c.w1,
    d = c.w1 - c.w2,
    rabi = (100 * Kw * Kw) / (Kw * Kw + d * d);
  if (clip <= 0.4) near(maxB, rabi, 0.06 * rabi + 0.3, 'Rabi transfer clip=' + clip);
  else assert.ok(maxB < 10, 'large detuning: B barely moves');
  cases++;
}

// 6. 參數端點、事件與建構時間
assert.ok(def.metrics.length <= 3);
for (const p of def.params)
  for (const v of [p.min, p.max]) {
    const t0 = Date.now(),
      sim = run({ [p.id]: v });
    assert.ok(Date.now() - t0 < 300, 'build time');
    for (const ev of sim.events) assert.ok(ev.t >= 0 && ev.t <= sim.duration);
    for (let i = 0; i <= 12; i++) {
      const s = sim.sample((sim.duration * i) / 12);
      for (const key of ['x', 'y', 'z', ...def.metrics.map(m => m.key), ...def.plotMetrics.map(m => m.key)]) assert.ok(Number.isFinite(s[key]), key);
    }
    cases++;
  }
console.log(`PASS tuning-fork-resonance: normal-mode analytic match, independent Verlet integrator, undamped total energy (incl. coupling) conserved, exchange period 2π/(Ω+−Ω−) ∝ 1/κ, detuned max E_B falls per Rabi formula, damping (${cases} cases)`);
