'use strict';
// 高斯面：由點電荷均勻射出的電場線，數穿出與穿入球面的次數。
function drawGaussSurface(s) {
  const p = params,
    mid = 2.45,
    R = p.radius,
    n = Math.round(8 * Math.abs(p.charge)),
    c = [s.offset, 0, 0],
    lift = v => [v[0], v[1] + mid, v[2]],
    sign = Math.sign(p.charge),
    tone = { out: '#d0762f', in: '#3f6fb0' };
  let out = 0,
    inward = 0;
  for (let i = 0; i < n; i++) {
    const y = 1 - (2 * (i + 0.5)) / n,
      a = i * Math.PI * (3 - Math.sqrt(5)) + 0.3,
      q = Math.sqrt(1 - y * y),
      d = [q * Math.cos(a), y, q * Math.sin(a)],
      far = 3.3,
      along = k => c.map((v, j) => v + d[j] * k),
      b = dot(c, d),
      disc = b * b - (s.offset * s.offset - R * R),
      hits = disc <= 0 ? [] : [-b - Math.sqrt(disc), -b + Math.sqrt(disc)].filter(k => k > 1e-6);
    kitLine([lift(along(0.14)), lift(along(far))], '#8d9f8b', 1.3);
    const k0 = sign > 0 ? far - 0.3 : far;
    arrow(lift(along(k0)), lift(along(k0 + sign * 0.3)), '#8d9f8b', '');
    if (!s.onSurface)
      for (const k of hits) {
        const outward = dot(along(k), d) * sign > 0;
        outward ? out++ : inward++;
        sphere(lift(along(k)), 0.075, outward ? tone.out : tone.in);
      }
  }
  // 透明球面：經緯線加淡色面。
  const spot = (la, lo) => [R * Math.cos(la) * Math.cos(lo), mid + R * Math.sin(la), R * Math.cos(la) * Math.sin(lo)];
  for (let i = 0; i < 8; i++)
    for (let k = 0; k < 16; k++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 8,
        b = (k * TAU) / 16;
      polygon(
        [spot(a, b), spot(a, b + TAU / 16), spot(a + Math.PI / 8, b + TAU / 16), spot(a + Math.PI / 8, b)],
        '#7fb0c41c',
        '#5f93a850'
      );
    }
  sphere(lift(c), 0.2, sign > 0 ? '#d9705c' : sign < 0 ? '#5a90c4' : '#a5b0b3');
  kitCharge([c[0], mid, 0.18], p.charge, 0.12);
  label([s.offset, mid - 0.5, 0], (p.charge > 0 ? '+' : '') + p.charge + ' nC', '#33464f', 12);
  label(
    [0, mid + R + 0.35, 0],
    s.onSurface ? '電荷恰在球面上：通量未定義' : s.enclosed ? '電荷在球內' : p.charge ? '電荷在球外' : '沒有電荷',
    '#24424d',
    13
  );
  const most = Math.max(1, n);
  kitBars([-7.4, 1, -1], 4.2, 3.2, {
    title: '穿過球面的電場線',
    max: most,
    rows: [
      { name: '穿出（橘）', value: out, color: tone.out, text: out + ' 條' },
      { name: '穿入（藍）', value: inward, color: tone.in, text: inward + ' 條' },
      { name: '穿出−穿入', value: Math.abs(out - inward), color: '#1f7a5c', text: out - inward + ' 條' }
    ],
    caption: s.onSurface ? '通量未定義' : '通量 Q內/ε₀ = ' + s.flux.toFixed(0) + ' N·m²/C'
  });
}
