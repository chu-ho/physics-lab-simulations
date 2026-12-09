'use strict';
// 等電位線描繪：離散 Laplace 殘差、絕緣紙緣、平行電極的精確線性解、對稱性、同心圓的對數分布、
// 通過參考點的等位線、檢流計讀數與量程截斷、拖曳把手與拉桿互換、指針止擋、電力線順著電位下降、讀值有限。
const assert = require('node:assert/strict');
const M = require('../mechanics-models.js');
const def = M.defs.find(d => d.id === 'equipotential-mapping');
const base = M.defaults(def);
const run = o => def.build({ ...base, ...o });
const EM = M.EquipotentialMapping;
const { NX, NY, H, HALF_W, HALF_H } = EM;
const vm = require('node:vm');
const fs = require('node:fs');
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
  // 參考點在 x = −3 → 通過參考點的等位線就是 x = −3 的直線
  const s = run({ config: 1, refX: -3, refY: 0 });
  assert.ok(s.refLine.length > 10);
  for (const seg of s.refLine) {
    near(seg.a[0], -3, 1e-6);
    near(seg.b[0], -3, 1e-6);
  }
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

// 5. 檢流計與探針：讀數 = V手動 − V參考；偏轉依量程截斷在 ±100%；等位線段上的點與參考點等電位；
//    電壓加倍則讀數加倍；拖曳把手換回的參數等於目前探針位置；電位—位置圖在探針處等於探針電位。
for (let config = 0; config < EM.CONFIGS.length; config++)
  for (const [refX, refY, probeX, probeY] of [
    [-3, 2, 2, -3],
    [1.4, -4.2, -8.6, 6],
    [-8.6, 6, 10.2, -7.1]
  ]) {
    const sim = run({ config, refX, refY, probeX, probeY }),
      st = sim.sample(0),
      double = run({ config, refX, refY, probeX, probeY, V0: 2 * base.V0 }).sample(0);
    near(st.refV, sim.at(refX, refY), 1e-12);
    near(st.probeV, sim.at(probeX, probeY), 1e-12);
    near(st.galv, st.probeV - st.refV, 1e-12);
    near(double.galv, 2 * st.galv, 1e-9);
    for (const seg of sim.refLine) {
      near(sim.at(...seg.a), st.refV, 0.05 * base.V0);
      near(sim.at(...seg.b), st.refV, 0.05 * base.V0);
    }
    for (let range = 0; range < EM.RANGES.length; range++) {
      const r = run({ config, refX, refY, probeX, probeY, range }).sample(0),
        fs = EM.RANGES[range],
        expect = Math.abs(r.galv) >= fs ? Math.sign(r.galv) * 100 : (r.galv / fs) * 100;
      near(r.deflection, expect, 1e-9);
      assert.ok(Math.abs(r.deflection) <= 100);
    }
    // 讀數不隨時間改變（直流）
    near(sim.sample(sim.duration).galv, st.galv, 1e-15);
    // 拖曳把手：把手位置經 toParams 換回目前參數
    const [hProbe, hRef] = sim.dragHandles;
    const back = { ...hProbe.toParams(hProbe.hit), ...hRef.toParams(hRef.hit) };
    near(back.probeX, probeX, 1e-12);
    near(back.probeY, probeY, 1e-12);
    near(back.refX, refX, 1e-12);
    near(back.refY, refY, 1e-12);
    for (const h of sim.dragHandles) near(h.hit[1], h.plane.point[1], 1e-12);
    // 電位—位置圖：橫軸 key 是手動探針 x，曲線在該處等於探針電位，參考線恆為參考電位
    const plot = sim.positionPlot;
    near(st[plot.key], probeX, 1e-12);
    near(plot.series[0].value(probeX, st), st.probeV, 1e-12);
    near(plot.series[1].value(-5, st), st.refV, 1e-12);
    cases++;
  }

// 5b. 場景指針：第一次繪製直接到位；之後欠阻尼追上新讀數；超量程頂在止擋、不穿過
{
  let clock = 0;
  const ctx = vm.createContext({ performance: { now: () => clock * 1000 }, Math, Date });
  vm.runInContext(fs.readFileSync('assets/scenes-equipotential-mapping.js', 'utf8') + ';this.api={angle:equipotentialNeedleAngle,STOP:EQUIPOTENTIAL_STOP,FULL:EQUIPOTENTIAL_FULL};', ctx);
  const { angle, STOP, FULL } = ctx.api;
  near(angle(0.3), 0.3, 1e-12);
  let maxA = -Infinity;
  for (let i = 0; i < 600; i++) {
    clock += 1 / 60;
    maxA = Math.max(maxA, angle(-0.4) * -1);
  }
  near(angle(-0.4), -0.4, 1e-3);
  assert.ok(maxA > 0.4 + 0.02, 'underdamped overshoot');
  let peak = 0;
  for (let i = 0; i < 600; i++) {
    clock += 1 / 60;
    const a = angle(5 * FULL);
    assert.ok(a <= STOP + 1e-12);
    peak = Math.max(peak, a);
  }
  near(angle(5 * FULL), STOP, 1e-12);
  near(peak, STOP, 1e-12);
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
console.log(`PASS equipotential-mapping: Laplace residual, insulating edges, exact parallel-bar line, symmetry, coaxial log profile, galvanometer reading/range clamp, reference contour, drag handles, V(x) plot, needle overshoot & stop pins, field lines downhill (${cases} cases)`);
