'use strict';
// 波以耳定律與查理定律：針筒封入定量空氣，經連接管（死體積 V₀）接到壓力計。
// 模式 0 等溫推拉（P–V、P–1/V）；模式 1 定容加熱（P–T 外插到 −273 °C）；模式 2 定壓加熱（V–T）。
(function (M) {
  const { P, M: metric, trajectory } = M.helpers;
  const R = 8.314462618, // J/(mol·K)
    P_ATM = 101.325, // kPa
    ZERO_C = 273.15,
    DURATION = 20,
    SYRINGE_MAX = 60; // 針筒刻度上限 mL
  // 單位：P 用 kPa、V 用 mL ⇒ PV 單位 kPa·mL = 10⁻³ J
  const moles = (V1, V0, TlowC) => (P_ATM * (V1 + V0) * 1e-3) / (R * (TlowC + ZERO_C));
  const strokes = V1 => ({ Vmin: 0.4 * V1, Vmax: Math.min(SYRINGE_MAX, 1.5 * V1) });
  // 最小平方直線 y = a + bx
  function fitLine(xs, ys) {
    const n = xs.length,
      mx = xs.reduce((s, v) => s + v, 0) / n,
      my = ys.reduce((s, v) => s + v, 0) / n;
    let sxy = 0,
      sxx = 0;
    for (let i = 0; i < n; i++) {
      sxy += (xs[i] - mx) * (ys[i] - my);
      sxx += (xs[i] - mx) ** 2;
    }
    const b = sxx > 0 ? sxy / sxx : 0;
    return { a: my - b * mx, b };
  }
  // 模式與時間 → 狀態（刻度 V、氣體溫度、壓力）
  function stateAt(p, time) {
    const n = moles(p.V1, p.V0, p.Tlow),
      u = Math.max(0, Math.min(DURATION, time)) / DURATION;
    let V, Tc, Pk;
    if (p.mode === 0) {
      const { Vmin, Vmax } = strokes(p.V1);
      V = u <= 0.5 ? p.V1 + (Vmin - p.V1) * (u / 0.5) : Vmin + (Vmax - Vmin) * ((u - 0.5) / 0.5);
      Tc = p.Tlow;
      Pk = (n * R * (Tc + ZERO_C) * 1e3) / (V + p.V0);
    } else {
      Tc = p.Tlow + (p.Thigh - p.Tlow) * u;
      if (p.mode === 1) {
        V = p.V1;
        Pk = (n * R * (Tc + ZERO_C) * 1e3) / (V + p.V0);
      } else {
        Pk = P_ATM;
        V = (n * R * (Tc + ZERO_C) * 1e3) / Pk - p.V0;
      }
    }
    return { n, V, Tc, P: Pk };
  }
  const MODES = ['波以耳定律（等溫）', '定容：壓力與溫度', '定壓：體積與溫度（查理）'];
  M.register(
    'gas-laws',
    '波以耳定律與查理定律：針筒與壓力計',
    '熱學',
    'gas-laws',
    [
      P('mode', '模式：0 波以耳（等溫推拉） 1 定容加熱 2 定壓加熱', 0, 2, 1, 0),
      P('V1', '封閉時刻度讀數（氣體量，1 atm、低溫）', 10, 40, 1, 30, 'mL'),
      P('V0', '連接管死體積 V₀', 0, 10, 0.5, 4, 'mL'),
      P('Tlow', '起始（水浴）溫度', 0, 30, 1, 20, '°C'),
      P('Thigh', '加熱終溫（模式 1、2）', 40, 100, 5, 80, '°C'),
      {
        ...P('axis', '波以耳圖表橫軸：0 刻度 V  1 1/V  2 1/(V+V₀)', 0, 2, 1, 0),
        preservePlayback: true
      }
    ],
    [
      metric('pressure', '壓力計讀數 P', 'kPa'),
      metric('volume', '針筒刻度 V', 'mL'),
      metric('celsius', '氣體溫度', '°C')
    ],
    'PV = nRT · 等溫 P(V + V₀) = 定值（只看刻度 V 時 PV 不固定）· 定容 P ∝ T、定壓 V ∝ T ⇒ 外插到 P 或 V = 0 得 −273 °C = 0 K',
    '針筒在 1 atm、起始溫度下以刻度讀數 V₁ 封入空氣，連接到壓力計（讀絕對壓力）的細管內還有死體積 V₀，管內氣體與針筒內氣體溫度、壓力相同，所以總體積是 V + V₀。氣體視為理想氣體，莫耳數由封閉時的狀態算出且不漏氣；活塞移動「緩慢」，每一刻都是平衡態。模式 0 在固定溫度下把活塞由 V₁ 推到 0.4V₁，再拉到 1.5V₁（不超過 60 mL）；模式 1 活塞固定、整組放入水浴由起始溫度加熱到終溫；模式 2 活塞可自由滑動、忽略摩擦，氣壓維持 1 atm。外插零點以 41 個取樣點做最小平方直線求得。圖表的「氣體定律圖」依模式畫 P–V（或 P–1/V、P–1/(V+V₀)）、P–T、V–T，含外插直線。播放 20 秒代表整個緩慢過程。',
    [
      '把死體積調成 0 再調到 10 mL，在波以耳模式比較刻度 PV 乘積與 P(V + V₀) 的變化，說明哪一個才是定值。',
      '在 P–1/V 圖上，有死體積時直線還會通過原點嗎？改成 P–1/(V+V₀) 後呢？如何由數據反推 V₀？',
      '定容與定壓模式的直線外插到 P = 0 或 V = 0 的溫度各是多少？定壓模式只用刻度 V 外插時，為什麼得到的零點不是 −273 °C？'
    ],
    p => {
      const n = moles(p.V1, p.V0, p.Tlow),
        { Vmin, Vmax } = strokes(p.V1),
        C = P_ATM * (p.V1 + p.V0); // 等溫時 P(V+V₀)，kPa·mL
      // 取樣做直線擬合
      const pts = Array.from({ length: 41 }, (_, i) => stateAt(p, (DURATION * i) / 40));
      let fit;
      if (p.mode === 0) {
        const vs1 = fitLine(
          pts.map(q => 1 / q.P),
          pts.map(q => q.V)
        ); // V = C/P − V₀ ⇒ 截距 −V₀
        const pv = fitLine(
          pts.map(q => 1 / q.V),
          pts.map(q => q.P)
        );
        fit = { deadVolume: -vs1.a, slopeTotal: vs1.b, pInvVIntercept: pv.a, pInvVSlope: pv.b };
      } else if (p.mode === 1) {
        const l = fitLine(
          pts.map(q => q.Tc),
          pts.map(q => q.P)
        );
        fit = { zeroC: -l.a / l.b, slope: l.b, intercept: l.a };
      } else {
        const tot = fitLine(
            pts.map(q => q.Tc),
            pts.map(q => q.V + p.V0)
          ),
          scale = fitLine(
            pts.map(q => q.Tc),
            pts.map(q => q.V)
          );
        fit = { zeroC: -tot.a / tot.b, scaleZeroC: -scale.a / scale.b, slope: tot.b };
      }
      // 圖表（橫軸依模式）
      let positionPlot;
      if (p.mode === 0) {
        const curve = [
          { label: '實際 P = C/(V+V₀)', color: '#8ee0c0', value: x => C / (x + p.V0) },
          { label: '忽略 V₀：P₁V₁/V', color: '#ffb36b', value: x => (P_ATM * p.V1) / x }
        ];
        positionPlot =
          p.axis === 0
            ? { min: 0.9 * Vmin, max: 1.05 * Vmax, key: 'volume', label: '刻度體積 V', unit: 'mL', series: curve }
            : p.axis === 1
              ? {
                  min: 0,
                  max: (1.08 * 1000) / Vmin,
                  key: 'invV',
                  label: '1/V',
                  unit: 'L⁻¹',
                  series: [
                    { label: '實際 P 對 1/V', color: '#8ee0c0', value: x => C / (1000 / x + p.V0) },
                    { label: '過原點直線 P₁V₁/V', color: '#ffb36b', value: x => (P_ATM * p.V1 * x) / 1000 }
                  ]
                }
              : {
                  min: 0,
                  max: (1.08 * 1000) / (Vmin + p.V0),
                  key: 'invVtotal',
                  label: '1/(V+V₀)',
                  unit: 'L⁻¹',
                  series: [{ label: 'P = C/(V+V₀)：過原點直線', color: '#8ee0c0', value: x => (C * x) / 1000 }]
                };
        Object.assign(positionPlot, {
          title: '波以耳定律',
          yUnit: 'kPa',
          menuLabel: '氣體定律圖（P–V）',
          scopeLabel: `P(V+V₀) = ${C.toFixed(0)} kPa·mL 固定　擬合 V 對 1/P 的截距 ⇒ V₀ ≈ ${fit.deadVolume.toFixed(2)} mL`
        });
      } else {
        const lo = -300,
          hi = p.Thigh + 10,
          inRange = (x, v) => (x >= p.Tlow - 1e-9 && x <= p.Thigh + 1e-9 ? v : NaN);
        const Pof = x => (n * R * (x + ZERO_C) * 1e3) / (p.V1 + p.V0),
          Vtot = x => (n * R * (x + ZERO_C) * 1e3) / P_ATM;
        positionPlot =
          p.mode === 1
            ? {
                min: lo,
                max: hi,
                key: 'celsius',
                label: '溫度',
                unit: '°C',
                title: '定容：P–T',
                yUnit: 'kPa',
                menuLabel: '氣體定律圖（P–T 外插）',
                scopeLabel: `外插到 P = 0：${fit.zeroC.toFixed(2)} °C`,
                series: [
                  { label: '外插直線', color: '#ffb36b', value: Pof },
                  { label: '量測區間', color: '#8ee0c0', value: x => inRange(x, Pof(x)) }
                ]
              }
            : {
                min: lo,
                max: hi,
                key: 'celsius',
                label: '溫度',
                unit: '°C',
                title: '定壓：V–T',
                yUnit: 'mL',
                menuLabel: '氣體定律圖（V–T 外插）',
                scopeLabel: `V+V₀ 外插零點 ${fit.zeroC.toFixed(2)} °C　只用刻度 V：${fit.scaleZeroC.toFixed(1)} °C`,
                series: [
                  { label: 'V+V₀ 外插', color: '#ffb36b', value: Vtot },
                  { label: '刻度 V 外插', color: '#b9a3ff', value: x => Vtot(x) - p.V0 },
                  { label: '量測 V+V₀', color: '#8ee0c0', value: x => inRange(x, Vtot(x)) }
                ]
              };
      }
      const events =
        p.mode === 0
          ? [
              { t: 0, label: `封閉：V₁ = ${p.V1} mL、P = 1 atm，等溫 ${p.Tlow} °C` },
              { t: DURATION / 2, label: `推到最小 V = ${Vmin.toFixed(1)} mL，開始拉出` }
            ]
          : [
              { t: 0, label: `${MODES[p.mode]}：由 ${p.Tlow} °C 加熱到 ${p.Thigh} °C` },
              { t: DURATION / 2, label: `水浴 ${((p.Tlow + p.Thigh) / 2).toFixed(1)} °C` }
            ];
      return trajectory(
        DURATION,
        time => {
          const q = stateAt(p, time),
            T = q.Tc + ZERO_C;
          return {
            x: -1.2,
            y: 0.6 + 0.05 * q.V,
            z: 0,
            pressure: q.P,
            volume: q.V,
            celsius: q.Tc,
            kelvin: T,
            volumeTotal: q.V + p.V0,
            pvScale: q.P * q.V,
            pvTotal: q.P * (q.V + p.V0),
            invV: 1000 / q.V,
            invVtotal: 1000 / (q.V + p.V0),
            idealRatio: (q.P * (q.V + p.V0) * 1e-3) / (n * R * T),
            millimoles: n * 1000
          };
        },
        {
          events,
          n,
          C,
          fit,
          strokes: { Vmin, Vmax },
          modeName: MODES[p.mode],
          positionPlot,
          schematic: true,
          hidePrimary: true,
          hideGrid: () => true,
          hideFloor: true,
          bounds: { min: [-2.8, -0.8, -1.3], max: [3.6, 7.1, 1.3] },
          scaleNote: '針筒刻度 1 mL = 0.05 格；連接管與壓力計為示意。播放 20 秒代表整個緩慢（準靜態）過程。',
          endLabel:
            p.mode === 0
              ? `P(V+V₀) 始終 = ${C.toFixed(0)} kPa·mL；只看刻度 PV 由 ${(P_ATM * p.V1).toFixed(0)} 變到 ${(pts.at(-1).P * pts.at(-1).V).toFixed(0)} kPa·mL`
              : p.mode === 1
                ? `P–T 外插零點 ${fit.zeroC.toFixed(2)} °C`
                : `V+V₀ 外插零點 ${fit.zeroC.toFixed(2)} °C`
        }
      );
    },
    'models/gas-laws.js'
  );
  const def = M.defs.at(-1);
  def.initialView = { yaw: -0.3, pitch: 0.2 };
  def.defaultPlotMode = 'position';
  def.plotMetrics = [
    metric('pressure', '壓力 P', 'kPa'),
    metric('volume', '刻度體積 V', 'mL'),
    metric('volumeTotal', '氣體總體積 V+V₀', 'mL'),
    metric('pvScale', '刻度乘積 PV', 'kPa·mL'),
    metric('pvTotal', '修正乘積 P(V+V₀)', 'kPa·mL'),
    metric('invV', '1/V', 'L⁻¹'),
    metric('kelvin', '絕對溫度 T', 'K'),
    metric('idealRatio', 'PV/(nRT)', ''),
    metric('millimoles', '氣體量 n', 'mmol')
  ];
  M.GasLaws = { R, P_ATM, ZERO_C, DURATION, SYRINGE_MAX, moles, strokes, stateAt, fitLine };
})(typeof module !== 'undefined' && module.exports ? require('../mechanics-models.js') : globalThis.Mechanics);
