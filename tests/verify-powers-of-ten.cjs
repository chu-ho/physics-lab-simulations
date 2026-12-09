'use strict';
// 物質的尺度：表格嚴格遞增、已知數值（獨立常數）、視野寬度隨時間單調且速率固定、
// 對應物體的選取、事件時間、端點組合全部有限。
const assert = require('node:assert/strict');
const M = require('../mechanics-models.js');
require('../models/powers-of-ten.js');
const def = M.defs.find(d => d.id === 'powers-of-ten');
assert.ok(def, 'powers-of-ten 未登錄');
const base = M.defaults(def);
const run = o => def.build({ ...base, ...o });
const { OBJECTS } = M.PowersOfTen;
const rel = (a, b, tol) => assert.ok(Math.abs(a - b) <= tol * Math.abs(b), `${a} ≠ ${b}`);
let cases = 0;

// 1. 表格嚴格遞增、跨度涵蓋原子核到可觀測宇宙
for (let i = 1; i < OBJECTS.length; i++) assert.ok(OBJECTS[i].length > OBJECTS[i - 1].length, OBJECTS[i].name);
assert.ok(OBJECTS[0].log < -14 && OBJECTS.at(-1).log > 26);

// 2. 已知數值（以獨立來源常數比對）
const find = name => (OBJECTS.find(o => o.name === name) || OBJECTS.find(o => o.name.startsWith(name))).length;
const c = 299792458,
  julianYear = 365.25 * 86400,
  ly = c * julianYear;
rel(find('質子') / 2, 0.84e-15, 0.01);
rel(find('氫原子') / 2, 5.29e-11, 0.01); // 波耳半徑
rel(find('DNA'), 2e-9, 1e-9);
rel(find('地球') / 2, 6.371e6, 1e-9);
rel(find('太陽') / 2, 6.957e8, 1e-3);
rel(find('日地距離'), 1.495978707e11, 1e-12);
rel(find('1 光年'), ly, 1e-12);
rel(find('地月距離'), 3.844e8, 1e-3);
rel(find('可觀測宇宙') / ly, 93e9, 0.01);
rel(find('銀河系') / ly, 1e5, 1e-9);
assert.ok(find('人') > 1 && find('人') < 2.5);
cases += 11;

// 3. 縮放單調、速率固定：L(t) = L0 + rate·t，W(t+Δ)/W(t) = 10^(rate·Δ)
for (const [startLog, endLog, rate] of [
  [-15, 27, 1],
  [27, -15, 4],
  [-3, 8, 0.25],
  [10, 10.5, 2]
]) {
  const sim = run({ startLog, endLog, rate });
  assert.ok(Math.abs(sim.duration - Math.abs(endLog - startLog) / rate) < 1e-12);
  const dir = Math.sign(endLog - startLog);
  let last = null;
  for (let k = 0; k <= 200; k++) {
    const t = (sim.duration * k) / 200,
      s = sim.sample(t);
    if (last !== null) assert.ok(dir * (s.logWidth - last) > 0, 'logWidth 不單調');
    last = s.logWidth;
    // 獨立：兩時刻寬度比 = 10^(rate·Δt)
    if (k > 0) {
      const s0 = sim.sample(0);
      rel(10 ** (dir * (s.logWidth - s0.logWidth)), 10 ** (rate * t), 1e-9);
    }
  }
  assert.equal(sim.sample(0).logWidth, startLog);
  assert.equal(sim.sample(sim.duration).logWidth, endLog);
  cases++;
}

// 4. 對應物體：視野恰為某物體尺度時應選中它；上一級比值 > 1 且等於表格比值
for (let i = 0; i < OBJECTS.length; i++) {
  const L = Math.round(OBJECTS[i].log * 2) / 2; // 落在 0.5 格點
  const s = run({ startLog: L, endLog: L }).sample(0);
  // 以暴力法找 log 距離最小者
  let best = 0;
  OBJECTS.forEach((o, j) => {
    if (Math.abs(o.log - L) < Math.abs(OBJECTS[best].log - L)) best = j;
  });
  assert.equal(s.nearestIndex, best);
  if (best > 0) {
    assert.ok(s.stepRatio > 1);
    rel(s.stepRatio, OBJECTS[best].length / OBJECTS[best - 1].length, 1e-12);
  } else assert.equal(s.stepRatio, 1);
  cases++;
}

// 5. 事件：依時間遞增，且事件時刻的 logWidth 等於該物體的 log 尺度
const sim = run({});
for (let i = 1; i < sim.events.length; i++) assert.ok(sim.events[i].t >= sim.events[i - 1].t);
assert.equal(sim.events.length, OBJECTS.filter(o => o.log > -15 && o.log < 27).length);
for (const ev of sim.events) {
  const o = OBJECTS.find(q => ev.label.includes(q.name));
  assert.ok(Math.abs(sim.sample(ev.t).logWidth - o.log) < 1e-9);
}

// 6. 端點組合全部有限
const keys = [...def.metrics, ...def.plotMetrics].map(m => m.key).concat(['x', 'y', 'z', 'vx', 'fx']);
for (const p of def.params) assert.ok(Number.isInteger(Math.round(((p.value - p.min) / p.step) * 1e9) / 1e9));
for (const startLog of [-15, 6, 27])
  for (const endLog of [-15, 27])
    for (const rate of [0.25, 4]) {
      const r = run({ startLog, endLog, rate });
      assert.ok(r.duration >= 0 && r.duration <= 180);
      for (let k = 0; k <= 10; k++) for (const key of keys) assert.ok(Number.isFinite(r.sample((r.duration * k) / 10)[key]), key);
      cases++;
    }
assert.ok(def.metrics.length <= 3);
const t0 = Date.now();
run({});
const ms = Date.now() - t0;
assert.ok(ms < 300);
console.log(`PASS powers-of-ten: increasing table, known sizes, monotone log zoom, nearest-object pick, event times, finite endpoints (${cases} cases, build ${ms} ms)`);
