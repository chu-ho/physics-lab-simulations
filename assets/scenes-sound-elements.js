'use strict';
// 音高看週期、音色看波形與頻譜、強弱看均方根振幅：三件事各看各的地方。
function drawSoundElements(s) {
  const sim = simulation,
    span = sim.window,
    noise = params.timbre === 3,
    now = sim.signal(t).u,
    name = ['純音', '鋸齒波（八次諧波）', '奇次諧波', '噪音', '自訂諧波'][params.timbre],
    tint = ['#ffce7a', '#7fd6cf', '#c9a9f0', '#9fdc9a'];
  // 喇叭：紙盆隨訊號前後動
  const at = kitFrame([-7, 0, 0]);
  kitBlock(at, [-1.3, 1.3], [0.4, 5.6], [-0.9, 0.7], '#6b5a48');
  for (const [y, r] of [
    [2.1, 1.05],
    [4.4, 0.6]
  ])
    kitGroup(
      [-7, y, 1.6],
      () => {
        kitCylinder([-7, y, 0.7], [-7, y, 0.78], r, '#2d373c', { sides: 28 });
        kitCylinder([-7, y, 0.78], [-7, y, 0.95 + 0.35 * now], 0.72 * r, '#7d8c92', { r2: 0.3 * r, sides: 24 });
      },
      true
    );
  label([-7, 5.85, 0.7], name, '#24424d', 12);
  const screen = (corner, w, h, title, draw) =>
    kitBoard(corner, w, h, title, q => {
      polygon([q(0.02, 0.17), q(0.98, 0.17), q(0.98, 0.95), q(0.02, 0.95)], '#1f3038', '#0f1b20');
      for (let i = 1; i < 8; i++) kitLine([q(0.02 + 0.12 * i, 0.17), q(0.02 + 0.12 * i, 0.95)], '#33505a', 1);
      draw(q);
    });
  screen([-5.1, 3.4, 0], 11.4, 4, '示波器：聲音的波形', q => {
    const P = (tau, u) => q(0.02 + (0.96 * tau) / span, 0.56 + 0.36 * u),
      n = noise ? 1100 : 640;
    kitLine([P(0, 0), P(span, 0)], '#6f8f98', 1.2);
    for (const k of [-1, 1]) kitLine([P(0, k * s.rms), P(span, k * s.rms)], '#e07a62', 1.4, true);
    if (params.components)
      sim.partials.slice(0, 3).forEach((a, i) =>
        kitLine(
          Array.from({ length: 401 }, (_, j) => {
            const tau = (span * j) / 400,
              w = TAU * a.frequency * (t + tau);
            return P(tau, (params.amplitude / 100) * (a.real * Math.cos(w) + a.imag * Math.sin(w)));
          }),
          tint[i + 1],
          1.5
        )
      );
    kitLine(
      Array.from({ length: n + 1 }, (_, i) => P((span * i) / n, sim.signal(t + (span * i) / n).u)),
      tint[0],
      2.4
    );
    if (!noise && params.amplitude) {
      const T = 1 / s.fundamental;
      kitLine([P(0, 1.02), P(T, 1.02)], '#f1f5f2', 2);
      for (const e of [0, T]) kitLine([P(e, 0.93), P(e, 1.09)], '#f1f5f2', 2);
    }
    label(
      q(0.5, 0.02),
      (noise ? '沒有固定週期' : '週期（白線）' + (1000 / s.fundamental).toFixed(2) + ' ms → ' + s.fundamental + ' Hz') +
        '；均方根（紅虛線）' +
        s.rms.toFixed(3),
      '#24424d',
      11
    );
  });
  if (!params.spectrum) return;
  const top = noise ? 6000 : params.frequency * 8.5,
    most = Math.max(1e-9, ...sim.partials.map(a => a.amplitude)) * 1.1;
  screen([-5.1, 0, 0], 11.4, 2.9, '頻譜：由哪些頻率組成', q => {
    for (const a of sim.partials) {
      const u = 0.02 + (0.96 * a.frequency) / top;
      if (params.amplitude) kitLine([q(u, 0.17), q(u, 0.17 + (0.7 * a.amplitude) / most)], tint[1], noise ? 2.4 : 7);
    }
    label(q(0.5, 0.0), '0 到 ' + top.toFixed(0) + ' Hz；共 ' + sim.partials.length + ' 個頻率', '#24424d', 11);
  });
}
