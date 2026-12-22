'use strict';
// 伽利略雙斜面：木製左右斜面、小球（滾動時畫轉動標記）、起始高度與最高點標記線、理想到達處。
function drawInertiaFirstLaw(s) {
  const p = params,
    sim = simulation,
    run = sim.run,
    k = sim.K,
    w = 0.35,
    H = k * p.h,
    xL = -k * run.L1 * Math.cos(run.th1),
    xR = k * run.L2 * Math.cos(run.th2),
    HR = k * run.L2 * Math.sin(run.th2),
    wood = '#d9b98c',
    woodSide = '#c49a66',
    edge = '#8a6a44';
  // 左斜面（三角柱）
  polygon(
    [
      [xL, H, -w],
      [0, 0, -w],
      [0, 0, w],
      [xL, H, w]
    ],
    wood,
    edge
  );
  polygon(
    [
      [xL, 0, w],
      [0, 0, w],
      [xL, H, w]
    ],
    woodSide,
    edge
  );
  polygon(
    [
      [xL, 0, -w],
      [0, 0, -w],
      [xL, H, -w]
    ],
    woodSide,
    edge
  );
  polygon(
    [
      [xL, 0, -w],
      [xL, 0, w],
      [xL, H, w],
      [xL, H, -w]
    ],
    woodSide,
    edge
  );
  // 右斜面（0° 時為水平木板）
  if (p.theta2 > 0) {
    polygon(
      [
        [0, 0, -w],
        [xR, HR, -w],
        [xR, HR, w],
        [0, 0, w]
      ],
      wood,
      edge
    );
    polygon(
      [
        [0, 0, w],
        [xR, 0, w],
        [xR, HR, w]
      ],
      woodSide,
      edge
    );
    polygon(
      [
        [0, 0, -w],
        [xR, 0, -w],
        [xR, HR, -w]
      ],
      woodSide,
      edge
    );
    polygon(
      [
        [xR, 0, -w],
        [xR, 0, w],
        [xR, HR, w],
        [xR, HR, -w]
      ],
      woodSide,
      edge
    );
  } else {
    polygon(
      [
        [0, 0, -w],
        [xR, 0, -w],
        [xR, 0, w],
        [0, 0, w]
      ],
      wood,
      edge
    );
    polygon(
      [
        [0, -0.06, w],
        [xR, -0.06, w],
        [xR, 0, w],
        [0, 0, w]
      ],
      woodSide,
      edge
    );
  }
  primitives.sort((a, b) => b.depth - a.depth);
  for (const item of primitives) item.paint();
  primitives = [];
  // 右斜面刻度：沿斜面每 10 cm
  const c2 = Math.cos(run.th2),
    s2 = Math.sin(run.th2);
  for (let d = 0.1; d <= run.L2 + 1e-9; d += 0.1) {
    const X = k * d * c2,
      Y = k * d * s2;
    segment([X, Y + 0.005, w], [X, Y + 0.005, w - 0.15], '#6d5233', 1);
    if (Math.round(d * 10) % 5 === 0) label([X, Y - 0.25, w], Math.round(d * 100) + ' cm', '#6d5233', 9, true);
  }
  // 高度標記線
  if (p.guides) {
    segment([xL - 0.2, H, 0], [Math.max(xR, 0.5) + 0.2, H, 0], '#4f7f8f', 1.2, true);
    label([xL + 0.1, H + 0.2, 0], '起始高度 h = ' + (p.h * 100).toFixed(0) + ' cm', '#2f5f6f', 11);
    if (sim.finalHeight !== null && sim.finalHeight !== undefined && p.theta2 > 0) {
      const top = k * sim.finalHeight * s2;
      if (Math.abs(top - H) > 0.02) {
        segment([0, top, 0], [k * sim.finalHeight * c2 + 0.4, top, 0], '#b0643a', 1.2, true);
        label(
          [k * sim.finalHeight * c2 + 0.5, top - 0.3, 0],
          '最高點 h′ = ' + (sim.finalHeight * s2 * 100).toFixed(1) + ' cm',
          '#9a4f26',
          10
        );
      }
    }
    // 無摩擦時的理想到達處
    if (p.theta2 > 0 && sim.ideal <= run.L2 + 1e-9) {
      const X = k * sim.ideal * c2,
        Y = k * sim.ideal * s2;
      segment([X, Y, -w], [X, Y + 0.45, -w], '#4b7a4f', 2);
      polygon(
        [
          [X, Y + 0.45, -w],
          [X + 0.25, Y + 0.37, -w],
          [X, Y + 0.29, -w]
        ],
        '#7fbf7f',
        '#4b7a4f'
      );
      label([X, Y + 0.65, -w], '無摩擦：路程 h/sinθ₂ = ' + (sim.ideal * 100).toFixed(1) + ' cm', '#3d6b41', 10);
    } else
      label(
        [xR - 1.2, Math.max(HR, H) + 0.55, 0],
        p.theta2 > 0
          ? '無摩擦路程 h/sinθ₂ = ' + sim.ideal.toFixed(2) + ' m（超出軌道）'
          : '水平面：無摩擦時理想上永不停止',
        '#3d6b41',
        10
      );
  }
  // 小球：滾動時標記線隨轉角旋轉；滑動時不轉
  const r = sim.ballScene,
    left = s.pathS < 0,
    nx = left ? Math.sin(run.th1) : -s2,
    ny = left ? Math.cos(run.th1) : c2;
  const base = [s.x, s.y - 0.15, 0],
    center = [base[0] + nx * r, base[1] + ny * r, 0],
    color = p.body === 1 ? '#c8553d' : '#4a78b8';
  sphere(center, r, color);
  const ang = p.body === 1 ? -s.spin : left ? -run.th1 : run.th2;
  segment(
    [center[0] - r * Math.cos(ang), center[1] - r * Math.sin(ang), r * 1.02],
    [center[0] + r * Math.cos(ang), center[1] + r * Math.sin(ang), r * 1.02],
    '#ffffff',
    2
  );
  if (s.speed > 0.02) arrow(center, [center[0] + 0.6 * s.vx, center[1] + 0.6 * s.vy, 0], quantityColors.velocity, 'v');
  // 讀數
  const topY = Math.max(H, HR) + 1.05;
  label(
    [(xL + xR) / 2, topY, 0],
    (p.body === 1 ? '實心球純滾動' : '純滑動質點') +
      ' · v = ' +
      s.speed.toFixed(2) +
      ' m/s · 高度 ' +
      s.height.toFixed(1) +
      ' cm · 機械能損失 ' +
      s.lost.toFixed(1) +
      '%',
    '#365464',
    12
  );
}
