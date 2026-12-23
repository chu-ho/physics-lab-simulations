/* Classical independent translation, linear-rotor and harmonic-stretch molecular modes. */
(function (M) {
  'use strict';
  const { P, M: metric } = M.helpers;
  M.register(
    'equipartition',
    '能量均分：平動轉動與振動',
    '熱學',
    'equipartition',
    [
      P('N', '分子數', 100, 5000, 100, 500),
      P('T', '系綜溫度', 50, 800, 50, 300, 'K'),
      P('amu', '每個原子質量', 10, 100, 5, 40, 'u'),
      P('type', '分子：0單原子／1剛性雙原子／2可振動雙原子', 0, 2, 1, 2),
      { ...P('one', '只看一個分子（構型放大8倍）', 0, 1, 1, 0), visual: true }
    ],
    [
      metric('translationMeV', '每分子平動能', 'meV'),
      metric('rotationMeV', '每分子轉動能', 'meV'),
      metric('vibrationMeV', '每分子振動能', 'meV')
    ],
    '每個獨立二次項平均能量=kBT/2；單原子U/N=3kBT/2，剛性雙原子=5kBT/2，含伸縮振動=7kBT/2',
    '以已達經典熱平衡的獨立模態系綜比較自由度：3個平動、線性分子2個轉動、1個伸縮振動（動能與位能共2項）。質心平動重用理想氣體點粒子壁面模型；無分子互撞，不模擬從非平衡經碰撞達到均分的過程。旋轉採固定平衡慣量I=μr₀²的線性剛轉子；振動採獨立諧振伸縮，r₀=0.16nm、k=40N/m。此為轉動／振動解耦近似，忽略離心伸長與慣量隨鍵長變化的高階耦合，分子圖形為該近似的構型示意。平動質量為單原子m或雙原子2m，約化質量μ=m/2。每個初始二次項以Gaussian樣本正規化到NkBT/2，圖表呈現已平衡系綜而非量子能階。低溫量子凍結、非諧性、解離、電子振動均不含。箱壁只反射分子質心，忽略有限分子尺寸。只看一個模式把構型放大8倍，SI資料不變。',
    [
      '先預測：同溫度下，單原子、剛性雙原子、可振動雙原子分子的平均能量比是多少？切換分子，比較平動、轉動與振動能。',
      '雙原子分子為什麼只有兩個線性轉動自由度？'
    ],
    p => {
      const kb = 1.380649e-23,
        ev = 1.602176634e-19,
        m = p.amu * 1.6605390666e-27,
        mu = m / 2,
        r0 = 0.16e-9,
        k = 40,
        I = mu * r0 * r0,
        w = Math.sqrt(k / mu),
        gas = M.defs
          .find(d => d.id === 'ideal-gas')
          .build({ N: p.N, T: p.T, amu: p.amu * (p.type ? 2 : 1), L: 4, collisions: 0, marks: 0 });
      let seed = 71952;
      const random = () => {
          seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
          return (seed + 0.5) / 4294967296;
        },
        normal = () => Math.sqrt(-2 * Math.log(random())) * Math.cos(2 * Math.PI * random()),
        normalized = () => {
          const a = Array.from({ length: p.N }, normal),
            scale = Math.sqrt(p.N / a.reduce((s, v) => s + v * v, 0));
          return a.map(v => v * scale);
        },
        lx = normalized(),
        ly = normalized(),
        qa = normalized(),
        va = normalized();
      const dot = qa.reduce((s, v, i) => s + v * va[i], 0) / p.N;
      for (let i = 0; i < p.N; i++) va[i] -= dot * qa[i];
      const scale = Math.sqrt(p.N / va.reduce((s, v) => s + v * v, 0));
      for (let i = 0; i < p.N; i++) va[i] *= scale;
      const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
        unit = a => {
          const n = Math.hypot(...a);
          return a.map(v => v / n);
        },
        rotors = Array.from({ length: p.N }, (_, i) => {
          const n = unit([normal(), normal(), normal()]),
            basis = unit(cross(n, Math.abs(n[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0])),
            other = cross(n, basis),
            factor = Math.sqrt((kb * p.T) / I),
            omega = basis.map((v, j) => factor * (lx[i] * v + ly[i] * other[j])),
            speed = Math.hypot(...omega),
            axis = unit(omega),
            tangent = cross(axis, n);
          return { n, tangent, speed, energy: 0.5 * I * speed * speed };
        });
      const stretchScale = Math.sqrt((kb * p.T) / k),
        stretchSpeedScale = Math.sqrt((kb * p.T) / mu),
        rotational = p.type ? rotors.reduce((sum, r) => sum + r.energy, 0) : 0;
      // 每個分子的方向與伸縮只有畫場景時才需要；圖表取樣只用 summary() 的總和。
      const molecules = (atoms, t) => {
        const cos = Math.cos(w * t),
          sin = Math.sin(w * t);
        return atoms.map((a, i) => {
          if (!p.type) return { ...a, director: [0, 0, 1], bondLength: 0 };
          const r = rotors[i],
            th = r.speed * t,
            n = r.n.map((v, j) => v * Math.cos(th) + r.tangent[j] * Math.sin(th));
          let q = 0,
            dq = 0;
          if (p.type === 2) {
            q = stretchScale * (qa[i] * cos + va[i] * sin);
            dq = stretchSpeedScale * (-qa[i] * sin + va[i] * cos);
          }
          return { ...a, director: n, bondLength: r0 + q, stretch: q, stretchSpeed: dq, rotationalSpeed: r.speed };
        });
      };
      const summary = (t, s = gas.plotSample(t)) => {
        const cos = Math.cos(w * t),
          sin = Math.sin(w * t),
          rot = rotational;
        let x = 0,
          y = 0,
          z = 0,
          vk = 0,
          vu = 0;
        gas.eachVelocity(t, (vx, vy, vz, i) => {
          x += 0.5 * gas.particleMass * vx * vx;
          y += 0.5 * gas.particleMass * vy * vy;
          z += 0.5 * gas.particleMass * vz * vz;
          if (p.type !== 2) return;
          const q = stretchScale * (qa[i] * cos + va[i] * sin),
            dq = stretchSpeedScale * (-qa[i] * sin + va[i] * cos);
          vk += 0.5 * mu * dq * dq;
          vu += 0.5 * k * q * q;
        });
        const factor = 1000 / (ev * p.N),
          E = s.K + rot + vk + vu;
        return {
          ...s,
          KxMeV: x * factor,
          KyMeV: y * factor,
          KzMeV: z * factor,
          translationMeV: s.K * factor,
          rotationMeV: rot * factor,
          vibrationMeV: (vk + vu) * factor,
          vibrationKineticMeV: vk * factor,
          vibrationPotentialMeV: vu * factor,
          internalEnergyMeV: E * factor,
          E,
          modelTemperature: p.T,
          heatCapacityOverKB: p.type === 0 ? 1.5 : p.type === 1 ? 2.5 : 3.5
        };
      };
      const sample = t => {
        const s = gas.sample(t);
        return { ...summary(t, s), atoms: molecules(s.atoms, t) };
      };
      return {
        ...gas,
        sample,
        plotSample: summary,
        hidePrimary: true,
        hideGrid: parameters => !!parameters.one,
        displayPoint: (s, parameters) => (parameters.one ? [0, 2, 0] : [s.x * 1e9, s.y * 1e9, s.z * 1e9]),
        barPlot: {
          data: s => ({
            labels: ['Kx', 'Ky', 'Kz', 'Krot', 'Evib'],
            values: [s.KxMeV, s.KyMeV, s.KzMeV, s.rotationMeV, s.vibrationMeV],
            expected: [0.5, 0.5, 0.5, p.type ? 1 : 0, p.type === 2 ? 1 : 0].map(v => ((v * kb * p.T) / ev) * 1000),
            unit: 'meV/分子',
            title: '模式能量：柱為系綜、虛線為均分預測'
          })
        },
        equilibriumBond: r0,
        stretchFrequency: w,
        scaleNote:
          '座標nm，1播放秒=1ps；只看一個時構型放大8倍。能量來自已平衡的經典獨立模態系綜，非動態熱化或量子模型。',
        endLabel: '8ps觀察結束，理想解耦模態持續運動'
      };
    },
    'models/equipartition.js'
  );
  const d = M.defs.find(d => d.id === 'equipartition');
  d.defaultPlotMode = 'bars';
  d.plotMetrics = [
    metric('KxMeV', 'x平動能', 'meV'),
    metric('KyMeV', 'y平動能', 'meV'),
    metric('KzMeV', 'z平動能', 'meV'),
    metric('vibrationKineticMeV', '振動動能', 'meV'),
    metric('vibrationPotentialMeV', '振動位能', 'meV'),
    metric('internalEnergyMeV', '總內能／分子', 'meV'),
    metric('heatCapacityOverKB', '經典Cv／kB', '')
  ];
  M.helpers.near(
    'equipartition',
    { yaw: -0.4, pitch: 0.22 },
    () => ({ bounds: { min: [-2, 0, -2], max: [11.1, 4.7, 2] } }),
    '把分子由單原子換成可伸縮雙原子，已有的長條會變短嗎？總能量為什麼增加？'
  );
})(typeof module !== 'undefined' && module.exports ? require('../mechanics-models.js') : globalThis.Mechanics);
