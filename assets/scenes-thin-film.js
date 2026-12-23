'use strict';
// 膜的上、下兩面各反射一道光；兩道光步調一致就亮，錯開半個波就暗，所以膜厚決定哪些顏色留下來。
let thinFilmHue = null;
function drawThinFilm(s) {
  const p = params,
    sim = simulation,
    rad = Math.PI / 180,
    R = sim.positionPlot.series[0].value;
  if (thinFilmHue?.simulation !== simulation) {
    const sum = [0, 0, 0],
      all = [0, 0, 0];
    for (let w = 380; w <= 780; w += 5) {
      const c = spectralColor(w),
        r = R(w);
      for (let j = 0; j < 3; j++) {
        sum[j] += c[j] * r;
        all[j] += c[j];
      }
    }
    const mean = sum.map((v, j) => v / all[j]);
    thinFilmHue = { simulation, mean, rgb: mean.map(v => Math.round(255 * (v / Math.max(...mean, 1)) ** (1 / 2.2))) };
  }
  const hue = 'rgb(' + thinFilmHue.rgb + ')',
    ray = 'rgb(' + spectralColor(s.wavelength).map(v => Math.round(205 * v + 25)) + ')',
    d = p.thickness ? 0.35 + (0.95 * p.thickness) / 1200 : 0,
    low = 1.3,
    top = low + d,
    at = kitFrame([0, 0, 0]);
  kitBlock(at, [-2.8, 2.8], [0.1, low], [-1.2, 1.2], '#a9c4cd');
  kitFlush();
  if (d) {
    kitBlock(at, [-2.8, 2.8], [low, top], [-1.2, 1.2], '#c5e2cf');
    kitFlush();
  }
  polygon(
    [
      [-2.8, top + 0.004, -1.2],
      [2.8, top + 0.004, -1.2],
      [2.8, top + 0.004, 1.2],
      [-2.8, top + 0.004, 1.2]
    ],
    hue,
    '#7c8a90'
  );
  kitFlush();
  // 正面切口上的光路；入射角太小時畫斜一點，兩道反射光才分得開
  const z = 1.22,
    shown = Math.max(p.angle, 24) * rad,
    inside = Math.asin(Math.sin(shown) / Math.max(1, p.filmIndex)),
    dir = [Math.sin(shown), Math.cos(shown)],
    x0 = -0.5 - d * Math.tan(inside),
    x1 = x0 + 2 * d * Math.tan(inside),
    len = Math.min(2.3, 2.6 / Math.max(0.35, dir[1])),
    P = (x, y) => [x, y, z];
  segment(P(x0 - len * dir[0], top + len * dir[1]), P(x0, top), ray, 3.4);
  label(P(x0 - len * dir[0], top + len * dir[1] + 0.15), '入射光', '#24424d', 12);
  if (d) {
    segment(P(x0, top), P((x0 + x1) / 2, low), ray, 2);
    segment(P((x0 + x1) / 2, low), P(x1, top), ray, 2);
  }
  // 兩面反射的正負號與路程，決定兩道波的步調
  const real = p.angle * rad,
    cosIn = n => Math.sqrt(1 - (Math.sin(real) / n) ** 2),
    flip = (a, b) =>
      (p.polarized ? b * cosIn(a) - a * cosIn(b) : a * cosIn(a) - b * cosIn(b)) * (p.polarized ? -1 : 1) < 0 ? 1 : 0,
    path = (2 * p.filmIndex * p.thickness * cosIn(p.filmIndex)) / s.wavelength,
    first = flip(1, p.filmIndex),
    second = flip(p.filmIndex, p.substrateIndex),
    lag = path + (first - second) / 2,
    wave = (x, turn, color) =>
      kitLine(
        Array.from({ length: 61 }, (_, i) => {
          const l = 0.12 + ((len - 0.12) * i) / 60,
            u = 0.15 * Math.sin(TAU * (l / 0.62 - 0.6 * t - turn));
          return P(x + l * dir[0] - u * dir[1], top + l * dir[1] + u * dir[0]);
        }),
        color,
        2.4
      );
  const upper = Math.abs(p.filmIndex - 1) > 1e-9 || !d,
    lower = Math.abs(p.filmIndex - p.substrateIndex) > 1e-9;
  const offset = Math.max(0.55, x1 - x0);
  if (upper) wave(x0, 0, '#c8543f');
  if (upper) label(P(x0 + len * dir[0] - 0.1, top + len * dir[1] + 0.2), '上面反射', '#a8402f', 12);
  if (d) {
    if (offset > x1 - x0) segment(P(x1, top), P(x0 + offset, top), '#3f7fb5', 1, true);
    if (lower) wave(x0 + offset, lag, '#3f7fb5');
    if (lower) label(P(x0 + offset + len * dir[0] + 0.35, top + len * dir[1] - 0.12), '下面反射', '#2f6796', 12);
    kitDimension([-2.95, low, z], [-2.95, top, z], [0.1, 0, 0], '膜厚 ' + p.thickness + ' nm');
    label(P(1.7, (low + top) / 2 - 0.05), '薄膜 n＝' + p.filmIndex.toFixed(2), '#23694a', 12);
  } else label(P(1.7, top + 0.15), '沒有鍍膜', '#23694a', 12);
  label(P(1.7, 0.6), '玻璃 n＝' + p.substrateIndex.toFixed(2), '#24424d', 12);
  if (p.angle < 24) label(P(-0.4, 0.3), '實際入射角 ' + p.angle + '°，圖上畫斜以便分辨', '#55656d', 10, true);
  const peak = Math.max(...sim.spectrum.map(q => q[1]), 1);
  kitGraph([3.5, 1.9, 0], 4.6, 2.9, {
    title: '哪些顏色被反射？',
    x: [380, 780],
    y: [0, peak * 1.15],
    xLabel: '波長 (nm)',
    yLabel: '反射 %',
    curves: [
      ...Array.from({ length: 20 }, (_, i) => ({
        points: sim.spectrum.slice(4 * i, 4 * i + 5),
        fill: 'rgba(' + spectralColor(390 + 20 * i).map(v => Math.round(200 * v + 40)) + ',.75)'
      })),
      { points: sim.spectrum, color: '#24424d' }
    ],
    dots: [{ x: s.wavelength, y: s.reflectance }],
    caption: s.wavelength.toFixed(0) + ' nm 反射 ' + s.reflectance.toFixed(2) + '%'
  });
  const off = Math.abs(lag - Math.round(lag)),
    mean = thinFilmHue.mean.reduce((a, b) => a + b, 0) / 3;
  kitBoard([3.5, 0.1, 0], 4.6, 1.35, '', g => {
    polygon([g(0.04, 0.2), g(0.24, 0.2), g(0.24, 0.85), g(0.04, 0.85)], hue, '#7c8a90');
    label(g(0.62, 0.62), '白光照上去的反射色（平均 ' + mean.toFixed(1) + '%）', '#24424d', 11);
    label(
      g(0.62, 0.24),
      d && upper && lower
        ? '兩道光錯開 ' + off.toFixed(2) + ' 個波：' + (off < 0.15 ? '互相加強' : off > 0.35 ? '互相抵消' : '部分抵消')
        : '只有一道反射光',
      '#24424d',
      11
    );
  });
}
