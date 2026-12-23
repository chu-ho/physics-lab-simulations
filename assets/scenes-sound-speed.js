'use strict';
// 兩人各站一座山頭：量距離、量時間，就得到聲速；氣溫越高，聲音跑得越快。
function drawSoundSpeed(s) {
  const sim = simulation,
    D = sim.half,
    y = 3.1,
    map = x => -D + (2 * D * x) / params.distance;
  kitSlab([-D - 1.8, D + 1.8], [-1.7, 1.7], 0, '#cfdccb', '#8fa38c');
  for (const x of [-D, D]) {
    kitCylinder([x, 0, 0], [x, 2.3, 0], 1.55, x < 0 ? '#8fae93' : '#86a591', { r2: 0.5, sides: 9 });
    kitPerson([x, 2.3, 0], {
      size: 0.5,
      yaw: x < 0 ? 0 : Math.PI,
      color: x < 0 ? kitPalette.brass : '#8d5aa8',
      arms: 0.9
    });
  }
  if (s.sourceEnvelope > 0) label([-D, 4.25, 0], '小明：發聲中', '#8a6a35', 12);
  else label([-D, 4.25, 0], '小明', '#8a6a35', 12);
  if (params.path) segment([-D, y, 0], [D, y, 0], '#7f9a94', 1.4, true);
  const tail = Math.max(0, s.packetTailDistance),
    head = Math.min(params.distance, s.wavefrontDistance);
  if (t >= sim.emitTime && head > tail)
    kitCylinder([map(tail), y, 0], [map(head), y, 0], 0.3, '#5fb0b8', { sides: 16 });
  if (params.fronts && t >= sim.emitTime)
    for (const [d, color, name] of [
      [s.wavefrontDistance, '#2f7f92', '前緣'],
      [s.packetTailDistance, '#b3842f', '後緣']
    ]) {
      if (d < 0 || d > params.distance || (name === '後緣' && t < sim.emitTime + params.pulse)) continue;
      kitCurve(a => [map(d), y + 0.5 * Math.cos(a), 0.5 * Math.sin(a)], 0, TAU, color, 2.6, false, 30);
      label([map(d), y - 0.9, 0], name, color, 11);
    }
  const passed = Math.max(0, Math.min(sim.travelTime, t - sim.emitTime));
  kitGauge([D, 5, 0], 0.55, passed / sim.travelTime, passed.toFixed(3) + ' s');
  label(
    [D, 5.75, 0],
    s.receiverEnvelope > 0 ? '姊姊的碼錶：聽到了' : s.frontArrived ? '姊姊的碼錶：已停' : '姊姊的碼錶',
    '#7443ad',
    12
  );
  kitThermometer([0, 0.25, 0.9], 1.5, (params.temperature + 30) / 80, params.temperature + ' °C');
  kitDimension([-D, 0.1, 1.55], [D, 0.1, 1.55], [0, 0.15, 0], params.distance + ' m');
  kitGraph([-3.6, 6.2, -0.4], 7.2, 3, {
    title: '聲速隨氣溫升高',
    x: [-30, 50],
    y: [300, 365],
    xLabel: '°C',
    yLabel: '聲速 (m/s)',
    curves: [{ f: v => Mechanics.Acoustics.soundSpeed(v), color: '#3f7fb5' }],
    dots: [{ x: params.temperature, y: s.soundSpeed }],
    caption: params.distance + ' m ÷ ' + sim.travelTime.toFixed(3) + ' s ＝ ' + s.soundSpeed.toFixed(1) + ' m/s'
  });
}
