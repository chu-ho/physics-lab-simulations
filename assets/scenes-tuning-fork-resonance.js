'use strict';
// 兩音叉共鳴場景：兩個共鳴箱開口相對，音叉臂依積分出的位移振動，上方能量長條與聲波示意。
function drawTuningForkResonance(s) {
  const c = simulation.forks,
    disp = 0.12; // 1 mm 畫成 0.12 格
  // 桌面
  box([0, -0.08, 0], [10, 0.16, 2.6], '#c9b48f');
  primitives.sort((a, b) => b.depth - a.depth);
  for (const item of primitives) item.paint();
  primitives = [];
  const unit = (x, open, xs, amp, color, name, f, clip) => {
    box([x, 0.4, 0], [2, 0.8, 1], '#b8875a');
    polygon(
      [
        [x + open * 1.001, 0.1, -0.36],
        [x + open * 1.001, 0.1, 0.36],
        [x + open * 1.001, 0.7, 0.36],
        [x + open * 1.001, 0.7, -0.36]
      ],
      '#3b2a1c'
    );
    segment([x, 0.8, 0], [x, 1.25, 0], '#7b8a90', 5);
    segment([x - 0.16, 1.25, 0], [x + 0.16, 1.25, 0], '#7b8a90', 5);
    const d = Math.max(-0.14, Math.min(0.14, xs * disp)),
      e = Math.min(0.14, amp * disp);
    for (const sgn of [-1, 1]) {
      segment([x + sgn * 0.16, 1.25, 0], [x + sgn * (0.16 + d), 2.75, 0], color, 5);
      if (e > 0.004) {
        segment([x + sgn * 0.16, 1.25, 0.03], [x + sgn * (0.16 + e), 2.75, 0.03], color + '66', 1);
        segment([x + sgn * 0.16, 1.25, 0.03], [x + sgn * (0.16 - e), 2.75, 0.03], color + '66', 1);
      }
    }
    if (clip > 0) box([x + 0.16 + d, 2.4, 0], [0.13, 0.18, 0.15], '#c0504d');
    label([x, 0.45, 0.85], name + ' ' + f.toFixed(1) + ' Hz', color, 12);
  };
  unit(-3, 1, s.xA, s.ampA, '#2f6fb0', '音叉 A', c.w1 / (2 * Math.PI), 0);
  unit(3, -1, s.xB, s.ampB, '#b0532f', '音叉 B', c.f2, params.clip);
  if (params.clip > 0) label([3.75, 2.4, 0], '夾子 ' + params.clip.toFixed(2) + ' g', '#a0403d', 10);
  // 敲擊用的橡膠槌（開始時靠近 A）
  if (t < 0.4) {
    const back = Math.min(1, t / 0.4) * 0.6;
    segment([-4.3 - back, 1.2, 0], [-3.35 - back, 2.3, 0], '#7a5a3a', 3);
    sphere([-3.35 - back, 2.3, 0], 0.13, '#b04a4a');
  }
  // 兩箱之間的聲波（弧線透明度依 A 的能量）
  const loud = Math.min(1, Math.sqrt(Math.max(0, s.EA) / 100));
  for (let i = 0; i < 4; i++) {
    const r = 0.4 + ((i + ((t * 2) % 1)) / 4) * 3.2;
    let prev = null;
    for (let j = 0; j <= 16; j++) {
      const a = -0.6 + (1.2 * j) / 16,
        q = [-2 + r * Math.cos(a), 0.4 + r * Math.sin(a) * 0.35, r * Math.sin(a) * 0.6];
      if (prev && q[0] < 1.95) segment(prev, q, `rgba(70,120,150,${(0.55 * loud * (1 - i / 5)).toFixed(3)})`, 1.5);
      prev = q;
    }
  }
  // 能量長條（A 初始能量為 100%）
  const bar = (x, value, color, text) => {
    const h = 1.2 * Math.max(0, Math.min(1.05, value / 100));
    box([x, 3.15, -0.6], [0.36, 0.02, 0.2], '#d8dfdc');
    if (h > 0.005) box([x, 3.15 + h / 2, -0.6], [0.3, h, 0.16], color);
    label([x, 4.55, -0.6], text + ' ' + value.toFixed(1) + '%', color, 11);
  };
  segment([-3.4, 4.35, -0.6], [3.4, 4.35, -0.6], '#b8c6c3', 1, true);
  bar(-3, s.EA, '#2f6fb0', 'E_A');
  bar(3, s.EB, '#b0532f', 'E_B');
  bar(0, s.total, '#5b8c5a', '總能');
  label(
    [0, -0.1, 1.45],
    '能量往返週期 2π/(Ω₊−Ω₋) = ' +
      c.exchange.toFixed(2) +
      ' s' +
      (Math.abs(c.w1 - c.w2) > 1e-9 ? '，失諧 ' + (c.w1 / (2 * Math.PI) - c.f2).toFixed(2) + ' Hz' : '，兩音叉同頻'),
    '#3f5f6b',
    11
  );
}
