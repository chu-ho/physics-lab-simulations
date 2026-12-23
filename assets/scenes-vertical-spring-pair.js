'use strict';
// 下木塊放在秤上：秤的讀數就是地面支撐力，降到零的那一刻離地。
function drawVerticalSpringPair(s) {
  const p = params,
    u = s.unit,
    at = kitFrame([0, 0, 0]),
    W = (p.m + p.M) * p.g,
    block = (y, m, color, name) => {
      kitGroup([0, y, 0], () => kitBlock(at, [-0.55, 0.55], [y - 0.4, y + 0.4], [-0.45, 0.45], color));
      label([0.6 + 0.5 * u, y - 0.1, 0.45], name + ' ' + m + ' kg', '#4b5a61', 11);
    };
  kitBlock(at, [-1.9 * u, 1.9 * u], [-0.62 * u, -0.34], [-0.9, 0.9], kitPalette.wood);
  kitFlush();
  // 秤：檯面在 y = 0
  kitBlock(at, [-1, 1], [-0.34, -0.06], [-0.7, 0.7], kitPalette.dark);
  kitBlock(at, [-0.9, 0.9], [-0.06, 0], [-0.62, 0.62], kitPalette.steel);
  kitFlush();
  label([0, -0.42, 0.75], '秤 ' + s.normal.toFixed(1) + ' N', s.normal > 1e-6 ? '#24424d' : '#a8291f', 13);
  block(s.y2, p.M, '#c8743f', '下');
  kitSpring([0, s.y2 + 0.4, 0], [0, s.y - 0.4, 0], { r: 0.24, turns: 12, width: 2.8 });
  block(s.y, p.m, '#3f7fb5', '上');
  if (t === 0 && simulation.pressForce > 0)
    arrow(
      [0, s.y + 0.4 + 1.2 * u, 0],
      [0, s.y + 0.45, 0],
      '#a8291f',
      '壓力 ' + simulation.pressForce.toFixed(1) + ' N'
    );
  if (s.phase)
    kitDimension(
      [-0.8, 0, 0.5],
      [-0.8, s.y2 - 0.4, 0.5],
      [0.12, 0, 0],
      '離地 ' + s.lowerHeight.toFixed(2) + ' m',
      '#a8291f'
    );
  if ($('forces').checked) {
    arrow([0, s.y2, 0.6], [0, s.y2 + s.fy2 * forceScale, 0.6], quantityColors.force, '下塊合力');
    if (s.normal > 1e-8)
      arrow([-0.4, s.y2 - 0.4, 0.6], [-0.4, s.y2 - 0.4 + s.normal * forceScale, 0.6], '#267b69', 'N');
  }
  const first = simulation.events.find(q => q.label.startsWith('N=0')),
    span = Math.min(12, Math.max(4, first ? first.t * 6 : 4)),
    page = Math.floor(t / span) * span,
    most = Math.max(...plotSamples.map(q => q.normal), W);
  kitGraph([2.6 * u, 0.2 * u, -0.3], 8.6 * u, 5.6 * u, {
    title: '秤的讀數—時間圖：碰到零就離地',
    x: [page, page + span],
    y: [0, most * 1.12],
    xLabel: 't (s)',
    yLabel: '秤 (N)',
    curves: [{ points: kitHistory('normal', page), color: '#267b69', width: 2.8 }],
    marks: [{ y: W, color: '#a44e62', text: '總重量 ' + W.toFixed(1) + ' N', at: 0.8 }],
    dots: [{ x: t, y: s.normal }],
    caption:
      '額外壓力是總重量的 ' +
      p.load.toFixed(1) +
      ' 倍：' +
      (p.load > 1 + 1e-9
        ? '超過 1 倍，會離地'
        : p.load > 1 - 1e-9
          ? '剛好 1 倍，讀數碰到零但不離地'
          : '不到 1 倍，不會離地')
  });
}
