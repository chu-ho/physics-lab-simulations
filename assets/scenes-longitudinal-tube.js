'use strict';
// 管中的空氣：左右晃得最兇的地方，壓力幾乎不變；完全不晃的地方，壓力變化最大。
function drawLongitudinalTube(s) {
  const sim = simulation,
    L = params.L,
    u = L / 8,
    { tubeY: y, tubeR: r, boardY } = sim,
    mode = params.mode,
    show = q => sim.show(q, params),
    n = 24,
    lip = (x, i, q = r) => [x, y + q * Math.sin((i * TAU) / n), q * Math.cos((i * TAU) / n)],
    plate = (x, q, color, edge) =>
      polygon(
        Array.from({ length: n }, (_, i) => lip(x, i, q)),
        color,
        edge
      ),
    shell = front => {
      for (let i = 0; i < n; i++) {
        const a = ((i + 0.5) * TAU) / n,
          facing = Math.sin(a) * (eye[1] - y) + Math.cos(a) * eye[2] > r;
        if (facing !== front) continue;
        for (let j = 0; j < 8; j++) {
          const x = -L / 2 + (L * j) / 8;
          polygon([lip(x, i), lip(x + L / 8, i), lip(x + L / 8, i + 1), lip(x, i + 1)], '#8fb9c626');
        }
      }
    },
    slab = a => {
      const q = Math.max(-1, Math.min(1, a.pressure / sim.pressureScale)),
        f = Math.abs(q) ** 0.8,
        end = q >= 0 ? [200, 62, 44] : [44, 104, 178],
        rgb = [196, 214, 214].map((v, i) => Math.round(v + (end[i] - v) * f));
      return params.pressure ? 'rgba(' + rgb + ',.62)' : 'rgba(120,165,172,.45)';
    };
  // 空氣薄片由遠到近疊放
  const list = eye[0] > 0 ? s.sections : [...s.sections].reverse();
  kitGroup(
    [0, y, 0],
    () => {
      shell(false);
      for (const a of list) plate(a.X - L / 2 + show(a.u), 0.9 * r, slab(a));
      shell(true);
      for (const x of [-L / 2, L / 2])
        kitLine(
          Array.from({ length: n + 1 }, (_, i) => lip(x, i)),
          '#6d8c98',
          2.4
        );
    },
    true
  );
  for (const x of [-0.36 * L, 0.36 * L])
    kitBlock(kitFrame([x, 0, 0]), [-0.12 * u, 0.12 * u], [0, y - r], [-0.6 * u, 0.6 * u], kitPalette.wood);
  if (mode === 2 || mode === 4) {
    kitCylinder([L / 2, y, 0], [L / 2 + 0.18 * u, y, 0], 1.12 * r, kitPalette.dark, { sides: 26 });
    label([L / 2, y - 1.35 * r, 0], '閉口', '#46565e', 12);
  } else if (mode > 2) label([L / 2, y - 1.35 * r, 0], '開口', '#46565e', 12);
  if (mode >= 4) label([-L / 2, y - 1.35 * r, 0], '開口', '#46565e', 12);
  const mark = point(s);
  kitLine(
    Array.from({ length: n + 1 }, (_, i) => lip(mark[0], i, 0.93 * r)),
    '#c79a46',
    5
  );
  label([mark[0], y + 1.2 * r, 0], '標記薄片', '#8a6a35', 11, true);
  const base = L * params.track - L / 2,
    peak = Math.max(1e-12, ...s.sections.map(a => Math.abs(a.u)));
  // 曲線板與管子左右對齊
  kitBoard([-L / 2, boardY, 0], L, 2.7 * u, params.pressure ? '位移（金）與壓力變化（紅藍）' : '位移（金）', at => {
    const P = (X, v) => at(X / L, 0.54 + 0.32 * v),
      swing = params.A * (mode === 0 || mode >= 4 ? 1 : 2);
    if (params.pressure)
      s.sections.slice(1).forEach((a, i) => {
        const c = s.sections[i],
          v = a.pressure / sim.pressureScale,
          w = c.pressure / sim.pressureScale;
        polygon(
          [P(c.X, 0), P(a.X, 0), P(a.X, v), P(c.X, w)],
          v + w > 0 ? '#c8543f55' : '#3f7fb555',
          v + w > 0 ? '#c8543f55' : '#3f7fb555'
        );
      });
    kitLine([P(0, 0), P(L, 0)], '#33464f', 1.3);
    kitLine(
      s.sections.map(a => P(a.X, a.u / swing)),
      '#b3842f',
      3.4
    );
    kitDot(P(L * params.track, s.displacement / swing), 0.07 * u, '#c79a46', '#6b4f1c');
    label(
      at(0.5, 0.02),
      '標記處：位移 ' +
        (1000 * s.displacement).toFixed(1) +
        ' mm，壓力變化 ' +
        s.pressurePerturbation.toFixed(1) +
        ' Pa',
      '#24424d',
      11
    );
  });
  if (params.markers) {
    for (const X of sim.nodes) {
      segment([X - L / 2, y - r, 0], [X - L / 2, boardY + 2.5 * u, 0], '#2f7f63', 1.4, true);
      label([X - L / 2, 0.12 * u, 0.6 * u], '位移節', '#2f7f63', 11, true);
    }
    for (const X of sim.antinodes) label([X - L / 2, 0.12 * u, 0.6 * u], '位移腹', '#b06a2f', 11, true);
  }
  if (Math.abs(show(peak)) > 1e-9 && s.frequency)
    label([0, boardY + 3.2 * u, 0], '頻率 ' + s.frequency.toFixed(1) + ' Hz（慢動作）', '#34525d', 12);
  segment([base, y - 1.05 * r, 0], [mark[0], y - 1.05 * r, 0], '#c79a46', 4);
}
