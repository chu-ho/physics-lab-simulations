'use strict';
// 電偶極在均勻電場：剛性細桿兩端 ±q，中心固定可自由轉動。淨力為零、力矩 τ = p × E，
// 位能 U = −p·E；大角度擺動以 RK4 積分，可加阻尼看它停在 p ∥ E。
(function (M) {
  const { P, M: metric, integrated } = M.helpers;
  const DURATION = 15;
  function parts(p) {
    const q = p.q * 1e-9,
      L = p.L / 100,
      m = p.m / 1000,
      E = p.E * 1000,
      dip = q * L,
      I = 2 * m * (L / 2) ** 2,
      k = dip * E, // N·m
      b = 2 * p.zeta * Math.sqrt(I * k);
    return { q, L, m, E, dip, I, k, b, omega0: Math.sqrt(k / I) };
  }
  // 無阻尼大角度週期 T = 4K(sin(θ0/2))/ω0（AGM 求第一類完全橢圓積分）
  function exactPeriod(theta0, omega0) {
    const kk = Math.sin(theta0 / 2);
    if (kk >= 1 || omega0 === 0) return Infinity;
    let a = 1,
      g = Math.sqrt(1 - kk * kk);
    for (let i = 0; i < 40; i++) [a, g] = [(a + g) / 2, Math.sqrt(a * g)];
    return (4 * (Math.PI / (2 * a))) / omega0;
  }
  M.register(
    'dipole-torque',
    '電偶極在均勻電場：力矩與位能',
    '電磁學',
    'dipole-torque',
    [
      P('q', '兩端電荷大小 q', 1, 10, 0.5, 5, 'nC'),
      P('L', '兩電荷間距 L', 2, 10, 0.5, 6, 'cm'),
      P('E', '外加均勻電場 E', 0, 20, 0.5, 10, 'kN/C'),
      P('m', '每端質量', 0.05, 1, 0.05, 0.1, 'g'),
      P('theta0', '初始夾角 θ₀（p 與 E）', 0, 180, 5, 60, '°'),
      P('zeta', '阻尼比 ζ', 0, 0.5, 0.05, 0, ''),
      { ...P('combined', '顯示合成電場的電力線', 0, 1, 1, 0), visual: true },
      { ...P('energyBar', '顯示能量長條', 0, 1, 1, 1), visual: true }
    ],
    [
      metric('thetaDeg', '夾角 θ', '°'),
      metric('torque', '力矩 τ = −pE sinθ', 'μN·m'),
      metric('U', '電位能 U = −pE cosθ', 'μJ')
    ],
    'p = qL（由 −q 指向 +q）· 淨力 F = qE − qE = 0 · τ = p × E，|τ| = pE sinθ · U = −p·E = −pE cosθ · 小角度 T = 2π√(I/pE)，I = 2m(L/2)²',
    '兩個點電荷 ±q 固定在長 L 的輕質剛性細桿兩端，每端質量 m，桿的中心以無摩擦的軸固定，只能在紙面內轉動；外加電場均勻、沿 +x。忽略重力、兩電荷彼此的吸引（剛性桿承受）、輻射與感應。θ 為偶極矩 p（由 −q 指向 +q）與 E 的夾角，逆時針為正。運動方程式 Iθ¨ = −pE sinθ − bθ˙，以 RK4（步長 ≤ 1/240 s，並隨 ω₀ 縮小）積分；阻尼 b = 2ζ√(I·pE) 為示意的軸承阻尼。θ₀ = 180° 是不穩定平衡，數值上會停在原處。合成電力線（外加場＋偶極本身的場）只在紙面內追蹤，條數不代表通量。',
    [
      '偶極受的淨力是多少？那它為什麼會轉？',
      '把 θ₀ 設成 90° 與 170°，比較最大轉速與週期，說明位能 U = −pE cosθ 的高低。',
      '加一點阻尼，偶極最後停在什麼方向？此時電位能是最大還是最小？'
    ],
    p => {
      const c = parts(p),
        theta0 = (p.theta0 * Math.PI) / 180;
      const sim = integrated(
        DURATION,
        [theta0, 0],
        (_, s) => [s[1], c.I > 0 ? (-c.k * Math.sin(s[0]) - c.b * s[1]) / c.I : 0],
        s => {
          const th = s[0],
            w = s[1],
            half = c.L / 2,
            torque = -c.k * Math.sin(th),
            U = -c.k * Math.cos(th),
            K = 0.5 * c.I * w * w;
          return {
            x: 0,
            y: 0,
            z: 0,
            theta: th,
            thetaDeg: (th * 180) / Math.PI,
            omega: w,
            // +q 端位置（cm）
            plusX: 100 * half * Math.cos(th),
            plusY: 100 * half * Math.sin(th),
            torque: torque * 1e6,
            U: U * 1e6,
            K: K * 1e6,
            total: (U + K) * 1e6,
            netForce: 0,
            endForce: c.q * c.E * 1e6
          };
        },
        // 步長隨 ω0 縮小，讓高頻設定的能量誤差仍小於 10⁻⁵
        Math.min(1 / 240, 0.015 / Math.max(c.omega0, 1e-9))
      );
      const T = exactPeriod(theta0, c.omega0),
        events = [];
      if (p.zeta === 0 && Number.isFinite(T) && theta0 > 0)
        for (let n = 1; n * T <= DURATION; n++)
          events.push({ t: n * T, label: `第 ${n} 個週期（T = ${T.toFixed(3)} s）` });
      return Object.assign(sim, {
        parts: c,
        period: T,
        smallPeriod: c.omega0 > 0 ? (2 * Math.PI) / c.omega0 : Infinity,
        events,
        schematic: true,
        hidePrimary: true,
        hideGrid: () => true,
        hideFloor: true,
        bounds: { min: [-4.4, -3.6, -1], max: [5.8, 3.4, 1] },
        scaleNote: '1 cm 畫成 0.3 格；電力箭頭只示方向與相對大小。',
        endLabel: '觀察結束'
      });
    },
    'models/dipole-torque.js'
  );
  const def = M.defs.at(-1);
  def.initialView = { yaw: 0, pitch: 0.1 };
  def.plotMetrics = [
    metric('thetaDeg', '夾角 θ', '°'),
    metric('torque', '力矩', 'μN·m'),
    metric('U', '電位能', 'μJ'),
    metric('K', '轉動動能', 'μJ'),
    metric('total', '總能', 'μJ')
  ];
  M.DipoleTorque = { parts, exactPeriod, DURATION };
})(typeof module !== 'undefined' && module.exports ? require('../mechanics-models.js') : globalThis.Mechanics);
