'use strict';
// 金箔驗電器：玻璃瓶內的金箔、金屬球與棒上各畫出電荷，一個符號代表 0.5 nC。
function drawElectroscope(s) {
  const p = params,
    e = simulation.electrical(t),
    ball = [0, 4.65, 0],
    hinge = 2.75,
    len = 1.2,
    // 模型張角只有幾度：畫面用單調的示意放大 75°×(1−e^(−θ/2°))，張角越大畫得越開，閉合時仍為 0；標籤寫真實角度。
    open = ((75 * Math.PI) / 180) * (1 - Math.exp(-e.theta / ((2 * Math.PI) / 180))),
    at = kitFrame([0, 0, 0]),
    count = q => (Math.abs(q) < 0.05 ? 0 : Math.max(1, Math.round(Math.abs(q) * 2))),
    signs = (q, place) => {
      const n = count(q);
      if (p.charges) for (let i = 0; i < n; i++) kitCharge(place(i, n), q, 0.095);
    };
  kitBlock(at, [-1.5, 1.5], [0, 0.35], [-1.1, 1.1], kitPalette.darkWood);
  kitFlush();
  kitVessel([0, 0.35, 0], 1.3, 3.2, {}, () => {
    kitCylinder([0, hinge, 0], [0, 3.6, 0], 0.07, kitPalette.brass, { sides: 10 });
    for (const side of [-1, 1]) {
      const spot = (d, z) => [side * d * Math.sin(open) + side * 0.03, hinge - d * Math.cos(open), z];
      kitFace([spot(0, -0.2), spot(0, 0.2), spot(len, 0.2), spot(len, -0.2)], '#e3bd4b', true, true);
      signs(e.leaf / 2, (i, n) => spot((len * (i + 0.7)) / (n + 0.4), 0.22));
    }
  });
  kitGroup([0, 3.7, 0], () => {
    kitCylinder([0, 3.5, 0], [0, 3.85, 0], 0.34, '#8a6a4c', { sides: 16 });
    kitCylinder([0, 3.85, 0], [0, 4.3, 0], 0.07, kitPalette.brass, { sides: 10 });
  });
  sphere(ball, 0.42, '#d9b24c');
  signs(e.head, (i, n) => {
    const a = (i * TAU) / n + 0.4;
    return [0.4 * Math.cos(a), ball[1] + 0.4 * Math.sin(a), 0.22];
  });
  // 帶電棒與絕緣握把
  const end = -0.42 - e.g,
    tone = p.rod >= 0 ? '#d98c7a' : '#7ea3c9';
  kitGroup([end - 1, ball[1], 0], () => {
    kitCylinder([end - 2, ball[1], 0], [end, ball[1], 0], 0.17, tone, { sides: 14 });
    kitCylinder([end - 2.9, ball[1], 0], [end - 2, ball[1], 0], 0.2, '#6b4a33', { sides: 14 });
  });
  signs(e.rodCharge, (i, n) => [
    end - 0.12 - (1.8 * Math.floor(i / 2)) / Math.max(1, Math.ceil(n / 2) - 0.5),
    ball[1] + (i % 2 ? -0.09 : 0.09),
    0.18
  ]);
  label([end - 1, ball[1] + 0.4, 0], '棒 ' + e.rodCharge.toFixed(2) + ' nC', p.rod >= 0 ? '#a8432f' : '#2f629a', 12);
  // 接地線
  if (p.mode === 2) {
    const tip = e.grounded ? [0.42, ball[1], 0] : [1.35, ball[1] + 0.35, 0];
    kitRope([tip, [2, ball[1], 0], [2, 0.3, 0]], '#4c9a72', 3);
    kitBlock(at, [1.6, 2.4], [0, 0.3], [-0.4, 0.4], '#7f8b6a');
    label([2, 5.05, 0], e.grounded ? '接地：電子在此出入' : '接地線斷開', '#2f7a55', 11);
  }
  label([0, 5.75, 0], e.stage, '#24424d', 14);
  label([-3.1, 1.7, 0], '金箔半張角 ' + e.angle.toFixed(1) + '°（畫面放大）', '#7d6420', 11);
  const all = plotSamples.length ? plotSamples : [s],
    top = Math.max(0.5, ...all.map(q => Math.max(Math.abs(q.head ?? 0), Math.abs(q.Q ?? 0), Math.abs(q.leaf ?? 0)))),
    row = (name, value) => ({
      name,
      value,
      color: value >= 0 ? '#b8493a' : '#2f629a',
      text: (value > 0.005 ? '+' : '') + value.toFixed(2)
    });
  kitBars([2.9, 0.9, -0.6], 4.2, 3.3, {
    title: '各區淨電荷（nC）',
    max: top,
    rows: [row('金屬球', e.head), row('兩片金箔', e.leaf), row('驗電器合計', e.Q)],
    caption: p.charges ? '一個符號代表 0.5 nC' : ''
  });
}
