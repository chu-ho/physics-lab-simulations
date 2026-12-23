(function (M) {
  'use strict';
  const { P, M: metric, trajectory } = M.helpers;
  function rainbowRay(n, b, order, R = 1.5) {
    const G = M.WaterOptics,
      F = M.Fresnel.calculate,
      center = [0, 0, 0],
      start = [-3 * R, b * R, 0],
      initial = [1, 0, 0],
      entry = G.sphereHit(start, initial, center, R),
      i = Math.acos(Math.max(-1, Math.min(1, -entry.normal[0]))),
      inc = F(1, n, (i * 180) / Math.PI),
      inside = G.bend(initial, entry.normal, 1, n);
    let dir = inside.direction,
      origin = entry.point.map((v, j) => v + dir[j] * 1e-6),
      sPower = inc.Ts,
      pPower = inc.Tp,
      points = [start, entry.point],
      reflections = [];
    for (let k = 0; k < order; k++) {
      const hit = G.sphereHit(origin, dir, center, R),
        cos = dir.reduce((v, x, j) => v + x * hit.normal[j], 0),
        angle = Math.acos(Math.max(-1, Math.min(1, cos))),
        c = F(n, 1, (angle * 180) / Math.PI);
      sPower *= c.Rs;
      pPower *= c.Rp;
      points.push(hit.point);
      reflections.push({ point: hit.point, angle, Rs: c.Rs, Rp: c.Rp, tir: c.tir });
      dir = dir.map((v, j) => v - 2 * cos * hit.normal[j]);
      origin = hit.point.map((v, j) => v + dir[j] * 1e-6);
    }
    const exit = G.sphereHit(origin, dir, center, R),
      cos = dir.reduce((v, x, j) => v + x * exit.normal[j], 0),
      angle = Math.acos(Math.max(-1, Math.min(1, cos))),
      c = F(n, 1, (angle * 180) / Math.PI),
      out = G.bend(dir, exit.normal, n, 1);
    sPower *= c.Ts;
    pPower *= c.Tp;
    points.push(exit.point);
    points.push(exit.point.map((v, j) => v + out.direction[j] * 2 * R));
    return {
      points,
      reflections,
      outgoing: out.direction,
      angle: Math.acos(Math.max(-1, Math.min(1, -out.direction[0]))),
      power: (sPower + pPower) / 2,
      sPower,
      pPower
    };
  }
  function stationary(n, order) {
    const cos2 = (n * n - 1) / (order * (order + 2)),
      i = Math.acos(Math.sqrt(cos2)),
      r = Math.asin(Math.sin(i) / n),
      D = order * Math.PI + 2 * i - 2 * (order + 1) * r;
    return { impact: Math.sin(i), radius: Math.abs(Math.PI - D), incidence: i, refraction: r };
  }
  M.RainbowOptics = { rainbowRay, stationary };
  M.register(
    'rainbow',
    '虹與霓：水滴光路與觀察角',
    '幾何光學',
    'rainbow',
    [
      { ...P('view', '構圖：0觀察者與虹霓／1單水滴', 0, 1, 1, 0), refit: true },
      P('n', '550nm參考折射率', 1.31, 1.4, 0.001, 1.335),
      P('dispersion', 'Cauchy型色散係數', 0, 0.02, 0.001, 0.008),
      P('altitude', '太陽仰角', 0, 60, 1, 10, '°'),
      P('order', '水滴內部反射次數', 1, 2, 1, 1),
      P('impact', '入射偏心距／滴半徑', 0.01, 0.99, 0.01, 0.86),
      P('wavelength', '單光路波長', 380, 700, 10, 550, 'nm'),
      { ...P('cliff', '觀察高度：0平地地平線／1懸崖全圓', 0, 1, 1, 0), visual: true, refit: true },
      { ...P('cones', '顯示角錐參考線', 0, 1, 1, 0), visual: true },
      { ...P('brightness', '固定顯示亮度', 1, 5, 1, 2), visual: true }
    ],
    [
      metric('primary', '主虹紅光角半徑', '°'),
      metric('secondary', '次虹紅光角半徑', '°'),
      metric('branchPower', '所選水滴光路功率', '%')
    ],
    'D=pπ+2i−2(p+1)r；sin i=n sin r；cos²i極值=(n²−1)/[p(p+2)]',
    '太陽平行光照球形水滴，主虹選一次內部反射、次虹兩次。每次求精確球面交點、Snell折射及局部反射，Fresnel s/p功率分別連乘，最後才取非偏振平均；水滴內這些虹霓光路是部分反射，不是必須全反射。色散採n(λ)=n550+D[(550/λ)²−1]的明示教學函數，非特定溫度水實測值。觀察者周圍的弧為各波長偏向角極值所形成的角錐，主虹紅在外、次虹紅在內；太陽愈高，反太陽點愈低。平地模式以水平線裁切，懸崖模式解除裁切看完整角錐，不是實際地形氣象計算。天空色帶只定位幾何極值，固定曝光不代表完整角強度分布，未算Alexander暗帶亮度、波動超數虹或非球水滴。水滴支路功率是選定入射偏心距的相對通量，不是整個天空虹的總光量。時間僅慢放單水滴光點。',
    [
      '先預測：虹與霓的色序相同嗎？哪一個比較高？比較兩個紅光角半徑與顏色排列，再切到單水滴，把內部反射次數設成 1 與 2。',
      '魚在球心看外界不全反射，水滴內反射形成彩虹也必須全反射嗎？'
    ],
    p => {
      const nAt = lambda => p.n + p.dispersion * ((550 / lambda) ** 2 - 1),
        wavelengths = [650, 610, 580, 550, 500, 460, 420],
        colors = ['#c86773', '#cf925a', '#cbb55e', '#79a574', '#63a6af', '#778dc0', '#9e80b9'],
        spectrum = wavelengths.map((lambda, j) => ({
          lambda,
          color: colors[j],
          primary: stationary(nAt(lambda), 1),
          secondary: stationary(nAt(lambda), 2)
        })),
        selected = rainbowRay(nAt(p.wavelength), p.impact, p.order),
        sun = (p.altitude * Math.PI) / 180,
        observer = [0, 1.7, 0],
        axis = [-Math.cos(sun), -Math.sin(sun), 0],
        vertical = [-Math.sin(sun), Math.cos(sun), 0],
        point = (angle, phi) =>
          observer.map(
            (v, j) =>
              v +
              10 *
                (axis[j] * Math.cos(angle) +
                  vertical[j] * Math.sin(angle) * Math.cos(phi) +
                  (j === 2 ? Math.sin(angle) * Math.sin(phi) : 0))
          ),
        primary = (spectrum[0].primary.radius * 180) / Math.PI,
        secondary = (spectrum[0].secondary.radius * 180) / Math.PI;
      return trajectory(
        4,
        t => ({
          x: 0,
          y: p.view ? 2.2 : 1.7,
          z: 0,
          primary,
          secondary,
          branchPower: 100 * selected.power,
          phase: t / 4
        }),
        {
          schematic: true,
          hidePrimary: true,
          hideGrid: () => true,
          hideFloor: () => !!p.view || !!p.cliff,
          nAt,
          spectrum,
          selected,
          observer,
          axis,
          vertical,
          point,
          bounds: p.view
            ? {
                min: [-5, Math.min(0, ...selected.points.map(q => q[1] + 1.9)), -2],
                max: [5, Math.max(5, ...selected.points.map(q => q[1] + 2.8)), 2]
              }
            : {
                get min() {
                  return [-11, -(p.cliff ? 8 : 0), -8];
                },
                max: [5, 11, 8]
              },
          scaleNote: '水滴精確支路；天空彩色弧為幾何偏向極值定位，非完整虹霓亮度計算。',
          endLabel: '虹霓幾何觀察完成'
        }
      );
    },
    'models/rainbow.js'
  );
  M.helpers.near(
    'rainbow',
    { yaw: 0.95, pitch: 0.12 },
    (p, sim) => ({
      hideFloor: true,
      bounds: p.view
        ? { min: [sim.bounds.min[0], sim.bounds.min[1] - 1.5, -8], max: sim.bounds.max }
        : {
            get min() {
              return [-11, p.cliff ? -8 : -3, -17];
            },
            max: sim.bounds.max
          }
    }),
    '切到單水滴，慢慢移動光打中的位置，看小圖的紅點：在哪一段，移動很多但離開的角度幾乎不變？這和天空那個角度特別亮有什麼關係？'
  );
})(typeof module !== 'undefined' && module.exports ? require('../mechanics-models.js') : globalThis.Mechanics);
