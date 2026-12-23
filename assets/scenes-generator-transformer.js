'use strict';
function drawGeneratorTransformer(s) {
  const p = params,
    at = kitFrame([0, 0, 0]),
    all = plotSamples,
    peak = key => Math.max(1e-9, ...all.map(q => Math.abs(q[key]))),
    shine = Math.min(1, s.power / peak('power')),
    wave = (key, max) => u => plotState(u)[key] / max;
  if (p.mode) {
    // 鐵心與兩側繞線：圈數依匝數比例畫，每 25 匝畫一圈。
    kitGroup([0, 2.3, 0], () => {
      kitBlock(at, [-1.9, 1.9], [0.5, 1.05], [-0.4, 0.4], '#7f8e95');
      kitBlock(at, [-1.9, 1.9], [3.55, 4.1], [-0.4, 0.4], '#7f8e95');
      for (const x of [-1.6, 1.6]) kitBlock(at, [x - 0.3, x + 0.3], [1.05, 3.55], [-0.4, 0.4], '#8d9ca3');
      for (const [x, n, color] of [
        [-1.6, p.turns, '#c1673c'],
        [1.6, p.secondary, '#3f7fb5']
      ]) {
        const rows = Math.round(n / 25),
          gap = 2.2 / Math.max(rows, 1);
        for (let i = 0; i < rows; i++) {
          const y = 2.3 + (i - (rows - 1) / 2) * Math.min(gap, 0.24),
            h = Math.min(gap, 0.24) * 0.36;
          kitBlock(at, [x - 0.42, x + 0.42], [y - h, y + h], [-0.52, 0.52], color);
        }
      }
    });
    // 鐵心內的磁通：長度隨時間變化，方向來回。
    const f = s.fluxMilli / peak('fluxMilli');
    if (Math.abs(f) > 0.05) {
      arrow([-0.75 * f, 3.82, 0.42], [0.75 * f, 3.82, 0.42], '#f2f4e6', '');
      arrow([0.75 * f, 0.78, 0.42], [-0.75 * f, 0.78, 0.42], '#f2f4e6', '');
    }
    label([0, 2.4, 0.4], '鐵心磁通 ' + s.fluxMilli.toFixed(2) + ' mWb', '#33464f', 11);
    label([-1.6, 4.45, 0], '一次側 ' + p.turns + ' 匝', '#a24a26', 13);
    label([1.6, 4.45, 0], '二次側 ' + p.secondary + ' 匝', '#2f629a', 13);
    kitRope(
      [
        [-2.1, 3, 0.5],
        [-3.7, 3, 0.5],
        [-3.7, 2.75, 0.5]
      ],
      '#a35a34',
      2.6
    );
    kitRope(
      [
        [-2.1, 1.5, 0.5],
        [-3.7, 1.5, 0.5],
        [-3.7, 1.75, 0.5]
      ],
      '#a35a34',
      2.6
    );
    kitGroup([-3.7, 2.25, 0.5], () =>
      kitCylinder([-3.7, 2.25, 0.3], [-3.7, 2.25, 0.7], 0.5, '#6b7f88', { sides: 24, capColor: '#eef2ee' })
    );
    kitCurve(q => [-3.7 + 0.32 * q, 2.25 + 0.2 * Math.sin(q * Math.PI), 0.72], -1, 1, '#33464f', 2, false, 24);
    label([-3.7, 1.05, 0.5], s.primaryVoltage.toFixed(1) + ' V', '#a24a26', 12);
    kitRope(
      [
        [2.1, 3, 0.5],
        [3.7, 3, 0.5],
        [3.7, 1.85, 0.5]
      ],
      '#34577d',
      2.6
    );
    kitRope(
      [
        [2.1, 1.5, 0.5],
        [3.7, 1.5, 0.5],
        [3.7, 1.85, 0.5]
      ],
      '#34577d',
      2.6
    );
    kitBulb([3.7, 2.45, 0.5], 0.4, shine);
    label([3.7, 1.05, 0.5], s.output.toFixed(1) + ' V', '#2f629a', 12);
  } else {
    const x = Math.sin(s.phase),
      z = Math.cos(s.phase),
      turns = 2 + Math.round(p.turns / 100);
    kitBlock(at, [-3.6, 3.6], [-0.1, 0.15], [-1.5, 1.5], kitPalette.wood);
    kitFlush();
    // 左 N 右 S：磁場由左向右穿過線圈。
    kitGroup([-2.6, 2.4, 0], () => kitBlock(at, [-3.3, -1.75], [0.15, 3.9], [-1.1, 1.1], '#cf7565'));
    kitGroup([2.6, 2.4, 0], () => kitBlock(at, [1.75, 3.3], [0.15, 3.9], [-1.1, 1.1], '#6d9ac6'));
    label([-2.5, 2.9, 1.1], 'N', '#ffffff', 18);
    label([2.5, 2.9, 1.1], 'S', '#ffffff', 18);
    for (const y of [1.7, 2.5, 3.3]) arrow([-1.7, y, 0], [1.7, y, 0], '#8fb3a4', '');
    for (let i = 0; i < turns; i++) {
      const d = 0.07 * (i - (turns - 1) / 2),
        q = (k, y) => [k * 1.35 * x + d * z, y, k * 1.35 * z - d * x],
        pts = [q(-1, 1.35), q(1, 1.35), q(1, 3.55), q(-1, 3.55), q(-1, 1.35)];
      for (let j = 1; j < 5; j++) segment(pts[j - 1], pts[j], '#b8652f', 3);
    }
    // 轉軸、集電環與電刷
    kitGroup([0, 0.8, 0], () => {
      kitCylinder([0, 0.15, 0], [0, 1.35, 0], 0.07, kitPalette.steel, { sides: 10 });
      for (const y of [0.55, 0.9]) kitCylinder([0, y - 0.09, 0], [0, y + 0.09, 0], 0.24, kitPalette.brass);
    });
    kitCylinder([0, 3.55, 0], [0, 4.2, 0], 0.07, kitPalette.steel, { sides: 10 });
    kitRope(
      [
        [0.24, 0.9, 0.05],
        [0.9, 0.9, 1.3],
        [0.9, 0.9, 2]
      ],
      '#a35a34',
      2.4
    );
    kitRope(
      [
        [0.24, 0.55, 0.05],
        [0.5, 0.55, 1.3],
        [0.9, 0.55, 2]
      ],
      '#34577d',
      2.4
    );
    kitBulb([0.9, 1.35, 2], 0.36, shine);
    label([0.9, 0.35, 2.3], '輸出 ' + s.output.toFixed(1) + ' V', '#24424d', 12);
    label([0, 4.5, 0], '線圈 ' + p.turns + ' 匝，每秒 ' + p.frequency + ' 轉（畫面放慢）', '#24424d', 12);
  }
  const top = p.mode ? Math.max(peak('primaryVoltage'), peak('output')) : 1,
    T = simulation.duration;
  kitGraph([4.7, 0.4, -0.8], 5.6, 4, {
    title: p.mode ? '一次側（橘）與二次側（藍）電壓' : '磁通（藍）與輸出電壓（橘）',
    x: [0, T],
    y: [-1.2 * top, 1.2 * top],
    xLabel: '時間',
    yLabel: p.mode ? 'V' : '相對大小',
    curves: p.mode
      ? [
          { f: wave('primaryVoltage', 1), color: '#c1673c', width: 2.6 },
          { f: wave('output', 1), color: '#3f7fb5', width: 2.6 }
        ]
      : [
          { f: wave('fluxMilli', peak('fluxMilli')), color: '#3f7fb5', width: 2.6 },
          { f: wave('output', peak('output')), color: '#c1673c', width: 2.6 }
        ],
    marks: [{ x: t, color: '#46565e' }],
    dots: p.mode
      ? [
          { x: t, y: s.primaryVoltage, color: '#c1673c' },
          { x: t, y: s.output, color: '#3f7fb5' }
        ]
      : [
          { x: t, y: s.fluxMilli / peak('fluxMilli'), color: '#3f7fb5' },
          { x: t, y: s.output / peak('output'), color: '#c1673c' }
        ],
    caption: p.mode
      ? '電壓比 ' + (p.secondary / p.turns).toFixed(2) + ' ＝ 匝數比'
      : '磁通 ' + s.fluxMilli.toFixed(2) + ' mWb　負載 ' + s.power.toFixed(1) + ' W'
  });
}
