'use strict';
// 兩滑車三彈簧：左圖看兩側能量互換，右圖把同一運動拆成兩個各自固定擺幅的模式。
function drawCoupledOscillators(s) {
  const p = params,
    A = simulation.anchor,
    C = simulation.center,
    u = s.unit,
    size = Math.min(0.5 * u, 0.42),
    y = 0.15 * u;
  kitAirTrack([-A - 0.3 * u, A + 0.3 * u], 0, u);
  kitFlush();
  kitWall(-A, [-0.5 * u, 1.3 * u], -1, u);
  kitWall(A, [-0.5 * u, 1.3 * u], 1, u);
  kitSpring([-A, y, 0], [s.x - size, y, 0], { r: 0.17 * u });
  kitSpring([s.x + size, y, 0], [s.x2 - size, y, 0], { r: 0.17 * u, color: '#e0a43a', width: 1.2 + 0.22 * p.kc });
  kitSpring([s.x2 + size, y, 0], [A, y, 0], { r: 0.17 * u });
  kitGlider([s.x, 0, 0], { size, load: Math.ceil(p.m1 / 1.25) });
  kitGlider([s.x2, 0, 0], { size, color: kitPalette.red, load: Math.ceil(p.m2 / 1.25) });
  for (const [x, text, color] of [
    [-C, '左平衡', '#3f7fb5'],
    [C, '右平衡', '#c8543f']
  ]) {
    segment([x, -0.5 * u, 0.45 * u], [x, 0.9 * u, 0.45 * u], color, 1.4, true);
    label([x, -1.05 * u, 0.6 * u], text, color, 11);
  }
  label([0, 0.55 * u, 0], '耦合彈簧 ' + p.kc + ' N/m', '#8a6a1a', 11);
  if ($('vectors').checked)
    arrow([s.x2, y, 0.6 * u], [s.x2 + s.v2 * velocityScale, y, 0.6 * u], quantityColors.velocity, 'v₂');
  if ($('forces').checked)
    arrow([s.x2, y, 0.6 * u], [s.x2 + s.fx2 * forceScale, y, 0.6 * u], quantityColors.force, 'F₂');
  const w = 6.1 * u,
    y0 = 1.9 * u,
    span = simulation.duration,
    peak = q => Math.max(1e-6, ...plotSamples.flatMap(k => q.map(n => Math.abs(k[n]))));
  kitGraph([-w - 0.2 * u, y0, -0.5 * u], w, 4.3 * u, {
    title: '兩側的能量：你多我少',
    x: [0, span],
    y: [0, peak(['energy1', 'energy2']) * 1.12],
    xLabel: 't (s)',
    yLabel: 'E (J)',
    curves: [
      { points: kitHistory('energy1'), color: '#3f7fb5', width: 2.4 },
      { points: kitHistory('energy2'), color: '#c8543f', width: 2.4 }
    ],
    dots: [
      { x: t, y: s.energy1, color: '#3f7fb5' },
      { x: t, y: s.energy2, color: '#c8543f' }
    ],
    caption: '藍 ' + s.energy1.toFixed(2) + ' ＋ 紅 ' + s.energy2.toFixed(2) + ' ＝ ' + s.E.toFixed(2) + ' J（不變）'
  });
  const z = peak(['lowCoordinate', 'highCoordinate']) * 1.12,
    wave = kitHistory(q => q),
    part = Math.max(span * 0.35, 8),
    page = Math.floor(t / part) * part,
    recent = wave.filter(q => q[0] >= page);
  kitGraph([0.2 * u, y0, -0.5 * u], w, 4.3 * u, {
    title: '拆成兩個模式：擺幅各自固定',
    x: [page, page + part],
    y: [-z, z],
    xLabel: 't (s)',
    yLabel: '模式座標',
    curves: [
      { points: recent.map(q => [q[0], q[1].lowCoordinate]), color: '#267b69', width: 2.4 },
      { points: recent.map(q => [q[0], q[1].highCoordinate]), color: '#7443ad', width: 2.4 }
    ],
    dots: [
      { x: t, y: s.lowCoordinate, color: '#267b69' },
      { x: t, y: s.highCoordinate, color: '#7443ad' }
    ],
    caption: params.kc
      ? '綠：兩車同向 ω = ' + s.omegaLow.toFixed(2) + '；紫：反向 ω = ' + s.omegaHigh.toFixed(2)
      : '中央彈簧為 0：兩車各振各的，能量不交換'
  });
}
