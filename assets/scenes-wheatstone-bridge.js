'use strict';
function drawWheatstoneBridge(s) {
  const ink = '#46616a',
    meter = '#80533d',
    warm = '#a15b36',
    flow = colors.mint,
    sim = simulation,
    p = params;
  const at = (x, y, z = 0) => [x, y, z];
  const wire = (a, b, color = ink, width = 3) => segment(at(a[0], a[1]), at(b[0], b[1]), color, width);
  const text = (x, y, value, color = ink, size = 11) => label([x, y, 0.2], value, color, size);
  const fmt = (v, d = 1) => (Math.abs(v) >= 100 ? v.toFixed(0) : v.toFixed(d));
  // 電阻：沿 a→b 方向的方塊，兩端引線
  const resistor = (a, b, color, name, value, dx, dy) => {
    const mx = (a[0] + b[0]) / 2,
      my = (a[1] + b[1]) / 2,
      len = Math.hypot(b[0] - a[0], b[1] - a[1]),
      ux = (b[0] - a[0]) / len,
      uy = (b[1] - a[1]) / len,
      body = Math.min(1.2, len * 0.45);
    wire(a, [mx - (ux * body) / 2, my - (uy * body) / 2]);
    wire([mx + (ux * body) / 2, my + (uy * body) / 2], b);
    box(at(mx, my), [body, 0.34, 0.34], color, Math.atan2(uy, ux));
    text(mx + dx, my + dy, name + ' ' + value, meter, 11);
  };
  const node = (pt, name, dx, dy) => {
    sphere(at(pt[0], pt[1]), 0.08, '#46616a');
    text(pt[0] + dx, pt[1] + dy, name, ink, 12);
  };
  // 檢流計：表殼、刻度盤與指針（偏轉角與 I_G 單調對應，示意）
  const galvanometer = (c, ig) => {
    box(at(c[0], c[1], -0.05), [0.95, 0.8, 0.3], '#d9cdb8');
    const dial = [];
    for (let i = 0; i <= 16; i++) {
      const a = Math.PI * (0.15 + (0.7 * i) / 16);
      dial.push(at(c[0] + 0.38 * Math.cos(a), c[1] - 0.22 + 0.5 * Math.sin(a), 0.115));
    }
    dial.push(at(c[0], c[1] - 0.24, 0.115));
    polygon(dial, '#f7f2e6', '#9a8a70');
    for (const k of [-1, -0.5, 0, 0.5, 1]) {
      const a = Math.PI / 2 - 0.85 * k;
      segment(
        at(c[0] + 0.36 * Math.cos(a), c[1] - 0.22 + 0.46 * Math.sin(a), 0.12),
        at(c[0] + 0.31 * Math.cos(a), c[1] - 0.22 + 0.4 * Math.sin(a), 0.12),
        k === 0 ? warm : '#8d7f6a',
        k === 0 ? 2 : 1
      );
    }
    const theta = 0.85 * Math.tanh(ig / 40),
      a = Math.PI / 2 - theta;
    segment(
      at(c[0], c[1] - 0.22, 0.13),
      at(c[0] + 0.4 * Math.cos(a), c[1] - 0.22 + 0.42 * Math.sin(a), 0.13),
      '#a8291f',
      2
    );
    sphere(at(c[0], c[1] - 0.22, 0.13), 0.04, '#46616a');
    text(c[0], c[1] - 0.62, 'G', meter, 12);
  };
  // 電池：長板為＋極，接在左側（A）
  const battery = (x, y) => {
    wire([x - 0.12, y - 0.32], [x - 0.12, y + 0.32], '#ba6650', 3);
    wire([x + 0.12, y - 0.18], [x + 0.12, y + 0.18], ink, 3);
    text(x, y - 0.75, 'ε ' + p.emf.toFixed(1) + ' V · r ' + p.rb.toFixed(1) + ' Ω（＋接 A）', '#ba6650', 10);
  };
  const igText = (x, y) =>
    text(
      x,
      y,
      'I_G = ' +
        s.ig.toFixed(Math.abs(s.ig) < 10 ? 2 : 1) +
        ' μA' +
        (Math.abs(s.ig) < 0.05 ? '（平衡）' : s.ig > 0 ? '（B→D）' : '（D→B）'),
      Math.abs(s.ig) < 0.05 ? warm : '#a8291f',
      12
    );

  if (sim.mode === 1) {
    // ── 滑線電橋：米尺上的 1 m 電阻線 ──
    const A = [-3, 0.56],
      C = [3, 0.56],
      B = [0, 2.8],
      top = 2.8,
      low = -0.55,
      xD = -3 + 6 * (s.slideCm / 100),
      xNull = -3 + 6 * sim.nullSlide;
    box(at(0, 0.4, 0), [6.6, 0.22, 0.6], '#e8cf98');
    primitives.sort((a, b) => b.depth - a.depth);
    for (const item of primitives) item.paint();
    primitives = [];
    for (let k = 0; k <= 10; k++) {
      const x = -3 + 0.6 * k;
      segment(at(x, 0.51, 0.3), at(x, 0.51, k % 5 ? 0.18 : 0.08), '#7a6440', 1);
      if (k % 5 === 0) text(x, -0.12, k * 10 + ' cm', '#6b5a3a', 10);
    }
    segment(at(A[0], A[1]), at(C[0], C[1]), '#8d6e4f', 2.5);
    wire(A, [-3.6, A[1]]);
    wire(C, [3.6, C[1]]);
    wire([-3.6, low], [-3.6, top]);
    wire([3.6, low], [3.6, top]);
    wire([-3.6, low], [-0.12, low]);
    wire([0.12, low], [3.6, low]);
    battery(0, low);
    resistor([-3.6, top], B, '#c9a46f', 'Rₓ', '?', 0, 0.5);
    resistor(B, [3.6, top], '#9fb7a8', 'R', p.rk + ' Ω', 0, 0.5);
    node(A, 'A', -0.35, 0.22);
    node(C, 'C', 0.35, 0.22);
    node(B, 'B', 0.3, 0.2);
    const g = [0, 1.95];
    wire(B, [0, g[1] + 0.4]);
    galvanometer(g, s.ig);
    // 滑鍵 D 與導線
    wire([0, g[1] - 0.4], [xD, 0.9], ink, 2);
    box(at(xD, 0.78, 0), [0.16, 0.22, 0.3], '#6f7f86');
    sphere(at(xD, 0.62), 0.05, '#a8291f');
    text(xD, 1.08, 'D', ink, 12);
    // 零點標記
    segment(at(xNull, 0.56, 0.32), at(xNull, 0.2, 0.32), warm, 1.5, true);
    igText(2.75, 2.05);
    text(2.75, 1.65, 'l = ' + s.slideCm.toFixed(1) + ' cm', ink, 11);
    text(0, 4.15, '滑線電橋 · 若此刻平衡 Rₓ = R·l/(L−l) = ' + fmt(s.estimate) + ' Ω', ink, 12);
    if (t >= (sim.events[0]?.t ?? Infinity))
      text(
        0,
        3.7,
        '零點 l = ' +
          (sim.lRead * 100).toFixed(1) +
          ' cm ⇒ Rₓ ≈ ' +
          fmt(sim.estimateNull, 2) +
          ' Ω（真值 ' +
          p.rx +
          ' Ω）',
        warm,
        11
      );
    else text(0, 3.7, '播放：滑鍵向右移動，找檢流計歸零的位置', '#6b8087', 11);
    return;
  }
  // ── 四電阻電橋（菱形） ──
  const A = [-2.8, 1.8],
    B = [0, 3.6],
    C = [2.8, 1.8],
    D = [0, 0],
    low = -0.9;
  resistor(A, B, '#9fb7a8', 'R₁', p.r1 + ' Ω', -0.55, 0.4);
  resistor(B, C, '#9fb7a8', 'R₂', p.r2 + ' Ω', 0.55, 0.4);
  resistor(A, D, '#c3a8d8', 'R₃', p.r3 + ' Ω', -0.6, -0.55);
  resistor(D, C, '#c9a46f', 'Rₓ', '?', 0.55, -0.55);
  // R₃ 可調：斜箭頭
  segment(at(-1.85, 0.45, 0.25), at(-0.95, 1.35, 0.25), '#8b5ac4', 1.5);
  const g = [0, 1.8];
  wire(B, [0, g[1] + 0.4]);
  wire([0, g[1] - 0.4], D);
  galvanometer(g, s.ig);
  wire(A, [-3.8, A[1]]);
  wire(C, [3.8, C[1]]);
  wire([-3.8, A[1]], [-3.8, low]);
  wire([3.8, C[1]], [3.8, low]);
  wire([-3.8, low], [-0.12, low]);
  wire([0.12, low], [3.8, low]);
  battery(0, low);
  node(A, 'A', -0.25, 0.2);
  node(B, 'B', 0, 0.25);
  node(C, 'C', 0.25, 0.2);
  node(D, 'D', 0.3, -0.2);
  if (Math.abs(s.ig) > 0.05)
    arrow(at(0.55, s.ig > 0 ? 3.05 : 0.55, 0.1), at(0.55, s.ig > 0 ? 2.55 : 1.05, 0.1), '#a8291f', '');
  igText(-2.7, 3.85);
  text(0, 4.35, '四電阻電橋 · 若此刻平衡 Rₓ = R₂R₃/R₁ = ' + fmt(s.estimate) + ' Ω', ink, 12);
  text(
    0,
    -2.15,
    '平衡所需 R₃ = R₁Rₓ/R₂ = ' +
      fmt(sim.nullSlide, 2) +
      ' Ω' +
      (sim.nullSlide > 200 || sim.nullSlide < 1 ? '（超出 R₃ 可調範圍）' : ''),
    warm,
    11
  );
}
