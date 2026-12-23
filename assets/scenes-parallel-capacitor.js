'use strict';
// 平行板電容：極板裝在絕緣支架上，下方是電池與開關。接線閉合時電壓不變，斷開時電量不變。
function drawParallelCapacitor(s) {
  const gap = 0.45 + s.distance * 160,
    side = 3 * Math.sqrt(params.area / 160),
    mid = 2.75,
    first = plotState(0),
    at = kitFrame([0, 0, 0]),
    open = params.isolated > 0;
  kitBlock(at, [-3.2, 3.2], [-0.2, 0], [-1.7, 2.3], kitPalette.wood);
  kitFlush();
  for (const sgn of [-1, 1]) {
    const x = (sgn * gap) / 2,
      tone = sgn < 0 ? '#d98c6c' : '#7ba6cc';
    kitGroup([x + sgn * 0.5, 0.6, 0], () => {
      kitCylinder([x + sgn * 0.3, 0, 0], [x + sgn * 0.3, mid, 0], 0.07, '#8a6a4c', { sides: 10 });
      kitCylinder([x + sgn * 0.3, mid, 0], [x + sgn * 0.05, mid, 0], 0.07, '#8a6a4c', { sides: 10 });
    });
    kitGroup([x + sgn * 0.06, mid, 0], () =>
      kitBlock(
        at,
        sgn < 0 ? [x - 0.12, x] : [x, x + 0.12],
        [mid - side / 2, mid + side / 2],
        [-side / 2, side / 2],
        tone
      )
    );
    // 電量越多，板上的符號越多；兩板數目相等。
    const top = Math.max(...plotSamples.map(q => q.charge)),
      n = Math.max(1, Math.round((20 * s.charge) / top)),
      cols = Math.ceil(Math.sqrt(n));
    for (let i = 0; i < n; i++)
      kitCharge(
        [
          x - sgn * 0.02,
          mid + side * 0.84 * ((Math.floor(i / cols) + 0.5) / Math.ceil(n / cols) - 0.5),
          side * 0.84 * (((i % cols) + 0.5) / cols - 0.5)
        ],
        -sgn,
        0.085
      );
  }
  // 介電質：εr > 1 時在兩板間畫半透明板，越不透明代表 εr 越大。
  if (s.dielectric > 1.001) {
    const alpha = Math.round(40 + 130 * Math.min(1, (s.dielectric - 1) / 7))
        .toString(16)
        .padStart(2, '0'),
      hx = Math.max(0.025, gap / 2 - 0.1),
      h = side * 0.46,
      V = (i, j, k) => [i * hx, mid + j * h, k * h];
    for (const q of [
      [V(-1, -1, 1), V(1, -1, 1), V(1, 1, 1), V(-1, 1, 1)],
      [V(-1, -1, -1), V(1, -1, -1), V(1, 1, -1), V(-1, 1, -1)],
      [V(-1, 1, -1), V(1, 1, -1), V(1, 1, 1), V(-1, 1, 1)],
      [V(-1, -1, -1), V(1, -1, -1), V(1, -1, 1), V(-1, -1, 1)]
    ])
      polygon(q, '#c9b27a' + alpha, '#a8935f90');
    label([0, mid + side / 2 + 0.55, 0], '介電質 εr = ' + s.dielectric.toFixed(1), '#7d6420', 11);
  }
  // 電場線密度與 E 成正比：以本次觀察中最大電場為 7 條，至少 1 條。
  const most = Math.max(1e-12, ...plotSamples.map(q => Math.abs(q.field))),
    n = Math.max(1, Math.round((7 * Math.abs(s.field)) / most));
  for (let i = 0; i < n; i++) {
    const y = mid + (n === 1 ? 0 : side * 0.7 * (i / (n - 1) - 0.5));
    arrow([-gap / 2 + 0.08, y, side * 0.3], [gap / 2 - 0.08, y, side * 0.3], '#2f7a5c', '');
  }
  const low = mid - side / 2 - 0.12;
  kitDimension(
    [-gap / 2, low, side / 2],
    [gap / 2, low, side / 2],
    [0, 0.12, 0],
    'd = ' + (s.distance * 1000).toFixed(1) + ' mm'
  );
  // 電源回路：斷開時開關抬起。
  const z = 1.7,
    y = 0.35,
    wire = (pts, c = '#8a4638') => kitRope(pts, c, 2.6);
  wire([
    [-0.6, y, z],
    [-2.8, y, z],
    [-2.8, mid, 0],
    [-gap / 2 - 0.3, mid, 0]
  ]);
  wire(
    [
      [2.15, y, z],
      [2.8, y, z],
      [2.8, mid, 0],
      [gap / 2 + 0.3, mid, 0]
    ],
    '#34577d'
  );
  wire(
    [
      [0.6, y, z],
      [1.2, y, z]
    ],
    '#34577d'
  );
  wire([[1.2, y, z], open ? [2, y + 0.55, z] : [2.15, y, z]], '#46565e');
  for (const x of [1.2, 2.15]) sphere([x, y, z], 0.075, kitPalette.brass);
  kitBattery([0, y, z], 0.6, 0.26, -1);
  label([1.7, y - 0.55, z], open ? '開關斷開：電量不變' : '開關接通：電壓不變', '#24424d', 12);
  const row = (name, key, unit, color, digits = 1) => ({
      name,
      value: s[key] / first[key],
      color,
      text: s[key].toFixed(digits) + ' ' + unit
    }),
    rows = [
      row('電壓 V', 'voltage', 'V', '#b8493a', 2),
      row('電量 Q', 'charge', 'pC', '#2f629a'),
      { ...row('電場 E', 'field', 'V/m', '#2f7a5c', 0), text: (s.field / 1000).toFixed(2) + ' kV/m' },
      row('電能 U', 'energy', 'pJ', '#8a6420')
    ],
    span = Math.max(
      1.2,
      ...['voltage', 'charge', 'field', 'energy'].map(k => Math.max(...plotSamples.map(q => q[k])) / first[k])
    );
  kitBars([3.6, 0.8, -0.8], 4.6, 3.8, {
    title: '和一開始相比',
    max: span,
    rows,
    marks: [{ value: 1, color: '#6d7f86' }],
    caption: '虛線＝開始時的大小'
  });
}
