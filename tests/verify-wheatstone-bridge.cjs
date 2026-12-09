'use strict';
// 惠司同電橋：戴維寧結果與獨立的修正節點分析（高斯消去解線性方程組）比對、平衡條件、
// 零點兩側變號與靈敏度（有限差分）、I_G ∝ ε、R_G 不影響零點、端點參數全部有限。
const assert = require('node:assert/strict');
const M = require('../mechanics-models.js');
require('../models/wheatstone-bridge.js');
const def = M.defs.find(d => d.id === 'wheatstone-bridge');
const base = M.defaults(def);
const run = o => def.build({ ...base, ...o });
const near = (a, b, tol = 1e-9, msg = '') =>
  assert.ok(Math.abs(a - b) <= tol * Math.max(1, Math.abs(b)), `${msg} ${a} ≠ ${b}`);
let cases = 0;

// 獨立求解：修正節點分析。未知量 V_A、V_B、V_D、I_s（C 接地）。電池支路 V_A − 0 = ε − r·I_s。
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
function nodal([a1, a2, b1, b2], emf, r, Rg) {
  const g = R => 1 / R;
  // 節點 A：(V_A−V_B)/a1 + (V_A−V_D)/b1 − I_s = 0
  // 節點 B：(V_B−V_A)/a1 + V_B/a2 + (V_B−V_D)/Rg = 0
  // 節點 D：(V_D−V_A)/b1 + V_D/b2 + (V_D−V_B)/Rg = 0
  // 電池：V_A + r I_s = ε
  const A = [
    [g(a1) + g(b1), -g(a1), -g(b1), -1],
    [-g(a1), g(a1) + g(a2) + g(Rg), -g(Rg), 0],
    [-g(b1), -g(Rg), g(b1) + g(b2) + g(Rg), 0],
    [1, 0, 0, r]
  ];
  const [VA, VB, VD, Is] = gauss(A, [0, 0, 0, emf]);
  return { Ig: (VB - VD) / Rg, Is, VA, VB, VD, ia1: (VA - VB) / a1, ib1: (VA - VD) / b1 };
}
const { arms, slideAt } = M.WheatstoneBridge;

// 1. 四電阻電橋：各組參數下 I_G、電池電流、臂電流與節點分析一致
for (const emf of [1, 6, 12])
  for (const rb of [0, 0.5, 5])
    for (const [r1, r2, r3, rx] of [
      [100, 100, 30, 47],
      [10, 200, 1, 200],
      [200, 10, 200, 1],
      [50, 120, 77, 90]
    ])
      for (const rg of [10, 500]) {
        const p = { ...base, mode: 0, emf, rb, r1, r2, r3, rx, rg },
          s = def.build(p).sample(3),
          ref = nodal(arms(p, r3), emf, rb, rg);
        near(s.ig, ref.Ig * 1e6, 1e-9, 'Ig');
        near(s.battery, ref.Is * 1000, 1e-9, 'battery');
        near(s.ia1, ref.ia1 * 1000, 1e-9, 'ia1');
        near(s.ib1, ref.ib1 * 1000, 1e-9, 'ib1');
        // 戴維寧電壓 = 檢流計斷開（R_G → ∞）時的 V_B − V_D
        near(s.vth, (() => { const o = nodal(arms(p, r3), emf, rb, 1e12); return (o.VB - o.VD) * 1000; })(), 1e-6, 'Vth');
        cases++;
      }

// 2. 平衡：R₃ = R₁Rₓ/R₂ 時 I_G = 0，推算 Rₓ = 真值；偏離兩側 I_G 變號
for (const [r1, r2, rx] of [
  [100, 100, 47],
  [50, 100, 60],
  [200, 100, 30]
]) {
  const r3 = (r1 * rx) / r2;
  const s = run({ mode: 0, r1, r2, rx, r3 }).sample(0);
  near(s.ig, 0, 1e-9, 'balanced Ig');
  near(s.estimate, rx, 1e-12);
  const lo = run({ mode: 0, r1, r2, rx, r3: r3 - 1 }).sample(0).ig,
    hi = run({ mode: 0, r1, r2, rx, r3: r3 + 1 }).sample(0).ig;
  assert.ok(lo * hi < 0, 'sign change around balance');
  cases++;
}

// 3. 滑線電橋：沿線各點與節點分析一致；零點 l = LRₓ/(Rₓ+R)，與 ε、R_G、r、電阻線電阻無關
for (const [rx, rk, rw, rg, emf, rb] of [
  [47, 20, 4, 50, 6, 0.5],
  [1, 100, 1, 10, 1, 0],
  [200, 1, 20, 500, 12, 5],
  [80, 80, 10, 200, 3, 1]
]) {
  const p = { ...base, mode: 1, rx, rk, rw, rg, emf, rb },
    sim = def.build(p);
  for (let i = 0; i <= 20; i++) {
    const t = (i / 20) * sim.duration,
      s = sim.sample(t),
      ref = nodal(arms(p, slideAt(t)), emf, rb, rg);
    near(s.ig, ref.Ig * 1e6, 1e-8, 'slide Ig');
    near(s.slideCm, 100 * slideAt(t), 1e-12);
  }
  const l0 = rx / (rx + rk);
  near(sim.nullSlide, l0, 1e-12);
  near(nodal(arms(p, l0), emf, rb, rg).Ig, 0, 1e-12, 'null');
  // 零點兩側 I_G 變號；推算值由 1 mm 取整讀數得出，誤差受讀數解析度限制
  const a = nodal(arms(p, l0 - 0.002), emf, rb, rg).Ig,
    b = nodal(arms(p, l0 + 0.002), emf, rb, rg).Ig;
  assert.ok(a * b < 0);
  near(sim.lRead, Math.round(l0 * 1000) / 1000, 1e-12);
  const dRdl = rk / (1 - l0) ** 2; // dRₓ/dl
  assert.ok(Math.abs(sim.estimateNull - rx) <= dRdl * 0.0005 * 1.01 + 1e-9, 'estimate within 0.5 mm reading error');
  // 事件時間：滑鍵正好在零點
  const ev = sim.events[0];
  if (ev) near(sim.sample(ev.t).ig, 0, 1e-6, 'event at null');
  // 靈敏度：與節點分析的有限差分（不同步長）一致，單位 μA/cm
  const h = 1e-5,
    fd = ((nodal(arms(p, l0 + h), emf, rb, rg).Ig - nodal(arms(p, l0 - h), emf, rb, rg).Ig) / (2 * h)) * 1e6 * 0.01;
  near(sim.sensitivity, fd, 1e-5, 'sensitivity');
  // I_G 與 ε 成正比
  const s1 = def.build({ ...p, emf: 2 }).sample(2).ig,
    s2 = def.build({ ...p, emf: 4 }).sample(2).ig;
  near(s2, 2 * s1, 1e-9);
  cases++;
}

// 4. 讀數誤差放大：l 的 1 mm 誤差造成的 Rₓ 相對誤差 ≈ L·Δl/(l(L−l))，零點在中點時最小（由取樣的推算值差分檢查）；
//    R_G 越大零點靈敏度越小
{
  const amplification = rk => {
    const sim = run({ mode: 1, rx: 50, rk, rw: 5 }),
      t = sim.events[0].t,
      dt = 0.01,
      a = sim.sample(t - dt),
      b = sim.sample(t + dt);
    return (b.estimate - a.estimate) / 50 / ((b.slideCm - a.slideCm) / 100);
  };
  for (const rk of [10, 50, 100]) {
    const l = 50 / (50 + rk);
    near(amplification(rk), 1 / (l * (1 - l)), 1e-3, 'error amplification');
  }
  assert.ok(amplification(50) < amplification(10) && amplification(50) < amplification(100));
  assert.ok(Math.abs(run({ mode: 1, rg: 10 }).sensitivity) > Math.abs(run({ mode: 1, rg: 500 }).sensitivity));
  cases++;
}

// 5. 端點與混合組合：所有讀值有限，事件在時間範圍內
for (const p of def.params)
  for (const v of [p.min, p.max])
    for (const mode of [0, 1]) {
      const sim = run({ [p.id]: v, mode });
      for (let i = 0; i <= 10; i++) {
        const s = sim.sample((i / 10) * sim.duration);
        for (const key of ['x', 'y', 'z', ...def.metrics.map(m => m.key), ...def.plotMetrics.map(m => m.key)])
          assert.ok(Number.isFinite(s[key]), key);
      }
      assert.ok(Number.isFinite(sim.sensitivity) && Number.isFinite(sim.estimateNull));
      for (const e of sim.events) assert.ok(e.t >= 0 && e.t <= sim.duration);
      for (const x of [sim.positionPlot.min, sim.positionPlot.max]) assert.ok(Number.isFinite(sim.positionPlot.series[0].value(x)));
      cases++;
    }
assert.ok(def.metrics.length <= 3);
const t0 = performance.now();
run({ mode: 1 });
const ms = performance.now() - t0;
assert.ok(ms < 300);
console.log(
  `PASS wheatstone-bridge: Thevenin vs nodal elimination, balance R2R3/R1, slide-wire null Rx=Rl/(L-l), sign change, sensitivity FD, Ig∝ε, endpoints (${cases} cases, build ${ms.toFixed(2)} ms)`
);
