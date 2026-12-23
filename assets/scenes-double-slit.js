'use strict';
// 兩縫到屏上某點的路程差每多一個波長就亮一次：波長越長、屏越遠、縫越近，亮紋間隔越大。
function drawDoubleSlit(s) {
  const p = params,
    sim = simulation,
    X = sim.screenX,
    beam = 'rgb(' + spectralColor(p.lambda).map(c => Math.round(c * 255)) + ')',
    gap = p.d * 0.004,
    a = p.a * 0.004,
    h = p.b * 0.004,
    beta = (p.rotation * Math.PI) / 180,
    sin = Math.sin(beta),
    cos = Math.cos(beta),
    tilt = (p.laserAngle * Math.PI) / 180,
    yaw = (p.screenYaw * Math.PI) / 180,
    sp = (u, v) => [X + u * Math.sin(yaw), v, u * Math.cos(yaw)],
    ap = (u, v, x = -2) => [x, 4 + u * sin + v * cos, u * cos - v * sin],
    holes = [
      [-gap / 2 - a / 2, -gap / 2 + a / 2],
      [gap / 2 - a / 2, gap / 2 + a / 2]
    ],
    rect = (u0, u1, v0, v1, fill = '#4a5f69', x = -2, edge = fill) =>
      polygon([ap(u0, v0, x), ap(u0, v1, x), ap(u1, v1, x), ap(u1, v0, x)], fill, edge);
  kitPost(-2, 0, 1.2);
  kitPost(X, 0, 1);
  // 狹縫片
  kitGroup([-2, 4, 0], () => {
    rect(-2.4, holes[0][0], -2.4, 2.4);
    rect(holes[0][1], holes[1][0], -2.4, 2.4);
    rect(holes[1][1], 2.4, -2.4, 2.4);
    for (const [u0, u1] of holes) {
      rect(u0, u1, -2.4, -h / 2);
      rect(u0, u1, h / 2, 2.4);
      rect(u0, u1, -h / 2, h / 2, 'rgba(255,255,255,.12)', -2, '#e9d9a4');
    }
  });
  if (p.medium) {
    rect(holes[0][0], holes[0][1], -h / 2, h / 2, '#b5b0d4bb', -1.97);
    rect(holes[1][0], holes[1][1], -h / 2, h / 2, '#9dd4c3bb', -1.97);
    label(ap(0, -h / 2 - 0.35), '薄片讓兩縫相差 ' + ((sim.platePhase * 180) / Math.PI).toFixed(0) + '°', '#e8f0ee', 11);
  }
  // 雷射筆
  const z0 = -4 * Math.tan(tilt),
    laser = kitFrame([-5.4, 4, z0 * 0.85], { yaw: -tilt });
  kitPost(-6, 0, 3.7, z0);
  kitCylinder(laser(-1.2, 0), laser(0, 0), 0.3, '#33424a', { sides: 16 });
  kitCylinder(laser(0, 0), laser(0.15, 0), 0.18, kitPalette.brass, { sides: 12 });
  segment(laser(0.15, 0), [-2, 4, 0], beam, 4);
  texturedScreen(opticsTexture(), sp(-4, 7), 8, 6, [Math.sin(yaw), 0, Math.cos(yaw)]);
  for (const [u, v] of [
    [
      [-4, 1],
      [4, 1]
    ],
    [
      [-4, 7],
      [4, 7]
    ],
    [
      [-4, 1],
      [-4, 7]
    ],
    [
      [4, 1],
      [4, 7]
    ]
  ])
    segment(sp(...u), sp(...v), '#6b7a81', 4);
  kitScreenScale(u => sp(4 * u, 0.9), p.span);
  const probe = (s.probe_mm / p.span) * 4;
  for (const u of [-gap / 2, gap / 2]) segment(ap(u, 0, -1.98), sp(probe, 4), beam, 1.8);
  segment(sp(probe, 1), sp(probe, 7), '#ffffffb0', 1.6);
  // 中央附近相鄰兩亮紋
  const gapU = (s.spacing / p.span) * 4;
  if (gapU < 4 && !p.medium && !p.rotation && !p.laserAngle)
    kitDimension(sp(0, 7.35), sp(gapU, 7.35), [0, 0.13, 0], '間距 ' + s.spacing.toFixed(2) + ' mm', '#2f6f5f');
  label([-2, 6.75, 0], '雙狹縫（放大 4000 倍）　縫距 ' + p.d + ' μm', '#24424d', 12);
  label([-5.8, 4.8, z0], '雷射 ' + p.lambda + ' nm', '#24424d', 12);
  label([(X - 2) / 2, 0.25, 0], '屏距 ' + p.L.toFixed(1) + ' m', '#24424d', 12);
  const q = sim.components(s.probe_mm * 0.001, 0),
    path = (p.d * 1e-6 * q.qU) / (p.lambda * 1e-9);
  kitGraph([(X - 2) / 2 - 3.2, 7.9, -3.4], 6.4, 3.3, {
    title: '屏上有多亮？',
    x: [-p.span, p.span],
    y: [0, 1],
    xLabel: '位置 (mm)',
    yLabel: '亮度',
    curves: [{ points: sim.brightCurve, color: '#3f7fb5' }],
    dots: [{ x: s.probe_mm, y: s.intensity }],
    caption: '白線處路程差 ' + Math.abs(path).toFixed(2) + ' 個波長'
  });
}
