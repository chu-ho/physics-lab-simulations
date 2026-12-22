/* Two independent unilateral spring contacts, exact ballistic and harmonic phases. */
(function (M) {
  'use strict';
  const { P, M: metric, trajectory } = M.helpers;
  M.register(
    'falling-spring',
    '落下物體壓彈簧',
    '振動',
    'falling-spring',
    [
      P('m1', '左木塊質量', 0.5, 5, 0.5, 1, 'kg'),
      P('m2', '右木塊質量', 0.5, 5, 0.5, 2, 'kg'),
      P('k', '兩組彈簧常數', 10, 100, 5, 40, 'N/m'),
      P('h', '距彈簧頂釋放高度', 0.2, 3, 0.1, 1.5, 'm'),
      P('g', '重力加速度', 1, 15, 0.1, 9.8, 'm/s²')
    ],
    [
      metric('compression', '左彈簧壓縮量', 'm'),
      metric('compression2', '右彈簧壓縮量', 'm'),
      metric('E', '兩組總機械能', 'J')
    ],
    '接觸前v=√(2gh)；接觸中δ=(mg/k)(1−cosωτ)+(v/ω)sinωτ，ω=√(k/m)；δ最大=mg/k+√[(mg/k)²+2mgh/k]',
    '兩組獨立木塊由靜止同時釋放，各自壓縮無質量、固定底端的理想彈簧。彈簧只在壓縮時向上推，恢復自然長時木塊分離，之後拋上並再次落下；無阻尼或碰撞耗能，所以週期重複且每次回到初始高度。兩組k與釋放高度相同，質量可不同。y是木塊中心高度，方塊半高示意0.35m，接觸高度=彈簧自然長+0.35m。自然長自動取兩組最大壓縮量+0.8m以上，確保不壓到底，不模擬線圈互撞。忽略彈簧質量與有限傳播。按播放等同剪斷支撐；不包含尚未釋放的靜置時間。觀察3個較慢週期，圖表與CSV可比較兩組力與能量。原站兩組隱藏參數仍需互動對照。',
    [
      '先預測：1 kg 與 2 kg 木塊由同高落到相同彈簧，誰壓得深？最大壓縮量會差 2 倍嗎？播放比較兩個壓縮量。',
      '木塊離開彈簧後，為什麼回到相同的釋放高度？'
    ],
    p => {
      const tf = Math.sqrt((2 * p.h) / p.g),
        v = p.g * tf,
        make = m => {
          const w = Math.sqrt(p.k / m),
            d = (m * p.g) / p.k,
            b = v / w,
            theta = Math.atan2(v, d * w),
            tc = (2 * Math.PI - 2 * theta) / w,
            tmax = (Math.PI - theta) / w;
          return { m, w, d, b, tc, tmax, period: tc + 2 * tf, max: d + Math.hypot(d, b) };
        },
        A = make(p.m1),
        B = make(p.m2),
        L = Math.max(3, A.max + 0.8, B.max + 0.8),
        yc = L + 0.35,
        duration = 3 * Math.max(A.period, B.period),
        events = [{ t: 0, label: '剪斷支撐，兩木塊同時由靜止落下' }];
      for (const [name, a] of [
        ['左', A],
        ['右', B]
      ])
        for (let j = 0; j <= Math.ceil(duration / a.period); j++) {
          const start = tf + j * a.period;
          for (const [dt, label] of [
            [0, '接觸彈簧'],
            [a.tmax, '最大壓縮'],
            [a.tc, '彈簧恢復原長、木塊分離'],
            [a.tc + tf, '回到原始高度']
          ])
            if (start + dt <= duration) events.push({ t: start + dt, label: name + '：' + label });
        }
      events.sort((a, b) => a.t - b.t);
      const one = (t, a) => {
        let y,
          vy,
          compression = 0,
          phase = 0;
        if (t < tf) {
          y = yc + p.h - 0.5 * p.g * t * t;
          vy = -p.g * t;
        } else {
          const local = (t - tf) % a.period;
          if (local < a.tc) {
            const th = a.w * local;
            compression = Math.max(0, a.d * (1 - Math.cos(th)) + a.b * Math.sin(th));
            const down = a.d * a.w * Math.sin(th) + v * Math.cos(th);
            y = yc - compression;
            vy = -down;
            phase = 1;
          } else {
            const u = local - a.tc;
            y = yc + v * u - 0.5 * p.g * u * u;
            vy = v - p.g * u;
          }
        }
        const springForce = p.k * compression,
          acc = springForce / a.m - p.g,
          K = 0.5 * a.m * vy * vy,
          U = a.m * p.g * y + 0.5 * p.k * compression * compression;
        return { y, vy, compression, springForce, acc, K, U, E: K + U, phase };
      };
      return trajectory(
        duration,
        t => {
          const a = one(t, A),
            b = one(t, B);
          return {
            x: -2.5,
            y: a.y,
            z: 0,
            vx: 0,
            vy: a.vy,
            fy: p.m1 * a.acc,
            x2: 2.5,
            y2: b.y,
            z2: 0,
            vy2: b.vy,
            fy2: p.m2 * b.acc,
            compression: a.compression,
            compression2: b.compression,
            springForce: a.springForce,
            springForce2: b.springForce,
            acceleration: a.acc,
            acceleration2: b.acc,
            K: a.K + b.K,
            U: a.U + b.U,
            E: a.E + b.E,
            E1: a.E,
            E2: b.E,
            phase: a.phase,
            phase2: b.phase
          };
        },
        {
          springLength: L,
          contactHeight: yc,
          initialHeight: yc + p.h,
          firstContact: tf,
          cycles: [A, B],
          events,
          endLabel: '觀察結束；理想無耗散系統繼續反覆彈跳',
          bounds: { min: [-4, 0, -1], max: [4, yc + p.h + 2, 1] }
        }
      );
    },
    'models/falling-spring.js'
  );
  M.defs.find(d => d.id === 'falling-spring').plotMetrics = [
    metric('springForce', '左彈簧力', 'N'),
    metric('springForce2', '右彈簧力', 'N'),
    metric('acceleration', '左木塊加速度 ↑', 'm/s²'),
    metric('acceleration2', '右木塊加速度 ↑', 'm/s²'),
    metric('E1', '左組機械能', 'J'),
    metric('E2', '右組機械能', 'J')
  ];
  M.helpers.near(
    'falling-spring',
    { yaw: -0.16, pitch: 0.14 },
    (p, sim) => ({
      displayPoint: s => [-2.5, s.y, 0.5],
      bounds: { min: [-4, -0.3, -0.9], max: [12.8, sim.initialHeight + 1.4, 0.9] }
    }),
    '圖上速率曲線的最高點在哪個壓縮量？那時彈簧力和重力的長度有什麼關係？'
  );
})(typeof module !== 'undefined' && module.exports ? require('../mechanics-models.js') : globalThis.Mechanics);
