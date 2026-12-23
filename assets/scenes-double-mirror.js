'use strict';
// 物體與所有的像都落在以兩鏡交線為圓心的圓上；夾角越小，反射次數越多，像也越多。
function drawDoubleMirror(s) {
  const sim = simulation,
    p = params,
    turns = ['#c8543f', '#3f7fb5', '#3f9270', '#c79a46', '#7a5fae'],
    tint = n => turns[Math.min(n, turns.length - 1)],
    pt = (q, y = 0.8) => [q[0], y, q[1]],
    theta = (p.angle * Math.PI) / 180,
    chosen = Math.min(p.selected - 1, sim.images.length - 1);
  // 鏡中鏡的延伸線與共同圓
  ring([0, 0.015, 0], p.objectR, 'xz', '#6d8a90', 1.6);
  for (let k = 2; k * theta < TAU - 0.02; k++)
    segment([0, 0.01, 0], [4 * Math.cos(k * theta), 0.01, 4 * Math.sin(k * theta)], '#9db0b1', 1, true);
  const arc = Array.from({ length: 25 }, (_, i) => [
    0.9 * Math.cos((theta * i) / 24),
    0.02,
    0.9 * Math.sin((theta * i) / 24)
  ]);
  kitLine(arc, '#8a6a35', 2.4);
  label([1.25 * Math.cos(theta / 2), 0.05, 1.25 * Math.sin(theta / 2)], p.angle + '°', '#8a6a35', 13);
  sim.mirrors.forEach((v, j) => {
    const e = v.map(x => x * p.length);
    polygon([[0, 0, 0], [0, 2, 0], pt(e, 2), pt(e, 0)], 'rgba(150,200,212,.34)', '#5f93a0');
    kitLine([[0, 2, 0], pt(e, 2)], kitPalette.darkWood, 4);
    kitLine([pt(e, 0), pt(e, 2)], kitPalette.darkWood, 4);
    label(pt(e, 2.2), '鏡 ' + (j ? '乙' : '甲'), '#55656d', 11);
  });
  // 人偶兩側的紅、藍球讓左右是否顛倒看得出來
  const doll = (map, color, alpha) => {
    const c = map([0, 0]),
      body = () => {
        kitCylinder(pt(c, 0), pt(c, 0.7), 0.17, color, { r2: 0.11, sides: 12 });
        sphere(pt(c, 0.86), 0.17, '#e8c39c');
        for (const [d, tone] of [
          [0.3, '#d23b2f'],
          [-0.3, '#2b62b8']
        ]) {
          const hand = map([d, 0]);
          segment(pt(c, 0.55), pt(hand, 0.55), color, 3);
          sphere(pt(hand, 0.55), 0.09, tone);
        }
      };
    if (alpha < 1) kitGhost(pt(c, 0.5), alpha, body);
    else kitGroup(pt(c, 0.5), body);
  };
  const place = q => [sim.object[0] + q[0], sim.object[1] + q[1]];
  doll(place, tint(0), 1);
  label(pt(sim.object, 1.25), '物體', tint(0), 12);
  sim.images.forEach((q, j) => {
    const color = tint(q.word.length);
    doll(
      v => {
        let m = place(v);
        for (const k of q.word) m = sim.reflect(m, sim.mirrors[k]);
        return m;
      },
      color,
      j === chosen ? 0.95 : 0.6
    );
    label(
      pt(q.image, 1.25),
      (j === chosen || sim.images.length < 6 ? '像 ' : '') + (j + 1) + '（' + q.word.length + ' 次）',
      color,
      11,
      j !== chosen
    );
  });
  kitEye(pt(sim.eye), [-sim.eye[0], 0, -sim.eye[1]], 0.2);
  label(pt(sim.eye, 1.2), '眼睛', '#24424d', 12);
  const q = sim.images[chosen];
  if (q && p.rays) {
    kitRay(
      [...q.points].reverse().map(v => pt(v)),
      '#d08a2a',
      { width: 2.6, at: s.phase, r: 0.09 }
    );
    segment(pt(q.points[1]), pt(q.image), '#7d8d91', 1.4, true);
  }
  const count = [1, 2, 3, 4].map(
    n => sim.images.filter(v => (n < 4 ? v.word.length === n : v.word.length >= 4)).length
  );
  kitBars([sim.boardX, 0.2, sim.boardZ], 5, 2.8, {
    title: '看得到 ' + s.imageCount + ' 個像',
    max: Math.max(2, ...count),
    rows: count.map((value, i) => ({
      name: '反射 ' + (i + 1) + ' 次' + (i === 3 ? '以上' : ''),
      value,
      color: tint(i + 1),
      text: value + ' 個'
    })),
    caption: '360° ÷ ' + p.angle + '° ＝ ' + +(360 / p.angle).toFixed(2)
  });
}
