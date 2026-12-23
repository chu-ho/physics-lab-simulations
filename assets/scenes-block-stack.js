'use strict';
// 桌緣疊木塊：每個接觸面都檢查「上面那幾塊的合質心」有沒有落在支撐範圍內。
function drawBlockStack(s) {
  const { n, L, h } = simulation,
    at = kitFrame([0, 0, 0]),
    back = simulation.bounds.min[0] + 0.1,
    y = i => 1 + (n - i) * h;
  kitBlock(at, [back, 0], [0.72, 1], [-0.85, 0.85], kitPalette.wood);
  for (const x of [back + 0.2, -0.35])
    for (const z of [-0.65, 0.65])
      kitBlock(at, [x - 0.1, x + 0.1], [-0.9, 0.72], [z - 0.1, z + 0.1], kitPalette.darkWood);
  kitFlush();
  const reach = Math.max(s.maxOverhang, ...simulation.initial.map(v => v + L / 2 + Math.max(0, simulation.requested)));
  kitRuler([0, 0.35, 0.9], 'x', 0, reach, nice(reach / 5), { width: 0.4 });
  segment([0, 0.72, 0.87], [0, 1 + n * h + 0.3, 0.87], '#46616a', 1.4, true);
  label([-0.3, 0.42, 0.87], '桌緣', '#46616a', 11);
  kitFlush();
  for (let i = n - 1; i >= 0; i--) {
    const c = s.centers[i],
      x = [c - L / 2, c + L / 2],
      top = y(i),
      chosen = i === simulation.chosen,
      tone = chosen ? '#e59a4f' : i % 2 ? '#d9b67f' : '#c99e63';
    kitBlock(at, x, [top - h, top], [-0.5, 0.5], tone);
    for (const q of [0.3, 0.62])
      segment(
        [x[0] + 0.06 * L, top - q * h, 0.505],
        [x[1] - 0.06 * L, top - q * h, 0.505],
        chosen ? '#b56a24' : '#a77f4e',
        0.9
      );
    label([c, top - 0.72 * h, 0.52], String(i + 1), '#4d3512', 10, true);
    kitFlush();
  }
  for (const q of s.interfaces) {
    const low = 1 + (n - q.layer) * h,
      weak = q.layer === s.criticalLayer,
      color = weak ? '#c0273b' : '#267b69';
    segment([q.left, low, 0.56], [q.right, low, 0.56], color, weak ? 5 : 2.4);
    if (weak || s.atCritical === 0) {
      kitDot([q.com, low + 0.02, 0.58], weak ? 0.085 : 0.05, color, '#ffffff');
      if (weak) segment([q.com, low - 0.35 * h, 0.58], [q.com, low + 1.1 * h, 0.58], color, 2);
    }
    if (weak)
      label(
        [q.right + 0.25 * L, low - 0.1, 0.6],
        '上面 ' + q.layer + ' 塊的質心' + (q.margin < 0 ? '在支撐外' : '離支撐邊緣 ' + q.margin.toFixed(2) + ' m'),
        color,
        11
      );
  }
  if (s.overhang > 0.01)
    kitDimension(
      [0, 1 + n * h + 0.22, 0.87],
      [s.overhang, 1 + n * h + 0.22, 0.87],
      [0, 0.1, 0],
      '懸伸 ' + s.overhang.toFixed(2) + ' m',
      '#7443ad'
    );
  const most = k => (L / 2) * Array.from({ length: k }, (_, i) => 1 / (i + 1)).reduce((a, b) => a + b, 0),
    [bx, by, bw, bh] = simulation.board;
  kitGraph([bx, by, -0.6], bw, bh, {
    title: '最大懸伸—層數圖',
    x: [1, 10],
    y: [0, most(10) * 1.12],
    xLabel: '層數',
    yLabel: '懸伸 (m)',
    curves: [
      { points: Array.from({ length: 10 }, (_, i) => [i + 1, most(i + 1)]), color: '#9fb0b5', width: 1.6, dashed: true }
    ],
    dots: [
      ...Array.from({ length: 10 }, (_, i) => ({
        x: i + 1,
        y: most(i + 1),
        color: i + 1 === n ? '#7443ad' : '#b9a3d6',
        r: 0.02
      })),
      { x: n, y: s.overhang, color: '#e59a4f' }
    ],
    marks: [{ y: L, color: '#267b69', text: '一整塊木塊長', at: 0.7 }],
    caption: s.invalid
      ? '一開始就有質心在支撐外：站不住'
      : s.atCritical
        ? '第 ' + simulation.criticalLayer + ' 塊下方先到臨界，再推就倒'
        : (s.overhang > 0 ? '現在 ' + s.overhang.toFixed(2) + ' m（橘），' : '還沒伸出桌緣；') +
          n +
          ' 層最多 ' +
          s.maxOverhang.toFixed(2) +
          ' m'
  });
}
