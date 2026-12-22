/* Simultaneous support cut: two masses linked by a spring versus an ideal string. */
(function (M) {
  'use strict';
  const { P, M: metric, trajectory } = M.helpers;
  M.register(
    'spring-wire-cut',
    '彈簧木塊與細線：剪線比較',
    '振動',
    'spring-wire-cut',
    [
      P('m1', '上方木塊質量', 0.5, 5, 0.5, 2, 'kg'),
      P('m2', '下方木塊質量', 0.5, 5, 0.5, 2, 'kg'),
      P('k', '連接彈簧常數', 5, 50, 1, 20, 'N/m'),
      P('g', '重力加速度', 1, 15, 0.1, 9.8, 'm/s²'),
      P('cut', '剪斷支撐線時刻', 0.5, 2, 0.1, 1, 's')
    ],
    [
      metric('aLower', '彈簧組下塊加速度 ↑', 'm/s²'),
      metric('aUpper', '彈簧組上塊加速度 ↑', 'm/s²'),
      metric('wireTension', '細線組連接張力', 'N')
    ],
    '剪後彈簧：q=q₀cosΩτ，q₀=m₂g/k，Ω²=k(1/m₁+1/m₂)；a上=−g−kq/m₁，a下=−g+kq/m₂；細線組 a上=a下=−g、T=0',
    '左右兩組初始靜止：上塊由支撐線吊住，下塊分別透過無質量理想彈簧／不可伸長細線吊住。兩組初始間距相同，彈簧原長1.8m、伸長q₀=m₂g/k。到設定時刻同時剪掉上方支撐線，兩組重力相同。理想彈簧的伸長與力連續，下塊剪線當下加速度為零，上塊向下加速度大於g；理想細線的張力可瞬間降為零，兩塊立刻共同自由落體。彈簧可拉可推，無阻尼；細線只拉不推。忽略材料的有限訊號傳播時間，這不是有質量彈簧或真實繩的波動模型。木塊尺寸為示意，任何一塊到達地面0.35m或彈簧組兩塊間距降到0.8m安全界線前，整個比較停止並保留入射速度。原站其他側向裝置配置尚待補。',
    [
      '先預測：剪線瞬間，彈簧組上、下兩塊的加速度各是多少？細線組呢？用單步停在剪線後，比較兩塊加速度與細線張力。',
      '彈簧組兩塊加速度不同，質心為什麼仍以g下落？'
    ],
    p => {
      const total = p.m1 + p.m2,
        L = 1.8,
        q0 = (p.m2 * p.g) / p.k,
        gap0 = L + q0,
        H = Math.max(6, gap0 + 3),
        low = H - gap0,
        cm0 = (p.m1 * H + p.m2 * low) / total,
        omega = Math.sqrt(p.k * (1 / p.m1 + 1 / p.m2));
      const state = t => {
        const after = t >= p.cut,
          tau = Math.max(0, t - p.cut),
          q = after ? q0 * Math.cos(omega * tau) : q0,
          dq = after ? -q0 * omega * Math.sin(omega * tau) : 0,
          gap = L + q,
          cm = cm0 - 0.5 * p.g * tau * tau,
          vycm = -p.g * tau,
          y = cm + (p.m2 / total) * gap,
          y2 = cm - (p.m1 / total) * gap,
          vy = vycm + (p.m2 / total) * dq,
          vy2 = vycm - (p.m1 / total) * dq,
          aUpper = after ? -p.g - (p.k * q) / p.m1 : 0,
          aLower = after ? -p.g + (p.k * q) / p.m2 : 0,
          wireUpper = H - 0.5 * p.g * tau * tau,
          wireLower = low - 0.5 * p.g * tau * tau,
          wireV = -p.g * tau,
          wireTension = after ? 0 : p.m2 * p.g,
          K = 0.5 * p.m1 * vy * vy + 0.5 * p.m2 * vy2 * vy2,
          U = p.g * (p.m1 * y + p.m2 * y2) + 0.5 * p.k * q * q;
        return {
          x: -2.5,
          y,
          z: 0,
          x2: -2.5,
          y2,
          z2: 0,
          vx: 0,
          vy,
          vy2,
          fy: p.m1 * aUpper,
          fy2: p.m2 * aLower,
          aUpper,
          aLower,
          extension: q,
          springForce: p.k * q,
          wireUpper,
          wireLower,
          wireV,
          wireAcceleration: after ? -p.g : 0,
          wireTension,
          support: after ? 0 : total * p.g,
          comY: cm,
          comVy: vycm,
          comAcceleration: after ? -p.g : 0,
          K,
          U,
          E: K + U,
          wireEnergy: 0.5 * total * wireV * wireV + p.g * (p.m1 * wireUpper + p.m2 * wireLower),
          cutState: +after
        };
      };
      let duration = p.cut + Math.sqrt((2 * (low - 0.35)) / p.g),
        reason = '細線組下塊接近地面';
      for (let j = 1; j <= 1200; j++) {
        const t = p.cut + ((duration - p.cut) * j) / 1200,
          s = state(t);
        if (Math.min(s.y - 0.35, s.y2 - 0.35, s.y - s.y2 - 0.8) <= 0) {
          let lo = p.cut + ((duration - p.cut) * (j - 1)) / 1200,
            hi = t;
          for (let k = 0; k < 45; k++) {
            const mid = (lo + hi) / 2,
              q = state(mid);
            if (Math.min(q.y - 0.35, q.y2 - 0.35, q.y - q.y2 - 0.8) > 0) lo = mid;
            else hi = mid;
          }
          duration = (lo + hi) / 2;
          reason = s.y - s.y2 <= 0.8 ? '彈簧組兩塊接近' : '彈簧組木塊接近地面';
          break;
        }
      }
      return trajectory(duration, state, {
        initialTop: H,
        initialBottom: low,
        ceiling: H + 2,
        cutTime: p.cut,
        events: [
          { t: 0, label: '兩組靜止平衡' },
          { t: p.cut, label: '同時剪斷上方支撐線' },
          { t: duration, label: reason + ' · 碰撞前停止' }
        ],
        endLabel: reason + '，兩組比較停止',
        bounds: { min: [-4, 0, -1], max: [4, H + 3, 1] }
      });
    },
    'models/spring-wire-cut.js'
  );
  M.defs.find(d => d.id === 'spring-wire-cut').plotMetrics = [
    metric('springForce', '彈簧力（伸長正）', 'N'),
    metric('wireAcceleration', '細線組加速度 ↑', 'm/s²'),
    metric('comAcceleration', '彈簧組質心加速度 ↑', 'm/s²'),
    metric('E', '彈簧組機械能', 'J'),
    metric('wireEnergy', '細線組機械能', 'J')
  ];
  M.helpers.near(
    'spring-wire-cut',
    { yaw: -0.16, pitch: 0.12 },
    (p, sim) => ({
      displayPoint: s => [-2.5, s.y, 0.45],
      bounds: { min: [-4.4, -0.2, -0.8], max: [12.6, sim.ceiling + 0.8, 0.8] }
    }),
    '剪線後，看連接兩組質心的紫色虛線：它一直保持水平嗎？這代表什麼？'
  );
})(typeof module !== 'undefined' && module.exports ? require('../mechanics-models.js') : globalThis.Mechanics);
