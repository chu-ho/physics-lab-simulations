'use strict';
// 一串越轉越快、越來越小的圓，首尾相接，筆尖的高度就描出方波。
function drawFourierSquare(s) {
  const sim = simulation,
    theta = TAU * params.frequency * t,
    ink = ['#c8543f', '#c79a46', '#3f9270', '#3f7fb5', '#7443ad', '#b0608a'],
    k = 1.75,
    y = 12.3,
    x0 = -2.6,
    x1 = 8,
    X = tau => x0 + ((x1 - x0) * tau) / sim.window,
    loop = (c, r, color, w) => kitArc(c, r, 0, TAU, color, w, false, 48);
  const tips = [[-6, y, 0]];
  for (const q of sim.partials) {
    const c = tips.at(-1),
      a = q.n * theta;
    tips.push([c[0] + k * q.amplitude * Math.cos(a), c[1] + k * q.amplitude * Math.sin(a), 0]);
  }
  kitBoard([-9, 9.2, -0.1], 17.4, 6, '所有圓接起來，筆尖的高度＝總和', () => {});
  kitGroup(
    [0, y, 0],
    () => {
      kitLine(
        [
          [x0, y, 0],
          [x1, y, 0]
        ],
        '#8b9a98',
        1.2
      );
      if (params.target) {
        // 理想方波：每半個週期跳一次
        const half = 0.5 / params.frequency,
          pts = [];
        let a = 0;
        while (a < sim.window) {
          const b = Math.min(sim.window, (Math.floor((t + a) / half + 1e-6) + 1) * half - t),
            v = y + k * sim.ideal(t + (a + b) / 2);
          pts.push([X(a), v, 0], [X(b), v, 0]);
          a = Math.max(b, a + 1e-9);
        }
        kitLine(pts, '#7a8b8e', 2, true);
      }
      kitCurve(tau => [X(tau), y + k * sim.sum(t + tau), 0], 0, sim.window, '#24424d', 3, false, 420);
      sim.partials.forEach((q, i) => {
        loop(tips[i], k * q.amplitude, ink[i], 1.6);
        segment(tips[i], tips[i + 1], ink[i], 3);
      });
      const tip = tips.at(-1);
      segment(tip, [x0, tip[1], 0], '#c8543f', 1.6, true);
      kitDot(tip, 0.13, kitPalette.red);
      kitDot([x0, tip[1], 0], 0.13, kitPalette.red);
    },
    true
  );
  label(
    [0, 8.45, 0],
    '取 ' +
      params.terms +
      ' 項：最高點 ' +
      sim.crest.toFixed(2) +
      (params.target ? '，理想方波（灰虛線）' + params.A.toFixed(2) : ''),
    '#24424d',
    12
  );
  for (let i = 0; i < 6; i++) {
    const low = 7.2 - 1.3 * i,
      q = sim.partials[i],
      c = [-6, low, 0],
      n = 2 * i + 1;
    kitLine(
      [
        [x0, low, 0],
        [x1, low, 0]
      ],
      '#a9b8b5',
      1
    );
    label([-8.1, low - 0.1, 0], n === 1 ? 'sin θ' : 'sin ' + n + 'θ ÷ ' + n, q ? ink[i] : '#93a19f', 12);
    if (!q) {
      label([2.7, low + 0.1, 0], '還沒加入', '#93a19f', 11);
      continue;
    }
    const r = 0.5 * q.amplitude,
      tip = [c[0] + r * Math.cos(n * theta), low + r * Math.sin(n * theta), 0];
    loop(c, r, ink[i], 1.6);
    segment(c, tip, ink[i], 2.4);
    segment(tip, [x0, tip[1], 0], ink[i], 1, true);
    kitCurve(
      tau => [X(tau), low + r * Math.sin(TAU * n * params.frequency * (t + tau)), 0],
      0,
      sim.window,
      ink[i],
      2.2,
      false,
      300
    );
  }
}
