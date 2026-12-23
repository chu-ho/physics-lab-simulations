'use strict';
// 同一支架、同一角度盤上前後兩擺：藍是小角度近似，橘是完整單擺，直接看落後多少。
function drawPendulumComparison(s) {
  const p = params,
    H = simulation.pivot,
    L = p.L,
    u = Math.max(0.45, L / 2.6),
    A = (p.angle * Math.PI) / 180,
    r = 0.17 * u,
    gap = 0.42 * u;
  kitPendulumFrame([0, H, -0.2 * u], 0.4, L, u, p.angle);
  kitArc([0, H, 0], L, -Math.PI / 2 - A, -Math.PI / 2 + A, '#a77f4e', 1.2, true);
  kitCylinder([0, H, -0.2 * u], [0, H, gap + 0.1 * u], 0.05 * u, kitPalette.dark, { sides: 10 });
  const start = [L * Math.sin(A), H - L * Math.cos(A), 0];
  ring(start, r * 1.2, 'xy', '#8f9ea3', 1.8);
  label([start[0], start[1] - 0.4 * u, 0], '釋放 ' + p.angle + '°', '#4b5a61', 11, true);
  for (const [a, z, color, name] of [
    [s.linear, 0, '#3f7fb5', '近似'],
    [s.theta, gap, '#d2702b', '完整']
  ]) {
    const bob = [L * Math.sin(a), H - L * Math.cos(a), z];
    segment([0, H, z], bob, color, 3);
    sphere(bob, r, color);
    label([bob[0], bob[1] - r - 0.12 * u, z], name, color, 12);
    if ($('forces').checked) {
      const acc = -p.g * (z ? Math.sin(a) : a),
        k = (0.9 * u) / Math.max(1, p.g);
      arrow(bob, [bob[0] + k * acc * Math.cos(a), bob[1] + k * acc * Math.sin(a), z], color, 'aₜ');
    }
  }
  const T = s.exactPeriod,
    T0 = s.T0,
    span = 3 * T,
    page = Math.floor(t / span) * span,
    x0 = L * (p.angle > 90 ? 1 : Math.sin(A)) + 1.1 * u;
  kitGraph([x0, 0.4, 0], 8.2 * u, 5 * u, {
    title: '兩擺的擺角：同時放手，差距越積越大',
    x: [page, page + span],
    y: [-p.angle * 1.12, p.angle * 1.12],
    xLabel: 't (s)',
    yLabel: '擺角 (°)',
    curves: [
      { points: kitHistory('linearDegrees', page), color: '#3f7fb5', width: 2.4 },
      { points: kitHistory('thetaDegrees', page), color: '#d2702b', width: 2.8 }
    ],
    dots: [
      { x: t, y: s.linearDegrees, color: '#3f7fb5' },
      { x: t, y: s.thetaDegrees, color: '#d2702b' }
    ],
    caption:
      '近似 ' +
      T0.toFixed(3) +
      ' s、完整 ' +
      T.toFixed(3) +
      ' s（長 ' +
      s.periodIncrease.toFixed(1) +
      '%）；已擺 ' +
      (t / T0).toFixed(1) +
      ' 次與 ' +
      (t / T).toFixed(1) +
      ' 次'
  });
}
