'use strict';
// 從星球頂端發射：和「把地面當平的、g 固定」的公式落點並排，看射程變大後差多少。
function drawIntercontinental(s) {
  const { R, ratio: k, angle } = params,
    C = [0, R, 0],
    u = simulation.u,
    spot = (deg, q = R) => {
      const a = (deg * Math.PI) / 180;
      return [q * Math.sin(a), R + q * Math.cos(a), 0];
    };
  sphere(C, R, '#4f86a3');
  kitFlush();
  // 只畫朝向鏡頭那一面的經緯線
  const seen = q => dot(vector(q, C), vector(eye, q)) > 0,
    line = f => {
      let run = [];
      for (let i = 0; i <= 72; i++) {
        const q = f((i * TAU) / 72);
        if (seen(q)) run.push(q);
        else {
          if (run.length > 1) kitLine(run, '#c4dde066', 1);
          run = [];
        }
      }
      if (run.length > 1) kitLine(run, '#c4dde066', 1);
    };
  for (let j = -2; j <= 2; j++) {
    const a = (j * Math.PI) / 6;
    line(b => [R * Math.cos(a) * Math.cos(b), R + R * Math.sin(a), R * Math.cos(a) * Math.sin(b)]);
  }
  for (let j = 0; j < 6; j++) {
    const a = (j * Math.PI) / 6;
    line(b => [R * Math.cos(b) * Math.cos(a), R + R * Math.sin(b), R * Math.cos(b) * Math.sin(a)]);
  }
  kitFlush();
  const rad = Math.PI / 180,
    // 球面解：tan(φ/2) = k² sinθ cosθ /(1 − k² cos²θ)；平地公式弧長 = R k² sin2θ
    sweep = deg => {
      const sn = Math.sin(deg * rad),
        c = Math.cos(deg * rad),
        q = (2 * Math.atan2(k * k * sn * c, 1 - k * k * c * c)) / rad;
      return q < 0 ? q + 360 : q;
    },
    flat = deg => (k * k * Math.sin(2 * deg * rad)) / rad,
    escape = k * k >= 2 - 1e-9,
    lands = !escape && !simulation.circular,
    phi = lands ? sweep(angle) : null,
    F = flat(angle);
  // 沿大圓的地面距離
  if (lands && phi > 0.01) kitCurve(q => spot(q, R * 1.004), 0, phi, '#f0c64a', 4);
  const flag = (deg, color, text, len) => {
    const a = spot(deg),
      b = spot(deg, R + len * u);
    segment(a, b, color, 3);
    label(b, text, color, 11);
  };
  if (F > 0.01 && F < 360) flag(F, '#a8391f', '平地公式 ' + (F * rad * R).toFixed(2) + ' m', 1.5);
  if (lands && phi > 0.01) flag(phi, '#24424d', '實際 ' + (phi * rad * R).toFixed(2) + ' m', 0.8);
  kitCannon([0, 2 * R, 0], angle * rad, Math.min(0.9 * u, 0.3 * R));
  if (Math.hypot(s.x, s.y - R) > 0) segment(C, point(s), '#24424d55', 1, true);
  sphere(point(s), 0.17 * u, '#e8703a');
  arrow(
    point(s),
    [0, 1, 2].map(i => point(s)[i] + ((C[i] - point(s)[i]) / Math.max(1e-9, s.radius)) * u),
    quantityColors.acceleration,
    'g'
  );
  const most = escape
      ? 1
      : Math.max(...Array.from({ length: 90 }, (_, i) => Math.max(flat(i + 0.5), sweep(i + 0.5)))) * rad * R,
    bestAt = escape
      ? 0
      : Array.from({ length: 179 }, (_, i) => (i + 1) / 2).reduce((a, b) => (sweep(b) > sweep(a) ? b : a), 1);
  kitGraph([simulation.boardX, R - 3 * u, 0], 9.4 * u, 6.4 * u, {
    title: '沿地面的射程—仰角圖',
    x: [0, 90],
    y: [0, most * 1.12],
    xLabel: '仰角 (°)',
    yLabel: '弧長 (m)',
    curves: escape
      ? []
      : [
          { f: q => flat(q) * rad * R, color: '#c98a7d', width: 2, dashed: true },
          { f: q => (q < 0.01 && k > 1 ? sweep(0.01) : sweep(q)) * rad * R, color: '#24424d', width: 3, steps: 90 }
        ],
    marks: escape || k >= 1 ? [] : [{ x: bestAt, color: '#7443ad', text: bestAt.toFixed(0) + '°' }],
    dots: lands ? [{ x: angle, y: phi * rad * R, color: '#e8703a' }] : [],
    caption: escape
      ? '初速達到逃逸速率，不會落回地面'
      : simulation.circular
        ? '剛好是圓軌道速率：貼著地面繞行'
        : k >= 1
          ? '超過圓軌道速率：仰角越小繞得越遠'
          : '黑：球面；紅虛線：平地公式' + (bestAt > 44 ? '。速率小時幾乎重合' : '。最遠在 ' + bestAt.toFixed(0) + '°')
  });
}
