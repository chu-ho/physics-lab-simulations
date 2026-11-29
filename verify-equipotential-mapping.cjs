'use strict';
// 等電位線描繪：離散 Laplace 殘差、絕緣紙緣、平行電極的精確線性解、對稱性、同心圓的對數分布、
// 記錄點確實等電位、電力線順著電位下降、電壓線性縮放與讀值有限。
const assert = require('node:assert/strict');
const M = require('./mechanics-models.js');
const def = M.defs.find(d => d.id === 'equipotential-mapping');
const base = M.defaults(def);
const run = o => def.build({ ...base, ...o });
const EM = M.EquipotentialMapping;
const { NX, NY, H, HALF_W, HALF_H } = EM;
const near = (a, b, tol) => assert.ok(Math.abs(a - b) <= tol, `${a} ≠ ${b} (tol ${tol})`);
let cases = 0;

// 1. 每個組態：內部節點滿足五點 Laplace，紙緣滿足鏡像（絕緣）條件，電極值固定
for (let config = 0; config < EM.CONFIGS.length; config++) {
  const sol = EM.solve(config),
    { V, fixed, id } = sol,
    get = (i, j) => V[id(i < 0 ? 1 : i > NX ? NX - 1 : i, j < 0 ? 1 : j > NY ? NY - 1 : j)];
  let worst = 0;
  for (let i = 0; i <= NX; i++)
    for (let j = 0; j <= NY; j++) {
      const k = id(i, j);
      if (fixed[k] >= 0) {
        assert.equal(V[k], fixed[k]);
        continue;
      }
      worst = Math.max(worst, Math.abs(get(i - 1, j) + get(i + 1, j) + get(i, j - 1) + get(i, j + 1) - 4 * V[k]));
      assert.ok(V[k] >= -1e-9 && V[k] <= 1 + 1e-9, 'maximum principle');
    }
  assert.ok(worst < 1e-8, `Laplace residual ${worst} config ${config}`);
  cases++;
}

// 2. 平行長條（貫穿紙面）：兩電極間電位精確線性 V = V0 (8 − x)/16，電場均勻
{
  const sim = run({ config: 1, V0: 8 });
  for (const x of [-7, -3.3, 0, 2.6, 7.4])
    for (const y of [-7.5, 0, 5.1]) near(sim.at(x, y), (8 * (8 - x)) / 16, 1e-7);
  const g1 = sim.grad(-4, 3),
    g2 = sim.grad(5, -6);
  near(g1[0], 0.5, 1e-6);
  near(g2[0], 0.5, 1e-6);
  near(g1[1], 0, 1e-6);
  near(sim.sample(0).probeField, Math.hypot(...sim.grad(base.probeX, base.probeY)) * 100, 1e-9);
  // 參考點在 x = −3 → 記錄點都在 x = −3 那條直線上
  const s = run({ config: 1, refX: -3, refY: 0 });
  for (const q of s.points) near(q.x, -3, 1e-9);
  cases++;
}

// 3. 兩點電極：V(x,y) + V(−x,y) = V0、V(x,y) = V(x,−y)；中垂線為 V0/2
{
  const sim = run({ config: 0, V0: 6 });
  for (const [x, y] of [
    [2, 3],
    [-9.6, 1.2],
    [4.4, -6]
  ]) {
    near(sim.at(x, y) + sim.at(-x, y), 6, 1e-6);
    near(sim.at(x, y), sim.at(x, -y), 1e-6);
  }
  near(sim.at(0, 4.4), 3, 1e-6);
  cases++;
}

// 4. 同心圓：中心與圓環之間接近 V0 ln(R/r)/ln(R/a)，外側（浮接紙面）整片為 0 V
{
  const sim = run({ config: 3, V0: 10 });
  // 二維同軸：V = A − B ln r（與離散電極的等效半徑無關）。以 r = 1.5、4.5 定 A、B，檢查中間半徑。
  const avg = r => [0.3, 1.9, 4].reduce((sum, ang) => sum + sim.at(r * Math.cos(ang), r * Math.sin(ang)), 0) / 3;
  const B = (avg(1.5) - avg(4.5)) / Math.log(3),
    A = avg(1.5) + B * Math.log(1.5);
  assert.ok(B > 0);
  for (const r of [2, 3, 3.8]) near(avg(r), A - B * Math.log(r), 0.03 * 10);
  near(sim.at(10, 6), 0, 1e-6);
  // 等位線近似圓：同一半徑不同方向電位差很小
  const ring = [0, 1, 2, 3, 4, 5].map(k => sim.at(3 * Math.cos(k), 3 * Math.sin(k)));
  assert.ok(Math.max(...ring) - Math.min(...ring) < 0.2);
  cases++;
}

// 5. 記錄點：電位等於參考點；電壓加倍電位加倍、記錄點位置不變
for (let config = 0; config < EM.CONFIGS.length; config++)
  for (const [refX, refY] of [
    [-3, 2],
    [1.4, -4.2],
    [-8.6, 6]
  ]) {
    const sim = run({ config, refX, refY }),
      double = run({ config, refX, refY, V0: 2 * base.V0 });
    assert.equal(sim.points.length, double.points.length);
    for (let i = 0; i < sim.points.length; i++) {
      const q = sim.points[i];
      near(sim.at(q.x, q.y), sim.sample(0).refV, 1e-8);
      near(q.x, double.points[i].x, 1e-9);
      assert.ok(EM.ROWS.includes(q.y) && Math.abs(q.x) <= HALF_W);
    }
    near(double.sample(0).refV, 2 * sim.sample(0).refV, 1e-9);
    // 記錄數隨時間遞增、結束時全部顯示
    let last = 0;
    for (let tt = 0; tt <= sim.duration; tt += 0.25) {
      const f = sim.sample(tt).found;
      assert.ok(f >= last);
      last = f;
    }
    assert.equal(sim.sample(sim.duration).found, sim.points.length);
    // 參考點本身所在的直線（若是掃描線）必有記錄點
    if (EM.ROWS.includes(refY)) assert.ok(sim.points.some(q => q.y === refY && Math.abs(q.x - refX) < 1e-6));
    cases++;
  }

// 6. 電力線：沿線電位遞減（由正電極流向負電極）；理論等位線段兩端電位等於該等位值
for (let config = 0; config < EM.CONFIGS.length; config++) {
  const sim = run({ config, theory: 1, fieldLines: 1 });
  for (const line of sim.lines)
    for (let i = 4; i < line.length; i += 4) assert.ok(sim.at(...line[i]) <= sim.at(...line[i - 4]) + 1e-9);
  // 理論等位線以網格三角形線性內插，探針讀值為雙線性內插；兩者在電極旁差異最大約數 %。
  for (const seg of sim.theory) {
    near(sim.at(...seg.a), seg.level, 0.05 * base.V0);
    near(sim.at(...seg.b), seg.level, 0.05 * base.V0);
  }
  for (const key of [...def.metrics, ...def.plotMetrics].map(m => m.key))
    for (const tt of [0, 3.3, sim.duration]) assert.ok(Number.isFinite(sim.sample(tt)[key]), key);
}
assert.ok(Math.abs(HALF_W * 2 - NX * H) < 1e-9 && Math.abs(HALF_H * 2 - NY * H) < 1e-9);
for (const p of def.params) assert.ok(p.value >= p.min && p.value <= p.max);
console.log(`PASS equipotential-mapping: Laplace residual, insulating edges, exact parallel-bar line, symmetry, coaxial log profile, null-point recording, field lines downhill (${cases} cases)`);
