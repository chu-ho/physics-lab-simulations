'use strict';
// 多電荷電位地形：平面（電力線＋等位線）或地形（V 或 qV 高度）兩種畫法；平面放在水平面上，+y 朝場景深處。
let chargeLandscapeCache = null;
function drawChargeLandscape(s) {
  const p = params,
    sim = simulation,
    E = Mechanics.Electro,
    view = p.view,
    sign = Math.sign(sim.testCharge),
    // view 1：電位 V；view 2：試探電荷位能 qV（以 nJ 表示，數值 = ±V）
    heightOf = V => (view === 0 ? 0 : E.squash(view === 2 ? sign * V : V)),
    at3 = (x, y, h = 0) => [x, h, -y],
    L = 6;
  if (
    !chargeLandscapeCache ||
    chargeLandscapeCache.sim !== sim ||
    chargeLandscapeCache.level !== p.level ||
    chargeLandscapeCache.view !== view
  ) {
    const levels = [];
    for (let k = -12; k <= 12; k++) levels.push(k * p.level);
    const value = (x, y) => {
      const f = sim.at(x, y);
      return f.near < 0.2 ? null : f.V;
    };
    chargeLandscapeCache = {
      sim,
      level: p.level,
      view,
      segments: E.contours(value, { x0: -L, x1: L, y0: -L, y1: L }, 60, 60, levels)
    };
  }
  // 外框
  const frame = [
    [-L, -L],
    [L, -L],
    [L, L],
    [-L, L]
  ];
  frame.forEach((a, i) => segment(at3(...a), at3(...frame[(i + 1) % 4]), '#9fb3b9', 1));
  if (view !== 0) {
    const N = 30,
      h = (2 * L) / N;
    for (let i = 0; i < N; i++)
      for (let j = 0; j < N; j++) {
        const corners = [
          [i, j],
          [i + 1, j],
          [i + 1, j + 1],
          [i, j + 1]
        ].map(([a, b]) => [-L + a * h, -L + b * h]);
        const fields = corners.map(c => sim.at(c[0], c[1]));
        if (fields.some(f => f.near < 0.3)) continue;
        const avg = fields.reduce((sum, f) => sum + f.V, 0) / 4,
          shown = view === 2 ? sign * avg : avg;
        polygon(
          corners.map((c, k) => at3(c[0], c[1], heightOf(fields[k].V))),
          shown > 0 ? '#c97a8066' : '#5e9ec166',
          '#758e9a30'
        );
      }
  }
  if (p.equipotential)
    for (const seg of chargeLandscapeCache.segments) {
      const hgt = heightOf(seg.level) + (view ? 0.02 : 0);
      segment(
        at3(seg.a[0], seg.a[1], hgt),
        at3(seg.b[0], seg.b[1], hgt),
        seg.level === 0 ? '#9aa1a6' : seg.level > 0 ? '#c67b85' : '#6b9ab9',
        seg.level === 0 ? 1.6 : 0.9
      );
    }
  if (p.fieldLines && view === 0)
    for (const line of sim.lines) {
      const pts = line.points;
      for (let i = 2; i < pts.length; i += 2) segment(at3(...pts[i - 2]), at3(...pts[i]), '#b18e4e', 1.1);
      const mid = Math.floor(pts.length * 0.45);
      if (pts.length > 12) {
        const a = pts[mid],
          b = pts[Math.min(pts.length - 1, mid + 4)];
        if (line.dir > 0) arrow(at3(...a), at3(...b), '#b18e4e', '');
        else arrow(at3(...b), at3(...a), '#b18e4e', '');
      }
    }
  // 固定電荷
  for (const c of sim.charges) {
    const color = c.q > 0 ? '#cd7982' : '#649cc2',
      text = (c.n > 0 ? '+' : '−') + (Math.abs(c.n) === 1 ? '' : Math.abs(c.n)) + 'Q';
    sphere(at3(c.x, c.y), 0.2, color);
    label(at3(c.x, c.y, 0.45), text + '（' + (c.q * 1e9).toFixed(1) + ' nC）', color, 12);
  }
  // 試探電荷軌跡與目前位置
  const color = sim.testCharge > 0 ? '#d0573f' : '#2f6fb7',
    steps = Math.max(1, Math.round(Math.min(t, sim.duration) / 0.05));
  let previous = null;
  for (let i = 0; i <= steps; i++) {
    const q = sim.sample((Math.min(t, sim.duration) * i) / steps),
      point = at3(q.px, q.py, heightOf(q.potential) + (view ? 0.08 : 0));
    if (previous) segment(previous, point, color, 2);
    previous = point;
  }
  const here = at3(s.px, s.py, heightOf(s.potential) + (view ? 0.12 : 0));
  sphere(here, 0.13, color);
  label(
    [here[0], here[1] + 0.45, here[2]],
    '試探電荷 ' + (sim.testCharge > 0 ? '+' : '−') + '1 nC · V = ' + s.potential.toFixed(1) + ' V',
    color,
    11
  );
  const speed = Math.hypot(s.pvx, s.pvy),
    force = Math.hypot(s.pfx, s.pfy);
  if (view === 0 && force > 0) {
    const k = 0.9 / force;
    arrow(here, at3(s.px + s.pfx * k, s.py + s.pfy * k), quantityColors.force, 'F = qE');
  }
  if (view === 0 && speed > 1e-4) {
    const k = 0.9 / speed;
    arrow(here, at3(s.px + s.pvx * k, s.py + s.pvy * k), quantityColors.velocity, 'v');
  }
  label(
    at3(0, L + 0.9, view ? 4.4 : 0),
    sim.configName +
      ' · K = ' +
      s.kinetic.toFixed(2) +
      ' nJ · U = ' +
      s.energyU.toFixed(2) +
      ' nJ · K+U = ' +
      s.total.toFixed(2) +
      ' nJ',
    '#365464',
    12
  );
  label(
    at3(0, -L - 0.9, 0),
    view === 0
      ? '金色電力線沿 E · 紅＝正電位、藍＝負電位、灰＝0 V 等位線 · 箭頭長度僅示方向'
      : view === 1
        ? '高度 = 2 asinh(V/30)：電位地形 · 正電荷往低電位走，負電荷往高電位走'
        : '高度 = 2 asinh(qV/30 nJ)：位能地形 · 任何試探電荷都往下坡滾',
    '#627982',
    11
  );
}
