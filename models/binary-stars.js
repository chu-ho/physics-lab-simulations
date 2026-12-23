/* Exact two-body elliptic solution in an optionally translating COM frame. */
(function (M) {
  'use strict';
  const { P, M: metric, trajectory } = M.helpers;
  M.register(
    'binary-stars',
    '雙星互繞與總機械能',
    '萬有引力',
    'binary-stars',
    [
      P('mass', '主星質量', 2, 20, 1, 10, 'kg'),
      P('logRatio', '質量比 m/M=10^此值', -3, 0, 0.1, -0.7),
      P('a', '相對軌道半長軸', 4, 10, 0.5, 6, 'm'),
      P('q', '近日／遠日距離比', 0.1, 1, 0.05, 0.35),
      P('G', '教學重力常數', 3, 20, 1, 5, 'm³/(kg·s²)'),
      P('drift', '質心 x 速度', -1, 1, 0.1, 0, 'm/s'),
      { ...P('showCOM', '顯示共同質心', 0, 1, 1, 1), visual: true }
    ],
    [metric('separation', '兩星距離', 'm'), metric('energy', '總機械能', 'J'), metric('period', '互繞週期', 's')],
    'T=2π√[a³/G(M+m)]；r₁=Rcm−m r/(M+m)；r₂=Rcm+M r/(M+m)；Ecm=−GMm/(2a)',
    '兩顆質點只受彼此的平方反比引力，無第三天體；使用克卜勒方程的橢圓精確解，從遠日點開始，觀察2個週期。a是兩星相對分離向量軌道的半長軸，不是單一星相對質心的半長軸。質量比以10的指數調整，可涵蓋0.001到1。近日／遠日距離比q對應偏心率(1−q)/(1+q)。總機械能包含質心平移動能；另可在圖表看質心系能量與總動量。教學尺度採SI，G可調，不代表真實恆星尺度。星體半徑僅供辨識，不參與碰撞；不處理接觸、潮汐或相對論。',
    [
      '先預測：質心 x 速度由 0 改成 1，互繞週期和總機械能哪一個會改變？分別播放，比較兩個讀數。',
      '兩星到共同質心的距離和質量比有什麼關係？'
    ],
    p => {
      const mass1 = p.mass,
        mass2 = mass1 * Math.pow(10, p.logRatio),
        total = mass1 + mass2,
        mu = (mass1 * mass2) / total,
        e = (1 - p.q) / (1 + p.q),
        n = Math.sqrt((p.G * total) / (p.a * p.a * p.a)),
        period = (2 * Math.PI) / n;
      return trajectory(
        2 * period,
        t => {
          const mean = Math.PI + n * t;
          let E = mean;
          for (let j = 0; j < 16; j++) {
            const delta = (E - e * Math.sin(E) - mean) / (1 - e * Math.cos(E));
            E -= delta;
            if (Math.abs(delta) < 1e-13) break;
          }
          const c = Math.cos(E),
            sn = Math.sin(E),
            root = Math.sqrt(1 - e * e),
            rate = n / (1 - e * c),
            rx = p.a * (e - c),
            rz = -p.a * root * sn,
            ux = p.a * sn * rate,
            uz = -p.a * root * c * rate,
            r = Math.hypot(rx, rz),
            cm = p.drift * t,
            x = cm - (mass2 / total) * rx,
            z = (-mass2 / total) * rz,
            x2 = cm + (mass1 / total) * rx,
            z2 = (mass1 / total) * rz,
            vx = p.drift - (mass2 / total) * ux,
            vz = (-mass2 / total) * uz,
            vx2 = p.drift + (mass1 / total) * ux,
            vz2 = (mass1 / total) * uz,
            K = 0.5 * mass1 * (vx * vx + vz * vz) + 0.5 * mass2 * (vx2 * vx2 + vz2 * vz2),
            U = (-p.G * mass1 * mass2) / r,
            F = (p.G * mass1 * mass2) / (r * r * r);
          return {
            x,
            y: 1,
            z,
            x2,
            y2: 1,
            z2,
            vx,
            vz,
            vx2,
            vz2,
            fx: F * rx,
            fz: F * rz,
            fx2: -F * rx,
            fz2: -F * rz,
            comX: cm,
            comZ: 0,
            comV: p.drift,
            separation: r,
            period,
            K,
            U,
            energy: K + U,
            energyCOM: K + U - 0.5 * total * p.drift * p.drift,
            momentumX: mass1 * vx + mass2 * vx2,
            momentumZ: mass1 * vz + mass2 * vz2,
            angularCOM: mu * (rx * uz - rz * ux),
            relativeX: rx,
            relativeZ: rz
          };
        },
        {
          mass1,
          mass2,
          eccentricity: e,
          events: [
            { t: 0, label: '遠日點出發' },
            { t: period / 2, label: '近日點' },
            { t: period, label: '完成一週' },
            { t: 2 * period, label: '完成兩週' }
          ],
          endLabel: '兩週觀察結束；可回放比較近日與遠日狀態'
        }
      );
    },
    'models/binary-stars.js'
  );
  M.defs.find(d => d.id === 'binary-stars').plotMetrics = [
    metric('K', '兩星總動能', 'J'),
    metric('U', '重力位能', 'J'),
    metric('energyCOM', '質心系機械能', 'J'),
    metric('momentumX', '總 x 動量', 'kg·m/s'),
    metric('angularCOM', '相對質心角動量（平面正向）', 'kg·m²/s')
  ];
  M.helpers.near(
    'binary-stars',
    { yaw: -0.1, pitch: 0.62 },
    (p, sim) => {
      let hi = 0,
        lo = 0,
        z = 0;
      for (let i = 0; i <= 120; i++) {
        const s = sim.sample((sim.duration * i) / 120);
        hi = Math.max(hi, s.x, s.x2);
        lo = Math.min(lo, s.x, s.x2);
        z = Math.max(z, Math.abs(s.z), Math.abs(s.z2));
      }
      const u = Math.max(p.a / 6, (hi - lo) / 15),
        near = (p.a * 2 * p.q) / (1 + p.q),
        // 星體畫的半徑以質量立方根為準，並保證近日點時不會重疊
        k = Math.min(0.75 * u, (0.4 * near) / (1 + Math.cbrt(sim.mass2 / sim.mass1))),
        boardX = hi + 1.4 * u;
      return {
        u,
        boardX,
        radii: [k, Math.max(0.12 * u, k * Math.cbrt(sim.mass2 / sim.mass1))],
        bounds: { min: [lo - u, 1 - 2.2 * u, -z - 0.6 * u], max: [boardX + 8.6 * u, 1 + 3.8 * u, z + 0.6 * u] }
      };
    },
    '把質量比調成 1（指數 0）：質心在哪裡？右圖最下面兩條長條在近日點和遠日點還相等嗎？'
  );
})(typeof module !== 'undefined' && module.exports ? require('../mechanics-models.js') : globalThis.Mechanics);
