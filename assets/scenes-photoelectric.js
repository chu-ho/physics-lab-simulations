'use strict';
// 光電管：單一光子的能量先付逸出功，剩下的才是電子的動能。
function drawPhotoelectric(s) {
  const p = params,
    y = 1.7,
    cathode = -1.8,
    anode = 1.8,
    nm = 299792.458 / p.frequency,
    beam = kitLightColor(nm),
    lamp = [1.5, 4.9, 1.4],
    spot = [cathode + 0.1, y, 0],
    gas = '#8fb9c6',
    kT = 0.2,
    rim = (x, r) =>
      Array.from({ length: 25 }, (_, i) => [x, y + r * Math.cos((i * TAU) / 24), r * Math.sin((i * TAU) / 24)]);
  // 玻璃管
  for (let i = 0; i < 24; i++) {
    const a = rim(-2.5, 1.3),
      b = rim(2.5, 1.3);
    polygon([a[i], a[i + 1], b[i + 1], b[i]], gas + '1e');
  }
  for (const x of [-2.5, 2.5]) kitLine(rim(x, 1.3), '#6d8c98', 1.6);
  // 弧形光陰極與收集極
  kitGroup([cathode, y, 0], () => {
    for (let i = 0; i < 10; i++) {
      const v = (k, h) => {
        const a = -0.9 + (1.8 * k) / 10;
        return [cathode + 0.28 - 0.5 * Math.cos(a), y + h, 0.95 * Math.sin(a)];
      };
      kitFace([v(i, -0.85), v(i + 1, -0.85), v(i + 1, 0.85), v(i, 0.85)], '#c08a55', false, true);
    }
  });
  kitGroup([anode, y, 0], () => kitBlock(kitFrame([anode, y, 0]), [0, 0.09], [-0.6, 0.6], [-0.55, 0.55], '#93a5ad'));
  label([cathode, y + 1.55, 0], '光陰極', '#7a4a2b', 12);
  label([anode, y + 1.55, 0], '收集極', '#3c5b67', 12);
  // 光源
  const aim = norm(vector(spot, lamp));
  kitGroup(lamp, () => {
    const back = lamp.map((v, i) => v - aim[i] * 0.8);
    kitCylinder(back, lamp, 0.22, kitPalette.dark, { r2: 0.38, capColor: s.incidentRate ? beam : '#6d7a80' });
  });
  label(
    [lamp[0] + 0.2, lamp[1] + 0.65, lamp[2]],
    nm < 380
      ? '紫外光 ' + nm.toFixed(0) + ' nm'
      : nm > 750
        ? '紅外光 ' + nm.toFixed(0) + ' nm'
        : '可見光 ' + nm.toFixed(0) + ' nm',
    '#4b4668',
    12
  );
  const photons = Math.min(12, Math.ceil(s.incidentRate * 0.8));
  for (let i = 0; i < photons; i++) {
    const f = (t * 0.9 + i / photons) % 1,
      off = [0, 0.3 * Math.sin(i * 2.4), 0.45 * Math.cos(i * 2.4)];
    kitPhoton(
      lamp.map((v, j) => v + (spot[j] + off[j] - v) * (0.12 + 0.88 * f)),
      aim,
      0.42,
      beam,
      Math.max(2, Math.min(6, Math.round(p.frequency / 300))),
      0.07
    );
  }
  // 電子：動能均勻分布，遏止電壓夠大時會被拉回。
  const electrons = Math.min(16, Math.ceil(s.emittedRate * 4));
  for (let i = 0; i < electrons; i++) {
    const energy = s.maxEnergy * ((i + 0.5) / electrons),
      speed = Math.sqrt(energy),
      arrives = energy > s.voltage,
      flight = arrives ? 2 / (speed + Math.sqrt(energy - s.voltage)) : (4 * speed) / s.voltage,
      age = flight * ((t * (0.65 + 0.2 * speed) + i * 0.618) % 1),
      f = Math.max(0, Math.min(1, speed * age - (s.voltage * age * age) / 4));
    kitCharge(
      [cathode + 0.12 + f * (anode - cathode - 0.2), y - 0.5 + 0.25 * (i % 5), -0.45 + 0.3 * (Math.floor(i / 5) % 4)],
      -1,
      0.085
    );
  }
  // 外電路：遏止電壓為正時，收集極接負極。
  const base = -0.55;
  kitRope(
    [
      [cathode, y - 0.85, 0],
      [cathode, base, 0],
      [-0.7, base, 0]
    ],
    '#8a4638',
    2.6
  );
  kitRope(
    [
      [0.7, base, 0],
      [anode, base, 0],
      [anode, y - 0.6, 0]
    ],
    '#34577d',
    2.6
  );
  if (Math.abs(s.voltage) > 0.02) kitBattery([0, base, 0], 0.62, 0.24, s.voltage > 0 ? -1 : 1);
  else
    kitRope(
      [
        [-0.7, base, 0],
        [0.7, base, 0]
      ],
      '#46565e',
      2.6
    );
  label(
    [0, base - 0.75, 0],
    s.voltage > 0.02
      ? '遏止電壓 ' + s.voltage.toFixed(2) + ' V：把電子推回'
      : s.voltage < -0.02
        ? '加速電壓 ' + (-s.voltage).toFixed(2) + ' V'
        : '未加電壓',
    '#24424d',
    12
  );
  const most = Math.max(kT, s.emittedRate * 1.602);
  kitGauge([anode, 0.15, 0.2], 0.42, s.current / most, s.current.toFixed(2) + ' μA');
  // 能量帳：光子能量 ＝ 逸出功 ＋ 最大動能
  const top = Math.max(s.photonEnergy, p.workFunction) * 1.12;
  kitBoard([3.2, 1.75, -0.8], 5, 3.5, '一個光子的能量怎麼用', at => {
    const H = v => 0.14 + (0.68 * v) / top,
      bar = (u, from, to, color, text) => {
        if (to - from < 1e-6) return;
        polygon([at(u, H(from)), at(u + 0.2, H(from)), at(u + 0.2, H(to)), at(u, H(to))], color, kitShade(color, 0.7));
        label(at(u + 0.1, (H(from) + H(to)) / 2 - 0.03), text, '#ffffff', 11);
      };
    bar(0.12, 0, s.photonEnergy, beam, s.photonEnergy.toFixed(2) + ' eV');
    bar(0.5, 0, p.workFunction, '#a77747', '逸出功 ' + p.workFunction.toFixed(2));
    if (s.maxEnergy > 0)
      bar(0.5, p.workFunction, p.workFunction + s.maxEnergy, '#2f7a5c', '動能 ' + s.maxEnergy.toFixed(2));
    kitLine([at(0.08, H(s.photonEnergy)), at(0.92, H(s.photonEnergy))], '#46565e', 1.4, true);
    kitLine([at(0.06, H(0)), at(0.94, H(0))], '#33464f', 1.6);
    label(at(0.22, 0.02), '光子', '#4b4668', 11);
    label(at(0.62, 0.02), s.maxEnergy > 0 ? '電子' : '付不起逸出功：沒有電子', '#24424d', 11);
  });
  const curve = simulation.positionPlot.series[0].value;
  kitGraph([3.2, -1.7, -0.8], 5, 3.15, {
    title: '光電流對電壓',
    x: [-2, 8],
    y: [0, most * 1.15],
    xLabel: '遏止電壓 V',
    yLabel: 'μA',
    curves: [{ f: curve, color: '#3b6fa8', width: 2.6, steps: 100 }],
    marks:
      s.maxEnergy > 0
        ? [{ x: s.stoppingVoltage, color: '#c6463a', text: '截止 ' + s.stoppingVoltage.toFixed(2) + ' V' }]
        : [],
    dots: [{ x: s.voltage, y: s.current }]
  });
}
