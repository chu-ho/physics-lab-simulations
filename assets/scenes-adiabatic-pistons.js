'use strict';
// 絕熱壓縮：同樣的追加力，突然加上去的活塞衝過頭，外力多作了功。
function drawAdiabaticPistons(s) {
  const sim = simulation,
    { wide: r, gapX, u } = sim,
    base = sim.base,
    gasRight = params.mode === 1,
    F0 = sim.initialPressure * params.A;
  kitSlab([-gapX - 2.2 * r, gapX + 2.2 * r], [-1.8 * r, 1.8 * r], 0, '#c9d2cf', '#8b9a98');
  kitFlush();
  const heatOf = T => kitHeat((T - 0.9 * params.T0) / (0.5 * params.T0));
  for (const [i, x, h] of [
    [0, -gapX, s.height],
    [1, gapX, s.rightHeight]
  ]) {
    const gas = !i || gasRight,
      T = i ? s.rightGasTemperature : s.temperature,
      push = i ? s.rightPush : s.leftPush,
      y = base + h,
      thick = 0.05 * u;
    kitCylinder([x, 0, 0], [x, base, 0], r * 1.25, kitPalette.dark, { sides: 26 });
    kitVessel([x, base, 0], r, sim.ceiling - base, { level: gas ? h : 0, liquid: gas ? heatOf(T) : '#6fb2d2' }, () => {
      if (!gas) kitSpring([x, base, 0], [x, y, 0], { r: 0.6 * r, turns: 10, width: 2.6 });
      else if (params.particles)
        for (let j = 0; j < 30; j++) {
          const a = j * 2.399,
            q = 0.85 * r * Math.sqrt((j + 0.5) / 30);
          sphere(
            [
              x + q * Math.cos(a),
              base + 0.03 * u + (h - 0.06 * u) * (0.5 + 0.47 * Math.sin(j * 7.13 + t * 10)),
              q * Math.sin(a)
            ],
            0.055 * r,
            heatOf(T)
          );
        }
      kitCylinder([x, y, 0], [x, y + thick, 0], 0.97 * r, kitPalette.steel, { sides: 26 });
      kitCylinder([x, y + thick, 0], [x, y + 3 * thick, 0], 0.6 * r, '#7d8c92', { sides: 20 });
      if (push > 0)
        kitCylinder([x, y + 3 * thick, 0], [x, y + 3 * thick + (0.35 * u * push) / F0, 0], 0.6 * r, kitPalette.brass, {
          sides: 20
        });
    });
    const ramp = i ? params.rightRamp : params.leftRamp;
    label([x, sim.ceiling + 0.06 * u, 0], (gas ? '氣體 ' : '彈簧 ') + ramp + ' s 加完', '#34525d', 11);
    if (gas) label([x, base + 0.35 * h, r], T.toFixed(1) + ' K', '#8c3626', 12);
    if ($('forces').checked && push > 0)
      arrow([x, y + 0.75 * u, 0], [x, y + 0.75 * u - (0.35 * u * push) / F0, 0], '#c79a46', '追加力');
  }
  kitRuler([-gapX - 1.9 * r, base, 0], 'y', 0, 1.8 * params.h0, nice(params.h0 / 4), { width: 0.09 * u });
  const left = gapX + 2.6 * r,
    w = 2.5 * u,
    all = plotSamples.flatMap(q => [q.height, q.rightHeight]),
    lo = Math.min(...all),
    hi = Math.max(...all),
    most = Math.max(1e-9, ...plotSamples.flatMap(q => [q.leftWork, q.rightWork])),
    J = v => v.toFixed(1) + ' J';
  kitGraph([left, base + 1.02 * u, -0.3 * u], w, 1.25 * u, {
    title: '活塞高度—時間圖',
    x: [0, simulation.duration],
    y: [Math.max(0, lo - 0.3 * (hi - lo) - 0.01), hi + 0.02],
    xLabel: 't (s)',
    yLabel: 'h (m)',
    curves: [
      { points: kitHistory('height'), color: '#3f7fb5' },
      { points: kitHistory('rightHeight'), color: '#c8543f' }
    ],
    dots: [
      { x: t, y: s.height, color: '#3f7fb5' },
      { x: t, y: s.rightHeight, color: '#c8543f' }
    ],
    caption: '藍：左，紅：右'
  });
  kitBars([left, base - 0.12 * u, -0.3 * u], w, 0.9 * u, {
    title: '追加外力作的功',
    max: most,
    rows: [
      { name: '左', value: s.leftWork, color: '#3f7fb5', text: J(s.leftWork) },
      { name: '右', value: s.rightWork, color: '#c8543f', text: J(s.rightWork) }
    ],
    caption: gasRight
      ? '溫度：左 ' + s.temperature.toFixed(1) + ' K，右 ' + s.rightGasTemperature.toFixed(1) + ' K'
      : '右邊是彈簧；選「右側氣體」才能比溫度'
  });
}
