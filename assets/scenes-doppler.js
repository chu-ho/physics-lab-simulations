'use strict';
// 聲源往前追著自己發出的波：前方波面擠在一起（音調高），後方拉開（音調低）。
function drawDoppler(s) {
  const sim = simulation,
    source = sim.map(s.sourceX, 0),
    observer = point(s),
    edge = sim.sceneZLimit,
    y = 2,
    lane = z =>
      polygon(
        [
          [-5.8, y - 0.02, z - 0.32],
          [5.8, y - 0.02, z - 0.32],
          [5.8, y - 0.02, z + 0.32],
          [-5.8, y - 0.02, z + 0.32]
        ],
        '#aeb9b9',
        '#8d9a9b'
      );
  kitSlab([-5.8, 5.8], [-edge, edge], y - 0.03, '#d9e4da', '#8fa38c');
  lane(source[2]);
  lane(observer[2]);
  kitFlush();
  const dt = sim.waveCycles / params.frequency,
    last = Math.floor(t / dt);
  if (params.fronts)
    for (let j = 0; j <= last; j++) {
      const q = sim.wavefront(j * dt, t);
      let run = [];
      for (let i = 0; i <= 97; i++) {
        const a = (i * TAU) / 96,
          p = sim.map(q.x + q.radius * Math.cos(a), q.radius * Math.sin(a));
        if (i < 97 && Math.abs(p[0]) <= 5.8 && Math.abs(p[2]) <= edge) run.push(p);
        else {
          kitLine(run, '#a8642c', 1.8);
          run = [];
        }
      }
    }
  kitFlush();
  // 前後兩側相鄰波面的間距
  if (params.fronts && last >= 3)
    for (const [side, value, color] of [
      [1, s.lambdaAhead, '#7443ad'],
      [-1, s.lambdaBehind, '#2f7f63']
    ]) {
      const [a, b] = [last - 2, last - 3].map(j => {
        const q = sim.wavefront(j * dt, t);
        return sim.map(q.x + side * q.radius, 0);
      });
      if (Math.abs(b[0]) < 5.8) kitDimension([a[0], y + 0.05, a[2]], [b[0], y + 0.05, b[2]], [0, 0, 0.3], '', color);
      if (Math.abs(b[0]) < 5.8)
        label([(a[0] + b[0]) / 2, y + 0.3, a[2]], 'λ ' + value.toFixed(2) + ' m', color, 11, true);
    }
  const turn = v => (v < 0 ? Math.PI : 0);
  kitCar([source[0], y, source[2]], { size: 0.27, yaw: turn(params.sourceV), color: '#f4f4ee' });
  sphere([source[0], y + 0.46, source[2]], 0.08, Math.floor(t * 6) % 2 ? '#c8332a' : '#3f7fb5');
  label([source[0], y + 0.75, source[2]], '救護車 ' + params.sourceV + ' m/s', '#a8432f', 12);
  if (params.observerV)
    kitCar([observer[0], y, observer[2]], { size: 0.24, yaw: turn(params.observerV), color: kitPalette.blue });
  else kitPerson([observer[0], y, observer[2]], { size: 0.45 });
  label([observer[0], y + 0.85, observer[2]], '聽者 ' + params.observerV + ' m/s', '#2f6590', 12);
  if (params.wind) {
    const q = Math.sign(params.wind);
    arrow([-4.6 - 0.6 * q, y + 0.5, edge - 0.6], [-4.6 + 0.6 * q, y + 0.5, edge - 0.6], '#4f8f9c', '風');
  }
  if (params.analysis && s.heard) {
    const a = sim.map(s.convectedCenterX, 0);
    sphere(a, 0.09, '#7443ad');
    segment(a, observer, '#7443ad', 2, true);
    label([a[0], y + 0.4, a[2]], '現在聽到的聲音，' + s.propagationDelay.toFixed(2) + ' s 前從這裡發出', '#7443ad', 11);
  }
  const f = params.frequency,
    got = s.observedFrequency,
    diff = got - f;
  kitBars([-4.6, y + 0.5, -edge - 0.1], 9.2, 2.9, {
    title: '發出的頻率與聽到的頻率',
    max: 1.15 * Math.max(f, s.theoreticalFrequency),
    rows: [
      { name: '救護車發出', value: f, color: '#c8543f', text: f + ' Hz' },
      { name: '聽者聽到', value: got, color: '#3f7fb5', text: s.heard ? got.toFixed(0) + ' Hz' : '還沒傳到' }
    ],
    marks: [{ value: f, color: '#24424d' }],
    caption: s.heard
      ? Math.abs(diff) < 0.5
        ? '音調不變'
        : diff > 0
          ? '兩者靠近：音調變高 ' + diff.toFixed(0) + ' Hz'
          : '兩者遠離：音調變低 ' + (-diff).toFixed(0) + ' Hz'
      : '第一個波面還在路上（每 ' + sim.waveCycles + ' 個週期畫一圈）'
  });
}
