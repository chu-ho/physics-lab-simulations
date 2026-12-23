'use strict';
// 頭、腳的光各在「眼到頭」「眼到腳」的一半高度反射，所以鏡子只要身高的一半，和離鏡多遠無關。
function drawSharedMirror(s) {
  const sim = simulation,
    p = params,
    colors = ['#2f8390', '#b5566d'],
    wide = 1.2;
  polygon(
    [
      [0, sim.bottom, -wide],
      [0, sim.top, -wide],
      [0, sim.top, wide],
      [0, sim.bottom, wide]
    ],
    'rgba(150,200,212,.4)',
    '#6fa3b0'
  );
  const at = kitFrame([0, 0, 0]);
  for (const y of [sim.bottom, sim.top])
    kitGroup([0, y, 0], () => kitBlock(at, [-0.03, 0.03], [y - 0.03, y + 0.03], [-wide, wide], kitPalette.darkWood));
  for (const z of [-wide, wide])
    kitGroup([0, sim.top / 2, z], () =>
      kitBlock(at, [-0.03, 0.03], [0, sim.top + 0.03], [z - 0.03, z + 0.03], kitPalette.darkWood)
    );
  kitRuler([0.05, 0, wide + 0.05], 'y', 0, Math.ceil(5 * Math.max(sim.top, 2)) / 5, 0.2, { width: 0.2, every: 2 });
  sim.persons.forEach((q, j) => {
    const color = colors[j],
      eye = [q.x, q.eye, q.z],
      name = j ? '乙' : '甲';
    kitPerson([q.x, 0, q.z], { size: q.height / 1.71, yaw: Math.PI, color });
    kitGhost([-q.x, q.height / 2, q.z], q.full ? 0.6 : 0.3, () =>
      kitPerson([-q.x, 0, q.z], { size: q.height / 1.71, color })
    );
    sphere(eye, 0.04, '#f4c64e');
    label([q.x, q.height + 0.14, q.z], name + ' ' + Math.round(100 * q.height) + ' cm', color, 12);
    label([-q.x, q.height + 0.14, q.z], q.full ? '看得到全身' : '只看到一部分', q.full ? '#3f9270' : '#b0563f', 12);
    if (q.visibleLow <= q.visibleHigh && !q.full)
      segment([-q.x, q.visibleLow, q.z + 0.3], [-q.x, q.visibleHigh, q.z + 0.3], color, 5);
    if (p.required) segment([0.05, q.low, q.z], [0.05, q.high, q.z], color, 6);
    if (p.rays)
      for (const path of q.paths) {
        if (!path.visible) continue;
        kitRay([path.object, path.hit, eye], color, { width: 1.8, at: s.phase, r: 0.035 });
        segment(path.hit, path.image, color, 1.2, true);
        sphere(path.hit, 0.035, color);
      }
  });
  if (p.required)
    kitDimension(
      [0, s.minimumBottom, -wide - 0.2],
      [0, s.minimumTop, -wide - 0.2],
      [0.06, 0, 0],
      '兩人共用至少 ' + s.minimumHeight.toFixed(2) + ' m',
      '#8a6a35'
    );
  const rows = sim.persons.flatMap((q, j) => [
    { name: (j ? '乙' : '甲') + '身高', value: q.height, color: colors[j], text: q.height.toFixed(2) + ' m' },
    { name: '需要的鏡', value: q.height / 2, color: '#c79a46', text: (q.height / 2).toFixed(2) + ' m' }
  ]);
  kitBars([sim.boardX, sim.boardY, -1.5], 2.6, 1.35, { title: '照全身要多高的鏡子？', max: 2.2, rows });
}
