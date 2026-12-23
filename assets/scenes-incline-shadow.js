'use strict';
// 平行光把小球投影到坡面；右圖把同一個運動拆成「沿坡」與「離坡」兩個分量。
function drawInclineShadow(s) {
  const e = simulation.tangent,
    f = simulation.field,
    u = simulation.u,
    slope = Math.tan((params.slope * Math.PI) / 180),
    plane = (x, z, d = 0) => [x - e[1] * d, x * slope + e[0] * d, z],
    [x0, x1] = f.x,
    [z0, z1] = f.z,
    base = x0 * slope - 0.5 * u;
  // 實心斜面，表面有沿坡刻度
  kitFace([[x0, base, z1], [x1, base, z1], plane(x1, z1), plane(x0, z1)], '#b89464', true, true);
  kitFace([[x1, base, z1], [x1, base, z0], plane(x1, z0), plane(x1, z1)], '#b89464', true, true);
  kitFace([[x0, base, z0], [x0, base, z1], plane(x0, z1), plane(x0, z0)], '#b89464', true, true);
  kitFlush();
  polygon([plane(x0, z1), plane(x1, z1), plane(x1, z0), plane(x0, z0)], '#ead9b4', '#8b7440');
  kitFlush();
  const step = nice((x1 - x0) / e[0] / 9);
  for (let k = Math.ceil(x0 / e[0] / step); k * step * e[0] <= x1; k++) {
    const x = k * step * e[0];
    segment(plane(x, z0), plane(x, z1), k ? '#cbb88a' : '#8b5ac4', k ? 1 : 2);
    label(plane(x, z1), +(k * step).toFixed(2) + ' m', '#5b4a22', 10, true);
  }
  segment(plane(x0, 0), plane(x1, 0), '#cbb88a', 1);
  kitFlush();
  const shadow = q => [q.shadowX - e[1] * 0.01, q.shadowY + e[0] * 0.01, q.shadowZ];
  if ($('trail').checked)
    kitLine(
      kitHistory(shadow).map(q => q[1]),
      '#704891',
      3
    );
  const q = shadow(s),
    r = [s.x, s.y, 0],
    size = 0.22 * u,
    d = simulation.lightDirection,
    dt = simulation.duration / 8;
  // 等時間位置：球與影子一一對應
  if (dt > 0)
    for (let i = 0; i * dt < t - 1e-9; i++) {
      const o = plotState(i * dt);
      sphere([o.x, o.y, 0], 0.45 * size, '#eab0a4');
      sphere(shadow(o), 0.35 * size, '#8d7a9d');
      if (params.rays) segment([o.x, o.y, 0], shadow(o), '#d69a3655', 1);
    }
  polygon(
    Array.from({ length: 18 }, (_, i) => {
      const a = (i * TAU) / 18;
      return q.map((v, k) => v + 1.1 * size * (e[k] * Math.cos(a) + (k === 2 ? Math.sin(a) : 0)));
    }),
    '#4a3b58cc',
    '#4a3b58'
  );
  sphere(r, size, '#d8583f');
  label([r[0], r[1] + 0.3 * u, 0], '小球', '#a8391f', 11);
  label(q, '影子', '#5b3f78', 11);
  if (params.rays) {
    segment(r, q, '#d69a36', 2.2, true);
    for (const k of [-1, 0, 1]) {
      const c = r.map((v, i) => v + k * 0.45 * u * e[i]);
      arrow(
        c.map((v, i) => v - d[i] * 2 * u),
        c.map((v, i) => v - d[i] * 0.6 * u),
        '#c08c22',
        k ? '' : '平行光'
      );
    }
  }
  if ($('vectors').checked)
    arrow(
      q,
      q.map((v, i) => v + [s.shadowVx, s.shadowVy, s.shadowVz][i] * velocityScale),
      quantityColors.velocity,
      'v影'
    );
  if ($('forces').checked && s.shadowAcceleration > 1e-8) {
    const a = [s.shadowAx, s.shadowAy, s.shadowAz];
    arrow(
      q,
      q.map((v, i) => v + (a[i] / s.shadowAcceleration) * u),
      quantityColors.acceleration,
      'a影（方向）'
    );
  }
  const T = simulation.duration,
    vals = plotSamples.flatMap(o => [o.shadowAlong, o.normalHeight]),
    lo = Math.min(0, ...vals),
    hi = Math.max(0.1, ...vals),
    steady = s.shadowAcceleration < 1e-6;
  kitGraph([x0 - 9.6 * u, base, -0.6 * u], 8.6 * u, 6.2 * u, {
    title: '拆成兩個分量',
    x: [0, T],
    y: [lo * 1.1, hi * 1.1],
    xLabel: 't (s)',
    yLabel: '位置 (m)',
    curves: [
      { points: kitHistory('normalHeight'), color: '#d8583f', width: 3 },
      { points: kitHistory('shadowAlong'), color: '#704891', width: 3 }
    ],
    dots: [
      { x: t, y: s.normalHeight, color: '#d8583f' },
      { x: t, y: s.shadowAlong, color: '#704891' }
    ],
    caption:
      '紅：離坡面高度；紫：影子沿坡位置，' + (steady ? '等速' : 'a = ' + s.shadowAcceleration.toFixed(2) + ' m/s²')
  });
}
