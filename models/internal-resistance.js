'use strict';
// 電池內電阻測量：滑線變阻器逐步調小，記錄 (I, V) 畫 V–I 圖，最小平方擬合直線（截距 ε、斜率 −r）；
// 可選電表非理想接法造成的系統誤差，以及固定種子的讀數雜訊。
(function (M) {
  const { P, M: metric, trajectory } = M.helpers;
  const DURATION = 10,
    LAST = 9, // 最後一個資料點出現的時刻
    RMIN = 0.5;
  const CONNECTIONS = ['理想電表', '伏特計直接跨接電池（安培計在外側）', '伏特計跨接電池＋安培計（安培計緊鄰電池）'];
  // 固定種子的亂數（mulberry32）與 Box–Muller 常態分布
  function rng(seed) {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function normals(seed, n) {
    const u = rng(seed),
      out = [];
    while (out.length < n) {
      const a = Math.max(1e-12, u()),
        b = u(),
        m = Math.sqrt(-2 * Math.log(a));
      out.push(m * Math.cos(2 * Math.PI * b), m * Math.sin(2 * Math.PI * b));
    }
    return out;
  }
  // 變阻器電阻 R 時兩個電表的讀數（無雜訊）
  function readings(p, R) {
    if (p.conn === 1) {
      const branch = R + p.ra,
        Rpar = (branch * p.rv) / (branch + p.rv),
        V = (p.emf * Rpar) / (p.r + Rpar);
      return { V, I: V / branch };
    }
    if (p.conn === 2) {
      const Rpar = (R * p.rv) / (R + p.rv),
        I = p.emf / (p.r + p.ra + Rpar);
      return { V: I * Rpar, I };
    }
    const I = p.emf / (p.r + R);
    return { V: p.emf - I * p.r, I };
  }
  // 系統誤差：擬合直線（無雜訊）應得到的截距與斜率大小
  function apparent(p) {
    if (p.conn === 1) return { emf: (p.emf * p.rv) / (p.rv + p.r), r: (p.r * p.rv) / (p.rv + p.r) };
    if (p.conn === 2) return { emf: p.emf, r: p.r + p.ra };
    return { emf: p.emf, r: p.r };
  }
  function fit(points) {
    const n = points.length;
    if (n < 2) return null;
    let sx = 0,
      sy = 0,
      sxx = 0,
      sxy = 0;
    for (const q of points) {
      sx += q.I;
      sy += q.V;
      sxx += q.I * q.I;
      sxy += q.I * q.V;
    }
    const den = n * sxx - sx * sx;
    if (!(Math.abs(den) > 1e-300)) return null;
    const slope = (n * sxy - sx * sy) / den;
    return { emf: (sy - slope * sx) / n, r: -slope };
  }
  const rheostat = (p, t) => p.rmax - (p.rmax - RMIN) * Math.min(1, Math.max(0, t) / LAST);
  M.register(
    'internal-resistance',
    '電池內電阻測量：V–I 圖',
    '電磁學',
    'internal-resistance',
    [
      P('emf', '電池電動勢 ε（真值）', 1, 12, 0.1, 3, 'V'),
      P('r', '電池內電阻 r（真值）', 0, 5, 0.1, 1, 'Ω'),
      P('conn', '電表接法（0：理想；1：伏特計直接跨電池；2：安培計緊鄰電池）', 0, 2, 1, 0),
      P('rv', '伏特計內阻 R_V', 50, 5000, 50, 500, 'Ω'),
      P('ra', '安培計內阻 R_A', 0, 2, 0.1, 0.5, 'Ω'),
      P('rmax', '滑線變阻器最大電阻', 5, 50, 1, 20, 'Ω'),
      P('n', '記錄的資料點數', 4, 12, 1, 8),
      P('noise', '讀數雜訊標準差（V 以 mV、I 以 mA 計）', 0, 20, 1, 0),
      P('seed', '雜訊種子', 1, 20, 1, 1)
    ],
    [
      metric('V', '伏特計讀數 V', 'V'),
      metric('fitEmf', '擬合截距 ε（至少兩點）', 'V'),
      metric('fitR', '擬合 r = −斜率（至少兩點）', 'Ω')
    ],
    'V = ε − Ir · 最小平方：斜率 = (nΣIV − ΣIΣV)/(nΣI² − (ΣI)²) = −r，截距 = ε · 伏特計直接跨電池：ε′ = εR_V/(R_V + r)、r′ = r∥R_V · 安培計緊鄰電池：ε′ = ε、r′ = r + R_A',
    '電池以理想電動勢 ε 串聯內電阻 r 表示，導線理想、電阻不隨溫度改變。滑線變阻器由最大電阻等速調到 0.5 Ω（避免短路），共記錄 n 組讀數，第 k 組在 t = 9k/(n−1) 秒記下，播放時點逐一出現。理想電表：伏特計不分流、安培計無壓降。接法 1：伏特計直接跨在電池兩端，安培計與變阻器串聯在外側，安培計量不到伏特計分走的電流，擬合結果 ε、r 都偏小；接法 2：安培計緊鄰電池、伏特計跨在電池與安培計兩端，量到的電壓多扣了安培計壓降，ε 正確但 r 偏大（多了 R_A）。雜訊為固定種子的常態分布，同一組參數與種子結果完全可重現；雜訊只加在記錄的資料點上，目前讀值顯示無雜訊值。擬合需至少兩點，之前顯示 0。',
    [
      '先用理想電表與無雜訊，預測 V–I 圖的截距與斜率代表什麼，再播放驗證擬合結果。',
      '改用接法 1，把伏特計內阻調小，擬合的 ε 與 r 偏向哪邊？改用接法 2，誤差又來自哪個電表？',
      '加入讀數雜訊並更換種子，擬合的 r 會在真值附近變動多少？增加資料點數是否讓結果更穩定？'
    ],
    p => {
      const n = Math.round(p.n),
        noise = normals(p.seed, 2 * n),
        points = Array.from({ length: n }, (_, k) => {
          const t = (LAST * k) / (n - 1),
            R = rheostat(p, t),
            q = readings(p, R);
          return {
            t,
            R,
            V: q.V + (p.noise / 1000) * noise[2 * k],
            I: q.I + (p.noise / 1000) * noise[2 * k + 1],
            trueV: q.V,
            trueI: q.I
          };
        }),
        full = fit(points),
        expect = apparent(p),
        Imax = Math.max(...points.map(q => q.I), ...points.map(q => q.trueI));
      const fits = points.map((_, k) => fit(points.slice(0, k + 1)));
      const countAt = t => Math.min(n, Math.floor((t * (n - 1)) / LAST + 1e-9) + 1);
      return trajectory(
        DURATION,
        t => {
          const R = rheostat(p, t),
            q = readings(p, R),
            count = countAt(t),
            f = fits[count - 1];
          return {
            x: -3.7 + 3.4 * (R / p.rmax),
            y: 0.75,
            z: 0.3,
            V: q.V,
            I: q.I,
            R,
            count,
            fitEmf: f ? f.emf : 0,
            fitR: f ? f.r : 0,
            power: q.V * q.I
          };
        },
        {
          points,
          fullFit: full,
          fits,
          apparent: expect,
          connection: CONNECTIONS[p.conn],
          Imax,
          events: points.map((q, k) => ({
            t: q.t,
            label: `記錄第 ${k + 1} 點：I = ${q.I.toFixed(3)} A、V = ${q.V.toFixed(3)} V`
          })),
          positionPlot: {
            key: 'I',
            label: '安培計讀數 I',
            unit: 'A',
            min: 0,
            max: 1.1 * Imax,
            title: 'V–I 圖',
            menuLabel: 'V–I 圖（擬合直線）',
            yUnit: 'V',
            series: [
              { label: '真實 ε − Ir', color: '#8ec5ff', value: x => p.emf - p.r * x },
              {
                label: '目前擬合直線',
                color: '#ffc183',
                value: (x, s) => (s && s.count >= 2 ? s.fitEmf - s.fitR * x : NaN)
              }
            ]
          },
          bounds: { min: [-4.4, -0.4, -1.6], max: [4.6, 5.0, 1.6] },
          hideGrid: () => true,
          hideFloor: true,
          hidePrimary: true,
          scaleNote: '器材與 V–I 圖板示意。變阻器滑鍵位置與接入電阻成正比；圖板上的點是記錄的讀數（含雜訊）。',
          endLabel: `完成 ${n} 組讀數`
        }
      );
    },
    'models/internal-resistance.js'
  );
  const def = M.defs.at(-1);
  def.defaultPlotMode = 'position';
  def.initialView = { yaw: -0.3, pitch: 0.28 };
  def.plotMetrics = [
    metric('V', '伏特計讀數 V', 'V'),
    metric('I', '安培計讀數 I', 'A'),
    metric('R', '變阻器電阻', 'Ω'),
    metric('fitEmf', '擬合截距 ε', 'V'),
    metric('fitR', '擬合 r', 'Ω'),
    metric('count', '已記錄點數', ''),
    metric('power', '電表顯示的輸出功率 VI', 'W')
  ];
  M.InternalResistance = { readings, apparent, fit, normals, rheostat, LAST, RMIN, CONNECTIONS };
})(typeof module !== 'undefined' && module.exports ? require('../mechanics-models.js') : globalThis.Mechanics);
