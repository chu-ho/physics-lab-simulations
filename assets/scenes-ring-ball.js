'use strict';
// 冰面上的圓環與球互撞：兩者都彎彎折折，合質心卻每隔相同時間走一樣遠。
function drawRingBall(s) {
  const { R, tube, r } = simulation.geometry,
    c = [s.x2, 0, s.z2],
    f = simulation.field,
    n = 56;
  kitSlab([f[0], f[1]], [f[2], f[3]], -0.01, '#d6e8ee', '#8fb0bc');
  const step = nice((f[1] - f[0]) / 8);
  for (let x = Math.ceil(f[0] / step) * step; x <= f[1]; x += step) segment([x, 0, f[2]], [x, 0, f[3]], '#b9d3dc', 1);
  for (let z = Math.ceil(f[2] / step) * step; z <= f[3]; z += step) segment([f[0], 0, z], [f[1], 0, z], '#b9d3dc', 1);
  label([f[0] + 1.5 * step, 0, f[3] - 0.2], '一格 ' + +step.toFixed(1) + ' m', '#5d7f8b', 10, true);
  kitFlush();
  if ($('trail').checked)
    kitLine(
      kitHistory(q => [q.x2, 0.01, q.z2]).map(q => q[1]),
      '#2f8f8c88',
      2
    );
  if (params.showCOM) {
    const T = simulation.duration,
      dt = 0.5;
    kitLine(
      [0, T].map(q => {
        const o = simulation.sample(q);
        return [o.comX, 0.01, o.comZ];
      }),
      '#7443ad',
      1.4,
      true
    );
    for (let q = 0; q <= t + 1e-9; q += dt) {
      const o = simulation.sample(q);
      segment([o.comX, 0.01, o.comZ - 0.22], [o.comX, 0.01, o.comZ + 0.22], '#7443ad', 2.2);
    }
  }
  kitFlush();
  // 圓環：剖面取方形，內緣與碰撞半徑一致
  const at = (i, q, y) => [c[0] + q * Math.cos((i * TAU) / n), y, c[2] + q * Math.sin((i * TAU) / n)],
    a = R - tube,
    b = R + tube,
    h = 0.32;
  for (let i = 0; i < n; i++) {
    kitFace([at(i, a, h), at(i, b, h), at(i + 1, b, h), at(i + 1, a, h)], '#46aaa5', false, true);
    kitFace([at(i, b, 0), at(i, b, h), at(i + 1, b, h), at(i + 1, b, 0)], '#2f8f8c', false);
    kitFace([at(i + 1, a, 0), at(i + 1, a, h), at(i, a, h), at(i, a, 0)], '#2f8f8c', false);
  }
  sphere([s.x, r, s.z], r, '#e07a4a');
  kitDot([c[0], 0.02, c[2]], 0.05, '#2f8f8c');
  if (params.showCOM) {
    sphere([s.comX, 0.08, s.comZ], 0.1, '#7443ad');
    label([s.comX, 0.3, s.comZ], '合質心', '#7443ad', 11);
  }
  label([c[0], h, c[2] - R - 0.15], '圓環 2 kg', '#267d7e', 11);
  label([s.x, 2.2 * r, s.z], '球 ' + (2 * params.ratio).toFixed(1) + ' kg', '#a8501f', 11);
  if (s.flash > 0) {
    const k = [s.x2 + a * s.contactNX, r, s.z2 + a * s.contactNZ];
    sphere(k, 0.08 + 0.1 * s.flash, '#ffbc49');
    label([k[0], 0.7, k[2]], '第 ' + s.hits + ' 次碰撞', '#a46425', 11);
  }
  if ($('vectors').checked && s.ringSpeed > 0.01)
    arrow(
      [c[0], 0.1, c[2]],
      [s.x2 + s.vx2 * velocityScale, 0.1, s.z2 + s.vz2 * velocityScale],
      quantityColors.velocity,
      'v環'
    );
  const m = simulation.mass,
    pb = m * s.vx,
    pr = 2 * s.vx2,
    total = pb + pr,
    most = Math.max(total, ...plotSamples.map(q => Math.max(Math.abs(m * q.vx), Math.abs(2 * q.vx2)))) * 1.05,
    mm = v => (Math.abs(v) < 5e-3 ? 0 : v).toFixed(1) + ' kg·m/s',
    K0 = 0.5 * m * params.v ** 2;
  kitBars([f[1] + 0.8, 0.2, simulation.boardZ], simulation.boardW, 0.6 * simulation.boardW, {
    title: '向右的動量',
    max: most,
    rows: [
      { name: '球', value: pb || -1e-6, color: '#e07a4a', text: mm(pb) },
      { name: '圓環', value: pr || -1e-6, color: '#2f8f8c', text: mm(pr) },
      { name: '合計', value: total, color: '#7443ad', text: mm(total) }
    ],
    caption: '已撞 ' + s.hits + ' 次：動量合計不變；動能剩 ' + ((s.K / K0) * 100).toFixed(0) + '%'
  });
}
