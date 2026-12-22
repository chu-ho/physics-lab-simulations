'use strict';
// 牛頓第一定律：伽利略雙斜面理想實驗。小球由左斜面高度 h 靜止釋放，滾上傾角可調的右斜面（0° 為水平面）。
// 沿軌道路徑座標 s 做分段等加速度解析計算（s < 0 左斜面、s > 0 右斜面），摩擦（或滾動阻力）每段方向固定。
(function (M) {
  const { P, M: metric, trajectory, rad } = M.helpers;
  const G = 9.81,
    SLOW = 4, // 播放 4 秒 = 實際 1 秒
    RIGHT = 1.5, // 右側軌道水平長度（m）
    K = 4, // 場景 1 m = 4 格
    TMAX = 10, // 最長觀察的實際時間（s）
    TOP = 0.6, // 右斜面最高 0.6 m（陡時軌道較短）
    BALL = 0.03; // 畫面上小球半徑（m），只用於繪圖與轉角
  // 回傳分段運動：每段 { t0, s0, v0, a, side, dur }
  function motion(h, theta1, theta2, mu, body) {
    const th1 = rad(theta1),
      th2 = rad(theta2),
      f = body === 1 ? 5 / 7 : 1, // 實心球純滾動：(7/5)m a = 外力沿斜面分量
      L1 = h / Math.sin(th1),
      L2 = th2 > 0 ? Math.min(RIGHT / Math.cos(th2), TOP / Math.sin(th2)) : RIGHT;
    const segs = [];
    let s = -L1,
      v = 0,
      t = 0,
      status = 'running';
    for (let iter = 0; iter < 600 && t < TMAX - 1e-12; iter++) {
      const side = s < 0 || (s === 0 && v < 0) ? 'L' : 'R';
      const th = side === 'L' ? th1 : th2,
        gs = side === 'L' ? G * Math.sin(th1) : -G * Math.sin(th2),
        fr = mu * G * Math.cos(th);
      let sigma;
      if (v === 0) {
        if (Math.abs(s) < 1e-6) {
          s = 0; // 振幅衰減到微米以下：視為停在底部（避免芝諾式無限分段）
          status = 'stopped';
          break;
        }
        if (Math.abs(gs) <= fr + 1e-12 || (s === 0 && side === 'R' && theta2 > 0)) {
          status = 'stopped';
          break;
        }
        sigma = Math.sign(gs);
      } else sigma = Math.sign(v);
      const a = f * (gs - sigma * fr);
      const cands = [];
      if (v !== 0 && a * sigma < 0) cands.push({ tau: -v / a, kind: 'rest' });
      const reach = (target, kind) => {
        const d = target - s;
        if (Math.abs(a) < 1e-14) {
          if (v !== 0 && d / v > 0) cands.push({ tau: d / v, kind });
          return;
        }
        const disc = v * v + 2 * a * d;
        if (disc < 0) return;
        const r = Math.sqrt(disc),
          roots = [(-v + r) / a, (-v - r) / a].filter(x => x > 0);
        if (roots.length) cands.push({ tau: Math.min(...roots), kind });
      };
      if (side === 'L' && sigma > 0) reach(0, 'corner');
      if (side === 'R' && sigma < 0) reach(0, 'corner');
      if (side === 'R' && sigma > 0) reach(L2, 'exit');
      cands.sort((x, y) => x.tau - y.tau);
      let ev = cands[0] || { tau: Infinity, kind: 'none' };
      // 同時到達靜止與邊界時，以靜止優先（無摩擦回到同高）
      if (
        cands.length > 1 &&
        cands[0].kind !== 'rest' &&
        cands[1].kind === 'rest' &&
        cands[1].tau - cands[0].tau < 1e-9
      )
        ev = cands[1];
      let tau = ev.tau,
        kind = ev.kind;
      if (tau > TMAX - t) {
        tau = TMAX - t;
        kind = 'cap';
      }
      segs.push({ t0: t, s0: s, v0: v, a, side, dur: tau, kind });
      t += tau;
      s = s + v * tau + 0.5 * a * tau * tau;
      v = v + a * tau;
      if (kind === 'rest') v = 0;
      if (kind === 'corner') s = 0;
      if (kind === 'exit') {
        s = L2;
        status = 'exit';
        break;
      }
      if (kind === 'cap') {
        status = 'cap';
        break;
      }
    }
    if (status === 'running') status = 'settled';
    const at = time => {
      const tt = Math.max(0, time);
      let lo = 0,
        hi = segs.length - 1;
      if (!segs.length || tt >= t)
        return { s, v: status === 'exit' || status === 'cap' ? v : 0, side: s < 0 ? 'L' : 'R' };
      while (lo < hi) {
        const mid = (lo + hi + 1) >> 1;
        if (segs[mid].t0 <= tt) lo = mid;
        else hi = mid - 1;
      }
      const g = segs[lo],
        d = Math.min(g.dur, tt - g.t0);
      return { s: g.s0 + g.v0 * d + 0.5 * g.a * d * d, v: g.v0 + g.a * d, side: g.side };
    };
    const place = q => {
      const th = q.s < 0 ? th1 : th2;
      return { X: q.s * Math.cos(th), Y: Math.abs(q.s) * Math.sin(th), th: q.s < 0 ? -th1 : th2 };
    };
    return { segs, status, tEnd: t, sEnd: s, vEnd: v, L1, L2, f, th1, th2, at, place };
  }
  M.register(
    'inertia-first-law',
    '牛頓第一定律：伽利略雙斜面理想實驗',
    '牛頓定律',
    'inertia-first-law',
    [
      P('h', '釋放高度 h', 0.05, 0.4, 0.05, 0.2, 'm'),
      P('theta1', '左斜面傾角 θ₁', 15, 60, 1, 30, '°'),
      P('theta2', '右斜面傾角 θ₂（0° = 水平面）', 0, 60, 1, 15, '°'),
      P('mu', '阻力係數 μ（滑動：動摩擦；滾動：滾動阻力）', 0, 0.3, 0.01, 0),
      P('body', '物體：0 純滑動質點 1 實心球純滾動', 0, 1, 1, 0),
      { ...P('guides', '顯示高度標記線', 0, 1, 1, 1), visual: true }
    ],
    [metric('speed', '速率 v', 'm/s'), metric('height', '離底部高度', 'cm'), metric('lost', '機械能損失', '%')],
    '無摩擦：mgh = mgh′ ⇒ h′ = h，右斜面路程 h/sinθ₂ · θ₂ → 0 時路程 → ∞（等速直線） · 有阻力：h′ = h(1 − μcotθ₁)/(1 + μcotθ₂) · 滾動 v = √(5/7)·√(2gh)',
    '小球沿兩段直線斜面運動，底部轉角視為平滑、不損失能量；右側軌道水平長度 1.5 m（陡斜面時最高 0.6 m），小球到達末端即結束觀察。阻力為定值 μN，與速率無關：純滑動時為動摩擦，實心球純滾動時視為滾動阻力（靜摩擦不作功）。滾動時動能含轉動 ½Iω²，I = (2/5)mr²，沿斜面加速度為滑動的 5/7，速度為 √(5/7) 倍，但回到的高度相同。小球靜止時若重力沿斜面分量不超過 μN（取靜摩擦係數等於 μ），便停止不動。播放 4 秒代表實際 1 秒，最長觀察實際 10 秒；畫面上小球大小為示意。',
    [
      '無摩擦時把右斜面由 30° 降到 10°，小球到達的高度與沿斜面的路程各有什麼變化？',
      '把右斜面降到 0°，小球在水平面上的速度會不會改變？由此推論不受外力時物體的運動狀態。',
      '加入阻力後，比較滑動與滾動兩種情況：誰比較快？誰爬得比較高？'
    ],
    p => {
      const run = motion(p.h, p.theta1, p.theta2, p.mu, p.body);
      const hold = run.status === 'exit' || run.status === 'cap' ? 0 : 0.25;
      const duration = Math.min(TMAX, run.tEnd + hold) * SLOW || 2;
      const E0 = G * p.h; // 每單位質量
      const events = [];
      let firstBottom = true,
        tops = 0;
      for (const g of run.segs) {
        const end = g.t0 + g.dur;
        if (g.kind === 'corner' && firstBottom) {
          firstBottom = false;
          const v = Math.abs(g.v0 + g.a * g.dur);
          events.push({ t: end * SLOW, label: `到達底部：v = ${v.toFixed(2)} m/s` });
        } else if (g.kind === 'rest' && g.side === 'R' && tops < 3) {
          tops++;
          const sTop = g.s0 + g.v0 * g.dur + 0.5 * g.a * g.dur * g.dur;
          events.push({
            t: end * SLOW,
            label: `右側最高點：h′ = ${(100 * sTop * Math.sin(run.th2)).toFixed(1)} cm，沿斜面 ${(100 * sTop).toFixed(1)} cm`
          });
        } else if (g.kind === 'exit') {
          events.push({
            t: end * SLOW,
            label: `到達軌道末端：v = ${Math.abs(g.v0 + g.a * g.dur).toFixed(2)} m/s，仍在前進`
          });
        }
      }
      if (!run.segs.length) events.push({ t: 0, label: '阻力過大：重力沿斜面分量不足以讓小球起動' });
      const ideal = p.theta2 > 0 ? p.h / Math.sin(run.th2) : Infinity;
      return trajectory(
        duration,
        tp => {
          const q = run.at(tp / SLOW),
            pl = run.place(q),
            KE = (0.5 * q.v * q.v) / run.f,
            PE = G * pl.Y,
            dirTh = q.s < 0 ? run.th1 : run.th2,
            sign = q.s < 0 ? -1 : 1;
          return {
            x: K * pl.X,
            y: K * pl.Y + 0.15,
            z: 0,
            vx: q.v * Math.cos(dirTh),
            vy: sign * q.v * Math.sin(dirTh),
            pathS: q.s,
            slope: pl.th,
            speed: Math.abs(q.v),
            height: 100 * pl.Y,
            lost: E0 > 0 ? (100 * Math.max(0, E0 - PE - KE)) / E0 : 0,
            kineticShare: E0 > 0 ? (100 * KE) / E0 : 0,
            rightDistance: q.s > 0 ? 100 * q.s : 0,
            physicalTime: tp / SLOW,
            spin: q.s / BALL
          };
        },
        {
          events,
          run,
          K,
          ballScene: K * BALL,
          ideal,
          finalHeight: (() => {
            let best = null;
            for (const g of run.segs)
              if (g.kind === 'rest' && g.side === 'R') {
                const sTop = g.s0 + g.v0 * g.dur + 0.5 * g.a * g.dur * g.dur;
                best = sTop;
                break;
              }
            return best;
          })(),
          hidePrimary: true,
          hideGrid: () => true,
          bounds: {
            min: [-K * run.L1 * Math.cos(run.th1) - 0.4, -0.3, -1.2],
            max: [K * run.L2 * Math.cos(run.th2) + 0.4, K * Math.max(p.h, run.L2 * Math.sin(run.th2)) + 1.4, 1.2]
          },
          scaleNote: '1 m 畫成 4 格（斜面角度為真實比例）；播放 4 秒代表實際 1 秒，小球大小為示意。',
          endLabel:
            run.status === 'exit'
              ? '小球到達軌道末端，仍在前進'
              : run.status === 'cap'
                ? '觀察時間結束'
                : !run.segs.length
                  ? '阻力過大，小球未起動'
                  : '小球停止'
        }
      );
    },
    'models/inertia-first-law.js'
  );
  const def = M.defs.at(-1);
  def.initialView = { yaw: -0.25, pitch: 0.18 };
  def.plotMetrics = [
    metric('speed', '速率', 'm/s'),
    metric('height', '離底部高度', 'cm'),
    metric('kineticShare', '動能占初始機械能', '%'),
    metric('lost', '機械能損失', '%'),
    metric('rightDistance', '右斜面上沿斜面路程', 'cm'),
    metric('physicalTime', '實際經過時間', 's')
  ];
  M.InertiaFirstLaw = { motion, G, SLOW, RIGHT, K, TMAX };
})(typeof module !== 'undefined' && module.exports ? require('../mechanics-models.js') : globalThis.Mechanics);
