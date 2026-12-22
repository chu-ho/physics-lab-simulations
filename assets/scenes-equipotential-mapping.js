'use strict';
// 等電位線描繪：水平導電紙、電極、電池、參考探針與手動探針（可直接拖曳），
// 以及中央零點的指針式檢流計；紙面 1 cm = 0.4 格。
// 檢流計指針用真實時間的欠阻尼擺動追上新讀數，超出量程時頂在止擋上；
// 指針歸零時在紙上描點（像用筆記下零點），參考點、電極或電壓改變時清除。
let equipotentialNeedle = null;
let equipotentialMarks = { key: '', points: [] };
const EQUIPOTENTIAL_STOP = (54 * Math.PI) / 180,
  EQUIPOTENTIAL_FULL = (48 * Math.PI) / 180;
function equipotentialNeedleAngle(target) {
  const now = (typeof performance !== 'undefined' ? performance.now() : Date.now()) / 1000,
    clampStop = a => Math.max(-EQUIPOTENTIAL_STOP, Math.min(EQUIPOTENTIAL_STOP, a));
  if (!equipotentialNeedle) {
    equipotentialNeedle = { angle: clampStop(target), vel: 0, last: now };
    return equipotentialNeedle.angle;
  }
  const n = equipotentialNeedle,
    omega = 2 * Math.PI * 1.4,
    zeta = 0.32;
  let dt = Math.min(0.06, Math.max(0, now - n.last));
  n.last = now;
  while (dt > 1e-6) {
    const h = Math.min(dt, 1 / 240);
    n.vel += (-omega * omega * (n.angle - target) - 2 * zeta * omega * n.vel) * h;
    n.angle += n.vel * h;
    // 止擋：撞到就停住（非彈性），不會穿過
    if (Math.abs(n.angle) > EQUIPOTENTIAL_STOP) {
      n.angle = Math.sign(n.angle) * EQUIPOTENTIAL_STOP;
      if (n.vel * n.angle > 0) n.vel = 0;
    }
    dt -= h;
  }
  const settled = Math.abs(n.vel) < 1e-3 && Math.abs(n.angle - clampStop(target)) < 1e-3;
  if (settled) {
    n.angle = clampStop(target);
    n.vel = 0;
  } else if (typeof dirty !== 'undefined') dirty = true;
  return n.angle;
}
function drawEquipotentialMapping(s) {
  const p = params,
    sim = simulation,
    k = 0.4,
    { HALF_W, HALF_H } = sim.paper,
    at3 = (x, y, h = 0) => [k * x, h, -k * y];
  // 紙面：2 cm 方格
  for (let x = -HALF_W; x < HALF_W; x += 2)
    for (let y = -HALF_H; y < HALF_H; y += 2)
      polygon(
        [at3(x, y, -0.01), at3(x + 2, y, -0.01), at3(x + 2, y + 2, -0.01), at3(x, y + 2, -0.01)],
        '#f3f1e8',
        '#ddd8c4'
      );
  // 紙面先畫（同地板的做法），紙上的線、點與電極一律畫在紙之上
  primitives.sort((a, b) => b.depth - a.depth);
  for (const item of primitives) item.paint();
  primitives = [];
  // 電極
  const metal = v => (v ? '#c9744f' : '#5f88b3');
  for (const shape of sim.shapes) {
    if (shape.type === 'disk') {
      const pts = [];
      for (let i = 0; i < 20; i++) {
        const a = (2 * Math.PI * i) / 20;
        pts.push(at3(shape.x + shape.r * Math.cos(a), shape.y + shape.r * Math.sin(a), 0.03));
      }
      polygon(pts, metal(shape.v), '#3d4a50');
    } else if (shape.type === 'bar') {
      polygon(
        [
          at3(shape.x - 0.3, shape.y0, 0.03),
          at3(shape.x + 0.3, shape.y0, 0.03),
          at3(shape.x + 0.3, shape.y1, 0.03),
          at3(shape.x - 0.3, shape.y1, 0.03)
        ],
        metal(shape.v),
        '#3d4a50'
      );
    } else {
      for (let i = 0; i < 48; i++) {
        const a = (2 * Math.PI * i) / 48,
          b = (2 * Math.PI * (i + 1)) / 48;
        segment(
          at3(shape.r * Math.cos(a), shape.r * Math.sin(a), 0.03),
          at3(shape.r * Math.cos(b), shape.r * Math.sin(b), 0.03),
          metal(0),
          4
        );
      }
    }
  }
  // 電池與導線（紙外前方）
  const plus = sim.shapes.find(q => q.v === 1),
    minus = sim.shapes.find(q => q.v === 0),
    anchor = q => (q.type === 'ring' ? [q.r, 0] : q.type === 'bar' ? [q.x, q.y0] : [q.x, q.y]),
    battery = at3(0, -HALF_H - 3.2, 0.3);
  box(battery, [1.6, 0.5, 0.6], '#3f5560');
  label([battery[0], battery[1] + 0.6, battery[2]], '電池 ' + p.V0 + ' V', '#2f4650', 12);
  const [px, py] = anchor(plus),
    [mx, my] = anchor(minus);
  segment([battery[0] - 0.8, battery[1], battery[2]], at3(px, py, 0.05), '#c9744f', 1.6);
  segment([battery[0] + 0.8, battery[1], battery[2]], at3(mx, my, 0.05), '#5f88b3', 1.6);
  label([battery[0] - 1.1, battery[1] + 0.2, battery[2]], '+', '#a2522e', 14);
  label([battery[0] + 1.1, battery[1] + 0.2, battery[2]], '−', '#3d6a96', 14);
  // 理論等位線、通過參考點的等位線與電力線
  if (p.theory) for (const seg of sim.theory) segment(at3(...seg.a, 0.02), at3(...seg.b, 0.02), '#b8606e', 1.1);
  if (p.refLine)
    for (const seg of sim.refLine) segment(at3(...seg.a, 0.025), at3(...seg.b, 0.025), '#3b8a5c', 1.4, true);
  if (p.fieldLines)
    for (const line of sim.lines) {
      for (let i = 1; i < line.length; i++) segment(at3(...line[i - 1], 0.02), at3(...line[i], 0.02), '#b18e4e', 1);
      if (line.length > 10) {
        const m = Math.floor(line.length / 2);
        arrow(at3(...line[m], 0.02), at3(...line[m + 2], 0.02), '#b18e4e', '');
      }
    }
  // 檢流計讀數與歸零描點
  const range = sim.range,
    nulled = Math.abs(s.galv) <= Math.max(0.002, 0.02 * range),
    key = [p.config, p.V0, p.refX, p.refY].join('|');
  if (equipotentialMarks.key !== key) equipotentialMarks = { key, points: [] };
  if (nulled && !equipotentialMarks.points.some(q => Math.hypot(q[0] - p.probeX, q[1] - p.probeY) < 0.5))
    equipotentialMarks.points.push([p.probeX, p.probeY]);
  if (p.marks) for (const [x, y] of equipotentialMarks.points) sphere(at3(x, y, 0.05), 0.07, '#1f2a30');
  // 探針：金屬針尖＋絕緣握柄＋頂端握把（可拖曳）
  const REF = '#3b8a5c',
    PROBE = '#3f6f8f',
    HEAD = 1.15;
  const pin = (x, y, color, text) => {
    segment(at3(x, y, 0), at3(x, y, 0.28), '#8d999e', 2);
    segment(at3(x, y, 0.28), at3(x, y, HEAD - 0.05), color, 5);
    sphere(at3(x, y, HEAD), 0.12, color);
    polygon(
      Array.from({ length: 12 }, (_, i) => {
        const a = (2 * Math.PI * i) / 12;
        return at3(x + 0.35 * Math.cos(a), y + 0.35 * Math.sin(a), 0.012);
      }),
      'rgba(40,60,70,0.10)',
      'rgba(40,60,70,0)'
    );
    label(at3(x, y, HEAD + 0.38), text, color, 11);
  };
  pin(p.refX, p.refY, REF, '參考 ' + s.refV.toFixed(2) + ' V');
  pin(p.probeX, p.probeY, nulled ? '#1f8a4c' : PROBE, (nulled ? '歸零 ' : '手動 ') + s.probeV.toFixed(2) + ' V');
  // 檢流計：桌上型指針表，錶面向後傾斜，位於紙的後方
  const tilt = (28 * Math.PI) / 180,
    zFront = -k * HALF_H - 1.5,
    faceH = 3.0,
    halfW = 2.9,
    baseY = 0.3,
    up = [0, Math.cos(tilt), -Math.sin(tilt)],
    normal = [0, Math.sin(tilt), Math.cos(tilt)],
    face = (a, b, lift = 0) => [a, baseY + b * up[1] + lift * normal[1], zFront + b * up[2] + lift * normal[2]],
    topY = baseY + faceH * up[1],
    zTop = zFront + faceH * up[2],
    zBack = zTop - 0.35,
    CASE = '#34444c',
    EDGE = '#22303a';
  // 外殼（楔形）：前下緣、頂、背、兩側
  polygon(
    [
      [-halfW, 0, zFront],
      [halfW, 0, zFront],
      [halfW, baseY, zFront],
      [-halfW, baseY, zFront]
    ],
    CASE,
    EDGE
  );
  polygon(
    [
      [-halfW, topY, zTop],
      [halfW, topY, zTop],
      [halfW, topY, zBack],
      [-halfW, topY, zBack]
    ],
    '#4a5c65',
    EDGE
  );
  polygon(
    [
      [-halfW, 0, zBack],
      [halfW, 0, zBack],
      [halfW, topY, zBack],
      [-halfW, topY, zBack]
    ],
    CASE,
    EDGE
  );
  for (const sx of [-halfW, halfW])
    polygon(
      [
        [sx, 0, zFront],
        [sx, baseY, zFront],
        [sx, topY, zTop],
        [sx, topY, zBack],
        [sx, 0, zBack]
      ],
      '#3d4f58',
      EDGE
    );
  polygon([face(-halfW, 0), face(halfW, 0), face(halfW, faceH), face(-halfW, faceH)], '#2c3a41', EDGE);
  primitives.sort((a, b) => b.depth - a.depth);
  for (const item of primitives) item.paint();
  primitives = [];
  // 錶面（米白）與刻度弧
  const inset = 0.16;
  polygon(
    [
      face(-halfW + inset, inset, 0.01),
      face(halfW - inset, inset, 0.01),
      face(halfW - inset, faceH - inset, 0.01),
      face(-halfW + inset, faceH - inset, 0.01)
    ],
    '#f7f3e6',
    '#9aa6aa'
  );
  primitives.sort((a, b) => b.depth - a.depth);
  for (const item of primitives) item.paint();
  primitives = [];
  const pivot = 0.5,
    R = 1.85,
    onArc = (theta, r, lift = 0.02) => face(r * Math.sin(theta), pivot + r * Math.cos(theta), lift),
    fs = range,
    unitLabel = fs < 1 ? 'mV' : 'V',
    show = v => (fs < 1 ? Math.round(v * 1000) : +v.toFixed(2)) + '';
  // 超量程警示區（止擋外側的紅色小段）與主刻度弧
  for (let i = 0; i < 40; i++) {
    const a = -EQUIPOTENTIAL_FULL + (2 * EQUIPOTENTIAL_FULL * i) / 40,
      b = -EQUIPOTENTIAL_FULL + (2 * EQUIPOTENTIAL_FULL * (i + 1)) / 40;
    segment(onArc(a, R), onArc(b, R), '#33424a', 1.4);
  }
  for (const side of [-1, 1])
    segment(onArc(side * EQUIPOTENTIAL_FULL, R), onArc(side * EQUIPOTENTIAL_STOP, R), '#c8453a', 2.4);
  for (let i = -10; i <= 10; i++) {
    const theta = (i / 10) * EQUIPOTENTIAL_FULL,
      major = i % 5 === 0;
    segment(onArc(theta, R), onArc(theta, R + (major ? 0.22 : 0.12)), '#33424a', major ? 1.6 : 0.9);
    if (major)
      label(onArc(theta, R + 0.42), i === 0 ? '0' : (i > 0 ? '+' : '−') + show(Math.abs((i / 10) * fs)), '#2a383f', 11);
  }
  label(face(-halfW + 0.55, 0.42, 0.02), 'G', '#2a383f', 16);
  label(face(halfW - 1.0, 0.4, 0.02), '量程 ±' + show(fs) + ' ' + unitLabel, '#56656b', 10);
  // 止擋銷
  for (const side of [-1, 1]) sphere(onArc(side * EQUIPOTENTIAL_STOP, R + 0.06, 0.06), 0.045, '#6b777c');
  // 指針（欠阻尼擺到讀數；超量程頂在止擋）
  const targetAngle = (s.galv / fs) * EQUIPOTENTIAL_FULL,
    needle = equipotentialNeedleAngle(targetAngle),
    pegged = Math.abs(needle) >= EQUIPOTENTIAL_STOP - 1e-6;
  segment(onArc(needle + Math.PI, 0.22, 0.05), onArc(needle, R + 0.16, 0.05), '#b02e26', 2.2);
  sphere(face(0, pivot, 0.06), 0.09, '#1f2a30');
  // 端子與導線：紅（+）接手動探針、黑（−）接參考探針
  const terminal = side => [side * 2.1, baseY + 0.12, zFront + 0.04];
  for (const [side, color, text] of [
    [-1, '#1f2a30', '−'],
    [1, '#c8453a', '+']
  ]) {
    const q = terminal(side);
    sphere(q, 0.1, color);
    label([q[0] + side * 0.32, q[1] + 0.05, q[2] + 0.1], text, color, 13);
  }
  const wire = (from, to, color) => {
    const mid = [(from[0] + to[0]) / 2, Math.max(from[1], to[1]) + 0.55, (from[2] + to[2]) / 2];
    let prev = from;
    for (let i = 1; i <= 16; i++) {
      const u = i / 16,
        q = [0, 1, 2].map(j => (1 - u) * (1 - u) * from[j] + 2 * u * (1 - u) * mid[j] + u * u * to[j]);
      segment(prev, q, color, 1.3);
      prev = q;
    }
  };
  wire(at3(p.refX, p.refY, HEAD), terminal(-1), REF);
  wire(at3(p.probeX, p.probeY, HEAD), terminal(1), PROBE);
  // 讀數標籤
  const reading =
    (pegged ? (s.galv > 0 ? '超出量程 ▶ ' : '◀ 超出量程 ') : nulled ? '指針歸零 · ' : '') +
    'ΔV = ' +
    (fs < 1 ? (s.galv * 1000).toFixed(0) + ' mV' : s.galv.toFixed(2) + ' V');
  label([0, topY + 0.45, zTop], '檢流計 ' + reading, pegged ? '#b0322a' : nulled ? '#1f7a45' : '#2f4650', 12);
  label(
    at3(0, -HALF_H - 1.2, 0),
    sim.configName + ' · 已描 ' + equipotentialMarks.points.length + ' 點 · 拖曳探針找出檢流計歸零的位置',
    '#365464',
    12
  );
}
