'use strict';
// 能量的形式與轉換：重物經繩繞在發電機轉軸上下落，發電機接燈泡。
// (mR² + I)ω˙ = mgR − (k²/R_L + b)ω，線性一階方程有解析解；各項能量以解析積分計算，總和恆等於 mgh。
(function (M) {
  const { P, M: metric, trajectory } = M.helpers;
  const g = 9.8,
    DRUM = 0.02, // 繞繩轉軸半徑（m）
    ROTOR = 1e-3, // 轉子轉動慣量（kg·m²）
    MAX_TIME = 180;
  // 1 − e^{−s}、s − (1 − e^{−s})、s − 2(1 − e^{−s}) + (1 − e^{−2s})/2，小 s 用級數避免相消
  const one = s => -Math.expm1(-s);
  const gTerm = s => (s < 1e-3 ? s * s * (0.5 - s / 6 + (s * s) / 24) : s - one(s));
  const fTerm = s => (s < 1e-3 ? s ** 3 * (1 / 3 - s / 4 + (7 * s * s) / 60) : s - 2 * one(s) + one(2 * s) / 2);
  function parts(p) {
    const m = p.m,
      J = m * DRUM * DRUM + ROTOR,
      cElec = p.RL > 0 ? (p.k * p.k) / p.RL : 0,
      cFric = p.b,
      c = cElec + cFric,
      drive = m * g * DRUM; // 重力力矩
    return { m, J, cElec, cFric, c, drive, tau: c > 0 ? J / c : Infinity, omegaT: c > 0 ? drive / c : Infinity };
  }
  // 時刻 t 的 θ、ω 與 ∫ω²dt
  function motion(c, t) {
    if (c.c === 0) {
      const a = c.drive / c.J;
      return { theta: 0.5 * a * t * t, omega: a * t, w2: (a * a * t ** 3) / 3 };
    }
    const s = t / c.tau;
    return { theta: c.omegaT * c.tau * gTerm(s), omega: c.omegaT * one(s), w2: c.omegaT * c.omegaT * c.tau * fTerm(s) };
  }
  // 重物落下 h 的時間（θ 單調遞增，二分法）
  function landingTime(c, h) {
    const target = h / DRUM;
    if (motion(c, MAX_TIME).theta < target) return null;
    let lo = 0,
      hi = MAX_TIME;
    for (let i = 0; i < 100; i++) {
      const mid = (lo + hi) / 2;
      if (motion(c, mid).theta < target) lo = mid;
      else hi = mid;
    }
    return (lo + hi) / 2;
  }
  function energies(p, c, t) {
    const q = motion(c, t),
      eta = p.eta / 100,
      v = q.omega * DRUM,
      elec = c.cElec * q.w2;
    return {
      ...q,
      v,
      drop: q.theta * DRUM,
      U: c.m * g * (p.h - q.theta * DRUM),
      Kt: 0.5 * c.m * v * v,
      Kr: 0.5 * ROTOR * q.omega * q.omega,
      Eelec: elec,
      Elight: eta * elec,
      Eheat: (1 - eta) * elec,
      Efric: c.cFric * q.w2
    };
  }
  M.register(
    'energy-forms',
    '能量的形式與轉換：落錘發電點亮燈泡',
    '能量與動量',
    'energy-forms',
    [
      P('m', '重物質量 m', 0.5, 5, 0.1, 2, 'kg'),
      P('h', '初始高度 h', 0.5, 3, 0.1, 2, 'm'),
      P('RL', '燈泡電阻 R', 1, 100, 1, 10, 'Ω'),
      P('k', '發電機常數 k（ε = kω）', 0, 0.6, 0.01, 0.3, 'V·s/rad'),
      P('b', '軸承摩擦係數 b（τ = bω）', 0, 0.01, 0.0005, 0.001, 'N·m·s'),
      P('eta', '燈泡發光效率', 1, 30, 1, 5, '%'),
      { ...P('bars', '顯示能量長條', 0, 1, 1, 1), visual: true }
    ],
    [
      metric('v', '重物速率 v', 'm/s'),
      metric('Pe', '燈泡電功率 P = ε²/R', 'W'),
      metric('Etotal', '各項能量總和', 'J')
    ],
    'mgh = ½mv² + ½Iω² + E電(光 + 熱) + E摩擦 · ε = kω、I = ε/R、τ電 = kI = (k²/R)ω · 終端速度 v_t = mgR²/(k²/R_L + b)',
    `質量 m 的重物以輕繩繞在半徑 ${DRUM * 100} cm 的轉軸上，轉軸與發電機轉子（轉動慣量 ${ROTOR * 1000}×10⁻³ kg·m²）一起轉動，繩不滑動、不伸長，g = ${g} m/s²。發電機反電動勢 ε = kω，接上電阻 R 的燈泡（忽略線圈電阻與電感、燈絲電阻隨溫度的變化），電流 I = ε/R，電磁制動力矩 kI = (k²/R)ω；軸承摩擦以黏滯型力矩 bω 表示。合起來 (mr² + I)ω˙ = mgr − (k²/R + b)ω，是線性方程，以解析式 ω = ω_t(1 − e^{−t/τ}) 計算，所以重物會趨近終端速度 v_t = mgr²/(k²/R + b)。燈泡電能 ∫ε²/R dt 與摩擦生熱 ∫bω² dt 也以解析積分求得，其中「發光效率」比例變成光、其餘為燈絲的熱（白熾燈約 5%）。重物觸地即結束；若 180 秒內未落地就停在 180 秒。k = 0 等於發電機開路（無負載），摩擦也為 0 時重物以 a = mgr²/(mr² + I) 等加速下落。`,
    [
      '燈泡電阻 R 調小（負載變重）時，重物下落變快還是變慢？預測後播放，並用 v_t 公式解釋。',
      '把 k 與摩擦都調成 0，重力位能最後變成哪些形式？轉子的轉動動能占多少？',
      '達到終端速度後，每秒減少的重力位能都跑到哪裡？比較燈泡功率與 mgv。'
    ],
    p => {
      const c = parts(p),
        tLand = landingTime(c, p.h),
        duration = tLand === null ? MAX_TIME : tLand,
        E0 = c.m * g * p.h,
        topY = 4.6,
        scaleY = 3.8 / 3; // 場景：1 m = 1.27 格
      const events = [];
      if (Number.isFinite(c.tau) && c.tau < duration)
        events.push({ t: c.tau, label: `t = τ = ${c.tau.toFixed(2)} s：速度達終端速度的 63%` });
      if (Number.isFinite(c.tau) && 4.6 * c.tau < duration)
        events.push({ t: 4.6 * c.tau, label: `速度達終端速度 ${(c.omegaT * DRUM).toFixed(2)} m/s 的 99%` });
      if (tLand !== null) events.push({ t: tLand, label: `重物落地：v = ${energies(p, c, tLand).v.toFixed(2)} m/s` });
      return trajectory(
        duration,
        t => {
          const q = energies(p, c, t),
            emf = p.k * q.omega,
            current = emf / p.RL;
          return {
            x: 1.2,
            y: 0.25 + (p.h - q.drop) * scaleY,
            z: 0,
            vy: -q.v,
            fy: -(c.m * g),
            v: q.v,
            omega: q.omega,
            theta: q.theta,
            drop: q.drop,
            height: p.h - q.drop,
            emf,
            current,
            Pe: emf * current,
            Pfric: p.b * q.omega * q.omega,
            Pgrav: c.m * g * q.v,
            U: q.U,
            Kt: q.Kt,
            Kr: q.Kr,
            Eelec: q.Eelec,
            Elight: q.Elight,
            Eheat: q.Eheat,
            Efric: q.Efric,
            Etotal: q.U + q.Kt + q.Kr + q.Eelec + q.Efric,
            E0
          };
        },
        {
          events,
          parts: c,
          E0,
          drum: DRUM,
          rotor: ROTOR,
          topY,
          scaleY,
          terminalSpeed: c.omegaT * DRUM,
          landing: tLand,
          hidePrimary: true,
          hideGrid: () => true,
          hideFloor: true,
          schematic: true,
          bounds: { min: [-4.8, 0, -1.5], max: [3, 5.6, 1.2] },
          scaleNote: `重物高度 1 m 畫成 ${scaleY.toFixed(2)} 格；能量長條以初始位能 mgh = ${E0.toFixed(1)} J 為滿格。`,
          endLabel: tLand === null ? '180 秒內尚未落地' : '重物落地'
        }
      );
    },
    'models/energy-forms.js'
  );
  const def = M.defs.at(-1);
  def.initialView = { yaw: -0.35, pitch: 0.18 };
  def.plotMetrics = [
    metric('U', '重力位能', 'J'),
    metric('Kt', '重物平動動能', 'J'),
    metric('Kr', '轉子轉動動能', 'J'),
    metric('Eelec', '累積電能', 'J'),
    metric('Elight', '燈泡發出的光', 'J'),
    metric('Eheat', '燈絲的熱', 'J'),
    metric('Efric', '軸承摩擦生熱', 'J'),
    metric('Pgrav', '重力功率 mgv', 'W'),
    metric('emf', '感應電動勢 ε', 'V'),
    metric('current', '電流 I', 'A'),
    metric('omega', '轉速 ω', 'rad/s')
  ];
  M.EnergyForms = { g, DRUM, ROTOR, MAX_TIME, parts, motion, landingTime, energies };
})(typeof module !== 'undefined' && module.exports ? require('../mechanics-models.js') : globalThis.Mechanics);
