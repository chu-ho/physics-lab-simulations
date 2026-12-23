'use strict';
// 天球：觀測者站在地平面中央。模型以 +x 為東、+z 為北；畫面把東畫在 −x，才符合由外側看天球的實際左右關係。
function drawCelestialSphere(s) {
  const sim = simulation,
    p = params,
    R = sim.radius,
    flip = v => [-v[0], v[1], v[2]],
    spot = (dec, H) => flip(sim.point(dec, H)),
    pole = flip(sim.pole),
    curve = (fn, color, width = 1, dashed = false, n = 96) =>
      kitLine(
        Array.from({ length: n + 1 }, (_, i) => fn((TAU * i) / n)),
        color,
        width,
        dashed
      ),
    deg = 180 / Math.PI;
  if (W < 600) kitReserve([0, 0, 0], [R, 0, 0], 0, 9);
  // 地平面與觀測者
  polygon(
    Array.from({ length: 72 }, (_, i) => [R * Math.cos((i * TAU) / 72), 0, R * Math.sin((i * TAU) / 72)]),
    '#9dbd86b8',
    '#5f8a5a'
  );
  for (const [v, name] of [
    [[0, 0, 1], '北'],
    [[-1, 0, 0], '東'],
    [[0, 0, -1], '南'],
    [[1, 0, 0], '西']
  ]) {
    segment(
      v.map(x => x * 0.9),
      v.map(x => x * R),
      '#7fa06c',
      1.2
    );
    label(
      v.map(x => x * (R + 0.45)),
      name,
      '#2f5c3a',
      15
    );
  }
  kitPerson([0, 0, 0], { size: 0.62, yaw: Math.atan2(-pole[2] || -1e-9, pole[0]), color: '#3f7fb5' });
  // 天空半球的淡色面
  for (let i = 0; i < 6; i++)
    for (let j = 0; j < 24; j++) {
      const v = (a, b) => [
        R * Math.cos((a * Math.PI) / 12) * Math.cos((b * TAU) / 24),
        R * Math.sin((a * Math.PI) / 12),
        R * Math.cos((a * Math.PI) / 12) * Math.sin((b * TAU) / 24)
      ];
      polygon([v(i, j), v(i, j + 1), v(i + 1, j + 1), v(i + 1, j)], '#5b8fc010');
    }
  curve(a => [0, R * Math.cos(a), R * Math.sin(a)], '#8fa9b4', 1.2, true);
  label([0, R + 0.4, 0], '天頂', '#4f6067', 12);
  // 地軸延長線與天赤道
  segment(
    pole.map(v => -R * v),
    pole.map(v => R * v),
    '#8a4fa0',
    2.4
  );
  for (const k of [-1, 1]) {
    sphere(
      pole.map(v => k * R * v),
      0.11,
      '#8a4fa0'
    );
    label(
      pole.map(v => k * (R + 0.4) * v),
      k > 0 ? '天北極（北極星附近）' : '天南極',
      '#6f3d84',
      12
    );
  }
  curve(a => spot(0, a * deg), '#c98a1c', 2.2);
  label(spot(0, 40), '天赤道', '#8a5f12', 12);
  if (p.grid) {
    for (const dec of [-60, -30, 30, 60]) curve(a => spot(dec, a * deg), '#9aa6b8', 0.8, true, 72);
    for (let ra = 0; ra < 24; ra += 3) {
      curve(
        a => spot(90 * Math.sin(a), 15 * (s.sidereal - ra) + (Math.cos(a) < 0 ? 180 : 0)),
        '#a9b3c4',
        0.8,
        true,
        72
      );
      label(spot(0, 15 * (s.sidereal - ra)), ra + 'h', '#7d6a45', 10, true);
    }
  }
  // 周日軌跡：地平線上亮橘實線，地平線下灰色虛線。
  if (p.track) {
    const step = 180;
    let run = [spot(p.declination, 0)],
      above = run[0][1] >= 0;
    for (let j = 1; j <= step; j++) {
      const b = spot(p.declination, (j * 360) / step),
        now = b[1] >= 0;
      run.push(b);
      if (now !== above || j === step) {
        kitLine(run, above ? '#d0672a' : '#8c9298', above ? 3 : 1.8, !above);
        run = [b];
        above = now;
      }
    }
    const u = 15 * (p.lst + t - p.ra) + 14,
      v = spot(p.declination, u);
    arrow(v, spot(p.declination, u + 3), v[1] >= 0 ? '#d0672a' : '#8c9298', '');
  }
  const star = flip([s.x, s.y, s.z]);
  if (s.altitude >= 0) kitGlow(star, 0.8, '255,205,90', 0.8);
  sphere(star, 0.18, s.altitude >= 0 ? '#ffd24d' : '#9aa0a5');
  label(star, s.altitude >= 0 ? '恆星' : '恆星（在地平線下）', '#7d5c13', 12);
  if (p.angles) {
    const A = (s.azimuth * Math.PI) / 180,
      h = (s.altitude * Math.PI) / 180,
      k = 2.4,
      foot = [-k * Math.sin(A), 0, k * Math.cos(A)],
      arc = Array.from({ length: 31 }, (_, i) => {
        const a = (h * i) / 30;
        return [-k * Math.cos(a) * Math.sin(A), k * Math.sin(a), k * Math.cos(a) * Math.cos(A)];
      });
    segment([0, 0, 0], star, '#c98a1c', 1.4, true);
    segment([0, 0, 0], foot, '#3f7f8c', 1.4);
    if (s.azimuthDefined) {
      kitLine(
        Array.from({ length: 41 }, (_, i) => [-k * Math.sin((A * i) / 40), 0.01, k * Math.cos((A * i) / 40)]),
        '#2f7f8c',
        2.4
      );
      label(
        [-k * 1.2 * Math.sin(A / 2), 0, k * 1.2 * Math.cos(A / 2)],
        '方位 ' + s.azimuth.toFixed(0) + '°',
        '#256a76',
        11
      );
    }
    kitLine(arc, '#b0446e', 2.6);
    label(arc[18], '高度 ' + s.altitude.toFixed(0) + '°', '#a03560', 11);
  }
  const names = {
    circumpolar: '永不落下',
    'never-rises': '永不升起',
    'rises-sets': '每天升起又落下',
    'grazes-below': '最低時剛好碰到地平線',
    'grazes-above': '最高時剛好碰到地平線',
    'always-horizon': '整天貼著地平線'
  };
  label(
    [0, R + 1.35, 0],
    names[sim.classification.kind] + '　地平線上 ' + sim.classification.hours.toFixed(1) + ' 小時',
    '#24424d',
    14
  );
  kitInset(
    '高度角隨時間',
    (at, w) => {
      const X = u => 0.13 + (0.83 * u) / 24,
        Y = v => 0.46 + (0.33 * v) / 90;
      ctx.fillStyle = '#9dbd8660';
      const [x0, y0] = at(X(0), Y(0)),
        [x1, y1] = at(X(24), Y(-90));
      ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
      kitStroke([at(X(0), Y(0)), at(X(24), Y(0))], '#5f8a5a', 1.6);
      kitStroke([at(X(0), Y(90)), at(X(0), Y(-90))], '#33464f');
      kitStroke(
        plotSamples.map(q => at(X(q.time), Y(q.altitude))),
        '#d0672a',
        2.4
      );
      const [x, y] = at(X(t), Y(s.altitude));
      ctx.fillStyle = '#c6463a';
      ctx.beginPath();
      ctx.arc(x, y, 4.5, 0, TAU);
      ctx.fill();
      ctx.fillStyle = '#33464f';
      ctx.font = (w < 220 ? 9 : 11) + 'px system-ui';
      ctx.textAlign = 'right';
      ctx.fillText('90°', ...at(0.12, Y(90) - 0.05));
      ctx.fillText('地平', ...at(0.12, Y(0) - 0.03));
      ctx.fillText('24 h', ...at(0.97, 0.03));
    },
    { width: 270, ratio: 0.52 }
  );
}
