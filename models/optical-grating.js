/* Wide-angle vector grating equation in air, no efficiency approximation. */
(function (M) {
  'use strict';
  const { P, M: metric, trajectory } = M.helpers,
    TAU = 2 * Math.PI,
    rad = Math.PI / 180;
  function basis(p) {
    const a = p.rotation * rad;
    return { n: [Math.cos(a), 0, Math.sin(a)], u: [-Math.sin(a), 0, Math.cos(a)] };
  }
  function solve(p, wavelength) {
    const { n, u } = basis(p),
      qi = u[0],
      period = 1e-3 / p.density,
      ratio = (wavelength * 1e-9) / period,
      orders = [];
    const lo = Math.ceil((-1 - qi) / ratio - 1e-10),
      hi = Math.floor((1 - qi) / ratio + 1e-10);
    for (let m = lo; m <= hi; m++) {
      const tangent = qi + m * ratio;
      if (Math.abs(tangent) > 1 + 1e-10) continue;
      const normal = (p.mode ? -1 : 1) * Math.sqrt(Math.max(0, 1 - tangent * tangent)),
        direction = n.map((v, j) => v * normal + u[j] * tangent);
      orders.push({
        m: m + 0,
        tangent,
        normal,
        direction,
        angle: Math.atan2(tangent, Math.abs(normal)) / rad,
        wavelength
      });
    }
    return { n, u, qi, period, orders };
  }
  function response(p, angle, wavelength) {
    const b = basis(p),
      out = [Math.cos(angle * rad), 0, Math.sin(angle * rad)],
      delta = ((out[0] * b.u[0] + out[2] * b.u[2] - b.u[0]) * (1e-3 / p.density)) / (wavelength * 1e-9),
      phase = TAU * delta;
    let re = 0,
      im = 0;
    for (let j = 0; j < p.N; j++) {
      re += Math.cos(j * phase) / p.N;
      im += Math.sin(j * phase) / p.N;
    }
    return { intensity: re * re + im * im, delta };
  }
  M.GratingOptics = { basis, solve, response };
  M.register(
    'optical-grating',
    '光柵：廣角級次與波前',
    '波動光學',
    'optical-grating',
    [
      P('density', '光柵密度', 100, 1500, 10, 600, '條/mm'),
      P('rotation', '光柵法線轉角', -75, 75, 1, 0, '°'),
      P('mode', '模式：0穿透 1反射', 0, 1, 1, 0),
      P('colors', '光色：0綠光 1紅藍', 0, 1, 1, 0),
      P('lambda', '綠光波長', 480, 570, 5, 550, 'nm'),
      P('N', '相干溝槽數（強度曲線）', 2, 40, 1, 12),
      P('probe', '指定全域方向角', -180, 180, 1, 30, '°'),
      { ...P('wavefront', '顯示波前', 0, 1, 1, 1), visual: true },
      { ...P('tangent', '顯示光柵切線', 0, 1, 1, 1), visual: true }
    ],
    [
      metric('orderCount', '所選分支綠光／紅光級次數', ''),
      metric('probeIntensity', '指定方向相對陣列強度', ''),
      metric('phaseStep', '相鄰溝槽相位差／2π', '')
    ],
    'k出·u = k入·u + 2πm/d；|k出|=|k入|；sinθ出 = sinθ入 + mλ/d',
    '空氣中理想等間距一維光柵；入射光固定沿全域+x，u為光柵切線，轉動光柵即改變入射角。分別選擇穿透或反射半空間，只有|sinθ出|≤1的級次可傳播，掠射級次保留。紅650nm、藍450nm可比較色散。光線僅標示可行方向，不代表各級能量相等；未建模溝槽形狀、閃耀、偏振、吸收及反射／穿透效率。曲線是N個等振幅點溝槽的歸一化陣列因子，不是總能量分配，也不含單槽包絡。波前間距隨λ比例示意放大，播放秒數為慢放相位而非光的飛行時間。',
    [
      '先預測：光柵密度由 300 加到 1200 條/mm，看得到的級次變多還是變少？分別設定，比較亮線的數目與角度。',
      '光柵旋轉後，正負級次為何不再對稱？'
    ],
    p => {
      const wavelengths = p.colors ? [650, 450] : [p.lambda],
        branches = wavelengths.map(w => solve(p, w)),
        duration = 10;
      return trajectory(
        duration,
        t => {
          const r = response(p, p.probe, wavelengths[0]);
          return {
            x: 0,
            y: 0,
            z: 0,
            angle: p.probe,
            orderCount: branches[0].orders.length,
            probeIntensity:
              (Math.cos(p.probe * rad) * branches[0].n[0] + Math.sin(p.probe * rad) * branches[0].n[2]) *
                (p.mode ? -1 : 1) >=
              0
                ? r.intensity
                : 0,
            phaseStep: r.delta,
            phase: t * 0.8
          };
        },
        {
          branches,
          wavelengths,
          response: a => response(p, a, wavelengths[0]),
          schematic: true,
          hidePrimary: true,
          hideGrid: () => true,
          hideFloor: true,
          minimumSceneScale: 23,
          bounds: { min: [-11, -1, -11], max: [11, 2, 11] },
          positionPlot: {
            min: -180,
            max: 180,
            key: 'angle',
            label: '全域方向角',
            unit: '°',
            title: '所選半空間的有限光柵陣列因子',
            yUnit: '相對強度',
            series: [
              {
                label: '第一光色',
                color: '#319b83',
                value: a => {
                  const b = basis(p),
                    normal = Math.cos(a * rad) * b.n[0] + Math.sin(a * rad) * b.n[2];
                  return (p.mode ? normal <= 0 : normal >= 0) ? response(p, a, wavelengths[0]).intensity : 0;
                }
              }
            ]
          },
          endLabel: '慢放波前觀察結束'
        }
      );
    },
    'models/optical-grating.js'
  );
  M.defs.find(d => d.id === 'optical-grating').defaultPlotMode = 'position';
  M.defs.find(d => d.id === 'optical-grating').initialView = { yaw: 0, pitch: 1.15 };
  M.helpers.near(
    'optical-grating',
    { yaw: 0, pitch: 0.82 },
    (p, sim) => {
      const n = sim.branches[0].n,
        middle = (Math.atan2(n[2], n[0]) * 180) / Math.PI + (p.mode ? 180 : 0),
        curveFrom = middle - 90 > 90 ? middle - 450 : middle - 90,
        deg = o => (Math.atan2(o.direction[2], o.direction[0]) * 180) / Math.PI,
        wrap = a => curveFrom + ((((a - curveFrom) % 360) + 360) % 360);
      return {
        curveFrom,
        curves: sim.wavelengths.map((w, i) =>
          [
            ...Array.from({ length: 721 }, (_, j) => curveFrom + j / 4),
            ...sim.branches[i].orders.map(o => wrap(deg(o)))
          ]
            .sort((a, b) => a - b)
            .map(a => [a, M.GratingOptics.response(p, a, w).intensity])
        ),
        dragHandles: [
          {
            hit: [9 * Math.cos((p.probe * Math.PI) / 180), 0.2, 9 * Math.sin((p.probe * Math.PI) / 180)],
            plane: { point: [0, 0.2, 0], normal: [0, 1, 0] },
            toParams: q => ({ probe: (Math.atan2(q[2], q[0]) * 180) / Math.PI })
          }
        ],
        bounds: { min: [-10.2, -0.5, -11.8], max: [10.2, 3, 10.2] }
      };
    },
    '縫數由 5 加到 40：圖上的尖峰變胖還是變瘦？尖峰的位置有沒有移動？'
  );
})(typeof module !== 'undefined' && module.exports ? require('../mechanics-models.js') : globalThis.Mechanics);
