'use strict';
// 從高台拋向沙地：右圖是射程—仰角曲線，看最高點是不是在 45°。
function drawOptimalProjectile(s) {
  const sim = simulation,
    p = params,
    u = sim.u,
    [lo, hi] = sim.field,
    ground = (x, z) => [x, sim.slopeAt(x), z],
    n = 12;
  for (let i = 0; i < n; i++) {
    const a = lo + ((hi - lo) * i) / n,
      b = lo + ((hi - lo) * (i + 1)) / n;
    polygon([ground(a, -1.5 * u), ground(b, -1.5 * u), ground(b, 1.5 * u), ground(a, 1.5 * u)], '#e3d3a4', '#e3d3a4');
  }
  for (const z of [-1.5 * u, 1.5 * u]) segment(ground(lo, z), ground(hi, z), '#a08a55', 1.6);
  kitFlush();
  const cos = Math.cos(sim.beta),
    step = nice((hi - lo) / cos / 9);
  for (let k = Math.ceil(lo / cos / step); k * step * cos <= hi; k++) {
    const x = k * step * cos;
    segment(ground(x, 0.75 * u), ground(x, 1.5 * u), '#8b7440', 1.6);
    label(ground(x, 1.55 * u), +(k * step).toFixed(2) + ' m', '#5b4a22', 10, true);
  }
  kitFlush();
  if (p.h > 0) {
    kitBlock(
      kitFrame([0, 0, 0]),
      [-0.95 * u, 0.12 * u],
      [Math.min(0, sim.slopeAt(-0.95 * u)), p.h],
      [-0.6 * u, 0.6 * u],
      '#a9b2ac'
    );
    kitDimension([-1.4 * u, 0, 0], [-1.4 * u, p.h, 0], [0.2 * u, 0, 0], p.h.toFixed(1) + ' m', '#46616a');
  }
  const a = (p.angle * Math.PI) / 180;
  kitPerson([-0.5 * u, p.h, 0], { size: 0.85 * u, arms: 1, yaw: p.angle > 90 ? Math.PI : 0 });
  const path = f => q => [f.ux * q, p.h + f.uy * q - 0.5 * p.g * q * q, 0];
  kitLine(
    [
      [0, p.h, 0],
      [1.5 * u * Math.cos(a), p.h + 1.5 * u * Math.sin(a), 0]
    ],
    '#168579',
    1.6,
    true
  );
  for (const [f, color, name, z] of [
    [sim.optimal, '#8b5ac4', '最佳', 1],
    [sim.selected, '#168579', '選定', -1]
  ]) {
    if ($('trail').checked) kitCurve(path(f), 0, f.land, color + '99', 2, true);
    if (name === '最佳') kitCurve(path(f), 0, Math.min(t, f.land), color, 2.6);
    segment([f.x, f.y + 0.01, -0.7 * u], [f.x, f.y + 0.01, 0.7 * u], color, 3.4);
    label([f.x, f.y, z * 0.9 * u], name + ' ' + f.angle.toFixed(1) + '°：' + f.range.toFixed(2) + ' m', color, 11);
  }
  sphere([s.x2, s.y2, 0], 0.17 * u, '#8b5ac4');
  sphere([s.x, s.y, 0], 0.2 * u, '#168579');
  const wide = p.angle < 0 || p.angle > 90,
    x = wide ? [-80, 170] : [0, 90],
    range = deg => {
      const q = (deg * Math.PI) / 180,
        ux = p.v * Math.cos(q),
        w = p.v * Math.sin(q) - ux * Math.tan(sim.beta);
      return (ux * Math.max(0, (w + Math.sqrt(w * w + 2 * p.g * p.h)) / p.g)) / cos;
    },
    all = Array.from({ length: 61 }, (_, i) => range(x[0] + ((x[1] - x[0]) * i) / 60)),
    low = Math.min(0, ...all);
  kitGraph([hi + 1.2 * u, sim.boardY, -0.6 * u], 9.4 * u, 6.4 * u, {
    title: '沿面射程—仰角圖：最高點在哪裡？',
    x,
    y: [low * 1.1, Math.max(...all, sim.optimalRange) * 1.12],
    xLabel: '仰角 (°)',
    yLabel: '射程 (m)',
    curves: [{ f: range, color: '#c26f32', width: 3, steps: 90 }],
    marks: [
      { x: 45, color: '#9fb0b5', text: Math.abs(sim.optimalAngle - 45) > 4 ? '45°' : '' },
      { x: sim.optimalAngle, color: '#8b5ac4', text: sim.optimalAngle.toFixed(1) + '°' }
    ],
    dots: [
      { x: sim.optimalAngle, y: sim.optimalRange, color: '#8b5ac4' },
      { x: p.angle, y: sim.selected.range, color: '#168579' }
    ],
    caption: '選定角比最遠少 ' + s.rangeDeficit.toFixed(2) + ' m'
  });
}
