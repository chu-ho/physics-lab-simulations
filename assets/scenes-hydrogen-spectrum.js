'use strict';
// 能階圖、氫氣管與下方光譜同步：能階差越大，光子能量越高、波長越短。
function drawHydrogenSpectrum(s) {
  const p = params,
    absorb = p.absorption > 0,
    color = kitLightColor(s.wavelength),
    Y = n => 1.9 + 3.9 * (1 - 1 / n ** 2),
    jump = Math.max(0, Math.min(1, (t - 2.7) / 0.6)),
    from = absorb ? p.lower : s.upper,
    to = absorb ? s.upper : p.lower,
    level = Y(from) + (Y(to) - Y(from)) * jump * jump * (3 - 2 * jump),
    nmAt = (a, b) => 1239.841984 / (13.605693 * (1 / a ** 2 - 1 / b ** 2)),
    X = nm => -4.7 + (9.4 * Math.log(nm / 85)) / Math.log(4600 / 85);
  kitBoard([-4.8, 1.45, -0.6], 5.2, 4.75, '氫原子能階', at => {
    const V = n => (Y(n) - 1.45) / 4.75;
    for (let n = 1; n <= 9; n++) {
      const live = n === p.lower || n === s.upper;
      kitLine([at(0.17, V(n)), at(0.74, V(n))], live ? '#24424d' : '#a9b7ba', live ? 2.8 : 1.3);
      if (n < 4 || live) {
        label(at(0.09, V(n) - 0.025), 'n = ' + n, live ? '#24424d' : '#75868c', 11, n > 3 && 'fixed');
        label(
          at(0.87, V(n) - 0.025),
          (-13.605693 / n ** 2).toFixed(2) + ' eV',
          live ? '#24424d' : '#75868c',
          11,
          n > 3 && 'fixed'
        );
      }
    }
    arrow(at(0.56, V(from)), at(0.56, V(to)), color, '');
    label(at(0.655, (V(from) + V(to)) / 2), s.delta.toFixed(2) + ' eV', '#24424d', 11);
    kitDot(at(0.38, (level - 1.45) / 4.75), 0.12, '#3f74ad', '#ffffff');
  });
  // 氫氣放電管（吸收時由右側白光照射）
  const tube = [2.7, 3.9, 0];
  kitGlow(tube, 1.5, absorb ? '170,190,205' : '214,120,170', absorb ? 0.25 : 0.55);
  kitGroup(tube, () => {
    kitCylinder([2.7, 2.6, 0], [2.7, 5.2, 0], 0.2, absorb ? '#c8d5da' : '#e59ac0', { sides: 14 });
    for (const y of [2.3, 5.2]) kitCylinder([2.7, y, 0], [2.7, y + 0.35, 0], 0.32, kitPalette.dark, { sides: 14 });
  });
  label([2.7, 5.85, 0], absorb ? '低溫氫氣' : '氫氣放電管', '#24424d', 12);
  // 光子：發射在躍遷後離開，吸收在躍遷前抵達。
  const f = absorb ? t / 2.7 : (t - 3.2) / 2.6;
  if (f > 0 && f < 1)
    kitPhoton(
      absorb ? [5 - 2.1 * f, 3.9, 0] : [2.95 + 2.1 * f, 3.9, 0],
      absorb ? [-1, 0, 0] : [1, 0, 0],
      0.95,
      color,
      Math.max(2, Math.min(9, Math.round(2600 / s.wavelength + 2))),
      0.17
    );
  label([4.15, 4.45, 0], (absorb ? '吸收 ' : '發射 ') + s.wavelength.toFixed(1) + ' nm', '#24424d', 13);
  label([4.15, 3.2, 0], s.wavelength < 380 ? '紫外光' : s.wavelength > 750 ? '紅外光' : '可見光', '#4b4668', 12);
  // 光譜：發射為暗底亮線，吸收為連續光譜中的暗線。
  kitBoard([-4.8, -0.75, 0], 9.6, 1.75, absorb ? '吸收光譜：連續光中少了幾條' : '發射光譜：只有特定波長', at => {
    const U = nm => (X(nm) + 4.8) / 9.6,
      low = 0.36,
      high = 0.92,
      strip = (a, b, c) => polygon([at(a, low), at(b, low), at(b, high), at(a, high)], c, c);
    strip(0.01, 0.99, absorb ? '#9b8d96' : '#20272b');
    for (let nm = 380; nm < 750; nm += 10) strip(U(nm), U(nm + 10), kitLightColor(nm + 5) + (absorb ? '' : '30'));
    for (let a = 1; a <= 4; a++)
      for (let b = a + 1; b <= a + 5; b++) {
        const nm = nmAt(a, b),
          live = a === p.lower,
          now = live && b === s.upper,
          line = absorb ? '#15191b' : nm < 380 ? '#b79bff' : nm > 750 ? '#ff8d74' : kitLightColor(nm);
        if (live) kitLine([at(U(nm), low), at(U(nm), high)], line, now ? 4.5 : 1.6);
      }
    label(at(U(s.wavelength), 0.93), '▼', '#c6463a', 13);
    for (const nm of [100, 200, 380, 750, 2000, 4000])
      label(at(U(nm), 0.1), nm + (nm === 4000 ? ' nm' : ''), '#33464f', 10, true);
  });
}
