'use strict';
// 同一橫樑下並排兩組：彈簧相連與細線相連，同時剪斷上方支撐線，比較四塊木塊的加速度。
function drawSpringWireCut(s) {
  const p = params,
    top = simulation.ceiling,
    at = kitFrame([0, 0, 0]),
    crate = (x, y, m, color) => {
      kitGroup([x, y, 0], () => {
        kitBlock(at, [x - 0.4, x + 0.4], [y - 0.35, y + 0.35], [-0.35, 0.35], color);
        kitLine(
          [
            [x - 0.3, y + 0.25, 0.36],
            [x + 0.3, y - 0.25, 0.36]
          ],
          kitShade(color, 0.7),
          2
        );
      });
      label([x + 0.75, y - 0.1, 0.36], m + ' kg', '#4b5a61', 11, true);
    };
  kitBlock(at, [-4.2, 4.2], [-0.15, 0], [-0.9, 0.9], kitPalette.wood);
  kitFlush();
  for (const x of [-4, 4]) kitCylinder([x, 0, -0.3], [x, top, -0.3], 0.1, kitPalette.steel, { sides: 10 });
  kitBlock(at, [-4.2, 4.2], [top - 0.12, top + 0.16], [-0.4, 0.4], kitPalette.darkWood);
  kitFlush();
  const cut = p.cut - t;
  for (const [x, y] of [
    [-2.5, s.y],
    [2.5, s.wireUpper]
  ]) {
    if (!s.cutState) segment([x, top - 0.12, 0], [x, y + 0.35, 0], '#7a5a1a', 2.6);
    else {
      segment([x, top - 0.12, 0], [x + 0.04, top - 0.75, 0], '#7a5a1a', 2.6);
      segment([x, y + 0.35, 0], [x - 0.05, y + 0.85, 0], '#7a5a1a', 2.6);
    }
    // 剪刀：剪斷前張開、剪斷時合攏
    const open = s.cutState ? 0.06 : 0.16 + 0.3 * Math.min(1, Math.max(0, cut)),
      c = [x + 0.12, top - 0.85, 0.12];
    for (const k of [-1, 1]) {
      const d = [Math.cos(k * open), Math.sin(k * open)];
      kitLine(
        [
          [c[0] - 0.4 * d[0], c[1] + 0.4 * d[1], c[2]],
          [c[0] + 0.55 * d[0], c[1] - 0.55 * d[1], c[2]]
        ],
        '#6b7b84',
        4
      );
      ring([c[0] + 0.7 * d[0], c[1] - 0.7 * d[1], c[2]], 0.15, 'xy', kitPalette.red, 4);
    }
  }
  crate(-2.5, s.y, p.m1, '#5b9bc9');
  crate(-2.5, s.y2, p.m2, '#3f7fb5');
  crate(2.5, s.wireUpper, p.m1, '#e0a070');
  crate(2.5, s.wireLower, p.m2, '#c8743f');
  kitSpring([-2.5, s.y - 0.35, 0], [-2.5, s.y2 + 0.35, 0], { r: 0.2, turns: 10 });
  if (s.cutState) {
    const slack = 0.02;
    segment([2.5, s.wireUpper - 0.35, 0], [2.5 + slack, s.wireLower + 0.35, 0], '#a58f5f', 1.8, true);
  } else segment([2.5, s.wireUpper - 0.35, 0], [2.5, s.wireLower + 0.35, 0], '#7a5a1a', 2.6);
  label([-2.5, top + 0.2, 0], '彈簧相連', '#2c5f8a', 12);
  label([2.5, top + 0.2, 0], '細線相連', '#a0521f', 12);
  const wireCom = (p.m1 * s.wireUpper + p.m2 * s.wireLower) / (p.m1 + p.m2);
  segment([-2.5, s.comY, 0.5], [2.5, wireCom, 0.5], '#7443ad', 1.6, true);
  for (const [x, y] of [
    [-2.5, s.comY],
    [2.5, wireCom]
  ])
    kitDot([x, y, 0.5], 0.1, '#7443ad', '#fbfcf8');
  label([0, s.comY, 0.5], '兩組質心', '#7443ad', 11);
  if ($('forces').checked) {
    arrow([-2.5, s.y2, 0.5], [-2.5, s.y2 + s.fy2 * forceScale, 0.5], quantityColors.force, '下塊合力');
    arrow(
      [2.5, s.wireLower, 0.5],
      [2.5, s.wireLower + p.m2 * s.wireAcceleration * forceScale, 0.5],
      quantityColors.force,
      '下塊合力'
    );
  }
  const first = -p.g * (1 + p.m2 / p.m1),
    show = v => (Math.abs(v) < 5e-4 ? 0 : v).toFixed(2) + ' m/s²';
  kitBars([4.9, 0.4, -0.3], 7.4, 5.2, {
    title: '四塊木塊此刻的加速度（向上為正）',
    max: Math.abs(first),
    rows: [
      { name: '彈簧上塊', value: s.aUpper, color: '#5b9bc9', text: show(s.aUpper) },
      { name: '彈簧下塊', value: Math.min(s.aLower, -1e-6), color: '#3f7fb5', text: show(s.aLower) },
      { name: '細線上塊', value: s.wireAcceleration, color: '#e0a070', text: show(s.wireAcceleration) },
      { name: '細線下塊', value: s.wireAcceleration, color: '#c8743f', text: show(s.wireAcceleration) }
    ],
    caption: s.cutState
      ? '彈簧還拉著 ' + s.springForce.toFixed(1) + ' N（剪前 ' + (p.m2 * p.g).toFixed(1) + ' N）；細線張力立刻變 0'
      : '剪線前全部靜止：先預測剪斷瞬間各是多少'
  });
}
