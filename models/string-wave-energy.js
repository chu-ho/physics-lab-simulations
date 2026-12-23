/* Linear string energy densities and exact force on a finite material interval. */
(function (M) {
  'use strict';
  const { P, M: metric, trajectory } = M.helpers;
  M.register(
    'string-wave-energy',
    '橫波的力學能與能流',
    '波動',
    'string-wave-energy',
    [
      P('mode', '0右行波／1左行波／2等幅駐波', 0, 2, 1, 0),
      P('A', '單行波振幅', 0.03, 0.15, 0.01, 0.1, 'm'),
      P('lambda', '波長', 2, 6, 0.5, 4, 'm'),
      P('c', '波速', 1, 4, 0.25, 2, 'm/s'),
      P('mu', '繩線密度', 0.2, 2, 0.1, 1, 'kg/m'),
      P('phase', '空間初相位', 0, 360, 15, 0, '°'),
      P('track', '追蹤位置／波長', -0.8, 0.8, 0.05, 0.25),
      { ...P('showV', '顯示質點速度', 0, 1, 1, 0), visual: true },
      { ...P('showTension', '顯示短繩段兩端張力', 0, 1, 1, 0), visual: true },
      { ...P('showK', '圖表：動能密度', 0, 1, 1, 1), visual: true },
      { ...P('showU', '圖表：彈性位能密度', 0, 1, 1, 1), visual: true },
      { ...P('showE', '圖表：總能密度', 0, 1, 1, 1), visual: true }
    ],
    [
      metric('kineticDensity', '追蹤處動能密度', 'J/m'),
      metric('elasticDensity', '追蹤處位能密度', 'J/m'),
      metric('flux', '追蹤處瞬時能流', 'W')
    ],
    'eK=½μu_t²，eU=½Tu_x²，P=−Tu_tu_x，T=μc²；∂(eK+eU)/∂t+∂P/∂x=0',
    '均勻理想小斜率線性繩，忽略耗散、重力下垂與非線性伸長；駐波由兩個振幅A的反向行波疊加，總位移振幅可達2A。彈性位能來自繩斜率，不是把每個質點套進½μω²u²；即使位移為零，位能密度仍可能非零。畫面觀察區間為−λ到+λ，含兩整個波長，兩端能流相同，區間總能守恆；沒有真實固定端或第二次反射。追蹤標記是長0.2m材料短繩段的質心，位置、速度以精確空間平均求得，質量μΔx，合力為兩端線性張力垂直分量之差，故F=ma精確一致。三個主要讀值及圖表的橫座標取該段中心處的能量密度／能流，不把段質心等效SHM能量冒充繩的彈性位能。張力向量採線性近似(T,Tu_x)，與本模型波方程一致；速度／張力箭頭各採獨立比例。能量圖預設隱藏，展開於3D下方。',
    [
      '先預測：行波通過時，同一位置的動能與位能會同時最大，還是輪流最大？播放比較兩種能量密度，再切換成駐波。',
      '駐波的波節為何仍可能儲存彈性位能？平均能流為零，是否代表每一瞬間能流也為零？'
    ],
    p => {
      const k = (2 * Math.PI) / p.lambda,
        w = k * p.c,
        phi = (p.phase * Math.PI) / 180,
        tension = p.mu * p.c * p.c,
        base = 2,
        probeLength = 0.2,
        probeX = p.track * p.lambda,
        half = probeLength / 2,
        average = Math.sin(k * half) / (k * half),
        mass = p.mu * probeLength;
      const field = (X, t) => {
        const a = M.Waves.harmonic(X + phi / k, p.mode === 1 ? -t : t, p.A, p.lambda, p.c);
        let u = a.u,
          ut = (p.mode === 1 ? -1 : 1) * a.ut,
          utt = a.utt,
          ux = a.ux,
          uxx = a.uxx;
        if (p.mode === 2) {
          const b = M.Waves.harmonic(X + phi / k, -t, p.A, p.lambda, p.c);
          u += b.u;
          ut -= b.ut;
          utt += b.utt;
          ux += b.ux;
          uxx += b.uxx;
        }
        const K = 0.5 * p.mu * ut * ut,
          U = 0.5 * tension * ux * ux;
        return { u, ut, utt, ux, uxx, K, U, E: K + U, flux: -tension * ut * ux };
      };
      const positionPlot = {
        dynamic: true,
        min: -p.lambda,
        max: p.lambda,
        key: 'probeX',
        label: '材料平衡位置',
        unit: 'm',
        title: '繩上能量密度分布',
        yUnit: 'J/m',
        series: [
          { label: '動能', color: '#73c6bd', visible: () => p.showK, value: (x, s) => field(x, s.waveTime).K },
          { label: '彈性位能', color: '#e1b46e', visible: () => p.showU, value: (x, s) => field(x, s.waveTime).U },
          { label: '總能', color: '#cf9cd3', visible: () => p.showE, value: (x, s) => field(x, s.waveTime).E }
        ]
      };
      return trajectory(
        (4 * p.lambda) / p.c,
        t => {
          const q = field(probeX, t),
            left = field(probeX - half, t),
            right = field(probeX + half, t),
            integralFactor = p.mu * p.A * p.A * w * w * p.lambda,
            integratedK = p.mode === 2 ? 2 * integralFactor * Math.sin(w * t) ** 2 : 0.5 * integralFactor,
            integratedU = p.mode === 2 ? 2 * integralFactor * Math.cos(w * t) ** 2 : 0.5 * integralFactor;
          return {
            x: probeX,
            y: base + average * q.u,
            z: 0,
            vx: 0,
            vy: average * q.ut,
            fx: 0,
            fy: tension * (right.ux - left.ux),
            waveTime: t,
            probeX,
            displacement: average * q.u,
            kineticDensity: q.K,
            elasticDensity: q.U,
            totalDensity: q.E,
            flux: q.flux,
            integratedK,
            integratedU,
            integratedEnergy: integratedK + integratedU,
            meanFlux: p.mode === 2 ? 0 : (p.mode === 1 ? -1 : 1) * 0.5 * p.mu * p.c * p.A * p.A * w * w,
            tension,
            probeMass: mass,
            probeAcceleration: average * q.utt
          };
        },
        {
          field,
          tension,
          base,
          probeLength,
          probeX,
          probeMass: mass,
          omega: w,
          energyScale: (p.mode === 2 ? 2 : 1) * p.mu * p.A * p.A * w * w,
          positionPlot,
          events: [
            { t: 0, label: p.mode === 2 ? '駐波：平均能流為零，瞬時能流可非零' : '行波：動能與彈性位能密度相等' }
          ],
          bounds: { min: [-p.lambda - 0.5, 0, -1], max: [p.lambda + 0.5, 4, 1] },
          endLabel: '四個週期觀察結束'
        }
      );
    },
    'models/string-wave-energy.js'
  );
  const d = M.defs.find(d => d.id === 'string-wave-energy');
  d.defaultPlotMode = 'position';
  d.plotMetrics = [
    metric('totalDensity', '追蹤處總能密度', 'J/m'),
    metric('integratedK', '兩波長區間動能', 'J'),
    metric('integratedU', '兩波長區間彈性位能', 'J'),
    metric('integratedEnergy', '兩波長區間總能', 'J'),
    metric('meanFlux', '週期平均能流', 'W'),
    metric('tension', '平衡張力', 'N'),
    metric('displacement', '短繩段質心位移', 'm'),
    metric('probeAcceleration', '短繩段質心加速度', 'm/s²')
  ];
  M.helpers.near(
    'string-wave-energy',
    { yaw: -0.15, pitch: 0.14 },
    (p, sim) => {
      const u = p.lambda / 4,
        stretch = (0.5 * u) / (p.A * (p.mode === 2 ? 2 : 1));
      return {
        stretch,
        displayPoint: s => [s.x, 1.35 * u + stretch * (s.y - sim.base), s.z],
        scaleNote: '繩子上下位移放大顯示；能量、張力與 CSV 仍採 SI。',
        bounds: { min: [-p.lambda - 0.3 * u, 0, -0.6 * u], max: [p.lambda + 0.3 * u, 4.6 * u, 0.6 * u] }
      };
    },
    '對照曲線與正下方的繩子：行波的能量集中在波峰，還是繩子最斜、經過平衡位置的地方？駐波呢？'
  );
})(typeof module !== 'undefined' && module.exports ? require('../mechanics-models.js') : globalThis.Mechanics);
