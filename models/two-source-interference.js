/* Equal-amplitude radial phase-wave teaching model; not a finite-energy water PDE solution. */
(function (M) {
  'use strict';
  const { P, M: metric, trajectory } = M.helpers;
  M.register(
    'two-source-interference',
    '雙點波源干涉',
    '波動',
    'two-source-interference',
    [
      P('A', '各源振幅', 0.05, 0.5, 0.05, 0.2, 'm'),
      P('separation', '波源間距', 1, 8, 0.5, 4, 'm'),
      P('lambda', '波長', 1, 5, 0.25, 2, 'm'),
      P('c', '相位傳播速度', 0.5, 4, 0.25, 2, 'm/s'),
      P('phase', '源2相對源1初相位', 0, 360, 15, 0, '°'),
      P('trackX', '追蹤點 x', -6, 6, 0.25, 0, 'm'),
      P('trackZ', '追蹤點 z', -6, 6, 0.25, 3, 'm'),
      { ...P('nodes', '顯示永久節線', 0, 1, 1, 1), visual: true },
      { ...P('antinodes', '顯示腹線', 0, 1, 1, 0), visual: true },
      { ...P('fronts', '顯示等相位波前', 0, 1, 1, 0), visual: true },
      { ...P('sourceView', '波面：0合成／1源1／2源2', 0, 2, 1, 0), visual: true },
      { ...P('gain', '位移圖示倍率', 1, 5, 1, 2), visual: true }
    ],
    [
      metric('displacement', '追蹤點合成位移', 'm'),
      metric('envelope', '追蹤點振幅包絡', 'm'),
      metric('phaseDifference', '路徑與初相位總差', 'rad')
    ],
    'u=A sin(kr₁−ωt)+A sin(kr₂−ωt+φ)，B=2A|cos((k(r₂−r₁)+φ)/2)|',
    '等幅、同頻且已達穩態的徑向相位波示意。每個位置只上下振動；波面半徑方向傳播不是質點水平移動。本模型刻意不採球面1/r或柱面約1/√r衰減，因此可用永久節線與腹線比較路徑差；它不宣稱是精確水波方程解或有限功率點源，源附近也只作有限振幅示意。沒有波源剛啟動的波前或邊界反射。包絡是振幅而非瞬時波高；平方包絡只供相對干涉強弱，不作真實能流。初相位差採源2減源1。倍率與波面選擇只改圖形，讀值、CSV及追蹤質點仍是兩源合成的SI狀態。',
    [
      '先預測：兩源由同相改成反相（180°），中垂線是節線還是腹線？分別設定，把追蹤點放在中垂線上，比較振幅包絡。',
      '瞬間位移等於零是否一定在永久節線上？'
    ],
    p => {
      const k = (2 * Math.PI) / p.lambda,
        omega = k * p.c,
        phi = (p.phase * Math.PI) / 180,
        a = p.separation / 2,
        base = 2,
        period = p.lambda / p.c;
      const field = (x, z, t) => {
        const r1 = Math.hypot(x + a, z),
          r2 = Math.hypot(x - a, z),
          q1 = k * r1 - omega * t,
          q2 = k * r2 - omega * t + phi,
          delta = k * (r2 - r1) + phi,
          u1 = p.A * Math.sin(q1),
          u2 = p.A * Math.sin(q2);
        return {
          u: u1 + u2,
          u1,
          u2,
          ut: -omega * p.A * (Math.cos(q1) + Math.cos(q2)),
          utt: -omega * omega * (u1 + u2),
          envelope: 2 * p.A * Math.abs(Math.cos(delta / 2)),
          delta,
          r1,
          r2
        };
      };
      const loci = kind => {
        const lines = [];
        for (let n = -20; n <= 20; n++) {
          const target = (kind === 'node' ? 2 * n + 1 : 2 * n) * Math.PI,
            D = (target - phi) / k;
          if (Math.abs(D) > p.separation + 1e-8) continue;
          const pts = [];
          if (Math.abs(Math.abs(D) - p.separation) < 1e-8) {
            for (let j = 0; j <= 50; j++) {
              const x = D > 0 ? -7 + ((7 - a) * j) / 50 : a + ((7 - a) * j) / 50;
              pts.push([x, base + 0.035, 0]);
            }
            lines.push({ target, D, ray: true, points: pts });
            continue;
          }
          for (let j = 0; j <= 100; j++) {
            const z = -7 + (14 * j) / 100,
              x = (-D / 2) * Math.sqrt(1 + (z * z) / (a * a - (D * D) / 4));
            if (Math.abs(x) <= 7) pts.push([x, base + 0.035, z]);
          }
          if (pts.length > 1) lines.push({ target, D, points: pts });
        }
        return lines;
      };
      return trajectory(
        4 * period,
        t => {
          const q = field(p.trackX, p.trackZ, t);
          return {
            x: p.trackX,
            y: base + q.u,
            z: p.trackZ,
            vx: 0,
            vy: q.ut,
            vz: 0,
            fx: 0,
            fy: 0,
            fz: 0,
            displacement: q.u,
            envelope: q.envelope,
            phaseDifference: q.delta,
            particleAcceleration: q.utt,
            relativeIntensity: (q.envelope * q.envelope) / (4 * p.A * p.A),
            source1: q.u1,
            source2: q.u2
          };
        },
        {
          field,
          base,
          period,
          k,
          omega,
          sources: [
            [-a, base, 0],
            [a, base, 0]
          ],
          nodeLines: loci('node'),
          antinodeLines: loci('antinode'),
          displayPoint: (s, parameters) => [s.x, base + (s.y - base) * parameters.gain, s.z],
          hideGrid: () => true,
          bounds: { min: [-7, base - 10 * p.A - 0.2, -7], max: [7, base + 10 * p.A + 1.3, 7] },
          scaleNote: '等幅徑向相位波，無幾何衰減；位移依倍率示意放大。節腹線投影於平衡平面，源附近非精確水波解。',
          events: [
            { t: 0, label: '同頻穩態雙波源；以路徑差與初相位共同決定干涉' },
            { t: period, label: '一週期：各點回到相同振動狀態' }
          ],
          endLabel: '四週期觀察完成'
        }
      );
    },
    'models/two-source-interference.js'
  );
  M.defs.find(d => d.id === 'two-source-interference').plotMetrics = [
    metric('source1', '源1位移', 'm'),
    metric('source2', '源2位移', 'm'),
    metric('particleAcceleration', '追蹤點加速度', 'm/s²'),
    metric('relativeIntensity', '平方包絡／最大值', '')
  ];
  M.helpers.near(
    'two-source-interference',
    { yaw: -0.45, pitch: 0.5 },
    (p, sim) => {
      const boardY = sim.base + 2.8;
      return {
        boardY,
        // 倍率開到 5、兩波峰相加時的波面也要在取景範圍內。
        bounds: { min: [-7.2, sim.base - 10 * p.A - 0.2, -7], max: [7.2, boardY + 5, 7] },
        dragHandles: [
          {
            hit: [p.trackX, sim.base, p.trackZ],
            plane: { point: [0, sim.base, 0], normal: [0, 1, 0] },
            toParams: q => ({ trackX: q[0], trackZ: q[2] })
          }
        ]
      };
    },
    '拖曳探針沿著虛線（節線）走：兩段路程都在變，波程差的零頭卻一直是多少？改走亮帶中央再讀一次。'
  );
})(typeof module !== 'undefined' && module.exports ? require('../mechanics-models.js') : globalThis.Mechanics);
