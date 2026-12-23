'use strict';
// 剖開的導體管：磁鐵上下兩側的感應電流方向相反。右側塑膠管同時放手，作為自由落下的對照。
function drawEddyCurrent(s) {
  const lift = h => h * 9 + 0.45,
    y = lift(s.height),
    now = s.physicalTime,
    free = Math.max(0, 0.5 - 0.5 * 9.81 * now * now),
    solid = params.conducting > 0,
    most = Math.max(1e-9, ...plotSamples.flatMap(q => q.currents.map(Math.abs))),
    tube = (x, tone, alpha) => {
      // 只畫背向鏡頭的半圈管壁，看得到裡面。
      const a0 = Math.atan2(eye[2], eye[0] - x) + Math.PI / 2;
      for (let i = 0; i < 14; i++) {
        const a = a0 + (i * Math.PI) / 14,
          b = a + Math.PI / 14,
          v = (q, h) => [x + 0.74 * Math.cos(q), h, 0.74 * Math.sin(q)];
        polygon([v(a, 0.45), v(b, 0.45), v(b, 4.75), v(a, 4.75)], tone + alpha, tone + '40');
      }
      for (const h of [0.45, 4.75])
        kitLine(
          Array.from({ length: 33 }, (_, i) => [
            x + 0.74 * Math.cos((i * TAU) / 32),
            h,
            0.74 * Math.sin((i * TAU) / 32)
          ]),
          '#7d6a58',
          1.6
        );
    },
    magnet = (x, h) =>
      kitGroup([x, h, 0], () => {
        kitCylinder([x, h - 0.32, 0], [x, h, 0], 0.4, kitPalette.blue);
        kitCylinder([x, h, 0], [x, h + 0.32, 0], 0.4, kitPalette.red);
      });
  kitBlock(kitFrame([0, 0, 0]), [-1.6, 4.1], [-0.15, 0.1], [-1.2, 1.2], kitPalette.wood);
  kitFlush();
  tube(0, solid ? '#c07a48' : '#cfd8da', solid ? 'c8' : '80');
  if (solid)
    simulation.rings.forEach((ring, i) => {
      const I = s.currents[i],
        f = Math.min(1, Math.abs(I) / most),
        c = f < 0.03 ? '#8f7a66' : I > 0 ? '#1f8a68' : '#d05a2a',
        h = lift(ring),
        spot = a => [0.72 * Math.cos(a), h, 0.72 * Math.sin(a)];
      for (let k = 0; k < 24; k++) segment(spot((k * TAU) / 24), spot(((k + 1) * TAU) / 24), c, 1 + 5 * f);
      if (f > 0.35) {
        const a = Math.PI / 2 - 0.25 * Math.sign(I);
        arrow(spot(a), spot(a + 0.5 * Math.sign(I)), c, '');
      }
    });
  magnet(0, y);
  label([0, 5.15, 0], solid ? '銅管' : '塑膠管', '#6b4a33', 13);
  tube(2.6, '#cfd8da', '70');
  magnet(2.6, lift(free));
  label([2.6, 5.15, 0], '塑膠管（對照）', '#5d6f76', 13);
  label([0, 5.75, 0], now.toFixed(3) + ' s', '#24424d', 13);
  const T = simulation.fallTime,
    top = Math.max(...plotSamples.map(q => q.speed), Math.min(3.13, 9.81 * T)) * 1.1;
  kitGraph([4.6, 0.2, -0.6], 5.2, 4.6, {
    title: '下落速率',
    x: [0, T],
    y: [0, top],
    xLabel: 's',
    yLabel: 'm/s',
    curves: [
      { f: u => 9.81 * u, from: 0, to: Math.min(T, Math.sqrt(1 / 9.81)), color: '#93a1a6', width: 2, dashed: true },
      { points: kitHistory('speed').map(([u, v]) => [(u * T) / simulation.duration, v]), color: '#b0572f', width: 3 }
    ],
    dots: [{ x: now, y: s.speed, color: '#b0572f' }],
    caption: s.speed.toFixed(2) + ' m/s　焦耳熱 ' + (s.heat * 1000).toFixed(0) + ' mJ'
  });
  label([7.2, 5.15, -0.6], '虛線：沒有渦電流的自由落下', '#5d6f76', 11, true);
}
