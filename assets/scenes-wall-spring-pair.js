'use strict';
// 貼牆釋放的兩滑車：牆推的時候質心加速，離牆後質心在圖上變成直線。
function drawWallSpringPair(s) {
  const p = params,
    u = s.unit,
    size = Math.min(0.9, 0.55 * u),
    x0 = -size,
    x1 = simulation.bounds.max[0] + 0.4 * u;
  kitAirTrack([x0 - 0.6 * u, x1], 0, u);
  kitRuler([0, -0.5 * u, 0.45 * u], 'x', 0, x1 - 0.3 * u, nice(x1 / 14), { width: 0.4 * u, every: 2 });
  kitFlush();
  kitWall(x0, [-0.5 * u, 1.4 * u], -1, u);
  kitGlider([s.x, 0, 0], { size, load: Math.ceil(p.m1 / 2) });
  kitGlider([s.x2, 0, 0], { size, color: kitPalette.red, load: Math.ceil(p.m2 / 2) });
  kitSpring([s.x + size, 0.15 * u, 0], [s.x2 - size, 0.15 * u, 0], { r: 0.17 * u });
  const top = 0.45 * size + 0.17 * size * Math.ceil(Math.max(p.m1, p.m2) / 2) + 0.1;
  label([s.x, top, 0], p.m1 + ' kg', '#2c5f8a', 11);
  label([s.x2, top, 0], p.m2 + ' kg', '#9a3a2a', 11);
  polygon(
    [
      [s.com, 0.02, 0.75 * u],
      [s.com - 0.2 * u, -0.45 * u, 0.75 * u],
      [s.com + 0.2 * u, -0.45 * u, 0.75 * u]
    ],
    '#7443ad',
    '#4b2a78'
  );
  label([s.com, -1.05 * u, 0.8 * u], '質心', '#7443ad', 12);
  const peak = p.k * p.A || 1,
    y0 = 1.9 * u + top;
  if (s.wallForce > 1e-9)
    arrow(
      [x0, 0.75 * u, 0.5 * u],
      [x0 + (0.3 + (1.6 * s.wallForce) / peak) * u, 0.75 * u, 0.5 * u],
      '#a8291f',
      '牆推 ' + s.wallForce.toFixed(1) + ' N'
    );
  if ($('vectors').checked)
    arrow([s.x2, 0.3 * u, 0.6 * u], [s.x2 + s.v2 * velocityScale, 0.3 * u, 0.6 * u], quantityColors.velocity, 'v₂');
  segment([s.com, 0.1, 0.4 * u], [s.com, y0, -0.5 * u], '#7443ad', 1.4, true);
  kitWorldline([x0 - 0.6 * u, x1], y0, 4.8 * u, -0.5 * u, {
    title: '每一刻的位置（和下方軌道對齊）',
    marks: [
      {
        t: simulation.releaseTime,
        color: '#a8291f',
        text: '離牆 ' + simulation.releaseTime.toFixed(2) + ' s',
        at: 0.86
      }
    ],
    curves: [
      { key: 'x', color: '#3f7fb5' },
      { key: 'x2', color: '#c8543f' },
      { key: 'com', color: '#7443ad', width: 3.4 }
    ],
    caption: s.phase
      ? '沒有外力了：總動量固定 ' + s.momentum.toFixed(2) + ' kg·m/s，質心等速'
      : '牆還在推：總動量增加到 ' + s.momentum.toFixed(2) + ' kg·m/s'
  });
}
