'use strict';
let sphereRaster = null,
  sphereRasterKey = '';
function drawSphereLens(s) {
  const sim = simulation,
    p = params,
    G = Mechanics.WaterOptics,
    interactive = typeof pointers !== 'undefined' && pointers.size > 0,
    key = JSON.stringify([W, H, camera, p.mode, p.n, p.viewer, p.fishPosition, interactive]);
  if (key !== sphereRasterKey) {
    const width = Math.min(interactive ? 200 : 480, Math.ceil(W / (interactive ? 5 : 2))),
      height = Math.min(interactive ? 140 : 340, Math.ceil(H / (interactive ? 5 : 2)));
    sphereRaster = document.createElement('canvas');
    sphereRaster.width = width;
    sphereRaster.height = height;
    const context = sphereRaster.getContext('2d'),
      raster = context.createImageData(width, height),
      bounds = sceneBounds(),
      dot = (a, b) => a.reduce((v, x, j) => v + x * b[j], 0),
      unit = v => {
        const m = Math.hypot(...v);
        return v.map(x => x / m);
      },
      advance = (o, d, t) => o.map((x, j) => x + d[j] * t),
      light = unit([-0.5, 1, 0.8]),
      focus = focal * (p.mode ? Math.max(0.3, camera.zoom) : 1),
      originCamera = p.mode ? sim.viewer : eye;
    const body = [
      { c: sim.fish, r: [0.38, 0.25, 0.23], color: [207, 132, 72] },
      { c: [sim.fish[0] - 0.4, sim.fish[1], 0], r: [0.18, 0.21, 0.07], color: [185, 108, 66] },
      { c: [sim.fish[0] + 0.18, sim.fish[1] + 0.08, 0.2], r: [0.1, 0.11, 0.06], color: [234, 239, 225] },
      { c: [sim.fish[0] + 0.18, sim.fish[1] + 0.08, -0.2], r: [0.1, 0.11, 0.06], color: [234, 239, 225] },
      { c: [sim.fish[0] + 0.21, sim.fish[1] + 0.08, 0.25], r: [0.045, 0.05, 0.025], color: [50, 64, 65] },
      { c: [sim.fish[0] + 0.21, sim.fish[1] + 0.08, -0.25], r: [0.045, 0.05, 0.025], color: [50, 64, 65] }
    ];
    function fishHit(o, d) {
      let result = null;
      for (const part of body) {
        const local = o.map((x, j) => (x - part.c[j]) / part.r[j]),
          direction = d.map((x, j) => x / part.r[j]),
          h = G.sphereHit(local, direction, [0, 0, 0], 1);
        if (h && (!result || h.t < result.t)) {
          const normal = unit(h.point.map((x, j) => x / part.r[j]));
          result = { t: h.t, normal, color: part.color };
        }
      }
      return result;
    }
    for (let row = 0; row < height; row++)
      for (let col = 0; col < width; col++) {
        const sx = (((col + 0.5) * W) / width - W / 2) / focus,
          sy = -(((row + 0.5) * H) / height - (bounds.top + bounds.bottom) / 2) / focus;
        let dir = unit(forward.map((v, j) => v + sx * right[j] + sy * up[j])),
          origin = [...originCamera],
          inside = Math.hypot(...origin.map((x, j) => x - sim.center[j])) < sim.radius,
          rgb = null;
        for (let bounce = 0; bounce < 8; bounce++) {
          const boundary = G.sphereHit(origin, dir, sim.center, sim.radius),
            fish = p.mode ? null : fishHit(origin, dir);
          if (fish && (!boundary || fish.t < boundary.t)) {
            const shade = 0.5 + 0.5 * Math.max(0, dot(fish.normal, light));
            rgb = fish.color.map(x => x * shade);
            break;
          }
          if (!boundary) {
            if (dir[1] < -1e-8) {
              const t = -origin[1] / dir[1];
              if (t > 0) {
                const q = advance(origin, dir, t),
                  // 每個取樣點在地板上涵蓋的長度（斜看時拉長），用來做方框濾波的棋盤格。
                  footprint = ((t / focus) * (W / width)) / Math.max(0.05, -dir[1]),
                  shade = filteredChecker(q[0], q[2], footprint);
                rgb = [152, 175, 161].map((x, j) => x + ([186, 201, 185][j] - x) * shade);
                break;
              }
            }
            rgb = [156 + (row / height) * 40, 188 + (row / height) * 20, 202 - (row / height) * 10];
            break;
          }
          const result = G.bend(dir, boundary.normal, inside ? p.n : 1, inside ? 1 : p.n);
          dir = result.direction;
          origin = advance(boundary.point, dir, 1e-6);
          if (!result.tir) inside = !inside;
        }
        if (!rgb) rgb = [48, 66, 83];
        const offset = (row * width + col) * 4;
        for (let j = 0; j < 3; j++) raster.data[offset + j] = Math.max(0, Math.min(255, Math.round(rgb[j])));
        raster.data[offset + 3] = 255;
      }
    context.putImageData(raster, 0, 0);
    sphereRasterKey = key;
  }
  ctx.drawImage(sphereRaster, 0, 0, W, H);
  ctx.font = '12px system-ui';
  ctx.textAlign = 'left';
  ctx.strokeStyle = '#edf3e9';
  ctx.lineWidth = 3;
  const message = p.mode ? '內看外 · 深色為未連接球外的全反射方向' : '外看內 · 球面折射外觀 · n=' + p.n.toFixed(2),
    textY = sceneBounds().top + 18;
  ctx.strokeText(message, W <= 580 ? 64 : 20, textY);
  ctx.fillStyle = '#496c76';
  ctx.fillText(message, W <= 580 ? 64 : 20, textY);
  if (p.math) {
    ctx.fillStyle = '#edf3e9e6';
    ctx.fillRect(15, 175, 240, 80);
    ctx.fillStyle = '#486a74';
    ctx.font = '12px system-ui';
    ctx.textAlign = 'left';
    ctx.fillText('內視 r/R=' + p.viewer + '% · n=' + p.n.toFixed(2), 25, 195);
    ctx.fillText('最大入射 ' + s.maxIncidence.toFixed(1) + '° · 臨界 ' + s.criticalAngle.toFixed(1) + '°', 25, 218);
    ctx.fillText('全立體角首界面TIR ' + s.tirFraction.toFixed(1) + '%', 25, 241);
  }
}
