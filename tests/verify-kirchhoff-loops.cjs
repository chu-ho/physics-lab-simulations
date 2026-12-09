'use strict';
// 克希荷夫雙迴路：網目分析（模型）對照獨立的修正節點分析網路表（高斯消去），也對照節點電位閉式解；
// 節點電流和 = 0、每迴路電位升降和 = 0、巡行點在各節點的電位與網路表節點電壓一致、功率收支、端點有限。
const assert = require('node:assert/strict');
const M = require('../mechanics-models.js');
require('../models/kirchhoff-loops.js');
const def = M.defs.find(d => d.id === 'kirchhoff-loops');
const base = M.defaults(def);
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
// 網路表：節點 0 = Q（接地）、1 = 左電池＋、2 = r1/R1 之間、3 = P、4 = 右電池＋、5 = r2/R2 之間。
// 內電阻為 0 時以導線（0 V 電壓源）處理，所以每個元件都用通用 MNA 印記。
function netlist(p) {
  const resistors = [
    [1, 2, p.r1],
    [2, 3, p.R1],
    [4, 5, p.r2],
    [5, 3, p.R2],
    [3, 0, p.R3]
  ];
  const sources = [
    [1, 0, p.e1],
    [4, 0, p.e2]
  ];
  const wires = resistors.filter(r => r[2] === 0).map(r => [r[0], r[1], 0]);
  const res = resistors.filter(r => r[2] > 0),
    vs = [...sources, ...wires],
    n = 5,
    size = n + vs.length,
    A = Array.from({ length: size }, () => Array(size).fill(0)),
    b = Array(size).fill(0),
    idx = k => k - 1;
  for (const [i, j, R] of res) {
    const g = 1 / R;
    if (i) A[idx(i)][idx(i)] += g;
    if (j) A[idx(j)][idx(j)] += g;
    if (i && j) {
      A[idx(i)][idx(j)] -= g;
      A[idx(j)][idx(i)] -= g;
    }
  }
  vs.forEach(([i, j, E], k) => {
    const row = n + k;
    if (i) {
      A[idx(i)][row] += 1;
      A[row][idx(i)] += 1;
    }
    if (j) {
      A[idx(j)][row] -= 1;
      A[row][idx(j)] -= 1;
    }
    b[row] = E;
  });
  const x = gauss(A, b),
    V = [0, ...x.slice(0, n)];
  return {
    V,
    I1: (V[2] - V[3]) / p.R1, // 左支路向上
    I2: (V[5] - V[3]) / p.R2,
    I3: V[3] / p.R3,
    sourceCurrent: x.slice(n, n + 2) // MNA 電壓源電流（由＋端流入電源為正）
  };
}
const { nodePotential, walk } = M.KirchhoffLoops;
const grid = [];
for (const e1 of [0, 6, 12])
  for (const e2 of [0, 3, 12])
    for (const [R1, R2, R3] of [
      [2, 4, 6],
      [1, 20, 1],
      [20, 1, 20],
      [5.5, 7, 3]
    ])
      for (const [r1, r2] of [
        [0, 0],
        [0.5, 0.5],
        [2, 0.3]
      ])
        grid.push({ ...base, e1, e2, R1, R2, R3, r1, r2 });
for (const p of grid) {
  const sim = def.build(p),
    s = sim.sample(2),
    ref = netlist(p);
  // 1. 網目分析（模型）＝ 網路表節點分析 ＝ 節點電位閉式
  near(s.I1, ref.I1, 1e-9, 'I1');
  near(s.I2, ref.I2, 1e-9, 'I2');
  near(s.I3, ref.I3, 1e-9, 'I3');
  near(s.VP, ref.V[3], 1e-9, 'VP');
  near(nodePotential(p), ref.V[3], 1e-9, 'node formula');
  // 電池支路電流也等於 MNA 的電壓源電流（方向相反）
  near(-ref.sourceCurrent[0], s.I1, 1e-9);
  near(-ref.sourceCurrent[1], s.I2, 1e-9);
  // 2. 節點電流和 = 0
  near(s.nodeSum, 0, 1e-12);
  near(ref.I1 + ref.I2, ref.I3, 1e-9);
  // 3. 迴路電位升降和 = 0；巡行點走完一圈回到 0 V
  near(sim.loopSum[0], 0, 1e-9);
  near(sim.loopSum[1], 0, 1e-9);
  near(sim.sample(5 - 1e-9).walkV, 0, 1e-6);
  near(sim.sample(10).walkV, 0, 1e-9);
  // 巡行點經過左電池＋端、r1 之後、到達 P 時，電位等於網路表節點電壓
  for (const [k, node] of [
    [3, 1],
    [5, 2],
    [8, 3]
  ]) {
    const path = sim.paths[0],
      L = path.slice(1).map((q, i) => Math.hypot(q[0] - path[i][0], q[1] - path[i][1])),
      f = L.slice(0, k).reduce((a, v) => a + v, 0) / L.reduce((a, v) => a + v, 0);
    near(walk(path, f).V, ref.V[node], 1e-9, 'walk node ' + node);
    near(sim.sample(5 * f).walkV, ref.V[node], 1e-6, 'walk sample ' + node);
  }
  // 4. 功率收支：電池輸出 ＝ 電阻（含內電阻）耗散
  near(s.P1 + s.P2, s.heat, 1e-9, 'power');
  near(p.e1 * ref.I1 + p.e2 * ref.I2, s.heat, 1e-9);
  cases++;
}
// 5. 對稱：左右互換參數，I1 與 I2 互換
{
  const a = def.build({ ...base, e1: 9, e2: 4, R1: 3, R2: 7, r1: 0.2, r2: 1.1 }).sample(0),
    b = def.build({ ...base, e1: 4, e2: 9, R1: 7, R2: 3, r1: 1.1, r2: 0.2 }).sample(0);
  near(a.I1, b.I2, 1e-12);
  near(a.I2, b.I1, 1e-12);
  near(a.I3, b.I3, 1e-12);
  // 線性疊加：(ε₁, ε₂) 的解 = (ε₁, 0) 的解 + (0, ε₂) 的解
  const c = def.build({ ...base, e1: 9, e2: 0, R1: 3, R2: 7, r1: 0.2, r2: 1.1 }).sample(0),
    d = def.build({ ...base, e1: 0, e2: 4, R1: 3, R2: 7, r1: 0.2, r2: 1.1 }).sample(0);
  near(a.I1, c.I1 + d.I1, 1e-12);
  near(a.I2, c.I2 + d.I2, 1e-12);
  // 預設值：右電池被充電（I₂ < 0）
  assert.ok(def.build(base).sample(0).I2 < 0);
  // 右支路電流為零的條件：ε₂ = V_P（I₂ 對 ε₂ 線性，由兩點求根）
  const at0 = netlist({ ...base, e2: 0 }),
    e2Zero = -at0.I2 / (netlist({ ...base, e2: 1 }).I2 - at0.I2),
    zero = def.build({ ...base, e2: e2Zero }).sample(0);
  near(zero.I2, 0, 1e-9);
  near(zero.VP, e2Zero, 1e-9);
  cases++;
}
// 6. 端點：所有讀值有限、巡行點落在 bounds 內
for (const q of def.params)
  for (const v of [q.min, q.max]) {
    const sim = def.build({ ...base, [q.id]: v });
    for (let i = 0; i <= 40; i++) {
      const s = sim.sample((i / 40) * sim.duration);
      for (const key of ['x', 'y', 'z', ...def.metrics.map(m => m.key), ...def.plotMetrics.map(m => m.key)])
        assert.ok(Number.isFinite(s[key]), key);
      assert.ok(s.x >= sim.bounds.min[0] && s.x <= sim.bounds.max[0] && s.y >= sim.bounds.min[1] && s.y <= sim.bounds.max[1]);
    }
    cases++;
  }
assert.ok(def.metrics.length <= 3);
const t0 = performance.now();
def.build(base);
const ms = performance.now() - t0;
assert.ok(ms < 300);
console.log(
  `PASS kirchhoff-loops: mesh vs MNA netlist vs node formula, KCL sum 0, KVL loop sums 0, walker node potentials, power balance, symmetry, superposition, endpoints (${cases} cases, build ${ms.toFixed(2)} ms)`
);
