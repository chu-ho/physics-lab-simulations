'use strict';
// 色光疊在一起越加越亮；濾片疊在一起，每多一片就多擋掉一種光，越疊越暗。
// 疊色圖只隨參數改變：每次重建模型時畫成一張貼圖，之後每張畫面直接貼上。
let rgbLightsCache = null;
function rgbLightsTexture(sub, size, extent) {
  const C = Mechanics.RGBLight,
    texture = document.createElement('canvas');
  texture.width = texture.height = size;
  const g = texture.getContext('2d'),
    image = g.createImageData(size, size),
    // 三個圓的覆蓋情形只有 8 種，先算好顏色。
    palette = Array.from({ length: 8 }, (_, bits) =>
      C.mix(
        params,
        [0, 1, 2].map(j => !!(bits & (1 << j))),
        sub
      ).map(v => Math.round(255 * C.encode(Math.max(0, Math.min(1, v)))))
    );
  for (let y = 0, k = 0; y < size; y++)
    for (let x = 0; x < size; x++, k += 4) {
      const u = -extent + ((x + 0.5) * 2 * extent) / size,
        v = extent - ((y + 0.5) * 2 * extent) / size;
      let bits = 0;
      for (let j = 0; j < 3; j++) {
        const du = u - C.centers[j][0] * params.separation,
          dv = v - C.centers[j][1] * params.separation;
        if (du * du + dv * dv <= params.radius * params.radius) bits |= 1 << j;
      }
      image.data.set(palette[bits], k);
      image.data[k + 3] = 255;
    }
  g.putImageData(image, 0, 0);
  return texture;
}
function drawRGBLights() {
  const extent = 2.25,
    C = Mechanics.RGBLight,
    p = params,
    at = kitFrame([0, 0, 0]);
  if (rgbLightsCache?.simulation !== simulation)
    rgbLightsCache = { simulation, textures: [false, true].map(sub => rgbLightsTexture(sub, 512, extent)) };
  for (const sub of [false, true]) {
    const cx = sub ? 3.4 : -3.4;
    kitBlock(
      at,
      [cx - extent - 0.12, cx + extent + 0.12],
      [3 - extent - 0.12, 3 + extent + 0.12],
      [-0.3, -0.05],
      sub ? '#aab6ba' : '#33424a'
    );
    kitFlush();
    texturedScreen(rgbLightsCache.textures[+sub], [cx - extent, 3 + extent, 0], 2 * extent, 2 * extent, [1, 0, 0]);
    label([cx, 5.7, 0], sub ? '白光燈箱上疊濾片：越疊越暗' : '黑牆上疊色光：越疊越亮', '#24424d', 14);
    const names = sub ? ['青', '洋紅', '黃'] : ['紅', '綠', '藍'],
      power = sub ? [p.cyan, p.magenta, p.yellow] : [p.red, p.green, p.blue],
      ink = sub ? ['#17a2b8', '#c2379a', '#d9b400'] : ['#e03b30', '#2fa84f', '#2f62d8'];
    C.centers.forEach((c, j) => {
      const spot = [cx + c[0] * p.separation, 3 + c[1] * p.separation, 0],
        out = j ? [Math.sign(c[0]) * 1, -0.75] : [0, 1],
        lamp = [cx + out[0] * 2.05, 3 + out[1] * 2.15 + (j ? -0.1 : 0), sub ? 0.5 : 2.4];
      if (sub) {
        // 濾片的把手
        const rim = [spot[0] + p.radius * out[0] * 0.8, spot[1] + p.radius * out[1] * 0.8, 0.05];
        segment(rim, [lamp[0], lamp[1], 0.05], ink[j], 6);
      } else if (power[j] > 0) {
        // 光錐
        const rgb = [0, 1, 2].map(i => (i === j ? 235 : 90)).join();
        kitGroup(lamp, () => {
          for (let i = 0; i < 20; i++) {
            const [m, n] = [i, i + 1].map(v => {
              const q = (v * TAU) / 20;
              return [spot[0] + p.radius * Math.cos(q), spot[1] + p.radius * Math.sin(q), 0.02];
            });
            const fill = 'rgba(' + rgb + ',' + (0.07 * power[j]) / 100 + ')';
            polygon([lamp, m, n], fill, fill);
          }
        });
      }
      if (!sub) {
        const axis = norm(vector(spot, lamp));
        kitGroup(
          lamp.map((v, i) => v + 0.1 * axis[i]),
          () => {
            kitCylinder(
              lamp.map((v, i) => v - 0.45 * axis[i]),
              lamp,
              0.12,
              '#33424a',
              { r2: 0.2, sides: 14, capColor: ink[j] }
            );
          }
        );
      }
      label(
        [lamp[0], lamp[1] + (j ? -0.42 : 0.32), lamp[2]],
        names[j] + (sub ? '濾片擋 ' : '光 ') + power[j] + '%',
        ink[j],
        12
      );
    });
    const mid = C.mix(p, [true, true, true], sub);
    kitBars([cx - 1.9, -1.55, 0], 3.8, 1.6, {
      title: sub ? '三片都疊到：還剩多少光？' : '三光都照到：有多少光？',
      max: 1,
      rows: mid.map((v, j) => ({
        name: ['紅', '綠', '藍'][j] + '光',
        value: v,
        color: ['#e03b30', '#2fa84f', '#2f62d8'][j],
        text: Math.round(100 * v) + '%'
      }))
    });
  }
}
