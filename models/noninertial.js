/* Exact coordinate transformation of an inertially free particle. */
(function (M) {
  'use strict';
  const { P, M: metric, trajectory } = M.helpers;
  M.register(
    'noninertial',
    '離心力與柯氏力',
    '動力學',
    'noninertial',
    [
      P('m', '質點質量', 0.5, 5, 0.5, 1, 'kg'),
      P('omega', '座標角速度（+y）', -2, 2, 0.1, 0.6, 'rad/s'),
      P('A', '座標原點向右加速度', -2, 2, 0.1, 0, 'm/s²'),
      P('r0', '初始 x 位置', 0, 4, 0.5, 2, 'm'),
      P('u', '初始慣性 x 速度', -3, 3, 0.5, 0, 'm/s'),
      P('v', '初始慣性 z 速度', -3, 3, 0.5, 1, 'm/s'),
      { ...P('showParts', '顯示分項假想力', 0, 1, 1, 1), visual: true }
    ],
    [
      metric('centrifugal', '離心力大小', 'N'),
      metric('coriolis', '柯氏力大小', 'N'),
      metric('translation', '平移假想力大小', 'N')
    ],
    'ma′ = −mQ A − 2mΩ×v′ − mΩ×(Ω×r′)；r′ = Q(r−O)',
    '水平光滑平面上自由質點，重力與支撐力抵銷，慣性系中無水平真實力。座標原點 O=(At²/2,0,0)，以固定角速度 Ω 沿 +y 旋轉；畫面顯示此非慣性座標中的位置。初速拉桿是慣性系速度，不是相對平台速度。ω=0 可單獨觀察平移假想力；A=0 可觀察離心力與柯氏力；兩者皆非零為綜合情況。地面網格是觀察座標的刻度，並非會帶動球的接觸轉盤。向量使用一致顯示縮放；沒有角加速度所以沒有歐拉力。初始慣性速度為零也可能有非零相對速度與柯氏力。未重建原站彈簧約束裝置與跟隨人物模式。觀察4秒，CSV含慣性系位置、相對速度與各項力。',
    [
      '先預測：沒有水平力的質點，在旋轉座標中會走直線嗎？座標角速度設成 0.6 與 0 rad/s 各播放一次，比較軌跡與柯氏力大小。',
      '把角速度設為零，剩下的假想力與座標加速度方向如何比較？'
    ],
    p => {
      const sample = t => {
        const c = Math.cos(p.omega * t),
          sn = Math.sin(p.omega * t),
          X = p.r0 + p.u * t,
          Z = p.v * t,
          dx = X - 0.5 * p.A * t * t,
          x = c * dx - sn * Z,
          z = sn * dx + c * Z,
          qvx = c * (p.u - p.A * t) - sn * p.v,
          qvz = sn * (p.u - p.A * t) + c * p.v,
          vx = qvx - p.omega * z,
          vz = qvz + p.omega * x,
          tx = -p.m * p.A * c,
          tz = -p.m * p.A * sn,
          cfx = p.m * p.omega * p.omega * x,
          cfz = p.m * p.omega * p.omega * z,
          cox = -2 * p.m * p.omega * vz,
          coz = 2 * p.m * p.omega * vx;
        return {
          x,
          y: 0.35,
          z,
          vx,
          vz,
          fx: tx + cfx + cox,
          fz: tz + cfz + coz,
          tx,
          tz,
          cfx,
          cfz,
          cox,
          coz,
          centrifugal: Math.hypot(cfx, cfz),
          coriolis: Math.hypot(cox, coz),
          translation: Math.hypot(tx, tz),
          worldX: X,
          worldZ: Z,
          originX: 0.5 * p.A * t * t,
          angle: p.omega * t,
          relativeSpeed: Math.hypot(vx, vz)
        };
      };
      let extent = 4;
      for (let j = 0; j <= 200; j++) {
        const s = sample(j / 50);
        extent = Math.max(extent, Math.abs(s.x) + 2, Math.abs(s.z) + 2);
      }
      return trajectory(4, sample, {
        bounds: { min: [-extent, 0, -extent], max: [extent, 2, extent] },
        events: [{ t: 0, label: '自由質點；畫面採加速／旋轉座標' }],
        endLabel: '4秒觀察結束；質點仍保持慣性直線運動'
      });
    },
    'models/noninertial.js'
  );
  M.defs.find(d => d.id === 'noninertial').plotMetrics = [
    metric('relativeSpeed', '相對速率', 'm/s'),
    metric('fx', '相對 x 合力', 'N'),
    metric('fz', '相對 z 合力', 'N'),
    metric('worldX', '慣性 x 位置', 'm'),
    metric('worldZ', '慣性 z 位置', 'm')
  ];
  M.helpers.near(
    'noninertial',
    { yaw: -0.1, pitch: 0.85 },
    (p, sim) => {
      const extent = sim.bounds.max[0];
      return {
        extent,
        displayPoint: s => [s.x, 0.09 * extent, s.z],
        bounds: { min: [-extent, 0, -extent], max: [3.3 * extent, 0.3 * extent, extent] }
      };
    },
    '右盤（地面觀點）的路徑是直線還是曲線？左盤（轉盤觀點）呢？彎曲是真實力造成的嗎？'
  );
})(typeof module !== 'undefined' && module.exports ? require('../mechanics-models.js') : globalThis.Mechanics);
