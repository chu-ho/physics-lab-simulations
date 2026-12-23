'use strict';
// 能量與動量五題：變力作功、無摩擦軌道、一維碰撞、彈道擺、火箭。
// 共同做法：守恆量用長條並排，學生可以直接看出哪一項沒有變。
const kitJoule = v => (Math.abs(v) < 0.05 ? 0 : v).toFixed(1) + ' J';
function drawWorkTrack(s) {
  const p = params,
    at = kitFrame([0, 0, 0]),
    end = 15,
    Fmax = p.F + p.k * end,
    Wmax = p.F * end + 0.5 * p.k * end * end;
  kitBlock(at, [-1.8, 19.4], [-0.55, -0.25], [-1.5, 1.7], kitPalette.wood);
  kitFlush();
  for (const z of [-0.5, 0.5])
    kitGroup([8.5, -0.1, z], () => kitBlock(at, [-1.4, 19], [-0.25, 0], [z - 0.07, z + 0.07], kitPalette.steel));
  kitRuler([0, -0.24, 0.85], 'x', 0, 18, 1, { width: 0.65, every: 3 });
  kitFlush();
  kitBlock(at, [end + 1, end + 1.08], [-0.25, 0.5], [-0.65, 0.65], '#c8543f');
  label([end + 1.04, 0.6, 0], '終點 15 m', '#a03a28', 10);
  kitCart([s.x, 0, 0], { size: 1, roll: s.x, load: Math.min(5, Math.ceil(p.m / 2)) });
  label([s.x - 0.2, 1.5, 0], p.m + ' kg', '#2a628f', 11);
  kitSpringScale([s.x + 1, 0.45, 0], [s.x + 3.1, 0.45, 0], 0.18, s.fx / 60);
  label([s.x + 2.3, 0.85, 0], 'F = ' + kitNewton(s.fx), '#c0602a', 11);
  kitGraph([-1.4, 2.6, -1.9], 11, 5.6, {
    title: '外力—位置圖：走過的面積就是作功',
    x: [0, end],
    y: [0, Fmax * 1.12],
    xLabel: 'x (m)',
    yLabel: 'F (N)',
    curves: [
      { f: x => p.F + p.k * x, color: '#d7a98a', width: 1.6, dashed: true, steps: 1 },
      { f: x => p.F + p.k * x, to: s.x, color: '#c0602a', width: 3, fill: '#f3cf9c', steps: 24 }
    ],
    dots: [{ x: s.x, y: s.fx }],
    caption: 'W = F₀x + ½kx² = ' + kitJoule(s.W)
  });
  kitBars([10.6, 2.6, -1.9], 8.4, 5.6, {
    title: '作功全部變成動能',
    max: Wmax * 1.03,
    rows: [
      { name: '外力作功', value: s.W, color: '#c0602a', text: kitJoule(s.W) },
      { name: '動能', value: s.K, color: '#267b69', text: kitJoule(s.K) }
    ],
    caption: '速率 v = √(2W/m) = ' + s.vx.toFixed(2) + ' m/s'
  });
}
function drawEnergyTrack(s) {
  const p = params,
    f = x => (p.h * x * x) / 36,
    at = kitFrame([0, 0, 0]),
    n = 48,
    zb = -1.5;
  kitBlock(at, [-7.4, 7.4], [-0.5, -0.12], [-2, 1.7], '#9db88f');
  kitFlush();
  // 後方能量牆：軌道以下是位能、軌道到虛線是動能（都除以 mg，換成高度）
  for (let i = 0; i < n; i++) {
    const a = -6 + (12 * i) / n,
      b = -6 + (12 * (i + 1)) / n;
    const face = (l0, l1, h0, h1, color) =>
      polygon(
        [
          [a, l0, zb],
          [b, l1, zb],
          [b, h1, zb],
          [a, h0, zb]
        ],
        color,
        color
      );
    face(0, 0, f(a), f(b), '#bcdccb');
    face(f(a), f(b), p.h, p.h, '#f6dcb8');
  }
  kitFlush();
  const u = Math.max(0, f(s.x)),
    k = Math.max(0, p.h - u);
  kitBlock(at, [s.x - 0.22, s.x + 0.22], [0, u], [zb, zb + 0.08], '#3f9270');
  kitBlock(at, [s.x - 0.22, s.x + 0.22], [u, p.h], [zb, zb + 0.08], '#e08a3c');
  segment([-6.6, p.h, zb + 0.05], [6.6, p.h, zb + 0.05], '#7443ad', 2, true);
  label([0, p.h + 0.12, zb], '總能量 E = ' + kitJoule(s.E) + '，永遠到這條線', '#7443ad', 12);
  const side = s.x > 0 ? -1 : 1;
  if (u > 0.05) label([s.x + side * 1.35, u / 2 - 0.05, zb + 0.1], '位能 ' + kitJoule(s.U), '#23694c', 11);
  if (k > 0.05) label([s.x + side * 1.35, u + k / 2, zb + 0.1], '動能 ' + kitJoule(s.K), '#a0521f', 11);
  kitFlush();
  // 雙軌、枕木與支柱
  for (let i = 0; i <= 12; i++) {
    const x = -6 + i;
    if (i % 2 === 0 && f(x) > 0.25)
      for (const z of [-0.5, 0.5])
        kitCylinder([x, -0.12, z], [x, f(x) - 0.08, z], 0.07, kitPalette.steel, { sides: 8 });
  }
  for (let i = 0; i < 40; i++) {
    const a = -6.2 + (12.4 * i) / 40,
      b = -6.2 + (12.4 * (i + 1)) / 40;
    for (const z of [-0.36, 0.36])
      kitFace(
        [
          [a, f(a), z - 0.08],
          [a, f(a), z + 0.08],
          [b, f(b), z + 0.08],
          [b, f(b), z - 0.08]
        ],
        '#5b6f79',
        false,
        true
      );
    if (i % 2 === 0) segment([a, f(a) - 0.03, -0.5], [a, f(a) - 0.03, 0.5], '#8a6b45', 3);
  }
  sphere(point(s), 0.36, '#d8583f');
  sphere([-6, p.h + 0.85, 0], 0.2, '#f0b429');
  label([-6, p.h + 1.15, 0], '拖曳改起點高度', '#8a5a00', 10, true);
}
function drawCollisionRail(s) {
  const p = params,
    [lo, hi] = kitSpanX(['x', 'x2']),
    u = Math.max(1, (hi - lo) / 17),
    x0 = lo - 1.5,
    x1 = hi + 1.5,
    mid = (lo + hi) / 2,
    at = kitFrame([0, 0, 0]);
  kitBlock(at, [x0, x1], [-0.3, 0], [-1.1, 1.3], kitPalette.wood);
  kitFlush();
  kitRuler([0, 0.01, 0.55], 'x', x0 + 0.3, x1 - 0.3, nice((x1 - x0) / 14), { width: 0.6 });
  for (let x = Math.ceil(x0 + 0.5); x < x1; x += Math.max(2, Math.round(2 * u)))
    kitCylinder([x, 0, 0], [x, 0.5, 0], 0.07, kitPalette.dark, { sides: 8 });
  for (const z of [-0.2, 0.2])
    kitGroup([mid, 0.52, z], () =>
      kitCylinder([x0 + 0.2, 0.54, z], [x1 - 0.2, 0.54, z], 0.05, kitPalette.steel, { sides: 8 })
    );
  kitFlush();
  if (p.contactMode) {
    coil([s.x + 0.5, 1, 0], [s.x + 1.5 - s.compression, 1, 0], '#8a6b45', 0.24);
    kitCylinder([s.x + 1.48 - s.compression, 1, 0], [s.x + 1.54 - s.compression, 1, 0], 0.32, kitPalette.dark);
  }
  sphere([s.x, 1, 0], 0.5, '#d8583f');
  sphere([s.x2, 1, 0], 0.5, '#4a86bd');
  label([s.x, 1.65, 0], 'm₁ ' + p.m1 + ' kg', '#a03a28', 11);
  label([s.x2, 1.65, 0], 'm₂ ' + p.m2 + ' kg', '#2a628f', 11);
  if ($('vectors').checked) arrow([s.x2, 1, 0], [s.x2 + s.v2 * velocityScale, 1, 0], quantityColors.velocity, 'v₂');
  // 合質心：碰撞前後都等速
  const com = (p.m1 * s.x + p.m2 * s.x2) / (p.m1 + p.m2);
  polygon(
    [
      [com, 0.42, 0.62],
      [com - 0.2 * u, 0.02, 0.62],
      [com + 0.2 * u, 0.02, 0.62]
    ],
    '#7443ad',
    '#4d2a78'
  );
  label([com, -0.05, 1.5], '質心（等速）', '#7443ad', 10, true);
  const m1 = p.m1 * p.v,
    m2 = p.m2 * p.v2,
    K0 = 0.5 * m1 * p.v + 0.5 * m2 * p.v2,
    a = p.m1 * s.vx,
    b = p.m2 * s.v2,
    big = Math.max(
      Math.abs(m1),
      Math.abs(m2),
      Math.abs(m1 + m2),
      ...plotSamples.map(q => Math.max(Math.abs(p.m1 * q.vx), Math.abs(p.m2 * q.v2)))
    ),
    w = 7.6 * u,
    h = 4.6 * u,
    mom = v => (Math.abs(v) < 0.05 ? 0 : v).toFixed(1);
  kitBars([mid - w - 0.35 * u, 2.7 * u, -1.3], w, h, {
    title: '動量 (kg·m/s)：合計不變',
    max: big * 1.02,
    rows: [
      { name: '左球', value: a, color: '#c8543f', text: mom(a) },
      { name: '右球', value: b, color: '#3f7fb5', text: mom(b) },
      { name: '合計', value: a + b, color: '#7443ad', text: mom(a + b) }
    ],
    marks: [{ value: m1 + m2, color: '#7443ad' }],
    caption: s.phase === 1 ? '彈簧接觸中：壓縮 ' + s.compression.toFixed(3) + ' m' : s.hit ? '碰撞後' : '碰撞前'
  });
  const other = p.contactMode ? s.U : s.loss;
  kitBars([mid + 0.35 * u, 2.7 * u, -1.3], w, h, {
    title: '動能：' + (p.contactMode || p.e === 1 ? '彈性碰撞，最後不變' : '非彈性碰撞，會減少'),
    max: K0 * 1.02,
    rows: [
      { name: '左球', value: 0.5 * a * s.vx, color: '#c8543f', text: kitJoule(0.5 * a * s.vx) },
      { name: '右球', value: 0.5 * b * s.v2, color: '#3f7fb5', text: kitJoule(0.5 * b * s.v2) },
      { name: p.contactMode ? '彈簧' : '熱與形變', value: other, color: '#b0813a', text: kitJoule(other) }
    ],
    marks: [],
    caption: '三項合計 ' + kitJoule(0.5 * a * s.vx + 0.5 * b * s.v2 + other)
  });
}
function drawBallisticRig(s) {
  const p = params,
    hit = 3 / p.v,
    flying = t < hit,
    pivotY = 1 + p.L,
    at = kitFrame([0, 0, 0]),
    ang = (s.angle * Math.PI) / 180;
  kitBlock(at, [-6.6, Math.max(4.6, p.L * 0.9)], [-0.5, -0.15], [-1.9, 1.5], kitPalette.darkWood);
  kitFlush();
  // 支架
  kitCylinder([0, -0.15, -1.3], [0, pivotY + 0.5, -1.3], 0.14, kitPalette.steel, { sides: 12 });
  kitCylinder([0, pivotY, -1.45], [0, pivotY, 0.6], 0.1, kitPalette.dark, { sides: 10 });
  // 擺角刻度
  const R = p.L * 0.55;
  kitArc(
    [0, pivotY, -0.75],
    R,
    -Math.PI / 2 - 0.35,
    Math.min(Math.PI / 2, -Math.PI / 2 + Math.max(1.2, simulation.swing + 0.2)),
    '#5b6f76',
    1.5
  );
  for (let q = -15; q <= 180 && (q * Math.PI) / 180 <= Math.max(1.2, simulation.swing + 0.2); q += 15) {
    const g = -Math.PI / 2 + (q * Math.PI) / 180;
    segment(
      [R * Math.cos(g), pivotY + R * Math.sin(g), -0.75],
      [R * 1.07 * Math.cos(g), pivotY + R * 1.07 * Math.sin(g), -0.75],
      '#5b6f76',
      1.3
    );
    if (q >= 0 && q % 30 === 0)
      label([R * 1.16 * Math.cos(g), pivotY + R * 1.16 * Math.sin(g) - 0.1, -0.75], q + '°', '#5b6f76', 9, true);
  }
  // 發射管
  kitGroup([-3.9, 1, 0], () => {
    kitCylinder([-5.8, 1, 0], [-3.1, 1, 0], 0.2, '#56666e');
    kitCylinder([-3.35, 1, 0], [-3.05, 1, 0], 0.26, kitPalette.dark);
    kitBlock(at, [-5.9, -4.6], [0.35, 0.85], [-0.3, 0.3], '#7c5a34');
    kitBlock(at, [-5.6, -5.2], [-0.15, 0.4], [-0.2, 0.2], '#7c5a34');
  });
  // 擺塊：隨擺桿轉動
  const block = kitFrame([s.x, s.y, 0], { tilt: ang });
  for (const z of [-0.4, 0.4]) segment([0, pivotY, z], block(0, 0.4, z), '#3f4d54', 2);
  kitGroup([s.x, s.y, 0], () => {
    kitBlock(block, [-0.55, 0.55], [-0.45, 0.45], [-0.45, 0.45], '#c98b4d');
    for (const y of [-0.15, 0.15]) segment(block(-0.53, y, 0.455), block(0.53, y + 0.04, 0.455), '#8f5e2c', 1.2);
  });
  const nose = flying ? [s.bulletX, 1, 0] : block(-0.35, 0, 0.5);
  kitGroup([nose[0], nose[1], flying ? 0 : 0.9], () => {
    const dir = flying ? [1, 0] : [Math.cos(ang), Math.sin(ang)],
      q = d => [nose[0] + d * dir[0], nose[1] + d * dir[1], nose[2]];
    kitCylinder(q(-0.22), q(0.06), 0.11, '#b8862f', { sides: 12 });
    kitCylinder(q(0.06), q(0.28), 0.11, '#8c6a2a', { r2: 0, sides: 12 });
  });
  // 上升高度
  if (!flying && s.rise > 0.02) {
    const x = s.x + (s.x < 0 ? -1.1 : 1.1);
    segment([-0.4, 1, 0.6], [x + 0.2, 1, 0.6], '#2f6f5f', 1.3, true);
    kitDimension([x, 1, 0.6], [x, s.y, 0.6], [0.2, 0, 0], 'h = ' + s.rise.toFixed(2) + ' m', '#2f6f5f');
  }
  const total = 0.5 * p.m * p.v * p.v,
    V = (p.m * p.v) / (p.m + p.M),
    after = total - simulation.lost,
    U = (p.m + p.M) * p.g * s.rise,
    K = flying ? total : Math.max(0, after - U),
    x0 = Math.max(2.6, simulation.reach + 1.2),
    size = Math.max(1, (p.L + 2) / 6);
  kitBars([x0, 0.6, -1.2], 8.6 * size, 4.8 * size, {
    title: flying ? '① 飛行：能量全在彈丸' : '② 嵌入用動量守恆　③ 擺動用能量守恆',
    max: total,
    rows: [
      { name: '動能', value: K, color: '#e08a3c', text: kitJoule(K) },
      { name: '重力位能', value: U, color: '#3f9270', text: kitJoule(U) },
      {
        name: '熱與形變',
        value: flying ? 0 : simulation.lost,
        color: '#a44e62',
        text: kitJoule(flying ? 0 : simulation.lost)
      }
    ],
    caption: flying
      ? 'mv = ' + (p.m * p.v).toFixed(2) + ' kg·m/s'
      : '嵌入後 V = mv/(m+M) = ' + V.toFixed(2) + ' m/s；只剩 ' + ((100 * after) / total).toFixed(1) + '% 的動能'
  });
}
function drawRocketBurn(s) {
  const p = params,
    k = s.unit,
    L = simulation.sample(simulation.duration).x,
    y = 1.4 * k,
    left = -3.4 * k,
    burning = t < p.burn,
    fuel = Math.max(0, 1 - t / p.burn);
  // 等時間噴出的氣團：噴出後相對地面保持等速 v − vₑ
  const dt = p.burn / 14;
  for (let i = 0; i <= 14; i++) {
    const te = i * dt;
    if (te > Math.min(t, p.burn) - 1e-9) break;
    const q = simulation.sample(te),
      age = t - te,
      x = q.x - 1.5 * k + (q.vx - p.ve) * age;
    if (x < left * 2.2 || x > L) continue;
    const r = Math.min(0.55, 0.2 + 0.1 * age) * k;
    sphere([x, y + 0.12 * k * Math.sin(i * 2.4), 0.12 * k * Math.cos(i * 1.9)], r, '#e9b98c');
  }
  // 箭身：燃料艙剩餘量用顏色畫出
  const at = d => [s.x + d * k, y, 0],
    tank = -0.85 + 1.35 * fuel;
  kitGroup([s.x, y, 0], () => {
    kitCylinder(at(-1.3), at(-0.95), 0.34 * k, kitPalette.dark, { r2: 0.2 * k });
    if (fuel > 0.001) kitCylinder(at(-0.9), at(Math.max(-0.88, tank)), 0.4 * k, '#e08a3c');
    if (fuel < 0.999) kitCylinder(at(Math.max(-0.9, tank)), at(0.5), 0.4 * k, '#f3f6f5');
    kitCylinder(at(-0.98), at(-0.88), 0.43 * k, kitPalette.dark);
    kitCylinder(at(0.5), at(0.95), 0.43 * k, '#dfe6e8');
    kitCylinder(at(0.95), at(1.75), 0.43 * k, '#c8543f', { r2: 0 });
    for (let i = 0; i < 4; i++) {
      const a = (i * TAU) / 4 + TAU / 8,
        fin = (d, r) => [s.x + d * k, y + r * k * Math.cos(a), r * k * Math.sin(a)];
      kitFace([fin(-0.95, 0.4), fin(-0.3, 0.4), fin(-0.85, 0.85), fin(-1.15, 0.85)], '#b8483a', true, true);
    }
  });
  if (burning) {
    const tip = -2.3 - 0.35 * Math.sin(t * 40) ** 2;
    kitCylinder(at(-1.32), at(tip), 0.26 * k, '#f08a3c', { r2: 0, caps: false });
    kitCylinder(at(-1.31), at((tip - 1.31) / 2), 0.16 * k, '#ffd98a', { r2: 0, caps: false });
  }
  label(
    [s.x, y + 0.95 * k, 0],
    '剩餘 ' + s.mass.toFixed(1) + ' kg（燃料 ' + (100 * fuel).toFixed(0) + '%）',
    '#a0521f',
    11
  );
  kitRuler([0, 0, 0], 'x', 0, L * 1.03, nice(L / 10), { width: 0.7 * k });
  const flow = (p.m0 * p.fuel) / p.burn,
    v = q => p.ve * Math.log(p.m0 / (p.m0 - flow * Math.min(q, p.burn))),
    w = Math.max(0.62 * L, 9 * k);
  kitGraph([L * 0.2, 3.2 * k, -1.5 * k], w, 0.26 * L + 2 * k, {
    title: '速度—時間圖：越輕加速越快，曲線越來越陡',
    x: [0, simulation.duration],
    y: [0, v(p.burn) * 1.15],
    xLabel: 't (s)',
    yLabel: 'v (m/s)',
    curves: [
      { f: q => ((p.ve * flow) / p.m0) * q, to: p.burn, color: '#9fb0b6', width: 1.8, dashed: true, steps: 1 },
      { f: v, color: '#8fb1bb', width: 1.6, dashed: true },
      { f: v, to: t, color: '#06647b', width: 3 }
    ],
    marks: [{ x: p.burn, color: '#8b5ac4', text: '燃料用完' }],
    dots: [{ x: t, y: s.vx }],
    caption:
      'v = vₑ ln(m₀/m) = ' +
      p.ve +
      ' × ln(' +
      (p.m0 / s.mass).toFixed(2) +
      ') = ' +
      s.vx.toFixed(1) +
      ' m/s　灰線：質量不變時'
  });
}
