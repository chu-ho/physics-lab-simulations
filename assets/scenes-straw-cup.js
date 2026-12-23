'use strict';
let strawRaster = null,
  strawRasterKey = '';
function drawStrawCup(s) {
  const sim = simulation,
    p = params,
    G = Mechanics.WaterOptics,
    interactive = typeof pointers !== 'undefined' && pointers.size > 0,
    key = JSON.stringify([W, H, camera, p.shape, p.n, p.height, p.tilt, interactive]);
  if (key !== strawRasterKey) {
    const width = Math.min(interactive ? 200 : 480, Math.ceil(W / (interactive ? 5 : 2))),
      height = Math.min(interactive ? 140 : 340, Math.ceil(H / (interactive ? 5 : 2)));
    strawRaster = document.createElement('canvas');
    strawRaster.width = width;
    strawRaster.height = height;
    const context = strawRaster.getContext('2d'),
      raster = context.createImageData(width, height),
      bounds = sceneBounds(),
      dot = (a, b) => a.reduce((v, x, j) => v + x * b[j], 0),
      unit = v => {
        const m = Math.hypot(...v);
        return v.map(x => x / m);
      },
      advance = (o, d, t) => o.map((x, j) => x + d[j] * t),
      light = unit([-0.5, 1, 0.8]);
    for (let row = 0; row < height; row++)
      for (let col = 0; col < width; col++) {
        const sx = (((col + 0.5) * W) / width - W / 2) / focal,
          sy = -(((row + 0.5) * H) / height - (bounds.top + bounds.bottom) / 2) / focal;
        let dir = unit(forward.map((v, j) => v + sx * right[j] + sy * up[j])),
          origin = [...eye],
          inside = G.inside(origin, p.shape, sim.radius, sim.height),
          tint = 1,
          rgb = null;
        for (let bounce = 0; bounce < 8; bounce++) {
          const water = G.waterHit(origin, dir, p.shape, sim.radius, sim.height),
            straw = G.strawHit(origin, dir, sim.bottom, sim.top, sim.strawRadius);
          if (straw && (!water || straw.t < water.t)) {
            const color = Math.floor(straw.along / 0.22) % 2 ? [49, 178, 195] : [51, 83, 168],
              shade = 0.5 + 0.5 * Math.max(0, dot(straw.normal, light));
            rgb = color.map(x => x * shade * tint);
            break;
          }
          if (!water) {
            if (dir[1] < -1e-8) {
              const t = (-0.025 - origin[1]) / dir[1];
              if (t > 0) {
                const floor = advance(origin, dir, t),
                  // 每個取樣點在地板上涵蓋的長度（斜看時拉長），用來做方框濾波的棋盤格。
                  footprint = ((t / focal) * (W / width)) / Math.max(0.05, -dir[1]),
                  shade = filteredChecker(floor[0], floor[2], footprint);
                rgb = [152, 175, 161].map((x, j) => (x + ([186, 201, 185][j] - x) * shade) * tint);
                break;
              }
            }
            rgb = [156 + (row / height) * 40, 188 + (row / height) * 20, 202 - (row / height) * 10];
            break;
          }
          const result = G.bend(dir, water.normal, inside ? p.n : 1, inside ? 1 : p.n);
          dir = result.direction;
          origin = advance(water.point, dir, 1e-6);
          if (!result.tir) inside = !inside;
          tint *= p.n === 1 ? 1 : 0.985;
        }
        if (!rgb) rgb = [53, 74, 87];
        const offset = (row * width + col) * 4;
        for (let j = 0; j < 3; j++) raster.data[offset + j] = Math.max(0, Math.min(255, Math.round(rgb[j])));
        raster.data[offset + 3] = 255;
      }
    context.putImageData(raster, 0, 0);
    strawRasterKey = key;
  }
  ctx.drawImage(strawRaster, 0, 0, W, H);
  drawStrawGlass(sim, p);
  if (p.truth) {
    segment(sim.bottom, sim.top, '#d3372c', 3.5, true);
    label(
      sim.top.map((v, j) => (j === 1 ? v + 0.18 : v)),
      '虛線：吸管真正的位置',
      '#a8402f',
      12
    );
  }
  // 光由水中射向空氣時的偏折：n＝1 時是 45° 斜線，n 越大彎得越多。
  const angle = a => (Math.asin(Math.min(1, p.n * Math.sin((a * Math.PI) / 180))) * 180) / Math.PI,
    limit = (Math.asin(1 / p.n) * 180) / Math.PI;
  kitGraph([sim.radius + 0.75, 0.25, 0], 3, 2.3, {
    title: '光離開水時彎多少？',
    x: [0, 60],
    y: [0, 90],
    xLabel: '水中 °',
    yLabel: '空氣中 °',
    curves: [
      { f: a => a, color: '#8fa3a8', width: 1.6, dashed: true },
      { f: angle, to: Math.min(60, limit), color: '#3f7fb5', width: 3 }
    ],
    dots: [{ x: 30, y: angle(30) }],
    caption: '水中 30° → 空氣中 ' + (30 < limit ? angle(30).toFixed(1) + '°' : '出不來')
  });
  label([0, -0.12, sim.radius + 0.35], (p.shape ? '長方形' : '圓柱') + '杯，液體 n＝' + p.n.toFixed(2), '#24424d', 13);
}
// 杯壁：不參與折射計算，只把杯子的輪廓畫出來。
function drawStrawGlass(sim, p) {
  const r = sim.radius,
    rim = sim.height + 0.45,
    line = (pts, w) => kitLine(pts, 'rgba(76,112,122,.75)', w);
  if (!p.shape) {
    for (const [y, w] of [
      [0, 3],
      [sim.height, 1.6],
      [rim, 3]
    ])
      ring([0, y, 0], r, 'xz', w > 2 ? '#5f8791' : '#7fb0bd', w);
    const c = Math.hypot(right[0], right[2]) || 1,
      d = [(right[0] / c) * r, (right[2] / c) * r];
    for (const k of [-1, 1])
      line(
        [
          [k * d[0], 0, k * d[1]],
          [k * d[0], rim, k * d[1]]
        ],
        2.4
      );
    return;
  }
  const corner = [
    [-r, -r],
    [r, -r],
    [r, r],
    [-r, r]
  ];
  for (const y of [0, sim.height, rim])
    line(
      [...corner, corner[0]].map(([x, z]) => [x, y, z]),
      y === sim.height ? 1.6 : 2.8
    );
  for (const [x, z] of corner)
    line(
      [
        [x, 0, z],
        [x, rim, z]
      ],
      2.4
    );
}
