'use strict';
// 游標尺與螺旋測微器：以刻線幾何暴力搜尋對齊刻線、讀數取捨規則、零點誤差修正、精度上限、套筒轉一圈進位、
// 播放夾緊過程與參數端點全部有限。
const assert = require('node:assert/strict');
const M = require('../mechanics-models.js');
require('../models/vernier-micrometer.js');
const def = M.defs.find(d => d.id === 'vernier-micrometer');
const VM = M.VernierMicrometer;
const base = M.defaults(def);
const run = o => def.build({ ...base, ...o });
const near = (a, b, tol) => assert.ok(Math.abs(a - b) <= tol, `${a} ≠ ${b} (tol ${tol})`);
let cases = 0;

// 簡易決定性亂數
let seed = 12345;
const rand = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);

// 1. 游標尺：用實際刻線位置暴力找「離主尺刻線最近」的游標刻線（獨立於模型的整數公式）
for (const N of VM.DIVS) {
  for (let n = 0; n < 4000; n++) {
    const X = 0.5 + Math.round(rand() * 30 * 1e4) / 1e4; // 0.0001 mm 格點
    const r = VM.vernierRead(X, N);
    let best = Infinity,
      bestK = -1;
    for (let k = 0; k <= N; k++) {
      const pos = X + k * (1 - 1 / N);
      const mis = Math.abs(pos - Math.round(pos));
      if (mis < best - 1e-9) {
        best = mis;
        bestK = k;
      }
    }
    // 第 N 條與第 0 條等價（第 N 條對齊 ⇔ 零點恰在整數 mm）；平手時模型取序號較大者
    const tie = Math.abs(best - 0.5 / N) < 1e-9;
    if (!tie) assert.ok(r.k === bestK % N || (bestK === N && r.k === 0), `N=${N} X=${X} k=${r.k} brute=${bestK}`);
    // 讀數取捨：|讀數 − 實際| ≤ 精度的一半；讀數是 1/N 的整數倍
    assert.ok(Math.abs(r.reading - X) <= 0.5 / N + 1e-9);
    near(r.reading * N, Math.round(r.reading * N), 1e-9);
    // 主尺整數 = 游標零點左方最近的主尺刻線（除非進位到下一 mm）
    assert.ok(r.main === Math.floor(X + 1e-12) || r.main === Math.floor(X + 1e-12) + 1);
    cases++;
  }
  // 平手（恰好在兩條刻線中間）取較大者：X = 12 + (k+½)/N
  const tie = VM.vernierRead(12 + 3.5 / N, N);
  assert.equal(tie.k, 4);
  // 恰好對齊：X = 7 + 3/N ⇒ 第 3 條，讀數精確
  const exact = VM.vernierRead(7 + 3 / N, N);
  assert.equal(exact.k, 3);
  near(exact.reading, 7 + 3 / N, 1e-12);
  // 進位：小數部分接近 1 時讀成下一個整數 mm，第 0 條對齊
  const carry = VM.vernierRead(9.9999, N);
  assert.equal(carry.main, 10);
  assert.equal(carry.k, 0);
}

// 2. 螺旋測微器：由套筒角度幾何反推讀數，估讀到 0.001 mm，誤差 ≤ 0.0005 mm
for (let n = 0; n < 4000; n++) {
  const X = Math.round(rand() * 25.4 * 1e4) / 1e4;
  const r = VM.micrometerRead(X);
  // 獨立：套筒轉角 = 2π X / 螺距；轉數整數部分 × 0.5 mm = 套管讀數
  const turns = X / VM.PITCH,
    whole = Math.floor(turns + 1e-12),
    divs = (turns - whole) * VM.THIMBLE;
  const tenths = divs * 10,
    tie = Math.abs(tenths - Math.floor(tenths) - 0.5) < 1e-6;
  const est = (tie ? Math.floor(tenths) + 1 : Math.round(tenths)) / 10; // 恰在中間時進位（與游標尺同規則）
  const expect = est >= 50 ? (whole + 1) * VM.PITCH : whole * VM.PITCH + est * 0.01;
  near(r.reading, expect, 1e-9);
  assert.ok(Math.abs(r.reading - X) <= 0.0005 + 1e-9);
  near(r.reading * 1000, Math.round(r.reading * 1000), 1e-6);
  assert.ok(r.thimbleDiv >= 0 && r.thimbleDiv < 50);
  // 半毫米刻線露出 ⇔ 套管讀數為 x.5
  assert.equal(r.halfShown, Math.abs((r.sleeveMm % 1) - 0.5) < 1e-9);
  cases++;
}
// 跨越半毫米：12.4996 讀 12.500（套筒 0 格、半毫米線露出），12.4994 讀 12.499
assert.equal(VM.micrometerRead(12.4996).reading, 12.5);
assert.equal(VM.micrometerRead(12.4996).halfShown, true);
assert.equal(VM.micrometerRead(12.4996).thimbleDiv, 0);
near(VM.micrometerRead(12.4994).reading, 12.499, 1e-12);
assert.equal(VM.micrometerRead(12.4994).halfShown, false);
near(VM.micrometerRead(12.4994).thimbleDiv, 49.9, 1e-12);

// 3. 零點誤差修正：夾緊時修正後讀數與真值差 ≤ 精度一半；零點誤差平移讀數
for (const mode of [0, 1])
  for (const div of [0, 1, 2])
    for (const zero of [-0.2, -0.04, 0, 0.03, 0.2])
      for (const length of [1, 3.1416, 12.3456, 24.9999, 25]) {
        const sim = run({ mode, div, zero, length });
        const end = sim.sample(sim.duration);
        const lc = mode ? 0.001 : 1 / VM.DIVS[div];
        near(end.trueLength, length, 0);
        near(end.corrected, end.reading - zero, 1e-12);
        assert.ok(Math.abs(end.error) <= lc / 2 + 1e-9, `mode ${mode} div ${div} e ${zero} L ${length}: ${end.error}`);
        near(end.opening, length, 1e-12);
        // 未修正的讀數比真值多約 e
        assert.ok(Math.abs(end.reading - length - zero) <= lc / 2 + 1e-9);
        cases++;
      }
// 零點誤差剛好是精度整數倍時：修正後誤差與無零點誤差時相同
for (const div of [0, 1, 2]) {
  const N = VM.DIVS[div];
  const a = run({ mode: 0, div, zero: 0, length: 8.1234 }).sample(6),
    b = run({ mode: 0, div, zero: 2 / N, length: 8.1234 }).sample(6);
  near(a.error, b.error, 1e-9);
  near(b.reading - a.reading, 2 / N, 1e-9);
}

// 4. 精度上限：10/20/50 分度最大誤差分別逼近 0.05/0.025/0.01 mm；測微器 0.0005 mm
for (const [mode, div, bound] of [
  [0, 0, 0.05],
  [0, 1, 0.025],
  [0, 2, 0.01],
  [1, 0, 0.0005]
]) {
  let worst = 0;
  for (let L = 1; L <= 3; L += 0.0001) worst = Math.max(worst, Math.abs(run({ mode, div, zero: 0, length: L }).final.reading - L));
  assert.ok(worst <= bound + 1e-9 && worst >= 0.9 * bound, `bound ${bound}: ${worst}`);
  cases++;
}

// 5. 播放：量爪開口單調減少到真值、4 秒夾緊後不動，讀數隨開口非遞增
for (const mode of [0, 1]) {
  const sim = run({ mode });
  let prev = Infinity,
    prevR = Infinity;
  for (let i = 0; i <= 120; i++) {
    const s = sim.sample((sim.duration * i) / 120);
    assert.ok(s.opening <= prev + 1e-12);
    assert.ok(s.reading <= prevR + 1e-12);
    prev = s.opening;
    prevR = s.reading;
  }
  near(sim.sample(0).opening, base.length + VM.OPEN[mode], 1e-12);
  near(sim.sample(VM.CLOSE_TIME).opening, base.length, 1e-12);
  near(sim.sample(5).vx, 0, 1e-12);
  assert.ok(sim.events.length === 1 && Math.abs(sim.events[0].t - VM.CLOSE_TIME) < 1e-12);
}

// 6. 參數端點組合全部有限、讀值在 bounds 附近
const keys = [...def.metrics, ...def.plotMetrics].map(m => m.key).concat(['x', 'y', 'z', 'vx', 'vy', 'vz', 'fx', 'fy', 'fz']);
const corners = [];
for (const p of def.params) corners.push([p.min, p.max]);
const combos = corners.reduce((acc, vals) => acc.flatMap(a => vals.map(v => [...a, v])), [[]]);
for (const combo of combos) {
  const p = Object.fromEntries(def.params.map((q, i) => [q.id, combo[i]]));
  const sim = def.build(p);
  for (let i = 0; i <= 30; i++) {
    const s = sim.sample((sim.duration * i) / 30);
    for (const key of keys) assert.ok(Number.isFinite(s[key]), key + JSON.stringify(p));
    assert.ok(s.x >= sim.bounds.min[0] - 1e-9 && s.x <= sim.bounds.max[0] + 1e-9, 'x in bounds ' + s.x);
  }
  cases++;
}
assert.ok(def.metrics.length <= 3);
for (const p of def.params) near((p.value - p.min) / p.step, Math.round((p.value - p.min) / p.step), 1e-7);
const t0 = performance.now();
run({ mode: 1 });
const ms = performance.now() - t0;
console.log(
  `PASS vernier-micrometer: brute-force aligned line, half-step rounding/tie rule, micrometer turn geometry & half-mm carry, zero-error correction, precision bounds, closing playback, finite corners (${cases} cases, build ${ms.toFixed(2)} ms)`
);
