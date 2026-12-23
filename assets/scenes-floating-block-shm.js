'use strict';
// 木塊部分浸在水裡時，多沉一點浮力就多一點：回復力正比於位移，所以是簡諧運動。
function drawFloatingBlock(s) {
  const sim = simulation,
    w = params.width / 2,
    h = params.height / 2,
    { surface: top, equilibriumY: eq, tankFloor: low, boardX } = sim,
    a = 1.85,
    c = 1.25,
    skin = '#6cbdd538',
    flat = (x0, x1, z0, z1) =>
      polygon(
        [
          [x0, top, z0],
          [x1, top, z0],
          [x1, top, z1],
          [x0, top, z1]
        ],
        '#5fb2cf66'
      );
  kitGroup(
    [0, top, 0],
    () => {
      polygon(
        [
          [-a, low, -c],
          [a, low, -c],
          [a, low, c],
          [-a, low, c]
        ],
        '#9cc4d0',
        '#5f8f9f'
      );
      for (const pts of [
        [
          [-a, -c],
          [a, -c]
        ],
        eye[0] > 0
          ? [
              [-a, -c],
              [-a, c]
            ]
          : [
              [a, -c],
              [a, c]
            ]
      ])
        polygon([...pts.map(q => [q[0], low, q[1]]), ...pts.map(q => [q[0], top, q[1]]).reverse()], skin);
      flat(-a, a, -c, -w);
      flat(-a, -w, -w, w);
      flat(w, a, -w, w);
      kitGroup([0, s.y, 0], () => kitBlock(kitFrame([0, s.y, 0]), [-w, w], [-h, h], [-w, w], '#c08a4b'));
      if (s.y - h > top) flat(-w, w, -w, w);
      flat(-a, a, w, c);
      polygon(
        [
          [-a, low, c],
          [a, low, c],
          [a, top, c],
          [-a, top, c]
        ],
        '#6cbdd54a'
      );
      for (const x of [-a, a]) for (const z of [-c, c]) segment([x, low, z], [x, top + 0.7, z], '#6d8c98', 2);
      for (const y of [low, top])
        kitLine(
          [
            [-a, y, c],
            [a, y, c],
            [a, y, -c],
            [-a, y, -c],
            [-a, y, c]
          ],
          '#5296b0',
          1.8
        );
    },
    true
  );
  kitRuler([-2.55, eq, 0.4], 'y', -1, 1, 0.25, { width: 0.3, every: 2 });
  segment([-2.55, eq, 0.4], [1.85, eq, w + 0.02], '#2f7f63', 2.2, true);
  label([-2.4, eq + 1.2, 0.4], '離平衡位置', '#5b4a22', 11);
  for (const [y, text] of [
    [top + h, '高過此線：離水'],
    [top - h, '低過此線：全沉']
  ]) {
    segment([-w - 0.35, y, w + 0.02], [w + 0.35, y, w + 0.02], '#7f6a8f', 1.4, true);
    label([3.1, y - 0.05, c], text, '#6b567c', 10, true);
  }
  sphere([0, s.y, w + 0.03], 0.07, kitPalette.red);
  if (params.forces) {
    const k = 0.9 / Math.max(s.weight, s.buoyancy, Math.abs(s.fy), 1),
      z = w + 0.05;
    arrow([-0.18, s.y, z], [-0.18, s.y - s.weight * k, z], '#bb675c', '重力');
    if (s.buoyancy > 0) arrow([0.18, s.y, z], [0.18, s.y + s.buoyancy * k, z], '#2f6f9c', '浮力');
    if (Math.abs(s.drag) > 0.01) arrow([-0.5, s.y, z], [-0.5, s.y + s.drag * k, z], '#7443ad', '阻力');
  }
  const far = Math.max(1e-3, sim.farthest) * 1.15,
    pull = q => sim.k * sim.immersion(eq + q) - s.weight,
    most = 1.1 * Math.max(Math.abs(pull(-far)), Math.abs(pull(far)));
  kitGraph([boardX, top + 0.1, -0.4], 5.2, 2.7, {
    title: '位置—時間圖',
    x: [0, sim.duration],
    y: [-far, far],
    xLabel: 't (s)',
    yLabel: '離平衡 (m)',
    curves: [{ points: kitHistory('q'), color: '#c8543f' }],
    dots: [{ x: t, y: s.q }],
    caption: '小振幅週期 ' + sim.period.toFixed(2) + ' s；質量 ' + sim.m.toFixed(0) + ' kg'
  });
  kitGraph([boardX, top - 3.1, -0.4], 5.2, 2.7, {
    title: '（浮力−重力）對位置：直線才是簡諧',
    x: [-far, far],
    y: [-most, most],
    xLabel: '離平衡 (m)',
    yLabel: 'F (N)',
    curves: [
      { f: q => -sim.k * q, color: '#93a7a3', width: 1.6, dashed: true },
      { f: pull, color: '#3f7fb5', width: 3, steps: 120 }
    ],
    dots: [{ x: s.q, y: s.restoring }],
    caption: ['已離水：只剩重力，不是簡諧', '部分浸沒：F ＝ −kq', '全沉：浮力不再增加，不是簡諧'][s.regime]
  });
}
