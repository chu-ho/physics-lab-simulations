'use strict';
// 兩條皮帶、一根共用軸：皮帶綁住輪緣速率，軸綁住角速度；上方兩塊長條直接比對。
function drawBeltWheels(s) {
  const p = params,
    colors = { A: '#2b9b91', B: '#8aa03c', C: '#c06a90', D: '#d08a2c' },
    at = kitFrame([0, 0, 0]),
    // B、C 同軸：沿軸拉開 1.5 m，C 較大時才不會整個擋住 B。
    centers = { A: [-5, 3.2, 0], B: [0, 3.2, 0], C: [0, 3.2, 1.5], D: [5, 2.6, 1.5] };
  kitBlock(at, [-7, 7], [-0.1, 0.25], [-0.9, 2.3], kitPalette.wood);
  kitFlush();
  function stand([x, y, z], z0, z1) {
    for (const q of [z0, z1])
      kitGroup([x, y / 2, q], () => {
        kitBlock(at, [x - 0.13, x + 0.13], [0.25, y], [q - 0.07, q + 0.07], kitPalette.steel);
        kitBlock(at, [x - 0.45, x + 0.45], [0.25, 0.4], [q - 0.12, q + 0.12], kitPalette.dark);
      });
    kitGroup([x, y, (z0 + z1) / 2], () =>
      kitCylinder([x, y, z0 - 0.1], [x, y, z1 + 0.1], 0.1, '#7f8d94', { sides: 12 })
    );
  }
  stand(centers.A, -0.5, -0.45);
  stand(centers.B, -0.5, 0.75);
  stand(centers.D, 1, 1.05);
  function beltWheel(name) {
    const c = centers[name],
      r = p['r' + name],
      th = s['theta' + name],
      see = name === 'C' && p.rC > p.rB;
    kitGroup([c[0], c[1], c[2] + 0.1], () => {
      const color = colors[name];
      if (!see) {
        kitCylinder([c[0], c[1], c[2] - 0.2], [c[0], c[1], c[2] + 0.15], r, kitPalette.dark, {
          sides: 36,
          capColor: color
        });
        for (let i = 0; i < 6; i += 2)
          polygon(
            [
              [c[0], c[1], c[2] + 0.16],
              ...Array.from({ length: 7 }, (_, j) => {
                const a = th + ((i + j / 6) * TAU) / 6;
                return [c[0] + 0.86 * r * Math.cos(a), c[1] + 0.86 * r * Math.sin(a), c[2] + 0.16];
              })
            ],
            kitShade(color, 1.3),
            null
          );
      } else kitDot([c[0], c[1], c[2] + 0.15], r, color + '70', color);
      const m = [c[0] + r * Math.cos(th), c[1] + r * Math.sin(th), c[2] + 0.18];
      segment([c[0], c[1], c[2] + 0.18], m, '#a8291f', 4);
      kitDot([m[0], m[1], m[2] + 0.02], 0.09, '#fbfcf8', '#a8291f');
      kitDot([c[0], c[1], c[2] + 0.2], 0.12, kitPalette.dark);
    });
    label([c[0], c[1] - r - 0.05, c[2] + 0.3], name + '：' + s['turns' + name].toFixed(2) + ' 圈', color3(name), 12);
  }
  function color3(name) {
    return colors[name];
  }
  // 外公切線與包覆弧；標記依弧長移動，速率處處相同
  function belt(a, b, speed, color) {
    const c1 = centers[a],
      c2 = centers[b],
      r1 = p['r' + a] + 0.03,
      r2 = p['r' + b] + 0.03,
      dx = c2[0] - c1[0],
      dy = c2[1] - c1[1],
      d = Math.hypot(dx, dy),
      phi = Math.atan2(dy, dx),
      alpha = Math.acos((r1 - r2) / d),
      z = c1[2],
      pos = (c, r, q) => [c[0] + r * Math.cos(q), c[1] + r * Math.sin(q)],
      pts = [];
    for (let i = 0; i <= 48; i++) pts.push(pos(c1, r1, phi + alpha + ((TAU - 2 * alpha) * i) / 48));
    for (let i = 0; i <= 48; i++) pts.push(pos(c2, r2, phi - alpha + (2 * alpha * i) / 48));
    pts.push(pts[0]);
    const lengths = [0];
    for (let i = 1; i < pts.length; i++) {
      const [q, w] = [pts[i - 1], pts[i]];
      kitFace(
        [
          [...q, z - 0.12],
          [...w, z - 0.12],
          [...w, z + 0.12],
          [...q, z + 0.12]
        ],
        color,
        false,
        true
      );
      lengths.push(lengths[i - 1] + Math.hypot(w[0] - q[0], w[1] - q[1]));
    }
    const total = lengths[lengths.length - 1];
    for (let j = 0; j < 14; j++) {
      const q = (((speed * t + (j * total) / 14) % total) + total) % total;
      let i = 1;
      while (lengths[i] < q) i++;
      const f = (q - lengths[i - 1]) / (lengths[i] - lengths[i - 1] || 1),
        m = pts[i - 1].map((v, k) => v + f * (pts[i][k] - v));
      segment([...m, z - 0.13], [...m, z + 0.13], j ? '#fbfcf8' : '#a8291f', j ? 3 : 5);
    }
  }
  belt('A', 'B', s.beltAB, '#6b5a2a');
  belt('C', 'D', s.beltCD, '#2f5f86');
  'ABCD'.split('').forEach(beltWheel);
  const list = (key, unit, digits = 2) =>
      'ABCD'.split('').map(n => ({
        name: n + ' 輪',
        value: s[key + n],
        color: colors[n],
        text: s[key + n].toFixed(digits) + ' ' + unit
      })),
    peak = key => Math.max(...'ABCD'.split('').map(n => s[key + n]));
  kitBars([-7, 5.9, -0.6], 6.7, 4, {
    title: '輪緣速率 v = rω',
    max: peak('edgeSpeed'),
    rows: list('edgeSpeed', 'm/s'),
    caption: '同一條皮帶：A＝B、C＝D'
  });
  kitBars([0.3, 5.9, -0.6], 6.7, 4, {
    title: '角速度 ω',
    max: peak('omega'),
    rows: list('omega', 'rad/s'),
    caption: '同一根軸：B＝C；A 轉 1 圈，D 轉 ' + s.ratio.toFixed(2) + ' 圈'
  });
}
