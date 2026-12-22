'use strict';
// 牛頓定律五題：靜動摩擦、斜面、阿特伍德機、桌面與懸掛重物、電梯。
// 共同做法：器材照實驗桌的樣子畫，決定結果的幾個力在記錄板上並排比較。
const kitForce = { F: '#c0602a', f: '#a76d33', N: '#267b69', W: '#a44e62', T: '#5d6fb0' };
const kitNewton = v => v.toFixed(1) + ' N';
// 彈簧秤：由 a（鉤端）到 b（手持端），指針位置隨讀數移動。
function kitSpringScale(a, b, r, ratio) {
  const at = f => a.map((v, i) => v + (b[i] - v) * f);
  segment(a, at(0.22), '#59666c', 2.5);
  kitGroup(at(0.6), () => {
    kitCylinder(at(0.2), at(1), r, '#e9eef0', { sides: 14 });
    kitCylinder(at(0.94), at(1.02), r * 1.15, kitPalette.dark, { sides: 14 });
    kitCylinder(at(0.18), at(0.22), r * 1.1, kitPalette.dark, { sides: 14 });
  });
  kitGroup([at(0.6)[0], at(0.6)[1], at(0.6)[2] + r * 3], () => {
    for (let i = 0; i <= 8; i++) {
      const q = at(0.28 + 0.075 * i);
      segment([q[0], q[1] + r * 0.2, q[2] + r], [q[0], q[1] + r * 0.6, q[2] + r], '#4b5a61', 1);
    }
    const q = at(0.28 + 0.6 * Math.min(1, ratio));
    segment([q[0], q[1] - r * 0.5, q[2] + r], [q[0], q[1] + r * 0.75, q[2] + r], '#c8321f', 3);
  });
}
function drawFrictionBench(s) {
  const p = params,
    u = s.unit,
    [lo, hi] = kitSpanX(),
    dir = Math.sign(p.F) || 1,
    max = s.mus * p.m * p.g,
    kinetic = p.mu * p.m * p.g,
    F = Math.abs(p.F),
    slides = F > max;
  const x0 = lo - (dir < 0 ? 4.6 : 2.2) * u,
    x1 = hi + (dir > 0 ? 4.6 : 2.2) * u,
    mid = (x0 + x1) / 2;
  kitTable([x0, x1], [-1.7 * u, 1.7 * u], 0, -1.7 * u, u);
  // 粗糙接觸面
  polygon(
    [
      [x0 + 0.3 * u, 0.01, -0.95 * u],
      [x1 - 0.3 * u, 0.01, -0.95 * u],
      [x1 - 0.3 * u, 0.01, 0.8 * u],
      [x0 + 0.3 * u, 0.01, 0.8 * u]
    ],
    '#b9a184',
    '#8b7350'
  );
  kitFlush();
  for (let i = 0; i < 90; i++) {
    const a = (i * 0.618034) % 1,
      b = (i * 0.4142136) % 1,
      x = x0 + 0.5 * u + a * (x1 - x0 - 1 * u),
      z = (-0.9 + 1.65 * b) * u;
    segment([x, 0.012, z], [x + 0.14 * u, 0.012, z + 0.04 * u], '#8b7350', 1.2);
  }
  kitRuler([0, 0.015, 0.95 * u], 'x', x0 + 0.6 * u, x1 - 0.6 * u, nice((x1 - x0) / 14), { width: 0.55 * u });
  kitFlush();
  // 起點線與木塊
  segment([0, 0.02, -0.95 * u], [0, 0.02, 0.8 * u], '#2f6f5f', 2, true);
  const at = kitFrame([s.x, 0, 0], { size: u });
  kitGroup(at(0, 0.5, 0), () => {
    kitBlock(at, [-0.8, 0.8], [0, 0.95], [-0.6, 0.6], kitPalette.wood);
    for (const y of [0.25, 0.5, 0.72])
      kitLine(
        Array.from({ length: 9 }, (_, i) => at(-0.78 + (1.56 * i) / 8, y + 0.04 * Math.sin(i * 1.7 + y * 9), 0.605)),
        '#a77f4e',
        1.2
      );
    kitCylinder(at(dir * 0.8, 0.5, 0), at(dir * 0.92, 0.5, 0), 0.09 * u, kitPalette.steel, { sides: 10 });
  });
  label(at(0, 1.0, 0), p.m + ' kg', '#5b4a22', 11);
  if (F > 0) {
    const a = at(dir * 0.92, 0.5, 0),
      b = at(dir * 3.2, 0.5, 0);
    kitSpringScale(a, b, 0.2 * u, F / 30);
    segment(b, at(dir * 3.6, 0.5, 0), '#59666c', 3);
    label(at(dir * 2.2, 0.95, 0), '拉力 ' + kitNewton(F), kitForce.F, 11);
  }
  const X = Math.max(F * 1.15, max * 1.9, 4),
    Y = Math.max(max, kinetic, 1) * 1.3,
    w = Math.min(0.62 * (x1 - x0), 9 * u);
  kitGraph([mid - w / 2, 2 * u, -1.9 * u], w, 4.6 * u, {
    title: '摩擦力—外力圖：先跟著外力變大，滑動後降為定值',
    x: [0, X],
    y: [0, Y],
    xLabel: '外力 F (N)',
    yLabel: '摩擦力 f (N)',
    curves: [
      {
        points: [
          [0, 0],
          [Math.min(max, X), max]
        ],
        color: '#267b69',
        width: 3
      },
      {
        points: [
          [max, max],
          [max, kinetic]
        ],
        color: '#8f9ea3',
        width: 1.6,
        dashed: true
      },
      {
        points: [
          [max, kinetic],
          [X, kinetic]
        ],
        color: '#a76d33',
        width: 3
      }
    ],
    marks: [{ y: max, color: '#8b5ac4', text: '最大靜摩擦 ' + kitNewton(max), at: 0.78 }],
    dots: [{ x: F, y: Math.abs(s.friction) }],
    caption: slides
      ? '外力 ' +
        kitNewton(F) +
        ' 超過上限：滑動，摩擦力 ' +
        kitNewton(kinetic) +
        '，a = ' +
        Math.abs(s.ax).toFixed(2) +
        ' m/s²'
      : '外力 ' + kitNewton(F) + ' 未超過上限：靜止，摩擦力也是 ' + kitNewton(F)
  });
}
function drawInclineBoard(s) {
  const p = params,
    a = (p.angle * Math.PI) / 180,
    c = Math.cos(a),
    sn = Math.sin(a),
    end = 12 * c - 5,
    top = 12 * sn,
    W = p.m * p.g,
    drive = W * sn,
    limit = s.mus * s.N,
    moving = drive > limit,
    // 沿坡座標：d 由坡頂算起，up 為離坡面高度
    at = (d, up, z = 0) => [-5 + d * c + up * sn, top - d * sn + up * c, z],
    floor = kitFrame([0, 0, 0]);
  kitBlock(floor, [-6.2, 9.2], [-0.75, -0.35], [-1.9, 1.9], kitPalette.darkWood);
  kitFlush();
  const plank = kitFrame(at(0, 0), { tilt: -a });
  // 支撐桿與轉軸
  if (top > 0.6)
    for (const z of [-0.95, 0.95])
      kitCylinder([-4.6, -0.35, z], [-4.6, top - 0.4 * Math.tan(a) - 0.32, z], 0.09, kitPalette.steel, { sides: 10 });
  kitGroup(at(6, -0.2), () => kitBlock(plank, [0, 12.1], [-0.3, 0], [-1.2, 1.2], kitPalette.wood));
  for (let d = 0; d <= 12; d++) {
    segment(at(d, 0.01, 1.2), at(d, 0.01, d % 2 ? 0.95 : 0.7), '#5b4a22', d % 2 ? 1.2 : 2);
    if (d % 2 === 0) label(at(d, -0.62, 1.25), d + (d === 12 ? ' m' : ''), '#5b4a22', 10, true);
  }
  kitCylinder([end, -0.15, -1.35], [end, -0.15, 1.35], 0.16, kitPalette.steel, { sides: 12 });
  // 量角器
  const pivot = [end, -0.02, 1.35];
  kitArc(pivot, 2.2, Math.PI, Math.PI / 2, '#5b6f76', 1.4);
  for (let q = 0; q <= 90; q += 10) {
    const r = Math.PI - (q * Math.PI) / 180;
    segment(
      [pivot[0] + 2.2 * Math.cos(r), pivot[1] + 2.2 * Math.sin(r), pivot[2]],
      [pivot[0] + (q % 30 ? 2.05 : 1.9) * Math.cos(r), pivot[1] + (q % 30 ? 2.05 : 1.9) * Math.sin(r), pivot[2]],
      '#5b6f76',
      1.2
    );
  }
  kitArc(pivot, 1.5, Math.PI, Math.PI - a, kitPalette.red, 3);
  label([end - 1.0, 0.25 + 0.4 * sn, 1.4], p.angle + '°', '#a03a28', 13);
  // 角度把手
  sphere(at(0, 0, 1.35), 0.24, '#f0b429');
  label(at(0, 0.45, 1.35), '拖曳改角度', '#8a5a00', 10, true);
  // 等時間位置
  if (moving)
    kitStrobe(simulation.duration / 8, 9).forEach((q, i) => {
      const d = q.s;
      if (i && t > i * (simulation.duration / 8) + 0.02)
        kitLine(
          [
            at(d - 0.45, 0.02, 0.5),
            at(d + 0.45, 0.02, 0.5),
            at(d + 0.45, 0.02, -0.5),
            at(d - 0.45, 0.02, -0.5),
            at(d - 0.45, 0.02, 0.5)
          ],
          '#c0602a',
          1.6
        );
    });
  const block = kitFrame(at(s.s, 0), { tilt: -a });
  kitGroup(point(s), () => {
    kitBlock(block, [-0.45, 0.45], [0, 0.8], [-0.5, 0.5], '#c98b4d');
    for (const y of [0.25, 0.5]) segment(block(-0.42, y, 0.505), block(0.42, y + 0.05, 0.505), '#8f5e2c', 1.2);
  });
  const rows = [
    { name: '下滑力 mg sinα', value: drive, color: '#a44e62', text: kitNewton(drive) },
    { name: '最大靜摩擦 μₛN', value: limit, color: '#267b69', text: kitNewton(limit) },
    { name: '實際摩擦力', value: s.friction, color: '#a76d33', text: kitNewton(s.friction) }
  ];
  kitBars([0.6, 4.3, -2.2], 8.4, 3.9, {
    title: moving ? '下滑力超過最大靜摩擦：會滑' : '下滑力未超過最大靜摩擦：不會滑',
    max: W,
    rows,
    marks: [{ value: limit, color: '#267b69' }],
    caption: moving
      ? 'a = g(sinα − μₖcosα) = ' + s.ax.toFixed(2) + ' m/s²，式中沒有質量'
      : '臨界角 = arctan μₛ = ' + ((Math.atan(s.mus) * 180) / Math.PI).toFixed(1) + '°，與質量無關'
  });
}
// 滑輪、橫桿與底座；兩側繩子距離滑輪中心 r。
function kitPulleyRig(cy, r, angle, solid) {
  const at = kitFrame([0, 0, 0]);
  kitBlock(at, [-4.4, 4.4], [-0.75, -0.35], [-1.9, 1.7], kitPalette.darkWood);
  kitFlush();
  kitCylinder([0, -0.35, -1.35], [0, cy + 0.4, -1.35], 0.17, kitPalette.steel, { sides: 12 });
  kitCylinder([0, cy, -1.5], [0, cy, 0.3], 0.13, kitPalette.dark, { sides: 10 });
  kitPulley([0, cy, 0], r, angle, { solid });
}
function drawAtwoodMachine(s) {
  const p = params,
    cy = 9.5,
    r = 2;
  kitPulleyRig(cy, r, s.s / r, false);
  kitRuler([-4.05, 0, -0.6], 'y', 0, 8, 1, { width: 0.45, every: 2 });
  for (const [x, y, m, color, name] of [
    [-2, s.y, p.m1, '#5c8fc0', 'm₁'],
    [2, s.y2, p.m2, '#cf7a45', 'm₂']
  ]) {
    segment([x, cy, 0], [x, y + 0.65, 0], '#3f4d54', 2);
    kitWeight([x, y + 0.65, 0], m, { size: 1.05, color });
    label([x + (x < 0 ? -1.15 : 1.15), y - 0.3, 0.6], name + ' ' + m + ' kg', color, 11);
    segment([x - 0.8, 4.65, 0], [x + 0.8, 4.65, 0], '#2f6f5f', 1.3, true);
  }
  label([0, 4.6, 0], '起點', '#2f6f5f', 10, true);
  const w1 = p.m1 * p.g,
    w2 = p.m2 * p.g,
    T = s.tension;
  kitBars([5, 2.2, -1.6], 8.6, 5, {
    title: '張力介於兩個重量之間',
    max: Math.max(w1, w2) * 1.05,
    rows: [
      { name: '左重 m₁g', value: w1, color: '#5c8fc0', text: kitNewton(w1) },
      { name: '繩張力 T', value: T, color: '#5d6fb0', text: kitNewton(T) },
      { name: '右重 m₂g', value: w2, color: '#cf7a45', text: kitNewton(w2) }
    ],
    marks: [{ value: T, color: '#5d6fb0' }],
    caption:
      Math.abs(s.a) < 1e-9
        ? '兩側等重：T = mg，靜止'
        : '兩物加速度大小都是 ' + Math.abs(s.a).toFixed(2) + ' m/s²，' + (s.a > 0 ? '左升右降' : '左降右升')
  });
}
function drawTablePulley(s) {
  const p = params,
    E = 2.6,
    r = 0.4,
    px = E + r,
    py = 6 - r,
    hx = px + r,
    f = p.mu * p.m * p.g,
    w2 = p.m2 * p.g;
  kitTable([-6.6, E], [-1.6, 1.6], 5.6, -0.45, 1.3);
  kitRuler([-3, 5.61, 0.75], 'x', 0, 5, 1, { width: 0.6 });
  kitFlush();
  const at = kitFrame([s.x, 5.6, 0]);
  segment([s.x + 0.6, 6, 0], [px, 6, 0], '#3f4d54', 2);
  kitGroup([s.x, 6, 0], () => {
    kitBlock(at, [-0.6, 0.6], [0, 0.8], [-0.5, 0.5], '#c98b4d');
    for (const y of [0.25, 0.52]) segment(at(-0.57, y, 0.505), at(0.57, y + 0.04, 0.505), '#8f5e2c', 1.2);
  });
  label([s.x, 6.45, 0], 'm ' + p.m + ' kg', '#7a4a1c', 11);
  // 桌緣滑輪與懸掛槽碼
  kitBlock(kitFrame([0, 0, 0]), [E - 0.1, px + 0.05], [5.25, 5.42], [-0.32, -0.2], kitPalette.dark);
  kitPulley([px, py, 0], r, -s.s / r, { width: 0.22 });
  segment([hx, py, 0], [hx, s.y2 + 0.4, 0], '#3f4d54', 2);
  kitWeight([hx, s.y2 + 0.4, 0], p.m2, { size: 0.9, max: 8, color: '#cf7a45' });
  label([hx + 1.15, s.y2 - 0.3, 0.3], 'm₂ ' + p.m2 + ' kg', '#a0521f', 11);
  kitRuler([hx + 0.7, 0, -0.5], 'y', -0.4, 5.2, 1, { width: 0.45 });
  kitBars([-5.5, 0.4, -1.3], 7.4, 4.3, {
    title: '懸掛重量要同時帶動兩個物體',
    max: Math.max(w2, f, s.tension) * 1.05,
    rows: [
      { name: '懸掛重 m₂g', value: w2, color: '#cf7a45', text: kitNewton(w2) },
      { name: '繩張力 T', value: s.tension, color: '#5d6fb0', text: kitNewton(s.tension) },
      { name: '摩擦力 μmg', value: f, color: '#a76d33', text: kitNewton(f) }
    ],
    marks: [{ value: s.tension, color: '#5d6fb0' }],
    caption:
      'a = (m₂g − μmg) ÷ (m + m₂) = ' +
      s.ax.toFixed(2) +
      ' m/s²' +
      (s.ax > 0.005 ? '，所以 T < m₂g' : s.ax < -0.005 ? '：減速，T > m₂g' : '')
  });
}
function drawElevatorShaft(s) {
  const p = params,
    f = s.floor,
    y0 = s.groundY + 0.3,
    y1 = Math.max(1, 1 + 4.5 * p.a) + 5,
    U = Math.max(1, (y1 - y0) / 13),
    open = p.a < -p.g,
    at = kitFrame([0, 0, 0]);
  // 井壁、導軌與樓層線
  kitBlock(at, [-2.6, 2.6], [y0 - 0.4, y0], [-1.9, 1.5], '#8d9896');
  kitFlush();
  polygon(
    [
      [-2.6, y0, -1.75],
      [2.6, y0, -1.75],
      [2.6, y1, -1.75],
      [-2.6, y1, -1.75]
    ],
    '#c6d0cd',
    '#8d9a98'
  );
  kitFlush();
  const gap = U > 1.6 ? 6 : 3;
  for (let y = Math.ceil(y0 / gap) * gap, i = 0; y < y1 && i < 20; y += gap, i++) {
    segment([-2.6, y, -1.7], [2.6, y, -1.7], '#93a29f', 1.4);
    label([-3.1, y - 0.1, -1.7], y + ' m', '#5b6f76', 10, true);
  }
  for (const x of [-2.3, 2.3]) segment([x, y0, -1.6], [x, y1, -1.6], '#6d7d82', 3);
  kitFlush();
  // 車廂
  if (!open) segment([0, f + 3.6, -0.2], [0, y1, -0.2], '#3f4d54', 3);
  kitGroup([0, f + 1.8, -1.4], () => {
    kitBlock(at, [-1.7, 1.7], [f, f + 3.4], [-1.4, -1.3], '#dfe5de');
    kitBlock(at, [-1.7, -1.6], [f, f + 3.4], [-1.3, 1.1], '#b9c7c4');
    kitBlock(at, [1.6, 1.7], [f, f + 3.4], [-1.3, 1.1], '#b9c7c4');
  });
  kitGroup([0, f - 0.1, -0.6], () => kitBlock(at, [-1.75, 1.75], [f - 0.2, f], [-1.4, 1.15], '#7f9096'));
  if (!open)
    kitGroup([0, f + 3.5, -0.6], () => kitBlock(at, [-1.75, 1.75], [f + 3.4, f + 3.6], [-1.4, 1.15], '#7f9096'));
  kitGroup([0, f + 0.2, 0], () => {
    kitBlock(at, [-0.6, 0.6], [f, f + 0.35], [-0.45, 0.45], '#3f5560');
    kitBlock(at, [-0.55, 0.55], [f + 0.35, f + 0.36], [-0.4, 0.4], '#dfe5e7');
  });
  kitPerson([0, s.y - 0.65, 0], { size: 1 });
  if (open) label([0, s.y + 1.4, 0], '雙腳離開體重計', '#a03a28', 11);
  // 加速度箭頭（與速度分開畫在車廂旁）
  if (Math.abs(p.a) > 0.05)
    arrow(
      [2.15, f + 1.7, 0.6],
      [2.15, f + 1.7 + Math.sign(p.a) * (0.6 + 0.16 * Math.abs(p.a)), 0.6],
      quantityColors.acceleration,
      'a'
    );
  // 放大的體重計刻度盤
  const W = p.m * p.g,
    full = p.m * Math.max(p.g + 8, 2 * p.g),
    size = 5.4 * U,
    ratio = s.N / W;
  kitBoard([3.6 * U + 0.4, (y0 + y1) / 2 - size * 0.45, -0.6], size * 1.15, size, '體重計讀數 ' + kitNewton(s.N), b => {
    const C = [0.5, 0.42],
      R = 0.34,
      spot = (r, q) => b(C[0] + (r / 1.15) * Math.cos(q), C[1] + r * Math.sin(q)),
      ang = v => Math.PI * (1.15 - 1.3 * Math.min(1, v / full));
    const arc = (r, a, z, color, width) =>
      kitLine(
        Array.from({ length: 31 }, (_, i) => spot(r, ang(a + ((z - a) * i) / 30))),
        color,
        width
      );
    arc(R, 0, W, '#7fa9c4', 7);
    arc(R, W, full, '#e2a27e', 7);
    for (let i = 0; i <= 10; i++)
      kitLine([spot(R * 0.88, ang((full * i) / 10)), spot(R * 1.05, ang((full * i) / 10))], '#4b5a61', 1.3);
    kitLine([spot(R * 0.7, ang(W)), spot(R * 1.18, ang(W))], '#267b69', 3);
    label(spot(R * 1.22, ang(W)), '靜止時 mg = ' + kitNewton(W), '#267b69', 10);
    kitLine([b(...C), spot(R * 0.95, ang(s.N))], '#c8321f', 4);
    polygon(
      Array.from({ length: 12 }, (_, i) => spot(0.035, (i * TAU) / 12)),
      '#3f4d54',
      '#3f4d54'
    );
    label(
      b(0.5, 0.08),
      s.N < 1e-9
        ? '失重：讀數為零，重力仍在'
        : Math.abs(ratio - 1) < 0.005
          ? '沒有加速度：讀數等於重量'
          : (ratio > 1 ? '超重' : '讀數變小') + '：是重量的 ' + ratio.toFixed(2) + ' 倍',
      '#24424d',
      11
    );
  });
}
