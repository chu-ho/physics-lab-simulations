'use strict';
// 兩音叉共鳴：音叉 A 被敲擊，經空氣弱耦合帶動音叉 B。以兩個弱耦合、有阻尼的諧振子（單位質量）模擬：
// x₁'' = −ω₁²x₁ − 2γx₁' − K(x₁ − x₂)，x₂'' = −ω₂²x₂ − 2γx₂' − K(x₂ − x₁)，K = κω₁²；RK4 積分。
(function (M) {
  const { P, M: metric, trajectory } = M.helpers;
  const DURATION = 12,
    TINE_MASS = 40, // 臂端等效質量（g，示意）：ω₂ = ω₀ √(m/(m + m夾))
    STEPS_PER_PERIOD = 32, // 儲存步長 T₀/32
    SUBSTEPS = 8; // 每個儲存步再分 8 個 RK4 子步（實際步長 T₀/256）
  function parts(p) {
    const w1 = 2 * Math.PI * p.f0,
      w2 = w1 * Math.sqrt(TINE_MASS / (TINE_MASS + p.clip)),
      K = p.kappa * 1e-3 * w1 * w1,
      g = p.gamma;
    // 無阻尼時的兩個簡正頻率；能量往返一次的週期 2π/(Ω₊ − Ω₋)
    const a = (w1 * w1 + w2 * w2) / 2 + K,
      b = Math.sqrt(((w1 * w1 - w2 * w2) / 2) ** 2 + K * K),
      Wp = Math.sqrt(a + b),
      Wm = Math.sqrt(a - b);
    return { w1, w2, K, g, Wp, Wm, exchange: (2 * Math.PI) / (Wp - Wm), f2: w2 / (2 * Math.PI) };
  }
  const deriv = (c, s, out) => {
    out[0] = s[1];
    out[1] = -c.w1 * c.w1 * s[0] - 2 * c.g * s[1] - c.K * (s[0] - s[2]);
    out[2] = s[3];
    out[3] = -c.w2 * c.w2 * s[2] - 2 * c.g * s[3] - c.K * (s[2] - s[0]);
    return out;
  };
  // 定步長 RK4，每 sub 個子步存一次狀態（mm、mm/s）
  function integrate(c, duration, dt, sub = SUBSTEPS) {
    const n = Math.ceil(duration / dt),
      h = duration / n,
      S = new Float64Array(4 * (n + 1));
    const s = [0, c.w1 * 1, 0, 0], // 敲擊：A 以振幅 1 mm 開始振動
      k1 = [0, 0, 0, 0],
      k2 = [0, 0, 0, 0],
      k3 = [0, 0, 0, 0],
      k4 = [0, 0, 0, 0],
      tmp = [0, 0, 0, 0];
    S.set(s, 0);
    const hs = h / sub;
    for (let i = 0; i < n; i++) {
      for (let r = 0; r < sub; r++) {
        deriv(c, s, k1);
        for (let j = 0; j < 4; j++) tmp[j] = s[j] + 0.5 * hs * k1[j];
        deriv(c, tmp, k2);
        for (let j = 0; j < 4; j++) tmp[j] = s[j] + 0.5 * hs * k2[j];
        deriv(c, tmp, k3);
        for (let j = 0; j < 4; j++) tmp[j] = s[j] + hs * k3[j];
        deriv(c, tmp, k4);
        for (let j = 0; j < 4; j++) s[j] += (hs / 6) * (k1[j] + 2 * k2[j] + 2 * k3[j] + k4[j]);
      }
      S.set(s, 4 * (i + 1));
    }
    // 三次 Hermite 內插（用每一步的導數），讓任意時刻都有平滑狀態
    const a = [0, 0, 0, 0],
      b = [0, 0, 0, 0],
      da = [0, 0, 0, 0],
      db = [0, 0, 0, 0];
    const state = time => {
      const f = Math.max(0, Math.min(n, time / h)),
        i = Math.min(n - 1, Math.floor(f)),
        u = f - i,
        u2 = u * u,
        u3 = u2 * u;
      for (let j = 0; j < 4; j++) {
        a[j] = S[4 * i + j];
        b[j] = S[4 * (i + 1) + j];
      }
      deriv(c, a, da);
      deriv(c, b, db);
      const out = [0, 0, 0, 0];
      for (let j = 0; j < 4; j++)
        out[j] =
          (2 * u3 - 3 * u2 + 1) * a[j] +
          (u3 - 2 * u2 + u) * h * da[j] +
          (-2 * u3 + 3 * u2) * b[j] +
          (u3 - u2) * h * db[j];
      return out;
    };
    return { n, h, S, state };
  }
  function energies(c, s) {
    const EA = 0.5 * s[1] * s[1] + 0.5 * c.w1 * c.w1 * s[0] * s[0],
      EB = 0.5 * s[3] * s[3] + 0.5 * c.w2 * c.w2 * s[2] * s[2],
      EC = 0.5 * c.K * (s[0] - s[2]) ** 2;
    return { EA, EB, EC, total: EA + EB + EC };
  }
  M.register(
    'tuning-fork-resonance',
    '兩音叉共鳴：能量經空氣交換',
    '聲音',
    'tuning-fork-resonance',
    [
      P('f0', '音叉 A 頻率 f₀（B 未加夾子時相同）', 256, 512, 1, 440, 'Hz'),
      P('clip', '音叉 B 夾子質量（失諧）', 0, 3, 0.05, 0, 'g'),
      P('kappa', '耦合強度 κ = K/ω₀²', 0.2, 3, 0.1, 1.5, '×10⁻³'),
      P('gamma', '阻尼係數 γ', 0, 1, 0.05, 0.1, '1/s')
    ],
    [metric('EA', '音叉 A 能量', '%'), metric('EB', '音叉 B 能量', '%'), metric('total', '總能（含耦合能）', '%')],
    'x₁″ = −ω₁²x₁ − 2γx₁′ − K(x₁−x₂)，x₂″ = −ω₂²x₂ − 2γx₂′ − K(x₂−x₁) · 簡正頻率 Ω± · 能量往返週期 T = 2π/(Ω₊−Ω₋) ≈ 2πω₀/K（同頻）· 失諧時 B 最多分到約 (K/ω)²/[(K/ω)² + (Δω)²] 的能量',
    '每支音叉只取基頻振動模式，視為單位質量的諧振子；臂端位移以 mm 計，A 在 t = 0 被敲擊成振幅 1 mm、B 靜止。兩共鳴箱之間經空氣的作用簡化成彈簧式弱耦合 K = κω₀²（示意值，不計聲波傳播延遲與向外輻射），γ 代表兩支音叉相同的阻尼。B 加夾子後頻率按 ω₂ = ω₀√(m/(m+m夾)) 降低（臂端等效質量 40 g，示意）。以步長 T₀/256 的 RK4（每 T₀/32 儲存一次） 積分並以三次 Hermite 內插；能量以 A 初始能量為 100%，耦合能 ½K(x₁−x₂)² 也算入總能。實際時間播放，幾百赫茲的振動在畫面上像模糊抖動，看能量長條與振幅包絡即可。',
    [
      '兩支音叉頻率相同時，敲 A 之後 B 會怎樣？預測能量往返一次需要多久，再用圖表核對。',
      '把耦合強度加倍，能量交換週期變成幾倍？',
      '在 B 上加夾子讓兩者頻率不同，B 能分到的最大能量怎麼變？為什麼共鳴需要頻率相同？'
    ],
    p => {
      const c = parts(p),
        run = integrate(c, DURATION, 1 / (p.f0 * STEPS_PER_PERIOD)),
        E0 = 0.5 * c.w1 * c.w1;
      // B 能量的區塊最大值（每塊一個週期），找出 B 振幅最大的時刻
      const per = Math.max(1, Math.round(STEPS_PER_PERIOD)),
        blocks = [];
      for (let i = 0; i + per <= run.n; i += per) {
        let best = 0,
          at = i;
        for (let j = i; j < i + per; j++) {
          const s = run.S.subarray(4 * j, 4 * j + 4),
            e = energies(c, s).EB;
          if (e > best) {
            best = e;
            at = j;
          }
        }
        blocks.push({ e: best, t: at * run.h });
      }
      // 峰值須是前後約 1/4 交換週期內的最大值，且比兩側低點高出 5% 以上
      const w = Math.max(3, Math.round(0.25 * c.exchange * p.f0)),
        peaks = [];
      for (let i = 1; i < blocks.length - 1; i++) {
        const e = blocks[i].e;
        if (e <= 0.002 * E0 || !(e > blocks[i - 1].e && e >= blocks[i + 1].e)) continue;
        let isMax = true,
          lo1 = e,
          lo2 = e;
        for (let j = Math.max(0, i - w); j <= Math.min(blocks.length - 1, i + w); j++) {
          if (blocks[j].e > e) {
            isMax = false;
            break;
          }
          if (j < i) lo1 = Math.min(lo1, blocks[j].e);
          if (j > i) lo2 = Math.min(lo2, blocks[j].e);
        }
        if (isMax && e - Math.max(lo1, i + w < blocks.length ? lo2 : 0) > 0.05 * e) peaks.push(blocks[i]);
      }
      const events = peaks
        .slice(0, 8)
        .map((b, i) => ({ t: b.t, label: `第 ${i + 1} 次 B 能量最大：${((100 * b.e) / E0).toFixed(1)}%` }));
      return trajectory(
        DURATION,
        t => {
          const s = run.state(t),
            e = energies(c, s);
          return {
            x: 0,
            y: 1.5,
            z: 0,
            xA: s[0],
            xB: s[2],
            EA: (100 * e.EA) / E0,
            EB: (100 * e.EB) / E0,
            EC: (100 * e.EC) / E0,
            total: (100 * e.total) / E0,
            ampA: Math.sqrt(2 * e.EA) / c.w1,
            ampB: Math.sqrt(2 * e.EB) / c.w2
          };
        },
        {
          forks: c,
          run,
          peaks,
          E0,
          events,
          hidePrimary: true,
          hideGrid: () => true,
          hideFloor: true,
          schematic: true,
          bounds: { min: [-4.8, -0.3, -1.4], max: [4.8, 4.2, 1.4] },
          scaleNote: '音叉臂的振動幅度示意放大（1 mm 畫成 0.12 格）；實際時間播放。',
          endLabel: '觀察結束'
        }
      );
    },
    'models/tuning-fork-resonance.js'
  );
  const def = M.defs.at(-1);
  def.initialView = { yaw: 0.25, pitch: 0.3 };
  def.plotMetrics = [
    metric('EA', '音叉 A 能量', '%'),
    metric('EB', '音叉 B 能量', '%'),
    metric('EC', '耦合能 ½K(x₁−x₂)²', '%'),
    metric('total', '總能', '%'),
    metric('ampA', '音叉 A 振幅', 'mm'),
    metric('ampB', '音叉 B 振幅', 'mm')
  ];
  M.TuningForkResonance = { parts, integrate, energies, DURATION, TINE_MASS, STEPS_PER_PERIOD, SUBSTEPS };
})(typeof module !== 'undefined' && module.exports ? require('../mechanics-models.js') : globalThis.Mechanics);
