'use strict';
// 電偶極在均勻電場：淨力為零、τ = −pE sinθ、U = −pE cosθ、無阻尼能量守恆、
// 大角度週期與橢圓積分一致、小角度極限 2π√(I/pE)、阻尼使能量遞減並停在 θ = 0、不穩定平衡 180°。
const assert = require('node:assert/strict');
const M = require('../mechanics-models.js');
const def = M.defs.find(d => d.id === 'dipole-torque');
const base = M.defaults(def);
const run = o => def.build({ ...base, ...o });
const DT = M.DipoleTorque;
const near = (a, b, tol) => assert.ok(Math.abs(a - b) <= tol * Math.max(1, Math.abs(b)), `${a} ≠ ${b}`);
let cases = 0;

for (const q of [1, 5, 10])
  for (const L of [2, 6, 10])
    for (const E of [2, 10, 20])
      for (const theta0 of [10, 90, 170]) {
        const sim = run({ q, L, E, theta0 }),
          c = sim.parts,
          pE = q * 1e-9 * (L / 100) * E * 1000;
        near(c.k, pE, 1e-12);
        near(c.I, 2 * (base.m / 1000) * (L / 200) ** 2, 1e-12);
        const E0 = sim.sample(0).total;
        near(sim.sample(0).U, -pE * Math.cos((theta0 * Math.PI) / 180) * 1e6, 1e-9);
        for (let i = 0; i <= 60; i++) {
          const s = sim.sample((sim.duration * i) / 60);
          near(s.torque, -pE * Math.sin(s.theta) * 1e6, 1e-9);
          near(s.U, -pE * Math.cos(s.theta) * 1e6, 1e-9);
          assert.ok(Math.abs(s.total - E0) <= 1e-5 * pE * 1e6, `energy drift ${s.total - E0}`);
          assert.equal(s.netForce, 0);
          assert.ok(Math.abs(s.theta) <= ((theta0 + 1e-6) * Math.PI) / 180, 'amplitude cannot grow');
        }
        // 大角度週期：θ 第一次回到 θ0（ω 由負變正處）≈ 橢圓積分週期
        const T = DT.exactPeriod((theta0 * Math.PI) / 180, c.omega0);
        if (T < sim.duration) near(sim.sample(T).theta, (theta0 * Math.PI) / 180, 1e-5);
        if (T / 2 < sim.duration) near(sim.sample(T / 2).theta, (-theta0 * Math.PI) / 180, 1e-5);
        cases++;
      }

// 小角度極限
{
  const sim = run({ theta0: 5 });
  near(sim.period, sim.smallPeriod, 2e-3);
  near(sim.smallPeriod, 2 * Math.PI * Math.sqrt(sim.parts.I / sim.parts.k), 1e-12);
  // 獨立推導：I/pE = 2m(L/2)²/(qLE) = mL/(2qE)，週期 ∝ √(mL/(qE))
  near(run({ theta0: 5, L: 10 }).smallPeriod, sim.smallPeriod * Math.sqrt(10 / base.L), 1e-12);
  near(run({ theta0: 5, q: 2 * base.q, m: 2 * base.m }).smallPeriod, sim.smallPeriod, 1e-12);
  near(run({ theta0: 5, E: base.E / 4 }).smallPeriod, 2 * sim.smallPeriod, 1e-12);
}

// 阻尼：總能遞減，最後停在 p ∥ E（θ → 0，U → −pE）
for (const zeta of [0.1, 0.3, 0.5]) {
  const sim = run({ zeta, theta0: 150 });
  let last = Infinity;
  for (let i = 0; i <= 300; i++) {
    const s = sim.sample((sim.duration * i) / 300);
    assert.ok(s.total <= last + 1e-9);
    last = s.total;
  }
  const end = sim.sample(sim.duration);
  assert.ok(Math.abs(end.thetaDeg) < 5);
  assert.ok(end.U < -0.99 * sim.parts.k * 1e6);
  cases++;
}

// 平衡點：θ0 = 0 不動；θ0 = 180° 為不穩定平衡（數值上停留）；E = 0 不受力矩
assert.ok(Math.abs(run({ theta0: 0 }).sample(15).theta) < 1e-12);
assert.ok(Math.abs(run({ theta0: 180 }).sample(5).thetaDeg - 180) < 1e-3);
{
  const sim = run({ E: 0 });
  near(sim.sample(10).thetaDeg, base.theta0, 1e-12);
  assert.equal(sim.events.length, 0);
}
// 事件時間在範圍內且為週期整數倍
{
  const sim = run({});
  sim.events.forEach((e, i) => near(e.t, (i + 1) * sim.period, 1e-12));
  assert.ok(sim.events.length >= 1);
}
for (const p of def.params) assert.ok(p.value >= p.min && p.value <= p.max);
console.log(`PASS dipole-torque: zero net force, τ = −pE sinθ, U = −pE cosθ, energy conservation, elliptic-integral period, small-angle limit, damping to p ∥ E (${cases} cases)`);
