'use strict';
// 月相：太陽永遠照亮半個月球，改變的是地球上看得到多少受光面。右下角是從地球望出去的樣子。
function drawMoonEarth(s) {
  const sim = simulation,
    C = sim.center,
    U = [s.ux, s.uy, s.uz],
    S = [s.sx, 0, s.sz],
    B = [s.x, s.y, s.z],
    front = U.map(v => -v),
    north = sim.normal,
    side = cross(north, front),
    age = ((s.day % s.synodic) + s.synodic) % s.synodic,
    f = age / s.synodic,
    names = ['新月（朔）', '眉月', '上弦月', '盈凸月', '滿月（望）', '虧凸月', '下弦月', '殘月'],
    name = names[Math.floor(((f + 1 / 16) % 1) * 8)];
  kitReserve(C, [5.5, C[1] - 0.6, C[1] + 1], 9);
  const spin = TAU * t;
  kitGlobe(C, 0.95, { north: [0, 1, 0], prime: [Math.cos(spin), 0, -Math.sin(spin)], light: S, paint: kitEarthColor });
  kitGlobe(B, 0.55, { north, prime: front, light: S, paint: kitMoonColor });
  // 固定在月面上的紅旗：同一面一直朝向地球。
  const flag = B.map((v, j) => v + 0.55 * front[j]);
  segment(
    flag,
    flag.map((v, j) => v + 0.3 * front[j]),
    '#c6463a',
    3
  );
  sphere(
    flag.map((v, j) => v + 0.3 * front[j]),
    0.07,
    '#c6463a'
  );
  label([B[0], B[1] + 0.95, B[2]], '月球', '#33464f', 12);
  label([0, C[1] - 1.35, 0], '地球', '#2f629a', 12);
  // 平行日光
  const across = [-S[2], 0, S[0]];
  for (let i = -3; i <= 3; i++) {
    const o = C.map((v, j) => v + 7.4 * S[j] + 1.7 * i * across[j]);
    arrow(
      o,
      o.map((v, j) => v - 1.1 * S[j]),
      '#d9a62e',
      i ? '' : '日光'
    );
  }
  if (params.guides) {
    kitLine(
      Array.from({ length: 129 }, (_, i) => sim.orbit((i * TAU) / 128).map((v, j) => C[j] + 5 * v)),
      '#8d9ea3',
      1.6
    );
    segment(C, B, '#b79a7c', 1.2, true);
    // 新月與滿月方向：月球走完一圈回到同一恆星方向時，太陽方向已經偏了約 27°。
    for (const [k, text] of [
      [1, '新月位置'],
      [-1, '滿月位置']
    ]) {
      const o = C.map((v, j) => v + k * 5.9 * S[j]);
      label([o[0], o[1] - 0.5, o[2]], text, '#8a6420', 11, true);
      segment(
        C.map((v, j) => v + k * 4.7 * S[j]),
        C.map((v, j) => v + k * 5.3 * S[j]),
        '#d9a62e',
        2
      );
    }
    arrow(C, [C[0] + 2.4, C[1], C[2]], '#7a8f9b', '固定的恆星方向');
  }
  label([0, 7.4, 0], '第 ' + s.day.toFixed(1) + ' 日　' + name, '#24424d', 14);
  kitInset(
    '從地球看：' + name,
    (at, w, h) => {
      const rad = h * 0.36,
        [cx, cy] = at((rad + 14) / w, 0.42),
        n = 30,
        d = (2 * rad) / n;
      ctx.fillStyle = '#1b262c';
      ctx.beginPath();
      ctx.arc(cx, cy, rad + 5, 0, TAU);
      ctx.fill();
      for (let j = 0; j < n; j++)
        for (let k = 0; k < n; k++) {
          const x = ((k + 0.5) * 2) / n - 1,
            y = 1 - ((j + 0.5) * 2) / n;
          if (x * x + y * y >= 1) continue;
          const z = Math.sqrt(1 - x * x - y * y),
            lit = S.reduce((v, c, q) => v + c * (side[q] * x + north[q] * y + front[q] * z), 0),
            q = 0.13 + 0.87 * Math.sqrt(Math.max(0, lit)),
            rgb = kitMoonColor((Math.asin(y) * 180) / Math.PI, (Math.atan2(x, z) * 180) / Math.PI);
          ctx.fillStyle = 'rgb(' + rgb.map(v => Math.round(v * q)).join() + ')';
          ctx.fillRect(cx - rad + k * d, cy - rad + j * d, d + 0.7, d + 0.7);
        }
      const left = (2 * rad + 34) / w,
        X = u => left + 0.06 + (0.9 - left) * u,
        Y = u => 0.24 + 0.46 * u;
      kitStroke([at(X(0), Y(1.05)), at(X(0), Y(0)), at(X(1), Y(0))], '#33464f');
      kitStroke(
        Array.from({ length: 41 }, (_, i) => at(X(i / 40), Y((1 - Math.cos((i * TAU) / 40)) / 2))),
        '#c98a1c',
        2.2
      );
      const [x, y] = at(X(f), Y(s.illuminated / 100));
      ctx.fillStyle = '#c6463a';
      ctx.beginPath();
      ctx.arc(x, y, 4.5, 0, TAU);
      ctx.fill();
      ctx.fillStyle = '#33464f';
      ctx.font = (w < 220 ? 9 : 11) + 'px system-ui';
      ctx.textAlign = 'center';
      ctx.fillText('亮面 ' + s.illuminated.toFixed(0) + '%', ...at(X(0.5), 0.8));
      ctx.fillText(w < 220 ? '29.53 日' : '新月到新月 ' + s.synodic.toFixed(2) + ' 日', ...at(X(0.5), 0.08));
    },
    { width: 330, ratio: 0.46 }
  );
}
