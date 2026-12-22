'use strict';
// 打點計時器：軌道、滑車、計時器、紙帶（軌道上隨滑車移動 + 前方攤開）、懸掛重物、x–t 與 v–t 小圖。
function ttFlush() {
  primitives.sort((a, b) => b.depth - a.depth);
  for (const item of primitives) item.paint();
  primitives = [];
}
function ttPanel(cx, cy, w, h, z) {
  polygon(
    [
      [cx - w / 2, cy - h / 2, z],
      [cx + w / 2, cy - h / 2, z],
      [cx + w / 2, cy + h / 2, z],
      [cx - w / 2, cy + h / 2, z]
    ],
    '#fbfaf3',
    '#9aa9ad'
  );
}
function drawTickerTape(s) {
  const sim = simulation,
    run = sim.run,
    tp = sim.tape,
    { K, TIMER_X } = sim.scene,
    tPhys = s.tPhys,
    xNow = run.x(tPhys),
    rear = s.x,
    made = tp.dots.filter(d => d.t <= tPhys + 1e-12),
    done = tp.intervals.filter(q => q.tEnd <= tPhys + 1e-12),
    trackEnd = 3.2,
    trackTop = 0.2,
    graphZ = -1.1;
  // 軌道、紙帶底、小圖底板先畫
  box([(-4.4 + trackEnd) / 2, 0.1, 0], [trackEnd + 4.4, 0.2, 0.8], '#c9d3d4');
  const showGraphs = params.graphs;
  const panels = { xt: [-2.5, 2.45], vt: [1.5, 2.45] },
    pw = 3.4,
    ph = 2.0;
  if (showGraphs) {
    ttPanel(...panels.xt, pw, ph, graphZ);
    ttPanel(...panels.vt, pw, ph, graphZ);
  }
  // 攤開的紙帶（前方桌面）
  const stripX0 = -4.3,
    stripZ = 1.7,
    maxX = run.x(run.tEnd),
    stripLen = Math.max(1.2, K * maxX + 0.6);
  polygon(
    [
      [stripX0 - 0.3, 0, stripZ - 0.18],
      [stripX0 - 0.3 + stripLen, 0, stripZ - 0.18],
      [stripX0 - 0.3 + stripLen, 0, stripZ + 0.18],
      [stripX0 - 0.3, 0, stripZ + 0.18]
    ],
    '#f6f0dc',
    '#cbbf98'
  );
  ttFlush();
  // 軌道上的紙帶：捲軸 → 計時器 → 滑車後端
  const rollX = -4.7;
  polygon(
    [
      [rollX, trackTop + 0.01, -0.09],
      [rear, trackTop + 0.01, -0.09],
      [rear, trackTop + 0.01, 0.09],
      [rollX, trackTop + 0.01, 0.09]
    ],
    '#f6f0dc',
    '#cbbf98'
  );
  ring([rollX - 0.1, 0.35, 0], 0.18, 'xy', '#a89a6c', 2);
  for (const d of made) {
    const x = TIMER_X + K * (xNow - d.x);
    if (x < rollX) continue;
    const isCount = d.n % 5 === 0;
    sphere([x, trackTop + 0.03, 0], isCount ? 0.035 : 0.022, isCount ? '#1f2a30' : '#4a5a60');
  }
  // 計時器
  box([TIMER_X, 0.5, 0], [0.5, 0.55, 0.7], '#5d7f8a');
  label([TIMER_X, 1.05, 0], '打點計時器 ' + params.freq + ' Hz', '#2f4650', 11);
  // 滑車
  box([rear + 0.4, 0.47, 0], [0.8, 0.34, 0.6], '#d88b68');
  for (const dx of [0.15, 0.65]) for (const dz of [-0.3, 0.3]) sphere([rear + dx, 0.28, dz], 0.08, '#3d4a50');
  // 拉力來源
  const pulley = [trackEnd + 0.15, 0.6, 0];
  if (params.mode) {
    ring(pulley, 0.18, 'xy', '#526c77', 2.5);
    segment([rear + 0.8, 0.55, 0], [pulley[0], pulley[1] + 0.18, 0], '#3d4a50', 1.2);
    const wy = 0.1 - K * xNow;
    segment([pulley[0] + 0.18, pulley[1], 0], [pulley[0] + 0.18, wy + 0.2, 0], '#3d4a50', 1.2);
    box([pulley[0] + 0.18, wy, 0], [0.32, 0.4, 0.32], '#7a6a9a');
    label([pulley[0] + 0.75, wy, 0], 'm = ' + params.hang.toFixed(2) + ' kg', '#4e3f73', 11);
    label([rear + 0.4, 0.95, 0], 'M = ' + params.cart.toFixed(1) + ' kg · μ = ' + params.mu.toFixed(2), '#8a3f22', 10);
  } else if (run.a > 0) {
    arrow([rear + 0.85, 0.47, 0], [rear + 0.85 + 0.35 + 0.25 * run.a, 0.47, 0], quantityColors.force, '定力');
  }
  // 攤開的紙帶：點、計數點序號、相鄰距離
  let lastLabelX = -Infinity;
  for (const d of made) {
    const x = stripX0 + K * d.x,
      isCount = d.n % 5 === 0;
    sphere([x, 0.02, stripZ], isCount ? 0.04 : 0.024, isCount ? '#1f2a30' : '#4a5a60');
    if (isCount) {
      segment([x, 0.01, stripZ - 0.18], [x, 0.01, stripZ - 0.3], '#1f2a30', 1);
      if (x - lastLabelX > 0.28) {
        label([x, 0, stripZ + 0.5], String(d.n / 5), '#1f2a30', 10);
        lastLabelX = x;
      }
    }
  }
  let lastS = -Infinity;
  done.forEach((q, i) => {
    const xa = stripX0 + K * tp.counts[i].x,
      xb = stripX0 + K * tp.counts[i + 1].x;
    if (xb - xa < 0.45 || (xa + xb) / 2 - lastS < 0.7) return;
    lastS = (xa + xb) / 2;
    label([lastS, 0, stripZ - 0.55], (q.s * 100).toFixed(2) + ' cm', '#a15b36', 10);
  });
  label(
    [stripX0 + stripLen / 2 - 0.3, 0, stripZ + 0.95],
    '攤開的紙帶：每 5 點一個計數點，T = ' + tp.T.toFixed(3) + ' s',
    '#2f4650',
    11
  );
  // 小圖
  if (showGraphs) {
    const tMax = Math.max(run.tEnd, 1e-6);
    const axes = ([cx, cy], yMax, title, yUnit) => {
      const x0 = cx - pw / 2 + 0.35,
        y0 = cy - ph / 2 + 0.3,
        w = pw - 0.6,
        h = ph - 0.65;
      segment([x0, y0, graphZ], [x0 + w, y0, graphZ], '#546c76', 1);
      segment([x0, y0, graphZ], [x0, y0 + h, graphZ], '#546c76', 1);
      label([cx, cy + ph / 2 - 0.05, graphZ], title, '#2f4650', 11);
      label([x0 + w, y0 - 0.25, graphZ], tMax.toFixed(2) + ' s', '#546c76', 9);
      label([x0 - 0.05, y0 + h + 0.05, graphZ], yMax.toFixed(yMax < 1 ? 2 : 1) + ' ' + yUnit, '#546c76', 9);
      const P = (tt, v) => [x0 + (w * tt) / tMax, y0 + (h * v) / (yMax || 1), graphZ];
      segment(P(tPhys, 0), P(tPhys, yMax), '#ffb36b', 1, true);
      return P;
    };
    // x–t：真實曲線（淡）+ 計數點
    const xMax = Math.max(maxX * 100, 1);
    const PX = axes(panels.xt, xMax, 'x–t（計數點）', 'cm');
    for (let i = 0; i < 40; i++)
      segment(
        PX((tMax * i) / 40, run.x((tMax * i) / 40) * 100),
        PX((tMax * (i + 1)) / 40, run.x((tMax * (i + 1)) / 40) * 100),
        '#b7c7c4',
        1.2
      );
    for (const c of tp.counts) if (c.t <= tPhys + 1e-12) sphere(PX(c.t, c.x * 100), 0.05, '#1f2a30');
    // v–t：中點平均速度 + 真實 v + 擬合直線
    const vMax =
      Math.max(0.1, ...tp.intervals.map(q => q.vBar), run.v0, run.v(Math.min(run.tEnd, run.tStop - 1e-12))) * 1.1;
    const PV = axes(panels.vt, vMax, 'v–t（v̄ 標在區間中點）', 'm/s');
    segment(PV(0, run.v(0)), PV(Math.min(tMax, run.tStop), run.v(Math.min(tMax, run.tStop) - 1e-12)), '#b7c7c4', 1.2);
    for (const q of done) sphere(PV(q.tMid, q.vBar), 0.055, '#c0392b');
    const fit = tp.fit(done.length);
    if (fit.ok) {
      const clampV = v => Math.max(0, Math.min(vMax, v));
      segment(PV(0, clampV(fit.b)), PV(tMax, clampV(fit.b + fit.a * tMax)), '#c0392b', 1, true);
    }
    label(
      [panels.vt[0], panels.vt[1] - ph / 2 - 0.4, graphZ],
      fit.ok
        ? '紙帶 a = ' + fit.a.toFixed(3) + ' m/s² · 真值 ' + run.a.toFixed(3) + ' m/s²'
        : '真值 a = ' + run.a.toFixed(3) + ' m/s²（需兩段以上才可推算）',
      '#a15b36',
      11
    );
  }
  // 狀態列
  const last = done.at(-1),
    prev = done.at(-2);
  label(
    [-0.5, 3.95, graphZ],
    't = ' +
      tPhys.toFixed(3) +
      ' s · 已打 ' +
      made.length +
      ' 點' +
      (last ? ' · 最新 s = ' + (last.s * 100).toFixed(2) + ' cm' : '') +
      (prev
        ? ' · Δs = ' +
          ((last.s - prev.s) * 100).toFixed(2) +
          ' cm（aT² = ' +
          (run.a * tp.T * tp.T * 100).toFixed(2) +
          ' cm）'
        : ''),
    '#2f4650',
    11
  );
}
