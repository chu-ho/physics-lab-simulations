'use strict';
// 背景和主角的大小比只由攝影機的距離決定；變焦只是把整張畫面一起放大。
function drawDollyZoom(s) {
  const sim = simulation,
    p = params,
    q = sim.optics(t);
  if (!p.view) {
    drawDollyFrame(q, s);
    return;
  }
  const far = sim.rings.at(-1).x,
    at = kitFrame([-q.d, 2, 0]);
  kitSlab([sim.bounds.min[0], far + 1], [-2.2, 2.2], 0, '#c6d1bf', '#8fa08d');
  for (const z of [-0.45, 0.45]) segment([sim.bounds.min[0], 0.03, z], [-1, 0.03, z], '#5d6f75', 4);
  kitFlush();
  for (const r of sim.rings) {
    ring([r.x, 2, 0], p.radius, 'yz', r.color, 6);
    segment([r.x, 0, 0], [r.x, 2 - p.radius, 0], '#8a7a5a', 2);
  }
  drawDollyScenery((a, b, c, color) => polygon([a, b, ...c], color, kitShade('#7c8a90', 1)));
  kitPerson([0, 0, 0], { size: 1.7 / 1.7, yaw: Math.PI, color: '#b5566d' });
  // 軌道車上的攝影機；鏡頭長度隨焦距伸縮
  kitGroup([-q.d, 1.6, 0], () => {
    const floor = kitFrame([-q.d, 0, 0]);
    kitBlock(floor, [-0.5, 0.5], [0.18, 0.3], [-0.5, 0.5], kitPalette.dark);
    for (const x of [-0.35, 0.35]) for (const z of [-0.45, 0.45]) kitWheel(floor, x, 0.12, z, 0.12, q.d / 0.12, 0.08);
    kitCylinder([-q.d, 0.3, 0], [-q.d, 1.8, 0], 0.06, kitPalette.steel, { sides: 8 });
    kitBlock(at, [-0.55, 0], [-0.2, 0.2], [-0.16, 0.16], '#33424a');
    kitCylinder(at(0, 0), at(0.12 + 6 * q.f, 0), 0.14, '#55656d', { sides: 16, capColor: '#7fb0bd' });
  });
  segment([-q.d, 2, 0], [far + 1, 2, 0], '#5d7a80', 1.2, true);
  label([-q.d, 2.5, 0], '焦距 ' + s.focalMM.toFixed(0) + ' mm', '#24424d', 12);
  kitDimension([-q.d, 0.05, 1.6], [0, 0.05, 1.6], [0, 0, 0.14], '離主角 ' + s.distance.toFixed(2) + ' m');
  if (p.frustum) {
    const halfY = (q.d * sim.sensorHeight) / (2 * q.v),
      halfZ = (q.d * sim.sensorWidth) / (2 * q.v),
      corners = [
        [0, 2 - halfY, -halfZ],
        [0, 2 + halfY, -halfZ],
        [0, 2 + halfY, halfZ],
        [0, 2 - halfY, halfZ]
      ];
    for (let j = 0; j < 4; j++) {
      segment([-q.d, 2, 0], corners[j], '#b5853a', 1.3, true);
      segment(corners[j], corners[(j + 1) % 4], '#b5853a', 2);
    }
  }
  drawDollyBars(s);
}
// 兩側的房子：越遠的房子在畫面裡越小，攝影機後退時縮小得比主角慢。
function drawDollyScenery(face) {
  const colors = ['#c98f6b', '#8fa9b8', '#c9b07a', '#9db08a'];
  for (let i = 3; i >= 0; i--) {
    const x = 3 + 3.2 * i;
    for (const side of [-1, 1]) {
      const z = side * 3.1,
        inner = side * 2.3,
        h = 2.2 + 0.7 * ((i * 2 + (side > 0 ? 1 : 0)) % 3),
        base = colors[(i + (side > 0 ? 2 : 0)) % 4];
      face(
        [x, 0, inner],
        [x + 1.8, 0, inner],
        [
          [x + 1.8, h, inner],
          [x, h, inner]
        ],
        kitShade(base, 0.8)
      );
      face(
        [x, 0, inner],
        [x, 0, z + side * 0.6],
        [
          [x, h, z + side * 0.6],
          [x, h, inner]
        ],
        kitShade(base, 1)
      );
      for (let k = 0.5; k + 0.4 < h; k += 0.75)
        face(
          [x - 0.01, k, z - 0.12],
          [x - 0.01, k, z + 0.28],
          [
            [x - 0.01, k + 0.4, z + 0.28],
            [x - 0.01, k + 0.4, z - 0.12]
          ],
          '#e8eff0'
        );
    }
  }
}
// 主角與最遠背景在底片上的大小，兩種視圖都看得到。
function drawDollyBars(s) {
  kitInset(
    '在底片上的大小',
    (at, w) => {
      const max = simulation.imageMax * 1.05;
      [
        ['主環', s.subjectImageMM, '#c79a46'],
        ['最遠的環', s.backgroundImageMM, '#8f4f8f']
      ].forEach(([name, value, color], i) => {
        const [x, y] = at(0.25, 0.58 - 0.24 * i);
        ctx.fillStyle = '#e6ece9';
        ctx.fillRect(x, y, 0.5 * w, 12);
        ctx.fillStyle = color;
        ctx.fillRect(x, y, (0.5 * w * value) / max, 12);
        ctx.font = '600 ' + (W < 600 ? 9 : 11) + 'px system-ui';
        ctx.fillText(name, at(0.03, 0)[0], y + 11);
        ctx.fillText(value.toFixed(1) + ' mm', x + 0.52 * w, y + 11);
      });
      ctx.fillStyle = '#24424d';
      ctx.fillText('背景是主角的 ' + (100 * s.backgroundRelative).toFixed(0) + '%', ...at(0.03, 0.07));
    },
    { width: 230, ratio: 0.46 }
  );
}
function drawDollyFrame(q, s) {
  const sim = simulation,
    p = params,
    bounds = sceneBounds(),
    availableH = bounds.bottom - bounds.top,
    frameH = Math.min(availableH, (W * 0.88) / 1.5),
    frameW = frameH * 1.5,
    left = (W - frameW) / 2,
    right = left + frameW,
    top = (bounds.top + bounds.bottom - frameH) / 2,
    bottom = top + frameH,
    cx = W / 2,
    cy = (top + bottom) / 2,
    F = (frameH * q.v) / sim.sensorHeight;
  ctx.fillStyle = '#dce7e0';
  ctx.fillRect(0, 0, W, H);
  ctx.save();
  ctx.beginPath();
  ctx.rect(left, top, frameW, frameH);
  ctx.clip();
  const gradient = ctx.createLinearGradient(0, top, 0, bottom);
  gradient.addColorStop(0, '#a0bdcb');
  gradient.addColorStop(1, '#dce7d6');
  ctx.fillStyle = gradient;
  ctx.fillRect(left, top, frameW, frameH);
  function point(x, y, z) {
    const depth = x + q.d;
    if (depth <= 0.01) return null;
    return { x: cx + (F * z) / depth, y: cy - (F * (y - 2)) / depth };
  }
  for (let x = sim.rings.at(-1).x + 10; x > -q.d + 0.2; x -= 0.5)
    for (let z = -8; z < 8; z++) {
      const points = [
        [x, 0, z],
        [x + 0.5, 0, z],
        [x + 0.5, 0, z + 1],
        [x, 0, z + 1]
      ].map(a => point(...a));
      if (points.some(a => !a)) continue;
      ctx.fillStyle = (Math.floor(x * 2) + z) % 2 ? '#afc0b0' : '#ccd6c1';
      ctx.beginPath();
      points.forEach((a, j) => (j ? ctx.lineTo(a.x, a.y) : ctx.moveTo(a.x, a.y)));
      ctx.closePath();
      ctx.fill();
    }
  const face = (a, b, rest, color) => {
    const pts = [a, b, ...rest].map(v => point(...v));
    if (pts.some(v => !v)) return;
    ctx.fillStyle = color;
    ctx.beginPath();
    pts.forEach((v, j) => (j ? ctx.lineTo(v.x, v.y) : ctx.moveTo(v.x, v.y)));
    ctx.closePath();
    ctx.fill();
  };
  drawDollyScenery(face);
  for (let j = sim.rings.length - 1; j >= 0; j--) {
    const ring = sim.rings[j],
      depth = ring.x + q.d,
      radius = (F * p.radius) / depth,
      width = Math.max(1, (F * 0.07) / depth);
    ctx.lineWidth = width;
    ctx.strokeStyle = ring.color;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, TAU);
    ctx.stroke();
    ctx.lineWidth = width * 0.17;
    ctx.strokeStyle = '#f3ebc06b';
    ctx.beginPath();
    ctx.arc(cx - width * 0.12, cy - width * 0.12, radius, Math.PI, Math.PI * 1.8);
    ctx.stroke();
  }
  // 站在主環中央的主角（橢圓頭，身高 1.7 m）
  const body = (y0, y1, w0, w1, color) =>
    face(
      [0, y0, -w0],
      [0, y0, w0],
      [
        [0, y1, w1],
        [0, y1, -w1]
      ],
      color
    );
  body(0, 0.8, 0.15, 0.17, '#3e4d63');
  body(0.8, 1.38, 0.2, 0.24, '#b5566d');
  const crown = point(0, 1.55, 0);
  if (crown) {
    ctx.fillStyle = '#e0ac84';
    ctx.beginPath();
    ctx.ellipse(crown.x, crown.y, (0.11 * F) / q.d, (0.15 * F) / q.d, 0, 0, TAU);
    ctx.fill();
  }
  ctx.restore();
  ctx.strokeStyle = '#89a29f';
  ctx.lineWidth = 1;
  ctx.strokeRect(left, top, frameW, frameH);
  ctx.font = '12px system-ui';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#577780';
  const title = ['只移動：主角和背景一起變', '移動＋變焦：主角不變，背景改變', '只變焦：主角和背景同比例放大'][p.mode],
    titleX = W <= 580 ? 64 : left + 8;
  ctx.strokeStyle = '#e5f1efe0';
  ctx.lineWidth = 3;
  ctx.strokeText(title, titleX, top + 18);
  ctx.fillText(title, titleX, top + 18);
  if (W >= 600)
    ctx.fillText(
      'd=' +
        s.distance.toFixed(2) +
        'm　f=' +
        s.focalMM.toFixed(1) +
        'mm　主環像高=' +
        s.subjectImageMM.toFixed(2) +
        'mm',
      left,
      bottom - 8
    );
  drawDollyBars(s);
}
