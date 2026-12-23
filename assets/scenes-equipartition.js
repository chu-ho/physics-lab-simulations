'use strict';
// 能量均分：把每個自由度分開記帳，長條都落在 ½kT 那條線上。
function drawEquipartition(s) {
  const one = params.one,
    blow = one ? 8 : 1;
  if (!one) drawGasRoom(4, false);
  for (const a of one ? s.atoms.slice(0, 1) : s.atoms) {
    const c = point(a),
      r = a.bondLength * 0.5e9 * blow,
      n = a.director;
    if (!params.type) {
      if (one) sphere(c, 0.42, '#3f7fb5');
      else
        drawGasDots(
          [a],
          () => c,
          () => ['#3f7fb5', 2]
        );
      continue;
    }
    const ends = [-1, 1].map(q => c.map((v, j) => v + q * r * n[j]));
    if (one) {
      if (params.type === 2) kitSpring(ends[0], ends[1], { r: 0.13, turns: 7, width: 2.6 });
      else kitCylinder(ends[0], ends[1], 0.06, '#8a9b9c', { sides: 10 });
      sphere(ends[0], 0.3, '#c8543f');
      sphere(ends[1], 0.3, '#3f7fb5');
    } else {
      segment(ends[0], ends[1], '#8a9b9c', 1);
      drawGasDots(
        ends,
        q => q,
        i => [i ? '#3f7fb5' : '#c8543f', 1.8]
      );
    }
  }
  const kinds = ['單原子：3 個自由度', '剛性雙原子：3 平動＋2 轉動', '可伸縮雙原子：再加伸縮的動能與位能'];
  label([0, one ? 3.4 : 4.3, 0], kinds[params.type], '#34525d', 12);
  if (one) label([0, 0.7, 0], '大小放大 8 倍，跟著質心看', '#8a6a35', 11);
  const half = 0.5 * 0.08617333 * params.T,
    text = v => v.toFixed(1) + ' meV',
    row = (name, value, color, open = true) => ({ name, value, color, text: open ? text(value) : '沒有' });
  kitBars([3.6, 0, -0.6], 7.4, 4.6, {
    title: '每個自由度平均分到多少能量？',
    max: 2 * half,
    rows: [
      row('x 平動', s.KxMeV, '#3f7fb5'),
      row('y 平動', s.KyMeV, '#3f7fb5'),
      row('z 平動', s.KzMeV, '#3f7fb5'),
      row('轉動（兩軸平均）', s.rotationMeV / 2, '#c79a46', params.type > 0),
      row('伸縮動能', s.vibrationKineticMeV, '#c8543f', params.type === 2),
      row('伸縮位能', s.vibrationPotentialMeV, '#7443ad', params.type === 2)
    ],
    marks: [{ value: half, color: '#24424d' }],
    caption: '虛線 ½kT = ' + text(half) + '；每個分子合計 ' + text(s.internalEnergyMeV)
  });
}
