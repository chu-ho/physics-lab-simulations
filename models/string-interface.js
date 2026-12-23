/* Equal-tension, lossless strings joined at x=0; compact pulse from A. */
(function (M) {
  'use strict';
  const { P, M: metric, trajectory } = M.helpers;
  M.register(
    'string-interface',
    'A繩入B繩：反射與透射',
    '波動',
    'string-interface',
    [
      P('ratio', 'B繩／A繩線密度比', 0.125, 8, 0.125, 0.125),
      P('A', '入射位移振幅', 0.05, 0.3, 0.01, 0.15, 'm'),
      P('c', 'A繩波速', 1, 4, 0.25, 2, 'm/s'),
      P('width', '入射脈衝半寬', 0.5, 2, 0.1, 1.2, 'm'),
      P('track', '追蹤質點平衡x位置', -7, 7, 0.25, -2, 'm'),
      { ...P('components', '分色入射與反射分量', 0, 1, 1, 0), visual: true },
      { ...P('formula', '算式：0隱藏／1振幅／2能量', 0, 2, 1, 0), visual: true },
      { ...P('gain', '位移圖示倍率', 1, 5, 1, 3), visual: true }
    ],
    [
      metric('reflectionCoefficient', '反射振幅係數', ''),
      metric('transmissionCoefficient', '透射振幅係數', ''),
      metric('transmittedSpeed', 'B繩波速', 'm/s')
    ],
    'R=(1−√r)/(1+√r)，T=2/(1+√r)；ER/Ei=R²，ET/Ei=√r T²，r=μB/μA',
    '兩條半無限長理想線性繩，接點無質量、張力相同，忽略耗散及重力下垂。A繩線密度取1kg/m作基準，張力為μA cA²，B繩波速cB=cA/√r。初始中心x=−5m的cos⁴有限脈衝往右傳；接點位移及斜率連續。較重B繩使反射反相，較輕B繩使透射振幅可大於入射，但總能量仍守恆。顯示窗外不設第二反射端。線寬與粒子大小僅示意密度；位移倍率只改圖形，讀值及CSV採SI。合力箭頭以1kg示意質點的解析加速度呈現，不是微小繩段實際質量。',
    [
      '先預測：透射振幅比入射振幅大時，能量也變多了嗎？把線密度比設成 0.125 與 8，比較反射、透射振幅係數，再把算式切到能量。',
      'B繩變重時，反射相位與透射波速如何改變？'
    ],
    p => {
      const W = M.Waves,
        z = Math.sqrt(p.ratio),
        coefficients = W.coefficients(p.ratio),
        base = 1.7,
        cB = p.c / z,
        profile = (x, t) => W.interfacePulse(x, t, p.A, p.width, p.c, p.ratio),
        duration = (5 + p.width + 8 * Math.max(1, z)) / p.c;
      return trajectory(
        duration,
        t => {
          const q = profile(p.track, t),
            particles = [];
          for (let i = 0; i <= 192; i++) {
            const x = -8 + (16 * i) / 192,
              a = profile(x, t);
            particles.push({ x, y: base + a.u, z: 0, originX: x });
          }
          return {
            x: p.track,
            y: base + q.u,
            z: 0,
            vx: 0,
            vy: q.ut,
            fx: 0,
            fy: q.utt,
            particles,
            displacement: q.u,
            particleSpeed: Math.abs(q.ut),
            particleAcceleration: q.utt,
            incident: q.incident,
            reflected: q.reflected,
            transmitted: q.transmitted,
            reflectionCoefficient: coefficients.R,
            transmissionCoefficient: coefficients.T,
            reflectedEnergyFraction: coefficients.reflectedEnergy,
            transmittedEnergyFraction: coefficients.transmittedEnergy,
            transmittedSpeed: cB,
            incidentSpeed: p.c
          };
        },
        {
          profile,
          coefficients,
          base,
          cB,
          densityRatio: p.ratio,
          tension: p.c * p.c,
          displayPoint: (s, parameters) => [s.x, base + (s.y - base) * parameters.gain, s.z],
          scaleNote: '位移依拉桿倍率示意放大；物理讀值與CSV仍採SI。線寬只示意線密度，向量各用獨立比例。',
          events: [
            { t: 0, label: '入射脈衝從A繩向交界傳播' },
            { t: (5 - p.width) / p.c, label: '脈衝前緣抵達交界' },
            { t: 5 / p.c, label: '脈衝中心抵達交界' },
            { t: (5 + p.width) / p.c, label: '入射脈衝完全通過交界' }
          ],
          endLabel: '觀察結束；窗外無第二反射邊界',
          bounds: { min: [-8.5, 0, -1], max: [8.5, 5, 1] }
        }
      );
    },
    'models/string-interface.js'
  );
  M.defs.find(d => d.id === 'string-interface').plotMetrics = [
    metric('displacement', '追蹤點位移', 'm'),
    metric('particleSpeed', '追蹤點速率', 'm/s'),
    metric('particleAcceleration', '追蹤點加速度', 'm/s²'),
    metric('incident', '追蹤點入射分量', 'm'),
    metric('reflected', '追蹤點反射分量', 'm'),
    metric('transmitted', '追蹤點透射分量', 'm'),
    metric('reflectedEnergyFraction', '反射能量比例', ''),
    metric('transmittedEnergyFraction', '透射能量比例', '')
  ];
  M.helpers.near(
    'string-interface',
    { yaw: -0.18, pitch: 0.16 },
    (p, sim) => {
      const boardY = sim.base + Math.max(1.2, 5 * p.A * Math.max(1, sim.coefficients.T) + 0.35);
      return { boardY, bounds: { min: [-8.6, 0, -1], max: [8.6, boardY + 3.2, 1] } };
    },
    '線密度比設成 0.25，透射振幅比入射還大。把算式切到「能量」：透射能量超過 100% 了嗎？'
  );
})(typeof module !== 'undefined' && module.exports ? require('../mechanics-models.js') : globalThis.Mechanics);
