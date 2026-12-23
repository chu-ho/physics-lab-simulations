'use strict';
// 鉛直彈簧與油筒阻尼器並聯；圖上並排目前阻尼與臨界阻尼，回答「哪個最快停住」。
function dampedSpringMotion(m, k, c, A, time) {
  const g = c / (2 * m),
    d = k / m - g * g;
  if (d > 1e-9) {
    const w = Math.sqrt(d);
    return A * Math.exp(-g * time) * (Math.cos(w * time) + (g / w) * Math.sin(w * time));
  }
  if (d > -1e-9) return A * Math.exp(-g * time) * (1 + g * time);
  const w = Math.sqrt(-d);
  return (A / 2) * ((1 + g / w) * Math.exp((w - g) * time) + (1 - g / w) * Math.exp((-w - g) * time));
}
function drawDampedVertical(s) {
  const p = params,
    u = s.unit,
    H = simulation.pivotY,
    y = s.y,
    eq = simulation.equilibriumY,
    at = kitFrame([0, 0, 0]),
    ox = -0.75 * u,
    floor = Math.min(-0.3 * u, eq - p.A - 0.9 * u);
  kitStand(-3.1 * u, 0, floor, H, -1.6 * u, 1.2 * u);
  kitGroup([0, H, 0], () =>
    kitBlock(at, [-1.7 * u, 1.5 * u], [H - 0.12 * u, H + 0.14 * u], [-0.4 * u, 0.4 * u], kitPalette.steel)
  );
  kitSpring([0.7 * u, H - 0.12 * u, 0], [0.7 * u, y + 0.45 * u, 0], { r: 0.26 * u, turns: 13 });
  // 阻尼器：油筒固定在砝碼上，活塞桿掛在橫樑
  const c0 = y + 0.45 * u,
    room = H - 0.12 * u - c0,
    tall = Math.min(0.55 * (H - eq - p.A), 2.4 * u),
    piston = Math.max(c0 + 0.12 * tall, Math.min(c0 + 0.92 * tall, c0 + tall * 0.5 - (s.q / p.A) * tall * 0.38));
  segment([ox, H - 0.12 * u, 0], [ox, piston, 0], '#59666c', 4);
  if (room > 0) {
    kitCylinder([ox, piston - 0.05 * u, 0], [ox, piston + 0.05 * u, 0], 0.27 * u, kitPalette.dark, { sides: 16 });
    kitFlush();
    kitCylinder([ox, c0, 0], [ox, c0 + tall * 0.94, 0], 0.32 * u, '#c79a46', { sides: 18, caps: false });
    const last = primitives;
    primitives = [];
    ctx.save();
    ctx.globalAlpha = 0.18 + 0.5 * (p.c / 12);
    last.forEach(q => q.paint());
    ctx.restore();
    ring([ox, c0 + tall, 0], 0.33 * u, 'xz', '#59666c', 2);
    ring([ox, c0, 0], 0.33 * u, 'xz', '#59666c', 2);
    for (const k of [-1, 1]) segment([ox + k * 0.33 * u, c0, 0], [ox + k * 0.33 * u, c0 + tall, 0], '#59666c', 2);
  }
  kitGroup([0, y, 0], () =>
    kitBlock(at, [-1.3 * u, 1.3 * u], [y - 0.45 * u, y + 0.45 * u], [-0.45 * u, 0.45 * u], kitPalette.brass)
  );
  label([0, y - 0.2 * u, 0.5 * u], p.m + ' kg', '#4d3a10', 12);
  label([ox - 0.5 * u, c0 + tall * 0.4, 0.3 * u], '油筒 c = ' + p.c, '#7a5a1a', 11, true);
  segment([-1.7 * u, eq, 0.5 * u], [2.3 * u, eq, 0.5 * u], '#2f6f5f', 1.6, true);
  label([-2.1 * u, eq, 0.5 * u], '平衡位置', '#2f6f5f', 11);
  const step = nice((2.4 * p.A) / 8);
  kitRuler([1.75 * u, eq, 0], 'y', -1.15 * p.A, 1.15 * p.A, step, { width: 0.45 * u, every: 2 });
  segment([1.3 * u, y, 0.46 * u], [1.75 * u, y, 0.1 * u], '#c8321f', 3);
  if ($('forces').checked) {
    const v = (1.4 * u) / Math.max(Math.abs(s.springForce), Math.abs(s.gravityForce), Math.abs(s.damperForce), 1);
    for (const [x, f, color, name] of [
      [0.7 * u, s.springForce, '#267b69', '彈簧'],
      [ox, s.damperForce, '#7443ad', '阻尼'],
      [0, s.gravityForce, '#a44e62', 'mg']
    ])
      if (Math.abs(f * v) > 0.03 * u) arrow([x, y, 0.6 * u], [x, y + f * v, 0.6 * u], color, name);
  }
  const cc = 2 * Math.sqrt(p.m * p.k),
    z = s.dampingRatio,
    T = Math.min(20, Math.max(4, (5 * TAU) / Math.sqrt(p.k / p.m))),
    page = Math.min(Math.floor(t / T) * T, 20 - T),
    fade = q => p.A * Math.exp((-p.c * q) / (2 * p.m)),
    under = z < 1 - 1e-7,
    // 位移最後一次大於 2% 的時刻
    settle = c => {
      let last = 0;
      for (let q = 0; q <= 60; q += 0.02) if (Math.abs(dampedSpringMotion(p.m, p.k, c, 1, q)) > 0.02) last = q;
      return last > 59.9 ? '超過 60' : last.toFixed(1);
    };
  kitGraph([3 * u, Math.max(0, eq - 3.4 * u), -0.3 * u], 9.4 * u, 6.2 * u, {
    title: '位移—時間圖：目前的阻尼和臨界阻尼',
    x: [page, page + T],
    y: [-1.15 * p.A, 1.15 * p.A],
    xLabel: 't (s)',
    yLabel: 'q (m)',
    curves: [
      ...(under && p.c ? [1, -1].map(k => ({ f: q => k * fade(q), color: '#b9a3d6', width: 1.4, dashed: true })) : []),
      { f: q => dampedSpringMotion(p.m, p.k, cc, p.A, q), color: '#267b69', width: 2, dashed: true },
      { points: kitHistory('q', page), color: '#c0602a', width: 3 }
    ],
    dots: [{ x: t, y: s.q }],
    caption:
      (under ? '欠阻尼' : z > 1 + 1e-7 ? '過阻尼' : '臨界阻尼') +
      '（橘）停穩需 ' +
      settle(p.c) +
      ' s；臨界 c = ' +
      cc.toFixed(1) +
      '（綠）需 ' +
      settle(cc) +
      ' s'
  });
}
