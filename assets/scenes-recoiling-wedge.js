'use strict';
// 冰面上的斜面：木塊往右下滑、斜面往左退，合質心的水平位置停在同一條鉛直線上。
function drawRecoilingWedge(s) {
  const { width: w, height: h, u, field } = simulation,
    x = s.wedgeX,
    a = -simulation.angle,
    z = 0.7 * u,
    fixed = params.fixed,
    wedge = [
      [x - w / 2, 0],
      [x + w / 2, 0],
      [x - w / 2, h]
    ];
  kitSlab(field, [-1.4 * u, 1.4 * u], 0, fixed ? '#c9c2b2' : '#cfe6ee', fixed ? '#8b8068' : '#7fa9b8');
  kitRuler([0, 0.01, 0.75 * u], 'x', Math.ceil(field[0]), Math.floor(field[1]), 1, { width: 0.5 * u });
  kitFlush();
  // 出發位置的輪廓
  kitLine(
    [
      [-w / 2, 0, z],
      [w / 2, 0, z],
      [-w / 2, h, z],
      [-w / 2, 0, z]
    ],
    '#8d9aa0',
    1.4,
    true
  );
  kitGroup([x - w / 6, h / 3, 0], () => kitExtrude(kitFrame([0, 0, 0]), wedge, -z, z, '#7fb0bb'));
  if (fixed)
    for (const q of [x - w / 2 - 0.3 * u, x + w / 2])
      kitBlock(kitFrame([0, 0, 0]), [q, q + 0.3 * u], [0, 0.5 * u], [-z, z], kitPalette.dark);
  kitFlush();
  const size = 0.32 * u,
    at = kitFrame([s.x, s.y, 0], { tilt: a });
  kitGroup([s.x, s.y + size, 0], () => kitBlock(at, [-size, size], [0, 1.3 * size], [-size, size], '#e59a4f'));
  label([s.x + 0.9 * u, s.y + 0.5 * u, 0], params.m + ' kg', '#8b5a1f', 11);
  label([x - w / 4, h * 0.18, z], params.massWedge + ' kg', '#24505c', 11);
  if (Math.abs(x) > 0.02 * w)
    kitDimension(
      [w / 2, -0.02, 1.35 * u],
      [x + w / 2, -0.02, 1.35 * u],
      [0, 0, 0.12 * u],
      '退 ' + Math.abs(x).toFixed(2) + ' m',
      '#2f6f7f'
    );
  const board = h + 1.1 * u;
  segment([s.centerX, 0, z + 0.05], [s.centerX, board, z + 0.05], '#7443ad', 2, true);
  kitDot([s.centerX, 0.42 * h, z + 0.08], 0.1 * u, '#7443ad');
  label([s.centerX, 0.42 * h, z + 0.1], '合質心', '#7443ad', 11);
  if ($('forces').checked) {
    const q = [s.x, s.y + 0.4 * size, size + 0.05],
      k = (1.6 * u) / (params.m * params.g),
      n = [Math.sin(simulation.angle) * s.normal * k, Math.cos(simulation.angle) * s.normal * k];
    arrow(q, [q[0] + n[0], q[1] + n[1], q[2]], '#267b69', 'N ' + s.normal.toFixed(1) + ' N');
    arrow(q, [q[0], q[1] - 1.6 * u, q[2]], '#a44e62', 'mg');
  }
  if ($('vectors').checked && Math.abs(s.wedgeV) > 0.01)
    arrow([x - w / 2, 0.25 * h, z], [x - w / 2 + s.wedgeV * velocityScale, 0.25 * h, z], quantityColors.velocity, 'V');
  const mm = v => (Math.abs(v) < 5e-3 ? 0 : v).toFixed(1);
  kitWorldline(field, board, 4.2 * u, -0.7 * u, {
    title: '每一刻的水平位置（和下方對齊）',
    curves: [
      { key: 'x', color: '#d9822f' },
      { key: q => q.wedgeX - w / 6, color: '#3f8fa3' },
      { key: 'centerX', color: '#7443ad', width: 3.2 }
    ],
    caption: fixed
      ? '支架施力，合質心不再停在原處'
      : 'pₓ：木塊 ' + mm(params.m * s.vx) + ' ＋ 斜面 ' + mm(params.massWedge * s.wedgeV) + ' = 0，合質心不動'
  });
}
