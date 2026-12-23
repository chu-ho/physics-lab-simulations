'use strict';
// 日地運動：地軸方向整年不變，所以北半球半年偏向太陽、半年偏離太陽。觀測地放在東經 121°。
function drawSunEarth(s) {
  const sim = simulation,
    p = params,
    q = sim.geometry(t),
    r = sim.r,
    YEAR = 365.2422,
    c = p.view ? [0, 0, 0] : q.center,
    add = (a, b) => a.map((v, j) => v + b[j]),
    mul = (a, k) => a.map(v => v * k),
    spot = n => add(c, mul(n, r)),
    paint = (lat, lon) => kitEarthColor(lat, ((((lon + 121 + 180) % 360) + 360) % 360) - 180),
    place = day => {
      const a = Math.PI / 2 + (TAU * day) / YEAR;
      return [sim.R * Math.cos(a), 0, -sim.R * Math.sin(a)];
    };
  if (!p.view) {
    kitReserve([0, 0, 0], [sim.R + r, -1.4, 1.9], 13);
    kitLine(
      Array.from({ length: 97 }, (_, i) => place((YEAR * i) / 96)),
      '#8d9ea3',
      1.6
    );
    const go = [0.06, 0.31, 0.56, 0.81];
    for (const f of go) arrow(place(YEAR * f), place(YEAR * (f + 0.012)), '#8d9ea3', '');
    kitGlow([0, 0, 0], 2.6, '255,205,96', 0.8);
    sphere([0, 0, 0], 0.72, '#f6c34a');
    label([0, 1, 0], '太陽', '#8a6420', 12);
    // 四個節氣位置的地球：地軸都指向同一個方向。
    [
      ['春分', 0],
      ['夏至', 1],
      ['秋分', 2],
      ['冬至', 3]
    ].forEach(([name, k]) => {
      const o = place((YEAR * k) / 4),
        gap = Math.abs(((q.day / YEAR - k / 4 + 2.5) % 1) - 0.5) * YEAR;
      if (gap > 24) {
        kitGlobe(o, 0.5, { north: sim.axis, prime: sim.e1, light: norm(mul(o, -1)), paint, rows: 9 });
        if (p.guides) segment(add(o, mul(sim.axis, -0.85)), add(o, mul(sim.axis, 0.85)), '#b9713d', 1.8);
      }
      label([o[0], -1.15, o[2]], name, '#33464f', 12);
    });
  }
  kitGlobe(c, r, { north: sim.axis, prime: q.normal(0, 0), light: q.sun, paint });
  // 觀測緯度圈：白天段亮黃、夜晚段深藍，兩段長度比就是晝夜長短。
  const lat = (p.latitude * Math.PI) / 180,
    look = vector(eye, c),
    seen = n => dot(n, look) > r;
  for (let i = 0; i < 72; i++) {
    const a = q.normal(lat, (i * TAU) / 72),
      b = q.normal(lat, ((i + 1) * TAU) / 72);
    if (seen(a)) segment(spot(mul(a, 1.01)), spot(mul(b, 1.01)), dot(a, q.sun) > 0 ? '#ffd23f' : '#23315c', 3.4);
    if (p.guides) {
      const e = q.normal(0, (i * TAU) / 72),
        f = q.normal(0, ((i + 1) * TAU) / 72);
      if (seen(e)) segment(spot(mul(e, 1.005)), spot(mul(f, 1.005)), '#e8edf0', 1);
    }
  }
  if (p.guides) {
    for (const k of [-1, 1]) segment(add(c, mul(sim.axis, k * r)), add(c, mul(sim.axis, k * r * 1.5)), '#b9713d', 3);
    label(add(c, mul(sim.axis, r * 1.72)), '北極', '#8a4f26', 11);
    if (p.view) {
      segment([0, -r * 1.5, 0], [0, r * 1.5, 0], '#7d8f98', 1.2, true);
      label([0, -r * 1.75, 0], '軌道面的垂直線　地軸傾角 ' + p.tilt + '°', '#4f6067', 11);
    }
  }
  // 晝夜界線：與日光方向垂直的大圓。
  const u = [-q.sun[2], 0, q.sun[0]];
  for (let i = 0; i < 72; i++) {
    const n = k => [u[0] * Math.cos((k * TAU) / 72), Math.sin((k * TAU) / 72), u[2] * Math.cos((k * TAU) / 72)];
    if (seen(n(i))) segment(spot(mul(n(i), 1.006)), spot(mul(n(i + 1), 1.006)), '#f1d58a', 1.6);
  }
  const mark = spot(mul(q.observer, 1.03));
  if (seen(q.observer)) sphere(mark, 0.085, '#e0407a');
  label(
    add(c, [0, r + 0.75, 0]),
    '觀測地 ' +
      Math.abs(p.latitude) +
      '°' +
      (p.latitude < 0 ? 'S' : 'N') +
      '：' +
      (s.lit ? '白天' : '夜晚') +
      '　太陽高度 ' +
      (Math.round(s.altitude) || 0) +
      '°',
    '#24424d',
    12
  );
  for (const y of [-0.7, 0, 0.7]) {
    const o = add(c, [0, y, 0]);
    arrow(add(o, mul(q.sun, 2.2)), add(o, mul(q.sun, 1.25)), '#d9a62e', '');
  }
  const light = sim.positionPlot.series[0].value;
  kitInset(
    p.latitude + '° 的白晝長度',
    (at, w) => {
      const X = d => 0.12 + (0.84 * d) / YEAR,
        Y = h => 0.17 + (0.62 * h) / 24;
      ctx.fillStyle = '#ffe9a6';
      ctx.beginPath();
      ctx.moveTo(...at(X(0), Y(0)));
      for (let i = 0; i <= 60; i++) ctx.lineTo(...at(X((YEAR * i) / 60), Y(light((YEAR * i) / 60))));
      ctx.lineTo(...at(X(YEAR), Y(0)));
      ctx.fill();
      kitStroke([at(X(0), Y(12)), at(X(YEAR), Y(12))], '#8c9a9f', 1, true);
      kitStroke([at(X(0), Y(24)), at(X(0), Y(0)), at(X(YEAR), Y(0))], '#33464f');
      kitStroke(
        Array.from({ length: 61 }, (_, i) => at(X((YEAR * i) / 60), Y(light((YEAR * i) / 60)))),
        '#c98a1c',
        2.4
      );
      const [x, y] = at(X(s.day), Y(s.daylight));
      ctx.fillStyle = '#c6463a';
      ctx.beginPath();
      ctx.arc(x, y, 5, 0, TAU);
      ctx.fill();
      ctx.fillStyle = '#33464f';
      ctx.font = (w < 220 ? 9 : 11) + 'px system-ui';
      ctx.textAlign = 'center';
      ['春分', '夏至', '秋分', '冬至'].forEach((name, k) =>
        ctx.fillText(name, ...at(X((YEAR * k) / 4) + (k ? 0 : 0.03), 0.04))
      );
      ctx.textAlign = 'right';
      ctx.fillText('24', ...at(0.1, Y(24) - 0.03));
      ctx.fillText('12', ...at(0.1, Y(12) - 0.03));
      ctx.fillText(s.daylight.toFixed(1) + ' 小時', ...at(0.97, 0.87));
    },
    { width: 290, ratio: 0.52 }
  );
}
