'use strict';
// 等電位線描繪實驗：導電紙上兩電極接電池，紙內電位滿足 Laplace 方程式、紙緣絕緣（法向電流為零）。
// 以有限差分 SOR 求解；參考探針與手動探針接檢流計，指針不偏轉處即與參考點等電位。
(function (M) {
  const { P, M: metric, trajectory } = M.helpers;
  const { trace, contours } = M.Electro;
  const HALF_W = 12, // 紙寬 24 cm
    HALF_H = 8, // 紙高 16 cm
    H = 0.4, // 網格間距 cm
    NX = Math.round((2 * HALF_W) / H),
    NY = Math.round((2 * HALF_H) / H),
    RANGES = [0.1, 0.3, 1, 3]; // 檢流計量程（滿刻度兩端電壓，V）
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
      { ...P('refX', '參考探針 x（可在紙上拖曳）', -11, 11, 0.1, -3, 'cm'), preservePlayback: true },
      { ...P('refY', '參考探針 y', -7.5, 7.5, 0.1, 2, 'cm'), preservePlayback: true },
      { ...P('probeX', '手動探針 x（可在紙上拖曳）', -11, 11, 0.1, 2, 'cm'), preservePlayback: true },
      { ...P('probeY', '手動探針 y', -7.5, 7.5, 0.1, -3, 'cm'), preservePlayback: true },
      { ...P('range', '檢流計量程：0 ±0.1 V／1 ±0.3 V／2 ±1 V／3 ±3 V', 0, 3, 1, 3), preservePlayback: true },
      { ...P('marks', '指針歸零時自動描點', 0, 1, 1, 1), visual: true },
      { ...P('refLine', '顯示通過參考點的理論等位線', 0, 1, 1, 0), visual: true },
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
    '導電紙 24 cm × 16 cm 視為均勻二維電阻片，電流密度 J = σE，穩定時 ∇·J = 0 ⇒ ∇²V = 0；紙緣不導電，法向電流為零。電極為理想導體，左／中心電極接電池正極（電位 V0），另一電極接負極（0 V）。以 0.4 cm 網格的五點差分、SOR 疊代求解，探針讀值為雙線性內插。檢流計內阻視為遠大於紙面電阻，不擾動電位。參考探針固定一點，拖曳手動探針在紙上移動，檢流計指針歸零處就與參考點等電位，自動描下黑點；黑點連線即通過參考點的等位線（改變參考點、電極或電壓時清除描點）。檢流計為中央零點，兩端電壓超出量程時指針頂在止擋上；指針以欠阻尼擺動到新位置。圖表畫手動探針所在水平線上的電位 V(x)，與參考電位的交點就是該線上的零點。電極附近的離散誤差約為網格大小。',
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
      // 理論等位線與電力線
      const levelValues = [];
      for (let n = 1; n < p.levels; n++) levelValues.push((p.V0 * n) / p.levels);
      const box = { x0: -HALF_W, x1: HALF_W, y0: -HALF_H, y1: HALF_H },
        theory = contours(at, box, NX, NY, levelValues),
        refLine = contours(at, box, NX, NY, [refV]);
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
      const range = RANGES[p.range],
        galv = probeV - refV,
        k = 0.4,
        HEAD = 1.15,
        state = {
          x: k * p.probeX,
          y: 0,
          z: -k * p.probeY,
          refV,
          probeV,
          galv,
          probeX: p.probeX,
          probeField: Math.hypot(...probeE) * 100,
          deflection: Math.max(-1, Math.min(1, galv / range)) * 100
        },
        plane = { point: [0, HEAD, 0], normal: [0, 1, 0] },
        handle = (xId, yId, x, y) => ({
          hit: [k * x, HEAD, -k * y],
          extra: [
            [k * x, 0.5, -k * y],
            [k * x, 0, -k * y]
          ],
          plane,
          toParams: q => ({ [xId]: q[0] / k, [yId]: -q[2] / k })
        });
      return trajectory(4, () => state, {
        at,
        unit,
        grad,
        theory,
        refLine,
        lines,
        shapes,
        range,
        configName: CONFIGS[p.config].name,
        solution: sol,
        paper: { HALF_W, HALF_H, H, NX, NY },
        dragHandles: [handle('probeX', 'probeY', p.probeX, p.probeY), handle('refX', 'refY', p.refX, p.refY)],
        positionPlot: {
          key: 'probeX',
          label: '手動探針 x',
          unit: 'cm',
          min: -HALF_W,
          max: HALF_W,
          title: `y = ${p.probeY} cm 水平線上的電位`,
          menuLabel: '電位—位置圖',
          yUnit: 'V',
          series: [
            { label: '紙面電位 V(x)', color: '#8ee0c0', value: x => at(x, p.probeY) },
            { label: '參考電位', color: '#ffc183', value: () => refV }
          ]
        },
        schematic: true,
        hidePrimary: true,
        hideGrid: () => true,
        hideFloor: true,
        bounds: { min: [-5.4, -0.3, -6.7], max: [5.4, 3.9, 4.6] },
        scaleNote: '直接拖曳紙上的參考探針（綠）或手動探針（藍），或用右側拉桿微調。紙面 1 cm 畫成 0.4 格。',
        endLabel: '檢流計為直流讀數，探針不動時指針靜止'
      });
    },
    'models/equipotential-mapping.js'
  );
  const def = M.defs.at(-1);
  def.initialView = { yaw: 0, pitch: 1.0 };
  def.defaultPlotMode = 'position';
  def.plotMetrics = [
    metric('galv', '檢流計兩端電壓（手動−參考）', 'V'),
    metric('deflection', '指針偏轉（滿刻度 = ±100%）', '%'),
    metric('probeField', '手動探針處電場 |E|', 'V/m')
  ];
  M.EquipotentialMapping = { CONFIGS, solve, sampler, HALF_W, HALF_H, H, NX, NY, RANGES };
})(typeof module !== 'undefined' && module.exports ? require('../mechanics-models.js') : globalThis.Mechanics);
