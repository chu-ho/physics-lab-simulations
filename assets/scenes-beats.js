'use strict';
// 拍頻場景：兩支音叉（共鳴箱上）、中間的麥克風、後方示波器顯示合成波形與包絡，標出拍週期。
function drawBeats(s) {
  const c = simulation.beats;
  const flush = () => {
    primitives.sort((a, b) => b.depth - a.depth);
    for (const item of primitives) item.paint();
    primitives = [];
  };
  // 示波器機身與螢幕（先畫，前方的音叉與波形才不會被蓋住）
  const left = -3.4,
    right = 3.4,
    mid = 3.2,
    halfH = 1.2,
    zS = -1.68;
  box([0, mid, -1.95], [7.4, 2 * halfH + 0.5, 0.5], '#5a6b70');
  flush();
  polygon(
    [
      [left, mid - halfH, zS],
      [right, mid - halfH, zS],
      [right, mid + halfH, zS],
      [left, mid + halfH, zS]
    ],
    '#16302a',
    '#0b1a16'
  );
  flush();
  for (let i = 1; i < 10; i++) {
    const x = left + ((right - left) * i) / 10;
    segment([x, mid - halfH, zS + 0.01], [x, mid + halfH, zS + 0.01], '#2d5a4c', 0.6);
  }
  for (let j = 1; j < 8; j++) {
    const y = mid - halfH + (2 * halfH * j) / 8;
    segment([left, y, zS + 0.01], [right, y, zS + 0.01], j === 4 ? '#3f7a66' : '#2d5a4c', 0.6);
  }
  // 共鳴箱與音叉
  const fork = (x, f, A, color, name, clip) => {
    box([x, 0.3, 0], [1.7, 0.6, 0.9], '#b8875a');
    const mouth = x + (x < 0 ? 0.851 : -0.851);
    polygon(
      [
        [mouth, 0.08, -0.3],
        [mouth, 0.08, 0.3],
        [mouth, 0.52, 0.3],
        [mouth, 0.52, -0.3]
      ],
      '#3b2a1c'
    );
    segment([x, 0.6, 0], [x, 1.0, 0], '#7b8a90', 4);
    const amp = 0.07 * A,
      d = amp * Math.sin(2 * Math.PI * f * t);
    segment([x - 0.14, 1.0, 0], [x + 0.14, 1.0, 0], '#7b8a90', 4);
    for (const sgn of [-1, 1]) {
      segment([x + sgn * 0.14, 1.0, 0], [x + sgn * (0.14 + d), 1.95, 0], color, 4);
      if (A > 0) {
        segment([x + sgn * 0.14, 1.0, 0.02], [x + sgn * (0.14 + amp), 1.95, 0.02], color + '55', 1);
        segment([x + sgn * 0.14, 1.0, 0.02], [x + sgn * (0.14 - amp), 1.95, 0.02], color + '55', 1);
      }
    }
    if (clip > 0) box([x + 0.14 + d, 1.7, 0], [0.12, 0.16, 0.14], '#c0504d');
    label([x, 0.95, 0.9], name + ' ' + f.toFixed(2) + ' Hz', color, 12);
    if (clip > 0) label([x + 0.75, 1.7, 0], '夾子 ' + clip.toFixed(1) + ' g', '#a0403d', 10);
  };
  fork(-3, c.f1, c.A1, '#2f6fb0', '音叉 1', 0);
  fork(3, c.f2, c.A2, '#b0532f', '音叉 2', params.clip);
  // 麥克風與聲強提示（包絡大時圓環較大）
  segment([0, 0, 0.7], [0, 0.85, 0.7], '#56666c', 3);
  sphere([0, 0.95, 0.7], 0.14, '#4b5a60');
  label([0, 1.35, 0.7], '麥克風', '#3f4f53', 10);
  const loud = s.envelope / (c.A1 + c.A2 || 1);
  ring([0, 0.95, 0.7], 0.2 + 0.45 * loud, 'xz', `rgba(80,140,110,${(0.25 + 0.6 * loud).toFixed(3)})`, 2);
  // 示波器波形
  const yScale = (halfH * 0.9) / Math.max(1e-9, c.A1 + c.A2),
    zoom = params.zoom === 1,
    span = zoom ? 0.025 : c.beat > 1e-9 ? Math.min(4, Math.max(1, 3 / c.beat)) : 2,
    start = Math.max(0, t - span),
    X = time => left + ((right - left) * (time - start)) / span,
    Y = v => mid + v * yScale,
    end = Math.min(t, start + span),
    at = (time, v) => [X(time), Y(v), zS + 0.02];
  const curve = (fn, color, width, n, dashed = false) => {
    let prev = at(start, fn(start));
    for (let i = 1; i <= n; i++) {
      const time = start + ((end - start) * i) / n,
        q = at(time, fn(time));
      segment(prev, q, color, width, dashed);
      prev = q;
    }
  };
  if (end > start) {
    if (zoom) {
      curve(c.y1, '#4f86c6aa', 1, 360);
      curve(c.y2, '#d0805aaa', 1, 360);
      curve(time => c.y1(time) + c.y2(time), '#8dffb5', 2, 360);
      curve(time => c.envelope(time), '#e8d27a', 1, 40, true);
      curve(time => -c.envelope(time), '#e8d27a', 1, 40, true);
      label([0, mid + halfH + 1.05, zS], '時間窗 25 ms：亮綠 = 合成、藍／橙 = 兩支音叉、黃虛線 = 包絡', '#26404a', 11);
    } else {
      // 數秒時間窗內載波有數百週，示波器上呈一條被包絡框住的亮帶
      for (let i = 0; i <= 220; i++) {
        const time = start + ((end - start) * i) / 220,
          R = c.envelope(time);
        segment(at(time, -R), at(time, R), '#5fd69a66', 1.6);
      }
      curve(time => c.envelope(time), '#b6ffd2', 2, 160);
      curve(time => -c.envelope(time), '#b6ffd2', 2, 160);
      // 拍週期：時間窗內相鄰兩個最弱點
      const shown = c.minima.filter(m => m >= start && m <= end);
      for (const m of shown) segment(at(m, -c.A1 - c.A2), at(m, c.A1 + c.A2), '#f0c75e', 1, true);
      if (shown.length >= 2) {
        const yb = mid + halfH + 0.22;
        segment([X(shown[0]), yb, zS + 0.05], [X(shown[1]), yb, zS + 0.05], '#a9772a', 2.5);
        for (const m of shown.slice(0, 2))
          segment([X(m), yb - 0.1, zS + 0.05], [X(m), yb + 0.1, zS + 0.05], '#a9772a', 2.5);
        label(
          [(X(shown[0]) + X(shown[1])) / 2, yb + 0.33, zS + 0.05],
          'T拍 = 1/|f₁−f₂| = ' + c.period.toFixed(3) + ' s',
          '#8a5a1a',
          11
        );
      }
      label(
        [0, mid + halfH + 1.05, zS],
        '時間窗 ' + span.toFixed(2) + ' s：亮帶 = 合成波形，邊緣 = 包絡',
        '#26404a',
        11
      );
    }
    sphere(at(end, s.displacement), 0.05, '#ffffff');
  }
  label(
    [0, 6.05, -1.6],
    'f₁ = ' +
      c.f1.toFixed(2) +
      ' Hz，f₂ = ' +
      c.f2.toFixed(2) +
      ' Hz → 拍頻 ' +
      c.beat.toFixed(2) +
      ' Hz' +
      (c.beat < 1e-9 ? '（沒有拍）' : ''),
    '#1f3a44',
    13
  );
  label(
    [0, -0.35, 1.5],
    '包絡最大 A₁+A₂ = ' +
      (c.A1 + c.A2).toFixed(2) +
      '，最小 |A₁−A₂| = ' +
      Math.abs(c.A1 - c.A2).toFixed(2) +
      '，目前 ' +
      s.envelope.toFixed(2),
    '#3f5f6b',
    11
  );
}
