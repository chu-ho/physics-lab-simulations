'use strict';
// 滑輪掛在彈簧上：彈簧拉力等於兩側張力和，通常小於兩重物的重量和。
function drawSpringAtwood(s) {
  const p = params,
    u = s.unit,
    H = simulation.ceiling,
    W = (p.m1 + p.m2) * p.g,
    F = s.supportForce;
  kitStand(-3 * u, 0, -0.2, H, 0.4 * u, 1.2 * u);
  kitSpring([0, H, 0], [0, s.pulleyY + 0.15, 0], { r: 0.26, turns: 13, width: 2.6 });
  kitPulley([0, s.pulleyY, 0], 0.7, -s.relative / 0.7, { width: 0.3 });
  kitArc([0, s.pulleyY, 0.2], 0.7, 0, Math.PI, '#3f4d54', 2.4);
  kitRuler([1.7 * u, 0, 0], 'y', 0, H, nice(H / 11), { width: 0.45 * u, every: 2 });
  segment([0.85, s.pulleyY, 0.2], [1.7 * u, s.pulleyY, 0.1], '#c8321f', 2.4);
  const Y = H - simulation.naturalLength - simulation.equilibriumExtension;
  segment([-1.5 * u, Y, 0.3], [1.6 * u, Y, 0.3], '#267b69', 1.6, true);
  label([-1.9 * u, Y, 0.3], '滑輪的平衡高度', '#267b69', 11, true);
  for (const [x, y, m, color] of [
    [-0.7, s.y, p.m1, '#3f7fb5'],
    [0.7, s.y2, p.m2, '#c0602a']
  ]) {
    segment([x, s.pulleyY, 0], [x, y + 0.55, 0], '#3f4d54', 2.2);
    kitWeight([x, y + 0.55, 0], m, { size: 0.72, max: 5, color });
    label([x + (x < 0 ? -0.8 : 0.8), y - 0.1, 0.4], m + ' kg', color, 12);
  }
  if ($('forces').checked)
    arrow([0.7, s.y2, 0.6], [0.7, s.y2 + s.fy2 * forceScale, 0.6], quantityColors.force, '合力₂');
  if ($('vectors').checked)
    arrow([0.7, s.y2, 0.6], [0.7, s.y2 + s.vy2 * velocityScale, 0.6], quantityColors.velocity, 'v₂');
  const most = Math.max(W, ...plotSamples.map(q => q.supportForce));
  kitBars([2.9 * u, Math.max(1, 0.3 * H), -0.3], 7 * u, 5 * u, {
    title: '彈簧撐住的是張力，不是重量',
    max: most,
    rows: [
      { name: '彈簧 ke', value: F, color: '#267b69', text: F.toFixed(1) + ' N' },
      { name: '左 T', value: s.tension, color: '#3f7fb5', text: s.tension.toFixed(1) + ' N' },
      { name: '右 T', value: s.tension, color: '#c0602a', text: s.tension.toFixed(1) + ' N' },
      { name: '重量和', value: W, color: '#a44e62', text: W.toFixed(1) + ' N' }
    ],
    caption:
      'ke = 2T；平衡伸長 ' + simulation.equilibriumExtension.toFixed(2) + ' m，現在 ' + s.extension.toFixed(2) + ' m'
  });
}
