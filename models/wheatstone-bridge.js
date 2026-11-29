'use strict';
// 惠司同電橋：四電阻電橋（調 R₃）與滑線（米尺）電橋。檢流計電流用戴維寧等效求得（含電池內阻與檢流計內阻）。
(function (M) {
  const { P, M: metric, trajectory } = M.helpers;
  const LENGTH = 1, // 電阻線全長 1 m
    LMIN = 0.005,
    LMAX = 0.995,
    DURATION = 10;
  const MODES = ['四電阻電橋', '滑線電橋'];
  // 臂的編號：a1 = A–B、a2 = B–C、b1 = A–D、b2 = D–C；電池（ε、r）＋極接 A、−極接 C；檢流計 R_G 接 B–D。
  // 戴維寧：開路電壓 V_BD；等效電阻把 ε 短路後（保留 r），以 Δ–Y 把三角形 A–B–C（a1、a2、r）換成 Y 再串並聯。
  function thevenin(a1, a2, b1, b2, emf, r) {
    const Rp = ((a1 + a2) * (b1 + b2)) / (a1 + a2 + b1 + b2),
      Vac = (emf * Rp) / (r + Rp),
      Vth = Vac * (a2 / (a1 + a2) - b2 / (b1 + b2));
    const S = a1 + a2 + r,
      RA = (a1 * r) / S,
      RB = (a1 * a2) / S,
      RC = (a2 * r) / S,
      x = RA + b1,
      y = RC + b2;
    return { Vth, Rth: RB + (x * y) / (x + y) };
  }
  // 由 I_G 回推各臂電流：檢流計視為 B→D 的電流 I_G，兩條方程（上下臂端電壓相同、等於 ε − r·I電池）。
  function solve(arms, emf, r, Rg) {
    const [a1, a2, b1, b2] = arms,
      { Vth, Rth } = thevenin(a1, a2, b1, b2, emf, r),
      Ig = Vth / (Rth + Rg);
    const m11 = a1 + a2 + r,
      m12 = r,
      m21 = r,
      m22 = b1 + b2 + r,
      c1 = emf + a2 * Ig,
      c2 = emf - b2 * Ig,
      det = m11 * m22 - m12 * m21,
      ia1 = (c1 * m22 - m12 * c2) / det,
      ib1 = (m11 * c2 - m21 * c1) / det;
    return { Vth, Rth, Ig, ia1, ia2: ia1 - Ig, ib1, ib2: ib1 + Ig, battery: ia1 + ib1 };
  }
  function arms(p, slide) {
    if (p.mode === 1) return [p.rx, p.rk, (p.rw * slide) / LENGTH, (p.rw * (LENGTH - slide)) / LENGTH];
    return [p.r1, p.r2, slide, p.rx];
  }
  const slideAt = t => LMIN + ((LMAX - LMIN) * Math.min(Math.max(t, 0), DURATION)) / DURATION;
  M.register(
    'wheatstone-bridge',
    '惠司同電橋：四臂電橋與滑線電橋',
    '電磁學',
    'wheatstone-bridge',
    [
      P('mode', '電橋（0：四電阻電橋，調 R₃；1：滑線電橋，滑鍵沿 1 m 電阻線移動）', 0, 1, 1, 0),
      P('emf', '電池電動勢 ε', 1, 12, 0.5, 6, 'V'),
      P('rb', '電池內電阻 r', 0, 5, 0.5, 0.5, 'Ω'),
      P('rx', '未知電阻 Rₓ（真值）', 1, 200, 1, 47, 'Ω'),
      P('r1', 'R₁（四電阻電橋，A–B）', 10, 200, 10, 100, 'Ω'),
      P('r2', 'R₂（四電阻電橋，B–C）', 10, 200, 10, 100, 'Ω'),
      P('r3', '可調 R₃（四電阻電橋，A–D）', 1, 200, 1, 30, 'Ω'),
      P('rk', '已知電阻 R（滑線電橋，B–C）', 1, 100, 1, 20, 'Ω'),
      P('rw', '電阻線總電阻（1 m）', 1, 20, 0.5, 4, 'Ω'),
      P('rg', '檢流計內阻 R_G', 10, 500, 10, 50, 'Ω')
    ],
    [
      metric('ig', '檢流計電流 I_G（B→D 為正）', 'μA'),
      metric('estimate', '若此刻平衡推算的 Rₓ', 'Ω'),
      metric('vth', '戴維寧電壓 V_BD', 'mV')
    ],
    '平衡 I_G = 0：R₁/R₂ = R₃/Rₓ ⇒ Rₓ = R₂R₃/R₁ · 滑線電橋 Rₓ/R = l/(L−l) ⇒ Rₓ = R·l/(L−l) · I_G = V_th/(R_th + R_G)',
    '理想導線、電阻值固定（不隨溫度變化），電池以電動勢 ε 串聯內電阻 r 表示。電路接法：電池＋極接 A、−極接 C；四電阻電橋上臂 A–R₁–B–R₂–C、下臂 A–R₃–D–Rₓ–C；滑線電橋上臂 A–Rₓ–B–R–C，下臂是 1 m 均勻電阻線 A–D–C，D 為滑鍵、l 由 A 端量起。檢流計（內阻 R_G）接 B–D，電流由 B 流向 D 為正。I_G 以戴維寧等效求得：開路電壓 V_BD，等效電阻在 ε 短路、保留 r 後以 Δ–Y 轉換求出。四電阻電橋播放時狀態不變（直流穩態）；滑線電橋播放 10 秒內滑鍵由 l = 0.5 cm 等速滑到 99.5 cm，避開端點。零點讀數以米尺最小刻度 1 mm 取整，用來顯示讀數誤差。檢流計指針偏轉與 I_G 單調對應，只作示意。',
    [
      '四電阻電橋中，先預測 R₃ 調到多少時檢流計歸零，再拖動 R₃ 驗證；把 R₁、R₂ 同時加倍，平衡點會改變嗎？',
      '滑線電橋播放時，檢流計電流在哪個位置變號？用零點 l 推算 Rₓ，與真值相差多少？誤差從哪裡來？',
      '改變電池電動勢或檢流計內阻，零點位置會變嗎？零點附近的靈敏度（I_G 隨 l 的變化率）又如何變？'
    ],
    p => {
      const nullSlide = p.mode === 1 ? (LENGTH * p.rx) / (p.rx + p.rk) : (p.r1 * p.rx) / p.r2;
      const lRead = Math.min(LENGTH - 0.001, Math.max(0.001, Math.round(nullSlide * 1000) / 1000));
      const estimateNull = p.mode === 1 ? (p.rk * lRead) / (LENGTH - lRead) : (p.r2 * nullSlide) / p.r1;
      // 零點附近靈敏度：滑線 μA/cm、四電阻 μA/Ω（中心差分）
      const h = p.mode === 1 ? 1e-6 : 1e-4,
        igAt = slide => solve(arms(p, slide), p.emf, p.rb, p.rg).Ig,
        sensitivity = ((igAt(nullSlide + h) - igAt(nullSlide - h)) / (2 * h)) * 1e6 * (p.mode === 1 ? 0.01 : 1);
      const fixed = p.mode === 1 ? null : solve(arms(p, p.r3), p.emf, p.rb, p.rg);
      const tNull = (DURATION * (nullSlide - LMIN)) / (LMAX - LMIN);
      const events =
        p.mode === 1 && nullSlide > LMIN && nullSlide < LMAX
          ? [{ t: tNull, label: `檢流計歸零：l = ${(nullSlide * 100).toFixed(1)} cm` }]
          : [];
      const curve = x => (p.mode === 1 ? igAt(x / 100) : igAt(x)) * 1e6;
      return trajectory(
        DURATION,
        t => {
          const slide = p.mode === 1 ? slideAt(t) : p.r3,
            c = fixed || solve(arms(p, slide), p.emf, p.rb, p.rg),
            estimate = p.mode === 1 ? (p.rk * slide) / (LENGTH - slide) : (p.r2 * slide) / p.r1;
          return {
            x: p.mode === 1 ? -3 + 6 * slide : 0,
            y: p.mode === 1 ? 0.75 : 1.8,
            z: 0,
            ig: c.Ig * 1e6,
            estimate,
            vth: c.Vth * 1000,
            rth: c.Rth,
            battery: c.battery * 1000,
            ia1: c.ia1 * 1000,
            ia2: c.ia2 * 1000,
            ib1: c.ib1 * 1000,
            ib2: c.ib2 * 1000,
            slideCm: p.mode === 1 ? slide * 100 : 0,
            r3: p.r3
          };
        },
        {
          mode: p.mode,
          modeName: MODES[p.mode],
          nullSlide,
          lRead,
          estimateNull,
          sensitivity,
          events,
          positionPlot:
            p.mode === 1
              ? {
                  key: 'slideCm',
                  label: '滑鍵位置 l',
                  unit: 'cm',
                  min: 0.5,
                  max: 99.5,
                  title: '檢流計電流對滑鍵位置',
                  menuLabel: 'I_G—l 圖',
                  yUnit: 'μA',
                  series: [{ label: '檢流計電流 I_G', color: '#ffc183', value: curve }]
                }
              : {
                  key: 'r3',
                  label: '可調電阻 R₃',
                  unit: 'Ω',
                  min: 1,
                  max: 200,
                  title: '檢流計電流對 R₃',
                  menuLabel: 'I_G—R₃ 圖',
                  yUnit: 'μA',
                  series: [{ label: '檢流計電流 I_G', color: '#ffc183', value: curve }]
                },
          bounds: { min: [-4.6, -2.4, -1], max: [4.6, 4.6, 1] },
          schematic: true,
          hidePrimary: true,
          hideGrid: () => true,
          hideFloor: true,
          scaleNote:
            p.mode === 1
              ? '米尺 1 m 畫成 6 格；滑鍵 10 秒走完 0.5–99.5 cm。指針偏轉只示意 I_G 的方向與大小。'
              : '電橋示意，長度不對應實物。指針偏轉只示意 I_G 的方向與大小。',
          endLabel: p.mode === 1 ? '滑鍵到達 99.5 cm' : '直流穩態 10 秒'
        }
      );
    },
    'models/wheatstone-bridge.js'
  );
  const def = M.defs.at(-1);
  def.defaultPlotMode = 'position';
  def.initialView = { yaw: -0.25, pitch: 0.18 };
  def.plotMetrics = [
    metric('ig', '檢流計電流 I_G', 'μA'),
    metric('estimate', '若此刻平衡推算的 Rₓ', 'Ω'),
    metric('slideCm', '滑鍵位置 l', 'cm'),
    metric('vth', '戴維寧電壓 V_BD', 'mV'),
    metric('rth', '戴維寧電阻 R_th', 'Ω'),
    metric('battery', '電池電流', 'mA')
  ];
  M.WheatstoneBridge = { thevenin, solve, arms, slideAt, LENGTH, LMIN, LMAX, DURATION };
})(typeof module !== 'undefined' && module.exports ? require('../mechanics-models.js') : globalThis.Mechanics);
