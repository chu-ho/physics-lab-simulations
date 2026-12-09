'use strict';
// 電表改裝：改裝公式（以滿刻度時節點分析的分流／分壓重新推得 I_g）、負載誤差與獨立節點分析（高斯消去）一致、
// 指針偏轉與電源電壓成正比、滿刻度事件、誤差只與電阻比有關、端點有限。
const assert = require('node:assert/strict');
const M = require('../mechanics-models.js');
require('../models/meter-conversion.js');
const def = M.defs.find(d => d.id === 'meter-conversion');
const base = M.defaults(def);
const run = o => def.build({ ...base, ...o });
const near = (a, b, tol = 1e-9, msg = '') =>
  assert.ok(Math.abs(a - b) <= tol * Math.max(1, Math.abs(b)), `${msg} ${a} ≠ ${b}`);
let cases = 0;

function gauss(A, b) {
  const n = b.length,
    m = A.map((row, i) => [...row, b[i]]);
  for (let c = 0; c < n; c++) {
    let p = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(m[r][c]) > Math.abs(m[p][c])) p = r;
    [m[c], m[p]] = [m[p], m[c]];
    for (let r = 0; r < n; r++) {
      if (r === c) continue;
      const f = m[r][c] / m[c][c];
      for (let k = c; k <= n; k++) m[r][k] -= f * m[c][k];
    }
  }
  return m.map((row, i) => row[n] / row[i]);
}
// 通用：給電阻表 [i, j, R] 與一個理想電壓源（節點 s+ 對地 E），解節點電壓
function solve(n, resistors, sNode, E) {
  const size = n + 1,
    A = Array.from({ length: size }, () => Array(size).fill(0)),
    b = Array(size).fill(0);
  for (const [i, j, R] of resistors) {
    const g = 1 / R;
    if (i) A[i - 1][i - 1] += g;
    if (j) A[j - 1][j - 1] += g;
    if (i && j) {
      A[i - 1][j - 1] -= g;
      A[j - 1][i - 1] -= g;
    }
  }
  A[sNode - 1][n] = 1;
  A[n][sNode - 1] = 1;
  b[n] = E;
  return [0, ...gauss(A, b).slice(0, n)];
}

// 1. 安培計：電表元件明確展開成 R_g ∥ R_s。滿刻度電流 I 直接注入兩個並聯元件，檢流計分到的電流應為 I_g
for (const ig of [50, 200, 1000])
  for (const rg of [20, 100, 1000])
    for (const ampRange of [10, 200, 1000]) {
      const sim = run({ mode: 0, ig, rg, ampRange }),
        d = sim.design;
      // 獨立：電流 I 注入兩個並聯電阻 → 兩端電壓 I/(1/R_g + 1/R_s)，檢流計電流 = 電壓/R_g
      const I = ampRange / 1000,
        v = I / (1 / rg + 1 / d.shunt);
      near(v / rg, ig * 1e-6, 1e-12, 'full-scale galvanometer current');
      assert.ok(d.shunt > 0 && d.shunt < rg, 'shunt smaller than Rg');
      // 測試電路：節點 1 = 電源＋、節點 2 = 電表另一端；電表 = R_g ∥ R_s 兩個元件、負載 R 接地
      for (const loadA of [1, 37, 200])
        for (const emf of [1, 12, 30]) {
          const V = solve(2, [[1, 2, rg], [1, 2, d.shunt], [2, 0, loadA]], 1, emf),
            Igalv = (V[1] - V[2]) / rg,
            Itotal = V[2] / loadA,
            s = run({ mode: 0, ig, rg, ampRange, loadA, emf }).sample(10);
          near(s.reading, Itotal * 1000, 1e-9, 'ammeter reading');
          near(s.galv, Igalv * 1e6, 1e-9, 'galv current');
          near(s.ideal, (emf / loadA) * 1000, 1e-12);
          near(s.loadError, (100 * (Itotal - emf / loadA)) / (emf / loadA), 1e-9, 'loading error');
          near(s.deflection, (100 * Itotal) / I, 1e-9);
          near(s.deflection / 100, Igalv / (ig * 1e-6), 1e-9, 'deflection ∝ galvanometer current');
        }
      cases++;
    }

// 2. 伏特計：R_m 與 R_g 串聯；滿刻度電壓 V 時檢流計恰好 I_g；分壓測試與節點分析一致
for (const ig of [50, 200, 1000])
  for (const rg of [20, 100, 1000])
    for (const voltRange of [3, 10, 30]) {
      const d = run({ mode: 1, ig, rg, voltRange }).design;
      near(voltRange / (d.multiplier + rg), ig * 1e-6, 1e-12, 'full-scale voltmeter');
      assert.ok(d.multiplier > 0);
      for (const loadV of [100, 5000, 20000])
        for (const emf of [1, 12, 30]) {
          // 節點 1 = 電源＋、2 = 分壓中點、3 = R_m 與 R_g 之間；R_m 接 2–3、R_g 接 3–地
          const V = solve(3, [[1, 2, loadV], [2, 0, loadV], [2, 3, d.multiplier], [3, 0, rg]], 1, emf),
            s = run({ mode: 1, ig, rg, voltRange, loadV, emf }).sample(10);
          near(s.reading, V[2], 1e-9, 'voltmeter reading');
          near(s.galv, (V[3] / rg) * 1e6, 1e-9, 'voltmeter galv');
          near(s.loadError, (100 * (V[2] - emf / 2)) / (emf / 2), 1e-9, 'voltmeter loading error');
          assert.ok(s.loadError < 0, 'voltmeter reads low');
          near(s.deflection / 100, V[3] / rg / (ig * 1e-6), 1e-9);
        }
      cases++;
    }

// 3. 滿刻度事件：該時刻檢流計電流 = I_g；偏轉與電源電壓成正比；誤差與電源電壓無關
for (const o of [
  { mode: 0, emf: 30, loadA: 50 },
  { mode: 1, emf: 30, loadV: 1000 }
]) {
  const sim = run(o);
  assert.equal(sim.events.length, 1);
  const s = sim.sample(sim.events[0].t);
  near(s.galv, base.ig, 1e-9, 'event galv = Ig');
  near(s.deflection, 100, 1e-9);
  near(sim.sample(2).deflection * 2, sim.sample(4).deflection, 1e-12);
  near(sim.sample(1).loadError, sim.sample(9).loadError, 1e-9);
  near(run({ ...o, emf: 3 }).sample(10).loadError, sim.sample(10).loadError, 1e-9);
  cases++;
}
// 量程內不觸發事件
assert.equal(run({ mode: 0 }).events.length, 0);
// 誤差趨勢：安培計 R 越小誤差越大；伏特計 R 越大誤差越大
assert.ok(Math.abs(run({ mode: 0, loadA: 2 }).sample(10).loadError) > Math.abs(run({ mode: 0, loadA: 150 }).sample(10).loadError));
assert.ok(Math.abs(run({ mode: 1, loadV: 20000 }).sample(10).loadError) > Math.abs(run({ mode: 1, loadV: 500 }).sample(10).loadError));
// 誤差—電阻曲線與取樣值一致
{
  const sim = run({ mode: 1 });
  near(sim.positionPlot.series[0].value(base.loadV), sim.sample(10).loadError, 1e-12);
}

// 4. 端點：所有讀值有限
for (const q of def.params)
  for (const v of [q.min, q.max])
    for (const mode of [0, 1]) {
      const sim = run({ [q.id]: v, mode });
      for (let i = 0; i <= 20; i++) {
        const s = sim.sample((i / 20) * sim.duration);
        for (const key of ['x', 'y', 'z', ...def.metrics.map(m => m.key), ...def.plotMetrics.map(m => m.key)])
          assert.ok(Number.isFinite(s[key]), key);
      }
      for (const x of [sim.positionPlot.min, sim.positionPlot.max]) assert.ok(Number.isFinite(sim.positionPlot.series[0].value(x)));
      cases++;
    }
assert.ok(def.metrics.length <= 3);
const t0 = performance.now();
run({});
const ms = performance.now() - t0;
assert.ok(ms < 300);
console.log(
  `PASS meter-conversion: shunt/multiplier give Ig at full scale, ammeter & voltmeter loading vs nodal elimination, deflection ∝ galvanometer current, full-scale event, ratio-only error, endpoints (${cases} cases, build ${ms.toFixed(2)} ms)`
);
