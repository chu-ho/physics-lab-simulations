'use strict';
// 兩座高溫爐的小孔近似黑體；上方以同一縱軸畫出兩條光譜，彩色帶是可見光範圍。
function blackbodyColor(T) {
  // Tanner Helland 的色溫近似（1000–40000 K），輸出 sRGB；只作示意，不是精確色度計算。
  const k = T / 100,
    r = k <= 66 ? 255 : 329.698727446 * (k - 60) ** -0.1332047592,
    g = k <= 66 ? 99.4708025861 * Math.log(k) - 161.1195681661 : 288.1221695283 * (k - 60) ** -0.0755148492,
    b = k >= 66 ? 255 : k <= 19 ? 0 : 138.5177312231 * Math.log(k - 10) - 305.0447927307;
  return [r, g, b].map(v => Math.max(0, Math.min(255, Math.round(v))));
}
function drawBlackbodyRadiation(s) {
  const p = params,
    curve = simulation.positionPlot.series.map(q => q.value),
    peakOf = T => 2.897771955e6 / T,
    hot = Math.max(p.temperature, p.reference),
    cold = Math.min(p.temperature, p.reference),
    list = [
      { T: p.temperature, x: -2.4, name: '主要', color: '#c0572a', f: curve[0] },
      { T: p.reference, x: 2.4, name: '比較', color: '#2f7a6a', f: curve[1] }
    ],
    top = Math.max(...list.map(q => q.f(Math.max(180, peakOf(q.T))))) * 1.12,
    at = kitFrame([0, 0, 0]),
    fine = v => (v >= 100 ? v.toFixed(0) : v.toPrecision(3));
  kitBlock(at, [-4.4, 4.4], [-0.2, 0], [-1.1, 1.1], kitPalette.wood);
  kitFlush();
  for (const q of list) {
    const rgb = blackbodyColor(q.T),
      share = (q.T / hot) ** 4,
      dark = Math.min(1, q.T / 1400),
      hex =
        '#' +
        rgb
          .map(v =>
            Math.round(v * dark)
              .toString(16)
              .padStart(2, '0')
          )
          .join('');
    kitGroup(
      [q.x, 0.8, 0],
      () => {
        kitBlock(at, [q.x - 1.05, q.x + 1.05], [0, 1.6], [-0.8, 0.8], '#8d7f76');
        kitDot([q.x, 0.8, 0.82], 0.5, '#4a4340');
        kitDot([q.x, 0.8, 0.83], 0.4, hex);
      },
      false
    );
    kitGlow([q.x, 0.8, 1.05], 0.7 + 1.1 * share, rgb.join(), 0.12 + 0.75 * share);
    label([q.x, 1.72, 0.8], q.name + '爐 ' + q.T + ' K', q.color, 13);
    label([q.x, -0.55, 0.8], '總輻射 ' + fine((5.670374419e-8 * q.T ** 4) / 1e6) + ' MW/m²', q.color, 11);
  }
  label(
    [0, 0.6, 0.8],
    (hot / cold) ** 4 < 1.001 ? '一樣強' : '相差 ' + ((hot / cold) ** 4).toPrecision(3) + ' 倍',
    '#24424d',
    12
  );
  const bands = [];
  for (let nm = 380; nm < 750; nm += 18.5)
    bands.push({
      points: [
        [nm, top],
        [nm + 18.5, top]
      ],
      fill: kitLightColor(nm + 9) + '55'
    });
  kitGraph([-4.6, 2.35, -1.1], 9.2, 4.3, {
    title: '兩座爐的光譜（同一縱軸）',
    x: [180, 4000],
    y: [0, top],
    xLabel: '波長 nm',
    yLabel: '強度',
    curves: [
      ...bands,
      ...list
        .slice()
        .sort((a, b) => b.T - a.T)
        .map(q => ({ f: q.f, color: q.color, fill: q.color + '30', width: 2.8, steps: 160 }))
    ],
    marks: [
      ...list
        .filter(q => peakOf(q.T) <= 4000 && peakOf(q.T) >= 180)
        .map(q => ({ x: peakOf(q.T), color: q.color, text: '峰值 ' + peakOf(q.T).toFixed(0) })),
      { x: s.wavelength, color: '#5d6fb0' }
    ],
    dots: list.map(q => ({ x: s.wavelength, y: q.f(s.wavelength), color: q.color, r: 0.022 })),
    caption: '掃描 ' + s.wavelength.toFixed(0) + ' nm　彩色帶為可見光'
  });
}
