'use strict';
// 補給箱離開飛機後水平速度不變，所以空中的箱子永遠排在飛機正下方的同一條鉛直線上。
function drawAirplaneDrop(s) {
  const p = params,
    u = simulation.u,
    end = simulation.reach,
    x = s.planeX,
    T = simulation.flightTime,
    at = kitFrame([x, p.h + 0.55 * u, 0], { size: u });
  kitSlab([-2.5 * u, end + 1.5 * u], [-1.6 * u, 1.6 * u], 0, '#a3c08c', '#7b8f62');
  kitRuler([0, 0.01, 0.8 * u], 'x', 0, end, nice(end / 8), { width: 0.6 * u });
  kitFlush();
  kitRuler([-1.6 * u, 0, 0], 'y', 0, p.h, nice(p.h / 6), { width: 0.5 * u });
  // 飛機：機身、機翼、尾翼與螺旋槳
  kitGroup(at(0, 0, 0), () => {
    kitCylinder(at(-1.5, 0.12, 0), at(0.9, 0, 0), 0.12 * u, '#e9eef0', { r2: 0.3 * u, sides: 14 });
    kitCylinder(at(0.9, 0, 0), at(1.35, 0, 0), 0.3 * u, kitPalette.red, { r2: 0.1 * u, sides: 14 });
    kitBlock(at, [-0.25, 0.5], [0.2, 0.28], [-1.9, 1.9], kitPalette.red);
    kitBlock(at, [-1.5, -1.15], [0.12, 0.18], [-0.65, 0.65], kitPalette.red);
    kitExtrude(
      at,
      [
        [-1.55, 0.15],
        [-1.1, 0.15],
        [-1.4, 0.75],
        [-1.6, 0.75]
      ],
      -0.04,
      0.04,
      kitPalette.red
    );
    const q = t * 25;
    segment(
      at(1.38, 0.5 * Math.cos(q), 0.5 * Math.sin(q)),
      at(1.38, -0.5 * Math.cos(q), -0.5 * Math.sin(q)),
      '#39464d',
      3
    );
  });
  segment([x, p.h, 0], [x, 0, 0], '#7443ad', 1.8, true);
  label([x, p.h + 1.5 * u, 0], '飛機 ' + p.v + ' m/s', '#a8291f', 11);
  const half = 0.2 * u,
    crate = b => {
      const c = kitFrame([b.x, b.y, 0]);
      kitGroup([b.x, b.y + half, 0], () => {
        kitBlock(c, [-half, half], [0, 2 * half], [-half, half], b.index ? kitPalette.wood : '#e8703a');
        for (const y of [0.6, 1.4])
          segment([b.x - half, b.y + y * half, half * 1.01], [b.x + half, b.y + y * half, half * 1.01], '#7d5a2f', 1.2);
      });
    };
  for (const b of s.balls) {
    if (!b.released) continue;
    if ($('trail').checked && b.index)
      kitCurve(
        q => [p.v * (b.release + q), p.h - 0.5 * p.g * q * q, 0],
        0,
        Math.min(T, b.age),
        '#a7855a88',
        1,
        false,
        24
      );
    if (b.landed) segment([b.x, 0.01, -0.6 * u], [b.x, 0.01, 0.6 * u], '#a8291f', 2);
    crate(b);
  }
  const flying = s.balls.filter(b => b.released && !b.landed).length;
  if (flying) label([x, Math.max(0.35 * p.h, 1.2 * u), 0], '空中 ' + flying + ' 箱都在這條鉛直線上', '#7443ad', 11);
  const X = p.v * simulation.duration;
  kitGraph([end + 2.5 * u, 0.4 * u, -0.6 * u], 11 * u, 7 * u, {
    title: '水平位置—時間圖：飛機與第 1 箱',
    x: [0, simulation.duration],
    y: [0, X * 1.05],
    xLabel: 't (s)',
    yLabel: 'x (m)',
    curves: [
      { f: q => p.v * q, to: t, color: '#7443ad', width: 5, steps: 1 },
      { f: q => p.v * Math.min(q, T), to: t, color: '#e8703a', width: 2.4 }
    ],
    marks: [{ x: T, color: '#a8291f', text: '落地 ' + T.toFixed(2) + ' s' }],
    dots: [
      { x: t, y: x, color: '#7443ad' },
      { x: t, y: s.x, color: '#e8703a' }
    ],
    caption: '落地前兩線重合；落點在投放點前方 ' + (p.v * T).toFixed(1) + ' m'
  });
}
