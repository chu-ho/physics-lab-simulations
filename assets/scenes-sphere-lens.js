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
  if (!p.mode) {
    // 球座與刻度尺
    kitRuler([0, 0.01, sim.radius + 0.4], 'x', -1.5, 1.5, 0.5, { width: 0.3, every: 1, show: Math.abs });
    label([0, sim.center[1] + sim.radius + 0.25, 0], '玻璃球 n＝' + p.n.toFixed(2), '#24424d', 13);
    drawSphereRays(p.n);
  } else drawInnerView(s, p);
}
// 平行光穿過球的剖面：每條光在兩個球面各折一次，近軸光會聚在離球心 nR／2(n−1) 處。
function drawSphereRays(n) {
  const w = 4.6,
    h = 2.9,
    bend = (d, normal, eta) => {
      const c = -(d[0] * normal[0] + d[1] * normal[1]),
        k = 1 - eta * eta * (1 - c * c);
      return k < 0 ? null : d.map((v, i) => eta * v + (eta * c - Math.sqrt(k)) * normal[i]);
    };
  kitBoard([1.95, 0.35, 0], w, h, '平行光穿過這顆球會怎樣？', at => {
    // 球心在板上 (0.27, 0.55)，半徑佔寬度 0.17
    const u = 0.17,
      P = (x, y) => at(0.27 + u * x, 0.55 + ((u * w) / h) * y),
      end = 4.1;
    kitLine([P(-1.5, 0), P(end, 0)], '#93a4a8', 1.2, true);
    polygon(
      Array.from({ length: 36 }, (_, i) => P(Math.cos((i * TAU) / 36), Math.sin((i * TAU) / 36))),
      'rgba(150,205,220,.45)',
      '#4f94a5'
    );
    for (const y of [-0.8, -0.55, -0.3, 0.3, 0.55, 0.8]) {
      const a = [-Math.sqrt(1 - y * y), y],
        d = bend([1, 0], a, 1 / n),
        reach = -2 * (a[0] * d[0] + a[1] * d[1]),
        b = a.map((v, i) => v + reach * d[i]),
        out = bend(
          d,
          b.map(v => -v),
          n
        ),
        pts = [[-1.5, y], a, b];
      if (out) {
        let k = (end - b[0]) / out[0];
        if (out[1]) k = Math.min(k, ((out[1] > 0 ? 1.35 : -1.35) - b[1]) / out[1]);
        pts.push(b.map((v, i) => v + k * out[i]));
      }
      kitLine(
        pts.map(q => P(...q)),
        Math.abs(y) > 0.7 ? '#c8543f' : Math.abs(y) > 0.4 ? '#d99a1e' : '#3f9270',
        1.9
      );
    }
    const focus = n > 1 ? n / (2 * (n - 1)) : Infinity;
    if (focus < end) kitDot(P(focus, 0), 0.05, '#24424d');
    label(
      at(0.5, 0.02),
      n === 1
        ? 'n＝1：光直直穿過，球像不存在'
        : '焦點離球心 ' + focus.toFixed(2) + ' 個半徑' + (focus < 1 ? '（在球內）' : ''),
      '#24424d',
      12
    );
  });
}
// 由球內往外看：旁邊用剖面圖說明最斜的光能不能出去。
function drawInnerView(s, p) {
  ctx.font = '600 13px system-ui';
  ctx.textAlign = 'left';
  ctx.strokeStyle = '#edf3e9';
  ctx.lineWidth = 3;
  const x = W <= 580 ? 64 : 20,
    y = sceneBounds().top + 18,
    text = '從玻璃球裡往外看：深色是光出不來的方向（全反射）';
  ctx.strokeText(text, x, y);
  ctx.fillStyle = '#24424d';
  ctx.fillText(text, x, y);
  kitInset(
    '現在站的位置',
    (at, w, h) => {
      const [cx, cy] = at(0.24, 0.42),
        r = 0.34 * h,
        q = (p.viewer / 100) * r,
        ok = s.maxIncidence <= s.criticalAngle;
      ctx.fillStyle = 'rgba(150,205,220,.45)';
      ctx.strokeStyle = '#4f94a5';
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, TAU);
      ctx.fill();
      ctx.stroke();
      kitStroke(
        [
          [cx + q, cy],
          [cx + q, cy - Math.sqrt(r * r - q * q)]
        ],
        ok ? '#3f9270' : '#c8543f',
        2
      );
      kitStroke(
        [
          [cx, cy],
          [cx + q, cy - Math.sqrt(r * r - q * q)]
        ],
        '#7d8d91',
        1,
        true
      );
      ctx.fillStyle = '#24424d';
      ctx.beginPath();
      ctx.arc(cx + q, cy, 4, 0, TAU);
      ctx.fill();
      ctx.font = '600 ' + (W < 600 ? 10 : 12) + 'px system-ui';
      const line = (v, words, color) => {
        ctx.fillStyle = color;
        ctx.fillText(words, at(0.46, v)[0], at(0.46, v)[1]);
      };
      line(0.66, '最斜的光 ' + s.maxIncidence.toFixed(1) + '°', '#24424d');
      line(0.48, '臨界角 ' + s.criticalAngle.toFixed(1) + '°', '#24424d');
      line(0.28, ok ? '每個方向都看得出去' : '有些方向全反射', ok ? '#2f7a5a' : '#a8402f');
      if (p.math) line(0.1, '全反射佔 ' + s.tirFraction.toFixed(1) + '% 的方向', '#24424d');
    },
    { width: 320, ratio: 0.46 }
  );
}
