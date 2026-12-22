/* One point-mass impact on a free or end-pivoted uniform rod. */
(function (M) {
  'use strict';
  const { P, M: metric, trajectory } = M.helpers;
  M.register(
    'ball-rod',
    '質點撞棒：平動與轉動',
    '能量與動量',
    'ball-rod',
    [
      P('m', '入射質點質量', 0.2, 5, 0.2, 1, 'kg'),
      P('M', '均勻棒質量', 0.5, 10, 0.5, 3, 'kg'),
      P('L', '棒長', 2, 6, 0.5, 4, 'm'),
      P('v', '入射速度', 1, 8, 0.5, 4, 'm/s'),
      P('offset', '撞擊位置／棒長（中心為零）', -0.45, 0.45, 0.05, -0.3),
      P('pivot', '支點：0自由／1固定上端', 0, 1, 1, 0),
      P('stick', '碰撞：0彈性／1撞後合體', 0, 1, 1, 0)
    ],
    [
      metric('K', '總動能', 'J'),
      metric('angular', '繞參考點角動量', 'kg·m²/s'),
      metric('rodOmega', '棒角速度', 'rad/s')
    ],
    '自由棒彈性：J=2v/(1/m+1/M+b²/I)；固定端：J=2v/(1/m+(b−L/2)²/I端)；I=ML²/12、I端=ML²/3',
    '光滑水平面上的均勻剛棒與質點，初始棒沿z方向、質點沿+x入射。b為碰點距棒中心的有號z座標；固定上端模式支點位於z=L/2。球與棒寬僅為示意，碰撞幾何採無厚度棒和質點。彈性碰撞只施法向衝量；合體模式質點永久黏在棒上，以組合質心與轉動慣量計算後續。自由模式無水平外力，線動量及繞原始棒中心角動量守恆；固定端有外部支點衝量，線動量不守恆，只有繞固定支點角動量守恆。正角速度沿+y。合體損失的動能記入耗能；無重力位能變化。最多觀察碰後3秒；彈性模式若再次接觸棒，停在再次碰撞前，不推演第二次碰撞。',
    [
      '先預測：自由棒被撞在中心與撞在 −0.45 棒長處，哪一次棒轉得快？分別播放，比較棒角速度與總動能。',
      '固定支點時為什麼線動量不守恆，但仍能用繞支點角動量求解？'
    ],
    p => {
      const b = p.offset * p.L,
        hit = 4 / p.v,
        I = (p.M * p.L * p.L) / 12,
        zp = p.pivot ? p.L / 2 : 0,
        r = b - zp,
        Ip = (p.M * p.L * p.L) / 3,
        total = p.m + p.M,
        mu = (p.m * p.M) / total,
        zc = (p.m * b) / total,
        Ic = I + mu * b * b;
      let omega, V, J;
      if (p.stick) {
        omega = p.pivot ? (p.m * r * p.v) / (Ip + p.m * r * r) : (mu * b * p.v) / Ic;
        V = p.pivot ? 0 : (p.m * p.v) / total;
        J = 0;
      } else {
        J = (2 * p.v) / (1 / p.m + (p.pivot ? (r * r) / Ip : 1 / p.M + (b * b) / I));
        omega = (p.pivot ? r / Ip : b / I) * J;
        V = p.pivot ? 0 : J / p.M;
      }
      const after = t => {
        const th = omega * t,
          sn = Math.sin(th),
          c = Math.cos(th);
        let xb,
          zb,
          vb,
          wb,
          xr,
          zr,
          vr,
          wr,
          fx = 0,
          fz = 0;
        if (p.pivot) {
          xr = (-p.L / 2) * sn;
          zr = zp - (p.L / 2) * c;
          vr = (-p.L / 2) * omega * c;
          wr = (p.L / 2) * omega * sn;
          if (p.stick) {
            xb = r * sn;
            zb = zp + r * c;
            vb = r * omega * c;
            wb = -r * omega * sn;
            fx = -p.m * omega * omega * xb;
            fz = -p.m * omega * omega * (zb - zp);
          } else {
            xb = (p.v - J / p.m) * t;
            zb = b;
            vb = p.v - J / p.m;
            wb = 0;
          }
        } else if (p.stick) {
          xr = V * t - zc * sn;
          zr = zc - zc * c;
          vr = V - zc * omega * c;
          wr = zc * omega * sn;
          xb = V * t + (b - zc) * sn;
          zb = zc + (b - zc) * c;
          vb = V + (b - zc) * omega * c;
          wb = -(b - zc) * omega * sn;
          fx = -p.m * omega * omega * (xb - V * t);
          fz = -p.m * omega * omega * (zb - zc);
        } else {
          xr = V * t;
          zr = 0;
          vr = V;
          wr = 0;
          xb = (p.v - J / p.m) * t;
          zb = b;
          vb = p.v - J / p.m;
          wb = 0;
        }
        return { xb, zb, vb, wb, xr, zr, vr, wr, th, fx, fz };
      };
      let duration = hit + 3,
        endLabel = '碰撞後3秒觀察結束';
      if (!p.stick) {
        let prev = after(1e-5),
          a = 1e-5,
          fa = (prev.xb - prev.xr) * Math.cos(prev.th) - (prev.zb - prev.zr) * Math.sin(prev.th);
        for (let j = 1; j <= 1500; j++) {
          const t = j / 500,
            q = after(t),
            f = (q.xb - q.xr) * Math.cos(q.th) - (q.zb - q.zr) * Math.sin(q.th);
          if (fa * f < 0) {
            let lo = a,
              hi = t;
            for (let k = 0; k < 45; k++) {
              const mid = (lo + hi) / 2,
                z = after(mid),
                v = (z.xb - z.xr) * Math.cos(z.th) - (z.zb - z.zr) * Math.sin(z.th);
              if (fa * v > 0) lo = mid;
              else hi = mid;
            }
            const tau = (lo + hi) / 2,
              z = after(tau),
              along = (z.xb - z.xr) * Math.sin(z.th) + (z.zb - z.zr) * Math.cos(z.th);
            if (Math.abs(along) <= p.L / 2 + 1e-8) {
              duration = hit + tau;
              endLabel = '再次接觸棒，第二次碰撞前停止';
              break;
            }
          }
          a = t;
          fa = f;
        }
      }
      const sample = t => {
        const collided = t >= hit,
          q = collided
            ? after(t - hit)
            : { xb: -4 + p.v * t, zb: b, vb: p.v, wb: 0, xr: 0, zr: 0, vr: 0, wr: 0, th: 0, fx: 0, fz: 0 },
          w = collided ? omega : 0,
          Kball = 0.5 * p.m * (q.vb * q.vb + q.wb * q.wb),
          Krod = 0.5 * p.M * (q.vr * q.vr + q.wr * q.wr),
          Kspin = 0.5 * I * w * w,
          K = Kball + Krod + Kspin,
          px = p.m * q.vb + p.M * q.vr,
          pz = p.m * q.wb + p.M * q.wr;
        return {
          x: q.xb,
          y: 0.6,
          z: q.zb,
          vx: q.vb,
          vz: q.wb,
          fx: q.fx,
          fz: q.fz,
          x2: q.xr,
          y2: 0.6,
          z2: q.zr,
          vx2: q.vr,
          vz2: q.wr,
          fx2: collided ? (p.pivot ? -p.M * w * w * q.xr : p.stick ? -p.M * w * w * (q.xr - V * (t - hit)) : 0) : 0,
          fz2: collided ? (p.pivot ? -p.M * w * w * (q.zr - zp) : p.stick ? -p.M * w * w * (q.zr - zc) : 0) : 0,
          theta: q.th,
          rodOmega: w,
          K,
          Kball,
          Krod,
          Kspin,
          loss: collided && p.stick ? Math.max(0, 0.5 * p.m * p.v * p.v - K) : 0,
          angular: p.m * ((q.zb - zp) * q.vb - q.xb * q.wb) + p.M * ((q.zr - zp) * q.vr - q.xr * q.wr) + I * w,
          px,
          pz,
          supportImpulseX: collided && p.pivot ? px - p.m * p.v : 0,
          supportImpulseZ: collided && p.pivot ? pz : 0,
          collided: +collided
        };
      };
      let xmin = -5,
        xmax = 1,
        zmin = -p.L / 2 - 1,
        zmax = p.L / 2 + 1;
      for (let j = 0; j <= 200; j++) {
        const q = sample((duration * j) / 200);
        xmin = Math.min(xmin, q.x, q.x2 - p.L / 2);
        xmax = Math.max(xmax, q.x, q.x2 + p.L / 2);
        zmin = Math.min(zmin, q.z, q.z2 - p.L / 2);
        zmax = Math.max(zmax, q.z, q.z2 + p.L / 2);
      }
      return trajectory(duration, sample, {
        hitTime: hit,
        pivotZ: zp,
        impactOffset: b,
        inertia: I,
        events: [
          { t: hit, label: p.stick ? '撞後合體，動能耗散' : '瞬時彈性碰撞' },
          { t: duration, label: endLabel }
        ],
        endLabel,
        bounds: { min: [xmin - 1, 0, zmin - 1], max: [xmax + 1, 2, zmax + 1] }
      });
    },
    'models/ball-rod.js'
  );
  M.defs.find(d => d.id === 'ball-rod').plotMetrics = [
    metric('Kball', '質點動能', 'J'),
    metric('Krod', '棒質心平動動能', 'J'),
    metric('Kspin', '棒自轉動能', 'J'),
    metric('loss', '合體耗能', 'J'),
    metric('px', '系統x動量', 'kg·m/s'),
    metric('pz', '系統z動量', 'kg·m/s')
  ];
  M.helpers.near(
    'ball-rod',
    { yaw: -0.1, pitch: 0.75 },
    (p, sim) => {
      const b = sim.bounds;
      return { ice: b, bounds: { min: [b.min[0], 0, b.min[2]], max: [b.max[0] + 7.6, 4, b.max[2]] } };
    },
    '撞擊點離棒中心越遠，長條中「轉動」的部分怎麼變？棒上的綠點（撞後瞬間不動的位置）跑到哪裡？'
  );
})(typeof module !== 'undefined' && module.exports ? require('../mechanics-models.js') : globalThis.Mechanics);
