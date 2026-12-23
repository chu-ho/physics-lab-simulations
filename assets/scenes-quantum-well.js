'use strict';
// 左：井中只容得下整數個半波，能量因此只有幾個值。右：目前疊加態的機率密度與實、虛部。
function drawQuantumWell(s) {
  const p = params,
    wide = 1.2 + p.width,
    mid = -2.9,
    base = 0.6,
    tall = 4,
    unit = s.lowerEnergy / p.level ** 2,
    at = kitFrame([0, 0, 0]),
    tones = { [p.level]: '#3b6fa8', [p.level + 1]: '#d0762f' },
    wall = (x0, x1, y0, y1) =>
      kitGroup([(x0 + x1) / 2, (y0 + y1) / 2, 0], () => kitBlock(at, [x0, x1], [y0, y1], [-0.45, 0.45], '#8b979c'));
  wall(mid - wide / 2 - 0.3, mid - wide / 2, base - 0.3, base + tall + 0.8);
  wall(mid + wide / 2, mid + wide / 2 + 0.3, base - 0.3, base + tall + 0.8);
  wall(mid - wide / 2 - 0.3, mid + wide / 2 + 0.3, base - 0.5, base - 0.3);
  for (let n = 1; n <= 5; n++) {
    const y = base + (tall * n * n) / 25,
      live = tones[n],
      weight = n === p.level ? 1 - p.mix : n === p.level + 1 ? p.mix : 0,
      left = mid - wide / 2;
    segment([left, y, 0], [left + wide, y, 0], live || '#aab8bb', live ? 1.8 : 1.1);
    if (live)
      kitLine(
        Array.from({ length: 61 }, (_, i) => [
          left + (wide * i) / 60,
          y + 0.3 * Math.sin((n * Math.PI * i) / 60),
          0.02
        ]),
        live,
        1.4 + 2 * weight
      );
    label(
      [mid + wide / 2 + 1.05, y - 0.05, 0],
      'n=' + n + '　' + (unit * n * n).toPrecision(3) + ' eV',
      live || '#75868c',
      11,
      live ? false : 'fixed'
    );
    if (live) label([left - 0.85, y - 0.05, 0], '占 ' + Math.round(weight * 100) + '%', live, 11);
  }
  kitDimension(
    [mid - wide / 2, -0.25, 0.45],
    [mid + wide / 2, -0.25, 0.45],
    [0, 0.1, 0],
    'L = ' + p.width.toFixed(1) + ' nm'
  );
  // 右側：機率密度（填色）
  const x0 = 1.5,
    span = 5,
    N = 90,
    wave = Array.from({ length: N + 1 }, (_, i) => simulation.waveAt((p.width * i) / N, t)),
    X = i => x0 + (span * i) / N,
    lane = (y, h, title, draw) => {
      wall(x0 - 0.18, x0, y, y + h);
      wall(x0 + span, x0 + span + 0.18, y, y + h);
      segment([x0, y, 0], [x0 + span, y, 0], '#33464f', 1.4);
      label([x0 + span / 2, y + h + 0.12, 0], title, '#24424d', 12);
      draw();
    };
  lane(2.75, 2.35, '在各處找到粒子的機率 |ψ|²', () => {
    const pts = wave.map((q, i) => [X(i), 2.75 + 0.55 * q.density * p.width, 0]);
    for (let i = 1; i <= N; i++)
      polygon([[X(i - 1), 2.75, 0], [X(i), 2.75, 0], pts[i], pts[i - 1]], '#3f927088', '#3f927088');
    kitLine(pts, '#1f7a5c', 2.8);
  });
  lane(-0.3, 2.3, 'ψ 的實部（藍）與虛部（紫）', () => {
    const k = 0.5 * Math.sqrt(p.width),
      y = 0.85;
    segment([x0, y, 0], [x0 + span, y, 0], '#9aa8ab', 1, true);
    kitLine(
      wave.map((q, i) => [X(i), y + k * q.real, 0]),
      '#3b6fa8',
      2.4
    );
    kitLine(
      wave.map((q, i) => [X(i), y + k * q.imaginary, 0]),
      '#8a4fa0',
      2.4
    );
  });
  label(
    [x0 + span / 2, 5.75, 0],
    p.mix > 0.001 && p.mix < 0.999
      ? '疊加態：機率左右擺動，週期 ' + s.period.toFixed(2) + ' fs'
      : '定態：機率分布不隨時間改變',
    '#24424d',
    13
  );
  label([mid, 5.75, 0], '允許的能階', '#24424d', 13);
}
