'use strict';
// 同一塊搖板上的十個振子；後方長條記錄各自到目前為止的最大擺幅，只有自然頻率接近驅動的那幾根特別高。
function drawResonanceBank(s) {
  const p = params,
    at = kitFrame([0, 0, 0]),
    freq = simulation.frequencies,
    base = s.baseY,
    tone = i =>
      ['#3f7fb5', '#3a8ba8', '#3a9a94', '#4a9a70', '#7c9a45', '#b5932f', '#cf8030', '#cf6a3a', '#c8543f', '#a8455a'][i];
  for (const x of [-8, 8]) kitBlock(at, [x - 0.3, x + 0.3], [-0.75, base - 0.12], [-0.4, 0.4], kitPalette.dark);
  kitFlush();
  kitBlock(at, [-10.2, 10.2], [base - 0.12, base + 0.12], [-0.7, 0.7], kitPalette.wood);
  kitFlush();
  const seen = plotSamples.filter(q => q.time < t).concat(s),
    peak = freq.map((_, i) => Math.max(...seen.map(q => Math.abs(q['q' + i])))),
    most = Math.max(...freq.map((_, i) => Math.max(...plotSamples.map(q => Math.abs(q['q' + i])))), 1e-6),
    y0 = simulation.bounds.max[1] - 5 + 0.1;
  freq.forEach((w, i) => {
    const x = -9 + 2 * i,
      y = s['y' + i];
    kitSpring([x, base + 0.12, 0], [x, y - 0.24, 0], { r: 0.2, turns: 8 });
    sphere([x, y, 0], 0.32, tone(i));
    if (params.showLabels) label([x, base - 0.75, 0.7], w.toFixed(1), tone(i), 12);
    if ($('vectors').checked && i > 0)
      arrow([x, y, 0.4], [x, y + s['vy' + i] * velocityScale, 0.4], quantityColors.velocity, '');
  });
  if (params.showLabels) label([-10.6, base - 0.75, 0.7], 'ω₀', '#24424d', 12);
  kitBoard([-10.2, y0, -0.6], 20.4, 4.4, '到目前為止的最大擺幅（和下方振子對齊）', b => {
    freq.forEach((w, i) => {
      const u = (1.2 + 2 * i) / 20.4,
        v = 0.12 + (0.66 * peak[i]) / most;
      polygon([b(u - 0.03, 0.12), b(u + 0.03, 0.12), b(u + 0.03, v), b(u - 0.03, v)], tone(i), '#5b6a71');
      label(b(u, v), peak[i].toFixed(2) + (i ? '' : ' m'), tone(i), 10, true);
    });
    const u = (1.2 + (2 * (p.w - 0.8)) / 0.3) / 20.4;
    if (u > 0.005 && u < 0.995) {
      kitLine([b(u, 0.06), b(u, 0.95)], '#7443ad', 2.4, true);
      label(b(u, 0.86), '驅動 Ω = ' + p.w.toFixed(1), '#7443ad', 12);
    } else label(b(u < 0.5 ? 0.1 : 0.9, 0.86), '驅動 Ω = ' + p.w.toFixed(1) + '（在圖外）', '#7443ad', 12);
    kitLine([b(0.01, 0.12), b(0.99, 0.12)], '#33464f', 1.4);
  });
}
