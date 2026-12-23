'use strict';
// 兩磁極間的帶電粒子：磁力永遠垂直速度，只轉彎不加速。尺的刻度隨取景比例更新。
function drawChargedParticle(s) {
  const k = simulation.drawingScale,
    p = params,
    spot = q => [q.x * k, 0.55 + q.y * k, q.z * k],
    tone = p.sign > 0 ? '#c0573f' : '#3f74ad',
    r = s.radius * k,
    c = [0, 0.55 + s.y * k, p.sign > 0 ? r : -r],
    now = spot(s),
    disc = (y, R) =>
      Array.from({ length: 40 }, (_, i) => [R * Math.cos((i * TAU) / 40), y, R * Math.sin((i * TAU) / 40)]);
  kitCylinder([0, -0.55, 0], [0, 0, 0], 4.5, '#c98474', { sides: 40, capColor: '#e4b3a6' });
  kitFlush();
  // 磁場線
  for (let i = 0; i < 12; i++) {
    const a = (i * TAU) / 12,
      R = i % 2 ? 3.9 : 2.4;
    const q = [R * Math.cos(a), 0, R * Math.sin(a)];
    segment(q, [q[0], 5, q[2]], '#8fb3a4', 1.1, true);
    arrow([q[0], 2.3, q[2]], [q[0], 2.75, q[2]], '#8fb3a4', '');
  }
  // 底面投影：看出圓周半徑。
  const steps = 90,
    path = Array.from({ length: steps + 1 }, (_, i) => simulation.sample((t * i) / steps));
  if (r > 0.02) {
    kitLine(
      Array.from({ length: 49 }, (_, i) => [r * Math.sin((i * TAU) / 48), 0.02, c[2] + r * Math.cos((i * TAU) / 48)]),
      '#9c6a5c',
      1.4,
      true
    );
    segment([0, 0.02, c[2]], [now[0], 0.02, now[2]], '#7a4a3e', 2);
    label([now[0] / 2, 0.1, (c[2] + now[2]) / 2], 'r = ' + s.radius.toPrecision(3) + ' m', '#6d3b30', 12);
    segment([now[0], 0.02, now[2]], now, '#9aa8ab', 1, true);
  }
  kitLine(path.map(spot), tone, 3);
  sphere(now, 0.17, tone);
  kitCharge([now[0], now[1], now[2]], p.sign, 0.12);
  const v = Math.hypot(s.vx, s.vy, s.vz) || 1,
    f = Math.hypot(s.forceX, s.forceZ);
  arrow(now, [now[0] + (1.3 * s.vx) / v, now[1] + (1.3 * s.vy) / v, now[2] + (1.3 * s.vz) / v], '#2f7a5c', '速度');
  if (r > 0.02 && f > 0)
    arrow(now, [now[0] + (1.1 * s.forceX) / f, now[1], now[2] + (1.1 * s.forceZ) / f], '#8a4fa0', '磁力');
  else label([now[0], now[1] + 0.5, now[2]], '速度平行磁場：不受磁力', '#6b4a80', 12);
  polygon(disc(5.05, 4.5), '#8db2d62e', '#5f86ab');
  label([-4, 5.4, 0], 'S 極（上）', '#34577d', 12);
  label([-4, -0.3, 4.3], 'N 極（下）', '#8a4638', 12);
  // 實際長度尺
  const raw = 4 / k,
    unit = 10 ** Math.floor(Math.log10(raw)),
    step = [0.1, 0.2, 0.5, 1].map(q => q * unit).find(q => raw / q <= 9) || unit;
  kitRuler([-2, 0.03, 4.75], 'x', 0, Math.floor(raw / step) * step * k, step * k, {
    width: 0.5,
    show: q => q / k,
    every: 2
  });
  const top = Math.max(1, p.speed),
    along = Math.abs(p.speed * Math.cos((p.angle * Math.PI) / 180));
  kitBars([5, 0.5, -1.5], 6.6, 4.6, {
    title: '磁力不改變速率',
    max: top,
    rows: [
      { name: '速率', value: p.speed, color: '#2f7a5c', text: p.speed.toFixed(1) + ' km/s' },
      { name: '沿磁場', value: along, color: '#3b6fa8', text: along.toFixed(1) + ' km/s' },
      {
        name: '垂直磁場',
        value: Math.sqrt(Math.max(0, p.speed ** 2 - along ** 2)),
        color: '#b0572f',
        text: Math.sqrt(Math.max(0, p.speed ** 2 - along ** 2)).toFixed(1) + ' km/s'
      }
    ],
    caption: '繞一圈 ' + s.periodMicroseconds.toPrecision(3) + ' μs'
  });
}
