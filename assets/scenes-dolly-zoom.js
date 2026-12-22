'use strict';
function drawDollyZoom(s) {
  const sim = simulation,
    p = params,
    q = sim.optics(t);
  if (!p.view) {
    drawDollyFrame(q, s);
    return;
  }
  for (const r of sim.rings) ring([r.x, 2, 0], p.radius, 'yz', r.color, 6);
  box([-q.d, 2, 0], [0.45, 0.28, 0.35], '#638c9f');
  segment([-q.d, 2, 0], [sim.rings.at(-1).x + 1, 2, 0], '#7b969d', 1, true);
  label([-q.d, 2.6, 0], '攝影機 ' + s.focalMM.toFixed(1) + ' mm焦距', '#6c919b', 10);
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
      segment([-q.d, 2, 0], corners[j], '#b5945b', 1, true);
      segment(corners[j], corners[(j + 1) % 4], '#b5945b', 1);
    }
  }
  label(
    [(sim.bounds.min[0] + sim.bounds.max[0]) / 2, sim.bounds.max[1] - 0.3, 0],
    '距離 ' +
      s.distance.toFixed(2) +
      ' m · 焦距 ' +
      s.focalMM.toFixed(1) +
      ' mm · 主環像高 ' +
      s.subjectImageMM.toFixed(2) +
      ' mm',
    '#ad8b51',
    12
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
  ctx.restore();
  ctx.strokeStyle = '#89a29f';
  ctx.lineWidth = 1;
  ctx.strokeRect(left, top, frameW, frameH);
  ctx.font = '12px system-ui';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#577780';
  const title = ['只移動：主環大小會變', '移動＋變焦：主環像高固定', '只變焦：深度透視比例不變'][p.mode],
    titleX = W <= 580 ? 64 : left + 8;
  ctx.strokeStyle = '#e5f1efe0';
  ctx.lineWidth = 3;
  ctx.strokeText(title, titleX, top + 18);
  ctx.fillText(title, titleX, top + 18);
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
}
