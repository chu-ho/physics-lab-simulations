'use strict';
// 兩層阿特伍德機：繩長固定，所以小滑輪的加速度就是它兩側重物加速度的平均。
function drawMovingAtwood(s) {
  const rope = '#c69337',
    tones = { left: '#218f83', right: '#8a67b0' },
    Y = s.supportY,
    z = 0.12,
    names = ['A', 'B', 'C', 'D'],
    xs = [-2.6, -1.4, 1.4, 2.6];
  kitSlab([-4, 4], [-1.4, 1.4], 0, '#c3c9c4', '#8b979a');
  const high = Math.max(12, simulation.sample(simulation.duration).supportY);
  kitRuler([-4, 0, -0.4], 'y', 0, Math.ceil(high), 1, { width: 0.6, every: 2 });
  kitBlock(kitFrame([0, Y, 0]), [-1.6, 1.6], [2.5, 2.8], [-0.6, 0.6], kitPalette.dark);
  kitCylinder([0, Y, -0.35], [0, Y + 2.5, -0.35], 0.1, kitPalette.steel, { sides: 10 });
  kitPulley([0, Y, 0], 1.88, (s.leftY - 8.5 - (Y - 12)) / 2, { width: 0.24 });
  kitArc([0, Y, z + 0.1], 2, 0, Math.PI, rope, 3);
  for (const [x, y] of [
    [-2, s.leftY],
    [2, s.rightY]
  ])
    segment([x, Y, z], [x, y, z], rope, 3);
  for (const [x, y, own, color] of [
    [-2, s.leftY, s.yA, tones.left],
    [2, s.rightY, s.yC, tones.right]
  ]) {
    kitPulley([x, y, 0], 0.55, (own - 4.5 - (y - 8.5)) / 0.6, { width: 0.2, color });
    kitArc([x, y, z + 0.1], 0.6, 0, Math.PI, rope, 3);
  }
  names.forEach((n, i) => {
    const y = s['y' + n],
      py = i < 2 ? s.leftY : s.rightY,
      color = i < 2 ? tones.left : tones.right,
      m = params['m' + n];
    segment([xs[i], py, z], [xs[i], y + 0.3, z], rope, 3);
    kitWeight([xs[i], y + 0.42, z], m, { size: 0.62, color, max: 8 });
    label([xs[i], y - 0.95, z + 0.4], n + ' ' + m + ' kg', color, 11);
    if ($('vectors').checked && i && Math.abs(s['v' + n]) > 0.02)
      arrow([xs[i] + 0.42, y, 0.5], [xs[i] + 0.42, y + s['v' + n] * velocityScale, 0.5], quantityColors.velocity, '');
  });
  const most = Math.max(0.5, ...['A', 'B', 'C', 'D', 'Left', 'Right'].map(n => Math.abs(s['a' + n]))),
    row = (name, value, color) => ({
      name,
      value: value || -1e-6,
      color,
      text: (Math.abs(value) < 5e-3 ? 0 : value).toFixed(2) + ' m/s²'
    });
  kitBars([4.9, 6.6, -0.4], 13, 8, {
    title: '加速度（向上為正）：輪＝兩側平均',
    max: most * 1.05,
    rows: [
      row('A', s.aA, '#5fb3a9'),
      row('左輪', s.aLeft, tones.left),
      row('B', s.aB, '#5fb3a9'),
      row('C', s.aC, '#b79bd4'),
      row('右輪', s.aRight, tones.right),
      row('D', s.aD, '#b79bd4')
    ],
    caption: '兩個小輪的平均 = 支點 ' + s.supportA.toFixed(2) + ' m/s²'
  });
  const total = names.reduce((q, n) => q + params['m' + n], 0) * 9.81;
  kitBars([4.9, 0.4, -0.4], 13, 5.2, {
    title: '支架拉力和總重量',
    max: Math.max(total, s.supportForce) * 1.05,
    rows: [
      { name: '一段下繩 T', value: s.tension, color: rope, text: s.tension.toFixed(1) + ' N' },
      { name: '支架 4T', value: s.supportForce, color: '#46565e', text: s.supportForce.toFixed(1) + ' N' },
      { name: '總重量', value: total, color: '#a44e62', text: total.toFixed(1) + ' N' }
    ],
    caption:
      s.tension === 0
        ? '支點自由落下：繩子完全沒有張力'
        : Math.abs(s.supportForce - total) < 0.05
          ? '四物都不加速，支架剛好承受總重量'
          : '支架拉力不等於總重量，因為重物在加速'
  });
}
