'use strict';
// 輸送帶與箱子：v–t 圖上兩條線分開時是動摩擦，合在一起時摩擦力只補足跟上帶子所需的力。
function drawConveyorFriction(s) {
  const u = simulation.u,
    left = simulation.belt[0],
    right = simulation.belt[1],
    top = simulation.top,
    r = 0.45 * u,
    y = top - r,
    at = kitFrame([0, 0, 0]);
  kitSlab([left - r, right + r], [-1.4 * u, 1.4 * u], y - 1.7 * u, '#c3c9c4', '#8b979a');
  for (let i = 0; i <= 4; i++) {
    const x = left + ((right - left) * i) / 4;
    for (const z of [-0.8, 0.8])
      kitBlock(
        at,
        [x - 0.09 * u, x + 0.09 * u],
        [y - 1.7 * u, y],
        [z * u - 0.07 * u, z * u + 0.07 * u],
        kitPalette.dark
      );
  }
  kitFlush();
  for (const x of [left, right])
    kitCylinder([x, y, -0.85 * u], [x, y, 0.85 * u], r * 0.97, kitPalette.steel, { sides: 22 });
  // 滾筒之間的皮帶與跟著走的紋路
  kitFace(
    [
      [left, y - r, 0.86 * u],
      [right, y - r, 0.86 * u],
      [right, top, 0.86 * u],
      [left, top, 0.86 * u]
    ],
    '#6f858b',
    true,
    true
  );
  kitFlush();
  kitSlab([left, right], [-0.86 * u, 0.86 * u], top, '#4f666d', '#2f3f45');
  const gap = 0.9 * u,
    shift = ((s.beltX % gap) + gap) % gap;
  for (let x = left + shift, i = Math.round((s.beltX - shift) / gap); x <= right; x += gap, i--)
    segment([x, top + 0.005, -0.84 * u], [x, top + 0.005, 0.84 * u], i % 5 ? '#8fa5ab' : '#f0c64a', i % 5 ? 1.4 : 3);
  for (const x of [left, right])
    for (let j = 0; j < 4; j++) {
      const a = -s.beltX / r + (j * TAU) / 4;
      segment(
        [x, y, 0.87 * u],
        [x + 0.9 * r * Math.cos(a), y + 0.9 * r * Math.sin(a), 0.87 * u],
        j ? '#5b6a71' : '#a8291f',
        2
      );
    }
  kitFlush();
  const box = kitFrame([s.x, top, 0]);
  kitGroup([s.x, top + 0.4 * u, 0], () => {
    kitBlock(box, [-0.5 * u, 0.5 * u], [0, 0.8 * u], [-0.45 * u, 0.45 * u], '#cf9c5e');
    kitBlock(box, [-0.08 * u, 0.08 * u], [0.79 * u, 0.81 * u], [-0.45 * u, 0.45 * u], '#efe0bd', false);
  });
  label([s.x, top + 1.05 * u, 0], s.sticking ? '同速：跟著帶子走' : '打滑', s.sticking ? '#267b69' : '#a8391f', 12);
  if ($('vectors').checked) {
    const q = [s.x - 0.2 * u, top + 0.06 * u, 0.95 * u];
    if (Math.abs(s.vB) > 0.01) arrow(q, [q[0] + s.vB * simulation.arrow, q[1], q[2]], '#2f76b5', 'v帶');
  }
  if (Math.abs(s.friction) > 1e-7) {
    const q = [s.x, top + 0.12 * u, 0.5 * u];
    arrow(
      q,
      [q[0] + Math.sign(s.friction) * (0.5 + (1.3 * Math.abs(s.friction)) / simulation.most) * u, q[1], q[2]],
      '#a76d33',
      '摩擦力 ' + Math.abs(s.friction).toFixed(1) + ' N'
    );
  }
  const T = simulation.duration,
    v = plotSamples.flatMap(q => [q.vB, q.vx]),
    lo = Math.min(0, ...v),
    hi = Math.max(0, ...v),
    d = (hi - lo || 1) * 0.08,
    mid = (left + right) / 2;
  kitGraph([mid - 8 * u, top + 2 * u, -0.8 * u], 16 * u, 6 * u, {
    title: '速度—時間圖：兩線合在一起＝沒有相對滑動',
    x: [0, T],
    y: [lo - d, hi + d],
    xLabel: 't (s)',
    yLabel: 'v (m/s)',
    curves: [
      { f: simulation.beltVelocity, color: '#a9c4dc', width: 1.6, dashed: true, steps: 120 },
      { points: kitHistory('vB'), color: '#2f76b5', width: 5 },
      { points: kitHistory('vx'), color: '#e8a04a', width: 2.6 }
    ],
    dots: [
      { x: t, y: s.vB, color: '#2f76b5' },
      { x: t, y: s.vx, color: '#e8a04a' }
    ],
    caption:
      '藍：帶速；橘：箱速。' +
      (s.sticking
        ? Math.abs(s.friction) < 1e-6
          ? '同速又不加速，摩擦力為零'
          : '同速，靜摩擦讓箱子跟著加速'
        : '箱子比帶子' + (s.relativeSpeed > 0 ? '慢，摩擦力把它往前推' : '快，摩擦力把它往後拉'))
  });
}
