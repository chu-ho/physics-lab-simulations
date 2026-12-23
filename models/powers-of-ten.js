'use strict';
// 物質的尺度：視野寬度 W = 10^L 公尺，L 隨時間在 log10 尺度上連續縮放，從原子核到可觀測宇宙。
// 代表物體的尺度一律取「特徵長度」（直徑、寬度或距離），數值為量級近似。
(function (M) {
  const { P, M: metric, trajectory } = M.helpers;
  const LIGHT_YEAR = 9.4607304725808e15, // c × 儒略年
    AU = 1.495978707e11;
  // shape：sphere 球、length 距離線段、ring 軌道或星系盤、helix DNA、bar 長條（人、建築）
  const OBJECTS = [
    { name: '質子', length: 2 * 0.84e-15, shape: 'sphere', color: '#d0745a', what: '直徑（電荷半徑約 0.84 fm）' },
    { name: '金原子核', length: 1.4e-14, shape: 'sphere', color: '#c9894a', what: '直徑約 14 fm' },
    { name: '氫原子', length: 1.06e-10, shape: 'sphere', color: '#6f9fd0', what: '直徑約 0.1 nm（波耳半徑 0.053 nm）' },
    { name: 'DNA 雙股螺旋', length: 2e-9, shape: 'helix', color: '#7a62b8', what: '寬約 2 nm' },
    { name: '流感病毒', length: 1e-7, shape: 'sphere', color: '#b0608a', what: '直徑約 100 nm' },
    { name: '大腸桿菌', length: 2e-6, shape: 'bar', color: '#6aa36f', what: '長約 2 μm' },
    { name: '人體細胞', length: 2e-5, shape: 'sphere', color: '#d79a9a', what: '直徑約 10–30 μm' },
    { name: '頭髮', length: 7e-5, shape: 'bar', color: '#5b4a3c', what: '直徑約 70 μm' },
    { name: '螞蟻', length: 5e-3, shape: 'bar', color: '#7a4a3a', what: '體長約 5 mm' },
    { name: '籃球', length: 0.24, shape: 'sphere', color: '#d0803a', what: '直徑約 24 cm' },
    { name: '人', length: 1.7, shape: 'bar', color: '#4f86a8', what: '身高約 1.7 m' },
    { name: '台北 101', length: 508, shape: 'bar', color: '#5f8f7f', what: '高 508 m' },
    { name: '聖母峰', length: 8849, shape: 'bar', color: '#8a9aa0', what: '海拔 8849 m' },
    { name: '台灣南北長', length: 3.94e5, shape: 'length', color: '#4f8a5a', what: '約 394 km' },
    { name: '地球', length: 2 * 6.371e6, shape: 'sphere', color: '#3f7fb5', what: '直徑（平均半徑 6.371×10⁶ m）' },
    { name: '地月距離', length: 3.844e8, shape: 'length', color: '#7f8d96', what: '平均約 3.84×10⁸ m' },
    { name: '太陽', length: 2 * 6.957e8, shape: 'sphere', color: '#e2a33a', what: '直徑（半徑 6.96×10⁸ m）' },
    { name: '日地距離 1 AU', length: AU, shape: 'length', color: '#c48a2e', what: '1.496×10¹¹ m' },
    { name: '海王星軌道', length: 2 * 30.07 * AU, shape: 'ring', color: '#5a7fb0', what: '直徑約 60 AU' },
    { name: '1 光年', length: LIGHT_YEAR, shape: 'length', color: '#8a6fb0', what: '9.46×10¹⁵ m' },
    { name: '比鄰星距離', length: 4.24 * LIGHT_YEAR, shape: 'length', color: '#b05f5f', what: '約 4.24 光年' },
    { name: '銀河系', length: 1e5 * LIGHT_YEAR, shape: 'ring', color: '#8f84c8', what: '直徑約 10 萬光年' },
    { name: '仙女座星系距離', length: 2.5e6 * LIGHT_YEAR, shape: 'length', color: '#6f6fa8', what: '約 250 萬光年' },
    {
      name: '拉尼亞凱亞超星系團',
      length: 5.2e8 * LIGHT_YEAR,
      shape: 'ring',
      color: '#7f7fb0',
      what: '直徑約 5.2 億光年'
    },
    { name: '可觀測宇宙', length: 8.8e26, shape: 'ring', color: '#46616a', what: '直徑約 930 億光年' }
  ];
  for (const o of OBJECTS) o.log = Math.log10(o.length);
  const LOG_MIN = -15,
    LOG_MAX = 27;
  // 最接近視野寬度的物體（log 距離最小）
  function nearestIndex(L) {
    let best = 0;
    for (let i = 1; i < OBJECTS.length; i++)
      if (Math.abs(OBJECTS[i].log - L) < Math.abs(OBJECTS[best].log - L)) best = i;
    return best;
  }
  function schedule(p) {
    const from = p.startLog,
      to = p.endLog,
      span = Math.abs(to - from),
      duration = span > 0 ? span / p.rate : 10,
      dir = Math.sign(to - from);
    return { from, to, duration, dir, logAt: t => (span > 0 ? from + dir * Math.min(span, p.rate * t) : from) };
  }
  M.register(
    'powers-of-ten',
    '物質的尺度：10 的次方縮放',
    '測量與方法',
    'powers-of-ten',
    [
      P('startLog', '起始視野寬度 log₁₀(W/m)', LOG_MIN, LOG_MAX, 0.5, -15),
      P('endLog', '結束視野寬度 log₁₀(W/m)', LOG_MIN, LOG_MAX, 0.5, 27),
      P('rate', '縮放速率（每秒幾個 10 倍）', 0.25, 4, 0.25, 1, '次方/s'),
      { ...P('nested', '顯示 1/10 視野框', 0, 1, 1, 1), visual: true }
    ],
    [
      metric('logWidth', '視野寬度 log₁₀(W/m)', ''),
      metric('nearestLog', '對應物體 log₁₀(ℓ/m)', ''),
      metric('stepRatio', '與上一級物體比值', '倍')
    ],
    'W = 10^L m · 每增加 1，視野放大 10 倍 · 兩物體尺度比 = 10^(L₂ − L₁)',
    '視野寬度 W 以對數連續變化：L = log₁₀(W/1 m) 由起始值以固定速率走到結束值，每秒放大（或縮小）指定個 10 倍。表中代表物體取其特徵長度（直徑、寬度、高度或距離），所有數值都只是量級近似：質子電荷半徑約 0.84 fm、氫原子直徑約 0.1 nm、DNA 寬約 2 nm、地球平均半徑 6.371×10⁶ m、1 AU = 1.496×10¹¹ m、1 光年 = 光速 × 一年 ≈ 9.46×10¹⁵ m、銀河系直徑約 10 萬光年、可觀測宇宙直徑約 930 億光年。場景中視野框寬 10 格；尺度在視野 0.5% 到 102% 之間的物體會按真實比例並排畫出，更小的看不見、更大的超出畫面。「對應物體」是 log 尺度上最接近目前視野寬度者，「與上一級比值」是它與表中下一個較小物體的長度比。球、長條、軌道與星系盤的形狀只是示意。',
    [
      '從人（約 10⁰ m）放大到地球，要放大幾個 10 倍？先預測再播放對照。',
      '原子核大約比原子小幾個 10 倍？若原子核放大成一顆彈珠（1 cm），整個原子有多大？',
      '從地球直徑到 1 光年跨了幾個數量級？為什麼天文學要改用 AU 與光年當單位？'
    ],
    p => {
      const sch = schedule(p);
      const events = [];
      for (const o of OBJECTS) {
        const lo = Math.min(sch.from, sch.to),
          hi = Math.max(sch.from, sch.to);
        if (o.log > lo && o.log < hi)
          events.push({ t: Math.abs(o.log - sch.from) / p.rate, label: `視野 ≈ ${o.name}（${o.what}）` });
      }
      events.sort((a, b) => a.t - b.t);
      return trajectory(
        sch.duration,
        t => {
          const L = sch.logAt(t),
            i = nearestIndex(L),
            prev = i > 0 ? OBJECTS[i - 1] : null;
          return {
            x: 0,
            y: 0,
            z: 0,
            logWidth: L,
            nearestLog: OBJECTS[i].log,
            nearestIndex: i,
            stepRatio: prev ? OBJECTS[i].length / prev.length : 1,
            decadesFromStart: Math.abs(L - sch.from),
            offsetFromNearest: L - OBJECTS[i].log
          };
        },
        {
          events,
          objects: OBJECTS,
          schematic: true,
          hidePrimary: true,
          hideGrid: () => true,
          hideFloor: true,
          bounds: { min: [-6, -6.8, -2], max: [6, 6.8, 2] },
          scaleNote: '視野框寬 10 格 = W；物體按真實比例縮放，形狀為示意。比例尺標出目前一格代表的長度。',
          endLabel: `縮放完成：視野寬度 10^${sch.to} m`
        }
      );
    },
    'models/powers-of-ten.js'
  );
  const def = M.defs.at(-1);
  def.initialView = { yaw: 0, pitch: 0.12 };
  def.plotMetrics = [
    metric('logWidth', '視野寬度 log₁₀(W/m)', ''),
    metric('nearestLog', '對應物體 log₁₀(ℓ/m)', ''),
    metric('offsetFromNearest', '視野比對應物體大幾個 10 倍', ''),
    metric('decadesFromStart', '已縮放的 10 倍次數', '')
  ];
  M.PowersOfTen = { OBJECTS, LIGHT_YEAR, AU, LOG_MIN, LOG_MAX, nearestIndex, schedule };
})(typeof module !== 'undefined' && module.exports ? require('../mechanics-models.js') : globalThis.Mechanics);
