'use strict';
function drawTwoSourceInterference(s) {
  const sim = simulation,
    b = sim.base,
    N = Math.max(32, Math.ceil(84 / params.lambda)),
    gain = params.gain;
  const height = (x, z) => {
    const q = sim.field(x, z, t);
    return b + gain * (params.sourceView === 1 ? q.u1 : params.sourceView === 2 ? q.u2 : q.u);
  };
  // 相鄰格共用頂點，每個頂點只算一次。
  const at = n => -7 + (14 * n) / N,
    corner = Array.from({ length: N + 1 }, (_, j) =>
      Array.from({ length: N + 1 }, (_, i) => [at(i), height(at(i), at(j)), at(j)])
    );
  for (let j = 0; j < N; j++)
    for (let i = 0; i < N; i++) {
      const x = -7 + (14 * i) / N,
        z = -7 + (14 * j) / N,
        dx = 14 / N,
        y = height(x + dx / 2, z + dx / 2) - b;
      // 顏色隨位移連續變化（波峰橘、波谷藍、零位移淡色），不畫格線：
      // 只分正負兩色又描格線時，網格與波紋會疊出假條紋。描邊用同色，蓋住相鄰格之間的縫。
      const k = Math.max(-1, Math.min(1, y / (2 * gain * params.A))),
        ink = k >= 0 ? [217, 150, 102] : [86, 158, 194],
        mix = Math.abs(k) ** 0.7,
        rgb = ink.map((c, n) => Math.round([214, 224, 218][n] + (c - [214, 224, 218][n]) * mix));
      polygon(
        [corner[j][i], corner[j][i + 1], corner[j + 1][i + 1], corner[j + 1][i]],
        'rgb(' + rgb.join(',') + ')',
        'rgb(' + rgb.join(',') + ')'
      );
    }
  const drawLines = (lines, color) => {
    for (const line of lines) {
      for (let i = 1; i < line.points.length; i++) segment(line.points[i - 1], line.points[i], color, 2);
    }
  };
  if (params.nodes) drawLines(sim.nodeLines, '#e1d9f5');
  if (params.antinodes) drawLines(sim.antinodeLines, '#e8bf68');
  for (let n = 0; n < 2; n++) {
    const src = sim.sources[n];
    sphere(src, 0.12, n ? '#71c9da' : '#efaa70');
    label([src[0], b + 1.5, 0], '源' + (n + 1), n ? '#71c9da' : '#efaa70', 12);
    if (params.fronts) {
      const phase = n ? (params.phase * Math.PI) / 180 : 0;
      for (let m = -20; m <= 20; m++) {
        const r = (sim.omega * t - phase + 2 * Math.PI * m) / sim.k;
        if (r <= 0 || r > 10) continue;
        let prev = null;
        for (let j = 0; j <= 64; j++) {
          const ang = (j * 2 * Math.PI) / 64,
            x = src[0] + r * Math.cos(ang),
            z = r * Math.sin(ang),
            p = [x, b + 0.06, z];
          if (Math.abs(x) <= 7 && Math.abs(z) <= 7) {
            if (prev) segment(prev, p, n ? '#71c9da' : '#efaa70', 1);
            prev = p;
          } else prev = null;
        }
      }
    }
  }
  sphere(point(s), 0.105, '#f7d279');
  label([s.x, point(s)[1] + 0.4, s.z], '合成追蹤點', '#f7d279', 10);
  // 說明文字放在最大倍率時波面最高處上方，不再固定在 y≈6，取景才不會為了文字留一大段空白。
  const top = b + 10 * params.A;
  label([-6, top + 1.1, -6], '等幅徑向相位波；白：節線／金：腹線', '#4f6b73', 11);
  label(
    [-6, top + 0.6, -6],
    '波面：' + ['兩源合成', '僅源1', '僅源2'][params.sourceView] + '；垂直倍率 ×' + gain,
    '#4f6b73',
    11
  );
}
