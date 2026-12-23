(function (M) {
  'use strict';
  const { P, M: metric, trajectory } = M.helpers;
  M.register(
    'fresnel',
    'Fresnel：偏振與反射透射能量',
    '幾何光學',
    'fresnel',
    [
      P('n1', '入射介質折射率', 1, 2.5, 0.05, 1),
      P('n2', '透射介質折射率', 1, 2.5, 0.05, 1.5),
      P('angle', '入射角', 0, 89.9, 0.1, 35, '°'),
      P('polarization', '偏振：0 s／1 p／2非偏振／3線偏振混合', 0, 3, 1, 0),
      P('mix', '混合線偏振與s軸夾角', 0, 90, 1, 45, '°'),
      { ...P('reflection', '顯示反射光', 0, 1, 1, 1), visual: true },
      { ...P('transmission', '顯示透射光', 0, 1, 1, 1), visual: true },
      { ...P('magnetic', '顯示相對cB', 0, 1, 1, 0), visual: true },
      { ...P('compare', '圖表比較Rs與Rp', 0, 1, 1, 0), visual: true }
    ],
    [
      metric('reflectance', '反射功率', '%'),
      metric('transmittance', '透射功率', '%'),
      metric('brewster', '布魯斯特角', '°')
    ],
    'R=|r|²；T=(n₂cosθ₂)/(n₁cosθ₁)|t|²；無吸收時R+T=1',
    '均勻、無吸收、各向同性、非磁性介質，介面x=0，s垂直入射面、p在入射面內。r與t是局部偏振基底的電場振幅係數；p反射基底隨傳播方向反轉，因此法線入射時rs與rp符號不同，不表示物理邊界不連續。透射功率不能直接取|t|²，須乘折射率與角度的通量因子。非偏振採s/p功率平均，只顯示光束能量，不用固定相位波冒充隨機偏振；線偏振混合以夾角給定相干s/p分量。全反射使用複數r，保留s/p相位差，無傳播透射功率；未畫消逝場。波形為放大、慢放的相位／電場示意，畫面波長及時間不是真實光學尺度；cB以相對單位顯示並由n d×E計算。n1=n2時界面匹配，所有角度R=0。下方圖表顯示角度掃描，90度為掠射極限。',
    [
      '先預測：光由空氣射入折射率 1.5 的玻璃，s 與 p 哪種偏振會在某個角度完全不反射？切換偏振並加大入射角，比較反射功率與布魯斯特角。',
      '為何透射電場振幅可以大於1，而透射功率仍不超過100%？'
    ],
    p => {
      const calc = M.Fresnel.calculate,
        coef = calc(p.n1, p.n2, p.angle),
        alpha = (p.mix * Math.PI) / 180,
        ws = p.polarization === 0 ? 1 : p.polarization === 1 ? 0 : p.polarization === 2 ? 0.5 : Math.cos(alpha) ** 2,
        wp = 1 - ws,
        theta = (p.angle * Math.PI) / 180,
        dirs = {
          incident: [Math.cos(theta), 0, Math.sin(theta)],
          reflected: [-Math.cos(theta), 0, Math.sin(theta)],
          transmitted: coef.thetaT === null ? null : [Math.cos(coef.thetaT), 0, Math.sin(coef.thetaT)]
        },
        brewster = (Math.atan2(p.n2, p.n1) * 180) / Math.PI;
      function electric(branch, l, t) {
        if (p.polarization === 2 || !dirs[branch]) return null;
        const direction = dirs[branch],
          n = branch === 'transmitted' ? p.n2 : p.n1,
          phase = 2 * Math.PI * ((n * l) / 0.8 - t),
          s = branch === 'incident' ? { re: 1, im: 0 } : branch === 'reflected' ? coef.rs : coef.ts,
          pp = branch === 'incident' ? { re: 1, im: 0 } : branch === 'reflected' ? coef.rp : coef.tp,
          es = Math.sqrt(ws) * (s.re * Math.cos(phase) - s.im * Math.sin(phase)),
          ep = Math.sqrt(wp) * (pp.re * Math.cos(phase) - pp.im * Math.sin(phase));
        return [ep * direction[2], es, -ep * direction[0]];
      }
      function magnetic(branch, l, t) {
        const e = electric(branch, l, t);
        if (!e) return null;
        const d = dirs[branch],
          n = branch === 'transmitted' ? p.n2 : p.n1;
        return [n * (d[1] * e[2] - d[2] * e[1]), n * (d[2] * e[0] - d[0] * e[2]), n * (d[0] * e[1] - d[1] * e[0])];
      }
      const reflectance = ws * coef.Rs + wp * coef.Rp,
        transmittance = ws * coef.Ts + wp * coef.Tp,
        positionPlot = {
          scopeLabel: '— 入射角掃描　● 目前設定角度',
          min: 0,
          max: 90,
          key: 'scanAngle',
          label: '入射角',
          unit: '°',
          title: 'Fresnel功率比例對入射角',
          yUnit: '比例',
          series: [
            {
              label: 'R',
              color: '#b77f9a',
              value: x => {
                const c = calc(p.n1, p.n2, x);
                return ws * c.Rs + wp * c.Rp;
              }
            },
            {
              label: 'T',
              color: '#5b9f98',
              value: x => {
                const c = calc(p.n1, p.n2, x);
                return ws * c.Ts + wp * c.Tp;
              }
            },
            { label: 'Rs', color: '#bd9c5a', visible: () => !!p.compare, value: x => calc(p.n1, p.n2, x).Rs },
            { label: 'Rp', color: '#7c85b5', visible: () => !!p.compare, value: x => calc(p.n1, p.n2, x).Rp }
          ]
        };
      return trajectory(
        4,
        () => ({
          x: 0,
          y: 2,
          z: 0,
          reflectance: 100 * reflectance,
          transmittance: 100 * transmittance,
          brewster,
          Rs: coef.Rs,
          Rp: coef.Rp,
          Ts: coef.Ts,
          Tp: coef.Tp,
          scanAngle: p.angle,
          tir: coef.tir ? 1 : 0
        }),
        {
          schematic: true,
          hidePrimary: true,
          hideGrid: () => true,
          coef,
          dirs,
          electric,
          magnetic,
          positionPlot,
          bounds: { min: [-4, 0, -4], max: [4, 4, 4] },
          scaleNote: '振幅與相位為放大慢放示意；功率係數是精確無吸收Fresnel結果，cB為相對單位。',
          endLabel: '四個示意相位週期觀察完成'
        }
      );
    },
    'models/fresnel.js'
  );
  M.defs.find(d => d.id === 'fresnel').defaultPlotMode = 'position';
  M.helpers.near(
    'fresnel',
    { yaw: -0.3, pitch: 0.5 },
    (p, sim) => {
      const curve = f => Array.from({ length: 91 }, (_, i) => [i, f(Math.min(89.9, i))]);
      return {
        curveS: curve(a => 100 * M.Fresnel.calculate(p.n1, p.n2, a).Rs),
        curveP: curve(a => 100 * M.Fresnel.calculate(p.n1, p.n2, a).Rp),
        bounds: { min: [-3.4, 0, -3.4], max: [3.4, 5.6, 3.4] }
      };
    },
    '偏振選 p，慢慢加大入射角到圖上「p 光不反射」的虛線：反射那道光還在嗎？改成 s 偏振再看同一個角度。'
  );
})(typeof module !== 'undefined' && module.exports ? require('../mechanics-models.js') : globalThis.Mechanics);
