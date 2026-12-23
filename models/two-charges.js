(function (M) {
  'use strict';
  const { P, M: metric, trajectory } = M.helpers,
    K = 8.9875517923e9;
  function solve(charges, point) {
    let potential = 0,
      E = [0, 0, 0];
    for (const c of charges) {
      if (!c.q) continue;
      const v = point.map((x, j) => x - c.position[j]),
        r = Math.hypot(...v);
      if (r < 1e-10) return null;
      potential += (K * c.q) / r;
      for (let j = 0; j < 3; j++) E[j] += (K * c.q * v[j]) / r ** 3;
    }
    return { potential, E, magnitude: Math.hypot(...E) };
  }
  function line(charges, start, direction = 1) {
    charges = charges.filter(c => c.q);
    const path = [start],
      unit = x => {
        const s = solve(charges, x);
        return s && s.magnitude > 1e-10 ? s.E.map(v => (v / s.magnitude) * direction) : null;
      };
    let x = start;
    for (let i = 0; i < 700; i++) {
      const near = Math.min(...charges.map(c => Math.hypot(...x.map((v, j) => v - c.position[j]))));
      if (near < 0.09 || Math.hypot(...x) > 12) break;
      const h = Math.min(0.07, near * 0.15),
        a = unit(x);
      if (!a) break;
      const b = unit(x.map((v, j) => v + (h * a[j]) / 2));
      if (!b) break;
      const c = unit(x.map((v, j) => v + (h * b[j]) / 2));
      if (!c) break;
      const d = unit(x.map((v, j) => v + h * c[j]));
      if (!d) break;
      x = x.map((v, j) => v + (h * (a[j] + 2 * b[j] + 2 * c[j] + d[j])) / 6);
      path.push(x);
    }
    return path;
  }
  M.PointCharges = { solve, line, K };
  M.register(
    'two-charges',
    '雙點電荷：電場、等位線與電位',
    '電磁學',
    'two-charges',
    [
      P('qA', 'A電荷', -5, 5, 0.5, 2, 'nC'),
      P('qB', 'B電荷', -5, 5, 0.5, -2, 'nC'),
      P('distance', '兩電荷距離', 1, 6, 0.2, 3, 'm'),
      P('probeX', '觀察點水平位置', -6, 6, 0.2, 0, 'm'),
      P('probeY', '觀察點離軸距離', 0.2, 5, 0.2, 2, 'm'),
      { ...P('view', '視圖：0平面 1空間電場 2電位地形', 0, 2, 1, 0), visual: true, refit: true },
      { ...P('fieldLines', '顯示電力線', 0, 1, 1, 1), visual: true },
      { ...P('vectors', '顯示電場方向', 0, 1, 1, 0), visual: true },
      { ...P('equipotential', '顯示等位線', 0, 1, 1, 1), visual: true },
      { ...P('level', '等位線間隔', 5, 30, 5, 10, 'V'), visual: true }
    ],
    [
      metric('potential', '觀察點電位', 'V'),
      metric('field', '觀察點電場大小', 'N/C'),
      metric('forceNano', 'A受B電力（右為正）', 'nN')
    ],
    'V=Σkqᵢ/rᵢ；E=Σkqᵢ(r−rᵢ)/|r−rᵢ|³；E=−∇V',
    '固定在自由空間的理想點電荷，電量以nC設定，長度m，電位無窮遠為零。電場與電位使用未軟化的庫侖定律；距電荷0.15m內的場圖不繪製，球半徑僅為示意，不是導體。電力線由歸一化電場以RK4追蹤，箭頭由正電指向負電，線數按電量取整只是方向示意，不能當成精確電通量計數。等位線為含兩電荷軸的截面；空間模式以軸對稱旋轉電力線呈現，不代表平面等位線就是完整等位面。電位地形使用asinh壓縮高度，不可用圖面斜率量測場強。兩電荷固定，沒有模擬電荷運動或輻射。觀察點（灰綠）由拉桿固定，下方讀數都是它的值；播放時黃色「掃描點」在觀察點同一高度由 x=−6 m 掃到 +6 m，圖表畫出沿這條線的電位與電場。A 受 B 的電力以 nN（10⁻⁹ N）顯示。',
    [
      '先預測：+2 與 −2 的兩電荷，中垂面上的電位是 0，電場也是 0 嗎？把觀察點水平位置設成 0 讀數，再把 B 電荷改成 +2 比較。',
      '同號電荷中央的零電場與零電位有何不同？'
    ],
    p => {
      const charges = [
          { q: p.qA * 1e-9, position: [-p.distance / 2, 0, 0] },
          { q: p.qB * 1e-9, position: [p.distance / 2, 0, 0] }
        ],
        at = x => solve(charges, x),
        lines = [];
      for (const c of charges) {
        if (!c.q) continue;
        const count = Math.max(8, Math.round(Math.abs(c.q) * 1e9 * 6));
        for (let j = 0; j < count; j++) {
          const a = (2 * Math.PI * (j + 0.5)) / count,
            start = [c.position[0] + 0.16 * Math.cos(a), 0.16 * Math.sin(a), 0];
          lines.push({ points: line(charges, start, Math.sign(c.q)), direction: Math.sign(c.q) });
        }
      }
      return trajectory(
        10,
        t => {
          const x = -6 + (12 * t) / 10,
            q = at([x, p.probeY, 0]),
            manual = at([p.probeX, p.probeY, 0]);
          return {
            x,
            y: p.probeY,
            z: 0,
            potential: manual.potential,
            field: manual.magnitude,
            force: (-K * charges[0].q * charges[1].q) / p.distance ** 2,
            // 讀數用 nN：nC 級電荷相距數公尺時電力只有 10⁻¹¹～10⁻⁷ N，以 N 顯示會變成 0.00。
            forceNano: ((-K * charges[0].q * charges[1].q) / p.distance ** 2) * 1e9,
            scanPotential: q.potential,
            scanField: q.magnitude
          };
        },
        {
          charges,
          at,
          lines,
          schematic: true,
          hidePrimary: true,
          hideGrid: () => true,
          hideFloor: true,
          bounds: { min: [-7, -7, -7], max: [7, 7, 7] },
          plotMetrics: [metric('scanPotential', '掃描點電位', 'V'), metric('scanField', '掃描點電場', 'N/C')],
          plotAxis: { key: 'x', label: '掃描水平位置', unit: 'm' },
          endLabel: '觀察點掃描完成'
        }
      );
    },
    'models/two-charges.js'
  );
  M.defs.find(d => d.id === 'two-charges').initialView = { yaw: 0, pitch: 0 };
  M.helpers.near(
    'two-charges',
    { yaw: 0, pitch: 0 },
    (p, sim) => ({
      bounds: { min: [-7, -6.8, -1], max: [15.6, 6.8, 1] },
      dragHandles: [
        {
          hit: [p.probeX, p.probeY, 0],
          plane: { point: [0, 0, 0], normal: [0, 0, 1] },
          toParams: q => ({ probeX: q[0], probeY: q[1] })
        }
      ]
    }),
    '拖曳探測點，找出兩支分電場大小相等、合電場卻不為 0 的位置。那裡的兩個電位相加又是多少？'
  );
})(typeof module !== 'undefined' && module.exports ? require('../mechanics-models.js') : globalThis.Mechanics);
