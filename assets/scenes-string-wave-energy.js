'use strict';
// 行波：動能與彈性位能同時大、同時小，整包能量跟著波走。駐波：兩者輪流。
function drawStringWaveEnergy(s) {
  const sim = simulation,
    L = params.lambda,
    u = L / 4,
    b = 1.35 * u,
    twice = params.mode === 2 ? 2 : 1,
    k = sim.stretch,
    top = sim.energyScale,
    n = 128,
    list = Array.from({ length: n + 1 }, (_, i) => {
      const x = -L + (2 * L * i) / n;
      return { x, q: sim.field(x, t) };
    }),
    up = a => [a.x, b + k * a.q.u, 0];
  kitSlab([-L - 0.3 * u, L + 0.3 * u], [-0.6 * u, 0.6 * u], 0, '#dfe6e3', '#9aa9ad');
  for (const x of [-L - 0.05 * u, L + 0.05 * u])
    kitCylinder([x, 0, 0], [x, b + 0.8 * u, 0], 0.04 * u, kitPalette.steel, { sides: 10 });
  kitGroup(
    [0, b, 0],
    () => {
      kitLine(list.map(up), '#3d4f57', 9);
      for (let i = 1; i <= n; i++) segment(up(list[i - 1]), up(list[i]), kitHeat(list[i].q.E / top), 6.5);
    },
    true
  );
  label([-0.72 * L, 0.28 * u, 0.6 * u], '繩子顏色：能量密度（藍少、紅多）', '#5f6f75', 11);
  if (params.showV)
    for (let i = 0; i <= n; i += 6) {
      const a = up(list[i]);
      arrow(
        a,
        [a[0], a[1] + (0.45 * u * list[i].q.ut) / (params.A * sim.omega * twice), 0],
        quantityColors.velocity || '#4b88b4',
        ''
      );
    }
  const ends = [-1, 1].map(q => {
    const x = sim.probeX + (q * sim.probeLength) / 2;
    return { x, q: sim.field(x, t) };
  });
  segment(up(ends[0]), up(ends[1]), '#7443ad', 9);
  if (params.showTension)
    ends.forEach((a, i) => {
      const q = i ? 1 : -1,
        w = 0.7 * u;
      arrow(up(a), [a.x + q * w, up(a)[1] + q * w * k * a.q.ux, 0], '#7443ad', i ? 'T右' : 'T左');
    });
  const flow = s.flux / (sim.energyScale * params.c),
    px = sim.probeX;
  segment([px, b + 0.75 * u, 0], [px, 2.35 * u, 0], '#7443ad', 1.4, true);
  if (Math.abs(flow) > 0.02) arrow([px, 0.6 * u, 0], [px + 1.1 * u * flow, 0.6 * u, 0], '#2f7f63', '能流');
  else label([px, 0.6 * u, 0], '此刻能流 0', '#2f7f63', 11);
  // 板子與繩子左右對齊，曲線下方就是那一段繩子。
  kitBoard([-L, 2.35 * u, 0], 2 * L, 2 * u, '每公尺繩子的能量（和下面的繩子左右對齊）', at => {
    const P = (x, v) => at((x + L) / (2 * L), 0.16 + (0.7 * v) / top);
    if (params.showE)
      for (let i = 1; i <= n; i++)
        polygon(
          [P(list[i - 1].x, 0), P(list[i].x, 0), P(list[i].x, list[i].q.E), P(list[i - 1].x, list[i - 1].q.E)],
          '#d9b0a43c'
        );
    kitLine([P(-L, 0), P(L, 0)], '#33464f', 1.4);
    if (params.showE)
      kitLine(
        list.map(a => P(a.x, a.q.E)),
        '#c8543f',
        2
      );
    if (params.showU)
      kitLine(
        list.map(a => P(a.x, a.q.U)),
        '#c79a46',
        5
      );
    if (params.showK)
      kitLine(
        list.map(a => P(a.x, a.q.K)),
        '#3f7fb5',
        2.2
      );
    kitLine([P(px, 0), P(px, 0.95 * top)], '#7443ad', 1.4, true);
    kitDot(P(px, s.totalDensity), 0.035 * u, '#7443ad');
    label(
      at(0.5, 0.02),
      '紫線處：動能 ' +
        format(s.kineticDensity) +
        '（藍）＋位能 ' +
        format(s.elasticDensity) +
        '（金）＝ ' +
        format(s.totalDensity) +
        ' J/m',
      '#24424d',
      11
    );
  });
}
