'use strict';
// 樣品盤：每顆核何時衰變無法預測；後方圖把實際剩餘數和期望曲線疊在一起。
function drawRadioactiveDecay(s) {
  const n = params.population,
    side = Math.ceil(Math.sqrt(n)),
    T = simulation.duration,
    r = 1.9 / side,
    flash = T / 40,
    at = kitFrame([0, 0, 0]);
  kitBlock(at, [-3.4, 3.4], [-0.3, 0], [-3, 3.4], '#5d6b72');
  kitFlush();
  simulation.lifetimes.forEach((life, i) => {
    const x = 6.2 * (((i % side) + 0.5) / side - 0.5),
      z = 0.2 + 5.8 * ((Math.floor(i / side) + 0.5) / side - 0.5),
      age = t - life;
    if (age >= 0 && age < flash) {
      const f = age / flash,
        a = i * 2.4;
      kitGlow([x, r, z], 3.2 * r, '255,196,70', 1 - f);
      const q = [x + 1.4 * f * Math.cos(a), r + 2.2 * f, z + 1.4 * f * Math.sin(a)];
      segment([x, r, z], q, '#e0a52e', 1.4);
      sphere(q, 0.07, '#e0a52e');
    }
    sphere([x, r, z], r, age < 0 ? '#d2604a' : '#aeb8bb');
  });
  label([-2.4, -0.75, 4.1], '紅：尚未衰變', '#a8432f', 12);
  label([1.7, -0.75, 4.1], '灰：已經衰變 ' + s.decayed + ' 個', '#4f6067', 12);
  const life = simulation.lifetimes.filter(q => q <= t).sort((a, b) => a - b),
    steps = [[0, n]];
  life.forEach((q, i) => steps.push([q, n - i], [q, n - i - 1]));
  steps.push([t, s.remaining]);
  kitGraph([-3.7, 0.9, -3.3], 7.4, 4.3, {
    title: '剩餘核數',
    x: [0, T],
    y: [0, n * 1.06],
    xLabel: '時間 s',
    yLabel: '個',
    curves: [
      { f: u => n * 2 ** (-u / params.halfLife), color: '#6d8794', dashed: true, width: 1.8 },
      { points: steps, color: '#c6463a', width: 2.8 }
    ],
    marks: [1, 2, 3, 4].map(k => ({ x: k * params.halfLife, color: '#a9b7ba', text: k + ' T½' })),
    dots: [{ x: t, y: s.remaining }],
    caption: '實際 ' + s.remaining + ' 個　期望（虛線）' + s.expected.toFixed(1) + ' 個'
  });
}
