'use strict';
// 物在焦點外，像在另一側又倒又實；越過焦點，像從無限遠的另一頭回來，變成正立虛像。
function drawDancingImage(s) {
  const sim = simulation,
    p = params,
    q = sim.optics(t),
    b = sim.clip,
    bench = 0.45,
    pt = (x, y) => [x, 4 + y, 0],
    inside = (x, y) => x >= b.min[0] && x <= b.max[0] && 4 + y >= b.min[1] && 4 + y <= b.max[1];
  kitBench([b.min[0], b.max[0]], bench, 1, { every: 2, show: v => v });
  segment(pt(b.min[0], q.ly), pt(b.max[0], q.ly), '#5d7a80', 1.3, true);
  kitLens(pt(q.L, q.ly), 1.4, p.concave ? -0.15 : 0.2, { down: bench });
  for (const x of [q.L - p.f, q.L + p.f]) {
    sphere(pt(x, q.ly), 0.07, kitPalette.red);
    label(pt(x, q.ly - 0.4), 'F', '#a8402f', 12);
  }
  kitPost(q.O, bench, 4 + q.om.y, 0);
  kitCandle(pt(q.O, q.om.y), q.oy - q.om.y);
  label(pt(q.O, q.oy + 0.25), '物', '#a8402f', 12);
  const track = [];
  if (p.tracks) {
    let run = [],
      last = 0;
    for (let j = 0; j <= 240; j++) {
      const tt = (t * j) / 240,
        im = sim.optics(tt).image,
        ok = im && inside(im.x, im.y);
      if (!ok || (run.length && sim.breakBetween(last, tt))) {
        if (run.length > 1) track.push(run);
        run = [];
      }
      if (ok) run.push(pt(im.x, im.y));
      last = tt;
    }
    if (run.length > 1) track.push(run);
    for (const r of track) kitLine(r, '#9a5a9a', 2.2);
  }
  const im = q.image,
    seen = im && inside(im.x, im.y);
  if (p.image && seen) {
    if (im.real) {
      const [lo, hi] = [Math.min(im.baseY, im.y) - 0.3, Math.max(im.baseY, im.y) + 0.3];
      kitPost(im.x, bench, 4 + lo, 0);
      polygon(
        [
          [im.x, 4 + lo, -0.7],
          [im.x, 4 + hi, -0.7],
          [im.x, 4 + hi, 0.7],
          [im.x, 4 + lo, 0.7]
        ],
        'rgba(250,250,244,.62)',
        '#7c8a90'
      );
    }
    kitCandle(pt(im.x, im.baseY), im.y - im.baseY, { ghost: true, color: '#8f4f8f' });
    label(pt(im.x, im.y + (im.y > im.baseY ? 0.25 : -0.4)), im.real ? '實像（倒立）' : '虛像（正立）', '#7a3f7a', 12);
  }
  if (p.conjugate && im && im.alternative && inside(im.alternative.x, im.alternative.y)) {
    const a = im.alternative;
    kitGhost(pt(a.x, a.y), 0.6, () => kitLens(pt(a.x, a.y), 1.1, p.concave ? -0.12 : 0.16, { rim: '#9f7a3a' }));
    label(pt(a.x, a.y + 1.35), '透鏡放這裡也成像在同一處', '#8a6a35', 11);
  }
  if (p.rays && q.valid) {
    const dy = q.oy - q.ly,
      hits = [q.ly, q.oy];
    if (Math.abs(sim.f - q.U) > 1e-10) hits.push(q.ly + (dy * sim.f) / (sim.f - q.U));
    for (const [i, hit] of hits.entries()) {
      if (Math.abs(hit - q.ly) > 1.5) continue;
      const color = ['#3f9270', '#d99a1e', '#7a5fae'][i],
        slope = (hit - q.oy) / q.U - (hit - q.ly) / sim.f,
        end = sign => {
          let length = sign > 0 ? b.max[0] - q.L : q.L - b.min[0];
          if (sign * slope > 0) length = Math.min(length, (b.max[1] - 4 - hit) / (sign * slope));
          else if (sign * slope < 0) length = Math.min(length, (b.min[1] - 4 - hit) / (sign * slope));
          return pt(q.L + sign * length, hit + sign * slope * length);
        };
      segment(pt(q.O, q.oy), pt(q.L, hit), color, 2);
      segment(pt(q.L, hit), end(1), color, 2);
      if (im && !im.real) segment(pt(q.L, hit), end(-1), color, 1.4, true);
    }
  }
  // 位置—時間圖：像的線在焦點處斷開，從畫面一端跳到另一端
  const steps = Array.from({ length: 121 }, (_, i) => (t * i) / 120),
    states = steps.map(v => [v, sim.optics(v)]),
    line = (get, color) => ({ color, points: states.map(([v, o]) => [v, get(o)]) }),
    images = [];
  let run = [];
  for (const [i, [v, o]] of states.entries()) {
    const ok = o.image && o.image.x >= b.min[0] && o.image.x <= b.max[0];
    if (!ok || (i && sim.breakBetween(states[i - 1][0], v))) {
      if (run.length > 1) images.push({ color: '#9a5a9a', width: 3, points: run });
      run = [];
    }
    if (ok) run.push([v, o.image.x]);
  }
  if (run.length > 1) images.push({ color: '#9a5a9a', width: 3, points: run });
  kitGraph([sim.boardX, 6.6, -1.4], 7, 3.4, {
    title: '紅：物　青：透鏡　紫：像',
    x: [0, simulation.duration],
    y: [b.min[0], b.max[0]],
    xLabel: '時間 (s)',
    yLabel: '位置 x (m)',
    curves: [line(o => o.O, '#c8543f'), line(o => o.L, '#2f8390'), ...images],
    dots: seen ? [{ x: t, y: im.x, color: '#9a5a9a' }] : [],
    caption: im
      ? '物距 ' + q.U.toFixed(2) + ' m，像速 ' + format(im.vx) + ' m/s'
      : q.focus
        ? '物在焦點上：像在無限遠'
        : '物太靠近透鏡，停止計算'
  });
}
