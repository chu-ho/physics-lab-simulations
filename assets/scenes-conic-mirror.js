'use strict';
// 鏡形決定反射光往哪裡去：拋物面把平行光收到一點，球面邊緣的光提早越過主軸。
function drawConicMirror(s) {
  const sim = simulation,
    p = params,
    cy = sim.height / 2,
    pt = (q, z = 0) => [q[0], cy + q[1], z],
    S = p.size,
    clip = sim.clip;
  function endpoint(hit, dir, length) {
    let distance = length;
    for (let j = 0; j < 2; j++) {
      const lo = clip.min[j] - (j === 1 ? cy : 0),
        hi = clip.max[j] - (j === 1 ? cy : 0);
      if (dir[j] > 1e-12) distance = Math.min(distance, (hi - hit[j]) / dir[j]);
      else if (dir[j] < -1e-12) distance = Math.min(distance, (lo - hit[j]) / dir[j]);
    }
    return hit.map((x, j) => x + Math.max(0, distance) * dir[j]);
  }
  segment([clip.min[0], cy, 0], [clip.max[0], cy, 0], '#5d7a80', 1.2, true);
  // 有厚度的彎曲鏡片
  const depth = 0.12 * S,
    n = 36,
    face = Array.from({ length: n + 1 }, (_, k) => {
      const y = -sim.maxY + (2 * sim.maxY * k) / n;
      return [sim.surface(y), y];
    }),
    low = face[0];
  kitPost(low[0], 0, cy - sim.maxY + 0.05, 0);
  for (let k = 0; k < n; k++)
    kitFace(
      [pt(face[k], -depth), pt(face[k + 1], -depth), pt(face[k + 1], depth), pt(face[k], depth)],
      '#a9c6cf',
      false,
      true
    );
  for (const z of [-depth, depth])
    kitLine(
      face.map(q => pt(q, z)),
      '#4f7884',
      3
    );
  for (const [x, name] of [
    [sim.sourceFocus, 'F₁'],
    [sim.focusX, sim.sourceFocus === sim.focusX ? '' : p.shape < 2 ? '焦點 F' : 'F₂']
  ]) {
    if (!name) continue;
    sphere(pt([x, 0]), 0.045 * S ** 0.5, kitPalette.red);
    label(pt([x, -0.17 * S]), name, '#a8402f', 12);
  }
  if (!sim.parallel) {
    sphere(pt(sim.source), 0.05 * S ** 0.5, '#f4c64e');
    label(pt([sim.source[0], sim.source[1] + 0.07 * S]), '點光源', '#8a6a1e', 12);
  }
  for (const q of sim.rays) {
    const start = sim.parallel
        ? endpoint(
            q.hit,
            q.incoming.map(x => -x),
            1.5 * S
          )
        : q.start,
      last = q.bounces.at(-1),
      end = q.limitHit || endpoint(last.hit, last.outgoing, 1.5 * S),
      points = [start, ...q.bounces.map(b => b.hit), end];
    segment(pt(points[0]), pt(points[1]), '#e0a93a', 1.5);
    kitRay(
      points.map(v => pt(v)),
      null,
      { at: s.phase, r: 0.035 * S ** 0.5 }
    );
    for (let k = 2; k < points.length; k++) segment(pt(points[k - 1]), pt(points[k]), '#c8543f', 1.5);
    if (q.capped) sphere(pt(end), 0.045, '#7a5fae');
    if (p.extensions)
      for (const b of q.bounces)
        segment(
          pt(b.hit),
          pt(
            endpoint(
              b.hit,
              b.outgoing.map(x => -x),
              1.2 * S
            )
          ),
          '#8e9fa1',
          1,
          true
        );
  }
  if (sim.parallel) {
    const tilt = (p.tilt * Math.PI) / 180;
    kitSource([-1.42 * S * Math.cos(tilt), cy - 1.42 * S * Math.sin(tilt), 0], {
      tilt,
      size: 0.24 * S,
      height: sim.maxY * 1.05
    });
  }
  label(
    [sim.boardX + 0.5 * sim.boardW, sim.boardY - 0.14 * S, 0],
    ['球面鏡', '拋物面鏡', '橢圓鏡', '雙曲面鏡'][p.shape] +
      '：最多反射 ' +
      s.maxBounces +
      ' 次' +
      (s.cappedCount ? '，' + s.cappedCount + ' 條達上限' : ''),
    '#24424d',
    12
  );
  const spread = sim.crossings,
    xs = spread.map(q => q[1]),
    mid = xs.length ? (Math.min(...xs) + Math.max(...xs)) / 2 : 0,
    half = Math.max(0.3 * S, xs.length ? (Math.max(...xs) - Math.min(...xs)) * 0.6 : 0);
  kitGraph([sim.boardX, sim.boardY, 0], sim.boardW, sim.boardW * 0.72, {
    title: '反射光在哪裡越過主軸？',
    x: [-sim.maxY, sim.maxY],
    y: [Math.min(0, mid - half), Math.max(0, mid + half)],
    xLabel: '照在鏡面的高度',
    yLabel: '越過主軸處 x',
    curves: [{ points: spread, color: '#c8543f' }],
    marks: [{ y: sim.focusX, color: '#3f9270', text: 'F', at: 0.95 }],
    dots: spread.map(q => ({ x: q[0], y: q[1], r: 0.012 })),
    caption: '前後散布 ' + (s.axisSpread === null ? '—' : format(s.axisSpread) + ' m') + '；一條水平線＝交在同一點'
  });
}
