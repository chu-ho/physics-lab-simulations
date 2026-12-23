'use strict';
// 站在平台上拉繩：用虛線框住「人＋平台」，數有幾段繩子穿過框線往上拉。
function drawSelfPull(s) {
  const main = params.mode === 0,
    top = 5.3,
    r = 0.3,
    z = 0.25,
    floor = s.platformY,
    feet = floor + 0.15,
    at = kitFrame([0, 0, 0]),
    wx = main ? -0.7 : 0.3,
    size = 1.0,
    px = main ? 0.02 : 1.0,
    rope = '#b78732';
  kitSlab([-2.6, 2.6], [-1.2, 1.2], 0, '#c3c9c4', '#8b979a');
  kitRuler([-2.45, 0, 0.9], 'y', 0, 2, 0.5, { width: 0.3 });
  for (const x of [-1.9, 1.9]) kitBlock(at, [x - 0.09, x + 0.09], [0, top + 0.35], [-0.75, -0.57], kitPalette.steel);
  kitBlock(at, [-2.05, 2.05], [top, top + 0.35], [-0.85, 0.5], kitPalette.steel);
  kitFlush();
  kitBlock(at, [-1.3, 1.3], [floor - 0.15, feet], [-0.7, 0.7], kitPalette.wood);
  kitFlush();
  const spin = (main ? -1 : 1) * (s.h / r);
  if (main) {
    kitCylinder([wx, feet, z - 0.2], [wx, s.pulleyY, z - 0.2], 0.05, kitPalette.dark, { sides: 8 });
    segment([wx - r, top, z], [wx - r, s.pulleyY, z], rope, 3.4);
  } else {
    kitCylinder([wx, s.pulleyY, z - 0.2], [wx, top, z - 0.2], 0.05, kitPalette.dark, { sides: 8 });
    segment([wx - r, feet, z], [wx - r, s.pulleyY, z], rope, 3.4);
  }
  kitPulley([wx, s.pulleyY, z], r * 0.93, spin, { width: 0.12, color: '#c9772f' });
  kitArc([wx, s.pulleyY, z + 0.1], r, main ? Math.PI : 0, main ? TAU : Math.PI, rope, 3.4);
  const hand = [wx + r, s.ropeEndY, z];
  segment([wx + r, s.pulleyY, z], hand, rope, 3.4);
  const shoulder = feet + 1.32 * size,
    grip = [hand[0], Math.max(hand[1] - 0.7, Math.min(hand[1], shoulder + 0.36)), z];
  // 手握在肩膀上方的繩段；繩尾的紅結標示拉出的長度
  kitPerson([px, feet, 0], { size, hands: [[grip[0], grip[1] - 0.12, z - 0.05], grip] });
  sphere(hand, 0.07, '#a8291f');
  // 系統外框
  const box = [
    [-1.5, feet - 0.42],
    [1.5, feet - 0.42],
    [1.5, feet + 2.0],
    [-1.5, feet + 2.0]
  ];
  kitLine(
    [...box, box[0]].map(([x, y]) => [x, y, 0.8]),
    '#7443ad',
    2,
    true
  );
  label([0.75, feet + 2.0, 0.8], '系統：人＋平台', '#7443ad', 11);
  const T = params.pull,
    segments = main
      ? [[wx - r, 0]]
      : [
          [wx - r, 0],
          [wx + r, 0]
        ],
    k = Math.min(1.4, 0.4 + T / 900);
  for (const [x] of segments)
    if (T > 0) arrow([x, feet + 2.0, z + 0.1], [x, feet + 2.0 + k, z + 0.1], '#a76d33', T.toFixed(0) + ' N');
  if ($('forces').checked) {
    const q = 0.0015;
    arrow([px, shoulder, 0.75], [px, shoulder + s.personRopeForce * q, 0.75], '#a76d33', '繩對人');
    arrow([-1.1, floor, 0.75], [-1.1, floor + s.platformRopeForce * q, 0.75], '#36877a', '繩對平台');
  }
  const W = (params.m + params.platformMass) * 9.81,
    up = (main ? 1 : 2) * T,
    f = v => v.toFixed(0) + ' N';
  kitBars([3.2, 0.2, -0.5], 6.8, 4.7, {
    title: '系統受到的外力：' + (main ? '一' : '兩') + '段繩子穿過框線',
    max: Math.max(W, up) * 1.02,
    rows: [
      { name: '繩子往上', value: up, color: '#c98a35', text: f(up) },
      { name: '地面往上', value: s.groundN, color: '#267b69', text: f(s.groundN) },
      { name: '總重量', value: W, color: '#a44e62', text: f(W) }
    ],
    marks: [{ value: W, color: '#a44e62' }],
    caption: !s.contactValid
      ? '人會先離開平台，這個模型不適用'
      : s.groundN > 0
        ? '還差一點：手要拉超過 ' + s.threshold.toFixed(0) + ' N 才會離地'
        : '手拉 ' + T + ' N > ' + s.threshold.toFixed(0) + ' N：離地，a = ' + s.ay.toFixed(2) + ' m/s²'
  });
}
