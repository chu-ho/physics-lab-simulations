'use strict';
// 向心力實驗（甩橡皮塞）：繩穿過玻璃管，下端掛重物 M 提供張力 T = Mg，橡皮塞 m 以管口為頂點做圓錐擺式等速圓周運動。
(function (M) {
  const { P, M: metric, trajectory } = M.helpers;
  const G = 9.81,
    K = 3, // 場景 1 m = 3 格
    TOP = 4.2, // 管口高度（場景）
    REV = 10; // 播放 10 圈（實驗上量 10 圈求週期）
  function solve(mGram, MGram, L) {
    const m = mGram / 1000,
      Mh = MGram / 1000;
    if (!(Mh > m)) return { valid: false, m, Mh, L, T: Mh * G };
    const T = Mh * G,
      cosPhi = m / Mh, // T cosφ = mg
      phi = Math.acos(cosPhi),
      omega = Math.sqrt(T / (m * L)), // T sinφ = mω²(L sinφ) ⇒ T = mω²L，與 φ 無關
      period = (2 * Math.PI) / omega,
      radius = L * Math.sin(phi);
    return {
      valid: true,
      m,
      Mh,
      L,
      T,
      cosPhi,
      phi,
      omega,
      period,
      radius,
      speed: omega * radius,
      centripetal: T * Math.sin(phi)
    };
  }
  M.register(
    'centripetal-stopper',
    '向心力實驗：甩橡皮塞',
    '圓周與轉動',
    'centripetal-stopper',
    [
      P('m', '橡皮塞質量 m', 5, 50, 1, 15, 'g'),
      P('M', '懸掛重物質量 M（張力 T = Mg）', 10, 500, 5, 150, 'g'),
      P('L', '繩長 L（管口到橡皮塞）', 0.2, 1, 0.05, 0.6, 'm'),
      { ...P('forces', '顯示力與向心力分量', 0, 1, 1, 1), visual: true }
    ],
    [
      metric('period', '週期 P', 's'),
      metric('coneAngle', '繩與鉛直夾角 φ', '°'),
      metric('radius', '轉動半徑 r = L sinφ', 'cm')
    ],
    'T = Mg · 水平：T sinφ = mω²(L sinφ) ⇒ T = mω²L（與 φ 無關） · 鉛直：T cosφ = mg ⇒ cosφ = m/M · P = 2π√(mL/(Mg))',
    '繩穿過光滑玻璃管，管與繩之間無摩擦，管口固定不動；重物 M 靜止，所以繩張力 T = Mg。繩質量與空氣阻力忽略，橡皮塞視為質點，做等速圓周運動。繩與鉛直方向夾角 φ 由 cosφ = m/M 決定，圓周在管口下方 L cosφ 的水平面上，半徑 r = L sinφ。張力的水平分量 T sinφ 就是向心力；因為半徑也帶 sinφ，T = mω²L 對任何 φ 都成立，課本「水平轉動」只是 M ≫ m、φ 接近 90° 的近似。M ≤ m 時張力不足以支撐橡皮塞的重量，無法穩定轉動，模擬只顯示提示，不播放轉動。若週期短於 0.6 s，畫面放慢播放，讀值仍為實際值。',
    [
      '固定 m 與 L，把 M 加為 4 倍，預測週期變為幾倍，再播放驗證。',
      '固定 m 與 M，改變繩長 L，繩與鉛直夾角 φ 會不會改變？轉動半徑呢？',
      '讓 M 只比 m 稍大，觀察圓錐角與轉動平面；為什麼 M ≤ m 時無法在水平面上轉動？'
    ],
    p => {
      const S = solve(p.m, p.M, p.L);
      if (!S.valid)
        return trajectory(
          4,
          () => ({
            x: 0,
            y: TOP - K * p.L,
            z: 0,
            fy: -S.m * G + S.T,
            period: 0,
            coneAngle: 0,
            radius: 0,
            droop: 90,
            speed: 0,
            omega: 0,
            centripetal: 0,
            tension: S.T,
            xCm: 0,
            revolutions: 0,
            physicalTime: 0
          }),
          {
            solution: S,
            K,
            TOP,
            slow: 1,
            events: [{ t: 0, label: 'M ≤ m：張力 Mg 不足以支撐橡皮塞重量 mg，無法維持轉動' }],
            hidePrimary: true,
            hideGrid: () => true,
            bounds: { min: [-K * p.L - 0.5, 0, -K * p.L - 0.5], max: [K * p.L + 0.5, TOP + 1.2, K * p.L + 0.5] },
            scaleNote: '1 m 畫成 3 格。',
            endLabel: '需 M > m 才能轉動'
          }
        );
      const slow = Math.max(1, Math.ceil(0.6 / S.period)),
        duration = REV * S.period * slow;
      const events = [
        { t: S.period * slow, label: `完成第 1 圈：週期 P = ${S.period.toFixed(3)} s` },
        { t: duration, label: `完成 ${REV} 圈：共 ${(REV * S.period).toFixed(2)} s` }
      ];
      const yc = TOP - K * p.L * S.cosPhi,
        R = K * S.radius;
      return trajectory(
        duration,
        tp => {
          const tt = tp / slow,
            a = S.omega * tt,
            c = Math.cos(a),
            s = Math.sin(a);
          return {
            x: R * c,
            y: yc,
            z: R * s,
            vx: -S.speed * s,
            vz: S.speed * c,
            fx: -S.centripetal * c,
            fz: -S.centripetal * s,
            angle: a,
            period: S.period,
            coneAngle: (S.phi * 180) / Math.PI,
            radius: 100 * S.radius,
            droop: 90 - (S.phi * 180) / Math.PI,
            speed: S.speed,
            omega: S.omega,
            centripetal: S.centripetal,
            tension: S.T,
            xCm: 100 * S.radius * c,
            revolutions: tt / S.period,
            physicalTime: tt
          };
        },
        {
          solution: S,
          K,
          TOP,
          slow,
          events,
          hidePrimary: true,
          hideGrid: () => true,
          bounds: {
            min: [-Math.max(R, 1) - 0.6, 0, -Math.max(R, 1) - 0.6],
            max: [Math.max(R, 1) + 0.6, TOP + 1.2, Math.max(R, 1) + 0.6]
          },
          scaleNote: '1 m 畫成 3 格' + (slow > 1 ? `；週期太短，畫面放慢 ${slow} 倍播放。` : '。'),
          endLabel: `完成 ${REV} 圈`
        }
      );
    },
    'models/centripetal-stopper.js'
  );
  const def = M.defs.at(-1);
  def.initialView = { yaw: -0.5, pitch: 0.35 };
  def.plotMetrics = [
    metric('xCm', '橡皮塞 x 座標', 'cm'),
    metric('speed', '橡皮塞速率 v', 'm/s'),
    metric('centripetal', '向心力 T sinφ', 'N'),
    metric('tension', '繩張力 T = Mg', 'N'),
    metric('droop', '繩低於水平的角度', '°'),
    metric('revolutions', '已轉圈數', '圈'),
    metric('physicalTime', '實際經過時間', 's')
  ];
  M.CentripetalStopper = { solve, G, K, TOP, REV };
})(typeof module !== 'undefined' && module.exports ? require('../mechanics-models.js') : globalThis.Mechanics);
