/* Coherent scalar far-field aperture integral, split into exact cell phasors. */
(function (M) {
  'use strict';
  const { P, M: metric, trajectory } = M.helpers,
    TAU = 2 * Math.PI,
    sinc = x => (Math.abs(x) < 1e-10 ? 1 : Math.sin(x) / x);
  function aperture(p) {
    const a = p.a * 1e-6,
      d = p.d * 1e-6,
      N = p.N,
      slits = [];
    const add = (center, group, width) => slits.push({ center, group, width });
    if (p.mode === 0) {
      add(-d / 2, 0, 0);
      add(d / 2, 1, 0);
    } else if (p.mode === 1) {
      for (let j = 0; j < N; j++) add((j - (N - 1) / 2) * d, j < N / 2 ? 0 : 1, 0);
    } else if (p.mode === 2) add(0, 0, a);
    else if (p.mode === 3) {
      add(-d / 2, 0, a);
      add(d / 2, 1, a);
    } else {
      for (let g = 0; g < 2; g++)
        for (let j = 0; j < N; j++) add(((g ? 1 : -1) * p.gap * 1e-6) / 2 + (j - (N - 1) / 2) * d, g, a);
    }
    return slits;
  }
  function solve(p, y) {
    const slits = aperture(p),
      q = y / Math.hypot(p.L, y),
      k = (TAU * q) / (p.lambda * 1e-9),
      normal = slits.length,
      cells = [];
    for (const slit of slits) {
      const cellsN = slit.width ? 24 : 1;
      for (let j = 0; j < cellsN; j++) {
        const width = slit.width / cellsN,
          center = slit.center + (j + 0.5 - cellsN / 2) * width,
          phase = -k * center + (slit.group ? (p.phase * Math.PI) / 180 : 0),
          weight = sinc((k * width) / 2) / (normal * cellsN);
        cells.push({ re: weight * Math.cos(phase), im: weight * Math.sin(phase), center, group: slit.group, phase });
      }
    }
    const sums = [
      { re: 0, im: 0 },
      { re: 0, im: 0 }
    ];
    for (const c of cells) {
      sums[c.group].re += c.re;
      sums[c.group].im += c.im;
    }
    const re = sums[0].re + sums[1].re,
      im = sums[0].im + sums[1].im;
    return { re, im, intensity: re * re + im * im, sums, cells, q };
  }
  M.DiffractionPhasors = { aperture, solve, sinc };
  M.register(
    'diffraction-amplitudes',
    '干涉繞射：電場向量與孔徑疊加',
    '波動光學',
    'diffraction-amplitudes',
    [
      P('mode', '模式：0電場向量 1多縫 2單縫 3雙縫 4雙光柵', 0, 4, 1, 3),
      P('lambda', '波長', 380, 750, 5, 550, 'nm'),
      P('L', '屏幕距離', 1, 6, 0.1, 3, 'm'),
      P('a', '有限狹縫寬度', 10, 100, 5, 50, 'μm'),
      P('d', '同組縫距', 150, 500, 10, 250, 'μm'),
      P('N', '每組／多縫的縫數', 2, 8, 1, 4),
      P('gap', '雙光柵中心距離', 4000, 8000, 100, 5000, 'μm'),
      P('phase', 'B組附加相位', 0, 360, 5, 0, '°'),
      P('probe', '手動觀察位置', -15, 15, 0.1, 0, 'mm'),
      P('automatic', '自動掃描屏幕', 0, 1, 1, 1),
      { ...P('selection', '顯示：0 A 1 B 2 A+B', 0, 2, 1, 2), visual: true },
      { ...P('overlay', '顯示各孔徑分量', 0, 1, 1, 1), visual: true },
      { ...P('field', '曲線：0強度 1瞬時電場', 0, 1, 1, 0), visual: true }
    ],
    [
      metric('intensity', '總相對強度', ''),
      metric('amplitude', '合電場振幅', ''),
      metric('phaseOut', '合電場相位', '°')
    ],
    '𝓔(q)=Σⱼ ∫孔ⱼ exp(−i2πuq/λ+iφⱼ)du / 總開口寬；I=|𝓔|²',
    '單色相干純量 Fraunhofer 遠場模型。每個有限狹縫分成24個區間，各區間以解析積分計算複數向量，逐段相加精確還原連續孔積分；不是24個點源近似。多縫模式採理想窄縫；雙光柵定義為兩組等間距有限狹縫。A/B為兩組，單縫模式全部為A，多縫模式依左右分組。幅值以所有開口在同相時為1正規化，單獨顯示A/B不重新正規化。光頻率以教學慢速相位顯示，播放時間不是光傳播時間，孔徑及向量尺寸均示意放大。電場向量為光波複數振幅，不是位置向量。',
    [
      '先預測：多縫模式下，縫數由 2 加到 8，主極大會變寬還是變細？位置會移動嗎？分別設定，比較強度曲線。',
      '為什麼應先加電場，再取模平方？'
    ],
    p => {
      const at = y => solve(p, y),
        duration = 10;
      return trajectory(
        duration,
        t => {
          const probe = p.automatic ? ((2 * t) / duration - 1) * 0.015 : p.probe * 0.001,
            q = at(probe);
          return {
            x: 0,
            y: 0,
            z: 0,
            probe_mm: probe * 1000,
            intensity: q.intensity,
            amplitude: Math.hypot(q.re, q.im),
            phaseOut: (Math.atan2(q.im, q.re) * 180) / Math.PI,
            opticalPhase: TAU * t,
            probe
          };
        },
        {
          at,
          apertures: aperture(p),
          schematic: true,
          hidePrimary: true,
          hideGrid: () => true,
          hideFloor: true,
          minimumSceneScale: 24,
          bounds: { min: [-12, -6, -1], max: [12, 13, 1] },
          plotAxis: { key: 'probe_mm', label: '屏上位置', unit: 'mm' },
          positionPlot: {
            min: -15,
            max: 15,
            key: 'probe_mm',
            label: '屏上位置',
            unit: 'mm',
            title: '相干疊加後的強度',
            yUnit: 'I/I₀',
            series: [{ label: '總強度', color: '#d9ad68', value: x => at(x * 0.001).intensity }]
          },
          endLabel: '屏幕掃描完成'
        }
      );
    },
    'models/diffraction-amplitudes.js'
  );
  M.defs.find(d => d.id === 'diffraction-amplitudes').defaultPlotMode = 'position';
  M.defs.find(d => d.id === 'diffraction-amplitudes').initialView = { yaw: 0, pitch: 0 };
  M.helpers.near(
    'diffraction-amplitudes',
    { yaw: 0, pitch: 0 },
    (p, sim) => ({
      twoGroups: sim.at(0).sums.every(c => c.re * c.re + c.im * c.im > 1e-12),
      fields: Array.from({ length: 401 }, (_, i) => {
        const x = -15 + (30 * i) / 400;
        return [x, sim.at(x * 0.001).sums];
      }),
      bounds: { min: [-12.2, -6.2, -0.2], max: [12.2, 11.4, 0.2] }
    }),
    '播放到屏上最暗的地方：這時小箭頭排成什麼形狀，讓起點和終點幾乎重合？'
  );
})(typeof module !== 'undefined' && module.exports ? require('../mechanics-models.js') : globalThis.Mechanics);
