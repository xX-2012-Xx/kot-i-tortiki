/* Снятие реальных скриншотов игры через headless Edge (CDP, без зависимостей).
 * Запуск из папки game:  node tools/screenshots.mjs
 * Результат: store/screenshots/menu.png, game-1.png, game-2.png (1280x720, 16:9)
 */
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import os from 'node:os';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SITE = path.join(ROOT, 'dist', 'itch');
const OUT = path.join(ROOT, 'store', 'screenshots');
const PORT = 8123;
const CDP_PORT = 9333;

const EDGE_CANDIDATES = [
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe'
];
const BROWSER = EDGE_CANDIDATES.find(p => fs.existsSync(p));
if (!BROWSER) throw new Error('Edge/Chrome not found');

const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.woff2': 'font/woff2', '.png': 'image/png' };
const server = http.createServer((req, res) => {
  const rel = decodeURIComponent(req.url.split('?')[0]).replace(/^\/+/, '') || 'index.html';
  const file = path.join(SITE, rel);
  if (!file.startsWith(SITE) || !fs.existsSync(file)) { res.writeHead(404); res.end('nf'); return; }
  res.writeHead(200, { 'content-type': MIME[path.extname(file)] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});
await new Promise(r => server.listen(PORT, '127.0.0.1', r));

const profileDir = fs.mkdtempSync(path.join(os.tmpdir(), 'cc-edge-'));
const proc = spawn(BROWSER, [
  '--headless=new', '--disable-gpu', '--hide-scrollbars', '--no-first-run', '--no-default-browser-check',
  '--autoplay-policy=no-user-gesture-required', '--force-device-scale-factor=1',
  `--remote-debugging-port=${CDP_PORT}`, `--user-data-dir=${profileDir}`, '--window-size=1280,720', 'about:blank'
], { stdio: 'ignore' });

const sleep = ms => new Promise(r => setTimeout(r, ms));
async function getTarget() {
  for (let i = 0; i < 60; i++) {
    try {
      const list = await (await fetch(`http://127.0.0.1:${CDP_PORT}/json/list`)).json();
      const t = list.find(x => x.type === 'page');
      if (t) return t;
    } catch (e) { /* not ready */ }
    await sleep(250);
  }
  throw new Error('CDP target timeout');
}

const target = await getTarget();
const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
let seq = 0;
const pending = new Map();
const events = [];
ws.onmessage = ev => {
  const msg = JSON.parse(ev.data);
  if (msg.id && pending.has(msg.id)) {
    const { res, rej } = pending.get(msg.id); pending.delete(msg.id);
    msg.error ? rej(new Error(msg.error.message)) : res(msg.result);
  } else if (msg.method) events.push(msg.method);
};
function send(method, params = {}) {
  const id = ++seq;
  ws.send(JSON.stringify({ id, method, params }));
  return new Promise((res, rej) => pending.set(id, { res, rej }));
}
async function evalJs(expression) {
  const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
  if (r.exceptionDetails) throw new Error('eval failed: ' + JSON.stringify(r.exceptionDetails));
  return r.result.value;
}
async function waitLoad(ms = 15000) {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) {
    const ok = await evalJs('document.readyState === "complete"').catch(() => false);
    if (ok && events.includes('Page.loadEventFired')) { await sleep(300); return; }
    await sleep(100);
  }
  throw new Error('load timeout');
}
async function navigate(url) {
  events.length = 0;
  await send('Page.navigate', { url });
  await waitLoad();
}
async function shot(name) {
  const r = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
  fs.writeFileSync(path.join(OUT, name), Buffer.from(r.data, 'base64'));
  console.log('saved', name);
}

fs.mkdirSync(OUT, { recursive: true });
await send('Page.enable');
await send('Runtime.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });

const url = `http://127.0.0.1:${PORT}/index.html`;
await navigate(url);
// Профиль с ником и прогрессом, чтобы не было модалки первого запуска.
await evalJs(`localStorage.setItem('cat-cakes-runner-v1', JSON.stringify({
  v: 5, lang: 'ru', nick: 'Снежок', pid: 'p-demo-123456', sweets: 240,
  best: 342, bestSweets: 118, xp: 1650, sound: false
}))`);
await navigate(url);
await sleep(900);
await shot('menu.png');

// Старт забега и прыжки, чтобы на кадре был живой геймплей.
await evalJs(`document.querySelector('[data-act="play"]').click()`);
await evalJs(`window.__jumpTimer = setInterval(() => {
  try { if (game.state === 'playing') doJump(); } catch (e) {}
}, 420)`);
await sleep(2600);
await shot('game-1.png');
await sleep(1500);
await shot('game-2.png');
await evalJs('clearInterval(window.__jumpTimer)');

ws.close();
proc.kill();
server.close();
await sleep(300);
try { fs.rmSync(profileDir, { recursive: true, force: true }); } catch (e) { /* ignore */ }
console.log('done ->', OUT);
