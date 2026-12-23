/* Eight basic wave demonstrations using shared exact d'Alembert fields. */
(function (M) {
  'use strict';
  const { P, M: metric, trajectory } = M.helpers;
  M.register(
    'basic-waves',
    '基礎波動：傳播反射與介質',
    '波動',
    'basic-waves',
    [
      P('mode', '0波浪舞／1橫波／2縱波／3水波／4固定端／5自由端／6粗入細／7細入粗', 0, 7, 1, 1),
      P('A', '位移振幅', 0.05, 0.2, 0.01, 0.15, 'm'),
      P('lambda', '週期波波長／脈衝寬度參數', 2, 6, 0.5, 4, 'm'),
      P('c', '非水波的入射波速', 1, 4, 0.25, 2, 'm/s'),
      P('track', '追蹤質點平衡x位置', -5, -0.5, 0.5, -2, 'm'),
      { ...P('components', '分色入射與反射分量', 0, 1, 1, 0), visual: true },
      { ...P('gain', '橫波／波浪舞位移圖示倍率', 1, 5, 1, 4), visual: true }
    ],
    [
      metric('phaseSpeed', '入射相速度', 'm/s'),
      metric('frequency', '週期波頻率', 'Hz'),
      metric('displacement', '追蹤點位移', 'm')
    ],
    '行波u=f(x−ct)；固定端R=−1、自由端R=+1；等張力交界R=(1−√(μB/μA))/(1+√(μB/μA))、T=1+R',
    '八種教學模式：波浪舞為人群依時序起身的運動學脈衝，不代表被動彈性介質；橫波／縱波為理想線性週期行波。水波採深水小振幅近似ω²=gk，表面粒子近圓軌跡、隨深度指數衰減，水波波速由波長決定，忽略c拉桿。反射與交界模式採有限寬cos⁴脈衝，初始中心x=−5m、半寬λ/3；λ在這些模式只控制脈衝寬度，頻率讀值0，不假裝是單頻波。固定／自由端在x=0；粗入細μB/μA=0.25、細入粗=4，兩繩張力相同，cB=cA/√比值。顯示窗外不設第二邊界。縱波質點不隨波整體前進；追蹤點的合力箭頭以1kg示意質量及解析加速度計，不是人體或水分子的實際質量。粒子半徑與線寬為辨識用途，不構成碰撞。橫波及人群位移可示意放大，倍率只改圖形，SI位移／速度／力不變；縱波與水波保持原比例。',
    [
      '先預測：波形向右前進時，追蹤質點往哪裡動？在橫波與縱波模式各播放一次，比較質點位移與波前進的方向。',
      '固定端與自由端的反射相位如何不同？粗細繩交界為何還有透射波？'
    ],
    p => {
      const W = M.Waves,
        mode = p.mode,
        k = (2 * Math.PI) / p.lambda,
        c = mode === 3 ? Math.sqrt(9.81 / k) : p.c,
        omega = k * c,
        width = p.lambda / 3,
        ratio = mode === 6 ? 0.25 : mode === 7 ? 4 : 1,
        coef =
          mode >= 6
            ? W.coefficients(ratio)
            : {
                R: mode === 4 ? -1 : mode === 5 ? 1 : 0,
                T: mode === 4 || mode === 5 ? 0 : 1,
                reflectedEnergy: mode === 4 || mode === 5 ? 1 : 0,
                transmittedEnergy: mode === 4 || mode === 5 ? 0 : 1
              },
        xmin = mode === 4 || mode === 5 ? -8 : -8,
        xmax = mode === 4 || mode === 5 ? 0 : 8;
      const profile = (x, t) =>
        mode === 0
          ? W.travellingPulse(x, t, p.A, width, c)
          : mode === 1 || mode === 2
            ? W.harmonic(x, t, p.A, p.lambda, c)
            : mode === 4 || mode === 5
              ? W.reflection(x, t, p.A, width, c, coef.R)
              : mode >= 6
                ? W.interfacePulse(x, t, p.A, width, c, ratio)
                : (() => {
                    const a = k * x - omega * t;
                    return {
                      u: p.A * Math.cos(a),
                      ut: p.A * omega * Math.sin(a),
                      ux: -p.A * k * Math.sin(a),
                      utt: -p.A * omega * omega * Math.cos(a),
                      uxx: -p.A * k * k * Math.cos(a),
                      incident: p.A * Math.cos(a),
                      reflected: 0,
                      transmitted: 0
                    };
                  })();
      const waterField = (x, t, depth = 0) => {
        const a = p.A * Math.exp(-k * depth),
          phase = k * x - omega * t;
        return {
          dx: -a * Math.sin(phase),
          dy: a * Math.cos(phase),
          vx: a * omega * Math.cos(phase),
          vy: a * omega * Math.sin(phase),
          ax: a * omega * omega * Math.sin(phase),
          ay: -a * omega * omega * Math.cos(phase)
        };
      };
      const duration =
          mode >= 6
            ? Math.max(13 / c, 5 / c + (8 * Math.sqrt(ratio)) / c)
            : mode === 4 || mode === 5
              ? 13 / c
              : mode === 0
                ? (13 + width) / c
                : Math.max(8, (3 * p.lambda) / c),
        base = mode === 3 ? 3 : 1.5;
      return trajectory(
        duration,
        t => {
          let displacement,
            vx = 0,
            vy = 0,
            fx = 0,
            fy = 0,
            x = p.track,
            y = base,
            particles = [];
          if (mode === 3) {
            const a = waterField(p.track, t);
            x += a.dx;
            y += a.dy;
            displacement = a.dy;
            vx = a.vx;
            vy = a.vy;
            fx = a.ax;
            fy = a.ay;
            for (const depth of [0, 0.5, 1, 1.5])
              for (let i = 0; i <= 48; i++) {
                const X = -6 + i / 4,
                  b = waterField(X, t, depth);
                particles.push({ x: X + b.dx, y: base - depth + b.dy, z: 0, originX: X, originY: base - depth });
              }
          } else {
            const a = profile(p.track, t);
            displacement = a.u;
            if (mode === 2) {
              x += a.u;
              vx = a.ut;
              fx = a.utt;
            } else {
              y += a.u;
              vy = a.ut;
              fy = a.utt;
            }
            const N = mode === 0 ? 16 : 128;
            for (let i = 0; i <= N; i++) {
              const X = xmin + ((xmax - xmin) * i) / N,
                b = profile(X, t);
              particles.push({
                x: X + (mode === 2 ? b.u : 0),
                y: base + (mode === 2 ? 0 : b.u),
                z: 0,
                originX: X,
                originY: base
              });
            }
          }
          const a = profile(p.track, t);
          return {
            x,
            y,
            z: 0,
            vx,
            vy,
            fx,
            fy,
            particles,
            phaseSpeed: c,
            frequency: mode >= 4 || mode === 0 ? 0 : c / p.lambda,
            displacement,
            particleSpeed: Math.hypot(vx, vy),
            particleAcceleration: Math.hypot(fx, fy),
            incident: a.incident,
            reflected: a.reflected,
            reflectionCoefficient: coef.R,
            transmissionCoefficient: coef.T,
            reflectedEnergyFraction: coef.reflectedEnergy,
            transmittedEnergyFraction: coef.transmittedEnergy,
            densityRatio: ratio,
            transmittedSpeed: c / Math.sqrt(ratio)
          };
        },
        {
          mode,
          xmin,
          xmax,
          base,
          profile,
          waterField,
          width,
          coefficients: coef,
          displayPoint: (s, parameters) => [
            s.x,
            mode !== 2 && mode !== 3 ? base + (s.y - base) * parameters.gain : s.y,
            s.z
          ],
          scaleNote:
            '橫波／人群位移依拉桿倍率示意放大；縱波與水波保持原比例。物理讀值與CSV仍採SI；向量各用獨立顯示比例。',
          events: [
            {
              t: 0,
              label: [
                '波浪舞：依序起身',
                '橫波：質點垂直傳播方向',
                '縱波：質點平行傳播方向',
                '深水波：粒子近圓軌道',
                '固定端：反射反相',
                '自由端：反射不反相',
                '粗入細：反射同相並加速透射',
                '細入粗：反射反相並減速透射'
              ][mode]
            }
          ],
          endLabel: '觀察結束；顯示窗外不設反射邊界',
          bounds: { min: [xmin - 0.5, 0, -1], max: [xmax + 0.5, 4, 1] }
        }
      );
    },
    'models/basic-waves.js'
  );
  M.defs.find(d => d.id === 'basic-waves').plotMetrics = [
    metric('particleSpeed', '追蹤點速率', 'm/s'),
    metric('particleAcceleration', '追蹤點加速度', 'm/s²'),
    metric('incident', '追蹤點入射分量', 'm'),
    metric('reflected', '追蹤點反射分量', 'm'),
    metric('reflectionCoefficient', '反射振幅係數', ''),
    metric('transmissionCoefficient', '透射振幅係數', ''),
    metric('reflectedEnergyFraction', '反射能量比例', ''),
    metric('transmittedEnergyFraction', '透射能量比例', '')
  ];
  M.helpers.near(
    'basic-waves',
    { yaw: -0.18, pitch: 0.16 },
    (p, sim) => {
      const swell = p.mode === 5 ? 2 : p.mode === 6 ? 1.4 : 1,
        boardY = p.mode === 3 ? 4.1 : sim.base + Math.max(p.mode === 0 ? 1.6 : 1.5, 5 * p.A * swell + 0.9);
      return { boardY, bounds: { min: [sim.xmin - 0.9, 0, -1.1], max: [sim.xmax + 0.9, boardY + 3, 1.1] } };
    },
    '切到固定端與自由端各播放一次：反射回來的脈衝哪一個上下顛倒？長條的正負號和你看到的一致嗎？'
  );
})(typeof module !== 'undefined' && module.exports ? require('../mechanics-models.js') : globalThis.Mechanics);
