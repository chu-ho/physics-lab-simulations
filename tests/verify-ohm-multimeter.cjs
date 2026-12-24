'use strict';
// 歐姆定律與三用電表：四種接法 × 兩種供電的讀數對照獨立的節點分析網路；燈泡工作點另以能量平衡與割線電阻檢查；
// 3½ 位顯示與 OL；理想電表極限；實驗數據模式用隨機誤差下的擬合量回未知電阻。
const assert = require('node:assert/strict');
const M = require('../mechanics-models.js');
const Lab = require('../assets/mechanics-lab.js');
const { drawScene } = require('../tools/dom-harness.cjs');
const def = M.defs.find(d => d.id === 'ohm-multimeter');
const base = M.defaults(def);
const near = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol * Math.max(1e-9, Math.abs(b)), `${msg}: ${a} ≠ ${b}`);
let cases = 0;

// 節點電位法：電阻 [i, j, R]，節點 0 接地、節點 1 固定為 E；以高斯消去解其餘節點
function nodes(count, E, resistors) {
  const n = count - 1,
    A = Array.from({ length: n }, () => Array(n + 1).fill(0));
  const stamp = (i, j, g) => {
    if (i === 0) return;
    A[i - 1][i - 1] += g;
    if (j) A[i - 1][j - 1] -= g;
  };
  for (const [i, j, R] of resistors) stamp(i, j, 1 / R), stamp(j, i, 1 / R);
  A[0] = [1, ...Array(n - 1).fill(0), E];
  for (let c = 0; c < n; c++) {
    let p = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r;
    [A[c], A[p]] = [A[p], A[c]];
    for (let r = 0; r < n; r++)
      if (r !== c) {
        const f = A[r][c] / A[c][c];
        for (let k = c; k <= n; k++) A[r][k] -= f * A[c][k];
      }
  }
  return [0, ...A.map((row, i) => row[n] / row[i])];
}
// 節點：1 電池＋、2 滑鍵、3 保護電阻後（N1）、4 N2、5 N3；元件另一端為 0（N4）。0 Ω 導線用 1e-7 Ω
function network(p, RM) {
  const wire = 1e-7,
    k = p.slide / 100,
    list = [[1, 2, Math.max(wire, 1000 * (1 - k))], [2, 3, 100], [5, 0, RM]],
    rv = p.rv * 1000;
  if (!p.circuit) list.push([2, 0, 1000 * k]);
  list.push(...[
    [[3, 4, p.ra], [4, 5, wire], [5, 0, rv]],
    [[3, 4, p.ra], [4, 5, wire], [3, 0, rv]],
    [[3, 4, wire], [4, 5, wire], [5, 0, p.ra], [5, 0, rv]],
    [[3, 4, p.ra], [4, 5, rv]]
  ][p.conn]);
  const v = nodes(6, 1.5 * p.cells, list);
  return {
    V: [v[5], v[3], v[5], v[4] - v[5]][p.conn],
    I: 1000 * (p.conn === 2 ? v[5] / p.ra : (v[3] - v[4]) / p.ra),
    VM: v[5],
    IM: (1000 * v[5]) / RM
  };
}
for (const part of [0, 1])
  for (const conn of [0, 1, 2, 3])
    for (const circuit of [0, 1])
      for (const slide of [5, 37, 100])
        for (const [rm, rv, ra, cells] of [[100, 1, 20, 1], [300, 1000, 1, 3], [1000, 50, 5, 2]]) {
          const p = { ...base, part, conn, circuit, slide, rm, rv, ra, cells },
            s = def.build(p).sample(0),
            ref = network(p, s.RM);
          for (const key of ['V', 'VM', 'IM']) near(s[key], ref[key], 1e-4, key + JSON.stringify(p));
          // 電流由兩節點電位差求得，導線近似使小電流的相對誤差較大
          assert.ok(Math.abs(s.I - ref.I) < 1e-4 * Math.abs(ref.I) + 1e-5, 'I ' + s.I + ' ' + ref.I + JSON.stringify(p));
          if (part) {
            // 燈絲吸收的電功率等於輻射功率；電阻符合溫度關係
            near((s.VM * s.IM) / 1000, (0.12 * (s.T ** 4 - 300 ** 4)) / (2400 ** 4 - 300 ** 4), 1e-6, 'bulb power');
            near(s.VM / (s.IM / 1000), 6.2 * (s.T / 300) ** 1.2, 1e-9, 'bulb R');
          } else assert.equal(s.RM, rm);
          cases++;
        }
// 系統誤差公式：只跨元件為 R∥R_V，跨元件＋安培計為 R + R_A；內阻理想化時都趨近真值
for (const [rm, rv, ra] of [[300, 1, 20], [1000, 10, 5]]) {
  near(def.build({ ...base, rm, rv, ra, conn: 0 }).sample(0).R, 1 / (1 / rm + 1 / (1000 * rv)), 1e-9, 'parallel');
  near(def.build({ ...base, rm, rv, ra, conn: 1 }).sample(0).R, rm + ra, 1e-9, 'series');
}
// 燈泡額定點與非歐姆：3 V 時約 40 mA；電阻隨電壓增加
const bulb = def.build({ ...base, part: 1 });
near(bulb.curve(3), 40, 0.02, 'rated current');
assert.ok(3 / bulb.curve(3) > 1.5 * (0.5 / bulb.curve(0.5)));
// 顯示：位數、進位與超出量程
const { meter } = M.OhmMultimeter;
assert.equal(meter(1.2345, 2).text, '1.235');
assert.equal(meter(1.2345, 20).text, '1.23');
assert.equal(meter(12.34, 200).text, '12.3');
assert.equal(meter(1.9996, 2).text, 'OL');
assert.equal(meter(1.9994, 2).text, '1.999');
assert.equal(meter(0.0001, 2, -0.5).text, '0.000');

// 實驗數據模式：40 組未知值不全相同；照步驟量 6 點，擬合結果接近真值
const values = new Set();
let worst = 0;
for (let group = 1; group <= Lab.LAB_GROUPS; group++) {
  const unknown = def.lab.unknown(group);
  values.add(unknown.rm);
  for (const conn of [0, 1]) {
    const rows = [15, 30, 45, 60, 75, 90].map((slide, i) => {
      const p = { ...base, ...unknown, conn, slide },
        q = Lab.labRead(def.lab, group, def.lab.set(p).key, i, p);
      assert.equal(q.blocked, '');
      assert.equal(q.text.V, q.row.V.toFixed(2));
      assert.deepEqual(q, Lab.labRead(def.lab, group, def.lab.set(p).key, i, p), 'reproducible');
      return q.row;
    });
    const set = def.lab.set({ ...base, ...unknown, conn }),
      fit = Lab.labFit(rows.map((r, i) => [set.x.of(r, i), set.y.of(r, i)])),
      R = set.results(fit)[0].value;
    worst = Math.max(worst, Math.abs(R / unknown.rm - 1));
    assert.ok(fit.r2 > 0.99);
  }
}
assert.ok(values.size >= 35, 'groups differ');
assert.ok(worst < 0.05, 'worst fit error ' + worst);
assert.ok(worst > 0.002, 'readings must carry error');
// 誤接或超出量程時不能記錄；真值不出現在讀數文字
assert.match(def.lab.read({ ...base, arange: 0 }, () => 0).blocked, /OL/);
assert.match(def.lab.read({ ...base, conn: 3 }, () => 0).blocked, /0/);
assert.equal(def.lab.read(base, () => 0).text.R, '自行計算');

const extreme = def.params.flatMap(q => [q.min, q.max].map(v => ({ ...base, [q.id]: v })));
for (const p of extreme) for (const m of def.plotMetrics) assert.ok(Number.isFinite(def.build(p).sample(3)[m.key]), m.key);
const drawn = drawScene('ohm-multimeter', [...extreme, ...[0, 1, 2, 3].map(conn => ({ ...base, part: 1, conn }))]);
assert.ok(drawn > 1000);
console.log(`PASS ohm-multimeter: meters vs nodal analysis (${cases} circuits), bulb balance, 3½-digit display, lab mode ${Lab.LAB_GROUPS} groups within ${(100 * worst).toFixed(1)}%`);
