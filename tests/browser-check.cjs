'use strict';
// 用真實 Chrome 開啟要發布的網站（tools/build-site.cjs 的輸出），逐一檢查全部實驗：
// 沒有例外、console 錯誤或載入失敗；畫布有內容；播放後時間會前進；手機寬度（375、320 px）沒有內容超出螢幕。
// 不比對像素，也不判斷標籤是否重疊或教學是否清楚，那些仍需人工查看。
// 用法：node tests/browser-check.cjs [實驗 id…]；Chrome 不在常見位置時設定 CHROME_PATH。
const { spawn } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const root = path.join(__dirname, '..');
const PORT = 8797;
const TABS = 4;
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

const chromePath = [
  process.env.CHROME_PATH,
  '/usr/bin/google-chrome',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
].find(file => file && fs.existsSync(file));

async function until(check, what, timeout = 15000) {
  const end = Date.now() + timeout;
  for (;;) {
    const value = await check();
    if (value) return value;
    if (Date.now() > end) throw new Error('逾時：' + what);
    await sleep(50);
  }
}

async function connect(url) {
  const socket = new WebSocket(url);
  await new Promise((resolve, reject) => {
    socket.onopen = resolve;
    socket.onerror = () => reject(new Error('無法連到 Chrome'));
  });
  const waiting = new Map();
  const listeners = new Map();
  let nextId = 0;
  socket.onmessage = event => {
    const message = JSON.parse(event.data);
    if (!message.id) return listeners.get(message.sessionId)?.(message.method, message.params);
    const { resolve, reject } = waiting.get(message.id);
    waiting.delete(message.id);
    if (message.error) reject(new Error(message.error.message));
    else resolve(message.result);
  };
  const send = (method, params = {}, sessionId) =>
    new Promise((resolve, reject) => {
      const id = ++nextId;
      waiting.set(id, { resolve, reject });
      socket.send(JSON.stringify({ id, method, params, sessionId }));
    });
  return { send, listeners };
}

async function openTab({ send, listeners }) {
  const { targetId } = await send('Target.createTarget', { url: 'about:blank', newWindow: true });
  const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
  const tab = { errors: [], loaded: false };
  listeners.set(sessionId, (method, params) => {
    if (method === 'Page.loadEventFired') tab.loaded = true;
    if (method === 'Runtime.exceptionThrown')
      tab.errors.push(params.exceptionDetails.exception?.description || params.exceptionDetails.text);
    if (method === 'Runtime.consoleAPICalled' && params.type === 'error')
      tab.errors.push('console.error: ' + params.args.map(arg => arg.value ?? arg.description).join(' '));
    if (method === 'Network.responseReceived' && params.response.status >= 400 && !/favicon/.test(params.response.url))
      tab.errors.push(params.response.status + ' ' + params.response.url);
  });
  tab.send = (method, params) => send(method, params, sessionId);
  for (const domain of ['Page', 'Runtime', 'Network']) await tab.send(domain + '.enable');
  tab.size = (width, height) =>
    tab.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: width < 768 });
  tab.evaluate = async expression => {
    const result = await tab.send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    if (result.exceptionDetails)
      throw new Error(result.exceptionDetails.exception?.description || result.exceptionDetails.text);
    return result.result.value;
  };
  tab.open = async page => {
    tab.errors.length = 0;
    tab.loaded = false;
    await tab.send('Page.navigate', { url: 'http://127.0.0.1:' + PORT + '/' + page });
    // 電腦忙碌時幾個分頁會一起卡住十幾秒，等久一點避免誤報。
    await until(() => tab.loaded, page + ' 載入', 45000);
  };
  return tab;
}

// 列出手機版右緣超出螢幕的元素。body 是 overflow: hidden，超出的部分不會出現捲軸，只看 scrollWidth 抓不到；
// 一律和固定寬度比較，因為行動模擬下內容過寬時 innerWidth 也會跟著變大。可橫向捲動的列（視角鈕、課本標籤）不算。
const PHONE_WIDTHS = [375, 320];
const cutOff = width => `(() => {
  const scrolls = element => {
    for (let p = element.parentElement; p && p.id !== 'sidebar'; p = p.parentElement)
      if (/auto|scroll/.test(getComputedStyle(p).overflowX)) return true;
    return false;
  };
  return [...document.querySelectorAll('header, header *, .viewport, .bottom *, .sidebar *')]
    .filter(e => e.getClientRects().length && e.getBoundingClientRect().right > ${width} + 1 && !scrolls(e))
    .map(e => e.id || e.className || e.tagName)
    .slice(0, 5)
    .join('、');
})()`;
const canvasColors = `(() => {
  const source = document.querySelector('canvas'), copy = document.createElement('canvas');
  copy.width = 64; copy.height = 48;
  const context = copy.getContext('2d');
  context.drawImage(source, 0, 0, 64, 48);
  return new Set(new Uint32Array(context.getImageData(0, 0, 64, 48).data.buffer)).size;
})()`;

async function checkExperiment(tab, id) {
  const problems = [];
  await tab.size(1280, 800);
  await tab.open('mechanics.html?experiment=' + id);
  const shown = await tab.evaluate('def.id');
  if (shown !== id) problems.push('開成 ' + shown);
  await sleep(100);
  if ((await tab.evaluate(canvasColors)) < 8) problems.push('畫布幾乎空白');
  await tab.evaluate(`document.getElementById('play').click()`);
  await until(() => tab.evaluate('t > 0'), '播放後時間沒有前進', 5000).catch(error => problems.push(error.message));
  for (const width of PHONE_WIDTHS) {
    await tab.size(width, 812);
    await sleep(100);
    const cut = await tab.evaluate(cutOff(width));
    if (cut) problems.push(width + ' px 寬時超出螢幕：' + cut);
  }
  return [...problems, ...tab.errors];
}

async function checkPage(tab, [page, ready]) {
  await tab.size(1280, 800);
  await tab.open(page);
  const problems = [];
  await until(() => tab.evaluate(ready).catch(() => false), page + ' 內容', 5000).catch(e => problems.push(e.message));
  return [...problems, ...tab.errors];
}

async function main() {
  if (!chromePath) throw new Error('找不到 Chrome，請設定 CHROME_PATH');
  const site = spawnTool('tools/build-site.cjs');
  if ((await new Promise(resolve => site.on('close', resolve))) !== 0) throw new Error('build-site 失敗');
  const ids = require('../assets/catalog.js').MechanicsCatalog.map(entry => entry.id);
  const only = process.argv.slice(2);
  for (const id of only) if (!ids.includes(id)) throw new Error('沒有這個實驗：' + id);
  const pages = [
    ['index.html', `location.pathname.endsWith('/library.html')`],
    ['library.html', `document.querySelectorAll('#cards > *').length === ${ids.length + 3}`],
    ['bungee.html', `location.pathname.endsWith('/mechanics.html') && def.id === 'bungee'`],
    ...['', '&teacher=1'].map(q => [
      'worksheet.html?experiment=ohm-multimeter' + q,
      `document.querySelectorAll('#sheet table').length > 0`
    ]),
    ...['projectile.html', 'staircase-projectile.html', 'inclined-projectile.html'].map(p => [
      p,
      canvasColors + ' >= 8'
    ])
  ];
  const queue = [
    ...(only.length ? [] : pages.map(page => [page[0], tab => checkPage(tab, page)])),
    ...(only.length ? only : ids).map(id => [id, tab => checkExperiment(tab, id)])
  ];
  const total = queue.length;
  const failures = [];
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'physics-lab-chrome-'));
  const server = spawnTool('tools/serve.cjs', String(PORT), '--root=artifacts/site');
  const chrome = spawn(
    chromePath,
    [
      '--headless=new',
      '--remote-debugging-port=0',
      '--user-data-dir=' + profile,
      '--no-first-run',
      '--disable-background-timer-throttling',
      '--disable-backgrounding-occluded-windows',
      '--disable-renderer-backgrounding',
      ...(process.env.CI ? ['--no-sandbox'] : [])
    ],
    { stdio: 'ignore' }
  );
  let browser;
  try {
    const portFile = path.join(profile, 'DevToolsActivePort');
    const [port, socketPath] = await until(() => {
      const lines = fs.existsSync(portFile) ? fs.readFileSync(portFile, 'utf8').split('\n') : [];
      return lines.length > 1 && lines;
    }, 'Chrome 啟動');
    await until(
      () =>
        fetch('http://127.0.0.1:' + PORT + '/library.html').then(
          r => r.ok,
          () => false
        ),
      '伺服器啟動'
    );
    if (server.exitCode !== null) throw new Error('埠 ' + PORT + ' 被占用');
    browser = await connect('ws://127.0.0.1:' + port + socketPath);
    await Promise.all(
      Array.from({ length: TABS }, async () => {
        const tab = await openTab(browser);
        while (queue.length) {
          const [name, check] = queue.shift();
          const problems = await check(tab).catch(error => [error.message]);
          if (problems.length) failures.push(name + '：' + [...new Set(problems)].join('；'));
        }
      })
    );
  } finally {
    const closed = new Promise(resolve => chrome.on('close', resolve));
    if (browser) await browser.send('Browser.close').catch(() => {});
    else chrome.kill();
    await Promise.race([closed, sleep(5000)]);
    server.kill();
    // Windows 上 Chrome 偶爾晚一步放開檔案；暫存資料夾刪不掉不代表網站有問題，只提醒。
    try {
      fs.rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
    } catch (error) {
      console.warn('暫存資料夾未刪除：' + error.message);
    }
  }
  if (failures.length) {
    console.error('FAIL: ' + failures.length + ' of ' + total + ' pages\n' + failures.sort().join('\n'));
    process.exit(1);
  }
  console.log('PASS: ' + total + ' pages in real Chrome; no errors, drawn canvas, playback and phone layout.');
  process.exit(0);
}
function spawnTool(file, ...args) {
  return spawn(process.execPath, [path.join(root, file), ...args], {
    cwd: root,
    stdio: ['ignore', 'ignore', 'inherit']
  });
}
main().catch(error => {
  console.error('FAIL: ' + error.message);
  process.exit(1);
});
