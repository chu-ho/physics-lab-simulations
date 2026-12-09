'use strict';
// 兩導體球：鏡像解使球面等電位、高斯定律數值通量等於球上電荷、電容矩陣對稱、
// 遠距極限 V = kQ/R 與 Q₁/Q₂ = R₁/R₂、斷開時中性球感應（σ 變號、淨電荷 0）、導體內 E = 0、
// 接上導線後電荷守恆、能量遞減並趨近平衡。
const assert = require('node:assert/strict');
const M = require('../mechanics-models.js');
const def = M.defs.find(d => d.id === 'conductor-spheres');
const base = M.defaults(def);
const run = o => def.build({ ...base, ...o });
const CS = M.ConductorSpheres;
const K = 8.9875517923e9;
const near = (a, b, tol) => assert.ok(Math.abs(a - b) <= tol * Math.max(1e-30, Math.abs(b)) || Math.abs(a - b) < 1e-14, `${a} ≠ ${b}`);
let cases = 0;

// 外部場的直接點電荷求和（不經過 fieldAt 的導體內判斷）
const potential = (charges, x, y) => charges.reduce((sum, c) => sum + (K * c.q) / Math.hypot(x - c.x, y), 0);

for (const [R1, R2, D] of [
  [0.03, 0.01, 0.14],
  [0.02, 0.02, 0.05],
  [0.05, 0.005, 0.06],
  [0.01, 0.04, 0.3]
]) {
  const sys = CS.system(R1, R2, D);
  near(sys.C[0][1], sys.C[1][0], 1e-9); // 互易
  assert.ok(sys.C[0][0] > 0 && sys.C[1][1] > 0 && sys.C[0][1] < 0);
  for (const [Q1, Q2] of [
    [5e-9, 0],
    [2e-9, -3e-9],
    [-1e-9, 4e-9]
  ]) {
    const V = sys.potentials(Q1, Q2),
      charges = sys.chargesFor(V[0], V[1]);
    // 1. 球面等電位
    for (let j = 0; j < 2; j++) {
      const S = sys.spheres[j];
      for (let n = 0; n < 24; n++) {
        const th = (2 * Math.PI * (n + 0.3)) / 24;
        near(potential(charges, S.c + S.R * Math.cos(th), S.R * Math.sin(th)), V[j], 1e-9);
      }
    }
    // 2. 高斯定律：球面外側通量 = Q/ε0；表面 σ 積分 = Q（軸對稱積分）
    for (let j = 0; j < 2; j++) {
      const S = sys.spheres[j],
        N = 4000;
      let total = 0;
      for (let n = 0; n < N; n++) {
        const th = (Math.PI * (n + 0.5)) / N;
        total += CS.sigma(sys, charges, j, th) * 2 * Math.PI * S.R * S.R * Math.sin(th) * (Math.PI / N);
      }
      near(total, j ? Q2 : Q1, 2e-5);
    }
    cases++;
  }
  // 3. 連接後平衡：電位相等、電荷守恆
  const Q = 6e-9,
    Q1 = sys.equilibrium(Q),
    V = sys.potentials(Q1, Q - Q1);
  near(V[0], V[1], 1e-9);
}

// 4. 遠距極限：孤立球 V = kQ/R；相連時 Q₁/Q₂ → R₁/R₂、σ₁/σ₂ → R₂/R₁
{
  const far = CS.system(0.03, 0.01, 1000);
  const V = far.potentials(5e-9, 0);
  near(V[0], (K * 5e-9) / 0.03, 1e-4);
  const Q1 = far.equilibrium(8e-9);
  near(Q1 / (8e-9 - Q1), 3, 1e-4);
  const charges = far.chargesFor(...far.potentials(Q1, 8e-9 - Q1));
  near(CS.sigma(far, charges, 0, 1) / CS.sigma(far, charges, 1, 1), 1 / 3, 1e-3);
}

// 5. 模型：斷開時球 2 淨電荷 0、近側 σ < 0、遠側 σ > 0、電位非零；導體內探針 E = 0、電位 = 該球電位
{
  const sim = run({ mode: 0, Q: 5 });
  const s0 = sim.sample(0);
  near(s0.Q2, 0, 1e-12);
  assert.ok(sim.sigmaProfile[1][18] < 0 && sim.sigmaProfile[1][0] > 0, 'induced charges on neutral sphere');
  assert.ok(s0.V2 > 0);
  for (let i = 0; i <= 400; i++) {
    const t = (sim.duration * i) / 400,
      s = sim.sample(t);
    if (s.inside) {
      assert.equal(s.probeE, 0);
      near(s.probeV, s.inside === 1 ? s.V1 : s.V2, 1e-12);
    }
  }
  // 探針在球外靠近表面時電位連續接到球的電位
  const S = sim.sys.spheres[0],
    f = CS.fieldAt(sim.sys, sim.still.charges, sim.still.V, S.c - S.R * 1.0001, 0);
  near(f.V, sim.still.V[0], 1e-3);
  cases++;
}
{
  const sim = run({ mode: 1, Q: 5, R1: 3, R2: 1, D: 14 });
  const s = sim.sample(5);
  near(s.V1, s.V2, 1e-9);
  near(s.Q1 + s.Q2, 5, 1e-12);
  assert.ok(s.Q1 > s.Q2 && s.Q2 > 0);
  // 小球表面平均 σ 較大
  const avg = list => list.reduce((a, b) => a + b, 0) / list.length;
  assert.ok(avg(sim.sigmaProfile[1]) > avg(sim.sigmaProfile[0]));
  cases++;
}

// 6. 接上導線瞬間：t < 1 s 未流動，之後指數趨近平衡；總電荷守恆、靜電能遞減
for (const Q of [-8, 3, 10]) {
  const sim = run({ mode: 2, Q });
  near(sim.sample(0.5).Q1, Q, 1e-12);
  let lastEnergy = Infinity;
  for (let i = 0; i <= 200; i++) {
    const s = sim.sample((sim.duration * i) / 200);
    near(s.Q1 + s.Q2, Q, 1e-12);
    assert.ok(s.energyMicro <= lastEnergy + 1e-12);
    lastEnergy = s.energyMicro;
    for (const key of [...def.metrics, ...def.plotMetrics].map(m => m.key)) assert.ok(Number.isFinite(s[key]), key);
  }
  const end = sim.sample(sim.duration),
    tau = CS.TAU;
  assert.ok(Math.abs(end.dV) < Math.abs(sim.sample(1).dV) * Math.exp(-(sim.duration - 1) / tau) * 1.0001 + 1e-9);
  near(sim.sample(1 + tau).Q1 - sim.Qeq * 1e9, (Q - sim.Qeq * 1e9) * Math.exp(-1), 1e-9);
  cases++;
}

// 7. 所有參數端點組合有限
for (const mode of [0, 1, 2])
  for (const R1 of [1, 5])
    for (const R2 of [0.5, 5])
      for (const D of [6, 30]) {
        const sim = run({ mode, R1, R2, D, Q: -10 });
        for (const t of [0, 2, 5, 10]) for (const key of [...def.metrics, ...def.plotMetrics].map(m => m.key)) assert.ok(Number.isFinite(sim.sample(t)[key]), key);
        cases++;
      }
for (const p of def.params) assert.ok(p.value >= p.min && p.value <= p.max);
console.log(`PASS conductor-spheres: equipotential sphere surfaces, Gauss σ integral, reciprocity, far limits, induction on neutral sphere, E = 0 inside, wire transient (${cases} cases)`);
