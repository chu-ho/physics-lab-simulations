'use strict';
// 棒和像若在同一處，頭怎麼擺都重疊；只要前後錯開，擺頭時兩者就會分開。
function drawOpticalParallax(s) {
  if (params.eyeView) {
    drawParallaxEye(s);
    return;
  }
  const sim = simulation,
    p = params,
    cy = sim.cy,
    sign = sim.sign,
    b = sim.clip,
    bench = 0.02,
    view = sim.sight(s.headZ),
    image = [sign * sim.v, cy, 0],
    marker = [sign * sim.marker, cy, 0],
    head = [sign * sim.D, cy, s.headZ],
    object = [-sim.u, cy, 0],
    hit = [0, cy, view.imageHitZ],
    tall = 0.8;
  kitBench([b.min[0] + 0.4, b.max[0] - 0.4], bench, 1, { width: 0.8 });
  segment([b.min[0], cy, 0], [b.max[0], cy, 0], '#5d7a80', 1.2, true);
  if (sim.mirror) {
    const bow = p.kind === 3 ? -0.05 : p.kind === 4 ? 0.05 : 0;
    kitPost(0, bench, cy - p.radius, 0);
    for (const q of [1, 0.75, 0.45])
      polygon(
        Array.from({ length: 28 }, (_, i) => [
          bow * p.radius * p.radius * q * q,
          cy + p.radius * q * Math.sin((i * TAU) / 28),
          p.radius * q * Math.cos((i * TAU) / 28)
        ]),
        'rgba(170,200,210,.35)',
        '#6d929c'
      );
    ring([bow * p.radius * p.radius, cy, 0], p.radius, 'yz', '#4f7884', 3);
  } else kitLens([0, cy, 0], p.radius, p.kind === 2 ? -0.13 : 0.17, { down: bench });
  // 物與像都是蠟燭；光路由火焰（物高取主軸）出發
  kitPost(object[0], bench, cy - tall, 0);
  kitCandle([object[0], cy - tall, 0], tall);
  label([object[0], cy + 0.25, 0], '物', '#a8402f', 12);
  if (p.showImage) {
    const m = (sim.real ? -1 : 1) * Math.min(1.6, Math.abs(sim.v / sim.u)) * tall;
    kitCandle([image[0], cy - m, 0], m, { ghost: true, color: '#8f4f8f' });
    label([image[0], cy + (sim.real ? -0.3 : 0.25), 0], sim.real ? '實像' : '虛像', '#7a3f7a', 12);
  }
  kitPost(marker[0], bench, cy - 0.4, 0);
  kitCylinder([marker[0], cy - 0.4, 0], marker, 0.03, '#2f8a5f', { sides: 8 });
  sphere(marker, 0.08, '#2f8a5f');
  label([marker[0], cy + 0.55, 0], '標示棒' + (p.align ? '（已對準）' : ''), '#23694a', 12);
  segment([head[0], cy, p.head - p.amplitude], [head[0], cy, p.head + p.amplitude], '#46565e', 2, true);
  kitEye(head, vector(marker, head), 0.26);
  label([head[0], cy + 0.45, head[2]], '眼睛左右移', '#24424d', 12);
  if (p.rays && view.imageVisible) {
    segment(object, hit, '#d99a1e', 2);
    segment(hit, head, '#9a5a9a', 2.4);
    if (!sim.real) segment(hit, image, '#9a5a9a', 1.4, true);
  }
  if (p.rays && view.markerVisible) segment(marker, head, '#2f8a5f', 2);
  const wide = 5.2,
    limit = (p.eyeFov / 2) * (Math.PI / 180),
    U = deg => 0.5 + (0.46 * Math.tan((deg * Math.PI) / 180)) / Math.tan(limit),
    corner = [(b.min[0] + b.max[0]) / 2 - wide / 2, 2 * cy + 0.15, -1.2];
  let state;
  if (!view.imageVisible) state = '從這裡看不到像';
  else if (!view.markerVisible) state = '標示棒在眼睛後面';
  else if (Math.abs(s.axialError) < 1e-8) state = '始終重疊：棒就在像的位置';
  else state = '棒在像的' + (s.axialError > 0 ? '後方' : '前方') + ' ' + format(Math.abs(s.axialError)) + ' m：會錯開';
  kitBoard(corner, wide, 2.1, '眼睛看到的', at => {
    const draw = (u, body) => {
      if (u > 0.02 && u < 0.98) body(u);
    };
    kitLine([at(0.5, 0.18), at(0.5, 0.96)], '#c5d0d0', 1.2, true);
    if (view.imageVisible)
      draw(U(view.imageAngle), u => {
        const flip = sim.real ? -1 : 1,
          y = v => 0.57 + flip * (v - 0.57);
        polygon(
          [at(u - 0.022, y(0.3)), at(u + 0.022, y(0.3)), at(u + 0.022, y(0.66)), at(u - 0.022, y(0.66))],
          '#9a5a9a'
        );
        kitDot(at(u, y(0.76)), 0.12, '#f09a35', '#c96f1a');
      });
    if (view.markerVisible)
      draw(U(view.markerAngle), u => {
        kitLine([at(u, 0.2), at(u, 0.56)], '#2f8a5f', 4);
        kitDot(at(u, 0.57), 0.08, '#2f8a5f');
      });
    label(at(0.5, 0.02), state, '#24424d', 12);
  });
}

function drawParallaxEye(s) {
  const sim = simulation,
    p = params,
    v = sim.sight(s.headZ),
    bounds = sceneBounds(),
    left = W * 0.08,
    right = W * 0.92,
    top = bounds.top + 15,
    bottom = bounds.bottom - 15,
    cx = W / 2,
    cy = (top + bottom) / 2,
    f = (right - left) / 2 / Math.tan((p.eyeFov * Math.PI) / 360),
    x = angle => cx + f * Math.tan((angle * Math.PI) / 180);
  ctx.fillStyle = '#dbe8e4';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#edf2e8';
  ctx.fillRect(left, top, right - left, bottom - top);
  ctx.strokeStyle = '#96aaa8';
  ctx.setLineDash([4, 4]);
  ctx.beginPath();
  ctx.moveTo(cx, top);
  ctx.lineTo(cx, bottom);
  ctx.moveTo(left, cy);
  ctx.lineTo(right, cy);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.save();
  ctx.beginPath();
  ctx.rect(left, top, right - left, bottom - top);
  ctx.clip();
  if (v.imageVisible) {
    // 蠟燭的像：實像倒立、虛像正立；火焰對準主軸
    const px = x(v.imageAngle),
      k = Math.min(70, (f * 0.8 * Math.min(1.6, Math.abs(sim.v / sim.u))) / Math.max(0.2, sim.D - sim.v)),
      flip = sim.real ? -1 : 1;
    ctx.fillStyle = 'rgba(154,90,154,.75)';
    ctx.fillRect(px - 0.13 * k, flip > 0 ? cy + 0.25 * k : cy - 1.35 * k, 0.26 * k, 1.1 * k);
    ctx.fillStyle = '#f09a35';
    ctx.beginPath();
    ctx.ellipse(px, cy, 0.14 * k, 0.25 * k, 0, 0, TAU);
    ctx.fill();
  }
  if (v.markerVisible) {
    const px = x(v.markerAngle),
      length = (f * sim.cy) / (sim.D - sim.marker);
    ctx.strokeStyle = '#2f8a5f';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(px, cy);
    ctx.lineTo(px, cy + length);
    ctx.stroke();
    ctx.fillStyle = '#2f8a5f';
    ctx.beginPath();
    ctx.arc(px, cy, 7, 0, TAU);
    ctx.fill();
  }
  ctx.restore();
  ctx.textAlign = 'left';
  ctx.font = '600 13px system-ui';
  ctx.fillStyle = '#24424d';
  ctx.fillText('眼睛看到的：紫＝蠟燭的像，綠＝標示棒', left + 8, top + 20);
  ctx.fillText(
    v.relativeAngle === null
      ? '像或標示棒目前看不到'
      : '兩者錯開 ' + format(v.relativeAngle) + '°，前後差 ' + format(s.axialError) + ' m',
    left + 8,
    bottom - 10
  );
}
