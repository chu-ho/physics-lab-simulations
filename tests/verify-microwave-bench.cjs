'use strict';
// 微波實驗台：金屬柵以投影矩陣對照；反射與折射峰值以向量定律求出；駐波以複數疊加與掃描極小檢查；
// 實驗數據模式照學生的步驟掃描、記錄、擬合，量回頻率與折射率。
const assert = require('node:assert/strict');
const M = require('../mechanics-models.js');
const Lab = require('../assets/mechanics-lab.js');
const { drawScene } = require('../tools/dom-harness.cjs');
const def = M.defs.find(d => d.id === 'microwave-bench');
const base = M.defaults(def);
const rad = Math.PI / 180;
const near = (a, b, tol = 1e-9, msg = '') => assert.ok(Math.abs(a - b) <= tol, `${msg} ${a} ≠ ${b}`);
const I = o => def.build({ ...base, ...o }).sample(0).I;
let cases = 0;

// 1. 每片金屬柵移除沿金屬條的分量：E' = E − (E·b)b；接收器只收自己方向的分量
for (const g1 of [0, 15, 45, 90, 135, 180])
  for (const g2 of [0, 30, 60, 90, 120])
    for (const grids of [0, 1, 2])
      for (const rx of [0, 1]) {
        let E = [1, 0]; // [鉛直, 水平]
        let bar = null;
        for (const g of [g1, g2].slice(0, grids)) {
          bar = [Math.cos(g * rad), Math.sin(g * rad)];
          const k = E[0] * bar[0] + E[1] * bar[1];
          E = [E[0] - k * bar[0], E[1] - k * bar[1]];
        }
        const seen = rx || !bar ? E[0] : Math.hypot(...E);
        near(I({ mode: 0, g1, g2, grids, rx }), 100 * seen * seen, 1e-9, 'grid');
        cases++;
      }
// 金屬條平行電場：擋住；垂直：全通過
near(I({ grids: 1, g1: 0 }), 0);
near(I({ grids: 1, g1: 90 }), 100);

// 2. 反射：鏡面反射向量的方向就是讀數最大的位置
const best = (p, key, step) => {
  const q = def.params.find(d => d.id === key);
  let top = [-1, 0];
  for (let v = q.min; v <= q.max + 1e-9; v += step) {
    const now = I({ ...p, [key]: v });
    if (now > top[0]) top = [now, v];
  }
  return top[1];
};
for (const inc of [10, 37, 80]) {
  const d = [Math.sin(inc * rad), -Math.cos(inc * rad)],
    out = [d[0], -d[1]];
  near(best({ mode: 1, inc }, 'arm', 0.5), Math.atan2(out[0], out[1]) / rad, 0.26, 'reflect');
  cases++;
}
// 3. 折射：第二面用向量式司乃耳定律（切向分量乘 n）求出射方向
for (const n of [1.4, 1.55, 1.7])
  for (const apex of [10, 25, 35]) {
    const normal = [Math.cos(apex * rad), -Math.sin(apex * rad)],
      cos = normal[0],
      tangent = [1 - cos * normal[0], -cos * normal[1]].map(v => n * v),
      out = Math.sqrt(1 - tangent[0] ** 2 - tangent[1] ** 2),
      dir = [tangent[0] + out * normal[0], tangent[1] + out * normal[1]];
    near(M.MicrowaveBench.deviation(n, apex), Math.atan2(dir[1], dir[0]) / rad, 1e-9, 'snell');
    near(best({ mode: 2, n, apex }, 'dev', 0.5), Math.atan2(dir[1], dir[0]) / rad, 0.26, 'dev');
    cases++;
  }
// 4. 駐波：兩個反向波的複數和；掃描出的極小相距 λ/2，且以金屬板為第 0 個
for (const f of [8, 10.5, 12]) {
  const lambda = 29.9792458 / f,
    k = (2 * Math.PI) / lambda;
  for (let x = 1; x <= 12; x += 0.35) {
    const re = Math.cos(k * x) - 0.9 * Math.cos(-k * x),
      im = Math.sin(k * x) - 0.9 * Math.sin(-k * x);
    near(I({ mode: 3, f, probe: x }), (100 * (re * re + im * im)) / 1.9 ** 2, 1e-9, 'standing');
  }
  const curve = def.build({ ...base, mode: 3, f }).curve,
    minima = [];
  for (let x = 0.5; x < 12; x += 0.001) if (curve(x) < curve(x - 0.001) && curve(x) <= curve(x + 0.001)) minima.push(x);
  minima.forEach((x, m) => near(x, ((m + 1) * lambda) / 2, 0.002, 'minimum'));
  assert.ok(minima.length >= 6);
  cases++;
}

// 5. 實驗數據模式：以可調的步長掃描、選讀數最好的位置、記錄、擬合
const worst = { f: 0, n: 0, slope: 0, I0: 0 },
  seen = new Set();
for (let group = 1; group <= Lab.LAB_GROUPS; group++) {
  const unknown = def.lab.unknown(group);
  seen.add(unknown.f + '|' + unknown.n);
  const measure = (settings, scan, pick) => {
    const rows = [];
    let set;
    for (const o of settings) {
      const tries = scan(o).map(extra => {
        const p = { ...base, ...o, ...extra, ...unknown };
        set = def.lab.set(p);
        return Lab.labRead(def.lab, group, set.key, rows.length, p);
      });
      const chosen = tries.reduce((a, b) => (pick(b.row.I, a.row.I) ? b : a));
      assert.equal(chosen.blocked, '', JSON.stringify(o));
      rows.push(chosen.row);
    }
    if (set.sort) rows.sort(set.sort);
    assert.equal(set.warn ? set.warn(rows) : '', '');
    const fit = Lab.labFit(rows.map((r, i) => [set.x.of(r, i), set.y.of(r, i)]));
    return Object.fromEntries(set.results(fit).map(q => [q.key, q.value]));
  };
  const steps = (key, from, to, step) =>
      Array.from({ length: Math.round((to - from) / step) + 1 }, (_, i) => ({ [key]: +(from + i * step).toFixed(3) })),
    high = (a, b) => a > b,
    low = (a, b) => a < b;
  const polar = measure([90, 75, 60, 45, 30, 15, 0].map(g2 => ({ mode: 0, grids: 2, g1: 90, g2 })), () => [{}], high);
  worst.I0 = Math.max(worst.I0, Math.abs(polar.I0 / 100 - 1));
  const reflect = measure([20, 30, 40, 50, 60].map(inc => ({ mode: 1, inc })), o => steps('arm', o.inc - 8, o.inc + 8, 0.5), high);
  worst.slope = Math.max(worst.slope, Math.abs(reflect.slope - 1));
  const refract = measure([15, 20, 25, 30, 35].map(apex => ({ mode: 2, apex })), () => steps('dev', 0, 45, 0.5), high);
  worst.n = Math.max(worst.n, Math.abs(refract.n - unknown.n));
  const half = 29.9792458 / unknown.f / 2;
  const standing = measure(
    [1, 2, 3, 4, 5, 6].map(m => ({ mode: 3, m })),
    o => steps('probe', Math.max(1, +((o.m - 0.4) * half).toFixed(1)), Math.min(12, +((o.m + 0.4) * half).toFixed(1)), 0.05),
    low
  );
  worst.f = Math.max(worst.f, Math.abs(standing.f / unknown.f - 1));
}
assert.ok(seen.size >= 35, 'groups differ');
assert.ok(new Set([...seen].map(q => q.split('|')[1])).size >= 20, 'n differs');
assert.ok(worst.f < 0.04 && worst.n < 0.15 && worst.slope < 0.12 && worst.I0 < 0.06, JSON.stringify(worst));
assert.ok(worst.f > 0.001);
// 不在極大／極小位置、沒有金屬柵時不能記錄；跳過一個極小會提醒
const read = o => def.lab.read({ ...base, ...o }, () => 0, () => 0);
assert.match(read({ mode: 1, inc: 40, arm: 60 }).blocked, /最大/);
assert.match(read({ mode: 3, probe: 2.1 }).blocked, /極小/);
assert.match(read({ grids: 0 }).blocked, /金屬柵/);
assert.match(def.lab.set({ ...base, mode: 3 }).warn([1.4, 2.8, 5.7].map(probe => ({ probe }))), /跳過/);

// 6. 把手與接收臂一致；各模式只顯示用得到的拉桿；場景座標有限
for (const [mode, key, value] of [[1, 'arm', 33], [2, 'dev', 21], [3, 'probe', 5.5]]) {
  const h = def.build({ ...base, mode, [key]: value }).dragHandles[0];
  near(h.toParams(h.hit)[key], value, 1e-9, 'handle');
}
const shown = mode => def.params.filter(q => !q.when || q.when({ ...base, mode })).map(q => q.id);
assert.deepEqual(shown(0), ['mode', 'grids', 'g1', 'g2', 'rx', 'f']);
assert.deepEqual(shown(3), ['mode', 'probe', 'f']);
const extreme = [0, 1, 2, 3].flatMap(mode => def.params.flatMap(q => [q.min, q.max].map(v => ({ ...base, mode, [q.id]: v }))));
assert.ok(drawScene('microwave-bench', extreme) > 1000);
console.log(
  `PASS microwave-bench: grid projection, reflection, vector Snell, standing wave (${cases} cases); lab mode ${Lab.LAB_GROUPS} groups: f within ${(100 * worst.f).toFixed(1)}%, n within ${worst.n.toFixed(2)}, reflection slope within ${worst.slope.toFixed(2)}, cos² slope within ${(100 * worst.I0).toFixed(1)}%`
);
