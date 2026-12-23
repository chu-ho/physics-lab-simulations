'use strict';
// 焦耳實驗：重錘放出的位能，一筆一筆變成轉動、落地損失與水溫。
function drawJouleExperiment(s) {
  const H = params.h + 2,
    R = params.R;
  kitSlab([-5, 5], [-1.8, 1.8], -0.02, '#cdbb98', '#a08a63');
  kitFlush();
  for (const side of [-1, 1]) {
    const x = side * 4;
    kitGroup([side * 4.6, H / 2, -0.5], () => {
      kitCylinder([side * 4.7, 0, -0.5], [side * 4.7, H, -0.5], 0.08, kitPalette.steel, { sides: 10 });
      kitCylinder([side * 4.7, H, -0.5], [x, H, 0], 0.06, kitPalette.steel, { sides: 8 });
    });
    kitPulley([x, H, 0], 0.32, -side * (s.drop / 0.32), { width: 0.14 });
    segment([side * 0.05, H + 0.32, 0.02], [x, H + 0.32, 0.02], '#8a6a35', 2);
    const rope = x + side * 0.33,
      top = s.y + 0.25;
    if (!s.grounded) segment([rope, H, 0], [rope, top, 0], '#8a6a35', 2);
    else
      kitLine(
        [
          [rope, H, 0],
          [rope + side * 0.3, (H + top) / 2, 0],
          [rope, top, 0]
        ],
        '#8a6a35',
        2
      );
    const low = kitWeight([rope, top, 0], params.m, { size: 0.5 });
    label([rope + side * 0.1, low - 0.18, 0.4], params.m + ' kg', '#7a5a1c', 11);
  }
  kitRuler([-5.7, 0, 0], 'y', 0, params.h, 0.5, { width: 0.3 });
  // 量熱筒與攪拌葉
  kitVessel([0, 0.3, 0], 1.35, 2.4, { level: 2 }, () => {
    kitCylinder([0, 0.3, 0], [0, 2.6, 0], 0.07, kitPalette.steel, { sides: 10 });
    for (const y of [0.7, 1.3, 1.9])
      for (let j = 0; j < 4; j++) {
        const a = s.theta + (j * TAU) / 4,
          c = Math.cos(a),
          n = Math.sin(a);
        kitFace(
          [
            [0.08 * c, y - 0.18, 0.08 * n],
            [1.05 * c, y - 0.18, 1.05 * n],
            [1.05 * c, y + 0.18, 1.05 * n],
            [0.08 * c, y + 0.18, 0.08 * n]
          ],
          '#c77f4d',
          true,
          true
        );
      }
  });
  kitCylinder([0, 2.6, 0], [0, H + 0.6, 0], 0.07, kitPalette.steel, { sides: 10 });
  kitCylinder([0, H + 0.12, 0], [0, H + 0.5, 0], R, kitPalette.brass, { sides: 22 });
  const rise = simulation.idealTemperature - params.T0;
  kitThermometer([1.75, 0.35, 0.6], 2.6, rise ? s.deltaT / rise : 0, s.temperature.toFixed(3) + ' °C');
  label([2.6, 0.75, 0.6], '滿刻度 +' + rise.toFixed(2) + ' °C', '#5f6f75', 10, true);
  const most = 2 * params.m * 9.81 * params.h,
    J = v => v.toFixed(1) + ' J';
  kitBars([5.9, 0.4, -0.6], 7.4, Math.max(4.4, H - 0.4), {
    title: '重錘放出的位能到哪裡去了？',
    max: most,
    rows: [
      { name: '放出位能', value: s.work, color: '#7443ad', text: J(s.work) },
      { name: '水與筒吸熱', value: s.heat, color: '#c8543f', text: J(s.heat) },
      { name: '重錘＋轉軸動能', value: s.K, color: '#3f7fb5', text: J(s.K) },
      { name: '落地損失', value: s.loss, color: '#8b7a5c', text: J(s.loss) }
    ],
    caption: '溫升 = 吸熱 ÷ ' + simulation.heatCapacity.toFixed(0) + ' J/K = ' + s.deltaT.toFixed(3) + ' °C'
  });
}
