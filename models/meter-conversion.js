'use strict';
// 電表改裝：檢流計並聯分流電阻成安培計、串聯倍增電阻成伏特計；接入測試電路，比較理想讀數與電表內阻造成的負載誤差。
(function (M) {
  const { P, M: metric, trajectory } = M.helpers;
  const DURATION = 10,
    RAMP = 8; // 電源電壓 0 → ε 的時間
  function design(p) {
    const Ig = p.ig * 1e-6,
      Iful = p.ampRange / 1000,
      shunt = (Ig * p.rg) / (Iful - Ig),
      multiplier = p.voltRange / Ig - p.rg;
    return { Ig, Iful, shunt, multiplier, RA: (shunt * p.rg) / (shunt + p.rg), RV: multiplier + p.rg };
  }
  // 電源電壓 E 時的測試電路（電源內阻忽略）
  function measure(p, d, E, load) {
    if (p.mode === 1) {
      const R = load ?? p.loadV,
        Rp = (R * d.RV) / (R + d.RV),
        V = (E * Rp) / (R + Rp),
        ideal = E / 2;
      return {
        reading: V,
        ideal,
        galv: V / d.RV,
        error: E > 0 ? (100 * (V - ideal)) / ideal : (100 * (Rp - R)) / (R + Rp)
      };
    }
    const R = load ?? p.loadA,
      I = E / (R + d.RA),
      ideal = E / R;
    return { reading: I, ideal, galv: (I * d.shunt) / (d.shunt + p.rg), error: (-100 * d.RA) / (R + d.RA) };
  }
  M.register(
    'meter-conversion',
    '電表改裝：安培計與伏特計',
    '電磁學',
    'meter-conversion',
    [
      P('mode', '改裝成（0：安培計，並聯分流電阻；1：伏特計，串聯倍增電阻）', 0, 1, 1, 0),
      P('ig', '檢流計滿刻度電流 I_g', 50, 1000, 50, 200, 'μA'),
      P('rg', '檢流計內阻 R_g', 20, 1000, 10, 100, 'Ω'),
      P('ampRange', '安培計量程 I', 10, 1000, 10, 200, 'mA'),
      P('voltRange', '伏特計量程 V', 3, 30, 1, 10, 'V'),
      P('emf', '測試電源電壓 ε（播放時由 0 升到 ε）', 1, 30, 0.5, 12, 'V'),
      P('loadA', '安培計測試：串聯的負載電阻 R', 1, 200, 1, 100, 'Ω'),
      P('loadV', '伏特計測試：分壓的兩個相同電阻 R', 100, 20000, 100, 10000, 'Ω')
    ],
    [
      metric('deflection', '指針偏轉（滿刻度＝100）', '%'),
      metric('galv', '流過檢流計的電流', 'μA'),
      metric('loadError', '負載誤差（實際−理想）/理想', '%')
    ],
    '安培計 R_s = I_gR_g/(I − I_g)，內阻 R_A = R_s∥R_g · 伏特計 R_m = V/I_g − R_g，內阻 R_V = V/I_g · 負載誤差：安培計 −R_A/(R + R_A)；伏特計使量到的電壓偏低',
    '檢流計視為電阻 R_g，指針偏轉與流過它的電流成正比，滿刻度電流 I_g。安培計：檢流計並聯分流電阻 R_s，總電流 I 時檢流計恰好 I_g；伏特計：檢流計串聯倍增電阻 R_m，兩端電壓 V 時檢流計恰好 I_g。測試電路的電源內阻忽略、導線理想。安培計串聯在電源與負載 R 之間，理想讀數 ε/R，實際讀數 ε/(R + R_A)。伏特計量兩個相同電阻 R 串聯分壓中下方 R 的電壓，理想讀數 ε/2，接上伏特計後下方等效電阻變為 R∥R_V，讀數偏低。播放前 8 秒電源電壓由 0 線性升到 ε，之後保持；超過量程時指針停在滿刻度並標示超量程（讀值仍顯示計算結果）。負載誤差只與電阻比有關，與電源電壓無關。',
    [
      '改裝成量程 I 的安培計，預測分流電阻要比 R_g 大還是小；量程加倍時 R_s 約變為幾倍？',
      '安培計測試中把負載電阻 R 調小，負載誤差怎麼變？為什麼好的安培計內阻要很小？',
      '伏特計測試中把分壓電阻 R 調大到與 R_V 相當，讀數偏離理想值多少？為什麼好的伏特計內阻要很大？'
    ],
    p => {
      const d = design(p),
        range = p.mode === 1 ? p.voltRange : d.Iful,
        final = measure(p, d, p.emf),
        tFull = final.reading > range ? (RAMP * range) / final.reading : null;
      const events = tFull ? [{ t: tFull, label: '指針到達滿刻度：檢流計電流 = I_g' }] : [];
      const scaleOf = v => (p.mode === 1 ? v : v * 1000);
      const loadMin = p.mode === 1 ? 100 : 1,
        loadMax = p.mode === 1 ? 20000 : 200;
      return trajectory(
        DURATION,
        t => {
          const E = p.emf * Math.min(1, t / RAMP),
            m = measure(p, d, E);
          return {
            x: 0,
            y: 2.6,
            z: 0,
            source: E,
            deflection: (100 * m.reading) / range,
            galv: m.galv * 1e6,
            loadError: m.error,
            reading: scaleOf(m.reading),
            ideal: scaleOf(m.ideal),
            meterR: p.mode === 1 ? d.RV : d.RA,
            load: p.mode === 1 ? p.loadV : p.loadA
          };
        },
        {
          design: d,
          mode: p.mode,
          range,
          unit: p.mode === 1 ? 'V' : 'mA',
          events,
          positionPlot: {
            key: 'load',
            label: p.mode === 1 ? '分壓電阻 R' : '負載電阻 R',
            unit: 'Ω',
            min: loadMin,
            max: loadMax,
            title: '負載誤差對測試電阻',
            menuLabel: '負載誤差—電阻圖',
            yUnit: '%',
            series: [{ label: '負載誤差', color: '#ffc183', value: R => measure(p, d, p.emf, R).error }]
          },
          bounds: { min: [-4.6, -1.2, -1], max: [4.8, 5.4, 1] },
          schematic: true,
          hidePrimary: true,
          hideGrid: () => true,
          hideFloor: true,
          scaleNote: '電路示意，長度不對應實物。指針偏轉與流過檢流計的電流成正比。',
          endLabel: '電源電壓維持 ε'
        }
      );
    },
    'models/meter-conversion.js'
  );
  const def = M.defs.at(-1);
  def.initialView = { yaw: -0.2, pitch: 0.15 };
  def.plotMetrics = [
    metric('deflection', '指針偏轉', '%'),
    metric('reading', '電表讀數（安培計 mA／伏特計 V）', ''),
    metric('ideal', '理想讀數（不接電表內阻時）', ''),
    metric('galv', '流過檢流計的電流', 'μA'),
    metric('source', '電源電壓', 'V'),
    metric('loadError', '負載誤差', '%'),
    metric('meterR', '改裝後電表內阻', 'Ω')
  ];
  M.MeterConversion = { design, measure, RAMP, DURATION };
})(typeof module !== 'undefined' && module.exports ? require('../mechanics-models.js') : globalThis.Mechanics);
