'use strict';
// 每一層的 n 和角度都不同，但 n sinθ 從頭到尾一樣：右圖四條長條等長。
function drawLayeredRefraction(s) {
  const sim = simulation,
    p = params,
    edges = [-1.2, 0, 1.5, 3, 4.2],
    [z0, z1] = sim.pathZ,
    y = 0.12,
    tint = n => {
      const f = Math.min(1, (n - 1) / 1.5);
      return 'rgb(' + [206 - 120 * f, 226 - 74 * f, 230 - 44 * f].map(Math.round).join() + ')';
    };
  const at = kitFrame([0, 0, 0]);
  kitBlock(at, [-1.3, 4.3], [-0.5, -0.4], [z0 - 0.1, z1 + 0.1], kitPalette.darkWood);
  kitFlush();
  for (let j = 0; j < 4; j++) {
    const color =
      '#' +
      tint(sim.ns[j])
        .match(/\d+/g)
        .map(v => (+v).toString(16).padStart(2, '0'))
        .join('');
    kitBlock(at, [edges[j], edges[j + 1]], [-0.4, 0], [z0, z1], color);
    kitFlush();
  }
  for (let j = 0; j < 4; j++) {
    label([(edges[j] + edges[j + 1]) / 2, 0.05, z1 - 0.2], 'n＝' + sim.ns[j].toFixed(2), '#24424d', 12);
    if (j) segment([edges[j], 0.02, z0], [edges[j], 0.02, z1], '#4c6d76', 2);
  }
  for (const seg of sim.segments) {
    if (t < seg.startTime) continue;
    const f = Math.min(1, (t - seg.startTime) / (seg.endTime - seg.startTime)),
      end = seg.start.map((x, k) => x + (seg.end[k] - x) * f);
    if (p.transmission || seg.layer === 0)
      segment([seg.start[0], y, seg.start[1]], [end[0], y, end[1]], '#d3372c', 3.4);
  }
  for (const h of sim.hits) {
    if (t < h.time) continue;
    const [x, z] = h.point,
      th = Math.atan2(h.dz, h.dx);
    if (p.reflection && !h.critical)
      segment([x, y, z], [x - h.dx * 0.65, y, z + h.dz * 0.65], '#8f4f8f', h.tir ? 3 : 1.6, !h.tir);
    sphere([x, y, z], 0.05, h.tir ? '#8f4f8f' : '#d3372c');
    if (!p.normals) continue;
    segment([x - 0.55, y, z], [x + 0.55, y, z], '#33464f', 1.3, true);
    const arc = Array.from({ length: 13 }, (_, i) => {
      const a = Math.PI + (th * i) / 12;
      return [x + 0.4 * Math.cos(a), y, z + 0.4 * Math.sin(a)];
    });
    kitLine(arc, '#33464f', 1.4);
    label(
      [x - 0.62 * Math.cos(th / 2), y, z - 0.62 * Math.sin(th / 2)],
      h.tir ? h.angle.toFixed(1) + '° 全反射' : h.critical ? '臨界角' : h.angle.toFixed(1) + '°',
      '#24424d',
      12
    );
  }
  kitSource([-0.8, y, p.position], { yaw: (-p.angle * Math.PI) / 180, size: 0.5, height: 0.12, beam: '#f0a79d' });
  sphere([s.x, y, s.z], 0.08, '#f4c64e');
  const reached = Math.max(0, ...sim.segments.filter(q => t >= q.startTime).map(q => q.layer));
  kitBars([-0.9, 0.1, z0 - 0.4], 4.8, 2, {
    title: '每一層的 n × sinθ',
    max: Math.max(...sim.ns),
    rows: sim.ns.map((n, j) => {
      const sin = s.invariant / n;
      return {
        name: '第 ' + (j + 1) + ' 層 n＝' + n.toFixed(2),
        value: j <= reached && sin <= 1 ? s.invariant : 0,
        color: ['#8f6a3a', '#3f7fb5', '#3f9270', '#7a5fae'][j],
        text: j > reached ? '' : sin <= 1 ? 'θ＝' + ((Math.asin(sin) * 180) / Math.PI).toFixed(1) + '°' : '進不去'
      };
    }),
    caption: '每一層都是 n sinθ ＝ ' + s.invariant.toFixed(3)
  });
}
