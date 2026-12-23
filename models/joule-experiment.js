/* Two equal falling weights drive a viscously loaded paddle calorimeter. */
(function (M) {
  'use strict';
  const { P, M: metric, trajectory } = M.helpers;
  M.register(
    'joule-experiment',
    '焦耳實驗：功與水溫上升',
    '熱學',
    'joule-experiment',
    [
      P('m', '每側重錘質量', 1, 10, 0.5, 5, 'kg'),
      P('h', '重錘下降距離', 1, 4, 0.5, 3, 'm'),
      P('R', '繞線輪半徑', 0.2, 0.5, 0.05, 0.25, 'm'),
      P('I', '轉軸與攪拌器慣量', 0.05, 1, 0.05, 0.2, 'kg·m²'),
      P('b', '水阻力矩係數', 0, 10, 0.5, 5, 'N·m·s'),
      P('water', '水質量', 0.1, 2, 0.1, 0.5, 'kg'),
      P('C', '容器熱容量', 0, 500, 10, 50, 'J/K'),
      P('T0', '初始水溫', 10, 30, 1, 20, '°C')
    ],
    [
      metric('work', '已釋放重力位能', 'J'),
      metric('heat', '水與容器吸收熱量', 'J'),
      metric('temperature', '水溫', '°C')
    ],
    '(I+2mR²)ω̇=2mgR−bω；下降s=Rθ；Q=2mgs−½(I+2mR²)ω²；ΔT=Q/(4184m水+C)',
    '兩側相同重錘透過無滑動繩與繞線輪驅動攪拌器；繩、導輪無質量無摩擦，水阻力矩為bω，耗散功率bω²全留在水與容器中。水比熱取教學近似4184 J/(kg·K)，忽略對外散熱且水溫均勻。1熱化學卡=4.184J。重錘下降到底時不反彈，繩隨後鬆弛，轉軸不受瞬時煞車衝量，繼續靠水阻力減速；重錘落地損失的動能不算進水熱。圖表提供軸／重錘動能與落地損失，驗證釋放位能=動能+吸熱+落地損失。b=0時沒有攪拌耗散或溫升。下降後觀察最多5個軸阻尼時間或20秒；b=0再觀察5秒。溫度計按本組參數理想溫升上限自動縮放。',
    [
      '先預測：水量由 0.5 kg 加到 1 kg，水溫上升會剛好減半嗎？分別播放比較水溫，再把容器熱容量設成 0。',
      '為什麼重錘落地前，釋放的位能不全是水吸收的熱？'
    ],
    p => {
      const g = 9.81,
        J = p.I + 2 * p.m * p.R * p.R,
        tau = 2 * p.m * g * p.R,
        lambda = p.b / J,
        Ctotal = 4184 * p.water + p.C,
        fall = t => {
          if (p.b === 0) return { w: (tau / J) * t, theta: ((0.5 * tau) / J) * t * t, alpha: tau / J };
          const z = lambda * t,
            one = -Math.expm1(-z),
            shape = Math.abs(z) < 1e-4 ? (z * z) / 2 - (z * z * z) / 6 + (z * z * z * z) / 24 : z - one;
          return { w: (tau / p.b) * one, theta: (tau / p.b / lambda) * shape, alpha: (tau / J) * Math.exp(-z) };
        };
      let hi = 1;
      while (p.R * fall(hi).theta < p.h) hi *= 2;
      let lo = 0;
      for (let j = 0; j < 65; j++) {
        const mid = (lo + hi) / 2;
        if (p.R * fall(mid).theta < p.h) lo = mid;
        else hi = mid;
      }
      const land = (lo + hi) / 2,
        hit = fall(land),
        workMax = 2 * p.m * g * p.h,
        Qhit = Math.max(0, workMax - 0.5 * J * hit.w * hit.w),
        floorLoss = p.m * p.R * p.R * hit.w * hit.w,
        tail = p.b > 0 ? Math.min(20, (5 * p.I) / p.b) : 5,
        duration = land + tail;
      return trajectory(
        duration,
        t => {
          const grounded = t >= land;
          let w, theta, alpha, drop, heat, Kweights, loss, T;
          if (!grounded) {
            const s = fall(t);
            w = s.w;
            theta = s.theta;
            alpha = s.alpha;
            drop = p.R * theta;
            Kweights = p.m * p.R * p.R * w * w;
            heat = Math.max(0, 2 * p.m * g * drop - 0.5 * J * w * w);
            loss = 0;
            T = p.m * (g - p.R * alpha);
          } else {
            const dt = t - land,
              decay = p.b > 0 ? Math.exp((-p.b / p.I) * dt) : 1;
            w = hit.w * decay;
            theta = hit.theta + (p.b > 0 ? ((hit.w * p.I) / p.b) * -Math.expm1((-p.b / p.I) * dt) : hit.w * dt);
            alpha = (-p.b / p.I) * w;
            drop = p.h;
            Kweights = 0;
            heat = Qhit + 0.5 * p.I * hit.w * hit.w * (1 - decay * decay);
            loss = floorLoss;
            T = 0;
          }
          const Kshaft = 0.5 * p.I * w * w,
            work = 2 * p.m * g * drop,
            temperature = p.T0 + heat / Ctotal;
          return {
            x: -4,
            y: p.h + 0.6 - drop,
            z: -p.R,
            vy: grounded ? 0 : -p.R * w,
            fy: grounded ? 0 : -p.m * p.R * alpha,
            x2: 4,
            y2: p.h + 0.6 - drop,
            z2: p.R,
            vy2: grounded ? 0 : -p.R * w,
            fy2: grounded ? 0 : -p.m * p.R * alpha,
            theta,
            omega: w,
            alpha,
            drop,
            work,
            heat,
            temperature,
            deltaT: temperature - p.T0,
            heatCal: heat / 4.184,
            Kweights,
            Kshaft,
            K: Kweights + Kshaft,
            loss,
            tension: T,
            waterPower: p.b * w * w,
            energyResidual: work - Kweights - Kshaft - heat - loss,
            grounded: +grounded
          };
        },
        {
          landingTime: land,
          heatCapacity: Ctotal,
          idealTemperature: p.T0 + workMax / Ctotal,
          events: [
            { t: 0, label: '兩重錘開始下降並帶動攪拌器' },
            { t: land, label: '重錘落地，繩鬆弛；轉軸繼續減速' }
          ],
          endLabel: p.b === 0 ? '無水阻力，無溫升；轉軸仍旋轉' : '觀察結束：水阻力持續把剩餘轉軸動能變成熱',
          bounds: { min: [-5, 0, -2], max: [5, p.h + 4, 2] }
        }
      );
    },
    'models/joule-experiment.js'
  );
  M.defs.find(d => d.id === 'joule-experiment').plotMetrics = [
    metric('deltaT', '溫升', '°C'),
    metric('Kweights', '兩重錘動能', 'J'),
    metric('Kshaft', '轉軸動能', 'J'),
    metric('loss', '落地損失', 'J'),
    metric('omega', '轉軸角速度', 'rad/s'),
    metric('waterPower', '攪拌耗散功率', 'W'),
    metric('heatCal', '吸熱量（熱化學卡）', 'cal'),
    metric('energyResidual', '能量收支殘差', 'J')
  ];
  M.helpers.near(
    'joule-experiment',
    { yaw: -0.28, pitch: 0.2 },
    p => ({ bounds: { min: [-5.8, 0, -1.8], max: [13.4, p.h + 3, 1.8] } }),
    '看能量長條：重錘落地後，「水與筒吸熱」還會增加嗎？多出來的能量從哪一條來？'
  );
})(typeof module !== 'undefined' && module.exports ? require('../mechanics-models.js') : globalThis.Mechanics);
