'use strict';
// 拍頻：和差化積恆等式、由合成波形數值量出的包絡週期 = 1/|f₁−f₂|、不等幅包絡極值 |A₁ ± A₂|、
// 包絡與逐週期最大 |y| 一致、f₁ = f₂ 無拍、夾子降頻方向、事件時刻為最弱點、參數端點有限。
const assert = require('node:assert/strict');
const M = require('../mechanics-models.js');
require('../models/beats.js');
const def = M.defs.find(d => d.id === 'beats');
const base = M.defaults(def);
const run = o => def.build({ ...base, ...o });
const near = (a, b, tol, msg = '') => assert.ok(Math.abs(a - b) <= tol, `${msg}: ${a} vs ${b}`);
let cases = 0;
const f2Of = (f20, clip) => f20 / Math.sqrt(1 + clip / 40);

// 1. 等幅：y = 2A cos(π(f₁−f₂)t) sin(π(f₁+f₂)t)
for (const [f1, f20, clip] of [
  [256, 256, 1],
  [260, 252, 0],
  [250, 270, 3],
  [264.5, 258, 0.4]
]) {
  const sim = run({ f1, f20, clip, ratio: 1 }),
    f2 = f2Of(f20, clip);
  near(sim.sample(0).f2, f2, 1e-9, 'f2 from clip');
  near(sim.sample(0).beatFreq, Math.abs(f1 - f2), 1e-9);
  for (let i = 0; i <= 400; i++) {
    const t = (8 * i) / 400 + 1e-4 * i,
      s = sim.sample(Math.min(8, t));
    const tt = Math.min(8, t);
    near(s.displacement, 2 * Math.cos(Math.PI * (f1 - f2) * tt) * Math.sin(Math.PI * (f1 + f2) * tt), 1e-9, 'sum-to-product');
    near(s.envelope, 2 * Math.abs(Math.cos(Math.PI * (f1 - f2) * tt)), 1e-9, 'equal-amplitude envelope');
  }
  cases++;
}
// 夾子越重 f₂ 越低
assert.ok(run({ clip: 2 }).sample(0).f2 < run({ clip: 1 }).sample(0).f2);

// 2. 由取樣波形量包絡：每個載波週期取 |y| 最大值，找局部極小，平均間距 = 1/|Δf|；極值 = |A₁ ± A₂|
function measure(sim, f1) {
  const dt = 1 / (f1 * 60),
    win = Math.round(60), // 一個載波週期
    peaks = [];
  for (let i = 0; i * dt < 8 - win * dt; i += win) {
    let m = 0,
      at = 0;
    for (let j = 0; j < win; j++) {
      const t = (i + j) * dt,
        v = Math.abs(sim.sample(t).displacement);
      if (v > m) {
        m = v;
        at = t;
      }
    }
    peaks.push({ m, t: at });
  }
  const minima = [];
  for (let i = 3; i < peaks.length - 3; i++) {
    const w = peaks.slice(i - 3, i + 4).map(p => p.m);
    if (peaks[i].m === Math.min(...w) && peaks[i].m < Math.max(...peaks.map(p => p.m)) * 0.95) minima.push(peaks[i].t);
  }
  return { max: Math.max(...peaks.map(p => p.m)), min: Math.min(...peaks.map(p => p.m)), minima, peaks };
}
for (const [f1, f20, clip, ratio] of [
  [256, 256, 1, 1],
  [256, 256, 1, 0.5],
  [262, 256, 0, 0.3],
  [255, 258, 2, 0.8]
]) {
  const sim = run({ f1, f20, clip, ratio }),
    f2 = f2Of(f20, clip),
    beat = Math.abs(f1 - f2),
    m = measure(sim, f1);
  assert.ok(m.minima.length >= 3, 'need several beats');
  const spacing = (m.minima.at(-1) - m.minima[0]) / (m.minima.length - 1);
  near(spacing, 1 / beat, 0.01 / beat, 'beat period');
  near(m.max, 1 + ratio, 0.01 * (1 + ratio), 'envelope max A1+A2');
  near(m.min, Math.abs(1 - ratio), 0.012 * (1 + ratio) + 2 * Math.PI * beat / f1, 'envelope min |A1-A2|');
  // 模型包絡與逐週期最大 |y| 一致
  for (const p of m.peaks.filter((_, i) => i % 50 === 7)) near(sim.sample(p.t).envelope, p.m, 0.02 * (1 + ratio), 'envelope vs waveform');
  // 事件時刻是最弱點
  for (const ev of sim.events) near(sim.sample(ev.t).envelope, Math.abs(1 - ratio), 1e-9, 'event at minimum');
  near(sim.events[1].t - sim.events[0].t, 1 / beat, 1e-9);
  cases++;
}

// 3. f₁ = f₂：包絡固定 A₁ + A₂，沒有拍
for (const ratio of [1, 0.4]) {
  const sim = run({ f1: 256, f20: 256, clip: 0, ratio });
  assert.equal(sim.sample(0).beatFreq, 0);
  for (let i = 0; i <= 50; i++) near(sim.sample(i * 0.16).envelope, 1 + ratio, 1e-12, 'no beat');
  assert.ok(sim.events.every(e => e.label.includes('沒有拍')));
  const m = measure(sim, 256);
  near(m.min, 1 + ratio, 0.01, 'no beat in waveform');
  cases++;
}
// A₂ = 0：只有一支音叉
near(run({ ratio: 0 }).sample(3.3).envelope, 1, 1e-12);

// 4. 參數端點與讀值有限
assert.ok(def.metrics.length <= 3);
for (const p of def.params)
  for (const v of [p.min, p.max]) {
    const t0 = Date.now(),
      sim = run({ [p.id]: v });
    assert.ok(Date.now() - t0 < 300);
    for (let i = 0; i <= 16; i++) {
      const s = sim.sample((sim.duration * i) / 16);
      for (const key of ['x', 'y', 'z', ...def.metrics.map(m => m.key), ...def.plotMetrics.map(m => m.key)]) assert.ok(Number.isFinite(s[key]), key);
    }
    for (const ev of sim.events) assert.ok(ev.t >= 0 && ev.t <= sim.duration);
    cases++;
  }
console.log(`PASS beats: sum-to-product identity, beat period 1/|f1-f2| measured from waveform, envelope extrema |A1±A2|, envelope vs per-cycle max, f1=f2 no beat, events at minima (${cases} cases)`);
