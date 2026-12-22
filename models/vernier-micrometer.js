'use strict';
// 游標尺與螺旋測微器讀數：量爪／測砧逐漸夾住待測物，依刻線幾何讀出主尺與游標（或套管與套筒）的讀數，
// 再扣除零點誤差得到修正後讀數。所有長度在內部以 0.0001 mm 的整數單位運算，避免浮點誤差影響取捨。
(function (M) {
  const { P, M: metric, trajectory } = M.helpers;
  const UNIT = 10000, // 1 mm = 10000 個內部單位（0.1 μm）
    DIVS = [10, 20, 50],
    PITCH = 0.5, // 螺距 mm
    THIMBLE = 50, // 套筒格數
    CLOSE_TIME = 4,
    DURATION = 6,
    OPEN = [6, 3]; // 起始時量爪／測軸比待測物多張開的距離 mm
  // 場景配置（場景單位）
  const SCENE = {
    vernier: { scale: 0.1, x0: -4.5, mainMax: 90 },
    micrometer: { scale: 0.16, anvil: -5.6, sleeve0: 0, axisY: 1.6 }
  };
  const units = mm => Math.round(mm * UNIT);
  // 游標尺：主尺最小刻度 1 mm；N 分度游標總長 (N−1) mm，第 k 條刻線在游標零點右方 k(1 − 1/N) mm。
  // 對齊條件：游標零點位置 X 的小數部分 f 與 k/N 最接近 ⇒ k = round(fN)，恰在兩條中間時取較大者；k = N 時進位。
  function vernierRead(openingMm, N) {
    const X = units(openingMm);
    let main = Math.floor(X / UNIT);
    const frac = X - main * UNIT;
    let k = Math.floor((frac * N + UNIT / 2) / UNIT);
    if (k >= N) {
      main += 1;
      k = 0;
    }
    return { main, k, N, leastCount: 1 / N, reading: main + k / N };
  }
  // 螺旋測微器：套管上方 1 mm、下方半 mm 刻線；套筒 50 格，每格 0.01 mm，估讀到 1/10 格 = 0.001 mm。
  function micrometerRead(openingMm) {
    const X = units(openingMm),
      half = UNIT * PITCH;
    let sleeve = Math.floor(X / half) * half;
    const rem = X - sleeve; // 0 ≤ rem < 5000（0.1 μm）
    let est = Math.floor((rem + 5) / 10); // 估讀到 0.001 mm（μm），四捨五入
    if (est >= 500) {
      sleeve += half;
      est = 0;
    }
    return {
      sleeveMm: sleeve / UNIT,
      halfShown: sleeve % UNIT !== 0,
      exactDiv: rem / 100, // 套筒上精確的格數（未估讀）
      thimbleDiv: est / 10, // 估讀後的格數（到 0.1 格）
      leastCount: 0.01,
      estimate: 0.001,
      reading: (sleeve + est * 10) / UNIT
    };
  }
  const smooth = u => (u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u));
  const smoothRate = u => (u <= 0 || u >= 1 ? 0 : 6 * u * (1 - u));
  M.register(
    'vernier-micrometer',
    '游標尺與螺旋測微器讀數',
    '測量與方法',
    'vernier-micrometer',
    [
      P('mode', '儀器：0 游標尺 1 螺旋測微器', 0, 1, 1, 0),
      P('length', '待測物真實長度', 1, 25, 0.0001, 12.3456, 'mm'),
      P('zero', '零點誤差（夾緊時讀數，正值偏大）', -0.2, 0.2, 0.001, 0, 'mm'),
      P('div', '游標分度：0→10 1→20 2→50（僅游標尺）', 0, 2, 1, 1),
      { ...P('zoomView', '顯示放大窗', 0, 1, 1, 1), visual: true }
    ],
    [
      metric('reading', '儀器讀數', 'mm'),
      metric('trueLength', '真實長度', 'mm'),
      metric('error', '修正後誤差（讀數−零點−真值）', 'mm')
    ],
    '游標尺：讀數 = 主尺整數 mm + k × (1/N) mm（第 k 條游標刻線與主尺對齊）· 螺旋測微器：讀數 = 套管讀數（0.5 mm 一格）+ 套筒格數 × 0.01 mm（估讀到 0.001 mm）· 修正後讀數 = 讀數 − 零點誤差',
    '游標尺主尺最小刻度 1 mm，N 分度游標全長 (N−1) mm，每格比主尺短 1/N mm，故精度 1/N mm（10、20、50 分度分別為 0.1、0.05、0.02 mm），不再估讀；取最接近對齊的那條游標刻線，恰在兩條中間時取序號較大者。螺旋測微器螺距 0.5 mm、套筒 50 格，每格 0.01 mm，再估讀到 1/10 格；套筒繞完一圈時套管露出下一條半毫米刻線。零點誤差 e 定義為量爪（測砧）夾緊時的讀數，正值表示讀數偏大，修正後讀數 = 讀數 − e。刻線視為無寬度、儀器無熱膨脹與夾持力變形；待測物長度以 0.0001 mm 為內部最小單位。播放時量爪由張開 6 mm（測微器 3 mm）平滑夾到待測物上，讀數隨開口即時更新，4 秒時夾緊。螺旋測微器量程以 0–25.5 mm 繪製。',
    [
      '同一個待測物分別用 10、20、50 分度游標讀數，誤差的最大值各是多少？和精度有什麼關係？',
      '把零點誤差調成 +0.04 mm，讀數與修正後讀數各改變多少？為什麼要「減去」零點誤差？',
      '換成螺旋測微器，慢慢調整長度讓套筒轉過 0 格：套管上的半毫米刻線何時露出？讀數如何避免少讀 0.5 mm？'
    ],
    p => {
      const mode = p.mode ? 1 : 0,
        N = DIVS[Math.max(0, Math.min(2, Math.round(p.div)))],
        L = p.length,
        e = p.zero,
        read = mm => (mode ? micrometerRead(mm) : vernierRead(mm, N));
      const final = read(L + e);
      const S = mode ? SCENE.micrometer : SCENE.vernier;
      const jaw = t => L + OPEN[mode] * (1 - smooth(t / CLOSE_TIME));
      const corrected = final.reading - e;
      const leastCount = mode ? 0.001 : 1 / N;
      const events = [
        {
          t: CLOSE_TIME,
          label: mode
            ? `夾緊：套管 ${final.sleeveMm.toFixed(1)} mm + 套筒 ${final.thimbleDiv.toFixed(1)} 格 = ${final.reading.toFixed(3)} mm`
            : `夾緊：主尺 ${final.main} mm + 第 ${final.k} 條對齊 × ${(1 / N).toFixed(2)} mm = ${final.reading.toFixed(2)} mm`
        }
      ];
      return trajectory(
        DURATION,
        t => {
          const opening = jaw(t),
            r = read(opening + e),
            rate = (-OPEN[mode] / CLOSE_TIME) * smoothRate(t / CLOSE_TIME);
          const xScene = mode ? S.anvil + opening * S.scale : S.x0 + opening * S.scale;
          return {
            x: xScene,
            y: mode ? S.axisY : 0.5,
            z: 0,
            vx: rate * S.scale,
            opening,
            reading: r.reading,
            trueLength: L,
            corrected: r.reading - e,
            error: r.reading - e - L,
            alignedIndex: mode ? r.thimbleDiv : r.k
          };
        },
        {
          mode,
          N,
          leastCount,
          final,
          corrected,
          finalError: corrected - L,
          jaw,
          read,
          scene: S,
          events,
          schematic: true,
          hidePrimary: true,
          hideGrid: () => true,
          hideFloor: true,
          bounds: mode
            ? { min: [-6.4, -1.4, -1.2], max: [5.8, 4.6, 1.2] }
            : { min: [-5.2, -1.6, -0.8], max: [5.2, 4.8, 0.8] },
          scaleNote: mode
            ? '螺旋測微器 1 mm 畫成 0.16 格；上方放大窗展開套管與套筒刻度，紅線為參考線上的套筒刻線。'
            : '游標尺 1 mm 畫成 0.1 格；上方左窗看游標零點、右窗看對齊的刻線（紅色）。',
          endLabel: `讀數 ${final.reading.toFixed(mode ? 3 : 2)} mm，修正後 ${corrected.toFixed(mode ? 3 : 2)} mm`
        }
      );
    },
    'models/vernier-micrometer.js'
  );
  const def = M.defs.at(-1);
  def.initialView = { yaw: 0, pitch: 0.18 };
  def.plotMetrics = [
    metric('opening', '量爪開口（實際）', 'mm'),
    metric('reading', '儀器讀數', 'mm'),
    metric('corrected', '修正後讀數', 'mm'),
    metric('alignedIndex', '對齊刻線序號／套筒格數', '格')
  ];
  M.VernierMicrometer = { vernierRead, micrometerRead, DIVS, PITCH, THIMBLE, UNIT, SCENE, CLOSE_TIME, OPEN };
})(typeof module !== 'undefined' && module.exports ? require('../mechanics-models.js') : globalThis.Mechanics);
