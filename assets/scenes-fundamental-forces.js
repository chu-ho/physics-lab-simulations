'use strict';
// 四種基本交互作用：上方兩顆質子、中間四根對數長度力條、下方作用距離標尺。
function fundamentalForcesPow(v) {
  if (v < -999) return '≈ 0（10^' + v.toExponential(1) + ' N）';
  return '10^' + v.toFixed(1) + ' N';
}
function drawFundamentalForces(s) {
  const forces = simulation.forces,
    L = s.logR;
  // 兩顆質子：間距隨 log r 變化（非等比例）
  const d = 0.6 + 0.3 * (L + 16),
    py = 4.9;
  sphere([-d / 2, py, 0], 0.28, '#d0745a');
  sphere([d / 2, py, 0], 0.28, '#d0745a');
  label([-d / 2, py + 0.42, 0], 'p⁺', '#8a3f22', 12);
  label([d / 2, py + 0.42, 0], 'p⁺', '#8a3f22', 12);
  segment([-d / 2 + 0.3, py - 0.45, 0], [d / 2 - 0.3, py - 0.45, 0], '#46616a', 1.5);
  const r = 10 ** L;
  label(
    [0, py - 0.85, 0],
    'r = ' +
      (r < 1e-12 ? (r * 1e15).toPrecision(3) + ' fm' : r < 1e-3 ? r.toExponential(2) + ' m' : r.toPrecision(3) + ' m'),
    '#19333f',
    12
  );
  // 力條：長度 ∝ log10(F/N) + 70
  const x0 = -3.2,
    full = 8,
    rank = forces.map((f, i) => i).sort((a, b) => s['log' + forces[b].key] - s['log' + forces[a].key]);
  forces.forEach((f, i) => {
    const y = 3.5 - i * 0.8,
      v = s['log' + f.key],
      len = Math.max(0, Math.min(full + 0.5, ((v + 70) / 80) * full));
    if (len > 0.02) box([x0 + len / 2, y, 0], [len, 0.36, 0.36], f.color);
    label([x0 - 1.2, y - 0.05, 0], rank.indexOf(i) + 1 + '. ' + f.name, f.color, 11);
    label([x0 + len + 1.1, y - 0.05, 0], fundamentalForcesPow(v), '#19333f', 10);
  });
  // 刻度：log F 每 10 個 10 倍
  for (let v = -70; v <= 10; v += 10) {
    const x = x0 + ((v + 70) / 80) * full;
    segment([x, 0.22, 0], [x, 0.37, 0], '#7f8d96', 1);
    if (v % 20 === 0) label([x, -0.15, 0], '10^' + v, '#7f8d96', 9, true);
  }
  segment([x0, 0.3, 0], [x0 + full, 0.3, 0], '#9fb0b5', 1);
  label([x0 + full + 0.9, 0.2, 0], 'log₁₀(F/N)', '#7f8d96', 9, true);
  if (!params.ranges) return;
  // 作用距離標尺：log r 由 −19 到 0
  const rx = v => -5 + ((v + 19) / 19) * 10,
    ry = -1.5;
  segment([rx(-19), ry, 0], [rx(0), ry, 0], '#46616a', 2);
  for (let v = -19; v <= 0; v++) {
    segment([rx(v), ry - 0.08, 0], [rx(v), ry + 0.08, 0], '#46616a', 1);
    if (v % 3 === 0) label([rx(v), ry - 0.45, 0], '10^' + v + ' m', '#46616a', 9, true);
  }
  const mark = (v, text, color, up) => {
    segment([rx(v), ry, 0], [rx(v), ry + (up ? 0.45 : -0.25), 0], color, 2);
    label([rx(v), ry + (up ? 0.55 : -0.75), 0], text, color, 10, true);
  };
  mark(Math.log10(Mechanics.FundamentalForces.R_WEAK), '弱 r₀', forces[2].color, true);
  mark(Math.log10(Mechanics.FundamentalForces.R_STRONG), '強 r₀', forces[0].color, true);
  for (const c of simulation.crossings)
    segment([rx(Math.log10(c.r)), ry - 0.15, 0], [rx(Math.log10(c.r)), ry + 0.15, 0], '#a15b36', 3);
  sphere([rx(L), ry, 0], 0.1, '#a8291f');
  label([rx(L), ry - 0.9, 0], '目前 r', '#a8291f', 10);
}
