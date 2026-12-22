/* Compressed internal spring, left block initially supported by a unilateral wall. */
(function (M) {
  'use strict';
  const { P, M: metric, trajectory } = M.helpers;
  M.register(
    'wall-spring-pair',
    '水平彈簧雙振子：貼牆釋放',
    '振動',
    'wall-spring-pair',
    [
      P('m1', '貼牆木塊質量', 0.5, 8, 0.5, 2, 'kg'),
      P('m2', '外側木塊質量', 0.5, 8, 0.5, 3, 'kg'),
      P('k', '兩塊間彈簧常數', 1, 30, 0.5, 8, 'N/m'),
      P('A', '初始壓縮量', 0, 1.5, 0.1, 1, 'm')
    ],
    [
      metric('extension', '彈簧伸長（壓縮為負）', 'm'),
      metric('wallForce', '牆的支撐力', 'N'),
      metric('energy', '總機械能', 'J')
    ],
    '貼牆：q=−A cos(√(k/m₂)t)，N=−kq；離牆後：Ω²=k(1/m₁+1/m₂)，Vcm=m₂A√(k/m₂)/(m₁+m₂)',
    '兩個光滑水平木塊以原長4m、無質量彈簧連接；左塊起初貼住只推不拉的固定牆。初始彈簧壓縮A、兩塊皆靜止，按播放等同解除壓縮的外部固定。彈簧恢復原長前，牆抵銷左向彈簧力，只有外側木塊運動；到原長時牆力降至零，兩塊自由耦合振動並向右漂移。這組初值離牆後左塊不再向牆運動，無需另加反彈規則。貼牆階段牆提供外部衝量，總動量不守恆；牆處位移為零所以不作功，總機械能全程守恆。離牆後總動量守恆。沒有牆端彈簧、摩擦或阻尼；兩塊尺寸是示意。觀察至離牆後3個相對振動週期。',
    [
      '先預測：左塊什麼時候離開牆？離牆後總動量還會增加嗎？播放並比較牆的支撐力與彈簧伸長，再把左塊質量加大。',
      '為什麼總動量在左塊貼牆時增加，但總機械能不變？'
    ],
    p => {
      const total = p.m1 + p.m2,
        w = Math.sqrt(p.k / p.m2),
        omega = Math.sqrt(p.k * (1 / p.m1 + 1 / p.m2)),
        release = p.A === 0 ? 0 : Math.PI / (2 * w),
        v = p.A * w,
        V = (p.m2 * v) / total,
        amp = v / omega,
        period = (2 * Math.PI) / omega;
      return trajectory(
        release + 3 * period,
        t => {
          let x, x2, vx, v2, q, wallForce, phase;
          if (t < release) {
            q = -p.A * Math.cos(w * t);
            x = 0;
            x2 = 4 + q;
            vx = 0;
            v2 = p.A * w * Math.sin(w * t);
            wallForce = -p.k * q;
            phase = 0;
          } else {
            const tau = t - release;
            q = amp * Math.sin(omega * tau);
            const dq = amp * omega * Math.cos(omega * tau);
            x = V * tau - (p.m2 / total) * q;
            x2 = 4 + V * tau + (p.m1 / total) * q;
            vx = V - (p.m2 / total) * dq;
            v2 = V + (p.m1 / total) * dq;
            wallForce = 0;
            phase = 1;
          }
          const springForce = p.k * q,
            K = 0.5 * p.m1 * vx * vx + 0.5 * p.m2 * v2 * v2,
            U = 0.5 * p.k * q * q;
          return {
            x,
            y: 0.5,
            z: 0,
            x2,
            y2: 0.5,
            z2: 0,
            vx,
            vx2: v2,
            v2,
            fx: springForce + wallForce,
            fx2: -springForce,
            extension: q,
            wallForce,
            springForce,
            K,
            U,
            energy: K + U,
            momentum: p.m1 * vx + p.m2 * v2,
            com: (p.m1 * x + p.m2 * x2) / total,
            comV: (p.m1 * vx + p.m2 * v2) / total,
            wallImpulse: p.m1 * vx + p.m2 * v2,
            phase
          };
        },
        {
          releaseTime: release,
          relativePeriod: period,
          events: [
            { t: 0, label: '解除壓縮固定，兩塊由靜止釋放' },
            { t: release, label: '彈簧恢復原長，牆力降至零、左塊離牆' }
          ],
          endLabel: '離牆後3週期觀察結束；系統繼續向右漂移',
          bounds: { min: [-1, 0, -1], max: [4 + V * 3 * period + amp + 1, 3, 1] }
        }
      );
    },
    'models/wall-spring-pair.js'
  );
  M.defs.find(d => d.id === 'wall-spring-pair').plotMetrics = [
    metric('K', '兩塊總動能', 'J'),
    metric('U', '彈性位能', 'J'),
    metric('momentum', '總動量', 'kg·m/s'),
    metric('com', '質心位置', 'm'),
    metric('vx', '貼牆塊速度', 'm/s'),
    metric('v2', '外側塊速度', 'm/s')
  ];
  M.helpers.near(
    'wall-spring-pair',
    { yaw: -0.14, pitch: 0.16 },
    (p, sim) => {
      const reach = sim.bounds.max[0],
        unit = M.helpers.clamp(reach / 12, 0.75, 1.9);
      return {
        ...M.helpers.withUnit(sim, unit),
        displayPoint: s => [s.x, 0.15 * unit, 0.6 * unit],
        bounds: { min: [-1.9 * unit, -1.3 * unit, -0.6], max: [reach + 0.6 * unit, 7.8 * unit, 0.6] }
      };
    },
    '看圖上紫色的質心線：離牆之前是彎的還是直的？離牆之後呢？和牆的推力對照。'
  );
})(typeof module !== 'undefined' && module.exports ? require('../mechanics-models.js') : globalThis.Mechanics);
