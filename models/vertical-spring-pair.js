/* Exact harmonic/free-fall segments with unilateral floor and plastic floor impacts. */
(function (M) {
  'use strict';
  const { P, M: metric, trajectory } = M.helpers;
  M.register(
    'vertical-spring-pair',
    '鉛直雙振子壓放與離地',
    '振動',
    'vertical-spring-pair',
    [
      P('m', '上木塊質量', 0.5, 5, 0.5, 1, 'kg'),
      P('M', '下木塊質量', 0.5, 5, 0.5, 2, 'kg'),
      P('k', '連接彈簧常數', 10, 100, 5, 40, 'N/m'),
      P('load', '額外壓力／兩塊總重量', 0, 3, 0.1, 1.5),
      P('g', '重力加速度', 1, 15, 0.1, 9.8, 'm/s²')
    ],
    [
      metric('normal', '地面支撐力', 'N'),
      metric('lowerHeight', '下木塊離地高度', 'm'),
      metric('energyAccount', '機械能＋碰撞耗能', 'J')
    ],
    '貼地：q̈+(k/m)q=−g，N=Mg−kq；離地：q̈+k(1/m+1/M)q=0、質心以g下落；首次離地需F>(m+M)g',
    '上m下M兩木塊以原長L的無質量彈簧連接，下塊初始貼地。先用額外向下壓力F使系統靜止，再於t=0解除壓力；初始壓縮(mg+F)/k。地面只推不拉，N降到零且彈簧繼續拉伸時離地。初始F等於總重量時只瞬間失壓而不跳起，大於總重量才首次離地。離地後兩塊只受重力與內部彈簧力。下塊落地採完全不反彈，瞬時重設下塊速度，彈簧與上塊速度連續；損失M v下²/2計入碰撞耗能。若當時彈簧仍向上拉超過下塊重量，會再次離地。忽略接觸有限時間，無空氣阻力或彈簧阻尼。L自動放大，仍在兩塊間距0.8m界線前停止，避免未建模木塊相撞。觀察12秒或100次事件。',
    [
      '先預測：額外壓力要是總重量的幾倍，放手後下木塊才會跳起？設成 0.5、1、1.5 各播放一次，比較下木塊離地高度。',
      '下木塊落地損失能量後，為什麼可能還會再跳？'
    ],
    p => {
      const total = p.m + p.M,
        F = p.load * total * p.g,
        q0 = -(p.m * p.g + F) / p.k,
        w = Math.sqrt(p.k / p.m),
        W = Math.sqrt(p.k * (1 / p.m + 1 / p.M)),
        qe = (-p.m * p.g) / p.k,
        target = (p.M * p.g) / p.k,
        L = Math.max(3, -q0 + 2, target + Math.abs(q0) * 2 + 2),
        floor = 0.4,
        segments = [],
        events = [{ t: 0, label: '解除額外壓力F=' + F.toFixed(2) + ' N' }];
      let time = 0,
        phase = 'ground',
        q = q0,
        u = 0,
        upper = floor + L + q0,
        vu = 0,
        lower = floor,
        vl = 0,
        loss = 0,
        duration = 12,
        endLabel = '12秒觀察結束';
      const root = (fn, horizon, skipZero) => {
        const dt = Math.min(0.005, Math.PI / (Math.max(w, W) * 150));
        let a = 0,
          fa = fn(0),
          armed = !skipZero && fa > 0;
        for (let b = Math.min(dt, horizon); b <= horizon; b = Math.min(horizon, b + dt)) {
          const fb = fn(b);
          if (fb > 1e-10) armed = true;
          if (armed && fa > 0 && fb <= 0) {
            let l = a,
              h = b;
            for (let j = 0; j < 45; j++) {
              const m = (l + h) / 2;
              if (fn(m) > 0) l = m;
              else h = m;
            }
            return (l + h) / 2;
          }
          a = b;
          fa = fb;
          if (b === horizon) break;
        }
        return null;
      };
      for (let count = 0; time < 12 - 1e-10 && count < 100; count++) {
        const start = time,
          initialLoss = loss,
          ground = phase === 'ground',
          C = q - qe,
          D = u / w,
          cm = (p.m * upper + p.M * lower) / total,
          vc = (p.m * vu + p.M * vl) / total,
          Q = q,
          U = u;
        const at = dt => {
          let q, dq, y, vy, y2, vy2, N;
          if (ground) {
            q = qe + C * Math.cos(w * dt) + D * Math.sin(w * dt);
            dq = -C * w * Math.sin(w * dt) + D * w * Math.cos(w * dt);
            y2 = floor;
            vy2 = 0;
            y = floor + L + q;
            vy = dq;
            N = Math.max(0, p.M * p.g - p.k * q);
          } else {
            q = Q * Math.cos(W * dt) + (U / W) * Math.sin(W * dt);
            dq = -Q * W * Math.sin(W * dt) + U * Math.cos(W * dt);
            const cy = cm + vc * dt - 0.5 * p.g * dt * dt,
              cv = vc - p.g * dt;
            y = cy + (p.M / total) * (L + q);
            y2 = cy - (p.m / total) * (L + q);
            vy = cv + (p.M / total) * dq;
            vy2 = cv - (p.m / total) * dq;
            N = 0;
          }
          const fy = -p.m * p.g - p.k * q,
            fy2 = -p.M * p.g + p.k * q + N,
            K = 0.5 * p.m * vy * vy + 0.5 * p.M * vy2 * vy2,
            Ue = p.g * (p.m * y + p.M * y2) + 0.5 * p.k * q * q;
          return {
            x: 0,
            y,
            z: 0,
            vy,
            fy,
            x2: 0,
            y2,
            z2: 0,
            vy2,
            fy2,
            q,
            dq,
            normal: N,
            lowerHeight: y2 - floor,
            K,
            U: Ue,
            E: K + Ue,
            loss: initialLoss,
            energyAccount: K + Ue + initialLoss,
            phase: ground ? 0 : 1
          };
        };
        let length = 12 - time,
          type = 'end';
        if (ground) {
          const amp = Math.hypot(C, D),
            B = target - qe;
          if (q > target + 1e-9 || (Math.abs(q - target) < 1e-9 && u > 1e-8)) {
            length = 0;
            type = 'lift';
          } else if (amp > B + 1e-9) {
            const phi = Math.atan2(D, C),
              angle = Math.acos(B / amp);
            let theta = phi - angle;
            while (theta <= 1e-9) theta += 2 * Math.PI;
            const lift = theta / w;
            if (lift < length) {
              length = lift;
              type = 'lift';
            }
          }
        } else {
          const hit = root(dt => at(dt).y2 - floor, length, true);
          if (hit !== null) {
            length = hit;
            type = 'floor';
          }
        }
        const clash = root(dt => at(dt).y - at(dt).y2 - 0.8, length, false);
        if (clash !== null) {
          length = clash;
          type = 'clash';
        }
        segments.push({ t: start, duration: length, at });
        const end = at(length);
        time += length;
        upper = end.y;
        lower = end.y2;
        vu = end.vy;
        vl = end.vy2;
        q = end.q;
        u = end.dq;
        if (type === 'lift') {
          phase = 'flight';
          events.push({ t: time, label: 'N=0，下木塊離地' });
        } else if (type === 'floor') {
          loss += 0.5 * p.M * vl * vl;
          lower = floor;
          vl = 0;
          u = vu;
          phase = 'ground';
          events.push({ t: time, label: '下塊落地不反彈；累計耗能 ' + loss.toFixed(3) + ' J' });
        } else if (type === 'clash') {
          duration = time;
          endLabel = '兩木塊接近，碰撞前停止';
          break;
        } else break;
      }
      if (time < duration - 1e-8) {
        duration = time;
        endLabel = '達事件上限，停於最後已解狀態';
      }
      const sample = t => {
        let i = segments.length - 1;
        while (i > 0 && segments[i].t > t + 1e-12) i--;
        const s = segments[i];
        return s.at(Math.min(s.duration, Math.max(0, t - s.t)));
      };
      let maxY = upper + 2;
      for (let j = 0; j <= 250; j++) maxY = Math.max(maxY, sample((duration * j) / 250).y + 1);
      return trajectory(duration, sample, {
        springLength: L,
        pressForce: F,
        events,
        endLabel,
        bounds: { min: [-2, 0, -1], max: [2, maxY, 1] },
        segments: segments.map(s => ({ t: s.t, duration: s.duration }))
      });
    },
    'models/vertical-spring-pair.js'
  );
  M.defs.find(d => d.id === 'vertical-spring-pair').plotMetrics = [
    metric('q', '彈簧伸長（壓縮負）', 'm'),
    metric('E', '機械能', 'J'),
    metric('loss', '落地耗能', 'J'),
    metric('vy', '上塊速度 ↑', 'm/s'),
    metric('vy2', '下塊速度 ↑', 'm/s')
  ];
  M.helpers.near(
    'vertical-spring-pair',
    { yaw: -0.16, pitch: 0.12 },
    (p, sim) => {
      const unit = Math.max(0.8, sim.bounds.max[1] / 9);
      return {
        ...M.helpers.withUnit(sim, unit),
        displayPoint: s => [0, s.y, 0.6],
        bounds: { min: [-2.4 * unit, -0.6 * unit, -0.8], max: [11.6 * unit, sim.bounds.max[1], 0.8] }
      };
    },
    '圖上秤的讀數什麼時候降到零？放手前的額外壓力改成總重量的 1 倍時，曲線最低點在哪裡？'
  );
})(typeof module !== 'undefined' && module.exports ? require('../mechanics-models.js') : globalThis.Mechanics);
