'use strict';
// 水波槽場景：1 格 = 2 cm。先畫槽底，再畫水面網格，最後畫障礙物、起波器、射線與標籤。
let rippleTankCache = null;
function drawRippleTank(s) {
  const sim = simulation,
    c = sim.ripple,
    S = 50,
    L = sim.HALF * S,
    tp = t / sim.SLOW,
    gain = params.gain * 0.06, // 1 mm 振幅畫成 0.06 格 × 倍率
    showRays = params.rays === 1;
  const flush = () => {
    primitives.sort((a, b) => b.depth - a.depth);
    for (const item of primitives) item.paint();
    primitives = [];
  };
  // 槽底與槽壁
  const floorY = -0.55;
  polygon(
    [
      [-L - 0.3, floorY, -L - 0.3],
      [L + 0.3, floorY, -L - 0.3],
      [L + 0.3, floorY, L + 0.3],
      [-L - 0.3, floorY, L + 0.3]
    ],
    '#dfe9e8',
    '#9fb3b2'
  );
  if (c.mode === 1) {
    // 淺水區的玻璃板：槽內 r·n ≥ 0 的半平面
    const corners = [
        [-L, -L],
        [L, -L],
        [L, L],
        [-L, L]
      ],
      side = q => q[0] * c.nI[0] + q[1] * c.nI[1],
      poly = [];
    for (let i = 0; i < 4; i++) {
      const A = corners[i],
        B = corners[(i + 1) % 4],
        sa = side(A),
        sb = side(B);
      if (sa >= 0) poly.push(A);
      if (sa * sb < 0) {
        const u = sa / (sa - sb);
        poly.push([A[0] + u * (B[0] - A[0]), A[1] + u * (B[1] - A[1])]);
      }
    }
    if (poly.length > 2)
      polygon(
        poly.map(q => [q[0], floorY + 0.28, q[1]]),
        'rgba(178,206,214,0.75)',
        '#7d9fa8'
      );
  }
  flush();
  // 水面高度網格：解析度依最短波長而定（每波長約 6 格）
  const shortest = c.mode === 1 ? Math.min(c.lambda1, c.lambda2) : c.lambda1,
    N = Math.max(40, Math.min(96, Math.ceil((2 * sim.HALF) / (shortest / 6)))),
    step = (2 * sim.HALF) / N;
  let amps = null;
  if (c.mode === 2) {
    if (!rippleTankCache || rippleTankCache.sim !== sim || rippleTankCache.N !== N) {
      const grid = [];
      for (let j = 0; j <= N; j++)
        for (let i = 0; i <= N; i++) {
          const x = -sim.HALF + i * step,
            z = -sim.HALF + j * step;
          grid.push(x >= sim.SLIT_X ? c.slitAmplitude(x, z, c.lambda1 / 8) : null);
        }
      rippleTankCache = { sim, N, grid };
    }
    amps = rippleTankCache.grid;
  }
  const H = new Float64Array((N + 1) * (N + 1));
  for (let j = 0; j <= N; j++)
    for (let i = 0; i <= N; i++) {
      const idx = j * (N + 1) + i;
      H[idx] = c.field(-sim.HALF + i * step, -sim.HALF + j * step, tp, amps ? amps[idx] : undefined);
    }
  const shade = v => {
    const u = Math.max(-1, Math.min(1, v));
    // 波峰亮（聚光）、波谷暗，接近投影屏上看到的明暗條紋
    const r = Math.round(150 + 85 * u),
      g = Math.round(196 + 50 * u),
      b = Math.round(214 + 34 * u);
    return `rgba(${r},${g},${b},0.92)`;
  };
  const sx = i => -L + i * step * S;
  for (let j = 0; j < N; j++)
    for (let i = 0; i < N; i++) {
      const a = j * (N + 1) + i,
        b = a + 1,
        d = a + N + 1,
        e = d + 1;
      polygon(
        [
          [sx(i), H[a] * gain, sx(j)],
          [sx(i + 1), H[b] * gain, sx(j)],
          [sx(i + 1), H[e] * gain, sx(j + 1)],
          [sx(i), H[d] * gain, sx(j + 1)]
        ],
        shade((H[a] + H[b] + H[d] + H[e]) / 4)
      );
    }
  flush();
  // 槽壁輪廓
  const rim = 0.35;
  for (const [x1, z1, x2, z2] of [
    [-L, -L, L, -L],
    [L, -L, L, L],
    [L, L, -L, L],
    [-L, L, -L, -L]
  ]) {
    segment([x1, rim, z1], [x2, rim, z2], '#5d7880', 2);
    segment([x1, floorY, z1], [x2, floorY, z2], '#7f969c', 1);
  }
  for (const x of [-L, L]) for (const z of [-L, L]) segment([x, floorY, z], [x, rim, z], '#5d7880', 1.5);
  // 牆面：沿 (x1,z1)→(x2,z2) 的薄直立牆
  const wall = (x1, z1, x2, z2, color) => {
    polygon(
      [
        [x1, -0.3, z1],
        [x2, -0.3, z2],
        [x2, 0.45, z2],
        [x1, 0.45, z1]
      ],
      color,
      '#4f5f63'
    );
    segment([x1, 0.45, z1], [x2, 0.45, z2], '#3f4f53', 3);
  };
  // 起波器（平面波）或點波源
  if (c.mode === 3) {
    const src = [sim.SOURCE[0] * S, 0.15, sim.SOURCE[1] * S];
    sphere(src, 0.16, '#c9733d');
    segment(src, [src[0], 1.2, src[2]], '#6b5a4b', 3);
    label([src[0], 1.45, src[2]], '點波源', '#7a4524', 11);
  } else {
    box([-L - 0.15, 0.1, 0], [0.22, 0.3, 2 * L - 0.4], '#9c7a54');
    label([-L - 0.2, 0.75, -L + 0.6], '起波器', '#6b4c2c', 11);
  }
  const P = (x, z, y = 0.5) => [x * S, y, z * S];
  const lam = (v, digits = 2) => (v * 100).toFixed(digits) + ' cm';
  const deg = v => ((v * 180) / Math.PI).toFixed(1) + '°';
  if (c.mode === 0) {
    const n = c.nB,
      tdir = [n[1], -n[0]],
      x0 = sim.BARRIER_X;
    // 障礙物在槽內的線段
    let s1 = -Infinity,
      s2 = Infinity;
    for (const [p0, d] of [
      [x0, tdir[0]],
      [0, tdir[1]]
    ]) {
      if (Math.abs(d) < 1e-12) continue;
      const a = (-sim.HALF - p0) / d,
        b = (sim.HALF - p0) / d;
      s1 = Math.max(s1, Math.min(a, b));
      s2 = Math.min(s2, Math.max(a, b));
    }
    wall((x0 + s1 * tdir[0]) * S, s1 * tdir[1] * S, (x0 + s2 * tdir[0]) * S, s2 * tdir[1] * S, '#8a8f93');
    label(P(x0 + 0.6 * s2 * tdir[0], 0.6 * s2 * tdir[1], 0.95), '直線障礙物', '#3f4f53', 11);
    if (showRays) {
      const hit = [x0, 0],
        len = 0.06;
      arrow(P(hit[0] - len, 0, 0.6), P(hit[0] - 0.006, 0, 0.6), '#2f6fb0', '');
      arrow(
        P(hit[0] + 0.004 * c.kRef[0], 0.004 * c.kRef[1], 0.6),
        P(hit[0] + len * c.kRef[0], len * c.kRef[1], 0.6),
        '#b0532f',
        ''
      );
      segment(P(hit[0], 0, 0.6), P(hit[0] + 0.05 * n[0], 0.05 * n[1], 0.6), '#46616a', 1.5, true);
      label(P(hit[0] + 0.055 * n[0], 0.055 * n[1], 0.6), '法線', '#46616a', 10);
      label(P(hit[0] - 0.035, -0.012, 0.6), '入射角 ' + params.angle + '°', '#2f6fb0', 11);
      label(P(hit[0] + 0.03 * c.kRef[0], 0.03 * c.kRef[1] + 0.012, 0.6), '反射角 ' + deg(c.refAngle), '#b0532f', 11);
    }
  } else if (c.mode === 1) {
    const n = c.nI,
      tdir = c.tI;
    const ext = sim.HALF / Math.max(Math.abs(tdir[1]), 1e-9),
      sMax = Math.min(ext, sim.HALF / Math.max(Math.abs(tdir[0]), 1e-9));
    segment(P(-sMax * tdir[0], -sMax * tdir[1], 0.05), P(sMax * tdir[0], sMax * tdir[1], 0.05), '#41606a', 2, true);
    label(
      P(0.6 * sMax * tdir[0] + 0.02 * n[0], 0.6 * sMax * tdir[1] + 0.02 * n[1], 0.7),
      '淺水區 h₂ = ' + params.h2 + ' cm',
      '#355f6b',
      11
    );
    label(P(-0.06, 0.075, 0.7), '深水區 h₁ = ' + params.h1 + ' cm', '#355f6b', 11);
    if (showRays) {
      const k2 = [c.k2v[0] / c.k2, c.k2v[1] / c.k2],
        len = 0.06;
      arrow(P(-len, 0, 0.6), P(-0.004, 0, 0.6), '#2f6fb0', '');
      arrow(P(0.004 * k2[0], 0.004 * k2[1], 0.6), P(len * k2[0], len * k2[1], 0.6), '#b0532f', '');
      segment(P(-0.045 * n[0], -0.045 * n[1], 0.6), P(0.05 * n[0], 0.05 * n[1], 0.6), '#46616a', 1.5, true);
      label(P(-0.04, 0.012, 0.6), '入射 θ₁ = ' + params.angle + '°', '#2f6fb0', 11);
      label(P(0.035 * k2[0], 0.035 * k2[1] - 0.012, 0.6), '折射 θ₂ = ' + deg(c.theta2), '#b0532f', 11);
    }
  } else if (c.mode === 2) {
    const xs = sim.SLIT_X * S,
      half = (c.a / 2) * S;
    if (half < L - 0.02) {
      wall(xs, -L, xs, -half, '#8a8f93');
      wall(xs, half, xs, L, '#8a8f93');
    }
    label([xs, 0.95, -L + 0.4], '擋板', '#3f4f53', 11);
    label([xs + 0.5, 0.65, 0], 'a = ' + params.a + ' cm', '#3f4f53', 11);
    if (showRays && c.lambda1 < c.a) {
      for (const sgn of [1, -1]) {
        const d = [Math.cos(c.darkAngle), sgn * Math.sin(c.darkAngle)],
          r = Math.min((sim.HALF - sim.SLIT_X) / d[0], sim.HALF / Math.max(Math.abs(d[1]), 1e-9));
        segment(P(sim.SLIT_X, 0, 0.12), P(sim.SLIT_X + r * d[0], r * d[1], 0.12), '#6a4fa0', 2, true);
      }
      const d = [Math.cos(c.darkAngle), Math.sin(c.darkAngle)];
      label(P(sim.SLIT_X + 0.06 * d[0], 0.06 * d[1], 0.5), '第一暗紋 ' + deg(c.darkAngle), '#5a3f90', 11);
    }
  } else {
    const hy = c.huygens(tp),
      src = sim.SOURCE;
    const arc = (cx, cz, r, color, width, dashed) => {
      let prev = null;
      for (let i = 0; i <= 120; i++) {
        const phi = (i * Math.PI * 2) / 120,
          x = cx + r * Math.cos(phi),
          z = cz + r * Math.sin(phi);
        const q = Math.abs(x) <= sim.HALF && Math.abs(z) <= sim.HALF ? P(x, z, 0.32) : null;
        if (q && prev) segment(prev, q, color, width, dashed);
        prev = q;
      }
    };
    if (hy.previous > 0) {
      arc(src[0], src[1], hy.previous, '#5b7b86', 1.5, true);
      for (const q of hy.sources) {
        if (Math.abs(q[0]) > sim.HALF || Math.abs(q[1]) > sim.HALF) continue;
        sphere(P(q[0], q[1], 0.32), 0.07, '#d9893f');
        arc(q[0], q[1], hy.radius, '#d9893f', 1);
      }
      arc(src[0], src[1], hy.front, '#b0432f', 3);
      const lead = [src[0] + hy.front, src[1]];
      if (lead[0] < sim.HALF) label(P(lead[0], 0.008, 0.9), '新波前（包絡）', '#a0402c', 11);
      const old = [src[0] + hy.previous, src[1] - 0.006];
      if (old[0] < sim.HALF) label(P(old[0], -0.02, 0.9), '前一波前上的次波源', '#a0602a', 10);
    } else if (hy.front > 0) arc(src[0], src[1], hy.front, '#b0432f', 3);
  }
  // 探針與讀值
  const pr = sim.probePoint;
  sphere([pr[0] * S, s.probe * gain + 0.05, pr[1] * S], 0.09, '#f2c14e');
  label([pr[0] * S, 0.55, pr[1] * S], '探針', '#7a5a12', 10);
  label(
    [0, 2.4, -L],
    sim.modeName + '：f = ' + params.f + ' Hz，λ₁ = ' + lam(c.lambda1) + '，v₁ = ' + (c.c1 * 100).toFixed(1) + ' cm/s',
    '#28434d',
    13
  );
  const second =
    c.mode === 1
      ? 'λ₂ = ' +
        lam(c.lambda2) +
        '，v₂ = ' +
        (c.c2 * 100).toFixed(1) +
        ' cm/s · sinθ₁/sinθ₂ = ' +
        (params.angle > 0 ? (Math.sin(c.ang) / Math.sin(c.theta2)).toFixed(3) : '—') +
        '，v₁/v₂ = ' +
        (c.c1 / c.c2).toFixed(3)
      : c.mode === 2
        ? 'a/λ = ' +
          (c.a / c.lambda1).toFixed(2) +
          (c.lambda1 < c.a
            ? ' · sinθ = λ/a = ' + (c.lambda1 / c.a).toFixed(3)
            : ' · 縫寬小於波長：沒有暗紋，波向各方向擴散')
        : c.mode === 0
          ? '反射角 = 入射角；反射波以鏡像點為波源'
          : '次波半徑 = vT = λ；所有次波的包絡就是下一個波前';
  label([0, 1.6, -L], second, '#3f5f6b', 11);
}
