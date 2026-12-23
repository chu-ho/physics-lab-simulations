'use strict';
// 示教板上的電路：導線顏色代表電位（紅高藍低），小球代表流動的電荷，電阻越亮代表發熱越快。
function drawCircuitRC(s) {
  const p = params,
    parallel = p.mode === 1,
    rc = p.mode >= 2,
    drain = p.mode === 3,
    z = 0.22,
    top = 3.8,
    low = 0.9,
    at = (x, y) => [x, y, z],
    volts = f => kitHeat(p.voltage ? Math.max(0, Math.min(1, f / p.voltage)) : 0),
    wire = (pts, f) =>
      kitRope(
        pts.map(q => at(...q)),
        volts(f),
        3.4
      ),
    peak = Math.max(1e-9, ...plotSamples.map(q => Math.abs(q.current))),
    pace = 1 / Math.max(1, peak / 2),
    // 已流過的電量決定小球位置：電流大走得快，電流為 0 就停住。
    moved = i => (rc ? s.charge - plotState(0).charge : i * t) * pace,
    live = p.closed > 0,
    source = drain ? s.nodeVoltage : p.voltage,
    after = live ? source : 0;
  kitBlock(kitFrame([0, 0, 0]), [-4.6, 4.6], [0.1, 5.2], [-0.25, 0], '#e6dcc4');
  kitFlush();
  label(
    [0, 4.75, 0.1],
    ['串聯', '並聯', '電容充電', '電容放電'][p.mode] + (live ? '' : '（開關斷開，沒有電流）'),
    '#24424d',
    14
  );
  const resistor = (x, y, name, v, i, ohm) => {
    kitResistor(
      at(x - 0.6, y),
      at(x + 0.6, y),
      0.19,
      live ? Math.min(1, (v * i) / Math.max(1e-9, peak * p.voltage)) : 0
    );
    label(at(x, y + 0.42), name + ' = ' + ohm + ' Ω', '#6b4a33', 12);
    label(at(x, y - 0.55), v.toFixed(2) + ' V　' + i.toFixed(2) + ' A', '#24424d', 12);
  };
  // 左側電源（放電時換成導線）與開關
  if (drain)
    wire(
      [
        [-3.9, low],
        [-3.9, top],
        [-3.1, top]
      ],
      0
    );
  else {
    wire(
      [
        [-3.9, low],
        [-3.9, 1.7]
      ],
      0
    );
    wire(
      [
        [-3.9, 2.9],
        [-3.9, top],
        [-3.1, top]
      ],
      p.voltage
    );
    kitGroup(at(-3.9, 2.3), () => {
      kitCylinder(at(-3.9, 1.7), at(-3.9, 2.5), 0.3, '#4d5b63');
      kitCylinder(at(-3.9, 2.5), at(-3.9, 2.85), 0.3, kitPalette.brass);
      kitCylinder(at(-3.9, 2.85), at(-3.9, 2.95), 0.12, kitPalette.steel);
    });
    label(at(-3.05, 2.25), p.voltage + ' V', '#8a4638', 13);
  }
  const lead = drain ? 0 : p.voltage;
  kitRope([at(-3.1, top), live ? at(-2.4, top) : at(-2.55, top + 0.5)], '#46565e', 4);
  for (const x of [-3.1, -2.4]) sphere(at(x, top), 0.09, kitPalette.brass);
  let loop;
  if (parallel) {
    const y2 = 2.35;
    wire(
      [
        [-2.4, top],
        [-1.6, top],
        [0.2, top]
      ],
      after
    );
    wire(
      [
        [-1.6, top],
        [-1.6, y2],
        [0.2, y2]
      ],
      after
    );
    wire(
      [
        [1.4, top],
        [3.9, top],
        [3.9, low],
        [-3.9, low]
      ],
      0
    );
    wire(
      [
        [1.4, y2],
        [3.9, y2]
      ],
      0
    );
    resistor(0.8, top, 'R₁', s.v1, s.i1, p.r1);
    resistor(0.8, y2, 'R₂', s.v2, s.i2, p.r2);
    if (live) {
      kitFlow([at(-1.6, top), at(3.9, top)], moved(s.i1));
      kitFlow([at(-1.6, y2), at(3.9, y2)], moved(s.i2));
      kitFlow([at(3.9, low), at(-3.9, low)], moved(s.current));
    }
  } else if (rc) {
    wire(
      [
        [-2.4, top],
        [-0.9, top]
      ],
      live ? lead : s.nodeVoltage
    );
    wire(
      [
        [0.3, top],
        [3.9, top],
        [3.9, 2.55]
      ],
      s.nodeVoltage
    );
    wire(
      [
        [3.9, 2.15],
        [3.9, low],
        [-3.9, low]
      ],
      0
    );
    resistor(-0.3, top, 'R₁', Math.abs(s.v1), Math.abs(s.i1), p.r1);
    const full = (p.cMilli / 1000) * p.voltage,
      n = Math.round((7 * s.charge) / Math.max(1e-9, full));
    for (const [y, sign] of [
      [2.55, 1],
      [2.15, -1]
    ]) {
      kitGroup(at(3.9, y), () =>
        kitBlock(kitFrame([3.9, y, z]), [-0.65, 0.65], [-0.05, 0.05], [-0.2, 0.3], sign > 0 ? '#d98c6c' : '#7ba6cc')
      );
      for (let i = 0; i < n; i++) kitCharge([3.9 + 1.1 * ((i + 0.5) / n - 0.5), y + sign * 0.13, z + 0.3], sign, 0.075);
    }
    label(at(2.5, 2.3), 'C = ' + p.cMilli + ' mF', '#6b4a33', 12);
    label(at(2.5, 1.85), 'V꜀ = ' + s.nodeVoltage.toFixed(2) + ' V', '#24424d', 13);
    loop = [at(3.9, 2.15), at(3.9, low), at(-3.9, low), at(-3.9, top), at(3.9, top), at(3.9, 2.55)];
  } else {
    wire(
      [
        [-2.4, top],
        [-1.7, top]
      ],
      after
    );
    wire(
      [
        [-0.5, top],
        [1.3, top]
      ],
      live ? s.v2 : 0
    );
    wire(
      [
        [2.5, top],
        [3.9, top],
        [3.9, low],
        [-3.9, low]
      ],
      0
    );
    resistor(-1.1, top, 'R₁', s.v1, s.i1, p.r1);
    resistor(1.9, top, 'R₂', s.v2, s.i2, p.r2);
    loop = [at(-3.9, low), at(-3.9, top), at(3.9, top), at(3.9, low), at(-3.9, low)];
  }
  if (loop && live) kitFlow(loop, moved(s.current));
  kitGauge(at(0, low), 0.48, Math.abs(s.current) / peak, '');
  label(at(0, 1.55), '總電流 ' + Math.abs(s.current).toFixed(2) + ' A', '#24424d', 12);
  const corner = [5, 0.6, -0.1];
  if (rc) {
    const T = simulation.duration,
      v0 = plotState(0).nodeVoltage,
      goal = live ? (drain ? 0 : p.voltage) : v0,
      tau = s.tau,
      curve = u => goal + (v0 - goal) * Math.exp(-u / tau),
      flow = u => (live ? Math.exp(-u / tau) * p.voltage : 0);
    kitGraph(corner, 5, 4.2, {
      title: '電容電壓（藍）與電流大小（橘）',
      x: [0, T],
      y: [0, p.voltage * 1.12],
      xLabel: 's',
      yLabel: 'V',
      curves: [
        { f: curve, color: '#a9c1d6', dashed: true, width: 1.6 },
        { f: curve, from: 0, to: Math.max(1e-6, t), color: '#3b6fa8', width: 3 },
        { f: flow, from: 0, to: Math.max(1e-6, t), color: '#d0762f', width: 2.4 }
      ],
      marks: [1, 2, 3].map(k => ({ x: k * tau, color: '#8c9a9f', text: k + 'τ' })),
      dots: [
        { x: t, y: s.nodeVoltage, color: '#3b6fa8' },
        { x: t, y: flow(t), color: '#d0762f' }
      ],
      caption: 'τ = RC = ' + tau.toFixed(2) + ' s　儲能 ' + s.stored.toFixed(2) + ' J'
    });
  } else {
    const amp = Math.max(1e-9, s.current),
      row = (name, value, max, unit, color) => ({
        name,
        value: value / max,
        color,
        text: value.toFixed(2) + ' ' + unit
      });
    kitBars(corner, 5, 4.2, {
      title: parallel ? '並聯：電壓相同，電流相加' : '串聯：電流相同，電壓相加',
      max: 1,
      rows: [
        row('R₁ 電壓', s.v1, p.voltage, 'V', '#b0572f'),
        row('R₂ 電壓', s.v2, p.voltage, 'V', '#b0572f'),
        row('R₁ 電流', s.i1, amp, 'A', '#2f7a5c'),
        row('R₂ 電流', s.i2, amp, 'A', '#2f7a5c')
      ],
      caption: '等效電阻 ' + s.equivalent.toFixed(2) + ' Ω'
    });
  }
}
