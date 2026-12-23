'use strict';
// 回聲聽不聽得出來，看它比原聲晚多少：山壁越遠、喊得越短，空隙越大。
function drawEcho(s) {
  const sim = simulation,
    { d, c, delay } = sim,
    a = sim.scale,
    D = sim.pulseDuration,
    y = 1.45,
    gold = '#b3842f',
    blue = '#2f7f9c';
  kitSlab([-1, 11.6], [-1.6, 1.6], 0, '#cfdccb', '#8fa38c');
  const rock = kitFrame([10, 0, 0]);
  kitGroup([10.6, 1.8, 0], () => {
    kitExtrude(
      rock,
      [
        [0, 0],
        [1.5, 0],
        [1.5, 3.4],
        [0.9, 3.9],
        [0.25, 3.5],
        [0, 2.9]
      ],
      -1.5,
      1.5,
      '#93a0a1'
    );
    for (const h of [0.8, 1.7, 2.5]) segment(rock(0, h, -1.5), rock(0, h + 0.2, 1.5), '#6d7a7c', 1.2);
  });
  label([10.7, 4.15, 0], '山壁', '#55656a', 12);
  kitPerson([0, 0, 0], {
    size: 0.92,
    hands: [
      [0.22, 1.42, -0.12],
      [0.22, 1.42, 0.12]
    ]
  });
  const step = nice(d / 6);
  kitRuler([0, 0.02, 1], 'x', 0, 10, step * a, { width: 0.4, show: v => v / a });
  if (params.wavefronts)
    for (let j = 0; j < 9; j++) {
      const born = (D * j) / 8,
        far = c * (t - born),
        amp = sim.envelope(born),
        back = far > d;
      if (far < 0 || far > 2 * d || (back && !params.reflection)) continue;
      const x = (back ? 2 * d - far : far) * a,
        f = back ? amp * params.reflection : amp;
      kitCurve(
        q => [x, y + 0.85 * Math.cos(q), 0.85 * Math.sin(q)],
        0,
        TAU,
        (back ? 'rgba(47,127,156,' : 'rgba(179,132,47,') + (0.15 + 0.8 * f).toFixed(3) + ')',
        2.4,
        false,
        28
      );
    }
  if (params.packets) {
    kitCurve(x => [x * a, 2.75 + 0.7 * sim.envelope(t - x / c), -0.4], 0, d, gold, 2.6, false, 180);
    kitCurve(
      x => [x * a, 2.75 + 0.7 * params.reflection * sim.envelope(t - (2 * d - x) / c), 0.4],
      0,
      d,
      blue,
      2.6,
      false,
      180
    );
  }
  // 耳朵聽到的時間軸
  const T = 1.12 * Math.max(delay + D, D + params.threshold),
    ms = v => (1000 * v).toFixed(0) + ' ms';
  kitBoard([0, 4.6, -0.6], 10, 3.1, '耳朵在什麼時候聽到什麼？', at => {
    const U = q => 0.04 + 0.92 * (q / T),
      bar = (from, to, low, high, color) =>
        polygon([at(U(from), low), at(U(to), low), at(U(to), high), at(U(from), high)], color, color);
    bar(D, D + params.threshold, 0.28, 0.78, '#d7dcd955');
    kitLine([at(U(D + params.threshold), 0.28), at(U(D + params.threshold), 0.8)], '#7a8b8e', 1.6, true);
    bar(0, D, 0.28, 0.68, '#d9b05c');
    if (params.reflection) bar(delay, delay + D, 0.28, 0.28 + 0.4 * params.reflection, '#5fa9c2c0');
    kitLine([at(U(0), 0.28), at(U(T), 0.28)], '#33464f', 1.5);
    label(at(U(D / 2), 0.7), '原聲', gold, 12);
    if (params.reflection) label(at(U(delay + D / 2), 0.3 + 0.4 * params.reflection), '回聲', blue, 12);
    label(at(U(D + params.threshold), 0.82), '灰區內分不開', '#6b7a7d', 10, true);
    if (t <= T) kitLine([at(U(t), 0.24), at(U(t), 0.84)], '#c8543f', 2.4);
    label(
      at(0.5, 0.13),
      '回聲在 ' + ms(delay) + ' 後開始；空隙 ' + (s.gap > 0 ? ms(s.gap) : '沒有（重疊）'),
      '#24424d',
      12
    );
    label(
      at(0.5, 0),
      params.reflection === 0
        ? '反射振幅為零：沒有回聲'
        : s.overlap
          ? '原聲還沒喊完，回聲就到了：混在一起'
          : s.distinct
            ? '空隙夠長：聽得出一前一後兩聲'
            : '有空隙，但短於 ' + ms(params.threshold) + '：仍像同一聲',
      '#24424d',
      12
    );
  });
}
