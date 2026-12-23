'use strict';
// 空中爆炸：每隔相同時間把兩塊碎片連起來，質心分點都落在原本的拋物線上。
function drawProjectileExplosion(s) {
  const sim = simulation,
    p = params,
    u = sim.u,
    r = 0.26 * u,
    te = sim.explosionTime,
    [lo, hi] = sim.field,
    tones = ['#199a87', '#8d75c3'];
  kitSlab([lo, hi], [-1.5 * u, 1.5 * u], 0, '#b9c6a8', '#7b8f62');
  const step = nice((hi - lo) / 9);
  kitRuler([0, 0.01, 0.8 * u], 'x', Math.ceil(lo / step) * step, Math.floor(hi / step) * step, step, {
    width: 0.6 * u
  });
  kitFlush();
  const a = (p.angle * Math.PI) / 180;
  kitBlock(
    kitFrame([0, 0, 0]),
    [-0.5 * u, 0.4 * u],
    [0, Math.max(0.05, p.h - 0.25 * u)],
    [-0.45 * u, 0.45 * u],
    '#7f8f95'
  );
  kitCannon([0, p.h, 0], a, 1.5 * u);
  const ux = p.v * Math.cos(a),
    uy = p.v * Math.sin(a),
    flight = (uy + Math.sqrt(uy * uy + 2 * p.g * p.h)) / p.g;
  kitCurve(q => [ux * q, p.h + uy * q - 0.5 * p.g * q * q, 0], 0, flight, '#d55c4f', 1.8, true);
  if (s.exploded) {
    if ($('trail').checked)
      sim.fragments.forEach((b, i) => {
        kitCurve(
          q => {
            const c = sim.at(b, q);
            return [c.x, c.y, 0];
          },
          te,
          Math.min(t, b.landTime),
          tones[i],
          2.2
        );
      });
    const first = Math.min(...sim.fragments.map(b => b.landTime)),
      dt = nice((first - te) / 5) || 1;
    for (let q = te + dt; q <= Math.min(t, first) - 1e-9; q += dt) {
      const [A, B] = sim.fragments.map(b => sim.at(b, q)),
        c = [ux * q, p.h + uy * q - 0.5 * p.g * q * q, 0];
      segment([A.x, A.y, 0], [B.x, B.y, 0], '#8d9aa0', 1.2);
      sphere(c, 0.4 * r, '#d55c4f');
    }
    s.pieces.forEach((b, i) => {
      // 不規則碎片
      const n = 6,
        size = r * (0.8 + 0.9 * Math.cbrt(b.mass / p.mass)),
        spin = b.landed ? 0 : (t - te) * (i ? -3 : 3),
        at = kitFrame([b.x, b.y + 0.6 * size, 0], { tilt: spin });
      kitGroup([b.x, b.y, 0], () =>
        kitExtrude(
          at,
          Array.from({ length: n }, (_, k) => {
            const q = (k * TAU) / n,
              R = size * (k % 2 ? 0.75 : 1);
            return [R * Math.cos(q), R * Math.sin(q)];
          }),
          -0.6 * size,
          0.6 * size,
          tones[i]
        )
      );
      label([b.x, b.y + 2 * size, 0], (i ? 'B ' : 'A ') + b.mass.toFixed(2) + ' kg', i ? '#6a4d99' : '#167a6d', 11);
    });
    if (!s.landed) segment([s.pieces[0].x, s.pieces[0].y, 0], [s.pieces[1].x, s.pieces[1].y, 0], '#46616a', 1.8);
  } else sphere([s.x, s.y, 0], 1.3 * r, '#46565e');
  const o = sim.origin;
  if (s.flash > 0)
    for (let k = 0; k < 14; k++) {
      const q = (k * TAU) / 14,
        R = r * (2 + 6 * (1 - s.flash));
      segment(
        [o.x + Math.cos(q) * R * 0.4, o.y + Math.sin(q) * R * 0.4, 0],
        [o.x + Math.cos(q) * R, o.y + Math.sin(q) * R, 0],
        '#e09a2c',
        2.6
      );
    }
  label([o.x, o.y + 1.1 * u, 0], '爆炸 ' + te.toFixed(2) + ' s', '#a36a2e', 10, true);
  kitGroup([s.x, s.y, 0.01], () => sphere([s.x, s.y, 0], 0.6 * r, '#d55c4f'));
  label([s.x, s.y - 0.75 * u, 0], s.landed ? '質心（已受地面力）' : '質心：仍在原拋物線上', '#b0382c', 11);
  const [A, B] = s.pieces,
    pa = A.mass * A.vx,
    pb = B.mass * B.vx,
    before = p.mass * ux,
    mm = v => (Math.abs(v) < 5e-3 ? 0 : v).toFixed(1) + ' kg·m/s',
    most = Math.max(before, ...sim.fragments.map(b => Math.abs(b.mass * b.vx))) * 1.05;
  kitBars([hi + 1.2 * u, 0.3 * u, -0.6 * u], 9 * u, 5.8 * u, {
    title: '水平動量 pₓ',
    max: most,
    rows: [
      { name: '爆炸前', value: before, color: '#46565e', text: mm(before) },
      { name: 'A', value: pa, color: tones[0], text: mm(pa) },
      { name: 'B', value: pb, color: tones[1], text: mm(pb) },
      { name: 'A＋B', value: pa + pb, color: '#d55c4f', text: mm(pa + pb) }
    ],
    caption: s.landed
      ? '落地後地面施力，動量不再守恆'
      : s.exploded
        ? '總和不變；動能多了 ' + sim.deltaK.toFixed(0) + ' J'
        : '爆炸後 A、B 會怎麼分？'
  });
}
