'use strict';
// 磁鐵的磁力線：所有磁鐵軸線所在平面放在水平面（平面 (x, y) → 場景 (x, 0, −y)）。
// 畫法：磁力線（附方向箭頭）、鐵粉或磁針陣列；可疊 |B| 色階。磁鐵、旋轉圓環與磁針都可在畫面上拖曳。
const MAGNET_N = '#d0545c',
  MAGNET_S = '#4c7cc0',
  FIELD_LINE = '#5b4a93';
function magnetAt3(x, y, h = 0) {
  return [x, h, -y];
}
// 圓柱的一段（沿軸 z0 → z1），只畫朝向鏡頭的面，半透明讓內部磁力線可見。
function magnetCylinderPart(m, z0, z1, color) {
  const u = [m.ux, 0, -m.uy],
    n = [-m.uy, 0, -m.ux],
    v = [0, 1, 0],
    c = magnetAt3(m.x, m.y),
    N = 18,
    at = (z, phi, r = m.a) => c.map((q, j) => q + z * u[j] + r * (Math.cos(phi) * n[j] + Math.sin(phi) * v[j]));
  for (let i = 0; i < N; i++) {
    const p0 = (i * TAU) / N,
      p1 = ((i + 1) * TAU) / N,
      mid = (p0 + p1) / 2,
      normal = n.map((q, j) => Math.cos(mid) * q + Math.sin(mid) * v[j]),
      center = at((z0 + z1) / 2, mid);
    if (dot(normal, vector(eye, center)) < 0) continue;
    polygon([at(z0, p0), at(z1, p0), at(z1, p1), at(z0, p1)], color + 'b8', color);
  }
  for (const [z, sign] of [
    [z0, -1],
    [z1, 1]
  ]) {
    const capCenter = at(z, 0, 0);
    if (dot(u.map(q => q * sign), vector(eye, capCenter)) < 0) continue;
    const pts = [];
    for (let i = 0; i < N; i++) pts.push(at(z, (i * TAU) / N));
    polygon(pts, color + 'c8', color);
  }
}
function magnetHandle(m) {
  const r = m.b + 1.1;
  return [m.x + r * m.ux, m.y + r * m.uy];
}
function drawMagnet(m) {
  magnetCylinderPart(m, -m.b, 0, MAGNET_S);
  magnetCylinderPart(m, 0, m.b, MAGNET_N);
  const end = s => magnetAt3(m.x + s * (m.b + 0.35) * m.ux, m.y + s * (m.b + 0.35) * m.uy, m.a * 0.2);
  label(end(1), 'N', MAGNET_N, 13);
  label(end(-1), 'S', MAGNET_S, 13);
  label(
    magnetAt3(m.x, m.y, m.a + 0.5),
    '磁鐵' + m.index + ' ' + m.name + ' ' + m.Br.toFixed(2) + ' T',
    '#365464',
    11,
    true
  );
  const [hx, hy] = magnetHandle(m),
    tip = [m.x + m.b * m.ux, m.y + m.b * m.uy];
  segment(magnetAt3(...tip, 0.02), magnetAt3(hx, hy, 0.02), '#8a6f9e', 1, true);
  ring(magnetAt3(hx, hy, 0.02), 0.35, 'xz', '#8a6f9e', 2);
}
function needle(cx, cy, theta, len, h, width = 0.11) {
  const ux = Math.cos(theta),
    uy = Math.sin(theta),
    nx = -uy * width,
    ny = ux * width;
  polygon(
    [magnetAt3(cx + nx, cy + ny, h), magnetAt3(cx + len * ux, cy + len * uy, h), magnetAt3(cx - nx, cy - ny, h)],
    MAGNET_N,
    '#7d2d33'
  );
  polygon(
    [magnetAt3(cx + nx, cy + ny, h), magnetAt3(cx - len * ux, cy - len * uy, h), magnetAt3(cx - nx, cy - ny, h)],
    '#eef2f4',
    '#5c6d75'
  );
}
function strengthColor(B, alpha) {
  // 0.1 mT → 淡黃，約 300 mT → 深紅（對數）
  const t = Math.max(0, Math.min(1, (Math.log10(Math.max(B * 1e3, 1e-6)) + 1) / 3.5)),
    stops = [
      [255, 246, 214],
      [242, 166, 90],
      [190, 62, 58]
    ],
    k = t < 0.5 ? t * 2 : (t - 0.5) * 2,
    [a, b] = t < 0.5 ? [stops[0], stops[1]] : [stops[1], stops[2]],
    rgb = a.map((v, j) => Math.round(v + k * (b[j] - v)));
  return 'rgba(' + rgb.join(',') + ',' + alpha + ')';
}
function drawMagnetFieldLines(s) {
  const p = params,
    sim = simulation,
    L = sim.L;
  const frame = [
    [-L, -L],
    [L, -L],
    [L, L],
    [-L, L]
  ];
  frame.forEach((a, i) => segment(magnetAt3(...a), magnetAt3(...frame[(i + 1) % 4]), '#9fb3b9', 1));
  if (p.fieldMap)
    for (const c of sim.grid) {
      const h = c.h / 2;
      polygon(
        [
          [c.x - h, c.y - h],
          [c.x + h, c.y - h],
          [c.x + h, c.y + h],
          [c.x - h, c.y + h]
        ].map(q => magnetAt3(q[0], q[1], -0.01)),
        strengthColor(c.B, 0.55)
      );
    }
  if (p.style === 0)
    for (const line of sim.lines) {
      const pts = line.points;
      let along = 0;
      for (let i = 1; i < pts.length; i++) {
        const a = pts[i - 1],
          b = pts[i],
          d = Math.hypot(b[0] - a[0], b[1] - a[1]);
        segment(magnetAt3(...a, 0.01), magnetAt3(...b, 0.01), FIELD_LINE, 1.3);
        along += d;
        // 每隔約 4.5 cm 畫一個沿 B 方向的 V 形箭頭
        if (along > 4.5 && d > 1e-6) {
          along = 0;
          const ux = (b[0] - a[0]) / d,
            uy = (b[1] - a[1]) / d,
            back = [b[0] - 0.32 * ux, b[1] - 0.32 * uy];
          segment(magnetAt3(back[0] - 0.2 * uy, back[1] + 0.2 * ux, 0.01), magnetAt3(...b, 0.01), FIELD_LINE, 2);
          segment(magnetAt3(back[0] + 0.2 * uy, back[1] - 0.2 * ux, 0.01), magnetAt3(...b, 0.01), FIELD_LINE, 2);
        }
      }
    }
  else if (p.style === 1)
    for (const f of sim.filings) {
      const alpha = Math.max(0.18, Math.min(1, (Math.log10(f.B * 1e3) + 1.3) / 2.6)),
        h = 0.17;
      segment(
        magnetAt3(f.x - h * f.ux, f.y - h * f.uy, 0.01),
        magnetAt3(f.x + h * f.ux, f.y + h * f.uy, 0.01),
        'rgba(55,62,70,' + alpha.toFixed(2) + ')',
        1.6
      );
    }
  else
    for (const c of sim.arrows) {
      if (c.inside >= 0 || !(c.B > 0)) continue;
      ring(magnetAt3(c.x, c.y, 0), 0.42, 'xz', '#b8c6cb', 1);
      needle(c.x, c.y, Math.atan2(c.uy, c.ux), 0.4, 0.02, 0.08);
    }
  for (const m of sim.magnets) drawMagnet(m);
  // 磁針（可拖曳）
  const cx = sim.compass.x,
    cy = sim.compass.y;
  polygon(
    Array.from({ length: 24 }, (_, i) => magnetAt3(cx + 0.85 * Math.cos((i * TAU) / 24), cy + 0.85 * Math.sin((i * TAU) / 24), 0.03)),
    '#f6f8f5e6',
    '#4f6670'
  );
  needle(cx, cy, s.theta, 0.75, 0.06, 0.13);
  sphere(magnetAt3(cx, cy, 0.08), 0.07, '#4f6670');
  const phi = (s.fieldAngle * Math.PI) / 180;
  if (s.Bmag > 0)
    segment(
      magnetAt3(cx + 0.95 * Math.cos(phi), cy + 0.95 * Math.sin(phi), 0.04),
      magnetAt3(cx + 1.35 * Math.cos(phi), cy + 1.35 * Math.sin(phi), 0.04),
      FIELD_LINE,
      3
    );
  label(
    magnetAt3(cx, cy - 1.3, 0.1),
    (sim.compass.inside >= 0 ? '磁針在磁鐵內（僅示意）· ' : '磁針 · ') + '|B| = ' + formatField(s.Bmag),
    '#2f4752',
    11
  );
  label(
    magnetAt3(0, L + 1, 0),
    p.style === 0
      ? '紫色磁力線沿 B：外部 N → S、磁鐵內 S → N · 線越密 B 越強'
      : p.style === 1
        ? '鐵粉沿 B 排列：顏色越深 B 越強'
        : '磁針陣列：紅色 N 極指向 B',
    '#4b6470',
    11
  );
  label(magnetAt3(0, -L - 1, 0), '拖曳磁鐵移動 · 拖曳 N 極外的圓環旋轉 · 拖曳磁針換位置', '#627982', 11, true);
}
function formatField(mT) {
  return mT >= 100 ? mT.toFixed(0) + ' mT' : mT >= 1 ? mT.toFixed(2) + ' mT' : (mT * 1000).toFixed(1) + ' μT';
}
(globalThis.sceneDragHandles ||= {})['magnet-field-lines'] = () => {
    const sim = simulation,
      handles = [];
    if (!sim?.magnets) return handles;
    const planeOf = q => [q[0], -q[2]];
    handles.push({
      point: magnetAt3(sim.compass.x, sim.compass.y, 0.03),
      radius: 20,
      move: q => {
        const [x, y] = planeOf(q);
        setParamsFromScene({ compassX: x, compassY: y });
      }
    });
    for (const m of sim.magnets) {
      handles.push({
        point: magnetAt3(...magnetHandle(m), 0.02),
        radius: 16,
        move: q => {
          const [x, y] = planeOf(q),
            deg = (Math.atan2(y - m.y, x - m.x) * 180) / Math.PI;
          setParamsFromScene({ ['angle' + m.index]: ((deg % 360) + 360) % 360 });
        }
      });
      // 本體：沿軸取三點，任一點附近都能抓
      for (const f of [-0.6, 0, 0.6]) {
        const z = f * m.b,
          ox = m.x + z * m.ux,
          oy = m.y + z * m.uy;
        handles.push({
          point: magnetAt3(ox, oy, 0),
          radius: Math.max(18, 10 + m.a * 8),
          move: q => {
            const [x, y] = planeOf(q);
            setParamsFromScene({ ['x' + m.index]: x - z * m.ux, ['y' + m.index]: y - z * m.uy });
          }
        });
      }
    }
    return handles;
  };
