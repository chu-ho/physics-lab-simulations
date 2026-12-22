'use strict';
// 桌下的超級球：右圖比較最近一次碰撞前後的水平速度與自轉，粗糙面讓兩者互換。
function drawRoughBounce(s) {
  const p = params,
    H = p.H,
    r = simulation.radius,
    x0 = simulation.xmin,
    x1 = simulation.xmax,
    at = kitFrame([0, 0, 0]),
    tone = p.rough ? '#b98b55' : '#a9c0ca';
  kitBlock(at, [x0, x1], [-0.3, 0], [-1.3, 1.3], tone);
  kitFlush();
  kitBlock(at, [x0, x1], [H, H + 0.28], [-1.3, 1.3], tone);
  for (const x of [x0 + 0.15, x1 - 0.15]) kitBlock(at, [x - 0.12, x + 0.12], [0, H], [-1.25, -1], kitPalette.darkWood);
  if (p.rough)
    for (let i = 0; i < 70; i++) {
      const x = x0 + ((i * 0.618034) % 1) * (x1 - x0 - 0.1),
        z = -1.2 + 2.4 * ((i * 0.4142136) % 1);
      segment([x, 0.005, z], [x + 0.08, 0.005, z + 0.03], '#7d5a2f', 1.2);
    }
  kitFlush();
  label([x0 + 0.8, H + 0.32, 1.3], '桌底', '#4b5a61', 11, true);
  // 每次碰撞留下切向衝量的方向
  const done = simulation.collisions.filter(c => c.t <= t + 1e-9);
  for (const c of done.slice(-6)) {
    const y = c.n > 0 ? 0.02 : H - 0.02,
      J = c.after.Jt;
    kitDot([c.after.x, y, 0.1], 0.06, '#a8291f');
    if (Math.abs(J) > 1e-6)
      arrow(
        [c.after.x, y, 0.5],
        [c.after.x + Math.sign(J) * Math.min(0.9, 0.25 + 0.3 * Math.abs(J)), y, 0.5],
        '#a76d33',
        ''
      );
  }
  const ball = (c, R) => {
    sphere(c, R, '#d8583f');
    for (const q of [0, Math.PI / 2]) {
      const a = s.theta + q,
        d = [0.97 * R * Math.cos(a), 0.97 * R * Math.sin(a)];
      segment(
        [c[0] - d[0], c[1] - d[1], c[2] + 0.35 * R],
        [c[0] + d[0], c[1] + d[1], c[2] + 0.35 * R],
        q ? '#fff4e4' : '#24424d',
        3
      );
    }
  };
  ball([s.x, s.y, 0], r);
  const last = done[done.length - 1],
    u = Math.max(1, H / 4.5),
    a = last ? last.before : s,
    b = last ? last.after : s,
    rim = q => r * q.spin,
    most = Math.max(
      1e-6,
      ...simulation.collisions.flatMap(c => [c.before, c.after].flatMap(q => [Math.abs(q.vx), Math.abs(r * q.spin)])),
      Math.abs(s.vx),
      Math.abs(rim(s))
    ),
    show = v => (Math.abs(v) < 5e-4 ? 0 : v).toFixed(2) + ' m/s';
  kitBars([x1 + 1.1 * u, 0.1, -0.4], 7.4 * u, 5 * u, {
    title: last
      ? '第 ' + b.hits + ' 次碰撞（' + (last.n > 0 ? '地面' : '桌底') + '）前後'
      : '還沒碰撞：先預測下一次會怎麼變',
    max: most,
    rows: [
      { name: '碰前 vₓ', value: a.vx, color: '#8fb1bb', text: show(a.vx) },
      { name: '碰後 vₓ', value: b.vx, color: '#06647b', text: show(b.vx) },
      { name: '碰前 Rω', value: rim(a), color: '#e0b48f', text: show(rim(a)) },
      { name: '碰後 Rω', value: Math.min(rim(b), rim(b) || -1e-6), color: '#c0602a', text: show(rim(b)) }
    ],
    caption: last
      ? 'vₓ ' +
        (last.n > 0 ? '−' : '＋') +
        ' 0.4Rω：碰前 ' +
        (a.vx - last.n * 0.4 * rim(a)).toFixed(2) +
        '、碰後 ' +
        (b.vx - last.n * 0.4 * rim(b)).toFixed(2) +
        ' m/s'
      : (p.rough ? '粗糙面：接觸點會被抓住再彈回' : '光滑面：摩擦力為零') + '；Rω 是球面因自轉的速率'
  });
}
