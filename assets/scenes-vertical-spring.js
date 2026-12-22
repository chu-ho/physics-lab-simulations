'use strict';
// 鉛直彈簧：左邊兩條參考彈簧標出原長與平衡位置；右圖把三種位能疊在一起，合成後仍是拋物線。
function drawVerticalSpring(s) {
  const p = params,
    u = s.unit,
    top = s.topY,
    at = kitFrame([0, 0, 0]),
    hook = (x, y, color, text) => {
      kitSpring([x, top - 0.12 * u, 0], [x, y, 0], { r: 0.2 * u, turns: 11, color });
      if (text) label([x, y - 0.15 * u, 0.2 * u], text, color, 11);
    };
  kitBlock(at, [-4.2 * u, 1.9 * u], [-0.35, -0.1], [-0.9 * u, 0.9 * u], kitPalette.darkWood);
  kitFlush();
  for (const x of [-3.9 * u, 1.6 * u])
    kitCylinder([x, -0.1, -0.3 * u], [x, top, -0.3 * u], 0.09 * u, kitPalette.steel, { sides: 10 });
  kitBlock(at, [-4.2 * u, 1.9 * u], [top - 0.12 * u, top + 0.14 * u], [-0.45 * u, 0.45 * u], kitPalette.wood);
  kitFlush();
  const eq = s.equilibriumY,
    natural = s.naturalY;
  if (p.showReference) {
    hook(-3 * u, natural, '#8b9aa3', '');
    label([-3 * u, natural - 0.15 * u, 0.2 * u], '原長', '#4b5a61', 11);
    hook(-1.6 * u, eq, '#b9a3d6', '');
    kitWeight([-1.6 * u, eq + 0.02 * u, 0], p.m, { size: 0.75 * u, max: 4, color: '#c9bfd9' });
    segment([-3.4 * u, natural, 0.3 * u], [1.2 * u, natural, 0.3 * u], '#6c7f88', 1.4, true);
    kitDimension(
      [-2.3 * u, natural, 0.35 * u],
      [-2.3 * u, eq, 0.35 * u],
      [0.12 * u, 0, 0],
      'δ = ' + s.delta.toFixed(2) + ' m',
      '#7443ad'
    );
  }
  segment([-2 * u, eq, 0.3 * u], [1.2 * u, eq, 0.3 * u], '#7443ad', 1.6, true);
  label([1.5 * u, eq, 0.4 * u], '平衡', '#7443ad', 11);
  hook(0, s.y, '#5fa58f', '');
  kitWeight([0, s.y + 0.02 * u, 0], p.m, { size: 0.75 * u, max: 4 });
  label([0, s.y - 1.35 * u, 0.4 * u], p.m + ' kg', '#7a5a1a', 11, true);
  const step = nice(p.A / 3);
  kitRuler([0.75 * u, eq, 0], 'y', -1.1 * p.A, 1.1 * p.A, step, { width: 0.4 * u, every: 2, show: v => -v });
  segment([0, s.y, 0.25 * u], [0.8 * u, s.y, 0.1 * u], '#c8321f', 3);
  if (p.showHorizontal) {
    const z = 2.6 * u,
      size = 0.42 * u;
    kitAirTrack([-s.L0 - 0.3 * u, p.A + 0.9 * u], 0.35 * u, 0.7 * u, z);
    kitWall(-s.L0, [0, 1.2 * u], -1, 0.7 * u, z);
    kitSpring([-s.L0, 0.5 * u, z], [s.q - size, 0.5 * u, z], { r: 0.14 * u, turns: 10, color: '#b9a3d6' });
    kitGlider([s.q, 0.35 * u, z], { size, color: '#7443ad' });
    segment([0, 0.1 * u, z + 0.35 * u], [0, 1.1 * u, z + 0.35 * u], '#7443ad', 1.4, true);
    label([s.q, 0.75 * u, z], '水平振子：同步', '#7443ad', 11);
  }
  const k = p.k,
    d = s.delta,
    W = p.m * p.g,
    q1 = 1.15 * p.A,
    Us = q => 0.5 * k * (d + q) ** 2,
    Ug = q => -W * (d + q),
    all = [-q1, 0, q1].flatMap(q => [Us(q), Ug(q), Us(q) + Ug(q)]).concat(s.E),
    lo = Math.min(...all),
    hi = Math.max(...all);
  kitGraph([3 * u, Math.max(0.2, 0.06 * top), -0.3 * u], 8.6 * u, 5.8 * u, {
    title: '位能對位移：重力只把谷底往下移',
    x: [-q1, q1],
    y: [lo - 0.05 * (hi - lo), hi + 0.05 * (hi - lo)],
    xLabel: '向下位移 q (m)',
    yLabel: 'U (J)',
    curves: [
      { f: Us, color: '#267b69', width: 2 },
      { f: Ug, color: '#a44e62', width: 2 },
      { f: q => Us(q) + Ug(q), color: '#7443ad', width: 3.4 },
      {
        points: [
          [-p.A, s.E],
          [p.A, s.E]
        ],
        color: '#24424d',
        width: 1.6,
        dashed: true
      }
    ],
    dots: [
      { x: s.q, y: s.Us, color: '#267b69', r: 0.02 },
      { x: s.q, y: s.Ug, color: '#a44e62', r: 0.02 },
      { x: s.q, y: s.U }
    ],
    caption: '綠：彈性、紅：重力、紫：兩者相加＝½kq² 再減常數；T = ' + s.period.toFixed(2) + ' s，式中沒有 g'
  });
}
