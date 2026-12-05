'use strict';
// 永久磁鐵的磁力線：棒狀（細長圓柱）與圓餅（扁圓柱）磁鐵皆沿軸均勻磁化，
// 磁場用 Derby–Olbert 圓柱磁鐵精確解（等效表面電流，內外都直接得到 B）；磁力線畫在通過所有磁鐵軸線的平面上。
(function (M) {
  const { P, M: metric, trajectory } = M.helpers;
  const L = 12, // 觀察視窗半寬（cm）
    MAX_MAGNETS = 3,
    DURATION = 8,
    DT = 0.002,
    NEEDLE_RATE = 2 * Math.PI, // |B| = 1 mT 時磁針小角度擺動的角頻率（rad/s）
    NEEDLE_CAP = 1000, // 計算磁針時 |B| 上限（mT），避免步長不足
    DAMP = 1.2, // 磁針阻尼（1/s）
    SETTLE_DEG = 2;
  // 半徑 a、半長 b（cm）。棒狀：長 6 cm、直徑 1.2 cm；圓餅：直徑 4 cm、厚 0.8 cm（沿厚度磁化）。
  const SHAPES = [
    { name: '棒狀', a: 0.6, b: 3 },
    { name: '圓餅', a: 2, b: 0.4 }
  ];
  const DEFAULTS = [
    { shape: 0, x: -4.5, y: 0, angle: 0, Br: 1.2 },
    { shape: 0, x: 4.5, y: 0, angle: 0, Br: 1.2 },
    { shape: 1, x: 0, y: 6, angle: 90, Br: 1.2 }
  ];
  // Bulirsch 廣義完全橢圓積分 cel(kc, p, c, s)（Derby & Olbert, Am. J. Phys. 78, 229 (2010) 附錄演算法）。
  function cel(kc, p, c, s) {
    if (kc === 0) return NaN;
    const errtol = 1e-12;
    let k = Math.abs(kc),
      pp = p,
      cc = c,
      ss = s,
      em = 1,
      f,
      g,
      q;
    if (p > 0) {
      pp = Math.sqrt(p);
      ss = s / pp;
    } else {
      f = kc * kc;
      q = 1 - f;
      g = 1 - pp;
      f = f - pp;
      q = q * (ss - c * pp);
      pp = Math.sqrt(f / g);
      cc = (c - ss) / g;
      ss = -q / (g * g * pp) + cc * pp;
    }
    f = cc;
    cc = cc + ss / pp;
    g = k / pp;
    ss = 2 * (ss + f * g);
    pp = g + pp;
    g = em;
    em = k + em;
    let kk = k;
    for (let i = 0; i < 60 && Math.abs(g - k) > g * errtol; i++) {
      k = 2 * Math.sqrt(kk);
      kk = k * em;
      f = cc;
      cc = cc + ss / pp;
      g = kk / pp;
      ss = 2 * (ss + f * g);
      pp = g + pp;
      g = em;
      em = k + em;
    }
    return (Math.PI / 2) * (ss + cc * em) / (em * (em + pp));
  }
  // 軸向均勻磁化圓柱（半徑 a、半長 b，剩磁 Br = μ₀M，單位 T）在柱座標 (ρ, z) 的 [Bρ, Bz]（T）。
  function cylinderField(a, b, Br, rho, z) {
    const B0 = Br / Math.PI,
      zp = z + b,
      zm = z - b,
      apr = a + rho,
      amr = a - rho,
      gamma = amr / apr,
      sp = Math.hypot(zp, apr),
      sm = Math.hypot(zm, apr),
      kp = Math.hypot(zp, amr) / sp,
      km = Math.hypot(zm, amr) / sm,
      g2 = gamma * gamma;
    const Brho = B0 * ((a / sp) * cel(kp, 1, 1, -1) - (a / sm) * cel(km, 1, 1, -1)),
      Bz = ((B0 * a) / apr) * ((zp / sp) * cel(kp, g2, 1, gamma) - (zm / sm) * cel(km, g2, 1, gamma));
    return [Brho, Bz];
  }
  function magnetsFrom(p) {
    const list = [];
    for (let i = 1; i <= Math.min(MAX_MAGNETS, p.count); i++) {
      const shape = SHAPES[p['shape' + i]] || SHAPES[0],
        th = (p['angle' + i] * Math.PI) / 180;
      list.push({
        index: i,
        shape: p['shape' + i],
        name: shape.name,
        a: shape.a,
        b: shape.b,
        x: p['x' + i],
        y: p['y' + i],
        angle: p['angle' + i],
        Br: p['Br' + i],
        ux: Math.cos(th),
        uy: Math.sin(th)
      });
    }
    return list;
  }
  // 磁鐵本體座標：z 沿 N 極方向（u），s 沿 n = (−uy, ux)。
  function local(m, x, y) {
    const dx = x - m.x,
      dy = y - m.y;
    return { z: dx * m.ux + dy * m.uy, s: -dx * m.uy + dy * m.ux };
  }
  // 到磁鐵剖面（矩形 |z| ≤ b、|s| ≤ a）的距離，內部為 0。
  function gap(m, x, y) {
    const q = local(m, x, y);
    return Math.hypot(Math.max(0, Math.abs(q.z) - m.b), Math.max(0, Math.abs(q.s) - m.a));
  }
  function fieldAt(magnets, x, y) {
    let Bx = 0,
      By = 0,
      inside = -1,
      near = Infinity;
    for (let k = 0; k < magnets.length; k++) {
      const m = magnets[k],
        q = local(m, x, y),
        rho = Math.abs(q.s),
        [Brho, Bz] = cylinderField(m.a, m.b, m.Br, rho, q.z),
        sg = q.s < 0 ? -1 : 1;
      Bx += Bz * m.ux - Brho * sg * m.uy;
      By += Bz * m.uy + Brho * sg * m.ux;
      if (Math.abs(q.z) < m.b && rho < m.a) inside = k;
      near = Math.min(near, gap(m, x, y));
    }
    return { Bx, By, B: Math.hypot(Bx, By), inside, near };
  }
  // 沿 B（dir = +1）或逆 B（−1）以 RK4 追蹤；回到起點即閉合，離開視窗即停止。
  function traceLine(field, magnets, start, dir, onStep) {
    const unit = (x, y) => {
      const f = field(x, y),
        m = Math.hypot(f.Bx, f.By);
      return m > 1e-12 && Number.isFinite(m) ? [(dir * f.Bx) / m, (dir * f.By) / m] : null;
    };
    const stepAt = (x, y) => {
      let d = Infinity;
      for (const m of magnets) d = Math.min(d, gap(m, x, y));
      return Math.max(0.03, Math.min(0.3, 0.04 + 0.1 * d));
    };
    const points = [start.slice()],
      // 走過的格子（0.2 cm）：線不會自交，回到 5 cm 前走過的格子即視為繞回（含非精確閉合的極限環）。
      visited = new Map(),
      cell = (x, y) => Math.round(x / 0.2) + ',' + Math.round(y / 0.2);
    let [x, y] = start,
      length = 0,
      closed = false;
    for (let i = 0; i < 6000 && length < 200; i++) {
      const h = stepAt(x, y),
        a = unit(x, y);
      if (!a) break;
      const b = unit(x + (h * a[0]) / 2, y + (h * a[1]) / 2);
      if (!b) break;
      const c = unit(x + (h * b[0]) / 2, y + (h * b[1]) / 2);
      if (!c) break;
      const d = unit(x + h * c[0], y + h * c[1]);
      if (!d) break;
      const nx = x + (h * (a[0] + 2 * b[0] + 2 * c[0] + d[0])) / 6,
        ny = y + (h * (a[1] + 2 * b[1] + 2 * c[1] + d[1])) / 6;
      if (onStep) onStep(x, y, nx, ny);
      x = nx;
      y = ny;
      length += h;
      points.push([x, y]);
      if (Math.abs(x) > L + 1.5 || Math.abs(y) > L + 1.5) break;
      if (length > 1 && Math.hypot(x - start[0], y - start[1]) < Math.max(h * 0.9, 0.05)) {
        points.push(start.slice());
        closed = true;
        break;
      }
      const key = cell(x, y),
        seen = visited.get(key);
      if (seen === undefined) visited.set(key, length);
      else if (length - seen > 5) {
        closed = true;
        break;
      }
    }
    return { points, closed, length };
  }
  // 只保留轉折或間距夠大的點，減少繪圖線段。
  function simplify(points) {
    if (points.length < 3) return points;
    const out = [points[0]];
    for (let i = 1; i < points.length - 1; i++) {
      const last = out.at(-1),
        p = points[i],
        n = points[i + 1],
        d = Math.hypot(p[0] - last[0], p[1] - last[1]),
        turn =
          Math.abs(
            Math.atan2(n[1] - p[1], n[0] - p[0]) - Math.atan2(p[1] - last[1], p[0] - last[0])
          ) % (2 * Math.PI);
      if (d > 0.4 || (d > 0.06 && Math.min(turn, 2 * Math.PI - turn) > 0.12)) out.push(p);
    }
    out.push(points.at(-1));
    return out;
  }
  // 磁鐵中央剖面（z = 0，|s| < a）上 Bz 的累積通量，用來按等通量間隔放起點。
  function midFlux(field, m, samples = 160) {
    const cum = [0],
      ss = [];
    for (let i = 0; i <= samples; i++) ss.push(-m.a * 0.98 + (1.96 * m.a * i) / samples);
    let prev = null;
    for (let i = 0; i <= samples; i++) {
      const s = ss[i],
        x = m.x - s * m.uy,
        y = m.y + s * m.ux,
        f = field(x, y),
        bz = Math.max(0, f.Bx * m.ux + f.By * m.uy);
      if (prev !== null) cum.push(cum.at(-1) + ((prev + bz) / 2) * (ss[i] - ss[i - 1]));
      prev = bz;
    }
    return { ss, cum, total: cum.at(-1) };
  }
  const REF_FLUX = (() => {
    const ref = { a: SHAPES[0].a, b: SHAPES[0].b, x: 0, y: 0, ux: 1, uy: 0, Br: 1.2 };
    return midFlux((x, y) => fieldAt([ref], x, y), ref).total;
  })();
  function fieldLines(magnets, density) {
    const field = (x, y) => fieldAt(magnets, x, y),
      covered = magnets.map(() => []),
      lines = [];
    // 線穿過某磁鐵中央剖面時記下 s，之後不在那附近重複放起點。
    const record = (x0, y0, x1, y1) => {
      magnets.forEach((m, k) => {
        const p = local(m, x0, y0),
          q = local(m, x1, y1);
        if (p.z < 0 !== q.z < 0) {
          const f = p.z / (p.z - q.z),
            s = p.s + f * (q.s - p.s);
          if (Math.abs(s) < m.a) covered[k].push(s);
        }
      });
    };
    const unitFlux = REF_FLUX / density;
    magnets.forEach((m, k) => {
      const flux = midFlux(field, m),
        n = Math.max(1, Math.round(flux.total / unitFlux));
      if (!(flux.total > 0)) return;
      for (let j = 0; j < n; j++) {
        const target = ((j + 0.5) / n) * flux.total;
        let i = flux.cum.findIndex(c => c >= target);
        if (i < 1) i = 1;
        const w = (target - flux.cum[i - 1]) / (flux.cum[i] - flux.cum[i - 1] || 1),
          s = flux.ss[i - 1] + w * (flux.ss[i] - flux.ss[i - 1]),
          spacing = (2 * m.a) / n;
        if (covered[k].some(c => Math.abs(c - s) < spacing * 0.45)) continue;
        const start = [m.x - s * m.uy, m.y + s * m.ux],
          forward = traceLine(field, magnets, start, 1, record);
        let points = forward.points;
        if (!forward.closed) {
          const back = traceLine(field, magnets, start, -1, record);
          points = back.points.slice(1).reverse().concat(points);
        }
        lines.push({ magnet: k, closed: forward.closed, points: simplify(points) });
      }
    });
    return lines;
  }
  // 決定性的擬亂數，鐵粉位置每次一樣。
  function filingsOf(field) {
    const out = [];
    let seed = 12345;
    const rand = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
    const N = 46,
      h = (2 * L) / N;
    for (let i = 0; i < N; i++)
      for (let j = 0; j < N; j++) {
        const x = -L + (i + rand()) * h,
          y = -L + (j + rand()) * h,
          f = field(x, y);
        if (f.inside >= 0 || f.near < 0.15 || !(f.B > 0)) continue;
        out.push({ x, y, ux: f.Bx / f.B, uy: f.By / f.B, B: f.B });
      }
    return out;
  }
  function gridOf(field, N) {
    const cells = [],
      h = (2 * L) / N;
    for (let i = 0; i < N; i++)
      for (let j = 0; j < N; j++) {
        const x = -L + (i + 0.5) * h,
          y = -L + (j + 0.5) * h,
          f = field(x, y);
        cells.push({ x, y, h, B: f.B, ux: f.B ? f.Bx / f.B : 0, uy: f.B ? f.By / f.B : 0, inside: f.inside });
      }
    return cells;
  }
  const wrap360 = a => ((a % 360) + 360) % 360,
    wrap180 = a => wrap360(a + 180) - 180;
  // 磁針：θ'' = ω₀²(|B|/1 mT) sin(φ − θ) − γθ'，φ 為所在處 B 的方向。
  function needleMotion(B, phi, theta0) {
    const w2 = NEEDLE_RATE ** 2 * Math.min(B * 1e3, NEEDLE_CAP),
      deriv = s => [s[1], w2 * Math.sin(phi - s[0]) - DAMP * s[1]],
      states = [[theta0, 0]],
      steps = Math.round(DURATION / DT);
    let s = states[0],
      settled = null;
    for (let i = 0; i < steps; i++) {
      const k1 = deriv(s),
        k2 = deriv(s.map((v, j) => v + (DT / 2) * k1[j])),
        k3 = deriv(s.map((v, j) => v + (DT / 2) * k2[j])),
        k4 = deriv(s.map((v, j) => v + DT * k3[j]));
      s = s.map((v, j) => v + (DT / 6) * (k1[j] + 2 * k2[j] + 2 * k3[j] + k4[j]));
      states.push(s);
      if (
        settled === null &&
        Math.abs(wrap180(((s[0] - phi) * 180) / Math.PI)) < SETTLE_DEG &&
        Math.abs(s[1]) < 0.05
      )
        settled = (i + 1) * DT;
    }
    return { states, settled };
  }
  // 場景拖曳把手（共用 simulation.dragHandles）：平面 (x, y) ↔ 場景 (x, 0, −y)。
  // 磁針；每個磁鐵的旋轉圓環（N 極外 b + 1.1 cm）與本體（中心及沿軸 ±0.6b）。
  function dragHandlesFor(p, magnets) {
    const ground = { point: [0, 0, 0], normal: [0, 1, 0] },
      handles = [{ hit: [p.compassX, 0.03, -p.compassY], plane: ground, toParams: q => ({ compassX: q[0], compassY: -q[2] }) }];
    for (const m of magnets) {
      const r = m.b + 1.1;
      handles.push(
        {
          hit: [m.x + r * m.ux, 0.02, -(m.y + r * m.uy)],
          plane: ground,
          toParams: q => ({ ['angle' + m.index]: wrap360((Math.atan2(-q[2] - m.y, q[0] - m.x) * 180) / Math.PI) })
        },
        {
          hit: [m.x, 0, -m.y],
          extra: [-0.6, 0.6].map(f => [m.x + f * m.b * m.ux, 0, -(m.y + f * m.b * m.uy)]),
          plane: ground,
          toParams: q => ({ ['x' + m.index]: q[0], ['y' + m.index]: -q[2] })
        }
      );
    }
    return handles;
  }
  const params = [P('count', '磁鐵數量', 1, MAX_MAGNETS, 1, 2)];
  for (let i = 1; i <= MAX_MAGNETS; i++) {
    const d = DEFAULTS[i - 1],
      keep = { preservePlayback: true };
    params.push(
      { ...P('shape' + i, '磁鐵' + i + ' 形狀：0棒狀 1圓餅', 0, 1, 1, d.shape), ...keep },
      { ...P('x' + i, '磁鐵' + i + ' 位置 x', -10, 10, 0.1, d.x, 'cm'), ...keep },
      { ...P('y' + i, '磁鐵' + i + ' 位置 y', -10, 10, 0.1, d.y, 'cm'), ...keep },
      { ...P('angle' + i, '磁鐵' + i + ' N 極方向（由 +x 逆時針）', 0, 355, 5, d.angle, '°'), ...keep },
      { ...P('Br' + i, '磁鐵' + i + ' 磁性強度（剩磁 Br）', 0.1, 1.4, 0.05, d.Br, 'T'), ...keep }
    );
  }
  params[0].preservePlayback = true;
  params.push(
    { ...P('density', '磁力線疏密（1.2 T 棒磁鐵的條數）', 4, 20, 1, 10), preservePlayback: true },
    P('compassX', '磁針位置 x', -11, 11, 0.1, 0, 'cm'),
    P('compassY', '磁針位置 y', -11, 11, 0.1, -5, 'cm'),
    P('needleOffset', '磁針初始偏離 B 的角度（0 = 已對準）', -175, 175, 5, 0, '°'),
    { ...P('style', '畫法：0磁力線 1鐵粉 2磁針陣列', 0, 2, 1, 0), visual: true },
    { ...P('fieldMap', '顯示 |B| 強弱色階', 0, 1, 1, 0), visual: true }
  );
  M.register(
    'magnet-field-lines',
    '磁鐵的磁力線：棒狀與圓餅磁鐵',
    '電磁學',
    'magnet-field-lines',
    params,
    [metric('Bmag', '磁針處 |B|', 'mT'), metric('fieldAngle', 'B 的方向', '°'), metric('needleAngle', '磁針 N 極指向', '°')],
    '∇·B = 0：磁力線為封閉曲線，外部由 N 到 S、磁鐵內部由 S 回到 N · 磁鐵內 B = μ₀(H + M) · 磁針 N 極靜止時沿 B 方向 · 遠處 B ∝ 1/r³（磁偶極）',
    '磁鐵都視為沿軸均勻磁化的圓柱：棒狀長 6 cm、直徑 1.2 cm，圓餅直徑 4 cm、厚 0.8 cm（沿厚度磁化，所以 N、S 在兩個圓面）。磁性強度以剩磁 Br = μ₀M 表示（鐵氧體約 0.4 T、釹鐵硼約 1.2 T）。磁場用 Derby–Olbert 的圓柱磁鐵精確解（等效表面電流），磁鐵內外都直接算出 B，再把多個磁鐵的場向量相加；不考慮磁鐵互相改變磁化、也不算磁鐵之間的力。所有磁鐵的軸都在同一水平面上，磁力線畫在這個對稱平面內（平面上的 B 沒有垂直分量）。磁力線起點按磁鐵中央剖面的等通量間隔排列，條數正比於穿過剖面的通量，所以線越密處 B 越強（只是剖面上的示意）；穿過其他磁鐵的線不重複畫。磁針為只在平面內轉動的小磁針，以 θ″ = ω₀²(|B|/1 mT) sin(φ − θ) − γθ′ 計算（ω₀ = 2π rad/s、γ = 1.2 s⁻¹），只用來顯示方向，不影響磁場。磁針初始方向以「偏離所在處 B 的角度」設定，預設 0（已對準），所以暫停時拖曳磁鐵或磁針，磁針都會直接轉到新的 B 方向；設成非零再播放，可看磁針擺回 B 方向。可直接在 3D 畫面拖曳磁鐵本體移動、拖曳 N 極外的圓環旋轉，也可拖曳磁針。',
    [
      '兩根棒磁鐵 N 對 S 與 N 對 N 時，中間的磁力線有什麼不同？哪裡會出現 |B| ≈ 0 的點？',
      '同樣的剩磁，棒狀換成圓餅，相同距離外的磁場變強還是變弱？從穿出的磁力線條數判斷。',
      '把磁針初始偏離設為 60°，分別放在磁力線很密與很疏的地方播放，擺動快慢有什麼不同？為什麼？',
      '磁力線在磁鐵內部是由 S 指向 N。這和電力線從正電荷出發、終止於負電荷有什麼不同？'
    ],
    p => {
      const magnets = magnetsFrom(p),
        field = (x, y) => fieldAt(magnets, x, y),
        lines = fieldLines(magnets, p.density),
        here = field(p.compassX, p.compassY),
        phi = Math.atan2(here.By, here.Bx),
        // 初始方向以「偏離所在處 B」設定：預設 0，暫停時拖曳磁鐵或磁針，磁針都對準新的 B。
        theta0 = phi + (p.needleOffset * Math.PI) / 180,
        run = needleMotion(here.B, phi, theta0),
        fieldAngle = wrap360((phi * 180) / Math.PI);
      const state = t => {
        const f = Math.min(run.states.length - 1, t / DT),
          i = Math.min(run.states.length - 2, Math.floor(f)),
          w = f - i;
        return run.states[i].map((v, j) => v + w * (run.states[i + 1][j] - v));
      };
      const events = [];
      if (run.settled !== null && Math.abs(p.needleOffset) >= SETTLE_DEG) events.push({ t: run.settled, label: '磁針靜止：N 極沿 B 方向' });
      return trajectory(
        DURATION,
        t => {
          const s = state(t),
            needle = wrap360((s[0] * 180) / Math.PI);
          return {
            x: p.compassX,
            y: 0,
            z: -p.compassY,
            Bmag: here.B * 1e3,
            Bx: here.Bx * 1e3,
            By: here.By * 1e3,
            fieldAngle,
            needleAngle: needle,
            deviation: wrap180(needle - fieldAngle),
            omega: s[1],
            theta: s[0]
          };
        },
        {
          magnets,
          field,
          lines,
          filings: filingsOf(field),
          grid: gridOf(field, 40),
          arrows: gridOf(field, 13),
          compass: { x: p.compassX, y: p.compassY, inside: here.inside, B: here.B },
          dragHandles: dragHandlesFor(p, magnets),
          L,
          events,
          schematic: true,
          hidePrimary: true,
          hideGrid: () => true,
          hideFloor: true,
          bounds: { min: [-13.5, -1, -13.5], max: [13.5, 3, 13.5] },
          endLabel: run.settled !== null ? '磁針已對準 B' : '觀察時間結束'
        }
      );
    },
    'models/magnet-field-lines.js'
  );
  const def = M.defs.at(-1);
  def.initialView = { yaw: 0, pitch: 1.05 };
  def.plotMetrics = [
    metric('needleAngle', '磁針 N 極指向', '°'),
    metric('fieldAngle', 'B 的方向', '°'),
    metric('deviation', '磁針與 B 的夾角', '°'),
    metric('Bmag', '磁針處 |B|', 'mT')
  ];
  M.MagnetField = {
    SHAPES,
    DEFAULTS,
    L,
    DT,
    DURATION,
    NEEDLE_RATE,
    DAMP,
    REF_FLUX,
    cel,
    cylinderField,
    magnetsFrom,
    fieldAt,
    traceLine,
    fieldLines,
    midFlux,
    needleMotion
  };
})(typeof module !== 'undefined' && module.exports ? require('../mechanics-models.js') : globalThis.Mechanics);
