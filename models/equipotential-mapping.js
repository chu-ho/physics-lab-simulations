'use strict';
// 等電位線描繪實驗：導電紙上兩電極接電池，紙內電位滿足 Laplace 方程式、紙緣絕緣（法向電流為零）。
// 以有限差分 SOR 求解；探針與參考探針接檢流計，指針不偏轉處即與參考點等電位。
(function (M) {
  const { P, M: metric, trajectory } = M.helpers;
  const { trace, contours } = M.Electro;
  const HALF_W = 12, // 紙寬 24 cm
    HALF_H = 8, // 紙高 16 cm
    H = 0.4, // 網格間距 cm
    NX = Math.round((2 * HALF_W) / H),
    NY = Math.round((2 * HALF_H) / H),
    ROWS = [-7, -5.6, -4.2, -2.8, -1.4, 0, 1.4, 2.8, 4.2, 5.6, 7],
    SCAN_X0 = -11.6,
    SCAN_X1 = 11.6;
  // 電極：回傳 1（接電池正極）、0（接負極）或 null（一般紙面）
  const CONFIGS = [
    {
      name: '兩點電極',
      electrode: (x, y) => (Math.hypot(x + 6, y) <= 0.7 ? 1 : Math.hypot(x - 6, y) <= 0.7 ? 0 : null),
      shapes: [
        { type: 'disk', x: -6, y: 0, r: 0.7, v: 1 },
        { type: 'disk', x: 6, y: 0, r: 0.7, v: 0 }
      ]
    },
    {
      name: '平行長條電極（貫穿紙面）',
      electrode: (x, y) => (Math.abs(x + 8) < H / 2 ? 1 : Math.abs(x - 8) < H / 2 ? 0 : null),
      shapes: [
        { type: 'bar', x: -8, y0: -HALF_H, y1: HALF_H, v: 1 },
        { type: 'bar', x: 8, y0: -HALF_H, y1: HALF_H, v: 0 }
      ]
    },
    {
      name: '點電極與長條電極',
      electrode: (x, y) => (Math.hypot(x + 6, y) <= 0.7 ? 1 : Math.abs(x - 7) < H / 2 && Math.abs(y) <= 6 ? 0 : null),
      shapes: [
        { type: 'disk', x: -6, y: 0, r: 0.7, v: 1 },
        { type: 'bar', x: 7, y0: -6, y1: 6, v: 0 }
      ]
    },
    {
      name: '同心圓環與中心電極',
      electrode: (x, y) => {
        const r = Math.hypot(x, y);
        return r <= 0.7 ? 1 : Math.abs(r - 6) < 0.3 ? 0 : null;
      },
      shapes: [
        { type: 'disk', x: 0, y: 0, r: 0.7, v: 1 },
        { type: 'ring', x: 0, y: 0, r: 6, v: 0 }
      ]
    }
  ];
  const cache = new Map();
  // 單位電池電壓（V0 = 1）的解；實際電位 = V0 × 解（Laplace 方程式線性）。
  function solve(config) {
    if (cache.has(config)) return cache.get(config);
    const electrode = CONFIGS[config].electrode,
      fixed = new Int8Array((NX + 1) * (NY + 1)).fill(-1),
      V = new Float64Array((NX + 1) * (NY + 1)).fill(0.5),
      id = (i, j) => i * (NY + 1) + j;
    for (let i = 0; i <= NX; i++)
      for (let j = 0; j <= NY; j++) {
        const e = electrode(-HALF_W + i * H, -HALF_H + j * H);
        if (e !== null) {
          fixed[id(i, j)] = e;
          V[id(i, j)] = e;
        }
      }
    // 紙緣絕緣：鏡像鄰點（∂V/∂n = 0）
    const nb = (i, j) => V[id(i < 0 ? 1 : i > NX ? NX - 1 : i, j < 0 ? 1 : j > NY ? NY - 1 : j)];
    const omega = 1.92;
    let iterations = 0,
      change = 1;
    while (change > 1e-11 && iterations < 20000) {
      change = 0;
      for (let i = 0; i <= NX; i++)
        for (let j = 0; j <= NY; j++) {
          const k = id(i, j);
          if (fixed[k] >= 0) continue;
          const target = (nb(i - 1, j) + nb(i + 1, j) + nb(i, j - 1) + nb(i, j + 1)) / 4,
            delta = omega * (target - V[k]);
          V[k] += delta;
          if (Math.abs(delta) > change) change = Math.abs(delta);
        }
      iterations++;
    }
    const result = { V, fixed, iterations, residual: change, id };
    cache.set(config, result);
    return result;
  }
  // 雙線性內插（單位電壓）
  function sampler(sol) {
    const { V, id } = sol;
    return (x, y) => {
      const fx = Math.min(NX - 1e-9, Math.max(0, (x + HALF_W) / H)),
        fy = Math.min(NY - 1e-9, Math.max(0, (y + HALF_H) / H)),
        i = Math.floor(fx),
        j = Math.floor(fy),
        a = fx - i,
        b = fy - j;
      return (
        (1 - a) * (1 - b) * V[id(i, j)] +
        a * (1 - b) * V[id(i + 1, j)] +
        (1 - a) * b * V[id(i, j + 1)] +
        a * b * V[id(i + 1, j + 1)]
      );
    };
  }
  M.register(
    'equipotential-mapping',
    '等電位線描繪：導電紙與檢流計',
    '電磁學',
    'equipotential-mapping',
    [
      P('config', '電極：0兩點 1平行長條 2點與長條 3同心圓', 0, 3, 1, 0),
      P('V0', '電池電壓', 1, 12, 0.5, 6, 'V'),
      P('refX', '參考探針 x', -11, 11, 0.2, -3, 'cm'),
      P('refY', '參考探針 y', -7.5, 7.5, 0.1, 2, 'cm'),
      P('probeX', '手動探針 x', -11, 11, 0.2, 2, 'cm'),
      P('probeY', '手動探針 y', -7.5, 7.5, 0.1, -3, 'cm'),
      { ...P('theory', '顯示理論等位線', 0, 1, 1, 0), visual: true },
      { ...P('fieldLines', '顯示電力線（垂直等位線）', 0, 1, 1, 0), visual: true },
      { ...P('levels', '理論等位線條數', 4, 12, 1, 6), visual: true }
    ],
    [
      metric('refV', '參考探針電位', 'V'),
      metric('probeV', '手動探針電位', 'V'),
      metric('galv', '檢流計兩端電壓（手動−參考）', 'V')
    ],
    '∇²V = 0（導電紙內無淨電荷）· 紙緣絕緣 ∂V/∂n = 0 · 檢流計不偏轉 ⇔ V探針 = V參考 · E = −∇V，電力線與等位線垂直',
    '導電紙 24 cm × 16 cm 視為均勻二維電阻片，電流密度 J = σE，穩定時 ∇·J = 0 ⇒ ∇²V = 0；紙緣不導電，法向電流為零。電極為理想導體，左／中心電極接電池正極（電位 V0），另一電極接負極（0 V）。以 0.4 cm 網格的五點差分、SOR 疊代求解，探針讀值為雙線性內插。檢流計內阻視為遠大於紙面電阻，不擾動電位。播放時探針沿 y = −7, −5.6, …, 7 cm 共 11 條水平線由左往右掃描，在檢流計歸零處記錄黑點，相當於課本上「固定參考探針、移動另一探針找零點」的操作；黑點連線即通過參考點的等位線。電極附近的離散誤差約為網格大小。',
    [
      '移動參考探針靠近正電極，記錄到的等位線形狀如何改變？',
      '打開理論等位線與電力線：兩者在每個交點是否互相垂直？',
      '平行長條電極之間，等位線間距是否相等？這代表電場有什麼特性？'
    ],
    p => {
      const sol = solve(p.config),
        unit = sampler(sol),
        at = (x, y) => p.V0 * unit(x, y),
        grad = (x, y) => {
          const d = 0.05;
          return [-(at(x + d, y) - at(x - d, y)) / (2 * d), -(at(x, y + d) - at(x, y - d)) / (2 * d)]; // V/cm
        },
        refV = at(p.refX, p.refY),
        probeV = at(p.probeX, p.probeY),
        probeE = grad(p.probeX, p.probeY);
      // 掃描：每條直線 1 秒，記錄 V = V參考 的零點（線性內插後以二分法精修）
      const points = [];
      ROWS.forEach((y, k) => {
        const n = 580;
        let prevX = SCAN_X0,
          prev = at(prevX, y) - refV;
        for (let i = 1; i <= n; i++) {
          const x = SCAN_X0 + ((SCAN_X1 - SCAN_X0) * i) / n,
            cur = at(x, y) - refV;
          if (prev < 0 !== cur < 0) {
            let lo = prevX,
              hi = x,
              flo = prev;
            for (let r = 0; r < 50; r++) {
              const mid = (lo + hi) / 2,
                fm = at(mid, y) - refV;
              if (flo < 0 !== fm < 0) hi = mid;
              else {
                lo = mid;
                flo = fm;
              }
            }
            const xx = (lo + hi) / 2;
            if (sol.fixed[sol.id(Math.round((xx + HALF_W) / H), Math.round((y + HALF_H) / H))] < 0)
              points.push({ x: xx, y, t: k + (xx - SCAN_X0) / (SCAN_X1 - SCAN_X0) });
          }
          prevX = x;
          prev = cur;
        }
      });
      // 理論等位線與電力線
      const levelValues = [];
      for (let n = 1; n < p.levels; n++) levelValues.push((p.V0 * n) / p.levels);
      const theory = contours(at, { x0: -HALF_W, x1: HALF_W, y0: -HALF_H, y1: HALF_H }, NX, NY, levelValues);
      const lines = [];
      const shapes = CONFIGS[p.config].shapes,
        source = shapes.find(s => s.v === 1),
        inPaper = (x, y) => Math.abs(x) <= HALF_W && Math.abs(y) <= HALF_H,
        stopAt = (x, y) => !inPaper(x, y) || CONFIGS[p.config].electrode(x, y) === 0;
      const starts = [];
      if (source.type === 'disk')
        for (let j = 0; j < 16; j++) {
          const a = (2 * Math.PI * (j + 0.5)) / 16;
          starts.push([source.x + 0.9 * Math.cos(a), source.y + 0.9 * Math.sin(a)]);
        }
      else for (let y = -7; y <= 7; y += 1.75) starts.push([source.x + 0.5, y]);
      for (const start of starts)
        lines.push(
          trace(
            (x, y) => {
              const g = grad(x, y);
              return { Ex: g[0], Ey: g[1] };
            },
            start,
            1,
            stopAt,
            0.15,
            400
          )
        );
      const scanDuration = ROWS.length;
      return trajectory(
        scanDuration,
        t => {
          const k = Math.min(ROWS.length - 1, Math.floor(t)),
            f = t >= scanDuration ? 1 : t - k,
            y = ROWS[k],
            x = SCAN_X0 + (SCAN_X1 - SCAN_X0) * f,
            scanV = at(x, y);
          return {
            // 場景：紙面放在水平面，平面 (x, y) cm → 場景 (0.4x, 0, −0.4y)
            x: 0.4 * x,
            y: 0,
            z: -0.4 * y,
            scanX: x,
            scanY: y,
            scanV,
            scanGalv: scanV - refV,
            refV,
            probeV,
            galv: probeV - refV,
            probeField: Math.hypot(...probeE) * 100,
            found: points.filter(q => q.t <= t + 1e-12).length
          };
        },
        {
          at,
          unit,
          grad,
          points,
          theory,
          lines,
          shapes,
          configName: CONFIGS[p.config].name,
          solution: sol,
          paper: { HALF_W, HALF_H, H, NX, NY },
          rows: ROWS,
          events: ROWS.map((y, k) => ({ t: k, label: `探針沿 y = ${y} cm 掃描` })),
          schematic: true,
          hidePrimary: true,
          hideGrid: () => true,
          hideFloor: true,
          bounds: { min: [-6.5, -0.5, -4.2], max: [6.5, 2.5, 5.5] },
          scaleNote: '紙面 1 cm 畫成 0.4 格。黑點是檢流計歸零的位置；圖表為掃描探針的電位與檢流計電壓。',
          endLabel: `掃描完成：記錄 ${points.length} 個等電位點`
        }
      );
    },
    'models/equipotential-mapping.js'
  );
  const def = M.defs.at(-1);
  def.initialView = { yaw: 0, pitch: 1.0 };
  def.plotMetrics = [
    metric('scanV', '掃描探針電位', 'V'),
    metric('scanGalv', '檢流計電壓（掃描−參考）', 'V'),
    metric('found', '已記錄的等電位點', '點'),
    metric('probeField', '手動探針處電場 |E|', 'V/m')
  ];
  M.EquipotentialMapping = { CONFIGS, solve, sampler, HALF_W, HALF_H, H, NX, NY, ROWS };
})(typeof module !== 'undefined' && module.exports ? require('../mechanics-models.js') : globalThis.Mechanics);
