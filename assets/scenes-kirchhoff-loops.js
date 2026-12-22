'use strict';
function drawKirchhoffLoops(s) {
  const ink = '#46616a',
    meter = '#80533d',
    warm = '#a15b36',
    flow = colors.mint,
    p = params,
    L = -3,
    R = 3,
    top = 3.6,
    bottom = 0.6;
  const at = (x, y, z = 0) => [x, y, z];
  const wire = (x1, y1, x2, y2, color = ink) => segment(at(x1, y1), at(x2, y2), color, 3);
  const text = (x, y, value, color = ink, size = 11) => label([x, y, 0.2], value, color, size);
  const sign = v => (v >= 0 ? '' : '−') + Math.abs(v).toFixed(2);
  // 沿折線等距排列的載子，位移與流過的電荷成正比（負值往反方向走）
  const carriers = (points, amount) => {
    const lengths = points.slice(1).map((q, i) => Math.hypot(q[0] - points[i][0], q[1] - points[i][1]));
    const total = lengths.reduce((a, b) => a + b, 0),
      spacing = 0.5,
      shift = (((0.35 * amount) % spacing) + spacing) % spacing;
    for (let d = shift; d < total; d += spacing) {
      let rest = d,
        i = 0;
      while (i < lengths.length - 1 && rest > lengths[i]) rest -= lengths[i++];
      const f = rest / lengths[i],
        a = points[i],
        b = points[i + 1];
      sphere(at(a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, 0.06), 0.055, flow);
    }
  };
  // 支路：電池（長板＝＋極在上）、內電阻（虛線框內）、外電阻
  const branch = (x, e, r, Rv, names, side) => {
    wire(x, bottom, x, 1.25);
    wire(x - 0.17, 1.25, x + 0.17, 1.25);
    wire(x - 0.32, 1.45, x + 0.32, 1.45, '#ba6650');
    wire(x, 1.45, x, 1.75);
    box(at(x, 1.9), [0.26, 0.3, 0.26], '#b98b65');
    wire(x, 2.05, x, 2.5);
    box(at(x, 2.8), [0.34, 0.6, 0.34], '#9fb7a8');
    wire(x, 3.1, x, top);
    for (const [x1, y1, x2, y2] of [
      [x - 0.48, 1.1, x + 0.48, 1.1],
      [x + 0.48, 1.1, x + 0.48, 2.18],
      [x + 0.48, 2.18, x - 0.48, 2.18],
      [x - 0.48, 2.18, x - 0.48, 1.1]
    ])
      segment(at(x1, y1), at(x2, y2), '#93a5ab', 1, true);
    const tx = x + side * 1.05;
    text(tx, 1.32, names[0] + ' ' + e.toFixed(1) + ' V', '#ba6650');
    text(tx, 1.86, names[1] + ' ' + r.toFixed(1) + ' Ω', meter);
    text(tx, 2.76, names[2] + ' ' + Rv.toFixed(1) + ' Ω', meter);
  };
  wire(L, bottom, R, bottom);
  wire(L, top, R, top);
  branch(L, p.e1, p.r1, p.R1, ['ε₁', 'r₁', 'R₁'], -1);
  branch(R, p.e2, p.r2, p.R2, ['ε₂', 'r₂', 'R₂'], 1);
  wire(0, top, 0, 2.45);
  box(at(0, 2.1), [0.34, 0.7, 0.34], '#c3a8d8');
  wire(0, 1.75, 0, bottom);
  text(0.85, 2.06, 'R₃ ' + p.R3.toFixed(1) + ' Ω', meter);
  sphere(at(0, top), 0.09, ink);
  sphere(at(0, bottom), 0.09, ink);
  // 電流動畫
  carriers([at(0, bottom), at(L, bottom), at(L, top), at(0, top)], s.q1);
  carriers([at(0, bottom), at(R, bottom), at(R, top), at(0, top)], s.q2);
  carriers([at(0, top), at(0, bottom)], s.q3);
  // 支路電流與實際方向箭頭
  const currentArrow = (x, y0, y1, I, name, tx, ty) => {
    if (Math.abs(I) > 1e-6) {
      const up = y1 > y0 === I > 0;
      arrow(
        at(x, up ? Math.min(y0, y1) : Math.max(y0, y1), 0.1),
        at(x, up ? Math.max(y0, y1) : Math.min(y0, y1), 0.1),
        '#a8291f',
        ''
      );
    }
    text(tx, ty, name + ' = ' + sign(I) + ' A' + (I < 0 ? '（與參考方向相反）' : ''), I < 0 ? warm : flow, 11);
  };
  currentArrow(L + 0.45, 3.0, 3.5, s.I1, 'I₁', -2.7, 4.05);
  currentArrow(R - 0.45, 3.0, 3.5, s.I2, 'I₂', 2.4, 4.05);
  currentArrow(-0.45, 3.4, 2.9, s.I3, 'I₃', 1.05, 1.2);
  text(0, 4.5, 'P：流入 I₁ + I₂ = ' + sign(s.I1 + s.I2) + ' A ＝ 流出 I₃ = ' + sign(s.I3) + ' A', ink, 12);
  text(0, 0.12, 'Q（0 V）', ink, 11);
  // 迴路巡行點
  if (p.walk) {
    text(-1.5, 2.3, '迴路 1', s.loop === 1 ? '#8b5ac4' : '#93a5ab', 12);
    text(1.5, 2.3, '迴路 2', s.loop === 2 ? '#8b5ac4' : '#93a5ab', 12);
    sphere(at(s.x, s.y, 0.12), 0.13, '#8b5ac4');
    text(
      s.x + (s.x < -1 ? 0.95 : s.x > 1 ? -0.95 : 0.85),
      s.y + (s.y > 3.3 ? -0.5 : 0.32),
      'V = ' + s.walkV.toFixed(2) + ' V',
      '#8b5ac4',
      11
    );
    const done = s.loop === 1 ? t >= 5 - 1e-9 : t >= simulation.duration - 1e-9;
    text(
      0,
      -0.45,
      '迴路 ' + s.loop + '：沿途電位升降累計 ' + s.walkV.toFixed(2) + ' V' + (done ? ' → 回到 Q，ΣΔV = 0' : ''),
      '#8b5ac4',
      11
    );
  }
  text(
    0,
    -0.9,
    '電池輸出 ε₁I₁ + ε₂I₂ = ' +
      sign(s.P1) +
      ' + ' +
      sign(s.P2) +
      ' = ' +
      (s.P1 + s.P2).toFixed(2) +
      ' W ＝ 電阻耗散 ΣI²R = ' +
      s.heat.toFixed(2) +
      ' W',
    ink,
    11
  );
}
