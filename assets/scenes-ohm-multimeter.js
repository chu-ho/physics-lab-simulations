'use strict';
// 歐姆定律：一條串聯線路上依序是保護電阻、安培計、待測元件；伏特計的兩支測棒依接法跨接不同位置。
function ohmMeter(at, spec) {
  const { name, unit, text, ranges, range, color } = spec;
  // 外殼先畫，螢幕與旋鈕貼在上面，照順序疊放
  kitGroup(at(0, 0.1, 0), () => kitBlock(at, [-0.78, 0.78], [0, 0.24], [-1.05, 1.05], color));
  kitFlush();
  kitGroup(
    at(0, 0.3, 0),
    () => {
      const face = (x0, x1, z0, z1, h, fill, edge) =>
        polygon([at(x0, h, z1), at(x1, h, z1), at(x1, h, z0), at(x0, h, z0)], fill, edge);
      face(-0.62, 0.62, -0.92, -0.3, 0.25, '#dfe9d8', '#42525a');
      const knob = Array.from({ length: 24 }, (_, i) =>
        at(0.3 * Math.cos((i * TAU) / 24), 0.25, 0.22 + 0.3 * Math.sin((i * TAU) / 24))
      );
      polygon(knob, '#2c383e', '#1d262b');
      const angle = k => Math.PI * (-0.5 + (k - (ranges.length - 1) / 2) * 0.32),
        spot = (k, r) => at(r * Math.cos(angle(k)), 0.27, 0.22 + r * Math.sin(angle(k)));
      segment(at(0, 0.27, 0.22), spot(range, 0.28), '#f4c64e', 3);
      for (const [x, c] of [
        [-0.35, '#2c383e'],
        [0.35, '#c8543f']
      ])
        kitCylinder(at(x, 0.24, 0.82), at(x, 0.31, 0.82), 0.09, c, { sides: 12 });
    },
    true
  );
  label(at(0, 0.28, -0.5), text + ' ' + unit, text === 'OL' ? '#a8291f' : '#1f3a2c', 15);
  label(at(0, 0.28, 1.28), name + '（' + ranges[range] + ' 檔）', '#24424d', 11);
}
function drawOhmMultimeter(s) {
  const p = params,
    sim = simulation,
    hiding = labActive(),
    wireColor = '#3e5056',
    y = 0.1,
    z = 0.55,
    // 滑線變阻器：A 端在左、B 端在右，滑鍵由 A 往 B
    rz = -1.35,
    ra = -1.7,
    rb = 1.7,
    slider = ra + ((rb - ra) * p.slide) / 100,
    bz = -2.75,
    N1 = [1.75, y, z],
    N2 = [0.45, y, z],
    N3 = [-0.55, y, z],
    N4 = [-2.55, y, z],
    path = (pts, color = wireColor, width = 2.6) => kitLine(pts, color, width);
  kitTable([-4.3, 4.3], [-3.3, 3.5], 0, -0.6);
  // 供電端
  const plus = [1.15, 0.36, bz],
    minus = [-1.15, 0.36, bz],
    B = [rb + 0.15, 0.3, rz],
    A = [ra - 0.15, 0.3, rz],
    rod = [rb + 0.15, 0.95, rz],
    back = [-3.4, y, rz];
  const feed = [plus, [2.75, 0.36, bz], [2.75, 0.3, rz], B],
    out = [rod, [3.4, 0.95, rz], [3.4, y, rz], [3.4, y, z], [3.05, y, z]],
    home = [N4, [-3.4, y, z], back, [-3.4, 0.36, bz], minus];
  path(feed, '#b3563f');
  path(out);
  path(home);
  if (!p.circuit) path([A, back], wireColor);
  const n = p.cells;
  for (let i = 0; i < n; i++) kitBattery([(i - (n - 1) / 2) * (2.1 / n), 0.36, bz], 0.98 / n, 0.21);
  label([0, 0.85, bz], n + ' 顆電池 ' + (1.5 * n).toFixed(1) + ' V', '#80533d', 12);
  // 變阻器
  const at0 = kitFrame([0, 0, 0]);
  for (const x of [ra - 0.12, rb + 0.12]) kitBlock(at0, [x - 0.1, x + 0.1], [0, 1.02], [rz - 0.3, rz + 0.3], '#6f7f86');
  // 線圈照順序畫在瓷管上
  kitGroup(
    [0, 0.45, rz],
    () => {
      kitCylinder([ra, 0.45, rz], [rb, 0.45, rz], 0.25, '#e4d6bd', { sides: 16 });
      // 有電流的線圈段塗深色
      for (let i = 0; i <= 60; i++) {
        const x = ra + ((rb - ra) * i) / 60,
          used = p.circuit ? x >= slider : true;
        segment([x, 0.7, rz], [x, 0.45, rz + 0.26], used ? '#8a5a33' : '#c4ab8a', 1.8);
      }
    },
    true
  );
  kitCylinder([ra, 0.95, rz], [rb + 0.15, 0.95, rz], 0.04, kitPalette.steel, { sides: 8 });
  kitBlock(at0, [slider - 0.13, slider + 0.13], [0.7, 1.12], [rz - 0.17, rz + 0.17], '#2f3a40');
  label([slider, 1.2, rz], '滑鍵 ' + p.slide.toFixed(0) + '%', '#33464f', 12);
  // 負載列：保護電阻
  kitResistor([3.05, y + 0.1, z], [1.95, y + 0.1, z], 0.13, 0, ['#7a4a2b', '#2f3a40', '#7a4a2b']);
  path([[1.95, y, z], N1]);
  label([2.5, 0.42, z], '保護 100 Ω', '#80533d', 11);
  // 待測元件
  if (p.part) {
    const mid = [-1.55, 0.72, z],
      glow = Math.max(0, Math.min(1, (s.T - 800) / 1600));
    kitCylinder([-1.55, 0, z], [-1.55, 0.2, z], 0.34, kitPalette.dark, { sides: 18 });
    kitBulb(mid, 0.27, glow);
    path([N3, [-1.25, y, z]]);
    path([[-1.85, y, z], N4]);
    label([-1.55, 1.18, z], '小燈泡', '#80533d', 12);
  } else {
    kitResistor([-0.85, y + 0.12, z], [-2.25, y + 0.12, z], 0.17, Math.min(0.5, s.power / 200));
    path([N3, [-0.85, y, z]]);
    path([[-2.25, y, z], N4]);
    label([-1.55, 0.52, z], hiding ? '待測電阻 R = ?' : '待測電阻 ' + p.rm.toFixed(0) + ' Ω', '#80533d', 12);
  }
  // 電表平放在前方；座標由各自的框架換算
  const ammeter = kitFrame([1.6, 0, 2.3]),
    voltmeter = kitFrame([-1.55, 0, 2.3]),
    jacks = at => ({ com: at(-0.35, 0.3, 0.82), hot: at(0.35, 0.3, 0.82) }),
    a = jacks(ammeter),
    v = jacks(voltmeter);
  // 測棒線由電表前緣的插孔繞到側邊再接上線路
  const lead = (jack, side, node, color) =>
    path([jack, [jack[0], 0.12, 3.3], [side, 0.12, 3.3], [side, 0.12, 1.05], node], color, 2.8);
  const series = p.conn !== 2,
    red = '#c8543f',
    black = '#2c383e';
  // 安培計：串聯在 N1–N2，或誤並聯在 N3–N4
  if (series) {
    lead(a.hot, 2.65, N1, red);
    lead(a.com, 0.6, N2, black);
  } else {
    path([N1, N2]);
    lead(a.hot, 2.65, [0.45, y, z], red);
    lead(a.com, 0.6, N4, black);
  }
  // 伏特計：跨 N3–N4、跨 N1–N4，或誤串聯在 N2–N3
  if (p.conn === 3) {
    lead(v.hot, -0.5, N2, red);
    lead(v.com, -2.6, N3, black);
  } else {
    path([N2, N3]);
    lead(v.hot, -0.5, p.conn === 1 ? N1 : N3, red);
    lead(v.com, -2.6, N4, black);
  }
  for (const q of [N1, N2, N3, N4]) sphere(q, 0.075, '#c79a46');
  // 電荷沿主迴路流動（傳統電流方向）；速度只表示相對大小
  const speed = 0.9 * Math.sqrt(Math.min(1, s.IM / 30));
  if (s.IM > 0.02) {
    kitFlow(out, speed * t);
    if (p.conn !== 3) kitFlow([N2, N3], speed * t, { gap: 0.5 });
    kitFlow(home, speed * t);
  }
  const text = hiding ? labReading().meters : sim.meters;
  ohmMeter(ammeter, {
    name: '安培計',
    unit: 'mA',
    text: text.I.text,
    ranges: ['2 mA', '20 mA', '200 mA'],
    range: p.arange,
    color: '#d9a441'
  });
  ohmMeter(voltmeter, {
    name: '伏特計',
    unit: 'V',
    text: text.V.text,
    ranges: ['2 V', '20 V'],
    range: p.vrange,
    color: '#5b8fb0'
  });
  if (p.conn > 1) label([0, 1.75, z], p.conn === 2 ? '誤接：安培計把元件短路' : '誤接：伏特計擋住電流', '#a8291f', 13);
  const corner = [-2.7, 1.5, -3.3];
  if (hiding) labBoard(corner, 5.4, 2.2);
  else
    kitGraph(corner, 5.4, 2.2, {
      title: p.part ? '小燈泡：I–V 圖是曲線' : '定值電阻：I–V 圖是直線',
      x: [0, sim.Vmax],
      y: [0, 1.1 * sim.Imax],
      curves: [{ f: sim.curve, color: '#2f8a5f', steps: 40 }],
      dots: [{ x: s.VM, y: s.IM }],
      xLabel: 'V',
      yLabel: 'I（mA）',
      caption: '元件 ' + s.VM.toFixed(2) + ' V，' + s.IM.toFixed(2) + ' mA'
    });
}
