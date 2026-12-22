'use strict';
// 克希荷夫定律：兩電池三電阻的雙迴路。網目分析解出三支路電流，播放時一個巡行點沿迴路 1、迴路 2 走一圈，累加電位升降。
(function (M) {
  const { P, M: metric, trajectory } = M.helpers;
  const DURATION = 10,
    LEFT = -3,
    RIGHT = 3,
    TOP = 3.6,
    BOTTOM = 0.6;
  // 網目分析：J1 沿左支路向上、經中間支路向下；J2 沿右支路向上、經中間支路向下。
  // I1 = J1（左支路向上）、I2 = J2（右支路向上）、I3 = J1 + J2（中間支路向下）。
  function meshSolve({ e1, e2, R1, R2, R3, r1, r2 }) {
    const a = R1 + r1,
      b = R2 + r2,
      m11 = a + R3,
      m12 = R3,
      m22 = b + R3,
      det = m11 * m22 - m12 * m12,
      J1 = (e1 * m22 - m12 * e2) / det,
      J2 = (m11 * e2 - m12 * e1) / det;
    return { I1: J1, I2: J2, I3: J1 + J2 };
  }
  // 節點分析：以下節點 Q 為 0 V，上節點 P 的電位
  function nodePotential({ e1, e2, R1, R2, R3, r1, r2 }) {
    const a = R1 + r1,
      b = R2 + r2;
    return (e1 / a + e2 / b) / (1 / a + 1 / b + 1 / R3);
  }
  // 巡行路徑：[x, y, 到此點這一段的電位變化]；電池、電阻在路徑上占一小段，電位在該段內線性變化
  function loops(c, I) {
    const side = (x, e, r, R, i) => [
      [x, 1.25, 0],
      [x, 1.45, e],
      [x, 1.75, 0],
      [x, 2.05, -i * r],
      [x, 2.5, 0],
      [x, 3.1, -i * R],
      [x, TOP, 0]
    ];
    const middle = [
      [0, 2.45, 0],
      [0, 1.75, -I.I3 * c.R3],
      [0, BOTTOM, 0]
    ];
    return [
      [[0, BOTTOM, 0], [LEFT, BOTTOM, 0], ...side(LEFT, c.e1, c.r1, c.R1, I.I1), [0, TOP, 0], ...middle],
      [[0, BOTTOM, 0], [RIGHT, BOTTOM, 0], ...side(RIGHT, c.e2, c.r2, c.R2, I.I2), [0, TOP, 0], ...middle]
    ];
  }
  function walk(path, f) {
    const lengths = path.slice(1).map((q, i) => Math.hypot(q[0] - path[i][0], q[1] - path[i][1])),
      total = lengths.reduce((s, v) => s + v, 0);
    let rest = Math.min(Math.max(f, 0), 1) * total,
      V = 0,
      i = 0;
    while (i < lengths.length - 1 && rest > lengths[i]) {
      rest -= lengths[i];
      V += path[i + 1][2];
      i++;
    }
    const g = lengths[i] > 0 ? Math.min(1, rest / lengths[i]) : 1;
    return {
      x: path[i][0] + g * (path[i + 1][0] - path[i][0]),
      y: path[i][1] + g * (path[i + 1][1] - path[i][1]),
      V: V + g * path[i + 1][2]
    };
  }
  M.register(
    'kirchhoff-loops',
    '克希荷夫定律：雙迴路電路',
    '電磁學',
    'kirchhoff-loops',
    [
      P('e1', '左電池電動勢 ε₁（＋極朝上）', 0, 12, 0.5, 12, 'V'),
      P('e2', '右電池電動勢 ε₂（＋極朝上）', 0, 12, 0.5, 6, 'V'),
      P('r1', '左電池內電阻 r₁', 0, 2, 0.1, 0.5, 'Ω'),
      P('r2', '右電池內電阻 r₂', 0, 2, 0.1, 0.5, 'Ω'),
      P('R1', '左支路電阻 R₁', 1, 20, 0.5, 2, 'Ω'),
      P('R2', '右支路電阻 R₂', 1, 20, 0.5, 4, 'Ω'),
      P('R3', '中間支路電阻 R₃', 1, 20, 0.5, 6, 'Ω'),
      { ...P('walk', '迴路巡行點與電位標示（0：隱藏；1：顯示）', 0, 1, 1, 1), visual: true }
    ],
    [
      metric('I1', '左支路電流 I₁（向上為正）', 'A'),
      metric('I2', '右支路電流 I₂（向上為正）', 'A'),
      metric('I3', '中間支路電流 I₃（向下為正）', 'A')
    ],
    '節點：I₁ + I₂ = I₃ · 迴路 1：ε₁ − I₁(R₁+r₁) − I₃R₃ = 0 · 迴路 2：ε₂ − I₂(R₂+r₂) − I₃R₃ = 0 · Σε·I = ΣI²R',
    '理想導線，電阻值固定。兩個電池的＋極都朝上（接上節點 P），以電動勢串聯內電阻表示。支路電流的參考方向：左、右支路向上為正，中間支路向下為正；解出負值代表實際方向與參考方向相反（電池被充電時 εI < 0）。電流以網目分析求出。移動的小點示意傳統電流方向，間距固定、速度與支路電流大小成正比，不是實際漂移速率。播放 10 秒：前 5 秒巡行點沿迴路 1（Q → 左支路 → P → 中間支路 → Q），後 5 秒沿迴路 2（Q → 右支路 → P → 中間支路 → Q），累加的電位以下節點 Q 為 0 V；電池與電阻在路徑上占一小段，電位在段內線性變化只為了看得清楚。',
    [
      '先預測哪一條支路的電流可能為負，再調整 ε₂ 使右支路電流剛好為零；此時 ε₂ 與上下節點電位差有什麼關係？',
      '看巡行點走完迴路 1：經過電池、內電阻、電阻時電位各升降多少？回到 Q 時總和是多少？',
      '比較兩個電池輸出的功率與三個電阻消耗的總功率；當某個電池被充電時，它的 εI 是正還是負？'
    ],
    p => {
      const c = { e1: p.e1, e2: p.e2, R1: p.R1, R2: p.R2, R3: p.R3, r1: p.r1, r2: p.r2 },
        I = meshSolve(c),
        paths = loops(c, I),
        VP = I.I3 * p.R3;
      const P1 = p.e1 * I.I1,
        P2 = p.e2 * I.I2,
        heat = I.I1 ** 2 * (p.R1 + p.r1) + I.I2 ** 2 * (p.R2 + p.r2) + I.I3 ** 2 * p.R3;
      const loopSum = paths.map(path => path.reduce((s, q) => s + q[2], 0));
      return trajectory(
        DURATION,
        t => {
          const half = DURATION / 2,
            which = t < half ? 0 : 1,
            w = walk(paths[which], which ? (t - half) / half : t / half);
          return {
            x: w.x,
            y: w.y,
            z: 0,
            I1: I.I1,
            I2: I.I2,
            I3: I.I3,
            walkV: w.V,
            loop: which + 1,
            VP,
            P1,
            P2,
            heat,
            nodeSum: I.I1 + I.I2 - I.I3,
            q1: I.I1 * t,
            q2: I.I2 * t,
            q3: I.I3 * t
          };
        },
        {
          paths,
          loopSum,
          VP,
          events: [
            { t: DURATION / 2, label: `迴路 1 走完一圈：ΣΔV = ${loopSum[0].toFixed(3)} V` },
            { t: DURATION, label: `迴路 2 走完一圈：ΣΔV = ${loopSum[1].toFixed(3)} V` }
          ],
          bounds: { min: [-4.6, -1.3, -1], max: [4.6, 4.8, 1] },
          schematic: true,
          hidePrimary: true,
          hideGrid: () => true,
          hideFloor: true,
          scaleNote: '電路示意，長度不對應實物。移動小點示意傳統電流方向，速度與電流大小成正比。',
          endLabel: '兩個迴路都巡行完畢'
        }
      );
    },
    'models/kirchhoff-loops.js'
  );
  const def = M.defs.at(-1);
  def.initialView = { yaw: -0.2, pitch: 0.15 };
  def.plotMetrics = [
    metric('walkV', '巡行點電位（Q 為 0 V）', 'V'),
    metric('VP', '上節點 P 的電位', 'V'),
    metric('P1', '左電池輸出功率 ε₁I₁', 'W'),
    metric('P2', '右電池輸出功率 ε₂I₂', 'W'),
    metric('heat', '電阻總耗散功率 ΣI²R', 'W'),
    metric('q3', '流過中間支路的電荷', 'C')
  ];
  M.KirchhoffLoops = { meshSolve, nodePotential, loops, walk, DURATION };
})(typeof module !== 'undefined' && module.exports ? require('../mechanics-models.js') : globalThis.Mechanics);
