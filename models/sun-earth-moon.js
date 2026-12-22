(function (M) {
  'use strict';
  const { P, M: metric, trajectory } = M.helpers,
    TAU = 2 * Math.PI,
    RAD = Math.PI / 180,
    AU = 149597870.7,
    RS = 696340,
    RE = 6371,
    RM = 1737.4,
    YEAR = 365.256,
    MONTH = 27.321661;
  const dot = (a, b) => a.reduce((s, v, j) => s + v * b[j], 0),
    sub = (a, b) => a.map((v, j) => v - b[j]),
    length = a => Math.hypot(...a),
    unit = a => a.map(v => v / length(a));
  function shadow(source, body, target, sourceRadius, bodyRadius, targetRadius) {
    const axis = unit(sub(body, source)),
      D = length(sub(body, source)),
      v = sub(target, body),
      z = dot(v, axis),
      perpendicular = v.map((x, j) => x - z * axis[j]),
      separation = length(perpendicular),
      umbra = bodyRadius - (z * (sourceRadius - bodyRadius)) / D,
      penumbra = bodyRadius + (z * (sourceRadius + bodyRadius)) / D;
    return { axis, D, z, perpendicular, separation, umbra, penumbra, targetRadius, active: z > 0 };
  }
  function lunarType(c) {
    if (!c.active) return 0;
    if (c.umbra > 0 && c.separation + c.targetRadius <= c.umbra) return 3;
    if (c.umbra > 0 && c.separation < c.umbra + c.targetRadius) return 2;
    if (c.separation < c.penumbra + c.targetRadius) return 1;
    return 0;
  }
  function solarType(c) {
    if (!c.active) return 0;
    if (c.separation < Math.abs(c.umbra) + c.targetRadius) return c.umbra >= 0 ? 2 : 3;
    if (c.separation < c.penumbra + c.targetRadius) return 1;
    return 0;
  }
  M.EclipseGeometry = { shadow, lunarType, solarType, AU, RS, RE, RM, MONTH, YEAR };
  M.register(
    'sun-earth-moon',
    '日地月：日蝕、月蝕與軌道交點',
    '天文',
    'sun-earth-moon',
    [
      { ...P('view', '視圖：0含太陽全景／1地月近景', 0, 1, 1, 1), visual: true, refit: true },
      P('scenario', '情境：0自訂 1日全蝕 2日環蝕 3月全蝕 4錯過交點', 0, 4, 1, 1),
      P('spanDays', '60秒動畫對應的觀察範圍', 1, 60, 1, 3, '日'),
      P('startDay', '參考日（非真實日期）', 0, 365, 1, 0, '日'),
      P('inclination', '月球軌道傾角', 0, 10, 0.1, 5.1, '°'),
      P('node', '自訂：升交點方向', 0, 360, 1, 0, '°'),
      P('phase', '自訂：月球起始軌道角', 0, 360, 1, 180, '°'),
      P('distance', '自訂：固定月地距離', 356000, 407000, 1000, 384000, 'km'),
      { ...P('shadows', '顯示本影、半影', 0, 1, 1, 1), visual: true },
      { ...P('plane', '顯示黃道與月球軌道', 0, 1, 1, 1), visual: true },
      { ...P('magnify', '天體與陰影半徑放大', 1, 20, 1, 12), visual: true, refit: true }
    ],
    [
      metric('day', '經過模型日數', '日'),
      metric('illuminated', '月面照明比例', '%'),
      metric('latitude', '月球黃緯', '°')
    ],
    '本影半徑 rᵤ=R遮−z(R日−R遮)/D；半影 rₚ=R遮+z(R日+R遮)/D',
    '理想等速圓軌道，地球公轉365.256日、月球恆星月27.321661日；月軌傾角約5.1°。升交點固定，忽略軌道偏心、交點退行、光行時、大氣與太陽周邊昏暗。情境預設是在起始日安排對準或偏離交點，不是實際日期的星曆預報。情境1/2用356000/407000km固定圓軌道比較本影及偽本影，並非每一月的近地遠地演變。陰影採近軸幾何圓錐，以通過被遮天體中心的垂直截面做相交判定；日全/環蝕標籤表示該截面存在相應陰影，不能推算地表可見地點、混合蝕或接觸時刻。月面照明讀值是日月地相位幾何，不是地影；球面陰影另畫，半影明暗採線性示意而非精確光度。60秒動畫對應所選觀察日數，30秒是參考日與預設對準時刻；時間列是示意播放秒；三體位置採地心局部構圖，太陽距離壓縮，天體及陰影半徑按同倍率放大，所有判定仍用km真實數值。幾何參考NASA https://science.nasa.gov/eclipses/geometry/ 。',
    [
      '先預測：如果月球軌道傾角是 0°，是不是每次朔望都會發生蝕？把觀察範圍調到 30 日，傾角設成 0° 與 5.1° 各播放一次，比較朔望時的月球黃緯。',
      '改變月地距離，為何會由日全蝕變成日環蝕？',
      '月相變化與月球進入地影有何不同？'
    ],
    p => {
      const a = p.scenario === 1 ? 356000 : p.scenario === 2 ? 407000 : p.distance,
        i = p.inclination * RAD,
        node = (p.scenario === 4 ? 90 : p.scenario ? 0 : p.node) * RAD,
        phase = (p.scenario === 3 ? 0 : p.scenario === 4 ? 90 : p.scenario ? 180 : p.phase) * RAD;
      function geometry(t) {
        const offset = (t / 60 - 0.5) * p.spanDays,
          day = p.startDay + offset,
          lambda = (TAU * day) / YEAR,
          theta = (TAU * offset) / MONTH + phase,
          O = node + (p.scenario ? (TAU * p.startDay) / YEAR : 0),
          sun = [-AU * Math.cos(lambda), 0, -AU * Math.sin(lambda)],
          moon = [
            a * (Math.cos(O) * Math.cos(theta) - Math.sin(O) * Math.sin(theta) * Math.cos(i)),
            a * Math.sin(theta) * Math.sin(i),
            a * (Math.sin(O) * Math.cos(theta) + Math.cos(O) * Math.sin(theta) * Math.cos(i))
          ],
          earth = [0, 0, 0],
          solar = shadow(sun, moon, earth, RS, RM, RE),
          lunar = shadow(sun, earth, moon, RS, RE, RM),
          toEarth = unit(moon.map(v => -v)),
          toSun = unit(sub(sun, moon)),
          illuminated = (1 + Math.max(-1, Math.min(1, dot(toEarth, toSun)))) / 2;
        return {
          day,
          sun,
          moon,
          earth,
          solar,
          lunar,
          solarType: solarType(solar),
          lunarType: lunarType(lunar),
          illuminated,
          latitude: Math.asin(moon[1] / a) / RAD,
          node: O
        };
      }
      const sim = trajectory(
        60,
        t => {
          const q = geometry(t);
          return {
            x: 0,
            y: 0,
            z: 0,
            day: q.day,
            illuminated: q.illuminated * 100,
            latitude: q.latitude,
            solarCode: q.solarType,
            lunarCode: q.lunarType
          };
        },
        {
          geometry,
          a,
          i,
          shadowScale: 6 / a,
          hidePrimary: true,
          hideGrid: () => true,
          hideFloor: true,
          schematic: true,
          get bounds() {
            return p.view ? { min: [-9, -5, -9], max: [9, 6, 9] } : { min: [-16, -5, -16], max: [16, 6, 16] };
          },
          plotAxis: { key: 'day', label: '模型日', unit: '日' },
          endLabel: '所選模型日數觀察完成'
        }
      );
      Object.defineProperty(sim, 'bounds', {
        get: () => (p.view ? { min: [-9, -5, -9], max: [9, 6, 9] } : { min: [-16, -5, -16], max: [16, 6, 16] })
      });
      return sim;
    },
    'models/sun-earth-moon.js'
  );
  M.defs.find(d => d.id === 'sun-earth-moon').initialView = { yaw: 0, pitch: 0.8 };
  M.defs.find(d => d.id === 'sun-earth-moon').plotMetrics = [
    metric('solarCode', '日蝕：0無 1偏 2全 3環', ''),
    metric('lunarCode', '月蝕：0無 1半影 2偏 3全', '')
  ];
})(typeof module !== 'undefined' && module.exports ? require('../mechanics-models.js') : globalThis.Mechanics);
