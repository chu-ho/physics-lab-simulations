'use strict';
// 運動學五題：公路加速、鉛直上拋、渡河、追及、終端速度。
// 共同做法：等時間間隔留下位置，後方記錄板同步畫出 v–t 或 x–t 圖。
function kitRoad(x0, x1, z0, z1, u) {
  const y = -0.02 * u,
    n = 24,
    dx = (x1 - x0) / n;
  for (let i = 0; i < n; i++) {
    const a = x0 + i * dx,
      strip = (za, zb, color) =>
        polygon(
          [
            [a, y, za],
            [a + dx, y, za],
            [a + dx, y, zb],
            [a, y, zb]
          ],
          color,
          color
        );
    strip(z0 - 0.7 * u, z1 + 0.7 * u, '#9db88f');
  }
  kitFlush();
  for (let i = 0; i < n; i++) {
    const a = x0 + i * dx;
    polygon(
      [
        [a, 0, z0],
        [a + dx, 0, z0],
        [a + dx, 0, z1],
        [a, 0, z1]
      ],
      '#7d868a',
      '#7d868a'
    );
  }
  kitFlush();
  for (const z of [z0 + 0.12 * u, z1 - 0.12 * u]) segment([x0, 0, z], [x1, 0, z], '#f4f4ec', 2);
}
// 全程 x 的範圍（含 0），供道路與刻度使用。
function kitSpanX(keys = ['x']) {
  const v = plotSamples.flatMap(s => keys.map(k => s[k]));
  return [Math.min(0, ...v), Math.max(0, ...v)];
}
function drawAccelerationRoad(s) {
  const p = params,
    c = s.unit,
    [lo, hi] = kitSpanX(),
    L = Math.max(hi - lo, 30 * c),
    mid = (lo + hi) / 2,
    x0 = mid - L / 2 - 3 * c,
    x1 = mid + L / 2 + 3 * c;
  kitRoad(x0, x1, -2.1 * c, 2.1 * c, c);
  kitRuler([0, 0.01, 2.5 * c], 'x', lo - 1.5 * c, hi + 1.5 * c, nice(L / 12), { width: 0.9 * c });
  kitFlush();
  // 每秒一個標記：前進時在近側、倒退時在遠側，間距就是那一秒走的距離。
  const marks = kitStrobe(p.T > 10 ? 2 : 1, 16);
  marks.forEach((q, i) => {
    const z = (q.vx < 0 ? -1.5 : 1.5) * c,
      foot = [q.x, 0, z];
    kitCylinder(foot, [q.x, 0.55 * c, z], 0.2 * c, '#e08a3c', { r2: 0.05 * c, sides: 10 });
    if (Math.abs(q.vx) > 0.05 && $('vectors').checked)
      arrow([q.x, 0.55 * c, z], [q.x + q.vx * velocityScale * 0.8, 0.55 * c, z], '#4f94a3', '');
    label([q.x, 0.7 * c, z], i * (p.T > 10 ? 2 : 1) + ' s', '#8a4a12', 10, true);
  });
  kitCar([s.x, 0, 0], { size: c, roll: s.x / c });
  const w = 0.62 * L,
    vr = kitRange('vx');
  kitGraph([mid - w / 2, 2.6 * c, -3 * c], w, 0.24 * L + 2 * c, {
    title: '速度—時間圖：斜率是加速度，面積是位移',
    x: [0, p.T],
    y: vr,
    xLabel: 't (s)',
    yLabel: 'v (m/s)',
    curves: [
      { f: q => p.v + p.a * q, color: '#8fb1bb', width: 1.6, dashed: true, steps: 1 },
      { f: q => p.v + p.a * q, to: t, fill: '#f3cf9c', color: '#06647b', width: 3 }
    ],
    dots: [{ x: t, y: s.vx }],
    caption:
      'v = ' +
      p.v +
      (p.a < 0 ? ' − ' : ' + ') +
      Math.abs(p.a) +
      ' × ' +
      t.toFixed(1) +
      ' = ' +
      s.vx.toFixed(1) +
      ' m/s　　面積 = 位移 = ' +
      s.x.toFixed(1) +
      ' m'
  });
}
function drawVerticalThrow(s) {
  const p = params,
    H = simulation.peak,
    u = H / 9,
    floor = kitFrame([0, 0, 0]);
  kitBlock(floor, [-5 * u, 12.6 * u], [-0.25 * u, 0], [-2 * u, 1.6 * u], '#9db88f');
  kitFlush();
  // 樓房與投擲者
  if (p.h > 0) {
    kitGroup([-2.6 * u, p.h / 2, -0.4 * u], () => {
      kitBlock(floor, [-4.2 * u, -0.9 * u], [0, p.h], [-1.6 * u, 0.9 * u], '#c9b8a2');
      const rows = Math.max(1, Math.floor(p.h / (1.5 * u)));
      for (let i = 0; i < rows; i++)
        for (const x of [-3.7, -2.5, -1.8])
          polygon(
            [
              [x * u, (0.35 + i * 1.5) * u, 0.92 * u],
              [(x + 0.55) * u, (0.35 + i * 1.5) * u, 0.92 * u],
              [(x + 0.55) * u, Math.min(p.h - 0.1 * u, (1.15 + i * 1.5) * u), 0.92 * u],
              [x * u, Math.min(p.h - 0.1 * u, (1.15 + i * 1.5) * u), 0.92 * u]
            ],
            '#7fa3b5',
            '#5b6f76'
          );
    });
  }
  kitPerson([-1.35 * u, p.h, 0], { size: 0.75 * u, arms: 1 });
  kitRuler([2.9 * u, 0, 0], 'y', 0, H * 1.04, nice(H / 8), { width: 0.45 * u });
  // 等時間殘影：上升排在左、下降排在右，同一高度可以直接對照速率。
  const dt = simulation.strobe;
  kitStrobe(dt, 40).forEach((q, i) => {
    const rising = q.vy > 0,
      x = (rising ? 1.0 : 1.9) * u;
    sphere([x, q.y, 0], 0.15 * u, rising ? '#5c9ec4' : '#d9824a');
    if ($('vectors').checked && Math.abs(q.vy) > 0.05)
      arrow([x, q.y, 0], [x, q.y + q.vy * velocityScale * 0.7, 0], '#4f94a3', '');
    label([x + (rising ? -0.42 : 0.42) * u, q.y - 0.1 * u, 0], (i * dt).toFixed(1) + ' s', '#5b6f76', 9, true);
  });
  if (p.v > 0) {
    segment([-0.6 * u, H, 0], [2.9 * u, H, 0], '#8b5ac4', 1.4, true);
    if (t >= p.v / p.g) label([1.4 * u, H + 0.15 * u, 0], '最高點：v = 0，加速度仍是 g 向下', '#7443ad', 11);
  }
  sphere([0, s.y, 0], 0.26 * u, '#e8703a');
  arrow([-0.42 * u, s.y, 0], [-0.42 * u, s.y - 1.3 * u, 0], quantityColors.acceleration, 'g');
  const T = simulation.duration;
  kitGraph([4.6 * u, 1.6 * u, -0.6 * u], 7.6 * u, 5.6 * u, {
    title: '速度—時間圖：斜率一直是 −g',
    x: [0, T],
    y: kitRange('vy'),
    xLabel: 't (s)',
    yLabel: 'v (m/s)',
    curves: [
      { f: q => p.v - p.g * q, color: '#8fb1bb', width: 1.6, dashed: true, steps: 1 },
      { f: q => p.v - p.g * q, to: t, color: '#06647b', width: 3, steps: 1 }
    ],
    marks: p.v > 0 ? [{ x: p.v / p.g, color: '#8b5ac4', text: '最高點' }] : [],
    dots: [{ x: t, y: s.vy }],
    caption:
      '高度 ' + s.y.toFixed(1) + ' m · 速度 ' + (s.vy >= 0 ? '向上 ' : '向下 ') + Math.abs(s.vy).toFixed(1) + ' m/s'
  });
}
function drawRiverCrossing(s) {
  const p = params,
    u = Math.max(1, p.width / 9),
    T = simulation.duration,
    drift = s.drift;
  const right = simulation.reach,
    left = -right,
    heading = (p.angle * Math.PI) / 180,
    boatVel = [-p.v * Math.sin(heading), p.v * Math.cos(heading)],
    tileX = (right - left) / 36,
    bank = 2.6 * u;
  const strip = (z0, z1, y, color) => {
    for (let i = 0; i < 36; i++) {
      const x = left + i * tileX;
      polygon(
        [
          [x, y, z0],
          [x + tileX, y, z0],
          [x + tileX, y, z1],
          [x, y, z1]
        ],
        color,
        color
      );
    }
  };
  for (let j = 0; j < 4; j++) strip((p.width * j) / 4, (p.width * (j + 1)) / 4, 0.01, '#8cc3d1');
  strip(-bank, 0, 0.12 * u, '#a3c08c');
  strip(p.width, p.width + bank, 0.12 * u, '#a3c08c');
  kitFlush();
  for (const z of [0, p.width]) segment([left, 0.12 * u, z], [right, 0.12 * u, z], '#7b6a45', 4);
  if (Math.abs(p.u) > 0.05) {
    // 水面流向：短箭頭隨水流前進。
    const dir = Math.sign(p.u),
      len = Math.min(1.6 * u, (0.5 + Math.abs(p.u) * 0.3) * u),
      step = Math.max(3 * u, (right - left) / 9),
      shift = (((p.u * t) % step) + step) % step;
    for (const z of [0.2, 0.5, 0.8])
      for (let x = left + shift; x < right - 1e-9; x += step) {
        const tail = Math.max(left, Math.min(right, x)),
          tip = Math.max(left, Math.min(right, x + dir * len));
        if (Math.abs(tip - tail) < len * 0.9) continue;
        kitLine(
          [
            [tail, 0.03, z * p.width],
            [tip, 0.03, z * p.width],
            [tip - dir * 0.3 * u, 0.03, z * p.width - 0.2 * u],
            [tip, 0.03, z * p.width],
            [tip - dir * 0.3 * u, 0.03, z * p.width + 0.2 * u]
          ],
          '#3d7f97',
          1.8
        );
      }
  }
  // 起點碼頭、正對岸旗標與實際靠岸點
  const at = kitFrame([0, 0, 0]),
    flag = (x, z, color, text) => {
      kitCylinder([x, 0.1 * u, z], [x, 1.9 * u, z], 0.05 * u, '#5a6a70', { sides: 8 });
      polygon(
        [
          [x, 1.9 * u, z],
          [x + 0.9 * u, 1.62 * u, z],
          [x, 1.34 * u, z]
        ],
        color,
        kitShade(color, 0.7)
      );
      label([x, 2.0 * u, z], text, color, 11);
    };
  kitBlock(at, [-0.8 * u, 0.8 * u], [0.02, 0.2 * u], [-1.6 * u, 0.15 * u], kitPalette.wood);
  label([0, 0.2 * u, -1.7 * u], '出發', '#5b4a22', 11);
  segment([0, 0.05, 0], [0, 0.05, p.width], '#4f6b74', 1.4, true);
  segment([0, 0.05, 0], [drift, 0.05, p.width], '#cf7632', 1.8, true);
  const far = p.width + 0.7 * u;
  flag(0, far, '#2f7f55', '正對岸');
  if (Math.abs(drift) > 0.4 * u) {
    flag(drift, far, '#c0502a', '靠岸點');
    kitDimension(
      [0, 0.16 * u, far + 1.1 * u],
      [drift, 0.16 * u, far + 1.1 * u],
      [0, 0, 0.3 * u],
      '漂流 ' + Math.abs(drift).toFixed(1) + ' m',
      '#a0421f'
    );
  }
  label(
    [0, 0.5 * u, -2.1 * bank],
    (Math.abs(drift) < 0.05 ? '合速度正對對岸：路徑最短' : '合速度偏向' + (drift > 0 ? '下游' : '上游')) +
      ' · 渡河 T = 河寬 ÷ (v cosθ) = ' +
      T.toFixed(2) +
      ' s',
    '#24424d',
    12
  );
  // 小船：船頭朝航向（船相對水的速度方向）
  const c = point(s),
    boat = kitFrame([c[0], 0, c[2]], { size: 1.6 * u, yaw: Math.atan2(-boatVel[1], boatVel[0]) }),
    deck = [
      [-0.95, -0.4],
      [0.35, -0.42],
      [1.15, 0],
      [0.35, 0.42],
      [-0.95, 0.4]
    ];
  kitGroup([c[0], 0.2 * u, c[2]], () => {
    deck.forEach(([a, b], i) => {
      const [A, B] = deck[(i + 1) % deck.length];
      kitFace(
        [boat(a, 0.36, b), boat(A, 0.36, B), boat(A * 0.85, -0.02, B * 0.6), boat(a * 0.85, -0.02, b * 0.6)],
        '#b8643c',
        true,
        true
      );
    });
  });
  kitGroup([c[0], 0.5 * u, c[2]], () => {
    kitFace(
      deck.map(([a, b]) => boat(a * 0.93, 0.3, b * 0.9)),
      '#e3c48e',
      true,
      true
    );
    kitBlock(boat, [-0.55, -0.35], [0.3, 0.42], [-0.34, 0.34], kitPalette.darkWood);
    kitBlock(boat, [0.1, 0.3], [0.3, 0.42], [-0.34, 0.34], kitPalette.darkWood);
  });
  if ($('vectors').checked) {
    // v地 = v船／水 + v水／地：水流接在船／水的尖端，終點就是 v 箭頭尖端。
    const y = c[1],
      tip = [c[0] + boatVel[0] * velocityScale, y, c[2] + boatVel[1] * velocityScale];
    arrow(c, tip, '#8b5ac4', '船／水');
    arrow(tip, [tip[0] + p.u * velocityScale, y, tip[2]], '#1f5f8a', '水流');
  }
}
function drawPursuitRoad(s) {
  const p = params,
    c = s.unit,
    [lo, hi] = kitSpanX(['x', 'x2']),
    L = hi - lo,
    mid = (lo + hi) / 2,
    lane = -2.6 * c;
  kitRoad(lo - 4 * c, hi + 4 * c, -3.9 * c, 1.3 * c, c);
  segment([lo - 4 * c, 0.01, lane / 2], [hi + 4 * c, 0.01, lane / 2], '#f4f4ec', 1.6, true);
  kitRuler([0, 0.01, 1.7 * c], 'x', lo - 2 * c, hi + 2 * c, nice(L / 12), { width: 0.9 * c });
  kitFlush();
  kitCar([s.x2, 0, lane], {
    size: c,
    yaw: p.v2 < 0 ? Math.PI : 0,
    roll: (s.x2 * (p.v2 < 0 ? -1 : 1)) / c,
    color: kitPalette.blue
  });
  kitCar([s.x, 0, 0], { size: c, roll: s.x / c });
  label([s.x, 1.5 * c, 0], '後車', '#a03a28', 11);
  label([s.x2, 1.5 * c, lane], '前車', '#2a628f', 11);
  if ($('vectors').checked)
    arrow([s.x2, 0.7 * c, lane], [s.x2 + p.v2 * velocityScale, 0.7 * c, lane], quantityColors.velocity, 'v₂');
  const ahead = s.x2 - s.x;
  if (Math.abs(ahead) > 2 * c)
    kitDimension(
      [s.x, 2.7 * c, lane / 2],
      [s.x2, 2.7 * c, lane / 2],
      [0, 0.35 * c, 0],
      (ahead > 0 ? '相距 ' : '已超前 ') + Math.abs(ahead).toFixed(1) + ' m'
    );
  const w = 0.6 * L,
    hit = simulation.meet,
    f1 = q => p.v * q + 0.5 * p.a * q * q,
    f2 = q => p.gap + p.v2 * q,
    dots = [
      { x: t, y: f1(t), color: '#c8543f' },
      { x: t, y: f2(t), color: '#3f7fb5' }
    ];
  if (hit !== null && t >= hit) dots.push({ x: hit, y: f1(hit), color: '#8b5ac4', r: 0.045 });
  kitGraph([mid - w / 2, 4 * c, -4.8 * c], w, 0.22 * L + 2 * c, {
    title: '位置—時間圖：兩線交點就是追上的時刻',
    x: [0, 12],
    y: [lo, hi * 1.05],
    xLabel: 't (s)',
    yLabel: 'x (m)',
    curves: [
      { f: f1, color: '#dba79c', width: 1.6, dashed: true },
      { f: f2, color: '#9dbdd6', width: 1.6, dashed: true, steps: 1 },
      { f: f1, to: t, color: '#c8543f', width: 3 },
      { f: f2, to: t, color: '#3f7fb5', width: 3, steps: 1 }
    ],
    marks: hit !== null ? [{ x: hit, color: '#8b5ac4', text: hit.toFixed(2) + ' s' }] : [],
    dots,
    caption:
      '相對速度 ' +
      (s.vx - p.v2).toFixed(1) +
      ' m/s　　' +
      (hit === null
        ? '12 秒內追不上'
        : t >= hit
          ? '已在 ' + hit.toFixed(2) + ' s 追上'
          : '預計 ' + hit.toFixed(2) + ' s 追上')
  });
}
function drawTerminalFall(s) {
  const p = params,
    D = simulation.drop,
    u = D / 11,
    step = nice(D / 8);
  kitRuler([-3.6 * u, 0, 0], 'y', -D, 0, step, { width: 0.45 * u, show: v => Math.abs(v) });
  label([-3.4 * u, 0.25 * u, 0], '下落距離', '#5b4a22', 10);
  segment([-1.4 * u, 0, 0], [1.4 * u, 0, 0], '#607a82', 2);
  // 每秒留下位置：間距先變大，接近終端速率後固定。
  const marks = kitStrobe(1, 11);
  marks.forEach((q, i) => {
    sphere([2.1 * u, q.y, 0], 0.13 * u, '#d9824a');
    if (!i) return;
    const prev = marks[i - 1],
      gap = q.fall - prev.fall;
    segment([2.4 * u, prev.y, 0], [2.4 * u, q.y, 0], '#2f6f5f', 1.4);
    for (const y of [prev.y, q.y]) segment([2.25 * u, y, 0], [2.55 * u, y, 0], '#2f6f5f', 1.4);
    label([3.05 * u, (prev.y + q.y) / 2 - 0.1 * u, 0], gap.toFixed(1) + ' m', '#2f6f5f', 10, true);
  });
  if (t > 0) label([2.4 * u, 0.2 * u, 0], '每 1 秒落下', '#2f6f5f', 10);
  // 無阻力對照球，落出範圍後不畫
  const free = 0.5 * p.g * t * t;
  if (free <= D) {
    sphere([-1.9 * u, -free, 0], 0.2 * u, '#9fb0b6');
    label([-1.9 * u, -free + 0.25 * u, 0], '無阻力', '#5b6f76', 10);
  }
  // 降落傘與人：中心在 s.y
  const y = s.y,
    n = 12,
    rim = i => [0.95 * u * Math.cos((i * TAU) / n), y + 1.35 * u, 0.95 * u * Math.sin((i * TAU) / n)],
    mid = i => [0.62 * u * Math.cos((i * TAU) / n), y + 1.78 * u, 0.62 * u * Math.sin((i * TAU) / n)],
    top = [0, y + 1.95 * u, 0];
  kitGroup([0, y + 1.6 * u, 0], () => {
    for (let i = 0; i < n; i++) {
      const color = i % 2 ? '#f2f0e6' : '#d8583f';
      kitFace([rim(i + 1), rim(i), mid(i), mid(i + 1)], color, true, true);
      kitFace([mid(i + 1), mid(i), top], color, true, true);
    }
  });
  for (let i = 0; i < n; i += 2) segment(rim(i), [0, y + 0.45 * u, 0], '#6a7a80', 1);
  kitPerson([0, y - 0.42 * u, 0], { size: 0.5 * u, arms: 0.8 });
  // 阻力與重力用同一比例：等長時就是終端速率
  const f = 1.7 * u,
    ratio = s.down / s.terminal;
  arrow([-0.55 * u, y, 0], [-0.55 * u, y - f, 0], '#a44e62', 'mg');
  if (ratio > 0.02) arrow([-0.55 * u, y + 0.1 * u, 0], [-0.55 * u, y + 0.1 * u + f * ratio, 0], '#267b69', 'bv');
  kitGraph([4.8 * u, -0.85 * D, -0.5 * u], 10.5 * u, 7.4 * u, {
    title: '速率—時間圖',
    x: [0, 10],
    y: [0, s.terminal * 1.25],
    xLabel: 't (s)',
    yLabel: 'v (m/s)',
    curves: [
      {
        f: q => p.g * q,
        to: Math.min(10, (1.25 * s.terminal) / p.g),
        color: '#9fb0b6',
        width: 1.8,
        dashed: true,
        steps: 1
      },
      { f: q => s.terminal * (1 - Math.exp((-q * p.b) / p.m)), color: '#8fb1bb', width: 1.6, dashed: true },
      { f: q => s.terminal * (1 - Math.exp((-q * p.b) / p.m)), to: t, color: '#06647b', width: 3 }
    ],
    marks: [{ y: s.terminal, color: '#8b5ac4', text: '終端速率 ' + s.terminal.toFixed(1), at: 0.72 }],
    dots: [{ x: t, y: s.down }],
    caption:
      '阻力是重力的 ' + (100 * ratio).toFixed(0) + '%' + (ratio > 0.99 ? '：合力幾乎為零，等速下落' : '：仍在加速')
  });
}
