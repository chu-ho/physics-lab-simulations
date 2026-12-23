'use strict';
// 圓周與轉動五題：等速圓周、傾斜彎道、圓錐擺、鉛直圓環、固定軸轉動。
// 共同做法：器材旁放一張截面圖或速度圖，把看不見的方向關係攤開。
function drawCircularTable(s) {
  const p = params,
    R = p.R,
    ang = (p.v / R) * t,
    r = 0.14 + 0.045 * R,
    deck = R + 2.2 * r;
  // 轉盤：扇形跟著轉
  kitCylinder([0, 0.05, 0], [0, 0.45, 0], 0.25 * R, kitPalette.dark, { sides: 24 });
  kitFlush();
  kitCylinder([0, 0.45, 0], [0, 1 - r - 0.01, 0], deck, kitPalette.wood, { sides: 40 });
  kitFlush();
  for (let i = 0; i < 12; i += 2) {
    const pts = [[0, 1 - r, 0]];
    for (let j = 0; j <= 4; j++) {
      const a = ang + ((i + j / 4) * TAU) / 12;
      pts.push([deck * 0.98 * Math.cos(a), 1 - r, deck * 0.98 * Math.sin(a)]);
    }
    polygon(pts, '#c99f66', '#c99f66');
  }
  kitFlush();
  ring([0, 1 - r + 0.01, 0], R, 'xz', '#6b7a81', 1.4);
  kitCylinder([0, 1 - r, 0], [0, 1.25, 0], 0.12 + 0.02 * R, kitPalette.steel, { sides: 14 });
  segment([0, 1, 0], point(s), '#3f4d54', 2.4);
  sphere(point(s), r, '#d8583f');
  label([s.x * 0.5, 1.1, s.z * 0.5], 'R = ' + R + ' m', '#3f4d54', 11, true);
  // 右側速度圖：把各時刻的速度移到同一個起點
  const c = [2.35 * R + 1.6, 1, 0],
    q = 0.72 * R + 0.35,
    n = 8,
    tip = a => [c[0] - q * Math.sin(a), 1, c[2] + q * Math.cos(a)];
  polygon(
    Array.from({ length: 40 }, (_, i) => [
      c[0] + 1.35 * q * Math.cos((i * TAU) / 40),
      0.9,
      c[2] + 1.35 * q * Math.sin((i * TAU) / 40)
    ]),
    kitPalette.board,
    '#75868c'
  );
  kitFlush();
  ring(c, q, 'xz', '#8fb1bb', 1.6);
  for (let i = 0; i < n; i++) {
    const a = (i * TAU) / n;
    if (a > ang + 1e-9) break;
    if ($('vectors').checked) {
      const pos = [R * Math.cos(a), 1, R * Math.sin(a)];
      arrow(
        pos,
        [pos[0] - p.v * Math.sin(a) * velocityScale, 1, pos[2] + p.v * Math.cos(a) * velocityScale],
        '#7fb0bb',
        ''
      );
    }
    arrow(c, tip(a), '#7fb0bb', '');
  }
  const head = tip(ang),
    inward = [-Math.cos(ang), -Math.sin(ang)],
    al = 0.55 * q;
  arrow(c, head, quantityColors.velocity, 'v');
  arrow(head, [head[0] + al * inward[0], 1, head[2] + al * inward[1]], quantityColors.acceleration, 'Δv 方向');
  arrow([s.x, 1, s.z], [s.x + al * inward[0], 1, s.z + al * inward[1]], quantityColors.acceleration, 'a');
  label([c[0], 1, c[2] - 1.5 * q], '把速度移到同一起點', '#24424d', 12);
  label([c[0], 0.9, c[2] + 1.6 * q], '長度不變、方向在轉：a = v²/R = ' + s.acc.toFixed(2) + ' m/s²', '#8a4308', 11);
}
// 截面受力圖：origin 為合力起點，畫出斜向力 F 與它的水平、鉛直分量，以及 mg。
function kitForceDiagram(o, L, theta, names) {
  const side = Math.sign(names.dir || 1),
    fx = side * L * Math.sin(theta),
    fy = L * Math.cos(theta);
  kitLine(
    [
      [o[0] + fx, o[1], o[2]],
      [o[0] + fx, o[1] + fy, o[2]]
    ],
    '#8f9ea3',
    1.4,
    true
  );
  kitLine(
    [
      [o[0], o[1] + fy, o[2]],
      [o[0] + fx, o[1] + fy, o[2]]
    ],
    '#8f9ea3',
    1.4,
    true
  );
  arrow(o, [o[0], o[1] + fy, o[2]], '#7fb09f', names.up);
  arrow(o, [o[0] + fx, o[1], o[2]], quantityColors.force, names.side);
  arrow(o, [o[0] + fx, o[1] + fy, o[2]], '#267b69', names.full);
  arrow(o, [o[0], o[1] - fy, o[2]], '#a44e62', 'mg');
}
function drawBankedRoad(s) {
  const p = params,
    R = p.R,
    th = (p.angle * Math.PI) / 180,
    h = Math.tan(th),
    half = 0.75 + 0.05 * R,
    inner = R - half,
    outer = R + half,
    n = 60,
    V = (r, a) => [r * Math.cos(a), 0.7 + (r - R) * h, r * Math.sin(a)],
    base = Math.min(0, 0.7 - half * h) - 0.15,
    phase = (s.speed / R) * t;
  polygon(
    Array.from({ length: 48 }, (_, i) => [
      (outer + 0.9) * Math.cos((i * TAU) / 48),
      base,
      (outer + 0.9) * Math.sin((i * TAU) / 48)
    ]),
    '#9db88f',
    '#7f9c72'
  );
  kitFlush();
  for (let i = 0; i < n; i++) {
    const a = (i * TAU) / n,
      b = ((i + 1) * TAU) / n,
      O = V(outer, a),
      Q = V(outer, b);
    kitFace([[O[0], base, O[2]], O, Q, [Q[0], base, Q[2]]], '#b7a58a', false, true);
    kitGroup(V(R, (a + b) / 2), () => {
      kitFace([V(inner, a), V(inner, b), V(outer, b), V(outer, a)], '#7d868a', false, true);
      if (i % 2) segment(V(R, a), V(R, b), '#f4f4ec', 2);
      segment(V(inner, a), V(inner, b), '#f4f4ec', 1.6);
      segment(V(outer, a), V(outer, b), '#f4f4ec', 1.6);
    });
    const up = q => [q[0], q[1] + 0.28, q[2]];
    if (i % 3 === 0) segment(O, up(O), '#6d7d82', 2);
    segment(up(O), up(Q), '#c8d1d4', 3);
  }
  const size = 0.3 + 0.022 * R,
    road = [s.x, 0.7, s.z];
  const depth = primitives.length;
  kitCar([road[0], road[1] + 0.02, road[2]], {
    size,
    yaw: Math.atan2(-Math.cos(phase), -Math.sin(phase)),
    bank: th,
    roll: (s.speed * t) / size
  });
  for (let i = depth; i < primitives.length; i++) primitives[i].depth -= half * 1.2;
  // 右側截面圖
  const w = 1.05 * R + 3.2,
    bh = 0.86 * w,
    x0 = outer + 1.4 + 0.1 * R,
    y0 = base + 0.15;
  kitBoard([x0, y0, 0], w, bh, '車尾方向看過去的截面', b => {
    const slope = 0.3 * h,
      k = Math.min(1, 0.18 / Math.max(0.05, slope)),
      X = 0.36 * k;
    polygon([b(0.5 - X, 0.2), b(0.5 + X, 0.2 + (2 * X * h * w) / bh), b(0.5 + X, 0.2)], '#cdbfa4', '#8b7350');
    const c = b(0.5, 0.2 + (X * h * w) / bh),
      car = kitFrame([c[0], c[1], c[2]], { tilt: th, size: 0.055 * w }),
      body = pts => pts.map(([x, y]) => car(x, y));
    polygon(
      body([
        [-1.5, 0.35],
        [1.5, 0.35],
        [1.5, 1.3],
        [1.1, 2.1],
        [-1.1, 2.1],
        [-1.5, 1.3]
      ]),
      kitPalette.red,
      '#7d2f25'
    );
    polygon(
      body([
        [-0.9, 1.3],
        [0.9, 1.3],
        [0.8, 1.9],
        [-0.8, 1.9]
      ]),
      '#cfe0e8',
      '#6b7a81'
    );
    for (const x of [-1.2, 1.2])
      polygon(
        body([
          [x - 0.25, 0],
          [x + 0.25, 0],
          [x + 0.25, 0.5],
          [x - 0.25, 0.5]
        ]),
        '#2f3a40',
        '#2f3a40'
      );
    const L = Math.min(0.3 * bh, (0.26 * w) / Math.max(0.3, Math.sin(th)));
    kitForceDiagram(car(0, 1.1), L, th, { full: 'N', up: 'N cosθ', side: 'N sinθ', dir: -1 });
    label(b(0.12, 0.62), '← 圓心', '#5b6f76', 10, true);
    label(b(0.5, 0.02), 'N cosθ = mg　N sinθ = mv²/R', '#24424d', 11);
  });
  label([x0 + w / 2, y0 - 0.12 * w, 0], 'v = √(Rg tanθ) = ' + s.speed.toFixed(2) + ' m/s，式中沒有質量', '#8a4308', 12);
  label(
    [V(outer, 0.9)[0], V(outer, 0.9)[1] + 0.5, V(outer, 0.9)[2]],
    '傾角 ' + p.angle + '°　半徑 ' + R + ' m',
    '#3f4d54',
    11
  );
}
function drawConicalRig(s) {
  const p = params,
    a = (p.angle * Math.PI) / 180,
    R = p.L * Math.sin(a),
    H = p.L * Math.cos(a),
    pivot = [0, 2 + H, 0],
    x = -(R + 1.4),
    at = kitFrame([0, 0, 0]),
    w = Math.sqrt(p.g / H);
  kitBlock(at, [x - 1, R + 1], [-0.35, 0], [-Math.max(1.4, 0.75 * R), Math.max(1.4, 0.75 * R)], kitPalette.wood);
  kitFlush();
  kitStand(x, 0, 0, pivot[1], 0.15, 1);
  // 影子、圓軌道與掃過的圓錐
  ring([0, 0.01, 0], R, 'xz', '#8b7350', 1.2);
  polygon(
    Array.from({ length: 14 }, (_, i) => [
      s.x + 0.28 * Math.cos((i * TAU) / 14),
      0.02,
      s.z + 0.28 * Math.sin((i * TAU) / 14)
    ]),
    '#5b4a2280',
    '#5b4a2200'
  );
  ring([0, 2, 0], R, 'xz', '#5b6f76', 1.6);
  for (let i = 1; i <= 14; i++) {
    const q = w * t - i * 0.12;
    if (q < 0) break;
    segment(
      pivot,
      [R * Math.cos(q), 2, R * Math.sin(q)],
      '#8fa3aa' + ['99', '88', '77', '66', '55', '4d', '44', '3b', '33', '2b', '22', '1b', '14', '10'][i - 1],
      1.4
    );
  }
  segment(pivot, [0, 2, 0], '#5b6f76', 1.3, true);
  segment([0, 2, 0], [s.x, 2, s.z], '#5b6f76', 1.3, true);
  // 夾角：在繩所在的鉛直面內
  const c = s.x / R,
    sn = s.z / R,
    arc = Math.min(1.4, H * 0.5);
  kitLine(
    Array.from({ length: 13 }, (_, i) => {
      const q = (a * i) / 12;
      return [arc * Math.sin(q) * c, pivot[1] - arc * Math.cos(q), arc * Math.sin(q) * sn];
    }),
    '#c8543f',
    2.4
  );
  label(
    [1.35 * arc * Math.sin(a / 2) * c, pivot[1] - 1.35 * arc * Math.cos(a / 2), 1.35 * arc * Math.sin(a / 2) * sn],
    p.angle + '°',
    '#a03a28',
    12
  );
  segment(pivot, point(s), '#3f4d54', 2.6);
  sphere(pivot, 0.12, '#56666e');
  sphere(point(s), 0.32, '#d8583f');
  drawConicalAngular(s, pivot);
  // 截面受力圖
  const bw = Math.max(4.6, 0.62 * p.L + 1.6),
    bh = 1.12 * bw,
    x0 = R + 1.7;
  kitBoard([x0, 0.2, 0], bw, bh, '繩所在平面的受力', b => {
    const o = b(0.66, 0.4),
      L = Math.min(0.34 * bh, (0.46 * bw) / Math.sin(a));
    kitForceDiagram(o, L, a, { full: 'T', up: 'T cosθ', side: 'T sinθ', dir: -1 });
    polygon(
      Array.from({ length: 16 }, (_, i) => [
        o[0] + 0.035 * bw * Math.cos((i * TAU) / 16),
        o[1] + 0.035 * bw * Math.sin((i * TAU) / 16),
        o[2]
      ]),
      '#d8583f',
      '#8b2f20'
    );
    label(b(0.5, 0.0), '週期 = 2π√(L cosθ/g) = ' + s.period.toFixed(2) + ' s', '#24424d', 11);
  });
}
function drawLoopTrack(s) {
  const p = params,
    R = p.R,
    cy = R + 0.3,
    rr = R + 0.3,
    at = kitFrame([0, 0, 0]),
    a = Math.atan2(s.x, cy - s.y),
    N = q => p.m * ((p.v * p.v) / R - 2 * p.g * (1 - Math.cos(q)) + p.g * Math.cos(q)),
    v2 = q => p.v * p.v - 2 * p.g * R * (1 - Math.cos(q)),
    Nmax = Math.max(
      ...Array.from({ length: 37 }, (_, i) => (v2((i * Math.PI) / 36) >= -1e-9 ? Math.abs(N((i * Math.PI) / 36)) : 0)),
      1
    ),
    len = (0.62 * R) / Nmax,
    spot = (r, q, z = 0) => [r * Math.sin(q), cy - r * Math.cos(q), z];
  kitBlock(at, [-R - 1.4, R + 1.4], [-0.5, -0.12], [-1.4, 1.4], kitPalette.darkWood);
  kitFlush();
  for (const x of [-0.8 * R, 0.8 * R]) {
    const y = cy - Math.sqrt(rr * rr - x * x);
    for (const z of [-0.6, 0.6]) kitCylinder([x, -0.12, z], [x, y, z], 0.08, kitPalette.steel, { sides: 8 });
  }
  const n = 56;
  for (let i = 0; i < n; i++) {
    const q = (i * TAU) / n,
      w = ((i + 1) * TAU) / n;
    for (const z of [-0.34, 0.34])
      kitFace(
        [spot(rr, q, z - 0.09), spot(rr, q, z + 0.09), spot(rr, w, z + 0.09), spot(rr, w, z - 0.09)],
        '#5b6f79',
        false,
        true
      );
    if (i % 4 === 0) segment(spot(rr, q, -0.55), spot(rr, q, 0.55), '#8a6b45', 3);
  }
  // 各位置的約束力：向內為綠、向外（繩子做不到）為紅
  for (let i = 0; i < 24; i++) {
    const q = -Math.PI + (i * TAU) / 24;
    if (v2(q) < 0) continue;
    const f = N(q),
      inner = R - 0.42;
    if (Math.abs(f) < 1e-6) continue;
    segment(spot(inner, q), spot(inner - f * len, q), f > 0 ? '#7fbfa8' : '#dd8f84', 5);
  }
  const f = s.N;
  if (Math.abs(f) > 1e-6)
    arrow(spot(R, a, 0.1), spot(R - f * len - Math.sign(f) * 0.42, a, 0.1), f > 0 ? '#267b69' : '#c8321f', 'N');
  sphere(point(s), 0.3, '#e8703a');
  const need = 2 * Math.sqrt(p.g * R),
    rope = Math.sqrt(5 * p.g * R),
    limit = v2(Math.PI) >= 0 ? 180 : (Math.acos(1 - (p.v * p.v) / (2 * p.g * R)) * 180) / Math.PI,
    Nd = q => N((q * Math.PI) / 180),
    lo = Math.min(0, Nd(limit)),
    U = Math.max(1, R / 2.6);
  label(
    spot(rr + 0.35, Math.PI),
    p.v >= rope ? '最高點仍壓著軌道' : p.v >= need ? '能過頂，但要靠內側軌道托住' : '到不了最高點，會往返',
    '#24424d',
    12
  );
  kitGraph([R + 2.2, 0.4, -0.6], 8.6 * U, 5.6 * U, {
    title: '約束力隨位置改變（0° 是最低點）',
    x: [-180, 180],
    y: [lo * 1.25, Nd(0) * 1.1],
    xLabel: '角度 (°)',
    yLabel: 'N (N)',
    curves: [{ f: Nd, from: -limit, to: limit, color: '#267b69', width: 3 }],
    dots: [{ x: (a * 180) / Math.PI, y: s.N }],
    caption: '軌道過頂需 v₀ ≥ ' + need.toFixed(1) + '；換成繩子需 v₀ ≥ ' + rope.toFixed(1) + ' m/s（目前 ' + p.v + '）'
  });
}
function drawTorqueDisc(s) {
  const p = params,
    R = p.R,
    dir = Math.sign(p.F),
    edge = R + 0.55 + 0.08 * R,
    at = kitFrame([0, 0, 0]);
  kitBlock(at, [-0.9 - 0.15 * R, 0.9 + 0.15 * R], [-0.3, 0], [-0.9 - 0.15 * R, 0.9 + 0.15 * R], kitPalette.dark);
  kitCylinder([0, 0, 0], [0, 0.8, 0], 0.2, kitPalette.steel, { sides: 14 });
  kitFlush();
  // 外圈角度刻度：每 1 秒記下標線的位置
  for (let q = 0; q < 360; q += 10) {
    const c = Math.cos((q * Math.PI) / 180),
      sn = Math.sin((q * Math.PI) / 180),
      r1 = edge + (q % 30 ? 0.12 : 0.24);
    segment([edge * c, 0.8, edge * sn], [r1 * c, 0.8, r1 * sn], '#5b6f76', q % 30 ? 1 : 1.8);
  }
  ring([0, 0.8, 0], edge, 'xz', '#5b6f76', 1.6);
  kitFlush();
  kitCylinder([0, 0.8, 0], [0, 1.02, 0], R, '#8fa9b5', { sides: 44, capColor: '#dbe4e4' });
  kitFlush();
  for (let i = 0; i < 12; i += 2) {
    const pts = [[0, 1.03, 0]];
    for (let j = 0; j <= 4; j++) {
      const q = s.theta + ((i + j / 4) * TAU) / 12;
      pts.push([0.97 * R * Math.cos(q), 1.03, 0.97 * R * Math.sin(q)]);
    }
    polygon(pts, '#b3c6cb', '#b3c6cb');
  }
  kitFlush();
  segment([0, 1.05, 0], [R * Math.cos(s.theta), 1.05, R * Math.sin(s.theta)], kitPalette.red, 4);
  kitCylinder([0, 1.02, 0], [0, 1.25, 0], 0.16, kitPalette.dark, { sides: 14 });
  for (let i = 0; i <= Math.min(6, Math.floor(t + 1e-9)); i++) {
    const q = 0.5 * s.alpha * i * i;
    if (Math.abs(q) > TAU * 0.97) break;
    const c = Math.cos(q),
      sn = Math.sin(q);
    segment([R * c, 1.04, R * sn], [(edge + 0.3) * c, 0.8, (edge + 0.3) * sn], '#c0602a', 2.4);
    label([(edge + 0.75) * c, 0.75, (edge + 0.75) * sn], i + ' s', '#a0521f', 10, true);
  }
  // 纏在邊緣的繩：施力點固定在 +z 邊，力臂就是半徑
  if (dir) {
    const a = [0, 0.92, R],
      l = Math.min(1.1 * R + 1, 1.2 + 0.28 * Math.abs(p.F)),
      b = [-dir * l, 0.92, R];
    segment(a, b, '#3f4d54', 2.4);
    kitSpringScale(b, [b[0] - dir * 1.5, 0.92, R], 0.16, Math.abs(p.F) / 10);
    segment([0, 1.06, 0], [0, 1.06, R], '#7443ad', 2, true);
    label([0.1, 1.1, R * 0.55], '力臂 R = ' + R + ' m', '#7443ad', 11);
    arrow([0, 1.06, R], [-dir * Math.min(l * 0.9, 0.8 + 0.12 * Math.abs(p.F)), 1.06, R], quantityColors.force, 'F');
  }
  const U = Math.max(1, R / 2.8),
    wmax = Math.max(0.5, Math.abs(s.alpha) * 6);
  kitGraph([edge + 1.3, 0, -0.8], 8.2 * U, 5.4 * U, {
    title: '角速度—時間圖：斜率就是角加速度',
    x: [0, 6],
    y: p.F < 0 ? [-wmax * 1.1, 0] : [0, wmax * 1.1],
    xLabel: 't (s)',
    yLabel: 'ω (rad/s)',
    curves: [
      { f: q => s.alpha * q, color: '#8fb1bb', width: 1.6, dashed: true, steps: 1 },
      { f: q => s.alpha * q, to: t, color: '#06647b', width: 3, steps: 1 }
    ],
    dots: [{ x: t, y: s.omega }],
    caption:
      'α = FR ÷ ½mR² = ' +
      s.torque.toFixed(1) +
      ' ÷ ' +
      (0.5 * p.m * R * R).toFixed(1) +
      ' = ' +
      s.alpha.toFixed(2) +
      ' rad/s²'
  });
}
