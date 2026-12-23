'use strict';
// 小提琴的一個音＝基頻加上許多整數倍頻率；關掉幾條，波形和音色就變了。
function drawViolinFourier(s) {
  const sim = simulation,
    span = sim.window,
    tint = n => ['#c8543f', '#c79a46', '#3f9270', '#3f7fb5', '#7443ad', '#b0608a'][(n - 1) % 6];
  // 提琴與弓
  const at = kitFrame([-12, 1.2, 0], { size: 1.05 }),
    half = [
      [0.9, 0.05],
      [1.7, 0.6],
      [1.95, 1.5],
      [1.6, 2.5],
      [1.1, 3],
      [1.05, 3.6],
      [1.4, 4.1],
      [1.55, 4.9],
      [1.25, 5.6],
      [0.5, 6]
    ],
    pull = 1.1 * Math.sin((TAU * t) / simulation.duration);
  kitGroup(
    at(0, 5, 0),
    () => {
      kitExtrude(at, [...half, ...half.map(q => [-q[0], q[1]]).reverse()], -0.35, 0.2, '#b5652e');
      kitBlock(at, [-0.2, 0.2], [3.4, 10], [0.2, 0.4], '#3b2a22');
      kitBlock(at, [-0.28, 0.28], [10, 11], [0, 0.35], '#8a4a22');
      for (const y of [10.2, 10.7]) segment(at(-0.65, y, 0.2), at(0.65, y, 0.2), '#3b2a22', 5);
      kitBlock(at, [-0.55, 0.55], [2.65, 2.8], [0.2, 0.62], '#e3c48f');
      kitBlock(at, [-0.25, 0.25], [0.5, 1.7], [0.2, 0.42], '#3b2a22');
      for (const q of [-1, 1])
        kitLine(
          [at(0.75 * q, 2.1, 0.22), at(0.95 * q, 2.4, 0.22), at(0.72 * q, 3, 0.22), at(0.9 * q, 3.3, 0.22)],
          '#4a2412',
          3
        );
      for (let i = 0; i < 4; i++) {
        const x = -0.18 + 0.12 * i;
        kitLine([at(x * 0.8, 1.7, 0.45), at(x * 1.4, 2.8, 0.66), at(x * 0.7, 10, 0.45)], '#f3ead2', 1.3);
      }
      segment(at(-2.6 + pull, 3.1, 0.75), at(2.9 + pull, 3.9, 0.75), '#f6f1e2', 4);
      segment(at(-2.6 + pull, 3.3, 0.75), at(2.9 + pull, 4.2, 0.75), '#6b3c1f', 5);
    },
    true
  );
  label([-12, 0.5, 0], sim.source, '#8a4a22', 12);
  kitBoard([-8.2, 10.6, 0], 16.6, 4, '合成的波形（兩個週期）', q => {
    const most = Math.max(0.02, ...Array.from({ length: 65 }, (_, i) => Math.abs(sim.sum((span * i) / 64)))) * 1.15,
      P = (tau, u) => q(0.02 + (0.96 * tau) / span, 0.54 + (0.36 * u) / most);
    kitLine([P(0, 0), P(span, 0)], '#33464f', 1.3);
    kitLine(
      Array.from({ length: 601 }, (_, i) => P((span * i) / 600, sim.sum(t + (span * i) / 600))),
      '#c8543f',
      2.8
    );
    label(
      q(0.5, 0.02),
      'f₀ ＝ ' +
        params.frequency +
        ' Hz，一週期 ' +
        (1000 / params.frequency).toFixed(2) +
        ' ms；均方根 ' +
        s.rms.toFixed(3),
      '#24424d',
      12
    );
  });
  const peak = Math.max(0.001, ...sim.partials.map(q => q.rawAmplitude * Math.max(1, params['h' + q.n])));
  kitBoard([-8.2, 6.1, 0], 16.6, 3.8, '頻譜：每個倍頻占多少（空框＝原本的量）', q => {
    for (const a of sim.partials) {
      const u = 0.04 + (0.92 * (a.n - 0.5)) / 12,
        bar = (v, color, line) =>
          polygon([q(u - 0.022, 0.2), q(u + 0.022, 0.2), q(u + 0.022, 0.2 + v), q(u - 0.022, 0.2 + v)], color, line);
      const h = (0.66 * a.rawAmplitude) / peak;
      if (params['on' + a.n]) bar(h * params['h' + a.n], tint(a.n), tint(a.n));
      bar(h, '#ffffff00', '#7a8b8e');
      label(q(u, 0.05), a.n + ' f₀', tint(a.n), 11, true);
    }
    kitLine([q(0.03, 0.2), q(0.97, 0.2)], '#33464f', 1.3);
  });
  if (sim.fit)
    label(
      [0.1, -0.5, 0],
      '分析窗 ' +
        sim.fit.start.toFixed(2) +
        '–' +
        (sim.fit.start + sim.fit.window).toFixed(2) +
        ' s，殘差 ' +
        s.residual.toFixed(1) +
        '%',
      '#24424d',
      11
    );
  if (!params.components) return;
  kitBoard([-8.2, 0, 0], 16.6, 5.4, '拆開來看：十二條分量', q => {
    const most = Math.max(1e-6, ...sim.partials.map(a => a.amplitude));
    for (let n = 1; n <= 12; n++) {
      const x = n > 6 ? 0.55 : 0.08,
        y = 0.9 - 0.158 * ((n - 1) % 6),
        P = i => q(x + (0.41 * i) / 160, y + (0.062 * sim.component(n, t + (span * i) / 160)) / most);
      kitLine([q(x, y), q(x + 0.41, y)], '#c3cecb', 1);
      kitLine(
        Array.from({ length: 161 }, (_, i) => P(i)),
        tint(n),
        1.8
      );
      label(q(x - 0.035, y - 0.02), n + ' f₀', tint(n), 10, 'fixed');
    }
  });
}
