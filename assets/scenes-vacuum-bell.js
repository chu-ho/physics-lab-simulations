'use strict';
// 鈴一直在敲，罩內空氣少了，傳出來的聲音就小了。
function drawVacuumBell(s) {
  const n = 24,
    wide = h => (h < 3 ? 1.7 : 1.7 * Math.sqrt(Math.max(0, 1 - ((h - 3) / 1.5) ** 2))),
    knot = (i, h) => [wide(h) * Math.cos((i * TAU) / n), h, wide(h) * Math.sin((i * TAU) / n)],
    levels = [0.35, 1.7, 3, 3.5, 3.9, 4.2, 4.4, 4.5],
    dome = front => {
      for (let i = 0; i < n; i++) {
        const a = ((i + 0.5) * TAU) / n;
        if (Math.cos(a) * eye[0] + Math.sin(a) * eye[2] > 0 !== front) continue;
        for (let j = 1; j < levels.length; j++)
          polygon(
            [knot(i, levels[j - 1]), knot(i + 1, levels[j - 1]), knot(i + 1, levels[j]), knot(i, levels[j])],
            j > 3 ? '#a9cbd640' : '#a9cbd62e'
          );
      }
    },
    beat = Math.sin(t * 6 * Math.PI),
    full = s.pressure / 101.325;
  kitCylinder([0, 0, 0], [0, 0.35, 0], 2.05, kitPalette.dark, { sides: 32 });
  kitGroup(
    [0, 2.4, 0],
    () => {
      dome(false);
      kitGroup([0, 2, 0], () => {
        if (params.particles)
          drawGasDots(
            s.atoms,
            a => [a.x, a.y, a.z],
            () => ['#4a8fa3', 2],
            0.04
          );
        // 鈴：兩個鐘碗、中間的鈴錘、外殼與腳
        for (const q of [-1, 1]) {
          kitCylinder([s.x + 0.45 * q, 2.7, 0], [s.x + 0.45 * q, 3, 0], 0.4, kitPalette.brass, { r2: 0.12, sides: 20 });
          kitCylinder([0.4 * q, 1.15, 0], [0.55 * q, 0.75, 0], 0.07, kitPalette.dark, { sides: 8 });
        }
        kitCylinder([0, 1.85, -0.25], [0, 1.85, 0.25], 0.8, '#c8543f', { sides: 28, capColor: '#f6f3e8' });
        segment([0, 1.85, 0.27], [0, 2.35, 0.27], '#33464f', 3);
        segment([0, 1.85, 0.27], [0.35, 1.7, 0.27], '#33464f', 3);
        segment([0, 2.6, 0], [0.12 * beat, 3.05, 0], '#46565e', 4);
        sphere([0.12 * beat, 3.05, 0], 0.11, '#46565e');
      });
      if (params.waves)
        for (let j = 0; j < 5; j++) {
          const r = 0.9 + ((t * 0.7 + j * 0.54) % 2.7);
          kitLine(
            Array.from({ length: 49 }, (_, i) => [
              r * Math.cos((i * TAU) / 48),
              2.4 + r * 0.6 * Math.sin((i * TAU) / 48),
              0.1
            ]),
            'rgba(176,110,45,' + (0.75 * s.airAmplitude * (1 - (r - 0.9) / 3.4)).toFixed(3) + ')',
            2.2
          );
        }
      dome(true);
      for (const h of [0.35, 3])
        kitLine(
          Array.from({ length: n + 1 }, (_, i) => knot(i, h)),
          '#7fa4b0',
          1.6
        );
      kitCylinder([0, 4.5, 0], [0, 4.7, 0], 0.16, '#a9cbd6', { sides: 12 });
    },
    true
  );
  // 抽氣機與壓力計
  kitCylinder([1.9, 0.18, 0], [3.1, 0.18, 0], 0.09, kitPalette.steel, { sides: 10 });
  const at = kitFrame([3.8, 0, 0]);
  kitBlock(at, [-0.75, 0.75], [0, 1], [-0.55, 0.55], '#5f8792');
  const a = t * 9 * (s.mode === 0 ? 1 : 0);
  kitDot([3.8, 0.5, 0.57], 0.34, kitPalette.dark);
  segment([3.8, 0.5, 0.6], [3.8 + 0.3 * Math.cos(a), 0.5 + 0.3 * Math.sin(a), 0.6], '#f1e3b4', 3);
  kitCylinder([3.8, 1, 0], [3.8, 1.5, 0], 0.07, kitPalette.steel, { sides: 10 });
  kitGauge([3.8, 2.2, 0], 0.72, full, s.pressure.toFixed(1) + ' kPa');
  label([3.8, 3.1, 0], '罩內壓力計', '#24424d', 12);
  label([3.8, -0.3, 0.5], ['抽氣中', '進氣中', '閥門關閉'][s.mode], '#a8432f', 12);
  const pct = v => (100 * v).toFixed(1) + '%';
  kitBars([5.1, 0.7, -0.5], 6.4, 3.7, {
    title: '誰變小了？',
    max: 1,
    rows: [
      { name: '鈴錘擺動', value: 1, color: '#8a6a35', text: '不變' },
      { name: '罩內空氣', value: full, color: '#3f7fb5', text: pct(full) },
      { name: '傳出的聲音', value: s.acousticAmplitude, color: '#c8543f', text: pct(s.acousticAmplitude) }
    ],
    caption: '振幅換成聲級：比一開始 ' + s.soundLevel.toFixed(1) + ' dB（示意）'
  });
}
