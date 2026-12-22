'use strict';
// 電流熱效應（焦耳定律量熱實驗）：浸在量熱器水中的電阻絲通電加熱，牛頓冷卻散熱；溫度—時間用解析指數解。
(function (M) {
  const { P, M: metric, trajectory } = M.helpers;
  const C_WATER = 4186, // J/(kg·K)
    CAL = 4.186, // J/cal
    DURATION = 180;
  // x/(1 − e^{−x})：平均斜率推算時「電能／(H·ΔT)」的比值，x → 0 時趨近 1
  const lossRatio = x => (x < 1e-8 ? 1 + x / 2 : x / -Math.expm1(-x));
  function model(p) {
    const H = p.m * C_WATER + p.C,
      power = p.current * p.current * p.R,
      k = p.k,
      tOff = Math.min(p.offTime, DURATION);
    // 通電 t 秒後的升溫（由環境溫度開始）
    const rise = t => (k > 0 ? (power / k) * -Math.expm1((-k * t) / H) : (power * t) / H);
    const at = t => {
      const t1 = Math.min(t, tOff),
        d1 = rise(t1),
        dT = t > tOff ? d1 * Math.exp((-k * (t - tOff)) / H) : d1,
        on = t < tOff ? 1 : 0;
      const ratio = lossRatio((k * t1) / H); // = P·t1 / (H·ΔT1)
      return {
        dT,
        T: p.ambient + dT,
        electric: power * t1,
        absorbed: H * dT,
        lost: power * t1 - H * dT,
        rate: (power * on - k * dT) / H,
        cEstimate: (H * ratio - p.C) / p.m,
        jEstimate: CAL * ratio,
        on
      };
    };
    return { H, power, tOff, at, tau: k > 0 ? H / k : Infinity, steady: k > 0 ? power / k : Infinity };
  }
  M.register(
    'joule-heating',
    '電流熱效應：焦耳定律量熱實驗',
    '電磁學',
    'joule-heating',
    [
      P('current', '電流 I', 0.5, 2.5, 0.1, 2, 'A'),
      P('R', '電阻絲電阻 R', 1, 10, 0.5, 5, 'Ω'),
      P('m', '水的質量 m', 0.05, 0.5, 0.01, 0.2, 'kg'),
      P('C', '量熱器（含攪拌棒、電阻絲）熱容量 C', 0, 200, 10, 40, 'J/K'),
      P('k', '與環境的散熱係數 k（牛頓冷卻）', 0, 0.5, 0.01, 0.05, 'W/K'),
      P('ambient', '環境（初始）溫度', 10, 35, 1, 20, '°C'),
      P('offTime', '關閉電流的時刻（180＝全程通電）', 10, 180, 10, 120, 's')
    ],
    [
      metric('T', '水溫 T', '°C'),
      metric('electric', '電能 W = I²Rt', 'J'),
      metric('cEstimate', '由平均斜率推算的水比熱', 'J/(kg·K)')
    ],
    '(mc + C) dT/dt = I²R − k(T − T₀) · 無散熱：ΔT = I²Rt/(mc + C) · 散熱時 ΔT = (I²R/k)(1 − e^{−kt/(mc+C)}) · J = W/Q',
    '電阻絲電阻固定、電流恆定，電功率 P = I²R 全部變成熱。水、量熱器、攪拌棒與電阻絲隨時保持同溫（持續攪拌），整體熱容量 H = mc + C，水的比熱取 c = 4186 J/(kg·K)。與環境的熱交換用牛頓冷卻 k(T − T₀)，開始時水溫等於環境溫度 T₀；參數範圍內水溫最高約 89 °C，不考慮沸騰與蒸發。溫度—時間曲線用解析指數解：通電時 ΔT = (P/k)(1 − e^{−t/τ})，τ = H/k；關閉電流後 ΔT 以 e^{−(t − t關)/τ} 指數衰減；k = 0 時升溫為直線。推算值用「從開始到目前（或到關閉電流）」的平均斜率 ΔT/Δt：c推 = (P·t/ΔT − C)/m，熱功當量 J推 = W/Q（Q 以卡計，水 1 cal/(g·°C)、C 換算成 cal/K）；有散熱時 ΔT 偏小，推算值偏大。播放秒等於物理秒。',
    [
      '先把散熱係數設為 0，用溫度—時間圖的斜率推算水的比熱，結果與 4186 J/(kg·K) 相符嗎？再打開散熱，推算值偏大還是偏小？',
      '把電流加倍、其他不變，預測一開始的升溫速率變為幾倍；電阻加倍呢？',
      '提早關閉電流，觀察冷卻曲線；說明為何溫度愈高降得愈快，以及怎樣的器材設計能減小散熱誤差。'
    ],
    p => {
      const sys = model(p),
        events =
          sys.tOff < DURATION ? [{ t: sys.tOff, label: `關閉電流：ΔT = ${sys.at(sys.tOff).dT.toFixed(2)} °C` }] : [];
      return trajectory(
        DURATION,
        t => {
          const s = sys.at(t);
          return {
            // 溫度計液柱頂端（場景座標，0–100 °C 對應 y = 1.2–3.9）
            x: -1.55,
            y: 1.2 + (2.7 * Math.min(100, Math.max(0, s.T))) / 100,
            z: 0.35,
            T: s.T,
            dT: s.dT,
            electric: s.electric,
            absorbed: s.absorbed,
            lost: s.lost,
            rate: s.rate * 60,
            cEstimate: s.cEstimate,
            jEstimate: s.jEstimate,
            power: sys.power * s.on,
            on: s.on,
            stir: Math.sin(t * 2.4)
          };
        },
        {
          H: sys.H,
          power: sys.power,
          tOff: sys.tOff,
          tau: sys.tau,
          events,
          bounds: { min: [-4.2, -0.4, -1.6], max: [4.2, 4.6, 1.6] },
          hideGrid: () => true,
          hideFloor: true,
          hidePrimary: true,
          scaleNote: '量熱器示意。溫度計液柱高度與溫度成正比；攪拌棒上下移動表示持續攪拌使溫度均勻。',
          endLabel: '觀察 180 秒'
        }
      );
    },
    'models/joule-heating.js'
  );
  const def = M.defs.at(-1);
  def.initialView = { yaw: -0.45, pitch: 0.3 };
  def.plotMetrics = [
    metric('T', '水溫 T', '°C'),
    metric('rate', '升溫速率 dT/dt', '°C/min'),
    metric('electric', '電能 W', 'J'),
    metric('absorbed', '水與量熱器吸熱 HΔT', 'J'),
    metric('lost', '散失到環境的熱', 'J'),
    metric('cEstimate', '推算水比熱', 'J/(kg·K)'),
    metric('jEstimate', '推算熱功當量 J', 'J/cal'),
    metric('power', '電功率 I²R', 'W')
  ];
  M.JouleHeating = { model, C_WATER, CAL, DURATION };
})(typeof module !== 'undefined' && module.exports ? require('../mechanics-models.js') : globalThis.Mechanics);
