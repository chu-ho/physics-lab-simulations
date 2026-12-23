/* Event-driven ballistic flights with perfectly rough elastic tangential reflection. */
(function (M) {
  'use strict';
  const { P, M: metric, trajectory } = M.helpers;
  M.register(
    'rough-bounce',
    '桌下彈跳球：平動與自轉',
    '能量與動量',
    'rough-bounce',
    [
      P('m', '球質量', 0.5, 3, 0.5, 1, 'kg'),
      P('H', '地面與桌底間距', 2, 6, 0.5, 4, 'm'),
      P('fraction', '初始高度比例', 0.2, 0.9, 0.1, 0.8),
      P('vx', '初始水平速度', -4, 4, 0.5, -2, 'm/s'),
      P('down', '初始向下速度', 0, 6, 0.5, 4, 'm/s'),
      P('spin', '初始自轉（+z）', -20, 20, 1, 0, 'rad/s'),
      P('rough', '表面：0光滑／1理想粗糙彈性', 0, 1, 1, 1),
      P('e', '法向恢復係數', 0.5, 1, 0.05, 1),
      P('g', '重力加速度', 1, 15, 0.1, 9.8, 'm/s²')
    ],
    [metric('vx', '水平速度', 'm/s'), metric('spin', '自轉角速度', 'rad/s'), metric('hits', '碰撞次數', '次')],
    '接觸切向速度uₜ=vₓ+nRω；Jₜ=−2uₜ/(1/m+R²/I)，ω′=ω+nRJₜ/I；vᵧ′=−evᵧ',
    '半徑0.2m的均勻實心球，I=2mR²/5，在水平地面與平行桌底間運動；重力向下。表面視為無限平面，繪製的桌面僅涵蓋觀察範圍，不含桌緣與桌腳碰撞。飛行時無空氣阻力，自轉角速度固定。光滑表面無切向衝量；理想粗糙彈性表面把接觸點切向速度反向（切向恢復係數1），交換平動與自轉能而不耗散，並非普通庫侖滑動摩擦。n為朝球的表面法線y分量，地面+1、桌底−1。e<1僅耗散法向動能，e=1全程機械能守恆。碰撞由拋物線精確求時，姿態與位置連續、速度採碰後值；衝量不畫成有限連續力。最多8秒／64次事件；密集碰撞間隔小於0.1微秒時停止於最後已解狀態，不以穿透或無限迴圈處理。原站初始發射配置仍待對照。',
    [
      '先預測：初始自轉 10 rad/s，光滑與粗糙表面哪一個會改變水平速度？切換表面各播放一次，比較水平速度與自轉角速度。',
      '球碰地面與桌底時，相同的自轉為什麼會產生不同水平反彈？'
    ],
    p => {
      const R = 0.2,
        I = 0.4 * p.m * R * R,
        initial = {
          t: 0,
          x: 3,
          y: R + p.fraction * (p.H - 2 * R),
          vx: p.vx,
          vy: -p.down,
          spin: p.spin,
          theta: 0,
          hits: 0,
          loss: 0,
          surface: 0,
          Jt: 0,
          Jn: 0
        },
        phases = [initial],
        collisions = [];
      let a = initial,
        duration = 8,
        capped = false;
      while (a.t < duration) {
        const floor = (a.vy + Math.sqrt(Math.max(0, a.vy * a.vy + 2 * p.g * (a.y - R)))) / p.g;
        let dt = floor,
          n = 1;
        const disc = a.vy * a.vy - 2 * p.g * (p.H - R - a.y);
        if (a.vy > 0 && disc > 1e-10) {
          const top = (a.vy - Math.sqrt(disc)) / p.g;
          if (top > 1e-8 && top < dt) {
            dt = top;
            n = -1;
          }
        }
        if (a.t + dt > duration) break;
        if (dt < 1e-7 || collisions.length >= 64) {
          duration = a.t;
          capped = true;
          break;
        }
        const vy = a.vy - p.g * dt,
          vt = a.vx + n * R * a.spin,
          Jt = p.rough ? (-2 * vt) / (1 / p.m + (R * R) / I) : 0,
          Jn = -(1 + p.e) * p.m * vy,
          time = a.t + dt,
          b = {
            t: time,
            x: a.x + a.vx * dt,
            y: n === 1 ? R : p.H - R,
            vx: a.vx + Jt / p.m,
            vy: -p.e * vy,
            spin: a.spin + (n * R * Jt) / I,
            theta: a.theta + a.spin * dt,
            hits: a.hits + 1,
            loss: a.loss + 0.5 * p.m * (1 - p.e * p.e) * vy * vy,
            surface: n,
            Jt,
            Jn
          };
        collisions.push({ t: time, n, before: { ...a, t: time, x: b.x, y: b.y, vy, theta: b.theta }, after: b });
        phases.push(b);
        a = b;
      }
      const sample = t => {
        let lo = 0,
          hi = phases.length;
        while (lo + 1 < hi) {
          const mid = (lo + hi) >> 1;
          if (phases[mid].t <= t) lo = mid;
          else hi = mid;
        }
        const a = phases[lo],
          dt = t - a.t,
          x = a.x + a.vx * dt,
          y = a.y + a.vy * dt - 0.5 * p.g * dt * dt,
          vy = a.vy - p.g * dt,
          Ktranslation = 0.5 * p.m * (a.vx * a.vx + vy * vy),
          Krotation = 0.5 * I * a.spin * a.spin,
          U = p.m * p.g * y;
        return {
          x,
          y,
          z: 0,
          vx: a.vx,
          vy,
          fy: -p.m * p.g,
          spin: a.spin,
          theta: a.theta + a.spin * dt,
          hits: a.hits,
          loss: a.loss,
          Ktranslation,
          Krotation,
          K: Ktranslation + Krotation,
          U,
          E: Ktranslation + Krotation + U,
          energyAccount: Ktranslation + Krotation + U + a.loss,
          Jt: a.Jt,
          Jn: a.Jn,
          surface: a.surface,
          impactAge: a.hits ? t - a.t : -1
        };
      };
      const xs = [...phases.map(a => a.x), sample(duration).x],
        xmin = Math.min(...xs) - 2,
        xmax = Math.max(...xs) + 2;
      return trajectory(duration, sample, {
        radius: R,
        inertia: I,
        collisions,
        xmin,
        xmax,
        events: [
          { t: 0, label: '球開始在桌下飛行' },
          ...collisions.map(c => ({
            t: c.t,
            label: (c.n === 1 ? '地面' : '桌底') + '碰撞 · Jₜ=' + c.after.Jt.toFixed(3) + ' N·s'
          }))
        ],
        endLabel: capped ? '密集接觸／事件上限：停在最後已解碰撞' : '8秒觀察結束',
        bounds: { min: [xmin, 0, -1.5], max: [xmax, p.H + 1, 1.5] }
      });
    },
    'models/rough-bounce.js'
  );
  M.defs.find(d => d.id === 'rough-bounce').plotMetrics = [
    metric('Ktranslation', '平動動能', 'J'),
    metric('Krotation', '轉動動能', 'J'),
    metric('E', '機械能', 'J'),
    metric('loss', '法向碰撞耗能', 'J'),
    metric('energyAccount', '機械能＋耗能', 'J')
  ];
  M.helpers.near(
    'rough-bounce',
    { yaw: -0.14, pitch: 0.12 },
    (p, sim) => {
      const u = Math.max(1, p.H / 4.5);
      return {
        displayPoint: s => [s.x, s.y, 0],
        bounds: { min: [sim.xmin, -0.5, -1.5], max: [sim.xmax + 8.8 * u, Math.max(p.H + 0.9, 5.6 * u), 1.5] }
      };
    },
    '比較長條：每次碰撞前後，水平速度和自轉各改變多少？哪一個組合的長度沒有變？'
  );
})(typeof module !== 'undefined' && module.exports ? require('../mechanics-models.js') : globalThis.Mechanics);
