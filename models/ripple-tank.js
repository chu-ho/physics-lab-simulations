'use strict';
// 水波槽：平面波反射（鏡像法）、淺水區折射（ω² = gk tanh kh 與相位匹配）、單狹縫繞射（惠更斯次波源疊加）、
// 惠更斯原理作圖。水面以單位振幅的線性純量波表示，播放以 1/8 慢動作呈現。
(function (M) {
  const { P, M: metric, trajectory } = M.helpers;
  const G = 9.81,
    SLOW = 8, // 畫面 1 秒 = 實際 1/8 秒
    HALF = 0.1, // 水槽 20 cm × 20 cm，x、z ∈ [−0.1, 0.1] m
    X0 = -HALF, // 起波器位置（平面波由此出發）
    BARRIER_X = 0.03, // 反射模式：直線障礙物通過 (0.03, 0)
    SLIT_X = -0.04, // 繞射模式：狹縫所在的擋板 x
    SOURCE = [-0.08, 0], // 惠更斯模式：點波源
    AMP = 1; // 水面振幅 1 mm（讀值用）
  const MODES = ['平面波反射', '淺水區折射', '單狹縫繞射', '惠更斯原理作圖'];
  // 有限深度色散 ω² = g k tanh(kh)：由淺水與深水近似中較大的 k 出發做牛頓法（F 遞增，起點不超過根）
  function waveNumber(omega, h) {
    let k = Math.max(omega / Math.sqrt(G * h), (omega * omega) / G);
    for (let i = 0; i < 60; i++) {
      const th = Math.tanh(k * h),
        F = G * k * th - omega * omega,
        dF = G * th + G * k * h * (1 - th * th),
        next = k - F / dF;
      if (!(next > 0)) break;
      if (Math.abs(next - k) < 1e-14 * k) {
        k = next;
        break;
      }
      k = next;
    }
    return k;
  }
  // 波前平滑開關：s ≤ 0 尚未到達，s ≥ w 完全展開
  const ramp = (s, w) => (s <= 0 ? 0 : s >= w ? 1 : (s / w) ** 2 * (3 - (2 * s) / w));
  function setup(p) {
    const mode = Math.round(p.mode),
      f = p.f,
      omega = 2 * Math.PI * f,
      h1 = p.h1 / 100,
      h2 = p.h2 / 100,
      k1 = waveNumber(omega, h1),
      k2 = waveNumber(omega, h2),
      c1 = omega / k1,
      c2 = omega / k2,
      lambda1 = (2 * Math.PI) / k1,
      lambda2 = (2 * Math.PI) / k2,
      ang = (p.angle * Math.PI) / 180,
      a = p.a / 100;
    // 反射：障礙物法線 n 指向入射側，與入射方向 +x 的反方向夾 θ
    const nB = [-Math.cos(ang), Math.sin(ang)];
    const kRef = (() => {
      const kn = 1 * nB[0];
      return [1 - 2 * kn * nB[0], -2 * kn * nB[1]];
    })();
    // 折射：界面通過原點，法線 nI 指向淺水區；切向分量守恆
    const nI = [Math.cos(ang), Math.sin(ang)],
      tI = [-Math.sin(ang), Math.cos(ang)],
      kt = k1 * tI[0],
      kn2 = Math.sqrt(Math.max(0, k2 * k2 - kt * kt)),
      k2v = [kt * tI[0] + kn2 * nI[0], kt * tI[1] + kn2 * nI[1]];
    // 單狹縫：N 個等距次波源（間距 a/N 遠小於波長，避免假的柵狀主極大）
    const N = Math.min(160, Math.max(16, Math.ceil((10 * a) / lambda1)));
    const slitZ = Array.from({ length: N }, (_, j) => -a / 2 + ((j + 0.5) * a) / N);
    const inc = (x, tp) => ramp(c1 * tp - (x - X0), lambda1 / 2) * Math.cos(k1 * (x - X0) - omega * tp);
    // 2D 克希何夫—惠更斯：每個次波源 √(k/2πρ)·e^{i(kρ−π/4)}·(1+cosχ)/2·(a/N)，寬縫極限回到平面波
    function slitAmplitude(x, z, minRho = 0) {
      let re = 0,
        im = 0;
      const dx = x - SLIT_X,
        base = k1 * (SLIT_X - X0) - Math.PI / 4;
      for (let j = 0; j < N; j++) {
        const dz = z - slitZ[j],
          rho = Math.max(minRho, Math.hypot(dx, dz), 1e-9),
          w = (a / N) * Math.sqrt(k1 / (2 * Math.PI * rho)) * (1 + dx / rho) * 0.5,
          ph = k1 * rho + base;
        re += w * Math.cos(ph);
        im += w * Math.sin(ph);
      }
      return { re, im };
    }
    // 由狹縫最近點到達的距離（波前遮罩用）
    const slitDistance = (x, z) => Math.hypot(x - SLIT_X, Math.max(0, Math.abs(z) - a / 2));
    function field(x, z, tp, cached) {
      if (Math.abs(x) > HALF + 1e-12 || Math.abs(z) > HALF + 1e-12) return 0;
      if (mode === 0) {
        const d = (x - BARRIER_X) * nB[0] + z * nB[1];
        if (d < 0) return 0;
        const xr = x - 2 * d * nB[0]; // 鏡像點只需 x 分量（入射波只與 x 有關）
        return inc(x, tp) + inc(xr, tp);
      }
      if (mode === 1) {
        const d = x * nI[0] + z * nI[1];
        if (d < 0) return inc(x, tp);
        const tau = (k2v[0] * x + k2v[1] * z) / k2 / c2 - X0 / c1;
        return ramp(c2 * (tp - tau), lambda2 / 2) * Math.cos(k2v[0] * x + k2v[1] * z - k1 * X0 - omega * tp);
      }
      if (mode === 2) {
        if (x < SLIT_X) return inc(x, tp);
        const m = ramp(c1 * tp - (SLIT_X - X0) - slitDistance(x, z), lambda1 / 2);
        if (m === 0) return 0;
        const U = cached || slitAmplitude(x, z, lambda1 / 8);
        return m * (U.re * Math.cos(omega * tp) + U.im * Math.sin(omega * tp));
      }
      const r = Math.hypot(x - SOURCE[0], z - SOURCE[1]),
        r0 = lambda1 / 2;
      return ramp(c1 * tp - r, lambda1 / 2) * Math.cos(k1 * r - omega * tp) * Math.sqrt(r0 / Math.max(r, r0));
    }
    // 惠更斯作圖：上一個週期的波前上取次波源，次波半徑 = vT = λ，包絡即目前波前
    function huygens(tp) {
      const front = c1 * tp,
        previous = front - lambda1,
        sources = [];
      if (previous > 0)
        for (let i = -6; i <= 6; i++) {
          const phi = (i * Math.PI) / 15;
          sources.push([SOURCE[0] + previous * Math.cos(phi), SOURCE[1] + previous * Math.sin(phi)]);
        }
      return { front, previous, radius: lambda1, sources };
    }
    const refAngle = Math.acos(Math.max(-1, Math.min(1, kRef[0] * nB[0] + kRef[1] * nB[1])));
    const theta2 = Math.atan2(Math.abs(kt), kn2);
    const darkAngle = lambda1 < a ? Math.asin(lambda1 / a) : Math.PI / 2;
    return {
      mode,
      f,
      omega,
      h1,
      h2,
      k1,
      k2,
      c1,
      c2,
      lambda1,
      lambda2,
      ang,
      a,
      N,
      slitZ,
      nB,
      kRef,
      nI,
      tI,
      k2v,
      refAngle,
      theta2,
      darkAngle,
      field,
      slitAmplitude,
      slitDistance,
      huygens
    };
  }
  const PROBES = [
    [-0.03, 0.05],
    [0.06, -0.02],
    [0.06, 0.02],
    [0.02, 0.02]
  ];
  M.register(
    'ripple-tank',
    '水波槽：反射、折射、繞射與惠更斯原理',
    '波動',
    'ripple-tank',
    [
      P('mode', '模式：0 反射／1 折射／2 單狹縫繞射／3 惠更斯作圖', 0, 3, 1, 0),
      P('f', '起波器頻率 f', 3, 10, 0.5, 6, 'Hz'),
      P('h1', '深水區水深 h₁', 0.5, 2, 0.1, 1, 'cm'),
      P('angle', '入射角（反射：障礙物；折射：界面）', 0, 60, 5, 30, '°'),
      P('h2', '淺水區水深 h₂（折射）', 0.1, 1, 0.05, 0.3, 'cm'),
      P('a', '狹縫寬 a（繞射）', 0.5, 12, 0.5, 7, 'cm'),
      { ...P('gain', '水面起伏放大倍率', 1, 5, 1, 3), visual: true },
      { ...P('rays', '顯示射線與角度標示', 0, 1, 1, 1), visual: true }
    ],
    [
      metric('lambda1', '深水區波長 λ₁', 'cm'),
      metric('speed1', '深水區波速 v₁', 'cm/s'),
      metric('keyAngle', '關鍵角：反射角／折射角／第一暗紋', '°')
    ],
    'ω² = gk tanh(kh)，v = ω/k = fλ · 反射角 = 入射角 · sinθ₁/sinθ₂ = v₁/v₂ = λ₁/λ₂ · 單狹縫第一暗紋 a sinθ = λ',
    '水槽 20 cm × 20 cm，起波器在左緣產生沿 +x 前進的平面波（惠更斯模式改為點波源），振幅 1 mm。波長與波速由有限深度重力波色散 ω² = gk tanh(kh) 算出，忽略表面張力（實際 1–2 cm 波長的水波受表面張力影響，波速會比本模型略大）、黏滯衰減與非線性。反射以鏡像法：硬壁使法向斜率為零，反射波等於入射波在障礙物鏡像點的值。折射時淺水區位於界面法線側，以切向波數守恆（相位匹配）決定折射方向，忽略界面的部分反射與振幅變化。單狹縫以縫上等距次波源的 2D 柱面波（√(k/2πρ)·e^{i(kρ−π/4)}，含傾斜因子）疊加，擋板的反射波未畫。波前以相速度推進並平滑開啟。水面高度依倍率放大示意；畫面 1 秒代表實際 1/8 秒。',
    [
      '改變障礙物角度，量出反射波傳播方向與法線的夾角，和入射角比較。',
      '把淺水區調淺，觀察折射波的波長與方向怎麼變？用讀值驗證 sinθ₁/sinθ₂ = λ₁/λ₂。',
      '固定頻率，把狹縫由寬調窄：第一暗紋角度如何變化？縫寬遠大於波長時波為什麼幾乎直進？'
    ],
    p => {
      const c = setup(p),
        T = 1 / c.f,
        probe = PROBES[c.mode];
      const span =
        c.mode === 1 ? 0.22 / c.c1 + 0.2 / c.c2 : c.mode === 0 ? 0.45 / c.c1 : c.mode === 2 ? 0.3 / c.c1 : 0.15 / c.c1;
      const duration = Math.min(180, c.mode === 3 ? (SLOW * 0.17) / c.c1 : SLOW * (span + 2 * T));
      const events = [];
      // 直線與槽內 |z| ≤ 0.1 的交段最左端 x，即波前最先接觸的位置
      const firstX = x0 => (Math.max(X0, x0 - HALF * Math.tan(c.ang)) - X0) / c.c1;
      if (c.mode === 0) events.push({ t: SLOW * firstX(BARRIER_X), label: '波前開始碰到障礙物，反射波出現' });
      if (c.mode === 1) events.push({ t: SLOW * firstX(0), label: '波前到達深淺水界面，開始折射' });
      if (c.mode === 2) events.push({ t: (SLOW * (SLIT_X - X0)) / c.c1, label: '波前到達狹縫，次波向後方擴散' });
      if (c.mode === 3) events.push({ t: SLOW * T, label: '一個週期後：次波包絡形成新波前' });
      for (const ev of events) ev.t = Math.max(0, Math.min(duration, ev.t));
      const keyAngle = [c.refAngle, c.theta2, c.darkAngle, 0][c.mode] * (180 / Math.PI);
      const sinRatio =
        c.mode === 1 && c.ang > 0 ? Math.sin(c.ang) / Math.sin(c.theta2) : c.mode === 1 ? c.c1 / c.c2 : 0;
      return trajectory(
        duration,
        t => {
          const tp = t / SLOW,
            eta = c.field(probe[0], probe[1], tp);
          return {
            x: probe[0] * 50,
            y: eta * 0.1,
            z: probe[1] * 50,
            probe: eta * AMP,
            lambda1: c.lambda1 * 100,
            speed1: c.c1 * 100,
            lambda2: c.lambda2 * 100,
            speed2: c.c2 * 100,
            keyAngle,
            sinRatio,
            frontCm: Math.min(100 * c.c1 * tp, 40),
            physicalTime: tp
          };
        },
        {
          ripple: c,
          SLOW,
          HALF,
          X0,
          BARRIER_X,
          SLIT_X,
          SOURCE,
          probePoint: probe,
          modeName: MODES[c.mode],
          events,
          hidePrimary: true,
          hideGrid: () => true,
          hideFloor: true,
          schematic: true,
          bounds: { min: [-5.6, -0.8, -5.6], max: [5.6, 1.6, 5.6] },
          scaleNote: '1 格 = 2 cm；水面起伏依倍率放大。畫面 1 秒代表實際 1/8 秒（慢動作）。',
          endLabel: '觀察結束'
        }
      );
    },
    'models/ripple-tank.js'
  );
  const def = M.defs.at(-1);
  def.initialView = { yaw: -0.35, pitch: 0.75 };
  def.plotMetrics = [
    metric('probe', '探針處水面位移', 'mm'),
    metric('lambda2', '淺水區波長 λ₂', 'cm'),
    metric('speed2', '淺水區波速 v₂', 'cm/s'),
    metric('sinRatio', 'sinθ₁/sinθ₂（折射模式）', ''),
    metric('frontCm', '波前行進距離', 'cm'),
    metric('physicalTime', '實際時間', 's')
  ];
  M.RippleTank = { waveNumber, setup, G, SLOW, HALF, X0, BARRIER_X, SLIT_X, SOURCE };
})(typeof module !== 'undefined' && module.exports ? require('../mechanics-models.js') : globalThis.Mechanics);
