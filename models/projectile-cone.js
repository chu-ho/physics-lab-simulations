/* One Kepler orbit embedded isometrically in a 45-degree cone section. */
(function (M) {
  'use strict';
  const { P, M: metric, trajectory } = M.helpers;
  M.register(
    'projectile-cone',
    '平拋與圓錐曲線',
    '萬有引力',
    'projectile-cone',
    [
      P('R', '最近距離', 1, 3, 0.25, 2, 'm'),
      P('GM', '中心引力參數', 10, 100, 5, 40, 'm³/s²'),
      P('q', '初速平方／圓速平方', 1, 2, 0.05, 1.3),
      { ...P('view', '顯示：0星球／1圓錐', 0, 1, 1, 1), visual: true },
      { ...P('showPlane', '顯示切平面', 0, 1, 1, 1), visual: true }
    ],
    [
      metric('eccentricity', '軌道偏心率', ''),
      metric('radius', '距焦點距離', 'm'),
      metric('energy', '單位質量機械能', 'J/kg')
    ],
    'e=v₀²R/GM−1；r=p/(1+e cosν)，p=(1+e)R；45°圓錐截線 e=√2 sinβ',
    '從距焦點R處水平發射，初速平方為q倍圓速平方，q=1為圓、1<q<2為橢圓、q=2為拋物線。沿用球面發射的通用Kepler解；此題以數學軌道和圓錐截線作對照，完整橢圓在一周後停止，接近拋物或逃逸軌道最多觀察20√(R³/GM)秒。圓錐不是接觸面，不施正向力；球只受焦點處平方反比引力。軌道面以剛體平移／旋轉嵌入半頂角45°圓錐，β為切平面相對水平面的傾角；因此力學時間與距離不因幾何對照而改變。星球模式只顯示以焦點為心、半徑R的參考球；圓錐模式顯示截面和同一條軌道。切換顯示保留時間與播放。圓錐與切平面有限範圍，拋物線輪廓僅畫到8R；未加入雙曲線與原站地圖。',
    [
      '先預測：初速平方是圓速平方的 1、1.5、2 倍時，軌道各是什麼形狀？分別設定，比較軌道偏心率與路徑。',
      '切平面更傾斜時，偏心率與軌道遠點如何改變？'
    ],
    p => {
      const base = M.defs
          .find(d => d.id === 'intercontinental')
          .build({ R: p.R, GM: p.GM, ratio: Math.sqrt(p.q), angle: 0 }),
        e = p.q - 1,
        beta = Math.asin(e / Math.sqrt(2)),
        c = Math.cos(beta),
        sn = Math.sin(beta),
        semi = p.q * p.R,
        A = (e * semi) / (2 * (c + 1 / Math.sqrt(2))),
        H = (-semi * (c + Math.sqrt(2))) / (Math.sqrt(2) * c + 1),
        outline = [];
      for (let j = 0; j <= 360; j++) {
        const nu = -Math.PI + (2 * Math.PI * j) / 360,
          den = 1 + e * Math.cos(nu);
        if (den > 1e-8) {
          const r = semi / den;
          if (r <= 8 * p.R) outline.push([r * Math.cos(nu), r * Math.sin(nu)]);
          else outline.push(null);
        } else outline.push(null);
      }
      let minY = H,
        maxExtent = p.R;
      for (const uv of outline)
        if (uv) {
          minY = Math.min(minY, H + sn * uv[0]);
          maxExtent = Math.max(maxExtent, Math.abs(uv[0]), Math.abs(uv[1]));
        }
      for (let j = 0; j <= 200; j++) {
        const s = base.sample((base.duration * j) / 200);
        minY = Math.min(minY, H + sn * (s.y - p.R));
        maxExtent = Math.max(maxExtent, Math.abs(s.y - p.R), Math.abs(s.x));
      }
      const apexY = 2 - minY,
        focus = [A, apexY + H, 0],
        embed = (u, v) => [A + c * u, apexY + H + sn * u, v],
        sample = t => {
          const s = base.sample(t),
            uv = [s.y - p.R, s.x],
            pos = embed(...uv),
            vx = c * s.vy,
            vy = sn * s.vy,
            vz = s.vx;
          return {
            x: pos[0],
            y: pos[1],
            z: pos[2],
            vx,
            vy,
            vz,
            fx: c * s.fy,
            fy: sn * s.fy,
            fz: s.fx,
            radius: s.radius,
            energy: s.energy,
            eccentricity: e,
            planeU: uv[0],
            planeV: uv[1],
            K: 0.5 * (vx * vx + vy * vy + vz * vz),
            U: -p.GM / s.radius,
            coneResidual: pos[0] * pos[0] + pos[2] * pos[2] - (pos[1] - apexY) * (pos[1] - apexY)
          };
        };
      return trajectory(base.duration, sample, {
        focus,
        apexY,
        beta,
        outline: outline.map(uv => (uv ? embed(...uv) : null)),
        embed,
        planeExtent: Math.min(maxExtent, 8 * p.R),
        coneRadius: apexY,
        events: [{ t: 0, label: e === 0 ? '圓軌道' : e === 1 ? '拋物線軌道' : '橢圓軌道' }],
        endLabel: '觀察結束；曲線為引力軌道與圓錐截線的幾何對照',
        bounds: {
          min: [-Math.max(apexY, maxExtent) - 1, 0, -Math.max(apexY, maxExtent) - 1],
          max: [Math.max(apexY, maxExtent) + 1, apexY + 1, Math.max(apexY, maxExtent) + 1]
        }
      });
    },
    'models/projectile-cone.js'
  );
  M.defs.find(d => d.id === 'projectile-cone').plotMetrics = [
    metric('K', '單位質量動能', 'J/kg'),
    metric('U', '單位質量位能', 'J/kg'),
    metric('coneResidual', '圓錐方程殘差', 'm²')
  ];
  M.helpers.near(
    'projectile-cone',
    { yaw: -0.3, pitch: 0.24 },
    (p, sim) => {
      let hi = sim.coneRadius,
        lo = -sim.coneRadius,
        y1 = sim.apexY,
        z = sim.coneRadius;
      for (const q of sim.outline)
        if (q) {
          hi = Math.max(hi, q[0]);
          lo = Math.min(lo, q[0]);
          y1 = Math.max(y1, q[1]);
          z = Math.max(z, Math.abs(q[2]));
        }
      const u = Math.max(p.R / 3, (hi - lo) / 15),
        boardX = hi + 1.5 * u;
      return { u, boardX, bounds: { min: [lo, 0, -z], max: [boardX + 9.6 * u, Math.max(y1, 7 * u), z] } };
    },
    '把顯示切換成星球，再把初速平方由 1.0 加到 1.9：右圖的最遠距離為什麼越接近 2 增加得越快？'
  );
})(typeof module !== 'undefined' && module.exports ? require('../mechanics-models.js') : globalThis.Mechanics);
