'use strict';
// 實驗數據模式的共用行為：預設關閉、切換保留時間與播放、隱藏待測量、網址不洩漏真值、記錄／刪除／清除、
// 擬合後才有參考值，以及擬合與統計的獨立檢查。
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const { domHarness } = require('../tools/dom-harness.cjs');
const Lab = require('../assets/mechanics-lab.js');
const Mechanics = require('../mechanics-models.js');

// 擬合：與 internal-resistance 的公式及手算比較；A 類不確定度手算
const pts = [[1, 2.1], [2, 3.9], [3, 6.2], [4, 7.8]];
const fit = Lab.labFit(pts);
const old = Mechanics.InternalResistance.fit(pts.map(([I, V]) => ({ I, V })));
assert.ok(Math.abs(fit.slope + old.r) < 1e-12 && Math.abs(fit.intercept - old.emf) < 1e-12);
assert.equal(Lab.labFit([[1, 1], [1, 2]]), null);
const stats = Lab.labStats([2, 4, 4, 6]);
assert.ok(Math.abs(stats.sd - Math.sqrt(8 / 3)) < 1e-12 && Math.abs(stats.uA - Math.sqrt(8 / 3) / 2) < 1e-12);
// 誤差：平均約 0、標準差約 1、有界、可重現
const z = Array.from({ length: 20000 }, (_, i) => Lab.labNormal('x' + i));
const m = Lab.labStats(z);
assert.ok(Math.abs(m.mean) < 0.03 && Math.abs(m.sd - 0.97) < 0.05 && z.every(v => Math.abs(v) <= 2.5));
assert.equal(Lab.labNormal('a'), Lab.labNormal('a'));

const html = fs.readFileSync('mechanics.html', 'utf8');
const { sandbox, ids, downloads } = domHarness(html);
for (const s of html.matchAll(/<script src="([^"?]+)/g)) vm.runInContext(fs.readFileSync(s[1], 'utf8'), sandbox, { filename: s[1] });
const run = code => vm.runInContext(code, sandbox);
const labs = Mechanics.defs.filter(d => d.lab);
assert.deepEqual(labs.map(d => d.id).sort(), ['microwave-bench', 'ohm-multimeter']);
for (const d of labs) for (const id of d.lab.hidden) assert.ok(d.params.some(p => p.id === id), id);

run(`selectExperiment('pendulum', false)`);
assert.equal(ids.labPanel.hidden, true, '沒有 lab 的實驗不出現');
run(`selectExperiment('pendulum', false, { lab: '3' })`);
assert.equal(run('labActive()'), false);

run(`selectExperiment('ohm-multimeter', false)`);
assert.equal(ids.labPanel.hidden, false);
assert.equal(run('labActive()'), false, '預設關閉');
assert.equal(ids['control-rm'].hidden, false);
assert.equal(ids.export.hidden, false);
// 切換時保留時間與播放狀態
run('t = 3.2; running = true; updateUI()');
ids.labGroup.value = '7';
ids.labToggle.checked = true;
ids.labToggle.listeners.change();
assert.equal(run('labActive()'), true);
assert.ok(Math.abs(run('t') - 3.2) < 1e-9 && run('running') === true);
const truth = Mechanics.defs.find(d => d.id === 'ohm-multimeter').lab.unknown(7).rm;
assert.equal(run('params.rm'), truth);
assert.equal(ids['control-rm'].hidden, true);
assert.equal(ids.export.hidden, true, '全程 CSV 含真值，不提供');
assert.equal(ids.m2.textContent, '自行計算');
assert.equal(run('shareURL()'), '#experiment=ohm-multimeter&lab=7', '網址不含真值');
// 分層按鈕不因隱藏真值而提示或升層；看得到的文字都沒有真值
run('selectParamLevel(1)');
assert.equal(ids.levelNote.hidden, true);
assert.equal(ids['control-rm'].hidden, true);
const visibleText = () => Object.values(ids).filter(e => /^(m\d|lab|scene|events|plot)/.test(e.id)).map(e => e.textContent).join('|');
assert.ok(!visibleText().includes(String(truth)));
// 記錄：記下的值就是畫面顯示的值；記錄後讀數重新起伏
const slide = v => {
  ids['param-slide'].value = String(v);
  ids['param-slide'].listeners.input();
  ids['param-slide'].listeners.change();
};
for (const v of [20, 40, 60, 80]) {
  slide(v);
  const shown = ids.m0.textContent;
  ids.labRecord.onclick();
  assert.equal(run('labRows().at(-1).Vtext'), shown);
}
assert.equal(run('labRows().length'), 4);
assert.equal(ids.labTable.children.length, 5);
assert.equal(ids.labResult.textContent, '', '預設不顯示擬合');
ids.labFit.checked = true;
ids.labFit.listeners.change();
assert.match(ids.labResult.textContent, /電阻 = 1000 ÷ 斜率/);
assert.equal(ids.labReferenceText.textContent, '');
ids.labReference.onclick();
assert.match(ids.labReferenceText.textContent, new RegExp('待測電阻真值：' + truth + ' Ω'));
// 圖表面板畫學生的數據
run('setPlotVisible(true); render()');
assert.match(ids.plotScope.textContent, /你的數據.*擬合/);
// 換接法是另一張表，參考值重新隱藏；換回來資料還在
run(`assignParam(def.params.find(p => p.id === 'conn'), 1); setup(false)`);
assert.equal(run('labRows().length'), 0);
assert.equal(ids.labReferenceText.textContent, '');
run(`assignParam(def.params.find(p => p.id === 'conn'), 0); setup(false)`);
assert.equal(run('labRows().length'), 4);
ids.labExport.onclick();
assert.equal(downloads.at(-1).trim().split('\r\n').length, 6);
assert.ok(!downloads.at(-1).includes(String(truth) + ','));
// 參數還原仍保留待測量；刪除、清除
run('restoreDefaults()');
assert.equal(run('params.rm'), truth);
ids.labUndo.onclick();
assert.equal(run('labRows().length'), 3);
ids.labClear.onclick();
assert.equal(run('labRows().length'), 0);
assert.equal(ids.labReference.disabled, true, '沒有自己的數據不能看參考值');
// 超出量程不能記錄
run(`assignParam(def.params.find(p => p.id === 'arange'), 0); setup(false)`);
assert.equal(ids.labRecord.disabled, true);
ids.labRecord.onclick();
assert.equal(run('labRows().length'), 0);
// 關閉後還原預設
ids.labToggle.checked = false;
ids.labToggle.listeners.change();
assert.equal(run('params.rm'), 300);
assert.equal(ids['control-rm'].hidden, false);
// 網址帶組別直接進入；不合法的組別視為關閉
run(`selectExperiment('microwave-bench', false, { lab: '12', mode: '3', f: '8' })`);
assert.equal(run('labActive()'), true);
assert.equal(run('params.f'), Mechanics.defs.find(d => d.id === 'microwave-bench').lab.unknown(12).f);
assert.equal(ids['control-f'].hidden, true);
for (const bad of ['0', '41', '2.5', 'x', '']) {
  run(`selectExperiment('microwave-bench', false, { lab: ${JSON.stringify(bad)} })`);
  assert.equal(run('labActive()'), false, bad);
}
// 學習單：每個有 lab 的實驗都有學生版與教師版；表格欄數一致；教師參考值與模型相同
const { LabSheets } = require('../assets/lab-sheets.js');
assert.deepEqual(Object.keys(LabSheets).sort(), labs.map(d => d.id).sort());
for (const [id, sheet] of Object.entries(LabSheets)) {
  for (const q of sheet.tables) for (const row of q.rows) assert.equal(row.length, q.head.length, id + q.title);
  const answers = sheet.teacher.answers(Mechanics),
    unknown = Mechanics.defs.find(d => d.id === id).lab.unknown(4);
  assert.equal(answers.of(4).length, answers.head.length - 1);
  assert.equal(+answers.of(4)[0], id === 'ohm-multimeter' ? unknown.rm : unknown.f);
  // 學生版不能出現教師參考值的欄位
  assert.ok(!JSON.stringify([sheet.steps, sheet.tables, sheet.conclude]).includes('參考值（'));
}
console.log('PASS lab mode: fit and type-A statistics, seeded noise, toggle keeps time, hidden truth, recording, reference gating, URL');
