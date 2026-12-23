'use strict';
// 固體晶格：溫度越高，每顆原子在格點附近晃得越快、越遠；平均動能和溫度成正比。
function drawThermalLattice(s) {
  const at = s.atoms.map(point),
    idx = (i, j, k) => i + 4 * j + 16 * k;
  for (let k = 0; k < 4; k++)
    for (let j = 0; j < 4; j++)
      for (let i = 0; i < 4; i++)
        for (const n of [i < 3 && idx(i + 1, j, k), j < 3 && idx(i, j + 1, k), k < 3 && idx(i, j, k + 1)])
          if (n) segment(at[idx(i, j, k)], at[n], '#7f929a', 1.6);
  s.atoms.forEach((a, i) => {
    const v = Math.hypot(a.vx, a.vy, a.vz);
    sphere(at[i], 0.05, i ? kitHeat(v / 1100) : '#7443ad');
    if (params.sites) {
      const site = simulation.sites[i].map(q => q * simulation.displayScale);
      segment(site, at[i], '#7443ad', 1.6);
      sphere(site, 0.012, '#2f3a40');
    }
  });
  const a = s.atoms[0],
    pos = at[0];
  if ($('vectors').checked && s.rmsSpeed > 0) {
    const k = 0.15 / s.rmsSpeed;
    arrow(pos, [pos[0] + a.vx * k, pos[1] + a.vy * k, pos[2] + a.vz * k], quantityColors.velocity, 'v₀');
  }
  if ($('forces').checked && params.T > 0) {
    const k = 0.15 / Math.sqrt(3 * params.k * 1.380649e-23 * params.T);
    arrow(pos, [pos[0] + a.fx * k, pos[1] + a.fy * k, pos[2] + a.fz * k], '#946cb0', 'F₀');
  }
  kitDimension([-0.45, 0, 0.62], [-0.15, 0, 0.62], [0, 0.04, 0], '0.3 nm');
  kitThermometer([0.75, 0.08, 0.2], 1.05, params.T / 1000, params.T + ' K');
  kitGraph([1, 0, -0.1], 1.9, 1.25, {
    title: '每顆原子的平均動能—溫度圖',
    x: [0, 1000],
    y: [0, 140],
    xLabel: 'T (K)',
    yLabel: 'K (meV)',
    curves: [
      { f: q => 1.5 * 0.08617333 * q, color: '#3f7fb5' },
      { f: q => 1.5 * 0.08617333 * q, to: params.T, fill: '#3f7fb522' }
    ],
    dots: [{ x: params.T, y: s.meanKineticMeV, r: 0.035 }],
    caption: '均方根速率 ' + s.rmsSpeed.toFixed(0) + ' m/s，均方根偏移 ' + s.rmsDisplacementPm.toFixed(1) + ' pm'
  });
}
