'use strict';
// Melde 弦振動場景：振動器—弦—滑輪—砝碼。畫出目前弦形（慢動作）、振幅包絡與共振時的波節。
function drawMeldeString(s) {
  const m = simulation.melde,
    L = params.L,
    k = 7 / Math.max(L, 1.75),
    xa = (-L * k) / 2,
    xb = (L * k) / 2,
    base = 2,
    q = m.profile(s.massGram),
    disp = 0.04 * params.gain,
    ph = 2 * Math.PI * m.VISUAL_F * t,
    X = x => xa + x * k;
  // 桌面
  box([(xa + xb) / 2 - 0.3, 1.45, 0], [xb - xa + 1.8, 0.12, 1.6], '#c9b48f');
  primitives.sort((a, b) => b.depth - a.depth);
  for (const item of primitives) item.paint();
  primitives = [];
  // 振動器
  box([xa - 0.35, 1.8, 0], [0.5, 0.6, 0.6], '#5f7f8c');
  const blade = m.DRIVE * Math.cos(ph) * disp;
  segment([xa - 0.1, base + blade, 0], [xa, base + blade, 0], '#36474d', 4);
  label([xa - 0.35, 2.35, 0], '振動器 ' + params.f + ' Hz', '#2f4f5a', 11);
  // 滑輪與砝碼
  const r = 0.16;
  ring([xb + r * 0.0, base - r, 0], r, 'xy', '#4d5a60', 3);
  segment([xb, base - r, 0], [xb + 0.05, 1.5, 0], '#4d5a60', 3);
  const hangX = xb + r,
    massTop = 0.85;
  segment([hangX, base - r, 0], [hangX, massTop, 0], '#6d5a43', 1.5);
  const size = 0.22 + 0.25 * Math.cbrt(s.massGram / 100);
  box([hangX, massTop - size / 2, 0], [size, size, size], '#8c8f94');
  label([hangX + size / 2 + 0.75, massTop - size / 2 + 0.1, 0], 'M = ' + s.massGram.toFixed(1) + ' g', '#3f4f53', 11);
  label([hangX + size / 2 + 0.75, massTop - size / 2 - 0.25, 0], 'T = ' + s.tension.toFixed(3) + ' N', '#3f4f53', 10);
  // 弦：包絡與目前形狀
  const n = 200,
    pts = [];
  for (let i = 0; i <= n; i++) {
    const x = (L * i) / n,
      U = q.U(x);
    pts.push({ x, a: Math.hypot(U[0], U[1]), u: U[0] * Math.cos(ph) - U[1] * Math.sin(ph) });
  }
  const cap = 1.4; // 振幅太大時畫面截斷，避免超出取景
  const Y = v => base + Math.max(-cap, Math.min(cap, v * disp));
  for (let i = 1; i <= n; i++) {
    const A = pts[i - 1],
      B = pts[i];
    segment([X(A.x), Y(A.a), 0], [X(B.x), Y(B.a), 0], '#9fb7c099', 1);
    segment([X(A.x), Y(-A.a), 0], [X(B.x), Y(-B.a), 0], '#9fb7c099', 1);
    segment([X(A.x), Y(A.u), 0], [X(B.x), Y(B.u), 0], '#c0503a', 2.5);
  }
  segment([xb, base, 0], [xb + 0.02, base, 0], '#c0503a', 2.5);
  // 共振判斷與波節標示
  const resonant = q.ampMax > 4 * m.DRIVE;
  if (resonant) {
    const nodes = [];
    for (let i = 1; i < n; i++)
      if (pts[i].a <= pts[i - 1].a && pts[i].a <= pts[i + 1].a && pts[i].a < 0.3 * q.ampMax) nodes.push(pts[i].x);
    for (const x of nodes) sphere([X(x), base, 0], 0.045, '#2f6fb0');
    sphere([X(L), base, 0], 0.045, '#2f6fb0');
    const loops = Math.round(q.nIndex);
    label(
      [(xa + xb) / 2, 3.45, 0],
      '共振：' + loops + ' 個腹，波節間距 λ/2 = ' + ((q.lambda / 2) * 100).toFixed(1) + ' cm',
      '#1f5a8a',
      13
    );
  } else label([(xa + xb) / 2, 3.45, 0], '未共振：弦的振幅只有幾 mm', '#5a6a70', 12);
  label(
    [(xa + xb) / 2 - 0.6, 0.05, 0.9],
    'v = √(T/μ) = ' +
      q.v.toFixed(2) +
      ' m/s，2fL/v = ' +
      q.nIndex.toFixed(3) +
      '，最大振幅 ' +
      q.ampMax.toFixed(1) +
      ' mm' +
      (q.ampMax * disp > cap ? '（畫面截斷）' : ''),
    '#3f5f6b',
    11
  );
  if (m.scan) label([(xa + xb) / 2, 3.05, 0], '掃描中：M 由 10 g 增加到 400 g', '#7a5a12', 11);
  // 弦長標尺
  segment([xa, 1.62, 0.7], [xb, 1.62, 0.7], '#6b7f86', 1);
  label([(xa + xb) / 2, 1.6, 0.7], 'L = ' + L.toFixed(2) + ' m', '#4f6168', 10);
}
