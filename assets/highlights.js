/* Entry-page shelves: 從這裡開始 (curated starters) and 最近更新 (newest first). Hand-maintained data only. */
'use strict';
// 新增或更新實驗時，把它加到 recent 最前面（日期用 YYYY-MM-DD）；超過 12 筆時刪掉最舊的。
// verify-mechanics 會檢查每個 id 都存在。
const LibraryHighlights = {
  start: [
    { id: 'acceleration', note: '先從位置、速度、加速度三張圖開始' },
    { id: 'incline', note: '畫力圖、判斷會不會滑，有推導分頁' },
    { id: 'pendulum', note: '能量條看位能與動能互換' },
    { id: 'spring', note: '簡諧運動的週期與能量' },
    { id: 'double-slit', note: '用探針讀亮暗紋的光程差' },
    { id: 'two-charges', note: '電場、電力線與等位線' }
  ],
  recent: [
    { id: 'microwave-bench', date: '2026-12-24', note: '新增，附學習單' },
    { id: 'ohm-multimeter', date: '2026-12-24', note: '新增，附學習單' },
    { id: 'magnet-field-lines', date: '2026-12-01', note: '新增' },
    { id: 'ripple-tank', date: '2026-11-29', note: '新增' },
    { id: 'beats', date: '2026-11-29', note: '新增' },
    { id: 'melde-string', date: '2026-11-29', note: '新增' },
    { id: 'tuning-fork-resonance', date: '2026-11-29', note: '新增' },
    { id: 'wheatstone-bridge', date: '2026-11-29', note: '新增' },
    { id: 'kirchhoff-loops', date: '2026-11-29', note: '新增' },
    { id: 'joule-heating', date: '2026-11-29', note: '新增' },
    { id: 'meter-conversion', date: '2026-11-29', note: '新增' },
    { id: 'internal-resistance', date: '2026-11-29', note: '新增' }
  ]
};
if (typeof module !== 'undefined' && module.exports) module.exports = { LibraryHighlights };
