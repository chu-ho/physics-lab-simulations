/* A massless Atwood pulley suspended from a vertical spring, exact coupled coordinates. */
(function (M) {
  'use strict';
  const { P, M: metric, trajectory } = M.helpers;
  M.register(
    'spring-atwood',
    '彈簧阿特伍機：可動支點',
    '振動',
    'spring-atwood',
    [
      P('m1', '左側重物質量', 0.5, 5, 0.5, 3, 'kg'),
      P('m2', '右側重物質量', 0.5, 5, 0.5, 2, 'kg'),
      P('k', '支承彈簧常數', 5, 50, 1, 20, 'N/m'),
      P('ratio', '初始伸長／動態平衡伸長', 0, 2, 0.1, 1.3),
      P('d', '每側初始繩長（中心基準）', 3, 10, 0.5, 6, 'm'),
      P('u', '初始相對速度（左上正）', -1, 1, 0.1, 0, 'm/s'),
      P('g', '重力加速度', 1, 15, 0.1, 9.8, 'm/s²')
    ],
    [metric('extension', '支承彈簧伸長', 'm'), metric('tension', '每側繩張力', 'N'), metric('E', '總機械能', 'J')],
    'T=ke/2；ë+ω²e=g，ω²=(k/4)(1/m₁+1/m₂)；q̈=(ke/4)(1/m₁−1/m₂)；y₁=Y−d+q、y₂=Y−d−q',
    '上端固定的無質量彈簧支承整個無質量、無摩擦滑輪；兩重物由同一條不可伸長繩相連。Y為滑輪中心，e為支承彈簧伸長，q為左重物相對右重物的上移座標。無質量滑輪使ke=2T；兩側張力相同，不能把支承彈力直接當成每側張力。e平衡=4m₁m₂g/[k(m₁+m₂)]，它是阿特伍運動的動態平衡，不要求兩塊都靜止。初始滑輪速度零，相對速度可調；初始伸長0到2倍平衡伸長確保解析運動中e非負、T非負。彈簧自然長2m，支架高度自動留出空間。繩以質點中心定位，滑輪半徑只作繩段幾何；沒有滑輪慣量。任一重物接近滑輪1.1m或地面0.35m時精確停止，保留速度，不推演碰撞；最長12秒。',
    [
      '先預測：支承彈簧的力等於兩個重物的重量和，還是每側張力的兩倍？把初始伸長比例設成 1，比較彈簧伸長與每側繩張力。',
      '把初始伸長設成平衡值後，滑輪不升降，為什麼兩塊仍可能加速？'
    ],
    p => {
      const inv = 1 / p.m1 + 1 / p.m2,
        w2 = (p.k * inv) / 4,
        w = Math.sqrt(w2),
        eq = p.g / w2,
        D = (p.ratio - 1) * eq,
        B = (p.k * (1 / p.m1 - 1 / p.m2)) / 4,
        L = 2,
        maxE = 2 * eq,
        H = L + maxE + p.d + 3;
      const raw = t => {
        const e = eq + D * Math.cos(w * t),
          de = -D * w * Math.sin(w * t),
          dde = -D * w2 * Math.cos(w * t),
          q = p.u * t + 0.5 * B * eq * t * t + (B * D * (1 - Math.cos(w * t))) / w2,
          dq = p.u + B * eq * t + (B * D * Math.sin(w * t)) / w,
          Y = H - L - e,
          vyP = -de,
          y = Y - p.d + q,
          y2 = Y - p.d - q,
          vy = vyP + dq,
          vy2 = vyP - dq,
          T = (p.k * e) / 2,
          K = 0.5 * p.m1 * vy * vy + 0.5 * p.m2 * vy2 * vy2,
          U = p.m1 * p.g * y + p.m2 * p.g * y2 + 0.5 * p.k * e * e;
        return {
          x: -0.7,
          y,
          z: 0,
          vy,
          fy: T - p.m1 * p.g,
          x2: 0.7,
          y2,
          z2: 0,
          vy2,
          fy2: T - p.m2 * p.g,
          pulleyY: Y,
          pulleyV: vyP,
          pulleyAcceleration: -dde,
          extension: e,
          extensionV: de,
          relative: q,
          relativeV: dq,
          tension: T,
          supportForce: p.k * e,
          K,
          U,
          E: K + U,
          ropeLength: Y - y + (Y - y2) + Math.PI * 0.7,
          comY: (p.m1 * y + p.m2 * y2) / (p.m1 + p.m2),
          comV: (p.m1 * vy + p.m2 * vy2) / (p.m1 + p.m2)
        };
      };
      const gap = s => Math.min(s.y - 0.35, s.y2 - 0.35, p.d - Math.abs(s.relative) - 1.1);
      let duration = 12,
        endLabel = '12秒觀察結束';
      for (let j = 1; j <= 2400; j++) {
        const t = j / 200,
          s = raw(t);
        if (gap(s) <= 0) {
          let lo = (j - 1) / 200,
            hi = t;
          for (let k = 0; k < 45; k++) {
            const mid = (lo + hi) / 2;
            if (gap(raw(mid)) > 0) lo = mid;
            else hi = mid;
          }
          duration = (lo + hi) / 2;
          const stop = raw(duration);
          endLabel = Math.min(stop.y, stop.y2) <= 0.350001 ? '重物接近地面，碰撞前停止' : '重物接近滑輪，碰撞前停止';
          break;
        }
      }
      return trajectory(duration, raw, {
        ceiling: H,
        naturalLength: L,
        equilibriumExtension: eq,
        events: [
          { t: 0, label: '動態平衡伸長 ' + eq.toFixed(3) + ' m；由指定初值釋放' },
          { t: duration, label: endLabel }
        ],
        endLabel,
        bounds: { min: [-2, 0, -1], max: [2, H + 1, 1] }
      });
    },
    'models/spring-atwood.js'
  );
  M.defs.find(d => d.id === 'spring-atwood').plotMetrics = [
    metric('pulleyY', '滑輪高度', 'm'),
    metric('pulleyV', '滑輪速度 ↑', 'm/s'),
    metric('relative', '相對上移座標q', 'm'),
    metric('relativeV', '相對速度q̇', 'm/s'),
    metric('supportForce', '支承彈力', 'N'),
    metric('K', '兩重物動能', 'J'),
    metric('U', '重力＋彈性位能', 'J')
  ];
  M.helpers.near(
    'spring-atwood',
    { yaw: -0.16, pitch: 0.1 },
    (p, sim) => {
      const unit = Math.max(0.9, sim.ceiling / 12);
      return {
        ...M.helpers.withUnit(sim, unit),
        displayPoint: s => [s.x, s.y, 0.6],
        bounds: { min: [-4.4 * unit, -0.4, -0.8], max: [10.4 * unit, sim.ceiling + 0.7, 0.8] }
      };
    },
    '看長條：彈簧拉力和「兩重物重量和」哪一個大？兩塊質量相等且初始伸長比例為 1 時呢？'
  );
})(typeof module !== 'undefined' && module.exports ? require('../mechanics-models.js') : globalThis.Mechanics);
