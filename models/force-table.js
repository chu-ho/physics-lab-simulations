'use strict';
// 力的合成（力桌）：三條繩由中央小環經桌緣滑輪掛砝碼，繩張力 = 砝碼重。
// 模式 0：由兩力自動算出平衡力（第三力），2 秒時掛上；模式 1：學生自訂第三力，看小環是否停在中央。
// 小環受力方向指向各滑輪（隨小環位置改變），以等效質量＋黏滯阻尼積分；中央插銷限制小環偏移 ≤ 1 cm。
(function (M) {
  const { P, M: metric, trajectory, G } = M.helpers;
  const R = 0.2, // 桌半徑（滑輪位置）m
    R_MAX = 0.01, // 小環可偏移的最大距離 m（環內徑 − 插銷半徑）
    M_RING = 0.005,
    ZETA = 0.6,
    DURATION = 8,
    T_ADD = 2,
    DT = 2e-4,
    STORE = 1 / 200,
    K = 25; // 場景：1 m = 25 格
  const deg = a => (a * Math.PI) / 180;
  const wrap = a => ((a % 360) + 360) % 360;
  // 兩力的合力與平衡力（大小 N、方向度）
  function resultant(forces) {
    let x = 0,
      y = 0;
    for (const f of forces) {
      x += f.F * Math.cos(deg(f.theta));
      y += f.F * Math.sin(deg(f.theta));
    }
    return {
      x,
      y,
      F: Math.hypot(x, y),
      theta: Math.hypot(x, y) < 1e-12 ? 0 : wrap((Math.atan2(y, x) * 180) / Math.PI)
    };
  }
  function equilibrant(f1, f2) {
    const r = resultant([f1, f2]);
    return { F: r.F, theta: r.F < 1e-12 ? 0 : wrap(r.theta + 180), mass: r.F / G };
  }
  // 某位置 (x, y) 的小環上，各繩沿「小環 → 滑輪」方向的拉力總和
  function stringForce(forces, x, y) {
    let fx = 0,
      fy = 0;
    for (const f of forces) {
      if (!(f.F > 0)) continue;
      const dx = R * Math.cos(deg(f.theta)) - x,
        dy = R * Math.sin(deg(f.theta)) - y,
        d = Math.hypot(dx, dy);
      fx += (f.F * dx) / d;
      fy += (f.F * dy) / d;
    }
    return [fx, fy];
  }
  function simulate(f1, f2, f3, addAt) {
    const active = t => (t >= addAt ? [f1, f2, f3] : [f1, f2]);
    const allMass = (f1.F + f2.F + f3.F) / G;
    const mEff = M_RING + allMass;
    // 中央附近的勁度矩陣 Σ F/R (I − uuᵀ)；阻尼依較軟方向的勁度選取，避免軟方向過阻尼而回中太慢
    let kxx = 0,
      kxy = 0,
      kyy = 0;
    for (const f of [f1, f2, f3]) {
      const ux = Math.cos(deg(f.theta)),
        uy = Math.sin(deg(f.theta)),
        s = f.F / R;
      kxx += s * (1 - ux * ux);
      kxy -= s * ux * uy;
      kyy += s * (1 - uy * uy);
    }
    const mid = (kxx + kyy) / 2,
      rad = Math.sqrt(((kxx - kyy) / 2) ** 2 + kxy * kxy),
      kSoft = Math.max(mid - rad, 0.1 * (mid + rad), 1e-6);
    const c = 2 * ZETA * Math.sqrt(kSoft * mEff);
    let x = 0,
      y = 0,
      vx = 0,
      vy = 0;
    const frames = [];
    const steps = Math.round(DURATION / DT),
      every = Math.round(STORE / DT);
    const record = t => {
      const [fx, fy] = stringForce(active(t), x, y);
      const r = Math.hypot(x, y);
      const contact = r >= R_MAX - 1e-12 ? Math.max(0, (fx * x + fy * y) / r) : 0;
      frames.push({ x, y, vx, vy, fx, fy, contact });
    };
    record(0);
    for (let i = 1; i <= steps; i++) {
      const t = (i - 1) * DT;
      const [fx, fy] = stringForce(active(t), x, y);
      vx += ((fx - c * vx) / mEff) * DT;
      vy += ((fy - c * vy) / mEff) * DT;
      x += vx * DT;
      y += vy * DT;
      const r = Math.hypot(x, y);
      if (r > R_MAX) {
        x *= R_MAX / r;
        y *= R_MAX / r;
        const nx = x / R_MAX,
          ny = y / R_MAX,
          vn = vx * nx + vy * ny;
        if (vn > 0) {
          vx -= vn * nx;
          vy -= vn * ny;
        }
      }
      if (i % every === 0) record(i * DT);
    }
    return { frames, mEff, c, active };
  }
  M.register(
    'force-table',
    '力的合成：力桌與平衡力',
    '靜力學',
    'force-table',
    [
      P('mode', '模式：0 自動算平衡力 1 自訂第三力', 0, 1, 1, 0),
      P('m1', '砝碼 1 質量', 20, 500, 10, 200, 'g'),
      P('th1', '繩 1 方向', 0, 359, 1, 0, '°'),
      P('m2', '砝碼 2 質量', 20, 500, 10, 150, 'g'),
      P('th2', '繩 2 方向', 0, 359, 1, 90, '°'),
      P('m3', '砝碼 3 質量（模式 1）', 20, 500, 10, 250, 'g'),
      P('th3', '繩 3 方向（模式 1）', 0, 359, 1, 210, '°'),
      { ...P('overlay', '向量圖：0 無 1 平行四邊形 2 首尾相接', 0, 2, 1, 1), visual: true }
    ],
    [
      metric('F3', '第三力大小 F₃', 'N'),
      metric('theta3', '第三力方向 θ₃', '°'),
      metric('netF', '三力向量和 |ΣF|', 'N')
    ],
    '平衡：F₁ + F₂ + F₃ = 0 · 餘弦定理 |F₁ + F₂|² = F₁² + F₂² + 2F₁F₂cos(θ₂ − θ₁) · 拉密定理 F₁/sin α₂₃ = F₂/sin α₃₁ = F₃/sin α₁₂',
    `力桌半徑 ${R * 100} cm，三個滑輪固定在桌緣指定角度（0° 沿 +x，逆時針為正），滑輪無摩擦、繩無質量，繩張力等於砝碼重 mg（g = ${G} m/s²，砝碼質量含掛鉤）。小環受的拉力沿「小環 → 滑輪」方向，小環偏離中央時方向隨之改變；中央插銷使小環最多偏離 1 cm，碰到插銷時受正向力。運動以等效質量（小環＋三砝碼總質量）與黏滯阻尼近似（阻尼比約 0.6），不是砝碼真實的耦合慣性。模式 0：先只掛兩力，小環被拉到插銷邊；2 秒時在算出的方向掛上平衡力，小環回到中央（三力近乎共線時，沿力線方向幾乎沒有回復力，小環可能停在偏離處）。模式 1：三力一開始就掛上，小環朝三力合力方向移動，若平衡則停在中央。讀值 |ΣF| 用繩方向通過桌心的名目向量和。`,
    [
      '兩力 200 g 在 0°、150 g 在 90°，預測平衡力的質量與方向，再看自動模式的結果核對。',
      '固定兩力大小，把夾角從 0° 慢慢增加到 180°，平衡力大小如何變化？用餘弦定理解釋。',
      '切到自訂模式，故意把第三力方向偏 10°：小環往哪個方向移動？和首尾相接圖的缺口方向比較。'
    ],
    p => {
      const N = m => (m / 1000) * G;
      const f1 = { F: N(p.m1), theta: p.th1 },
        f2 = { F: N(p.m2), theta: p.th2 };
      const eq = equilibrant(f1, f2);
      const auto = !p.mode;
      const f3 = auto ? { F: eq.F, theta: eq.theta } : { F: N(p.m3), theta: p.th3 };
      const addAt = auto ? T_ADD : 0;
      const result = simulate(f1, f2, f3, addAt);
      const fr = result.frames;
      const net12 = resultant([f1, f2]),
        net3 = resultant([f1, f2, f3]);
      const events = auto
        ? [
            { t: 0, label: `只掛兩力：合力 ${net12.F.toFixed(3)} N，方向 ${net12.theta.toFixed(1)}°` },
            {
              t: T_ADD,
              label: `掛上平衡力 ${eq.F.toFixed(3)} N（${(eq.mass * 1000).toFixed(0)} g），方向 ${eq.theta.toFixed(1)}°`
            }
          ]
        : [
            {
              t: 0,
              label: `三力向量和 ${net3.F.toFixed(3)} N${net3.F > 1e-9 ? `，指向 ${net3.theta.toFixed(1)}°` : '（平衡）'}`
            }
          ];
      return trajectory(
        DURATION,
        t => {
          const f = t / STORE,
            i = Math.min(fr.length - 2, Math.floor(f)),
            u = f - i,
            a = fr[i],
            b = fr[i + 1],
            lerp = key => a[key] + (b[key] - a[key]) * u;
          const x = lerp('x'),
            y = lerp('y'),
            on = t >= addAt,
            net = on ? net3 : net12;
          return {
            // 桌面在水平面：物理 (x, y) → 場景 (Kx, 高度, −Ky)
            x: K * x,
            y: 0.15,
            z: -K * y,
            vx: K * lerp('vx'),
            vz: -K * lerp('vy'),
            fx: lerp('fx'),
            fz: -lerp('fy'),
            ringX: x * 1000,
            ringY: y * 1000,
            offset: Math.hypot(x, y) * 1000,
            F3: f3.F,
            theta3: f3.theta,
            netF: net.F,
            netAngle: net.theta,
            pinForce: lerp('contact'),
            stringNet: Math.hypot(lerp('fx'), lerp('fy'))
          };
        },
        {
          forces: [f1, f2, f3],
          equilibrant: eq,
          auto,
          addAt,
          net12,
          net3,
          result,
          scene: { K, R, R_MAX },
          events,
          schematic: true,
          hidePrimary: true,
          hideGrid: () => true,
          hideFloor: true,
          bounds: { min: [-6, -3.2, -6], max: [6, 1.6, 7.6] },
          scaleNote: `桌面 1 cm 畫成 0.25 格（小環偏移按實際比例）。向量圖畫在桌面上方，1 N = 1.2 格。`,
          endLabel: auto
            ? `平衡力 ${eq.F.toFixed(3)} N、方向 ${eq.theta.toFixed(1)}°；` +
              (Math.hypot(fr.at(-1).x, fr.at(-1).y) < 5e-5
                ? '小環回到中央'
                : '三力近乎共線，沿力線方向幾乎沒有回復力，小環停在偏離處')
            : net3.F < 0.01
              ? '三力近乎平衡，小環停在中央'
              : `未平衡：小環靠在插銷上，偏向 ${net3.theta.toFixed(0)}°`
        }
      );
    },
    'models/force-table.js'
  );
  const def = M.defs.at(-1);
  def.initialView = { yaw: -0.35, pitch: 0.75 };
  def.plotMetrics = [
    metric('offset', '小環偏離中央', 'mm'),
    metric('ringX', '小環位置 x', 'mm'),
    metric('ringY', '小環位置 y', 'mm'),
    metric('stringNet', '繩拉力合力（實際方向）', 'N'),
    metric('pinForce', '插銷正向力', 'N'),
    metric('netAngle', '名目合力方向', '°')
  ];
  M.ForceTable = { resultant, equilibrant, stringForce, simulate, R, R_MAX, T_ADD, DURATION, K };
})(typeof module !== 'undefined' && module.exports ? require('../mechanics-models.js') : globalThis.Mechanics);
