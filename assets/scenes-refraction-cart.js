'use strict';
// 斜著開進慢速區時，一邊的輪子先變慢，車子就轉向；兩輪都進去後又走直線。
function drawRefractionCart(s) {
  const sim = simulation,
    p = params,
    b = sim.clip,
    w = p.width,
    z0 = b.min[2],
    z1 = b.max[2],
    slow = p.v1 === p.v2 ? 0 : p.v2 < p.v1 ? 1 : -1,
    tone = side => (side * slow > 0 ? '#c9b07a' : '#8f9ca3');
  kitSlab([b.min[0], 0], [z0, z1], 0, tone(-1), '#6f7c82');
  kitSlab([0, b.max[0]], [z0, z1], 0, tone(1), '#6f7c82');
  // 慢的一側畫成沙地的砂粒，快的一側是柏油路
  for (const [lo, hi, side] of [
    [b.min[0], 0, -1],
    [0, b.max[0], 1]
  ])
    if (side * slow > 0)
      for (let i = 0; i < 120; i++) {
        const u = (i * 0.618034) % 1,
          v = (i * 0.754878) % 1,
          x = lo + (hi - lo) * u,
          z = z0 + (z1 - z0) * v;
        segment([x, 0.01, z], [x + 0.03 * w, 0.01, z + 0.02 * w], '#9b8248', 2);
      }
  segment([0, 0.02, z0], [0, 0.02, z1], '#f5f2e4', 4);
  kitFlush();
  const names =
    slow > 0 ? ['柏油（快）', '沙地（慢）'] : slow < 0 ? ['沙地（慢）', '柏油（快）'] : ['地面 1', '地面 2'];
  label([(b.min[0] + 0) / 2, 0.05, z1 - 0.12 * w], names[0] + ' ' + p.v1 + ' m/s', '#33464f', 13);
  label(
    [b.max[0] / 2, 0.05, z1 - 0.12 * w],
    names[1] + ' ' + p.v2 + ' m/s' + (p.dispersion ? '（550 nm）' : ''),
    '#33464f',
    13
  );
  const carts = sim.spectrum.length ? sim.spectrum : [{ sim, color: null }],
    r = 0.2 * w,
    wheels = ['#d0703a', '#5a55a8'];
  for (const [index, cart] of carts.entries()) {
    const source = cart.sim,
      q = source.rawState(t),
      color = cart.color;
    if (p.tracks) {
      const trail = Array.from({ length: 121 }, (_, j) => source.rawState((t * j) / 120));
      for (const [i, k] of [
        [0, 'plus'],
        [1, 'minus']
      ])
        kitLine(
          trail.map(v => [v[k + 'X'], 0.03, v[k + 'Z']]),
          color || wheels[i],
          2
        );
    }
    if (p.axles)
      for (let j = 0; j <= 12; j++) {
        const v = source.rawState(Math.min(t, source.entryTime + ((source.exitTime - source.entryTime) * j) / 12));
        segment([v.plusX, 0.04, v.plusZ], [v.minusX, 0.04, v.minusZ], color || '#5d6f75', 1.6);
      }
    if (p.guide) {
      const i = (p.angle * Math.PI) / 180,
        end = 3 * w;
      if (index === 0) segment([-end * Math.cos(i), 0.05, -end * Math.sin(i)], [0, 0.05, 0], '#2f6f5f', 1.8, true);
      segment(
        [0, 0.05, 0],
        [end * Math.cos(source.exitTheta), 0.05, end * Math.sin(source.exitTheta)],
        color || '#2f6f5f',
        1.8,
        true
      );
    }
    // 只有一根輪軸的雙輪車
    const at = kitFrame([q.x, r, q.z], { yaw: -q.theta }),
      speed = [q.plusSpeed ?? p.v1, q.minusSpeed ?? p.v1];
    kitGroup([q.x, r, q.z], () => {
      kitBlock(at, [-0.34 * w, 0.42 * w], [0.02 * w, 0.2 * w], [-0.32 * w, 0.32 * w], color || kitPalette.blue);
      kitBlock(at, [0.42 * w, 0.5 * w], [0.04 * w, 0.15 * w], [-0.2 * w, 0.2 * w], '#ffe9a8');
      kitCylinder(at(0, 0, -w / 2), at(0, 0, w / 2), 0.03 * w, kitPalette.steel, { sides: 8 });
      kitWheel(at, 0, 0, w / 2, r, (-speed[0] * t) / r, 0.12 * w, wheels[0]);
      kitWheel(at, 0, 0, -w / 2, r, (-speed[1] * t) / r, 0.12 * w, wheels[1]);
    });
    if (color) label([q.x, 0.6 * w + (index % 3) * 0.25 * w, q.z], cart.wavelength + ' nm', color, 11, true);
  }
  if (p.guide) segment([-1.2 * w, 0.05, 0], [1.2 * w, 0.05, 0], '#33464f', 1.2, true);
  const max = Math.max(p.v1, p.v2),
    out = (sim.exitTheta * 180) / Math.PI;
  kitBars([sim.boardX, 0, z0 - 0.05], sim.boardW, sim.boardW * 0.42, {
    title: ['兩輪一樣快：直走', '兩輪不一樣快：正在轉彎', sim.tir ? '又一樣快：折返後直走' : '又一樣快：直走'][s.stage],
    max,
    rows: [
      { name: '橘輪', value: s.plusSpeed, color: wheels[0], text: s.plusSpeed.toFixed(2) + ' m/s' },
      { name: '紫輪', value: s.minusSpeed, color: wheels[1], text: s.minusSpeed.toFixed(2) + ' m/s' }
    ],
    caption:
      '入射 ' +
      p.angle +
      '°　' +
      (sim.tir ? '折返（像全反射）' : sim.critical ? '沿著界線走' : '進入後 ' + out.toFixed(1) + '°')
  });
}
