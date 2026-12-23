/* Isothermal lumped bell jar: mass balance, prescribed vibrating bell, illustrative acoustic coupling. */
(function (M) {
  'use strict';
  const { P, M: metric, trajectory } = M.helpers,
    PA = 101325,
    R = 8.314462618,
    T = 293.15;
  M.register(
    'vacuum-bell',
    '波以耳實驗：玻璃罩抽氣鈴聲',
    '聲音',
    'vacuum-bell',
    [
      P('mode', '閥門：0抽氣／1進氣／2封閉／3循環', 0, 3, 1, 0),
      P('volume', '罩內容積', 5, 30, 1, 12, 'L'),
      P('pump', '抽氣速率', 0.2, 4, 0.1, 1.5, 'L/s'),
      P('leak', '漏氣等效流導', 0, 0.2, 0.01, 0.02, 'L/s'),
      P('inlet', '進氣流導', 0.2, 4, 0.1, 1.5, 'L/s'),
      P('initial', '初始壓力', 1, 100, 1, 100, '%大氣壓'),
      P('floor', '泵極限壓力', 0.1, 5, 0.1, 0.5, '%大氣壓'),
      P('frequency', '鈴聲頻率', 200, 1000, 20, 440, 'Hz'),
      P('volumeGain', '音量', 0, 100, 1, 60, '%'),
      P('structure', '結構傳聲示意振幅', 0, 10, 1, 2, '%'),
      { ...P('waves', '顯示傳聲波圈', 0, 1, 1, 1), visual: true },
      { ...P('particles', '顯示氣體粒子', 0, 1, 1, 1), visual: true }
    ],
    [
      metric('pressure', '罩內壓力', 'kPa'),
      metric('gasFraction', '氣體存量', '%'),
      metric('soundLevel', '示意聲級變化', 'dB')
    ],
    'V dp/dt=−S(p−p極限)+C(p大氣−p)；固定T下n=pV/RT；固定振動源的傳聲功率示意∝ρ',
    '等溫、均勻壓力、定容理想氣體；泵在其極限壓力以下不繼續抽氣，漏氣及進氣以線性流導近似。循環模式每12秒依序抽氣、封閉、進氣、封閉。鈴體為外部供能的固定振動源，抽氣不會停止鈴體振動。室溫聲速維持約343m/s，低壓衰減來自聲源與稀薄氣體耦合減弱，並非將聲速設為零。聲強∝壓力僅是連續介質、固定表面速度的示意近似；極低壓、玻璃共振、實際聲場及人耳頻率響應未建模。另留結構傳聲振幅；不宣稱可達完美真空或絕對無聲。粒子數和波圈強弱只示意；鈴體振動及波圈時間皆放慢，音訊使用實際頻率。音量拉桿控制播放倍率，非絕對校準聲級。',
    [
      '先預測：罩內壓力降到一半時，聲音聽起來也剩一半嗎？播放抽氣，比較罩內壓力與示意聲級變化，再切換到進氣。',
      '封閉閥門之後，有漏氣和無漏氣的壓力如何不同？'
    ],
    p => {
      const V = p.volume * 0.001,
        S = p.pump * 0.001,
        C = p.leak * 0.001,
        I = p.inlet * 0.001,
        pmin = (PA * p.floor) / 100,
        p0 = (PA * p.initial) / 100;
      const phase = t => (p.mode === 3 ? [0, 2, 1, 2][Math.min(3, Math.floor(t / 12))] : p.mode);
      function advance(q, dt, mode) {
        if (mode === 0 && q < pmin) {
          if (!C) return q;
          const crossing = (-V / C) * Math.log((PA - pmin) / (PA - q));
          if (dt <= crossing) return PA + (q - PA) * Math.exp((-C / V) * dt);
          q = pmin;
          dt -= crossing;
        }
        const a = mode === 0 ? S : 0,
          b = C + (mode === 1 ? I : 0),
          rate = (a + b) / V;
        if (!rate) return q;
        const eq = (a * pmin + b * PA) / (a + b);
        return eq + (q - eq) * Math.exp(-rate * dt);
      }
      function pressureAt(t) {
        let q = p0;
        for (let begin = 0; begin < t; ) {
          const end = Math.min(t, p.mode === 3 ? (Math.floor(begin / 12) + 1) * 12 : t);
          q = advance(q, end - begin, phase(begin));
          begin = end;
        }
        return q;
      }
      const sim = trajectory(
        48,
        t => {
          const mode = phase(t),
            pressure = pressureAt(t),
            outflow = mode === 0 ? S * Math.max(0, pressure - pmin) : 0,
            inflow = (C + (mode === 1 ? I : 0)) * (PA - pressure),
            dpdt = (inflow - outflow) / V,
            fraction = pressure / PA,
            bell = Math.sin(2 * Math.PI * 3 * t) * 0.045,
            airAmplitude = Math.sqrt(fraction),
            struct = p.structure / 100,
            acousticAmplitude = Math.sqrt(fraction + struct * struct) / Math.sqrt(1 + struct * struct),
            atoms = [];
          for (let i = 0; i < 140; i++) {
            const n = (i * 0.61803398875) % 1;
            if (n > fraction) continue;
            const angle = i * 2.39996323,
              height = 0.45 + ((i * 0.371 + t * 0.43) % 1) * 3.7,
              cap = height < 3 ? 1.6 : 1.6 * Math.sqrt(Math.max(0, 1 - Math.pow((height - 3) / 1.5, 2))),
              rr = cap * (0.1 + 0.85 * ((i * 0.41421356) % 1));
            atoms.push({
              x: rr * Math.cos(angle + t * (0.6 + (i % 7) * 0.04)),
              y: height,
              z: rr * Math.sin(angle + t * (0.6 + (i % 7) * 0.04))
            });
          }
          return {
            x: bell,
            y: 2.25,
            z: 0,
            vx: 0.045 * 2 * Math.PI * 3 * Math.cos(2 * Math.PI * 3 * t),
            vy: 0,
            fx: -Math.pow(2 * Math.PI * 3, 2) * bell,
            fy: 0,
            pressure: pressure / 1000,
            pressurePa: pressure,
            gasFraction: 100 * fraction,
            moles: (pressure * V) / (R * T),
            molarRate: (inflow - outflow) / (R * T),
            pressureRate: dpdt / 1000,
            airAmplitude,
            acousticAmplitude,
            audioGain: (acousticAmplitude * p.volumeGain) / 100,
            soundLevel: 20 * Math.log10(acousticAmplitude),
            soundSpeed: 343,
            frequency: p.frequency,
            bellDisplacement: bell,
            mode,
            atoms
          };
        },
        {
          hidePrimary: true,
          minimumSceneScale: 6,
          bounds: { min: [-3, 0, -2.2], max: [4.4, 5, 2.2] },
          pressureAt,
          phase,
          atmosphericPressure: PA,
          temperature: T,
          volumeSI: V,
          audio: (state, parameters) => ({ frequency: state.frequency, gain: state.audioGain, type: 'sine' }),
          events:
            p.mode === 3
              ? [
                  { t: 0, label: '抽氣' },
                  { t: 12, label: '封閉' },
                  { t: 24, label: '進氣' },
                  { t: 36, label: '封閉' }
                ]
              : [{ t: 0, label: ['抽氣', '進氣', '封閉'][p.mode] }],
          endLabel: '觀察結束',
          scaleNote: '粒子密度及波圈透明度示意氣體減少；鈴體圖形以3Hz慢動作，實際音訊頻率依拉桿。'
        }
      );
      return sim;
    },
    'models/vacuum-bell.js'
  );
  M.defs.find(d => d.id === 'vacuum-bell').plotMetrics = [
    metric('moles', '罩內莫耳數', 'mol'),
    metric('molarRate', '淨進氣莫耳率', 'mol/s'),
    metric('pressureRate', '壓力變化率', 'kPa/s'),
    metric('acousticAmplitude', '傳聲振幅比', ''),
    metric('bellDisplacement', '鈴體示意位移', 'm')
  ];
  M.helpers.near(
    'vacuum-bell',
    { yaw: -0.25, pitch: 0.16 },
    () => ({ bounds: { min: [-2.1, -0.4, -2], max: [11.6, 5.1, 2] } }),
    '抽氣時看三條長條：哪一條沒有變？既然鈴還在敲，聲音為什麼變小？'
  );
})(typeof module !== 'undefined' && module.exports ? require('../mechanics-models.js') : globalThis.Mechanics);
