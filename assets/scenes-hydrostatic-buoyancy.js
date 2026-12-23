'use strict';
// 浮力來自上下壓力差；它的大小正好等於被擠出去的那些水的重量。
function drawHydrostaticBuoyancy(s) {
  const k = 1.7,
    top = 3,
    bottom = top - k * s.depth,
    tall = k * params.height,
    head = bottom + tall,
    half = 0.43,
    sub = (params.height * s.submergedFraction) / 100,
    spill = 0.09 * sub,
    r = 0.36,
    newton = v => v.toFixed(0) + ' N';
  kitTable([-2, 3.2], [-1.6, 1.6], 0.3, 0, 0.6);
  kitVessel([0, 0.3, 0], 1.35, 2.75, { level: 2.7 }, () => {
    if (params.equilibrium && params.block > params.fluid)
      for (const x of [-0.28, 0.28])
        kitBlock(kitFrame([x, 0, 0]), [-0.07, 0.07], [0.3, bottom], [-0.4, 0.4], '#8c9c9d');
    kitBlock(kitFrame([0, bottom, 0]), [-half, half], [0, tall], [-half, half], '#c08a4b');
    // 上下兩面的水壓：箭頭越長壓力越大
    const len = P => (P * 0.6) / 19300;
    for (const x of [-0.28, 0, 0.28]) {
      if (s.bottomPressure > 0) arrow([x, bottom - len(s.bottomPressure), half], [x, bottom, half], '#2f6f9c', '');
      if (s.topPressure > 0) arrow([x, head + len(s.topPressure), half], [x, head, half], '#2f6f9c', '');
    }
  });
  // 溢水口與接水杯；杯中水的體積和擠出的體積相同
  kitCylinder([1.3, 2.95, 0], [2.15, 2.6, 0], 0.1, '#9fc3cf', { sides: 12 });
  kitVessel([2.35, 0.3, 0], r, 1.5, { level: (spill * k ** 3) / (Math.PI * r * r) });
  label([2.35, 1.95, 0], '溢出 ' + (1000 * spill).toFixed(1) + ' L', '#2f6f9c', 12);
  if (!params.equilibrium) {
    if (s.support >= -1e-9) {
      segment([0, head, 0], [0, head + 0.65, 0], '#59666c', 2.4);
      kitGauge([0, head + 1.2, 0], 0.55, s.support / (1.15 * s.weight), '');
      segment([0, head + 1.8, 0], [0, head + 2.1, 0], '#59666c', 2.4);
      label([0.95, head + 1.15, 0], '秤 ' + newton(s.support), '#24424d', 12);
    } else {
      kitCylinder([0, head, 0], [0, head + 1.1, 0], 0.08, kitPalette.steel, { sides: 10 });
      kitDot([0, head + 1.2, 0], 0.2, '#e0ac84');
      label([0.95, head + 1.15, 0], '手往下壓 ' + newton(-s.support), '#a8432f', 12);
    }
  }
  const scaleF = 1.1 / Math.max(s.weight, s.buoyancy, 1),
    mid = bottom + tall / 2;
  arrow([-0.75, mid, half], [-0.75, mid - s.weight * scaleF, half], '#a8432f', '重力');
  if (s.buoyancy > 0) arrow([-1, mid, half], [-1, mid + s.buoyancy * scaleF, half], '#2f7f63', '浮力');
  const water = spill * params.fluid * 9.81,
    rows = [
      { name: '方塊重力', value: s.weight, color: '#a8432f', text: newton(s.weight) },
      { name: '浮力', value: s.buoyancy, color: '#2f7f63', text: newton(s.buoyancy) },
      { name: '溢出液體重', value: water, color: '#2f6f9c', text: newton(water) }
    ];
  if (Math.abs(s.support) > 0.05)
    rows.push({
      name: s.support < 0 ? '手往下壓' : params.equilibrium ? '底座撐住' : '彈簧秤拉住',
      value: Math.abs(s.support),
      color: '#8a6a35',
      text: newton(Math.abs(s.support))
    });
  kitBars([3.7, 1.1, -0.4], 5.8, 3.8, {
    title: '浮力和誰一樣大？',
    max: Math.max(...rows.map(q => q.value)),
    rows,
    caption:
      '底面 ' +
      (s.bottomPressure / 1000).toFixed(2) +
      ' − 頂面 ' +
      (s.topPressure / 1000).toFixed(2) +
      ' kPa，再乘底面積 0.09 m² ＝ ' +
      s.buoyancy.toFixed(0) +
      ' N'
  });
}
