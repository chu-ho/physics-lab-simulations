'use strict';
// 衝量與 F–t 圖：滑車撞上裝在力感測器上的彈簧緩衝器（彈簧＋阻尼並聯），接觸期間用欠阻尼簡諧解析解，
// 感測器讀數 F = kx + cẋ ≥ 0（單向接觸），F 回到 0 時分離。∫F dt = m(v₀ − v)，軟／硬緩衝器衝量相同、峰值與接觸時間不同。
(function (M) {
  const { P, M: metric, trajectory } = M.helpers;
  const APPROACH = 0.25, // 滑車前緣離彈簧端的起始距離（m）
    SPRING = 0.12, // 彈簧自然長（m）
    CART = 0.15, // 滑車長（m）
    SCALE = 12, // 場景：1 m = 12 格
    SENSOR_X = 3, // 感測器受力面（場景 x）
    T_IN = 3, // 播放：接近 0–3 s、接觸 3–9 s（慢動作）、離開 9–12 s
    T_OUT = 9,
    DURATION = 12;
  // 單次碰撞的解析解：ζ = c/(2√(km))，ω₀ = √(k/m)，ω_d = ω₀√(1−ζ²)
  // 分離條件 kx + cẋ = 0 ⇒ ω_d t_s = π − 2 asin ζ；分離速度 −v₀e^{−ζω₀t_s}
  function collision(m, k, zeta, v0) {
    const w0 = Math.sqrt(k / m),
      wd = w0 * Math.sqrt(1 - zeta * zeta),
      c = 2 * zeta * Math.sqrt(k * m),
      ts = (Math.PI - 2 * Math.asin(zeta)) / wd,
      decay = zeta * w0;
    const state = tau => {
      const t = Math.max(0, Math.min(ts, tau)),
        ex = Math.exp(-decay * t),
        sn = Math.sin(wd * t),
        cs = Math.cos(wd * t),
        x = (v0 / wd) * ex * sn,
        v = v0 * ex * (cs - (decay / wd) * sn),
        F = Math.max(0, k * x + c * v);
      return { x, v, F };
    };
    // 峰值：dF/dt = 0 用二分法在 [0, t_s] 找（ζ = 0 時在 t_s/2）
    const dF = tau => {
      const h = ts * 1e-7;
      return state(tau + h).F - state(tau - h).F;
    };
    let lo = 0,
      hi = ts;
    if (dF(ts * 1e-6) <= 0) hi = 0;
    else
      for (let i = 0; i < 80; i++) {
        const mid = (lo + hi) / 2;
        if (dF(mid) > 0) lo = mid;
        else hi = mid;
      }
    const tPeak = hi,
      peak = state(tPeak).F,
      vSep = -v0 * Math.exp(-decay * ts),
      xSep = state(ts).x;
    // 阻尼器在接觸期間消耗的能量 ∫c v² dt（解析積分不易，以高階 Simpson 數值求，僅供能量讀值）
    const N = 2000;
    let damp = 0;
    for (let i = 0; i <= N; i++) {
      const w = i === 0 || i === N ? 1 : i % 2 ? 4 : 2,
        v = state((ts * i) / N).v;
      damp += w * c * v * v;
    }
    damp *= ts / (3 * N);
    return {
      w0,
      wd,
      c,
      ts,
      decay,
      state,
      tPeak,
      peak,
      vSep,
      xSep,
      restitution: -vSep / v0,
      damp,
      impulse: m * (v0 - vSep)
    };
  }
  // 分離後無質量彈簧端在阻尼下回復：x = x_s e^{−(k/c)(t−t_s)}
  function tipAfter(k, c, xSep, dt) {
    return c > 0 ? xSep * Math.exp((-k / c) * dt) : 0;
  }
  M.register(
    'impulse-ft',
    '衝量與 F–t 圖：力感測器量碰撞',
    '能量與動量',
    'impulse-ft',
    [
      P('m', '滑車質量 m', 0.2, 1, 0.05, 0.5, 'kg'),
      P('v0', '撞擊前速率 v₀', 0.2, 1, 0.05, 0.6, 'm/s'),
      P('k', '緩衝器勁度 k（小＝軟、大＝硬）', 100, 2000, 10, 150, 'N/m'),
      P('zeta', '緩衝器阻尼比 ζ（0＝彈性碰撞）', 0, 0.6, 0.05, 0.1),
      { ...P('kCompare', '比較用緩衝器勁度（F–t 比較圖）', 100, 2000, 10, 1500, 'N/m'), preservePlayback: true }
    ],
    [
      metric('force', '感測器讀數 F', 'N'),
      metric('impulse', '累積衝量 ∫F dt', 'N·s'),
      metric('momentum', '滑車動量 p', 'kg·m/s')
    ],
    'J = ∫F dt = 曲線下面積 = Δp · 無阻尼 t_c = π√(m/k)、F_max = v₀√(km) · 恢復係數 e = exp[−ζ(π − 2 asin ζ)/√(1−ζ²)] · 同一 Δp：軟緩衝器 t 長、F 小',
    '滑車在無摩擦軌道上以 v₀ 撞向固定在力感測器上的彈簧緩衝器。緩衝器視為無質量的彈簧（勁度 k）與阻尼器（阻尼比 ζ）並聯，感測器讀數 F = kx + cẋ；F 只能推不能拉，F 回到 0 的瞬間滑車與緩衝器分離（此時有阻尼的彈簧仍略被壓縮，之後自行回復）。接觸期間用欠阻尼簡諧運動的解析解，分離時間 ω_d t = π − 2 asin ζ。有阻尼時剛接觸瞬間 F 會由 0 跳到 cv₀（阻尼並聯模型的特性）。累積衝量與動量變化用滑車速度計算；驗證器另以數值積分 F(t) 比對。播放 12 秒：0–3 秒接近、3–9 秒以慢動作播放接觸過程、9–12 秒離開（離開與接近的實際時間相同，因此離開距離 = e × 接近距離）。圖表的「F–t 比較圖」橫軸是實際接觸時間（ms），同時畫出比較用緩衝器的曲線。場景 1 m = 12 格。',
    [
      '把緩衝器由軟（k 小）調到硬（k 大），預測 F–t 曲線的峰值、寬度與面積各如何變化，再用比較圖核對。',
      '設 ζ = 0，讀出接觸時間與峰值力，與 π√(m/k) 及 v₀√(km) 比較；把 m 加倍時兩者各變成幾倍？',
      '逐步加大阻尼比 ζ，觀察反彈速率、恢復係數與衝量的變化；為什麼完全非彈性時衝量只剩 mv₀？'
    ],
    p => {
      const m = p.m,
        v0 = p.v0,
        hit = collision(m, p.k, p.zeta, v0),
        other = collision(m, p.kCompare, p.zeta, v0),
        tApproach = APPROACH / v0, // 接近（也是離開）的實際時間
        slow = (T_OUT - T_IN) / hit.ts,
        tipFree = SENSOR_X - SPRING * SCALE;
      // 播放時間 → 實際時間與狀態
      const physical = time => {
        if (time <= T_IN) {
          const tp = (time / T_IN) * tApproach;
          return { phase: 0, tp, contact: 0, front: -APPROACH + v0 * tp, v: v0, F: 0, tip: 0 };
        }
        if (time < T_OUT) {
          const tau = ((time - T_IN) / (T_OUT - T_IN)) * hit.ts,
            q = hit.state(tau);
          return { phase: 1, tp: tApproach + tau, contact: tau, front: q.x, v: q.v, F: q.F, tip: q.x };
        }
        const dt = ((time - T_OUT) / (DURATION - T_OUT)) * tApproach;
        return {
          phase: 2,
          tp: tApproach + hit.ts + dt,
          contact: hit.ts,
          front: hit.xSep + hit.vSep * dt,
          v: hit.vSep,
          F: 0,
          tip: tipAfter(p.k, hit.c, hit.xSep, dt)
        };
      };
      const Ki = 0.5 * m * v0 * v0;
      const events = [
        { t: T_IN, label: `接觸：開始壓縮緩衝器（以下慢動作 ×${slow.toFixed(0)}）` },
        {
          t: T_IN + (hit.tPeak / hit.ts) * (T_OUT - T_IN),
          label: `峰值力 F = ${hit.peak.toFixed(2)} N（t = ${(hit.tPeak * 1000).toFixed(1)} ms）`
        },
        {
          t: T_OUT,
          label: `分離：接觸 ${(hit.ts * 1000).toFixed(1)} ms，∫F dt = ${hit.impulse.toFixed(3)} N·s，e = ${hit.restitution.toFixed(3)}`
        }
      ];
      const forceAt = (run, ms) => {
        const tau = ms / 1000;
        return tau < 0 || tau > run.ts ? 0 : run.state(tau).F;
      };
      const span = 1.15 * Math.max(hit.ts, other.ts) * 1000;
      return trajectory(
        DURATION,
        time => {
          const q = physical(time),
            K = 0.5 * m * q.v * q.v,
            spring = 0.5 * p.k * q.tip * q.tip;
          return {
            x: tipFree - (CART / 2) * SCALE + q.front * SCALE,
            y: 0.62,
            z: 0,
            vx: q.v,
            fx: -q.F,
            force: q.F,
            impulse: m * (v0 - q.v),
            momentum: m * q.v,
            deltaP: m * (q.v - v0),
            velocity: q.v,
            compressionMm: Math.max(0, q.tip) * 1000,
            kinetic: K,
            springEnergy: q.phase === 1 ? spring : 0,
            dissipated: Ki - K - (q.phase === 1 ? spring : 0),
            physicalMs: q.tp * 1000,
            contactMs: q.contact * 1000,
            phase: q.phase,
            tipX: tipFree + q.tip * SCALE
          };
        },
        {
          events,
          hit,
          other,
          slow,
          tApproach,
          geometry: { SENSOR_X, SPRING, CART, SCALE, APPROACH, tipFree },
          positionPlot: {
            min: 0,
            max: span,
            key: 'contactMs',
            label: '接觸時間',
            unit: 'ms',
            title: 'F–t 曲線（面積＝衝量）',
            yUnit: 'N',
            menuLabel: 'F–t 比較圖（軟／硬緩衝器）',
            scopeLabel: `目前 k = ${p.k} N/m：J = ${hit.impulse.toFixed(3)} N·s　比較 k = ${p.kCompare} N/m：J = ${other.impulse.toFixed(3)} N·s`,
            series: [
              { label: `目前 k=${p.k}`, color: '#8ee0c0', value: x => forceAt(hit, x) },
              { label: `比較 k=${p.kCompare}`, color: '#ffb36b', value: x => forceAt(other, x) }
            ]
          },
          schematic: true,
          hidePrimary: true,
          hideGrid: () => true,
          hideFloor: true,
          bounds: { min: [-4.5, -0.6, -1.4], max: [4.5, 3.3, 1.4] },
          scaleNote: `1 m = 12 格。接觸 ${(hit.ts * 1000).toFixed(1)} ms 以慢動作 ×${slow.toFixed(0)} 播放（第 3–9 秒）。`,
          endLabel: `反彈速率 ${(-hit.vSep).toFixed(3)} m/s，恢復係數 e = ${hit.restitution.toFixed(3)}`
        }
      );
    },
    'models/impulse-ft.js'
  );
  const def = M.defs.at(-1);
  def.initialView = { yaw: -0.35, pitch: 0.32 };
  def.plotMetrics = [
    metric('force', '感測器讀數 F', 'N'),
    metric('impulse', '累積衝量 ∫F dt', 'N·s'),
    metric('deltaP', '動量變化 Δp = m(v − v₀)', 'kg·m/s'),
    metric('velocity', '滑車速度 v', 'm/s'),
    metric('compressionMm', '緩衝器壓縮量', 'mm'),
    metric('kinetic', '滑車動能', 'J'),
    metric('springEnergy', '彈簧位能', 'J'),
    metric('dissipated', '阻尼累積消耗', 'J'),
    metric('physicalMs', '實際經過時間', 'ms')
  ];
  def.defaultPlotMetric = 'force';
  def.defaultPlotMode = 'position';
  M.ImpulseFt = { collision, tipAfter, APPROACH, SPRING, CART, SCALE, SENSOR_X, T_IN, T_OUT, DURATION };
})(typeof module !== 'undefined' && module.exports ? require('../mechanics-models.js') : globalThis.Mechanics);
