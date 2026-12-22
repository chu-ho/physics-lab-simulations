'use strict';
// 冰面上的木棒被小球撞擊：質心走直線、棒繞質心轉；綠點是撞後瞬間不動的位置。
function drawBallRod(s) {
  const p = params,
    b = simulation.ice,
    y = 0.42,
    h = p.L / 2,
    at = kitFrame([s.x2, y, s.z2], { yaw: s.theta });
  polygon(
    [
      [b.min[0], y, b.min[2]],
      [b.max[0], y, b.min[2]],
      [b.max[0], y, b.max[2]],
      [b.min[0], y, b.max[2]]
    ],
    '#d5e8ee',
    '#8fb1bb'
  );
  kitFlush();
  for (let x = Math.ceil(b.min[0]); x <= b.max[0]; x++)
    segment([x, y, b.min[2]], [x, y, b.max[2]], x ? '#ffffffb0' : '#8fb1bb', 1);
  for (let z = Math.ceil(b.min[2]); z <= b.max[2]; z++) segment([b.min[0], y, z], [b.max[0], y, z], '#ffffffb0', 1);
  kitFlush();
  const ghost = kitStrobe(0.4, 14).filter(q => q.collided);
  for (const q of ghost) {
    const d = [h * Math.sin(q.theta), h * Math.cos(q.theta)];
    segment([q.x2 - d[0], y, q.z2 - d[1]], [q.x2 + d[0], y, q.z2 + d[1]], '#a77f4e55', 5);
    kitDotFlat([q.x2, y, q.z2], 0.07, '#7443ad');
  }
  if ($('trail').checked && t > simulation.hitTime)
    kitLine(
      [...plotSamples.filter(q => q.time < t), s].map(q => [q.x2, y, q.z2]),
      '#7443ad',
      2.2
    );
  kitFlush();
  kitGroup([s.x2, y, s.z2], () => {
    kitBlock(at, [-0.1, 0.1], [0, 0.26], [-h, h], kitPalette.wood);
    for (const z of [-1, 1])
      kitBlock(at, [-0.11, 0.11], [0, 0.27], [z > 0 ? h - 0.12 : -h, z > 0 ? h : -h + 0.12], kitPalette.darkWood);
  });
  const face = q => at(0, 0.28, q);
  kitDotFlat(face(0), 0.09, '#7443ad');
  label(face(0), p.M + ' kg', '#7443ad', 11);
  const hit = simulation.impactOffset;
  segment(at(-0.12, 0.28, hit), at(0.12, 0.28, hit), '#a8291f', 3);
  if (p.pivot) {
    kitCylinder([0, y, simulation.pivotZ], [0, y + 0.7, simulation.pivotZ], 0.1, kitPalette.dark, { sides: 14 });
    label([0, y + 0.75, simulation.pivotZ], '固定軸', '#24424d', 12);
  } else if (Math.abs(hit) > 1e-9) {
    // 自由棒：受衝量後 v = J/M、ω = Jb/I，靜止點在質心另一側 L²/(12b)
    const still = -(p.L * p.L) / (12 * hit);
    if (Math.abs(still) <= h) {
      kitDotFlat(face(still), 0.1, '#2f9a5f');
      if (!s.collided) label(face(still), '撞後瞬間不動', '#267b4a', 11);
    }
  }
  const r = 0.12 + 0.05 * Math.cbrt(p.m);
  sphere([s.x, y + r, s.z], r, '#e8703a');
  label([s.x, y + 2 * r, s.z], p.m + ' kg', '#a0521f', 11);
  if ($('vectors').checked && Math.hypot(s.vx2, s.vz2) > 1e-9)
    arrow(
      [s.x2, y + 0.35, s.z2],
      [s.x2 + s.vx2 * velocityScale, y + 0.35, s.z2 + s.vz2 * velocityScale],
      quantityColors.velocity,
      'v棒'
    );
  const K0 = 0.5 * p.m * p.v * p.v,
    J = v => v.toFixed(2) + ' J';
  kitBars([b.max[0] + 0.8, y, 0.5 * (b.min[2] + b.max[2]) + 0.6], 6.4, 4.4, {
    title: '小球的動能分到哪裡？',
    max: K0,
    rows: [
      { name: '小球', value: s.Kball, color: '#e8703a', text: J(s.Kball) },
      { name: '棒平動', value: s.Krod, color: '#7443ad', text: J(s.Krod) },
      { name: '棒轉動', value: s.Kspin, color: '#267b69', text: J(s.Kspin) },
      { name: '變成熱', value: s.loss, color: '#a8291f', text: J(s.loss) }
    ],
    caption: s.collided
      ? '棒角速度 ' + s.rodOmega.toFixed(2) + ' rad/s、棒質心速率 ' + Math.hypot(s.vx2, s.vz2).toFixed(2) + ' m/s'
      : '撞擊點離棒中心 ' + Math.abs(hit).toFixed(2) + ' m'
  });
}
