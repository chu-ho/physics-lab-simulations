'use strict';
let eyeLensRaster = null,
  eyeLensKey = '',
  eyeLensSide = false;
// 透鏡要從另一側透過去看，面鏡要站在物體這一側看：切換元件時把視角轉到看得到像的那一側。
function drawEyeLens(s) {
  if (eyeLensSide !== simulation.mirror) {
    eyeLensSide = simulation.mirror;
    if (eyeLensSide === eye[0] > 0) {
      camera.yaw = -camera.yaw;
      render();
      return;
    }
  }
  const sim = simulation,
    p = params,
    G = Mechanics.ThinOptics,
    interactive = typeof pointers !== 'undefined' && pointers.size > 0,
    key = JSON.stringify([W, H, camera, p.kind, p.u, p.f, p.aperture, p.size, interactive]);
  if (key !== eyeLensKey) {
    const width = Math.min(interactive ? 200 : 480, Math.ceil(W / (interactive ? 5 : 2))),
      height = Math.min(interactive ? 140 : 340, Math.ceil(H / (interactive ? 5 : 2)));
    eyeLensRaster = document.createElement('canvas');
    eyeLensRaster.width = width;
    eyeLensRaster.height = height;
    const context = eyeLensRaster.getContext('2d'),
      raster = context.createImageData(width, height),
      bounds = sceneBounds(),
      unit = v => {
        const n = Math.hypot(...v);
        return v.map(x => x / n);
      },
      at = (o, d, t) => o.map((x, j) => x + t * d[j]);
    for (let row = 0; row < height; row++)
      for (let col = 0; col < width; col++) {
        const sx = (((col + 0.5) * W) / width - W / 2) / focal,
          sy = -(((row + 0.5) * H) / height - (bounds.top + bounds.bottom) / 2) / focal;
        let direction = unit(forward.map((v, j) => v + sx * right[j] + sy * up[j])),
          origin = [...eye],
          rgb = null;
        for (let step = 0; step < 2; step++) {
          const element = G.apertureHit(origin, direction, p.aperture);
          if (Math.abs(direction[0]) > 1e-9) {
            const t = (sim.objectX - origin[0]) / direction[0];
            if (t > 1e-7 && (!element || t < element.t)) {
              const point = at(origin, direction, t),
                color = G.symbol(point[1] - 2 + 0.6 * p.size, point[2], p.size);
              if (color) {
                rgb = color;
                break;
              }
            }
          }
          if (!element) {
            if (direction[1] < -1e-9) {
              const t = -origin[1] / direction[1];
              if (t > 0) {
                const q = at(origin, direction, t),
                  even = (Math.floor(q[0]) + Math.floor(q[2])) % 2 === 0,
                  contrast = Math.max(0, 1 - (t / focal) * (W / width));
                rgb = (even ? [186, 201, 185] : [152, 175, 161]).map(
                  (x, j) => [169, 188, 173][j] + (x - [169, 188, 173][j]) * contrast
                );
                break;
              }
            }
            rgb = [156 + (row / height) * 40, 188 + (row / height) * 20, 202 - (row / height) * 10];
            break;
          }
          if (element.r > p.aperture * 0.975) {
            rgb = [89, 133, 142];
            break;
          }
          if (sim.mirror && origin[0] > 0) {
            rgb = [126, 145, 147];
            break;
          }
          direction = G.transfer(direction, [element.point[1] - 2, element.point[2]], sim.f, sim.mirror);
          if (!direction) {
            rgb = [115, 140, 147];
            break;
          }
          origin = at(element.point, direction, 1e-6);
        }
        if (!rgb) rgb = [156, 188, 202];
        const offset = (row * width + col) * 4;
        for (let j = 0; j < 3; j++) raster.data[offset + j] = Math.round(rgb[j]);
        raster.data[offset + 3] = 255;
      }
    context.putImageData(raster, 0, 0);
    eyeLensKey = key;
  }
  ctx.drawImage(eyeLensRaster, 0, 0, W, H);
  const im = sim.image,
    names = ['凸透鏡', '凹透鏡', '透明板', '凹面鏡', '凸面鏡', '平面鏡'],
    behind = sim.mirror && eye[0] > 0;
  kitPost(0, 0, 2 - p.aperture);
  // 側面圖：眼睛看到的方向，就是由像（不是由物）發出的光。
  kitInset(
    '側面看：' + names[p.kind],
    (at, w) => {
      const far = Math.max(4, p.u + 0.6, Math.min(9, Math.abs(eye[0]))),
        k = (0.44 * w) / far,
        [cx, cy] = at(0.5, 0.46),
        P = (x, y) => [cx + k * x, cy - k * y],
        clampX = x => Math.max(-far, Math.min(far, x)),
        half = 0.6 * p.size,
        bar = (x, y, color, dashed) => {
          kitStroke([P(x, -y), P(x, y)], color, 3, dashed);
          const g = Math.sign(y) * Math.min(5, k * Math.abs(y)),
            q = P(x, y);
          kitStroke([[q[0] - 4, q[1] + g], q, [q[0] + 4, q[1] + g]], color, 3);
        },
        word = (x, y, text, color) => {
          ctx.fillStyle = color;
          ctx.textAlign = 'center';
          ctx.fillText(text, ...P(x, y));
        };
      ctx.font = '600 ' + (W < 600 ? 9 : 11) + 'px system-ui';
      kitStroke([P(-far, 0), P(far, 0)], '#a9b7ba', 1);
      kitStroke([P(0, -p.aperture), P(0, p.aperture)], sim.mirror ? '#4f7884' : '#5f93a0', 4);
      bar(sim.objectX, half, '#c98a1e');
      const base = Math.min(-0.5 - half, -0.9);
      word(sim.objectX, base, '物', '#8a5a10');
      if (im && Math.abs(im.x) <= far && Math.abs(half * im.magnification) < 0.4 * far) {
        bar(im.x, half * im.magnification, '#8f4f8f', true);
        word(im.x, base - 0.28 * (Math.abs(im.x - sim.objectX) < 1), im.real ? '實像' : '虛像', '#7a3f7a');
      }
      const e = P(clampX(eye[0]), 0);
      ctx.fillStyle = '#f4f1ea';
      ctx.strokeStyle = '#33464f';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(e[0], e[1], 6, 0, TAU);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#3f7fb5';
      ctx.beginPath();
      ctx.arc(e[0] - 3 * Math.sign(eye[0] || 1), e[1], 2.6, 0, TAU);
      ctx.fill();
      ctx.textAlign = 'left';
      ctx.fillStyle = '#24424d';
      ctx.fillText(
        im
          ? '像是物的 ' + im.magnification.toFixed(2) + ' 倍（' + (im.magnification < 0 ? '倒立' : '正立') + '）'
          : '出射光平行：像在無限遠',
        ...at(0.03, 0.06)
      );
    },
    { width: 340, ratio: 0.52 }
  );
  if (behind) {
    ctx.font = '600 13px system-ui';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#a8402f';
    ctx.fillText('現在站在鏡子背面，請轉到物體那一側', W <= 580 ? 64 : 20, sceneBounds().top + 18);
  }
  if (p.ghost && im) {
    const b = sim.bounds;
    if (im.x >= b.min[0] && im.x <= b.max[0] && im.y >= b.min[1] && im.y <= b.max[1])
      arrow(
        [im.x, 2 - 0.6 * p.size * im.magnification, 0],
        [im.x, 2 + 0.6 * p.size * im.magnification, 0],
        '#8f4f8f',
        '像的位置'
      );
  }
}
