'use strict';
// 甩橡皮塞：玻璃管、穿管細繩、迴紋針標記、懸掛重物、圓錐擺軌跡、圓錐角與半徑標記、張力分解與向心力。
function drawCentripetalStopper(s) {
  const p = params,
    sim = simulation,
    S = sim.solution,
    k = sim.K,
    top = sim.TOP,
    tubeBottom = top - 0.6;
  // 玻璃管（鉛直）與握把
  const tr = 0.06;
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6;
    segment([tr * Math.cos(a), top, tr * Math.sin(a)], [tr * Math.cos(a), tubeBottom, tr * Math.sin(a)], '#9fb6bd', 1);
  }
  ring([0, top, 0], tr, 'xz', '#7f9aa3', 1.5);
  ring([0, tubeBottom, 0], tr, 'xz', '#7f9aa3', 1.5);
  box([0, tubeBottom + 0.22, 0], [0.18, 0.32, 0.18], '#b98a5a');
  label([0.35, top + 0.1, 0], '管口', '#3d5b66', 10, true);
  // 管下方的繩、迴紋針與重物
  const weightTop = tubeBottom - (S.valid ? 1.15 : 0.15);
  segment([0, tubeBottom, 0], [0, weightTop, 0], '#444', 1.4);
  const clipY = tubeBottom - 0.2;
  box([0, clipY, 0], [0.14, 0.05, 0.04], '#6f8a99');
  label([-0.55, clipY - 0.05, 0], '迴紋針（固定 L）', '#4e6a77', 9, true);
  const wh = 0.25 + 0.5 * Math.min(1, p.M / 500);
  box([0, weightTop - wh / 2, 0], [0.32, wh, 0.32], '#8a7a6a');
  label([0.6, weightTop - wh / 2, 0], 'M = ' + p.M + ' g · T = Mg = ' + S.T.toFixed(3) + ' N', '#5a4a3a', 10);
  if (!S.valid) {
    // 無法轉動：橡皮塞下垂、重物被拉向管底
    const hang = [0, s.y, 0];
    segment([0, top, 0], hang, '#444', 1.4);
    sphere(hang, 0.13, '#c0504a');
    label([0, s.y - 0.45, 0], 'M ≤ m：張力 Mg 小於 mg，橡皮塞會下墜並把重物拉上來', '#a2402f', 12);
    label([0, top + 0.75, 0], '請把 M 調到大於 m = ' + p.m + ' g', '#a2402f', 12);
    return;
  }
  const yc = s.y,
    R = k * S.radius,
    stopper = [s.x, s.y, s.z];
  // 轉軸、圓周軌跡、半徑與圓錐角
  segment([0, top, 0], [0, yc - 0.2, 0], '#8aa0a8', 1, true);
  ring([0, yc, 0], R, 'xz', '#c9a3a0', 1.2);
  segment([0, yc, 0], stopper, '#9a6a5a', 1, true);
  label([s.x / 2, yc - 0.25, s.z / 2], 'r = ' + (S.radius * 100).toFixed(1) + ' cm', '#7a4a3a', 10, true);
  segment([0, top, 0], stopper, '#333', 1.6);
  const dir = [s.x / (R || 1), 0, s.z / (R || 1)],
    arcR = Math.min(0.7, 0.4 * k * S.L);
  let prev = null;
  for (let i = 0; i <= 16; i++) {
    const b = (S.phi * i) / 16,
      q = [arcR * Math.sin(b) * dir[0], top - arcR * Math.cos(b), arcR * Math.sin(b) * dir[2]];
    if (prev) segment(prev, q, '#b0643a', 1.5);
    prev = q;
  }
  const mid = S.phi / 2;
  label(
    [
      (arcR + 0.25) * Math.sin(mid) * dir[0],
      top - (arcR + 0.25) * Math.cos(mid),
      (arcR + 0.25) * Math.sin(mid) * dir[2]
    ],
    'φ',
    '#9a4f26',
    12
  );
  // 橡皮塞
  sphere(stopper, 0.13, '#c0504a');
  // 速度（切線）
  const vs = 0.5;
  arrow(
    stopper,
    [s.x + (vs * s.vx) / Math.max(S.speed, 1e-9), s.y, s.z + (vs * s.vz) / Math.max(S.speed, 1e-9)],
    quantityColors.velocity,
    'v'
  );
  // 力：張力（沿繩指向管口）、重力、張力分量、合力 = 向心力
  if (p.forces) {
    const f = 1.4 / S.T,
      toTop = [-s.x, top - s.y, -s.z],
      len = Math.hypot(...toTop);
    const Tvec = toTop.map(c => (c / len) * S.T * f);
    arrow(stopper, [s.x + Tvec[0], s.y + Tvec[1], s.z + Tvec[2]], quantityColors.force, 'T');
    const mg = S.m * 9.81 * f;
    arrow([s.x, s.y - 0.02, s.z], [s.x, s.y - mg, s.z], '#7a8a90', 'mg');
    segment(stopper, [s.x, s.y + Tvec[1], s.z], '#d08a80', 1.2, true);
    segment([s.x, s.y + Tvec[1], s.z], [s.x + Tvec[0], s.y + Tvec[1], s.z + Tvec[2]], '#d08a80', 1.2, true);
    arrow(
      [s.x, s.y + 0.01, s.z],
      [s.x + Tvec[0], s.y + 0.01, s.z + Tvec[2]],
      quantityColors.acceleration,
      'F向心 = T sinφ'
    );
  }
  // 讀數
  label(
    [0, top + 0.95, 0],
    'ω = ' +
      S.omega.toFixed(2) +
      ' rad/s · P = 2π√(mL/Mg) = ' +
      S.period.toFixed(3) +
      ' s · 第 ' +
      Math.min(10, Math.floor(s.revolutions + 1e-9) + 1) +
      ' 圈',
    '#365464',
    12
  );
  label(
    [0, top + 0.6, 0],
    'cosφ = m/M = ' +
      S.cosPhi.toFixed(3) +
      ' → φ = ' +
      s.coneAngle.toFixed(1) +
      '° · 向心力 T sinφ = ' +
      S.centripetal.toFixed(3) +
      ' N' +
      (s.coneAngle < 60 ? ' · M 僅略大於 m，繩明顯下垂' : ''),
    '#5b6f76',
    11
  );
}
