'use strict';
// 氣室外框：前三條邊最後畫，粒子夾在中間。top 為 true 時頂面是活塞。
function drawGasRoom(L, piston) {
  const a = -L / 2,
    b = L / 2,
    u = L / 4;
  polygon(
    [
      [a, 0, a],
      [b, 0, a],
      [b, 0, b],
      [a, 0, b]
    ],
    '#b9ccd2',
    '#6d8c98'
  );
  polygon(
    [
      [a, 0, a],
      [b, 0, a],
      [b, L, a],
      [a, L, a]
    ],
    '#dfecee80',
    '#8fa9b2'
  );
  kitFlush();
  for (const x of [a, b]) for (const z of [a, b]) segment([x, 0, z], [x, L, z], '#6d8c98', 2);
  if (piston) {
    const at = kitFrame([0, L, 0]);
    kitGroup([0, L + 0.2 * u, 0], () => {
      kitBlock(at, [a, b], [0, 0.16 * u], [a, b], '#a9b6bc');
      kitCylinder([0, L + 0.16 * u, 0], [0, L + 0.9 * u, 0], 0.12 * u, kitPalette.dark, { sides: 12 });
    });
  } else
    kitLine(
      [
        [a, L, a],
        [b, L, a],
        [b, L, b],
        [a, L, b],
        [a, L, a]
      ],
      '#6d8c98',
      2
    );
}
// 粒子只畫成圓點，數千顆也不拖慢畫面。paintOf(i, atom) 回傳 [顏色, 最小像素]。
function drawGasDots(atoms, at, paintOf, size = 0.035) {
  atoms.forEach((atom, i) => {
    const q = project(at(atom));
    if (!q) return;
    const [color, least] = paintOf(i, atom),
      radius = Math.max(least, (size * focal) / q.d);
    primitives.push({
      depth: q.d,
      paint: () => {
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(q.x, q.y, radius, 0, TAU);
        ctx.fill();
      }
    });
  });
}
// 理想氣體：壓力就是無數次撞壁的衝量，平均下來貼近 NkT/V。
function drawIdealGas(s) {
  const L = params.L,
    u = L / 4,
    hit = a => params.marks && a.collisionType === 1 && a.lastHitAge >= 0 && a.lastHitAge < 0.12e-12;
  drawGasRoom(L, true);
  drawGasDots(s.atoms, point, (i, a) => (i === 0 ? ['#7443ad', 4] : hit(a) ? ['#d8412f', 3] : ['#3f8fa8', 1.6]));
  const MPa = s.pressure / 1e6,
    ideal = s.idealPressure / 1e6;
  segment([L / 2, 0.75 * L, 0], [L / 2 + 0.75 * u, 0.75 * L, 0], '#6d8c98', 5);
  kitGauge([L / 2 + 1.2 * u, 0.75 * L, 0], 0.62 * u, MPa / (2 * ideal), format(MPa) + ' MPa');
  kitGraph([L / 2 + 2.7 * u, 0.1 * u, -0.6 * u], 6 * u, 4 * u, {
    title: '器壁壓力—時間圖：越撞越平均',
    x: [0, simulation.duration * 1e12],
    y: [0, 2 * ideal],
    xLabel: 't (ps)',
    yLabel: 'P (MPa)',
    curves: [{ points: kitHistory('pressure').map(q => [q[0] * 1e12, q[1] / 1e6]), color: '#c8543f' }],
    marks: [{ y: ideal, color: '#3f7fb5', text: 'NkT/V', at: 0.88 }],
    dots: t > 0 ? [{ x: t * 1e12, y: MPa }] : [],
    caption: '撞壁 ' + s.wallHits + ' 次；NkT/V = ' + format(ideal) + ' MPa'
  });
}
