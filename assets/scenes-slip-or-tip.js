'use strict';
// 斜板上的木箱：坡度 tanα 先超過哪一個門檻（μs 或 b/h），就決定先滑還是先倒。
function drawSlipOrTip(s) {
  const C = simulation.coord,
    { b, h, slope } = params,
    a = (slope * Math.PI) / 180,
    tan = Math.tan(a),
    start = simulation.mode === 'slide' ? s.travel : 0,
    [left, right] = simulation.field,
    base = C(right, 0)[1] - 1.1 * simulation.u,
    plane = (u, z, v = 0) => [...C(u, v), z],
    foot = (u, z) => [C(u, 0)[0], base, z];
  // 木製楔形斜板
  kitFace([foot(left, 1.5), foot(right, 1.5), plane(right, 1.5), plane(left, 1.5)], '#b89464', true, true);
  kitFace([foot(left, -1.5), foot(left, 1.5), plane(left, 1.5), plane(left, -1.5)], '#b89464', true, true);
  kitFace([foot(right, 1.5), foot(right, -1.5), plane(right, -1.5), plane(right, 1.5)], '#b89464', true, true);
  kitFlush();
  polygon([plane(left, 1.5), plane(right, 1.5), plane(right, -1.5), plane(left, -1.5)], '#dfc18e', '#8b7440');
  kitFlush();
  for (let u = Math.ceil(left); u <= right; u++) {
    segment(plane(u, 1.1), plane(u, 1.5), '#5b4a22', u ? 1.2 : 2.2);
    if (u >= 0 && u % (right > 14 ? 5 : 2) === 0) label(plane(u, 1.6), u + ' m', '#5b4a22', 10, true);
  }
  kitFlush();
  if (slope > 0) {
    const o = plane(right, 1.55);
    kitArc(o, Math.min(2.2, 0.3 * (right - left)), Math.PI - a, Math.PI, '#7443ad', 2);
    label([o[0] - 1.6, o[1] - 0.55, o[2]], 'α = ' + slope + '°', '#7443ad', 12);
  }
  // 木箱：坡面座標 (u, v)，翻倒時繞坡下角轉
  const T = s.theta,
    at = (x, y, z) => {
      const u = x - b / 2,
        q =
          simulation.mode === 'tip'
            ? [b / 2 + u * Math.cos(T) + y * Math.sin(T), -u * Math.sin(T) + y * Math.cos(T)]
            : [x + start, y];
      return plane(q[0], z, q[1]);
    };
  kitGroup([s.x, s.y, 0], () => {
    kitBlock(at, [-b / 2, b / 2], [0, h], [-0.7, 0.7], '#c98f4e');
    const k = 0.1 * Math.min(b, h);
    for (const [x0, x1, y0, y1] of [
      [-b / 2, b / 2, 0, k],
      [-b / 2, b / 2, h - k, h],
      [-b / 2, -b / 2 + k, 0, h],
      [b / 2 - k, b / 2, 0, h]
    ])
      kitBlock(at, [x0, x1], [y0, y1], [0.7, 0.76], '#a06b32');
    segment(at(-b / 2 + k, k, 0.72), at(b / 2 - k, h - k, 0.72), '#a06b32', 4);
  });
  // 重心鉛垂線：落在底面內就不會倒
  const drop = [s.x, 5 - s.x * tan, 0.85],
    inside =
      Math.abs(simulation.mode === 'tip' ? s.projectionAlong - b / 2 : 0) < 1e-9 &&
      s.projectionAlong - start <= b / 2 + 1e-9;
  segment([s.x, s.y, 0.85], drop, '#a8291f', 2.4, true);
  sphere([s.x, s.y, 0.85], 0.11, '#a8291f');
  sphere(drop, 0.08, '#a8291f');
  label([s.x, s.y + 0.15, 0.85], '重心', '#a8291f', 11);
  segment(at(-b / 2, 0, 0.8), at(b / 2, 0, 0.8), '#267b69', 5);
  label(plane(start + b / 2, 0.9, -0.1), inside ? '' : '鉛垂線越過底邊', '#a8291f', 11);
  if ($('forces').checked) {
    const q = [...C(s.supportAlong, 0), 0.9],
      k = Math.max(0.7, Math.min(1.7, h * 0.5)) / (params.m * 9.81),
      n = [Math.sin(a) * s.N * k, Math.cos(a) * s.N * k],
      f = [Math.cos(a) * s.friction * k, -Math.sin(a) * s.friction * k];
    arrow(q, [q[0] + n[0], q[1] + n[1], 0.9], '#267b69', 'N ' + s.N.toFixed(1) + ' N');
    if (Math.abs(s.friction) > 1e-7)
      arrow(q, [q[0] + f[0], q[1] + f[1], 0.9], '#a76d33', 'f ' + Math.abs(s.friction).toFixed(1) + ' N');
    arrow([s.x, s.y, 0.9], [s.x, s.y - params.m * 9.81 * k, 0.9], '#a44e62', 'mg');
  }
  const ratio = b / h,
    first = params.mus < ratio ? '滑動' : '翻倒',
    m = simulation.mode;
  kitBars(simulation.board, 8.4 * simulation.u, 4.8 * simulation.u, {
    title: '坡度先超過哪一個門檻？',
    max: Math.max(tan, params.mus, ratio) * 1.05,
    rows: [
      { name: '坡度 tanα', value: tan, color: '#7443ad', text: tan.toFixed(2) },
      { name: '滑動 μs', value: params.mus, color: '#c0602a', text: params.mus.toFixed(2) },
      { name: '翻倒 b/h', value: ratio, color: '#2f76b5', text: ratio.toFixed(2) }
    ],
    marks: [{ value: tan, color: '#7443ad' }],
    caption:
      (m === 'stable' ? '兩個門檻都沒超過：靜止' : m === 'slide' ? '先超過 μs：滑下' : '先超過 b/h：翻倒') +
      '；慢慢抬高時先' +
      first +
      '（' +
      Math.min(s.slipAngle, s.tipAngle).toFixed(1) +
      '°）'
  });
}
