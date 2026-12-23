'use strict';
// 從物的頂端畫三條走法已知的光：它們（或它們的反向延長線）交在同一點，那裡就是像的頂端。
function drawImageDrawing(s) {
  const sim = simulation,
    p = params,
    o = sim.optics,
    cy = 4,
    bench = 0.45,
    E = sim.extent,
    V = sim.vertical,
    pt = (x, y) => [x, cy + y, 0];
  kitBench([-E, E], bench, 1, { every: E > 9 ? 2 : 1 });
  segment(pt(-E, 0), pt(E, 0), '#5d7a80', 1.4, true);
  for (const x of [-2 * p.f, -p.f, p.f, 2 * p.f]) {
    if (Math.abs(x) > E) continue;
    sphere(pt(x, 0), 0.07, Math.abs(x) === p.f ? kitPalette.red : '#8f9ea3');
    label(pt(x, -0.38), Math.abs(x) === p.f ? 'F' : '2F', Math.abs(x) === p.f ? '#a8402f' : '#5d6f75', 12);
  }
  if (o.mirror) {
    // 物在左方：凹面鏡邊緣彎向物體，凸面鏡邊緣彎離物體
    const at = Array.from({ length: 21 }, (_, k) => {
      const y = -sim.aperture + (2 * sim.aperture * k) / 20;
      return [(p.kind === 3 ? -1 : 1) * 0.08 * y * y, y];
    });
    kitPost(at[0][0], bench, cy - sim.aperture, 0);
    for (let k = 1; k < at.length; k++) {
      const [a, b] = [at[k - 1], at[k]];
      kitFace(
        [
          [a[0], cy + a[1], -0.6],
          [b[0], cy + b[1], -0.6],
          [b[0], cy + b[1], 0.6],
          [a[0], cy + a[1], 0.6]
        ],
        '#a9c6cf',
        false,
        true
      );
    }
    kitLine(
      at.map(([x, y]) => [x, cy + y, 0.6]),
      '#4f7884',
      3
    );
  } else kitLens([0, cy, 0], sim.aperture, p.kind === 0 ? 0.24 : -0.17, { down: bench });
  kitPost(-p.u, bench, cy, 0);
  kitCandle(pt(-p.u, 0), p.height);
  label(pt(-p.u, p.height + 0.25), '物', '#a8402f', 12);
  function endpoint(hit, slope, direction) {
    let distance = E;
    if (Math.abs(slope) > 1e-12) {
      const target = direction * slope > 0 ? V : -V;
      distance = Math.min(distance, (target - hit) / (direction * slope));
    }
    distance = Math.max(0, distance);
    return [direction * o.travelSign * distance, hit + direction * slope * distance];
  }
  for (const q of sim.rays) {
    if (!p[q.key]) continue;
    const end = endpoint(q.hit, q.slope, 1),
      k = Math.min(1, s.phase * 2);
    segment(pt(-p.u, p.height), pt(-p.u * (1 - k), p.height + (q.hit - p.height) * k), q.color, 2.4);
    if (s.phase > 0.5) {
      const a = (s.phase - 0.5) * 2;
      segment(pt(0, q.hit), pt(end[0] * a, q.hit + (end[1] - q.hit) * a), q.color, 2.4);
      if (o.image && !o.image.real) {
        const back = endpoint(q.hit, q.slope, -1);
        segment(pt(0, q.hit), pt(back[0] * a, q.hit + (back[1] - q.hit) * a), q.color, 1.5, true);
      }
    }
  }
  const im = o.image,
    inView = im && Math.abs(im.x) <= E && Math.abs(im.y) <= V;
  if (p.showImage && inView) {
    if (im.real) {
      const h = Math.max(0.7, Math.abs(im.y) + 0.25);
      kitPost(im.x, bench, cy - h, 0);
      polygon(
        [
          [im.x, cy - h, -0.7],
          [im.x, cy + 0.5, -0.7],
          [im.x, cy + 0.5, 0.7],
          [im.x, cy - h, 0.7]
        ],
        'rgba(250,250,244,.62)',
        '#7c8a90'
      );
    }
    kitCandle(pt(im.x, 0), im.y, { ghost: true, color: '#8f4f8f' });
    label(
      pt(im.x, im.y + (im.y > 0 ? 0.25 : -0.4)),
      im.real ? '實像（屏上接得到）' : '虛像（屏上接不到）',
      '#7a3f7a',
      12
    );
  }
  const sign = p.kind === 0 || p.kind === 3 ? 1 : -1,
    image = u => 1 / (sign / p.f - 1 / u),
    piece = (from, to) => ({
      color: '#7a5fae',
      points: Array.from({ length: 60 }, (_, i) => from + ((to - from) * i) / 59)
        .map(u => [u, image(u)])
        .filter(q => Math.abs(q[1]) <= 8)
    });
  kitGraph([E - 5, 5.2, -1.6], 5, 3.3, {
    title: '物距改變時，像跑到哪裡？',
    x: [0, 8],
    y: [-8, 8],
    xLabel: '物距 u',
    yLabel: '像距 v',
    curves: sign > 0 ? [piece(0.05, p.f * 0.999), piece(p.f * 1.001, 8)] : [piece(0.05, 8)],
    marks: [{ x: p.f, color: '#c8543f', text: 'F' }],
    dots: im && Math.abs(im.distance) <= 8 ? [{ x: p.u, y: im.distance }] : [],
    caption: im
      ? 'v＝' +
        im.distance.toFixed(2) +
        ' m，放大 ' +
        im.magnification.toFixed(2) +
        ' 倍' +
        (inView ? '' : '（在畫面外）')
      : '出射光平行：像在無限遠'
  });
}
