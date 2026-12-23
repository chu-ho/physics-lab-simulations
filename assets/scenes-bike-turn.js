'use strict';
// 彎道上的自行車與騎士；旁邊的受力圖從車後看，檢查地面合力是否通過質心。
function drawBikeTurn(s) {
  const p = params,
    R = simulation.contactRadius,
    base = [s.contactX, 0, s.contactZ],
    side = Math.max(1.4, 0.18 * R),
    band = (r, w, y, color) => {
      const n = 72,
        spot = (q, a) => [q * Math.cos(a), y, q * Math.sin(a)];
      for (let i = 0; i < n; i++) {
        const a = (i * TAU) / n,
          b = ((i + 1) * TAU) / n;
        polygon([spot(r - w, a), spot(r - w, b), spot(r + w, b), spot(r + w, a)], color, color);
      }
    };
  polygon(
    Array.from({ length: 64 }, (_, i) => [
      (R + side + 1.5) * Math.cos((i * TAU) / 64),
      -0.03,
      (R + side + 1.5) * Math.sin((i * TAU) / 64)
    ]),
    '#9db88f',
    '#7f9c72'
  );
  kitFlush();
  band(R, side, -0.01, '#87919a');
  kitFlush();
  ring([0, 0, 0], R + side - 0.12, 'xz', '#f4f4ec', 2);
  ring([0, 0, 0], R - side + 0.12, 'xz', '#f4f4ec', 2);
  for (let i = 0; i < 48; i += 2)
    segment(
      [R * Math.cos((i * TAU) / 48), 0, R * Math.sin((i * TAU) / 48)],
      [R * Math.cos(((i + 1) * TAU) / 48), 0, R * Math.sin(((i + 1) * TAU) / 48)],
      '#f0c64a',
      2
    );
  kitFlush();
  // 局部座標：x 沿前進方向，bank 往圓心傾
  const size = 0.62 + 0.38 * p.h,
    yaw = Math.atan2(-Math.cos(s.theta), -Math.sin(s.theta)),
    at = kitFrame(base, { yaw, bank: s.phi, size });
  kitBicycle(at, size, { wheel: (s.theta * R) / (0.34 * size), pedal: (s.theta * R) / (0.9 * size) });
  sphere([s.x, s.y, s.z], 0.05, '#f0c64a');
  segment(base, [s.x, s.y, s.z], '#a8291f', 1.6, true);
  if (p.comparison) {
    const eq = simulation.equilibrium,
      flat = kitFrame(base, { yaw, bank: eq });
    segment(base, flat(0, 1.75 * size, 0), '#267b69', 1.8, true);
  }
  if ($('vectors').checked)
    arrow([s.x, s.y + 0.2, s.z], [s.x + 0.12 * s.vx, s.y + 0.2, s.z + 0.12 * s.vz], quantityColors.velocity, 'v');
  if ($('forces').checked) {
    const c = [s.x, s.y, s.z],
      k = 0.9 / (p.m * 9.81);
    arrow(c, [c[0], c[1] - 0.9, c[2]], '#a44e62', 'mg');
    arrow(base, [base[0], base[1] + k * s.normal, base[2]], '#267b69', 'N');
    arrow(base, [base[0] + k * s.fx, 0, base[2] + k * s.fz], '#c0602a', 'f');
  }
  // 車後看的受力圖：圓心在左側
  const w = 2.5,
    h = 2.3,
    corner = [base[0] + 1.25, 0.1, base[2]];
  kitBoard(corner, w, h, '從車後看：地面的合力指向哪裡？', b => {
    const o = b(0.62, 0.16),
      unit = 0.95 / Math.max(1, p.h),
      up = q => [o[0] - q[0] * unit, o[1] + q[1] * unit, o[2]],
      cm = [p.h * Math.sin(s.phi), p.h * Math.cos(s.phi)],
      W = p.m * 9.81,
      n = s.normal / W,
      f = -s.radialForce / W,
      top = [1.7 * p.h * Math.sin(s.phi), 1.7 * p.h * Math.cos(s.phi)];
    kitLine([b(0.04, 0.16), b(0.96, 0.16)], '#5b6a71', 2);
    kitLine([up([0, 0]), up(top)], '#8d9aa0', 9);
    kitDot(up(top), 0.1, '#e0ac84', '#8b6a50');
    // 合力線延長
    const len = Math.hypot(n, f) || 1;
    kitLine([up([0, 0]), up([(f / len) * 1.8 * p.h, (n / len) * 1.8 * p.h])], '#7443ad', 1.6, true);
    arrow(up([0, 0]), up([0, n * p.h]), '#267b69', 'N');
    arrow(up([0, 0]), up([f * p.h, 0]), '#c0602a', 'f');
    arrow(up([0, 0]), up([f * p.h, n * p.h]), '#7443ad', '合力');
    kitDot(up(cm), 0.055, '#f0c64a', '#7a5a1a');
    label(b(0.1, 0.72), '← 圓心', '#5b6f76', 10, true);
    const miss = Math.abs(f * cm[1] - n * cm[0]) / len;
    label(
      b(0.5, 0),
      (miss < 0.01
        ? '合力線通過質心：不會倒'
        : f * cm[1] > n * cm[0]
          ? '合力線偏內側：車身會往外翻'
          : '合力線偏外側：車身會往內倒') +
        '；傾角 ' +
        s.lean.toFixed(1) +
        '°，需要 μ ≥ ' +
        s.requiredMu.toFixed(2),
      '#24424d',
      11
    );
  });
  if (simulation.duration < 8 && t >= simulation.duration - 1e-7)
    label([base[0], 2.1 * size, base[2]], '接觸失效，停在失效前瞬間', '#a03a28', 12);
}
