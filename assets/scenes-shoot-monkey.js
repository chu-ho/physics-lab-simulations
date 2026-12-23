'use strict';
// 猴子鬆手同時開槍：子彈偏離瞄準線的距離，永遠等於猴子落下的距離。
function drawShootMonkey(s) {
  const p = params,
    u = simulation.u,
    r = 0.16 * u,
    a = (simulation.aimAngle * Math.PI) / 180,
    mx = s.x2,
    far = simulation.far,
    hit = simulation.hitTime;
  kitSlab([-2.2 * u, far + 1.5 * u], [-1.6 * u, 1.6 * u], 0, '#a3c08c', '#7b8f62');
  kitRuler([0, 0.01, 0.85 * u], 'x', 0, p.D, nice(p.D / 6), { width: 0.6 * u });
  kitFlush();
  // 樹：樹幹在目標後方，橫枝伸到猴子手的位置
  const tx = p.D + 1.5 * u,
    grip = p.H + 1.62 * u;
  kitGroup([tx, p.H / 2, -0.9 * u], () => {
    kitCylinder([tx, 0, -0.9 * u], [tx, grip + 0.5 * u, -0.9 * u], 0.3 * u, '#8a6742', { r2: 0.18 * u, sides: 12 });
    kitCylinder([tx, grip - 0.25 * u, -0.9 * u], [p.D - 0.5 * u, grip + 0.08 * u, 0], 0.12 * u, '#8a6742', {
      r2: 0.06 * u,
      sides: 9
    });
    for (const [x, y, z, q] of [
      [0, 1.2, -0.9, 0.95],
      [0.8, 0.8, -1.2, 0.75],
      [-0.8, 0.95, -1.2, 0.7]
    ])
      sphere([tx + x * u, grip + y * u, z * u], q * u, '#5f9a5b');
  });
  kitBlock(
    kitFrame([0, 0, 0]),
    [-0.45 * u, 0.35 * u],
    [0, Math.max(0.05, p.h - 0.25 * u)],
    [-0.4 * u, 0.4 * u],
    '#7f8f95'
  );
  kitCannon([0, p.h, 0], a, 1.5 * u);
  // 瞄準線（沒有重力時的路徑）與初始視線
  const seenTo = Math.min(t, hit ?? simulation.bulletGround),
    aim = q => [p.v * Math.cos(a) * q, p.h + p.v * Math.sin(a) * q, 0],
    reach = Math.max(0.2, Math.min(simulation.airEnd, hit ?? (p.D / Math.max(1e-6, p.v * Math.cos(a))) * 1.05));
  kitLine([aim(0), aim(reach)], '#cf7632', 1.6, true);
  // 等時間的落差：左邊量子彈、右邊量猴子
  const dt = nice(reach / 9) || reach / 9;
  for (let q = dt; q <= Math.min(seenTo, reach, simulation.monkeyGround) + 1e-9; q += dt) {
    const c = aim(q),
      d = 0.5 * p.g * q * q;
    segment(c, [c[0], c[1] - d, 0], '#7443ad', 2.4);
    segment([p.D + 0.75 * u, p.H, 0], [p.D + 0.75 * u, p.H - d, 0], '#7443ad', 1.4);
    segment([p.D + 0.55 * u, p.H - d, 0], [p.D + 0.95 * u, p.H - d, 0], '#7443ad', 2.4);
    sphere([c[0], c[1] - d, 0], 0.6 * r, '#7fbfb3');
  }
  // 猴子：質點在腳下
  const y = s.y2,
    fur = '#8a5a3c',
    skin = '#d9a97e',
    up = t === 0 || (!s.monkeyGrounded && !s.collided);
  kitGroup([mx, y + 0.8 * u, 0], () => {
    kitCylinder([mx, y + 0.35 * u, 0], [mx, y + 0.95 * u, 0], 0.27 * u, fur, { r2: 0.2 * u, sides: 12 });
    for (const k of [-1, 1]) {
      kitCylinder([mx + 0.12 * k * u, y + 0.4 * u, 0], [mx + 0.2 * k * u, y + 0.02 * u, 0.05 * u], 0.07 * u, fur, {
        sides: 8
      });
      kitCylinder(
        [mx + 0.18 * k * u, y + 0.88 * u, 0],
        up ? [mx + 0.32 * k * u, y + 1.6 * u, 0] : [mx + 0.5 * k * u, y + 0.5 * u, 0.1 * u],
        0.06 * u,
        fur,
        { sides: 8 }
      );
      sphere([mx + 0.27 * k * u, y + 1.2 * u, 0], 0.09 * u, skin);
    }
  });
  sphere([mx, y + 1.17 * u, 0], 0.27 * u, fur);
  sphere([mx, y + 1.12 * u, 0.16 * u], 0.18 * u, skin);
  sphere([s.x, s.y, 0], s.collided ? r * 0.7 : r, '#2b6f83');
  if ($('trail').checked && !s.collided)
    kitLine(
      [
        [p.D, p.H, 0],
        [mx, y, 0]
      ],
      '#b07a4a',
      1.4,
      true
    );
  label([mx, y - 0.45 * u, 0], s.collided ? '命中後一起落下' : '猴子', '#8a4f25', 11, true);
  if (s.collided && s.impactAge < 0.4) {
    const q = s.impactAge / 0.4;
    for (let i = 0; i < 12; i++) {
      const b = (i * TAU) / 12,
        c = [mx + Math.cos(b) * u, y + Math.sin(b) * u];
      segment(
        [mx + (c[0] - mx) * (0.3 + q), y + (c[1] - y) * (0.3 + q), 0.1],
        [mx + (c[0] - mx) * (0.8 + q), y + (c[1] - y) * (0.8 + q), 0.1],
        '#edb335',
        3 * (1 - q) + 0.5
      );
    }
    label([mx, y + 2.3 * u, 0], '命中！', '#a65b29', 14);
  }
  if ($('vectors').checked && !s.monkeyGrounded && !s.collided)
    arrow([mx, y, 0], [mx, y + s.vy2 * velocityScale, 0], quantityColors.velocity, 'v猴');
  if ($('forces').checked && !s.monkeyGrounded && !s.collided)
    arrow([mx, y, 0], [mx, y + s.fy2 * forceScale, 0], '#a44e62', '重力');
  const q = Math.min(t, hit ?? simulation.airEnd),
    drop = p.h + p.v * Math.sin(a) * q - simulation.sample(Math.max(0, q - 1e-9)).y,
    fall = 0.5 * p.g * q * q,
    full = Math.max(1e-6, 0.5 * p.g * (hit ?? simulation.airEnd) ** 2),
    m = v => v.toFixed(2) + ' m';
  kitBars([-11 * u, 0.3 * u, -0.6 * u], 8.2 * u, 4.6 * u, {
    title: '兩者各落下多少（' + q.toFixed(2) + ' s）',
    max: full,
    rows: [
      { name: '子彈低於瞄準線', value: drop, color: '#2b6f83', text: m(drop) },
      { name: '猴子落下', value: fall, color: '#b0693a', text: m(fall) }
    ],
    caption:
      hit !== null
        ? '都是 ½gt²，所以 ' + hit.toFixed(2) + ' s 時相遇'
        : p.offset === 0
          ? '落差相同，但相遇前就先落地了'
          : '落差相同，但沒瞄準：最近仍差 ' + simulation.closestAir.toFixed(2) + ' m'
  });
}
