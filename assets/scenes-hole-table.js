'use strict';
// 透明桌面、孔套與懸掛重物；右圖的等效位能曲線說明半徑為什麼在兩個極限之間來回。
function drawHoleTable(s) {
  const p = params,
    at = kitFrame([0, 0, 0]),
    top = 8,
    R = 6.9,
    r = 0.24 + 0.08 * Math.cbrt(p.m);
  kitCylinder([0, -0.25, 0], [0, 0, 0], 2.2, kitPalette.dark, { sides: 32 });
  kitFlush();
  for (let i = 0; i < 4; i++) {
    const a = Math.PI / 4 + (i * Math.PI) / 2,
      x = 0.86 * R * Math.cos(a),
      z = 0.86 * R * Math.sin(a);
    kitGroup([x, 4, z], () => kitCylinder([x, -0.2, z], [x, top - 0.25, z], 0.16, kitPalette.darkWood, { sides: 10 }));
  }
  segment([0, top, 0], [0, s.y2 + 0.45, 0], '#8a5f20', 2.6);
  kitWeight([0, s.y2 + 0.45, 0], p.M, { size: 1.1, max: 5 });
  label([0.9, s.y2, 0.5], '懸掛 ' + p.M + ' kg', '#7a5a1a', 12);
  kitRuler([-1.6, 0, 0], 'y', 0, 7, 1, { width: 0.45, every: 2 });
  kitFlush();
  polygon(
    Array.from({ length: 60 }, (_, i) => [R * Math.cos((i * TAU) / 60), top, R * Math.sin((i * TAU) / 60)]),
    '#cfe3e680',
    '#6f8d94'
  );
  kitFlush();
  ring([0, top, 0], R, 'xz', '#8b7350', 5);
  for (let q = 1; q <= 6; q++) ring([0, top, 0], q, 'xz', '#6f8d9466', 1);
  kitFlush();
  if ($('trail').checked && t > 0)
    kitLine(
      [...plotSamples.filter(q => q.time < t), s].map(q => [q.x, top + 0.02, q.z]),
      '#c0602a',
      2.6
    );
  kitCylinder([0, top - 0.1, 0], [0, top + 0.16, 0], 0.22, kitPalette.brass, { sides: 16 });
  segment([0, top + 0.16, 0], [s.x, top + r, s.z], '#8a5f20', 2.6);
  sphere([s.x, top + r, s.z], r, '#d8583f');
  label([s.x, top + 2 * r + 0.1, s.z], p.m + ' kg　r = ' + s.radius.toFixed(2) + ' m', '#8b2f20', 12);
  if ($('forces').checked) arrow([0, s.y2, 0.6], [0, s.y2 + s.fy2 * forceScale, 0.6], quantityColors.force, '懸掛合力');
  const L = s.angularMomentum,
    U = q => (L * L) / (2 * p.m * q * q) + p.M * p.g * q,
    ring0 = Math.cbrt((L * L) / (p.m * p.M * p.g)),
    // 縱軸只取能量附近的範圍，避免 r → 0 的發散壓扁曲線
    low = L > 1e-9 ? U(Math.max(0.4, ring0)) : 0,
    high = Math.max(s.E * 1.35, low * 1.6, 1);
  let first = 0.3;
  while (U(first) > high && first < 6) first += 0.02;
  kitGraph([8.6, 1.4, 0], 8, 5.8, {
    title: '等效位能：角動量讓球靠不近孔',
    x: [0, 6.5],
    y: [0, high],
    xLabel: 'r (m)',
    yLabel: '能量 (J)',
    curves: [
      { f: U, from: first, color: '#7443ad', width: 3 },
      {
        points: [
          [0, s.E],
          [6.5, s.E]
        ],
        color: '#24424d',
        width: 1.6,
        dashed: true
      },
      {
        points: [
          [s.radius, U(s.radius)],
          [s.radius, s.E]
        ],
        color: '#267b69',
        width: 5
      }
    ],
    marks: L > 1e-9 && ring0 < 6.3 ? [{ x: ring0, color: '#c0602a', text: '圓軌道 ' + ring0.toFixed(2) + ' m' }] : [],
    dots: [{ x: s.radius, y: U(s.radius) }],
    caption: '綠段是徑向動能，縮到零就折返；ω = ' + s.omega.toFixed(2) + ' rad/s'
  });
}
