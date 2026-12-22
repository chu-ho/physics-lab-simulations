'use strict';
// 兩導體球：軸截面上的電力線、等位線、表面電荷密度短棒、導線與沿軸掃描的探針；1 cm = 0.25 格。
function drawConductorSpheres(s) {
  const p = params,
    sim = simulation,
    k = 25, // m → 格
    at3 = (x, y, z = 0) => [k * x, k * y, z],
    [S1, S2] = sim.sys.spheres;
  // 目前時刻的電荷（瞬間模式隨時間改變）
  const now = sim.chargesAt(t);
  // 等位線與電力線（以最終狀態繪製）
  if (p.equipotential)
    for (const seg of sim.contours)
      segment(at3(...seg.a, -0.02), at3(...seg.b, -0.02), seg.level > 0 ? '#c67b85' : '#6b9ab9', 0.8);
  if (p.fieldLines)
    for (const line of sim.lines) {
      const pts = line.points;
      for (let i = 1; i < pts.length; i++) segment(at3(...pts[i - 1], -0.01), at3(...pts[i], -0.01), '#b18e4e', 1);
      if (pts.length > 20) {
        const m = Math.floor(pts.length * 0.35),
          a = at3(...pts[m]),
          b = at3(...pts[m + 3]);
        line.dir > 0 ? arrow(a, b, '#b18e4e', '') : arrow(b, a, '#b18e4e', '');
      }
    }
  // 導體球（顏色依電位正負）與導線
  const tint = V => (V > 1e-6 ? '#d79a8f' : V < -1e-6 ? '#8fb2d4' : '#b9c3c7');
  sphere(at3(S1.c, 0), k * S1.R, tint(now.V[0]));
  sphere(at3(S2.c, 0), k * S2.R, tint(now.V[1]));
  const connected = p.mode === 1 || (p.mode === 2 && t > 1);
  if (connected || p.mode === 2) {
    const top = Math.max(S1.R, S2.R) * k + 0.8;
    const wire = [at3(S1.c, S1.R * 0.95), [k * S1.c, top, 0], [k * S2.c, top, 0], at3(S2.c, S2.R * 0.95)];
    for (let i = 1; i < wire.length; i++)
      segment(wire[i - 1], wire[i], connected ? '#5b4a35' : '#c2b8a8', connected ? 2 : 1.2, !connected);
    label([0, top + 0.35, 0], connected ? '細導線（已接上）' : '導線（尚未接上）', '#5b4a35', 11);
    if (p.mode === 2 && Math.abs(s.current) > 1e-3) {
      const dir = s.current > 0 ? 1 : -1;
      arrow([-0.5 * dir, top, 0.05], [0.5 * dir, top, 0.05], '#a8291f', '正電荷流向');
    }
  }
  // 表面電荷密度：沿球面法向的短棒，長度 ∝ σ（同一比例尺）
  if (p.sigmaBars) {
    const maxSigma = Math.max(1e-15, ...sim.sigmaProfile.flat().map(Math.abs)),
      scaleNow = 0.5 / maxSigma;
    [S1, S2].forEach((S, j) => {
      for (let n = 0; n < 36; n++) {
        const th = (2 * Math.PI * n) / 36,
          sg = Mechanics.ConductorSpheres.sigma(sim.sys, now.charges, j, th),
          base = at3(S.c + S.R * Math.cos(th), S.R * Math.sin(th), 0.02),
          len = sg * scaleNow;
        segment(
          base,
          [base[0] + Math.abs(len) * Math.cos(th), base[1] + Math.abs(len) * Math.sin(th), 0.02],
          sg > 0 ? '#c94a4a' : '#3f73b8',
          2.2
        );
      }
    });
  }
  // 標籤
  label(
    at3(S1.c, -S1.R - 0.012),
    '球 1：Q = ' + s.Q1.toFixed(2) + ' nC · V = ' + s.V1.toFixed(0) + ' V',
    '#4a3a3a',
    11
  );
  label(at3(S2.c, -S2.R - 0.03), '球 2：Q = ' + s.Q2.toFixed(2) + ' nC · V = ' + s.V2.toFixed(0) + ' V', '#3a3f4a', 11);
  label(at3(S1.c, 0), 'E = 0', '#5b6a70', 11);
  if (S2.R * k > 0.35) label(at3(S2.c, 0), 'E = 0', '#5b6a70', 10);
  // 探針（沿 x 軸）
  if (p.mode !== 2) {
    const probe = at3(s.probeX / 100, 0, 0.3);
    sphere(probe, 0.09, '#d0782f');
    label(
      [probe[0], -k * Math.max(S1.R, S2.R) - 0.9, probe[2]],
      '探針 V = ' +
        s.probeV.toFixed(0) +
        ' V' +
        (s.inside ? '（導體內，E = 0）' : ' · E = ' + s.probeE.toFixed(1) + ' kV/m'),
      '#9a5a1f',
      11
    );
  }
  const ratio = sim.sigmaProfile.map(list => list.reduce((a, b) => a + b, 0) / list.length);
  label(
    [0, -sim.half * 17.5 - 0.3, 0],
    (p.mode === 0 ? '斷開：球 2 淨電荷 0，近側感應負電、遠側正電' : '相連：V₁ = V₂') +
      ' · 平均 σ₁ : σ₂ = ' +
      (Math.abs(ratio[1]) > 1e-15 ? (ratio[0] / ratio[1]).toFixed(2) : '—') +
      ' · 紅棒正電、藍棒負電',
    '#365464',
    11
  );
}
