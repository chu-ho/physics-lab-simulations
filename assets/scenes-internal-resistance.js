'use strict';
// 指針式電表（刻度盤朝 +z）
function internalResMeter(c, fraction, name, reading) {
  box(c, [0.9, 0.75, 0.5], '#d9cdb8');
  const pivot = [c[0], c[1] - 0.22, c[2] + 0.27],
    dial = [];
  for (let i = 0; i <= 14; i++) {
    const a = Math.PI * (0.18 + (0.64 * i) / 14);
    dial.push([pivot[0] + 0.38 * Math.cos(a), pivot[1] + 0.46 * Math.sin(a), pivot[2]]);
  }
  dial.push(pivot);
  polygon(dial, '#f7f2e6', '#9a8a70');
  const a = Math.PI * (0.82 - 0.64 * Math.min(1, Math.max(0, fraction)));
  segment(
    [pivot[0], pivot[1], pivot[2] + 0.01],
    [pivot[0] + 0.36 * Math.cos(a), pivot[1] + 0.42 * Math.sin(a), pivot[2] + 0.01],
    '#a8291f',
    2
  );
  label([c[0], c[1] + 0.62, c[2]], name + ' ' + reading, '#80533d', 11);
}
function drawInternalResistance(s) {
  const ink = '#46616a',
    p = params,
    sim = simulation;
  // 桌面與 V–I 圖板先畫再 flush
  box([0, -0.15, 0], [8.8, 0.3, 3.4], '#d8c3a0');
  const gx0 = 0.7,
    gx1 = 4.3,
    gy0 = 0.75,
    gy1 = 4.0,
    gz = -1.2;
  polygon(
    [
      [gx0 - 0.35, gy0 - 0.45, gz - 0.02],
      [gx1 + 0.2, gy0 - 0.45, gz - 0.02],
      [gx1 + 0.2, gy1 + 0.35, gz - 0.02],
      [gx0 - 0.35, gy1 + 0.35, gz - 0.02]
    ],
    '#f8f6ee',
    '#9aa9ad'
  );
  primitives.sort((a, b) => b.depth - a.depth);
  for (const item of primitives) item.paint();
  primitives = [];
  // V–I 圖：橫軸 0 → 1.1 I_max，縱軸 0 → 1.1 ε
  const Imax = 1.1 * sim.Imax,
    Vmax = 1.1 * p.emf,
    gp = (I, V) => [gx0 + ((gx1 - gx0) * I) / Imax, gy0 + ((gy1 - gy0) * V) / Vmax, gz];
  for (let k = 1; k <= 4; k++) {
    segment(gp((Imax * k) / 4, 0), gp((Imax * k) / 4, Vmax), '#dfe5e3', 1);
    segment(gp(0, (Vmax * k) / 4), gp(Imax, (Vmax * k) / 4), '#dfe5e3', 1);
  }
  segment(gp(0, 0), gp(Imax, 0), ink, 1.5);
  segment(gp(0, 0), gp(0, Vmax), ink, 1.5);
  label([gx1 - 0.1, gy0 - 0.38, gz], 'I（A）' + Imax.toFixed(2), ink, 10);
  label([gx0 + 0.15, gy1 + 0.12, gz], 'V（V）', ink, 10);
  label([gx0 - 0.4, gy0 + ((gy1 - gy0) * p.emf) / Vmax - 0.05, gz], p.emf.toFixed(1), ink, 9);
  // 真實 ε − Ir（虛線）
  const Iend = Math.min(Imax, p.r > 0 ? p.emf / p.r : Imax);
  segment(gp(0, p.emf), gp(Iend, p.emf - p.r * Iend), '#5f8fc0', 1.5, true);
  // 已記錄的點與目前擬合直線
  for (const q of sim.points)
    if (q.t <= t + 1e-9)
      sphere(
        gp(q.I, q.V).map((v, i) => (i === 2 ? v + 0.08 : v)),
        0.11,
        '#cf7632'
      );
  if (s.count >= 2) {
    const Ia = 0,
      Ib = Imax,
      clampV = I => Math.min(Vmax, Math.max(0, s.fitEmf - s.fitR * I)),
      IbV = s.fitR > 0 ? Math.min(Ib, s.fitEmf / s.fitR) : Ib;
    segment(gp(Ia, clampV(Ia)), gp(IbV, clampV(IbV)), '#a15b36', 2);
  }
  label([(gx0 + gx1) / 2, gy1 + 0.75, gz], 'V–I 圖（虛線：真實 ε − Ir）', ink, 11);
  // 滑線變阻器：陶瓷管上的線圈、金屬桿與滑鍵
  const rx0 = -3.7,
    rx1 = -0.3,
    ry = 0.45,
    rz = 0.3;
  for (const x of [rx0 - 0.15, rx1 + 0.15]) box([x, 0.4, rz], [0.2, 0.8, 0.6], '#6f7f86');
  let prev = null;
  for (let i = 0; i <= 160; i++) {
    const a = (i * TAU * 40) / 160,
      pt = [rx0 + ((rx1 - rx0) * i) / 160, ry + 0.22 * Math.cos(a), rz + 0.22 * Math.sin(a)];
    if (prev) segment(prev, pt, '#a07a4f', 1.2);
    prev = pt;
  }
  segment([rx0, 0.85, rz], [rx1, 0.85, rz], '#5d6f75', 3);
  box([s.x, 0.8, rz], [0.22, 0.25, 0.5], '#46616a');
  segment([s.x, 0.7, rz], [s.x, 0.65, rz], '#46616a', 2);
  label([rx0 + 0.6, 1.3, rz + 0.7], '變阻器 R = ' + s.R.toFixed(2) + ' Ω', '#80533d', 11);
  // 電池盒（一節電池）
  const bat = [-3.3, 0.3, -1.0];
  box(bat, [1.2, 0.5, 0.6], '#c9b48d');
  box([bat[0], 0.6, bat[2]], [0.9, 0.22, 0.24], '#b3563f');
  label([bat[0], 0.25, bat[2] + 0.5], '電池 ε、r', '#ba6650', 11);
  const bPlus = [bat[0] - 0.5, 0.6, bat[2]],
    bMinus = [bat[0] + 0.5, 0.6, bat[2]];
  // 電表
  const amm = [-1.2, 0.4, -1.1],
    volt = [-0.6, 0.4, 1.25];
  internalResMeter(amm, s.I / (1.25 * sim.Imax), 'A', s.I.toFixed(3) + ' A');
  internalResMeter(volt, s.V / (1.25 * p.emf), 'V', s.V.toFixed(3) + ' V');
  // 導線：電池＋ → 安培計 → 變阻器一端；滑鍵 → 電池−；伏特計依接法跨接
  const wire = (a, b, color = '#3e5056') => segment(a, b, color, 1.8);
  const a1 = [amm[0] - 0.35, 0.78, amm[2]],
    a2 = [amm[0] + 0.35, 0.78, amm[2]];
  wire(bPlus, [bPlus[0], 1.3, bPlus[2]]);
  wire([bPlus[0], 1.3, bPlus[2]], a1);
  wire(a2, [rx1 + 0.15, 0.8, rz]);
  wire([s.x, 0.95, rz], [s.x, 1.55, rz]);
  wire([s.x, 1.55, rz], [bMinus[0], 1.55, bMinus[2]]);
  wire([bMinus[0], 1.55, bMinus[2]], bMinus);
  const vPlus = [volt[0] - 0.3, 0.78, volt[2]],
    vMinus = [volt[0] + 0.3, 0.78, volt[2]];
  const vTarget = p.conn === 2 ? a2 : bPlus;
  wire(vPlus, vTarget, '#6f5a8a');
  wire(vMinus, bMinus, '#6f5a8a');
  // 文字
  label([-2.5, 4.3, 0], '接法：' + sim.connection, ink, 12);
  label(
    [-2.0, 3.85, 0],
    s.count >= 2
      ? '擬合（' + s.count + ' 點）：ε = ' + s.fitEmf.toFixed(3) + ' V · r = ' + s.fitR.toFixed(3) + ' Ω'
      : '已記錄 ' + s.count + ' 點，至少兩點才能擬合',
    '#a15b36',
    12
  );
  label([-2.5, 3.4, 0], '真值 ε = ' + p.emf.toFixed(2) + ' V · r = ' + p.r.toFixed(2) + ' Ω', '#3e6f8f', 11);
  if (p.conn)
    label(
      [-2.0, 2.98, 0],
      '系統誤差預期：ε′ = ' + sim.apparent.emf.toFixed(3) + ' V · r′ = ' + sim.apparent.r.toFixed(3) + ' Ω',
      '#6b8087',
      10
    );
}
