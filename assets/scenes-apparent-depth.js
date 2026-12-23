'use strict';
// 眼睛只會沿直線往回看：把彎過的光直直延長回去，交點比真正的位置淺。
function drawApparentDepth(s) {
  const sim = simulation,
    p = params,
    L = sim.level,
    b = sim.clip,
    [x0, x1] = [b.min[0], b.max[0]],
    floor = -0.15,
    half = 0.9,
    at = kitFrame([0, 0, 0]);
  // 水池：池底、後牆與側牆
  kitBlock(at, [x0 - 0.2, x1 + 0.2], [floor - 0.2, floor], [-half, half], '#c9d6d3');
  kitFlush();
  polygon(
    [
      [x0, floor, -half],
      [x1, floor, -half],
      [x1, L, -half],
      [x0, L, -half]
    ],
    '#8cc3d2',
    '#5f9fb0'
  );
  for (let y = floor + 0.75; y < L; y += 0.75) segment([x0, y, -half], [x1, y, -half], '#a9d6e0', 1);
  for (const x of [x0, x1])
    kitBlock(at, [x - (x < 0 ? 0.2 : 0), x + (x < 0 ? 0 : 0.2)], [floor, L + 0.25], [-half, half], '#b9c7c6');
  kitFlush();
  polygon(
    [
      [x0, L, -half],
      [x1, L, -half],
      [x1, L, half],
      [x0, L, half]
    ],
    'rgba(196,232,238,.7)',
    '#4f94a5'
  );
  kitFlush();
  kitRuler([x0 + 0.05, L, half - 0.1], 'y', floor - L, 0, 0.5, { width: 0.35, every: 2, show: v => Math.abs(v) });
  const visible = q => q[0] >= x0 && q[0] <= x1 && q[1] >= b.min[1] && q[1] <= b.max[1],
    thing = (c, color, ghost) => {
      const draw = () => {
        if (!p.fish) return sphere(c, 0.14, color);
        const [x, y] = c,
          body = Array.from({ length: 20 }, (_, i) => [
            x + 0.34 * Math.cos((i * TAU) / 20),
            y + 0.16 * Math.sin((i * TAU) / 20),
            0
          ]);
        polygon(
          [
            [x - 0.28, y, 0],
            [x - 0.56, y - 0.18, 0],
            [x - 0.5, y, 0],
            [x - 0.56, y + 0.18, 0]
          ],
          kitShade(color, 0.85),
          kitShade(color, 0.6)
        );
        polygon(body, color, kitShade(color, 0.6));
        kitDot([x + 0.2, y + 0.04, 0.01], 0.035, '#1d2529');
      };
      if (ghost) kitGhost(c, 0.55, draw);
      else kitGroup(c, draw, true);
    };
  thing(sim.object, '#d8793a', false);
  label([sim.object[0], sim.object[1] - 0.42, 0], p.fish ? '真正的魚' : '真正的物體', '#a3511c', 12);
  const seen = visible(sim.apparent);
  if (seen) {
    thing(sim.apparent, '#9a5a9a', true);
    label([sim.apparent[0], sim.apparent[1] + 0.32, 0], '看起來在這裡', '#7a3f7a', 12);
  }
  if (p.nearAxis && visible(sim.nearAxis)) {
    kitDot([sim.nearAxis[0], sim.nearAxis[1], 0.02], 0.06, '#3f7fb5');
    label([sim.nearAxis[0] - 0.75, sim.nearAxis[1] - 0.05, 0], '正上方看', '#2f6796', 10, true);
  }
  for (const [point, offset, color] of [
    [sim.object, -0.85, '#a3511c'],
    [sim.apparent, 0.85, '#7a3f7a']
  ])
    if (visible(point) && point[0] + offset > x0 && point[0] + offset < x1)
      kitDimension(
        [point[0] + offset, L, 0],
        [point[0] + offset, point[1], 0],
        [0.1, 0, 0],
        Math.abs(point[1] - L).toFixed(2) + ' m',
        color
      );
  const mid = sim.rays.reduce((v, q) => v + q.eyeX / sim.rays.length, 0),
    look = vector(sim.apparent, [mid, sim.eyeY, 0]);
  kitEye([mid - 0.16 * norm(look)[0], sim.eyeY - 0.16 * norm(look)[1], 0], look, 0.24);
  label([mid, sim.eyeY + 0.4, 0], '眼睛', '#24424d', 12);
  for (const [j, q] of sim.rays.entries()) {
    const color = j ? '#3f9270' : '#d99a1e',
      eyeAt = [q.eyeX, sim.eyeY, 0],
      hit = [q.hitX, L, 0];
    if (!p.rays) continue;
    const phase = Math.min(1, s.phase * 2);
    segment(
      sim.object,
      sim.object.map((v, k) => v + (hit[k] - v) * phase),
      color,
      2.4
    );
    if (s.phase <= 0.5) continue;
    const a = (s.phase - 0.5) * 2;
    segment(
      hit,
      hit.map((v, k) => v + (eyeAt[k] - v) * a),
      color,
      2.4
    );
    let end = sim.apparent;
    if (!seen) {
      let u = 1;
      for (const k of [0, 1]) {
        const d = end[k] - hit[k];
        if (d > 0) u = Math.min(u, (b.max[k] - hit[k]) / d);
        else if (d < 0) u = Math.min(u, (b.min[k] - hit[k]) / d);
      }
      end = hit.map((v, k) => v + (end[k] - v) * u);
    }
    segment(hit, end, color, 1.5, true);
  }
  label([x1 - 0.5, L + 0.2, half], '空氣', '#33464f', 12);
  label([x1 - 0.5, L - 0.35, half], '水 n＝' + p.n.toFixed(2), '#1f5f74', 12);
  const word = p.mode ? '高度' : '深度';
  kitBars([sim.boardX, 0.4, 0], 4.2, 2.9, {
    title: p.mode ? '從水裡看，物體有多高？' : '看起來有多深？',
    max: Math.max(s.realDepth, s.apparentDepth, s.nearAxisDepth, 0.1),
    rows: [
      { name: '真正' + word, value: s.realDepth, color: '#d8793a', text: s.realDepth.toFixed(2) + ' m' },
      { name: '看起來', value: s.apparentDepth, color: '#9a5a9a', text: s.apparentDepth.toFixed(2) + ' m' },
      { name: '正上方看', value: s.nearAxisDepth, color: '#3f7fb5', text: s.nearAxisDepth.toFixed(2) + ' m' }
    ],
    caption: seen ? '看起來是真正的 ' + ((100 * s.apparentDepth) / s.realDepth).toFixed(0) + '%' : '像在畫面外'
  });
}
