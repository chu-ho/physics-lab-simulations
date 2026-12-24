'use strict';
// 共用的實驗器材零件：滑車、汽車、人、桌子、直尺、滑輪、槽碼、支架，以及畫在場景裡的記錄板。
// 每個零件先收進 kitGroup，內部自行排序後當成一件物體，相鄰零件的面才不會互相穿插。
const kitPalette = {
  wood: '#d8b27c',
  darkWood: '#a77f4e',
  steel: '#a9b6bc',
  dark: '#46565e',
  brass: '#c79a46',
  red: '#c8543f',
  blue: '#3f7fb5',
  green: '#3f9270',
  board: '#fbfcf8'
};
function kitShade(hex, k) {
  const n = parseInt(hex.slice(1, 7), 16);
  return (
    'rgb(' +
    [n >> 16, (n >> 8) & 255, n & 255].map(v => Math.round(k <= 1 ? v * k : v + (255 - v) * (k - 1))).join() +
    ')'
  );
}
// 先把目前累積的底面畫完，之後的物體一律疊在上面。
function kitFlush() {
  primitives.sort((a, b) => b.depth - a.depth);
  for (const item of primitives) item.paint();
  primitives = [];
}
// fn 內畫的面自成一組，以 center 的遠近和其他物體排序；文字與箭頭符號仍留在最上層。
// ordered：同一平面沒有遠近可排（記錄板），依呼叫順序疊放。
function kitGroup(center, fn, ordered = false) {
  const outer = primitives;
  primitives = [];
  fn();
  const own = primitives,
    text = own.filter(q => q.depth < scale * 1e-4),
    parts = own.filter(q => q.depth >= scale * 1e-4);
  primitives = outer;
  primitives.push(...text);
  const c = project(center);
  if (!c || !parts.length) return;
  if (!ordered) parts.sort((a, b) => b.depth - a.depth);
  primitives.push({
    depth: c.d,
    paint: () => {
      for (const q of parts) q.paint();
    }
  });
}
// 區域座標：origin 為原點，tilt 繞 z 軸、yaw 繞 y 軸、bank 繞物體前進軸；回傳 (x,y,z) → 場景座標。
function kitFrame(origin, { tilt = 0, yaw = 0, bank = 0, size = 1 } = {}) {
  const ct = Math.cos(tilt),
    st = Math.sin(tilt),
    cy = Math.cos(yaw),
    sy = Math.sin(yaw),
    cb = Math.cos(bank),
    sb = Math.sin(bank);
  return (x, y, z = 0) => {
    x *= size;
    const Y = (y * cb - z * sb) * size,
      Z = (y * sb + z * cb) * size,
      X = x * ct - Y * st;
    return [origin[0] + X * cy + Z * sy, origin[1] + x * st + Y * ct, origin[2] - X * sy + Z * cy];
  };
}
const kitLight = norm([-0.35, 0.85, 0.55]);
// 依面的方向上明暗；背向鏡頭的面不畫。
function kitFace(points, color, edge = true, twoSided = false) {
  let n = [0, 0, 0];
  for (let i = 0; i < points.length; i++) {
    const a = points[i],
      b = points[(i + 1) % points.length];
    n[0] += (a[1] - b[1]) * (a[2] + b[2]);
    n[1] += (a[2] - b[2]) * (a[0] + b[0]);
    n[2] += (a[0] - b[0]) * (a[1] + b[1]);
  }
  n = norm(n);
  if (dot(n, vector(eye, points[0])) < 0) {
    if (!twoSided) return;
    n = n.map(v => -v);
  }
  const k = 0.62 + 0.5 * Math.max(0, dot(n, kitLight)),
    fill = kitShade(color, k);
  polygon(points, fill, edge ? kitShade(color, k * 0.62) : fill);
}
// 把 x–y 輪廓（逆時針）沿 z 由 z0 拉到 z1。
function kitExtrude(at, outline, z0, z1, color, edge = true) {
  kitFace(
    outline.map(([x, y]) => at(x, y, z1)),
    color,
    edge
  );
  kitFace(outline.map(([x, y]) => at(x, y, z0)).reverse(), color, edge);
  outline.forEach(([x, y], i) => {
    const [X, Y] = outline[(i + 1) % outline.length];
    kitFace([at(x, y, z0), at(X, Y, z0), at(X, Y, z1), at(x, y, z1)], color, edge);
  });
}
function kitBlock(at, [x0, x1], [y0, y1], [z0, z1], color, edge = true) {
  kitExtrude(
    at,
    [
      [x0, y0],
      [x1, y0],
      [x1, y1],
      [x0, y1]
    ],
    z0,
    z1,
    color,
    edge
  );
}
// 軸線由 a 到 b 的圓柱；b 端半徑可不同（錐、槽碼、噴嘴）。
function kitCylinder(a, b, r, color, { r2 = r, sides = 18, caps = true, capColor = color } = {}) {
  const axis = norm(vector(b, a)),
    u = norm(cross(axis, Math.abs(axis[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0])),
    v = cross(axis, u),
    rim = (c, R) =>
      Array.from({ length: sides }, (_, i) => {
        const q = (i * TAU) / sides;
        return c.map((x, j) => x + R * (u[j] * Math.cos(q) + v[j] * Math.sin(q)));
      }),
    A = rim(a, r),
    B = rim(b, r2);
  for (let i = 0; i < sides; i++) {
    const j = (i + 1) % sides;
    kitFace(r2 > 1e-6 ? [A[i], A[j], B[j], B[i]] : [A[i], A[j], b], color, false);
  }
  if (!caps) return;
  if (r2 > 1e-6) kitFace(B, capColor);
  if (r > 1e-6) kitFace(A.slice().reverse(), capColor);
}
// 折線或曲線一次畫完。
function kitLine(points, color, width = 2, dashed = false) {
  const pts = points.map(project).filter(Boolean);
  if (pts.length < 2) return;
  primitives.push({
    depth: pts.reduce((s, q) => s + q.d, 0) / pts.length - 0.0002 * scale,
    paint: () => {
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.lineJoin = 'round';
      ctx.setLineDash(dashed ? [6, 5] : []);
      ctx.beginPath();
      pts.forEach((q, i) => (i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y)));
      ctx.stroke();
      ctx.setLineDash([]);
    }
  });
}
function kitArc(center, r, from, to, color, width = 1.5, dashed = false, n = 28) {
  kitLine(
    Array.from({ length: n + 1 }, (_, i) => {
      const a = from + ((to - from) * i) / n;
      return [center[0] + r * Math.cos(a), center[1] + r * Math.sin(a), center[2]];
    }),
    color,
    width,
    dashed
  );
}
// 沿 axis（'x' 水平或 'y' 鉛直）的直尺：from 到 to，每 step 一格。
function kitRuler(
  origin,
  axis,
  from,
  to,
  step,
  { width = 0.5, unit = 'm', color = '#f1e3b4', every = 1, size = 10, show = v => v } = {}
) {
  const at = (s, w) =>
    axis === 'y' ? [origin[0] + w, origin[1] + s, origin[2]] : [origin[0] + s, origin[1], origin[2] + w];
  kitGroup(at((from + to) / 2, width / 2), () => {
    polygon([at(from, 0), at(to, 0), at(to, width), at(from, width)], color, '#9b8650');
    const first = Math.ceil(from / step - 1e-9),
      last = Math.floor(to / step + 1e-9);
    for (let i = first; i <= last; i++) {
      const major = i % every === 0;
      segment(at(i * step, 0), at(i * step, width * (major ? 0.6 : 0.32)), '#5b4a22', major ? 1.6 : 1);
      if (major)
        label(
          at(i * step, width * 1.05),
          +show(i * step).toFixed(3) + (i === last || i === first ? ' ' + unit : ''),
          '#5b4a22',
          size,
          true
        );
    }
  });
}
// 兩端有短線的尺寸標示。
function kitDimension(a, b, tick, text, color = '#2f6f5f') {
  for (const q of [a, b])
    segment(
      q.map((v, i) => v - tick[i]),
      q.map((v, i) => v + tick[i]),
      color,
      1.4
    );
  segment(a, b, color, 1.4);
  if (text)
    label(
      a.map((v, i) => (v + b[i]) / 2),
      text,
      color,
      11
    );
}
function kitTable([x0, x1], [z0, z1], top, floor, u = 1, color = kitPalette.wood) {
  const at = kitFrame([0, 0, 0]);
  for (const x of [x0 + 0.3 * u, x1 - 0.3 * u])
    for (const z of [z0 + 0.3 * u, z1 - 0.3 * u])
      kitBlock(
        at,
        [x - 0.12 * u, x + 0.12 * u],
        [floor, top - 0.3 * u],
        [z - 0.12 * u, z + 0.12 * u],
        kitPalette.darkWood
      );
  kitBlock(at, [x0, x1], [top - 0.3 * u, top], [z0, z1], color);
  kitFlush();
}
function kitWheel(at, x, y, z, r, angle, width, color = '#2f3a40') {
  kitCylinder(at(x, y, z - width / 2), at(x, y, z + width / 2), r * 1, color, { sides: 18 });
  const face = z + (width / 2) * 1.05;
  polygon(
    Array.from({ length: 14 }, (_, i) =>
      at(x + r * 0.62 * Math.cos((i * TAU) / 14), y + r * 0.62 * Math.sin((i * TAU) / 14), face)
    ),
    '#c9d2d6',
    '#6b7a81'
  );
  for (let i = 0; i < 3; i++) {
    const a = angle + (i * Math.PI) / 3,
      c = 0.58 * r * Math.cos(a),
      s = 0.58 * r * Math.sin(a);
    segment(at(x - c, y - s, face), at(x + c, y + s, face), '#5b6a71', 1.4);
  }
}
// 實驗滑車：接觸面在區域座標 y = 0，長 2、寬 1.1（乘上 size）。
function kitCart(origin, { size = 1, tilt = 0, roll = 0, color = kitPalette.blue, load = 0 } = {}) {
  const at = kitFrame(origin, { tilt, size });
  kitGroup(at(0, 0.5, 0), () => {
    for (const z of [-0.5, 0.5]) for (const x of [-0.62, 0.62]) kitWheel(at, x, 0.2, z, 0.2, -roll / 0.2, 0.12);
    kitExtrude(
      at,
      [
        [-1, 0.28],
        [1, 0.28],
        [1, 0.55],
        [0.88, 0.66],
        [-0.88, 0.66],
        [-1, 0.55]
      ],
      -0.42,
      0.42,
      color
    );
    for (let i = 0; i < load; i++)
      kitBlock(at, [-0.5, 0.5], [0.67 + 0.13 * i, 0.78 + 0.13 * i], [-0.28, 0.28], kitPalette.brass);
  });
}
// 汽車：長 4.2、寬 1.7、高 1.4（公尺），車頭朝區域座標 +x；size 放大。
function kitCar(origin, { size = 1, yaw = 0, bank = 0, tilt = 0, roll = 0, color = kitPalette.red } = {}) {
  const at = kitFrame(origin, { size, yaw, bank, tilt });
  kitGroup(at(0, 0.6, 0), () => {
    for (const z of [-0.72, 0.72]) for (const x of [-1.3, 1.3]) kitWheel(at, x, 0.33, z, 0.33, -roll / 0.33, 0.24);
    kitExtrude(
      at,
      [
        [-2.1, 0.3],
        [2.1, 0.3],
        [2.1, 0.62],
        [1.85, 0.78],
        [1.05, 0.88],
        [-1.95, 0.9],
        [-2.1, 0.75]
      ],
      -0.82,
      0.82,
      color
    );
    kitExtrude(
      at,
      [
        [-1.55, 0.89],
        [1.0, 0.88],
        [0.35, 1.36],
        [-1.1, 1.38]
      ],
      -0.68,
      0.68,
      '#5f8196'
    );
    kitExtrude(
      at,
      [
        [-1.12, 1.37],
        [0.36, 1.35],
        [0.3, 1.43],
        [-1.05, 1.45]
      ],
      -0.7,
      0.7,
      color
    );
    for (const z of [-0.55, 0.55]) {
      kitBlock(at, [2.05, 2.13], [0.5, 0.65], [z - 0.18, z + 0.18], '#ffe9a8');
      kitBlock(at, [-2.13, -2.05], [0.55, 0.7], [z - 0.18, z + 0.18], '#8f1f1a');
    }
  });
}
// 兩節等長的手臂或腿：a 為肩（髖），b 為手（腳），bend 是手肘（膝）彎向的大致方向。
function kitLimb(a, b, part, r, bend, color) {
  const d = vector(b, a),
    len = Math.hypot(...d) || 1e-6,
    axis = d.map(v => v / len),
    side = bend.map((v, i) => v - dot(bend, axis) * axis[i]),
    n = Math.hypot(...side) || 1,
    h = Math.sqrt(Math.max(0, part * part - (len * len) / 4)),
    mid = a.map((v, i) => v + d[i] / 2 + (side[i] / n) * h);
  kitCylinder(a, mid, r, color, { sides: 8 });
  kitCylinder(mid, b, r * 0.9, color, { sides: 8 });
}
// 站立的人，腳底在 origin，身高 1.7 × size。arms 為手臂抬起的比例；hands 給兩手的場景座標（局部 −z、+z 側）時手臂改伸到該處。
function kitPerson(origin, { size = 1, yaw = 0, color = kitPalette.blue, arms = 0, tilt = 0, hands = null } = {}) {
  const at = kitFrame(origin, { size, yaw, tilt }),
    skin = '#e0ac84';
  kitGroup(at(0, 0.9, 0), () => {
    for (const z of [-0.11, 0.11]) kitCylinder(at(0, 0, z), at(0, 0.78, z), 0.07 * size, '#3e4d63', { sides: 9 });
    for (const z of [-0.11, 0.11]) kitBlock(at, [-0.08, 0.16], [0, 0.07], [z - 0.06, z + 0.06], '#2a3238');
    kitCylinder(at(0, 0.76, 0), at(0, 1.38, 0), 0.16 * size, color, { r2: 0.2 * size, sides: 12 });
    for (const z of [-0.25, 0.25])
      if (hands) kitLimb(at(0, 1.32, z), hands[z < 0 ? 0 : 1], 0.32 * size, 0.05 * size, [0, -1, 0], skin);
      else
        kitCylinder(at(0, 1.32, z), at(0.5 * arms, 0.78 + 0.55 * arms, z * (1 - 0.3 * arms)), 0.05 * size, skin, {
          sides: 8
        });
    kitCylinder(at(0, 1.38, 0), at(0, 1.47, 0), 0.06 * size, skin, { sides: 8 });
    sphere(at(0, 1.58, 0), 0.13 * size, skin);
  });
}
// 槽碼：吊鉤頂端在 top，質量越大疊得越高；回傳底部高度。
function kitWeight(top, mass, { size = 1, color = kitPalette.brass, max = 10 } = {}) {
  const r = 0.55 * size,
    n = Math.max(1, Math.min(6, Math.ceil((6 * mass) / max))),
    h = ((0.35 + (1.15 * mass) / max) * size) / n,
    y0 = top[1] - 0.45 * size,
    bottom = y0 - n * h;
  kitGroup([top[0], (y0 + bottom) / 2, top[2]], () => {
    segment(top, [top[0], y0, top[2]], '#59666c', 2.5);
    kitCylinder([top[0], bottom - 0.08 * size, top[2]], [top[0], bottom, top[2]], r * 1.12, kitPalette.steel);
    for (let i = 0; i < n; i++)
      kitCylinder(
        [top[0], bottom + i * h, top[2]],
        [top[0], bottom + (i + 0.94) * h, top[2]],
        r * (i % 2 ? 0.97 : 1),
        color
      );
  });
  return bottom - 0.08 * size;
}
// 有溝槽與輪輻的滑輪，輪面在 x–y 平面。
function kitPulley(center, r, angle, { width = 0.35, color = kitPalette.steel, solid = false } = {}) {
  const [x, y, z] = center;
  kitGroup(center, () => {
    for (const dz of [-width / 2, width / 2])
      kitCylinder([x, y, z + dz - width * 0.16], [x, y, z + dz + width * 0.16], r * 1.08, color, { sides: 32 });
    kitCylinder([x, y, z - width / 2], [x, y, z + width / 2], r * 0.98, kitPalette.dark, { sides: 32, caps: false });
    const face = z + width * 0.68;
    const spot = (R, a) => [x + R * Math.cos(a), y + R * Math.sin(a), face];
    if (!solid)
      for (let i = 0; i < 5; i++) {
        const a = angle + (i * TAU) / 5,
          pts = Array.from({ length: 9 }, (_, j) => spot(r * 0.86, a + 0.14 + (j / 8) * (TAU / 5 - 0.28)));
        polygon([...pts, spot(r * 0.3, a + TAU / 5 - 0.4), spot(r * 0.3, a + 0.4)], '#dfe9e6', '#7d8c92');
      }
    segment(spot(0, 0), spot(r * 0.98, angle + Math.PI / 2), kitPalette.red, 2.5);
    kitCylinder([x, y, z - width], [x, y, z + width], r * 0.13, kitPalette.dark, { sides: 12 });
  });
}
// 實驗室支架：底座在 floor，直桿到 top，橫桿伸到 toX。
function kitStand(x, z, floor, top, toX, u = 1) {
  kitGroup([x, (floor + top) / 2, z], () => {
    const at = kitFrame([x, floor, z]);
    kitBlock(at, [-0.9 * u, 0.9 * u], [0, 0.16 * u], [-0.6 * u, 0.6 * u], kitPalette.dark);
    kitCylinder([x, floor + 0.16 * u, z], [x, top + 0.3 * u, z], 0.09 * u, kitPalette.steel, { sides: 10 });
  });
  kitGroup([(x + toX) / 2, top, z], () =>
    kitCylinder([x, top, z], [toX, top, z], 0.08 * u, kitPalette.steel, { sides: 10 })
  );
}
// 場景裡的白板；corner 是左下角，板面朝 +z。回傳 (0–1, 0–1) → 場景座標。
function kitBoard(corner, w, h, title, draw) {
  const [x, y, z] = corner,
    at = (u, v) => [x + u * w, y + v * h, z];
  kitGroup(
    at(0.5, 0.5),
    () => {
      const b = Math.min(w, h) * 0.025;
      polygon(
        [
          [x - b, y - b, z - b],
          [x + w + b, y - b, z - b],
          [x + w + b, y + h + b, z - b],
          [x - b, y + h + b, z - b]
        ],
        '#75868c',
        '#5a6a70'
      );
      polygon([at(0, 0), at(1, 0), at(1, 1), at(0, 1)], kitPalette.board, '#9aa9ad');
      draw(at);
    },
    true
  );
  if (title) label(at(0.5, 1.0), title, '#24424d', 12);
}
// 函數圖。curves：{ points 或 f, color, width, dashed, to, fill }；dot：[x, y]。
function kitGraph(corner, w, h, o) {
  const [x0, x1] = o.x,
    [y0, y1] = o.y,
    U = x => 0.13 + 0.8 * ((x - x0) / (x1 - x0 || 1)),
    V = y => 0.2 + 0.63 * ((Math.max(y0, Math.min(y1, y)) - y0) / (y1 - y0 || 1));
  kitBoard(corner, w, h, o.title, at => {
    const P = (x, y) => at(U(x), V(y)),
      zero = Math.max(y0, Math.min(y1, 0)),
      left = Math.max(x0, Math.min(x1, 0));
    for (const c of o.curves) {
      const a = c.from ?? x0,
        b = Math.min(c.to ?? x1, x1),
        n = c.steps || 60;
      const pts =
        c.points ||
        (b > a ? Array.from({ length: n + 1 }, (_, i) => [a + ((b - a) * i) / n, c.f(a + ((b - a) * i) / n)]) : []);
      if (pts.length < 2) continue;
      if (c.fill)
        for (let i = 1; i < pts.length; i++)
          polygon([P(pts[i - 1][0], zero), P(pts[i][0], zero), P(...pts[i]), P(...pts[i - 1])], c.fill, c.fill);
      if (c.color)
        kitLine(
          pts.map(q => P(...q)),
          c.color,
          c.width || 2.4,
          c.dashed
        );
    }
    kitLine([P(x0, zero), P(x1, zero)], '#33464f', 1.4);
    kitLine([P(left, y0), P(left, y1)], '#33464f', 1.4);
    for (const m of o.marks || []) {
      kitLine(m.x !== undefined ? [P(m.x, y0), P(m.x, y1)] : [P(x0, m.y), P(x1, m.y)], m.color, 1.4, true);
      if (m.text)
        label(m.x !== undefined ? P(m.x, y0) : P(x0 + (x1 - x0) * (m.at ?? 0.8), m.y), m.text, m.color, 10, true);
    }
    for (const d of o.dots || []) {
      const c = P(d.x, d.y),
        r = Math.min(w, h) * (d.r || 0.028);
      polygon(
        Array.from({ length: 14 }, (_, i) => [
          c[0] + r * Math.cos((i * TAU) / 14),
          c[1] + r * Math.sin((i * TAU) / 14),
          c[2]
        ]),
        d.color || '#c6463a',
        '#7c2a22'
      );
    }
    label(at(0.95, V(zero) + 0.02), o.xLabel, '#33464f', 10, true);
    label([P(left, y1)[0], at(0, 0.88)[1], corner[2]], o.yLabel, '#33464f', 10, true);
    if (o.caption) label(at(0.5, 0.0), o.caption, '#24424d', 11);
  });
}
// 橫向長條比較。rows：{ name, value, color, text }；max 為滿刻度，負值往左畫。
function kitBars(corner, w, h, o) {
  const n = o.rows.length,
    signed = o.rows.some(r => r.value < -1e-9),
    zero = signed ? 0.5 : 0.35,
    span = signed ? 0.3 : 0.44;
  kitBoard(corner, w, h, o.title, at => {
    // 手機上列距太小時，擠不下的字直接省略；移到別列旁邊會被讀成別列的數值。
    const p0 = project(at(0.5, 0.2)),
      p1 = project(at(0.5, 0.2 + 0.73 / n)),
      tight = W < 600 && p0 && p1 && Math.abs(p0.y - p1.y) < 22;
    o.rows.forEach((r, i) => {
      const top = 0.91 - ((i + 0.12) * 0.73) / n,
        low = 0.91 - ((i + 0.78) * 0.73) / n,
        end = zero + span * Math.max(-1, Math.min(1, r.value / (o.max || 1)));
      polygon([at(zero, low), at(zero + span, low), at(zero + span, top), at(zero, top)], '#e6ece9', '#d0dad6');
      if (Math.abs(end - zero) > 1e-4)
        polygon([at(zero, low), at(end, low), at(end, top), at(zero, top)], r.color, kitShade(r.color, 0.7));
      label(at(signed ? 0.12 : 0.17, (top + low) / 2 - 0.02), r.name, r.color, 11, tight && 'fixed');
      label(at(0.92, (top + low) / 2 - 0.02), r.text, r.color, 11, tight && 'fixed');
    });
    kitLine([at(zero, 0.1), at(zero, 0.9)], '#33464f', 1.4);
    for (const m of o.marks || [])
      kitLine([at(zero + (span * m.value) / o.max, 0.1), at(zero + (span * m.value) / o.max, 0.9)], m.color, 1.6, true);
    if (o.caption) label(at(0.5, 0.0), o.caption, '#24424d', 11);
  });
}
// 目前時間以前、每隔 dt 的取樣（含 t = 0），最多 n 個。
function kitStrobe(dt, n = 40) {
  const out = [];
  for (let i = 0; i * dt <= t + 1e-9 && i < n; i++) out.push(plotState(i * dt));
  return out;
}
// 全程所有取樣中某個量的最小與最大值（記錄板座標軸用，播放時不跳動）。
function kitRange(key, pad = 0.08) {
  const v = plotSamples.map(s => s[key]),
    lo = Math.min(0, ...v),
    hi = Math.max(0, ...v),
    d = (hi - lo || 1) * pad;
  return [lo < 0 ? lo - d : 0, hi > 0 ? hi + d : d];
}

// 螺旋彈簧，由 a 到 b。place(f) 可指定各圈在全長中的位置（分布質量的彈簧各段伸長不同）。
function kitSpring(a, b, { r = 0.2, turns = 12, color = '#8b9aa3', width = 2.2, place = f => f } = {}) {
  const d = vector(b, a),
    axis = norm(d),
    u = norm(cross(axis, Math.abs(axis[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0])),
    v = cross(axis, u),
    n = turns * 14,
    pts = [a];
  for (let i = 0; i <= n; i++) {
    const f = place(0.04 + (0.92 * i) / n),
      q = (i / 14) * TAU;
    pts.push(a.map((x, j) => x + d[j] * f + r * (u[j] * Math.cos(q) + v[j] * Math.sin(q))));
  }
  pts.push(b);
  kitGroup(
    a.map((x, i) => (x + b[i]) / 2),
    () => {
      kitLine(pts, '#4a585f', width + 1.6);
      kitLine(pts, color, width);
    },
    true
  );
}
// 氣墊軌道：頂面在 y = top，滑車貼著頂面移動。
function kitAirTrack([x0, x1], top, u = 1, z = 0) {
  const cut = [
      [-0.42, -0.5],
      [0.42, -0.5],
      [0.16, 0],
      [-0.16, 0]
    ],
    at = (x, [w, h]) => [x, top + h * u, z + w * u];
  for (const x of [x0 + 0.8 * u, x1 - 0.8 * u])
    kitBlock(kitFrame([x, top, z]), [-0.2 * u, 0.2 * u], [-1.1 * u, -0.5 * u], [-0.6 * u, 0.6 * u], kitPalette.dark);
  kitFlush();
  kitFace(
    cut.map(q => at(x1, q)),
    '#c3ced3',
    true,
    true
  );
  kitFace(
    cut.map(q => at(x0, q)),
    '#c3ced3',
    true,
    true
  );
  cut.forEach((q, i) => {
    const r = cut[(i + 1) % 4];
    kitFace([at(x0, q), at(x0, r), at(x1, r), at(x1, q)], '#c3ced3', true, true);
  });
  kitFlush();
  const n = Math.min(60, Math.round((x1 - x0) / (0.35 * u)));
  for (let i = 1; i < n; i++) {
    const x = x0 + ((x1 - x0) * i) / n;
    segment([x, top - 0.22 * u, z + 0.28 * u], [x + 0.05 * u, top - 0.22 * u, z + 0.28 * u], '#5b6a71', 2);
  }
  kitFlush();
}
// 氣墊滑車：長 2、底面在區域座標 y = 0；load 為上方槽碼數。
function kitGlider(origin, { size = 1, color = kitPalette.blue, load = 0 } = {}) {
  const at = kitFrame(origin, { size });
  kitGroup(at(0, 0.3, 0), () => {
    kitExtrude(
      at,
      [
        [-1, -0.28],
        [1, -0.28],
        [1, 0.32],
        [0.9, 0.42],
        [-0.9, 0.42],
        [-1, 0.32]
      ],
      -0.55,
      0.55,
      color
    );
    for (let i = 0; i < load; i++)
      kitBlock(at, [-0.5, 0.5], [0.43 + 0.17 * i, 0.57 + 0.17 * i], [-0.32, 0.32], kitPalette.brass);
  });
}
// 鉛直牆面：face 是接觸面的 x，side 為牆體所在的一側（−1 左、+1 右）。
function kitWall(face, [y0, y1], side, u = 1, z = 0) {
  const x = [face, face + side * 0.5 * u].sort((a, b) => a - b);
  kitGroup([face, (y0 + y1) / 2, z], () => {
    kitBlock(kitFrame([0, 0, z]), x, [y0, y1], [-0.9 * u, 0.9 * u], '#b9a58c');
    for (let i = 1; i < 5; i++) {
      const y = y0 + ((y1 - y0) * i) / 5;
      segment([x[0], y, z + 0.91 * u], [x[1], y, z + 0.91 * u], '#8b7758', 1);
    }
  });
}
// 朝向 +z 的實心圓片（記錄板上的標記、輪面色塊）。
function kitDot(c, r, color, edge = color) {
  polygon(
    Array.from({ length: 18 }, (_, i) => [
      c[0] + r * Math.cos((i * TAU) / 18),
      c[1] + r * Math.sin((i * TAU) / 18),
      c[2]
    ]),
    color,
    edge
  );
}
// 到目前為止的 [時間, 數值]；q 為狀態欄位名或函式，since 之前的略過。
function kitHistory(q, since = 0) {
  const get = typeof q === 'function' ? q : s => s[q],
    out = plotSamples.filter(s => s.time >= since && s.time < t).map(s => [s.time, get(s)]);
  out.push([t, get(plotState(t))]);
  return out;
}
// 位置—時間板：橫軸和下方軌道的位置對齊，時間由下往上；只畫到目前時刻。
function kitWorldline([x0, x1], y0, h, z, o) {
  const T = o.T || simulation.duration,
    V = q => 0.13 + 0.78 * (q / T);
  kitBoard([x0, y0, z], x1 - x0, h, o.title, at => {
    const P = ([time, x]) => at((x - x0) / (x1 - x0), V(time));
    kitLine([at(0, V(0)), at(1, V(0))], '#33464f', 1.2);
    for (const m of o.marks || [])
      if (t >= m.t) {
        kitLine([at(0, V(m.t)), at(1, V(m.t))], m.color, 1.2, true);
        label(at(m.at ?? 0.12, V(m.t)), m.text, m.color, 10, true);
      }
    for (const c of o.curves) kitLine(kitHistory(c.key).map(P), c.color, c.width || 2.4, c.dashed);
    for (const c of o.curves) {
      const q = plotState(t),
        x = typeof c.key === 'function' ? c.key(q) : q[c.key];
      kitDot(P([t, x]), h * 0.018, c.color);
    }
    label(at(0.03, 0.93), '時間 ↑', '#33464f', 10, true);
    if (o.caption) label(at(0.5, 0), o.caption, '#24424d', 11);
  });
}
// 自行車與騎士。at 是局部座標（x 向前、y 向上，原點在兩輪接地點中間的地面）；R 輪半徑、half 半軸距。
function kitBicycle(at, unit, { R = 0.34, half = 0.55, wheel = 0, pedal = 0, color = kitPalette.green } = {}) {
  const tube = (a, b, r = 0.022, c = color) => kitCylinder(at(...a), at(...b), r * unit, c, { sides: 7 }),
    bb = [-0.08, 0.29, 0],
    seat = [-0.22, 0.88, 0],
    head = [0.36, 0.86, 0],
    fork = [0.4, 0.7, 0],
    rear = [-half, R, 0],
    front = [half, R, 0];
  kitGroup(at(0, 0.8, 0), () => {
    for (const [x] of [rear, front]) {
      const rim = r =>
        Array.from({ length: 33 }, (_, i) => at(x + r * Math.cos((i * TAU) / 32), R + r * Math.sin((i * TAU) / 32), 0));
      const near = project(at(x, R, 0));
      kitLine(rim(R - 0.02), '#2a3338', Math.max(2.5, (0.045 * unit * focal) / (near?.d || 40)));
      kitLine(rim(R - 0.05), '#c5ced2', 1.6);
      for (let i = 0; i < 8; i++) {
        const q = -wheel + (i * TAU) / 8;
        segment(
          at(x, R, 0),
          at(x + (R - 0.05) * Math.cos(q), R + (R - 0.05) * Math.sin(q), 0),
          i ? '#8d9aa0' : kitPalette.red,
          i ? 1 : 2.4
        );
      }
      kitCylinder(at(x, R, -0.05), at(x, R, 0.05), 0.035 * unit, kitPalette.dark, { sides: 8 });
    }
    tube(rear, bb);
    tube(rear, seat, 0.016);
    tube(bb, seat);
    tube(bb, fork, 0.026);
    tube(seat, head);
    tube(head, fork, 0.026);
    tube(fork, front, 0.018, '#b9c4c9');
    tube([-0.25, 0.97, 0], seat, 0.016, '#b9c4c9');
    tube(head, [0.38, 1.0, 0], 0.016, '#b9c4c9');
    tube([0.44, 1.0, -0.2], [0.44, 1.0, 0.2], 0.016, kitPalette.dark);
    tube([-0.36, 0.98, 0], [-0.12, 0.98, 0], 0.035, kitPalette.dark);
    // 鏈條與踏板
    const ringAt = (c, r, z) =>
      Array.from({ length: 17 }, (_, i) =>
        at(c[0] + r * Math.cos((i * TAU) / 16), c[1] + r * Math.sin((i * TAU) / 16), z)
      );
    kitLine(ringAt(bb, 0.1, 0.05), '#59666c', 2.4);
    kitLine(ringAt(rear, 0.05, 0.05), '#59666c', 2.4);
    segment(at(bb[0], bb[1] + 0.1, 0.05), at(rear[0], rear[1] + 0.05, 0.05), '#59666c', 1.8);
    segment(at(bb[0], bb[1] - 0.1, 0.05), at(rear[0], rear[1] - 0.05, 0.05), '#59666c', 1.8);
    const hip = [-0.22, 1.05, 0],
      neck = [0.14, 1.5, 0];
    for (const side of [-1, 1]) {
      const q = -pedal + (side > 0 ? 0 : Math.PI),
        foot = [bb[0] + 0.17 * Math.cos(q), bb[1] + 0.17 * Math.sin(q), side * 0.1],
        bend = vector(at(1, 0.2, 0), at(0, 0, 0));
      tube([bb[0], bb[1], side * 0.07], foot, 0.014, '#59666c');
      kitLimb(
        at(hip[0], hip[1], side * 0.09),
        at(foot[0], foot[1] + 0.04, foot[2]),
        0.48 * unit,
        0.05 * unit,
        bend,
        '#34506b'
      );
      kitLimb(
        at(neck[0], neck[1] - 0.04, side * 0.15),
        at(0.44, 1.02, side * 0.18),
        0.32 * unit,
        0.035 * unit,
        vector(at(-0.3, -1, 0), at(0, 0, 0)),
        '#e0ac84'
      );
    }
    kitCylinder(at(...hip), at(...neck), 0.13 * unit, kitPalette.blue, { r2: 0.15 * unit, sides: 11 });
    sphere(at(0.25, 1.68, 0), 0.115 * unit, '#e0ac84');
    kitCylinder(at(0.24, 1.71, 0), at(0.22, 1.82, 0), 0.125 * unit, kitPalette.red, { r2: 0.06 * unit, sides: 11 });
  });
}
// 水平地面或水面：先鋪好再放器材。長度切段，靠近鏡頭的一端超出視野時其餘仍會畫。
function kitSlab([x0, x1], [z0, z1], y, color, edge = color, n = 12) {
  for (let i = 0; i < n; i++) {
    const a = x0 + ((x1 - x0) * i) / n,
      b = x0 + ((x1 - x0) * (i + 1)) / n;
    polygon(
      [
        [a, y, z0],
        [b, y, z0],
        [b, y, z1],
        [a, y, z1]
      ],
      color,
      color
    );
  }
  for (const z of [z0, z1]) segment([x0, y, z], [x1, y, z], edge, 1.4);
  for (const x of [x0, x1]) segment([x, y, z0], [x, y, z1], edge, 1.4);
  kitFlush();
}
// 參數式曲線 f(q) → 場景座標，一筆畫完。
function kitCurve(f, a, b, color, width = 2, dashed = false, n = 80) {
  if (b > a)
    kitLine(
      Array.from({ length: n + 1 }, (_, i) => f(a + ((b - a) * i) / n)),
      color,
      width,
      dashed
    );
}
// 砲管：從 at 朝仰角 a 伸出，size 為長度。
function kitCannon(at, a, size, color = kitPalette.dark) {
  const tip = [at[0] + size * Math.cos(a), at[1] + size * Math.sin(a), at[2]],
    back = [at[0] - 0.3 * size * Math.cos(a), at[1] - 0.3 * size * Math.sin(a), at[2]];
  kitGroup(at, () => {
    kitCylinder(back, tip, 0.17 * size, color, { r2: 0.13 * size, sides: 14 });
    kitCylinder(
      [at[0], at[1], at[2] - 0.24 * size],
      [at[0], at[1], at[2] + 0.24 * size],
      0.1 * size,
      kitPalette.brass,
      {
        sides: 12
      }
    );
  });
}

// 透明圓筒：後半筒壁 → 內容物 → 液面 → 前半筒壁。level 是液體（或氣體）高度，inside 畫筒內的東西。
function kitVessel([x, y, z], r, h, { level = 0, liquid = '#6fb2d2', glass = '#8fb9c6', n = 28 } = {}, inside) {
  const rim = (i, q, k = r) => [x + k * Math.cos((i * TAU) / n), y + q, z + k * Math.sin((i * TAU) / n)],
    disc = (q, k = r) => Array.from({ length: n }, (_, i) => rim(i, q, k)),
    loop = q => [...disc(q), rim(0, q)],
    dx = eye[0] - x,
    dz = eye[2] - z;
  kitGroup(
    [x, y + h / 2, z],
    () => {
      const side = near => {
        for (let i = 0; i < n; i++) {
          const a = ((i + 0.5) * TAU) / n;
          if (Math.cos(a) * dx + Math.sin(a) * dz > 0 !== near) continue;
          polygon([rim(i, 0), rim(i + 1, 0), rim(i + 1, h), rim(i, h)], glass + '26');
          if (level > 0) polygon([rim(i, 0), rim(i + 1, 0), rim(i + 1, level), rim(i, level)], liquid + '3c');
        }
      };
      polygon(disc(0), level > 0 ? liquid + '70' : glass + '50', '#6d8c98');
      side(false);
      if (inside) kitGroup([x, y + h / 2, z], inside);
      if (level > 0) polygon(disc(level), liquid + '55', liquid);
      side(true);
      kitLine(loop(h), '#6d8c98', 1.8);
      kitLine(loop(0), '#6d8c98', 1.8);
    },
    true
  );
}
// 液柱溫度計：底部在 at，高 h，f 為液柱比例。
function kitThermometer(at, h, f, text, color = '#c8543f') {
  const [x, y, z] = at,
    r = h * 0.035,
    p = Math.max(0, Math.min(1, f));
  kitGroup(
    [x, y + h / 2, z],
    () => {
      kitCylinder([x, y, z], [x, y + h, z], r * 1.5, '#eef4f3', { sides: 12 });
      segment([x, y, z + 2 * r], [x, y + h * (0.08 + 0.86 * p), z + 2 * r], color, 4);
      for (let i = 0; i <= 5; i++)
        segment(
          [x + 0.5 * r, y + h * (0.08 + 0.172 * i), z + 2 * r],
          [x + 1.5 * r, y + h * (0.08 + 0.172 * i), z + 2 * r],
          '#46565e',
          1.2
        );
      kitDot([x, y, z + 2 * r], r * 2.4, color);
    },
    true
  );
  if (text) label([x, y + h * 1.04, z], text, '#a8432f', 11);
}
// 繩子：深色襯底加一條亮線；pts 為場景座標。
function kitRope(pts, color, width = 4) {
  const m = pts[pts.length >> 1];
  if (m)
    kitGroup(
      m,
      () => {
        kitLine(pts, kitShade(color, 0.62), width + 1.8);
        kitLine(pts, color, width);
      },
      true
    );
}
// 指針錶：正面朝 +z，f 為滿刻度比例。
function kitGauge(c, r, f, text) {
  const [x, y, z] = c,
    spot = (k, q) => {
      const a = ((225 - 270 * q) * Math.PI) / 180;
      return [x + k * r * Math.cos(a), y + k * r * Math.sin(a), z + 0.02 * r];
    },
    p = Math.max(0, Math.min(1, f));
  kitGroup(
    c,
    () => {
      kitDot([x, y, z - 0.02 * r], r * 1.12, kitPalette.dark);
      kitDot(c, r, kitPalette.board, '#5a6a70');
      for (let i = 0; i <= 10; i++) segment(spot(i % 5 ? 0.82 : 0.72, i / 10), spot(0.93, i / 10), '#46565e', 1.3);
      segment(spot(-0.15, p), spot(0.8, p), kitPalette.red, 2.6);
      kitDot([x, y, z + 0.03 * r], r * 0.1, kitPalette.dark);
    },
    true
  );
  if (text) label([x, y - 1.5 * r, z], text, '#34525d', 11);
}
// 冷藍 → 琥珀 → 熱紅；f 由 0 到 1。
function kitHeat(f) {
  const q = Math.max(0, Math.min(1, f)) * 2,
    [a, b] =
      q < 1
        ? [
            [63, 127, 181],
            [224, 168, 72]
          ]
        : [
            [224, 168, 72],
            [200, 72, 52]
          ],
    k = q % 1 || (q >= 2 ? 1 : 0);
  return (
    '#' +
    a
      .map((v, i) =>
        Math.round(v + (b[i] - v) * k)
          .toString(16)
          .padStart(2, '0')
      )
      .join('')
  );
}

// ── 光學器材 ──
// 淡化顯示：鏡中的虛像、對照用的位置。
function kitGhost(center, alpha, fn) {
  const before = primitives.length;
  kitGroup(center, fn);
  const item = primitives.at(-1);
  if (primitives.length === before || item.depth < scale * 1e-4) return;
  const paint = item.paint;
  item.paint = () => {
    ctx.save();
    ctx.globalAlpha = alpha;
    paint();
    ctx.restore();
  };
}
// 蠟燭：base 為底部中心，h 為火焰頂端的高度，負值為倒立的像；ghost 時畫成淡色的像。
function kitCandle(base, h, { ghost = false, width = 0.11, color = '#c8543f' } = {}) {
  const [x, y, z] = base,
    k = Math.abs(h),
    r = k * width,
    draw = () => {
      kitCylinder([x, y, z], [x, y + 0.66 * h, z], r, color, { sides: 14 });
      segment([x, y + 0.66 * h, z], [x, y + 0.74 * h, z], '#3b3f42', 1.6);
      sphere([x, y + 0.82 * h, z], 0.09 * k, '#f09a35');
      sphere([x, y + 0.92 * h, z], 0.055 * k, '#f6cf5c');
    };
  if (k < 1e-4) return;
  if (ghost) kitGhost([x, y + h / 2, z], 0.5, draw);
  else kitGroup([x, y + h / 2, z], draw);
}
// 眼睛：look 為注視方向。
function kitEye(c, look, r = 0.2, color = '#3f7fb5') {
  const n = norm(look),
    u = norm(cross(n, Math.abs(n[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0])),
    v = cross(n, u),
    disc = (d, R, fill) =>
      polygon(
        Array.from({ length: 16 }, (_, i) =>
          c.map((x, j) => x + d * n[j] + R * (u[j] * Math.cos((i * TAU) / 16) + v[j] * Math.sin((i * TAU) / 16)))
        ),
        fill,
        fill
      );
  kitGroup(
    c,
    () => {
      sphere(c, r, '#f4f1ea');
      if (dot(n, vector(eye, c)) > r) {
        disc(r * 0.84, r * 0.54, color);
        disc(r * 0.95, r * 0.28, '#1d2529');
      }
    },
    true
  );
}
// 薄透鏡：光軸沿 x，bulge 為中央單側厚度，負值為凹透鏡；down 給到光具座的支桿底端。
function kitLens(c, R, bulge, { down = null, color = '150,200,214', rim = '#5f93a0' } = {}) {
  const [x, y, z] = c,
    side = (s, q) => s * (bulge >= 0 ? bulge * (1 - q * q) : -bulge * (0.25 + q * q)),
    circle = (dx, q) =>
      Array.from({ length: 28 }, (_, i) => [
        x + dx,
        y + R * q * Math.sin((i * TAU) / 28),
        z + R * q * Math.cos((i * TAU) / 28)
      ]);
  if (down !== null) kitPost(x, down, y - R, z);
  for (const s of [-1, 1])
    for (const q of [1, 0.8, 0.5]) polygon(circle(side(s, q), q), 'rgba(' + color + ',.15)', 'rgba(' + color + ',.55)');
  for (const s of [-1, 1]) kitLine([...circle(side(s, 1), 1), circle(side(s, 1), 1)[0]], rim, 2.4);
}
// 光具座上的支桿與滑座：由 y0 到 y1。
function kitPost(x, y0, y1, z = 0) {
  if (y1 - y0 < 0.02) return;
  kitGroup([x, (y0 + y1) / 2, z], () => {
    kitBlock(kitFrame([x, y0, z]), [-0.16, 0.16], [0, 0.12], [-0.2, 0.2], kitPalette.dark);
    kitCylinder([x, y0 + 0.1, z], [x, y1, z], 0.035, kitPalette.steel, { sides: 8 });
  });
}
// 光具座：頂面在 y，前緣附刻度（以 x = 0 為零點）。
function kitBench([x0, x1], y, step = 1, { every = 1, width = 0.7, unit = 'm', show = Math.abs } = {}) {
  const at = kitFrame([0, 0, 0]);
  for (const x of [x0 + 0.4, x1 - 0.4])
    if (y > 0.35) kitBlock(at, [x - 0.12, x + 0.12], [0, y - 0.15], [-width / 2, width / 2], kitPalette.dark);
  kitBlock(at, [x0, x1], [y - 0.15, y], [-width / 2, width / 2], '#7f9097');
  kitFlush();
  kitRuler([0, y + 0.01, width * 0.1], 'x', x0, x1, step, { width: width * 0.38, every, unit, show });
  kitFlush();
}
// 光源箱：出光口在 origin，朝區域座標 +x。
function kitSource(origin, { yaw = 0, tilt = 0, size = 1, height = 0.4, color = '#4b5d66', beam = '#f3d27a' } = {}) {
  const at = kitFrame(origin, { yaw, tilt });
  kitGroup(at(-0.5 * size, 0, 0), () => {
    kitBlock(at, [-size, -0.06 * size], [-height, height], [-0.35 * size, 0.35 * size], color);
    kitBlock(at, [-0.06 * size, 0], [-0.86 * height, 0.86 * height], [-0.24 * size, 0.24 * size], beam);
  });
}
// 沿折線行進的光；at 為亮點走過的比例（0–1）；color 為 null 時只畫亮點。
function kitRay(pts, color, { width = 2, dashed = false, at = null, r = 0.06 } = {}) {
  const len = pts.slice(1).map((q, i) => Math.hypot(...vector(q, pts[i])));
  if (color) for (let i = 1; i < pts.length; i++) segment(pts[i - 1], pts[i], color, width, dashed);
  if (at === null) return;
  let left = at * len.reduce((a, b) => a + b, 0),
    i = 0;
  while (i < len.length - 1 && left > len[i]) left -= len[i++];
  const f = len[i] > 0 ? Math.min(1, left / len[i]) : 0;
  sphere(
    pts[i].map((v, j) => v + (pts[i + 1][j] - v) * f),
    r,
    '#f4c64e'
  );
}
// 貼在畫面右下角的平面小圖（不隨視角旋轉，蓋在器材與標籤上層）；draw 收到 (0–1, 0–1) → 像素座標、寬、高。
function kitInset(title, draw, { width = 300, ratio = 0.5 } = {}) {
  const b = sceneBounds(),
    w = Math.min(width, W * (W < 600 ? 0.45 : 0.5)),
    h = w * ratio,
    x = W - w - 14,
    y = b.bottom - h - 8;
  primitives.push({ depth: -1, paint: () => kitInsetPaint(title, draw, x, y, w, h) });
}
function kitInsetPaint(title, draw, x, y, w, h) {
  ctx.save();
  ctx.fillStyle = 'rgba(251,252,248,.93)';
  ctx.strokeStyle = '#75868c';
  ctx.lineWidth = 2;
  ctx.fillRect(x, y, w, h);
  ctx.strokeRect(x, y, w, h);
  ctx.fillStyle = '#24424d';
  ctx.font = '600 ' + (W < 600 ? 10 : 12) + 'px system-ui';
  ctx.textAlign = 'left';
  ctx.fillText(title, x + 8, y + 16);
  draw((u, v) => [x + u * w, y + (1 - v) * h], w, h);
  ctx.restore();
}
// 平面小圖用的折線。
function kitStroke(pts, color, width = 1.5, dashed = false) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.setLineDash(dashed ? [4, 4] : []);
  ctx.beginPath();
  pts.forEach((q, i) => (i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1])));
  ctx.stroke();
  ctx.setLineDash([]);
}
// 像屏下緣的橫向刻度：at(u) 把 −1～1 對到屏上位置，span 為半寬代表的長度。
function kitScreenScale(at, span, unit = 'mm') {
  const step = span > 25 ? 10 : span > 12 ? 5 : span > 6 ? 2 : 1,
    drop = ([x, y, z], d) => [x, y - d, z];
  kitLine([at(-1), at(1)], '#33464f', 2);
  for (let v = -Math.floor(span / step) * step; v <= span + 1e-9; v += step) {
    segment(at(v / span), drop(at(v / span), 0.16), '#33464f', 1.6);
    label(drop(at(v / span), 0.42), v + (v + step > span ? ' ' + unit : ''), '#33464f', 10, true);
  }
}

// ── 電磁、近代物理與天文器材 ──
// 電荷記號：永遠朝向鏡頭的圓片加 ＋／−；r 是場景長度。
function kitCharge(c, q, r = 0.12) {
  const p = project(c);
  if (!p || !q) return;
  const px = Math.max(3, (r * focal) / p.d);
  primitives.push({
    depth: p.d - 1.5 * r,
    paint: () => {
      ctx.fillStyle = q > 0 ? '#c8543f' : '#3f74ad';
      ctx.beginPath();
      ctx.arc(p.x, p.y, px, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = Math.max(1.2, px * 0.28);
      ctx.beginPath();
      ctx.moveTo(p.x - px * 0.6, p.y);
      ctx.lineTo(p.x + px * 0.6, p.y);
      if (q > 0) {
        ctx.moveTo(p.x, p.y - px * 0.6);
        ctx.lineTo(p.x, p.y + px * 0.6);
      }
      ctx.stroke();
    }
  });
}
// 光暈：rgb 為 'r,g,b'，alpha 為中心濃度。
function kitGlow(c, r, rgb, alpha) {
  const p = project(c);
  if (!p || alpha < 0.01) return;
  const px = (r * focal) / p.d;
  primitives.push({
    depth: p.d + 0.2 * r,
    paint: () => {
      const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, px);
      g.addColorStop?.(0, 'rgba(' + rgb + ',' + Math.min(1, alpha) + ')');
      g.addColorStop?.(1, 'rgba(' + rgb + ',0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(p.x, p.y, px, 0, TAU);
      ctx.fill();
    }
  });
}
// 棒形磁鐵：沿區域座標 x，中心在原點；north 為 N 極所在側（±1）。
function kitMagnet(at, half, thick, north = 1) {
  kitGroup(at(0, 0, 0), () => {
    kitBlock(at, [-half, 0], [-thick, thick], [-thick, thick], north > 0 ? kitPalette.blue : kitPalette.red);
    kitBlock(at, [0, half], [-thick, thick], [-thick, thick], north > 0 ? kitPalette.red : kitPalette.blue);
  });
  label(at(-half / 2, -thick * 0.2, thick), north > 0 ? 'S' : 'N', '#ffffff', 13);
  label(at(half / 2, -thick * 0.2, thick), north > 0 ? 'N' : 'S', '#ffffff', 13);
}
// 線圈：axis 為軸向單位向量，len 為繞線寬度；逐段依遠近排序，物體可以從中間穿過。
function kitCoil(c, axis, r, len, turns, color, width = 2.4, sides = 28) {
  const u = norm(cross(axis, Math.abs(axis[1]) < 0.9 ? [0, 1, 0] : [0, 0, 1])),
    v = cross(axis, u),
    spot = (i, k) =>
      c.map(
        (x, j) =>
          x +
          axis[j] * len * (turns > 1 ? (i + k / sides) / turns - 0.5 : 0) +
          r * (u[j] * Math.cos((k * TAU) / sides) + v[j] * Math.sin((k * TAU) / sides))
      );
  for (let i = 0; i < turns; i++) for (let k = 0; k < sides; k++) segment(spot(i, k), spot(i, k + 1), color, width);
}
// 電池：沿 x 放置，正極在 +x 側（side = −1 時在 −x 側）。
function kitBattery([x, y, z], half, r, side = 1) {
  kitGroup([x, y, z], () => {
    kitCylinder([x - side * half, y, z], [x + side * half * 0.35, y, z], r, '#4d5b63', { sides: 16 });
    kitCylinder([x + side * half * 0.35, y, z], [x + side * half * 0.92, y, z], r, kitPalette.brass, { sides: 16 });
    kitCylinder([x + side * half * 0.92, y, z], [x + side * half * 1.08, y, z], r * 0.4, kitPalette.steel, {
      sides: 10
    });
  });
  kitCharge([x + side * half * 0.62, y, z + r], 1, r * 0.38);
  kitCharge([x - side * half * 0.62, y, z + r], -1, r * 0.38);
}
// 電阻：兩端 a、b，heat 為發熱比例（0–1）。
function kitResistor(a, b, r = 0.17, heat = 0, bands = ['#7a4a2b', '#2f3a40', '#c8543f']) {
  const mix = f => a.map((v, i) => v + (b[i] - v) * f);
  kitGlow(mix(0.5), r * 5, '240,150,50', 0.75 * heat);
  kitGroup(mix(0.5), () => {
    kitCylinder(mix(0), mix(1), r, '#dcc39a', { sides: 14 });
    bands.forEach((c, i) => kitCylinder(mix(0.25 + 0.2 * i), mix(0.33 + 0.2 * i), r * 1.06, c, { sides: 14 }));
  });
}
// 燈泡：c 為玻璃球中心，glow 為亮度比例。
function kitBulb(c, r, glow) {
  const [x, y, z] = c;
  kitGlow(c, r * 3.4, '255,206,92', 0.85 * glow);
  kitGroup(c, () => {
    kitCylinder([x, y - 1.7 * r, z], [x, y - 0.75 * r, z], r * 0.5, kitPalette.steel, { sides: 12 });
    sphere(c, r, glow > 0.03 ? '#ffe08a' : '#d6dfe0');
  });
}
// 沿導線移動的電荷點：offset 為已流過的距離，負值反向。
function kitFlow(path, offset, { gap = 0.62, r = 0.065, color = '#e2b23c' } = {}) {
  const len = path.slice(1).map((q, i) => Math.hypot(...vector(q, path[i]))),
    total = len.reduce((a, b) => a + b, 0),
    n = Math.max(1, Math.round(total / gap)),
    step = total / n;
  for (let k = 0; k < n; k++) {
    let left = (((offset + k * step) % total) + total) % total,
      i = 0;
    while (i < len.length - 1 && left > len[i]) left -= len[i++];
    const f = len[i] ? left / len[i] : 0;
    sphere(
      path[i].map((v, j) => v + (path[i + 1][j] - v) * f),
      r,
      color
    );
  }
}
// 球面貼圖：north、prime 為自轉軸與本初子午線方向；paint(緯度, 經度) 回傳 [r, g, b]；light 為日光方向。
function kitGlobe(c, r, { north = [0, 1, 0], prime = [1, 0, 0], light, paint, shade, rows = 18, dim = 0.16 }) {
  const e2 = cross(north, prime),
    cols = rows * 2,
    n = (a, b) => north.map((v, j) => v * Math.sin(a) + (prime[j] * Math.cos(b) + e2[j] * Math.sin(b)) * Math.cos(a)),
    look = vector(eye, c),
    far = Math.hypot(...look) || 1,
    cut = r / far;
  for (let i = 0; i < rows; i++)
    for (let k = 0; k < cols; k++) {
      const a = -Math.PI / 2 + (i * Math.PI) / rows,
        b = -Math.PI + (k * TAU) / cols,
        d = Math.PI / rows,
        mid = n(a + d / 2, b + d / 2);
      if (dot(mid, look) / far < cut - 0.1) continue;
      const sun = light ? Math.max(0, dot(mid, light)) * (shade ? shade(mid) : 1) : 1,
        q = dim + (1 - dim) * Math.sqrt(sun),
        fill =
          'rgb(' +
          paint(((a + d / 2) * 180) / Math.PI, ((b + d / 2) * 180) / Math.PI)
            .map(v => Math.round(v * q))
            .join() +
          ')';
      polygon(
        [n(a, b), n(a, b + d), n(a + d, b + d), n(a + d, b)].map(v => c.map((x, j) => x + r * v[j])),
        fill,
        fill
      );
    }
}
// 每列 10° 緯度（由北到南）的陸地經度格，每格 10°，由西經 180° 起算。
const kitLand = [
  [[12, 14]],
  [
    [6, 10],
    [12, 15],
    [27, 28]
  ],
  [
    [1, 8],
    [10, 11],
    [13, 13],
    [16, 16],
    [18, 35]
  ],
  [
    [5, 11],
    [17, 31],
    [34, 34]
  ],
  [
    [5, 11],
    [17, 31]
  ],
  [
    [6, 10],
    [17, 18],
    [21, 31]
  ],
  [
    [7, 8],
    [16, 23],
    [25, 29]
  ],
  [
    [8, 9],
    [16, 22],
    [25, 25],
    [27, 28],
    [30, 30]
  ],
  [
    [10, 12],
    [17, 22],
    [28, 29]
  ],
  [
    [10, 14],
    [19, 21],
    [28, 29],
    [31, 32]
  ],
  [
    [10, 14],
    [19, 22],
    [31, 32]
  ],
  [
    [11, 13],
    [19, 21],
    [29, 33]
  ],
  [
    [10, 12],
    [19, 20],
    [29, 29],
    [31, 33]
  ],
  [
    [10, 11],
    [35, 35]
  ],
  [[11, 11]],
  [[12, 12]],
  [[0, 35]],
  [[0, 35]]
];
function kitEarthColor(lat, lon) {
  const row = Math.max(0, Math.min(17, Math.floor((90 - lat) / 10))),
    col = Math.floor((lon + 180) / 10),
    land = kitLand[row].some(([a, b]) => col >= a && col <= b);
  if (Math.abs(lat) > 68 && land) return [236, 241, 243];
  if (lat > 78) return [222, 233, 238];
  return land ? (row >= 6 && row <= 7 && col < 24 ? [201, 176, 116] : [104, 156, 98]) : [62, 126, 176];
}
const kitMaria = [
  [32, -16, 15],
  [28, 18, 10],
  [8, 31, 13],
  [17, 59, 8],
  [-5, -45, 17],
  [20, -55, 15],
  [-20, -17, 11],
  [-8, 50, 11]
];
// 月面：經度 0 為正對地球的方向。
function kitMoonColor(lat, lon) {
  const dark = kitMaria.some(([a, b, r]) => Math.hypot(lat - a, (lon - b) * Math.cos((lat * Math.PI) / 180)) < r);
  return dark ? [146, 145, 140] : [220, 216, 204];
}
// 光的顯示色：可見光用光譜色，紫外與紅外用固定的示意色。
function kitLightColor(nm) {
  if (nm < 380) return '#7b57b8';
  if (nm > 750) return '#7d4038';
  return (
    '#' +
    spectralColor(nm)
      .map(v =>
        Math.round(40 + 190 * Math.max(0, Math.min(1, v)))
          .toString(16)
          .padStart(2, '0')
      )
      .join('')
  );
}
// 光子波包：head 為前端，dir 為行進方向。
function kitPhoton(head, dir, len, color, waves = 4, amp = 0.1) {
  const d = norm(dir),
    n = waves * 8;
  kitLine(
    Array.from({ length: n + 1 }, (_, i) => {
      const f = i / n,
        q = amp * Math.sin(Math.PI * f) * Math.sin(f * waves * TAU);
      return head.map((v, j) => v - d[j] * len * (1 - f) + up[j] * q);
    }),
    color,
    2.2
  );
  arrow(
    head.map((v, j) => v - 0.06 * d[j]),
    head.map((v, j) => v + 0.1 * d[j]),
    color,
    ''
  );
}
// 原子核：紅球質子、灰球中子；半徑與質量數的立方根成正比，只畫外層看得到的核子。
function kitNucleus(c, a, z, unit = 0.16) {
  const R = unit * Math.cbrt(a) * 0.95,
    n = Math.min(a, Math.round(5 * Math.cbrt(a) ** 2));
  let red = 0;
  kitGroup(c, () => {
    if (a > 8) sphere(c, R * 0.86, '#8f7f7a');
    for (let i = 0; i < n; i++) {
      const y = n === 1 ? 0 : 1 - (2 * (i + 0.5)) / n,
        q = Math.sqrt(1 - y * y),
        b = i * Math.PI * (3 - Math.sqrt(5)),
        k = a === 1 ? 0 : a < 5 ? R * 0.72 : R,
        proton =
          a < 5
            ? Math.floor(((i + 1) * z) / a + 1e-9) > red
            : Math.abs((Math.sin(i * 12.9898) * 43758.5453) % 1) < z / a;
      if (proton) red++;
      sphere(
        [c[0] + k * q * Math.cos(b), c[1] + k * y, c[2] + k * q * Math.sin(b)],
        unit,
        proton ? '#d2604a' : '#a9b3b6'
      );
    }
  });
}
// 自動取景依實際畫出的內容計算；這裡把看不見的點也算進去，替會移動的物體或右下角小圖留空間。
// ring 為 [半徑, 下緣 y, 上緣 y]；aside、below 為由 center 往畫面右側、下方多留的長度。
function kitReserve(center, [r, y0, y1], aside = 0, below = 0) {
  for (let i = 0; i < 16; i++)
    for (const y of [y0, y1])
      project([center[0] + r * Math.cos((i * TAU) / 16), y, center[2] + r * Math.sin((i * TAU) / 16)]);
  if (aside) project(center.map((v, j) => v + right[j] * aside));
  if (below) project(center.map((v, j) => v - up[j] * below));
}
// 實驗數據模式的記錄板：只畫學生記下的點，不畫理論曲線（擬合直線在圖表面板）。
function labBoard(corner, w, h) {
  const set = def.lab.set(params),
    points = labPoints(),
    top = i => Math.max(...points.map(q => q[i]), 0) * 1.15 || 1;
  kitGraph(corner, w, h, {
    title: '你的數據',
    x: [0, top(0)],
    y: [0, top(1)],
    curves: [],
    dots: points.map(([x, y]) => ({ x, y })),
    xLabel: set.x.unit || '',
    yLabel: set.y.unit || '',
    caption: points.length ? set.y.label + ' 對 ' + set.x.label : '按「記錄這一筆」，點會出現在這裡'
  });
}
