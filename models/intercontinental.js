/* Universal-variable Kepler propagation from the surface of a spherical planet. */
(function (M) {
  'use strict';
  const { P, M: metric, trajectory, clamp } = M.helpers;
  M.register(
    'intercontinental',
    '洲際斜拋與球面落點',
    '萬有引力',
    'intercontinental',
    [
      P('R', '星球半徑（教學尺度）', 3, 10, 0.5, 6, 'm'),
      P('GM', '星球重力參數', 50, 300, 10, 100, 'm³/s²'),
      P('ratio', '初速／地表圓軌道速率', 0.2, 1.6, 0.05, 0.8),
      P('angle', '地平線上發射仰角', 0, 90, 1, 45, '°')
    ],
    [
      metric('altitude', '離地高度', 'm'),
      metric('surfaceArc', '地表最短弧長', 'm'),
      metric('energy', '單位質量機械能', 'J/kg')
    ],
    'a = −GM r/r³；v圓=√(GM/R)；v逃逸=√(2GM/R)；ε=v²/2−GM/r',
    '不旋轉球形星球、真空、無推進的1kg質點，由北端地表發射；仰角相對當地水平線，初速以地表圓軌道速率為單位。以通用變數克卜勒解推進，含橢圓、拋物與雙曲軌道，非平面等g近似。首次返回地表即停止並保留撞擊前速度，不穿入星球或反彈；水平且低於圓軌道速率時無有效離地段。恰好水平圓軌道則沿地表掠行，不假設阻力。最長觀察20√(R³/GM)秒，未落地不建立假落點。地表弧長採與發射點間最短大圓弧，非累計繞行距離。圖示星球採教學SI尺度，表面經緯線用於方向辨識，未提供真實地圖或地球自轉。',
    [
      '先預測：初速比例 0.8 不變，仰角 30°、45°、60° 哪一個落得最遠？分別播放，比較地表最短弧長，再和平地斜拋的 45° 對照。',
      '初速超過圓軌道速率時，水平發射還會立即落地嗎？'
    ],
    p => {
      const k = p.ratio,
        a = (p.angle * Math.PI) / 180,
        vt = k * Math.cos(a),
        vr = k * Math.sin(a),
        alpha = 2 - k * k,
        scaleT = Math.sqrt(p.R ** 3 / p.GM),
        scaleV = Math.sqrt(p.GM / p.R),
        e = Math.sqrt(Math.max(0, 1 - alpha * vt * vt));
      let landing = null,
        circular = p.angle === 0 && Math.abs(k - 1) < 1e-10;
      if (p.angle === 0 && k < 1) landing = 0;
      else if (alpha > 1e-10 && !circular) {
        const sem = 1 / alpha,
          cosE = clamp((1 - 1 / sem) / Math.max(e, 1e-15), -1, 1),
          sinE = vr / (Math.max(e, 1e-15) * Math.sqrt(sem)),
          E = Math.atan2(Math.max(0, sinE), cosE);
        landing = Math.max(0, Math.pow(sem, 1.5) * (2 * Math.PI - 2 * E + 2 * e * Math.sin(E)));
      }
      const endTau = circular ? 2 * Math.PI : Math.min(20, landing === null ? 20 : landing),
        landed = landing !== null && landing <= 20;
      function cs(z) {
        if (Math.abs(z) < 1e-5)
          return [
            0.5 - z / 24 + (z * z) / 720 - (z * z * z) / 40320,
            1 / 6 - z / 120 + (z * z) / 5040 - (z * z * z) / 362880
          ];
        if (z > 0) {
          const q = Math.sqrt(z);
          return [(1 - Math.cos(q)) / z, (q - Math.sin(q)) / (q * q * q)];
        }
        const q = Math.sqrt(-z);
        return [(Math.cosh(q) - 1) / -z, (Math.sinh(q) - q) / (q * q * q)];
      }
      const raw = tau => {
        if (tau === 0) return [0, 1, vt, vr];
        const equation = chi => {
          const [C, S] = cs(alpha * chi * chi);
          return vr * chi * chi * C + (1 - alpha) * chi * chi * chi * S + chi - tau;
        };
        let lo = 0,
          hi = 1;
        while (equation(hi) < 0) hi *= 2;
        for (let i = 0; i < 65; i++) {
          const mid = (lo + hi) / 2;
          if (equation(mid) < 0) lo = mid;
          else hi = mid;
        }
        const chi = (lo + hi) / 2,
          [C, S] = cs(alpha * chi * chi),
          f = 1 - chi * chi * C,
          g = tau - chi * chi * chi * S,
          x = g * vt,
          y = f + g * vr,
          r = Math.hypot(x, y),
          fd = (alpha * chi * chi * chi * S - chi) / r,
          gd = 1 - (chi * chi * C) / r;
        return [x, y, gd * vt, fd + gd * vr];
      };
      const sample = t => {
        const [X, Y, U, V] = raw(t / scaleT),
          r = Math.hypot(X, Y),
          x = p.R * X,
          y = p.R * (1 + Y),
          vx = scaleV * U,
          vy = scaleV * V,
          factor = -p.GM / (p.R * p.R * r * r * r);
        return {
          x,
          y,
          z: 0,
          vx,
          vy,
          fx: factor * X,
          fy: factor * Y,
          radius: p.R * r,
          altitude: p.R * (r - 1),
          surfaceArc: p.R * Math.acos(clamp(Y / r, -1, 1)),
          centralAngle: (Math.acos(clamp(Y / r, -1, 1)) * 180) / Math.PI,
          energy: 0.5 * (vx * vx + vy * vy) - p.GM / (p.R * r),
          angular: x * vy - (y - p.R) * vx,
          speed: Math.hypot(vx, vy)
        };
      };
      let extent = 2 * p.R;
      for (let j = 0; j <= 150; j++) {
        const s = sample((endTau * scaleT * j) / 150);
        extent = Math.max(extent, Math.abs(s.x) + 1, Math.abs(s.y - p.R) + 1);
      }
      const duration = endTau * scaleT,
        endLabel = landed
          ? landing === 0
            ? '未離地：地表接觸前停止'
            : '返回球面：撞擊前停止'
          : circular
            ? '完成一周地表掠行圓軌道'
            : '觀察時間結束：尚未返回地表';
      return trajectory(duration, sample, {
        landingTime: landed ? duration : null,
        circular,
        events: [
          { t: 0, label: '地表發射' },
          { t: duration, label: endLabel }
        ],
        endLabel,
        bounds: { min: [-extent, p.R - extent, -p.R], max: [extent, p.R + extent, p.R] }
      });
    },
    'models/intercontinental.js'
  );
  M.defs.find(d => d.id === 'intercontinental').plotMetrics = [
    metric('speed', '速率', 'm/s'),
    metric('centralAngle', '與發射點夾角', '°'),
    metric('angular', '單位質量角動量', 'm²/s')
  ];
  M.helpers.near(
    'intercontinental',
    { yaw: -0.12, pitch: 0.14 },
    (p, sim) => {
      let lo = -p.R,
        hi = p.R,
        y0 = 0,
        y1 = 2 * p.R;
      for (let i = 0; i <= 150; i++) {
        const s = sim.sample((sim.duration * i) / 150);
        lo = Math.min(lo, s.x);
        hi = Math.max(hi, s.x);
        y0 = Math.min(y0, s.y);
        y1 = Math.max(y1, s.y);
      }
      const u = Math.max(p.R / 5.5, (hi - lo) / 16, (y1 - y0) / 13),
        boardX = hi + 2 * u;
      return {
        u,
        boardX,
        bounds: { min: [lo - 0.5 * u, y0 - 0.5 * u, -p.R], max: [boardX + 9.6 * u, y1 + 1.8 * u, p.R] }
      };
    },
    '初速比例由 0.2 加到 0.8：平地公式的旗子和實際落點差距怎麼變？什麼時候可以放心把地面當成平的？'
  );
})(typeof module !== 'undefined' && module.exports ? require('../mechanics-models.js') : globalThis.Mechanics);
