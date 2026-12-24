'use strict';
// 歐姆定律與三用電表：電池、滑線變阻器（分壓或限流）、100 Ω 保護電阻、待測元件與兩個有內阻的電表。
// 每種接法先化成待測元件看到的戴維寧電路（E′、R′），再由元件的 I–V 關係求工作點。
(function (M) {
  const { P, M: metric, trajectory } = M.helpers;
  const CELL = 1.5, // 每顆電池電動勢（V）
    RP = 1000, // 滑線變阻器總電阻（Ω）
    RS = 100, // 保護電阻（Ω）
    // 小燈泡：電阻隨燈絲溫度 R = R0(T/T0)^1.2，輻射散熱 P = K(T⁴ − T0⁴)；額定約 3 V、40 mA、2400 K。
    BULB = { R0: 6.2, T0: 300, power: 1.2, K: 0.12 / (2400 ** 4 - 300 ** 4) },
    V_RANGES = [2, 20],
    A_RANGES = [2, 20, 200],
    WIRINGS = ['伏特計只跨待測元件', '伏特計跨元件＋安培計', '誤接：安培計並聯元件', '誤接：伏特計串聯'];
  const bulbR = T => BULB.R0 * (T / BULB.T0) ** BULB.power,
    parallel = (a, b) => (a * b) / (a + b);
  // 電源 E 串聯電阻 R 供電給元件時的端電壓、電流（A）與燈絲溫度
  function element(p, E, R) {
    if (!p.part) {
      const I = E / (R + p.rm);
      return { VM: I * p.rm, IM: I, T: BULB.T0, RM: p.rm };
    }
    let lo = BULB.T0,
      hi = 4000;
    for (let i = 0; i < 60; i++) {
      const T = (lo + hi) / 2,
        r = bulbR(T),
        I = E / (R + r);
      if (I * I * r > BULB.K * (T ** 4 - BULB.T0 ** 4)) lo = T;
      else hi = T;
    }
    const T = (lo + hi) / 2,
      RM = bulbR(T),
      I = E / (R + RM);
    return { VM: I * RM, IM: I, T, RM };
  }
  // 供電端（滑鍵與電池負極之間）的戴維寧等效
  function supply(p) {
    const E = CELL * p.cells,
      k = p.slide / 100;
    return p.circuit ? { E, R: (1 - k) * RP } : { E: k * E, R: RP * k * (1 - k) };
  }
  function solve(p) {
    const { E, R } = supply(p),
      rv = p.rv * 1000,
      ra = p.ra;
    let q, V, I;
    if (p.conn === 0) {
      const s = R + RS + ra;
      q = element(p, (E * rv) / (s + rv), parallel(s, rv));
      V = q.VM;
      I = q.IM + q.VM / rv;
    } else if (p.conn === 1) {
      const s = R + RS;
      q = element(p, (E * rv) / (s + rv), parallel(s, rv) + ra);
      V = q.VM + q.IM * ra;
      I = q.IM;
    } else if (p.conn === 2) {
      const s = R + RS,
        shunt = parallel(ra, rv);
      q = element(p, (E * shunt) / (s + shunt), parallel(s, shunt));
      V = q.VM;
      I = q.VM / ra;
    } else {
      q = element(p, E, R + RS + ra + rv);
      V = q.IM * rv;
      I = q.IM;
    }
    return { ...q, V, I, Eth: E, Rth: R };
  }
  // 3½ 位數位電表：最大顯示 1999，超出量程顯示 OL
  function meter(value, range, noise = 0) {
    const step = range / 2000,
      digits = Math.round(-Math.log10(range / 2)) + 3,
      shown = Math.round((value + noise * (0.003 * Math.abs(value) + 0.4 * step)) / step) * step,
      over = Math.abs(value) >= range || Math.abs(shown) > range - 0.5 * step;
    return {
      value: over ? NaN : +shown.toFixed(digits),
      text: over ? 'OL' : shown.toFixed(digits).replace(/^-(0\.?0*)$/, '$1')
    };
  }
  function readMeters(p, q = solve(p), draw = () => 0) {
    return { V: meter(q.V, V_RANGES[p.vrange], draw(0)), I: meter(q.I * 1000, A_RANGES[p.arange], draw(1)) };
  }
  M.register(
    'ohm-multimeter',
    '歐姆定律與三用電表',
    '電磁學',
    'ohm-multimeter',
    [
      P('part', '待測元件：0定值電阻／1小燈泡', 0, 1, 1, 0),
      P('slide', '變阻器滑鍵位置', 5, 100, 1, 60, '%'),
      P('cells', '電池數目（每顆 1.5 V）', 1, 3, 1, 3, '顆'),
      P('conn', '電表接法：0伏特計只跨元件／1伏特計跨元件＋安培計／2誤接：安培計並聯／3誤接：伏特計串聯', 0, 3, 1, 0),
      P('circuit', '供電方式：0分壓／1限流', 0, 1, 1, 0),
      P('vrange', '直流電壓檔：0用 2 V／1用 20 V', 0, 1, 1, 1),
      P('arange', '直流電流檔：0用 2 mA／1用 20 mA／2用 200 mA', 0, 2, 1, 1),
      P('rm', '待測電阻（真值）', 100, 1000, 10, 300, 'Ω'),
      P('rv', '伏特計內阻', 1, 1000, 1, 1000, 'kΩ'),
      P('ra', '安培計內阻', 0.5, 20, 0.5, 1, 'Ω')
    ],
    [metric('V', '伏特計量到的電壓', 'V'), metric('I', '安培計量到的電流', 'mA'), metric('R', '讀數相除 V ÷ I', 'Ω')],
    'V = IR · 伏特計只跨元件：V/I = R∥R_V（偏小）· 伏特計跨元件＋安培計：V/I = R + R_A（偏大）',
    '電池不計內電阻，變阻器全長 1000 Ω，另串聯 100 Ω 保護電阻。電表畫面為 3½ 位數位顯示，超出量程顯示 OL；下方讀數列是未取整的計算值。分壓接法可把電壓從接近 0 調起；限流接法只用變阻器的一段，最小電流不為 0。小燈泡採示意規格（約 3 V、40 mA、2400 K），以燈絲溫度與輻射散熱的穩定狀態計算，忽略升溫過程與傳導散熱。伏特計誤接成串聯時，內阻很大，電路幾乎沒有電流；安培計誤接成並聯時，會把元件短路，真實電表可能燒斷保險絲。電荷流動的快慢是示意。',
    [
      '滑鍵移動時，電壓和電流一起變。V ÷ I 會變嗎？換成小燈泡再試一次。',
      '把伏特計內阻調到 1 kΩ，兩種正確接法量到的電阻，哪一個離真值較近？待測電阻變大時呢？',
      '為什麼誤把伏特計串聯時燈泡不亮，伏特計卻顯示接近電池的電壓？'
    ],
    p => {
      const q = solve(p),
        I = q.I * 1000,
        curve = V => (p.part ? element(p, Math.max(0, V), 0).IM * 1000 : (V / p.rm) * 1000),
        Vmax = CELL * p.cells,
        state = {
          V: q.V,
          I,
          R: q.V / q.I,
          VM: q.VM,
          IM: q.IM * 1000,
          T: q.T,
          RM: q.RM,
          power: q.VM * q.IM * 1000
        };
      return trajectory(8, () => ({ ...state }), {
        solution: q,
        meters: readMeters(p, q),
        curve,
        Vmax,
        Imax: Math.max(1, curve(Vmax)),
        positionPlot: {
          key: 'VM',
          label: '元件兩端電壓',
          unit: 'V',
          min: 0,
          max: Vmax,
          title: '元件的電流—電壓關係',
          menuLabel: 'I–V 圖',
          yUnit: 'mA',
          series: [{ label: p.part ? '小燈泡' : '定值電阻', color: '#8ee0c0', value: curve }]
        },
        bounds: { min: [-4.4, -0.4, -3.2], max: [4.4, 4.6, 3.6] },
        hideGrid: () => true,
        hideFloor: true,
        hidePrimary: true,
        scaleNote: '器材大小與電荷流動快慢為示意；滑鍵位置與變阻器分段電阻成正比。',
        endLabel: '觀察結束'
      });
    },
    'models/ohm-multimeter.js'
  );
  const def = M.defs.at(-1);
  def.defaultPlotMode = 'position';
  def.initialView = { yaw: -0.32, pitch: 0.62 };
  def.plotMetrics = [
    ...def.metrics,
    metric('VM', '元件兩端電壓', 'V'),
    metric('IM', '通過元件的電流', 'mA'),
    metric('power', '元件消耗的電功率', 'mW'),
    metric('T', '燈絲溫度', 'K')
  ];
  def.params.find(p => p.id === 'rm').when = p => !p.part;
  // 實驗數據模式：R 與兩個電表內阻不公開，讀數照電表位數取整並帶隨機誤差。
  def.lab = {
    hidden: ['rm', 'rv', 'ra'],
    unknown: group => ({ rm: 150 + 10 * ((group * 37) % 71), rv: 1000, ra: 1 }),
    read(p, draw) {
      const { V, I } = readMeters(p, solve(p), draw);
      return {
        state: { V: V.value, I: I.value, R: NaN },
        text: { V: V.text, I: I.text, R: '自行計算' },
        meters: { V, I },
        row: { V: V.value, I: I.value, Vtext: V.text, Itext: I.text, slide: p.slide },
        blocked:
          V.text === 'OL' || I.text === 'OL'
            ? '電表顯示 OL：超出量程，先換大一檔。'
            : I.value <= 0
              ? '電流讀數是 0：檢查接法，或換小一檔。'
              : ''
      };
    },
    set(p) {
      const wiring = WIRINGS[p.conn];
      return {
        key: p.part + '-' + p.conn,
        title: (p.part ? '小燈泡' : '定值電阻') + '（' + wiring + '）',
        columns: [
          { label: 'V（V）', text: r => r.Vtext },
          { label: 'I（mA）', text: r => r.Itext },
          { label: 'V÷I（Ω）', text: r => ((1000 * r.V) / r.I).toFixed(1) }
        ],
        x: { label: 'V', unit: 'V', of: r => r.V },
        y: { label: 'I', unit: 'mA', of: r => r.I },
        average: { label: 'V÷I', unit: 'Ω', digits: 1, of: r => (1000 * r.V) / r.I },
        results: f => [{ key: 'R', label: '電阻 = 1000 ÷ 斜率', value: 1000 / f.slope, unit: 'Ω', digits: 1 }],
        reference: p.part
          ? { note: '小燈泡的電阻隨溫度升高，I–V 圖是曲線，沒有單一的參考值。' }
          : {
              key: 'R',
              label: '待測電阻真值',
              value: p.rm,
              unit: 'Ω',
              digits: 0,
              note: p.conn > 1 ? '這是誤接，量到的不是待測電阻。' : ''
            }
      };
    }
  };
  M.OhmMultimeter = { solve, meter, readMeters, element, supply, CELL, RP, RS, BULB, V_RANGES, A_RANGES, WIRINGS };
})(typeof module !== 'undefined' && module.exports ? require('../mechanics-models.js') : globalThis.Mechanics);
