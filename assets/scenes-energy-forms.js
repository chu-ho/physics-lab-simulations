'use strict';
// 能量的形式與轉換：支架上的發電機、繞繩轉軸、下落重物、燈泡與能量長條。
function drawEnergyForms(s) {
  const top = simulation.topY,
    cx = 0.9,
    rDrum = 0.3,
    ropeX = cx + rDrum,
    E0 = simulation.E0;
  // 地板先畫並 flush，避免蓋住上面的物件
  polygon(
    [
      [-5.2, 0, -2],
      [3.2, 0, -2],
      [3.2, 0, 1.4],
      [-5.2, 0, 1.4]
    ],
    '#dfe7e4',
    '#b7c7c4'
  );
  primitives.sort((a, b) => b.depth - a.depth);
  for (const item of primitives) item.paint();
  primitives = [];
  // 支架與發電機
  box([cx, top / 2, -1.05], [0.18, top, 0.18], '#8b9aa0');
  box([cx, 0.05, -1.05], [1.4, 0.1, 0.8], '#8b9aa0');
  box([cx, top, -1.05], [0.9, 0.9, 0.9], '#5f7f8f');
  label([cx + 1.1, top + 0.55, -1.05], '發電機', '#365464', 11);
  segment([cx, top, -0.6], [cx, top, 0.2], '#46616a', 4);
  // 繞繩轉軸（隨 θ 轉動的輻條）
  for (const z of [-0.15, 0.15]) ring([cx, top, z], rDrum, 'xy', '#7a5a3a', 2);
  for (let k = 0; k < 3; k++) {
    const a = -s.theta + (k * 2 * Math.PI) / 3;
    segment([cx, top, 0.16], [cx + rDrum * Math.cos(a), top + rDrum * Math.sin(a), 0.16], '#7a5a3a', 2);
  }
  // 繩與重物
  const wy = s.y,
    side = 0.5;
  segment([ropeX, top, 0], [ropeX, wy + side / 2, 0], '#5b4a3c', 1.5);
  box([ropeX, wy, 0], [side, side, side], '#b5643f');
  label([ropeX + 1.0, wy, 0], 'm = ' + params.m + ' kg', '#8a3f22', 11);
  label([ropeX + 1.1, wy - 0.38, 0], 'v = ' + s.v.toFixed(2) + ' m/s', quantityColors.velocity, 10);
  segment(
    [ropeX + 0.45, 0.25 + params.h * simulation.scaleY, 0],
    [ropeX + 0.75, 0.25 + params.h * simulation.scaleY, 0],
    '#7f8d96',
    1,
    true
  );
  label([ropeX + 1.25, 0.15 + params.h * simulation.scaleY, 0], '起點 h = ' + params.h + ' m', '#7f8d96', 9, true);
  // 燈泡：亮度依電功率（相對終端功率）
  const bulb = [-0.7, top - 0.3, -1.05],
    vt = simulation.terminalSpeed,
    pMax = Number.isFinite(vt) ? params.m * Mechanics.EnergyForms.g * vt : 1,
    glow = Math.max(0, Math.min(1, s.Pe / Math.max(pMax, 1e-9))),
    hex = v => Math.round(v).toString(16).padStart(2, '0'),
    color = '#' + hex(200 + 55 * glow) + hex(200 + 40 * glow) + hex(190 - 120 * glow);
  sphere(bulb, 0.32, color);
  box([bulb[0], bulb[1] - 0.42, bulb[2]], [0.22, 0.2, 0.22], '#8b9aa0');
  if (glow > 0.02)
    for (let k = 0; k < 8; k++) {
      const a = (k * Math.PI) / 4,
        r1 = 0.42,
        r2 = 0.42 + 0.45 * glow;
      segment(
        [bulb[0] + r1 * Math.cos(a), bulb[1] + r1 * Math.sin(a), bulb[2]],
        [bulb[0] + r2 * Math.cos(a), bulb[1] + r2 * Math.sin(a), bulb[2]],
        '#e2a33a',
        2
      );
    }
  label([bulb[0], bulb[1] + 0.95, bulb[2]], '燈泡 ' + params.RL + ' Ω · ' + s.Pe.toFixed(1) + ' W', '#9a6a06', 11);
  // 導線
  segment([cx - 0.45, top - 0.25, -1.05], [bulb[0] + 0.05, bulb[1] - 0.52, bulb[2]], '#a8291f', 1.5);
  segment([cx - 0.45, top - 0.35, -0.9], [bulb[0] - 0.05, bulb[1] - 0.52, -0.95], '#1f4fa8', 1.5);
  label([0.3, top - 1.55, -1.05], 'ε = ' + s.emf.toFixed(2) + ' V · I = ' + s.current.toFixed(2) + ' A', '#365464', 10);
  if (!params.bars) return;
  // 能量長條：滿格 = mgh，總和固定
  const items = [
      ['位能', s.U, '#4f8a5a'],
      ['平動', s.Kt, quantityColors.velocity],
      ['轉動', s.Kr, '#3f9fb5'],
      ['光', s.Elight, '#e2a33a'],
      ['燈熱', s.Eheat, '#d0745a'],
      ['摩擦', s.Efric, '#8a6fb0'],
      ['總和', s.Etotal, '#46616a']
    ],
    x0 = -4.4,
    dx = 0.46,
    hMax = 3.1,
    yb = 0.3;
  segment([x0 - 0.3, yb + hMax, 0], [x0 + dx * 6 + 0.3, yb + hMax, 0], '#9fb0b5', 1, true);
  label([x0 + dx * 3, yb + hMax + 0.35, 0], '能量長條（滿格 mgh = ' + E0.toFixed(1) + ' J）', '#365464', 11);
  items.forEach(([name, value, c], i) => {
    const hgt = (Math.max(0, value) / E0) * hMax,
      x = x0 + i * dx;
    if (hgt > 0.01) box([x, yb + hgt / 2, 0], [0.3, hgt, 0.3], c);
    label([x, yb - 0.25 - 0.3 * (i % 2), 0.45], name, c, 10);
  });
}
