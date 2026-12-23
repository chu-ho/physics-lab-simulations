'use strict';
// 平台上同時拋出兩球；兩塊記錄板並排：地面看是兩條拋物線，紅球看藍球是等速直線。
function drawRelativeMotion(s) {
  const u = simulation.u,
    floor = s.cartY + 1 - 0.95 * u,
    ox = s.worldOriginX ?? 0,
    xs = plotSamples.flatMap(q => [q.x, q.x2, q.cartX]),
    ys = plotSamples.map(q => q.cartY),
    lo = Math.min(...xs) - 2.4 * u,
    hi = Math.max(...xs) + 2.4 * u;
  // 地面與枕木固定在地面系，換參考系時跟著地面移動
  kitSlab([lo, hi], [-1.1 * u, 1.1 * u], floor, '#bccab7', '#7f8f7c');
  const step = nice((hi - lo) / 14);
  for (let i = Math.ceil((lo - ox) / step); ox + i * step <= hi; i++) {
    const x = ox + i * step;
    segment([x, floor, -0.75 * u], [x, floor, 0.75 * u], i % 5 ? '#93a08d' : '#5c6b58', i % 5 ? 2 : 3.4);
    if (i % 5 === 0) label([x, floor, 1.15 * u], +(i * step).toFixed(2) + ' m', '#4d5c4a', 10, true);
  }
  for (const z of [-0.5, 0.5]) segment([lo, floor, z * u], [hi, floor, z * u], '#6d7f86', 2.4);
  kitFlush();
  const names = { ground: '地面', cart: '平台', red: '紅球', blue: '藍球' },
    frame = names[$('referenceFrame').value] || names.ground,
    top = s.cartY + 1 - 0.29 * u;
  kitCart([s.cartX, floor, 0], { size: u, roll: (s.cartX - ox) / u, color: kitPalette.green });
  kitCylinder([s.cartX, top, 0], [s.cartX, s.cartY + 1, 0], 0.16 * u, kitPalette.brass, { sides: 12 });
  kitPerson([s.cartX - 0.65 * u, top, 0], { size: 0.62 * u, color: '#7c6aa8' });
  if ($('trail').checked)
    kitLine(
      kitHistory(q => [q.x2, q.y2, 0]).map(q => q[1]),
      '#427eaa',
      2.4
    );
  segment([s.x, s.y, 0], [s.x2, s.y2, 0], '#7443ad', 1.8, true);
  sphere(point(s), 0.24 * u, '#cb626f');
  sphere([s.x2, s.y2, 0], 0.24 * u, '#427eaa');
  label([s.x, s.y + 0.4 * u, 0], '紅球', '#a14859');
  label([s.x2, s.y2 + 0.4 * u, 0], '藍球', '#376d94');
  label([s.cartX, floor - 0.5 * u, 1.1 * u], '目前從' + frame + '觀察', '#24424d', 12);
  if ($('vectors').checked)
    arrow(
      [s.x2, s.y2, 0],
      [s.x2 + s.vx2 * velocityScale, s.y2 + s.vy2 * velocityScale, 0],
      quantityColors.velocity,
      'v藍'
    );
  // 記錄板固定用地面系與紅球系的資料，不隨觀察者切換。
  const n = 48,
    all = Array.from({ length: n + 1 }, (_, i) => simulation.sample((simulation.duration * i) / n)),
    limits = v => {
      const a = Math.min(0, ...v),
        b = Math.max(0, ...v),
        d = Math.max(b - a, 0.5) * 0.1;
      return [a - d, b + d];
    },
    now = simulation.sample(t),
    y0 = Math.min(...ys) + 1 - 0.95 * u,
    seen = Array.from({ length: n + 1 }, (_, i) => {
      const q = (t * i) / n;
      return simulation.sample(q);
    });
  kitGraph([hi + 1 * u, y0 + 6.6 * u, -0.6 * u], 9 * u, 5.6 * u, {
    title: '地面看：兩條拋物線',
    x: limits(all.flatMap(q => [q.x, q.x2])),
    y: limits(all.flatMap(q => [q.y, q.y2])),
    xLabel: 'x (m)',
    yLabel: 'y (m)',
    curves: [
      { points: seen.map(q => [q.x, q.y]), color: '#cb626f', width: 2.8 },
      { points: seen.map(q => [q.x2, q.y2]), color: '#427eaa', width: 2.8 }
    ],
    dots: [
      { x: now.x, y: now.y, color: '#cb626f' },
      { x: now.x2, y: now.y2, color: '#427eaa' }
    ],
    caption: '平台速度只改變這張圖'
  });
  const rx = limits(all.map(q => q.relativeX)),
    ry = limits(all.map(q => q.relativeY));
  kitGraph([hi + 1 * u, y0, -0.6 * u], 9 * u, 5.6 * u, {
    title: '紅球看藍球：等速直線',
    x: rx,
    y: ry,
    xLabel: 'Δx (m)',
    yLabel: 'Δy (m)',
    curves: [
      { points: all.map(q => [q.relativeX, q.relativeY]), color: '#b9a3d6', width: 1.4, dashed: true },
      { points: seen.map(q => [q.relativeX, q.relativeY]), color: '#7443ad', width: 3 }
    ],
    dots: Array.from({ length: 9 }, (_, i) => (simulation.duration * i) / 8)
      .filter(q => q <= t + 1e-9)
      .map(q => simulation.sample(q))
      .map(q => ({ x: q.relativeX, y: q.relativeY, color: '#b9a3d6', r: 0.018 }))
      .concat({ x: now.relativeX, y: now.relativeY, color: '#427eaa' }),
    caption: '相對速度 (' + now.relativeVx.toFixed(1) + ', ' + now.relativeVy.toFixed(1) + ') m/s，一直不變'
  });
}
