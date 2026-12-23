'use strict';
// 水波槽：兩個波源到同一點的距離差，決定那裡加強還是抵銷。
function drawTwoSourceInterference(s) {
  const sim = simulation,
    b = sim.base,
    N = Math.max(32, Math.ceil(84 / params.lambda)),
    gain = params.gain,
    ink = ['#d9793a', '#7443ad'];
  // 相鄰格共用頂點，每個頂點只算一次。
  const at = n => -7 + (14 * n) / N,
    corner = Array.from({ length: N + 1 }, (_, j) =>
      Array.from({ length: N + 1 }, (_, i) => {
        const q = sim.field(at(i), at(j), t);
        return [at(i), b + gain * (params.sourceView === 1 ? q.u1 : params.sourceView === 2 ? q.u2 : q.u), at(j)];
      })
    );
  for (let j = 0; j < N; j++)
    for (let i = 0; i < N; i++) {
      // 顏色隨位移連續變化（波峰淺、波谷深），不畫格線：
      // 又描格線時，網格與波紋會疊出假條紋。描邊用同色，蓋住相鄰格之間的縫。
      const y = (corner[j][i][1] + corner[j + 1][i + 1][1] + corner[j][i + 1][1] + corner[j + 1][i][1]) / 4 - b,
        k = Math.max(-1, Math.min(1, y / (2 * gain * params.A))),
        end = k >= 0 ? [240, 250, 252] : [28, 92, 134],
        mix = Math.abs(k) ** 0.8,
        rgb =
          'rgb(' + end.map((c, n) => Math.round([126, 184, 208][n] + (c - [126, 184, 208][n]) * mix)).join(',') + ')';
      polygon([corner[j][i], corner[j][i + 1], corner[j + 1][i + 1], corner[j + 1][i]], rgb, rgb);
    }
  kitFlush();
  kitLine(
    [
      [-7, b, -7],
      [7, b, -7],
      [7, b, 7],
      [-7, b, 7],
      [-7, b, -7]
    ],
    '#5b7078',
    3
  );
  const lift = (x, z) => [x, b + 0.05, z],
    draw = (lines, color) => {
      for (const line of lines) kitLine(line.points, color, 2.2, true);
    };
  if (params.nodes) draw(sim.nodeLines, '#24424d');
  if (params.antinodes) draw(sim.antinodeLines, '#e0b24a');
  if (params.fronts)
    sim.sources.forEach((src, n) => {
      const phase = n ? (params.phase * Math.PI) / 180 : 0;
      for (let m = -20; m <= 20; m++) {
        const r = (sim.omega * t - phase + TAU * m) / sim.k;
        if (r <= 0 || r > 10) continue;
        let run = [];
        for (let j = 0; j <= 65; j++) {
          const p = lift(src[0] + r * Math.cos((j * TAU) / 64), r * Math.sin((j * TAU) / 64));
          if (j < 65 && Math.abs(p[0]) <= 7 && Math.abs(p[2]) <= 7) run.push(p);
          else {
            kitLine(run, ink[n], 1.4);
            run = [];
          }
        }
      }
    });
  kitFlush();
  // 兩個點波源：振動桿與沾水的小球
  const bar = b + 1.9;
  kitCylinder([-7, bar, 0], [7, bar, 0], 0.09, kitPalette.steel, { sides: 10 });
  for (const x of [-7, 7]) kitCylinder([x, 0, 0], [x, bar, 0], 0.1, kitPalette.dark, { sides: 10 });
  const q = sim.field(params.trackX, params.trackZ, t),
    spot = point(s),
    paths = [q.r1, q.r2];
  sim.sources.forEach((src, n) => {
    const y = b + 0.12 + 0.12 * Math.sin(sim.omega * t - (n * params.phase * Math.PI) / 180);
    kitCylinder([src[0], y, 0], [src[0], bar, 0], 0.06, kitPalette.dark, { sides: 8 });
    sphere([src[0], y, 0], 0.2, ink[n]);
    label([src[0], bar + 0.3, 0], '波源 ' + (n + 1), ink[n], 12);
    segment(lift(src[0], 0), lift(params.trackX, params.trackZ), ink[n], 3);
  });
  kitCylinder(spot, [spot[0], spot[1] + 0.8, spot[2]], 0.05, kitPalette.red, { sides: 8 });
  sphere(spot, 0.2, kitPalette.red);
  label([spot[0], spot[1] + 1.05, spot[2]], '探針', '#a8432f', 12);
  // 把兩段路程攤平比較，一格就是一個波長
  const L = params.lambda,
    gap = q.r2 - q.r1,
    most = Math.max(...paths, L) * 1.1,
    level = q.envelope / (2 * params.A);
  kitBoard([-6, sim.boardY, -7], 12, 4.6, '兩段路程（一格＝一個波長 λ）', at => {
    const U = r => 0.17 + (0.6 * r) / most;
    paths.forEach((r, n) => {
      const top = 0.84 - 0.24 * n,
        low = top - 0.15;
      for (let k = 0; k * L < r - 1e-9; k++)
        polygon(
          [
            at(U(k * L), low),
            at(U(Math.min(r, (k + 1) * L)), low),
            at(U(Math.min(r, (k + 1) * L)), top),
            at(U(k * L), top)
          ],
          k % 2 ? ink[n] + '77' : ink[n],
          '#ffffff'
        );
      label(at(0.085, low + 0.05), '波源 ' + (n + 1), ink[n], 11);
      label(at(0.9, low + 0.05), (r / L).toFixed(2) + ' λ', ink[n], 11);
    });
    const [a, c] = [Math.min(...paths), Math.max(...paths)];
    for (const r of [a, c]) kitLine([at(U(r), 0.3), at(U(r), 0.88)], '#a8432f', 1.5, true);
    kitLine([at(U(a), 0.34), at(U(c), 0.34)], '#a8432f', 3);
    label(at(0.5, 0.19), '波程差 ' + Math.abs(gap / L).toFixed(2) + ' 個波長', '#a8432f', 12);
    label(
      at(0.5, 0.02),
      (params.phase ? '兩源初相差 ' + params.phase + '°；' : '') +
        '合成振幅 ' +
        q.envelope.toFixed(2) +
        ' m：' +
        (level > 0.97 ? '完全加強' : level < 0.03 ? '完全抵銷' : '介於兩者之間'),
      '#24424d',
      12
    );
  });
  if (params.sourceView) label([0, b - 0.6, 7], '只畫出波源 ' + params.sourceView + ' 的波', '#4f6b73', 12);
}
