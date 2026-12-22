'use strict';
// 組出要發布到 GitHub Pages 的檔案：只含網站執行需要的內容，不含 docs、research、tests、tools。
// 用法：node tools/build-site.cjs [輸出資料夾]，預設 artifacts/site（每次重建）。
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const root = path.resolve(__dirname, '..');
const out = path.resolve(root, process.argv[2] || 'artifacts/site');
assert.ok(out.startsWith(path.join(root, 'artifacts') + path.sep), '輸出必須在 artifacts/ 底下');

const pages = fs.readdirSync(root).filter(name => name.endsWith('.html'));
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });
for (const name of [...pages, 'mechanics-models.js', 'assets', 'models', 'LICENSE', 'LICENSE-CONTENT.md'])
  fs.cpSync(path.join(root, name), path.join(out, name), { recursive: true });

// 發布內容必須自足：頁面連結與按需載入的檔案都要在輸出裡。
for (const page of pages)
  for (const [, link] of fs.readFileSync(path.join(out, page), 'utf8').matchAll(/(?:href|src)="([^"#]+)"/g))
    if (!/^(https?:|data:)/.test(link))
      assert.ok(fs.existsSync(path.join(out, link.split(/[?#]/)[0])), page + ' 連到未發布的檔案 ' + link);
const { MechanicsCatalog } = require(path.join(out, 'assets/catalog.js'));
for (const file of new Set(MechanicsCatalog.flatMap(entry => entry.files)))
  assert.ok(fs.existsSync(path.join(out, file)), '未發布 ' + file);
console.log('PASS: site with ' + pages.length + ' pages in ' + path.relative(root, out));
