'use strict';
// 每條縫送出的光差整數個波長的方向才亮：刻線越密，亮線分得越開；縫越多，亮線越細。
function drawOpticalGrating(s) {
  const p = params,
    sim = simulation,
    b = sim.branches[0],
    R = 9.2,
    y0 = -0.5,
    point = (dir, r, y = 0) => [dir[0] * r, y, dir[2] * r],
    turn = a => [Math.cos(a), 0, Math.sin(a)],
    colors = p.colors ? ['#d3372c', '#2f62d8'] : ['#1f9a4a'];
  // 分光計圓盤
  polygon(
    Array.from({ length: 72 }, (_, i) => point(turn((i * TAU) / 72), R + 0.6, y0)),
    '#d3dcda',
    '#7f9097'
  );
  kitFlush();
  for (let a = -180; a < 180; a += 10) {
    const d = turn((a * Math.PI) / 180),
      major = a % 30 === 0;
    segment(point(d, R + 0.6, y0), point(d, R + (major ? 0.05 : 0.3), y0), '#46565e', major ? 2 : 1);
    if (major) label(point(d, R + 1.25, y0), a + '°', '#46565e', 11, true);
  }
  kitFlush();
  // 半圓像屏：亮線的高矮代表有限條縫疊加後的亮度
  const n = Math.atan2(b.n[2], b.n[0]) + (p.mode ? Math.PI : 0),
    arc = Array.from({ length: 49 }, (_, i) => turn(n - Math.PI / 2 + (Math.PI * i) / 48));
  for (let i = 1; i < arc.length; i++)
    polygon(
      [point(arc[i - 1], R, y0), point(arc[i], R, y0), point(arc[i], R, 1), point(arc[i - 1], R, 1)],
      'rgba(250,250,244,.6)',
      'rgba(170,184,186,.6)'
    );
  // 光柵片
  const at = (u, y, d = 0) => [b.u[0] * u + b.n[0] * d, y, b.u[2] * u + b.n[2] * d];
  kitCylinder([0, y0, 0], [0, y0 + 0.2, 0], 1.3, kitPalette.dark, { sides: 26 });
  kitGroup([0, 0.8, 0], () => {
    polygon([at(-1.6, -0.3), at(1.6, -0.3), at(1.6, 2), at(-1.6, 2)], 'rgba(150,200,214,.5)', '#46565e');
    for (let i = -12; i <= 12; i++) segment(at(i * 0.125, -0.25), at(i * 0.125, 1.95), '#55767f', 1.4);
    kitLine([at(-1.6, -0.3), at(-1.6, 2), at(1.6, 2), at(1.6, -0.3)], '#46565e', 4);
  });
  if (p.tangent) {
    segment(point(b.u, -R + 0.5), point(b.u, R - 0.5), '#7f9097', 1.2, true);
    segment(point(b.n, -4), point(b.n, 4), '#8a6a35', 1.4, true);
    label(point(b.n, 4.4), '法線', '#8a6a35', 11);
  }
  kitSource([-7.8, 0, 0], { size: 1.6, height: 0.42, color: '#33424a' });
  segment([-7.8, 0, 0], [0, 0, 0], p.colors ? '#8f4fa0' : colors[0], 5);
  label([-8.6, 1, 0], p.colors ? '紅光＋藍光' : p.lambda + ' nm 雷射', '#24424d', 12);
  sim.branches.forEach((branch, c) => {
    for (const o of branch.orders) {
      const end = point(o.direction, R);
      segment([0, 0, 0], end, colors[c], o.m ? 2.4 : 4);
      segment(point(o.direction, R - 0.03, y0), point(o.direction, R - 0.03, 1), colors[c], 6);
      if (branch.orders.length < 16 || o.m % 5 === 0)
        label(point(o.direction, R + 0.35, 1.35 + 0.55 * c), (o.m > 0 ? '+' : '') + o.m, colors[c], 13);
      if (!p.wavefront) continue;
      const perp = [-o.direction[2], 0, o.direction[0]],
        spacing = (sim.wavelengths[c] / 550) * 0.7;
      for (let j = 2; j < 9; j++) {
        const r = (j + (s.phase % 1)) * spacing + 0.6,
          mid = point(o.direction, r);
        segment(
          mid.map((v, k) => v - 0.33 * perp[k]),
          mid.map((v, k) => v + 0.33 * perp[k]),
          colors[c],
          1.4
        );
      }
    }
  });
  if (p.wavefront)
    for (let j = 0; j < 8; j++) {
      const x = -7.2 + (j + (s.phase % 1)) * 0.7;
      segment([x, 0, -0.9], [x, 0, 0.9], '#7f9097', 1.4);
    }
  const a = (p.probe * Math.PI) / 180,
    probe = turn(a);
  segment([0, 0.15, 0], point(probe, R - 0.2, 0.15), '#c79a46', 2.4, true);
  kitGroup(point(probe, R - 0.2, 0.2), () => sphere(point(probe, R - 0.2, 0.2), 0.3, '#c79a46'));
  label(
    point(probe, R - 1.6, 0.9),
    '偵測器 ' + p.probe + '°：' + (100 * s.probeIntensity).toFixed(0) + '%',
    '#7a5a1e',
    12
  );
  kitGraph([-7, 0, -R - 2.6], 14, 6.4, {
    title: p.density + ' 條/mm，' + p.N + ' 條縫一起發光',
    x: [sim.curveFrom, sim.curveFrom + 180],
    y: [0, 1],
    xLabel: '方向 °',
    yLabel: '亮度',
    curves: sim.curves.map((points, c) => ({ points, color: colors[c] })),
    dots:
      p.probe >= sim.curveFrom && p.probe <= sim.curveFrom + 180
        ? [{ x: p.probe, y: s.probeIntensity, color: '#c79a46' }]
        : [],
    caption: '看得到 ' + b.orders.length + ' 條亮線' + (p.colors ? '（紅光）' : '')
  });
}
