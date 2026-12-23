'use strict';
// 牛頓大砲：水平初速由圓軌道速率加到逃逸速率，軌道由圓、橢圓變成拋物線；切換後可看圓錐截面。
function drawProjectileCone(s) {
  const sim = simulation,
    p = params,
    u = sim.u,
    A = [0, sim.apexY, 0],
    Q = sim.coneRadius;
  if (p.view) {
    const rim = a => [Q * Math.cos(a), 0, Q * Math.sin(a)];
    for (let j = 0; j < 36; j++) {
      const a = (j * TAU) / 36;
      polygon([A, rim(a), rim(a + TAU / 36)], j % 2 ? '#7fc4c21c' : '#4c9fa026', '#6badaf30');
    }
    ring([0, 0, 0], Q, 'xz', '#559a9b', 1.4);
    kitFlush();
    if (p.showPlane) {
      const L = sim.planeExtent;
      polygon([sim.embed(-L, -L), sim.embed(L, -L), sim.embed(L, L), sim.embed(-L, L)], '#e9d27a55', '#a8903f');
      kitFlush();
    }
  } else {
    sphere(sim.focus, p.R * 0.985, '#4f86a3');
    kitFlush();
  }
  let run = [];
  for (const q of [...sim.outline, null])
    if (q) run.push(q);
    else {
      if (run.length > 1) kitLine(run, '#c08c22', 2.6);
      run = [];
    }
  if (p.view) {
    sphere(sim.focus, 0.1 * u, '#7443ad');
    label(sim.focus, '引力中心', '#7443ad', 11);
  }
  const start = sim.sample(0);
  sphere([start.x, start.y, start.z], 0.12 * u, '#46565e');
  label([start.x, start.y + 0.25 * u, start.z], '發射點', '#33464f', 10, true);
  sphere(point(s), 0.2 * u, '#e8703a');
  const names = p.q >= 2 - 1e-9 ? '拋物線' : p.q <= 1 + 1e-9 ? '圓' : '橢圓',
    far = q => q / (2 - q);
  kitGraph([sim.boardX, 0.5 * u, 0], 9.4 * u, 6.4 * u, {
    title: '最遠能到幾倍起始距離？（橫軸 v²／v圓²）',
    x: [1, 2],
    y: [0, 12],
    xLabel: '',
    yLabel: '最遠／最近',
    curves: [{ f: far, to: 1.847, color: '#c08c22', width: 3 }],
    marks: [
      { x: 1, color: '#267b69', text: '圓' },
      { x: 2, color: '#a8291f', text: '逃逸' }
    ],
    dots: p.q < 1.85 ? [{ x: p.q, y: far(p.q), color: '#e8703a' }] : [{ x: p.q, y: 12, color: '#e8703a' }],
    caption:
      names +
      '：偏心率 ' +
      s.eccentricity.toFixed(2) +
      (p.q >= 2 - 1e-9 ? '，不再回來' : '，最遠 ' + (far(p.q) * p.R).toFixed(1) + ' m')
  });
}
