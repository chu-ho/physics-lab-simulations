'use strict';
// 每核子結合能曲線：融合由左往上，分裂由右往上，都朝鐵附近的高處走，差額就是釋放的能量。
function drawNuclearBinding(s) {
  const p = params,
    list = simulation.nuclides,
    { before, after, neutronsBefore, neutronsAfter, text } = simulation.reaction,
    done = t >= 3,
    per = q => q.binding / q.a,
    tone = i => (before.includes(i) ? '#d0762f' : after.includes(i) ? '#1f7a5c' : '#8c9a9f');
  kitBoard([-5.4, 2.1, -0.8], 7, 4.1, '每核子結合能（越高越穩定）', at => {
    const U = a => 0.1 + (0.84 * a) / 245,
      V = b => 0.14 + (0.68 * b) / 9.6,
      sorted = list.slice().sort((a, b) => a.a - b.a);
    kitLine([at(0.1, 0.86), at(0.1, 0.14), at(0.96, 0.14)], '#33464f', 1.5);
    for (const b of [2, 4, 6, 8]) {
      kitLine([at(0.1, V(b)), at(0.96, V(b))], '#dfe6e3', 1);
      label(at(0.055, V(b) - 0.02), String(b), '#46616a', 10, true);
    }
    kitLine(
      sorted.map(q => at(U(q.a), V(per(q)))),
      '#b6c2c4',
      1.6,
      true
    );
    for (const i of before)
      for (const j of after) arrow(at(U(list[i].a), V(per(list[i]))), at(U(list[j].a), V(per(list[j]))), '#c6463a', '');
    list.forEach((q, i) => {
      const c = at(U(q.a), V(per(q)));
      kitDot(c, q === simulation.target ? 0.13 : 0.085, tone(i), q === simulation.target ? '#24424d' : tone(i));
      label([c[0] + (i < 3 ? 0.42 : 0), c[1] + (i < 3 ? -0.08 : 0.16), c[2]], q.symbol, tone(i), 12);
    });
    label(at(0.12, 0.88), 'MeV', '#33464f', 10, true);
    label(at(0.86, 0.04), '質量數 A', '#33464f', 10, true);
    label(at(0.55, 0.3), simulation.target.symbol + '：' + s.bindingPerA.toFixed(2) + ' MeV／核子', '#24424d', 12);
  });
  // 反應前後的原子核
  const all = done ? after : before,
    free = done ? neutronsAfter : neutronsBefore,
    parts = [
      ...all.map(i => ({ a: list[i].a, z: list[i].z, symbol: list[i].symbol })),
      ...Array.from({ length: free }, () => ({ a: 1, z: 0, symbol: 'n' }))
    ],
    far = done ? Math.min(1, (t - 3) / 1.6) : Math.max(0, 1 - t / 2.8),
    y = 0.75;
  if (done && t < 4.4) kitGlow([-1.9, y, 0], 2.6, '255,196,80', 0.9 * (1 - (t - 3) / 1.4));
  parts.forEach((q, i) => {
    const heavy = parts.length === 2 && !done && p.mode ? (i ? 1 : 0) : 1,
      a = parts.length === 1 ? 0 : Math.PI + (i * TAU) / parts.length,
      touch = 0.16 * Math.cbrt(q.a) + 0.08,
      d = (touch + 1.9 * far) * heavy,
      c = [-1.9 + d * Math.cos(a), y + 0.45 * d * Math.sin(a) * (q.a === 1 ? 1.2 : 1), q.a === 1 ? 0.35 : 0];
    kitNucleus(c, q.a, q.z, p.mode ? 0.115 : 0.22);
    label([c[0], c[1] - (p.mode ? 0.12 : 0.22) * Math.cbrt(q.a) - 0.55, c[2]], q.symbol, '#24424d', 13);
  });
  label([-1.9, 2.15, 0.3], text, '#24424d', 14, true);
  const total = side => side.reduce((n, i) => n + list[i].binding, 0),
    a = total(before),
    b = total(after);
  kitBars([2, 0.4, -0.8], 5, 4.2, {
    title: '總結合能（MeV）',
    max: b * 1.05,
    rows: [
      { name: '反應前', value: a, color: '#d0762f', text: a.toFixed(1) },
      { name: '反應後', value: done ? b : 0, color: '#1f7a5c', text: done ? b.toFixed(1) : '—' },
      { name: '釋放', value: s.shownRelease, color: '#c6463a', text: done ? s.shownRelease.toFixed(1) : '—' }
    ],
    caption: simulation.balance.protonsBefore + ' 個質子、' + simulation.balance.nucleonsBefore + ' 個核子，前後相同'
  });
}
