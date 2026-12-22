'use strict';
// 力桌：圓桌面與角度刻度、中央插銷與小環、桌緣滑輪、繩與砝碼，可疊加平行四邊形／首尾相接向量圖。
function ftFlush() {
  primitives.sort((a, b) => b.depth - a.depth);
  for (const item of primitives) item.paint();
  primitives = [];
}
function drawForceTable(s) {
  const sim = simulation,
    { K, R } = sim.scene,
    rim = R * K, // 5 格
    top = 0,
    dir = th => [Math.cos((th * Math.PI) / 180), -Math.sin((th * Math.PI) / 180)], // 物理角 → 場景 (x, z)
    colors = ['#2b6fd6', '#2f8f5b', '#b5643f'],
    on3 = t >= sim.addAt - 1e-9,
    masses = [params.m1, params.m2, sim.auto ? sim.equilibrant.mass * 1000 : params.m3];
  // 桌面與支柱
  const disc = [];
  for (let i = 0; i < 64; i++) {
    const a = (TAU * i) / 64;
    disc.push([(rim + 0.35) * Math.cos(a), top - 0.01, (rim + 0.35) * Math.sin(a)]);
  }
  box([0, -1.6, 0], [0.5, 3.2, 0.5], '#7c8f95');
  box([0, -3.15, 0], [3, 0.1, 3], '#7c8f95');
  ftFlush();
  polygon(disc, '#eef1ea', '#9aa9ad');
  ftFlush();
  // 角度刻度
  for (let d = 0; d < 360; d += 5) {
    const [cx, cz] = dir(d),
      r0 = d % 30 === 0 ? rim - 0.5 : d % 10 === 0 ? rim - 0.35 : rim - 0.22;
    segment([r0 * cx, top, r0 * cz], [(rim - 0.05) * cx, top, (rim - 0.05) * cz], '#4b5c62', d % 10 === 0 ? 1.2 : 0.8);
    if (d % 30 === 0) label([(rim - 0.85) * cx, top, (rim - 0.85) * cz], d + '°', '#4b5c62', 10, true);
  }
  ring([0, top, 0], rim - 0.05, 'xz', '#9aa9ad', 1);
  // 插銷與小環
  segment([0, top, 0], [0, 0.45, 0], '#3d4a50', 4);
  sphere([0, 0.47, 0], 0.06, '#3d4a50');
  ring([s.x, 0.15, s.z], 0.3, 'xz', '#c9a227', 3);
  // 三條繩、滑輪、砝碼
  sim.forces.forEach((f, i) => {
    const [cx, cz] = dir(f.theta),
      pc = [(rim + 0.2) * cx, 0.3, (rim + 0.2) * cz],
      pr = 0.2,
      color = colors[i];
    // 滑輪（含夾具）
    for (let j = 0; j < 24; j++) {
      const a = (TAU * j) / 24,
        b = (TAU * (j + 1)) / 24,
        P = q => [pc[0] + pr * Math.cos(q) * cx, pc[1] + pr * Math.sin(q), pc[2] + pr * Math.cos(q) * cz];
      segment(P(a), P(b), '#526c77', 2);
    }
    box([(rim + 0.15) * cx, 0.05, (rim + 0.15) * cz], [0.2, 0.2, 0.2], '#8b9aa0');
    if (i === 2 && !on3) {
      segment([0, 0.15, 0], [(rim - 0.6) * cx, 0.15, (rim - 0.6) * cz], color, 1.2, true);
      label([(rim - 1.4) * cx, 0.35, (rim - 1.4) * cz], '平衡力將掛在 ' + f.theta.toFixed(1) + '°', color, 11);
      return;
    }
    if (!(f.F > 0)) return;
    // 繩：小環 → 滑輪頂 → 垂下到砝碼；繩長固定，小環遠離滑輪時砝碼上升
    const ringPhys = [s.ringX / 1000, s.ringY / 1000],
      d = Math.hypot(
        R * Math.cos((f.theta * Math.PI) / 180) - ringPhys[0],
        R * Math.sin((f.theta * Math.PI) / 180) - ringPhys[1]
      ),
      hang = -1.3 + (d - R) * K,
      ox = (rim + 0.2 + pr) * cx,
      oz = (rim + 0.2 + pr) * cz;
    segment([s.x, 0.15, s.z], [pc[0], pc[1] + pr, pc[2]], color, 1.6);
    segment([ox, pc[1], oz], [ox, hang, oz], color, 1.6);
    const h = 0.15 + (masses[i] / 500) * 0.9;
    box([ox, hang - h / 2, oz], [0.32, h, 0.32], color);
    label(
      [ox + 0.5 * cx, hang - h - 0.25, oz + 0.5 * cz],
      (i === 2 && sim.auto ? '平衡力 ' : 'F' + (i + 1) + ' ') +
        masses[i].toFixed(0) +
        ' g · ' +
        f.F.toFixed(2) +
        ' N · ' +
        f.theta.toFixed(i === 2 && sim.auto ? 1 : 0) +
        '°',
      color,
      11
    );
  });
  // 向量圖（桌面上方，1 N = 1.2 格）
  const mode = params.overlay,
    k = 1.2,
    h = 0.9,
    V = f => {
      const [cx, cz] = dir(f.theta);
      return [k * f.F * cx, k * f.F * cz];
    },
    at = (p, q = [0, 0]) => [p[0] + q[0], h, p[1] + q[1]],
    add = (a, b) => [a[0] + b[0], a[1] + b[1]];
  if (mode) {
    const [f1, f2, f3] = sim.forces,
      v1 = V(f1),
      v2 = V(f2),
      v3 = on3 ? V(f3) : [0, 0],
      r12 = add(v1, v2);
    if (mode === 1) {
      arrow(at([0, 0]), at(v1), colors[0], 'F₁');
      arrow(at([0, 0]), at(v2), colors[1], 'F₂');
      segment(at(v1), at(r12), '#7a8a90', 1, true);
      segment(at(v2), at(r12), '#7a8a90', 1, true);
      arrow(at([0, 0]), at(r12), '#8b5ac4', 'F₁+F₂');
      if (on3 && f3.F > 0) arrow(at([0, 0]), at(v3), colors[2], 'F₃');
    } else {
      arrow(at([0, 0]), at(v1), colors[0], 'F₁');
      arrow(at(v1), at(r12), colors[1], 'F₂');
      if (on3 && f3.F > 0) arrow(at(r12), at(add(r12, v3)), colors[2], 'F₃');
      const end = add(r12, v3);
      if (Math.hypot(...end) > 0.02) {
        segment(at(end), at([0, 0]), '#c0392b', 2, true);
        label(at([end[0] / 2, end[1] / 2]), '缺口 = ΣF', '#c0392b', 11);
      } else label(at([0, 0.3]), '首尾相接成封閉三角形', '#2f6a3c', 11);
    }
  }
  // 狀態
  const balanced = s.netF < 0.005;
  label(
    [0, 0, rim + 1.9],
    (sim.auto
      ? '自動模式 · 平衡力 ' +
        sim.equilibrant.F.toFixed(3) +
        ' N（' +
        (sim.equilibrant.mass * 1000).toFixed(0) +
        ' g）在 ' +
        sim.equilibrant.theta.toFixed(1) +
        '°'
      : '自訂模式 · 第三力 ' + params.m3 + ' g 在 ' + params.th3 + '°') +
      ' · |ΣF| = ' +
      s.netF.toFixed(3) +
      ' N',
    '#2f4650',
    12
  );
  label(
    [0, 0, rim + 2.5],
    balanced
      ? '小環偏離中央 ' + s.offset.toFixed(2) + ' mm · 三力平衡'
      : '小環偏離 ' +
          s.offset.toFixed(2) +
          ' mm（插銷限制 10 mm）· 合力指向 ' +
          s.netAngle.toFixed(0) +
          '°' +
          (s.pinForce > 1e-6 ? ' · 插銷正向力 ' + s.pinForce.toFixed(3) + ' N' : ''),
    balanced ? '#2f6a3c' : '#a15b36',
    11
  );
}
