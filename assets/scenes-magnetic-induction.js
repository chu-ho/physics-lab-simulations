'use strict';
// 磁鐵穿線圈：上方圖的橫軸和磁鐵位置對齊，磁通最大處正是感應電壓過零處。
function drawMagneticInduction(s) {
  const p = params,
    k = simulation.displayScale,
    [x, y] = point(s),
    r = simulation.radius * k,
    north = p.polarity,
    top = 2 * Math.PI * 1e-7 * 120 * simulation.radius ** 2 * 1000,
    flux = u => {
      const q = u / k;
      return (top * north) / (simulation.radius ** 2 + q * q) ** 1.5;
    },
    emf = u => {
      const q = u / k;
      return (p.turns * 3 * flux(u) * q * p.speed) / (simulation.radius ** 2 + q * q);
    },
    live = Math.abs(s.emf) > 1e-5,
    tone = !live ? '#b9773f' : s.emf > 0 ? '#2f8f6f' : '#d0762f',
    at = kitFrame([0, 0, 0]);
  kitBlock(at, [-5, 5], [0, 0.2], [-1.7, 2.4], kitPalette.wood);
  kitFlush();
  // 軌道與磁鐵
  kitGroup([0, y - 0.4, 0], () => {
    for (const z of [-0.2, 0.2])
      kitCylinder([-4.9, y - 0.42, z], [4.9, y - 0.42, z], 0.035, kitPalette.steel, { sides: 8 });
    for (const u of [-4.7, 4.7]) kitBlock(at, [u - 0.08, u + 0.08], [0.2, y - 0.42], [-0.3, 0.3], kitPalette.darkWood);
  });
  if (north) {
    for (const side of [-1, 1])
      for (const f of [0.55, 1, 1.6])
        kitLine(
          Array.from({ length: 41 }, (_, i) => {
            const a = 0.35 + ((Math.PI - 0.7) * i) / 40,
              q = f * 1.5 * Math.sin(a) ** 2;
            return [x + 1.1 * q * Math.cos(a) + 0.5 * Math.cos(a), y + side * (0.24 + q * Math.sin(a)), 0];
          }),
          '#7e8fb0',
          1.2,
          true
        );
    kitMagnet(kitFrame([x, y, 0]), 0.62, 0.3, north);
  } else kitBlock(kitFrame([x, y, 0]), [-0.62, 0.62], [-0.3, 0.3], [-0.3, 0.3], '#9aa6aa');
  const turns = 3 + Math.round(p.turns / 25);
  kitCoil([0, y, 0], [1, 0, 0], r, 0.1 * turns, turns, tone, 2.6);
  kitBlock(at, [-0.55, 0.55], [0.2, y - r + 0.02], [-0.7, 0.7], kitPalette.darkWood);
  if (live) {
    // 線圈前側的電流方向：正電動勢在 +x 面法線的右手方向。
    const d = Math.sign(s.emf);
    arrow([0, y + 0.55 * d, r + 0.06], [0, y - 0.55 * d, r + 0.06], tone, '感應電流');
  }
  const most = Math.max(1e-9, ...plotSamples.map(q => Math.abs(q.emfMilli)));
  for (const u of [-0.2, 0.2])
    kitRope(
      [
        [u, 0.35, 0.7],
        [2.9 + u, 0.3, 1.6],
        [2.9 + u, 0.55, 1.6]
      ],
      '#a35a34',
      2.2
    );
  kitGauge([2.9, 1.05, 1.6], 0.55, 0.5 + (0.5 * s.emfMilli) / most, 'ε = ' + s.emfMilli.toFixed(2) + ' mV');
  const peak = Math.max(...plotSamples.map(q => Math.abs(q.fluxMilli)), 1e-9);
  kitGraph([-5, 4.6, -1.7], 10, 2.9, {
    title: '磁鐵位置對應的磁通（藍）與感應電壓（橘）',
    x: [-4.9, 4.9],
    y: [-1.2, 1.2],
    xLabel: '磁鐵位置',
    yLabel: '相對大小',
    curves: [
      { f: u => flux(u) / peak, color: '#3b6fa8', width: 2.6 },
      { f: u => emf(u) / most, color: '#d0762f', width: 2.6 }
    ],
    marks: [{ x, color: '#46565e' }],
    dots: [
      { x, y: s.fluxMilli / peak, color: '#3b6fa8' },
      { x, y: s.emfMilli / most, color: '#d0762f' }
    ],
    caption: 'Φ = ' + s.fluxMilli.toFixed(3) + ' mWb　' + p.turns + ' 匝'
  });
}
