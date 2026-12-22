'use strict';
// 電偶極在均勻電場：鉛直紙面，E 沿 +x；兩端電力、偶極矩、夾角、力矩方向與能量長條；可切換合成電場電力線。
function drawDipoleTorque(s) {
  const p = params,
    sim = simulation,
    c = sim.parts,
    k = 0.3, // cm → 格
    at3 = (x, y, z = 0) => [k * x, k * y, z],
    th = s.theta,
    half = p.L / 2,
    plus = [half * Math.cos(th), half * Math.sin(th)],
    minus = [-plus[0], -plus[1]],
    Xmax = 13,
    Ymax = 10;
  // 外加電場或合成電場電力線
  if (!p.combined || p.E === 0) {
    if (p.E > 0)
      for (let y = -9; y <= 9; y += 3) {
        segment(at3(-Xmax, y, -0.05), at3(Xmax, y, -0.05), '#b9c9c4', 1);
        arrow(at3(Xmax - 2.5, y, -0.05), at3(Xmax - 1, y, -0.05), '#6c9d95', y === 9 ? 'E' : '');
      }
  } else {
    const charges = [
        { q: c.q, x: plus[0] / 100, y: plus[1] / 100 },
        { q: -c.q, x: minus[0] / 100, y: minus[1] / 100 }
      ],
      E = Mechanics.Electro,
      field = (x, y) => {
        const f = E.pointField(charges, x / 100, y / 100);
        return { Ex: f.Ex + c.E, Ey: f.Ey, near: f.near * 100 };
      },
      stop = (x, y) => Math.abs(x) > Xmax || Math.abs(y) > Ymax || field(x, y).near < 0.25,
      step = (x, y) => Math.max(0.05, Math.min(0.5, field(x, y).near * 0.25)),
      draw = (start, color, dir = 1) => {
        const path = E.trace(field, start, dir, stop, step, 400);
        for (let i = 1; i < path.length; i++) segment(at3(...path[i - 1], -0.05), at3(...path[i], -0.05), color, 1);
      };
    // 由左緣順著 E、由右緣逆著 E 追蹤：通過全場的線會重疊成同一條，終止在 −q 或起自 +q 的線兩邊都畫得到
    for (let y = -9.5; y <= 9.5; y += 1.25) {
      draw([-Xmax + 0.01, y], '#b18e4e');
      draw([Xmax - 0.01, y], '#b18e4e', -1);
    }
    for (let n = 0; n < 8; n++) {
      const a = (2 * Math.PI * (n + 0.5)) / 8;
      draw([plus[0] + 0.3 * Math.cos(a), plus[1] + 0.3 * Math.sin(a)], '#c99a5a');
    }
    label(at3(Xmax - 1, Ymax - 0.2), '合成電場 = 外加 E + 偶極本身的場', '#8a6a35', 10);
  }
  // 桿、轉軸、電荷
  segment(at3(...minus), at3(...plus), '#5d6b70', 4);
  sphere(at3(0, 0, 0.05), 0.08, '#8c979b');
  sphere(at3(...plus, 0.05), 0.2, '#cd5f52');
  sphere(at3(...minus, 0.05), 0.2, '#4c84bf');
  label(at3(plus[0], plus[1] + 1.4), '+q', '#a8463b', 12);
  label(at3(minus[0], minus[1] + 1.4), '−q', '#3d6a96', 12);
  // 兩端電力（等大反向 → 淨力為零）
  if (p.E > 0) {
    const len = 2.6;
    arrow(at3(...plus, 0.1), at3(plus[0] + len, plus[1], 0.1), quantityColors.force, '+qE');
    arrow(at3(...minus, 0.1), at3(minus[0] - len, minus[1], 0.1), quantityColors.force, '−qE');
  }
  // 偶極矩 p（由 −q 指向 +q，畫在中心）與夾角弧
  arrow(at3(0, 0, 0.15), at3(0.55 * plus[0], 0.55 * plus[1], 0.15), '#6a4ca0', 'p');
  const arcR = 1.6,
    arcN = Math.max(2, Math.ceil(Math.abs(th) * 8));
  for (let i = 1; i <= arcN; i++) {
    const a0 = (th * (i - 1)) / arcN,
      a1 = (th * i) / arcN;
    segment(
      at3(arcR * Math.cos(a0), arcR * Math.sin(a0), 0.12),
      at3(arcR * Math.cos(a1), arcR * Math.sin(a1), 0.12),
      '#6a4ca0',
      1
    );
  }
  segment(at3(0, 0, 0.12), at3(2.2, 0, 0.12), '#6a4ca0', 1, true);
  label(at3(arcR + 1.2, 0.9), 'θ = ' + s.thetaDeg.toFixed(1) + '°', '#5a3f8a', 11);
  // 力矩方向：中心附近的彎箭頭（逆時針為正）
  if (Math.abs(s.torque) > 1e-6) {
    const dir = Math.sign(s.torque),
      r = 0.9,
      pts = [];
    for (let i = 0; i <= 10; i++) {
      const a = th + Math.PI / 2 + dir * (i - 5) * 0.12;
      pts.push(at3(r * Math.cos(a), r * Math.sin(a), 0.2));
    }
    for (let i = 1; i < pts.length - 1; i++) segment(pts[i - 1], pts[i], '#a8291f', 2);
    arrow(pts[pts.length - 2], pts[pts.length - 1], '#a8291f', 'τ');
  }
  // 能量長條（以 pE 為滿格）
  if (p.energyBar && c.k > 0) {
    const scale = 6 / (c.k * 1e6),
      x0 = Xmax + 1.5,
      bar = (x, value, color, name) => {
        const h = value * scale;
        polygon([at3(x, 0), at3(x + 1, 0), at3(x + 1, h), at3(x, h)], color, '#4a5a60');
        label(at3(x + 0.5, h >= 0 ? h + 0.9 : h - 0.4), name, '#3f5058', 10);
      };
    segment(at3(x0 - 0.3, 0), at3(x0 + 3.6, 0), '#7a8a90', 1);
    bar(x0, s.U, '#7aa6c9', 'U');
    bar(x0 + 1.3, s.K, '#e2a35b', 'K');
    bar(x0 + 2.6, s.total, '#8db37d', 'U+K');
  }
  label(
    at3(0, -Ymax - 1),
    '淨力 = 0 · τ = ' +
      s.torque.toFixed(3) +
      ' μN·m · U = ' +
      s.U.toFixed(3) +
      ' μJ · 小角度週期 ' +
      (Number.isFinite(sim.smallPeriod) ? sim.smallPeriod.toFixed(3) + ' s' : '—'),
    '#365464',
    11
  );
}
