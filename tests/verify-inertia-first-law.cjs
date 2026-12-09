'use strict';
// 伽利略雙斜面：能量法求回到高度、獨立 RK4 積分比對、無摩擦路程 h/sinθ₂、水平面等速、
// 滾動速度因子 √(5/7)、摩擦損失 = μmg cosθ·路程、下滑時間解析解、靜摩擦不起動、端點有限。
const assert = require('node:assert/strict');
const M = require('../mechanics-models.js');
require('../models/inertia-first-law.js');
const def = M.defs.find(d => d.id === 'inertia-first-law');
const { SLOW } = M.InertiaFirstLaw;
const base = M.defaults(def);
const run = o => def.build({ ...base, ...o });
const near = (a, b, tol, msg = '') => assert.ok(Math.abs(a - b) <= tol * Math.max(1e-9, Math.abs(b)), `${msg} ${a} ≠ ${b}`);
const g = 9.81,
  rad = d => (d * Math.PI) / 180;
let cases = 0;

// 以取樣找第一次在右側到達的最高點（cm）
function firstTop(sim) {
  let best = 0,
    seenRight = false;
  const n = 40000;
  for (let i = 0; i <= n; i++) {
    const q = sim.sample((sim.duration * i) / n);
    if (q.pathS > 0) {
      seenRight = true;
      best = Math.max(best, q.height);
    } else if (seenRight) break;
  }
  return best;
}
// 獨立 RK4：沿路徑 s 的運動，到右側第一次 v ≤ 0 為止，回傳最高點高度（m）
function rk4Top(h, t1, t2, mu, rolling) {
  const f = rolling ? 5 / 7 : 1,
    a1 = rad(t1),
    a2 = rad(t2);
  const acc = (s, v) => {
    const th = s < 0 ? a1 : a2,
      gs = s < 0 ? g * Math.sin(a1) : -g * Math.sin(a2);
    return f * (gs - Math.sign(v) * mu * g * Math.cos(th));
  };
  let s = -h / Math.sin(a1),
    v = 1e-9,
    dt = 2e-5;
  for (let i = 0; i < 2e6; i++) {
    const k1 = [v, acc(s, v)],
      k2 = [v + (dt / 2) * k1[1], acc(s + (dt / 2) * k1[0], v + (dt / 2) * k1[1])],
      k3 = [v + (dt / 2) * k2[1], acc(s + (dt / 2) * k2[0], v + (dt / 2) * k2[1])],
      k4 = [v + dt * k3[1], acc(s + dt * k3[0], v + dt * k3[1])];
    const ns = s + (dt / 6) * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]),
      nv = v + (dt / 6) * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1]);
    if (ns > 0 && nv <= 0) return ns * Math.sin(a2);
    s = ns;
    v = nv;
  }
  return NaN;
}

// 1. 回到高度：能量法 h′ = h(1 − μcotθ₁)/(1 + μcotθ₂)，與取樣最高點及獨立 RK4 比對；滑動與滾動相同
for (const [h, t1, t2, mu] of [
  [0.2, 30, 15, 0],
  [0.3, 45, 20, 0.05],
  [0.4, 25, 40, 0.1],
  [0.1, 60, 10, 0.02],
  [0.25, 35, 30, 0.15]
])
  for (const body of [0, 1]) {
    const sim = run({ h, theta1: t1, theta2: t2, mu, body });
    const energy = (h * (1 - mu / Math.tan(rad(t1)))) / (1 + mu / Math.tan(rad(t2)));
    near(firstTop(sim) / 100, energy, 1e-4, 'top');
    near(rk4Top(h, t1, t2, mu, body === 1), energy, 1e-3, 'rk4');
    cases++;
  }

// 2. 無摩擦：回到原高度，右斜面路程 = h/sinθ₂（右斜面越平走越遠）
let previous = 0;
for (const t2 of [45, 30, 20, 12, 8]) {
  const h = 0.1,
    sim = run({ h, theta2: t2, mu: 0, body: 0 });
  const top = sim.run.segs.find(sg => sg.kind === 'rest' && sg.side === 'R');
  const sTop = top.s0 + top.v0 * top.dur + 0.5 * top.a * top.dur * top.dur;
  near(sTop, h / Math.sin(rad(t2)), 1e-9, 'distance');
  near(sTop * Math.sin(rad(t2)), h, 1e-9);
  assert.ok(sTop > previous);
  previous = sTop;
  assert.ok(Math.abs(sim.sample(sim.duration).lost) < 1e-9);
  cases++;
}

// 3. 水平面無摩擦：底部之後速度恆為 √(2gh)、高度 0，直到軌道末端仍在前進
for (const body of [0, 1]) {
  const h = 0.3,
    sim = run({ h, theta2: 0, mu: 0, body });
  const vb = Math.sqrt((2 * g * h) / (body ? 7 / 5 : 1));
  const tb = sim.events[0].t;
  for (const f of [0.1, 0.4, 0.7, 1]) {
    const q = sim.sample(tb + f * (sim.duration - tb));
    near(q.speed, vb, 1e-9, 'flat speed');
    assert.ok(Math.abs(q.height) < 1e-9);
  }
  // 等速：位移與時間成正比
  const q1 = sim.sample(tb + 0.3 * (sim.duration - tb)),
    q2 = sim.sample(tb + 0.6 * (sim.duration - tb));
  near((q2.pathS - q1.pathS) / ((0.3 * (sim.duration - tb)) / SLOW), vb, 1e-9);
  assert.equal(sim.run.status, 'exit');
  cases++;
}

// 4. 滾動速度因子 √(5/7)、下滑時間比 √(7/5)；下滑時間解析 t = √(2L/a)
for (const [t1, mu] of [
  [30, 0],
  [50, 0.1]
]) {
  const h = 0.2,
    slide = run({ h, theta1: t1, mu, body: 0 }),
    roll = run({ h, theta1: t1, mu, body: 1 });
  const vS = Math.sqrt(2 * g * h * (1 - mu / Math.tan(rad(t1))));
  near(slide.sample(slide.events[0].t).speed, vS, 1e-9);
  near(roll.sample(roll.events[0].t).speed / vS, Math.sqrt(5 / 7), 1e-9, 'roll factor');
  const L = h / Math.sin(rad(t1)),
    a = g * (Math.sin(rad(t1)) - mu * Math.cos(rad(t1)));
  near(slide.events[0].t / SLOW, Math.sqrt((2 * L) / a), 1e-9);
  near(roll.events[0].t / slide.events[0].t, Math.sqrt(7 / 5), 1e-9);
  cases++;
}

// 5. 摩擦損失 = μ g cosθ × 累積路程（以取樣累加 |Δs|，獨立於模型能量計算）
for (const body of [0, 1]) {
  const p = { h: 0.3, theta1: 40, theta2: 25, mu: 0.08, body };
  const sim = run(p);
  const stop = sim.duration * 0.6,
    n = 60000;
  let work = 0,
    prev = sim.sample(0);
  for (let i = 1; i <= n; i++) {
    const q = sim.sample((stop * i) / n);
    const th = (q.pathS + prev.pathS) / 2 < 0 ? rad(p.theta1) : rad(p.theta2);
    work += p.mu * g * Math.cos(th) * Math.abs(q.pathS - prev.pathS);
    prev = q;
  }
  near(sim.sample(stop).lost, (100 * work) / (g * p.h), 2e-3, 'friction loss');
  cases++;
}

// 6. 靜摩擦：μ ≥ tanθ₁ 時不起動；右斜面 tanθ₂ ≤ μ 時停在右斜面不回滑
const stuck = run({ theta1: 15, mu: 0.27 });
assert.equal(stuck.run.segs.length, 0);
near(stuck.sample(stuck.duration).height, base.h * 100, 1e-9);
const stay = run({ theta2: 10, mu: 0.2 });
const last = stay.sample(stay.duration);
assert.ok(last.pathS > 0 && last.speed === 0);
cases += 2;

// 7. 端點組合：所有讀值有限、metrics ≤ 3、單次 build 耗時
assert.ok(def.metrics.length <= 3);
let slowest = 0;
for (const h of [0.05, 0.4])
  for (const theta1 of [15, 60])
    for (const theta2 of [0, 1, 60])
      for (const mu of [0, 0.3])
        for (const body of [0, 1]) {
          const t0 = Date.now(),
            sim = run({ h, theta1, theta2, mu, body });
          slowest = Math.max(slowest, Date.now() - t0);
          assert.ok(sim.duration > 0 && sim.duration <= 180);
          for (let i = 0; i <= 20; i++) {
            const q = sim.sample((sim.duration * i) / 20);
            for (const key of ['x', 'y', 'z', 'vx', 'vy', ...[...def.metrics, ...def.plotMetrics].map(m => m.key)])
              assert.ok(Number.isFinite(q[key]), key);
            assert.ok(q.lost >= -1e-9 && q.lost <= 100 + 1e-6);
          }
          cases++;
        }
assert.ok(slowest < 300);
console.log(
  `PASS inertia-first-law: energy-method return height, independent RK4, h/sinθ₂ distance, flat constant speed, rolling √(5/7), friction loss, descent time, static stick, finite sweep (${cases} cases, slowest build ${slowest} ms)`
);
