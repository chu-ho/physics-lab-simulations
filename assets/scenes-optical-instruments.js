'use strict';
// 前一片鏡成的像，就是後一片鏡的物；兩片鏡的間距決定最後出來的光是不是平行的。
function drawOpticalInstruments(s) {
  const sim = simulation,
    p = params,
    S = sim.S,
    cy = sim.cy,
    b = sim.clip,
    pt = (x, y, z = 0) => [x * S, cy + y * S, z],
    [first, second] = sim.elements,
    r1 = Math.max(0.22, first.radius * S),
    r2 = Math.max(0.22, second.radius * S);
  segment([b.min[0], cy, 0], [b.max[0], cy, 0], '#5d7a80', 1.2, true);
  // 鏡筒剖面：只畫後半圈，露出裡面的光路
  const shell = (x0, x1, a, c, color) => {
    const rim = (x, r) =>
      Array.from({ length: 13 }, (_, i) => {
        const q = Math.PI / 2 + (Math.PI * i) / 12;
        return [x, cy + r * Math.sin(q), r * Math.cos(q)];
      });
    const A = rim(x0, a),
      B = rim(x1, c);
    for (let i = 0; i < 12; i++) kitFace([A[i], A[i + 1], B[i + 1], B[i]], color, false, true);
    for (const i of [0, 12]) kitLine([A[i], B[i]], '#33424a', 3.4);
    kitFlush();
  };
  const x2 = second.x * S;
  if ((p.mode === 0 || p.mode === 1) && x2 > 0.4) {
    const pad = 0.1,
      wide = r1 + pad,
      thin = r2 + pad;
    shell(0, x2 * 0.72, wide, wide, '#5f737c');
    shell(x2 * 0.72, x2 + 0.15, thin, thin, '#8b9da5');
  }
  if (p.mode === 1 && p.objectMode) {
    // 載物台
    const x = -sim.u * S - 0.06;
    kitBlock(kitFrame([0, 0, 0]), [x - 0.1, x], [cy - 0.9, cy + 0.9], [-0.7, 0.7], '#59666c');
  }
  if (p.mode === 2) {
    const at = kitFrame([0, 0, 0]),
      one = first.active ? [0, r1] : [x2, r2];
    kitCylinder([one[0], cy - one[1], 0], [one[0], Math.max(0, cy - one[1] - 1.6), 0], 0.12, kitPalette.darkWood);
    ring([one[0], cy, 0], one[1], 'yz', '#46565e', 5);
    if (at) kitFlush();
  }
  if (p.mode === 3) {
    // 眼球：第二片透鏡是水晶體，視網膜在後方
    const back = sim.retinaX * S,
      c = (x2 + back) / 2,
      R = (back - x2) / 2 + 0.05;
    kitFlush();
    polygon(
      Array.from({ length: 40 }, (_, i) => [
        c + R * Math.cos((i * TAU) / 40),
        cy + R * Math.sin((i * TAU) / 40),
        -0.02
      ]),
      '#f3ece2',
      '#a98f83'
    );
    kitFlush();
    kitArc([c, cy, 0], R, -0.75, 0.75, '#c8543f', 5);
    label([c, cy - R - 0.35, 0], '眼球', '#7a4a3f', 12);
    label([back + 0.35, cy + 0.12, 0], '視網膜', '#a8402f', 11);
  }
  for (const [j, e] of sim.elements.entries()) {
    const height = j ? r2 : r1,
      concave = j ? p.concave2 : p.concave1,
      name = p.mode === 3 ? (j ? '水晶體' : '眼鏡片') : p.mode === 2 ? '透鏡 ' + (j + 1) : j ? '目鏡' : '物鏡';
    if (e.active) kitLens([e.x * S, cy, 0], height, (concave ? -0.4 : 0.5) * Math.min(0.32, 0.3 * height));
    else ring([e.x * S, cy, 0], height, 'yz', '#a6aeac', 1);
    if (e.active)
      label(
        [e.x * S, cy + height + 0.35, 0],
        name + ' f＝' + format(e.f * 1000) + ' mm',
        j ? '#7a5fae' : '#2f6796',
        12
      );
  }
  function clipped(a, c) {
    let k = 1;
    for (let j = 0; j < 2; j++) {
      const lo = b.min[j] + 0.03,
        hi = b.max[j] - 0.03,
        delta = c[j] - a[j];
      if (delta > 0) k = Math.min(k, (hi - a[j]) / delta);
      else if (delta < 0) k = Math.min(k, (lo - a[j]) / delta);
    }
    return a.map((x, j) => x + (c[j] - x) * Math.max(0, k));
  }
  if (p.rays)
    for (let j = 0; j < sim.rays.length; j += 5) {
      const ray = sim.rays[j];
      let previous = pt(sim.startX, ray.initialY + ray.initialSlope * sim.startX);
      for (const [i, hit] of ray.hits.entries()) {
        const next = pt(hit.x, hit.y);
        segment(previous, clipped(previous, next), hit.pass ? (i ? '#3f9270' : '#d99a1e') : '#b5476f', 1.4);
        previous = next;
        if (!hit.pass) break;
      }
      if (!ray.passed) continue;
      if (!ray.hits.length) {
        const atZero = pt(0, ray.initialY);
        segment(previous, atZero, '#d99a1e', 1.4);
        previous = atZero;
      }
      const end = pt(sim.endX, ray.y + ray.slope * (sim.endX - ray.x));
      segment(previous, clipped(previous, end), '#c8543f', 1.6);
    }
  if (p.objectMode) {
    arrow(pt(-sim.u, 0), pt(-sim.u, sim.h), '#a8402f', '');
    label([-sim.u * S, cy - 0.35, 0], '物', '#a8402f', 12);
  } else label([sim.startX * S + 0.3, cy + r1 + 0.35, 0], '遠方來的平行光', '#8a5a10', 12);
  // 物鏡單獨成的像：目鏡把它當成物
  const f = first.f,
    middle = first.active && second.active ? (p.objectMode ? 1 / (1 / f - 1 / sim.u) : f) : NaN;
  if (
    p.images &&
    Number.isFinite(middle) &&
    Math.abs(middle * S) < 40 &&
    middle * S > b.min[0] &&
    middle * S < b.max[0]
  ) {
    const height = p.objectMode ? (-middle / sim.u) * sim.h : middle * Math.tan((p.angle * Math.PI) / 180);
    segment(pt(middle, -0.25 / S), pt(middle, 0.25 / S), '#2f8390', 2, true);
    if (Math.abs(height * S) > 0.04 && Math.abs(height * S) < r1)
      arrow(pt(middle, 0), pt(middle, height), '#2f8390', '');
    label([middle * S, cy - 0.45 - Math.max(0, -height * S), 0], '第一片鏡的像＝第二片的物', '#1f6570', 11);
  }
  if (p.images && sim.image) {
    const q = pt(sim.image.x, sim.image.y);
    if (q[0] >= b.min[0] && q[0] <= b.max[0] && q[1] >= b.min[1] && q[1] <= b.max[1]) {
      arrow(pt(sim.image.x, 0), q, '#8f4f8f', '');
      label(q, '最後的像', '#7a3f7a', 12);
    }
  }
  if (p.mode !== 3) kitEye([Math.max(sim.endX, second.x) * S + 0.3, cy, 0], [-1, 0, 0], 0.28);
  let caption;
  if (!sim.passed.length) caption = '沒有光通過';
  else if (p.mode === 3) caption = '落在視網膜上的光點寬 ' + (sim.retinaRms * 1e6).toFixed(1) + ' μm';
  else if (!p.objectMode)
    caption = sim.afocal
      ? '出射光平行，角度放大 ' + format(sim.angularMagnification) + ' 倍'
      : '出射光不平行，張開 ' + s.angleSpread.toFixed(2) + '°';
  else caption = '放大 ' + format(Math.abs(sim.angularMagnification)) + ' 倍（和放在 25 cm 處直接看相比）';
  const rows = [
    { name: '第一片 f', value: first.f * 1000, color: '#2f6796', text: format(first.f * 1000) + ' mm' },
    { name: '第二片 f', value: second.f * 1000, color: '#7a5fae', text: format(second.f * 1000) + ' mm' },
    {
      name: '兩個 f 相加',
      value: (first.f + second.f) * 1000,
      color: '#3f9270',
      text: format((first.f + second.f) * 1000) + ' mm'
    },
    { name: '兩片間距', value: p.separation, color: '#c8543f', text: format(p.separation) + ' mm' }
  ];
  kitBars([sim.boardX, sim.boardY, -0.6], sim.boardW, sim.boardW * 0.46, {
    title: ['望遠鏡', '顯微鏡', '放大鏡', '眼鏡與眼睛'][p.mode],
    max: Math.max(...rows.map(q => Math.abs(q.value)), 1),
    rows,
    caption
  });
}
