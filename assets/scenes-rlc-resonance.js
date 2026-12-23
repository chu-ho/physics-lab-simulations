'use strict';
// 串聯 RLC：左邊實物電路，右上共振曲線，右下轉動的電壓相量（投影到鉛直軸就是瞬時值）。
function drawRlcResonance(s) {
  const p = params,
    z = 0.22,
    at = (x, y) => [x, y, z],
    top = 3.6,
    low = 0.9,
    peak = s.rms * Math.SQRT2,
    w = TAU * p.frequency,
    XL = w * p.inductance * 1e-3,
    XC = 1 / (w * p.capacitance * 1e-6),
    phase = (s.phaseDeg * Math.PI) / 180,
    turn = (TAU * t) / 3,
    rmsAt = simulation.positionPlot.series[0].value,
    best = rmsAt(s.resonance),
    ink = '#8a5a34';
  kitBlock(kitFrame([0, 0, 0]), [-7, -0.3], [0.1, 5.1], [-0.25, 0], '#e6dcc4');
  kitFlush();
  const wire = pts =>
    kitRope(
      pts.map(q => at(...q)),
      ink,
      3
    );
  wire([
    [-6.4, 1.75],
    [-6.4, low],
    [-0.9, low],
    [-0.9, top],
    [-1.4, top]
  ]);
  wire([
    [-6.4, 2.75],
    [-6.4, top],
    [-5.9, top]
  ]);
  wire([
    [-4.8, top],
    [-4.3, top]
  ]);
  wire([
    [-2.9, top],
    [-2.1, top]
  ]);
  // 交流電源
  kitGroup(at(-6.4, 2.25), () =>
    kitCylinder([-6.4, 2.25, 0], [-6.4, 2.25, z + 0.1], 0.5, '#6b7f88', { sides: 24, capColor: '#eef2ee' })
  );
  kitCurve(q => [-6.4 + 0.32 * q, 2.25 + 0.2 * Math.sin(q * Math.PI), z + 0.12], -1, 1, '#33464f', 2, false, 24);
  kitResistor(at(-5.9, top), at(-4.8, top), 0.2, (0.9 * s.rms * s.rms) / (best * best));
  kitGroup(at(-3.6, top), () => kitCylinder(at(-4.25, top), at(-2.95, top), 0.2, '#8b979c', { sides: 14 }));
  kitCoil(at(-3.6, top), [1, 0, 0], 0.3, 1.3, 9, '#c1773c', 2.6, 18);
  for (const x of [-1.95, -1.55])
    kitGroup(at(x, top), () => kitBlock(kitFrame(at(x, top)), [-0.05, 0.05], [-0.45, 0.45], [-0.25, 0.25], '#8fa9bd'));
  const load = (p.voltage && (s.voltageC / Math.max(1e-9, peak * XC)) * 4) || 0;
  for (let i = 0; i < Math.round(Math.abs(load)); i++)
    for (const side of [-1, 1]) kitCharge([-1.75 + side * 0.28, top + 0.24 * (i - 1.5), z + 0.25], -side * load, 0.07);
  const tones = { R: '#b0572f', L: '#2f7a5c', C: '#3b6fa8' };
  label(at(-5.35, top + 0.62), 'R ' + s.voltageR.toFixed(1) + ' V', tones.R, 12);
  label(at(-3.6, top + 0.62), 'L ' + s.voltageL.toFixed(1) + ' V', tones.L, 12);
  label(at(-1.75, top + 0.62), 'C ' + s.voltageC.toFixed(1) + ' V', tones.C, 12);
  kitFlow(
    [at(-6.4, low), at(-6.4, top), at(-0.9, top), at(-0.9, low), at(-6.4, low)],
    ((-0.9 * s.rms) / best) * Math.cos(turn - phase)
  );
  kitBulb([-3.6, 1.55, 0.35], 0.32, (s.rms / best) ** 2);
  label([-3.6, 2.2, 0.35], '燈泡：電流 ' + (s.rms * 1000).toFixed(0) + ' mA（有效值）', '#24424d', 12);
  label(at(-3.6, 0.35), p.frequency + ' Hz，畫面放慢成 3 秒一週', '#5d6f76', 11, true);
  kitGraph([0.2, 2.75, 0], 5.8, 3, {
    title: '共振曲線：電流有效值對頻率',
    x: [20, 600],
    y: [0, best * 1.15],
    xLabel: 'Hz',
    yLabel: 'A',
    curves: [{ f: rmsAt, color: '#d0762f', width: 2.8, steps: 200 }],
    marks: [{ x: s.resonance, color: '#1f7a5c', text: '共振 ' + s.resonance.toFixed(0) + ' Hz' }],
    dots: [{ x: p.frequency, y: s.rms, color: '#c6463a', r: 0.036 }],
    caption: '阻抗 ' + (p.voltage / peak).toFixed(1) + ' Ω　相位差 ' + s.phaseDeg.toFixed(0) + '°'
  });
  // 相量：電阻與電流同相，電感超前 90°，電容落後 90°。
  const VR = peak * p.resistance,
    VL = peak * XL,
    VC = peak * XC,
    most = Math.max(VR, VL, VC, p.voltage);
  kitBoard([0.2, -0.35, 0], 5.8, 2.95, '電壓相量（峰值）', q => {
    const c = [0.3, 0.44],
      u = 0.36 / most,
      a = turn - phase,
      tip = (len, ang, from = c) => [
        from[0] + len * u * Math.cos(ang) * (2.95 / 5.8),
        from[1] + len * u * Math.sin(ang)
      ],
      draw = (from, to, color, width) => {
        kitLine([q(...from), q(...to)], color, width);
        kitDot(q(...to), 0.06, color);
      };
    kitLine(
      Array.from({ length: 41 }, (_, i) => q(...tip(p.voltage, (i * TAU) / 40))),
      '#c3ccc9',
      1
    );
    draw(c, tip(VR, a), tones.R, 3.4);
    draw(c, tip(VL, a + Math.PI / 2), tones.L, 3.4);
    draw(c, tip(VC, a - Math.PI / 2), tones.C, 3.4);
    draw(c, tip(p.voltage, turn), '#24424d', 2.6);
    [
      ['電源 ' + p.voltage.toFixed(1) + ' V', '#24424d'],
      ['電阻 ' + VR.toFixed(1) + ' V', tones.R],
      ['電感 ' + VL.toFixed(1) + ' V', tones.L],
      ['電容 ' + VC.toFixed(1) + ' V', tones.C]
    ].forEach(([text, color], i) => label(q(0.76, 0.72 - 0.17 * i), text, color, 12));
  });
}
