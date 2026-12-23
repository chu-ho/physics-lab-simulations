'use strict';
// 水滴把光送往各個方向，但在最小偏向角附近擠得最密：每種顏色只在自己的角度特別亮，連起來就是一圈。
function drawRainbow(s) {
  const sim = simulation,
    p = params;
  if (p.view) drawRainbowDrop(s);
  else drawRainbowSky(s);
  kitInset(
    '光打在水滴的不同位置，會往哪裡出去？',
    (at, w, h) => {
      const n = sim.nAt(p.wavelength),
        exit = b => {
          const i = Math.asin(b),
            r = Math.asin(b / n);
          return ((p.order === 1 ? 4 * r - 2 * i : Math.PI - 6 * r + 2 * i) * 180) / Math.PI;
        },
        top = p.order === 1 ? 60 : 180,
        P = (b, a) => at(0.11 + 0.83 * b, 0.2 + (0.6 * a) / top),
        small = '600 ' + (W < 600 ? 9 : 11) + 'px system-ui',
        text = (q, words, color) => {
          ctx.font = small;
          ctx.fillStyle = color;
          ctx.fillText(words, q[0], q[1]);
        },
        best = [...Array(200).keys()]
          .map(i => i / 200)
          .reduce((a, b) => ((p.order === 1 ? exit(b) > exit(a) : exit(b) < exit(a)) ? b : a), 0.5);
      kitStroke([P(0, 0), P(1, 0)], '#33464f', 1.4);
      kitStroke([P(0, 0), P(0, top)], '#33464f', 1.4);
      const [bx, by] = P(best - 0.07, exit(best) + 0.03 * top),
        [ex, ey] = P(best + 0.07, exit(best) - 0.03 * top);
      ctx.fillStyle = 'rgba(240,190,70,.55)';
      ctx.fillRect(bx, by - 4, ex - bx, ey - by + 8);
      kitStroke(
        Array.from({ length: 80 }, (_, i) => P(i / 80, exit(i / 80))),
        '#3f7fb5',
        2.4
      );
      const [x, y] = P(p.impact, exit(p.impact));
      ctx.fillStyle = '#c8543f';
      ctx.beginPath();
      ctx.arc(x, y, 5, 0, TAU);
      ctx.fill();
      text(at(0.13, 0.76), '離開的方向（和反日方向的夾角）', '#33464f');
      text(at(0.62, 0.23), '打中的位置 →', '#33464f');
      text(at(0.04, 0.05), '黃底：很多光擠在 ' + exit(best).toFixed(1) + '° 附近，那裡最亮', '#8a5a10');
    },
    { width: 330, ratio: 0.5 }
  );
}
function drawRainbowDrop(s) {
  const sim = simulation,
    p = params,
    cy = 2.2,
    pt = q => [q[0], q[1] + cy, q[2]],
    points = sim.selected.points,
    color = 'rgb(' + spectralColor(p.wavelength).map(v => Math.round(215 * v + 20)) + ')';
  for (const [r, a] of [
    [1.5, 0.3],
    [1.05, 0.16]
  ])
    polygon(
      Array.from({ length: 40 }, (_, i) => [r * Math.cos((i * TAU) / 40), cy + r * Math.sin((i * TAU) / 40), 0]),
      'rgba(130,196,216,' + a + ')',
      '#5fa3b8'
    );
  ring([0, cy, 0], 1.5, 'xz', '#8fbfcb', 1.2);
  const widths = points.map((_, j) => (j === 1 ? 5 : Math.max(1.6, 5 - 1.3 * j)));
  for (let j = 1; j < points.length; j++) segment(pt(points[j - 1]), pt(points[j]), color, widths[j]);
  for (const [j, hit] of sim.selected.reflections.entries()) {
    sphere(pt(hit.point), 0.08, '#8f4f8f');
    label(
      pt(hit.point.map((v, k) => (k < 2 ? 1.22 * v : v))),
      '第 ' + (j + 1) + ' 次反射 ' + (50 * (hit.Rs + hit.Rp)).toFixed(1) + '%',
      '#7a3f7a',
      12
    );
  }
  kitRay(points.map(pt), null, { at: s.phase, r: 0.1 });
  const from = points[0],
    dir = norm(vector(points[0], points[1])),
    sun = pt(from.map((v, k) => v + 0.3 * dir[k]));
  sphere(sun, 0.22, '#f3c743');
  label([sun[0], sun[1] + 0.35, 0], '太陽光', '#8a6a1e', 12);
  label(
    [0, 4.5, 0],
    '一滴水裡反射 ' +
      p.order +
      ' 次：與反日方向夾 ' +
      ((sim.selected.angle * 180) / Math.PI).toFixed(1) +
      '°，帶走 ' +
      s.branchPower.toFixed(2) +
      '% 的光',
    '#24424d',
    13
  );
}
function drawRainbowSky(s) {
  const sim = simulation,
    p = params,
    o = sim.observer,
    sun = (p.altitude * Math.PI) / 180;
  if (p.cliff) {
    kitGroup([0, -4, 0], () => {
      kitBlock(kitFrame([0, 0, 0]), [-1, 3.5], [-8, 0], [-2.5, 2.5], '#a89a80');
      kitBlock(kitFrame([0, 0, 0]), [-1.05, 3.5], [-0.25, 0.01], [-2.55, 2.55], '#8fb07c');
    });
  } else {
    kitSlab([-11, 5], [-8, 8], 0, '#a5bf92', '#7f9c70');
    for (let i = 0; i < 26; i++) {
      const x = -10.6 + ((i * 6.18) % 9),
        z = -7.6 + ((i * 9.7) % 15.2);
      segment([x, 0, z], [x, 0.25, z], '#6f9160', 2);
    }
  }
  // 遠方的雨
  const low = p.cliff ? -8 : 0;
  for (let i = 0; i < 90; i++) {
    const x = -10.8 + ((i * 1.37) % 3.2),
      z = -7.8 + ((i * 6.71) % 15.6),
      span = 10.5 - low,
      y = low + ((((i * 3.93 - 3 * t) % span) + span) % span);
    segment([x, y, z], [x, y + 0.45, z], 'rgba(120,160,184,.45)', 1);
  }
  for (const band of sim.spectrum)
    for (const kind of ['primary', 'secondary']) {
      const angle = band[kind].radius,
        color = p.dispersion === 0 ? '#e5ddba' : band.color;
      let run = [];
      const flush = () => {
        kitLine(run, color, (kind === 'primary' ? 2.2 : 1.2) * p.brightness);
        run = [];
      };
      for (let j = 0; j <= 180; j++) {
        const q = sim.point(angle, (TAU * j) / 180);
        if (!p.cliff && q[1] < 0) flush();
        else run.push(q);
      }
      flush();
      if (p.cones)
        for (let j = 0; j < 8; j++) {
          const q = sim.point(angle, (j * Math.PI) / 4);
          if (p.cliff || q[1] >= 0) segment(o, q, color, 1, true);
        }
    }
  kitPerson([o[0], 0, o[2]], { size: 1.7 / 1.58, yaw: Math.PI, color: kitPalette.blue });
  const sunAt = [4 * Math.cos(sun), 1.7 + 4 * Math.sin(sun), 0];
  sphere(sunAt, 0.5, '#f3c743');
  label([sunAt[0], sunAt[1] + 0.7, 0], '太陽在背後', '#8a6a1e', 12);
  segment(sunAt, o, '#d9a520', 2);
  const far = o.map((v, j) => v + 9.6 * sim.axis[j]);
  segment(o, far, '#5d6f75', 1.4, true);
  label(far, '反日方向', '#46565e', 11);
  for (const [kind, name, color] of [
    ['primary', '虹 ', '#b0402f'],
    ['secondary', '霓 ', '#6a4a9a']
  ]) {
    const a = sim.spectrum[0][kind].radius,
      tip = sim.point(a, 0);
    if (!p.cliff && tip[1] < 0) continue;
    segment(o, tip, color, 1.6, true);
    const size = kind === 'primary' ? 3 : 4,
      arc = Array.from({ length: 17 }, (_, i) => {
        const q = sim.point((a * i) / 16, 0);
        return o.map((v, j) => v + ((q[j] - v) * size) / 10);
      });
    kitLine(arc, color, 2);
    label([tip[0], tip[1] + 0.45, tip[2]], name + ((a * 180) / Math.PI).toFixed(1) + '°', color, 14);
  }
  if (p.altitude > s.primary && !p.cliff) label([-7, 1.4, 0], '太陽太高：虹全在地平線下', '#24424d', 13);
}
