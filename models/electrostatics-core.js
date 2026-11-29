/* 靜電學共用工具：平面上的點電荷場、電力線追蹤與等位線（marching triangles）。SI 單位。 */
(function (M) {
  'use strict';
  const K = 8.9875517923e9;
  // charges: [{ q (C), x, y }]，皆位於 z = 0 平面；回傳該平面上一點的電位與電場（真實 1/r 庫侖場）。
  function pointField(charges, x, y) {
    let V = 0,
      Ex = 0,
      Ey = 0,
      near = Infinity;
    for (const c of charges) {
      const dx = x - c.x,
        dy = y - c.y,
        r = Math.hypot(dx, dy);
      near = Math.min(near, r);
      if (!c.q) continue;
      if (r < 1e-12) return { V: NaN, Ex: NaN, Ey: NaN, E: NaN, near: 0 };
      const k = K * c.q;
      V += k / r;
      Ex += (k * dx) / r ** 3;
      Ey += (k * dy) / r ** 3;
    }
    return { V, Ex, Ey, E: Math.hypot(Ex, Ey), near };
  }
  // 沿電場單位方向（direction = +1 順著 E、−1 逆著 E）以 RK4 追蹤；field(x, y) 回傳 {Ex, Ey} 或 null；stop(x, y) 為真即停止。
  function trace(field, start, direction, stop, step = 0.06, maxSteps = 600) {
    const unit = (x, y) => {
      const f = field(x, y);
      if (!f) return null;
      const m = Math.hypot(f.Ex, f.Ey);
      return m > 1e-14 && Number.isFinite(m) ? [(direction * f.Ex) / m, (direction * f.Ey) / m] : null;
    };
    const path = [start.slice()];
    let [x, y] = start;
    for (let i = 0; i < maxSteps; i++) {
      if (stop(x, y)) break;
      const h = typeof step === 'function' ? step(x, y) : step,
        a = unit(x, y);
      if (!a) break;
      const b = unit(x + (h * a[0]) / 2, y + (h * a[1]) / 2);
      if (!b) break;
      const c = unit(x + (h * b[0]) / 2, y + (h * b[1]) / 2);
      if (!c) break;
      const d = unit(x + h * c[0], y + h * c[1]);
      if (!d) break;
      x += (h * (a[0] + 2 * b[0] + 2 * c[0] + d[0])) / 6;
      y += (h * (a[1] + 2 * b[1] + 2 * c[1] + d[1])) / 6;
      path.push([x, y]);
    }
    return path;
  }
  // 在矩形網格上以三角形內插找等值線段；value(x, y) 回傳數值或 null（不繪製）。
  function contours(value, bounds, nx, ny, levels) {
    const { x0, x1, y0, y1 } = bounds,
      hx = (x1 - x0) / nx,
      hy = (y1 - y0) / ny,
      grid = [];
    for (let i = 0; i <= nx; i++) {
      const column = [];
      for (let j = 0; j <= ny; j++) {
        const x = x0 + i * hx,
          y = y0 + j * hy,
          v = value(x, y);
        column.push({ p: [x, y], v: v === null || !Number.isFinite(v) ? null : v });
      }
      grid.push(column);
    }
    const segments = [];
    for (const level of levels)
      for (let i = 0; i < nx; i++)
        for (let j = 0; j < ny; j++) {
          const a = grid[i][j],
            b = grid[i + 1][j],
            c = grid[i + 1][j + 1],
            d = grid[i][j + 1];
          for (const tri of [
            [a, b, c],
            [a, c, d]
          ]) {
            if (tri.some(n => n.v === null)) continue;
            const cross = [];
            for (let n = 0; n < 3; n++) {
              const A = tri[n],
                B = tri[(n + 1) % 3];
              if (A.v < level !== B.v < level) {
                const f = (level - A.v) / (B.v - A.v);
                cross.push([A.p[0] + f * (B.p[0] - A.p[0]), A.p[1] + f * (B.p[1] - A.p[1])]);
              }
            }
            if (cross.length === 2) segments.push({ a: cross[0], b: cross[1], level });
          }
        }
    return segments;
  }
  // 以 2·asinh(V/s) 壓縮電位高度，讓 1/r 尖峰仍可看見；只作示意，斜率不等於場強。
  const squash = (V, s = 30) => 2 * Math.asinh(V / s);
  M.Electro = { K, pointField, trace, contours, squash };
})(typeof module !== 'undefined' && module.exports ? require('../mechanics-models.js') : globalThis.Mechanics);
