'use strict';
// 等電位線描繪：水平導電紙、電極、電池、檢流計、參考探針與掃描探針；紙面 1 cm = 0.4 格。
function drawEquipotentialMapping(s) {
  const p = params,
    sim = simulation,
    k = 0.4,
    { HALF_W, HALF_H } = sim.paper,
    at3 = (x, y, h = 0) => [k * x, h, -k * y];
  // 紙面：2 cm 方格
  for (let x = -HALF_W; x < HALF_W; x += 2)
    for (let y = -HALF_H; y < HALF_H; y += 2)
      polygon([at3(x, y, -0.01), at3(x + 2, y, -0.01), at3(x + 2, y + 2, -0.01), at3(x, y + 2, -0.01)], '#f3f1e8', '#ddd8c4');
  // 紙面先畫（同地板的做法），紙上的線、點與電極一律畫在紙之上
  primitives.sort((a, b) => b.depth - a.depth);
  for (const item of primitives) item.paint();
  primitives = [];
  // 電極
  const metal = v => (v ? '#c9744f' : '#5f88b3');
  for (const shape of sim.shapes) {
    if (shape.type === 'disk') {
      const pts = [];
      for (let i = 0; i < 20; i++) {
        const a = (2 * Math.PI * i) / 20;
        pts.push(at3(shape.x + shape.r * Math.cos(a), shape.y + shape.r * Math.sin(a), 0.03));
      }
      polygon(pts, metal(shape.v), '#3d4a50');
    } else if (shape.type === 'bar') {
      polygon(
        [
          at3(shape.x - 0.3, shape.y0, 0.03),
          at3(shape.x + 0.3, shape.y0, 0.03),
          at3(shape.x + 0.3, shape.y1, 0.03),
          at3(shape.x - 0.3, shape.y1, 0.03)
        ],
        metal(shape.v),
        '#3d4a50'
      );
    } else {
      for (let i = 0; i < 48; i++) {
        const a = (2 * Math.PI * i) / 48,
          b = (2 * Math.PI * (i + 1)) / 48;
        segment(
          at3(shape.r * Math.cos(a), shape.r * Math.sin(a), 0.03),
          at3(shape.r * Math.cos(b), shape.r * Math.sin(b), 0.03),
          metal(0),
          4
        );
      }
    }
  }
  // 電池與導線（紙外前方）
  const plus = sim.shapes.find(q => q.v === 1),
    minus = sim.shapes.find(q => q.v === 0),
    anchor = q => (q.type === 'ring' ? [q.r, 0] : q.type === 'bar' ? [q.x, q.y0] : [q.x, q.y]),
    battery = at3(0, -HALF_H - 3.2, 0.3);
  box(battery, [1.6, 0.5, 0.6], '#3f5560');
  label([battery[0], battery[1] + 0.6, battery[2]], '電池 ' + p.V0 + ' V', '#2f4650', 12);
  const [px, py] = anchor(plus),
    [mx, my] = anchor(minus);
  segment([battery[0] - 0.8, battery[1], battery[2]], at3(px, py, 0.05), '#c9744f', 1.6);
  segment([battery[0] + 0.8, battery[1], battery[2]], at3(mx, my, 0.05), '#5f88b3', 1.6);
  label([battery[0] - 1.1, battery[1] + 0.2, battery[2]], '+', '#a2522e', 14);
  label([battery[0] + 1.1, battery[1] + 0.2, battery[2]], '−', '#3d6a96', 14);
  // 理論等位線與電力線
  if (p.theory)
    for (const seg of sim.theory) segment(at3(...seg.a, 0.02), at3(...seg.b, 0.02), '#b8606e', 1.1);
  if (p.fieldLines)
    for (const line of sim.lines) {
      for (let i = 1; i < line.length; i++) segment(at3(...line[i - 1], 0.02), at3(...line[i], 0.02), '#b18e4e', 1);
      if (line.length > 10) {
        const m = Math.floor(line.length / 2);
        arrow(at3(...line[m], 0.02), at3(...line[m + 2], 0.02), '#b18e4e', '');
      }
    }
  // 已記錄的等電位點與連線
  const found = sim.points.filter(q => q.t <= t + 1e-12);
  for (const q of found) sphere(at3(q.x, q.y, 0.05), 0.07, '#1f2a30');
  // 參考探針（綠）、掃描探針（橘）、手動探針（灰）
  const pin = (x, y, color, text) => {
    segment(at3(x, y, 0), at3(x, y, 1.1), color, 2.5);
    sphere(at3(x, y, 1.15), 0.1, color);
    if (text) label(at3(x, y, 1.5), text, color, 11);
  };
  pin(p.refX, p.refY, '#3b8a5c', '參考 ' + s.refV.toFixed(2) + ' V');
  pin(s.scanX, s.scanY, '#d0782f', '掃描 ' + s.scanV.toFixed(2) + ' V');
  pin(p.probeX, p.probeY, '#7a8a90', '手動 ' + s.probeV.toFixed(2) + ' V');
  // 檢流計：指針偏轉與兩探針電位差成正比（±0.5 V 滿刻度）
  const g = at3(HALF_W + 3, 2, 0.6);
  box(g, [2, 1.2, 0.3], '#e9eef0');
  const swing = Math.max(-1, Math.min(1, s.scanGalv / 0.5)) * 0.9;
  segment([g[0], g[1] - 0.4, g[2] + 0.2], [g[0] + 0.8 * Math.sin(swing), g[1] - 0.4 + 0.8 * Math.cos(swing), g[2] + 0.2], '#b02e26', 2);
  label([g[0], g[1] + 0.85, g[2]], '檢流計 ΔV = ' + s.scanGalv.toFixed(3) + ' V', '#2f4650', 11);
  segment(at3(p.refX, p.refY, 1.1), [g[0] - 0.9, g[1], g[2]], '#3b8a5c', 1, true);
  segment(at3(s.scanX, s.scanY, 1.1), [g[0] + 0.9, g[1], g[2]], '#d0782f', 1, true);
  label(at3(0, HALF_H + 1.4, 0), sim.configName + ' · 已記錄 ' + s.found + ' 點 · 黑點連線為通過參考點的等位線', '#365464', 12);
}
