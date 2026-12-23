'use strict';
function drawDiffractionAmplitudes(s) {
  const p = params,
    sim = simulation,
    q = sim.at(s.probe),
    colors = ['#6cbac1', '#d991a4'],
    chosen = g => p.selection === 2 || p.selection === g;
  label([0, 12, 0], '孔徑積分 → 複數電場首尾相接 → |E|²', '#74501f', 15);
  const slits = sim.apertures,
    extent = Math.max(...slits.map(a => Math.abs(a.center) + a.width / 2), 1e-5),
    factor = 4 / extent;
  segment([-11, 2, 0], [-11, 10, 0], '#829aa1', 3);
  for (const a of slits) {
    const yy = 6 + a.center * factor;
    segment(
      [-11, yy - Math.max(0.035, (a.width * factor) / 2), 0],
      [-11, yy + Math.max(0.035, (a.width * factor) / 2), 0],
      colors[a.group],
      5
    );
    if (p.overlay && chosen(a.group))
      segment([-10.8, yy, 0], [-7, 6 + (s.probe / 0.015) * 4, 0], colors[a.group], 0.6, true);
  }
  segment([-7, 2, 0], [-7, 10, 0], '#829aa1', 2);
  sphere([-7, 6 + (s.probe / 0.015) * 4, 0], 0.12, '#e5bd75');
  label([-9, 1.2, 0], '狹縫／屏幕：幾何示意', '#36545c', 11);
  let tip = [-4, 6, 0];
  segment([-6, 6, 0], [2, 6, 0], '#5d7d84', 1);
  segment([-4, 2, 0], [-4, 10, 0], '#5d7d84', 1);
  for (const c of q.cells) {
    if (!chosen(c.group)) continue;
    const next = [tip[0] + 5 * c.re, tip[1] + 5 * c.im, 0];
    if (p.overlay) segment(tip, next, colors[c.group], 1.7);
    tip = next;
  }
  arrow([-4, 6, 0], tip, '#956222', '');
  label([-2, 10, 0], '電場複數平面', '#36545c', 12);
  label([-2, 1.6, 0], '合振幅 ' + Math.hypot((tip[0] + 4) / 5, (tip[1] - 6) / 5).toFixed(3), '#956222', 11);
  let previous;
  for (let j = 0; j <= 500; j++) {
    const y = -0.015 + (0.03 * j) / 500,
      a = sim.at(y),
      re = a.sums.filter((_, i) => chosen(i)).reduce((v, c) => v + c.re, 0),
      im = a.sums.filter((_, i) => chosen(i)).reduce((v, c) => v + c.im, 0),
      value = p.field ? re * Math.cos(s.opticalPhase) - im * Math.sin(s.opticalPhase) : re * re + im * im,
      pos = [3 + (8 * j) / 500, 4 + 5 * value, 0];
    if (previous) segment(previous, pos, '#986325', 2);
    previous = pos;
  }
  segment([3, 4, 0], [11, 4, 0], '#749299', 1);
  segment([7 + (4 * s.probe) / 0.015, 2, 0], [7 + (4 * s.probe) / 0.015, 10, 0], '#96c2c6', 1, true);
  label([7, 10, 0], p.field ? '瞬時電場 E（慢放）' : '時間平均強度 |E|²', '#36545c', 12);
  label([7, 1.3, 0], '屏上位置 −15 … +15 mm', '#36545c', 11);
  const wave = (group, y0) => {
    let last;
    for (let j = 0; j <= 160; j++) {
      const phase = s.opticalPhase + (j / 160) * 4 * Math.PI,
        z = q.sums[group],
        value = z.re * Math.cos(phase) - z.im * Math.sin(phase),
        point = [-10 + (20 * j) / 160, y0 + value * 1.5, 0];
      if (last) segment(last, point, colors[group], 1.4);
      last = point;
    }
  };
  for (let g = 0; g < 2; g++)
    if (chosen(g)) {
      wave(g, -1 - g * 2);
      label([-11, -1 - g * 2, 0], g ? 'B' : 'A', colors[g], 12);
    }
  label([0, -5, 0], 'I(A+B) 包含交叉項；不能直接把兩組強度相加', '#36545c', 12);
}
