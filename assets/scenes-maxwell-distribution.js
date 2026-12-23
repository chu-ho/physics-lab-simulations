'use strict';
// 速率分布：每顆粒子快慢不同（顏色），疊成的直方圖卻固定貼著理論曲線。
function drawMaxwellDistribution(s) {
  const L = params.L,
    u = L / 4,
    m = simulation.particleMass,
    tone = v => kitHeat((v / s.mostProbable - 0.4) / 1.7);
  if (params.velocitySpace) {
    const c = [0, L / 2, 0],
      k = simulation.velocitySpaceScale,
      l = L * 0.42;
    for (const [axis, name, color] of [
      [0, 'vx', '#b0503d'],
      [1, 'vy', '#4d62a8'],
      [2, 'vz', '#2f7d68']
    ]) {
      const end = c.slice();
      end[axis] += l;
      arrow(c, end, color, name + ' ' + (l / k).toFixed(0) + ' m/s');
    }
    for (const plane of ['xz', 'xy']) ring(c, s.theoryRms * k, plane, '#7443ad', 1.4);
    label([0, L / 2 - s.theoryRms * k, 0], '均方根速率的球面', '#7443ad', 10, true);
  } else drawGasRoom(L, false);
  drawGasDots(s.atoms, point, (i, a) => [tone(Math.hypot(a.vx, a.vy, a.vz)), i ? 1.6 : 4]);
  if (!params.velocitySpace && $('vectors').checked) {
    const a = s.atoms[0],
      q = point(a),
      k = (0.3 * u) / s.rmsSpeed;
    arrow(q, [q[0] + a.vx * k, q[1] + a.vy * k, q[2] + a.vz * k], quantityColors.velocity, 'v₀');
  }
  const d = simulation.histogramPlot.data(s, params),
    n = d.series[0].bins.length,
    top =
      1.3 *
      Math.max(
        ...d.series.map(q =>
          Math.max(...Array.from({ length: 81 }, (_, i) => q.theory(d.min + ((d.max - d.min) * (i + 1)) / 81)))
        )
      ),
    main = d.series.at(-1),
    speedMode = params.component === 3 || params.component === 5;
  kitBoard([L / 2 + 1.5 * u, 0.1 * u, -0.6 * u], 7 * u, 4.4 * u, '各速率的粒子有多少？（直方圖）', at => {
    const P = (x, y) => at(0.07 + (0.87 * (x - d.min)) / (d.max - d.min), 0.2 + 0.66 * Math.min(1, y / top));
    main.bins.forEach((v, i) => {
      const x = d.min + i * d.width,
        mid = x + d.width / 2,
        speed = params.component === 4 ? Math.sqrt((2 * mid * 1.602176634e-22) / m) : Math.abs(mid),
        color = tone(speed);
      if (v > 0) polygon([P(x, 0), P(x + d.width, 0), P(x + d.width, v), P(x, v)], color, '#ffffff');
    });
    for (const q of d.series)
      kitLine(
        Array.from({ length: 81 }, (_, i) => {
          const x = d.min + ((d.max - d.min) * (i + (i ? 0 : 0.2))) / 80;
          return P(x, q.theory(x));
        }),
        q === main ? '#24424d' : q.color,
        q === main ? 2.4 : 1.6
      );
    kitLine([P(d.min, 0), P(d.max, 0)], '#33464f', 1.4);
    if (speedMode)
      for (const [v, color] of [
        [s.mostProbable, '#c8543f'],
        [s.theoryMean, '#3f7fb5'],
        [s.theoryRms, '#7443ad']
      ])
        kitLine([P(v, 0), P(v, 0.95 * top)], color, 1.6, true);
    label(
      at(0.5, 0.1),
      d.xLabel + '（' + d.min.toFixed(0) + ' 到 ' + d.max.toFixed(0) + ' ' + d.unit + '）',
      '#33464f',
      10,
      true
    );
    label(
      at(0.5, 0),
      speedMode
        ? '虛線：最概然 ' +
            s.mostProbable.toFixed(0) +
            '、平均 ' +
            s.theoryMean.toFixed(0) +
            '、均方根 ' +
            s.theoryRms.toFixed(0) +
            ' m/s'
        : params.N + ' 顆粒子；黑線是理論分布',
      '#24424d',
      11
    );
  });
  label([0, L + 0.25 * u, 0], params.N + ' 顆，' + params.T + ' K（藍慢、紅快）', '#34525d', 11);
}
