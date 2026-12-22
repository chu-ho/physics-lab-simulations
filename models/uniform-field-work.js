'use strict';
// 均勻電場作功：平行板間把電荷由 A 緩慢移到 B，沿不同路徑累加電力作功 ∫qE·dl，與 qΔV 比較；閉合路徑作功為零。
(function (M) {
  const { P, M: metric, trajectory } = M.helpers;
  const HALF = 10, // 板寬 20 cm
    MARGIN = 0.5; // 電荷離板至少 0.5 cm
  const PATHS = ['直線', '先水平再鉛直', '先鉛直再水平', '半圓弧', '閉合：L 形去、直線回'];
  // 回傳以 cm 表示的折線點列
  function pathPoints(kind, A, B, d) {
    if (kind === 0) return [A, B];
    if (kind === 1) return [A, [B[0], A[1]], B];
    if (kind === 2) return [A, [A[0], B[1]], B];
    if (kind === 3) {
      // 以 AB 為直徑的半圓；取超出板外較少的一側，仍超出的部分貼著板內界線走
      const c = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2],
        r = Math.hypot(B[0] - A[0], B[1] - A[1]) / 2,
        a0 = Math.atan2(A[1] - c[1], A[0] - c[0]),
        arc = sign =>
          Array.from({ length: 121 }, (_, i) => {
            const a = a0 + (sign * Math.PI * i) / 120;
            return [c[0] + r * Math.cos(a), c[1] + r * Math.sin(a)];
          }),
        outside = pts =>
          pts.reduce((sum, [x, y]) => sum + Math.max(0, MARGIN - y, y - (d - MARGIN), Math.abs(x) - (HALF - 1)), 0),
        cw = arc(-1),
        ccw = arc(1),
        pts = (outside(cw) <= outside(ccw) ? cw : ccw).map(([x, y]) => clampPoint(x, y, d));
      pts[0] = A.slice();
      pts[120] = B.slice();
      return pts;
    }
    return [A, [B[0], A[1]], B, A];
  }
  function clampPoint(x, y, d) {
    return [Math.max(-HALF + 1, Math.min(HALF - 1, x)), Math.max(MARGIN, Math.min(d - MARGIN, y))];
  }
  M.register(
    'uniform-field-work',
    '均勻電場作功：路徑無關與電位差',
    '電磁學',
    'uniform-field-work',
    [
      P('voltage', '兩板電位差（上板高）', 0, 200, 10, 100, 'V'),
      P('gap', '板距 d', 4, 12, 0.5, 8, 'cm'),
      P('q', '移動的電荷 q', -5, 5, 0.5, 2, 'nC'),
      P('xA', '起點 A 的 x', -8, 8, 0.5, -6, 'cm'),
      P('yA', '起點 A 距下板', 0.5, 11.5, 0.5, 6, 'cm'),
      P('xB', '終點 B 的 x', -8, 8, 0.5, 6, 'cm'),
      P('yB', '終點 B 距下板', 0.5, 11.5, 0.5, 2, 'cm'),
      P('path', '路徑：0直線 1先水平 2先鉛直 3半圓 4閉合', 0, 4, 1, 1),
      { ...P('equipotential', '顯示等位面', 0, 1, 1, 1), visual: true },
      { ...P('fieldArrows', '顯示電場箭頭', 0, 1, 1, 1), visual: true }
    ],
    [
      metric('potential', '電荷所在處電位 V', 'V'),
      metric('workField', '電力累積作功 W電', 'nJ'),
      metric('deltaU', '電位能變化 ΔU = qΔV', 'nJ')
    ],
    'E = ΔV/d（由高電位指向低電位）· W電 = ∫qE·dl = q(V_A − V_B) = −ΔU · 緩慢移動 W外 = −W電 · 閉合路徑 ∮qE·dl = 0',
    '兩塊 20 cm 寬的平行板，下板 0 V、上板電位為設定值；只考慮板間均勻電場 E = V/d，忽略邊緣場與移動電荷對板上電荷的影響。電荷由外力「緩慢」移動（任何時刻外力與電力等大反向，動能不變），因此外力作功等於電位能增加。電力作功以沿路徑的小段 qE·Δl 數值累加，不使用電位公式，用來和 qΔV 對照。起點與終點限制在板內、離板至少 0.5 cm，超出板距時自動退到板內。電荷以 nC、電位以 V 表示，作功的單位 nC·V = nJ。',
    [
      '保持 A、B 不動，依序切換四種路徑，電力作功是否相同？',
      '「先水平再鉛直」的第一段，電力作功多少？為什麼？',
      '選閉合路徑，回到 A 時電力淨作功是多少？把 q 改成負電荷，作功的正負如何變？'
    ],
    p => {
      const d = p.gap,
        E = p.voltage / (d / 100), // V/m
        Vat = y => (p.voltage * y) / d,
        q = p.q * 1e-9,
        A = clampPoint(p.xA, p.yA, d),
        B = clampPoint(p.xB, p.yB, d),
        pts = pathPoints(p.path, A, B, d);
      // 累積路徑長與電力作功（電場只有 −y 分量：F = q(0, −E)）
      const cumLength = [0],
        cumWork = [0];
      for (let i = 1; i < pts.length; i++) {
        const dx = (pts[i][0] - pts[i - 1][0]) / 100,
          dy = (pts[i][1] - pts[i - 1][1]) / 100;
        cumLength.push(cumLength[i - 1] + Math.hypot(dx, dy) * 100);
        cumWork.push(cumWork[i - 1] + q * (0 * dx + -E * dy));
      }
      const total = cumLength.at(-1),
        duration = 10;
      const locate = t => {
        const s = total > 0 ? (total * Math.min(t, duration)) / duration : 0;
        let i = 1;
        while (i < cumLength.length - 1 && cumLength[i] < s) i++;
        const seg = cumLength[i] - cumLength[i - 1],
          f = seg > 0 ? Math.min(1, Math.max(0, (s - cumLength[i - 1]) / seg)) : 1,
          x = pts[i - 1][0] + f * (pts[i][0] - pts[i - 1][0]),
          y = pts[i - 1][1] + f * (pts[i][1] - pts[i - 1][1]),
          W = cumWork[i - 1] + f * (cumWork[i] - cumWork[i - 1]),
          dirx = pts[i][0] - pts[i - 1][0],
          diry = pts[i][1] - pts[i - 1][1],
          dl = Math.hypot(dirx, diry) || 1;
        return { x, y, W, s, dir: [dirx / dl, diry / dl] };
      };
      // 四條開放路徑的 A→B 作功（數值累加），給比較表
      const compare = [0, 1, 2, 3].map(kind => {
        const qq = pathPoints(kind, A, B, d);
        let W = 0;
        for (let i = 1; i < qq.length; i++) W += q * -E * ((qq[i][1] - qq[i - 1][1]) / 100);
        return { name: PATHS[kind], W: W * 1e9 };
      });
      const corners = [];
      for (let i = 1; i < pts.length - 1 && p.path !== 3; i++) corners.push(i);
      const events = (total > 0 ? corners : []).map(i => ({
        t: (duration * cumLength[i]) / total,
        label: `轉角：W電 = ${(cumWork[i] * 1e9).toFixed(2)} nJ`
      }));
      return trajectory(
        duration,
        t => {
          const c = locate(t),
            V = Vat(c.y);
          return {
            // 場景：板面鉛直，1 cm = 0.4 格；板間中心在原點上方
            x: 0.4 * c.x,
            y: 0.4 * c.y,
            z: 0,
            fy: q * -E,
            cx: c.x,
            cy: c.y,
            potential: V,
            workField: c.W * 1e9,
            workExternal: -c.W * 1e9,
            deltaU: q * (V - Vat(A[1])) * 1e9,
            pathLength: c.s,
            dirX: c.dir[0],
            dirY: c.dir[1]
          };
        },
        {
          A,
          B,
          VA: Vat(A[1]),
          VB: Vat(B[1]),
          E,
          d,
          pts,
          compare,
          pathName: PATHS[p.path],
          closed: p.path === 4,
          half: HALF,
          events,
          schematic: true,
          hidePrimary: true,
          hideGrid: () => true,
          hideFloor: true,
          bounds: { min: [-5.2, -1.8, -1], max: [5.2, 0.4 * d + 1.2, 1] },
          scaleNote: '板寬 20 cm、1 cm 畫成 0.4 格。電荷沿路徑等速緩慢移動，播放 10 秒走完全程。',
          endLabel: p.path === 4 ? '回到起點 A：閉合路徑電力淨作功為零' : '抵達 B'
        }
      );
    },
    'models/uniform-field-work.js'
  );
  const def = M.defs.at(-1);
  def.initialView = { yaw: 0, pitch: 0.15 };
  def.plotMetrics = [
    metric('workField', '電力累積作功', 'nJ'),
    metric('deltaU', '電位能變化', 'nJ'),
    metric('workExternal', '外力累積作功', 'nJ'),
    metric('potential', '所在處電位', 'V'),
    metric('pathLength', '已走路徑長', 'cm')
  ];
  M.UniformFieldWork = { pathPoints, clampPoint, PATHS, HALF };
})(typeof module !== 'undefined' && module.exports ? require('../mechanics-models.js') : globalThis.Mechanics);
