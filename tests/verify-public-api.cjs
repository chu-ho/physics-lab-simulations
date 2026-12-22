'use strict';
// 老師分享的連結由頁面檔名、實驗 id 與參數 id 組成，改名或刪除會讓舊連結失效。
// tests/public-api.json 記錄已公開的名稱；--update 只會加入新名稱，不會移除舊的。
// 確定要停用某個名稱時，手動改 JSON，並在 docs/DECISIONS.md 說明。
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, '..');
const file = path.join(__dirname, 'public-api.json');
const { defs } = require('../mechanics-models.js');

const current = {
  pages: fs.readdirSync(root).filter(name => name.endsWith('.html')),
  experiments: Object.fromEntries(defs.map(def => [def.id, def.params.map(param => param.id)]))
};
const saved = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : { pages: [], experiments: {} };
const missing = (before, now) => before.filter(name => !now.includes(name));

if (process.argv.includes('--update')) {
  const merge = (before, now) => [...new Set([...before, ...now])].sort();
  const experiments = {};
  for (const id of merge(Object.keys(saved.experiments), Object.keys(current.experiments)))
    experiments[id] = merge(saved.experiments[id] || [], current.experiments[id] || []);
  const lines = Object.entries(experiments).map(([id, params]) => `    "${id}": ${JSON.stringify(params)}`);
  const pages = merge(saved.pages, current.pages);
  fs.writeFileSync(file, `{\n  "pages": ${JSON.stringify(pages)},\n  "experiments": {\n${lines.join(',\n')}\n  }\n}\n`);
  console.log('Wrote tests/public-api.json');
} else {
  const broken = missing(saved.pages, current.pages).map(page => '頁面 ' + page);
  const unlisted = missing(current.pages, saved.pages);
  for (const [id, params] of Object.entries(saved.experiments)) {
    if (!current.experiments[id]) broken.push('實驗 ' + id);
    else broken.push(...missing(params, current.experiments[id]).map(param => '參數 ' + id + '.' + param));
  }
  for (const [id, params] of Object.entries(current.experiments))
    unlisted.push(...missing(params, saved.experiments[id] || []).map(param => id + '.' + param));
  unlisted.push(...missing(Object.keys(current.experiments), Object.keys(saved.experiments)));
  assert.deepEqual(broken, [], '已公開的名稱消失，舊的分享連結會失效');
  assert.deepEqual(unlisted, [], '新名稱尚未記錄，請執行 npm run build');
  console.log(
    'PASS: public links stay valid for ' + defs.length + ' experiments and ' + current.pages.length + ' pages.'
  );
}
