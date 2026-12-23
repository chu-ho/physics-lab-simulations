'use strict';
let eclipseCourse = null;
// 月球軌道面傾斜約 5°：只有新月或滿月剛好靠近兩軌道面的交線時，影子才會落在地球或月球上。
function drawSunEarthMoon(s) {
  const sim = simulation,
    p = params,
    q = sim.geometry(t),
    k = sim.shadowScale,
    m = p.magnify,
    R = Mechanics.EclipseGeometry,
    // 模型以 x 轉向 z 為正；畫面 +y 為北，翻轉 z 才會看到由北俯視的逆時針公轉。
    flip = v => [v[0], v[1], -v[2]],
    origin = [0, 0, 0],
    moon = flip(q.moon).map(v => v * k),
    toSun = norm(flip(q.sun)),
    orbit = a => {
      const O = q.node;
      return flip([
        6 * (Math.cos(O) * Math.cos(a) - Math.sin(O) * Math.sin(a) * Math.cos(sim.i)),
        6 * Math.sin(a) * Math.sin(sim.i),
        6 * (Math.sin(O) * Math.cos(a) + Math.cos(O) * Math.sin(a) * Math.cos(sim.i))
      ]);
    };
  if (p.plane) {
    const ringAt = r =>
      Array.from({ length: 72 }, (_, i) => [r * Math.cos((i * TAU) / 72), 0, r * Math.sin((i * TAU) / 72)]);
    polygon(ringAt(7.6), '#e3c98a30', '#b99b52');
    label([-6.3, 0, 5.2], '黃道面（地球軌道面）', '#80621f', 11);
    // 月球軌道：黃道以北畫實線，以南畫虛線。
    kitLine(
      Array.from({ length: 61 }, (_, i) => orbit((i * Math.PI) / 60)),
      '#4c7fae',
      2.2
    );
    kitLine(
      Array.from({ length: 61 }, (_, i) => orbit(Math.PI + (i * Math.PI) / 60)),
      '#4c7fae',
      1.6,
      true
    );
    const axis = flip([7.6 * Math.cos(q.node), 0, 7.6 * Math.sin(q.node)]);
    segment(
      axis,
      axis.map(v => -v),
      '#8a4fa0',
      2,
      true
    );
    label(
      axis.map(v => v * 1.06),
      '交點線',
      '#6f3d84',
      11
    );
  }
  if (p.shadows)
    for (const [cone, body, r0] of [
      [q.solar, moon, R.RM],
      [q.lunar, origin, R.RE]
    ]) {
      if (p.view && !cone.active) continue;
      const axis = flip(cone.axis),
        u = norm(cross(axis, [0, 1, 0])),
        v = cross(axis, u),
        end = sim.a * 1.35,
        tube = (grow, fill, edge) => {
          const at = (z, a) => {
              const r = r0 + (z * grow) / cone.D;
              return body.map((x, l) => x + z * k * axis[l] + r * k * m * (u[l] * Math.cos(a) + v[l] * Math.sin(a)));
            },
            tip = grow < 0 ? Math.min(end, (-r0 * cone.D) / grow) : end;
          for (let j = 0; j < 16; j++) {
            const a = (j * TAU) / 16,
              b = a + TAU / 16;
            for (let n = 0; n < 6; n++)
              polygon(
                [at((tip * n) / 6, a), at((tip * n) / 6, b), at((tip * (n + 1)) / 6, b), at((tip * (n + 1)) / 6, a)],
                fill
              );
          }
          kitLine(
            Array.from({ length: 25 }, (_, j) => at(tip, (j * TAU) / 24)),
            edge,
            1
          );
        };
      tube(R.RS + r0, '#59637a0d', '#7d879c80');
      tube(-(R.RS - r0), '#2b304f2c', '#4a4f7880');
    }
  const dim = (source, body, spot, radius) => {
    const c = R.shadow(source, body, spot, R.RS, radius, 0);
    if (!c.active) return 1;
    const inner = Math.abs(c.umbra),
      base = c.umbra < 0 ? Math.max(0, 1 - ((radius * (c.D + c.z)) / (R.RS * c.z)) ** 2) : 0,
      f = Math.max(0, Math.min(1, (c.separation - inner) / (c.penumbra - inner)));
    return base + (1 - base) * f;
  };
  kitGlobe(origin, R.RE * k * m, {
    north: [0, 1, 0],
    prime: [1, 0, 0],
    light: toSun,
    paint: kitEarthColor,
    shade: n =>
      dim(
        q.sun,
        q.moon,
        flip(n).map(v => v * R.RE),
        R.RM
      )
  });
  const inShade = q.lunarType >= 2;
  kitGlobe(moon, R.RM * k * m, {
    north: [0, 1, 0],
    prime: norm(moon.map(v => -v)).map((v, j) => (j === 1 ? 0 : v)),
    light: norm(vector(flip(q.sun), flip(q.moon))),
    // 月全蝕時地球大氣把紅光折進本影，月面呈暗紅色。
    paint: (a, b) => (inShade ? kitMoonColor(a, b).map((v, j) => v * [1, 0.72, 0.6][j]) : kitMoonColor(a, b)),
    rows: 14,
    dim: inShade ? 0.34 : 0.14,
    shade: n =>
      dim(
        q.sun,
        origin,
        q.moon.map((v, j) => v + flip(n)[j] * R.RM),
        R.RE
      )
  });
  if (p.view) {
    const a = toSun.map(v => v * 8.4);
    for (const dy of [-0.8, 0, 0.8])
      arrow([a[0], dy, a[2]], [a[0] * 0.86, dy, a[2] * 0.86], '#d9a62e', dy ? '' : '日光');
  } else {
    const sun = toSun.map(v => v * 14);
    kitGlow(sun, 3, '255,205,96', 0.8);
    sphere(sun, 1, '#f6c34a');
    segment(sun, origin, '#d9a62e', 1, true);
    label([sun[0], 1.5, sun[2]], '太陽（距離壓縮）', '#80621f', 12);
  }
  label([0, -R.RE * k * m - 0.7, 0], '地球', '#2f629a', 12);
  label([moon[0], moon[1] + R.RM * k * m + 0.35, moon[2]], '月球', '#33464f', 12);
  const solar = ['', '日偏蝕：半影掃過地球', '日全蝕：本影碰到地球', '日環蝕：本影不夠長'][q.solarType],
    lunar = ['', '半影月蝕', '月偏蝕', '月全蝕：月球進入地球本影'][q.lunarType];
  label([0, 5, 0], solar || lunar || '影子沒有對準，沒有蝕', solar || lunar ? '#a8432f' : '#24424d', 15);
  // 月球黃緯隨時間變化：直線標出新月與滿月，粗線標出會發生蝕的時段。
  if (eclipseCourse?.sim !== sim)
    eclipseCourse = {
      sim,
      list: Array.from({ length: 241 }, (_, i) => {
        const g = sim.geometry(i / 4);
        return { t: i / 4, latitude: g.latitude, lit: g.illuminated, solar: g.solarType, lunar: g.lunarType };
      })
    };
  const list = eclipseCourse.list,
    span = Math.max(1, p.inclination) * 1.15;
  kitInset(
    '月球離黃道面的角度',
    (at, w) => {
      const X = u => 0.12 + (0.85 * u) / 60,
        Y = v => 0.46 + (0.3 * v) / span;
      list.forEach((g, i) => {
        const a = list[i - 1],
          b = list[i + 1];
        if (!a || !b) return;
        if ((g.lit < a.lit && g.lit <= b.lit) || (g.lit > a.lit && g.lit >= b.lit)) {
          kitStroke([at(X(g.t), 0.14), at(X(g.t), 0.8)], g.lit < 0.5 ? '#46565e' : '#d9a62e', 1.4, true);
          ctx.fillStyle = '#33464f';
          ctx.font = (w < 220 ? 9 : 11) + 'px system-ui';
          ctx.textAlign = 'center';
          ctx.fillText(g.lit < 0.5 ? '新月' : '滿月', ...at(Math.min(0.93, Math.max(0.17, X(g.t))), 0.04));
        }
      });
      kitStroke([at(X(0), Y(0)), at(X(60), Y(0))], '#b99b52', 1.6);
      kitStroke(
        list.map(g => at(X(g.t), Y(g.latitude))),
        '#4c7fae',
        2
      );
      for (let i = 1; i < list.length; i++)
        if (list[i].solar || list[i].lunar)
          kitStroke(
            [at(X(list[i - 1].t), Y(list[i - 1].latitude)), at(X(list[i].t), Y(list[i].latitude))],
            '#c6463a',
            5
          );
      const [x, y] = at(X(t), Y(q.latitude));
      ctx.fillStyle = '#1f7a5c';
      ctx.beginPath();
      ctx.arc(x, y, 4.5, 0, TAU);
      ctx.fill();
      ctx.fillStyle = '#33464f';
      ctx.font = (w < 220 ? 9 : 11) + 'px system-ui';
      ctx.textAlign = 'right';
      ctx.fillText((q.latitude > 0 ? '+' : '') + q.latitude.toFixed(2) + '°', ...at(0.97, 0.87));
    },
    { width: 300, ratio: 0.5 }
  );
}
