'use strict';
// 牛頓第二定律 F–a 實驗：水平（或傾斜平衡摩擦）軌道上的滑車由繩經滑輪的吊盤砝碼拉動，依序做 6 次量測。
// 模式 0：總質量固定，把砝碼逐一由滑車移到吊盤；模式 1：吊掛質量固定，滑車逐次加 100 g 加重塊。
(function (M) {
  const { P, M: metric, trajectory } = M.helpers;
  const G = 9.81,
    D = 0.5, // 起點到光電閘的距離（m）
    COAST = 0.08, // 通過光電閘後再走 8 cm 撞緩衝器停止
    START = 0.25, // 滑車中心起點（沿軌道，m）
    TRACK = 1.2, // 軌道長（m）
    NT = 6, // 量測次數
    BAR = 0.1, // 模式 1 每次加重 0.1 kg
    RUNCAP = 8, // 單次最長觀察（s）
    HOLD = 1; // 每次量測後停留（s）
  // 每次量測的質量組合與解析結果
  function trials(p) {
    const theta = p.compensate ? Math.atan(p.mu) : 0;
    const list = [];
    for (let i = 0; i < NT; i++) {
      const piece = p.piece / 1000;
      const cart = p.mode === 0 ? p.cart + (NT - 1 - i) * piece : p.cart + i * BAR,
        hang = p.mode === 0 ? (i + 1) * piece : p.hang / 1000;
      // (M + m)a = mg + Mg sinθ − μMg cosθ；靜摩擦係數取 μ，驅動力不足時不動
      const drive = hang * G + cart * G * Math.sin(theta) - p.mu * cart * G * Math.cos(theta);
      const moves = drive > 1e-12;
      const a = moves ? drive / (cart + hang) : 0;
      const tension = hang * (G - a);
      const tGate = moves ? Math.sqrt((2 * D) / a) : Infinity,
        tStop = moves ? Math.sqrt((2 * (D + COAST)) / a) : Infinity;
      list.push({
        index: i + 1,
        cart,
        hang,
        weight: hang * G,
        a,
        aApprox: (hang * G) / cart, // 「拉力 ≈ mg」且忽略吊盤質量的近似
        aIdeal: (hang * G) / (cart + hang),
        tension,
        moves,
        tGate,
        tStop,
        axis: p.mode === 0 ? hang * G : 1 / cart
      });
    }
    const finite = list.filter(r => r.moves).map(r => r.tStop);
    const run = Math.min(RUNCAP, finite.length ? Math.max(...finite) : 1);
    return { list, theta, run, slot: run + HOLD };
  }
  M.register(
    'force-acceleration',
    '牛頓第二定律：滑車的力與加速度',
    '牛頓定律',
    'force-acceleration',
    [
      P('mode', '模式：0 固定總質量改變拉力 1 固定拉力改變滑車質量', 0, 1, 1, 0),
      P('cart', '滑車質量 M₀（不含砝碼）', 0.2, 1, 0.05, 0.5, 'kg'),
      P('piece', '每個砝碼 Δm（模式 0，共 6 個）', 5, 50, 5, 10, 'g'),
      P('hang', '吊掛質量 m（模式 1）', 10, 100, 5, 30, 'g'),
      P('mu', '滾動摩擦係數 μ', 0, 0.1, 0.005, 0.02),
      P('compensate', '傾斜軌道平衡摩擦：0 否 1 是', 0, 1, 1, 1),
      { ...P('board', '顯示 a–F 記錄板', 0, 1, 1, 1), visual: true }
    ],
    [metric('speed', '滑車速率 v', 'm/s'), metric('accel', '本次加速度 a', 'm/s²'), metric('tension', '繩張力 T', 'N')],
    '滑車 Ma = T（摩擦已平衡）、吊盤 mg − T = ma ⇒ a = mg/(M + m)、T = Mmg/(M + m) · 以 mg 當拉力的相對誤差 (mg − T)/mg = m/(M + m) · 總質量固定時 a ∝ m 精確成正比 · 光電閘 a = 2D/t²',
    '滑車沿軌道由靜止出發，中心走 D = 50 cm 時車頭通過光電閘記下時間 t，以 a = 2D/t² 求加速度，再走 8 cm 撞緩衝器停止。繩與滑輪質量、滑輪摩擦與空氣阻力忽略，繩不伸長且與軌道平行；吊盤本身質量併入砝碼。滾動摩擦視為 μMg cosθ 的定力，靜摩擦係數取相同 μ，拉力不足時滑車不動。「平衡摩擦」把軌道傾斜 tanθ = μ，使重力沿軌道分量恰抵消摩擦（與滑車質量無關）。模式 0 的 6 個砝碼合計 6Δm，第 n 次把 n 個放在吊盤、其餘放在滑車上，系統總質量不變；模式 1 吊掛質量固定，滑車每次加 100 g。圖表為速度–時間，斜率即加速度；記錄板畫出 a–F（或 a–1/M）資料點與近似值比較。',
    [
      '模式 0、平衡摩擦：6 個資料點連成的直線是否通過原點？斜率代表什麼？',
      '關掉平衡摩擦、把 μ 調大，a–F 直線的截距如何改變？為什麼前幾次滑車可能不動？',
      '模式 1：吊掛質量加大時，用 mg/M 估計的加速度誤差如何變化？與 m/(M + m) 比較。'
    ],
    p => {
      const T = trials(p);
      const duration = NT * T.slot;
      const events = [];
      T.list.forEach((r, i) => {
        const t0 = i * T.slot;
        if (!r.moves) events.push({ t: t0 + 0.01, label: `第 ${r.index} 次：拉力小於最大靜摩擦，滑車不動` });
        else if (r.tGate <= T.run)
          events.push({
            t: t0 + r.tGate,
            label: `第 ${r.index} 次：mg = ${r.weight.toFixed(3)} N、t = ${r.tGate.toFixed(3)} s、a = ${r.a.toFixed(3)} m/s²`
          });
        else events.push({ t: t0 + T.run, label: `第 ${r.index} 次：觀察時間內未到光電閘` });
      });
      const state = t => {
        const i = Math.min(NT - 1, Math.floor(t / T.slot)),
          r = T.list[i],
          tau = t - i * T.slot,
          stop = Math.min(r.tStop, T.run),
          moving = r.moves && tau < stop,
          tt = Math.min(tau, stop),
          disp = r.moves ? 0.5 * r.a * tt * tt : 0;
        return {
          i,
          r,
          tau,
          moving,
          disp,
          v: moving ? r.a * tt : 0,
          gatePassed: r.moves && tau >= r.tGate && r.tGate <= T.run
        };
      };
      return trajectory(
        duration,
        t => {
          const q = state(t),
            r = q.r,
            u = [Math.cos(T.theta), -Math.sin(T.theta)],
            sAlong = START + q.disp;
          return {
            // 場景：1 m = 4 格，軌道右端在 (2.4, 3.4)
            x: 2.4 + 4 * (sAlong - TRACK) * u[0],
            y: 3.6 + 4 * (sAlong - TRACK) * u[1],
            z: 0,
            vx: q.v * u[0],
            vy: q.v * u[1],
            fx: q.moving ? r.tension * u[0] : 0,
            fy: q.moving ? r.tension * u[1] : 0,
            trialNo: r.index,
            trialTime: q.tau,
            displacement: 100 * q.disp,
            speed: q.v,
            accel: r.a,
            tension: q.moving ? r.tension : r.weight,
            hangWeight: r.weight,
            approxError: r.moves ? (100 * (r.weight - r.tension)) / r.weight : 0, // (mg − T)/mg；平衡摩擦時 = m/(M+m)
            accelMeasured: q.gatePassed ? (2 * D) / (r.tGate * r.tGate) : 0,
            gatePassed: q.gatePassed ? 1 : 0,
            moving: q.moving ? 1 : 0
          };
        },
        {
          events,
          trials: T.list,
          theta: T.theta,
          slot: T.slot,
          runTime: T.run,
          geometry: { D, COAST, START, TRACK, K: 4, R0: [2.4, 3.4] },
          mode: p.mode,
          totalMass: p.mode === 0 ? p.cart + (NT * p.piece) / 1000 : null,
          hidePrimary: true,
          hideGrid: () => true,
          hideFloor: true,
          bounds: { min: [-3.4, -0.1, -1.4], max: [3.3, 6.6, 0.9] },
          scaleNote: '1 m 畫成 4 格；6 次量測依序播放，每次由靜止釋放。',
          endLabel: '6 次量測完成'
        }
      );
    },
    'models/force-acceleration.js'
  );
  const def = M.defs.at(-1);
  def.initialView = { yaw: -0.3, pitch: 0.22 };
  def.plotMetrics = [
    metric('speed', '滑車速率（斜率 = a）', 'm/s'),
    metric('displacement', '滑車位移', 'cm'),
    metric('tension', '繩張力 T', 'N'),
    metric('hangWeight', '吊掛重 mg', 'N'),
    metric('approxError', '以 mg 當拉力的誤差 (mg−T)/mg', '%'),
    metric('accelMeasured', '光電閘量得 a = 2D/t²', 'm/s²'),
    metric('trialNo', '量測次序', '次')
  ];
  M.ForceAcceleration = { trials, G, D, COAST, START, TRACK, NT, BAR };
})(typeof module !== 'undefined' && module.exports ? require('../mechanics-models.js') : globalThis.Mechanics);
