'use strict';
// 轉盤上的小柱被兩道平行光投影到下方與右方的屏幕；屏幕上的影子隨時間被拉成正弦曲線。
function drawShmProjection(s) {
  const p = params,
    A = p.A,
    cy = s.centerY,
    r = 0.075 * A,
    c = [s.circleX, s.circleY, 0],
    face = 0.12 * A,
    floor = cy - 1.32 * A,
    wall = 1.32 * A,
    xTone = '#168579',
    yTone = '#8b5ac4';
  kitCylinder([0, cy, -0.2 * A], [0, cy, -face], 1.12 * A, '#8fa9b5', { sides: 44, capColor: '#e6ece6' });
  kitFlush();
  for (let i = 0; i < 12; i++) {
    const q = s.theta + (i * TAU) / 12;
    segment(
      [0, cy, -face],
      [1.05 * A * Math.cos(q), cy + 1.05 * A * Math.sin(q), -face],
      i ? '#b9c7c6' : '#c0602a',
      i ? 1 : 2.4
    );
  }
  ring([0, cy, -face], A, 'xy', '#5b6f76', 1.6);
  kitFlush();
  kitCylinder([c[0], c[1], -face], [c[0], c[1], 0.06 * A], r, '#d8583f', { sides: 16 });
  // 屏幕上的時間軸：兩個週期前的影子移到遠端
  const reach = 2 * p.period,
    n = 90,
    depth = 1.9 * A,
    long = 3 * A,
    past = Math.min(1, t / reach),
    curve = place =>
      Array.from({ length: n + 1 }, (_, i) => {
        const tau = (past * reach * i) / n;
        return place(s.theta - s.omega * tau, tau / reach);
      });
  if (p.showX) {
    polygon(
      [
        [-1.12 * A, floor, -face],
        [1.12 * A, floor, -face],
        [1.12 * A, floor - depth, -face],
        [-1.12 * A, floor - depth, -face]
      ],
      kitPalette.board,
      '#9aa9ad'
    );
    kitFlush();
    segment([0, floor, -face], [0, floor - depth, -face], '#9fb0b5', 1.2, true);
    kitLine(
      curve((q, f) => [A * Math.cos(q), floor - depth * f, -face]),
      xTone,
      2.8
    );
    segment(c, [c[0], floor, 0], '#d9a21b', 1.8, true);
    kitCylinder([s.q, floor, -face], [s.q, floor, 0.06 * A], r, xTone, { sides: 14 });
    label([s.q, floor - 0.12 * A, 0.1 * A], 'x 影子', xTone, 12);
    label([-0.8 * A, floor - depth, -face], '↓ 過去', '#5b6f76', 10, true);
  }
  if (p.showY) {
    polygon(
      [
        [wall, cy - 1.12 * A, -face],
        [wall + long, cy - 1.12 * A, -face],
        [wall + long, cy + 1.12 * A, -face],
        [wall, cy + 1.12 * A, -face]
      ],
      kitPalette.board,
      '#9aa9ad'
    );
    kitFlush();
    segment([wall, cy, -face], [wall + long, cy, -face], '#9fb0b5', 1.2, true);
    kitLine(
      curve((q, f) => [wall + long * f, cy + A * Math.sin(q), -face]),
      yTone,
      2.8
    );
    segment(c, [wall, c[1], 0], '#d9a21b', 1.8, true);
    kitCylinder([wall, c[1], -face], [wall, c[1], 0.06 * A], r, yTone, { sides: 14 });
    label([wall, c[1], 0.1 * A], 'y 影子', yTone, 12);
    label([wall + 0.88 * long, cy - 1.05 * A, -face], '過去 →', '#5b6f76', 10, true);
  }
  label([0, cy + 1.2 * A, 0], '等速轉動，T = ' + p.period + ' s', '#a0521f', 12);
  label(
    [wall + long * 0.5, cy + 1.2 * A, 0],
    '影子來回一次也是 ' + p.period + ' s，振幅 = 半徑 ' + A + ' m',
    '#24424d',
    12
  );
  const vs = (0.55 * A) / (A * s.omega),
    as = (0.5 * A) / (A * s.omega * s.omega),
    px = [s.q, floor, 0.08 * A],
    py = [wall, c[1], 0.08 * A];
  if (p.showV) {
    arrow(c, [c[0] + s.circleVx * vs, c[1] + s.circleVy * vs, 0], quantityColors.velocity, 'v');
    if (p.showX) arrow(px, [px[0] + s.vx * vs, px[1], px[2]], quantityColors.velocity, 'vₓ');
    if (p.showY) arrow(py, [py[0], py[1] + s.vyProjection * vs, py[2]], quantityColors.velocity, 'vᵧ');
  }
  if (p.showA) {
    arrow(c, [c[0] + s.circleAx * as, c[1] + s.circleAy * as, 0], quantityColors.acceleration, 'a');
    if (p.showX) arrow(px, [px[0] + s.ax * as, px[1], px[2]], quantityColors.acceleration, 'aₓ');
    if (p.showY) arrow(py, [py[0], py[1] + s.ayProjection * as, py[2]], quantityColors.acceleration, 'aᵧ');
  }
}
