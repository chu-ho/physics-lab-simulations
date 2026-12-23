'use strict';
// 鉛直半圓軌道：正向力隨位置變化的紅綠短線、脫離點，以及三種初速範圍的分界。
function drawHalfCircle(s) {
  const p = params,
    R = p.R,
    u = Math.max(0.5, R / 2.2),
    r = 0.13 * Math.max(1, u * 0.9),
    rr = R + r,
    at = kitFrame([0, 0, 0]),
    // 球心在模型軌道上，軌道面畫在外側一個球半徑
    spot = (q, a, z = 0) => [q * Math.sin(a), R - q * Math.cos(a), z],
    left = Math.min(simulation.bounds.min[0], -R);
  kitBlock(at, [left, R + 1.2 * u], [-r - 0.45 * u, -r - 0.12 * u], [-0.8 * u, 0.8 * u], kitPalette.darkWood);
  kitFlush();
  for (const z of [-0.45 * u, 0.45 * u])
    kitCylinder([rr + 0.5 * u, -r, z], [rr + 0.5 * u, 2 * R + r, z], 0.07 * u, kitPalette.steel, { sides: 9 });
  kitFlush();
  kitBlock(at, [left, 0], [-r - 0.12 * u, -r], [-0.4 * u, 0.4 * u], '#8fa9b5');
  const n = 40;
  for (let i = 0; i < n; i++) {
    const a = (i * Math.PI) / n,
      b = ((i + 1) * Math.PI) / n;
    kitFace(
      [spot(rr, a, -0.4 * u), spot(rr, a, 0.4 * u), spot(rr, b, 0.4 * u), spot(rr, b, -0.4 * u)],
      '#a9c0ca',
      false,
      true
    );
    for (const z of [-0.4 * u, 0.4 * u])
      kitFace(
        [spot(rr, a, z), spot(rr + 0.12 * u, a, z), spot(rr + 0.12 * u, b, z), spot(rr, b, z)],
        '#5b7f94',
        false,
        true
      );
    if (i % 8 === 4) segment(spot(rr + 0.1 * u, a, 0.45 * u), [rr + 0.5 * u, spot(rr, a)[1], 0.45 * u], '#8d9aa0', 2.4);
  }
  kitFlush();
  const W = p.m * p.g,
    v2 = a => p.v0 ** 2 - 2 * p.g * R * (1 - Math.cos(a)),
    N = a => p.m * (v2(a) / R + p.g * Math.cos(a)),
    end =
      simulation.exitType === 'bottom' || simulation.exitType === 'rest'
        ? Math.acos(Math.max(-1, 1 - p.v0 ** 2 / (2 * p.g * R)))
        : simulation.exitState.theta,
    k = (0.55 * R) / Math.max(N(0), 1);
  for (let i = 0; i <= 16; i++) {
    const a = (i * Math.PI) / 16;
    if (a > end + 1e-9) break;
    const f = Math.max(0, N(a));
    segment(spot(R - 1.6 * r, a, 0), spot(R - 1.6 * r - k * f, a, 0), '#9cc9b8', 4);
  }
  if (s.normal > 1e-7)
    arrow(
      [s.x, s.y, 0.1],
      [s.x - (k * s.normal + 1.6 * r) * Math.sin(s.theta), s.y + (k * s.normal + 1.6 * r) * Math.cos(s.theta), 0.1],
      '#267b69',
      'N'
    );
  if ($('forces').checked) arrow([s.x, s.y, 0.1], [s.x, s.y - Math.max(0.35 * R, k * W), 0.1], '#a44e62', 'mg');
  sphere([s.x, s.y, 0], r, '#e8703a');
  if (simulation.exitType === 'detach') {
    const e = simulation.exitState,
      a = (e.theta * 180) / Math.PI;
    segment(spot(0, 0), spot(rr, e.theta), '#a8291f', 1.6, true);
    kitDot([e.x, e.y, 0.05], 0.08 * u, '#fbfcf8', '#a8291f');
    label([e.x + 0.5 * u, e.y + 0.1 * u, 0.1], '脫離點 ' + a.toFixed(0) + '°：N = 0', '#a8291f', 12);
  }
  label([-0.3 * u, R, 0], 'R = ' + R.toFixed(1) + ' m', '#4b5a61', 11, true);
  const half = Math.sqrt(2 * p.g * R),
    full = simulation.critical,
    deg = (end * 180) / Math.PI,
    Nd = q => N((q * Math.PI) / 180),
    x0 = simulation.reach + 1.5 * u,
    zone = p.v0 >= full ? '沿軌到頂' : p.v0 > half ? '中途脫離' : '爬不過半高，沿軌滑回';
  kitGraph([x0, 0, -0.3 * u], 7.4 * u, 5 * u, {
    title: '正向力隨角度下降：降到零就脫離',
    x: [0, 180],
    y: [Math.min(0, Nd(180) * 0.6), Math.max(Nd(0), 1) * 1.1],
    xLabel: '角度 (°)',
    yLabel: 'N (N)',
    curves: [
      { f: Nd, color: '#b7c7c4', width: 1.6, dashed: true },
      { f: Nd, to: deg, color: '#267b69', width: 3 }
    ],
    dots: s.phase ? [] : [{ x: (s.theta * 180) / Math.PI, y: s.normal }],
    caption: zone + '；√(2gR) = ' + half.toFixed(1) + '、√(5gR) = ' + full.toFixed(1) + ' m/s'
  });
}
