'use strict';
// PN 接面：上方能帶圖和下方晶體的橫軸對齊；偏壓改變障壁高度與耗盡區寬度。
function drawPnJunction(s) {
  const p = params,
    k = 1.8,
    left = k * s.left,
    right = k * s.right,
    at = kitFrame([0, 0, 0]),
    top = 1.5,
    low = 0.6;
  kitGroup([0, 1, 0], () => {
    kitBlock(at, [-2.8, 0], [low, top], [-0.9, 0.9], '#e2a79a');
    kitBlock(at, [0, 2.8], [low, top], [-0.9, 0.9], '#9dbadb');
    kitBlock(at, [-2.95, -2.8], [low, top], [-0.9, 0.9], kitPalette.steel);
    kitBlock(at, [2.8, 2.95], [low, top], [-0.9, 0.9], kitPalette.steel);
    kitFace(
      [
        [-left, top + 0.005, 0.9],
        [right, top + 0.005, 0.9],
        [right, top + 0.005, -0.9],
        [-left, top + 0.005, -0.9]
      ],
      '#efe2bd'
    );
    kitFace(
      [
        [-left, low, 0.905],
        [right, low, 0.905],
        [right, top, 0.905],
        [-left, top, 0.905]
      ],
      '#efe2bd'
    );
  });
  // 耗盡區內留下固定離子；兩側是可移動的電洞（＋）與電子（−）。
  const rows = 4,
    grid = (from, to, density, draw) => {
      const cols = Math.max(1, Math.round((to - from) * density));
      for (let i = 0; i < cols; i++)
        for (let j = 0; j < rows; j++) draw(from + ((to - from) * (i + 0.5)) / cols, -0.68 + 0.45 * j, i * rows + j);
    },
    ion = sign => (x, z) => {
      sphere([x, top + 0.06, z], 0.07, '#b9b096');
      label([x, top + 0.02, z], sign, sign === '＋' ? '#8a4638' : '#34577d', 10, 'fixed');
    },
    drift = Math.min(1, Math.max(0, (s.bias - 0.2) / 0.25)),
    slide = (x, i, dir, from, to) => {
      // 順向導通時載子流向接面，其餘時候只在原地小幅晃動。
      const w = to - from,
        q = x - from + dir * (drift * t * 0.9) + 0.03 * Math.sin(3 * t + i * 2.1);
      return from + (((q % w) + w) % w);
    };
  if (left > 0.12) grid(-left, 0, 2 + 0.15 * p.acceptor, ion('−'));
  if (right > 0.12) grid(0, right, 2 + 0.15 * p.donor, ion('＋'));
  grid(-2.7, -left - 0.05, 1.6 + 0.16 * p.acceptor, (x, z, i) =>
    kitCharge([slide(x, i, 1, -2.7, -left - 0.05), top + 0.07, z], 1, 0.075)
  );
  grid(right + 0.05, 2.7, 1.6 + 0.16 * p.donor, (x, z, i) =>
    kitCharge([slide(x, i, -1, right + 0.05, 2.7), top + 0.07, z], -1, 0.075)
  );
  label([-2.1, 0.1, 0.9], 'P 型：電洞多', '#8a4638', 12);
  label([2.1, 0.1, 0.9], 'N 型：電子多', '#34577d', 12);
  // 外接電池
  const y = -0.7;
  kitRope(
    [
      [-2.95, 1, 0],
      [-3.4, 1, 0],
      [-3.4, y, 0],
      [-0.6, y, 0]
    ],
    '#8a4638',
    2.6
  );
  kitRope(
    [
      [2.95, 1, 0],
      [3.4, 1, 0],
      [3.4, y, 0],
      [0.6, y, 0]
    ],
    '#34577d',
    2.6
  );
  if (Math.abs(s.bias) > 0.005) kitBattery([0, y, 0], 0.6, 0.24, s.bias > 0 ? -1 : 1);
  else
    kitRope(
      [
        [-0.6, y, 0],
        [0.6, y, 0]
      ],
      '#46565e',
      2.6
    );
  label(
    [0, y - 0.75, 0],
    s.bias > 0.005
      ? '順向 ' + s.bias.toFixed(2) + ' V'
      : s.bias < -0.005
        ? '逆向 ' + (-s.bias).toFixed(2) + ' V'
        : '未加偏壓',
    '#24424d',
    13
  );
  const span = 1.12 + Math.max(...plotSamples.map(q => q.barrier));
  kitBoard([-3.2, 2.2, -1], 6.4, 3.6, '電子能帶（與下方晶體對齊）', q => {
    const U = x => (x + 3.2) / 6.4,
      V = e => 0.14 + (0.68 * e) / span,
      band = key =>
        Array.from({ length: 101 }, (_, i) => {
          const x = -2.8 + 0.056 * i;
          return q(U(x), V(simulation.bandAt(x / k, s)[key]));
        });
    polygon([q(U(-left), 0.08), q(U(right), 0.08), q(U(right), 0.9), q(U(-left), 0.9)], '#efe2bd');
    kitLine(band('conduction'), '#3b6fa8', 2.8);
    kitLine(band('valence'), '#8a4fa0', 2.8);
    label(q(0.8, V(simulation.bandAt(2, s).conduction) + 0.03), '導帶', '#3b6fa8', 11);
    label(q(0.8, V(simulation.bandAt(2, s).valence) + 0.03), '價帶', '#8a4fa0', 11);
    label(q(0.5, 0), '耗盡區 ' + s.width.toFixed(3) + ' μm　障壁 ' + s.barrier.toFixed(2) + ' V', '#24424d', 12);
  });
  const I = simulation.positionPlot.series[0].value;
  kitGraph([3.9, 0.4, -1], 5, 4.4, {
    title: '電流對偏壓',
    x: [-1.5, 0.45],
    y: [-3, 38],
    xLabel: 'V',
    yLabel: 'μA',
    curves: [{ f: I, color: '#1f7a5c', width: 2.8, steps: 160 }],
    dots: [{ x: s.bias, y: s.current, r: 0.032 }],
    caption: s.current.toPrecision(3) + ' μA'
  });
}
