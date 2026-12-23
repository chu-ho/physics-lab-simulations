'use strict';
// 繩子換粗細的地方：遇到較重的繩，反射波倒相；遇到較輕的繩，不倒相。
function drawStringInterface(s) {
  const sim = simulation,
    b = sim.base,
    g = params.gain,
    r = params.ratio,
    R = s.reflectionCoefficient,
    ink = { incident: '#c79a46', reflected: '#7443ad', transmitted: '#3f7fb5' },
    pts = s.particles,
    thick = Math.max(1.8, Math.min(11, 4 * Math.sqrt(r)));
  kitSlab([-8.4, 8.4], [-1, 1], 0, '#dfe6e3', '#9aa9ad');
  for (const x of [-8, 8]) kitCylinder([x, 0, 0], [x, b + 0.9, 0], 0.07, kitPalette.steel, { sides: 10 });
  // 每個脈衝塗上自己的顏色，反射與透射一出現就看得出來。
  for (const [key, a, c] of [
    ['incident', -8, 0],
    ['reflected', -8, 0],
    ['transmitted', 0, 8]
  ]) {
    const n = 80,
      f = x => sim.profile(x, t)[key] * g;
    for (let i = 0; i < n; i++) {
      const x = a + ((c - a) * i) / n,
        q = x + (c - a) / n,
        u = f(x),
        v = f(q);
      if (Math.abs(u) + Math.abs(v) < 1e-4) continue;
      polygon(
        [
          [x, b, 0],
          [q, b, 0],
          [q, b + v, 0],
          [x, b + u, 0]
        ],
        ink[key] + '55'
      );
    }
    if (params.components) kitCurve(x => [x, b + f(x), 0.1], a, c, ink[key], 2, true, n);
  }
  segment([-8, b, 0], [8, b, 0], '#9fb0b0', 1, true);
  kitRope(pts.filter(q => q.originX <= 0).map(point), '#4d7f8f', 4);
  kitRope(pts.filter(q => q.originX >= 0).map(point), '#a5753a', thick);
  const joint = point({ x: 0, y: b + sim.profile(0, t).u, z: 0 });
  sphere(joint, 0.15, kitPalette.dark);
  segment([0, 0, 0], [0, sim.boardY - 0.1, 0], '#87999b', 1.4, true);
  label([-4.5, 0.3, 0], 'A 繩：波速 ' + params.c.toFixed(2) + ' m/s', '#35606e', 12);
  label([4.5, 0.3, 0], 'B 繩：線密度 ' + r + ' 倍，波速 ' + sim.cB.toFixed(2) + ' m/s', '#8a5f2c', 12);
  label([0, 0.3, 0], '接點', '#55676e', 11);
  sphere(point(s), 0.12, kitPalette.red);
  label([point(s)[0], b - 0.55, 0], '標記點', '#a8432f', 10, true);
  const energy = params.formula === 2,
    row = (name, v, color) => ({
      name,
      value: v,
      color,
      text: energy ? (100 * v).toFixed(1) + '%' : (v > 0 ? '+' : '') + (v * params.A).toFixed(3) + ' m'
    }),
    rows = energy
      ? [
          row('入射能量', 1, '#b3842f'),
          row('反射能量', s.reflectedEnergyFraction, ink.reflected),
          row('透射能量', s.transmittedEnergyFraction, ink.transmitted)
        ]
      : [
          row('入射振幅', 1, '#b3842f'),
          row('反射振幅', R, ink.reflected),
          row('透射振幅', s.transmissionCoefficient, ink.transmitted)
        ],
    phase = Math.abs(R) < 1e-9 ? '兩繩相同，沒有反射' : R < 0 ? 'B 較重：反射波倒相' : 'B 較輕：反射波不倒相';
  kitBars([-5, sim.boardY, -0.5], 10, 2.9, {
    title: energy ? '能量怎麼分？' : '三個脈衝的振幅（負值＝上下顛倒）',
    max: energy ? 1 : 1.6,
    rows,
    caption: [
      phase,
      'R＝(1−√r)/(1+√r)＝' + R.toFixed(3) + '，T＝1+R＝' + s.transmissionCoefficient.toFixed(3),
      '反射 R²，透射 √r·T²；合計 100%'
    ][params.formula]
  });
}
