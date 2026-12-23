'use strict';
// 音叉頻率不變，只改水位：氣柱長到剛好的幾個長度，聲音突然變大；相鄰兩個長度差半個波長。
function drawResonanceColumn(s) {
  const sim = simulation,
    k = sim.displayScale,
    r = sim.tubeR,
    top = sim.H * k,
    water = sim.waterHeight * k,
    foot = 0.15,
    peak = sim.peakGain,
    n = 20,
    air = 26;
  kitBlock(kitFrame([0, 0, 0]), [-0.9, 0.9], [-0.15, foot], [-0.9, 0.9], kitPalette.dark);
  kitVessel([0, foot, 0], r, top - foot, { level: Math.max(0.01, water - foot) }, () => {
    for (let i = 1; i <= air; i++) {
      const X = (params.L * i) / air,
        q = sim.field(X, t),
        y = k * (sim.waterHeight + X + sim.displayGain(params) * q.u),
        f = Math.max(-1, Math.min(1, q.pressure / sim.maxPressure)),
        end = f >= 0 ? [200, 62, 44] : [44, 104, 178],
        rgb = [176, 200, 202].map((v, j) => Math.round(v + (end[j] - v) * Math.abs(f)));
      polygon(
        Array.from({ length: n }, (_, j) => [
          0.86 * r * Math.cos((j * TAU) / n),
          y,
          0.86 * r * Math.sin((j * TAU) / n)
        ]),
        params.showPressure ? 'rgba(' + rgb + ',.55)' : 'rgba(130,170,176,.4)'
      );
    }
  });
  // 連通的水杯：抬高或放低它，管內水面跟著走。
  const cup = 1.75;
  const floorY = Math.max(0, water - 1);
  kitLine(
    [
      [r, foot + 0.15, 0],
      [0.8 * cup, foot + 0.05, 0.05],
      [cup, Math.min(floorY, foot + 0.35), 0.05],
      [cup, floorY, 0.05]
    ],
    '#a5753a',
    5
  );
  kitVessel([cup, Math.max(0, water - 1), 0], 0.42, 1.3, { level: Math.min(1, water) });
  label([cup, water + 0.4, 0], '水杯', '#3f7892', 11);
  // 音叉
  const fork = top + 0.45,
    shake = params.drive ? 0.05 * Math.sin(sim.omega * t) : 0;
  kitGroup([0, fork, 0], () => {
    for (const q of [-1, 1])
      kitCylinder([q * 0.2, fork, 0], [q * (0.2 + shake), fork + 1.3, 0], 0.06, kitPalette.steel, { sides: 10 });
    kitCylinder([-0.2, fork, 0], [0.2, fork, 0], 0.06, kitPalette.steel, { sides: 10 });
    kitCylinder([0.2, fork, 0], [1.3, fork, 0], 0.06, kitPalette.dark, { sides: 10 });
  });
  label([0.1, fork + 1.6, 0], params.drive ? '音叉 ' + params.f + ' Hz' : '音叉已停', '#55656d', 12);
  kitRuler([-r - 0.45, top, 0], 'y', -top + foot, 0, 0.6, { width: 0.32, every: 2, show: v => Math.abs(v / k) });
  if (params.markers) {
    const list = sim.resonances;
    for (const a of list) {
      const y = a.waterHeight * k;
      segment([-r - 0.05, y, 0], [r + 0.05, y, r], '#c79a46', 2.4);
      label([-r - 1.35, y - 0.08, 0], a.L.toFixed(3) + ' m', '#8a6a35', 11, true);
    }
    if (list.length > 1) {
      const [a, b] = list;
      kitDimension(
        [-r - 2.3, a.waterHeight * k, 0],
        [-r - 2.3, b.waterHeight * k, 0],
        [0.12, 0, 0],
        '½λ＝' + (b.L - a.L).toFixed(3) + ' m'
      );
    }
  }
  sphere(point(s), 0.1, kitPalette.red);
  kitGauge(
    [4.2, top + 0.1, -0.4],
    1,
    params.drive ? s.responseGain / peak : 0,
    '管口振動 ' + format(s.responseGain) + ' 倍'
  );
  label([4.2, top + 1.3, -0.4], '聲音大小表', '#24424d', 12);
  kitGraph([2.9, 1, -0.4], 6.4, 4.2, {
    title: '氣柱多長時最響？',
    x: [0, 1.2],
    y: [0, 1.15 * peak],
    xLabel: 'L (m)',
    yLabel: '振動 (倍)',
    curves: [{ points: sim.gainCurve, color: '#3f7fb5' }],
    marks: params.markers ? sim.resonances.map(a => ({ x: a.L, color: '#c79a46', text: '' })) : [],
    dots: [{ x: params.L, y: s.responseGain }],
    caption: '現在 L＝' + params.L.toFixed(3) + ' m；波長 ' + s.wavelength.toFixed(3) + ' m'
  });
}
