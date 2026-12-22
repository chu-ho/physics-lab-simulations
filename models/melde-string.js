'use strict';
// Melde 弦振動：弦一端接振動器（橫向位移 a cos ωt），另一端經滑輪掛砝碼 M，張力 T = Mg、v = √(T/μ)。
// 有阻尼波動方程 u_tt + 2γu_t = v²u_xx 的穩態解析解 U(x) = a sin(κ(L−x))/sin(κL)，κ = √(ω² − 2iγω)/v。
(function (M) {
  const { P, M: metric, trajectory } = M.helpers;
  const G = 9.81,
    DRIVE = 1, // 振動器端振幅 1 mm
    VISUAL_F = 1, // 畫面上的弦以 1 Hz 慢動作擺動（示意）
    SCAN_MIN = 10,
    SCAN_MAX = 400,
    SCAN_T = 60;
  // 複數工具
  const csqrt = (re, im) => {
    const r = Math.hypot(re, im),
      a = Math.sqrt((r + re) / 2),
      b = Math.sign(im || 1) * Math.sqrt(Math.max(0, (r - re) / 2));
    return [a, b];
  };
  const csin = (re, im) => [Math.sin(re) * Math.cosh(im), Math.cos(re) * Math.sinh(im)];
  const cdiv = (a, b) => {
    const d = b[0] * b[0] + b[1] * b[1];
    return [(a[0] * b[0] + a[1] * b[1]) / d, (a[1] * b[0] - a[0] * b[1]) / d];
  };
  // 給定 M（g）與其他參數，回傳穩態振幅分布
  function profile(massGram, f, L, muGram, gamma) {
    const T = (massGram / 1000) * G,
      mu = muGram / 1000,
      v = Math.sqrt(T / mu),
      omega = 2 * Math.PI * f,
      kv = csqrt(omega * omega, -2 * gamma * omega),
      kappa = [kv[0] / v, kv[1] / v],
      den = csin(kappa[0] * L, kappa[1] * L);
    // U(x) 以 mm 表示的複數振幅（u = Re[U e^{iωt}]）
    const U = x => {
      const num = csin(kappa[0] * (L - x), kappa[1] * (L - x)),
        q = cdiv(num, den);
      return [DRIVE * q[0], DRIVE * q[1]];
    };
    let ampMax = 0,
      xMax = 0;
    for (let i = 0; i <= 600; i++) {
      const x = (L * i) / 600,
        u = U(x),
        a = Math.hypot(u[0], u[1]);
      if (a > ampMax) {
        ampMax = a;
        xMax = x;
      }
    }
    return { T, mu, v, omega, kappa, U, ampMax, xMax, nIndex: (2 * L * f) / v, lambda: v / f };
  }
  const resonanceMass = (n, f, L, muGram) => (((2 * L * f) / n) ** 2 * muGram) / G;
  M.register(
    'melde-string',
    'Melde 弦振動：張力與駐波',
    '波動',
    'melde-string',
    [
      P('f', '振動器頻率 f', 20, 120, 1, 60, 'Hz'),
      P('M', '砝碼質量 M', 10, 400, 0.5, 92, 'g'),
      P('L', '弦長 L（振動器到滑輪）', 0.5, 2, 0.05, 1, 'm'),
      P('mu', '弦線密度 μ', 0.5, 5, 0.1, 1, 'g/m'),
      P('gamma', '阻尼係數 γ', 0.5, 5, 0.1, 2, '1/s'),
      P('scan', '模式：0 固定 M 觀察／1 掃描 M（10→400 g）', 0, 1, 1, 0),
      { ...P('gain', '振幅放大倍率', 0.5, 4, 0.5, 1), visual: true }
    ],
    [
      metric('ampMax', '弦上最大振幅', 'mm'),
      metric('speed', '波速 v = √(T/μ)', 'm/s'),
      metric('nIndex', '2fL/v（共振時 = 腹數 n）', '')
    ],
    'T = Mg，v = √(T/μ) · 共振 f = n v/(2L) ⇒ M_n = μ(2Lf/n)²/g，固定 f、L 時 n ∝ 1/√M · 波節間距 λ/2 = v/(2f)',
    '弦的振動器端以振幅 1 mm 橫向簡諧振動，滑輪端固定；張力由砝碼重量提供（g = 9.81 m/s²，忽略滑輪摩擦與弦的伸長）。弦的運動以小振幅線性波動方程加上均勻黏滯阻尼 u_tt + 2γu_t = v²u_xx 描述，只取穩態解 U(x) = a sin(κ(L−x))/sin(κL)，κ = √(ω² − 2iγω)/v，沒有起振暫態。振幅以 mm 計，畫面依倍率放大；弦的擺動以 1 Hz 慢動作示意，實際頻率是 f。掃描模式下 M 隨時間由 10 g 依等比（對數）增加到 400 g，讓每個共振峰在圖表上的寬度相近；圖表橫軸改為 M。',
    [
      '固定頻率與弦長，先預測 3 個腹時需要的砝碼是 4 個腹時的幾倍，再調整 M 驗證。',
      '切到掃描模式並展開圖表：各共振峰的 M 有什麼規律？算算 n√M 是否固定。',
      '在共振時用讀值找出相鄰波節的距離，和 v/(2f) 比較；稍微偏離共振時振幅怎麼變？'
    ],
    p => {
      const scan = Math.round(p.scan) === 1,
        duration = scan ? SCAN_T : 10,
        massAt = t => (scan ? SCAN_MIN * (SCAN_MAX / SCAN_MIN) ** (t / SCAN_T) : p.M);
      let cache = null;
      const prof = m => {
        if (!cache || cache.m !== m) cache = { m, q: profile(m, p.f, p.L, p.mu, p.gamma) };
        return cache.q;
      };
      const events = [];
      for (let n = 1; n <= 200; n++) {
        const Mn = resonanceMass(n, p.f, p.L, p.mu);
        if (scan) {
          if (Mn < SCAN_MIN) break;
          if (Mn <= SCAN_MAX)
            events.push({
              t: (SCAN_T * Math.log(Mn / SCAN_MIN)) / Math.log(SCAN_MAX / SCAN_MIN),
              label: `n = ${n} 共振：M = ${Mn.toFixed(1)} g（n√M = ${(n * Math.sqrt(Mn)).toFixed(1)}）`
            });
        } else if (Math.abs(Mn - p.M) / Mn < 0.02)
          events.push({ t: 0, label: `接近第 ${n} 共振（M_${n} = ${Mn.toFixed(1)} g）：${n} 個腹` });
      }
      events.sort((a, b) => a.t - b.t);
      return trajectory(
        duration,
        t => {
          const m = massAt(t),
            q = prof(m),
            ph = 2 * Math.PI * VISUAL_F * t,
            mid = q.U(p.L / 2);
          return {
            x: 0,
            y: 2,
            z: 0,
            massGram: m,
            tension: q.T,
            speed: q.v,
            nIndex: q.nIndex,
            ampMax: q.ampMax,
            midpoint: mid[0] * Math.cos(ph) - mid[1] * Math.sin(ph),
            halfWave: (q.lambda / 2) * 100
          };
        },
        {
          melde: { profile: prof, massAt, scan, DRIVE, VISUAL_F, resonanceMass: n => resonanceMass(n, p.f, p.L, p.mu) },
          events,
          plotAxis: scan ? { key: 'massGram', label: '砝碼質量 M', unit: 'g' } : undefined,
          hidePrimary: true,
          hideGrid: () => true,
          hideFloor: true,
          schematic: true,
          bounds: { min: [-4.6, -0.2, -1.2], max: [4.8, 3.8, 1.2] },
          scaleNote: '弦長等比例；橫向振幅依倍率放大（0.04 格/mm × 倍率），弦以 1 Hz 慢動作擺動示意。',
          endLabel: scan ? '掃描結束' : '觀察結束'
        }
      );
    },
    'models/melde-string.js'
  );
  const def = M.defs.at(-1);
  def.initialView = { yaw: -0.25, pitch: 0.22 };
  def.plotMetrics = [
    metric('ampMax', '弦上最大振幅', 'mm'),
    metric('massGram', '砝碼質量 M', 'g'),
    metric('tension', '張力 T', 'N'),
    metric('halfWave', '半波長 λ/2（波節間距）', 'cm'),
    metric('midpoint', '弦中點位移（慢動作示意）', 'mm')
  ];
  M.MeldeString = { profile, resonanceMass, G, DRIVE, SCAN_MIN, SCAN_MAX, SCAN_T };
})(typeof module !== 'undefined' && module.exports ? require('../mechanics-models.js') : globalThis.Mechanics);
