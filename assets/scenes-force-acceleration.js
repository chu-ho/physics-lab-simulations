'use strict';
// 牛頓第二定律 F–a：桌面、可傾斜軌道（墊木平衡摩擦）、滑車與砝碼、光電閘、緩衝器、滑輪、吊盤，以及 a–F 記錄板。
function drawForceAcceleration(s) {
  const p = params,
    sim = simulation,
    Gm = sim.geometry,
    k = Gm.K,
    th = sim.theta,
    u = [Math.cos(th), -Math.sin(th), 0],
    n = [Math.sin(th), Math.cos(th), 0],
    R0 = [Gm.R0[0], Gm.R0[1], 0];
  const along = (sAlong, up = 0, z = 0) => [
    R0[0] + (sAlong - Gm.TRACK) * k * u[0] + up * n[0],
    R0[1] + (sAlong - Gm.TRACK) * k * u[1] + up * n[1],
    z
  ];
  const trial = sim.trials[s.trialNo - 1];
  // 桌面、桌腳與記錄板（大片底面先畫）
  const tableY = R0[1] - 0.1;
  polygon(
    [
      [-3.3, tableY, -1],
      [3.0, tableY, -1],
      [3.0, tableY, 0.8],
      [-3.3, tableY, 0.8]
    ],
    '#e3d3b8',
    '#a08a66'
  );
  polygon(
    [
      [-3.3, tableY - 0.15, 0.8],
      [3.0, tableY - 0.15, 0.8],
      [3.0, tableY, 0.8],
      [-3.3, tableY, 0.8]
    ],
    '#c9b08a',
    '#a08a66'
  );
  const bx0 = -3.1,
    bx1 = 1.3,
    by0 = 4.05,
    by1 = 6.35,
    bz = -0.95;
  if (p.board)
    polygon(
      [
        [bx0, by0, bz],
        [bx1, by0, bz],
        [bx1, by1, bz],
        [bx0, by1, bz]
      ],
      '#fbfcf8',
      '#7f9095'
    );
  primitives.sort((a, b) => b.depth - a.depth);
  for (const item of primitives) item.paint();
  primitives = [];
  for (const x of [-3.1, 2.8])
    for (const z of [-0.85, 0.65]) box([x, tableY / 2 - 0.08, z], [0.12, tableY - 0.15, 0.12], '#9a8262');
  // 軌道與墊木
  const mid = along(Gm.TRACK / 2, -0.05);
  box(mid, [Gm.TRACK * k, 0.1, 0.42], '#b9c4c8', -th);
  const lift = Gm.TRACK * k * Math.sin(th);
  if (lift > 0.01) {
    const L = along(0.05, -0.1);
    box([L[0], (L[1] + tableY) / 2, 0], [0.3, Math.max(0.02, L[1] - tableY), 0.5], '#c79a62');
    label(
      [L[0] - 0.2, tableY + lift + 0.35, 0.5],
      '墊高 ' + ((Math.atan(p.mu) * 180) / Math.PI).toFixed(1) + '°',
      '#7a5a2e',
      10
    );
  }
  // 緩衝器與光電閘
  const stopAt = Gm.START + Gm.D + Gm.COAST + 0.1,
    gateAt = Gm.START + Gm.D + 0.1;
  box(along(stopAt + 0.02, 0.12), [0.08, 0.24, 0.42], '#7a8a90', -th);
  const gL = along(gateAt, 0, -0.32),
    gR = along(gateAt, 0, 0.32),
    gTop = along(gateAt, 0.75);
  box([gL[0], gL[1] + 0.38, gL[2]], [0.08, 0.75, 0.08], '#3f5560');
  box([gR[0], gR[1] + 0.38, gR[2]], [0.08, 0.75, 0.08], '#3f5560');
  box([gTop[0], gTop[1], 0], [0.1, 0.08, 0.72], '#3f5560');
  segment([gL[0], gL[1] + 0.45, gL[2]], [gR[0], gR[1] + 0.45, gR[2]], s.gatePassed ? '#c6463a' : '#e07a6a', 1, true);
  label([gTop[0], gTop[1] + 0.25, 0], '光電閘', '#2f4550', 10);
  // 起點標記與距離 D
  const st = along(Gm.START + 0.1, 0.01, 0.24);
  segment(st, along(Gm.START + 0.1, 0.01, -0.24), '#2f6f5f', 1.5);
  label(along(Gm.START + 0.1 + Gm.D / 2, -0.35, 0.3), 'D = ' + Gm.D * 100 + ' cm', '#2f6f5f', 10, true);
  // 滑車（中心沿軌道 START + 位移）
  const sc = Gm.START + s.displacement / 100;
  const body = along(sc, 0.27);
  box(body, [0.8, 0.22, 0.42], '#4f86b8', -th);
  for (const ds of [-0.07, 0.07])
    for (const z of [-0.18, 0.18]) ring(along(sc + ds, 0.08, z), 0.07, 'xy', '#2f3f48', 2);
  // 滑車上的砝碼（模式 0：剩下的砝碼；模式 1：加重塊）
  const onCart = p.mode === 0 ? 6 - s.trialNo : s.trialNo - 1;
  for (let j = 0; j < onCart; j++)
    box(
      along(sc - 0.06 + 0.025 * (j % 6), 0.43 + 0.045 * Math.floor(j / 6)),
      [0.08, 0.04, 0.3],
      p.mode === 0 ? '#b88a3c' : '#6c757a',
      -th
    );
  // 滑輪與繩
  const rp = 0.16,
    attach = along(sc + 0.1, 0.3),
    pc = along(Gm.TRACK + 0.1, 0.3 - rp);
  ring(pc, rp, 'xy', '#5d6d73', 2.5);
  box([pc[0] - 0.12, (pc[1] + tableY) / 2, 0], [0.06, pc[1] - tableY, 0.06], '#5d6d73');
  segment(attach, [pc[0] + rp * n[0], pc[1] + rp * n[1], 0], '#444', 1.4);
  const drop = 0.4 + (s.displacement / 100) * k,
    hx = pc[0] + rp,
    hookY = pc[1] - drop;
  segment([hx, pc[1], 0], [hx, hookY, 0], '#444', 1.4);
  // 吊盤與砝碼
  const panY = hookY - 0.45;
  segment([hx, hookY, 0], [hx, panY, 0], '#555', 1.5);
  box([hx, panY - 0.02, 0], [0.34, 0.04, 0.34], '#8b969a');
  const nHang = p.mode === 0 ? s.trialNo : Math.max(1, Math.round(p.hang / 10));
  for (let j = 0; j < Math.min(nHang, 10); j++) box([hx, panY + 0.02 + 0.04 * j, 0], [0.26, 0.035, 0.26], '#b88a3c');
  label([hx + 0.55, panY + 0.1, 0], 'm = ' + (trial.hang * 1000).toFixed(0) + ' g', '#7a5a2e', 11);
  // 拉力箭頭（運動中）
  if (s.moving) {
    const a0 = along(sc + 0.15, 0.45),
      len = Math.min(1.2, 0.6 + 2 * trial.tension);
    arrow(a0, [a0[0] + len * u[0], a0[1] + len * u[1], 0], quantityColors.force, 'T');
    arrow(
      [hx - 0.35, panY - 0.2, 0],
      [hx - 0.35, panY - 0.2 - Math.min(1, 0.4 + 2 * trial.weight), 0],
      quantityColors.force,
      'mg'
    );
  }
  // 本次量測說明
  label(
    along(0.4, 1.25),
    '第 ' +
      s.trialNo +
      ' 次 · 滑車 M = ' +
      (trial.cart * 1000).toFixed(0) +
      ' g · 吊盤 m = ' +
      (trial.hang * 1000).toFixed(0) +
      ' g' +
      (p.compensate ? ' · 已平衡摩擦' : ''),
    '#365464',
    11
  );
  if (s.gatePassed)
    label(
      along(gateAt + 0.05, 1.05),
      't = ' + trial.tGate.toFixed(3) + ' s → a = 2D/t² = ' + s.accelMeasured.toFixed(3) + ' m/s²',
      '#a2402f',
      11
    );
  else if (!trial.moves) label(along(0.4, 0.95), '拉力 mg 小於最大靜摩擦：滑車不動', '#a2402f', 11);
  // a–F（或 a–1/M）記錄板
  if (!p.board) return;
  const ox = bx0 + 0.55,
    oy = by0 + 0.45,
    wX = bx1 - 0.3 - ox,
    hY = by1 - 0.45 - oy,
    z = bz + 0.01;
  const xs = sim.trials.map(r => r.axis),
    xMax = Math.max(...xs) * 1.12 || 1,
    yMax = Math.max(1e-6, ...sim.trials.map(r => Math.max(r.a, r.aApprox))) * 1.12;
  const P2 = (x, y) => [ox + (x / xMax) * wX, oy + (Math.max(-0.1 * yMax, Math.min(y, yMax)) / yMax) * hY, z];
  segment(P2(0, 0), P2(xMax, 0), '#33464f', 1.4);
  segment(P2(0, 0), P2(0, yMax), '#33464f', 1.4);
  label(P2(xMax * 0.86, -0.17 * yMax), p.mode === 0 ? 'F = mg (N)' : '1/M (1/kg)', '#33464f', 10);
  label(P2(0.02 * xMax, 1.04 * yMax), 'a (m/s²)', '#33464f', 10);
  label([ox - 0.25, oy + hY - 0.05, z], yMax.toPrecision(2), '#5b6f76', 9, true);
  label([ox + wX, oy - 0.3, z], xMax.toPrecision(2), '#5b6f76', 9, true);
  // 參考線：模式 0 為 a = F/(M₀ + 6Δm)；模式 1 為近似 a = mg·(1/M)
  if (p.mode === 0) segment(P2(0, 0), P2(xMax, xMax / sim.totalMass), '#8aa9b5', 1, true);
  else segment(P2(0, 0), P2(xMax, sim.trials[0].weight * xMax), '#b0a090', 1, true);
  const disc = (c, r, fill, stroke) => {
    const pts = [];
    for (let j = 0; j < 12; j++)
      pts.push([c[0] + r * Math.cos((j * Math.PI) / 6), c[1] + r * Math.sin((j * Math.PI) / 6), c[2] + 0.005]);
    polygon(pts, fill, stroke);
  };
  const done = [];
  sim.trials.forEach((r, i) => {
    const finished = r.moves ? i * sim.slot + r.tGate <= t + 1e-9 && r.tGate <= sim.runTime : i * sim.slot <= t;
    if (!finished) return;
    disc(P2(r.axis, r.aApprox), 0.045, '#ffffff', '#8c7d6c');
    disc(P2(r.axis, r.a), 0.06, '#c6463a', '#7c2a22');
    if (r.moves) done.push(r); // 滑車不動的點不在線性區，不納入擬合
  });
  // 已完成（且滑車有運動）資料點的最小平方直線
  if (done.length >= 2) {
    const N = done.length,
      sx = done.reduce((a, r) => a + r.axis, 0),
      sy = done.reduce((a, r) => a + r.a, 0),
      sxx = done.reduce((a, r) => a + r.axis * r.axis, 0),
      sxy = done.reduce((a, r) => a + r.axis * r.a, 0),
      den = N * sxx - sx * sx;
    if (Math.abs(den) > 1e-15 && Math.abs((N * sxy - sx * sy) / den) > 1e-12) {
      const slope = (N * sxy - sx * sy) / den,
        icpt = (sy - slope * sx) / N;
      const x0 = Math.max(0, icpt < 0 ? -icpt / slope : 0);
      segment(P2(x0, slope * x0 + icpt), P2(xMax, slope * xMax + icpt), '#2b6fd6', 1.6);
      label(
        [ox + wX * 0.45, by1 - 0.2, z],
        '擬合 a = ' +
          slope.toFixed(3) +
          (p.mode === 0 ? ' F ' : ' (1/M) ') +
          (icpt >= 0 ? '+ ' : '− ') +
          Math.abs(icpt).toFixed(3) +
          (p.mode === 0 ? ' · 1/斜率 = ' + (1 / slope).toFixed(3) + ' kg' : ''),
        '#2b5fae',
        10
      );
    }
  }
  label(
    [ox + wX * 0.45, by0 + 0.12, z],
    '● 量得 a　○ 以 mg/M 估計　虛線：' + (p.mode === 0 ? 'a = F/(M₀+6Δm)' : 'a = mg/M'),
    '#5b6f76',
    9
  );
}
