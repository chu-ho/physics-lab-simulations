'use strict';
// 像在鏡後等距處：把進到眼睛的反射光往回延長，三枝蠟燭各自交在鏡後同一點。
function drawPlaneMirror(s) {
  const p = params,
    sim = simulation,
    colors = ['#b84f45', '#2f8390', '#7a5fae'],
    z0 = p.mirrorZ - p.width / 2,
    z1 = p.mirrorZ + p.width / 2,
    front = sim.rulerZ,
    reach = Math.ceil(Math.max(p.objectX, p.eyeX));
  kitRuler([0, 0.01, front], 'x', -Math.ceil(p.objectX), reach, 1, { width: 0.45, show: Math.abs });
  // 鏡面與木框
  polygon(
    [
      [0, 0.1, z0],
      [0, 4, z0],
      [0, 4, z1],
      [0, 0.1, z1]
    ],
    'rgba(150,200,212,.38)',
    '#6fa3b0'
  );
  const at = kitFrame([0, 0, 0]);
  for (const z of [z0, z1])
    kitGroup([0, 2, z], () => kitBlock(at, [-0.08, 0.08], [0, 4.1], [z - 0.08, z + 0.08], kitPalette.darkWood));
  for (const y of [0.05, 4.05])
    kitGroup([0, y, p.mirrorZ], () => kitBlock(at, [-0.08, 0.08], [y - 0.07, y + 0.07], [z0, z1], kitPalette.darkWood));
  kitPerson([sim.eye[0], 0, sim.eye[2]], { size: 2 / 1.58, yaw: Math.PI, color: '#5b7f95' });
  label([sim.eye[0], 2.75, sim.eye[2]], '眼睛', '#24424d', 12);
  sim.paths.forEach((q, j) => {
    const [x, y, z] = q.object;
    kitCandle([x, 0, z], y, { color: colors[j] });
    kitCandle([-x, 0, z], y, { color: colors[j], ghost: true });
    label(
      [q.image[0], y + 0.35, z],
      '像 ' + (j + 1) + (q.visible ? '' : '（看不到）'),
      q.visible ? colors[j] : '#6d7b80',
      12
    );
    label([x, y + 0.35, z], '' + (j + 1), colors[j], 12);
    if (!p.rays) return;
    if (q.visible) {
      kitRay([q.object, q.hit, sim.eye], colors[j], { width: 2.2, at: s.phase, r: 0.08 });
      segment(q.hit, q.image, colors[j], 1.6, true);
      sphere(q.hit, 0.07, colors[j]);
    } else segment(sim.eye, q.image, '#8a979b', 1.2, true);
  });
  for (const side of [-1, 1])
    kitDimension(
      [0, 0.03, front + 0.85],
      [side * p.objectX, 0.03, front + 0.85],
      [0, 0, 0.14],
      (side > 0 ? '物距 ' : '像距 ') + p.objectX.toFixed(1) + ' m',
      side > 0 ? '#2f6f5f' : '#a3533f'
    );
  label([0, 4.5, p.mirrorZ], '鏡中看得到 ' + s.visibleCount + '／3 個像', '#8a6a35', 13);
}
