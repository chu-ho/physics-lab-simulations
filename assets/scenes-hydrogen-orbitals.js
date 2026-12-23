'use strict';
// 電子雲：每一點是一次位置測量。z 軸畫成鉛直；節面畫成淡色的面，點不會落在上面。
function drawHydrogenOrbitals(s) {
  const p = params,
    k = 0.25,
    mid = 3,
    spot = q => [q[0] * k, mid + q[2] * k, q[1] * k],
    radii = [];
  segment([0, mid - 3.7, 0], [0, mid + 3.7, 0], '#7d8f98', 1.4);
  label([0.2, mid + 3.75, 0], 'z', '#4f6067', 12);
  if (p.orbital === 2)
    polygon(
      Array.from({ length: 48 }, (_, i) => [2.9 * Math.cos((i * TAU) / 48), mid, 2.9 * Math.sin((i * TAU) / 48)]),
      '#8a4fa01c',
      '#8a4fa0'
    );
  if (p.orbital === 1)
    for (const f of [
      a => [Math.cos(a), Math.sin(a), 0],
      a => [Math.cos(a), 0, Math.sin(a)],
      a => [0, Math.cos(a), Math.sin(a)]
    ])
      kitLine(
        Array.from({ length: 41 }, (_, i) => f((i * TAU) / 40).map((v, j) => v * 2 * k + (j === 1 ? mid : 0))),
        '#8a4fa0',
        1.8
      );
  for (let i = 0; i < s.count; i++) {
    const { point: q, negative } = simulation.samples[i];
    radii.push(Math.hypot(...q));
    sphere(spot(q), 0.04, negative ? '#d0762f' : '#3b6fa8');
  }
  sphere([0, mid, 0], 0.075, '#c8543f');
  label([0, mid - 4.1, 0], '藍：ψ 為正　橘：ψ 為負　紅：原子核', '#24424d', 12);
  label([0, mid + 4.2, 0], simulation.orbital.replace('_', ' ') + '　已測量 ' + s.count + ' 次', '#24424d', 14);
  const f = simulation.positionPlot.series[0].value,
    bin = p.orbital ? 0.8 : 0.4,
    end = p.orbital ? 16 : 8,
    bars = new Array(Math.round(end / bin)).fill(0);
  for (const r of radii) if (r < end) bars[Math.floor(r / bin)]++;
  const scaleBar = c => (s.count ? c / s.count / bin : 0),
    most = Math.max(...Array.from({ length: 81 }, (_, i) => f((end * i) / 80))),
    steps = bars.flatMap((c, i) => [
      [i * bin, scaleBar(c)],
      [(i + 1) * bin, scaleBar(c)]
    ]);
  kitGraph([4, 1, -0.5], 6, 4.4, {
    title: '離原子核多遠最容易找到電子',
    x: [0, end],
    y: [0, most * 1.45],
    xLabel: '半徑 a₀',
    yLabel: '機率密度',
    curves: [
      { points: steps, color: '#9fb7c8', fill: '#3b6fa838', width: 1.4 },
      { f, color: '#c6463a', width: 2.8, steps: 120 }
    ],
    marks: [
      { x: s.meanRadius, color: '#1f7a5c', text: '平均 ' + s.meanRadius + ' a₀' },
      ...(p.orbital === 1 ? [{ x: 2, color: '#8a4fa0', text: '節面' }] : [])
    ],
    caption: '長條為測量統計，曲線為理論'
  });
}
