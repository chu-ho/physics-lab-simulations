/* Distribution observations reusing the ideal-gas ballistic wall core. */
(function (M) {
  'use strict';
  const { P, M: metric } = M.helpers;
  M.register(
    'maxwell-distribution',
    '氣體分子速率分布',
    '熱學',
    'maxwell-distribution',
    [
      P('N', '取樣粒子數', 100, 5000, 100, 500),
      P('T', '溫度', 50, 800, 50, 300, 'K'),
      P('amu', '粒子質量', 10, 100, 5, 40, 'u'),
      P('L', '箱邊長', 2, 6, 0.5, 4, 'nm'),
      { ...P('component', '分布：0vx／1vy／2vz／3速率／4動能／5全部速度', 0, 5, 1, 3), visual: true },
      { ...P('velocitySpace', '3D：0位置空間／1速度空間', 0, 1, 1, 0), visual: true }
    ],
    [
      metric('mostProbable', '理論最概然速率', 'm/s'),
      metric('sampleMean', '樣本平均速率', 'm/s'),
      metric('rmsSpeed', '樣本均方根速率', 'm/s')
    ],
    'f(v)=√(2/π)(v²/σ³)e^(−v²/2σ²)，σ²=kBT/m；v最概然=√2σ、⟨v⟩=√(8/π)σ、v均方根=√3σ',
    '重用理想氣體箱壁核心，粒子間不互撞，箱壁完全彈性反射；初始Gaussian速度移除整體漂移後按總動能正規化，有限樣本與理論曲線不會完全相同。速率與動能直方圖在此無互撞模型中隨時間不變；速度分量會因壁面反射改變符號。分布圖是機率密度，柱高乘分箱寬度的總和為1，不把密度當作單一速率的機率。理論分量為Gaussian、速率為Maxwell、動能為3/2形狀Gamma分布。三方向平均動能另可在時間圖比較。3D速度空間把每粒子位置映成速度向量端點，以共同線性比例顯示，軸向標明m/s；不是粒子的實際位置。切換顯示不改物理時間或播放。位置、速度及時間採SI，能量分項meV依欄名／標籤標示；8ps以每播放秒1ps慢放。',
    [
      '先預測：溫度由 200 K 加到 800 K，最概然速率變成幾倍？粒子質量變 4 倍呢？一次只改一項，比較三種速率。',
      '增加粒子數時，直方圖為什麼更接近理論曲線？'
    ],
    p => {
      const gas = M.defs
          .find(d => d.id === 'ideal-gas')
          .build({ N: p.N, T: p.T, amu: p.amu, L: p.L, collisions: 0, marks: 0 }),
        kb = 1.380649e-23,
        ev = 1.602176634e-19,
        sigma = Math.sqrt((kb * p.T) / gas.particleMass),
        first = gas.sample(0),
        maxSpeed = Math.max(...first.atoms.map(a => Math.hypot(a.vx, a.vy, a.vz))),
        vlimit = Math.max(5 * sigma, maxSpeed * 1.01),
        theta = ((kb * p.T) / ev) * 1000,
        emax = Math.max(15 * theta, ((0.5 * gas.particleMass * maxSpeed * maxSpeed) / ev) * 1000 * 1.01),
        velocityScale = (p.L * 0.42) / maxSpeed;
      const summary = (t, s = gas.plotSample(t)) => {
        let sum = 0,
          x = 0,
          y = 0,
          z = 0;
        gas.eachVelocity(t, (vx, vy, vz) => {
          sum += Math.sqrt(vx * vx + vy * vy + vz * vz);
          x += 0.5 * gas.particleMass * vx * vx;
          y += 0.5 * gas.particleMass * vy * vy;
          z += 0.5 * gas.particleMass * vz * vz;
        });
        return {
          ...s,
          mostProbable: Math.SQRT2 * sigma,
          sampleMean: sum / p.N,
          theoryMean: Math.sqrt(8 / Math.PI) * sigma,
          theoryRms: Math.sqrt(3) * sigma,
          KxMeV: (x / p.N / ev) * 1000,
          KyMeV: (y / p.N / ev) * 1000,
          KzMeV: (z / p.N / ev) * 1000
        };
      };
      const sample = t => summary(t, gas.sample(t));
      const gaussian = v => Math.exp((-v * v) / (2 * sigma * sigma)) / (Math.sqrt(2 * Math.PI) * sigma),
        maxwell = v =>
          v < 0
            ? 0
            : ((Math.sqrt(2 / Math.PI) * v * v) / (sigma * sigma * sigma)) * Math.exp((-v * v) / (2 * sigma * sigma)),
        energy = v =>
          v < 0 ? 0 : (((2 / Math.sqrt(Math.PI)) * Math.sqrt(v)) / Math.pow(theta, 1.5)) * Math.exp(-v / theta);
      const data = (s, parameters) => {
        const mode = parameters.component,
          energyMode = mode === 4,
          all = mode === 5,
          min = energyMode || mode === 3 ? 0 : -vlimit,
          max = energyMode ? emax : vlimit,
          nBins = 40,
          width = (max - min) / nBins,
          types = all ? [0, 1, 2, 3] : [mode],
          labels = ['vx', 'vy', 'vz', '速率', '動能'],
          colors = ['#73bdb6', '#b896ce', '#7ca9d0', '#e1a86d', '#d38a96'],
          series = types.map(type => {
            const bins = Array(nBins).fill(0);
            for (const a of s.atoms) {
              const speed = Math.hypot(a.vx, a.vy, a.vz),
                v =
                  type < 3
                    ? a[['vx', 'vy', 'vz'][type]]
                    : type === 3
                      ? speed
                      : ((0.5 * gas.particleMass * speed * speed) / ev) * 1000,
                idx = Math.min(nBins - 1, Math.max(0, Math.floor((v - min) / width)));
              bins[idx] += 1 / (p.N * width);
            }
            return {
              label: labels[type],
              color: colors[type],
              bins,
              theory: type < 3 ? gaussian : type === 3 ? maxwell : energy
            };
          });
        return {
          min,
          max,
          width,
          series,
          xLabel: energyMode ? '單粒子動能' : all ? '速度分量／速率' : labels[mode],
          unit: energyMode ? 'meV' : 'm/s',
          densityUnit: energyMode ? 'meV⁻¹' : '(m/s)⁻¹',
          N: p.N
        };
      };
      return {
        ...gas,
        sample,
        plotSample: summary,
        hidePrimary: true,
        hideGrid: parameters => !!parameters.velocitySpace,
        displayPoint: (s, parameters) =>
          parameters.velocitySpace
            ? [s.vx * velocityScale, p.L / 2 + s.vy * velocityScale, s.vz * velocityScale]
            : [s.x * 1e9, s.y * 1e9, s.z * 1e9],
        velocitySpaceScale: velocityScale,
        histogramPlot: { data },
        sigma,
        theory: { gaussian, maxwell, energy, theta },
        scaleNote: '位置空間nm；速度空間的軸為m/s。曲線是理論密度，柱狀為當前有限樣本；CSV仍保留SI。',
        endLabel: '8ps觀察結束；不互撞粒子的速率分布保持不變'
      };
    },
    'models/maxwell-distribution.js'
  );
  const d = M.defs.find(d => d.id === 'maxwell-distribution');
  d.defaultPlotMode = 'distribution';
  d.plotMetrics = [
    metric('theoryMean', '理論平均速率', 'm/s'),
    metric('theoryRms', '理論均方根速率', 'm/s'),
    metric('KxMeV', '每粒子x方向動能', 'meV'),
    metric('KyMeV', '每粒子y方向動能', 'meV'),
    metric('KzMeV', '每粒子z方向動能', 'meV')
  ];
  M.helpers.near(
    'maxwell-distribution',
    { yaw: -0.4, pitch: 0.22 },
    p => ({ bounds: { min: [-p.L / 2, 0, -p.L / 2], max: [2.65 * p.L, 1.12 * p.L, p.L / 2] } }),
    '找出直方圖上的三條虛線：為什麼最概然、平均、均方根速率的順序永遠相同？分布哪一側的尾巴比較長？'
  );
})(typeof module !== 'undefined' && module.exports ? require('../mechanics-models.js') : globalThis.Mechanics);
