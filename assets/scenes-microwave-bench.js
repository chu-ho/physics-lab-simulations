'use strict';
// 微波實驗台：發射器與接收器共用，依模式換上金屬柵、金屬板、稜鏡或探針。
// 喇叭天線：開口中心在 origin，朝 yaw 方向；bank 為繞自己軸的轉角。紅線標出電場方向。
function microwaveHorn(origin, yaw, bank, color, name) {
  const at = kitFrame(origin, { yaw, bank }),
    mouth = [0.36, 0.42],
    throat = [0.13, 0.17],
    ring = ([y, z], x) => [at(x, -y, -z), at(x, y, -z), at(x, y, z), at(x, -y, z)],
    A = ring(throat, -0.7),
    B = ring(mouth, 0);
  kitPost(at(-0.95, 0, 0)[0], 0, origin[1] - 0.22, at(-0.95, 0, 0)[2]);
  kitGroup(at(-0.5, 0, 0), () => {
    kitBlock(at, [-1.25, -0.7], [-0.24, 0.24], [-0.26, 0.26], color);
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      kitFace([A[i], A[j], B[j], B[i]], '#c9a35a', true, true);
    }
    kitLine([...B, B[0]], '#7d6126', 2.4);
  });
  segment(at(0.02, -0.3, 0), at(0.02, 0.3, 0), '#c8543f', 3.4);
  label(at(-0.95, 0.62, 0), name, '#24424d', 12);
}
// 沿 a→b 行進的波，電場振動方向 axis（與鉛直的夾角），只用來顯示有無與方向。
function microwaveWave(a, b, amp, axis = 0, color = '#d0601e') {
  if (Math.abs(amp) < 0.03) return;
  const d = vector(b, a),
    len = Math.hypot(...d),
    side = norm(cross(d, [0, 1, 0])),
    c = Math.cos((axis * Math.PI) / 180),
    s = Math.sin((axis * Math.PI) / 180),
    n = Math.max(12, Math.round(26 * len));
  segment(a, b, 'rgba(201,138,30,.5)', 1.3);
  const pts = Array.from({ length: n + 1 }, (_, i) => {
    const u = 0.42 * amp * Math.sin(TAU * ((len * i) / n / 0.7 - 0.5 * t));
    return a.map((v, j) => v + (d[j] * i) / n + u * ((j === 1 ? c : 0) + s * side[j]));
  });
  kitLine(pts, color, 2.6);
}
function microwaveGrid(x, y, bars, name) {
  const r = 0.98,
    c = Math.cos((bars * Math.PI) / 180),
    s = Math.sin((bars * Math.PI) / 180),
    rim = Array.from({ length: 41 }, (_, i) => [x, y + r * Math.cos((i * TAU) / 40), r * Math.sin((i * TAU) / 40)]);
  kitPost(x, 0, y - r);
  kitGroup(
    [x, y, 0],
    () => {
      polygon(rim.slice(0, 40), 'rgba(160,176,182,.22)', 'rgba(90,108,116,.5)');
      for (let i = -5; i <= 5; i++) {
        const u = 0.165 * i,
          l = Math.sqrt(0.93 ** 2 - u * u);
        segment([x, y - u * s - l * c, u * c - l * s], [x, y - u * s + l * c, u * c + l * s], '#50636c', 3.4);
      }
      kitLine(rim, '#3f525a', 5);
    },
    true
  );
  label([x, y + 1.22, 0], name + ' ' + bars.toFixed(0) + '°', '#3f525a', 12);
}
// 桌面量角器：place(角度, 半徑) 給出桌面上的點。
function microwaveDial(r, place, from, to) {
  kitLine(
    Array.from({ length: 61 }, (_, i) => place(from + ((to - from) * i) / 60, r)),
    '#5a6a70',
    1.8
  );
  for (let a = from; a <= to; a += 5) {
    const major = a % 10 === 0;
    segment(place(a, r), place(a, r + (major ? 0.16 : 0.09)), '#5a6a70', major ? 1.6 : 1);
    if (a % 30 === 0) label(place(a, r + 0.34), Math.abs(a) + '°', '#46565e', 10, true);
  }
}
function drawMicrowaveBench(s) {
  const p = params,
    sim = simulation,
    hiding = labActive(),
    y = sim.layout.y,
    face = (from, to) => Math.atan2(-(to[2] - from[2]), to[0] - from[0]),
    center = [0, y, 0];
  kitTable([-4.9, 4.9], [-1.5, p.mode === 1 ? 4.5 : p.mode === 2 ? 3.6 : 1.5], 0, -0.6);
  let receiver = null;
  if (p.mode === 0) {
    const xs = p.grids === 2 ? [-1.1, 1.1] : p.grids ? [0] : [],
      stops = [-3.3, ...xs, 3.3];
    sim.fields.forEach((f, i) => microwaveWave([stops[i], y, 0], [stops[i + 1], y, 0], f.amp, f.axis));
    xs.forEach((x, i) => microwaveGrid(x, y, i ? p.g2 : p.g1, i ? '第二片' : '第一片'));
    microwaveHorn([-3.3, y, 0], 0, 0, '#4b5d66', '發射器');
    receiver = [3.3, y, 0];
    // 接收器朝 −x；轉角換到世界座標的同一方向
    microwaveHorn(receiver, Math.PI, (p.rx ? 0 : -sim.fields.at(-1).axis * Math.PI) / 180, '#3f6f9a', '接收器');
  } else if (p.mode === 1) {
    const i = (p.inc * Math.PI) / 180,
      from = [-3.3 * Math.sin(i), y, 3.3 * Math.cos(i)];
    receiver = Mechanics.MicrowaveBench.armPoint(p);
    microwaveDial(2, (a, r) => [r * Math.sin((a * Math.PI) / 180), 0.02, r * Math.cos((a * Math.PI) / 180)], -90, 90);
    segment([0, 0.03, 0], [0, 0.03, 2.4], '#33464f', 1.6, true);
    segment([0, 0.03, 0], [from[0] * 0.72, 0.03, from[2] * 0.72], '#d0601e', 2);
    segment([0, 0.03, 0], [receiver[0] * 0.72, 0.03, receiver[2] * 0.72], '#3f6f9a', 2);
    kitBlock(kitFrame([0, 0, 0]), [-1.2, 1.2], [0.35, 2.35], [-0.1, 0], '#b9c5ca');
    kitPost(0, 0, 0.35, -0.05);
    label([0, 2.45, 0], '金屬板', '#46565e', 12);
    microwaveWave(from, center, 1);
    if (!hiding) microwaveWave(center, [3.1 * Math.sin(i), y, 3.1 * Math.cos(i)], 0.95, 0, '#8a5fb0');
    microwaveHorn(from, face(from, center), 0, '#4b5d66', '發射器 ' + p.inc.toFixed(0) + '°');
    microwaveHorn(receiver, face(receiver, center), 0, '#3f6f9a', '接收器 ' + p.arm.toFixed(1) + '°');
  } else if (p.mode === 2) {
    const A = Math.tan((p.apex * Math.PI) / 180),
      peak = (sim.peak * Math.PI) / 180,
      plan = [
        [-A, -1],
        [A, 1],
        [-A, 1]
      ],
      at = ([x, z], h) => [x, h, z],
      glass = 'rgba(126,186,204,.34)',
      rim = '#4f8494';
    receiver = Mechanics.MicrowaveBench.armPoint(p);
    microwaveDial(2.1, (a, r) => [r * Math.cos((a * Math.PI) / 180), 0.02, r * Math.sin((a * Math.PI) / 180)], 0, 45);
    segment([0, 0.03, 0], [2.6, 0.03, 0], '#33464f', 1.6, true);
    segment([0, 0.03, 0], [receiver[0] * 0.75, 0.03, receiver[2] * 0.75], '#3f6f9a', 2);
    kitBlock(kitFrame([0, 0, 0]), [-0.6, 0.6], [0, 0.6], [-0.6, 0.6], '#8b9aa3');
    kitGroup(center, () => {
      polygon(
        plan.map(q => at(q, 0.6)),
        glass,
        rim
      );
      plan.forEach((q, i) => {
        const r = plan[(i + 1) % plan.length];
        polygon([at(q, 0.6), at(r, 0.6), at(r, 2.1), at(q, 2.1)], glass, rim);
      });
      polygon(
        plan.map(q => at(q, 2.1)),
        glass,
        rim
      );
    });
    label([-A, 2.2, -1.05], '頂角 ' + p.apex.toFixed(0) + '°', '#3b7285', 12);
    microwaveWave([-3.3, y, 0], [-A, y, 0], 1);
    if (!hiding) {
      microwaveWave([-A, y, 0], center, 0.95, 0, '#b0702a');
      microwaveWave(center, [3.1 * Math.cos(peak), y, 3.1 * Math.sin(peak)], 0.92, 0, '#8a5fb0');
    }
    microwaveHorn([-3.3, y, 0], 0, 0, '#4b5d66', '發射器');
    microwaveHorn(receiver, face(receiver, center), 0, '#3f6f9a', '接收器 ' + p.dev.toFixed(1) + '°');
  } else {
    const { plate, cm } = sim.layout,
      x = u => plate - cm * u,
      k = TAU / s.lambda,
      rho = Mechanics.MicrowaveBench.RHO,
      points = f => Array.from({ length: 181 }, (_, i) => [x((12.8 * i) / 180), y + 0.42 * f((12.8 * i) / 180), 0]);
    kitBlock(kitFrame([0, 0, 0]), [plate, plate + 0.12], [0.3, 2.4], [-1, 1], '#b9c5ca');
    kitPost(plate + 0.06, 0, 0.3);
    label([plate, 2.5, 0], '金屬板', '#46565e', 12);
    // 直尺零點在金屬板
    kitBlock(kitFrame([0, 0, 0]), [x(12.5), x(0)], [0, 0.05], [0.75, 1.2], '#f0dca8');
    kitFlush();
    for (let i = 0; i <= 125; i++) {
      const d = i / 10,
        h = i % 10 === 0 ? 0.24 : i % 5 === 0 ? 0.17 : 0.1;
      if (i % 5 === 0 || W > 700) segment([x(d), 0.06, 0.75], [x(d), 0.06, 0.75 + h], '#5a4a2a', i % 10 ? 0.8 : 1.4);
      if (i % 20 === 0) label([x(d), 0.06, 1.1], String(d), '#5a4a2a', 10, true);
    }
    microwaveHorn([x(12.9), y, 0], 0, 0, '#4b5d66', '發射器');
    segment([x(12.8), y, 0], [x(0), y, 0], 'rgba(201,138,30,.5)', 1.3, true);
    if (!hiding) {
      const envelope = u => Math.sqrt(1 - 2 * rho * Math.cos(2 * k * u) + rho * rho),
        w = TAU * 0.4 * t + 0.9;
      for (const side of [1, -1])
        kitLine(
          points(u => side * envelope(u)),
          '#8a9aa0',
          1.3,
          true
        );
      kitLine(
        points(u => Math.cos(k * u + w) - rho * Math.cos(k * u - w)),
        '#d0601e',
        2.6
      );
      for (let m = 1; m * s.half <= 12; m++) sphere([x(m * s.half), y, 0], 0.07, '#3f7fb5');
      label([x(s.half), y + 0.62, 0], '節點', '#3f7fb5', 11);
    }
    receiver = [x(p.probe), y, 0];
    kitGroup([receiver[0], y, 0.4], () => {
      kitCylinder([receiver[0], 0.05, 0.55], [receiver[0], y, 0.55], 0.04, kitPalette.steel, { sides: 8 });
      kitCylinder([receiver[0], y, 0.55], [receiver[0], y, 0.02], 0.03, kitPalette.dark, { sides: 8 });
    });
    segment([receiver[0], 0.07, 0.55], [receiver[0], 0.07, 0.8], '#c8543f', 2.2);
    sphere(receiver, 0.1, '#c8543f');
    label([receiver[0], 0.1, 1.45], '探針 ' + p.probe.toFixed(2) + ' cm', '#a33f2e', 12);
  }
  // 讀數表立在後方右側，曲線板在後方左側
  const back = -1.9;
  kitGauge([3.5, 3.2, back], 0.75, s.I / 100, '讀數 ' + (labText('I') ?? s.I.toFixed(1)));
  if (hiding) labBoard([-4.3, 2.35, back], 5.6, 1.95);
  else
    kitGraph([-4.3, 2.35, back], 5.6, 1.95, {
      title: '讀數怎麼變化？',
      x: [sim.axis.min, sim.axis.max],
      y: [0, 105],
      curves: [{ f: sim.curve, color: '#2f8a5f', steps: 140 }],
      dots: [{ x: s[sim.axis.key], y: s.I }],
      xLabel: sim.axis.unit,
      yLabel: '讀數',
      caption: sim.axis.label
    });
}
