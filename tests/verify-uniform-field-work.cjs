'use strict';
// 均勻電場作功：E = V/d、電位線性、四種路徑 A→B 作功皆等於 q(V_A − V_B)、水平段不作功、
// 閉合路徑淨功為零、W外 = −W電 = ΔU、正負電荷符號、路徑長與夾限。
const assert = require('node:assert/strict');
const M = require('../mechanics-models.js');
const def = M.defs.find(d => d.id === 'uniform-field-work');
const base = M.defaults(def);
const run = o => def.build({ ...base, ...o });
const U = M.UniformFieldWork;
const near = (a, b, tol = 1e-9) => assert.ok(Math.abs(a - b) <= tol * Math.max(1, Math.abs(b)), `${a} ≠ ${b}`);
let cases = 0;

for (const voltage of [0, 60, 200])
  for (const gap of [4, 8, 12])
    for (const q of [-5, 2])
      for (const [xA, yA, xB, yB] of [
        [-6, 6, 6, 2],
        [3, 1, -7, 11],
        [0, 3, 0, 3],
        [-8, 0.5, 8, 11.5]
      ]) {
        const Aw = U.clampPoint(xA, yA, gap),
          Bw = U.clampPoint(xB, yB, gap),
          expected = q * ((voltage * Aw[1]) / gap - (voltage * Bw[1]) / gap); // nC·V = nJ
        for (let path = 0; path <= 4; path++) {
          const sim = run({ voltage, gap, q, xA, yA, xB, yB, path });
          near(sim.E, voltage / (gap / 100));
          near(sim.VA, (voltage * Aw[1]) / gap);
          const end = sim.sample(sim.duration);
          if (path < 4) {
            near(end.workField, expected, 1e-9);
            near(end.cx, Bw[0], 1e-9);
            near(end.cy, Bw[1], 1e-9);
          } else {
            near(end.workField, 0, 1e-9);
            near(end.cx, Aw[0], 1e-9);
            near(end.cy, Aw[1], 1e-9);
          }
          // 每一刻：W外 = −W電、ΔU = −W電、電位 = V y/d、位置在板內
          for (let i = 0; i <= 20; i++) {
            const s = sim.sample((sim.duration * i) / 20);
            near(s.workExternal, -s.workField, 1e-12);
            near(s.deltaU, -s.workField, 1e-9);
            near(s.potential, (voltage * s.cy) / gap, 1e-12);
            assert.ok(s.cy >= 0.5 - 1e-12 && s.cy <= gap - 0.5 + 1e-12 && Math.abs(s.cx) <= 9 + 1e-12);
            for (const key of [...def.metrics, ...def.plotMetrics].map(m => m.key)) assert.ok(Number.isFinite(s[key]), key);
          }
          // 路徑長遞增，終點等於折線總長
          let L = 0;
          for (let i = 1; i < sim.pts.length; i++) L += Math.hypot(sim.pts[i][0] - sim.pts[i - 1][0], sim.pts[i][1] - sim.pts[i - 1][1]);
          near(end.pathLength, L, 1e-9);
          cases++;
        }
        // 比較表四種開放路徑相同
        const sim = run({ voltage, gap, q, xA, yA, xB, yB });
        for (const c of sim.compare) near(c.W, expected, 1e-9);
      }

// 水平段不作功：路徑 1 走到轉角時 W = 0；路徑 2 轉角時 W 已等於全程
{
  const sim = run({ path: 1 }),
    corner = sim.events[0].t;
  near(sim.sample(corner).workField, 0, 1e-12);
  const sim2 = run({ path: 2 });
  near(sim2.sample(sim2.events[0].t).workField, sim2.sample(sim2.duration).workField, 1e-9);
}
// 正電荷往低電位移動 → 電力作正功；負電荷相反
assert.ok(run({ q: 2, yA: 6, yB: 2 }).sample(10).workField > 0);
assert.ok(run({ q: -2, yA: 6, yB: 2 }).sample(10).workField < 0);
// 半圓弧確實偏離直線（不是同一條路徑）且長度 = π r
{
  const sim = run({ path: 3, gap: 12, xA: -4, yA: 4, xB: 4, yB: 4 });
  near(sim.sample(10).pathLength, Math.PI * 4, 1e-3);
  assert.ok(Math.max(...sim.pts.map(p => p[1])) > 4 + 3.9);
  // 板距小時半圓被夾在板內，仍回到 B 且作功不變
  const tight = run({ path: 3, gap: 4, xA: -6, yA: 2, xB: 6, yB: 2 });
  assert.ok(tight.pts.every(([, y]) => y >= 0.5 - 1e-12 && y <= 3.5 + 1e-12));
  near(tight.sample(10).workField, 0, 1e-9);
}
for (const p of def.params) assert.ok(p.value >= p.min && p.value <= p.max);
console.log(`PASS uniform-field-work: E = V/d, path independence W = q(V_A − V_B), zero closed-loop work, W_ext = ΔU, horizontal legs zero (${cases} cases)`);
