'use strict';
// 俯看單一原子核附近：淡線是同能量、不同碰撞參數的 α 粒子，只有很靠近核心的才大角度偏折。
function drawRutherfordScattering(s) {
  const p = params,
    y = 1.3,
    spot = q => [q.x / 100, y, q.z / 100],
    R = p.cloudRadius / 100,
    ringAt = (r, h = y, n = 64) =>
      Array.from({ length: n + 1 }, (_, i) => [r * Math.cos((i * TAU) / n), h, r * Math.sin((i * TAU) / n)]);
  polygon(ringAt(R, y - 0.02).slice(0, -1), '#3f927024', '#3f927090');
  if (W < 600) kitReserve([0, y, 0], [4.7, y, y], 0, 9);
  // 環形螢光屏
  for (let i = 0; i < 60; i++) {
    const a = -2.7 + (5.4 * i) / 60,
      b = a + 0.09,
      v = (q, h) => [4.35 * Math.cos(q), h, 4.35 * Math.sin(q)];
    kitFace([v(a, y - 0.25), v(b, y - 0.25), v(b, y + 0.25), v(a, y + 0.25)], '#a9c7b4', false, true);
  }
  for (const deg of [0, 30, 60, 90, 120, 150])
    for (const sgn of deg ? [-1, 1] : [1]) {
      const a = (sgn * deg * Math.PI) / 180;
      segment(
        [4.25 * Math.cos(a), y + 0.25, 4.25 * Math.sin(a)],
        [4.5 * Math.cos(a), y + 0.25, 4.5 * Math.sin(a)],
        '#46616a',
        1.8
      );
      label([4.75 * Math.cos(a), y, 4.75 * Math.sin(a)], deg + '°', '#46616a', 11, true);
    }
  // 粒子源
  kitGroup([-5, y, p.impact / 100], () => {
    kitBlock(kitFrame([-5, y, p.impact / 100]), [-0.6, 0.55], [-0.3, 0.3], [-0.35, 0.35], '#6d7a80');
    kitBlock(kitFrame([-5, y, p.impact / 100]), [0.55, 0.62], [-0.08, 0.08], [-0.08, 0.08], '#f0c65a');
  });
  label([-5, y + 0.3, p.impact / 100 - 0.75], 'α 粒子源', '#33464f', 12);
  for (const path of simulation.fan) kitLine(path, '#c9a08a', 1.1);
  const glow = Math.max(0, Math.min(1, (t - 8.5) / 0.5));
  for (const [sim, state, color] of [
    [simulation.cloud, s.diffuse, '#1f8a68'],
    [simulation.nucleus, s.concentrated, '#d0572a']
  ]) {
    kitLine(
      Array.from({ length: 101 }, (_, i) => spot(sim.sample((simulation.modelDuration * t * i) / 1000))),
      color,
      3
    );
    const q = spot(state);
    if (glow) {
      const a = Math.atan2(state.vz, state.vx);
      kitGlow(
        [4.35 * Math.cos(a), y, 4.35 * Math.sin(a)],
        0.6,
        color === '#1f8a68' ? '60,190,140' : '255,150,70',
        glow
      );
    }
    if (Math.hypot(q[0], q[2]) < 4.4) {
      sphere(q, 0.11, color);
      kitCharge(q, 1, 0.08);
    }
  }
  sphere([0, y, 0], 0.09, '#c79a2e');
  label([0.1, y, 0.42], '金原子核（集中電荷）', '#7d5c13', 11);
  label([0, y, -R - 0.12], '假想：正電均勻散開', '#2f7a5c', 11);
  label([0, y, 3.3], '碰撞參數 b = ' + p.impact + ' fm', '#24424d', 13);
  const c = (2 * 79 * 1.43996455) / (2 * p.energy),
    angle = b => (b < 0.01 ? 180 : (2 * Math.atan(c / b) * 180) / Math.PI);
  kitInset(
    '偏折角對碰撞參數',
    (at, w) => {
      const X = b => 0.13 + (0.82 * b) / 75,
        Y = a => 0.14 + (0.68 * Math.min(180, Math.abs(a))) / 180;
      kitStroke([at(0.13, 0.84), at(0.13, 0.14), at(0.96, 0.14)], '#33464f');
      kitStroke(
        Array.from({ length: 61 }, (_, i) => at(X((75 * i) / 60), Y(angle((75 * i) / 60)))),
        '#d0572a',
        2.4
      );
      const end = simulation.cloud.sample(simulation.modelDuration).angle,
        dot2 = (b, a, color) => {
          const [x, v] = at(X(b), Y(a));
          ctx.fillStyle = color;
          ctx.beginPath();
          ctx.arc(x, v, 4.5, 0, TAU);
          ctx.fill();
        };
      dot2(p.impact, end, '#1f8a68');
      dot2(p.impact, angle(p.impact), '#d0572a');
      ctx.fillStyle = '#33464f';
      ctx.font = (w < 220 ? 9 : 11) + 'px system-ui';
      ctx.textAlign = 'left';
      ctx.fillText('180°', ...at(0.01, Y(180) - 0.02));
      ctx.fillText('0', ...at(0.07, 0.05));
      ctx.textAlign = 'right';
      ctx.fillText('75 fm', ...at(0.97, 0.03));
      ctx.fillStyle = '#b0451f';
      ctx.fillText('集中 ' + angle(p.impact).toFixed(0) + '°', ...at(0.95, 0.7));
      ctx.fillStyle = '#1f7a5c';
      ctx.fillText('散開 ' + Math.abs(end).toFixed(0) + '°', ...at(0.95, 0.56));
    },
    { width: 250, ratio: 0.6 }
  );
}
