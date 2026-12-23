'use strict';
// 兩木塊落在相同彈簧上；虛線標出彈簧力等於重力的高度，圖上速率在那裡最大。
function drawFallingSpring(s) {
  const p = params,
    L = simulation.springLength,
    at = kitFrame([0, 0, 0]),
    colors = ['#3f7fb5', '#c8743f'],
    sets = [
      [-2.5, s.y, s.compression, p.m1, s.springForce],
      [2.5, s.y2, s.compression2, p.m2, s.springForce2]
    ];
  kitBlock(at, [-4, 4], [-0.28, 0], [-0.9, 0.9], kitPalette.wood);
  kitFlush();
  kitRuler([-0.25, 0, -0.4], 'y', 0, simulation.initialHeight + 0.6, nice(simulation.initialHeight / 9), {
    width: 0.5,
    every: 2
  });
  sets.forEach(([x, y, d, m, F], i) => {
    const roof = simulation.initialHeight + 1.1;
    kitCylinder([x, 0, 0], [x, 0.14, 0], 0.6, kitPalette.dark, { sides: 22 });
    kitSpring([x, 0.14, 0], [x, L - d - 0.06, 0], { r: 0.27, turns: 9, width: 3 });
    kitGroup([x, L - d, 0], () =>
      kitCylinder([x, L - d - 0.08, 0], [x, L - d, 0], 0.4, kitPalette.steel, { sides: 20 })
    );
    kitGroup([x, y, 0], () => kitBlock(at, [x - 0.4, x + 0.4], [y - 0.35, y + 0.35], [-0.38, 0.38], colors[i]));
    label([x, y - 0.12, 0.4], m + ' kg', '#ffffff', 12);
    if (t === 0) segment([x, roof, 0], [x, y + 0.35, 0], '#7a5a1a', 2.4);
    // 彈簧力與重力相等的高度（木塊底面）
    const eq = L - (m * p.g) / p.k;
    segment([x - 0.95, eq, 0.4], [x + 0.95, eq, 0.4], '#7443ad', 1.8, true);
    label([x + (i ? 1.25 : -1.25), eq - 0.1, 0.4], 'kδ = mg', '#7443ad', 11, true);
    const k = 1.5 / Math.max(p.m1, p.m2, 1e-6) / p.g;
    if ($('forces').checked) {
      arrow([x + 0.55, y, 0.4], [x + 0.55, y - m * p.g * k, 0.4], '#a44e62', 'mg');
      if (F > 1e-6) arrow([x - 0.55, y, 0.4], [x - 0.55, y + Math.min(3.2, F * k), 0.4], '#267b69', 'kδ');
    }
  });
  segment([-3.6, L, 0.4], [3.6, L, 0.4], '#6c7f88', 1.2, true);
  label([0.8, L, 0.4], '自然長', '#4b5a61', 10, true);
  const v0 = Math.sqrt(2 * p.g * p.h),
    speed = m => d => Math.sqrt(Math.max(0, v0 * v0 + 2 * p.g * d - (p.k / m) * d * d)),
    [A, B] = simulation.cycles,
    far = Math.max(A.max, B.max);
  kitGraph([4.7, 0.3, -0.3], 7.8, 5.2, {
    title: '碰到彈簧以後的速率—壓縮量',
    x: [0, far * 1.05],
    y: [0, 1.12 * Math.max(...[A, B].map(q => speed(q.m)(q.d)))],
    xLabel: '壓縮量 δ (m)',
    yLabel: '速率 (m/s)',
    curves: [A, B].map((q, i) => ({ f: speed(q.m), to: q.max, color: colors[i], width: 3, steps: 90 })),
    marks: (A.d === B.d ? [A] : [A, B]).map((q, i) => ({
      x: q.d,
      color: '#7443ad',
      text: (A.d === B.d ? '' : ['左 ', '右 '][i]) + 'δ = mg/k'
    })),
    dots: [
      ...(s.compression > 0 ? [{ x: s.compression, y: Math.abs(s.vy), color: colors[0] }] : []),
      ...(s.compression2 > 0 ? [{ x: s.compression2, y: Math.abs(s.vy2), color: colors[1] }] : [])
    ],
    caption: '碰到彈簧後還會加速，到 kδ = mg 才最快；最深 ' + A.max.toFixed(2) + ' m 與 ' + B.max.toFixed(2) + ' m'
  });
}
