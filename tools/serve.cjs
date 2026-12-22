'use strict';
// 本機預覽用的靜態伺服器（無外部依賴）。只監聽 127.0.0.1。
// 不用 python -m http.server：Chrome 同時要求多個程式檔時，它在 Windows 上會偶發掉檔，
// 實驗頁就會缺少 mechanics-scenes.js 等檔案而空白（2026-11-25 試玩：8 次冷啟動失敗 3 次，本伺服器 0 次）。
// 用法：node tools/serve.cjs [port] [--root=資料夾]，預設 8765 與 repo 根目錄。
// 產生入口頁縮圖：node tools/serve.cjs [port] --thumbs，開啟印出的 tools/capture-thumbs.html；
// 只有加 --thumbs 時才接受 POST /save-thumb?id=<實驗 id>，把 WebP 寫到 assets/thumbs/<id>.webp。
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const rootOption = process.argv.find(arg => arg.startsWith('--root='));
const root = path.resolve(__dirname, '..', rootOption ? rootOption.slice(7) : '.'),
  port = Number(process.argv[2]) || 8765,
  thumbs = process.argv.includes('--thumbs'),
  types = {
    '.html': 'text/html; charset=utf-8',
    '.js': 'text/javascript; charset=utf-8',
    '.cjs': 'text/javascript; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.md': 'text/markdown; charset=utf-8',
    '.webp': 'image/webp',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.svg': 'image/svg+xml',
    '.wav': 'audio/wav',
    '.mp3': 'audio/mpeg'
  };

http
  .createServer((req, res) => {
    if (thumbs && req.method === 'POST' && req.url.startsWith('/save-thumb')) return saveThumb(req, res);
    let file;
    try {
      const pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
      file = path.join(root, pathname.endsWith('/') ? pathname + 'index.html' : pathname);
    } catch {
      res.writeHead(400).end();
      return;
    }
    if (file !== root && !file.startsWith(root + path.sep)) {
      res.writeHead(403).end();
      return;
    }
    fs.readFile(file, (error, data) => {
      if (error) {
        res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' }).end('找不到 ' + req.url);
        return;
      }
      res.writeHead(200, {
        'content-type': types[path.extname(file).toLowerCase()] || 'application/octet-stream',
        'cache-control': 'no-cache'
      });
      res.end(data);
    });
  })
  .listen(port, '127.0.0.1', () =>
    console.log('http://127.0.0.1:' + port + (thumbs ? '/tools/capture-thumbs.html' : '/library.html'))
  );

// 只接受安全的實驗 id 與 200 KB 以內的 WebP
function saveThumb(req, res) {
  const id = new URL(req.url, 'http://localhost').searchParams.get('id') || '';
  if (!/^[a-z0-9-]+$/.test(id)) {
    res.writeHead(400).end('bad id');
    return;
  }
  const chunks = [];
  req.on('data', c => chunks.push(c));
  req.on('end', () => {
    const body = Buffer.concat(chunks);
    if (body.length > 200_000 || body.subarray(8, 12).toString() !== 'WEBP') {
      res.writeHead(400).end('not a small webp');
      return;
    }
    fs.mkdirSync(path.join(root, 'assets', 'thumbs'), { recursive: true });
    fs.writeFileSync(path.join(root, 'assets', 'thumbs', id + '.webp'), body);
    res.writeHead(200).end('ok ' + body.length);
  });
}
