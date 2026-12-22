'use strict';
// 轉動與系統八題：滾動、槓桿、轉椅、有質量滑輪、二維碰撞、質心、軌道、腳踏車。
// 滾動體：q 為內外半徑比，0 是實心圓柱、接近 1 是薄環；q < 0 畫成球。
function kitRoller([x, y, z], r, width, angle, q, color) {
  const spot = (R, a, dz) => [x + R * Math.cos(a), y + R * Math.sin(a), z + dz];
  kitGroup([x, y, z], () => {
    if (q < 0) {
      sphere([x, y, z], r, color);
      for (const turn of [0, Math.PI / 2]) {
        let run = [];
        for (let i = 0; i <= 48; i++) {
          const f = (i * TAU) / 48,
            n = [Math.cos(f) * Math.cos(angle + turn), Math.cos(f) * Math.sin(angle + turn), Math.sin(f)],
            p = [x + r * 1.01 * n[0], y + r * 1.01 * n[1], z + r * 1.01 * n[2]];
          if (dot(n, vector(eye, p)) > 0) run.push(p);
          if (run.length && (i === 48 || dot(n, vector(eye, p)) <= 0)) {
            kitLine(run, turn ? '#fff4e4' : '#5c2a1c', 2.6);
            run = [];
          }
        }
      }
      return;
    }
    const n = 32,
      inner = Math.max(0.12, q) * r,
      h = width / 2;
    for (let i = 0; i < n; i++) {
      const a = (i * TAU) / n,
        b = ((i + 1) * TAU) / n;
      kitFace([spot(r, a, -h), spot(r, b, -h), spot(r, b, h), spot(r, a, h)], color, false);
      kitFace([spot(inner, a, h), spot(inner, b, h), spot(inner, b, -h), spot(inner, a, -h)], color, false);
      const A = angle + a,
        B = angle + b,
        tone = i % 8 < 4 ? color : '#f1dcc4';
      kitFace([spot(inner, A, h), spot(r, A, h), spot(r, B, h), spot(inner, B, h)], tone, false);
      kitFace([spot(inner, B, -h), spot(r, B, -h), spot(r, A, -h), spot(inner, A, -h)], tone, false);
    }
  });
}
function drawRollingRace(s) {
  const p = params,
    a = (p.angle * Math.PI) / 180,
    sn = Math.sin(a),
    top = 12 * sn,
    R = p.R,
    lane = 0.9 + 1.25 * R,
    half = 1.5 * lane,
    plank = kitFrame([-5, top, 0], { tilt: -a }),
    drive = p.g * sn,
    run = beta => Math.min(12, (0.5 * drive * t * t) / (1 + beta)),
    speed = beta => Math.sqrt((2 * drive * run(beta)) / (1 + beta)),
    finish = beta => Math.sqrt((24 * (1 + beta)) / drive);
  const floor = kitFrame([0, 0, 0]);
  kitBlock(floor, [-6, 12 * Math.cos(a) - 3], [-0.75, -0.4], [-half - 0.2, half + 0.2], kitPalette.darkWood);
  kitFlush();
  for (const z of [-0.8 * half, 0.8 * half])
    if (top > 0.5)
      kitCylinder([-4.6, -0.4, z], [-4.6, top - 0.4 * Math.tan(a) - 0.3, z], 0.1, kitPalette.steel, { sides: 10 });
  kitFlush();
  kitBlock(plank, [0, 13.2], [-0.3, 0], [-half, half], kitPalette.wood);
  kitFlush();
  for (let d = 0; d <= 12; d++) {
    segment(plank(d, 0.01, half - 0.3), plank(d, 0.01, half), '#5b4a22', d % 2 ? 1 : 2);
    if (d % 2 === 0) label(plank(d, -0.1, half + 0.15), d + (d === 12 ? ' m' : ''), '#5b4a22', 10, true);
  }
  for (const z of [-lane / 2, lane / 2]) segment(plank(0, 0.01, z), plank(12, 0.01, z), '#a77f4e', 1.4);
  segment(plank(0, 0.01, -half), plank(0, 0.01, half), '#2f6f5f', 2, true);
  segment(plank(12, 0.01, -half), plank(12, 0.01, half), '#c8321f', 3);
  kitFlush();
  const shape = p.beta < 0.45 ? '實心球' : p.beta < 0.55 ? '實心圓柱' : p.beta > 0.95 ? '薄環' : '厚環',
    rows = [
      { beta: 0, z: -lane, name: '滑塊（無摩擦）', color: '#6c8794' },
      { beta: p.beta, z: 0, name: shape + ' β=' + p.beta, color: '#d8583f' },
      { beta: 1, z: lane, name: '薄環 β=1', color: '#c79a46' }
    ];
  for (const r of rows) {
    const d = run(r.beta);
    if (!r.beta)
      kitGroup(plank(d, 0.5 * R, r.z), () =>
        kitBlock(plank, [d - R, d + R], [0, R], [r.z - 0.5 * R, r.z + 0.5 * R], r.color)
      );
    else
      kitRoller(
        plank(d, R, r.z),
        R,
        0.9 * R,
        -d / R,
        r.beta < 0.45 ? -1 : Math.min(0.88, Math.sqrt(Math.max(0, 2 * r.beta - 1))),
        r.color
      );
    label(
      plank(d, (r.beta ? 2 : 1) * R + 0.1, r.z),
      d < 12 ? r.name : finish(r.beta).toFixed(2) + ' s 到底',
      r.color,
      11
    );
  }
  const x0 = 1.8,
    y0 = Math.max(top - (x0 + 5) * Math.tan(a), 0) + (2.2 * R + 0.8) / Math.cos(a) + 0.7;
  kitBars([x0, y0, -half], 7.6, 4, {
    title: '同一時刻的質心速率',
    max: Math.sqrt(24 * drive),
    rows: rows.map(r => ({
      name: r.beta ? 'β = ' + r.beta : '不滾動',
      value: speed(r.beta),
      color: r.color,
      text: speed(r.beta).toFixed(2) + ' m/s'
    })),
    caption: 'a = g sinα ÷ (1+β) = ' + s.ax.toFixed(2) + ' m/s²，式中沒有質量與半徑'
  });
}
function drawLeverRig(s) {
  const p = params,
    at = kitFrame([0, 0, 0]),
    W = [p.m1 * p.g, p.m2 * p.g];
  kitBlock(at, [-1.6, 1.6], [-0.2, 0], [-0.8, 0.8], kitPalette.dark);
  kitFlush();
  kitExtrude(
    at,
    [
      [-0.75, 0],
      [0.75, 0],
      [0.12, 2.95],
      [-0.12, 2.95]
    ],
    -0.18,
    0.18,
    kitPalette.steel
  );
  kitFlush();
  kitGroup([0, 3, 0], () => kitBlock(at, [-4.5, 4.5], [2.86, 3.14], [-0.16, 0.16], kitPalette.wood));
  for (let i = -8; i <= 8; i++) {
    segment([i / 2, 2.86, 0.17], [i / 2, i % 2 ? 2.96 : 3.06, 0.17], '#5b4a22', i % 2 ? 1 : 1.8);
    if (i % 2 === 0) label([i / 2, 3.1, 0.3], Math.abs(i / 2) + (Math.abs(i) === 8 ? ' m' : ''), '#5b4a22', 10, true);
  }
  kitCylinder([0, 3, -0.25], [0, 3, 0.25], 0.12, kitPalette.dark, { sides: 14 });
  const colors = ['#3f7fb5', '#c0602a'],
    sides = [
      [-p.L1, p.m1, W[0], s.left],
      [p.L2, p.m2, W[1], s.right]
    ];
  sides.forEach(([x, m, w], i) => {
    ring([x, 3, 0], 0.2, 'yz', '#59666c', 2.4);
    const low = kitWeight([x, 2.8, 0], m, { size: 0.85, color: colors[i] });
    label([x, low - 0.25, 0.3], m + ' kg', colors[i], 12);
    if ($('forces').checked) arrow([x, 2.8, 0.7], [x, 2.8 - w * forceScale, 0.7], '#a44e62', i ? 'm₂g' : 'm₁g');
  });
  // 往哪一側倒
  const lean = Math.abs(s.net) < 1e-8 ? 0 : Math.sign(s.net);
  if (lean) {
    const from = lean > 0 ? Math.PI : 0,
      arc = q => [4.85 * Math.cos(q), 3 + 4.85 * Math.sin(q), 0];
    kitArc([0, 3, 0], 4.85, from, from + lean * 0.22, '#c8321f', 3);
    arrow(arc(from + lean * 0.2), arc(from + lean * 0.27), '#c8321f', '');
  }
  // 力矩＝力 × 力臂：以橫桿為底、重量為高的矩形面積
  const w = 9.4,
    h = 3.7,
    x0 = -w / 2,
    y0 = 4,
    big = Math.max(...W);
  kitBoard([x0, y0, -0.5], w, h, '矩形面積＝力 × 力臂＝力矩', b => {
    kitLine([b(0.02, 0.15), b(0.98, 0.15)], '#33464f', 1.4);
    sides.forEach(([x, , f, torque], i) => {
      const u = 0.5 + x / w,
        v = 0.15 + (0.66 * f) / big;
      polygon([b(0.5, 0.15), b(u, 0.15), b(u, v), b(0.5, v)], colors[i] + '66', colors[i]);
      label(b((0.5 + u) / 2, (0.15 + v) / 2 - 0.04), torque.toFixed(1) + ' N·m', colors[i], 12);
      label(b(u + (i ? 0.05 : -0.05), v - 0.06), f.toFixed(1) + ' N', '#a44e62', 10, true);
    });
    kitLine([b(0.5, 0.1), b(0.5, 0.86)], '#33464f', 1.6);
    label(
      b(0.5, 0),
      lean
        ? '相差 ' + Math.abs(s.net).toFixed(1) + ' N·m：放開橫桿會往' + (lean > 0 ? '左' : '右') + '邊下沉'
        : '兩塊面積相等：平衡',
      lean ? '#a03a28' : '#2f6f5f',
      12
    );
  });
}
function drawSpinningStool(s) {
  const p = params,
    reach = Math.max(p.r0, p.r1),
    deck = reach + 0.5,
    c = Math.cos(s.theta),
    sn = Math.sin(s.theta),
    size = 1.5,
    y = 0.45 + 1.32 * size,
    spot = r => [r * c, y, r * sn];
  kitCylinder([0, 0, 0], [0, 0.28, 0], 0.5, kitPalette.dark, { sides: 24 });
  kitFlush();
  kitCylinder([0, 0.28, 0], [0, 0.45, 0], deck, kitPalette.wood, { sides: 44 });
  kitFlush();
  for (let i = 0; i < 12; i += 2) {
    const pts = [[0, 0.46, 0]];
    for (let j = 0; j <= 4; j++) {
      const q = s.theta + ((i + j / 4) * TAU) / 12;
      pts.push([0.97 * deck * Math.cos(q), 0.46, 0.97 * deck * Math.sin(q)]);
    }
    polygon(pts, '#c99f66', '#c99f66');
  }
  kitFlush();
  const grip = Math.min(s.radius, 1.2);
  kitPerson([0, 0.45, 0], { size, yaw: Math.atan2(c, sn), hands: [spot(-grip), spot(grip)] });
  const r = 0.13 + 0.05 * Math.cbrt(p.m);
  for (const k of [-1, 1]) {
    kitGroup(spot(k * reach * 0.55), () =>
      kitCylinder(spot(k * 0.3), spot(k * (reach + 0.15)), 0.035, '#8d9aa0', { sides: 8 })
    );
    kitGroup(spot(k * s.radius), () => {
      for (const d of [-0.14, 0.14])
        kitCylinder(spot(k * s.radius + d - 0.07), spot(k * s.radius + d + 0.07), r, '#3d4d57', { sides: 16 });
    });
    if ($('vectors').checked) {
      const a = spot(k * s.radius),
        v = [k * (s.rdot * c - s.radius * s.omega * sn), k * (s.rdot * sn + s.radius * s.omega * c)];
      arrow(
        a,
        [a[0] + v[0] * velocityScale, y, a[2] + v[1] * velocityScale],
        quantityColors.velocity,
        k > 0 ? 'v' : ''
      );
    }
  }
  label(
    spot(s.radius).map((v, i) => v + (i === 1 ? r : 0)),
    'r = ' + s.radius.toFixed(2) + ' m',
    '#3f4d54',
    11
  );
  arrow([0, 0.45 + 1.75 * size, 0], [0, 0.45 + 2.55 * size, 0], '#7443ad', 'L');
  const I = q => p.I + 2 * p.m * q * q,
    I1 = I(reach),
    I0 = I(Math.min(p.r0, p.r1)),
    L = s.angular;
  kitBars([deck + 0.9, 0.2, -0.6], 6.6, 4.4, {
    title: '手臂長度改變時，哪個量不變？',
    max: 1,
    rows: [
      { name: '轉動慣量 I', value: s.inertia / I1, color: '#3f7fb5', text: s.inertia.toFixed(2) + ' kg·m²' },
      { name: '角速度 ω', value: (s.omega * I0) / L, color: '#c0602a', text: s.omega.toFixed(2) + ' rad/s' },
      { name: 'L = Iω', value: 0.8, color: '#7443ad', text: L.toFixed(2) },
      { name: '動能 K', value: (s.K * 2 * I0) / (L * L), color: '#267b69', text: s.K.toFixed(1) + ' J' }
    ],
    caption: 'I 變成幾分之一，ω 就變成幾倍；動能的差額是收臂時手作的功'
  });
}
function drawMassivePulley(s) {
  const p = params,
    R = p.R,
    cy = Math.max(9.5, 8 + R),
    x = -(R + 2.4);
  kitStand(x, 0, -0.25, cy + R + 0.5, 0.3, 1.3);
  kitCylinder([0, cy + R + 0.5, 0], [0, cy, -0.35], 0.09, kitPalette.steel, { sides: 10 });
  kitRuler([-(R + 1.7), 0, 0], 'y', 0, 8, 1, { width: 0.45, every: 2 });
  for (const [k, y] of [
    [-1, s.y],
    [1, s.y2]
  ])
    segment([k * R, y + 0.95, 0], [k * R, cy, 0], '#3f4d54', 2.4);
  kitPulley([0, cy, 0], R, -s.theta, { solid: true, width: 0.4 + 0.05 * p.mp, color: '#8fa9b5' });
  kitArc([0, cy, 0.3], R, 0, Math.PI, '#3f4d54', 2.4);
  label([0, cy - 0.35, 0.6], '滑輪 ' + p.mp + ' kg', '#24424d', 12);
  const colors = ['#3f7fb5', '#c0602a'];
  [
    [-R, s.y, p.m1],
    [R, s.y2, p.m2]
  ].forEach(([X, y, m], i) => {
    kitWeight([X, y + 0.95, 0], m, { color: colors[i], max: 8, size: 0.95 });
    label([X + (i ? 0.95 : -0.95), y, 0.4], m + ' kg', colors[i], 12);
  });
  const W1 = p.m1 * p.g,
    W2 = p.m2 * p.g,
    ideal = (2 * p.m1 * p.m2 * p.g) / (p.m1 + p.m2);
  kitBars([R + 1.9, 2.4, -0.4], 7.4, 5.6, {
    title: '兩側張力不同，差值才轉得動滑輪',
    max: Math.max(W1, W2),
    rows: [
      { name: 'm₁g', value: W1, color: '#a44e62', text: W1.toFixed(1) + ' N' },
      { name: 'T₁ 左', value: s.T1, color: '#3f7fb5', text: s.T1.toFixed(1) + ' N' },
      { name: 'T₂ 右', value: s.T2, color: '#c0602a', text: s.T2.toFixed(1) + ' N' },
      { name: 'm₂g', value: W2, color: '#a44e62', text: W2.toFixed(1) + ' N' }
    ],
    marks: [{ value: ideal, color: '#7443ad' }],
    caption:
      '|T₂−T₁| = ½M|a| = ' +
      Math.abs(s.T2 - s.T1).toFixed(1) +
      ' N；紫虛線：滑輪無質量時兩側同為 ' +
      ideal.toFixed(1) +
      ' N'
  });
}
function drawBilliards(s) {
  const p = params,
    xs = plotSamples.flatMap(q => [q.x, q.x2]),
    zs = plotSamples.flatMap(q => [q.z, q.z2]),
    x0 = Math.min(...xs) - 1.1,
    x1 = Math.max(...xs) + 1.1,
    z0 = Math.min(...zs, -2) - 1.1,
    z1 = Math.max(...zs, 2) + 1.1,
    at = kitFrame([0, 0, 0]),
    y = 0.52;
  kitBlock(at, [x0 - 0.35, x1 + 0.35], [0, y], [z0 - 0.35, z1 + 0.35], kitPalette.darkWood);
  kitFlush();
  polygon(
    [
      [x0, y, z0],
      [x1, y, z0],
      [x1, y, z1],
      [x0, y, z1]
    ],
    '#3f8f72',
    '#2c6a53'
  );
  kitFlush();
  const step = nice((x1 - x0) / 14);
  for (let x = Math.ceil(x0 / step) * step; x <= x1; x += step) segment([x, y, z0], [x, y, z1], '#ffffff2e', 1);
  for (let z = Math.ceil(z0 / step) * step; z <= z1; z += step) segment([x0, y, z], [x1, y, z], '#ffffff2e', 1);
  label([x0 + step, y, z1], '一格 ' + step + ' m', '#e9f5ef', 10, true);
  const colors = ['#e8703a', '#f0c64a'];
  for (const q of kitStrobe(simulation.duration / 14, 15))
    for (const [x, z, c] of [
      [q.x, q.z, colors[0]],
      [q.x2, q.z2, colors[1]]
    ])
      polygon(
        Array.from({ length: 16 }, (_, i) => [
          x + 0.16 * Math.cos((i * TAU) / 16),
          y,
          z + 0.16 * Math.sin((i * TAU) / 16)
        ]),
        c,
        '#1f5a45'
      );
  kitFlush();
  if ($('trail').checked && t > 0)
    for (const [a, b, c] of [
      ['x', 'z', colors[0]],
      ['x2', 'z2', colors[1]]
    ])
      kitLine(
        [...plotSamples.filter(q => q.time < t), s].map(q => [q[a], y, q[b]]),
        c,
        2.2
      );
  const balls = [
    [s.x, s.z, s.theta1, p.m1, colors[0], s.vx, s.vz],
    [s.x2, s.z2, s.theta2, p.m2, colors[1], s.vx2, s.vz2]
  ];
  balls.forEach(([x, z, th, m, color, vx, vz], i) => {
    sphere([x, 1, z], 0.5, color);
    sphere([x + 0.42 * Math.cos(th), 1.27, z - 0.42 * Math.sin(th)], 0.08, '#fbfcf8');
    label([x, 1.5, z], 'm' + '₁₂'[i] + ' ' + m + ' kg', '#24424d', 11);
    if ($('vectors').checked && Math.hypot(vx, vz) > 1e-9)
      arrow([x, 1, z], [x + vx * velocityScale, 1, z + vz * velocityScale], quantityColors.velocity, 'v' + '₁₂'[i]);
  });
  // 動量首尾相接：碰撞前灰色、碰撞後彩色，終點相同
  const first = plotState(0),
    P = q => [p.m1 * q.vx, p.m1 * q.vz],
    total = [first.px, first.pz],
    size = Math.max(5.2, 0.52 * (z1 - z0), 0.24 * (x1 - x0)),
    c = [x1 + 0.9 + size / 2, y, (z0 + z1) / 2],
    pts = [[0, 0], total, P(first), P(s)],
    lo = [0, 1].map(j => Math.min(...pts.map(q => q[j]))),
    hi = [0, 1].map(j => Math.max(...pts.map(q => q[j]))),
    k = (0.68 * size) / Math.max(1e-6, hi[0] - lo[0], hi[1] - lo[1]),
    S = q => [c[0] + (q[0] - (lo[0] + hi[0]) / 2) * k, y + 0.02, c[2] + (q[1] - (lo[1] + hi[1]) / 2) * k];
  polygon(
    [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1]
    ].map(([a, b]) => [c[0] + (a * size) / 2, y, c[2] + (b * size) / 2]),
    kitPalette.board,
    '#75868c'
  );
  kitFlush();
  if (s.collided) {
    segment(S([0, 0]), S(P(first)), '#9fb0b5', 2.4, true);
    segment(S(P(first)), S(total), '#9fb0b5', 2.4, true);
  }
  arrow(S([0, 0]), S(P(s)), '#c0602a', 'p₁');
  arrow(S(P(s)), S(total), '#a8871f', 'p₂');
  arrow(S([0, 0]), S(total), '#7443ad', 'p₁＋p₂');
  label([c[0], y, c[2] - size / 2 - 0.1], s.collided ? '碰撞後動量首尾相接' : '碰撞前動量首尾相接', '#24424d', 12);
  const v1 = Math.hypot(s.vx, s.vz),
    v2 = Math.hypot(s.vx2, s.vz2),
    open = (Math.acos(Math.max(-1, Math.min(1, (s.vx * s.vx2 + s.vz * s.vz2) / (v1 * v2 || 1)))) * 180) / Math.PI;
  label(
    [c[0], y, c[2] + size / 2 + 0.55],
    s.collided
      ? v1 > 1e-6 && v2 > 1e-6
        ? '兩球分開的夾角 ' + open.toFixed(1) + '°；損失動能 ' + Math.max(0, s.loss).toFixed(1) + ' J'
        : '有一球停住；損失動能 ' + Math.max(0, s.loss).toFixed(1) + ' J'
      : simulation.hitTime === null
        ? '這組設定兩球不會相碰'
        : '記住紫色箭頭，看碰撞後有沒有改變',
    '#24424d',
    11
  );
}
function drawMassCenter(s) {
  const p = params,
    u = s.unit,
    [lo, hi] = kitSpanX(['x', 'x2']),
    x0 = lo - 1.9 * u,
    x1 = hi + 1.9 * u,
    size = Math.min(0.9, 0.55 * u);
  kitAirTrack([x0, x1], 0, u);
  kitRuler([0, -0.5 * u, 0.45 * u], 'x', x0 + 0.3 * u, x1 - 0.3 * u, nice((x1 - x0) / 14), { width: 0.4 * u });
  kitFlush();
  kitGlider([s.x, 0, 0], { size, load: Math.ceil(p.m1 / 2) });
  kitGlider([s.x2, 0, 0], { size, color: kitPalette.red, load: Math.ceil(p.m2 / 2) });
  kitSpring([s.x + size, 0.15 * u, 0], [s.x2 - size, 0.15 * u, 0], { r: 0.17 * u });
  const top = 0.45 * size + 0.17 * size * Math.ceil(Math.max(p.m1, p.m2) / 2) + 0.1;
  label([s.x, top, 0], p.m1 + ' kg', '#2c5f8a', 11);
  label([s.x2, top, 0], p.m2 + ' kg', '#9a3a2a', 11);
  // 質心標記：三角指標與連到圖上的虛線
  polygon(
    [
      [s.com, 0.02, 0.75 * u],
      [s.com - 0.2 * u, -0.45 * u, 0.75 * u],
      [s.com + 0.2 * u, -0.45 * u, 0.75 * u]
    ],
    '#7443ad',
    '#4b2a78'
  );
  label([s.com, -1.05 * u, 0.8 * u], '質心', '#7443ad', 12);
  const y0 = 2.1 * u + top;
  segment([s.com, 0.1, 0.4 * u], [s.com, y0, -0.5 * u], '#7443ad', 1.4, true);
  if ($('vectors').checked)
    arrow([s.x2, 0.3 * u, 0.6 * u], [s.x2 + s.v2 * velocityScale, 0.3 * u, 0.6 * u], quantityColors.velocity, 'v₂');
  if ($('forces').checked)
    arrow([s.x2, 0.05, 0.6 * u], [s.x2 - s.fx * forceScale, 0.05, 0.6 * u], quantityColors.force, '內力₂');
  kitWorldline([x0, x1], y0, 5 * u, -0.5 * u, {
    title: '每一刻的位置（和下方軌道對齊）',
    curves: [
      { key: 'x', color: '#3f7fb5' },
      { key: 'x2', color: '#c8543f' },
      { key: 'com', color: '#7443ad', width: 3.4 }
    ],
    caption:
      '兩車擺幅 ' +
      ((p.A * p.m2) / (p.m1 + p.m2)).toFixed(2) +
      ' m 與 ' +
      ((p.A * p.m1) / (p.m1 + p.m2)).toFixed(2) +
      ' m；質心永遠是直線'
  });
}
function drawKeplerSectors(s) {
  const p = params,
    u = s.unit,
    T0 = (TAU * p.R ** 1.5) / Math.sqrt(p.GM),
    dt = T0 / 12,
    now = Math.floor(t / dt + 1e-9),
    tones = ['#e8a04a', '#5fa58f'],
    area = [];
  for (let i = Math.max(0, now - 11); i <= now; i++) {
    const a = i * dt,
      b = Math.min(t, a + dt);
    if (b - a < 1e-6) continue;
    const pts = Array.from({ length: 13 }, (_, j) => {
      const q = plotState(a + ((b - a) * j) / 12);
      return [q.x, 1, q.z];
    });
    polygon([[0, 1, 0], ...pts], tones[i % 2] + '88', tones[i % 2]);
    if (i < now)
      area.push({
        i,
        value: pts.slice(1).reduce((sum, q, j) => sum + Math.abs(pts[j][0] * q[2] - q[0] * pts[j][2]) / 2, 0)
      });
  }
  kitFlush();
  const start = plotState(0);
  ring([start.x, 1, start.z], 0.32 * u, 'xz', '#24424d', 1.6);
  label([start.x, 1, start.z + 0.35 * u], '起點', '#24424d', 10, true);
  sphere([0, 1, 0], Math.min(0.6 * u, 0.85), '#f2b33d');
  sphere(point(s), 0.24 * u, '#3f7fb5');
  segment([0, 1, 0], point(s), '#24424d', 1.6);
  label([s.x / 2, 1, s.z / 2], 'r = ' + s.r.toFixed(2) + ' m', '#24424d', 11, true);
  const far = Math.max(...plotSamples.map(q => q.x), 0),
    each = 0.5 * s.angular * dt,
    rows = Array.from({ length: 5 }, (_, i) => {
      const q = area[area.length - 5 + i] || (area.length < 5 ? area[i] : null);
      return {
        name: q ? '第 ' + (q.i + 1) + ' 格' : '—',
        value: q ? q.value : 0,
        color: q ? tones[q.i % 2] : '#9fb0b5',
        text: q ? q.value.toFixed(2) + ' m²' : ''
      };
    });
  const round = p.ratio === 1,
    closed = p.N === 2 || p.N === -1;
  kitBars([far + 1.6 * u, 0.2 * u, 0], 7 * u, 5 * u, {
    title: '每隔 ' + dt.toFixed(2) + ' s 掃過的面積',
    max: each * 1.25,
    rows,
    caption: round
      ? '初速剛好是圓軌道速率，任何 N 都是圓'
      : p.N === 2 && p.ratio >= Math.SQRT2
        ? '初速達到逃逸速率，不會回到起點'
        : closed
          ? 'N = ' + p.N + '：繞一圈後回到起點，軌道閉合'
          : 'N = ' + p.N + '：面積仍相等，但繞一圈回不到起點'
  });
}
function drawBicycleRide(s) {
  const p = params,
    R = p.R,
    at = kitFrame([s.x, 0, 0]),
    x0 = Math.floor(s.x) - 6,
    z = 0.42;
  polygon(
    [
      [x0, 0, -1.1],
      [x0 + 15, 0, -1.1],
      [x0 + 15, 0, 1.1],
      [x0, 0, 1.1]
    ],
    '#87919a',
    '#6a757c'
  );
  kitFlush();
  for (let i = 0; i < 15; i++) {
    segment([x0 + i, 0.005, 0.62], [x0 + i, 0.005, 0.8], '#f4f4ec', 2);
    segment([x0 + i + 0.1, 0.005, -0.75], [x0 + i + 0.6, 0.005, -0.75], '#f4f4ec', 3);
    label([x0 + i, 0, 1], x0 + i + ' m', '#3f4d54', 10, true);
  }
  kitFlush();
  kitBicycle(at, 1, { R, wheel: s.theta, pedal: s.theta / 2.5 });
  if ($('vectors').checked && s.vx > 1e-9)
    arrow(at(0.2, 1.3, 0.3), at(0.2 + Math.max(0.15, s.vx * 0.12), 1.3, 0.3), quantityColors.velocity, 'v');
  const net = s.rearF + s.frontF,
    peak = Math.max(1e-9, ...plotSamples.flatMap(q => [Math.abs(q.rearF), Math.abs(q.frontF)])),
    tone = { rear: '#7443ad', front: '#c0602a' };
  for (const [x, F, color, name] of [
    [-0.55, s.rearF, tone.rear, '後輪 f'],
    [0.55, s.frontF, tone.front, '前輪 f']
  ]) {
    const len = (0.75 * F) / peak;
    kitDot(at(x, 0.02, z * 0.3), 0.03, color);
    if (Math.abs(len) > 0.02) arrow(at(x, 0.02, z), at(x + len, 0.02, z), color, name);
    else label(at(x, -0.1, z), name + ' ≈ 0', color, 10);
  }
  if (p.drive) {
    kitArc(at(-0.55, R, 0.1), R + 0.09, 2.6, 0.9, tone.rear, 2.4);
    arrow(
      at(-0.55 + (R + 0.09) * Math.cos(1), R + (R + 0.09) * Math.sin(1), 0.1),
      at(-0.55 + (R + 0.09) * Math.cos(0.8), R + (R + 0.09) * Math.sin(0.8), 0.1),
      tone.rear,
      ''
    );
  }
  kitBars(at(1.25, 0.1, -0.3), 2.7, 1.75, {
    title: '地面對輪子的摩擦力（向前為正）',
    max: Math.max(peak, ...plotSamples.map(q => Math.abs(q.fx))),
    rows: [
      { name: '後輪', value: s.rearF, color: tone.rear, text: s.rearF.toFixed(1) + ' N' },
      { name: '前輪', value: s.frontF, color: tone.front, text: s.frontF.toFixed(1) + ' N' },
      { name: '合力', value: net, color: '#a8291f', text: net.toFixed(1) + ' N' }
    ],
    caption: '全車加速度 a = ' + s.ax.toFixed(2) + ' m/s²'
  });
}
