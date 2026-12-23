'use strict';
// 振動六題：水平彈簧、受迫振動、單擺、有質量彈簧、高空彈跳，以及單擺共用的支架與角度盤。
function drawSpringTrack(s) {
  const p = params,
    size = 0.62,
    half = Math.max(1.15 * p.A, 2.6),
    left = -5.6,
    x1 = half + 1,
    E = 0.5 * p.k * p.A * p.A;
  kitAirTrack([left - 0.4, x1], 0);
  kitRuler([0, -0.5, 0.5], 'x', -4, Math.floor(x1), 0.5, { width: 0.45, every: 2 });
  kitFlush();
  kitWall(left, [-0.5, 1.5], -1);
  kitSpring([left, 0.2, 0], [s.x - size, 0.2, 0], { r: 0.22, turns: 14 });
  kitGlider([s.x, 0, 0], { size, load: Math.ceil(p.m / 2) });
  label([s.x, 0.4 + 0.11 * Math.ceil(p.m / 2), 0.4], p.m + ' kg', '#2c5f8a', 11);
  segment([0, -0.5, 0.45], [0, 2.1, -0.4], '#2f6f5f', 1.6, true);
  label([0, -1.35, 0.6], '平衡位置', '#2f6f5f', 11);
  for (const x of [-p.A, p.A]) segment([x, -0.05, 0.4], [x, 0.7, 0.4], '#a77f4e', 1.4, true);
  // 位能曲線和軌道的位置對齊
  const w = (2 * half) / 0.8,
    y0 = 2.1;
  segment([s.x, 0.6, 0], [s.x, y0 + 0.8, -0.4], '#8f9ea3', 1.3, true);
  kitGraph([-half - 0.13 * w, y0, -0.4], w, 4.1, {
    title: '位能曲線（橫軸和軌道對齊）',
    x: [-half, half],
    y: [0, E * 1.25],
    xLabel: 'x (m)',
    yLabel: '能量 (J)',
    curves: [
      { f: x => 0.5 * p.k * x * x, from: -1.1 * p.A, to: 1.1 * p.A, color: '#7443ad', width: 2.6 },
      {
        points: [
          [-p.A, E],
          [p.A, E]
        ],
        color: '#24424d',
        width: 1.6,
        dashed: true
      },
      {
        points: [
          [s.x, 0],
          [s.x, s.U]
        ],
        color: '#7443ad',
        width: 7
      },
      {
        points: [
          [s.x, s.U],
          [s.x, E]
        ],
        color: '#267b69',
        width: 7
      }
    ],
    dots: [{ x: s.x, y: s.U }],
    caption:
      '紫＝位能、綠＝動能，總高不變；T = 2π√(m/k) = ' + (TAU * Math.sqrt(p.m / p.k)).toFixed(2) + ' s，與振幅無關'
  });
}
function drawDrivenMotor(s) {
  const p = params,
    u = s.unit,
    [lo, hi] = kitSpanX(),
    left = lo - 3.4 * u,
    x1 = Math.max(hi + 1.4 * u, 3 * u),
    size = 0.8 * u;
  kitAirTrack([left - 0.4 * u, x1], 0, u);
  const step = nice((x1 - left) / 14);
  kitRuler([0, -0.5 * u, 0.5 * u], 'x', left + 0.6 * u, x1 - 0.3 * u, step, { width: 0.45 * u, every: 2 });
  kitFlush();
  kitWall(left, [-0.5 * u, 1.5 * u], -1, u);
  kitSpring([left, 0.2 * u, 0], [s.x - size, 0.2 * u, 0], { r: 0.2 * u, turns: 13 });
  kitGlider([s.x, 0, 0], { size, color: '#5b7f94' });
  segment([0, -0.5 * u, 0.45 * u], [0, 1.1 * u, 0.45 * u], '#2f6f5f', 1.6, true);
  // 車上的偏心馬達：轉臂的水平投影就是驅動力
  const c = [s.x, 1.15 * u, 0.1 * u],
    q = p.w * t,
    r = 0.55 * u,
    tip = [c[0] + r * Math.cos(q), c[1] + r * Math.sin(q), 0.35 * u];
  kitGroup([s.x, 0.7 * u, 0], () => {
    kitBlock(kitFrame([s.x, 0, 0]), [-0.3 * u, 0.3 * u], [0.34 * u, 0.95 * u], [-0.3 * u, 0.2 * u], kitPalette.dark);
    kitCylinder([c[0], c[1], -0.25 * u], [c[0], c[1], 0.25 * u], 0.26 * u, '#8d9aa0', { sides: 18 });
  });
  kitGroup([c[0], c[1], 0.4 * u], () => {
    segment([c[0], c[1], 0.3 * u], tip, '#24424d', 5);
    kitCylinder([tip[0], tip[1], 0.27 * u], [tip[0], tip[1], 0.45 * u], 0.15 * u, kitPalette.brass, { sides: 16 });
  });
  ring([c[0], c[1], 0.36 * u], r, 'xy', '#9fb0b5', 1.2);
  if (p.F) {
    const y = c[1] + r + 0.3 * u,
      len = ((1.5 * u * p.F) / 10) * Math.cos(q);
    segment([tip[0], tip[1], tip[2]], [tip[0], y, tip[2]], '#8f9ea3', 1.2, true);
    if (Math.abs(len) > 0.04 * u) arrow([s.x, y, 0.36 * u], [s.x + len, y, 0.36 * u], '#c0602a', 'F');
  }
  const amp = w => p.F / Math.hypot(p.k - p.m * w * w, p.c * w),
    w0 = Math.sqrt(p.k / p.m),
    peak = Math.max(
      1e-3,
      ...plotSamples.slice(360).map(q => Math.abs(q.q)),
      ...Array.from({ length: 291 }, (_, i) => amp(0.2 + 0.02 * i))
    ),
    recent = Math.max(...kitHistory(q => Math.abs(q.q), Math.max(0, t - 5)).map(q => q[1])),
    wide = 9.4 * u;
  kitGraph([(left + x1) / 2 - wide / 2, 2.8 * u, -0.5 * u], wide, 4.8 * u, {
    title: '驅動頻率掃過去，哪裡振得最大？',
    x: [0, 6],
    y: [0, peak * 1.15],
    xLabel: 'Ω (rad/s)',
    yLabel: '穩態振幅 (m)',
    curves: [{ f: amp, from: 0.2, color: '#7443ad', width: 3, steps: 180 }],
    marks: w0 <= 6 ? [{ x: w0, color: '#2f6f5f', text: 'ω₀ = ' + w0.toFixed(2) }] : [],
    dots: [
      { x: p.w, y: Math.min(recent, peak * 1.15), color: '#f0c64a' },
      { x: p.w, y: amp(p.w) }
    ],
    caption:
      '紅點：這個 Ω 的穩態振幅 ' + amp(p.w).toFixed(2) + ' m；黃點：最近 5 s 實際最大位移 ' + recent.toFixed(2) + ' m'
  });
}
// 單擺支架：後方立柱、伸出的軸，以及以支點為中心的角度盤。
function kitPendulumFrame(pivot, floor, L, u, most = 90) {
  const z = pivot[2] - 1.1 * u,
    r = 0.36 * L,
    at = kitFrame([pivot[0], floor, z]);
  kitBlock(at, [-1.3 * u, 1.3 * u], [0, 0.18 * u], [-0.7 * u, 0.7 * u], kitPalette.dark);
  kitCylinder([pivot[0], floor + 0.18 * u, z], [pivot[0], pivot[1] + 0.25 * u, z], 0.1 * u, kitPalette.steel, {
    sides: 12
  });
  kitFlush();
  const top = Math.max(90, Math.ceil(most / 10) * 10),
    dir = (d, k) => [
      pivot[0] + k * r * Math.sin((d * Math.PI) / 180),
      pivot[1] - k * r * Math.cos((d * Math.PI) / 180),
      pivot[2] - 0.4 * u
    ],
    face = [];
  for (let d = -top; d <= top; d += 5) face.push(dir(d, 1.12));
  polygon([dir(0, 0), ...face], '#fbfcf8e8', '#75868c');
  kitFlush();
  for (let d = -top; d <= top; d += 10) {
    segment(dir(d, d % 30 ? 0.98 : 0.9), dir(d, 1.1), '#4b5a61', d % 30 ? 1 : 1.8);
    if (d % 30 === 0) label(dir(d, 1.22), Math.abs(d) + '°', '#3f4d54', 10, true);
  }
  segment(dir(0, 0), dir(0, 1.1), '#2f6f5f', 1.4, true);
  kitCylinder([pivot[0], pivot[1], z], [pivot[0], pivot[1], pivot[2] + 0.12 * u], 0.07 * u, kitPalette.dark, {
    sides: 10
  });
  kitFlush();
}
// 大角度單擺週期與小角度週期的比：1 / agm(1, cos(θ₀/2))。
function kitPendulumRatio(A) {
  let a = 1,
    b = Math.cos(A / 2);
  for (let i = 0; i < 20; i++) [a, b] = [(a + b) / 2, Math.sqrt(a * b)];
  return 1 / a;
}
function drawPendulumClock(s) {
  const p = params,
    L = p.L,
    u = Math.max(0.45, L / 4),
    pivot = [0, 1 + L, 0],
    A = (p.angle * Math.PI) / 180,
    T0 = TAU * Math.sqrt(L / p.g),
    T = T0 * kitPendulumRatio(A),
    r = (0.16 + 0.05 * Math.cbrt(p.m)) * u;
  kitPendulumFrame(pivot, 1 - 0.9 * u, L, u, p.angle);
  const from = [L * Math.sin(A), pivot[1] - L * Math.cos(A), 0];
  segment(pivot, from, '#8f9ea3', 1.4, true);
  ring(from, r * 1.15, 'xy', '#c79a46', 2.4);
  kitArc(pivot, L, -Math.PI / 2 - A, -Math.PI / 2 + A, '#a77f4e', 1.2, true);
  label([from[0], from[1] - r - 0.15 * u, 0], '拖曳可改初角 ' + p.angle + '°', '#7a5a1a', 11, true);
  segment(pivot, point(s), '#3f4d54', 2.6);
  sphere(point(s), r, '#d8583f');
  label([s.x, s.y - r - 0.25 * u, 0], p.m + ' kg', '#8b2f20', 11, true);
  label([s.x * 0.62, pivot[1] - (pivot[1] - s.y) * 0.62, 0.1], 'L = ' + L + ' m', '#3f4d54', 11, true);
  const span = 2.5 * T,
    page = Math.floor(t / span) * span,
    x0 = (p.angle > 90 ? L : from[0]) + 1.5 * u,
    n = Math.floor(t / T + 1e-9);
  kitGraph([x0, 1 - 0.3 * u, 0], 8.6 * u, 5.2 * u, {
    title: '擺角—時間圖：量兩個峰的間隔',
    x: [page, page + span],
    y: [-p.angle * 1.12, p.angle * 1.12],
    xLabel: 't (s)',
    yLabel: '擺角 (°)',
    curves: [{ points: kitHistory('angle', page), color: '#06647b', width: 2.8 }],
    marks: Array.from({ length: 4 }, (_, i) => Math.ceil(page / T - 1e-9) + i)
      .filter(i => i > 0 && i * T <= page + span && i * T <= t + 1e-9)
      .map(i => ({ x: i * T, color: '#c0602a', text: (i * T).toFixed(2) + ' s' })),
    dots: [{ x: t, y: s.angle }],
    caption:
      (n ? '完成 ' + n + ' 次，每次 ' + T.toFixed(3) + ' s' : '等它回到起點，讀第一個週期') +
      '；2π√(L/g) = ' +
      T0.toFixed(3) +
      ' s'
  });
}
function drawMassiveSpring(s) {
  const p = params,
    n = s.nodes.length - 1,
    size = 0.55,
    half = Math.max(1.7, 1.2 * p.A) + 0.6;
  kitAirTrack([-4.6, half], 0);
  kitRuler([0, -0.5, 0.5], 'x', -4, Math.floor(half * 2) / 2, 0.5, { width: 0.45, every: 2 });
  kitFlush();
  kitWall(-4, [-0.5, 1.5], -1);
  const spot = f => {
      const j = Math.min(n - 1, Math.floor(f * n)),
        g = f * n - j;
      return s.nodes[j] * (1 - g) + s.nodes[j + 1] * g;
    },
    len = 4 + s.x - size,
    wire = 1.5 + (3.4 * p.ms) / 6;
  kitSpring([-4, 0.25, 0], [s.x - size, 0.25, 0], {
    r: 0.24,
    turns: 16,
    width: wire,
    place: f => ((4 - size) * f + spot(f)) / len
  });
  kitGlider([s.x, 0, 0], { size, load: Math.ceil(p.m / 2) });
  label([s.x, 0.95, 0], '滑車 ' + p.m + ' kg', '#2c5f8a', 11);
  label([-2.4, 0.75, 0], '彈簧 ' + p.ms + ' kg', '#3f4d54', 11);
  for (let j = 2; j < n; j += 2) {
    const x = -4 + ((4 - size) * j) / n + s.nodes[j];
    segment([x, 0.05, 0.3], [x, -0.12, 0.3], '#c0602a', 2.4);
  }
  // 左圖：各段位移的分布；右圖：把彈簧質量算幾成才對
  const q = Math.max(p.A * 1.15, 0.1);
  kitGraph([-4.9, 1.7, -0.5], 5.6, 4.2, {
    title: '彈簧各處的位移',
    x: [0, 1],
    y: [-q, q],
    xLabel: '離牆的比例',
    yLabel: '位移 (m)',
    curves: [
      {
        points: [
          [0, 0],
          [1, s.x]
        ],
        color: '#9fb0b5',
        width: 1.6,
        dashed: true
      },
      { points: s.nodes.map((v, j) => [j / n, v]), color: '#c0602a', width: 3 }
    ],
    dots: s.nodes.map((v, j) => ({ x: j / n, y: v, r: 0.016 })),
    caption: '靠牆端不動、滑車端動最多：不能整條都算'
  });
  const T = m => TAU * Math.sqrt(m / p.k),
    rows = [
      { name: '只算滑車', m: p.m, color: '#6c8794' },
      { name: '＋⅓ 彈簧', m: p.m + p.ms / 3, color: '#267b69' },
      { name: '＋整條', m: p.m + p.ms, color: '#c0602a' }
    ];
  kitBars([1.2, 1.7, -0.5], 6.2, 4.2, {
    title: '哪一種算法最接近實際週期？',
    max: T(p.m + p.ms) * 1.05,
    rows: rows.map(r => ({ name: r.name, value: T(r.m), color: r.color, text: T(r.m).toFixed(3) + ' s' })),
    marks: [{ value: s.period, color: '#a8291f' }],
    caption: '紅虛線：實際基頻週期 ' + s.period.toFixed(3) + ' s'
  });
}
function drawBungeeBridge(s) {
  const p = params,
    h = p.h,
    u = Math.max(0.9, Math.min(5, scale * 0.028)),
    size = 1.7 * u,
    anchor = [0, h, 0],
    at = kitFrame([0, 0, 0]);
  // 河谷：水面、岸壁、橋面與橋墩
  polygon(
    [
      [-8 * u, 0, -4 * u],
      [9 * u, 0, -4 * u],
      [9 * u, 0, 4 * u],
      [-8 * u, 0, 4 * u]
    ],
    '#8fb8c9',
    '#6f9aac'
  );
  kitFlush();
  for (const z of [-1.6 * u, 1.6 * u])
    kitBlock(at, [-6.6 * u, -5.4 * u], [0, h - 0.9 * u], [z - 0.35 * u, z + 0.35 * u], '#b7a58a');
  kitFlush();
  for (let y = 0.2; y < 0.9; y += 0.2)
    kitBlock(at, [-6.8 * u, -5.2 * u], [h * y - 0.2 * u, h * y + 0.2 * u], [-1.9 * u, 1.9 * u], '#a08c6f');
  kitBlock(at, [-8 * u, 0.1 * u], [h - 0.9 * u, h - 0.1 * u], [-2 * u, 2 * u], '#8a969b');
  kitFlush();
  for (const z of [-1.9 * u, 1.9 * u]) {
    for (let i = 0; i < 6; i++)
      segment([(-7.8 + 1.4 * i) * u, h - 0.1 * u, z], [(-7.8 + 1.4 * i) * u, h + 1.1 * u, z], '#5b6a71', 2);
    segment([-7.8 * u, h + 1.1 * u, z], [-0.8 * u, h + 1.1 * u, z], '#5b6a71', 3);
  }
  label([-4 * u, h + 1.3 * u, 0], '橋面 ' + h + ' m', '#3f4d54', 12);
  label([-2.5 * u, 0, 3 * u], '水面', '#2c5f72', 11);
  // 繩：鬆弛時垂成一圈，繃緊後拉直
  if (s.drop < p.L) {
    const side = Math.min(1.2 * u, (p.L - s.drop) / 4),
      deep = s.drop / 2 + (p.L - s.drop) / 2.2;
    kitLine(
      Array.from({ length: 25 }, (_, i) => {
        const f = i / 24;
        return [side * Math.sin(Math.PI * f), h - s.drop * f - (deep - s.drop / 2) * Math.sin(Math.PI * f) ** 2, 0];
      }),
      '#5b6a71',
      2.6
    );
  } else segment(anchor, point(s), s.tension > p.m * p.g ? '#a8291f' : '#267b69', 3.4);
  // 人：腳踝繫繩，頭朝下
  const man = kitFrame(point(s), { size }),
    tube = (a, b, r, c, r2) => kitCylinder(man(...a), man(...b), r * size, c, { sides: 10, r2: (r2 || r) * size });
  kitGroup(man(0, -0.8, 0), () => {
    for (const z of [-0.09, 0.09]) tube([0, 0, z], [0, -0.78, z], 0.06, '#3e4d63', 0.075);
    tube([0, -0.76, 0], [0, -1.32, 0], 0.16, '#d8583f', 0.19);
    for (const z of [-1, 1]) tube([0, -1.28, 0.2 * z], [0.12, -1.72, 0.42 * z], 0.045, '#e0ac84');
    sphere(man(0, -1.52, 0), 0.13 * size, '#e0ac84');
  });
  kitCylinder(man(0, -0.05, 0), man(0, 0.05, 0), 0.13 * size, kitPalette.dark, { sides: 10 });
  const W = p.m * p.g,
    peak = Math.max(...plotSamples.map(q => q.tension), W);
  kitBars([-8.5 * u - 0.62 * h, 0.3 * h, 0], 0.56 * h, 0.44 * h, {
    title: '此刻的力與速度',
    max: 1,
    rows: [
      { name: '重力', value: W / peak, color: '#a44e62', text: W.toFixed(0) + ' N' },
      { name: '繩拉力', value: s.tension / peak, color: '#267b69', text: s.tension.toFixed(0) + ' N' },
      {
        name: '速率',
        value: Math.abs(s.vy) / Math.max(1e-6, ...plotSamples.map(q => Math.abs(q.vy))),
        color: '#06647b',
        text: Math.abs(s.vy).toFixed(1) + ' m/s'
      }
    ],
    marks: [{ value: W / peak, color: '#a44e62' }],
    caption: s.drop < p.L ? '繩索鬆弛：只有重力' : s.tension < W ? '拉力小於重力：合力向下' : '拉力大於重力：合力向上'
  });
  const ruler = 2.4 * u;
  kitRuler([ruler, 0, 0], 'y', 0, h, nice(h / 9), { width: 0.8 * u });
  if (!simulation.markers.some(e => e.key === 'elastic') && simulation.elasticHeight >= 0) {
    segment([-1, simulation.elasticHeight, 0], [ruler, simulation.elasticHeight, 0], '#16857980', 1, true);
    label(
      [ruler + 3 * u, simulation.elasticHeight, 0],
      '純彈力平衡高度 ' + simulation.elasticHeight.toFixed(2) + ' m（參考）',
      '#168579',
      10
    );
  }
  bungeeMarkers(ruler);
}
