'use strict';
// 噴水頭：同速率、各方向的水珠都留在安全包絡線以內；右圖說明包絡線的水平邊界來自哪一個仰角。
function drawSafeParabola(s) {
  const p = params,
    R = simulation.maxRange,
    A = simulation.A,
    B = simulation.B,
    u = simulation.u,
    r = 0.13 * u,
    above = f => q => {
      const c = f(q);
      return [c[0], Math.max(0, c[1]), c[2]];
    };
  kitSlab([-R - 3.2 * u, R + 3.2 * u], [-1.8 * u, 1.8 * u], 0, '#b9c6b4', '#7f8f7c');
  // 潑濕範圍與兩側的安全區
  kitSlab([-R, R], [-1.8 * u, 1.8 * u], 0.005, '#9fc3cf', '#5d8fa3');
  const step = nice(R / 4);
  kitRuler([0, 0.01, 1.0 * u], 'x', -Math.floor(R / step) * step, Math.floor(R / step) * step, step, {
    width: 0.6 * u
  });
  kitFlush();
  if (p.h > 0) kitCylinder([0, 0, 0], [0, p.h, 0], 0.12 * u, kitPalette.steel, { sides: 10 });
  kitCylinder([0, Math.max(0, p.h - 0.3 * u), 0], [0, p.h, 0], 0.26 * u, kitPalette.brass, { r2: 0.16 * u });
  kitPerson([R + 1.8 * u, 0, 0], { size: 0.95 * u, yaw: Math.PI });
  label([R + 1.8 * u, 1.8 * u, 0], '線外：淋不到', '#267b69', 11);
  if (p.envelope) {
    kitCurve(
      above(x => [x, simulation.envelope(x), 0]),
      -R,
      R,
      '#c26f32',
      3.4
    );
    label([-R * 0.62, simulation.envelope(R * 0.62) + 0.3 * u, 0], '安全包絡線', '#a65e28', 11);
  }
  if ($('trail').checked)
    for (let j = 0; j < simulation.family.length; j += 3) {
      const f = simulation.family[j];
      kitCurve(q => [f.ux * q, p.h + f.uy * q - 0.5 * p.g * q * q, 0], 0, f.land, '#4f94a355', 1, false, 40);
    }
  if (p.ellipse) {
    kitCurve(a => [A * Math.sin(2 * a), p.h + B - B * Math.cos(2 * a), 0], 0, Math.PI, '#8b5ac4', 1.8, true);
    label([-A * 0.8, p.h + B * 1.55, 0], '各軌跡最高點', '#8b5ac4', 10, true);
  }
  if (p.circle && s.circleRadius > 0) {
    // 只畫地面以上的圓弧
    const q = (0 - s.circleY) / s.circleRadius,
      a0 = q <= -1 ? -Math.PI / 2 : q >= 1 ? null : Math.asin(q);
    if (a0 !== null) {
      kitCurve(
        a => [s.circleRadius * Math.cos(a), s.circleY + s.circleRadius * Math.sin(a), 0],
        a0,
        Math.PI - a0,
        '#2f76b5',
        2.2,
        true
      );
      label([0, s.circleY + s.circleRadius + 0.2 * u, 0], '同一時刻的水珠在同一圓上', '#2f76b5', 11);
    }
  }
  for (const ball of s.balls) sphere([ball.x, ball.y, 0], r, '#5aa7cf');
  sphere([s.x, s.y, s.z], r * 1.9, '#e8703a');
  label([s.x, s.y + 0.35 * u, 0], p.angle + '°' + (s.landed ? '：落在 ' + s.x.toFixed(1) + ' m' : ''), '#a8501f', 11);
  const range = deg => {
      const a = (deg * Math.PI) / 180,
        y = p.v * Math.sin(a);
      return ((p.v * Math.cos(a)) / p.g) * (y + Math.sqrt(y * y + 2 * p.g * p.h));
    },
    // 發射點高於地面時的最佳仰角：tanθ = v/√(v²+2gh)
    best = (Math.atan(p.v / Math.sqrt(p.v * p.v + 2 * p.g * p.h)) * 180) / Math.PI,
    mirror = p.angle > 90 ? 180 - p.angle : p.angle;
  kitGraph([R + 4.2 * u, 0.3 * u, -0.6 * u], 9.5 * u, 6.4 * u, {
    title: '水平射程—仰角圖：最高點就是包絡線邊界',
    x: [0, 90],
    y: [0, R * 1.12],
    xLabel: '仰角 (°)',
    yLabel: '射程 (m)',
    curves: [{ f: range, color: '#c26f32', width: 3 }],
    marks: [
      { x: best, color: '#7443ad', text: best.toFixed(1) + '°' },
      { y: R, color: '#5d8fa3' }
    ],
    dots: [{ x: mirror, y: range(mirror), color: '#e8703a' }],
    caption: '最遠 ' + R.toFixed(2) + ' m；' + mirror + '° 射到 ' + range(mirror).toFixed(2) + ' m'
  });
}
