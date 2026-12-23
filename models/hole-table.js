/* Central tabletop motion coupled to a hanging mass by one taut string. */
(function (M) {
  'use strict';
  const { P, M: metric, trajectory } = M.helpers;
  M.register(
    'hole-table',
    '桌子上有洞：懸掛重物',
    '動力學',
    'hole-table',
    [
      P('m', '桌面球質量', 0.5, 5, 0.5, 1, 'kg'),
      P('M', '懸掛物質量', 0.5, 5, 0.5, 1, 'kg'),
      P('r0', '初始半徑', 1, 5, 0.25, 3, 'm'),
      P('v', '初始切向速度', 0, 8, 0.25, 5, 'm/s'),
      P('u', '初始徑向速度（外正）', -2, 2, 0.25, 0, 'm/s'),
      P('g', '重力加速度', 1, 15, 0.1, 9.8, 'm/s²')
    ],
    [
      metric('radius', '桌面球半徑', 'm'),
      metric('angularMomentum', '垂直軸角動量', 'kg·m²/s'),
      metric('tension', '繩張力', 'N')
    ],
    '(m+M)r̈ = mℓ²/r³ − Mg；ℓ=r₀v₀；φ̇=ℓ/r²；T=M(g+r̈)',
    '光滑水平桌面與無摩擦孔；桌面質點m、懸掛物M由無質量不可伸長的8m繩連接。孔高8m，懸掛物高度為r，向上速度等於ṙ；桌面球角動量mℓ守恆。懸掛物僅沿鉛直導向，桌面球限制在水平面，忽略繩在孔邊彎曲的質量與阻力。平面半徑0.6m／6.5m是裝置安全界線，抵達前停止並保留速度，不推演孔口碰撞或落桌。最多10秒。桌面畫成透明骨架便於看見懸掛物；所有物體是質點示意。原站手拉與敲擊模式尚未加入。',
    [
      '先預測：兩物都是 1 kg、半徑 3 m，初始切向速度多少能讓懸掛物不升不降？調整切向速度並播放，看桌面球半徑是否維持不變。',
      '半徑縮小時角速度如何改變？系統機械能與角動量是否都守恆？'
    ],
    p => {
      const ell = p.r0 * p.v,
        step = 0.002,
        rows = [[0, p.r0, p.u, 0]],
        f = s => [
          s[1],
          ((p.m * ell * ell) / Math.pow(Math.max(0.1, s[0]), 3) - p.M * p.g) / (p.m + p.M),
          ell / Math.pow(Math.max(0.1, s[0]), 2)
        ],
        rk = (s, h) => {
          const a = f(s),
            b = f(s.map((v, j) => v + (h * a[j]) / 2)),
            c = f(s.map((v, j) => v + (h * b[j]) / 2)),
            d = f(s.map((v, j) => v + h * c[j]));
          return s.map((v, j) => v + (h * (a[j] + 2 * b[j] + 2 * c[j] + d[j])) / 6);
        };
      let duration = 10,
        endLabel = '10秒觀察結束';
      for (let j = 0; j < 5000; j++) {
        const a = rows.at(-1),
          b = rk(a.slice(1), step);
        if (b[0] <= 0.6 || b[0] >= 6.5) {
          const bound = b[0] <= 0.6 ? 0.6 : 6.5;
          let l = 0,
            h = step;
          for (let k = 0; k < 40; k++) {
            const mid = (l + h) / 2,
              r = rk(a.slice(1), mid)[0];
            if (bound === 0.6 ? r > bound : r < bound) l = mid;
            else h = mid;
          }
          const dt = (l + h) / 2,
            s = rk(a.slice(1), dt);
          s[0] = bound;
          duration = a[0] + dt;
          rows.push([duration, ...s]);
          endLabel = '抵達半徑 ' + bound + 'm 裝置界線，碰撞前停止';
          break;
        }
        rows.push([a[0] + step, ...b]);
      }
      return trajectory(
        duration,
        t => {
          let lo = 0,
            hi = rows.length - 1;
          while (hi - lo > 1) {
            const mid = (lo + hi) >> 1;
            if (rows[mid][0] <= t) lo = mid;
            else hi = mid;
          }
          const a = rows[lo],
            [r, u, phi] = rk(a.slice(1), Math.max(0, t - a[0])),
            c = Math.cos(phi),
            sn = Math.sin(phi),
            w = ell / (r * r),
            dd = f([r, u, phi])[1],
            T = p.M * (p.g + dd),
            K = 0.5 * (p.m + p.M) * u * u + (0.5 * p.m * ell * ell) / (r * r),
            U = p.M * p.g * r;
          return {
            x: r * c,
            y: 8,
            z: r * sn,
            vx: u * c - r * w * sn,
            vz: u * sn + r * w * c,
            fx: -T * c,
            fz: -T * sn,
            x2: 0,
            y2: r,
            z2: 0,
            vx2: 0,
            vy2: u,
            vz2: 0,
            fy2: T - p.M * p.g,
            radius: r,
            rdot: u,
            rddot: dd,
            omega: w,
            angularMomentum: p.m * ell,
            tension: T,
            K,
            U,
            E: K + U,
            ropeLength: r + (8 - r)
          };
        },
        {
          bounds: { min: [-7, 0, -7], max: [7, 9, 7] },
          events: [
            { t: 0, label: '懸掛重物與桌面球耦合運動' },
            { t: duration, label: endLabel }
          ],
          endLabel
        }
      );
    },
    'models/hole-table.js'
  );
  M.defs.find(d => d.id === 'hole-table').plotMetrics = [
    metric('K', '總動能', 'J'),
    metric('U', '懸掛重物位能', 'J'),
    metric('E', '系統機械能', 'J'),
    metric('omega', '桌面角速度', 'rad/s'),
    metric('rdot', '徑向速度', 'm/s')
  ];
  M.helpers.near(
    'hole-table',
    { yaw: -0.2, pitch: 0.26 },
    () => ({ bounds: { min: [-7.4, -0.3, -7], max: [17, 10, 7] }, displayPoint: s => [s.x, 8.25, s.z] }),
    '右圖的紅點在哪兩個半徑之間來回？把切向速度調到讓紅點停在曲線谷底，軌道變成什麼形狀？'
  );
})(typeof module !== 'undefined' && module.exports ? require('../mechanics-models.js') : globalThis.Mechanics);
