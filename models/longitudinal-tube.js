/* Linear acoustics in material coordinates; pressure perturbation = -rho*c^2*du/dX. */
(function (M) {
  'use strict';
  const { P, M: metric, trajectory } = M.helpers;
  M.register(
    'longitudinal-tube',
    '管內縱波、反射與駐波',
    '波動',
    'longitudinal-tube',
    [
      P('mode', '0行波／1反向波駐波／2閉口反射／3開口反射／4一端閉管／5兩端開管', 0, 5, 1, 4),
      P('L', '觀察管長', 4, 12, 0.5, 8, 'm'),
      P('A', '單行波／管模態位移振幅', 0.002, 0.02, 0.002, 0.01, 'm'),
      P('lambda', '行波波長（模式0／1）', 2, 6, 0.5, 4, 'm'),
      P('c', '聲速', 100, 400, 10, 340, 'm/s'),
      P('n', '管內模態序號（模式4／5）', 1, 5, 1, 1),
      P('rho', '平衡氣體密度', 0.8, 2, 0.1, 1.2, 'kg/m³'),
      P('track', '追蹤位置／管長', 0, 1, 0.05, 0.5),
      { ...P('gain', '質點位移圖示倍率', 1, 6, 1, 4), visual: true },
      { ...P('pressure', '壓力顏色與曲線', 0, 1, 1, 1), visual: true },
      { ...P('markers', '位移節／腹標記', 0, 1, 1, 1), visual: true }
    ],
    [
      metric('displacement', '追蹤質點位移', 'm'),
      metric('pressurePerturbation', '追蹤點壓力擾動', 'Pa'),
      metric('frequency', '週期波頻率', 'Hz')
    ],
    'p′=−ρ₀c²∂ξ/∂X；閉口ξ=0、開口p′=0；一端閉管 f=(2n−1)c/(4L)，兩端開管 f=nc/(2L)',
    '一維小振幅線性聲學，無黏滯、無耗散，均勻密度與聲速；X為氣體質點的平衡位置，粒子在X+ξ往返，不跟著波整體前進。壓力與密度擾動以線性應變求得，不把顯示截面當硬球或真實分子。模式0/1採指定波長，畫面邊緣不加反射；模式1是兩等幅反向波的疊加，總位移振幅可達2A。模式2/3為半寬L/6、起始中心L/4的cos⁴單脈衝，只在右端反射，離開左側不再反射；頻率讀值0。閉口位移反相而壓力同相；開口位移同相而壓力反相。模式4左開右閉，模式5兩端開，λ由管長與模態序號決定，忽略λ拉桿。開口採理想壓力釋放，未計端部修正或外界輻射。圖示倍率只放大軸向位移，壓力曲線獨立歸一化；原始位移、壓力、速度和CSV維持SI。速度及合力箭頭以1kg示意質點計。播放每秒前進0.02物理秒，時間讀值仍為秒。',
    [
      '先預測：管長相同時，一端閉管與兩端開管的基頻哪一個高？差幾倍？切換兩種管子、模態序號設成 1，比較頻率。',
      '閉口端為什麼是位移節卻是壓力腹？'
    ],
    p => {
      const L = p.L,
        base = 2,
        mode = p.mode,
        k =
          mode === 4
            ? ((2 * p.n - 1) * Math.PI) / (2 * L)
            : mode === 5
              ? (p.n * Math.PI) / L
              : (2 * Math.PI) / p.lambda,
        w = k * p.c,
        width = L / 6,
        x0 = L / 4;
      const field = (X, t) => {
        let u, ut, utt, ux, uxx;
        if (mode <= 1) {
          const a = k * X - w * t;
          u = p.A * Math.sin(a);
          ut = -p.A * w * Math.cos(a);
          utt = -p.A * w * w * Math.sin(a);
          ux = p.A * k * Math.cos(a);
          uxx = -p.A * k * k * Math.sin(a);
          if (mode === 1) {
            const b = k * X + w * t;
            u += p.A * Math.sin(b);
            ut += p.A * w * Math.cos(b);
            utt -= p.A * w * w * Math.sin(b);
            ux += p.A * k * Math.cos(b);
            uxx -= p.A * k * k * Math.sin(b);
          }
        } else if (mode <= 3) {
          const R = mode === 2 ? -1 : 1,
            a = M.Waves.pulse(X - x0 - p.c * t, p.A, width),
            b = M.Waves.pulse(2 * L - X - x0 - p.c * t, p.A, width);
          u = a.u + R * b.u;
          ut = -p.c * (a.d1 + R * b.d1);
          utt = p.c * p.c * (a.d2 + R * b.d2);
          ux = a.d1 - R * b.d1;
          uxx = a.d2 + R * b.d2;
        } else {
          u = p.A * Math.cos(k * X) * Math.cos(w * t);
          ut = -p.A * w * Math.cos(k * X) * Math.sin(w * t);
          utt = -w * w * u;
          ux = -p.A * k * Math.sin(k * X) * Math.cos(w * t);
          uxx = -k * k * u;
        }
        return { u, ut, utt, ux, uxx, pressure: -p.rho * p.c * p.c * ux, density: -p.rho * ux };
      };
      const nodes = [],
        antinodes = [];
      if (mode === 1 || mode >= 4)
        for (let i = -1; i < 32; i++) {
          const node = (mode === 1 ? i * Math.PI : (i + 0.5) * Math.PI) / k,
            anti = (mode === 1 ? (i + 0.5) * Math.PI : i * Math.PI) / k;
          if (node >= -1e-10 && node <= L + 1e-10) nodes.push(Math.max(0, Math.min(L, node)));
          if (anti >= -1e-10 && anti <= L + 1e-10) antinodes.push(Math.max(0, Math.min(L, anti)));
        }
      const pressureScale = p.rho * p.c * p.c * (mode <= 1 ? 2 * p.A * k : mode <= 3 ? (5 * p.A) / width : p.A * k),
        duration = mode === 2 || mode === 3 ? (2 * L - x0 + width) / p.c : (8 * 2 * Math.PI) / w;
      return trajectory(
        duration,
        t => {
          const X = p.track * L,
            q = field(X, t),
            sections = [];
          for (let i = 0; i <= 80; i++) {
            const X = (L * i) / 80,
              a = field(X, t);
            sections.push({ X, u: a.u, pressure: a.pressure });
          }
          return {
            x: X + q.u - L / 2,
            y: base,
            z: 0,
            vx: q.ut,
            vy: 0,
            fx: q.utt,
            fy: 0,
            referenceX: X - L / 2,
            displacement: q.u,
            pressurePerturbation: q.pressure,
            densityPerturbation: q.density,
            frequency: mode === 2 || mode === 3 ? 0 : w / (2 * Math.PI),
            wavelength: (2 * Math.PI) / k,
            particleAcceleration: q.utt,
            energyDensity: 0.5 * p.rho * (q.ut * q.ut + p.c * p.c * q.ux * q.ux),
            energyFlux: q.pressure * q.ut,
            sections
          };
        },
        {
          field,
          base,
          nodes,
          antinodes,
          pressureScale,
          playbackScale: 0.02,
          scientificNumbers: true,
          displayPoint: (s, parameters) => [s.referenceX + (s.x - s.referenceX) * parameters.gain, s.y, s.z],
          bounds: { min: [-L / 2 - 0.8, 0, -1.2], max: [L / 2 + 0.8, 5, 1.2] },
          events:
            mode === 2 || mode === 3
              ? [
                  {
                    t: (L - x0) / p.c,
                    label: mode === 2 ? '脈衝中心抵達閉口：位移反相、壓力同相' : '脈衝中心抵達開口：位移同相、壓力反相'
                  }
                ]
              : [
                  {
                    t: 0,
                    label:
                      mode === 4
                        ? '左開右閉：奇數諧波'
                        : mode === 5
                          ? '兩端開管：整數諧波'
                          : mode === 1
                            ? '等幅反向波：位移駐波'
                            : '縱波：質點沿管軸往返'
                  }
                ],
          scaleNote:
            '軸向位移依拉桿倍率示意放大；紅色為正壓力擾動、藍色為負，壓力曲線獨立歸一化。SI讀值／CSV不變。播放每秒前進0.02物理秒。',
          endLabel: '觀察結束；本模型不含空氣耗散或端部修正'
        }
      );
    },
    'models/longitudinal-tube.js'
  );
  M.defs.find(d => d.id === 'longitudinal-tube').plotMetrics = [
    metric('densityPerturbation', '密度擾動', 'kg/m³'),
    metric('wavelength', '實際波長', 'm'),
    metric('particleAcceleration', '質點加速度', 'm/s²'),
    metric('energyDensity', '聲能密度', 'J/m³'),
    metric('energyFlux', '瞬時聲強', 'W/m²')
  ];
  M.helpers.near(
    'longitudinal-tube',
    { yaw: -0.22, pitch: 0.16 },
    (p, sim) => {
      const u = p.L / 8,
        tubeR = 0.75 * u,
        tubeY = 1.5 * u,
        boardY = tubeY + 1.45 * tubeR,
        pulse = p.mode === 2 || p.mode === 3,
        k =
          p.mode <= 1
            ? (2 * Math.PI) / p.lambda
            : pulse
              ? 30 / p.L
              : ((p.mode === 4 ? p.n - 0.5 : p.n) * Math.PI) / p.L,
        // 倍率 4 時的放大程度：看得出疏密，薄片又不會互相穿過。
        reach = Math.min(0.12 * p.L, 0.55 / k) / (0.02 * (p.mode && p.mode < 4 ? 2 : 1)),
        show = (q, parameters) => (q * reach * parameters.gain) / 4;
      return {
        tubeR,
        tubeY,
        boardY,
        show,
        displayPoint: (s, parameters) => [s.referenceX + show(s.displacement, parameters), tubeY, 0],
        scaleNote:
          '軸向位移大幅放大並依拉桿再調整；紅為壓力升高、藍為降低，曲線各自歸一化。讀值與 CSV 為 SI。播放每秒前進 0.02 物理秒。',
        bounds: { min: [-p.L / 2 - 0.3 * u, 0, -tubeR], max: [p.L / 2 + 0.4 * u, boardY + 3.4 * u, tubeR] }
      };
    },
    '沿著綠色虛線往上看：位移曲線為零的地方，壓力曲線在哪裡？開口和閉口各屬於哪一種？'
  );
})(typeof module !== 'undefined' && module.exports ? require('../mechanics-models.js') : globalThis.Mechanics);
