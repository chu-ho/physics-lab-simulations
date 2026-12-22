'use strict';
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
  const extent = 2.25;
  if (rgbLightsCache?.simulation !== simulation)
    rgbLightsCache = { simulation, textures: [false, true].map(sub => rgbLightsTexture(sub, 512, extent)) };
  for (const sub of [false, true]) {
    const cx = sub ? 2.65 : -2.65;
    texturedScreen(rgbLightsCache.textures[+sub], [cx - extent, 3 + extent, 0], 2 * extent, 2 * extent, [1, 0, 0]);
    label([cx, 5.65, 0], sub ? 'CMY：理想濾片減色' : 'RGB：線性光加色', '#50737a', 14);
    label([cx, 0.4, 0], sub ? '青吸紅 · 洋紅吸綠 · 黃吸藍' : '紅＋綠＝黃 · 三色＝白', '#50737a', 11);
  }
}
