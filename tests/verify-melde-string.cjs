'use strict';
// Melde 弦振動：解析穩態解與獨立的模態展開比對、邊界條件、數值掃描找出共振 M 與 μ(2Lf/n)²/g 比較、
// n√M 固定（n ∝ 1/√M）、共振振幅遠大於非共振、波節位置 L − jλ/2、掃描模式事件與 M(t)、參數端點有限。
const assert = require('node:assert/strict');
const M = require('../mechanics-models.js');
require('../models/melde-string.js');
const def = M.defs.find(d => d.id === 'melde-string');
const base = M.defaults(def);
const run = o => def.build({ ...base, ...o });
const near = (a, b, tol, msg = '') => assert.ok(Math.abs(a - b) <= tol, `${msg}: ${a} vs ${b}`);
const g = 9.81,
  a = 1; // 振動器端振幅 mm
const prof = (m, o) => M.MeldeString.profile(m, o.f, o.L, o.mu, o.gamma);
let cases = 0;

// 獨立方法：U = a(1 − x/L) + Σ bₙ sin(nπx/L)，bₙ = (ω² − 2iγω)(2a/nπ)/(ωₙ² − ω² + 2iγω)
function modal(x, m, o, N = 6000) {
  const v = Math.sqrt(((m / 1000) * g) / (o.mu / 1000)),
    w = 2 * Math.PI * o.f;
  let re = a * (1 - x / o.L),
    im = 0;
  for (let n = 1; n <= N; n++) {
    const wn = (n * Math.PI * v) / o.L,
      c = (2 * a) / (n * Math.PI),
      numRe = w * w * c,
      numIm = -2 * o.gamma * w * c,
      denRe = wn * wn - w * w,
      denIm = 2 * o.gamma * w,
      d = denRe * denRe + denIm * denIm,
      s = Math.sin((n * Math.PI * x) / o.L);
    re += (s * (numRe * denRe + numIm * denIm)) / d;
    im += (s * (numIm * denRe - numRe * denIm)) / d;
  }
  return [re, im];
}
for (const o of [
  { f: 60, L: 1, mu: 1, gamma: 2, m: 92 },
  { f: 60, L: 1, mu: 1, gamma: 2, m: 130 },
  { f: 35, L: 1.6, mu: 2.5, gamma: 0.8, m: 47 },
  { f: 110, L: 0.7, mu: 0.6, gamma: 4, m: 300 },
  { f: 20, L: 2, mu: 5, gamma: 0.5, m: 15 }
]) {
  const q = prof(o.m, o);
  near(q.U(0)[0], a, 1e-12, 'driven end');
  near(q.U(0)[1], 0, 1e-12);
  near(Math.hypot(...q.U(o.L)), 0, 1e-12, 'pulley end node');
  for (const frac of [0.13, 0.37, 0.5, 0.81, 0.97]) {
    const x = frac * o.L,
      A = q.U(x),
      B = modal(x, o.m, o);
    near(A[0], B[0], 2e-4 * Math.max(1, Math.hypot(...B)), 'modal Re');
    near(A[1], B[1], 2e-4 * Math.max(1, Math.hypot(...B)), 'modal Im');
  }
  near(q.v, Math.sqrt(((o.m / 1000) * g) / (o.mu / 1000)), 1e-12, 'v = sqrt(T/mu)');
  cases++;
}

// 數值掃描：最大振幅的局部峰值出現在 M_n = μ(2Lf/n)²/g；n√M 固定
for (const o of [
  { f: 60, L: 1, mu: 1, gamma: 0.5 },
  { f: 40, L: 1.5, mu: 2, gamma: 1 }
]) {
  const amp = m => prof(m, o).ampMax,
    peaks = [];
  const K = 6000,
    ms = Array.from({ length: K + 1 }, (_, i) => 10 * 40 ** (i / K)),
    as = ms.map(amp);
  for (let i = 1; i < K; i++)
    if (as[i] > as[i - 1] && as[i] >= as[i + 1] && as[i] > 4 * a) {
      // 黃金分割細化
      let lo = ms[i - 1],
        hi = ms[i + 1];
      for (let k = 0; k < 80; k++) {
        const m1 = lo + (hi - lo) / 3,
          m2 = hi - (hi - lo) / 3;
        if (amp(m1) > amp(m2)) hi = m2;
        else lo = m1;
      }
      peaks.push((lo + hi) / 2);
    }
  assert.ok(peaks.length >= 3, 'several resonances');
  const products = [];
  for (const mp of peaks) {
    const n = Math.round((2 * o.L * o.f) / Math.sqrt(((mp / 1000) * g) / (o.mu / 1000)));
    const Mn = (o.mu * ((2 * o.L * o.f) / n) ** 2) / g;
    near(mp, Mn, 5e-3 * Mn, `resonance n=${n}`);
    near(M.MeldeString.resonanceMass(n, o.f, o.L, o.mu), Mn, 1e-9);
    products.push(n * Math.sqrt(mp));
    // 共振振幅遠大於兩相鄰共振之間
    const between = (o.mu * ((2 * o.L * o.f) / (n + 0.5)) ** 2) / g;
    if (between >= 10) assert.ok(amp(mp) > 5 * amp(between), 'peak ≫ off-resonance');
  }
  const mean = products.reduce((s, v) => s + v, 0) / products.length;
  for (const v of products) near(v, mean, 5e-3 * mean, 'n√M constant');
  near(mean, 2 * o.L * o.f * Math.sqrt(o.mu / g), 5e-3 * mean);
  cases++;
}

// 波節：在 M = M_n 時 |U| 的內部極小位於 x = L − jλ/2
for (const [n, o] of [
  [4, { f: 60, L: 1, mu: 1, gamma: 1 }],
  [3, { f: 50, L: 1.2, mu: 2, gamma: 2 }],
  [6, { f: 90, L: 0.8, mu: 0.8, gamma: 0.5 }]
]) {
  const Mn = (o.mu * ((2 * o.L * o.f) / n) ** 2) / g,
    q = prof(Mn, o),
    lam = q.v / o.f,
    K = 20000,
    abs = x => Math.hypot(...q.U(x)),
    nodes = [];
  for (let i = 1; i < K; i++) {
    const x0 = (o.L * (i - 1)) / K,
      x1 = (o.L * i) / K,
      x2 = (o.L * (i + 1)) / K;
    // 振動器端（振幅僅 a）本身近似波節，不計入內部波節
    if (abs(x1) < abs(x0) && abs(x1) <= abs(x2) && x1 > lam / 8) nodes.push(x1);
  }
  assert.equal(nodes.length, n - 1, 'interior nodes');
  nodes.forEach((x, i) => near(x, o.L - (n - 1 - i) * (lam / 2), 2e-3 * o.L, 'node position'));
  near(q.nIndex, n, 1e-9, 'resonance index');
  assert.ok(q.ampMax > 10 * a);
  cases++;
}

// 讀值與掃描模式
{
  const sim = run({}),
    s = sim.sample(3);
  near(s.speed, Math.sqrt((0.092 * g) / 0.001), 1e-12);
  near(s.nIndex, (2 * 1 * 60) / s.speed, 1e-12);
  near(s.halfWave, (100 * s.speed) / 60 / 2, 1e-9);
  const scan = run({ scan: 1 });
  near(scan.sample(0).massGram, 10, 1e-9);
  near(scan.sample(scan.duration).massGram, 400, 1e-9);
  assert.equal(scan.plotAxis.key, 'massGram');
  for (const ev of scan.events) {
    const n = +ev.label.match(/n = (\d+)/)[1];
    near(scan.sample(ev.t).massGram, M.MeldeString.resonanceMass(n, 60, 1, 1), 1e-6, 'scan event mass');
  }
  for (let i = 1; i < scan.events.length; i++) assert.ok(scan.events[i].t > scan.events[i - 1].t);
  cases++;
}

// 參數端點
assert.ok(def.metrics.length <= 3);
for (const scanMode of [0, 1])
  for (const p of def.params)
    for (const v of [p.min, p.max]) {
      const t0 = Date.now(),
        sim = run({ scan: scanMode, [p.id]: v });
      assert.ok(Date.now() - t0 < 300);
      for (let i = 0; i <= 12; i++) {
        const s = sim.sample((sim.duration * i) / 12);
        for (const key of ['x', 'y', 'z', ...def.metrics.map(m => m.key), ...def.plotMetrics.map(m => m.key)]) assert.ok(Number.isFinite(s[key]), key);
      }
      cases++;
    }
console.log(`PASS melde-string: analytic steady state vs modal expansion, boundary conditions, numerical resonance scan = mu(2Lf/n)^2/g, n*sqrt(M) constant, peak >> off-resonance, node positions L-j*lambda/2, scan events (${cases} cases)`);
