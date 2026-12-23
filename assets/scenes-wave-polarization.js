'use strict';
// 橫波與縱波只差一件事：質點振動的方向和波前進的方向夾幾度。
function drawWavePolarization(s) {
  const sim = simulation,
    e = sim.e,
    b = sim.base,
    k = sim.stretch,
    way = params.reverse ? -1 : 1,
    set = a => [a.referenceX + e[0] * a.displacement * k, b + e[1] * a.displacement * k, a.z];
  kitSlab([-6.3, 6.3], [-1.8, 1.8], 0.6, '#dfe6e3', '#9aa9ad');
  for (const z of params.rows ? [-1.4, -0.7, 0, 0.7, 1.4] : [0]) {
    const row = s.particles.filter(a => Math.abs(a.z - z) < 1e-8);
    segment([-6, b, z], [6, b, z], '#9fb0b0', 1, true);
    if (z === 0) kitLine(row.map(set), '#2f8f9c', 2.4);
    for (const a of row) sphere(set(a), z ? 0.055 : 0.075, z ? '#9db9bd' : '#2f8f9c');
  }
  const mark = point(s),
    home = [params.track, b, 0],
    tip = q => home.map((v, i) => v + q * e[i] * params.A * k);
  segment(tip(-1), tip(1), '#c8543f', 2.4, true);
  sphere(mark, 0.15, kitPalette.red);
  label([params.track, b - 0.95, 0], '標記質點只在虛線上來回', '#a8432f', 11);
  if (params.mode) label([4.4, b + 0.85, 0], '全體同相：沒有波在前進', '#2f7f63', 12);
  else {
    const x = way * -5 + way * ((params.c * t) % 10);
    arrow([x - 0.5 * way, b + 0.85, 0], [x + 0.5 * way, b + 0.85, 0], '#2f7f63', '');
    label([x, b + 1.1, 0], '波形前進', '#2f7f63', 11);
  }
  const between = 90 - params.angle;
  kitBoard([-6.4, 3.7, -1.4], 4.4, 3.2, '兩個方向夾幾度？', at => {
    const c = at(way > 0 ? 0.35 : 0.65, 0.34),
      z = c[2],
      r = 1.3,
      ray = q => [c[0] + q * r * e[0] * way, c[1] + q * r * e[1], z];
    kitArc(
      c,
      0.6,
      way > 0 ? 0 : Math.PI,
      way > 0 ? (between * Math.PI) / 180 : Math.PI - (between * Math.PI) / 180,
      '#55676e',
      2
    );
    arrow(c, [c[0] + way * 1.9, c[1], z], '#2f7f63', '');
    arrow(c, ray(1), '#c8543f', '');
    arrow(c, ray(-0.55), '#c8543f', '');
    label([c[0] + way * 1.5, c[1] - 0.4, z], '波前進', '#2f7f63', 11);
    label([ray(1)[0] + way * 0.65, ray(1)[1] + 0.08, z], '振動', '#a8432f', 11);
    label(
      at(0.5, 0),
      '夾角 ' + between + '°：' + (between === 90 ? '橫波' : between === 0 ? '縱波' : '橫向與縱向都有'),
      '#24424d',
      12
    );
  });
  kitGraph([0.9, 3.7, -1.4], 5.5, 3.2, {
    title: '標記質點沿振動方向的位移',
    x: [0, sim.duration],
    y: [-1.25 * params.A, 1.25 * params.A],
    xLabel: 't (s)',
    yLabel: '位移 (m)',
    curves: [{ points: kitHistory('displacement'), color: '#c8543f' }],
    dots: [{ x: t, y: s.displacement }],
    caption: '換角度，這張圖完全不變'
  });
  if (params.showShm) {
    const c = [-0.55, 5.2, -1.2],
      A = 0.95,
      on = a => [c[0] + e[0] * A * Math.sin(a), c[1] + e[1] * A * Math.sin(a), c[2] + A * Math.cos(a)],
      q = on(s.phase),
      foot = [q[0], q[1], c[2]];
    kitCurve(on, 0, TAU, '#819a9a', 1.6, false, 64);
    segment(on(Math.PI / 2), on(-Math.PI / 2), '#c8543f', 1.6, true);
    segment(q, foot, '#7443ad', 1.4, true);
    sphere(q, 0.09, '#7443ad');
    sphere(foot, 0.11, kitPalette.red);
    label([c[0], 3.85, c[2]], '等速圓周的投影', '#7443ad', 11);
  }
}
