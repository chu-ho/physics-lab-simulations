'use strict';
// 每一小段狹縫送來一支小箭頭，首尾相接後起點到終點的長度就是總振幅；平方才是亮度。
function drawDiffractionAmplitudes(s) {
  const p = params,
    sim = simulation,
    q = sim.at(s.probe),
    colors = ['#2f8390', '#c05070'],
    chosen = g => p.selection === 2 || p.selection === g,
    slits = sim.apertures,
    where = s.probe / 0.015;
  // 左：狹縫片與像屏
  kitBoard([-12, 1.6, 0], 6.4, 9, '光從狹縫走到屏上', at => {
    const Y = v => 0.52 + 0.4 * v,
      extent = Math.max(...slits.map(a => Math.abs(a.center) + a.width / 2), 1e-5),
      edges = [-1];
    kitLine([at(0.86, 0.1), at(0.86, 0.94)], '#7f9097', 6);
    for (const a of slits) {
      const c = (0.8 * a.center) / extent,
        w = Math.max(0.008, (0.4 * a.width) / extent);
      edges.push(c - w, c + w);
      if (p.overlay && chosen(a.group)) kitLine([at(0.14, Y(c)), at(0.86, Y(where))], colors[a.group], 1.2);
    }
    edges.push(1);
    for (let i = 0; i < edges.length; i += 2)
      if (edges[i + 1] > edges[i]) kitLine([at(0.14, Y(edges[i])), at(0.14, Y(edges[i + 1]))], '#33424a', 7);
    kitDot(at(0.86, Y(where)), 0.17, '#c8543f');
    label(at(0.14, 0.02), '狹縫片', '#33464f', 11);
    label(at(0.8, 0.02), '屏上 ' + s.probe_mm.toFixed(1) + ' mm', '#a8402f', 11);
  });
  // 中：相量鏈；每次都縮放到同一塊板上
  kitBoard([-4.9, 1.6, 0], 7.6, 9, '小箭頭首尾相接', at => {
    const P = (x, y) => at(0.42 + 0.46 * x, 0.52 + 0.46 * (7.6 / 9) * y);
    kitLine([P(-0.85, 0), P(1.2, 0)], '#b9c5c6', 1.2);
    kitLine([P(0, -0.98), P(0, 0.98)], '#b9c5c6', 1.2);
    kitLine(
      Array.from({ length: 61 }, (_, i) => P(Math.cos((i * TAU) / 60), Math.sin((i * TAU) / 60))),
      '#c9d3d2',
      1,
      true
    );
    const cells = q.cells.filter(c => chosen(c.group)),
      step = Math.max(1, Math.ceil(cells.length / 60));
    let x = 0,
      y = 0;
    const dots = [];
    cells.forEach((c, i) => {
      const nx = x + c.re,
        ny = y + c.im;
      if (p.overlay) kitLine([P(x, y), P(nx, ny)], colors[c.group], 3);
      if (i % step === 0) dots.push([P(nx, ny), colors[c.group]]);
      x = nx;
      y = ny;
    });
    if (p.overlay && dots.length < 40) for (const [c, color] of dots) kitDot(c, 0.07, color);
    const size = Math.hypot(x, y);
    kitLine([P(0, 0), P(x, y)], '#d99a1e', 4.5);
    if (size > 0.03) {
      const d = Math.atan2(y, x),
        head = v => P(x + 0.09 * Math.cos(d + v), y + 0.09 * Math.sin(d + v));
      polygon([P(x, y), head(2.7), head(-2.7)], '#d99a1e', '#8a5a10');
    }
    label(at(0.5, 0.02), '總振幅 ' + size.toFixed(3) + '，平方 ' + (size * size).toFixed(3), '#8a5a10', 13);
  });
  // 右：屏上各處
  const pick = v => v.reduce((o, c, i) => (chosen(i) ? { re: o.re + c.re, im: o.im + c.im } : o), { re: 0, im: 0 });
  const curve = sim.fields.map(([x, v]) => {
    const c = pick(v);
    return [x, p.field ? c.re * Math.cos(s.opticalPhase) - c.im * Math.sin(s.opticalPhase) : c.re * c.re + c.im * c.im];
  });
  const now = pick(q.sums);
  kitGraph([3.7, 1.6, 0], 8.3, 9, {
    title: p.field ? '屏上這一瞬間的電場' : '屏上有多亮？（振幅平方）',
    x: [-15, 15],
    y: p.field ? [-1, 1] : [0, 1],
    xLabel: '位置 (mm)',
    yLabel: p.field ? 'E' : '亮度',
    curves: [
      ...(p.field || p.selection !== 2 || !sim.twoGroups
        ? []
        : [
            {
              points: sim.fields.map(([x, v]) => [x, v.reduce((o, c) => o + c.re * c.re + c.im * c.im, 0)]),
              color: '#9aa9ad',
              width: 1.6,
              dashed: true
            }
          ]),
      { points: curve, color: '#8a5a10', width: 2.6 }
    ],
    dots: [
      {
        x: s.probe_mm,
        y: p.field
          ? now.re * Math.cos(s.opticalPhase) - now.im * Math.sin(s.opticalPhase)
          : now.re * now.re + now.im * now.im
      }
    ],
    caption: !p.field && sim.twoGroups && p.selection === 2 ? '灰虛線：亮度直接相加（錯）' : ''
  });
  // 下：兩組光到達屏上的波與相加
  kitBoard([-12, -6, 0], 24, 6.3, '兩組光到達屏上這一點的振動', at => {
    const wave = (z, y, color, width) => {
      kitLine([at(0.12, y), at(0.97, y)], '#c9d3d2', 1);
      kitLine(
        Array.from({ length: 141 }, (_, j) => {
          const phase = s.opticalPhase + (j / 140) * 4 * Math.PI;
          return at(0.12 + (0.85 * j) / 140, y + 0.15 * (z.re * Math.cos(phase) - z.im * Math.sin(phase)));
        }),
        color,
        width
      );
    };
    [0, 1].forEach(g => {
      if (!chosen(g)) return;
      wave(q.sums[g], 0.8 - 0.27 * g, colors[g], 2.4);
      label(at(0.05, 0.78 - 0.27 * g), g ? 'B 組' : 'A 組', colors[g], 12);
    });
    wave(now, 0.23, '#d99a1e', 3.4);
    label(at(0.05, 0.21), '相加', '#8a5a10', 12);
  });
}
