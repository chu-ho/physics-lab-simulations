'use strict';
// 孔越小，光散得越開；孔變多，亮點位置不變但越來越細。
let aperturePatternCache;
function drawAperturePattern(s) {
  const p = params,
    sim = simulation,
    rgb = spectralColor(p.lambda),
    beam = 'rgb(' + rgb.map(v => Math.round(255 * v)) + ')',
    key = [p.shape, p.nx, p.ny, p.a, p.b, p.gapX, p.gapY, p.L, p.lambda, p.span, p.gain].join(',');
  if (aperturePatternCache?.key !== key) {
    const texture = document.createElement('canvas');
    texture.width = 384;
    texture.height = 384;
    const g = texture.getContext('2d'),
      im = g.createImageData(384, 384);
    for (let y = 0; y < 384; y++)
      for (let x = 0; x < 384; x++) {
        const z = ((2 * x) / 383 - 1) * p.span * 0.001,
          Y = (1 - (2 * y) / 383) * p.span * 0.001,
          I = Math.min(1, p.gain * sim.intensity(z, Y)),
          i = 4 * (y * 384 + x);
        for (let c = 0; c < 3; c++) im.data[i + c] = 5 + Math.round(245 * rgb[c] * I);
        im.data[i + 3] = 255;
      }
    g.putImageData(im, 0, 0);
    aperturePatternCache = { key, texture };
  }
  kitPost(6.05, 0, 1);
  kitPost(-2, 0, 1.4);
  texturedScreen(aperturePatternCache.texture, [6, 8, -4], 8, 7.6 + 0.4);
  for (const [a, b] of [
    [
      [-4, 0.02],
      [4, 0.02]
    ],
    [
      [-4, 8],
      [4, 8]
    ],
    [
      [-4, 0.02],
      [-4, 8]
    ],
    [
      [4, 0.02],
      [4, 8]
    ]
  ])
    segment([6, a[1], a[0]], [6, b[1], b[0]], '#6b7a81', 4);
  kitScreenScale(u => [6, -0.05, 4 * u], p.span);
  kitPost(-6.2, 0, 3.7);
  kitCylinder([-7, 4, 0], [-5.8, 4, 0], 0.3, '#33424a', { sides: 16 });
  kitCylinder([-5.8, 4, 0], [-5.6, 4, 0], 0.18, kitPalette.brass, { sides: 12 });
  segment([-5.6, 4, 0], [-2, 4, 0], beam, 4);
  label([-6.2, 4.7, 0], '雷射 ' + p.lambda + ' nm', '#24424d', 12);
  const wide = Math.max(p.nx * sim.dx, p.ny * sim.dy),
    k = Math.min(1200 * p.magnify, 4.6 / wide),
    X = -2;
  polygon(
    [
      [X, 1.4, -2.6],
      [X, 6.6, -2.6],
      [X, 6.6, 2.6],
      [X, 1.4, 2.6]
    ],
    '#4a5f69',
    '#2f424b'
  );
  for (let j = 0; j < p.ny; j++)
    for (let i = 0; i < p.nx; i++) {
      const z = (i - (p.nx - 1) / 2) * sim.dx * k,
        y = 4 + (j - (p.ny - 1) / 2) * sim.dy * k,
        w = sim.a * k,
        h = sim.b * k,
        n = p.shape ? 32 : 4;
      polygon(
        Array.from({ length: n }, (_, m) =>
          p.shape
            ? [X - 0.02, y + (h / 2) * Math.sin((m * TAU) / n), z + (w / 2) * Math.cos((m * TAU) / n)]
            : [X - 0.02, y + (h / 2) * (m === 1 || m === 2 ? 1 : -1), z + (w / 2) * (m > 1 ? 1 : -1)]
        ),
        beam,
        '#f3ecd2'
      );
    }
  label(
    [X, 7, 0],
    (p.shape ? '圓孔，直徑 ' : '方孔，寬 ') + p.a + ' mm' + (p.nx * p.ny > 1 ? '，' + p.nx + ' × ' + p.ny + ' 個' : ''),
    '#24424d',
    12
  );
  label([2, 0.25, 0], '屏距 ' + p.L + ' m', '#24424d', 12);
  const zp = (s.probe_mm / p.span) * 4;
  segment([5.97, 0, zp], [5.97, 8, zp], '#ffffffa0', 1.6);
  const first = s.firstMinimum;
  kitGraph([-1.4, 8.2, -3.4], 6.4, 3.3, {
    title: '沿著中央橫線有多亮？',
    x: [-p.span, p.span],
    y: [0, 1],
    xLabel: '位置 (mm)',
    yLabel: '亮度',
    curves: [{ points: sim.brightCurve, color: '#3f7fb5' }],
    marks:
      first > 0 && first < p.span
        ? [
            { x: first, color: '#c8543f', text: '' },
            { x: -first, color: '#c8543f', text: '' }
          ]
        : [],
    dots: [{ x: s.probe_mm, y: s.intensity }],
    caption:
      p.nx > 1
        ? '亮點間隔 ' + s.spacing.toFixed(1) + ' mm'
        : first < p.span
          ? '第一暗處離中央 ' + first.toFixed(1) + ' mm'
          : '第一暗處 ' + first.toFixed(1) + ' mm，在屏外'
  });
}
