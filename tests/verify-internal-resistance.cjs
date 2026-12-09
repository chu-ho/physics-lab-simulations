'use strict';
// 電池內電阻：三種接法的讀數對照獨立修正節點分析（高斯消去）；無雜訊時擬合精確還原 ε、r（理想）或系統誤差公式；
// 擬合以殘差正交條件（Σe = 0、ΣeI = 0）獨立檢查；固定種子可重現、不同種子不同；點出現時刻；端點有限。
const assert = require('node:assert/strict');
const M = require('../mechanics-models.js');
require('../models/internal-resistance.js');
const def = M.defs.find(d => d.id === 'internal-resistance');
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
// 網路表 MNA：電阻 [i, j, R]（R = 0 以 0 V 電壓源代替）、電壓源 [i(+), j, E]；節點 0 接地
function mna(n, resistors, sources) {
  const vs = [...sources, ...resistors.filter(r => r[2] === 0)],
    res = resistors.filter(r => r[2] > 0),
    size = n + vs.length,
    A = Array.from({ length: size }, () => Array(size).fill(0)),
    b = Array(size).fill(0);
  for (const [i, j, R] of res) {
    const g = 1 / R;
    if (i) A[i - 1][i - 1] += g;
    if (j) A[j - 1][j - 1] += g;
    if (i && j) {
      A[i - 1][j - 1] -= g;
      A[j - 1][i - 1] -= g;
    }
  }
  vs.forEach(([i, j, E], k) => {
    const row = n + k;
    if (i) (A[i - 1][row] += 1), (A[row][i - 1] += 1);
    if (j) (A[j - 1][row] -= 1), (A[row][j - 1] -= 1);
    b[row] = E;
  });
  return [0, ...gauss(A, b).slice(0, n)];
}
// 節點：1 = 理想電動勢＋端、2 = 電池端子（內阻之後）、3 = 安培計與變阻器之間、4 = 安培計出口（接法 2）
function reference(p, R) {
  if (p.conn === 1) {
    // 電池端子 2；伏特計 2–0；安培計 2–3；變阻器 3–0
    const V = mna(3, [[1, 2, p.r], [2, 0, p.rv], [2, 3, p.ra], [3, 0, R]], [[1, 0, p.emf]]);
    return { V: V[2], I: V[3] / R };
  }
  if (p.conn === 2) {
    // 電池端子 2 → 安培計 → 節點 3；伏特計 3–0；變阻器 3–0；安培計電流 = (V2 − V3)/R_A（R_A = 0 時用總電流）
    const V = mna(3, [[1, 2, p.r], [2, 3, p.ra], [3, 0, p.rv], [3, 0, R]], [[1, 0, p.emf]]);
    return { V: V[3], I: V[3] / p.rv + V[3] / R };
  }
  const V = mna(2, [[1, 2, p.r], [2, 0, R]], [[1, 0, p.emf]]);
  return { V: V[2], I: V[2] / R };
}

// 1. 讀數與網路表一致；無雜訊擬合 = 系統誤差公式（由網路表讀數獨立擬合比對）
for (const conn of [0, 1, 2])
  for (const emf of [1, 3, 12])
    for (const r of [0, 1, 5])
      for (const [rv, ra] of [
        [50, 0],
        [500, 0.5],
        [5000, 2]
      ])
        for (const n of [4, 12]) {
          const p = { ...base, conn, emf, r, rv, ra, n, noise: 0 },
            sim = def.build(p);
          for (const q of sim.points) {
            const ref = reference(p, q.R);
            near(q.V, ref.V, 1e-9, 'V');
            near(q.I, ref.I, 1e-9, 'I');
          }
          // 系統誤差的獨立推導：由兩個極端點的網路表讀數求直線
          const a = reference(p, sim.points[0].R),
            b = reference(p, sim.points.at(-1).R),
            slope = (b.V - a.V) / (b.I - a.I),
            intercept = a.V - slope * a.I;
          near(sim.fullFit.emf, intercept, 1e-8, 'fit emf');
          near(sim.fullFit.r, -slope, 1e-7, 'fit r');
          if (conn === 0) {
            near(sim.fullFit.emf, emf, 1e-9);
            near(sim.fullFit.r, r, 1e-7);
          } else if (conn === 1) {
            near(sim.fullFit.emf, (emf * rv) / (rv + r), 1e-9);
            near(sim.fullFit.r, (r * rv) / (rv + r), 1e-7);
            if (r > 0) assert.ok(sim.fullFit.emf < emf && sim.fullFit.r < r);
          } else {
            near(sim.fullFit.emf, emf, 1e-9);
            near(sim.fullFit.r, r + ra, 1e-7);
          }
          near(sim.apparent.emf, sim.fullFit.emf, 1e-8);
          near(sim.apparent.r, sim.fullFit.r, 1e-7);
          cases++;
        }

// 2. 有雜訊：最小平方的殘差正交條件 Σe = 0、Σe·I = 0；固定種子可重現、不同種子不同
for (const seed of [1, 7, 20])
  for (const noise of [5, 20]) {
    const p = { ...base, conn: 1, noise, seed, n: 10 },
      a = def.build(p),
      b = def.build(p),
      { emf, r } = a.fullFit;
    let s0 = 0,
      s1 = 0;
    for (const q of a.points) {
      const e = q.V - (emf - r * q.I);
      s0 += e;
      s1 += e * q.I;
    }
    near(s0, 0, 1e-10, 'Σe');
    near(s1, 0, 1e-10, 'ΣeI');
    assert.deepEqual(
      a.points.map(q => [q.V, q.I]),
      b.points.map(q => [q.V, q.I])
    );
    const other = def.build({ ...p, seed: (seed % 20) + 1 });
    assert.notDeepEqual(
      a.points.map(q => q.V),
      other.points.map(q => q.V)
    );
    // 雜訊大小：偏差的量級與 σ 一致（10 點的均方根在 0.2σ–3σ 之間）
    const rms = Math.sqrt(a.points.reduce((s, q) => s + (q.V - q.trueV) ** 2, 0) / a.points.length) * 1000;
    assert.ok(rms > 0.2 * noise && rms < 3 * noise, 'noise scale ' + rms);
    cases++;
  }
// 常態亂數的統計性質（大量樣本）：平均 ≈ 0、變異數 ≈ 1
{
  const z = M.InternalResistance.normals(3, 200000),
    mean = z.reduce((s, v) => s + v, 0) / z.length,
    variance = z.reduce((s, v) => s + (v - mean) ** 2, 0) / z.length;
  assert.ok(Math.abs(mean) < 0.01 && Math.abs(variance - 1) < 0.01);
  cases++;
}

// 3. 播放：點在 t_k = 9k/(n−1) 出現；目前擬合使用已出現的點；變阻器由最大值調到 0.5 Ω
{
  const sim = run({ n: 6 });
  for (let k = 0; k < 6; k++) {
    near(sim.points[k].t, (9 * k) / 5, 1e-12);
    near(sim.events[k].t, sim.points[k].t, 1e-12);
    assert.equal(sim.sample(sim.points[k].t).count, k + 1);
  }
  assert.equal(sim.sample(0).fitEmf, 0);
  near(sim.sample(10).fitEmf, sim.fullFit.emf, 1e-12);
  near(sim.sample(0).R, base.rmax, 1e-12);
  near(sim.sample(9).R, 0.5, 1e-12);
  near(sim.sample(10).V, reference(base, 0.5).V, 1e-9);
  // 兩點時擬合 = 過兩點直線
  const s2 = sim.sample(sim.points[1].t),
    [a, b] = sim.points,
    slope = (b.V - a.V) / (b.I - a.I);
  near(s2.fitR, -slope, 1e-9);
  // positionPlot 的擬合直線使用目前狀態
  near(sim.positionPlot.series[1].value(0, sim.sample(10)), sim.fullFit.emf, 1e-12);
  assert.ok(Number.isNaN(sim.positionPlot.series[1].value(0, sim.sample(0))));
  cases++;
}

// 4. 端點：所有讀值有限
for (const q of def.params)
  for (const v of [q.min, q.max])
    for (const conn of [0, 1, 2]) {
      const sim = run({ [q.id]: v, conn, noise: 20 });
      for (let i = 0; i <= 20; i++) {
        const s = sim.sample((i / 20) * sim.duration);
        for (const key of ['x', 'y', 'z', ...def.metrics.map(m => m.key), ...def.plotMetrics.map(m => m.key)])
          assert.ok(Number.isFinite(s[key]), key);
      }
      assert.ok(Number.isFinite(sim.fullFit.emf) && Number.isFinite(sim.fullFit.r) && Number.isFinite(sim.Imax));
      cases++;
    }
assert.ok(def.metrics.length <= 3);
const t0 = performance.now();
run({ n: 12, noise: 5 });
const ms = performance.now() - t0;
assert.ok(ms < 300);
console.log(
  `PASS internal-resistance: readings vs MNA netlist (3 connections), exact ε/r recovery, systematic-error formulas, residual orthogonality, seeded reproducibility, playback points, endpoints (${cases} cases, build ${ms.toFixed(2)} ms)`
);
