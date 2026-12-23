'use strict';
// 兩個反向行波逐點相加：節點處兩者永遠一正一負抵銷，所以不動。
function drawStandingWaves(s) {
  const sim = simulation,
    k = sim.stretch,
    b = sim.base,
    colors = { right: '#7443ad', left: '#2f8f9c', u: '#c8543f' },
    rows = params.components
      ? [
          [b + 4.3, 'right', '右行波 →'],
          [b + 2.2, 'left', '← 左行波'],
          [b, 'u', '合成波']
        ]
      : [[b, 'u', '合成波']],
    high = params.components ? b + 5.1 : b + 1;
  for (const x of [-7.1, 7.1]) {
    kitCylinder([x, 0, 0], [x, high, 0], 0.08, kitPalette.steel, { sides: 10 });
    kitBlock(kitFrame([x, 0, 0]), [-0.4, 0.4], [0, 0.15], [-0.5, 0.5], kitPalette.dark);
  }
  if (params.markers && params.mode === 3) {
    for (const x of sim.nodes) {
      segment([x, 0.25, 0], [x, high, 0], '#2f7f63', 1.4, true);
      label([x, 0.02, 0], '節', '#2f7f63', 12, true);
    }
    for (const x of sim.minima) {
      segment([x, 0.25, 0], [x, high, 0], '#7f9a94', 1.2, true);
      label([x, 0.02, 0], '極小', '#5f7f78', 11, true);
    }
    for (const x of sim.antinodes) label([x, 0.02, 0], '腹', '#b06a2f', 12, true);
    const list = sim.nodes.length ? sim.nodes : sim.minima;
    if (list.length > 1)
      kitDimension([list[0], 0.42, 0], [list[1], 0.42, 0], [0, 0.1, 0], (list[1] - list[0]).toFixed(2) + ' m＝½λ');
  }
  for (const [y, key, title] of rows) {
    segment([-7.1, y, 0], [7.1, y, 0], '#9fb0b0', 1, true);
    if (key === 'u' && params.mode === 3) {
      const rim = q => x => [x, y + q * k * sim.field(x, 0).envelope, 0];
      const up = rim(1),
        low = rim(-1);
      for (let i = 0; i < 70; i++) {
        const x = -7.1 + (14.2 * i) / 70,
          r = x + 14.2 / 70;
        polygon([low(x), low(r), up(r), up(x)], '#c8543f1c');
      }
      kitCurve(up, -7.1, 7.1, '#d79a8c', 1.4, true, 140);
      kitCurve(low, -7.1, 7.1, '#d79a8c', 1.4, true, 140);
    }
    kitRope(
      Array.from({ length: 201 }, (_, i) => {
        const x = -7.1 + (14.2 * i) / 200;
        return [x, y + k * sim.field(x, t)[key], 0];
      }),
      colors[key],
      key === 'u' ? 4.5 : 3
    );
    label([-8.1, y, 0], title, colors[key], 12);
    const v = k * s[key === 'u' ? 'displacement' : key];
    segment([s.x, y, 0.05], [s.x, y + v, 0.05], colors[key], 5);
    sphere([s.x, y + v, 0], 0.11, colors[key]);
  }
  const m = v => (v < -0.005 ? '−' : '+') + Math.abs(v).toFixed(2);
  label(
    [0, high + 0.75, 0],
    '標記點 x = ' +
      format(params.track) +
      ' m：右行 ' +
      m(s.right) +
      ' ＋ 左行 ' +
      m(s.left) +
      ' ＝ ' +
      m(s.displacement) +
      ' m',
    '#24424d',
    13
  );
  label([0, high + 0.35, 0], '上下位移放大 ' + k.toFixed(1) + ' 倍', '#7a8b8e', 10, true);
}
