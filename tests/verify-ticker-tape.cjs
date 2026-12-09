'use strict';
// 打點計時器紙帶：點位置解析解（與獨立數值積分比對）、相鄰間距差 = aT²、中點平均速度 = 瞬時速度、
// 最小平方加速度 = 真值、頻率縮放、模式 1 牛頓第二定律（以功能原理獨立核對）、靜摩擦與減速停止、端點有限。
const assert = require('node:assert/strict');
const M = require('../mechanics-models.js');
require('../models/ticker-tape.js');
const def = M.defs.find(d => d.id === 'ticker-tape');
const TT = M.TickerTape;
const base = M.defaults(def);
const run = o => def.build({ ...base, ...o });
const near = (a, b, tol, msg = '') => assert.ok(Math.abs(a - b) <= tol, `${msg} ${a} ≠ ${b} (tol ${tol})`);
const g = M.helpers.G;
let cases = 0;

// 1. 點位置：與獨立的速度 Verlet 數值積分（dx/dt = v、dv/dt = a）比對
for (const a of [0, 0.35, 1.2, 3])
  for (const v0 of [0, 0.4, 1])
    for (const freq of [10, 50, 100]) {
      const sim = run({ mode: 0, a, v0, freq });
      const tp = sim.tape;
      let x = 0,
        v = v0,
        tt = 0;
      const h = 1e-5;
      for (const d of tp.dots) {
        while (tt < d.t - 1e-12) {
          const step = Math.min(h, d.t - tt);
          x += v * step + 0.5 * a * step * step;
          v += a * step;
          tt += step;
        }
        near(d.x, x, 1e-9, 'dot position');
      }
      // 點間隔 = 1/f，點數 = floor(tEnd f) + 1
      assert.equal(tp.dots.length, Math.floor(sim.run.tEnd * freq + 1e-9) + 1);
      for (let i = 1; i < tp.dots.length; i++) near(tp.dots[i].t - tp.dots[i - 1].t, 1 / freq, 1e-12);
      // 2. 相鄰計數點距離差 = aT²（等加速度）
      const T = 5 / freq;
      near(tp.T, T, 1e-15);
      for (let i = 1; i < tp.intervals.length; i++) near(tp.intervals[i].s - tp.intervals[i - 1].s, a * T * T, 1e-10, 'Δs');
      // 3. 中點平均速度 = 瞬時速度
      for (const q of tp.intervals) {
        near(q.vBar, v0 + a * q.tMid, 1e-9, 'vBar');
        near(sim.sample(q.tMid * TT.SLOW).v, q.vBar, 1e-9);
      }
      // 4. 最小平方加速度 = 真值（至少兩段）
      if (tp.intervals.length >= 2) near(sim.finalFit.a, a, 1e-7, 'fit');
      // 行程不超過 1 m、時間不超過 2 s
      assert.ok(sim.run.x(sim.run.tEnd) <= TT.TRACK + 1e-9 && sim.run.tEnd <= TT.MAX_TIME + 1e-12);
      cases++;
    }

// 5. 頻率縮放：f 加倍 ⇒ T 減半、Δs 變 1/4、推得的 a 不變；同一實際時刻的點位置不變
{
  const a = 1.5,
    s50 = run({ mode: 0, a, freq: 50 }).tape,
    s25 = run({ mode: 0, a, freq: 25 }).tape,
    s100 = run({ mode: 0, a, freq: 100 }).tape;
  const ds = tp => tp.intervals[1].s - tp.intervals[0].s;
  near(ds(s25) / ds(s50), 4, 1e-9);
  near(ds(s50) / ds(s100), 4, 1e-9);
  near(s25.T / s50.T, 2, 1e-12);
  near(s100.fit(s100.intervals.length).a, s25.fit(s25.intervals.length).a, 1e-7);
  // 25 Hz 第 n 點與 50 Hz 第 2n 點同一時刻、同一位置
  for (let n = 0; n < s25.dots.length; n++) near(s25.dots[n].x, s50.dots[2 * n].x, 1e-12);
  cases++;
}

// 6. 模式 1：a = (m − μM)g/(M+m)；以功能原理獨立核對 ½(M+m)v² = (mg − μMg)x
for (const hang of [0.05, 0.1, 0.3, 0.5])
  for (const cart of [0.2, 0.5, 2])
    for (const mu of [0, 0.05, 0.2]) {
      const sim = run({ mode: 1, hang, cart, mu, v0: 0 });
      const drive = hang * g - mu * cart * g;
      if (drive <= 0) {
        // 靜摩擦撐住：不動、加速度 0、點全疊在一起
        near(sim.run.a, 0, 0);
        assert.ok(sim.tape.dots.every(d => d.x === 0));
        cases++;
        continue;
      }
      for (const q of sim.tape.intervals) {
        const tt = q.tEnd,
          x = sim.run.x(tt),
          v = sim.run.v(tt);
        near(0.5 * (cart + hang) * v * v, drive * x, 1e-9, 'work-energy');
      }
      if (sim.tape.intervals.length >= 2) near(sim.finalFit.a, drive / (cart + hang), 1e-7);
      cases++;
    }

// 7. 有初速的減速：停止時刻 v0/|a|，停止後不再移動，停止後的區間不列入擬合
{
  const sim = run({ mode: 1, hang: 0.01, cart: 2, mu: 0.3, v0: 1 });
  const a = (0.01 - 0.6) * g / 2.01;
  near(sim.run.a, a, 1e-12);
  near(sim.run.tStop, 1 / -a, 1e-12);
  near(sim.run.x(sim.run.tStop + 0.3), 1 / (2 * -a), 1e-12);
  assert.ok(sim.events.some(e => e.label === '滑車停止'));
  if (sim.finalFit.ok) near(sim.finalFit.a, a, 1e-7);
  cases++;
}

// 8. 播放：紙帶推得加速度逐步出現、已打點數單調、事件時間遞增
{
  const sim = run({});
  let last = 0;
  for (let i = 0; i <= 100; i++) {
    const s = sim.sample((sim.duration * i) / 100);
    assert.ok(s.dots >= last);
    last = s.dots;
  }
  near(sim.sample(sim.duration).aTape, base.a, 1e-7);
  near(sim.sample(0).aTape, 0, 0);
  for (let i = 1; i < sim.events.length; i++) assert.ok(sim.events[i].t >= sim.events[i - 1].t);
  // 讀值的紙帶平均速度 = 最新完成區間的 v̄ = 該區間中點時刻的瞬時速度（不是此刻的速度）
  const tp = sim.tape;
  for (const q of tp.intervals) {
    const s = sim.sample(q.tEnd * TT.SLOW + 1e-9);
    near(s.tapeV, q.vBar, 1e-12);
    near(s.tapeV, sim.sample(q.tMid * TT.SLOW).v, 1e-9);
    assert.ok(s.tapeV < s.v || base.a === 0);
  }
  cases++;
}

// 9. 參數端點組合全部有限
const keys = [...def.metrics, ...def.plotMetrics].map(m => m.key).concat(['x', 'y', 'z', 'vx', 'vy', 'vz', 'fx', 'fy', 'fz']);
const combos = def.params.reduce((acc, p) => acc.flatMap(a => [p.min, p.max].map(v => [...a, v])), [[]]);
for (const combo of combos) {
  const p = Object.fromEntries(def.params.map((q, i) => [q.id, combo[i]]));
  const sim = def.build(p);
  assert.ok(sim.duration > 0 && sim.duration <= 180);
  for (let i = 0; i <= 20; i++) {
    const s = sim.sample((sim.duration * i) / 20);
    for (const key of keys) assert.ok(Number.isFinite(s[key]), key + JSON.stringify(p));
    assert.ok(s.x >= sim.bounds.min[0] && s.x <= sim.bounds.max[0]);
  }
  cases++;
}
assert.ok(def.metrics.length <= 3);
for (const p of def.params) near((p.value - p.min) / p.step, Math.round((p.value - p.min) / p.step), 1e-7);
let worst = 0;
for (const o of [{}, { freq: 100, a: 0 }, { freq: 100, mode: 1, hang: 0.01, cart: 2 }]) {
  const t0 = performance.now();
  run(o);
  worst = Math.max(worst, performance.now() - t0);
}
console.log(
  `PASS ticker-tape: dot positions vs numeric integration, Δs = aT², midpoint v̄ = v, least-squares a, frequency scaling, Newton/work-energy (mode 1), static friction & stopping, finite corners (${cases} cases, build ≤ ${worst.toFixed(2)} ms)`
);
