'use strict';
// 每個物點的光都通過整片透鏡：遮掉一半鏡面，屏上每個像點仍在，只是光少一半。
function drawHalfLens(s) {
  const sim = simulation,
    p = params,
    R = sim.R,
    cy = sim.cy,
    bench = 0.02,
    hex = c =>
      '#' +
      c
        .map(x =>
          Math.round(x * 255)
            .toString(16)
            .padStart(2, '0')
        )
        .join('');
  kitBench([-sim.u - 0.4, sim.screenX + 0.4], bench, 0.5, { every: 2, width: 0.6 });
  segment([-sim.u, cy, 0], [sim.screenX, cy, 0], '#5d7a80', 1.2, true);
  // 光源面板
  kitPost(-sim.u, bench, cy - 0.75, 0);
  polygon(
    [
      [-sim.u, cy - 0.75, -0.75],
      [-sim.u, cy + 0.75, -0.75],
      [-sim.u, cy + 0.75, 0.75],
      [-sim.u, cy - 0.75, 0.75]
    ],
    'rgba(51,66,74,.3)',
    '#33424a'
  );
  for (const [id, o] of sim.objects.entries()) {
    const col = hex(o.color);
    sphere([-sim.u, cy + o.y, o.z], 0.07, col);
    if (!p.rays) continue;
    const paths = sim.rays.filter(q => q.id === id),
      skip = Math.max(1, Math.ceil(paths.length / 48));
    for (let j = 0; j < paths.length; j += skip) {
      segment(paths[j].object, paths[j].hit, col, 1);
      segment(paths[j].hit, paths[j].end, col, 1);
    }
  }
  kitLens([0, cy, 0], R, 0.16, { down: bench });
  if (p.cover > 0) {
    // 由上往下插入的不透光板
    const low = cy + R * sim.cut,
      high = cy + R + 0.3;
    kitGroup([-0.24, (low + high) / 2, 0], () =>
      kitBlock(kitFrame([0, 0, 0]), [-0.28, -0.22], [low, high], [-R - 0.12, R + 0.12], '#59666c')
    );
    label([-0.25, high + 0.15, 0], '遮光板', '#33464f', 12);
  }
  const X = sim.screenX,
    patches = [];
  kitPost(X + 0.05, bench, cy - sim.half, 0);
  if (p.screen)
    patches.push({
      points: [
        [X, cy - sim.half, -sim.half],
        [X, cy + sim.half, -sim.half],
        [X, cy + sim.half, sim.half],
        [X, cy - sim.half, sim.half]
      ],
      color: '#18222a'
    });
  for (const bin of sim.bins) {
    const y = cy - sim.half + bin.iy * sim.pixelStep,
      z = -sim.half + bin.iz * sim.pixelStep;
    patches.push({
      points: [
        [X, y, z],
        [X, y + sim.pixelStep, z],
        [X, y + sim.pixelStep, z + sim.pixelStep],
        [X, y, z + sim.pixelStep]
      ],
      color:
        'rgb(' +
        bin.energy.map((e, j) => Math.round([24, 34, 42][j] + 210 * Math.min(1, e * p.exposure) ** 0.45)).join(',') +
        ')'
    });
  }
  const projected = patches.map(q => ({ ...q, points: q.points.map(project) })).filter(q => q.points.every(Boolean)),
    center = project([X, cy, 0]);
  if (center)
    primitives.push({
      depth: center.d,
      paint: () => {
        for (const q of projected) {
          ctx.fillStyle = q.color;
          ctx.beginPath();
          q.points.forEach((p, j) => (j ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
          ctx.closePath();
          ctx.fill();
        }
      }
    });
  label(
    [X, cy + sim.half + 0.2, 0],
    p.cover === 100 ? '沒有光到屏上' : p.screenRatio === 1 ? '像屏：像是完整的' : '像屏不在成像處：散成光斑',
    '#24424d',
    12
  );
  label([-sim.u, cy + 0.95, 0], '發光物', '#24424d', 12);
  const lit = new Set(sim.rays.map(q => q.id)).size,
    all = sim.objects.length;
  kitBars([sim.boardX, sim.boardY, 0], sim.boardW, 0.55 * sim.boardW, {
    title: '遮住 ' + (100 - s.openPercent).toFixed(0) + '% 的鏡面以後',
    max: 100,
    rows: [
      { name: '看得到的點', value: (100 * lit) / all, color: '#3f9270', text: lit + '／' + all },
      { name: '屏上光量', value: s.openPercent, color: '#d99a1e', text: s.openPercent.toFixed(0) + '%' }
    ],
    caption: '像的大小：物的 ' + Math.abs(s.magnification).toFixed(2) + ' 倍'
  });
}
