'use strict';
// 平行執行本資料夾全部 verify-*.cjs；一次列出所有失敗，不在第一個失敗就停。
// 只跑部分：node tests/verify-all.cjs loading optical（檔名包含任一關鍵字）。
// 平行數預設在 CI 用全部核心、本機留一個核心；可用環境變數 VERIFY_JOBS 指定（1 為逐一執行）。
const { spawn } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const root = path.join(__dirname, '..');
const only = process.argv.slice(2);
const files = fs
  .readdirSync(__dirname)
  .filter(
    f => /^verify-.*\.cjs$/.test(f) && f !== 'verify-all.cjs' && (!only.length || only.some(word => f.includes(word)))
  )
  .sort();
// verify-mechanics 最久，切成數段（見該檔 VERIFY_PART）；最久的先排，避免最後只剩它在執行。
const PARTS = 8;
const slow = ['verify-mechanics.cjs', 'verify-loading.cjs'];
const queue = [...files.filter(f => slow.includes(f)).reverse(), ...files.filter(f => !slow.includes(f))].flatMap(
  file =>
    file === 'verify-mechanics.cjs'
      ? Array.from({ length: PARTS }, (_, k) => ({ file, part: k + '/' + PARTS }))
      : [{ file, part: '' }]
);
const jobs = Math.max(1, Number(process.env.VERIFY_JOBS) || os.availableParallelism() - (process.env.CI ? 0 : 1));
const failed = [];

function run({ file, part }) {
  const name = file + (part && ' (part ' + part + ')');
  const env = { ...process.env, VERIFY_PART: part || '0/1' };
  return new Promise(resolve => {
    const output = [];
    const child = spawn(process.execPath, [path.join(__dirname, file)], { cwd: root, env });
    child.stdout.on('data', chunk => output.push(chunk));
    child.stderr.on('data', chunk => output.push(chunk));
    child.on('error', error => output.push(Buffer.from(String(error) + '\n')));
    child.on('close', code => {
      if (code !== 0) failed.push(name);
      process.stdout.write((code === 0 ? '' : '\nFAIL: ' + name + '\n') + Buffer.concat(output));
      resolve();
    });
  });
}
async function worker() {
  while (queue.length) await run(queue.shift());
}

if (!files.length) {
  console.error('沒有符合的驗證檔：' + only.join(' '));
  process.exit(1);
}
Promise.all(Array.from({ length: jobs }, worker)).then(() => {
  if (failed.length) {
    console.error('\nFAIL: ' + failed.length + ' verifier runs: ' + failed.sort().join(', '));
    process.exitCode = 1;
    return;
  }
  if (only.length) {
    console.log('PASS: ' + files.length + ' selected verifier files (not the full suite).');
    return;
  }
  const count = require('../mechanics-models.js').defs.length + 3;
  console.log('PASS: complete ' + count + '-experiment verification suite (' + files.length + ' verifier files).');
});
