'use strict';
// 偏振片只留下沿自己軸向的那部分振動，並把光轉成自己的方向；夾角越大，留下的越少。
function drawOpticalPolarizers(s) {
  const p = params,
    y0 = 2,
    dirOf = deg => [Math.cos((deg * Math.PI) / 180), Math.sin((deg * Math.PI) / 180)],
    plate = (x, deg, color, name) => {
      const [cy, cz] = dirOf(deg),
        rim = Array.from({ length: 36 }, (_, i) => [
          x,
          y0 + 1.05 * Math.cos((i * TAU) / 36),
          1.05 * Math.sin((i * TAU) / 36)
        ]);
      kitPost(x, 0, y0 - 1.05);
      kitGroup(
        [x, y0, 0],
        () => {
          polygon(rim, 'rgba(120,138,146,.45)', color);
          for (let i = -4; i <= 4; i++) {
            const u = 0.21 * i,
              l = Math.sqrt(0.95 ** 2 - u * u);
            segment(
              [x, y0 - u * cz - l * cy, u * cy - l * cz],
              [x, y0 - u * cz + l * cy, u * cy + l * cz],
              i ? 'rgba(60,78,86,.55)' : color,
              i ? 1 : 4.5
            );
          }
          kitLine([...rim, rim[0]], color, 5);
        },
        true
      );
      segment([x, y0 + 1.12 * cy, 1.12 * cz], [x, y0 + 1.35 * cy, 1.35 * cz], color, 4);
      label([x, y0 + 1.62, 0], name + ' ' + deg.toFixed(0) + '°', color, 13);
    },
    wave = (a, b, deg, power) => {
      if (power < 1e-6) return;
      const [cy, cz] = dirOf(deg),
        A = 0.62 * Math.sqrt(power / 100),
        n = Math.max(12, Math.round(26 * (b - a)));
      segment([a, y0, 0], [b, y0, 0], 'rgba(201,138,30,.55)', 1.4);
      const pts = Array.from({ length: n + 1 }, (_, i) => {
        const x = a + ((b - a) * i) / n,
          u = A * Math.sin(TAU * (x / 0.75 - 0.5 * t));
        return [x, y0 + u * cy, u * cz];
      });
      kitLine(pts, '#d0601e', 2.6);
      for (let i = 0; i <= n; i += 3) segment([pts[i][0], y0, 0], pts[i], 'rgba(208,96,30,.5)', 1);
    };
  kitSource([-4.6, y0, 0], { size: 0.9, height: 0.42 });
  kitPost(-5.05, 0, y0 - 0.42);
  if (p.input) wave(-4.6, -2.6, p.inputAngle, 100);
  else {
    segment([-4.6, y0, 0], [-2.6, y0, 0], 'rgba(201,138,30,.55)', 1.4);
    for (let k = 0; k < 6; k++) {
      const x = -4.45 + 0.32 * k;
      for (let j = 0; j < 4; j++) {
        const [cy, cz] = dirOf(45 * j),
          u = 0.44;
        segment([x, y0 - u * cy, -u * cz], [x, y0 + u * cy, u * cz], '#d0601e', 1.6);
      }
    }
  }
  wave(-2.6, p.middle ? 0 : 2.6, 0, s.afterFirst);
  if (p.middle) wave(0, 2.6, p.middleAngle, s.beforeAnalyzer);
  wave(2.6, 4.6, s.analyzerAngle, s.output);
  plate(-2.6, 0, '#3f6f9a', '首片');
  if (p.middle) plate(0, p.middleAngle, '#2f8a5f', '中片');
  plate(2.6, s.analyzerAngle, '#8f4f8f', '末片');
  kitPost(4.75, 0, y0 - 0.5);
  kitCylinder([4.6, y0, 0], [4.95, y0, 0], 0.5, '#33424a', {
    sides: 22,
    capColor: kitShade('#33424a', 1 + 0.9 * Math.sqrt(s.output / 100))
  });
  label([4.75, y0 + 0.72, 0], '光度計 ' + s.output.toFixed(1) + '%', '#24424d', 13);
  label([-4.9, y0 + 0.72, 0], p.input ? '偏振光 ' + p.inputAngle + '°' : '一般燈光', '#24424d', 12);
  const rows = [
    { name: '首片之後', value: s.afterFirst, color: '#3f6f9a', text: s.afterFirst.toFixed(1) + '%' },
    ...(p.middle
      ? [{ name: '中片之後', value: s.beforeAnalyzer, color: '#2f8a5f', text: s.beforeAnalyzer.toFixed(1) + '%' }]
      : []),
    { name: '末片之後', value: s.output, color: '#8f4f8f', text: s.output.toFixed(1) + '%' }
  ];
  const cross = Math.abs(s.analyzerAngle - (p.middle ? p.middleAngle : 0));
  kitBars([-2.4, 4.1, -1], 4.8, 2.1, {
    title: '剩下多少光？（入射 100%）',
    max: 100,
    rows,
    caption:
      '最後兩片夾 ' + cross.toFixed(0) + '°：再留 ' + (100 * Math.cos((cross * Math.PI) / 180) ** 2).toFixed(0) + '%'
  });
}
