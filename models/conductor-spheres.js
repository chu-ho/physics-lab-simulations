'use strict';
// 導體的靜電平衡：兩顆導體球，以鏡像電荷級數求精確解（球面等電位），比較斷開與以細導線連接時的
// 電荷、電位、表面電荷密度與電場；並模擬接上導線瞬間的電荷流動。導體內 E = 0、整顆等電位。
(function (M) {
  const { P, M: metric, trajectory } = M.helpers;
  const { K, trace, contours } = M.Electro;
  const T0 = 1, // 接上導線的時刻（s）
    TAU = 1.2, // 示意時間常數（s）
    DURATION = 10;
  // 對單位電位（球 i = 1 V、另一球 0 V）以鏡像法求點電荷組；長度單位 m，電荷 C。
  function imageSet(spheres, i) {
    const charges = [{ q: spheres[i].R / K, x: spheres[i].c, owner: i }];
    let current = charges[0],
      target = 1 - i;
    for (let n = 0; n < 400; n++) {
      const S = spheres[target],
        s = current.x - S.c,
        dist = Math.abs(s),
        q = (-current.q * S.R) / dist,
        x = S.c + (Math.sign(s) * S.R * S.R) / dist;
      const image = { q, x, owner: target };
      charges.push(image);
      if (Math.abs(q) < 1e-16 * Math.abs(charges[0].q)) break;
      current = image;
      target = 1 - target;
    }
    // 另一串：球 i 中心電荷在另一球的像已包含；還要讓「另一球的像」再在球 i 成像……上面交替已涵蓋。
    return charges;
  }
  function system(R1, R2, D) {
    const spheres = [
      { R: R1, c: -D / 2 },
      { R: R2, c: D / 2 }
    ];
    const sets = [imageSet(spheres, 0), imageSet(spheres, 1)];
    // 電容係數 C[i][j]：球 i 為 1 V（另一球 0 V）時球 j 上的總電荷
    const C = sets.map(set => [0, 1].map(j => set.filter(c => c.owner === j).reduce((sum, c) => sum + c.q, 0)));
    const det = C[0][0] * C[1][1] - C[0][1] * C[1][0];
    // 電位係數 P = C⁻¹（C 對稱）
    const Pm = [
      [C[1][1] / det, -C[0][1] / det],
      [-C[1][0] / det, C[0][0] / det]
    ];
    const potentials = (Q1, Q2) => [Pm[0][0] * Q1 + Pm[1][0] * Q2, Pm[0][1] * Q1 + Pm[1][1] * Q2];
    // 以 V1、V2 組合點電荷
    const chargesFor = (V1, V2) => [
      ...sets[0].map(c => ({ q: c.q * V1, x: c.x, owner: c.owner })),
      ...sets[1].map(c => ({ q: c.q * V2, x: c.x, owner: c.owner }))
    ];
    // 連接後平衡：Q1 + Q2 = Q、V1 = V2
    const equilibrium = Q => {
      const a = Pm[0][0] - Pm[1][0] - (Pm[0][1] - Pm[1][1]), // d(V1−V2)/dQ1（Q2 = Q − Q1）
        b = (Pm[1][0] - Pm[1][1]) * Q;
      return -b / a;
    };
    return { spheres, sets, C, P: Pm, potentials, chargesFor, equilibrium };
  }
  // 平面（含兩球心的軸截面）上一點的電位與電場；點在導體內時回傳導體電位與零電場
  function fieldAt(sys, charges, V, x, y) {
    for (let j = 0; j < 2; j++) {
      const S = sys.spheres[j];
      if (Math.hypot(x - S.c, y) < S.R) return { V: V[j], Ex: 0, Ey: 0, E: 0, inside: j + 1 };
    }
    let pot = 0,
      Ex = 0,
      Ey = 0;
    for (const c of charges) {
      const dx = x - c.x,
        r = Math.hypot(dx, y);
      pot += (K * c.q) / r;
      Ex += (K * c.q * dx) / r ** 3;
      Ey += (K * c.q * y) / r ** 3;
    }
    return { V: pot, Ex, Ey, E: Math.hypot(Ex, Ey), inside: 0 };
  }
  // 表面電荷密度 σ = ε0 E·n（緊貼球面外側），θ 由 +x 方向量起
  function sigma(sys, charges, j, theta) {
    const S = sys.spheres[j],
      x = S.c + S.R * Math.cos(theta),
      y = S.R * Math.sin(theta);
    let Ex = 0,
      Ey = 0;
    for (const c of charges) {
      const dx = x - c.x,
        r = Math.hypot(dx, y);
      Ex += (K * c.q * dx) / r ** 3;
      Ey += (K * c.q * y) / r ** 3;
    }
    return (Ex * Math.cos(theta) + Ey * Math.sin(theta)) / (4 * Math.PI * K);
  }
  M.register(
    'conductor-spheres',
    '導體的靜電平衡：兩導體球與導線',
    '電磁學',
    'conductor-spheres',
    [
      P('mode', '狀態：0斷開（球2不帶電）1已連接 2接上導線瞬間', 0, 2, 1, 1),
      P('Q', '總電荷 Q（起初全在球 1）', -10, 10, 0.5, 5, 'nC'),
      P('R1', '球 1 半徑', 1, 5, 0.25, 3, 'cm'),
      P('R2', '球 2 半徑', 0.5, 5, 0.25, 1, 'cm'),
      P('D', '球心距離', 6, 30, 0.5, 14, 'cm'),
      { ...P('fieldLines', '顯示電力線', 0, 1, 1, 1), visual: true },
      { ...P('equipotential', '顯示等位線', 0, 1, 1, 1), visual: true },
      { ...P('sigmaBars', '顯示表面電荷密度', 0, 1, 1, 1), visual: true }
    ],
    [metric('V1', '球 1 電位', 'V'), metric('V2', '球 2 電位', 'V'), metric('probeV', '探針電位', 'V')],
    '靜電平衡：導體內 E = 0、整個導體等電位、淨電荷只在表面 · 表面外 E = σ/ε0（垂直表面）· 孤立球 V = kQ/R · 相連且相距很遠 Q₁/Q₂ ≈ R₁/R₂、σ₁/σ₂ ≈ R₂/R₁',
    '兩顆理想導體球位於真空，球心連線為 x 軸。以鏡像電荷級數求每顆球分別為 1 V、另一顆為 0 V 的解（疊加 400 次以內、收斂到 10⁻¹⁶），由電容係數換算任意電荷下的電位，因此球面確為等位面、包含兩球互相感應的效果。導線視為極細，不帶電、不改變電場，只讓兩球電位相等。「接上導線瞬間」以 τ = 1.2 s 的指數變化示意電荷流動（真實導線約奈秒以內完成），t = 1 s 接上。探針沿 x 軸掃描，導體內部顯示該導體的電位、電場為零。表面電荷密度 σ = ε0E·n 以垂直球面的短棒長度示意，紅正藍負；電力線條數不代表通量。',
    [
      '斷開時球 2 總電荷為零，它的表面各處都沒有電荷嗎？球 2 的電位是零嗎？',
      '連接後兩球電位相同。哪顆球電荷較多？哪顆球表面電荷密度、表面電場較大？',
      '播放並看圖表：探針經過導體內部時，電位與電場各有什麼特徵？'
    ],
    p => {
      const R1 = p.R1 / 100,
        R2 = p.R2 / 100,
        D = Math.max(p.D, p.R1 + p.R2 + 0.5) / 100,
        Q = p.Q * 1e-9,
        sys = system(R1, R2, D);
      const Qeq = sys.equilibrium(Q);
      const chargesAt = t => {
        let Q1 = Q;
        if (p.mode === 1) Q1 = Qeq;
        else if (p.mode === 2 && t > T0) Q1 = Qeq + (Q - Qeq) * Math.exp(-(t - T0) / TAU);
        const Q2 = Q - Q1,
          V = sys.potentials(Q1, Q2);
        return { Q1, Q2, V, charges: sys.chargesFor(V[0], V[1]) };
      };
      const half = Math.max(D / 2 + R2, D / 2 + R1) + 0.06,
        probeX = t => -half + (2 * half * t) / DURATION;
      // 靜態（斷開／已連接）時的場圖；瞬間模式以最終平衡畫，並另以 t 更新電荷讀值
      const still = chargesAt(DURATION),
        at = (x, y) => fieldAt(sys, still.charges, still.V, x, y);
      const lines = [];
      for (let j = 0; j < 2; j++) {
        const S = sys.spheres[j];
        for (let n = 0; n < 20; n++) {
          const th = (2 * Math.PI * (n + 0.5)) / 20,
            sg = sigma(sys, still.charges, j, th);
          if (Math.abs(sg) < 1e-12) continue;
          const start = [S.c + S.R * 1.02 * Math.cos(th), S.R * 1.02 * Math.sin(th)],
            dir = Math.sign(sg),
            path = trace(
              (x, y) => {
                const f = at(x, y);
                return f.inside ? null : f;
              },
              start,
              dir,
              (x, y) => Math.abs(x) > half + 0.05 || Math.abs(y) > half * 0.7 + 0.05,
              (x, y) =>
                Math.max(
                  0.0015,
                  0.004 + 0.05 * Math.min(...sys.spheres.map(s => Math.abs(Math.hypot(x - s.c, y) - s.R)))
                ),
              500
            ),
            endInside = sys.spheres.some(s => Math.hypot(path.at(-1)[0] - s.c, path.at(-1)[1]) < s.R * 1.05);
          if (dir < 0 && endInside) continue; // 正負面之間的線已由正電荷那端畫出
          lines.push({ points: path, dir });
        }
      }
      const Vscale = Math.max(1, Math.abs(still.V[0]), Math.abs(still.V[1]));
      const levels = [];
      for (let n = -9; n <= 9; n++) if (n) levels.push((n * Vscale) / 6);
      const contourSet = contours(
        (x, y) => {
          const f = at(x, y);
          return f.inside ? null : f.V;
        },
        { x0: -half, x1: half, y0: -half * 0.7, y1: half * 0.7 },
        90,
        60,
        levels
      );
      const sigmaProfile = [0, 1].map(j =>
        Array.from({ length: 36 }, (_, n) => sigma(sys, still.charges, j, (2 * Math.PI * n) / 36))
      );
      const events = [];
      if (p.mode === 2)
        events.push(
          { t: T0, label: '接上導線：電荷由高電位球流向低電位球' },
          { t: T0 + 3 * TAU, label: '約 3τ 後接近平衡（兩球電位相等）' }
        );
      return trajectory(
        DURATION,
        t => {
          const now = chargesAt(t),
            x = probeX(t),
            f = fieldAt(sys, now.charges, now.V, x, 0);
          const energy = 0.5 * (now.Q1 * now.V[0] + now.Q2 * now.V[1]);
          return {
            x: x * 25, // 場景：1 cm = 0.25 格
            y: 0,
            z: 0,
            Q1: now.Q1 * 1e9,
            Q2: now.Q2 * 1e9,
            V1: now.V[0],
            V2: now.V[1],
            dV: now.V[0] - now.V[1],
            probeX: x * 100,
            probeV: f.V,
            probeE: f.E / 1000,
            probeEx: f.Ex / 1000,
            inside: f.inside,
            energyMicro: energy * 1e6,
            current: p.mode === 2 && t > T0 ? (((Q - Qeq) * Math.exp(-(t - T0) / TAU)) / TAU) * 1e9 : 0
          };
        },
        {
          sys,
          still,
          at,
          lines,
          contours: contourSet,
          sigmaProfile,
          chargesAt,
          Qeq,
          half,
          D,
          mode: p.mode,
          events,
          schematic: true,
          hidePrimary: true,
          hideGrid: () => true,
          hideFloor: true,
          bounds: { min: [-half * 25 - 0.5, -half * 17.5 - 0.6, -1], max: [half * 25 + 0.5, half * 17.5 + 1.2, 1] },
          plotAxis: p.mode === 2 ? undefined : { key: 'probeX', label: '探針位置 x', unit: 'cm' },
          scaleNote: '1 cm 畫成 0.25 格。探針沿兩球心連線由左向右掃描；導體內電位固定、電場為零。',
          endLabel: p.mode === 2 ? '電荷重新分布完成：兩球電位相等' : '探針掃描完成'
        }
      );
    },
    'models/conductor-spheres.js'
  );
  const def = M.defs.at(-1);
  def.initialView = { yaw: 0, pitch: 0.12 };
  def.plotMetrics = [
    metric('probeV', '探針電位', 'V'),
    metric('probeEx', '探針電場 Eₓ', 'kV/m'),
    metric('probeE', '探針電場 |E|', 'kV/m'),
    metric('Q1', '球 1 電荷', 'nC'),
    metric('Q2', '球 2 電荷', 'nC'),
    metric('dV', '兩球電位差 V₁ − V₂', 'V')
  ];
  M.ConductorSpheres = { system, fieldAt, sigma, imageSet, T0, TAU, DURATION };
})(typeof module !== 'undefined' && module.exports ? require('../mechanics-models.js') : globalThis.Mechanics);
