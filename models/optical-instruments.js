(function (M) {
  'use strict';
  const { P, M: metric, trajectory } = M.helpers;
  const presets = [
    {
      f1: 240,
      f2: 40,
      concave1: 0,
      concave2: 0,
      d1: 60,
      d2: 16,
      separation: 280,
      enable1: 1,
      enable2: 1,
      objectMode: 0,
      objectDistance: 500,
      objectHeight: 1
    },
    {
      f1: 20,
      f2: 40,
      concave1: 0,
      concave2: 0,
      d1: 10,
      d2: 16,
      separation: 260,
      enable1: 1,
      enable2: 1,
      objectMode: 1,
      objectDistance: 22,
      objectHeight: 0.5
    },
    {
      f1: 250,
      f2: 40,
      concave1: 0,
      concave2: 0,
      d1: 50,
      d2: 16,
      separation: 0,
      enable1: 1,
      enable2: 0,
      objectMode: 1,
      objectDistance: 150,
      objectHeight: 10
    },
    {
      f1: 291,
      f2: 17,
      concave1: 1,
      concave2: 0,
      d1: 30,
      d2: 16,
      separation: 15,
      enable1: 1,
      enable2: 1,
      objectMode: 0,
      objectDistance: 2000,
      objectHeight: 1
    }
  ];
  M.InstrumentPresets = presets;
  M.register(
    'optical-instruments',
    '光學儀器：多透鏡與成像',
    '幾何光學',
    'optical-instruments',
    [
      { ...P('mode', '教學預設：0望遠鏡／1顯微鏡／2放大鏡／3眼鏡', 0, 3, 1, 0), setOnInput: v => presets[v] },
      P('enable1', '使用物鏡／第一透鏡', 0, 1, 1, 1),
      P('concave1', '第一透鏡：0凸／1凹', 0, 1, 1, 0),
      P('f1', '第一透鏡焦距絕對值', 10, 1000, 1, 240, 'mm'),
      P('d1', '第一孔徑／入射束直徑', 2, 80, 1, 60, 'mm'),
      P('enable2', '使用目鏡／眼球薄透鏡', 0, 1, 1, 1),
      P('concave2', '第二透鏡：0凸／1凹', 0, 1, 1, 0),
      P('f2', '第二透鏡焦距絕對值', 10, 100, 1, 40, 'mm'),
      P('d2', '第二透鏡孔徑直徑', 2, 40, 1, 16, 'mm'),
      P('separation', '兩透鏡間距', 0, 500, 1, 280, 'mm'),
      P('objectMode', '物體：0無限遠平行束／1有限物距', 0, 1, 1, 0),
      P('objectDistance', '有限物距（至第一參考面）', 10, 3000, 1, 500, 'mm'),
      P('objectHeight', '有限物高', 0.1, 20, 0.1, 1, 'mm'),
      P('angle', '無限遠物入射角', 0, 3, 0.1, 0.5, '°'),
      P('retina', '簡化眼視網膜距離', 10, 30, 1, 18, 'mm'),
      { ...P('rays', '顯示子午抽樣光線', 0, 1, 1, 1), visual: true },
      { ...P('images', '顯示數學成像位置', 0, 1, 1, 1), visual: true }
    ],
    [
      metric('systemPower', '系統光焦度 −C', '1/m'),
      metric('passedPercent', '子午抽樣光線通過率', '%'),
      metric('angleSpread', '出射角標準差', '°')
    ],
    'P(d)=[[1,d],[0,1]]，L(f)=[[1,0],[−1/f,1]]；M=L₂P(d)L₁',
    '空氣中的近軸薄透鏡系統，光線向+x傳播，ray=[高度m,斜率]。四預設為本專案明示教學數值，不宣稱重建原站不可讀的所有預設。模式切換會載入一組參數，之後可手動調整；物鏡／目鏡與凸凹可各自選擇。無限遠束在系統C=0時才列無焦角放大率D；有限物體矩陣從物平面傳到末元件，以v=−B/D求最終像，D=0表示像無限遠。放大鏡及顯微鏡的眼靠末元件、近軸角放大參考採25cm明視距離，M角=0.25/B；不可將一般橫向放大率當角放大率。眼鏡模式是矯正鏡加固定薄眼球與視網膜，不含調焦、色散、厚透鏡或精確球面像差。通過率是等距子午光線樣本比例，不是三維孔徑能量透過率；視網膜光斑RMS為幾何光線散布，不含繞射。光線斜率較大時近軸近似不適用。',
    [
      '先預測：望遠鏡的兩片透鏡要相距多遠，出射光才會平行？調整兩透鏡間距，找出出射角標準差最小的位置，和兩焦距的和比較。',
      '相同系統的橫向放大率與角放大率相同嗎？'
    ],
    p => {
      const G = M.RayMatrix,
        mm = 0.001,
        f1 = (p.concave1 ? -1 : 1) * p.f1 * mm,
        f2 = (p.concave2 ? -1 : 1) * p.f2 * mm,
        sep = p.separation * mm,
        u = p.objectDistance * mm,
        h = p.objectHeight * mm,
        elements = [
          { x: 0, f: f1, radius: (p.d1 * mm) / 2, active: !!p.enable1 },
          { x: sep, f: f2, radius: (p.d2 * mm) / 2, active: !!p.enable2 }
        ],
        sys = G.system(elements),
        objectMatrix = G.multiply(sys.matrix, G.propagate(u)),
        matrix = p.objectMode ? objectMatrix : sys.matrix,
        afocal = Math.abs(sys.matrix[2]) < 1e-9,
        angularMagnification =
          !p.objectMode && afocal
            ? sys.matrix[3]
            : p.objectMode && Math.abs(objectMatrix[1]) > 1e-12
              ? 0.25 / objectMatrix[1]
              : null;
      let image = null;
      if (p.objectMode && Math.abs(objectMatrix[3]) > 1e-12) {
        const distance = -objectMatrix[1] / objectMatrix[3],
          magnification = 1 / objectMatrix[3];
        image = { x: sys.endX + distance, y: magnification * h, distance, magnification };
      }
      const rays = [];
      for (let j = 0; j < 81; j++) {
        const y = p.d1 * mm * ((j + 0.5) / 81 - 0.5),
          slope = p.objectMode ? (y - h) / u : Math.tan((p.angle * Math.PI) / 180),
          q = G.trace(y, slope, elements);
        rays.push({ ...q, initialY: y, initialSlope: slope });
      }
      const passed = rays.filter(q => q.passed),
        mean = passed.length ? passed.reduce((v, q) => v + Math.atan(q.slope), 0) / passed.length : 0,
        spread = passed.length
          ? (Math.sqrt(passed.reduce((v, q) => v + (Math.atan(q.slope) - mean) ** 2, 0) / passed.length) * 180) /
            Math.PI
          : 0,
        retinaDistance = p.retina * mm,
        retinaX = sep + retinaDistance,
        retinaHeights = passed.map(q => q.y + (retinaX - q.x) * q.slope),
        retinaMean = retinaHeights.length ? retinaHeights.reduce((a, b) => a + b, 0) / retinaHeights.length : 0,
        retinaRms = retinaHeights.length
          ? Math.sqrt(retinaHeights.reduce((v, y) => v + (y - retinaMean) ** 2, 0) / retinaHeights.length)
          : null,
        S = [20, 35, 12, 100][p.mode],
        startX = p.objectMode ? -u : -Math.max(0.05, sep * 0.4),
        endX = Math.max(sys.endX, sep) + Math.max(0.06, p.mode === 3 ? retinaDistance : 0.12),
        extent =
          Math.max(
            elements[0].radius,
            elements[1].radius,
            ...rays.map(q => Math.abs(q.initialY + q.initialSlope * startX))
          ) * S,
        cy = Math.max(2, extent + 0.8);
      let bmin = Math.min(startX * S - 0.5, -1),
        bmax = Math.max(endX * S + 0.5, 2);
      if (
        image &&
        Math.abs(image.x * S) <= 20 &&
        cy + image.y * S >= 0 &&
        cy + image.y * S <= cy + Math.max(2, extent + 1)
      ) {
        bmin = Math.min(bmin, image.x * S - 0.5);
        bmax = Math.max(bmax, image.x * S + 0.5);
      }
      return trajectory(
        4,
        () => ({
          x: sys.endX,
          y: passed.length ? passed.reduce((v, q) => v + q.y, 0) / passed.length : 0,
          z: 0,
          systemPower: -sys.matrix[2],
          passedPercent: (100 * passed.length) / rays.length,
          angleSpread: spread,
          matrixA: matrix[0],
          matrixB: matrix[1],
          matrixC: matrix[2],
          matrixD: matrix[3],
          retinaRms,
          angularMagnification,
          finalImageX: image?.x ?? null,
          finalImageHeight: image?.y ?? null
        }),
        {
          schematic: true,
          hidePrimary: true,
          hideGrid: () => true,
          displayPoint: s => [s.x * S, cy + s.y * S, 0],
          minimumSceneScale: 5,
          elements,
          sys,
          objectMatrix,
          afocal,
          angularMagnification,
          image,
          rays,
          passed,
          retinaX,
          retinaRms,
          S,
          cy,
          startX,
          endX,
          u,
          h,
          bounds: { min: [bmin, 0, -1], max: [bmax, cy + Math.max(2, extent + 1), 1] },
          scaleNote: 'SI矩陣及口徑，場景按模式同比例放大；子午通過率不是能量透過率。',
          endLabel: '靜態多透鏡光路觀察完成'
        }
      );
    },
    'models/optical-instruments.js'
  );
  M.helpers.near(
    'optical-instruments',
    { yaw: -0.18, pitch: 0.14 },
    (p, sim) => {
      const [lo, hi] = [sim.bounds.min, sim.bounds.max],
        middle = (lo[0] + hi[0]) / 2,
        rim = Math.max(...sim.elements.map(e => e.radius * sim.S)),
        boardY = sim.cy + Math.max(rim, 0.6) + 0.75,
        boardW = Math.max(5.4, 0.36 * (hi[0] - lo[0]));
      return {
        clip: sim.bounds,
        boardX: middle - boardW / 2,
        boardY,
        boardW,
        bounds: {
          min: [Math.min(lo[0], middle - 0.52 * boardW), Math.max(0, sim.cy - Math.max(rim, 1.2) - 0.8), -0.6],
          max: [Math.max(hi[0], middle + 0.52 * boardW), boardY + 0.5 * boardW, 0.6]
        }
      };
    },
    '拖動兩鏡間距的拉桿，讓紅色的出射光變平行：這時「兩片間距」和「兩個 f 相加」兩條長條一樣長嗎？'
  );
})(typeof module !== 'undefined' && module.exports ? require('../mechanics-models.js') : globalThis.Mechanics);
