'use strict';
// 雙星：兩星與質心永遠在一直線上，距離和質量成反比，所以 M·r₁ 等於 m·r₂。
function drawBinaryStars(s) {
  const u = simulation.u,
    { mass1: M, mass2: m } = simulation,
    c = [s.comX, 1, 0],
    A = [s.x, 1, s.z],
    B = [s.x2, 1, s.z2],
    R = simulation.radii;
  // 質心系的完整橢圓軌道，跟著質心移動
  const one = Array.from({ length: 121 }, (_, i) => simulation.sample((s.period * i) / 120)),
    orbit = (x, z, color) =>
      kitLine(
        one.map(q => [q[x] - q.comX + s.comX, 1, q[z]]),
        color,
        1.6,
        true
      );
  orbit('x', 'z', '#c08c22');
  orbit('x2', 'z2', '#2f8790');
  if ($('trail').checked)
    kitLine(
      kitHistory(q => [q.x2, 1, q.z2]).map(q => q[1]),
      '#2f8790',
      2.4
    );
  kitFlush();
  segment(A, B, '#46616a', 1.8);
  sphere(A, R[0], '#f2b33d');
  sphere(B, R[1], '#4fa9b8');
  const r1 = Math.hypot(s.x - s.comX, s.z),
    r2 = Math.hypot(s.x2 - s.comX, s.z2);
  label([s.x, 1 + 1.15 * R[0], s.z], 'M = ' + M.toFixed(1) + ' kg', '#8b6a1c', 11);
  label([s.x2, 1 + 1.15 * R[1], s.z2], 'm = ' + (m < 1 ? m.toFixed(3) : m.toFixed(1)) + ' kg', '#24707a', 11);
  if (params.showCOM) {
    segment([c[0] - 0.3 * u, 1, 0], [c[0] + 0.3 * u, 1, 0], '#7443ad', 3);
    segment([c[0], 1, -0.3 * u], [c[0], 1, 0.3 * u], '#7443ad', 3);
    label([c[0], 1 - 0.5 * u, 0], '質心', '#7443ad', 11);
  }
  if ($('vectors').checked)
    arrow(B, [s.x2 + s.vx2 * velocityScale, 1, s.z2 + s.vz2 * velocityScale], quantityColors.velocity, 'v₂');
  if ($('forces').checked) arrow(B, [s.x2 + s.fx2 * forceScale, 1, s.z2 + s.fz2 * forceScale], '#a44e62', 'F₂');
  const far = Math.max(r1, r2, 1e-9),
    d = v => (v < 0.1 ? v.toFixed(3) : v.toFixed(2)),
    top = (M * m * params.a * (1 + simulation.eccentricity)) / (M + m);
  kitBars([simulation.boardX, 1 - 2 * u, 0], 8.4 * u, 5.4 * u, {
    title: '離質心的距離，和「質量 × 距離」',
    max: 1,
    rows: [
      { name: 'r₁', value: r1 / far, color: '#e0b45c', text: d(r1) + ' m' },
      { name: 'r₂', value: r2 / far, color: '#7cc0ca', text: d(r2) + ' m' },
      { name: 'M·r₁', value: (M * r1) / top, color: '#c08c22', text: d(M * r1) + ' kg·m' },
      { name: 'm·r₂', value: (m * r2) / top, color: '#2f8790', text: d(m * r2) + ' kg·m' }
    ],
    caption: '兩星週期都是 ' + s.period.toFixed(2) + ' s；質量比 = 距離的反比'
  });
}
