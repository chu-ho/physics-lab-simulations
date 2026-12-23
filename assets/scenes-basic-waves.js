'use strict';
// 波往前跑，介質只在原地振動：紅色標記的那一顆從頭到尾沒有跟著波走。
function drawBasicWaves(s) {
  const sim = simulation,
    mode = params.mode,
    b = sim.base,
    pts = s.particles,
    x0 = sim.xmin,
    x1 = sim.xmax,
    pos = point(s),
    swing = params.A * (mode === 2 || mode === 3 ? 1 : params.gain),
    bead = x => point({ x, y: b + sim.profile(x, t).u, z: 0 });
  kitSlab([x0 - 0.6, x1 + 0.6], [-1.1, 1.1], 0, '#dfe6e3', '#9aa9ad');
  if (mode === 0) {
    const mine = Math.round(params.track);
    for (const a of pts) {
      const q = (a.y - b) * params.gain;
      kitPerson([a.originX, b - 1.185 + q, 0], {
        size: 0.75,
        yaw: -Math.PI / 2,
        arms: 0.2 + 1.3 * Math.max(0, q / swing),
        color: a.originX === mine ? kitPalette.red : a.originX % 2 ? kitPalette.blue : '#6f93ab'
      });
    }
    kitBlock(kitFrame([0, 0, 0]), [x0 - 0.4, x1 + 0.4], [0, 0.72], [0.42, 0.55], '#b9c6c4');
  } else if (mode === 3) {
    const n = 48,
      top = Array.from({ length: n + 1 }, (_, i) => {
        const x = -6 + (12 * i) / n;
        return [x, b + sim.waterField(x, t).dy];
      });
    kitGroup(
      [0, b - 1, 0],
      () => {
        for (const z of [-0.8, 0.8]) {
          if (z > 0) for (const a of pts) sphere([a.x, a.y, 0], 0.045, a.originY === b ? '#2f7f9c' : '#5f96aa');
          polygon([...top.map(q => [q[0], q[1], z]), [6, 0.5, z], [-6, 0.5, z]], '#6bb0cc40', '#5c9db8');
        }
        for (let i = 0; i < n; i++)
          polygon(
            [
              [...top[i], -0.8],
              [...top[i + 1], -0.8],
              [...top[i + 1], 0.8],
              [...top[i], 0.8]
            ],
            '#8cc8de66'
          );
      },
      true
    );
    for (const d of [0, 0.5, 1, 1.5])
      kitArc([params.track, b - d, 0], params.A * Math.exp((-TAU * d) / params.lambda), 0, TAU, '#c8543f', 1.6);
  } else if (mode === 2) {
    kitSpring([x0, b, 0], [x1, b, 0], {
      r: 0.5,
      turns: 64,
      width: 1.8,
      place: f => (x1 - x0 ? (x0 + f * (x1 - x0) + sim.profile(x0 + f * (x1 - x0), t).u - x0) / (x1 - x0) : 0)
    });
    kitCurve(a => [pos[0], b + 0.52 * Math.cos(a), 0.52 * Math.sin(a)], 0, TAU, kitPalette.red, 4);
    const slope = x => sim.profile(x, t).ux;
    for (let x = x0 + 0.6; x < x1 - 0.5; x += 0.1) {
      const q = slope(x),
        l = slope(x - 0.1),
        r = slope(x + 0.1);
      if (q < l && q <= r) label([x, b + 0.75, 0], '密', '#a8432f', 12, true);
      if (q > l && q >= r) label([x, b + 0.75, 0], '疏', '#3f7fb5', 12, true);
    }
  } else {
    const left = pts.filter(a => a.originX <= 0),
      right = pts.filter(a => a.originX >= 0);
    kitRope(left.map(point), kitPalette.blue, 4);
    if (right.length > 1)
      kitRope(right.map(point), mode >= 6 ? kitPalette.brass : kitPalette.blue, [4, 2, 8][mode - 5] || 4);
    for (let i = 0; i < pts.length; i += x1 > 0 ? 8 : 16) sphere(point(pts[i]), 0.07, '#2c5f80');
    kitCylinder([x0, 0, 0], [x0, b + 1.1, 0], 0.07, kitPalette.steel, { sides: 10 });
    sphere(bead(x0), 0.13, kitPalette.dark);
  }
  if (mode === 4) {
    kitWall(0, [0, b + 1.1], 1);
    label([0.3, b + 1.35, 0], '固定端：繩頭不動', '#55676e', 11);
  }
  if (mode === 5) {
    kitCylinder([0, 0, 0], [0, b + 1.7, 0], 0.07, kitPalette.steel, { sides: 10 });
    const q = bead(0);
    kitCylinder([0, q[1] - 0.08, 0], [0, q[1] + 0.08, 0], 0.17, kitPalette.brass, { sides: 14 });
    label([0, b + 1.95, 0], '自由端：環可上下滑', '#8a6a35', 11);
  }
  if (mode >= 6) {
    segment([0, 0, 0], [0, b + 1, 0], '#87999b', 1.4, true);
    label(
      [4, 0.35, 0],
      (mode === 6 ? '細繩' : '粗繩') + '：波速 ' + s.transmittedSpeed.toFixed(2) + ' m/s',
      '#8a6a35',
      11
    );
    label([-4, 0.35, 0], (mode === 6 ? '粗繩' : '細繩') + '：波速 ' + params.c.toFixed(2) + ' m/s', '#2f6590', 11);
  }
  if (params.components && mode >= 4)
    for (const [key, color] of [
      ['incident', '#c79a46'],
      ['reflected', '#7443ad']
    ])
      kitCurve(x => [x, b + sim.profile(x, t)[key] * params.gain, 0.12], x0, Math.min(0, x1), color, 2, true, 100);
  // 標記的介質點與它走得到的範圍
  if (mode !== 3)
    segment(
      mode === 2 ? [params.track - swing, b - 0.75, 0] : [params.track, b - swing, 0],
      mode === 2 ? [params.track + swing, b - 0.75, 0] : [params.track, b + swing, 0],
      '#c8543f',
      2,
      true
    );
  sphere(pos, 0.13, kitPalette.red);
  label([params.track, mode === 3 ? 0.25 : b - Math.max(0.55, swing) - 0.35, 0], '標記的介質點', '#a8432f', 11);
  // 跟著波峰走的記號
  if (mode < 4) {
    const from = x0 + 0.5,
      lead = (x, q) => (mode === 2 ? -sim.profile(x, q).ux : sim.profile(x, q).u);
    let best = 0,
      crest = null;
    for (let x = mode ? from : x0; x <= (mode ? from + params.lambda : x1); x += 0.08) {
      const v = lead(x, mode ? 0 : t);
      if (v > best) (best = v), (crest = x);
    }
    // 同一個波峰走出畫面後，從左邊換下一個。
    if (mode)
      crest =
        from + ((crest - from + s.phaseSpeed * t) % (params.lambda * Math.floor((x1 - from - 0.4) / params.lambda)));
    if (crest !== null && best > 0.02 * params.A) {
      const y = b + (mode === 0 ? swing + 0.75 : mode === 2 ? 1.25 : swing + 0.55);
      arrow([crest - 0.45, y, 0], [crest + 0.45, y, 0], '#2f7f63', '');
      label([crest, y + 0.2, 0], mode === 2 ? '同一個密部' : '同一個波峰', '#2f7f63', 11);
    }
  }
  const w = Math.min(9, x1 - x0),
    corner = [(x0 + x1 - w) / 2, sim.boardY, -0.6];
  if (mode < 4)
    kitGraph(corner, w, 2.7, {
      title: '標記介質點的位移—時間圖：只在原地來回',
      x: [0, simulation.duration],
      y: [-1.25 * params.A, 1.25 * params.A],
      xLabel: 't (s)',
      yLabel: '位移 (m)',
      curves: [{ points: kitHistory('displacement'), color: '#c8543f' }],
      dots: [{ x: t, y: s.displacement }],
      caption:
        '波形已前進 ' +
        (s.phaseSpeed * t).toFixed(1) +
        ' m；介質點離平衡位置 ' +
        Math.abs(s.displacement).toFixed(2) +
        ' m'
    });
  else {
    const R = s.reflectionCoefficient,
      T = s.transmissionCoefficient,
      row = (name, v, color) => ({
        name,
        value: v,
        color,
        text: (v > 0 ? '+' : '') + (v * params.A).toFixed(3) + ' m'
      }),
      rows = [row('入射', 1, '#b3842f'), row('反射', R, '#7443ad')];
    if (mode >= 6) rows.push(row('透射', T, '#3f7fb5'));
    kitBars(corner, w, 2.7, {
      title: '入射、反射、透射的振幅（負值＝上下顛倒）',
      max: 1.4,
      rows,
      caption:
        (R < 0 ? '反射波倒相' : '反射波不倒相') +
        '；反射能量 ' +
        (100 * s.reflectedEnergyFraction).toFixed(0) +
        '%、透射 ' +
        (100 * s.transmittedEnergyFraction).toFixed(0) +
        '%'
    });
  }
}
