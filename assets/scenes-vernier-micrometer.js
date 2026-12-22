'use strict';
// 游標尺與螺旋測微器：3D 儀器、即時讀數、上方放大窗（對齊刻線紅色高亮）。
function vmFlush() {
  primitives.sort((a, b) => b.depth - a.depth);
  for (const item of primitives) item.paint();
  primitives = [];
}
function vmPanel(cx, cy, w, h, title) {
  polygon(
    [
      [cx - w / 2, cy - h / 2, -0.02],
      [cx + w / 2, cy - h / 2, -0.02],
      [cx + w / 2, cy + h / 2, -0.02],
      [cx - w / 2, cy + h / 2, -0.02]
    ],
    '#fbfaf3',
    '#9aa9ad'
  );
  label([cx, cy + h / 2 + 0.3, 0], title, '#2f4650', 11);
}
function drawVernierMicrometer(s) {
  if (simulation.mode) vmDrawMicrometer(s);
  else vmDrawCaliper(s);
}
function vmDrawCaliper(s) {
  const S = simulation.scene,
    k = S.scale,
    x0 = S.x0,
    N = simulation.N,
    e = params.zero,
    L = params.length,
    X = mm => x0 + mm * k,
    jawX = X(s.opening),
    zeroMm = s.opening + e,
    r = simulation.read(zeroMm),
    step = 1 - 1 / N;
  // 待測物、固定量爪、主尺
  box([X(L / 2), -0.65, 0], [L * k, 0.7, 0.35], '#e2b86b');
  label([X(L / 2), -1.25, 0.2], '待測物 ' + L.toFixed(4) + ' mm', '#7a5a1c', 11);
  box([x0 - 0.2, -0.45, 0], [0.4, 1.4, 0.12], '#a9b6ba');
  box([x0 + (S.mainMax * k) / 2 - 0.2, 0.55, 0], [S.mainMax * k + 0.8, 0.5, 0.12], '#d9dfe0');
  vmFlush();
  // 主尺刻度（1 mm），每 10 mm 標 cm 數
  for (let i = 0; i <= S.mainMax; i++) {
    const len = i % 10 === 0 ? 0.2 : i % 5 === 0 ? 0.14 : 0.08;
    segment([X(i), 0.8, 0.065], [X(i), 0.8 - len, 0.065], '#24343a', 1);
    if (i % 10 === 0) label([X(i), 0.92, 0.065], String(i / 10), '#24343a', 10, true);
  }
  label([X(S.mainMax) + 0.15, 0.92, 0.065], 'cm', '#24343a', 10, true);
  // 游標板與活動量爪
  const vEnd = zeroMm + N * step;
  box([(X(zeroMm - 1) + X(vEnd + 1)) / 2, 0.3, 0.1], [X(vEnd + 1) - X(zeroMm - 1), 0.46, 0.06], '#eef1ee');
  box([jawX + 0.2, -0.45, 0.02], [0.4, 1.4, 0.12], '#8fa3a9');
  vmFlush();
  // 游標刻線：第 k 條在零點右方 k(1 − 1/N) mm，對齊的那條紅色
  const labelEvery = N / 10;
  for (let j = 0; j <= N; j++) {
    const x = X(zeroMm + j * step),
      hit = j === r.k,
      len = j % labelEvery === 0 ? 0.16 : 0.09;
    segment([x, 0.53, 0.135], [x, 0.53 - len, 0.135], hit ? '#d0342c' : '#24343a', hit ? 2 : 1);
    if (j % (labelEvery * (N === 50 ? 2 : 1)) === 0)
      label([x, 0.12, 0.135], String(j / labelEvery), '#24343a', 9, true);
  }
  if (r.k > 0 || zeroMm % 1 !== 0) segment([X(r.main + r.k), 0.8, 0.07], [X(r.main + r.k), 0.6, 0.07], '#d0342c', 2);
  sphere([X(zeroMm), 0.56, 0.14], 0.035, '#d0342c');
  label([X(zeroMm) + 0.2, -1.75, 0.2], '↑ 活動量爪／游標零點', '#365464', 10);
  // 放大窗
  if (params.zoomView) {
    const m = 0.42,
      half = 4.2,
      cy = 3.3,
      h = 1.6;
    const drawWindow = (cx, center, title) => {
      vmPanel(cx, cy, half * m * 2 + 0.3, h, title);
      vmFlush();
      const px = mm => cx + (mm - center) * m;
      segment([cx - half * m, cy, 0], [cx + half * m, cy, 0], '#9aa9ad', 1);
      for (let i = Math.ceil(center - half); i <= Math.floor(center + half); i++) {
        const hit = i === r.main + r.k,
          len = i % 10 === 0 ? 0.5 : i % 5 === 0 ? 0.38 : 0.26;
        segment([px(i), cy, 0], [px(i), cy + len, 0], hit ? '#d0342c' : '#24343a', hit ? 2.4 : 1.2);
        if (i % 5 === 0) label([px(i), cy + 0.62, 0], i + ' mm', '#24343a', 10);
      }
      for (let j = 0; j <= N; j++) {
        const at = zeroMm + j * step;
        if (Math.abs(at - center) > half) continue;
        const hit = j === r.k,
          len = j % labelEvery === 0 ? 0.42 : 0.26;
        segment([px(at), cy, 0], [px(at), cy - len, 0], hit ? '#d0342c' : '#3a6f8f', hit ? 2.4 : 1.2);
        if (j % labelEvery === 0) label([px(at), cy - 0.5, 0], String(j / labelEvery), '#3a6f8f', 10);
      }
      label([cx - half * m + 0.4, cy + 0.12, 0], '主尺', '#24343a', 9);
      label([cx - half * m + 0.4, cy - 0.25, 0], '游標', '#3a6f8f', 9);
    };
    drawWindow(-2.4, zeroMm, '游標零點在主尺 ' + r.main + ' mm 之後');
    drawWindow(2.4, zeroMm + r.k * step, '第 ' + r.k + ' 條游標刻線對齊主尺');
  }
  // 讀數說明
  const fix = v => v.toFixed(2);
  label(
    [0, 1.55, 0],
    '主尺 ' +
      r.main +
      ' mm + ' +
      r.k +
      ' × ' +
      (1 / N).toFixed(2) +
      ' mm = 讀數 ' +
      fix(r.reading) +
      ' mm（' +
      N +
      ' 分度，精度 ' +
      (1 / N).toFixed(2) +
      ' mm）',
    '#2f4650',
    12
  );
  label(
    [0, 1.22, 0],
    '修正後 = ' +
      fix(r.reading) +
      ' − (' +
      e.toFixed(3) +
      ') = ' +
      (r.reading - e).toFixed(3) +
      ' mm · 真值 ' +
      L.toFixed(4) +
      ' mm' +
      (t >= simulation.events[0].t - 1e-9 ? ' · 已夾緊' : ' · 夾緊中'),
    '#a15b36',
    11
  );
}
function vmDrawMicrometer(s) {
  const S = simulation.scene,
    k = S.scale,
    y0 = S.axisY,
    e = params.zero,
    L = params.length,
    xa = S.anvil,
    spindleX = xa + s.opening * k,
    readMm = s.opening + e,
    edge = S.sleeve0 + readMm * k,
    r = simulation.read(readMm),
    exact = r.exactDiv + (r.thimbleDiv === 0 && r.exactDiv > 25 ? -50 : 0),
    sleeveEnd = S.sleeve0 + 25.5 * k;
  // 尺架（C 形）、測砧、待測物
  box([xa - 0.35, y0, 0], [0.7, 0.36, 0.36], '#a9b6ba');
  box([xa - 0.55, y0 / 2 - 0.1, 0], [0.4, y0 + 0.2, 0.34], '#5d7f8a');
  box([(xa - 0.75 + S.sleeve0 - 0.4) / 2, 0.05, 0], [S.sleeve0 - 0.4 - xa + 0.75, 0.4, 0.34], '#5d7f8a');
  box([S.sleeve0 - 0.6, y0 / 2 - 0.1, 0], [0.4, y0 + 0.2, 0.34], '#5d7f8a');
  box([xa + (L * k) / 2, y0, 0], [L * k, 0.56, 0.56], '#e2b86b');
  label([xa + (L * k) / 2, y0 + 0.55, 0], '待測物 ' + L.toFixed(4) + ' mm', '#7a5a1c', 11);
  // 測軸與套管
  box([(spindleX + S.sleeve0 - 0.8) / 2, y0, 0], [S.sleeve0 - 0.8 - spindleX, 0.24, 0.24], '#c4ccce');
  box([(S.sleeve0 - 0.8 + sleeveEnd) / 2, y0, 0], [sleeveEnd - S.sleeve0 + 0.8, 0.5, 0.5], '#e4e8e6');
  vmFlush();
  // 套管刻度：參考線、上方 1 mm、下方半 mm（套筒邊緣右側被遮住）
  const z = 0.255;
  segment([S.sleeve0 - 0.1, y0, z], [edge, y0, z], '#24343a', 1.2);
  for (let i = 0; i <= 51; i++) {
    const mm = i / 2,
      x = S.sleeve0 + mm * k;
    if (x > edge + 1e-9) break;
    const up = i % 2 === 0;
    segment([x, y0, z], [x, y0 + (up ? (i % 10 === 0 ? 0.2 : 0.13) : -0.13), z], '#24343a', 1);
    if (up && i % 10 === 0) label([x, y0 + 0.3, z], String(mm), '#24343a', 10, true);
  }
  // 套筒：圓柱 + 斜邊上 50 格，參考線處的刻線紅色
  const R = 0.42,
    len = 1.5,
    sides = 30,
    rel = p => [p[0] - eye[0], p[1] - eye[1], p[2] - eye[2]];
  for (let i = 0; i < sides; i++) {
    const a = (TAU * i) / sides,
      b = (TAU * (i + 1)) / sides,
      mid = (a + b) / 2,
      n = [0, Math.cos(mid), Math.sin(mid)],
      c = [edge + len / 2, y0 + R * n[1], R * n[2]];
    if (dot(n, rel(c)) > 0) continue;
    const shade = Math.round(150 + 60 * Math.max(0, n[1] * 0.6 + n[2] * 0.5));
    polygon(
      [
        [edge, y0 + R * Math.cos(a), R * Math.sin(a)],
        [edge + len, y0 + R * Math.cos(a), R * Math.sin(a)],
        [edge + len, y0 + R * Math.cos(b), R * Math.sin(b)],
        [edge, y0 + R * Math.cos(b), R * Math.sin(b)]
      ],
      `rgb(${shade},${shade + 8},${shade + 10})`
    );
  }
  vmFlush();
  const nearest = Math.round(r.exactDiv) % 50;
  for (let j = 0; j < 50; j++) {
    const a = Math.PI / 2 + (TAU * (j - r.exactDiv)) / 50,
      n = [0, Math.cos(a), Math.sin(a)],
      p0 = [edge, y0 + R * n[1], R * n[2]];
    if (dot(n, rel(p0)) > 0) continue;
    const hit = j === nearest,
      l = j % 5 === 0 ? 0.3 : 0.18;
    segment(p0, [edge + l, y0 + R * n[1], R * n[2]], hit ? '#d0342c' : '#24343a', hit ? 2 : 1);
    if (j % 5 === 0) label([edge + 0.45, y0 + (R + 0.02) * n[1], (R + 0.02) * n[2]], String(j), '#24343a', 9, true);
  }
  label([edge + len / 2, y0 - 0.95, 0], '套筒（50 格 = 0.5 mm）', '#365464', 10);
  // 放大窗：套管讀數 + 套筒格數
  if (params.zoomView) {
    const cy = 3.55,
      m = 0.9,
      px = mm => 0.4 + (mm - readMm) * m;
    vmPanel(
      0,
      cy,
      6.4,
      1.9,
      '放大：套管讀 ' + r.sleeveMm.toFixed(1) + ' mm，參考線對準套筒 ' + r.thimbleDiv.toFixed(1) + ' 格'
    );
    vmFlush();
    segment([-3, cy, 0], [0.4, cy, 0], '#24343a', 1.2);
    for (let i = Math.ceil((readMm - 3.6) * 2); i <= Math.floor(readMm * 2); i++) {
      if (i < 0) continue;
      const mm = i / 2,
        up = i % 2 === 0;
      segment([px(mm), cy, 0], [px(mm), cy + (up ? 0.4 : -0.4), 0], '#24343a', 1.4);
      if (up) label([px(mm), cy + 0.5, 0], String(mm), '#24343a', 10);
    }
    segment([0.4, cy - 0.85, 0], [0.4, cy + 0.85, 0], '#3a6f8f', 2);
    for (let d = -5; d <= 5; d++) {
      const j0 = Math.round(exact) + d,
        y = cy - (j0 - exact) * 0.15;
      if (Math.abs(y - cy) > 0.82) continue;
      const j = ((j0 % 50) + 50) % 50,
        hit = j === nearest;
      segment([0.4, y, 0], [0.4 + (j % 5 === 0 ? 0.55 : 0.32), y, 0], hit ? '#d0342c' : '#3a6f8f', hit ? 2.4 : 1.2);
      if (j % 5 === 0) label([1.25, y - 0.02, 0], String(j), '#3a6f8f', 10);
    }
    label([1.6, cy - 1.2, 0], '套筒每格 0.01 mm，估讀到 0.1 格 = 0.001 mm', '#3a6f8f', 10);
  }
  label(
    [0, -1.0, 0],
    '套管 ' +
      r.sleeveMm.toFixed(1) +
      ' mm + ' +
      r.thimbleDiv.toFixed(1) +
      ' 格 × 0.01 mm = 讀數 ' +
      r.reading.toFixed(3) +
      ' mm' +
      (r.halfShown ? '（已露出半毫米刻線）' : ''),
    '#2f4650',
    12
  );
  label(
    [0, -1.4, 0],
    '修正後 = ' +
      r.reading.toFixed(3) +
      ' − (' +
      e.toFixed(3) +
      ') = ' +
      (r.reading - e).toFixed(3) +
      ' mm · 真值 ' +
      L.toFixed(4) +
      ' mm' +
      (t >= simulation.events[0].t - 1e-9 ? ' · 已夾緊' : ' · 旋進中'),
    '#a15b36',
    11
  );
}
