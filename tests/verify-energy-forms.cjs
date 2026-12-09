'use strict';
// 能量的形式與轉換：以獨立 RK4（直接積分力矩方程與功率）比對解析解；每一刻能量總和 = mgh；
// 終端速度解析式；零摩擦、零負載（k = 0）與自由落體極限；落地時刻與事件；端點組合有限。
const assert = require('node:assert/strict');
const M = require('../mechanics-models.js');
require('../models/energy-forms.js');
const def = M.defs.find(d => d.id === 'energy-forms');
assert.ok(def, 'energy-forms 未登錄');
const base = M.defaults(def);
const run = o => def.build({ ...base, ...o });
const EF = M.EnergyForms;
const near = (a, b, tol, msg = '') => assert.ok(Math.abs(a - b) <= tol * Math.max(1, Math.abs(b)), `${msg} ${a} ≠ ${b}`);
const g = 9.8,
  R = 0.02,
  I = 1e-3;
let cases = 0;

// 獨立 RK4：狀態 [下落距離 y, 速度 v, 電能, 摩擦熱]，以重物的平動方程寫：
// (m + I/R²) dv/dt = mg − (k²/R_L + b) v / R²；P電 = k²(v/R)²/R_L；P摩 = b(v/R)²
function rk4(p, T, n = 20000) {
  const meff = p.m + I / (R * R),
    f = s => {
      const w = s[1] / R;
      return [s[1], (p.m * g - ((p.k * p.k) / p.RL + p.b) * w / R) / meff, ((p.k * w) ** 2) / p.RL, p.b * w * w];
    };
  let s = [0, 0, 0, 0];
  const h = T / n;
  for (let i = 0; i < n; i++) {
    const k1 = f(s),
      k2 = f(s.map((v, j) => v + (h / 2) * k1[j])),
      k3 = f(s.map((v, j) => v + (h / 2) * k2[j])),
      k4 = f(s.map((v, j) => v + h * k3[j]));
    s = s.map((v, j) => v + (h / 6) * (k1[j] + 2 * k2[j] + 2 * k3[j] + k4[j]));
  }
  return s;
}

// 1. 解析解 vs RK4；能量收支每一刻守恆
for (const o of [
  {},
  { m: 5, h: 3, RL: 1, k: 0.6, b: 0.01 },
  { m: 0.5, RL: 100, k: 0.05, b: 0 },
  { m: 3, RL: 20, k: 0, b: 0.004 },
  { k: 0, b: 0 }
]) {
  const p = { ...base, ...o },
    sim = run(o);
  for (const frac of [0.13, 0.5, 0.91, 1]) {
    const t = sim.duration * frac,
      s = sim.sample(t),
      [y, v, Ee, Ef] = rk4(p, t);
    near(s.drop, y, 1e-7, 'drop');
    near(s.v, v, 1e-7, 'v');
    near(s.Eelec, Ee, 1e-6, 'Eelec');
    near(s.Efric, Ef, 1e-6, 'Efric');
    // 能量收支：各項總和 = mgh（獨立加總）
    const sum = s.U + s.Kt + s.Kr + s.Elight + s.Eheat + s.Efric;
    near(sum, p.m * g * p.h, 1e-9, 'sum');
    near(s.Etotal, p.m * g * p.h, 1e-9);
    near(s.Elight / s.Eelec || 0, s.Eelec > 0 ? p.eta / 100 : 0, 1e-12);
    // 轉動/平動動能比 = I/(mR²)
    if (s.Kt > 0) near(s.Kr / s.Kt, I / (p.m * R * R), 1e-9);
    // 功率平衡：mgv = d(K)/dt + P電 + P摩 → 在終端速度時 mgv = P電 + P摩
    cases++;
  }
}

// 2. 終端速度解析式 v_t = mgR²/(k²/R_L + b)，長時間後 mgv = P電 + P摩
for (const o of [
  { m: 1, h: 3, RL: 5, k: 0.4, b: 0.002 },
  { m: 4, h: 3, RL: 2, k: 0.5, b: 0.005 }
]) {
  const p = { ...base, ...o },
    sim = run(o),
    vt = (p.m * g * R * R) / ((p.k * p.k) / p.RL + p.b);
  near(sim.terminalSpeed, vt, 1e-12);
  const s = sim.sample(sim.duration);
  assert.ok(sim.duration > 12 * sim.parts.tau, 'should reach terminal speed');
  near(s.v, vt, 1e-5);
  near(s.Pgrav, s.Pe + s.Pfric, 1e-4);
  // 獨立：電功率 ε²/R 由電路量計算
  near(s.Pe, (p.k * (s.v / R)) ** 2 / p.RL, 1e-12);
  // 99% 事件時刻速度
  const ev = sim.events.find(e => e.label.includes('99%'));
  near(sim.sample(ev.t).v / vt, 0.99, 2e-3);
  cases++;
}

// 3. 零負載（k = 0）與零摩擦：等加速 a = mgR²/(mR² + I)，落地時間 √(2h/a)，全部變成動能
for (const m of [0.5, 2, 5])
  for (const h of [0.5, 3]) {
    const sim = run({ m, h, k: 0, b: 0 }),
      a = (m * g * R * R) / (m * R * R + I),
      tl = Math.sqrt((2 * h) / a);
    near(sim.landing, tl, 1e-9);
    const s = sim.sample(sim.duration);
    near(s.Kt + s.Kr, m * g * h, 1e-9);
    assert.equal(s.Eelec, 0);
    assert.equal(s.Efric, 0);
    near(s.v, a * tl, 1e-9);
    cases++;
  }
// 零摩擦但有負載：摩擦熱為 0、電能 > 0；零負載但有摩擦：電能為 0
assert.equal(run({ b: 0 }).sample(1).Efric, 0);
assert.ok(run({ b: 0 }).sample(1).Eelec > 0);
assert.equal(run({ k: 0 }).sample(1).Eelec, 0);
assert.ok(run({ k: 0 }).sample(1).Efric > 0);
// 負載越重（R 越小）下落越慢
assert.ok(run({ RL: 2 }).landing > run({ RL: 50 }).landing);

// 4. 落地：下落距離 = h、高度為 0；未落地則停在 180 s
const land = run({});
near(land.sample(land.duration).height, 0, 1e-9);
near(land.sample(land.duration).U, 0, 1e-9);
const slow = run({ m: 0.5, h: 3, RL: 1, k: 0.6, b: 0.01 });
assert.equal(slow.landing, null);
assert.equal(slow.duration, 180);
assert.ok(slow.sample(180).height > 0);

// 5. 端點組合全部有限、事件遞增、build 時間
const keys = [...def.metrics, ...def.plotMetrics].map(m => m.key).concat(['x', 'y', 'z', 'vy', 'fy']);
for (const p of def.params) assert.ok(Math.abs((p.value - p.min) / p.step - Math.round((p.value - p.min) / p.step)) < 1e-9, p.id);
const ends = id => [def.params.find(q => q.id === id).min, def.params.find(q => q.id === id).max];
for (const m of ends('m'))
  for (const h of ends('h'))
    for (const RL of ends('RL'))
      for (const k of ends('k'))
        for (const b of ends('b'))
          for (const eta of ends('eta')) {
            const sim = run({ m, h, RL, k, b, eta });
            assert.ok(sim.duration > 0 && sim.duration <= 180);
            for (let i = 1; i < sim.events.length; i++) assert.ok(sim.events[i].t >= sim.events[i - 1].t);
            for (let j = 0; j <= 10; j++) {
              const s = sim.sample((sim.duration * j) / 10);
              for (const key of keys) assert.ok(Number.isFinite(s[key]), key);
              near(s.Etotal, m * g * h, 1e-9);
              assert.ok(s.y >= 0 && s.y <= 6);
            }
            cases++;
          }
assert.ok(def.metrics.length <= 3);
const t0 = Date.now();
run({});
const ms = Date.now() - t0;
assert.ok(ms < 300);
console.log(`PASS energy-forms: analytic vs RK4, energy budget = mgh every instant, terminal speed, power balance, zero-load/zero-friction limits, landing (${cases} cases, build ${ms} ms)`);
