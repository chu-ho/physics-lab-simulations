'use strict';

const pvPathColors = ['#238479', '#a25b29'];

// 兩條路到同一終點：作的功不同、吸的熱不同，內能變化卻相同。
function drawPVPath(state) {
  const K = 0.42,
    base = 0.5,
    r = 0.62,
    later = simulation.sample(Math.min(simulation.duration, t + 1e-3)),
    earlier = simulation.sample(Math.max(0, t - 1e-3));
  kitSlab([-2.1, 2.1], [-1, 1], 0, '#c9d2cf', '#8b9a98');
  kitFlush();
  [state.left, state.right].forEach((gas, i) => {
    const x = i ? 1.05 : -1.05,
      color = pvPathColors[i],
      side = i ? 'right' : 'left',
      flow = later[side].heat - earlier[side].heat,
      y = base + K * gas.v,
      hot = kitHeat((gas.temperature - 100) / 1100);
    // 底座：吸熱時是加熱板，放熱時是冰塊
    kitCylinder([x, 0, 0], [x, base, 0], 0.8, Math.abs(flow) < 1e-9 ? '#7d8c92' : flow > 0 ? '#d0603f' : '#6fa9d6', {
      sides: 26
    });
    kitVessel([x, base, 0], r, K * 5 + 0.35, { level: K * gas.v, liquid: hot }, () => {
      kitCylinder([x, y, 0], [x, y + 0.1, 0], 0.96 * r, color, { sides: 26 });
      kitCylinder([x, y + 0.1, 0], [x, y + 0.1 + (0.5 * gas.p) / 250, 0], 0.4 * r, kitPalette.brass, { sides: 20 });
    });
    label(
      [x, base + K * 5 + 0.5, 0],
      i === 0 ? 'A 等壓先行' : params.isothermal ? 'B 等溫先行' : 'B 等容先行',
      color,
      13
    );
    label([x, base + 0.45 * K * gas.v, r], gas.v.toFixed(2) + ' L，' + gas.p.toFixed(0) + ' kPa', '#24424d', 11);
    if (Math.abs(flow) > 1e-9)
      label([x, 0.1, 0.85], flow > 0 ? '正在吸熱' : '正在放熱', flow > 0 ? '#a8432f' : '#2b6aa0', 11);
  });
  const { v0, v1, p0, p1 } = params,
    route = path =>
      kitHistory(q => [q[path].v, q[path].p])
        .map(q => q[1])
        .concat([[state[path].v, state[path].p]]),
    top = 1.15 * Math.max(...simulation.positionPlot.curves.flat().map(q => q.p));
  kitGraph([2.5, 2, -0.5], 4.4, 2.5, {
    title: 'P–V 圖：曲線下的面積就是功',
    x: [0, 5.4],
    y: [0, top],
    xLabel: 'V (L)',
    yLabel: 'P (kPa)',
    curves: [
      ...simulation.positionPlot.curves.map((c, i) => ({
        points: c.map(q => [q.v, q.p]),
        color: pvPathColors[i] + '70',
        width: 1.6,
        dashed: true,
        fill: pvPathColors[i] + '1c'
      })),
      { points: route('left'), color: pvPathColors[0], width: 3 },
      { points: route('right'), color: pvPathColors[1], width: 3 }
    ],
    dots: [
      { x: v0, y: p0, color: '#5a6a70', r: 0.02 },
      { x: v1, y: p1, color: '#5a6a70', r: 0.02 },
      { x: state.left.v, y: state.left.p, color: pvPathColors[0], r: 0.034 },
      { x: state.right.v, y: state.right.p, color: pvPathColors[1] }
    ]
  });
  const J = v => (Math.abs(v) < 0.5 ? 0 : v).toFixed(0) + ' J',
    most = Math.max(
      1,
      ...plotSamples.flatMap(q => [q.heatA, q.heatB, q.workA, q.workB, q.deltaU, q.deltaUB].map(Math.abs))
    ),
    row = (name, value, color) => ({ name, value: value || -1e-6, color, text: J(value) });
  kitBars([2.5, 0, -0.5], 4.4, 1.75, {
    title: '',
    max: most,
    rows: [
      row('A 的功 W', state.left.work, pvPathColors[0]),
      row('B 的功 W', state.right.work, pvPathColors[1]),
      row('A 的 ΔU', state.left.deltaU, pvPathColors[0]),
      row('B 的 ΔU', state.right.deltaU, pvPathColors[1])
    ],
    caption: '吸熱 Q = ΔU + W：A ' + J(state.left.heat) + '，B ' + J(state.right.heat)
  });
}

function drawPVPathPlot(g, w, h, diagram, state) {
  const points = diagram.curves.flat();
  const maxV = Math.max(...points.map(point => point.v));
  const maxP = Math.max(...points.map(point => point.p));
  const left = 45,
    right = Math.max(left + 1, w - 13),
    top = 22,
    bottom = Math.max(top + 1, h - 20);
  const x = v => left + ((right - left) * v) / (1.08 * maxV);
  const y = p => bottom - ((bottom - top) * p) / (1.08 * maxP);
  $('plotLabel').textContent = '壓力 P 對體積 V';
  $('plotScope').textContent = '● 目前　陰影：去程｜功｜';
  $('plot').setAttribute(
    'aria-label',
    'P–V 路徑圖。A 目前 ' +
      state.left.v.toFixed(2) +
      ' L、' +
      state.left.p.toFixed(2) +
      ' kPa。B 目前 ' +
      state.right.v.toFixed(2) +
      ' L、' +
      state.right.p.toFixed(2) +
      ' kPa。'
  );
  g.font = '10px system-ui';
  g.textAlign = 'left';
  g.fillStyle = '#c1d1d7';
  g.fillText('P / kPa', 5, top - 7);
  g.fillText(maxP.toFixed(0), 5, y(maxP) + 3);
  g.fillText('0', left - 9, bottom + 12);
  g.textAlign = 'right';
  g.fillText(maxV.toFixed(1) + ' L', x(maxV), bottom + 13);
  g.beginPath();
  g.moveTo(left, top);
  g.lineTo(left, bottom);
  g.lineTo(right, bottom);
  g.strokeStyle = '#647c87';
  g.lineWidth = 1;
  g.stroke();

  const ink = ['#8ee0c0', '#ffb36b'];
  diagram.curves.forEach((curve, i) => {
    g.fillStyle = ink[i] + '24';
    g.beginPath();
    g.moveTo(x(curve[0].v), bottom);
    curve.forEach(({ v, p }) => g.lineTo(x(v), y(p)));
    g.lineTo(x(curve.at(-1).v), bottom);
    g.closePath();
    g.fill();
    g.beginPath();
    curve.forEach(({ v, p }, j) => (j ? g.lineTo(x(v), y(p)) : g.moveTo(x(v), y(p))));
    g.strokeStyle = ink[i];
    g.lineWidth = 1.7;
    g.setLineDash(i ? [5, 3] : []);
    g.stroke();
    g.setLineDash([]);
    g.fillStyle = ink[i];
    g.textAlign = 'left';
    g.fillText(i ? 'B ┄' : 'A ─', left + i * 52, top - 7);
  });
  [state.left, state.right].forEach(({ v, p }, i) => {
    g.strokeStyle = ink[i];
    g.lineWidth = 1.7;
    g.beginPath();
    g.arc(x(v), y(p), i ? 4 : 7, 0, 2 * Math.PI);
    g.stroke();
  });
}
