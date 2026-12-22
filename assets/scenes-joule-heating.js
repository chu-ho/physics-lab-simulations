'use strict';
// 量熱器用的半透明圓柱：側面四邊形＋上下圓環
function jouleCylinder(cx, cz, r, y0, y1, fill, stroke, n = 20) {
  for (let i = 0; i < n; i++) {
    const a = (i * TAU) / n,
      b = ((i + 1) * TAU) / n,
      p = (ang, y) => [cx + r * Math.cos(ang), y, cz + r * Math.sin(ang)];
    polygon([p(a, y0), p(b, y0), p(b, y1), p(a, y1)], fill);
    segment(p(a, y1), p(b, y1), stroke, 1.4);
    segment(p(a, y0), p(b, y0), stroke, 1);
  }
}
function jouleDisc(cx, cz, r, y, fill, stroke, n = 20) {
  polygon(
    Array.from({ length: n }, (_, i) => [cx + r * Math.cos((i * TAU) / n), y, cz + r * Math.sin((i * TAU) / n)]),
    fill,
    stroke
  );
}
// 指針式電表：表殼、刻度盤（朝 +z）、指針
function jouleMeter(c, fraction, name, reading) {
  box(c, [1.0, 0.8, 0.5], '#d9cdb8');
  const face = 0.27,
    pivot = [c[0], c[1] - 0.25, c[2] + face];
  const dial = [];
  for (let i = 0; i <= 14; i++) {
    const a = Math.PI * (0.18 + (0.64 * i) / 14);
    dial.push([pivot[0] + 0.42 * Math.cos(a), pivot[1] + 0.5 * Math.sin(a), pivot[2]]);
  }
  dial.push(pivot);
  polygon(dial, '#f7f2e6', '#9a8a70');
  const a = Math.PI * (0.82 - 0.64 * Math.min(1, Math.max(0, fraction)));
  segment(
    [pivot[0], pivot[1], pivot[2] + 0.01],
    [pivot[0] + 0.4 * Math.cos(a), pivot[1] + 0.46 * Math.sin(a), pivot[2] + 0.01],
    '#a8291f',
    2
  );
  label([c[0], c[1] + 0.65, c[2]], name + ' ' + reading, '#80533d', 11);
}
function drawJouleHeating(s) {
  const ink = '#46616a',
    p = params,
    sim = simulation,
    cx = -0.8,
    cz = 0,
    water = 1.75;
  // 桌面先畫再 flush，避免蓋住上面的器材
  box([0.4, -0.15, 0], [8.6, 0.3, 3.4], '#d8c3a0');
  primitives.sort((a, b) => b.depth - a.depth);
  for (const item of primitives) item.paint();
  primitives = [];
  // 量熱器：外筒、隔熱墊、內筒、水
  jouleCylinder(cx, cz, 1.35, 0, 2.6, 'rgba(176,190,196,0.28)', '#7d9096');
  jouleDisc(cx, cz, 1.0, 0.15, '#cdbf9f', '#9a8a70');
  jouleCylinder(cx, cz, 1.0, 0.15, 2.4, 'rgba(205,214,218,0.25)', '#8ea2a8');
  jouleCylinder(cx, cz, 0.98, 0.18, water, 'rgba(110,168,214,0.22)', '#7fb0d6');
  jouleDisc(cx, cz, 0.98, water, 'rgba(120,178,224,0.45)', '#6e9fc7');
  // 蓋子（只畫外緣，方便看到內部）
  for (const r of [1.35, 1.0]) ring([cx, 2.62, cz], r, 'xz', '#6f8288', 1.6);
  // 電阻絲（螺旋），通電時發紅
  const hot = s.on ? 0.3 + 0.7 * Math.min(1, sim.power / 40) : 0,
    coilColor =
      'rgb(' + Math.round(120 + 115 * hot) + ',' + Math.round(110 - 50 * hot) + ',' + Math.round(100 - 60 * hot) + ')';
  let prev = null;
  for (let i = 0; i <= 96; i++) {
    const a = (i * TAU * 6) / 96,
      pt = [cx + 0.1 + 0.32 * Math.cos(a), 0.45 + (0.85 * i) / 96, cz + 0.32 * Math.sin(a)];
    if (prev) segment(prev, pt, coilColor, 2.2);
    prev = pt;
  }
  const lead1 = [cx + 0.42, 0.45, cz],
    lead2 = [cx + 0.42, 1.3, cz],
    post1 = [cx + 0.35, 2.85, cz - 0.5],
    post2 = [cx + 0.75, 2.85, cz - 0.2];
  segment(lead1, [cx + 0.35, 2.62, cz - 0.5], '#5d6f75', 1.6);
  segment(lead2, [cx + 0.75, 2.62, cz - 0.2], '#5d6f75', 1.6);
  for (const q of [post1, post2]) {
    box([q[0], q[1] - 0.12, q[2]], [0.16, 0.24, 0.16], '#b9925a');
  }
  // 攪拌棒：上下移動
  const sy = 0.25 * s.stir;
  segment([cx - 0.5, 0.55 + sy, cz - 0.45], [cx - 0.5, 3.4 + sy, cz - 0.45], '#7b8c91', 2.5);
  ring([cx - 0.15, 0.55 + sy, cz - 0.2], 0.55, 'xz', '#7b8c91', 1.5);
  box([cx - 0.5, 3.45 + sy, cz - 0.45], [0.22, 0.1, 0.22], '#5d6f75');
  // 溫度計：玻璃管、液泡、紅色液柱與刻度
  const tx = -1.55,
    tz = 0.35,
    yOf = T => 1.2 + (2.7 * Math.min(100, Math.max(0, T))) / 100;
  segment([tx, 0.5, tz], [tx, 4.05, tz], '#c9d6da', 7);
  sphere([tx, 0.5, tz], 0.1, '#c43d32');
  segment([tx, 0.5, tz + 0.01], [tx, s.y, tz + 0.01], '#c43d32', 3);
  for (let T = 0; T <= 100; T += 10) {
    segment([tx + 0.05, yOf(T), tz], [tx + (T % 50 ? 0.13 : 0.2), yOf(T), tz], '#5d6f75', 1);
    if (T % 50 === 0) label([tx - 0.3, yOf(T) + 0.08, tz], T + '°', '#5d6f75', 9, true);
  }
  label([tx - 1.0, 4.3, tz], 'T = ' + s.T.toFixed(2) + ' °C', '#c43d32', 13);
  // 電源與電表（安培計串聯、伏特計並聯在電阻絲兩端）
  const supply = [2.7, 0.35, -0.9],
    amm = [1.6, 0.4, 0.95],
    volt = [3.3, 0.4, 0.95],
    I = s.on ? p.current : 0,
    V = I * p.R;
  box(supply, [1.5, 0.7, 0.9], s.on ? '#8fb3a5' : '#a7b0b3');
  label(
    [supply[0] + 0.3, supply[1] + 1.3, supply[2]],
    s.on ? '直流電源 ON' : '電源已關閉',
    s.on ? '#2f7a5c' : '#7a5550',
    11
  );
  jouleMeter(amm, I / 3, 'A', I.toFixed(2) + ' A');
  jouleMeter(volt, V / 30, 'V', V.toFixed(1) + ' V');
  const wire = (a, b, color = '#3e5056') => segment(a, b, color, 1.8);
  wire([supply[0] - 0.75, 0.45, supply[2]], [amm[0] - 0.5, 0.3, amm[2]]);
  wire([amm[0], 0.8, amm[2] - 0.25], [post1[0], 3.0, post1[2]]);
  wire([supply[0] + 0.2, 0.7, supply[2]], [post2[0], 3.0, post2[2]]);
  wire([volt[0] - 0.4, 0.8, volt[2] - 0.25], [post1[0], 2.98, post1[2]], '#6f5a8a');
  wire([volt[0] + 0.4, 0.8, volt[2] - 0.25], [post2[0], 2.98, post2[2]], '#6f5a8a');
  // 狀態與能量收支
  label(
    [3.1, 4.55, 0],
    s.on ? '通電中：P = I²R = ' + sim.power.toFixed(1) + ' W' : '電流已關閉：牛頓冷卻中',
    s.on ? '#a15b36' : '#3e6f8f',
    12
  );
  label(
    [3.1, 4.1, 0],
    '電能 ' + s.electric.toFixed(0) + ' J ＝ 吸熱 ' + s.absorbed.toFixed(0) + ' J ＋ 散失 ' + s.lost.toFixed(0) + ' J',
    ink,
    11
  );
  label(
    [3.1, 3.65, 0],
    t > 0
      ? '平均斜率推算：c ≈ ' + s.cEstimate.toFixed(0) + ' J/(kg·K) · J ≈ ' + s.jEstimate.toFixed(3) + ' J/cal'
      : '按播放開始加熱',
    '#80533d',
    11
  );
  label([cx, -0.55, 1.4], '水 ' + p.m.toFixed(2) + ' kg · 量熱器 C = ' + p.C + ' J/K', ink, 10);
}
