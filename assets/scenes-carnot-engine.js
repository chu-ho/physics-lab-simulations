'use strict';
// 卡諾熱機：汽缸輪流接熱源、絕熱墊、冷源；熱一部分變成功，其餘一定得丟給冷源。
function drawCarnotEngine(s) {
  const sim = simulation,
    curve = sim.curve,
    maxV = Math.max(...curve.map(q => q.volume)),
    maxP = curve[0].pressure,
    stage = Math.min(3, Math.floor(t / 3)),
    slot = [0, 1, 2, 1],
    ease = Math.min(1, (t - 3 * stage) / 0.3),
    from = stage ? slot[stage - 1] : 0,
    shift = from + (slot[stage] - from) * ease,
    base = 0.9,
    r = 0.8,
    tall = 3.1,
    h = (tall * s.volume) / maxV,
    span = Math.max(1, params.hot - params.cold),
    tone = kitHeat(0.1 + (0.85 * (s.temperature - params.cold)) / span);
  kitSlab([-5.6, 5.6], [-1.1, 1.1], 0, '#c9d2cf', '#8b9a98');
  kitFlush();
  [
    ['熱源 ' + params.hot + ' K', '#cf5238'],
    ['絕熱墊', '#d9cba4'],
    ['冷源 ' + params.cold + ' K', '#5b9bd0']
  ].forEach(([name, color], j) => {
    const x = (j - shift) * 1.95;
    kitBlock(kitFrame([x, 0, 0]), [-0.92, 0.92], [0, base], [-0.92, 0.92], color);
    label([x, 0.4, 0.95], name, '#1f3841', 11);
  });
  kitVessel([0, base, 0], r, tall + 0.5, { level: h, liquid: tone }, () => {
    kitCylinder([0, base + h, 0], [0, base + h + 0.14, 0], 0.96 * r, kitPalette.steel, { sides: 26 });
    kitCylinder([0, base + h + 0.14, 0], [0, base + h + 1.1, 0], 0.1, kitPalette.dark, { sides: 12 });
  });
  label([0, base + tall + 1.3, 0], s.stage + '，氣體 ' + s.temperature.toFixed(0) + ' K', '#24424d', 13);
  const colors = ['#c8543f', '#8b7a5c', '#3f7fb5', '#8b7a5c'],
    pts = curve.map(q => [q.volume, q.pressure]);
  kitBoard([1.6, 1.35, -1.2], 5, 3.4, 'P–V 圖：圍住的面積 = 淨作功', at => {
    const P = ([v, p]) => at(0.1 + (0.84 * v) / maxV, 0.1 + (0.76 * p) / maxP);
    polygon(pts.map(P), '#7fcbb455', '#7fcbb455');
    for (let i = 0; i < 4; i++) kitLine(pts.slice(i * 24, i * 24 + 25).map(P), colors[i], 3);
    kitLine([at(0.1, 0.92), at(0.1, 0.1), at(0.96, 0.1)], '#33464f', 1.4);
    const c = P([s.volume, s.pressure]);
    kitDot([c[0], c[1], c[2] + 0.01], 0.1, '#24424d');
    label(at(0.95, 0.12), 'V', '#33464f', 11);
    label(at(0.07, 0.86), 'P', '#33464f', 11);
  });
  const Qin = stage ? sim.heatIn : s.heat,
    Qout = stage < 2 ? 0 : sim.heatIn - s.heat,
    J = v => v.toFixed(0) + ' J';
  kitBars([-6.6, 1.35, -1.2], 5, 3.4, {
    title: '吸進來的熱分成兩份',
    max: Math.max(sim.heatIn, ...curve.map(q => Math.abs(q.work))),
    rows: [
      { name: '從熱源吸熱', value: Qin, color: '#c8543f', text: J(Qin) },
      { name: '向冷源放熱', value: Qout, color: '#3f7fb5', text: J(Qout) },
      { name: '目前淨作功', value: s.work, color: '#267b69', text: J(s.work) }
    ],
    caption: '效率上限 1 − Tc/Th = ' + s.efficiency.toFixed(1) + '%'
  });
}
