'use strict';
// 電子槍 → 雙縫 → 螢光屏。電子一顆一顆到達，落點隨機；累積多了才看出條紋。雙縫幾何是示意放大。
function drawMatterWave(s) {
  const p = params,
    slitZ = 2,
    gunZ = 4,
    y = 1.8,
    half = 0.2 + (0.1 * (p.spacing - 0.5)) / 2.5,
    at = kitFrame([0, 0, 0]);
  kitBlock(at, [-3.1, 3.1], [-0.15, 0], [-0.5, 5], '#7f9097');
  kitFlush();
  // 螢光屏與落點
  kitGroup([0, y, 0], () => {
    kitBlock(at, [-2.95, 2.95], [0.55, 3.05], [-0.2, -0.02], '#26343a');
    for (const x of [-2.6, 2.6]) kitBlock(at, [x - 0.12, x + 0.12], [0, 0.55], [-0.2, 0], kitPalette.dark);
  });
  kitFlush();
  const r = 0.03;
  for (let i = 0; i < s.count; i++) {
    const X = simulation.hits[i][0] / 45,
      Y = y + simulation.hits[i][1] * 2.2;
    polygon(
      [
        [X - r, Y - r, 0],
        [X + r, Y - r, 0],
        [X + r, Y + r, 0],
        [X - r, Y + r, 0]
      ],
      i > s.count - 6 ? '#ffffff' : '#8ff0b4'
    );
  }
  kitFlush();
  // 落點統計：長條為實際，曲線為機率分布的期望值。
  const bins = 48,
    counts = new Array(bins).fill(0),
    dens = counts.map((_, k) => simulation.density(-120 + (k + 0.5) * (240 / bins))),
    sum = dens.reduce((a, b) => a + b, 0);
  for (let i = 0; i < s.count; i++)
    counts[Math.max(0, Math.min(bins - 1, Math.floor(((simulation.hits[i][0] + 120) / 240) * bins)))]++;
  const most = Math.max(4, ...counts, (s.count * Math.max(...dens)) / sum);
  kitBoard([-2.95, 3.2, -0.15], 5.9, 1.9, '各位置的電子數', q => {
    const U = k => (k * (240 / 45 / bins) - 120 / 45 + 2.95) / 5.9;
    counts.forEach((c, k) => {
      if (c)
        polygon(
          [
            q(U(k), 0.06),
            q(U(k + 0.88), 0.06),
            q(U(k + 0.88), 0.06 + (0.8 * c) / most),
            q(U(k), 0.06 + (0.8 * c) / most)
          ],
          '#3f9270'
        );
    });
    kitLine(
      dens.map((d, k) => q(U(k + 0.44), 0.06 + (0.8 * s.count * d) / sum / most)),
      '#d0762f',
      2
    );
  });
  // 雙縫板
  const edges = [
    [-1.2, -half - 0.04],
    [-half + 0.04, half - 0.04],
    [half + 0.04, 1.2]
  ];
  for (const [a, b] of edges)
    kitGroup([(a + b) / 2, y, slitZ], () => kitBlock(at, [a, b], [0.6, 3], [slitZ - 0.05, slitZ + 0.05], '#a7b4b9'));
  for (const x of [-1.05, 1.05])
    kitBlock(at, [x - 0.08, x + 0.08], [0, 0.6], [slitZ - 0.08, slitZ + 0.08], kitPalette.dark);
  // 電子槍
  kitGroup([0, y, gunZ + 0.3], () => {
    kitCylinder([0, y, gunZ + 0.9], [0, y, gunZ], 0.32, '#5b6f78', { sides: 18 });
    kitCylinder([0, y, gunZ], [0, y, gunZ - 0.25], 0.32, kitPalette.brass, { r2: 0.12, sides: 18 });
    kitBlock(at, [-0.12, 0.12], [0, y - 0.3], [gunZ + 0.35, gunZ + 0.6], kitPalette.dark);
  });
  // 電子抵達雙縫前是一團波，通過後由縫擴散。
  const f = (t * 0.8) % 1,
    wave = (x, R, alpha) =>
      kitLine(
        Array.from({ length: 19 }, (_, i) => {
          const a = -1.25 + (2.5 * i) / 18;
          return [x + R * Math.sin(a), y, slitZ - R * Math.cos(a)];
        }),
        'rgba(63,116,173,' + alpha + ')',
        2
      );
  if (f < 0.4) {
    const z = gunZ - 0.3 - (gunZ - slitZ - 0.35) * (f / 0.4);
    for (let i = 0; i < 4; i++) segment([-0.32, y, z + 0.13 * i], [0.32, y, z + 0.13 * i], '#3f74ad', 2.2);
  } else {
    const lead = ((f - 0.4) / 0.6) * 1.95;
    [-half, half].forEach((x, side) => {
      if (p.whichPath && side !== Math.floor(t * 0.8) % 2) return;
      for (let i = 0; i < 5; i++) if (lead - 0.18 * i > 0.05) wave(x, lead - 0.18 * i, 0.75 - 0.13 * i);
    });
  }
  if (p.whichPath)
    for (const x of [-half, half])
      kitGroup([x, 3.2, slitZ + 0.1], () => {
        kitCylinder([x, 3.0, slitZ + 0.12], [x, 3.3, slitZ + 0.12], 0.1, '#c8543f', { sides: 10 });
      });
  label([0, y + 0.65, gunZ + 0.4], '電子槍 ' + p.voltage + ' V', '#24424d', 12);
  label(
    [1.6, 0.35, slitZ],
    p.whichPath ? '縫旁裝偵測器' : '雙縫 d = ' + p.spacing + ' nm',
    p.whichPath ? '#a8432f' : '#24424d',
    12
  );
  label(
    [0, 5.55, 0],
    s.count + ' 顆電子　' + (p.whichPath ? '知道走哪一縫：沒有條紋' : '條紋間距約 ' + s.fringe.toFixed(0) + ' mm'),
    '#24424d',
    13
  );
}
