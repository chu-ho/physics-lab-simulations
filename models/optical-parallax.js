(function (M) {
  'use strict';
  const { P, M: metric, trajectory } = M.helpers;
  M.register(
    'optical-parallax',
    '視差法：移動眼睛找成像位置',
    '幾何光學',
    'optical-parallax',
    [
      P('kind', '模式：0凸透鏡實像／1凸透鏡虛像／2凹透鏡／3凹面鏡實像／4凸面鏡／5平面鏡', 0, 5, 1, 0),
      P('f', '焦距／平面鏡距離尺度', 0.5, 2, 0.1, 1.5, 'm'),
      P('ratio', '距離比（避開焦點）', 1.2, 4, 0.1, 2),
      { ...P('marker', '手動標示棒沿出射方向位置', -12, 12, 0.1, 2.4, 'm'), setOnInput: { align: 0 } },
      P('align', '校準對照：0手動／1棒置於像位', 0, 1, 1, 0),
      P('gap', '眼睛到實像／元件的軸向間隔', 0.5, 5, 0.1, 2, 'm'),
      P('head', '眼睛橫向中心', -1, 1, 0.05, 0, 'm'),
      P('amplitude', '左右擺頭振幅', 0, 1, 0.05, 0.5, 'm'),
      P('period', '擺頭週期', 2, 8, 0.5, 4, 's'),
      P('radius', '光學元件半口徑', 1, 3, 0.1, 2, 'm'),
      { ...P('eyeView', '視圖：0自由3D／1圖中眼睛所見', 0, 1, 1, 0), visual: true },
      { ...P('eyeFov', '眼中視野水平角', 20, 100, 5, 60, '°'), visual: true },
      { ...P('rays', '顯示眼端折射／反射光路', 0, 1, 1, 1), visual: true },
      { ...P('showImage', '顯示像的構圖位置', 0, 1, 1, 1), visual: true }
    ],
    [
      metric('imageDistance', '有號像距', 'm'),
      metric('markerDistance', '目前標示棒位置', 'm'),
      metric('axialError', '棒位置−像位置', 'm')
    ],
    '視角=atan[(z點−z眼)/(D眼−v點)]；頭移動時無相對視差 ⇔ 棒與像同深度',
    '近軸薄元件成像後，以圖中觀察者的水平視角比較像與標示棒。3D操作相機只是觀看構圖，不是圖中眼睛；擺頭是z方向左右移動。眼睛自動放在實像之後，確保能接收已通過實像後發散的光；虛像則在元件出射側觀察。標示棒視線視為在元件旁直接觀察的旁路參考，不把棒再經同一透鏡成像，只比較水平視角，不處理遮擋與人眼調焦。有限口徑會限制哪些眼位收得到像的光線，收不到時角度曲線留空。頭在中心時重合不等於無視差，須移動頭確認；棒在眼睛後方時不列視角。校準對照把棒精確置於理論像位，手動棒拉桿會回到手動。實像與虛像均可用此法找位置。本題距離比刻意避開焦點，不含無限遠像。',
    [
      '先預測：標示棒比像離眼睛近，頭向右移時，棒看起來相對像往哪邊移？播放擺頭比較，再移動標示棒直到兩者不再錯開。',
      '實像也能用左右擺頭的視差法定位嗎？'
    ],
    p => {
      const mirror = p.kind >= 3,
        sign = mirror ? -1 : 1,
        u = p.kind === 1 ? p.f / p.ratio : p.f * p.ratio,
        mapped = p.kind === 2 ? 1 : p.kind === 3 ? 3 : p.kind === 4 ? 2 : 0,
        sol =
          p.kind === 5
            ? { image: { distance: -u, magnification: 1, real: false } }
            : M.ParaxialOptics.solve(mapped, u, p.f, 0),
        v = sol.image.distance,
        D = Math.max(0, v) + p.gap,
        marker = p.align ? v : p.marker,
        cy = p.radius + 0.4;
      function sight(z) {
        const imageHitZ = (-v * z) / (D - v),
          imageVisible = Math.abs(imageHitZ) <= p.radius + 1e-12,
          markerVisible = D - marker > 1e-9,
          imageAngle = imageVisible ? (Math.atan2(-z, D - v) * 180) / Math.PI : null,
          markerAngle = markerVisible ? (Math.atan2(-z, D - marker) * 180) / Math.PI : null;
        return {
          imageHitZ,
          imageVisible,
          markerVisible,
          imageAngle,
          markerAngle,
          relativeAngle: imageAngle !== null && markerAngle !== null ? imageAngle - markerAngle : null
        };
      }
      const positionPlot = {
        min: -2,
        max: 2,
        key: 'headZ',
        label: '眼睛橫向位置',
        unit: 'm',
        title: '眼睛左右移動時的水平視角',
        yUnit: '°',
        scopeLabel: '— 橫向眼位掃描；鏡孔外不可見時留空　● 目前眼位',
        series: [
          { label: '像', color: '#b77f9c', value: z => sight(z).imageAngle },
          { label: '棒', color: '#67a58e', value: z => sight(z).markerAngle },
          { label: '像−棒', color: '#c5a15b', value: z => sight(z).relativeAngle }
        ]
      };
      return trajectory(
        2 * p.period,
        t => {
          const z = p.head + p.amplitude * Math.sin((2 * Math.PI * t) / p.period),
            view = sight(z);
          return {
            x: sign * D,
            y: cy,
            z,
            headZ: z,
            headVelocity: ((p.amplitude * 2 * Math.PI) / p.period) * Math.cos((2 * Math.PI * t) / p.period),
            imageDistance: v,
            markerDistance: marker,
            axialError: marker - v,
            imageVisible: view.imageVisible ? 1 : 0,
            markerVisible: view.markerVisible ? 1 : 0,
            relativeAngle: view.relativeAngle,
            imageAngle: view.imageAngle,
            markerAngle: view.markerAngle
          };
        },
        {
          schematic: true,
          hidePrimary: true,
          hideGrid: () => true,
          mirror,
          sign,
          u,
          v,
          D,
          marker,
          cy,
          sight,
          f: p.kind === 5 ? Infinity : sol.f,
          real: sol.image.real,
          positionPlot,
          bounds: {
            min: [Math.min(-u, sign * v, sign * D, sign * marker) - 1, 0, -Math.max(2.8, p.radius + 0.3)],
            max: [Math.max(0, sign * v, sign * D, sign * marker) + 1, 2 * p.radius + 1.6, Math.max(2.8, p.radius + 0.3)]
          },
          scaleNote: '眼端視差與3D相機分開；標示棒為元件旁直接觀察的理想參考，孔徑可見範圍有檢查。',
          endLabel: '兩個擺頭週期觀察完成'
        }
      );
    },
    'models/optical-parallax.js'
  );
  M.defs.find(d => d.id === 'optical-parallax').defaultPlotMode = 'position';
  M.helpers.near(
    'optical-parallax',
    { yaw: -0.3, pitch: 0.34 },
    (p, sim) => ({
      clip: sim.bounds,
      dragHandles: p.eyeView
        ? []
        : [
            {
              hit: [sim.sign * sim.marker, sim.cy, 0],
              plane: { point: [0, sim.cy, 0], normal: [0, 1, 0] },
              toParams: q => ({ marker: sim.sign * q[0], align: 0 })
            }
          ],
      bounds: { min: [sim.bounds.min[0], 0, -2], max: [sim.bounds.max[0], 2 * sim.cy + 2.3, 2] }
    }),
    '拖曳標示棒到像的後方，再拖到前方：眼睛往右移時，棒相對於像分別往哪邊跑？兩種情形的方向相同嗎？'
  );
})(typeof module !== 'undefined' && module.exports ? require('../mechanics-models.js') : globalThis.Mechanics);
