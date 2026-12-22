'use strict';
// 衝量與 F–t 圖：軌道、滑車、彈簧緩衝器與力感測器；1 m = 12 格。
function drawImpulseFt(s) {
  const sim = simulation,
    G = sim.geometry,
    trackY = 0.12,
    cartLen = G.CART * G.SCALE;
  // 軌道（先畫，再 flush，讓軌道上的滑車與標記不被蓋住）
  polygon(
    [
      [-4.6, trackY, -0.55],
      [4.2, trackY, -0.55],
      [4.2, trackY, 0.55],
      [-4.6, trackY, 0.55]
    ],
    '#d7dfdc',
    '#93a6a8'
  );
  for (const z of [-0.32, 0.32]) segment([-4.6, trackY + 0.01, z], [4.2, trackY + 0.01, z], '#8a9b9e', 2);
  // 刻度：每 5 cm
  for (let i = 0; i <= 14; i++) {
    const x = G.tipFree - G.APPROACH * G.SCALE - 1.2 + i * 0.6;
    if (x > 4.1) break;
    segment([x, trackY + 0.01, 0.42], [x, trackY + 0.01, i % 2 ? 0.5 : 0.55], '#5c7075', 1);
  }
  primitives.sort((a, b) => b.depth - a.depth);
  for (const item of primitives) item.paint();
  primitives = [];
  // 力感測器（固定在軌道右端的支架上）與導線
  box([G.SENSOR_X + 0.35, 0.62, 0], [0.7, 0.7, 0.7], '#4f6f86');
  box([G.SENSOR_X + 0.8, 0.37, 0], [0.2, 0.5, 0.9], '#7b8d92');
  label([G.SENSOR_X + 0.35, -0.25, 0.4], '力感測器', '#2f4a5c', 12);
  segment([G.SENSOR_X + 0.7, 0.75, 0.2], [G.SENSOR_X + 1.1, 1.6, 0.6], '#3b4a50', 1.5);
  // 彈簧緩衝器：感測器受力面 → 彈簧端（壓縮量即時）
  const tipX = s.tipX;
  coil([G.SENSOR_X, 0.62, 0], [tipX + 0.05, 0.62, 0], s.force > 0 ? '#b0603e' : '#607a82', 0.16);
  box([tipX, 0.62, 0], [0.1, 0.38, 0.38], '#8c9a9e');
  // 自然長位置標記
  segment([G.tipFree, trackY + 0.02, -0.5], [G.tipFree, 1.05, -0.5], '#7d8f93', 1, true);
  label([G.tipFree, 1.15, -0.5], '彈簧自然長', '#4b6268', 10, true);
  // 滑車
  const cx = s.x;
  box([cx, 0.62, 0], [cartLen, 0.5, 0.7], '#d39a55');
  box([cx - 0.15, 0.95, 0], [cartLen * 0.6, 0.16, 0.5], '#b9814a');
  for (const dx of [-cartLen / 3, cartLen / 3])
    for (const z of [-0.36, 0.36]) ring([cx + dx, 0.3, z], 0.14, 'xy', '#33464c', 2.5);
  label([cx, -0.25, 0.4], 'm = ' + params.m.toFixed(2) + ' kg', '#5a3d1c', 11);
  // 速度與作用力（畫在滑車上方，避免和軌道重疊）
  if (Math.abs(s.velocity) > 1e-4)
    arrow(
      [cx, 1.65, 0],
      [cx + 1.6 * s.velocity, 1.65, 0],
      quantityColors.velocity,
      'v = ' + s.velocity.toFixed(2) + ' m/s'
    );
  if (s.force > 1e-3) {
    const len = Math.min(2, 0.12 * s.force);
    arrow([cx + cartLen / 2, 0.62, 0.55], [cx + cartLen / 2 - len, 0.62, 0.55], quantityColors.force, 'F');
  }
  // 讀值看板
  const phase =
    s.phase === 0
      ? '接近中'
      : s.phase === 1
        ? '接觸中（慢動作 ×' + sim.slow.toFixed(0) + '）'
        : '已分離，e = ' + sim.hit.restitution.toFixed(3);
  label(
    [0, 3.15, 0],
    phase + '　F = ' + s.force.toFixed(2) + ' N　∫F dt = ' + s.impulse.toFixed(3) + ' N·s',
    '#1f3d4a',
    13
  );
  label(
    [0, 2.75, 0],
    'Δp = m(v − v₀) = ' +
      s.deltaP.toFixed(3) +
      ' kg·m/s　接觸 ' +
      (sim.hit.ts * 1000).toFixed(1) +
      ' ms　峰值 ' +
      sim.hit.peak.toFixed(2) +
      ' N',
    '#3f6f8f',
    11
  );
  label(
    [0, 2.4, 0],
    '比較 k = ' +
      params.kCompare +
      ' N/m：接觸 ' +
      (sim.other.ts * 1000).toFixed(1) +
      ' ms、峰值 ' +
      sim.other.peak.toFixed(2) +
      ' N、衝量 ' +
      sim.other.impulse.toFixed(3) +
      ' N·s',
    '#8a5a2b',
    11
  );
}
