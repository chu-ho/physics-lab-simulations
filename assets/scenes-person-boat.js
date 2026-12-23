'use strict';
// 人往右走、船往左退；後方的位置—時間板與水面對齊，質心始終是一條直線。
function drawPersonBoat(s) {
  const p = params,
    { u, field } = simulation,
    L = p.d + 1.6 * u,
    xb = s.x2,
    deck = 0.35 * u,
    at = kitFrame([xb, 0, 0]);
  kitSlab(field, [-2 * u, 2 * u], 0, '#9ccad8', '#5d8fa3');
  for (let i = 0; i < 14; i++) {
    const x = field[0] + ((i * 0.618034) % 1) * (field[1] - field[0] - u),
      z = -1.9 * u + 3.8 * u * ((i * 0.4142136) % 1);
    segment([x, 0.005, z], [x + 0.8 * u, 0.005, z], '#d5edf3', 1.4);
  }
  // 岸邊固定的木樁直尺
  kitRuler([0, 0.02, 1.3 * u], 'x', Math.ceil(field[0]), Math.floor(field[1]), nice((field[1] - field[0]) / 9), {
    width: 0.6 * u
  });
  kitFlush();
  const hull = (y0, y1, half, color) =>
    kitExtrude(
      at,
      [
        [-half + 0.45 * u, y0],
        [half - 0.45 * u, y0],
        [half, y1],
        [-half, y1]
      ],
      -0.75 * u,
      0.75 * u,
      color
    );
  kitGroup([xb, 0.2 * u, 0], () => hull(-0.12 * u, deck, L / 2, '#c8703f'));
  kitFlush();
  for (const z of [-0.75 * u, 0.75 * u])
    kitBlock(at, [-L / 2, L / 2], [deck, deck + (z < 0 ? 0.3 : 0.08) * u], [z - 0.06 * u, z + 0.06 * u], '#8f4c28');
  // 船上的刻度：人走了船的幾公尺
  for (let k = 0; k <= p.d + 1e-9; k++)
    segment([xb - p.d / 2 + k, deck + 0.01, -0.6 * u], [xb - p.d / 2 + k, deck + 0.01, 0.6 * u], '#f3d7b5', 1.4);
  kitFlush();
  const back = s.relativeVelocity < -1e-9,
    stride = Math.abs(s.relativeVelocity) > 0.02 ? 0.25 * Math.sin((s.q / (0.45 * u)) * Math.PI) : 0,
    body = 1.25 * u,
    me = kitFrame([s.x, deck, 0], { size: body, yaw: back ? Math.PI : 0 });
  kitGroup(me(0, 0.9, 0), () => {
    for (const k of [-1, 1]) {
      kitLimb(
        me(0, 0.82, 0.1 * k),
        me(k * stride, 0.05, 0.1 * k),
        0.42 * body,
        0.07 * body,
        vector(me(1, 0, 0), me(0, 0, 0)),
        '#3e4d63'
      );
      kitLimb(
        me(0, 1.32, 0.24 * k),
        me(-k * stride * 0.9 + 0.05, 0.82, 0.24 * k),
        0.3 * body,
        0.05 * body,
        vector(me(-1, 0, 0), me(0, 0, 0)),
        '#e0ac84'
      );
    }
    kitCylinder(me(0, 0.78, 0), me(0, 1.38, 0), 0.16 * body, kitPalette.blue, { r2: 0.2 * body, sides: 12 });
    kitCylinder(me(0, 1.38, 0), me(0, 1.47, 0), 0.06 * body, '#e0ac84', { sides: 8 });
    sphere(me(0, 1.58, 0), 0.13 * body, '#e0ac84');
  });
  label([s.x, deck + 2.2 * u, 0], '人 ' + p.m + ' kg', '#2b5f8c', 11);
  label([xb - L * 0.32, -0.1 * u, 0.9 * u], '船 ' + p.M + ' kg', '#8f4c28', 11);
  if ($('vectors').checked)
    arrow(
      [xb - L / 2, 0.2 * u, 0.8 * u],
      [xb - L / 2 + s.vx2 * velocityScale, 0.2 * u, 0.8 * u],
      quantityColors.velocity,
      'v船'
    );
  if ($('forces').checked && Math.abs(s.fx2) > 1e-6)
    arrow([xb, deck, 0.8 * u], [xb + s.fx2 * forceScale, deck, 0.8 * u], '#a76d33', '人對船');
  const y0 = 3.5 * u;
  if (p.showCOM) {
    segment([s.com, 0, 0.8 * u], [s.com, y0, 0.8 * u], '#7443ad', 2, true);
    kitDot([s.com, 0.75 * u, 0.82 * u], 0.12 * u, '#7443ad');
    label([s.com, 0.85 * u, 0.82 * u], '合質心', '#7443ad', 11);
  }
  // 扣掉共同漂移，比較兩者各自移動多少
  const a = s.personDisplacement - p.u * t,
    b = s.boatDisplacement - p.u * t;
  kitWorldline(field, y0, 4.8 * u, -0.9 * u, {
    title: '每一刻的水平位置（和下方對齊）',
    curves: [
      { key: 'x', color: '#3f7fb5' },
      { key: 'x2', color: '#c8703f' },
      ...(p.showCOM ? [{ key: 'com', color: '#7443ad', width: 3.4 }] : [])
    ],
    caption:
      (p.u ? '扣掉漂移：' : '') +
      p.m +
      ' × ' +
      Math.abs(a).toFixed(2) +
      '（人） = ' +
      p.M +
      ' × ' +
      Math.abs(b).toFixed(2) +
      '（船）'
  });
}
