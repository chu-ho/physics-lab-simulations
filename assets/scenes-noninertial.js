'use strict';
// 左盤是轉盤上觀察者看到的樣子（盤不動、球走曲線），右盤是地面觀點（盤在轉、球走直線）。
function drawNoninertial(s) {
  const p = params,
    E = simulation.extent,
    y = 0.02 * E,
    r = 0.045 * E,
    disk = (cx, cz, turn, R) => {
      const spot = (q, a, h = y) => [cx + q * Math.cos(a), h, cz + q * Math.sin(a)];
      kitCylinder([cx, -0.05 * E, cz], [cx, y, cz], R, kitPalette.darkWood, { sides: 48, capColor: kitPalette.wood });
      kitFlush();
      for (let i = 0; i < 12; i += 2)
        polygon(
          [[cx, y, cz], ...Array.from({ length: 6 }, (_, j) => spot(0.98 * R, turn + ((i + j / 5) * TAU) / 12))],
          '#cda36a',
          '#cda36a'
        );
      kitFlush();
      for (const f of [1 / 3, 2 / 3]) ring([cx, y, cz], f * R, 'xz', '#8b7350', 1);
      segment([cx, y, cz], spot(R, turn), '#a8291f', 2.6);
      kitFlush();
      kitPerson([cx, y, cz], { size: 0.1 * E, yaw: -turn });
    },
    path = f => kitLine([...plotSamples.filter(q => q.time < t), s].map(f), '#c0602a', 2.8);
  const far = 2.25 * E,
    // 兩圖共用同一比例；右圖以盤心位移範圍的中點為中心
    wide = plotSamples.flatMap(q => [Math.abs(q.worldX), Math.abs(q.worldZ), Math.abs(q.originX)]),
    k = Math.min(1, (0.95 * E) / Math.max(...wide, 1)),
    G = (x, z) => [far + k * x, 0.02 * E, k * z];
  disk(0, 0, 0, 0.98 * E);
  const spots = kitStrobe(0.5, 9);
  for (const q of spots) kitDotFlat([q.x, y + 0.002 * E, q.z], 0.4 * r, '#c0602a');
  if ($('trail').checked) path(q => [q.x, y + 0.004 * E, q.z]);
  sphere([s.x, y + r, s.z], r, '#e8703a');
  // 右盤：地面座標
  const R2 = k * 0.98 * E;
  polygon(
    [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1]
    ].map(([a, b]) => [far + 1.04 * E * a, -0.06 * E, 1.04 * E * b]),
    '#dfe8df',
    '#9aa9ad'
  );
  kitFlush();
  const o = G(s.originX, 0);
  disk(o[0], o[2], -s.angle, Math.min(R2, 0.62 * E));
  for (const q of spots) kitDotFlat(G(q.worldX, q.worldZ), 0.4 * r, '#c0602a');
  if ($('trail').checked) path(q => G(q.worldX, q.worldZ));
  const g = G(s.worldX, s.worldZ);
  sphere([g[0], y + r, g[2]], r, '#e8703a');
  label([0, y, -1.04 * E], '轉盤上的觀察者：球走曲線', '#24424d', 13);
  label([far, y, -1.08 * E], '地面上的觀察者：同一顆球走直線', '#24424d', 13);
  if (p.showParts) {
    const top = Math.max(1e-6, ...plotSamples.flatMap(q => [q.centrifugal, q.coriolis, q.translation])),
      f = (0.42 * E) / top,
      a = [s.x, y + r, s.z];
    for (const [fx, fz, color, name] of [
      [s.tx, s.tz, '#8a6a1a', '平移'],
      [s.cfx, s.cfz, '#a8291f', '離心力'],
      [s.cox, s.coz, '#2f5f9a', '柯氏力']
    ])
      if (Math.hypot(fx, fz) * f > 0.03 * E) arrow(a, [a[0] + fx * f, a[1], a[2] + fz * f], color, name);
  }
  label(
    [far, y, 1.16 * E],
    '離心力 ' +
      s.centrifugal.toFixed(2) +
      ' N、柯氏力 ' +
      s.coriolis.toFixed(2) +
      ' N、平移 ' +
      s.translation.toFixed(2) +
      ' N：右邊都不需要',
    '#24424d',
    11
  );
}
// 平放在水平面上的圓點。
function kitDotFlat(c, r, color) {
  polygon(
    Array.from({ length: 12 }, (_, i) => [
      c[0] + r * Math.cos((i * TAU) / 12),
      c[1],
      c[2] + r * Math.sin((i * TAU) / 12)
    ]),
    color,
    color
  );
}
