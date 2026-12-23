'use strict';
let chargeContoursCache = null,
  chargeViewSeen = null;
function drawTwoCharges(s) {
  const p = params,
    sim = simulation,
    lift = v => 2 * Math.asinh(v / 30),
    flat = p.view !== 2;
  // 電位地形要斜看才有高低；只在切換視圖時調整一次，之後由使用者旋轉。
  if (chargeViewSeen !== p.view) {
    if (p.view === 2 && Math.abs(camera.pitch) < 0.2) camera.pitch = 0.5;
    chargeViewSeen = p.view;
  }
  if (!flat) {
    const N = 28,
      h = 12 / N;
    for (let i = 0; i < N; i++)
      for (let j = 0; j < N; j++) {
        const pts = [
            [i, j],
            [i + 1, j],
            [i + 1, j + 1],
            [i, j + 1]
          ].map(([a, b]) => [-6 + a * h, -6 + b * h]),
          values = pts.map(v => sim.at([v[0], v[1], 0]).potential);
        if (pts.some(v => sim.charges.some(c => Math.hypot(v[0] - c.position[0], v[1]) < 0.25))) continue;
        const mean = values.reduce((a, b) => a + b, 0) / 4,
          f = 0.5 + 0.5 * Math.tanh(mean / 40),
          tone = [
            [79, 134, 190],
            [238, 240, 232],
            [205, 92, 76]
          ],
          k = f < 0.5 ? f * 2 : f * 2 - 1,
          [a, b] = f < 0.5 ? [tone[0], tone[1]] : [tone[1], tone[2]];
        polygon(
          pts.map((v, n) => [v[0], lift(values[n]), v[1]]),
          'rgba(' + a.map((v, n) => Math.round(v + (b[n] - v) * k)).join() + ',.82)',
          '#5c737c50'
        );
      }
    label([0, 6.6, 0], '高度代表電位（遠離電荷趨近 0，高低差經壓縮）', '#4b636b', 12);
  }
  if (flat && p.fieldLines)
    for (const q of sim.lines)
      for (const turn of p.view === 1 ? [0, Math.PI / 3, (2 * Math.PI) / 3] : [0]) {
        const spot = v => [v[0], v[1] * Math.cos(turn), v[1] * Math.sin(turn)],
          leave = q.points.findIndex(v => Math.abs(v[0]) > 6.8),
          pts = leave < 0 ? q.points : q.points.slice(0, leave);
        if (pts.length < 2) continue;
        kitLine(pts.filter((_, i) => i % 3 === 0 || i === pts.length - 1).map(spot), '#b08a3f', 1.4);
        for (let i = 45; i < pts.length - 5; i += 110)
          if (q.direction > 0) arrow(spot(pts[i]), spot(pts[i + 4]), '#b08a3f', '');
          else arrow(spot(pts[i + 4]), spot(pts[i]), '#b08a3f', '');
      }
  if (flat && p.vectors)
    for (let x = -5; x <= 5; x += 1.25)
      for (let y = -5; y <= 5; y += 1.25) {
        if (sim.charges.some(c => Math.hypot(x - c.position[0], y) < 0.4)) continue;
        const q = sim.at([x, y, 0]);
        if (q.magnitude > 1e-9)
          arrow([x, y, 0], [x + (0.45 * q.E[0]) / q.magnitude, y + (0.45 * q.E[1]) / q.magnitude, 0], '#6c9d95', '');
      }
  if (flat && p.equipotential) {
    if (chargeContoursCache?.sim !== sim || chargeContoursCache.level !== p.level) {
      const lines = [],
        N = 48,
        h = 12 / N,
        grid = Array.from({ length: N + 1 }, (_, i) =>
          Array.from({ length: N + 1 }, (_, j) => {
            const x = -6 + i * h,
              y = -6 + j * h,
              valid = sim.charges.every(c => Math.hypot(x - c.position[0], y) > 0.18);
            return { point: [x, y, 0], value: valid ? sim.at([x, y, 0]).potential : null };
          })
        );
      for (let k = -6; k <= 6; k++) {
        const level = k * p.level;
        for (let i = 0; i < N; i++)
          for (let j = 0; j < N; j++) {
            const a = grid[i][j],
              b = grid[i + 1][j],
              c = grid[i + 1][j + 1],
              d = grid[i][j + 1];
            for (const tri of [
              [a, b, c],
              [a, c, d]
            ]) {
              if (tri.some(v => v.value === null)) continue;
              const cut = [];
              for (let n = 0; n < 3; n++) {
                const A = tri[n],
                  B = tri[(n + 1) % 3];
                if (A.value < level !== B.value < level) {
                  const f = (level - A.value) / (B.value - A.value);
                  cut.push(A.point.map((v, m) => v + f * (B.point[m] - v)));
                }
              }
              if (cut.length === 2) lines.push({ a: cut[0], b: cut[1], level });
            }
          }
      }
      chargeContoursCache = { sim, level: p.level, lines };
    }
    for (const c of chargeContoursCache.lines)
      segment(c.a, c.b, c.level === 0 ? '#7f8a8f' : c.level > 0 ? '#c67b85' : '#5f93b8', c.level === 0 ? 1.8 : 1);
  }
  sim.charges.forEach((c, i) => {
    const q = i ? p.qB : p.qA,
      spot = flat ? c.position : [c.position[0], 0, 0];
    sphere(spot, 0.34, q > 0 ? '#d9705c' : q < 0 ? '#5a90c4' : '#a5b0b3');
    kitCharge([spot[0], spot[1], 0.3], q, 0.17);
    label(
      [spot[0] + (i ? 0.75 : -0.75), spot[1] - 0.85, 0],
      (i ? 'B ' : 'A ') + (q > 0 ? '+' : '') + q + ' nC',
      '#33464f',
      13
    );
  });
  const probe = [p.probeX, p.probeY, 0],
    part = sim.charges.map(c => {
      const d = [probe[0] - c.position[0], probe[1], 0],
        r = Math.hypot(...d),
        V = (8.9875517923e9 * c.q) / r;
      return { V, E: d.map(v => (V * v) / (r * r)) };
    }),
    tones = ['#b0572f', '#3b6fa8'];
  if (flat) {
    const most = Math.max(1e-9, ...part.map(q => Math.hypot(...q.E))),
      tip = E => probe.map((v, i) => v + (1.7 * E[i]) / most),
      sum = part[0].E.map((v, i) => v + part[1].E[i]);
    part.forEach((q, i) => {
      if (Math.hypot(...q.E) > most * 0.02) arrow(probe, tip(q.E), tones[i], i ? 'B 的電場' : 'A 的電場');
      segment(tip(q.E), tip(sum), '#8c9a9f', 1.2, true);
    });
    if (Math.hypot(...sum) > most * 0.02) arrow(probe, tip(sum), '#1f7a5c', '合電場');
    else label([probe[0], probe[1] + 0.5, 0], '兩電場抵銷', '#1f7a5c', 12);
    sphere(probe, 0.13, '#1f7a5c');
    // 播放時移動的是掃描點（圖表的取樣位置），探測點固定。
    sphere([s.x, s.y, 0], 0.09, '#d2a23f');
    label([s.x, s.y - 0.35, 0], '掃描點 ' + s.scanPotential.toFixed(1) + ' V', '#80621f', 11, true);
  } else {
    const top = lift(sim.at(probe).potential);
    segment([probe[0], 0, probe[1]], [probe[0], top, probe[1]], '#1f7a5c', 1.6, true);
    sphere([probe[0], top, probe[1]], 0.16, '#1f7a5c');
    label([probe[0], top + 0.4, probe[1]], '探測點', '#1f7a5c', 11);
  }
  const V = part.map(q => q.V),
    total = V[0] + V[1],
    row = (name, value, color) => ({ name, value, color, text: (value > 0 ? '+' : '') + value.toFixed(2) });
  kitBars([7.3, 0.3, 0], 8.2, 5.8, {
    title: '探測點電位：純量相加（V）',
    max: Math.max(1e-6, Math.abs(V[0]), Math.abs(V[1]), Math.abs(total)),
    rows: [row('A 的電位', V[0], tones[0]), row('B 的電位', V[1], tones[1]), row('合計', total, '#1f7a5c')]
  });
  const E = part.map(q => Math.hypot(...q.E));
  kitBars([7.3, -6.4, 0], 8.2, 5.8, {
    title: '探測點電場大小：向量相加（N/C）',
    max: Math.max(1e-6, ...E, s.field),
    rows: [
      { name: 'A 的電場', value: E[0], color: tones[0], text: E[0].toFixed(2) },
      { name: 'B 的電場', value: E[1], color: tones[1], text: E[1].toFixed(2) },
      { name: '合電場', value: s.field, color: '#1f7a5c', text: s.field.toFixed(2) }
    ]
  });
}
