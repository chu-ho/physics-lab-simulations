/* Exact hybrid differential-drive analogue. The interface changes each wheel's speed. */
(function (M) {
  'use strict';
  const { P, M: metric, trajectory } = M.helpers;
  M.register(
    'refraction-cart',
    '折射的原因：雙輪車跨介面',
    '幾何光學',
    'refraction-cart',
    [
      P('v1', '介質1輪速', 0.5, 3, 0.1, 2, 'm/s'),
      P('v2', '介質2輪速', 0.5, 3, 0.1, 1, 'm/s'),
      P('angle', '入射角（相對法線）', 0, 80, 1, 40, '°'),
      P('width', '輪距', 0.4, 1.6, 0.1, 0.8, 'm'),
      P('dispersion', '七色色散比較', 0, 1, 1, 0),
      P('dispersionStrength', '示意色散強度', 0, 20, 1, 12, '%'),
      { ...P('tracks', '顯示兩輪軌跡', 0, 1, 1, 1), visual: true },
      { ...P('axles', '顯示跨界車軸歷程', 0, 1, 1, 0), visual: true },
      { ...P('guide', '顯示理想光線比較', 0, 1, 1, 1), visual: true }
    ],
    [
      metric('heading', '車頭與正法線角度', '°'),
      metric('plusSpeed', '後跨界輪速', 'm/s'),
      metric('minusSpeed', '先跨界輪速', 'm/s')
    ],
    'v中心=(v₊+v₋)/2；dθ/dt=(v₋−v₊)/w；sinθ₂/v₂=sinθ₁/v₁',
    '雙輪車為折射的機械類比，並非光子真的有輪子。剛性車軸長w，兩輪只能沿車頭方向滾動，各自的規定輪速只取決於所在介質；介面是x=0，入射角相對+x法線。先跨界輪改速、另一輪尚未改速時，車軸以固定角速度轉向；解析事件解精確保持輪距與無側滑約束。兩輪都跨入後滿足Snell速度形式；由慢到快且超臨界時，先跨界輪轉回原介質，車頭折返，反射角等於入射角。臨界角時沿介面前進。有限輪距造成一段轉彎區，理想光線則在單一介面點轉折；輪距趨小才趨近理想光路。不計質量、加速度力學、能量、Fresnel反射率、波或消逝場；光速／折射率以車輪速度比類比。七色色散模式的介質1不色散，介質2採v₂(λ)=v₂(550)/[1+D((550/λ)²−1)]，D為強度百分比，波長420至650nm；這是未校準的正常色散示意，非特定材料數據。主讀值與事件為550nm綠色車，其餘車共用相同時間，各自依同一雙輪模型運動。',
    [
      '先預測：介質 2 的輪速較慢時，車頭偏向還是遠離法線？播放比較，再把兩個輪速對調並加大入射角，看何時折返。',
      '慢到快時，什麼角度會讓車頭折返？'
    ],
    p => {
      const w = p.width,
        v1 = p.v1,
        v2 = p.v2,
        theta = (p.angle * Math.PI) / 180,
        x0 = -2 * w,
        z0 = x0 * Math.tan(theta),
        sin = Math.sin(theta),
        cos = Math.cos(theta),
        ratio = (v2 / v1) * sin,
        tir = ratio > 1 + 1e-12,
        critical = Math.abs(ratio - 1) <= 1e-12,
        entryX = (-w * sin) / 2,
        entryTime = (entryX - x0) / (v1 * cos),
        entryZ = z0 + (entryX - x0) * Math.tan(theta),
        omega = (v2 - v1) / w,
        mean = (v1 + v2) / 2;
      const exitTheta = tir ? Math.PI - theta : critical ? Math.PI / 2 : Math.asin(Math.min(1, ratio));
      const transition =
        theta === 0 ? 0 : Math.abs(omega) < 1e-12 ? (w * Math.tan(theta)) / v1 : (exitTheta - theta) / omega;
      function turning(dt) {
        if (Math.abs(omega) < 1e-12) return { x: entryX + v1 * cos * dt, z: entryZ + v1 * sin * dt, theta };
        const a = theta + omega * dt;
        return {
          x: entryX + (mean / omega) * (Math.sin(a) - sin),
          z: entryZ - (mean / omega) * (Math.cos(a) - cos),
          theta: a
        };
      }
      const exit = turning(transition),
        exitTime = entryTime + transition,
        outSpeed = tir ? v1 : v2,
        duration = exitTime + (3 * w) / outSpeed;
      function state(t) {
        let q, plusSpeed, minusSpeed, stage;
        if (t < entryTime) {
          q = { x: x0 + v1 * cos * t, z: z0 + v1 * sin * t, theta };
          plusSpeed = minusSpeed = v1;
          stage = 0;
        } else if (t < exitTime) {
          q = turning(t - entryTime);
          plusSpeed = v1;
          minusSpeed = v2;
          stage = 1;
        } else {
          const dt = t - exitTime;
          q = {
            x: exit.x + outSpeed * Math.cos(exitTheta) * dt,
            z: exit.z + outSpeed * Math.sin(exitTheta) * dt,
            theta: exitTheta
          };
          plusSpeed = minusSpeed = outSpeed;
          stage = 2;
        }
        const speed = (plusSpeed + minusSpeed) / 2,
          plusX = q.x - (w * Math.sin(q.theta)) / 2,
          plusZ = q.z + (w * Math.cos(q.theta)) / 2,
          minusX = q.x + (w * Math.sin(q.theta)) / 2,
          minusZ = q.z - (w * Math.cos(q.theta)) / 2;
        return {
          x: q.x,
          y: 0.32,
          z: q.z,
          vx: speed * Math.cos(q.theta),
          vz: speed * Math.sin(q.theta),
          heading: (q.theta * 180) / Math.PI,
          theta: q.theta,
          plusSpeed,
          minusSpeed,
          plusX,
          plusZ,
          minusX,
          minusZ,
          stage,
          tir: tir ? 1 : 0,
          critical: critical ? 1 : 0
        };
      }
      const spectrum = p.dispersion
        ? [650, 610, 580, 550, 500, 460, 420].map((wavelength, j) => {
            const speed = v2 / (1 + (p.dispersionStrength / 100) * ((550 / wavelength) ** 2 - 1));
            return {
              wavelength,
              speed,
              color: ['#b44e5c', '#c57d41', '#c1aa44', '#5e9c64', '#499fa9', '#5e7dab', '#946fac'][j],
              sim: M.defs.find(d => d.id === 'refraction-cart').build({ ...p, dispersion: 0, v2: speed })
            };
          })
        : [];
      const observationDuration = spectrum.length ? Math.max(...spectrum.map(q => q.sim.duration)) : duration,
        preview = spectrum.length
          ? spectrum.flatMap(q =>
              Array.from({ length: 241 }, (_, j) => q.sim.rawState((j * observationDuration) / 240))
            )
          : Array.from({ length: 241 }, (_, j) => state((j * duration) / 240)),
        margin = w * 1.2,
        bounds = {
          min: [Math.min(...preview.map(q => q.x)) - margin, 0, Math.min(...preview.map(q => q.z)) - margin],
          max: [Math.max(...preview.map(q => q.x)) + margin, 2.5, Math.max(...preview.map(q => q.z)) + margin]
        };
      const spectralReflections = spectrum.filter(q => q.sim.tir).length,
        angleSpread = spectrum.length
          ? ((Math.max(...spectrum.map(q => q.sim.exitTheta)) - Math.min(...spectrum.map(q => q.sim.exitTheta))) *
              180) /
            Math.PI
          : 0;
      return trajectory(observationDuration, t => ({ ...state(t), spectralReflections, angleSpread }), {
        rawState: state,
        spectrum,
        schematic: true,
        hidePrimary: true,
        hideGrid: () => true,
        bounds,
        entryTime,
        exitTime,
        exitTheta,
        tir,
        critical,
        criticalAngle: v2 > v1 ? (Math.asin(v1 / v2) * 180) / Math.PI : null,
        events: [
          { t: entryTime, label: '先跨界輪改速，兩輪開始轉向' },
          {
            t: exitTime,
            label: tir ? '兩輪返回原介質：折返' : critical ? '臨界：沿介面前進' : '兩輪進入介質2：固定折射方向'
          }
        ],
        scaleNote: p.dispersion
          ? '七色共用時間；主讀值為550nm，介質2用未校準正常色散示意，非實測材料。'
          : '雙輪車機械類比；兩輪速度由各自所在介質決定，非真實光速。',
        endLabel: tir ? '折返觀察完成' : '折射觀察完成'
      });
    },
    'models/refraction-cart.js'
  );
  M.helpers.near(
    'refraction-cart',
    { yaw: -0.16, pitch: 0.82 },
    (p, sim) => {
      const wide = sim.bounds.max[0] - sim.bounds.min[0],
        boardW = Math.min(wide, 0.62 * wide);
      return {
        clip: sim.bounds,
        boardW,
        boardX: (sim.bounds.min[0] + sim.bounds.max[0] - boardW) / 2,
        bounds: {
          min: [sim.bounds.min[0], 0, sim.bounds.min[2]],
          max: [sim.bounds.max[0], 0.5 * boardW, sim.bounds.max[2]]
        }
      };
    },
    '入射角設成 0°（正對著開過去）再播放：車子還會轉彎嗎？從兩個輪子進入新地面的先後說明原因。'
  );
})(typeof module !== 'undefined' && module.exports ? require('../mechanics-models.js') : globalThis.Mechanics);
