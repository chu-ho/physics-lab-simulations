'use strict';
// 多電荷電位地形：固定點電荷組合的電場、等位線與電位地形，釋放試探電荷觀察 qV 下坡與能量守恆。
(function (M) {
  const { P, M: metric, trajectory } = M.helpers;
  const { K, pointField, trace } = M.Electro;
  const TEST_Q = 1e-9, // 試探電荷 1 nC
    MASS = 1e-6, // 1 mg，忽略重力
    STOP_R = 0.25, // 撞上固定電荷的距離（m）
    LIMIT = 6, // 視窗半寬（m）
    DURATION = 15,
    DT = 0.002;
  const CONFIGS = [
    { name: '單一正電荷', charges: [[1, 0, 0]] },
    {
      name: '異號等量（偶極）',
      charges: [
        [1, -1.5, 0],
        [-1, 1.5, 0]
      ]
    },
    {
      name: '同號等量',
      charges: [
        [1, -1.5, 0],
        [1, 1.5, 0]
      ]
    },
    {
      name: '四極（正負交錯）',
      charges: [
        [1, -1.5, -1.5],
        [-1, 1.5, -1.5],
        [1, 1.5, 1.5],
        [-1, -1.5, 1.5]
      ]
    },
    {
      name: '不等量 +2Q 與 −Q',
      charges: [
        [2, -1.5, 0],
        [-1, 1.5, 0]
      ]
    }
  ];
  function chargesFor(config, Q) {
    return CONFIGS[config].charges.map(([n, x, y]) => ({ q: n * Q * 1e-9, x, y, n }));
  }
  // 試探電荷在固定電荷場中的平面運動，RK4 固定步長；撞上電荷或離開視窗即停止。
  function motion(charges, q, x0, y0, vx0, vy0) {
    const accel = (x, y) => {
      const f = pointField(charges, x, y);
      return [(q * f.Ex) / MASS, (q * f.Ey) / MASS];
    };
    const deriv = s => {
      const a = accel(s[0], s[1]);
      return [s[2], s[3], a[0], a[1]];
    };
    const states = [[x0, y0, vx0, vy0]];
    let s = states[0],
      outcome = 'running';
    const startNear = pointField(charges, x0, y0).near;
    if (startNear < STOP_R) outcome = 'hit';
    const steps = Math.round(DURATION / DT);
    for (let i = 0; i < steps && outcome === 'running'; i++) {
      const k1 = deriv(s),
        k2 = deriv(s.map((v, j) => v + (DT / 2) * k1[j])),
        k3 = deriv(s.map((v, j) => v + (DT / 2) * k2[j])),
        k4 = deriv(s.map((v, j) => v + DT * k3[j]));
      s = s.map((v, j) => v + (DT / 6) * (k1[j] + 2 * k2[j] + 2 * k3[j] + k4[j]));
      states.push(s);
      if (pointField(charges, s[0], s[1]).near < STOP_R) outcome = 'hit';
      else if (Math.abs(s[0]) > LIMIT || Math.abs(s[1]) > LIMIT) outcome = 'escape';
    }
    if (outcome === 'running') outcome = 'time';
    return { states, outcome, duration: (states.length - 1) * DT };
  }
  M.register(
    'charge-landscape',
    '多電荷電位地形：電場、等位線與試探電荷',
    '電磁學',
    'charge-landscape',
    [
      P('config', '電荷組合：0單一 1偶極 2同號 3四極 4不等量', 0, 4, 1, 1),
      P('Q', '固定電荷基本量 Q', 1, 5, 0.5, 3, 'nC'),
      P('testSign', '試探電荷正負（+1 nC／−1 nC）', -1, 1, 2, 1),
      P('startX', '釋放位置 x', -5, 5, 0.1, -1.5, 'm'),
      P('startY', '釋放位置 y', -5, 5, 0.1, 1.2, 'm'),
      P('speed', '初速大小', 0, 0.6, 0.02, 0, 'm/s'),
      P('angle', '初速方向（由 +x 逆時針）', 0, 345, 15, 0, '°'),
      { ...P('view', '視圖：0電場平面 1電位V地形 2位能qV地形', 0, 2, 1, 0), visual: true, refit: true },
      { ...P('fieldLines', '顯示電力線', 0, 1, 1, 1), visual: true },
      { ...P('equipotential', '顯示等位線', 0, 1, 1, 1), visual: true },
      { ...P('level', '等位線間隔', 5, 30, 5, 10, 'V'), visual: true }
    ],
    [
      metric('potential', '所在處電位 V', 'V'),
      metric('kinetic', '動能 K', 'nJ'),
      metric('energyU', '電位能 U = qV', 'nJ')
    ],
    'V = Σ kQᵢ/rᵢ · E = −∇V（電力線垂直等位線，由高電位指向低電位）· F = qE · U = qV · K + qV = 定值',
    '固定點電荷位於 z = 0 平面，電位以無窮遠為零，使用未軟化的庫侖定律。試探電荷 q = ±1 nC、質量 1 mg，只在平面內運動，忽略重力、輻射與試探電荷對固定電荷的反作用（固定電荷不動）。運動以 RK4、步長 2 ms 積分；距固定電荷 0.25 m 視為撞上並停止，離開 ±6 m 視窗亦停止。因 q = 1 nC，電位能 U = qV 以 nJ 表示時數值與電位（V）相同、正負隨 q。電位地形以 2·asinh(V/30) 壓縮高度，只示意高低，不可用斜率量場強。電力線的條數按電量取整，僅示意方向。',
    [
      '在偶極組合放一顆正試探電荷，它會往高電位還是低電位走？換成負電荷呢？',
      '切到「位能 qV 地形」：正、負試探電荷是否都「往下坡滾」？',
      '同號等量組合中央的電場為零，電位也為零嗎？把試探電荷放在中央附近，會發生什麼？'
    ],
    p => {
      const charges = chargesFor(p.config, p.Q),
        q = p.testSign * TEST_Q,
        a = (p.angle * Math.PI) / 180,
        run = motion(charges, q, p.startX, p.startY, p.speed * Math.cos(a), p.speed * Math.sin(a)),
        at = (x, y) => pointField(charges, x, y),
        states = run.states,
        lines = [];
      for (const c of charges) {
        const count = Math.max(6, Math.round(Math.abs(c.q) * 1e9 * 3));
        for (let j = 0; j < count; j++) {
          const angle = (2 * Math.PI * (j + 0.5)) / count,
            start = [c.x + 0.16 * Math.cos(angle), c.y + 0.16 * Math.sin(angle)],
            dir = Math.sign(c.q);
          lines.push({
            dir,
            points: trace(
              (x, y) => at(x, y),
              start,
              dir,
              (x, y) => Math.abs(x) > LIMIT + 1 || Math.abs(y) > LIMIT + 1 || at(x, y).near < 0.12,
              (x, y) => Math.max(0.01, Math.min(0.08, at(x, y).near * 0.2)),
              900
            )
          });
        }
      }
      const state = t => {
        const f = Math.min(states.length - 1, t / DT),
          i = Math.min(states.length - 2, Math.floor(f)),
          w = f - i;
        if (states.length < 2) return states[0];
        return states[i].map((v, j) => v + w * (states[i + 1][j] - v));
      };
      const energyAt = s => {
        const f = at(s[0], s[1]),
          K0 = 0.5 * MASS * (s[2] * s[2] + s[3] * s[3]);
        return { f, K0, U: q * f.V };
      };
      const E0 = energyAt(states[0]);
      const events = [];
      if (run.outcome === 'hit') events.push({ t: run.duration, label: '撞上固定電荷（停止）' });
      else if (run.outcome === 'escape') events.push({ t: run.duration, label: '離開觀察視窗' });
      return trajectory(
        Math.max(run.duration, 0.5),
        t => {
          const s = state(Math.min(t, run.duration)),
            { f, K0, U } = energyAt(s);
          // 場景把電荷平面放在水平面：平面 (x, y) → 場景 (x, 0, −y)。px/py 等為平面座標。
          return {
            x: s[0],
            y: 0,
            z: -s[1],
            vx: s[2],
            vz: -s[3],
            fx: q * f.Ex,
            fz: -q * f.Ey,
            px: s[0],
            py: s[1],
            pvx: s[2],
            pvy: s[3],
            pfx: q * f.Ex,
            pfy: q * f.Ey,
            potential: f.V,
            field: f.E,
            kinetic: K0 * 1e9,
            energyU: U * 1e9,
            total: (K0 + U) * 1e9,
            drift: (K0 + U - (E0.K0 + E0.U)) * 1e9
          };
        },
        {
          charges,
          configName: CONFIGS[p.config].name,
          testCharge: q,
          mass: MASS,
          at,
          lines,
          states,
          dt: DT,
          outcome: run.outcome,
          events,
          schematic: true,
          hidePrimary: true,
          hideGrid: () => true,
          hideFloor: true,
          bounds: { min: [-6.5, -0.5, -6.5], max: [6.5, 5, 6.5] },
          endLabel:
            run.outcome === 'hit' ? '撞上固定電荷' : run.outcome === 'escape' ? '離開觀察視窗' : '觀察時間結束'
        }
      );
    },
    'models/charge-landscape.js'
  );
  const def = M.defs.at(-1);
  def.initialView = { yaw: 0, pitch: 1.05 };
  def.plotMetrics = [
    metric('kinetic', '動能 K', 'nJ'),
    metric('energyU', '電位能 U', 'nJ'),
    metric('total', '總能 K + U', 'nJ'),
    metric('potential', '所在處電位', 'V'),
    metric('field', '所在處電場 |E|', 'N/C')
  ];
  M.ChargeLandscape = { CONFIGS, chargesFor, motion, TEST_Q, MASS, STOP_R, LIMIT, DT, K };
})(typeof module !== 'undefined' && module.exports ? require('../mechanics-models.js') : globalThis.Mechanics);
