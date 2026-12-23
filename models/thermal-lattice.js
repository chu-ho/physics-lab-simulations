/* Classical equal-energy Einstein solid with uniformly distributed deterministic phases. */
(function (M) {
  'use strict';
  const { P, M: metric, trajectory } = M.helpers;
  M.register(
    'thermal-lattice',
    '熱運動：固體晶格振動',
    '熱學',
    'thermal-lattice',
    [
      P('T', '溫度', 0, 1000, 10, 300, 'K'),
      P('amu', '單粒子質量', 10, 100, 5, 40, 'u'),
      P('k', '每方向等效彈簧常數', 5, 40, 1, 10, 'N/m'),
      { ...P('sites', '顯示平衡位置', 0, 1, 1, 0), visual: true }
    ],
    [
      metric('temperature', '溫度', 'K'),
      metric('rmsSpeed', '粒子均方根速率', 'm/s'),
      metric('rmsDisplacementPm', '均方根偏移', 'pm')
    ],
    'ω=√(k/m)；⟨v²⟩=3kBT/m；⟨u²⟩=3kBT/k；E=3NkBT',
    '64個固定平衡位置的經典三維獨立諧振子，作為固體熱振動的簡化Einstein模型。每方向能量取kBT，192個確定相位均勻分布，因而全體平均動能與位能各為3NkBT/2，質心無整體漂移。單粒子質量以原子質量單位u輸入，內部換成kg；所有位置、速度、力與CSV仍採SI；CSV座標與向量欄位追蹤原子0，其他讀值為全體平均。3D座標以nm顯示，原子球大小為示意；每1秒播放相當於1ps物理時間，整段8ps。升溫增加振幅與速率，理想諧振頻率由k/m決定，不因T增加。溫度拉桿設定新平衡系綜，重設後從同一相位重播；不是加熱傳導過程。忽略原子間能量交換、量子低溫效應、熔化及熱膨脹；不把此等能量系綜當成完整Boltzmann分布。T=0時全部靜止。',
    [
      '先預測：溫度由 250 K 加到 1000 K，粒子速率、偏移與振動頻率各變成幾倍？分別設定，比較均方根速率與均方根偏移。',
      '相同溫度下，較重的粒子為什麼平均移動較慢？'
    ],
    p => {
      const kB = 1.380649e-23,
        u = 1.6605390666e-27,
        eV = 1.602176634e-19,
        N = 64,
        m = p.amu * u,
        w = Math.sqrt(p.k / m),
        amp = Math.sqrt((2 * kB * p.T) / p.k),
        sites = Array.from({ length: N }, (_, i) => [
          ((i % 4) - 1.5) * 0.3e-9,
          ((Math.floor(i / 4) % 4) + 0.5) * 0.3e-9,
          (Math.floor(i / 16) - 1.5) * 0.3e-9
        ]);
      const sample = t => {
        let K = 0,
          U = 0,
          v2 = 0,
          dr2 = 0,
          cm = [0, 0, 0];
        const atoms = sites.map((site, i) => {
          const pos = [],
            vel = [],
            force = [];
          for (let j = 0; j < 3; j++) {
            const phase = (2 * Math.PI * (((3 * i + j) * 73) % 192)) / 192 + 0.3,
              a = w * t + phase,
              dis = amp * Math.cos(a),
              v = -amp * w * Math.sin(a);
            pos.push(site[j] + dis);
            vel.push(v);
            force.push(-p.k * dis);
            K += 0.5 * m * v * v;
            U += 0.5 * p.k * dis * dis;
            v2 += v * v;
            dr2 += dis * dis;
            cm[j] += (site[j] + dis) / N;
          }
          return {
            x: pos[0],
            y: pos[1],
            z: pos[2],
            vx: vel[0],
            vy: vel[1],
            vz: vel[2],
            fx: force[0],
            fy: force[1],
            fz: force[2]
          };
        });
        return {
          ...atoms[0],
          atoms,
          temperature: p.T,
          rmsSpeed: Math.sqrt(v2 / N),
          rmsDisplacementPm: Math.sqrt(dr2 / N) * 1e12,
          K,
          U,
          E: K + U,
          totalEnergyMeV: ((K + U) / eV) * 1000,
          meanKineticMeV: (K / N / eV) * 1000,
          kineticTemperature: (2 * K) / (3 * N * kB),
          comX: cm[0],
          comY: cm[1],
          comZ: cm[2],
          omega: w,
          frequencyTHz: (w / (2 * Math.PI)) * 1e-12
        };
      };
      return trajectory(8e-12, sample, {
        sites,
        massKg: m,
        displayScale: 1e9,
        displayLengthUnit: 'nm',
        minimumSceneScale: 1.8,
        playbackScale: 1e-12,
        scientificNumbers: true,
        hidePrimary: true,
        scaleNote:
          '座標以nm顯示；物理時間s，播放放慢10¹²倍。原子球大小僅示意；原子0的速度／力箭頭各以其均方根量對應0.15nm；CSV保留SI與科學記號。',
        bounds: { min: [-0.7, 0, -0.7], max: [0.7, 1.5, 0.7] },
        events: [{ t: 0, label: '溫度系綜 ' + p.T + ' K；1播放秒=1ps' }],
        endLabel: '8ps觀察結束；系綜持續週期振動'
      });
    },
    'models/thermal-lattice.js'
  );
  M.defs.find(d => d.id === 'thermal-lattice').plotMetrics = [
    metric('kineticTemperature', '動能定義溫度', 'K'),
    metric('totalEnergyMeV', '總振動能量', 'meV'),
    metric('meanKineticMeV', '每粒子平均動能', 'meV'),
    metric('frequencyTHz', '諧振頻率', 'THz')
  ];
  M.helpers.near(
    'thermal-lattice',
    { yaw: -0.5, pitch: 0.24 },
    () => ({ bounds: { min: [-0.65, 0, -0.65], max: [2.95, 1.35, 0.65] } }),
    '把溫度由 300 K 調到 600 K，圖上的點會沿直線移到幾倍高？原子的平均速率也是同樣倍數嗎？'
  );
})(typeof module !== 'undefined' && module.exports ? require('../mechanics-models.js') : globalThis.Mechanics);
