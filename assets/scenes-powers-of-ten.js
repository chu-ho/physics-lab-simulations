'use strict';
// 物質的尺度：視野框寬 10 格 = W，物體依真實比例並排在底線上。
function powersOfTenLength(m) {
  const units = [
    [1e-15, 'fm'],
    [1e-12, 'pm'],
    [1e-9, 'nm'],
    [1e-6, 'μm'],
    [1e-3, 'mm'],
    [1, 'm'],
    [1e3, 'km']
  ];
  const ly = 9.4607304725808e15;
  if (m >= 0.1 * ly) {
    const v = m / ly;
    return v >= 1e8
      ? +(v / 1e8).toPrecision(2) + ' 億光年'
      : v >= 1e4
        ? +(v / 1e4).toPrecision(2) + ' 萬光年'
        : +v.toPrecision(2) + ' 光年';
  }
  if (m >= 1e7 && m < 0.1 * ly) {
    const e = Math.floor(Math.log10(m));
    return (m / 10 ** e).toPrecision(2) + '×10^' + e + ' m';
  }
  let u = units[0];
  for (const c of units) if (m >= c[0]) u = c;
  return +(m / u[0]).toPrecision(3) + ' ' + u[1];
}
function powersOfTenRatio(r) {
  if (r < 1000) return String(+r.toPrecision(2));
  const e = Math.floor(Math.log10(r));
  return +(r / 10 ** e).toPrecision(2) + '×10^' + e;
}
function drawPowersOfTen(s) {
  const objects = simulation.objects,
    L = s.logWidth,
    span = 10,
    half = span / 2,
    base = -half + 0.4;
  const frame = '#46616a';
  // 視野框（寬 10 格）與 1/10 視野框
  const sq = (h, c, w, dashed) => {
    segment([-h, -h + 0.4, 0], [h, -h + 0.4, 0], c, w, dashed);
    segment([h, -h + 0.4, 0], [h, h + 0.4, 0], c, w, dashed);
    segment([h, h + 0.4, 0], [-h, h + 0.4, 0], c, w, dashed);
    segment([-h, h + 0.4, 0], [-h, -h + 0.4, 0], c, w, dashed);
  };
  sq(half, frame, 2, false);
  if (params.nested) {
    sq(half / 10, '#9a6a3a', 1.5, true);
    label([half / 10 + 0.9, half / 10 + 0.55, 0], '1/10 視野', '#9a6a3a', 10, true);
  }
  // 可見物體：尺度在視野 0.5%–110%
  const visible = [];
  objects.forEach((o, i) => {
    const size = span * 10 ** (o.log - L);
    if (size >= 0.05 && size <= 10.2) visible.push({ o, i, size });
  });
  const gap = 0.35,
    total = visible.reduce((a, v) => a + v.size, 0) + gap * Math.max(0, visible.length - 1);
  let x = -Math.min(half, total / 2);
  let labelRow = 0;
  for (const v of visible) {
    const { o, size } = v,
      cx = x + size / 2,
      color = o.color;
    if (o.shape === 'sphere') sphere([cx, base + size / 2, 0], size / 2, color);
    else if (o.shape === 'bar')
      box([cx, base + size / 2, 0], [Math.max(0.04, size * 0.18), size, Math.max(0.04, size * 0.18)], color);
    else if (o.shape === 'ring') {
      ring([cx, base + size / 2, 0], size / 2, 'xy', color, 2);
      sphere([cx, base + size / 2, 0], Math.max(0.03, size * 0.03), '#e2a33a');
    } else if (o.shape === 'helix') {
      for (let k = 0; k < 48; k++) {
        const a = (k * Math.PI) / 8,
          b = ((k + 1) * Math.PI) / 8,
          y1 = base + (k / 48) * size * 1.2,
          y2 = base + ((k + 1) / 48) * size * 1.2;
        segment(
          [cx + (size / 2) * Math.cos(a), y1, (size / 2) * Math.sin(a)],
          [cx + (size / 2) * Math.cos(b), y2, (size / 2) * Math.sin(b)],
          color,
          2
        );
        segment(
          [cx - (size / 2) * Math.cos(a), y1, -(size / 2) * Math.sin(a)],
          [cx - (size / 2) * Math.cos(b), y2, -(size / 2) * Math.sin(b)],
          '#a58fd6',
          2
        );
      }
    } else {
      const y = base + 0.25;
      segment([x, y, 0], [x + size, y, 0], color, 3);
      sphere([x, y, 0], 0.07, color);
      sphere([x + size, y, 0], 0.07, color);
    }
    const isNearest = v.i === s.nearestIndex;
    label(
      [cx, base - 0.45 - 0.42 * (labelRow % 2), 0],
      o.name,
      isNearest ? '#a8291f' : '#355461',
      isNearest ? 12 : 10,
      !isNearest
    );
    labelRow++;
    x += size + gap;
  }
  // 比例尺：取 W/5 附近的整齊長度
  const W = 10 ** L,
    target = W / 5,
    p10 = 10 ** Math.floor(Math.log10(target)),
    f = target / p10,
    barM = (f < 1.5 ? 1 : f < 3.5 ? 2 : 5) * p10,
    barLen = (barM / W) * span,
    y0 = base - 1.5;
  segment([-half, y0, 0], [-half + barLen, y0, 0], '#19333f', 4);
  segment([-half, y0 - 0.15, 0], [-half, y0 + 0.15, 0], '#19333f', 2);
  segment([-half + barLen, y0 - 0.15, 0], [-half + barLen, y0 + 0.15, 0], '#19333f', 2);
  label([-half + barLen / 2, y0 - 0.5, 0], '比例尺 ' + powersOfTenLength(barM), '#19333f', 11);
  // 讀值
  const near = objects[s.nearestIndex];
  label([0, half + 1.25, 0], '視野寬度 W = 10^' + L.toFixed(2) + ' m ≈ ' + powersOfTenLength(W), '#19333f', 13);
  label(
    [0, half + 0.8, 0],
    '對應物體：' +
      near.name +
      '（' +
      near.what +
      '）' +
      (s.nearestIndex > 0
        ? ' · 是「' + objects[s.nearestIndex - 1].name + '」的 ' + powersOfTenRatio(s.stepRatio) + ' 倍'
        : ''),
    '#a8291f',
    11
  );
  if (!visible.length) label([0, 2.2, 0], '此尺度附近沒有表列物體', '#7f8d96', 11);
  const bigger = objects.find(o => span * 10 ** (o.log - L) > 10.2);
  if (bigger) label([half - 1.2, half - 0.2, 0], '下一個：' + bigger.name + ' →', '#7f8d96', 10, true);
}
