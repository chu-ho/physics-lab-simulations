'use strict';
// 均勻電場作功：鉛直平行板（上板高電位），等位面、電場箭頭、整條路徑與已走部分、A／B 標記及作功比較。
function drawUniformFieldWork(s) {
  const p = params,
    sim = simulation,
    k = 0.4,
    d = sim.d,
    W = sim.half,
    at3 = (x, y, z = 0) => [k * x, k * y, z];
  // 平行板
  box(at3(0, d + 0.25), [2 * W * k, 0.2, 1.4], '#d88b68');
  box(at3(0, -0.25), [2 * W * k, 0.2, 1.4], '#6996c2');
  label(at3(-W - 1.2, d), '+' + p.voltage + ' V', '#a2522e', 12);
  label(at3(-W - 1.2, 0), '0 V', '#3d6a96', 12);
  for (let x = -W + 1; x < W; x += 2) {
    label(at3(x, d + 0.9), '+', '#a2522e', 11, true);
    label(at3(x, -1.1), '−', '#3d6a96', 11, true);
  }
  // 等位面（每 1/8 板距）
  if (p.equipotential)
    for (let n = 1; n < 8; n++) {
      const y = (d * n) / 8;
      segment(at3(-W, y), at3(W, y), '#c3a0a8', 0.9, true);
      label(at3(W + 1.4, y - 0.3), ((p.voltage * n) / 8).toFixed(1) + ' V', '#8f6a72', 10, true);
    }
  // 電場箭頭（向下）
  if (p.fieldArrows && p.voltage > 0)
    for (let x = -W + 2; x <= W - 2; x += 4)
      arrow(at3(x, d - 0.6), at3(x, d - 0.6 - Math.min(2.2, d * 0.3)), '#6c9d95', x === -W + 2 ? 'E' : '');
  // 路徑：全程虛線、已走實線
  const pts = sim.pts;
  for (let i = 1; i < pts.length; i++) segment(at3(...pts[i - 1], -0.05), at3(...pts[i], -0.05), '#9aa8ad', 1.2, true);
  const steps = 80;
  let prev = null;
  for (let i = 0; i <= steps; i++) {
    const q = sim.sample((Math.min(t, sim.duration) * i) / steps),
      point = at3(q.cx, q.cy, 0.02);
    if (prev) segment(prev, point, '#d0782f', 2.4);
    prev = point;
  }
  // A、B
  sphere(at3(...sim.A, -0.02), 0.12, '#3b8a5c');
  label(at3(sim.A[0], sim.A[1] + 0.9), 'A  V = ' + sim.VA.toFixed(1) + ' V', '#2f6e49', 11);
  sphere(at3(...sim.B, -0.02), 0.12, '#7b5ea8');
  label(at3(sim.B[0], sim.B[1] - 1.3), 'B  V = ' + sim.VB.toFixed(1) + ' V', '#5c4580', 11);
  // 電荷、電力與外力（緩慢移動時等大反向）
  const color = p.q >= 0 ? '#cd5f52' : '#4c84bf',
    here = at3(s.cx, s.cy, 0.04);
  sphere(here, 0.16, color);
  label([here[0] - 0.7, here[1] + 0.15, here[2]], (p.q >= 0 ? '+' : '') + p.q + ' nC', color, 11);
  if (p.q !== 0 && p.voltage > 0) {
    const down = p.q > 0 ? -1 : 1;
    arrow(here, [here[0], here[1] + 0.9 * down, here[2]], quantityColors.force, 'qE');
    arrow([here[0] + 0.3, here[1], here[2]], [here[0] + 0.3, here[1] - 0.9 * down, here[2]], '#7a8a90', 'F外');
  }
  // 讀數與比較表
  label(
    at3(0, d + 2.4),
    sim.pathName +
      ' · W電 = ' +
      s.workField.toFixed(2) +
      ' nJ · ΔU = ' +
      s.deltaU.toFixed(2) +
      ' nJ · E = ' +
      sim.E.toFixed(0) +
      ' V/m',
    '#365464',
    12
  );
  label(
    at3(0, -2.6),
    'A→B 電力作功：' + sim.compare.map(c => c.name + ' ' + c.W.toFixed(2)).join(' ／ ') + ' nJ',
    '#5b6f76',
    11
  );
  label(
    at3(0, -3.6),
    'q(V_A − V_B) = ' +
      (p.q * (sim.VA - sim.VB)).toFixed(2) +
      ' nJ' +
      (sim.closed ? ' · 閉合路徑回到 A 後淨作功 0' : ''),
    '#5b6f76',
    11
  );
}
