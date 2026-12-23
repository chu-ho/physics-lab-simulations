'use strict';
// 直導線穿過紙板，周圍擺磁針；紙板上每根磁針指向導線磁場與背景磁場的合成方向。
function drawWireMagneticField(s) {
  const p = params,
    y = 1.6,
    show = r => 0.5 + 5.5 * r,
    signed = r => (0.2 * p.current) / r,
    at = kitFrame([0, 0, 0]);
  for (const [x, z] of [
    [-2.5, -2.5],
    [2.5, -2.5],
    [-2.5, 2.5],
    [2.5, 2.5]
  ])
    kitBlock(at, [x - 0.1, x + 0.1], [0, y - 0.1], [z - 0.1, z + 0.1], kitPalette.darkWood);
  kitCylinder([0, 0.05, 0], [0, y, 0], 0.09, '#b9713d', { sides: 12 });
  kitFlush();
  kitBlock(at, [-2.8, 2.8], [y - 0.1, y], [-2.8, 2.8], '#efe6cf');
  kitFlush();
  const circle = (r, color, width) =>
    kitLine(
      Array.from({ length: 65 }, (_, i) => [r * Math.cos((i * TAU) / 64), y + 0.01, r * Math.sin((i * TAU) / 64)]),
      color,
      width
    );
  // 圈與圈之間的磁場差相同，所以越靠近導線越密。
  if (p.current) for (const k of [1, 2, 3, 4, 6, 9]) circle(show(0.36 / k), '#a9b7a4', 1.2);
  circle(show(p.radius), '#2f7a5c', 2);
  kitFlush();
  const compass = (r, a, size, live) => {
    const c = [show(r) * Math.cos(a), y + 0.05, show(r) * Math.sin(a)],
      bx = signed(r) * Math.sin(a),
      bz = p.background - signed(r) * Math.cos(a),
      B = Math.hypot(bx, bz),
      ring = k =>
        Array.from({ length: 20 }, (_, i) => [
          c[0] + k * Math.cos((i * TAU) / 20),
          c[1],
          c[2] + k * Math.sin((i * TAU) / 20)
        ]);
    kitGroup(
      c,
      () => {
        polygon(ring(size), live ? '#fff6dd' : '#f7f8f4', live ? '#1f7a5c' : '#7d8c92');
        if (B < 1e-9) return;
        const u = [bx / B, bz / B],
          half = (sgn, color) =>
            polygon(
              [
                [c[0] + sgn * u[0] * size * 0.86, c[1] + 0.02, c[2] + sgn * u[1] * size * 0.86],
                [c[0] - u[1] * size * 0.24, c[1] + 0.02, c[2] + u[0] * size * 0.24],
                [c[0] + u[1] * size * 0.24, c[1] + 0.02, c[2] - u[0] * size * 0.24]
              ],
              color,
              color
            );
        half(-1, '#b9c4c9');
        half(1, '#c8543f');
      },
      true
    );
    return c;
  };
  const near = Math.abs(show(0.3) - show(p.radius)) > 0.75;
  if (near) for (let i = 0; i < 12; i++) compass(0.3, (i * TAU) / 12, 0.26, false);
  if (p.radius >= 0.06) for (let i = 0; i < 8; i++) compass(p.radius, s.theta + ((i + 1) * TAU) / 9, 0.24, false);
  const c = compass(p.radius, s.theta, 0.34, true);
  label([c[0] * 1.5, y + 0.25, c[2] * 1.5 + 0.3], '觀察的磁針 ' + s.field.toFixed(1) + ' μT', '#1f7a5c', 12);
  kitGroup([0, 3.2, 0], () => kitCylinder([0, y, 0], [0, 4.8, 0], 0.09, '#c98146', { sides: 12 }));
  if (p.current) {
    const d = Math.sign(p.current);
    arrow([0.28, 3.3 - 0.6 * d, 0], [0.28, 3.3 + 0.6 * d, 0], '#b0572f', '電流 ' + Math.abs(p.current) + ' A');
    // 右手拇指指向電流，四指彎曲的方向就是磁場方向。
    const spot = a => [0.55 * Math.cos(a), 2.35, 0.55 * Math.sin(a)],
      from = Math.PI * 0.95;
    kitLine(
      Array.from({ length: 21 }, (_, i) => spot(from - (d * i * 1.5 * Math.PI) / 20)),
      '#3b6fa8',
      2.6
    );
    arrow(spot(from - d * 1.45 * Math.PI), spot(from - d * 1.56 * Math.PI), '#3b6fa8', '');
  }
  label([0, 5.3, 0], p.current ? '磁場環繞導線' : '沒有電流：只剩背景磁場', '#24424d', 13);
  const most = Math.max(20, Math.abs(signed(0.05)));
  kitGraph([3.2, 1, -1.6], 4.8, 3.9, {
    title: '導線磁場與距離成反比',
    x: [0, 0.31],
    y: [0, most],
    xLabel: 'm',
    yLabel: 'μT',
    curves: [
      { f: r => Math.min(most, Math.abs(signed(r))), from: 0.02, to: 0.3, color: '#3b6fa8', width: 2.8, steps: 160 }
    ],
    dots: [{ x: p.radius, y: Math.min(most, s.wireField), color: '#c6463a', r: 0.034 }],
    caption: '距離 ' + (p.radius * 100).toFixed(0) + ' cm　' + s.wireField.toFixed(1) + ' μT'
  });
}
