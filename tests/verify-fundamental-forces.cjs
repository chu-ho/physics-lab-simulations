'use strict';
// 四種基本交互作用：以直接（非 log）計算比對電磁/重力比值 ≈ 1.24×10³⁶ 且與 r 無關、平方反比、
// Yukawa 衰減長度（F·r² 每增加 r₀ 衰減 e 倍）、r ≫ r₀ 時強作用可忽略、排序交叉點以二分法獨立求得、端點有限。
const assert = require('node:assert/strict');
const M = require('../mechanics-models.js');
require('../models/fundamental-forces.js');
const def = M.defs.find(d => d.id === 'fundamental-forces');
assert.ok(def, 'fundamental-forces 未登錄');
const base = M.defaults(def);
const run = o => def.build({ ...base, ...o });
const FF = M.FundamentalForces;
const near = (a, b, tol) => assert.ok(Math.abs(a - b) <= tol, `${a} ≠ ${b}`);
let cases = 0;

// 獨立常數（CODATA 2018）與直接公式
const G = 6.6743e-11,
  mp = 1.67262192369e-27,
  eps0 = 8.8541878128e-12,
  e = 1.602176634e-19,
  hbar = 1.054571817e-34,
  c = 299792458;
const Fg = r => (G * mp * mp) / (r * r);
const Fe = r => (e * e) / (4 * Math.PI * eps0 * r * r);
const sampleAt = r => run({ mode: 1, logR: Math.round(Math.log10(r) * 10) / 10 }).sample(0);

// 1. 電磁/重力比值與 r 無關，約 1.24×10³⁶
const ratio = Fe(1) / Fg(1);
near(ratio / 1e36, 1.236, 0.002);
for (const L of [-16, -14.5, -12, -8, -5, -1]) {
  const s = sampleAt(10 ** L);
  near(s.logEMoverG, Math.log10(ratio), 1e-6);
  near(s.logEM, Math.log10(Fe(10 ** L)), 1e-6);
  near(s.logG, Math.log10(Fg(10 ** L)), 1e-6);
  cases++;
}
// 平方反比：r 加大 10 倍，log F 減 2
near(sampleAt(1e-10).logEM - sampleAt(1e-9).logEM, 2, 1e-9);

// 2. Yukawa 衰減長度：F·r² 在 r 增加 r₀ 時衰減 e 倍（強作用 1.4 fm、弱作用 ħ/(M_W c)）
near(FF.R_WEAK / ((hbar * c) / (80.379e9 * e)), 1, 0.002);
for (const [f, r0] of [
  [FF.FORCES[0], FF.R_STRONG],
  [FF.FORCES[2], FF.R_WEAK]
])
  for (const r of [0.3 * r0, r0, 5 * r0]) {
    const g = x => FF.logForce(f, x) + 2 * Math.log10(x);
    near(g(r) - g(r + r0), Math.log10(Math.E), 1e-9);
    // 短距離極限 F·r² → g²（指數因子 → 1）
    near(g(1e-6 * r0), Math.log10(f.C), 1e-5);
    cases++;
  }
// 耦合量級：強作用短距離約為電磁力的 137 倍、弱作用約 4.6 倍（皆以 ħc 為單位）
near(FF.FORCES[0].C / FF.FORCES[1].C, 137.036, 0.01);
near(FF.FORCES[2].C / FF.FORCES[1].C, 137.036 / 30, 0.001);

// 3. r ≫ r₀ 時強作用可忽略
for (const [r, maxRatio] of [
  [1e-13, -20],
  [1e-12, -260],
  [1e-10, -2.6e4]
]) {
  const s = sampleAt(r);
  assert.ok(s.logStrong - s.logEM < maxRatio, `${r}`);
  cases++;
}
// 原子核尺度內強作用最大
assert.equal(sampleAt(1e-15).strongestIndex, 0);
assert.equal(sampleAt(1e-12).strongestIndex, 1);

// 4. 排序交叉點：以直接力值二分法獨立求解，比對模型交叉點
const strong = r => (hbar * c * Math.exp(-r / 1.4e-15)) / (r * r);
const weak = r => ((hbar * c) / 30) * Math.exp(-r / FF.R_WEAK) / (r * r);
function bisect(f, lo, hi) {
  // 以 log 差避免下溢
  for (let i = 0; i < 200; i++) {
    const mid = Math.sqrt(lo * hi);
    if (f(lo) * f(mid) <= 0) hi = mid;
    else lo = mid;
  }
  return Math.sqrt(lo * hi);
}
const lg = x => Math.log(x);
const rWG = bisect(r => lg(((hbar * c) / 30) / (G * mp * mp)) - r / FF.R_WEAK, 1e-18, 1e-14);
const rSE = bisect(r => lg(strong(r)) - lg(Fe(r)), 1e-16, 1e-12);
const rSG = bisect(r => lg(hbar * c / (G * mp * mp)) - r / 1.4e-15, 1e-15, 1e-10);
near(FF.CROSSINGS[0].r / rWG, 1, 1e-3);
near(FF.CROSSINGS[1].r / rSE, 1, 1e-3);
near(FF.CROSSINGS[2].r / rSG, 1, 1e-3);
near(rSE / (1.4e-15 * Math.log(137.036)), 1, 1e-3);
assert.ok(rWG < rSE && rSE < rSG);
// 交叉點兩側排序確實互換
const order = r => run({}).orderAt(r).join('');
for (const [rc, a, b] of [
  [rWG, 2, 3],
  [rSE, 0, 1],
  [rSG, 0, 3]
]) {
  const before = run({}).orderAt(rc / 1.05),
    after = run({}).orderAt(rc * 1.05);
  assert.ok(before.indexOf(a) < before.indexOf(b));
  assert.ok(after.indexOf(a) > after.indexOf(b));
  cases++;
}
assert.equal(order(1e-16), '0123');
assert.equal(order(1), '1302');
// 直接值比對（未下溢區）
near(Math.log10(weak(1e-17)), FF.logForce(FF.FORCES[2], 1e-17), 1e-9);
// 掃描事件時刻的 logR 即交叉點
const sim = run({});
assert.equal(sim.events.length, 3);
sim.events.forEach((ev, i) => near(sim.sample(ev.t).logR, Math.log10(FF.CROSSINGS[i].r), 1e-9));

// 5. 掃描單調、端點組合有限
const keys = [...def.metrics, ...def.plotMetrics].map(m => m.key);
for (const mode of [0, 1])
  for (const logR of [-16, -1])
    for (const logEnd of [-15, 0])
      for (const rate of [0.5, 4]) {
        const r = run({ mode, logR, logEnd, rate });
        assert.ok(r.duration > 0 && r.duration <= 180);
        let last = null;
        for (let k = 0; k <= 20; k++) {
          const s = r.sample((r.duration * k) / 20);
          for (const key of keys) assert.ok(Number.isFinite(s[key]), key);
          if (last !== null && mode === 0) assert.ok(Math.sign(logEnd - logR) * (s.logR - last) >= 0);
          last = s.logR;
        }
        cases++;
      }
for (const p of def.params) assert.ok(Math.abs((p.value - p.min) / p.step - Math.round((p.value - p.min) / p.step)) < 1e-9);
assert.ok(def.metrics.length <= 3);
const t0 = Date.now();
run({});
const ms = Date.now() - t0;
console.log(
  `PASS fundamental-forces: EM/G = ${(ratio / 1e36).toFixed(3)}e36 r-independent, inverse square, Yukawa decay lengths, strong negligible r>>r0, crossings ${(rWG * 1e15).toFixed(3)}/${(rSE * 1e15).toFixed(2)}/${(rSG * 1e15).toFixed(0)} fm (${cases} cases, build ${ms} ms)`
);
