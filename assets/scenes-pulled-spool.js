'use strict';
// 線軸：把拉力作用線延長到地面，看它落在接地點哪一側，就知道往哪裡滾。
function drawPulledSpool(s) {
  const p = params,
    R = p.R,
    r = R * p.ratio,
    a = simulation.pullAngle,
    c = [s.x, R, 0],
    far = simulation.bounds;
  polygon(
    [
      [far.min[0], 0, -1.4],
      [far.max[0] + 1, 0, -1.4],
      [far.max[0] + 1, 0, 1.4],
      [far.min[0], 0, 1.4]
    ],
    kitPalette.wood,
    kitPalette.darkWood
  );
  kitFlush();
  kitRuler([0, 0.01, 0.85], 'x', Math.ceil(far.min[0]) + 1, Math.floor(far.max[0]), 1, { width: 0.45, every: 2 });
  kitFlush();
  const plate = z => {
    kitCylinder([s.x, R, z - 0.05], [s.x, R, z + 0.05], R, kitPalette.darkWood, { sides: 40, capColor: '#d9b98a' });
    for (let i = 0; i < 5; i++) {
      const q = s.theta + (i * TAU) / 5;
      kitDot([s.x + 0.72 * R * Math.cos(q), R + 0.72 * R * Math.sin(q), z + 0.06], 0.11 * R, i ? '#a77f4e' : '#a8291f');
    }
  };
  kitGroup([s.x, R, -0.3], () => plate(-0.3));
  kitGroup([s.x, R, 0], () => {
    kitCylinder([s.x, R, -0.24], [s.x, R, 0.26], r, '#c79a46', { sides: 32, capColor: '#e6c98a' });
    for (const z of [-0.12, 0, 0.12]) kitArc([s.x, R, z], r * 1.01, 0, TAU, '#8a6420', 1.4);
  });
  ring([s.x, R, 0.3], R, 'xy', '#8b6a3a', 5);
  kitDot([s.x, R, 0.28], 0.08 * R + 0.03, kitPalette.dark);
  const mark = [s.x + 0.85 * r * Math.cos(s.theta), R + 0.85 * r * Math.sin(s.theta), 0.29];
  segment([s.x, R, 0.29], mark, '#a8291f', 3);
  // 繩、拉力與作用線
  const from = [s.tangentX, s.tangentY, 0.3],
    dir = [Math.cos(a), Math.sin(a)],
    along = d => [from[0] + d * dir[0], from[1] + d * dir[1], 0.3];
  segment(from, along(2.6), '#7a5a1a', 3);
  arrow(along(2.6), along(3.4), '#c0602a', 'F = ' + p.F + ' N');
  const contact = [s.x, 0.02, 0.3];
  let hint = '水平拉：作用線在接地點上方';
  if (dir[1] > 1e-6) {
    const x = from[0] - (from[1] / dir[1]) * dir[0],
      end = Math.max(x, s.x - 4.5),
      d = (end - from[0]) / (dir[0] || 1e-9);
    if (dir[0] > 1e-6) segment(from, along(d), '#a8291f', 1.8, true);
    else segment(from, [from[0], 0, 0.3], '#a8291f', 1.8, true);
    const gap = x - s.x;
    if (x > s.x - 4.5) kitDot([x, 0.02, 0.31], 0.08, '#a8291f');
    hint =
      Math.abs(gap) < 1e-3 * R
        ? '作用線剛好通過接地點：不滾'
        : gap < 0
          ? '作用線落在接地點左側：往右滾'
          : '作用線落在接地點右側：往左滾';
  }
  kitDot(contact, 0.09, '#fbfcf8', '#24424d');
  label([s.x, -0.25, 0.4], '接地點', '#24424d', 11);
  label([s.x - 0.2, 2 * R + 0.15, 0.3], s.valid ? hint : simulation.status, s.valid ? '#24424d' : '#a03a28', 12);
  if ($('forces').checked && s.valid) {
    const k = 1.1 / Math.max(p.m * 9.81, p.F, Math.abs(s.friction), 1);
    arrow([s.x, 0.05, 0.6], [s.x + s.friction * k, 0.05, 0.6], '#a76d33', 'f');
    arrow([s.x, 0.05, 0.6], [s.x, 0.05 + s.normal * k, 0.6], '#267b69', 'N');
    arrow([s.x, R, 0.6], [s.x, R - p.m * 9.81 * k, 0.6], '#a44e62', 'mg');
  }
  const acc = q => (p.F * (Math.cos((q * Math.PI) / 180) - p.ratio)) / (p.m * (1 + p.beta)),
    top = Math.max(0.1, Math.abs(acc(0)), Math.abs(acc(90))) * 1.15,
    mid = (far.min[0] + far.max[0]) / 2;
  kitGraph([mid - 1.4, simulation.boardY, -1.2], 6.6, 4, {
    title: '加速度—仰角圖：在臨界角變號',
    x: [0, 90],
    y: [-top, top],
    xLabel: '仰角 (°)',
    yLabel: 'a 向右 (m/s²)',
    curves: [{ f: acc, color: '#7443ad', width: 3 }],
    marks: [{ x: s.criticalAngle, color: '#267b69', text: s.criticalAngle.toFixed(1) + '°' }],
    dots: [{ x: p.angle, y: acc(p.angle), color: s.valid ? '#c6463a' : '#9fb0b5' }],
    caption: s.valid
      ? 'cosθ = r/R 時不滾；目前 a = ' + s.ax.toFixed(2) + ' m/s²，摩擦力 ' + s.friction.toFixed(1) + ' N'
      : '純滾動需要 |f| = ' + Math.abs(s.friction).toFixed(1) + ' N，上限只有 ' + s.frictionLimit.toFixed(1) + ' N'
  });
}
