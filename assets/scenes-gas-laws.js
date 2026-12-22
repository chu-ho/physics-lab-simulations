'use strict';
// 波以耳／查理定律：直立針筒（刻度 1 mL = 0.05 格）、連接管（死體積）、指針式壓力計、水浴與溫度計。
function drawGasLaws(s) {
  const p = params,
    sim = simulation,
    sx = -1.2, // 針筒軸 x
    zeroY = 0.6, // 刻度 0 的高度
    perMl = 0.05,
    radius = 0.42,
    plungerY = zeroY + perMl * s.volume,
    gauge = [2.0, 2.5, 0],
    gR = 1.05,
    GMAX = 300;
  // 壓力計錶面（先畫並 flush，讓刻度與指針永遠在錶面之上）
  const face = [];
  for (let i = 0; i < 40; i++) {
    const a = (i / 40) * Math.PI * 2;
    face.push([gauge[0] + gR * Math.cos(a), gauge[1] + gR * Math.sin(a), gauge[2]]);
  }
  polygon(face, '#f7f5ee', '#5b6e74');
  primitives.sort((a, b) => b.depth - a.depth);
  for (const item of primitives) item.paint();
  primitives = [];
  ring(gauge, gR, 'xy', '#4c5f66', 3);
  const angleOf = P => ((225 - (270 * Math.min(P, GMAX)) / GMAX) * Math.PI) / 180;
  for (let P = 0; P <= GMAX; P += 20) {
    const a = angleOf(P),
      major = P % 100 === 0,
      r0 = gR * (major ? 0.78 : 0.86);
    segment(
      [gauge[0] + r0 * Math.cos(a), gauge[1] + r0 * Math.sin(a), 0.01],
      [gauge[0] + 0.95 * gR * Math.cos(a), gauge[1] + 0.95 * gR * Math.sin(a), 0.01],
      '#33454b',
      major ? 2 : 1
    );
    if (major)
      label(
        [gauge[0] + 0.6 * gR * Math.cos(a), gauge[1] + 0.6 * gR * Math.sin(a) - 0.08, 0.01],
        String(P),
        '#33454b',
        10
      );
  }
  // 1 atm 參考記號
  const aAtm = angleOf(101.325);
  segment(
    [gauge[0] + 0.95 * gR * Math.cos(aAtm), gauge[1] + 0.95 * gR * Math.sin(aAtm), 0.015],
    [gauge[0] + 1.08 * gR * Math.cos(aAtm), gauge[1] + 1.08 * gR * Math.sin(aAtm), 0.015],
    '#b8606e',
    2
  );
  const aN = angleOf(s.pressure);
  segment(gauge, [gauge[0] + 0.82 * gR * Math.cos(aN), gauge[1] + 0.82 * gR * Math.sin(aN), 0.03], '#b0302a', 3);
  sphere([gauge[0], gauge[1], 0.03], 0.06, '#33454b');
  label([gauge[0], gauge[1] + gR + 0.4, 0], 'P = ' + s.pressure.toFixed(1) + ' kPa（絕對壓力）', '#8a2a24', 13);
  box([gauge[0], gauge[1] - gR - 0.15, -0.05], [0.25, 0.3, 0.25], '#8b9aa0');
  // 連接管（死體積）
  const tubeColor = p.V0 > 0 ? '#7fb3d6' : '#9aa9ad',
    tube = [
      [sx, zeroY - 0.25, 0],
      [sx, -0.05, 0],
      [gauge[0], -0.05, 0],
      [gauge[0], gauge[1] - gR - 0.3, -0.05]
    ];
  for (let i = 1; i < tube.length; i++) segment(tube[i - 1], tube[i], tubeColor, 4);
  label([(sx + gauge[0]) / 2, -0.4, 0.2], '連接管死體積 V₀ = ' + p.V0 + ' mL', '#2f5f80', 11);
  // 水浴（模式 1、2）：燒杯、水、加熱板、溫度計
  const bath = p.mode > 0;
  if (bath) {
    const x0 = -2.4,
      x1 = 0,
      z0 = -1.05,
      z1 = 1.05,
      y0 = -0.35,
      yw = 3.85,
      y1 = 4.2,
      heat = (s.celsius - 0) / 100,
      water = `rgba(${Math.round(120 + 110 * heat)},${Math.round(180 - 40 * heat)},${Math.round(225 - 120 * heat)},0.22)`;
    box([(x0 + x1) / 2, y0 - 0.18, 0], [x1 - x0 + 0.3, 0.3, z1 - z0 + 0.3], '#6c5a52');
    label([(x0 + x1) / 2, y0 - 0.55, z1 + 0.2], '加熱板', '#5a4038', 10, true);
    for (const [a, b, c, d] of [
      [
        [x0, y0, z0],
        [x1, y0, z0],
        [x1, yw, z0],
        [x0, yw, z0]
      ],
      [
        [x0, y0, z1],
        [x1, y0, z1],
        [x1, yw, z1],
        [x0, yw, z1]
      ],
      [
        [x0, y0, z0],
        [x0, y0, z1],
        [x0, yw, z1],
        [x0, yw, z0]
      ],
      [
        [x1, y0, z0],
        [x1, y0, z1],
        [x1, yw, z1],
        [x1, yw, z0]
      ]
    ])
      polygon([a, b, c, d], water);
    // 燒杯玻璃邊
    for (const [x, z] of [
      [x0, z0],
      [x1, z0],
      [x0, z1],
      [x1, z1]
    ])
      segment([x, y0, z], [x, y1, z], '#8fa9b0', 1);
    for (const y of [y0, y1, yw])
      for (const [a, b] of [
        [
          [x0, z0],
          [x1, z0]
        ],
        [
          [x1, z0],
          [x1, z1]
        ],
        [
          [x1, z1],
          [x0, z1]
        ],
        [
          [x0, z1],
          [x0, z0]
        ]
      ])
        segment([a[0], y, a[1]], [b[0], y, b[1]], y === yw ? '#6f9fc0' : '#8fa9b0', 1);
    // 溫度計：0–100 °C 對應 0.2–4.0 格
    const tx = -0.35,
      tz = 0.6,
      tY = c => 0.2 + 0.038 * c;
    segment([tx, 0.1, tz], [tx, 4.6, tz], '#c9d4d6', 6);
    segment([tx, 0.1, tz], [tx, tY(s.celsius), tz], '#c8382f', 3);
    sphere([tx, 0.1, tz], 0.1, '#c8382f');
    for (let c = 0; c <= 100; c += 20) segment([tx + 0.06, tY(c), tz], [tx + 0.16, tY(c), tz], '#5b6e74', 1);
    label([x0 - 0.3, 4.5, 0], '水浴 ' + s.celsius.toFixed(1) + ' °C', '#8a2a24', 12);
  }
  // 針筒外筒（透明）、刻度
  for (const y of [zeroY - 0.12, zeroY + perMl * 60 + 0.15]) ring([sx, y, 0], radius, 'xz', '#7d959b', 1.5);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    segment(
      [sx + radius * Math.cos(a), zeroY - 0.12, radius * Math.sin(a)],
      [sx + radius * Math.cos(a), zeroY + perMl * 60 + 0.15, radius * Math.sin(a)],
      '#a9bcc0',
      1
    );
  }
  // 針頭（出口）
  segment([sx, zeroY - 0.12, 0], [sx, zeroY - 0.25, 0], '#6b7d82', 5);
  for (let v = 0; v <= 60; v += 2) {
    const major = v % 10 === 0,
      y = zeroY + perMl * v;
    segment([sx - 0.02, y, radius], [sx + (major ? 0.26 : 0.14), y, radius], '#2f4248', major ? 1.5 : 0.8);
    if (major && v > 0) label([sx + 0.5, y - 0.04, radius], String(v), '#2f4248', 9, true);
  }
  label([sx + 0.55, zeroY + perMl * 60 + 0.4, radius], 'mL', '#2f4248', 10, true);
  // 氣體（淡藍色柱，從筒底到活塞）
  const gas = 'rgba(110,170,215,0.30)',
    gy0 = zeroY - 0.1,
    gy1 = plungerY - 0.05;
  polygon(
    [
      [sx - radius * 0.95, gy0, 0],
      [sx + radius * 0.95, gy0, 0],
      [sx + radius * 0.95, gy1, 0],
      [sx - radius * 0.95, gy1, 0]
    ],
    gas
  );
  polygon(
    [
      [sx, gy0, -radius * 0.95],
      [sx, gy0, radius * 0.95],
      [sx, gy1, radius * 0.95],
      [sx, gy1, -radius * 0.95]
    ],
    gas
  );
  // 活塞橡膠頭、推桿、把手
  const rubber = [];
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * Math.PI * 2;
    rubber.push([sx + radius * 0.97 * Math.cos(a), plungerY, radius * 0.97 * Math.sin(a)]);
  }
  polygon(rubber, '#3c4448', '#22282b');
  ring([sx, plungerY + 0.1, 0], radius * 0.97, 'xz', '#3c4448', 3);
  const handleY = plungerY + 3.2;
  segment([sx, plungerY + 0.1, 0], [sx, handleY, 0], '#b8c4c6', 6);
  box([sx, handleY + 0.05, 0], [0.9, 0.1, 0.9], '#9fb0b3');
  // 活塞指示：讀數與模式
  segment([sx + radius, plungerY, radius], [sx + radius + 0.35, plungerY, radius], '#c8382f', 2);
  label([sx - 1.2, plungerY, 0], 'V = ' + s.volume.toFixed(1) + ' mL', '#1f3d4a', 12);
  if (p.mode === 0) {
    const pushing = t < sim.duration / 2;
    arrow(
      [sx + 0.75, handleY + 0.2, 0],
      [sx + 0.75, handleY + (pushing ? -0.5 : 0.9), 0],
      '#5a6f8f',
      pushing ? '推' : '拉'
    );
  } else if (p.mode === 1) {
    box([sx, zeroY + perMl * 60 + 0.35, 0], [1.2, 0.18, 0.2], '#6f6255');
    label([sx, zeroY + perMl * 60 + 0.62, 0.3], '夾子固定活塞', '#5a4038', 10);
  }
  // 讀值看板
  const top = 6.3;
  const line2 =
    p.mode === 0
      ? '刻度 PV = ' + s.pvScale.toFixed(0) + '　P(V+V₀) = ' + s.pvTotal.toFixed(0) + ' kPa·mL'
      : p.mode === 1
        ? 'P/T = ' + (s.pressure / s.kelvin).toFixed(4) + ' kPa/K（T = ' + s.kelvin.toFixed(1) + ' K）'
        : '(V+V₀)/T = ' + (s.volumeTotal / s.kelvin).toFixed(4) + ' mL/K（T = ' + s.kelvin.toFixed(1) + ' K）';
  label([2.3, top, 0], line2, '#3f6f8f', 11);
  const line3 =
    p.mode === 0
      ? '由 V 對 1/P 擬合截距推得 V₀ ≈ ' + sim.fit.deadVolume.toFixed(2) + ' mL'
      : p.mode === 1
        ? 'P–T 外插到 P = 0：' + sim.fit.zeroC.toFixed(2) + ' °C'
        : 'V+V₀ 外插：' + sim.fit.zeroC.toFixed(2) + ' °C　只用刻度 V：' + sim.fit.scaleZeroC.toFixed(1) + ' °C';
  label([2.3, top - 0.45, 0], line3, '#8a5a2b', 11);
}
