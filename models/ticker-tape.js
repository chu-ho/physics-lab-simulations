'use strict';
// 打點計時器紙帶：滑車受定力等加速度運動，計時器每 1/f 秒打一點，每 5 點取一計數點。
// 由相鄰計數點距離 s 求平均速度 s/T（標在區間時間中點）與加速度（v̄–t 最小平方斜率），和真值比較。
(function (M) {
  const { P, M: metric, trajectory, G } = M.helpers;
  const TRACK = 1.0, // 滑車可行進距離 m
    MAX_TIME = 2.0, // 最長記錄時間 s
    SLOW = 5, // 播放 1 秒 = 0.2 秒實際時間
    PER_COUNT = 5, // 每 5 點取一計數點
    K = 5, // 場景：1 m = 5 格
    TIMER_X = -3.6,
    REAR0 = -3.0; // 滑車後端起點（場景 x）
  // 加速度：模式 0 直接設定；模式 1 由懸掛重物與動摩擦決定 a = (m − μM)g/(M + m)
  function acceleration(p) {
    if (!p.mode) return p.a;
    return ((p.hang - p.mu * p.cart) * G) / (p.cart + p.hang);
  }
  function motion(p) {
    let a = acceleration(p);
    const v0 = p.v0;
    // 減速而初速為零：靜摩擦撐住，不動
    if (a < 0 && v0 === 0) a = 0;
    const tStop = a < 0 ? v0 / -a : Infinity;
    const x = t => {
      const u = Math.min(t, tStop);
      return v0 * u + 0.5 * a * u * u;
    };
    const v = t => (t < tStop ? v0 + a * t : 0);
    let tTravel = Infinity;
    if (a > 0) tTravel = (2 * TRACK) / (v0 + Math.sqrt(v0 * v0 + 2 * a * TRACK));
    else if (a === 0 && v0 > 0) tTravel = TRACK / v0;
    else if (a < 0 && x(tStop) >= TRACK) tTravel = (2 * TRACK) / (v0 + Math.sqrt(Math.max(0, v0 * v0 + 2 * a * TRACK)));
    const tEnd = Math.min(MAX_TIME, tTravel);
    return { a, v0, tStop, tEnd, x, v };
  }
  // 紙帶：點、計數點、相鄰距離、中點平均速度、最小平方加速度（前綴和，方便逐步顯示）
  function tape(run, f) {
    const tau = 1 / f,
      T = PER_COUNT * tau,
      nDots = Math.floor(run.tEnd * f + 1e-9);
    const dots = [];
    for (let n = 0; n <= nDots; n++) dots.push({ n, t: n * tau, x: run.x(n * tau) });
    const counts = dots.filter(d => d.n % PER_COUNT === 0);
    const intervals = [];
    for (let i = 0; i + 1 < counts.length; i++) {
      const s = counts[i + 1].x - counts[i].x;
      intervals.push({
        i,
        tStart: counts[i].t,
        tEnd: counts[i + 1].t,
        tMid: (counts[i].t + counts[i + 1].t) / 2,
        s,
        vBar: s / T
      });
    }
    // 只用滑車停止前的區間求加速度
    const prefix = [{ n: 0, St: 0, Sv: 0, Stt: 0, Stv: 0 }];
    for (const q of intervals) {
      const last = prefix.at(-1);
      const use = q.tEnd <= run.tStop + 1e-12;
      prefix.push(
        use
          ? {
              n: last.n + 1,
              St: last.St + q.tMid,
              Sv: last.Sv + q.vBar,
              Stt: last.Stt + q.tMid * q.tMid,
              Stv: last.Stv + q.tMid * q.vBar
            }
          : last
      );
    }
    const fit = m => {
      const q = prefix[Math.max(0, Math.min(prefix.length - 1, m))];
      const den = q.n * q.Stt - q.St * q.St;
      if (q.n < 2 || Math.abs(den) < 1e-15) return { ok: false, a: 0, b: 0 };
      const a = (q.n * q.Stv - q.St * q.Sv) / den;
      return { ok: true, a, b: (q.Sv - a * q.St) / q.n, n: q.n };
    };
    return { tau, T, dots, counts, intervals, fit };
  }
  M.register(
    'ticker-tape',
    '打點計時器紙帶：等加速度運動',
    '運動學',
    'ticker-tape',
    [
      P('mode', '加速度來源：0 直接設定 1 懸掛重物＋摩擦', 0, 1, 1, 0),
      P('a', '加速度 a（模式 0）', 0, 3, 0.05, 1.2, 'm/s²'),
      P('v0', '第一點時的速度', 0, 1, 0.05, 0, 'm/s'),
      P('hang', '懸掛重物 m（模式 1）', 0.01, 0.5, 0.01, 0.1, 'kg'),
      P('cart', '滑車質量 M（模式 1）', 0.2, 2, 0.1, 0.5, 'kg'),
      P('mu', '動摩擦係數 μ（模式 1）', 0, 0.5, 0.01, 0.05),
      P('freq', '打點頻率 f', 10, 100, 5, 50, 'Hz'),
      { ...P('graphs', '顯示 x–t 與 v–t 小圖', 0, 1, 1, 1), visual: true }
    ],
    [
      metric('v', '滑車瞬時速度', 'm/s'),
      metric('tapeV', '紙帶最新區間平均速度', 'm/s'),
      metric('aTape', '紙帶推得加速度', 'm/s²')
    ],
    '計數點間隔 T = 5/f · 平均速度 v̄ = s/T 等於區間中點的瞬時速度 · 相鄰間距差 Δs = aT² · 模式 1：a = (m − μM)g/(M + m)',
    '滑車在水平軌道上做等加速度直線運動，紙帶與滑車一起移動，計時器每 1/f 秒在紙帶上打一點（第一點 t = 0）。每 5 點取一個計數點，50 Hz 時 T = 0.1 s。平均速度 v̄ = s/T 標在區間時間中點（讀值顯示最新完成區間的 v̄）；等加速度時它恰等於該時刻的瞬時速度。紙帶推得的加速度用 v̄–t 點的最小平方直線斜率（播放中只用已完成的區間；未滿兩區間時顯示 0）。模式 1 忽略繩、滑輪質量與摩擦及紙帶阻力，懸掛重物與滑車加速度相同；若 m < μM 且初速為零，靜摩擦使滑車不動；有初速則減速到停止，停止後的區間不列入加速度計算。滑車最多走 1.0 m 或記錄 2 秒。場景 1 m = 5 格；播放 1 秒代表 0.2 秒實際時間，圖表橫軸換算為實際時間。',
    [
      '設定 a = 1.2 m/s²、50 Hz，預測相鄰計數點的距離每次增加多少公分，再看紙帶上的間距標示核對。',
      '把頻率改成 25 Hz，計數點間隔 T 與間距差 Δs 各變成幾倍？推得的加速度會改變嗎？',
      '切到懸掛重物模式，增加摩擦係數到滑車剛好不動，記下此時 m 與 μM 的關係。'
    ],
    p => {
      const run = motion(p),
        tp = tape(run, p.freq),
        finalFit = tp.fit(tp.intervals.length),
        duration = run.tEnd * SLOW;
      const events = tp.counts.slice(1).map((c, i) => ({
        t: c.t * SLOW,
        label: `計數點 ${i + 1}：s${i + 1} = ${(tp.intervals[i].s * 100).toFixed(2)} cm，v̄ = ${tp.intervals[i].vBar.toFixed(3)} m/s（t = ${tp.intervals[i].tMid.toFixed(2)} s）`
      }));
      if (Number.isFinite(run.tStop) && run.tStop < run.tEnd) events.push({ t: run.tStop * SLOW, label: '滑車停止' });
      events.sort((a, b) => a.t - b.t);
      return trajectory(
        duration,
        t => {
          const tPhys = t / SLOW,
            done = tp.intervals.filter(q => q.tEnd <= tPhys + 1e-12),
            fit = tp.fit(done.length);
          // 最新完成區間的平均速度（屬於該區間的時間中點，不是此刻）
          const tapeV = done.length ? done.at(-1).vBar : 0;
          const x = run.x(tPhys),
            v = run.v(tPhys),
            aNow = tPhys < run.tStop ? run.a : 0;
          return {
            x: REAR0 + K * x,
            y: 0.4,
            z: 0,
            vx: v * K,
            fx: aNow,
            tPhys,
            xcm: x * 100,
            v,
            tapeV,
            aTape: fit.ok ? fit.a : 0,
            aTrue: aNow,
            dots: tp.dots.filter(d => d.t <= tPhys + 1e-12).length,
            spacing: done.length ? done.at(-1).s * 100 : 0
          };
        },
        {
          run,
          tape: tp,
          finalFit,
          slow: SLOW,
          scene: { K, TIMER_X, REAR0, TRACK },
          events,
          plotAxis: { key: 'tPhys', label: '實際時間', unit: 's' },
          schematic: true,
          hidePrimary: true,
          hideGrid: () => true,
          hideFloor: true,
          bounds: { min: [-5, p.mode ? -5.6 : -0.6, -1.5], max: [4, 4.1, 2.8] },
          scaleNote: '場景 1 m = 5 格；前方攤開的紙帶與上方小圖同步顯示已打的點。播放 1 秒 = 實際 0.2 秒。',
          endLabel: finalFit.ok
            ? `紙帶推得 a = ${finalFit.a.toFixed(3)} m/s²（真值 ${run.a.toFixed(3)} m/s²）`
            : '計數區間不足兩段，無法求加速度'
        }
      );
    },
    'models/ticker-tape.js'
  );
  const def = M.defs.at(-1);
  def.initialView = { yaw: -0.2, pitch: 0.6 };
  def.plotMetrics = [
    metric('xcm', '滑車位移 x', 'cm'),
    metric('v', '瞬時速度', 'm/s'),
    metric('tapeV', '紙帶最新區間平均速度', 'm/s'),
    metric('aTape', '紙帶推得加速度', 'm/s²'),
    metric('aTrue', '真實加速度', 'm/s²'),
    metric('spacing', '最新相鄰計數點距離', 'cm'),
    metric('dots', '已打點數', '點')
  ];
  M.TickerTape = { acceleration, motion, tape, TRACK, MAX_TIME, SLOW, PER_COUNT, K, TIMER_X, REAR0 };
})(typeof module !== 'undefined' && module.exports ? require('../mechanics-models.js') : globalThis.Mechanics);
