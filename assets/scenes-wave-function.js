'use strict';
// y(x, t) 是一整片曲面：固定 t 切一刀得到波形，固定 x 切一刀得到振動。
function drawWaveFunction(s) {
  const sim = simulation,
    b = sim.base,
    Z = sim.timeToZ,
    here = Z(t),
    pt = (x, tau) => [x, b + sim.field(x, tau).u, Z(tau)],
    rise = 1.25 * params.A;
  // 曲面座標是 x、位移與「顯示用時間」，不是實際的 z。
  if (params.surface) {
    const nx = 48,
      nt = 24,
      grid = Array.from({ length: nt + 1 }, (_, j) =>
        Array.from({ length: nx + 1 }, (_, i) => pt(-6 + (12 * i) / nx, (sim.duration * j) / nt))
      );
    for (let j = 0; j < nt; j++)
      for (let i = 0; i < nx; i++) {
        const v = (grid[j][i][1] + grid[j + 1][i + 1][1] - 2 * b) / (2 * params.A);
        polygon(
          [grid[j][i], grid[j][i + 1], grid[j + 1][i + 1], grid[j + 1][i]],
          (v > 0 ? '#d79a5e' : '#5f9fc4') + (j / nt < t / sim.duration ? '58' : '26'),
          '#6c9d9b30'
        );
      }
  }
  segment([-6, b, 1], [6, b, 1], '#7f9593', 1.4);
  label([6.4, b, 1], 'x (m)', '#4f6b73', 11);
  segment([-6, b, 1], [-6, b, 9], '#7f9593', 1.4);
  label([-6.3, b + 0.2, 9.5], '時間軸', '#4f6b73', 11);
  for (let j = 0; j <= 4; j++) {
    const z = Z(sim.period * j);
    segment([-6.15, b, z], [-5.85, b, z], '#7f9593', 1.4);
    label([-6.6, b - 0.2, z], format(sim.period * j) + ' s', '#4f6b73', 10, true);
  }
  if (params.showYX) {
    polygon(
      [
        [-6, b - rise, here],
        [6, b - rise, here],
        [6, b + rise, here],
        [-6, b + rise, here]
      ],
      '#c79a4622',
      '#c79a46'
    );
    kitCurve(x => pt(x, t), -6, 6, '#b3842f', 3.4, false, 144);
  }
  if (params.showYT) {
    const x = params.track;
    polygon(
      [
        [x, b - rise, 1],
        [x, b - rise, 9],
        [x, b + rise, 9],
        [x, b + rise, 1]
      ],
      '#2f8f9c1c',
      '#2f8f9c'
    );
    kitCurve(q => pt(x, q), 0, sim.duration, '#7fb9c1', 1.8, true, 160);
    kitCurve(q => pt(x, q), 0, t, '#1f7f8d', 3.4, false, 160);
  }
  sphere(pt(params.track, t), 0.16, kitPalette.red);
  // 真正的繩子在最後面，z = 0。
  kitRope(
    Array.from({ length: 145 }, (_, i) => {
      const x = -6 + i / 12;
      return [x, b + sim.field(x, t).u, 0];
    }),
    '#4d7f8f',
    4
  );
  label([-5.4, b - 0.75, 0], '真正的繩子', '#35606e', 11, true);
  sphere(point(s), 0.13, kitPalette.red);
  const m = 1.2 * params.A;
  if (params.showYX)
    kitGraph([-7, 4.1, 0], 6.8, 3.2, {
      title: '拍照：固定 t = ' + t.toFixed(2) + ' s 的波形',
      x: [-6, 6],
      y: [-m, m],
      xLabel: 'x (m)',
      yLabel: 'y (m)',
      curves: [{ f: x => sim.field(x, t).u, color: '#b3842f', steps: 120 }],
      dots: [{ x: params.track, y: s.displacement }],
      caption: '相鄰波峰相距波長 ' + format(params.lambda) + ' m'
    });
  if (params.showYT)
    kitGraph([0.2, 4.1, 0], 6.8, 3.2, {
      title: '盯著看：固定 x = ' + format(params.track) + ' m 的振動',
      x: [0, sim.duration],
      y: [-m, m],
      xLabel: 't (s)',
      yLabel: 'y (m)',
      curves: [{ f: q => sim.field(params.track, q).u, to: t, color: '#1f7f8d', steps: 140 }],
      dots: [{ x: t, y: s.displacement }],
      caption: '相鄰波峰相隔週期 ' + format(sim.period) + ' s'
    });
}
