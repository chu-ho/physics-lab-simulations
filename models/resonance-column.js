/* Water-adjusted closed air column with externally prescribed mouth pressure. */
(function (M) {
  'use strict';
  const { P, M: metric, trajectory } = M.helpers;
  M.register(
    'resonance-column',
    '共鳴氣柱：水位與音叉',
    '聲音',
    'resonance-column',
    [
      P('L', '氣柱長度（調整水位）', 0.05, 1.15, 0.001, 0.193, 'm'),
      P('f', '音叉頻率', 100, 1000, 10, 440, 'Hz'),
      P('c', '聲速', 300, 360, 5, 340, 'm/s'),
      P('Q', '阻尼品質因數', 5, 80, 5, 20),
      P('pressure', '管口驅動壓力振幅', 0.02, 1, 0.02, 0.2, 'Pa'),
      P('drive', '音叉驅動：0關／1開', 0, 1, 1, 1),
      P('track', '追蹤位置／氣柱長', 0, 1, 0.05, 0.5),
      { ...P('gain', '位移圖示倍率上限', 100, 10000, 100, 3000), visual: true },
      { ...P('showPressure', '顯示壓力擾動', 0, 1, 1, 1), visual: true },
      { ...P('markers', '顯示理想共鳴長度', 0, 1, 1, 1), visual: true }
    ],
    [
      metric('airLength', '氣柱長度', 'm'),
      metric('responseGain', '管口位移響應倍率', ''),
      metric('wavelength', '聲波波長', 'm')
    ],
    'ξ_tt+2γξ_t=c²ξ_XX；ξ(0)=0，p′(L)=Pd cosωt；理想共鳴長度 Ln=(2n−1)c/(4f)',
    '固定頻率的音叉以管口壓力驅動均勻一維氣柱，水面為閉端；X由水面向上量。採有阻尼的穩態受迫解，不是把音叉頻率強行改成氣柱自由模態；從t=0即已達穩態，不描述敲擊後建立過程。γ=ω/(2Q)，p′=−ρc²ξ_X，ρ取1.2kg/m³。管口壓力由外界指定，受迫時不是嚴格p′=0；理想開口共鳴標記是低阻尼參考，阻尼造成峰位小幅偏移。忽略端部修正、非均勻溫度與水面運動；拉桿代表水杯調妥後的靜態水位，不計換水瞬態。管高1.2m，空氣長L，水面高1.2−L。倍率相對單向行波位移Pd/(ρcω)，不是校準聲壓級。動畫慢放八週期；SI時間與CSV維持真實秒。位移圖示倍率自動限幅，以免粒子互相穿越；聲音須手動啟用，純音音量僅示意受迫響應，並不重現真實音叉音色或校準響度。共用合力箭頭按1kg示意質點的加速度，含壓力梯度及阻尼的淨效果。',
    [
      '先預測：音叉 440 Hz、聲速 340 m/s，相鄰兩次共鳴的氣柱長度差多少？慢慢加長氣柱，記下響應最大的兩個長度，和半波長比較。',
      '調整水位時，音叉頻率改變了嗎？為什麼仍會出現不同強弱？'
    ],
    p => {
      const rho = 1.2,
        H = 1.2,
        waterHeight = H - p.L,
        w = 2 * Math.PI * p.f,
        reference = p.pressure / (rho * p.c * w),
        build = L => M.Acoustics.drivenTube({ L, f: p.f, c: p.c, rho, Q: p.Q, pressure: p.drive * p.pressure }),
        tube = build(p.L),
        field = tube.field,
        duration = 8 / p.f,
        X = p.track * p.L,
        referenceY = waterHeight + X;
      let maxU = 1e-30,
        maxUx = 1e-30,
        maxPressure = 1e-30;
      for (let i = 0; i <= 240; i++) {
        const q = tube.phasor((p.L * i) / 240);
        maxU = Math.max(maxU, M.Acoustics.C.abs(q.u));
        maxUx = Math.max(maxUx, M.Acoustics.C.abs(q.ux));
        maxPressure = Math.max(maxPressure, M.Acoustics.C.abs(q.p));
      }
      const displayGain = parameters => Math.min(parameters.gain, (0.08 * p.L) / maxU, 0.4 / maxUx),
        resonances = [];
      for (let n = 1; n <= 20; n++) {
        const L = ((2 * n - 1) * p.c) / (4 * p.f);
        if (L > 0.05 && L < 1.15) resonances.push({ n, L, waterHeight: H - L });
      }
      const responseAt = L => {
          const q = build(L).phasor(L);
          return M.Acoustics.C.abs(q.u) / reference;
        },
        mouthAmplitude = field(p.L, 0).uAmplitude,
        responseGain = mouthAmplitude / reference;
      return trajectory(
        duration,
        t => {
          const q = field(X, t);
          return {
            x: 0,
            y: referenceY + q.u,
            z: 0,
            vx: 0,
            vy: q.ut,
            fx: 0,
            fy: q.utt,
            referenceY,
            displacement: q.u,
            pressurePerturbation: q.pressure,
            airLength: p.L,
            responseGain,
            wavelength: p.c / p.f,
            mouthAmplitude,
            frequency: p.f,
            waterHeight,
            nearestResonance: resonances.length
              ? resonances.reduce((a, b) => (Math.abs(a.L - p.L) < Math.abs(b.L - p.L) ? a : b)).L
              : 0,
            adjacentSpacing: p.c / (2 * p.f),
            particleAcceleration: q.utt
          };
        },
        {
          field,
          phasor: tube.phasor,
          gamma: tube.gamma,
          omega: w,
          rho,
          H,
          waterHeight,
          resonances,
          maxPressure,
          displayGain,
          displayScale: 6,
          hideGrid: () => true,
          playbackScale: duration / 12,
          scientificNumbers: true,
          displayPoint: (s, parameters) => [
            s.x * 6,
            6 * (s.referenceY + (s.y - s.referenceY) * displayGain(parameters)),
            s.z * 6
          ],
          positionPlot: {
            min: 0.05,
            max: 1.15,
            key: 'airLength',
            label: '氣柱長度',
            unit: 'm',
            title: '氣柱長度與受迫響應',
            yUnit: '倍',
            series: [{ label: '管口位移響應', color: '#82c7bf', value: responseAt }]
          },
          audio: state => ({
            frequency: state.frequency,
            gain: p.drive ? 0.65 * Math.min(1, state.responseGain / 10) : 0,
            type: 'sine'
          }),
          bounds: { min: [-2, 0, -1.5], max: [3, 9.5, 1.5] },
          events: [{ t: 0, label: p.drive ? '固定頻率音叉驅動：穩態受迫響應' : '音叉關閉：本模型無殘留振動' }],
          scaleNote: '裝置長度圖示放大6倍；位移另依倍率上限及粒子順序限幅。動畫慢放八週期，啟用聲音後仍用實際Hz。',
          endLabel: '八個音叉週期觀察完成'
        }
      );
    },
    'models/resonance-column.js'
  );
  const d = M.defs.find(d => d.id === 'resonance-column');
  d.defaultPlotMode = 'position';
  d.plotMetrics = [
    metric('displacement', '追蹤質點位移', 'm'),
    metric('pressurePerturbation', '追蹤點壓力擾動', 'Pa'),
    metric('mouthAmplitude', '管口位移振幅', 'm'),
    metric('waterHeight', '水面高度', 'm'),
    metric('nearestResonance', '最近理想共鳴氣柱長度', 'm'),
    metric('adjacentSpacing', '相鄰理想共鳴長度差', 'm')
  ];
  M.helpers.near(
    'resonance-column',
    { yaw: -0.25, pitch: 0.14 },
    (p, sim) => {
      const gain = sim.positionPlot.series[0].value,
        gainCurve = Array.from({ length: 276 }, (_, i) => [0.05 + 0.004 * i, gain(0.05 + 0.004 * i)]);
      return {
        tubeR: 0.42,
        gainCurve,
        peakGain: Math.max(sim.sample(0).responseGain, ...gainCurve.map(q => q[1]), 1e-9),
        dragHandles: [
          {
            hit: [0, 6 * (1.2 - p.L), 0],
            plane: { point: [0, 0, 0], normal: [0, 0, 1] },
            toParams: q => ({ L: 1.2 - q[1] / 6 })
          }
        ],
        bounds: { min: [-3.6, -0.2, -0.9], max: [9.4, 9.4, 0.9] }
      };
    },
    '拖曳水面慢慢往下，記下前兩次最響的氣柱長度：兩者相差多少？乘 2 之後和圖下的波長一樣嗎？'
  );
})(typeof module !== 'undefined' && module.exports ? require('../mechanics-models.js') : globalThis.Mechanics);
