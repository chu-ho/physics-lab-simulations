'use strict';
// 波以耳定律與查理定律：由封閉時狀態獨立算出 n，檢查每一刻 P(V+V₀) = nRT；等溫 P(V+V₀) 定值、刻度 PV 偏差的大小；
// 定容 P/T、定壓 (V+V₀)/T 為定值（比值用絕對溫度）；以兩點法與獨立最小平方外插零點 = −273.15 °C；
// V 對 1/P 的截距 = −V₀（死體積修正）；只用刻度 V 外插的零點偏移；極限情況與端點有限。
const assert = require('node:assert/strict');
const M = require('../mechanics-models.js');
require('../models/gas-laws.js');
const def = M.defs.find(d => d.id === 'gas-laws');
const base = M.defaults(def);
const run = o => def.build({ ...base, ...o });
const near = (a, b, tol, what = '') =>
  assert.ok(Math.abs(a - b) <= tol * Math.max(1e-9, Math.abs(b)), `${what}: ${a} ≠ ${b}`);
const R = 8.314462618,
  atm = 101.325,
  K0 = 273.15,
  D = 20;
const times = Array.from({ length: 81 }, (_, i) => (D * i) / 80);
let cases = 0;

// 獨立最小平方（以矩陣正規方程式求解，與模型的平均差寫法不同）
function regress(xs, ys) {
  let n = 0,
    sx = 0,
    sy = 0,
    sxx = 0,
    sxy = 0;
  xs.forEach((x, i) => {
    n++;
    sx += x;
    sy += ys[i];
    sxx += x * x;
    sxy += x * ys[i];
  });
  const det = n * sxx - sx * sx;
  return { a: (sxx * sy - sx * sxy) / det, b: (n * sxy - sx * sy) / det };
}

const combos = [];
for (const mode of [0, 1, 2])
  for (const V1 of [10, 25, 40])
    for (const V0 of [0, 4, 10])
      for (const [Tlow, Thigh] of [
        [0, 100],
        [20, 80],
        [30, 40]
      ])
        combos.push({ mode, V1, V0, Tlow, Thigh });

for (const c of combos) {
  const sim = run(c),
    s0 = sim.sample(0);
  // 1. 封閉狀態：1 atm、刻度 V₁、起始溫度；n 由此獨立算出（mol）
  near(s0.pressure, atm, 1e-12, 'sealed at 1 atm');
  near(s0.volume, c.V1, 1e-12, 'sealed reading');
  const n = (atm * 1e3 * (c.V1 + c.V0) * 1e-6) / (R * (c.Tlow + K0));
  near(s0.millimoles, n * 1000, 1e-12, 'moles');
  for (const t of times) {
    const s = sim.sample(t);
    // PV = nRT（SI：Pa·m³ = J）
    near(s.pressure * 1e3 * (s.volume + c.V0) * 1e-6, n * R * (s.celsius + K0), 1e-12, 'ideal gas');
    near(s.idealRatio, 1, 1e-12, 'ratio');
    assert.ok(s.volume > 0 && s.volume <= 60 + 1e-9, 'inside syringe');
    assert.ok(s.pressure > 0 && s.pressure < 300, 'gauge range');
    if (c.mode === 0) {
      near(s.celsius, c.Tlow, 1e-12, 'isothermal');
      near(s.pvTotal, atm * (c.V1 + c.V0), 1e-12, 'Boyle corrected');
      // 刻度 PV 與修正值差 P·V₀
      near(s.pvTotal - s.pvScale, s.pressure * c.V0, 1e-9, 'dead-volume term');
    } else if (c.mode === 1) {
      near(s.volume, c.V1, 1e-12, 'isochoric');
      near(s.pressure / (s.celsius + K0), atm / (c.Tlow + K0), 1e-12, 'Gay-Lussac P/T');
    } else {
      near(s.pressure, atm, 1e-12, 'isobaric');
      near((s.volume + c.V0) / (s.celsius + K0), (c.V1 + c.V0) / (c.Tlow + K0), 1e-12, 'Charles V/T');
    }
  }
  // 2. 外插零點：兩點法與獨立回歸都得 −273.15 °C
  if (c.mode > 0) {
    const a = sim.sample(0),
      b = sim.sample(D);
    const y = s => (c.mode === 1 ? s.pressure : s.volume + c.V0);
    const twoPoint = a.celsius - (y(a) * (b.celsius - a.celsius)) / (y(b) - y(a));
    near(twoPoint, -K0, 1e-9, 'two-point zero');
    near(sim.fit.zeroC, -K0, 1e-9, 'model fit zero');
    const r = regress(
      times.map(t => sim.sample(t).celsius),
      times.map(t => y(sim.sample(t)))
    );
    near(-r.a / r.b, -K0, 1e-9, 'regression zero');
    if (c.mode === 2) {
      // 只用刻度 V：V = 0 時總體積 = V₀ ⇒ T = T₁·V₀/(V₁+V₀)
      const expected = ((c.Tlow + K0) * c.V0) / (c.V1 + c.V0) - K0;
      near(sim.fit.scaleZeroC, expected, 1e-9, 'scale-only zero');
      if (c.V0 > 0) assert.ok(sim.fit.scaleZeroC > -K0 + 1);
    }
  } else {
    // 3. 死體積修正：V 對 1/P 為直線，截距 −V₀、斜率 = P(V+V₀)
    const r = regress(
      times.map(t => 1 / sim.sample(t).pressure),
      times.map(t => sim.sample(t).volume)
    );
    assert.ok(Math.abs(-r.a - c.V0) < 1e-6, 'intercept = V0');
    assert.ok(Math.abs(sim.fit.deadVolume - c.V0) < 1e-6, 'model dead volume');
    near(r.b, atm * (c.V1 + c.V0), 1e-9, 'slope = nRT');
    // P 對 1/V：無死體積時過原點；有死體積時截距不為零（線性化失敗）
    const q = regress(
      times.map(t => 1 / sim.sample(t).volume),
      times.map(t => sim.sample(t).pressure)
    );
    if (c.V0 === 0) assert.ok(Math.abs(q.a) < 1e-9 * atm);
    else assert.ok(Math.abs(q.a) > 0.5, `P–1/V intercept ${q.a}`);
    // 刻度 PV 在 V₀ > 0 時不固定（推到最小時變小）
    const pvs = times.map(t => sim.sample(t).pvScale),
      spread = Math.max(...pvs) - Math.min(...pvs);
    if (c.V0 === 0) assert.ok(spread < 1e-9 * atm * c.V1);
    else assert.ok(spread > 0.05 * atm * c.V1 * (c.V0 / (c.V1 + c.V0)));
  }
  // 4. 圖表：每條曲線在自己的範圍內有限（量測區間之外刻意是 NaN）
  const plot = sim.positionPlot;
  for (let i = 0; i <= 50; i++) {
    const x = plot.min + ((plot.max - plot.min) * i) / 50;
    plot.series.forEach((sr, j) => {
      const v = sr.value(x, s0);
      if (!(c.mode > 0 && j === plot.series.length - 1)) assert.ok(Number.isFinite(v), sr.label);
    });
  }
  const cur = sim.sample(7)[plot.key];
  assert.ok(cur >= plot.min && cur <= plot.max, 'current point inside plot');
  // 所有讀值有限
  for (const t of [0, 5, 10, 15, 20])
    for (const key of ['x', 'y', 'z', ...def.metrics.map(m => m.key), ...def.plotMetrics.map(m => m.key)])
      assert.ok(Number.isFinite(sim.sample(t)[key]), key);
  cases++;
}

// 5. 極限：無死體積時最小體積 0.4V₁ ⇒ P = 2.5 atm；圖表軸切換不改變物理
near(run({ mode: 0, V0: 0 }).sample(D / 2).pressure, 2.5 * atm, 1e-12, 'Boyle 2.5 atm');
for (const axis of [0, 1, 2]) {
  const sim = run({ mode: 0, axis });
  near(sim.sample(13).pressure, run({ mode: 0 }).sample(13).pressure, 1e-15);
  const key = sim.positionPlot.key;
  // 第一條曲線在目前點的值 = 壓力讀數
  near(sim.positionPlot.series[0].value(sim.sample(13)[key]), sim.sample(13).pressure, 1e-9, 'plot passes through state');
}
// 定容：Tlow → Thigh 的壓力比 = 絕對溫度比（不是攝氏比）
const iso = run({ mode: 1, Tlow: 0, Thigh: 100 });
near(iso.sample(D).pressure / iso.sample(0).pressure, 373.15 / 273.15, 1e-12);
assert.ok(def.metrics.length <= 3);
for (const p of def.params) {
  const k = (p.value - p.min) / p.step;
  assert.ok(Math.abs(k - Math.round(k)) < 1e-9 && p.value >= p.min && p.value <= p.max, p.id);
}
const t0 = performance.now();
run({ mode: 2 });
const ms = performance.now() - t0;
console.log(
  `PASS gas-laws: PV=nRT every instant, isothermal P(V+V0) const, scale-PV drift = P·V0, P/T & V/T const, extrapolated zero = −273.15 °C (two-point & regression), V-vs-1/P intercept = −V0, scale-only zero shift, endpoints finite (${cases} cases, build ${ms.toFixed(1)} ms)`
);
