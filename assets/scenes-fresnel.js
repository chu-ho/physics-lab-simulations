'use strict';
// 入射光一到界面就分成兩道：反射與透射的比例隨入射角、偏振方向改變，兩者相加永遠是 100%。
function drawFresnel(s) {
  const sim = simulation,
    p = params,
    cy = 2,
    top = 1.45,
    R = 3.1,
    origin = [0, cy, 0],
    at = kitFrame([0, 0, 0]);
  // 分光計轉台：半圓的介質 2 與角度刻度
  kitCylinder([0, 0.15, 0], [0, top - 0.25, 0], 0.5, kitPalette.dark, { sides: 20 });
  kitBlock(at, [-1.5, 1.5], [0, 0.15], [-1.1, 1.1], kitPalette.dark);
  kitFlush();
  kitCylinder([0, top - 0.25, 0], [0, top - 0.05, 0], R + 0.25, '#c9d3d2', { sides: 48 });
  kitFlush();
  const half = (from, y, r) =>
    Array.from({ length: 25 }, (_, i) => {
      const a = from + (Math.PI * i) / 24;
      return [r * Math.cos(a), y, r * Math.sin(a)];
    });
  polygon(half(-Math.PI / 2, top, R * 0.62), '#a9d3dc', '#4f94a5');
  kitFlush();
  polygon(half(-Math.PI / 2, top + 0.3, R * 0.62), 'rgba(160,212,224,.5)', '#4f94a5');
  polygon(
    [
      [0, top, -R * 0.62],
      [0, top, R * 0.62],
      [0, top + 0.3, R * 0.62],
      [0, top + 0.3, -R * 0.62]
    ],
    'rgba(120,190,206,.55)',
    '#4f94a5'
  );
  for (let a = 0; a < 360; a += 10) {
    const c = Math.cos((a * Math.PI) / 180),
      d = Math.sin((a * Math.PI) / 180),
      major = a % 30 === 0;
    segment(
      [R * c, top, R * d],
      [(R + (major ? 0.22 : 0.13)) * c, top, (R + (major ? 0.22 : 0.13)) * d],
      '#46565e',
      1.4
    );
    const angle = a > 180 ? 360 - a : a;
    if (major) label([(R + 0.5) * c, top, (R + 0.5) * d], Math.min(angle, 180 - angle) + '°', '#46565e', 10, true);
  }
  segment([-R, top, 0], [R, top, 0], '#33464f', 1.4, true);
  label([-1.2, top, 2.2], 'n₁＝' + p.n1.toFixed(2), '#33464f', 12);
  label([1.1, top + 0.3, 1.1], 'n₂＝' + p.n2.toFixed(2), '#1f5f74', 12);
  for (const branch of ['incident', 'reflected', 'transmitted']) {
    if ((branch === 'reflected' && !p.reflection) || (branch === 'transmitted' && !p.transmission)) continue;
    const dir = sim.dirs[branch];
    if (!dir) continue;
    const power = branch === 'incident' ? 1 : branch === 'reflected' ? s.reflectance / 100 : s.transmittance / 100,
      color = branch === 'incident' ? '#c98a1e' : branch === 'reflected' ? '#b5476f' : '#2f8390',
      sign = branch === 'incident' ? -1 : 1,
      end = dir.map((v, j) => v * sign * 3 + (j === 1 ? cy : 0));
    if (power > 1e-4) segment(origin, end, color, 1 + 7 * Math.sqrt(power));
    label(
      end.map((v, j) => (j === 1 ? v + 0.55 : v)),
      { incident: '入射 ', reflected: '反射 ', transmitted: '透射 ' }[branch] + (100 * power).toFixed(1) + '%',
      color,
      13
    );
    if (branch === 'incident')
      kitSource(end, { yaw: Math.atan2(-dir[2], dir[0]), size: 0.6, height: 0.2, beam: '#f3d27a' });
    if (p.polarization === 2) continue;
    const wave = (f, k) =>
      Array.from({ length: 81 }, (_, j) => {
        const l = (sign * 2.8 * j) / 80,
          e = f(branch, l, t);
        return dir.map((v, i) => v * l + (i === 1 ? cy : 0) + k * e[i]);
      });
    kitLine(wave(sim.electric, 0.35), color, 1.8);
    if (p.magnetic) kitLine(wave(sim.magnetic, 0.22), '#5b6fa8', 1.4);
  }
  sphere(origin, 0.07, '#33464f');
  const [Rs, Rp] = [sim.curveS, sim.curveP];
  kitGraph([-3.1, 2.9, -3.2], 6.2, 2.9, {
    title: '反射掉多少？隨入射角改變',
    x: [0, 90],
    y: [0, 100],
    xLabel: '入射角 °',
    yLabel: '反射 %',
    curves: [
      { points: Rs, color: '#7a5fae' },
      { points: Rp, color: '#3f9270' }
    ],
    marks: [
      ...(Number.isFinite(s.brewster) && s.brewster < 89
        ? [{ x: s.brewster, color: '#3f9270', text: 'p 光不反射' }]
        : []),
      ...(p.n2 < p.n1 ? [{ x: (Math.asin(p.n2 / p.n1) * 180) / Math.PI, color: '#c79a46', text: '臨界角' }] : [])
    ],
    dots: [{ x: p.angle, y: s.reflectance }],
    caption: sim.coef.tir ? '全反射：沒有光透過去' : '紫：s 偏振　綠：p 偏振　紅點：現在'
  });
  if (sim.coef.tir)
    label(
      [0, 1, 2.4],
      '反射後相位：s ' +
        ((Math.atan2(sim.coef.rs.im, sim.coef.rs.re) * 180) / Math.PI).toFixed(1) +
        '°，p ' +
        ((Math.atan2(sim.coef.rp.im, sim.coef.rp.re) * 180) / Math.PI).toFixed(1) +
        '°',
      '#7a5fae',
      11
    );
}
