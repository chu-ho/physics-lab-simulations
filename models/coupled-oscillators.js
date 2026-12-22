/* Mass-normalized exact normal modes for two wall-anchored coupled oscillators. */
(function (M) {
  'use strict';
  const { P, M: metric, trajectory } = M.helpers;
  M.register(
    'coupled-oscillators',
    '耦合振盪與能量交換',
    '振動',
    'coupled-oscillators',
    [
      P('m1', '左球質量', 0.5, 5, 0.5, 1, 'kg'),
      P('m2', '右球質量', 0.5, 5, 0.5, 1, 'kg'),
      P('k', '兩端固定彈簧常數', 1, 20, 1, 8, 'N/m'),
      P('kc', '中央耦合彈簧常數', 0, 10, 0.5, 1, 'N/m'),
      P('q1', '左球初始位移', -1, 1, 0.1, 1, 'm'),
      P('q2', '右球初始位移', -1, 1, 0.1, 0, 'm'),
      P('u1', '左球初始速度', -0.5, 0.5, 0.1, 0, 'm/s'),
      P('u2', '右球初始速度', -0.5, 0.5, 0.1, 0, 'm/s')
    ],
    [
      metric('energy1', '左側能量（含半耦合位能）', 'J'),
      metric('energy2', '右側能量（含半耦合位能）', 'J'),
      metric('E', '總機械能', 'J')
    ],
    'm₁q̈₁=−kq₁+k꜀(q₂−q₁)；m₂q̈₂=−kq₂−k꜀(q₂−q₁)；等質量ω同²=k/m、ω反²=(k+2k꜀)/m',
    '水平光滑面上兩球，各以彈簧連到固定端，中央另有一根耦合彈簧；三彈簧無質量、可拉可推，沒有阻尼。初始位移與速度可各自設定。使用質量正規化的兩個精確正常模態疊加，支援不同質量；等質量時q₂=q₁、初速相等為同相模態，q₂=−q₁、初速相反為反相模態。左右能量各分配半個耦合彈性位能，因此兩者和為總能，左側能量變率=k꜀(q₂−q₁)(v₁+v₂)/2。正常模態能量各自不變，左右能量可交換；固定端有外力，總動量不必守恆。平衡間距自動依模態最大振幅留空，不含碰撞。圖表可選左位移—右位移相圖；預設隱藏於3D視窗下方。觀察至少20秒、最多60秒。',
    [
      '先預測：只拉開左球，能量會全部跑到右球再回來嗎？播放比較左右兩側能量，再把中央耦合彈簧常數由 1 加到 4 看交換快慢。',
      '把兩球設成同相或反相初始條件，為什麼只剩單一正常頻率？'
    ],
    p => {
      const a = (p.k + p.kc) / p.m1,
        d = (p.k + p.kc) / p.m2,
        b = -p.kc / Math.sqrt(p.m1 * p.m2),
        disc = Math.hypot(a - d, 2 * b),
        hi = (a + d + disc) / 2,
        lo = (a * d - b * b) / hi,
        angle = 0.5 * Math.atan2(2 * b, a - d),
        h = [Math.cos(angle), Math.sin(angle)],
        l = [-h[1], h[0]],
        roots = [Math.sqrt(p.m1), Math.sqrt(p.m2)],
        Q = [roots[0] * p.q1, roots[1] * p.q2],
        V = [roots[0] * p.u1, roots[1] * p.u2],
        dot = (a, b) => a[0] * b[0] + a[1] * b[1],
        cl = dot(l, Q),
        ch = dot(h, Q),
        vl = dot(l, V),
        vh = dot(h, V),
        wl = Math.sqrt(lo),
        wh = Math.sqrt(hi),
        ampL = Math.hypot(cl, vl / wl),
        ampH = Math.hypot(ch, vh / wh),
        B = Math.max(
          (Math.abs(l[0]) * ampL + Math.abs(h[0]) * ampH) / roots[0],
          (Math.abs(l[1]) * ampL + Math.abs(h[1]) * ampH) / roots[1]
        ),
        center = B + 1,
        anchor = center + B + 2,
        duration = Math.min(60, Math.max(20, wh - wl > 1e-8 ? (2 * Math.PI) / (wh - wl) : 20));
      return trajectory(
        duration,
        t => {
          const zl = cl * Math.cos(wl * t) + (vl / wl) * Math.sin(wl * t),
            zh = ch * Math.cos(wh * t) + (vh / wh) * Math.sin(wh * t),
            dl = -cl * wl * Math.sin(wl * t) + vl * Math.cos(wl * t),
            dh = -ch * wh * Math.sin(wh * t) + vh * Math.cos(wh * t),
            q1 = (l[0] * zl + h[0] * zh) / roots[0],
            q2 = (l[1] * zl + h[1] * zh) / roots[1],
            v1 = (l[0] * dl + h[0] * dh) / roots[0],
            v2 = (l[1] * dl + h[1] * dh) / roots[1],
            delta = q2 - q1,
            Uc = 0.5 * p.kc * delta * delta,
            K1 = 0.5 * p.m1 * v1 * v1,
            K2 = 0.5 * p.m2 * v2 * v2,
            U1 = 0.5 * p.k * q1 * q1,
            U2 = 0.5 * p.k * q2 * q2,
            energy1 = K1 + U1 + Uc / 2,
            energy2 = K2 + U2 + Uc / 2;
          return {
            x: -center + q1,
            y: 0.5,
            z: 0,
            x2: center + q2,
            y2: 0.5,
            z2: 0,
            vx: v1,
            vx2: v2,
            fx: -p.k * q1 + p.kc * delta,
            fx2: -p.k * q2 - p.kc * delta,
            q1,
            q2,
            v1,
            v2,
            energy1,
            energy2,
            E: energy1 + energy2,
            K: K1 + K2,
            U: U1 + U2 + Uc,
            couplingEnergy: Uc,
            transferPower: 0.5 * p.kc * delta * (v1 + v2),
            lowCoordinate: zl,
            highCoordinate: zh,
            lowEnergy: 0.5 * (dl * dl + lo * zl * zl),
            highEnergy: 0.5 * (dh * dh + hi * zh * zh),
            omegaLow: wl,
            omegaHigh: wh
          };
        },
        {
          center,
          anchor,
          events: [{ t: 0, label: '獨立初始條件釋放；ω低=' + wl.toFixed(3) + '、ω高=' + wh.toFixed(3) + ' rad/s' }],
          phasePlot: { xKey: 'q1', yKey: 'q2', xLabel: '左球位移', yLabel: '右球位移', unit: 'm' },
          bounds: { min: [-anchor - 1, 0, -1], max: [anchor + 1, 2.5, 1] },
          endLabel: '觀察結束；理想系統持續振動'
        }
      );
    },
    'models/coupled-oscillators.js'
  );
  M.defs.find(d => d.id === 'coupled-oscillators').plotMetrics = [
    metric('q1', '左球位移', 'm'),
    metric('q2', '右球位移', 'm'),
    metric('lowEnergy', '低頻模態能量', 'J'),
    metric('highEnergy', '高頻模態能量', 'J'),
    metric('couplingEnergy', '耦合彈簧位能', 'J'),
    metric('transferPower', '流入左側功率', 'W')
  ];
  M.helpers.near(
    'coupled-oscillators',
    { yaw: -0.12, pitch: 0.16 },
    (p, sim) => {
      const unit = Math.max(0.8, sim.anchor / 6);
      return {
        ...M.helpers.withUnit(sim, unit),
        displayPoint: s => [s.x, 0.15 * unit, 0.6 * unit],
        bounds: { min: [-sim.anchor - 0.6 * unit, -1.3 * unit, -0.6], max: [sim.anchor + 0.6 * unit, 7.4 * unit, 0.6] }
      };
    },
    '左圖兩側能量忽大忽小時，右圖兩條模式曲線的擺幅有沒有改變？'
  );
})(typeof module !== 'undefined' && module.exports ? require('../mechanics-models.js') : globalThis.Mechanics);
