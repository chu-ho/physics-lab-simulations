'use strict';
function drawPendulumComparison(s) {
  const p = params,
    sim = simulation,
    H = sim.pivot,
    L = p.L,
    // 標題放在擺球最高點上方、角度放在最低點下方，畫面不必為文字留空。
    top = H + Math.max(0.35, -L * Math.cos((p.angle * Math.PI) / 180));
  segment([0, H, -1.6], [0, H, 1.6], '#7a8d93', 6);
  for (const [a, z, color, name] of [
    [s.linear, -1.2, '#4289be', '線性近似 sinθ ≈ θ'],
    [s.theta, 1.2, '#cf8346', '完整單擺 sinθ']
  ]) {
    const bob = [L * Math.sin(a), H - L * Math.cos(a), z];
    segment([0, H, z], [0, H - L, z], '#a9b3af', 1, true);
    segment([0, H, z], bob, color, 3);
    sphere([0, H, z], 0.07, '#617d87');
    sphere(bob, 0.15, color);
    label([0, H + 0.35, z], name, color, 12);
    label([0, H - L - 0.4, z], ((a * 180) / Math.PI).toFixed(1) + '°', color, 11);
    if ($('forces').checked) {
      const tangent = [Math.cos(a), Math.sin(a), 0],
        acc = -p.g * (z < 0 ? a : Math.sin(a)),
        scale = 0.45 / Math.max(1, p.g);
      arrow(bob, [bob[0] + scale * acc * tangent[0], bob[1] + scale * acc * tangent[1], z], color, '切向恢復加速度');
    }
  }
  label([0, top + 0.95, 0], '同角度、同擺長、靜止釋放：完整單擺漸漸落後', '#648179', 12);
  label(
    [0, top + 0.6, 0],
    'T₀ ' + s.T0.toFixed(3) + ' s　T ' + s.exactPeriod.toFixed(3) + ' s　四階 ' + s.seriesPeriod.toFixed(3) + ' s',
    '#648179',
    11
  );
}
