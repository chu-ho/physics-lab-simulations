/* Two driven pistons: uniform reversible-adiabatic gas or a matched linear spring. */
(function (M) {
  'use strict';
  const { P, M: metric, trajectory } = M.helpers;
  M.register(
    'adiabatic-pistons',
    '鉛直絕熱汽缸：快慢壓縮比較',
    '熱學',
    'adiabatic-pistons',
    [
      P('mode', '右側：0彈簧／1氣體', 0, 1, 1, 0),
      P('mass', '每個活塞質量', 1, 20, 1, 10, 'kg'),
      P('A', '活塞面積', 0.005, 0.02, 0.001, 0.01, 'm²'),
      P('h0', '初始氣柱高度', 0.3, 1, 0.1, 0.6, 'm'),
      P('T0', '初始氣體溫度', 200, 500, 10, 300, 'K'),
      P('gamma', '比熱比γ', 1.4, 1.7, 0.05, 1.65),
      P('load', '追加壓力／初始向上力', 0, 0.8, 0.1, 0.3),
      P('leftRamp', '左加壓時間（短=快）', 0.04, 2, 0.04, 2, 's'),
      P('rightRamp', '右加壓時間（短=快）', 0.04, 2, 0.04, 0.04, 's'),
      P('damping', '活塞阻尼比', 0, 0.4, 0.02, 0.08),
      { ...P('particles', '氣體粒子示意', 0, 1, 1, 1), visual: true }
    ],
    [
      metric('temperature', '左氣體溫度', 'K'),
      metric('pressure', '左氣體壓力', 'Pa'),
      metric('rightHeight', '右活塞高度', 'm')
    ],
    'P=P₀(h₀/h)^γ；T=T₀(h₀/h)^(γ−1)；Mḧ=AP−AP外−Mg−F追加(t)−cḣ',
    '兩個獨立無摩擦導向活塞，左為理想氣體，右可選氣體或線性彈簧；外氣壓固定100kPa、g=9.81。初始氣壓P₀=P外+Mg/A，氣體莫耳數由P₀Ah₀=nRT₀決定。右彈簧初始力相同，切線剛度k=γP₀A/h₀與氣體在初始點匹配。追加向下壓力以半餘弦從零平滑增加，相同終值、時間可分別設定。氣體採每一瞬間空間均勻、內部可逆絕熱近似；快壓只表示相對活塞機械週期較快，不模擬聲波、非均勻碰撞或熵產生。活塞阻尼耗能流到外部環境，不加回氣體；氣體仍滿足PV^γ固定。能量帳包括氣體內能／彈性位能、活塞動能、外氣壓與重力位能、外力作功及阻尼耗能。任一活塞到0.12h₀或1.8h₀裝置界線前停止，不推演碰撞，最多6秒。粒子僅為氣體示意，非熱力學數值來源。',
    [
      '先預測：追加壓力相同，慢慢加壓和突然加壓，哪一邊的活塞會壓過頭再彈回？右側設成氣體後播放，比較兩側活塞的運動與溫度。',
      '氣體與匹配初始剛度的彈簧，在較大壓縮時為何不再相同？'
    ],
    p => {
      const Pa = 1e5,
        g = 9.81,
        P0 = Pa + (p.mass * g) / p.A,
        F0 = P0 * p.A,
        F = p.load * F0,
        k = (p.gamma * F0) / p.h0,
        c = 2 * p.damping * Math.sqrt(p.mass * k),
        U0 = (P0 * p.A * p.h0) / (p.gamma - 1),
        Ls = p.h0 + F0 / k,
        base = 0.15,
        radius = Math.sqrt(p.A / Math.PI),
        sep = Math.max(0.2, radius * 3),
        ramp = (t, tau) => (t >= tau ? 1 : 0.5 * (1 - Math.cos((Math.PI * t) / tau)));
      const evaluate = (h, right) => {
          if (right && p.mode === 0) return { force: k * (Ls - h), U: 0.5 * k * (Ls - h) ** 2 };
          const ratio = p.h0 / Math.max(h, 0.03 * p.h0),
            P = P0 * Math.pow(ratio, p.gamma),
            T = p.T0 * Math.pow(ratio, p.gamma - 1);
          return { force: p.A * P, U: U0 * Math.pow(ratio, p.gamma - 1), P, T };
        },
        f = (t, s) => {
          const d = Array(8).fill(0);
          for (let i = 0; i < 2; i++) {
            const h = s[2 * i],
              v = s[2 * i + 1],
              force = evaluate(h, !!i).force,
              push = F * ramp(t, i ? p.rightRamp : p.leftRamp);
            d[2 * i] = v;
            d[2 * i + 1] = (force - F0 - push - c * v) / p.mass;
            d[4 + i] = -push * v;
            d[6 + i] = c * v * v;
          }
          return d;
        },
        rk = (t, s, h) => {
          const a = f(t, s),
            b = f(
              t + h / 2,
              s.map((v, j) => v + (h * a[j]) / 2)
            ),
            c = f(
              t + h / 2,
              s.map((v, j) => v + (h * b[j]) / 2)
            ),
            d = f(
              t + h,
              s.map((v, j) => v + h * c[j])
            );
          return s.map((v, j) => v + (h * (a[j] + 2 * b[j] + 2 * c[j] + d[j])) / 6);
        },
        gap = s => Math.min(s[0] - 0.12 * p.h0, s[2] - 0.12 * p.h0, 1.8 * p.h0 - s[0], 1.8 * p.h0 - s[2]);
      const rows = [[0, p.h0, 0, p.h0, 0, 0, 0, 0, 0]],
        dt = Math.min(0.001, 0.02 / Math.sqrt(k / p.mass));
      let duration = 6,
        endLabel = '6秒觀察結束';
      for (let t = 0; t < 6 - 1e-12; ) {
        const a = rows.at(-1),
          step = Math.min(dt, 6 - t),
          s = rk(t, a.slice(1), step);
        if (gap(s) <= 0) {
          let lo = 0,
            hi = step;
          for (let j = 0; j < 40; j++) {
            const mid = (lo + hi) / 2;
            if (gap(rk(t, a.slice(1), mid)) > 0) lo = mid;
            else hi = mid;
          }
          const h = (lo + hi) / 2;
          duration = t + h;
          rows.push([duration, ...rk(t, a.slice(1), h)]);
          endLabel = '活塞到達裝置界線，碰撞前停止';
          break;
        }
        t += step;
        rows.push([t, ...s]);
      }
      const initialRight = evaluate(p.h0, true).U + F0 * p.h0,
        initialLeft = U0 + F0 * p.h0;
      const sample = t => {
        let lo = 0,
          hi = rows.length - 1;
        while (hi - lo > 1) {
          const mid = (lo + hi) >> 1;
          if (rows[mid][0] <= t) lo = mid;
          else hi = mid;
        }
        const a = rows[lo],
          s = rk(a[0], a.slice(1), Math.max(0, t - a[0])),
          der = f(t, s),
          left = evaluate(s[0], false),
          right = evaluate(s[2], true),
          Kl = 0.5 * p.mass * s[1] * s[1],
          Kr = 0.5 * p.mass * s[3] * s[3],
          El = Kl + left.U + F0 * s[0],
          Er = Kr + right.U + F0 * s[2];
        return {
          x: -sep,
          y: base + s[0],
          z: 0,
          vy: s[1],
          fy: p.mass * der[1],
          x2: sep,
          y2: base + s[2],
          z2: 0,
          vy2: s[3],
          fy2: p.mass * der[3],
          height: s[0],
          rightHeight: s[2],
          temperature: left.T,
          pressure: left.P,
          volume: p.A * s[0],
          rightForce: right.force,
          internalEnergy: left.U,
          rightStoredEnergy: right.U,
          leftPistonK: Kl,
          rightPistonK: Kr,
          leftWork: s[4],
          rightWork: s[5],
          leftHeat: s[6],
          rightHeat: s[7],
          leftEnergyResidual: El - initialLeft + s[6] - s[4],
          rightEnergyResidual: Er - initialRight + s[7] - s[5],
          adiabaticInvariant: (left.P / P0) * Math.pow(s[0] / p.h0, p.gamma),
          leftPush: F * ramp(t, p.leftRamp),
          rightPush: F * ramp(t, p.rightRamp),
          ...(p.mode ? { rightGasTemperature: right.T, rightGasPressure: right.P } : {})
        };
      };
      return trajectory(duration, sample, {
        radius,
        sep,
        base,
        ceiling: base + 1.9 * p.h0,
        initialPressure: P0,
        initialInternalEnergy: U0,
        matchedSpringK: k,
        springNaturalLength: Ls,
        moles: (P0 * p.A * p.h0) / (8.31446261815324 * p.T0),
        minimumSceneScale: 1.5 * (p.h0 + 0.5),
        events: [
          { t: 0, label: '由兩側靜力平衡開始加壓' },
          ...[
            [p.leftRamp, '左加壓達終值'],
            [p.rightRamp, '右加壓達終值']
          ]
            .filter(x => x[0] <= duration)
            .map(([t, label]) => ({ t, label }))
        ].sort((a, b) => a.t - b.t),
        endLabel,
        bounds: {
          min: [-sep - radius - 0.1, 0, -radius - 0.1],
          max: [sep + radius + 0.1, base + 2.1 * p.h0, radius + 0.1]
        }
      });
    },
    'models/adiabatic-pistons.js'
  );
  M.defs.find(d => d.id === 'adiabatic-pistons').plotMetrics = [
    metric('height', '左活塞高度', 'm'),
    metric('internalEnergy', '左氣體內能', 'J'),
    metric('rightStoredEnergy', '右內能／彈性位能', 'J'),
    metric('leftPistonK', '左活塞動能', 'J'),
    metric('rightPistonK', '右活塞動能', 'J'),
    metric('leftWork', '左追加外力作功', 'J'),
    metric('rightWork', '右追加外力作功', 'J'),
    metric('leftHeat', '左阻尼耗能', 'J'),
    metric('rightHeat', '右阻尼耗能', 'J'),
    metric('leftEnergyResidual', '左能量帳殘差', 'J'),
    metric('rightEnergyResidual', '右能量帳殘差', 'J')
  ];
  M.helpers.near(
    'adiabatic-pistons',
    { yaw: -0.25, pitch: 0.16 },
    (p, sim) => {
      // 汽缸畫寬 2.8 倍，體積比仍由活塞高度表示。
      const u = p.h0 / 0.6,
        wide = Math.max(0.2 * u, 2.8 * sim.radius),
        gapX = 1.6 * wide;
      return {
        u,
        wide,
        gapX,
        displayPoint: s => [-gapX, s.y, 0],
        bounds: { min: [-gapX - 2.6 * wide, 0, -wide], max: [gapX + 2.6 * wide + 2.6 * u, 2.45 * u, wide] }
      };
    },
    '選右側氣體，讓右邊瞬間加力：哪一側的活塞衝過平衡位置？這時外力作功的長條差多少？'
  );
})(typeof module !== 'undefined' && module.exports ? require('../mechanics-models.js') : globalThis.Mechanics);
