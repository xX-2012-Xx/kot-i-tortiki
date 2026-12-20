/* Рендер иконки и обложки из tools/promo.html через headless Edge (CDP, без зависимостей).
 * Запуск из папки game:  node tools/make-promo.mjs
 * Результат:
 *   store/icon-512.png        — иконка 512×512 для Яндекс Игр
 *   store/cover-800x470.png   — обложка 800×470 для Яндекс Игр
 */
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import os from 'node:os';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'store');
const PORT = 8124;
const CDP_PORT = 9334;
const BROWSER = [
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe'
].find(p => fs.existsSync(p));
if (!BROWSER) throw new Error('Edge/Chrome not found');

const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.woff2': 'font/woff2', '.png': 'image/png' };
/* Торт-платформы для промо рисуются тем же кодом, что и в игре:
   вырезаем функции отрисовки из game.js и отдаём как /cake-art.js. */
function cakeArtSource() {
  const src = fs.readFileSync(path.join(ROOT, 'game.js'), 'utf8');
  const start = src.indexOf("const PF_OLE = '#3b2a45';");
  const end = src.indexOf('/* Платформа рисуется один раз в офскрин-канвас');
  if (start === -1 || end === -1 || end <= start) throw new Error('cake art markers not found in game.js');
  return `(function(){\n${src.slice(start, end)}\nwindow.drawCakePlatform = drawCakePlatform;\n})();`;
}
const server = http.createServer((req, res) => {
  const rel = decodeURIComponent(req.url.split('?')[0]).replace(/^\/+/, '');
  if (rel === 'cake-art.js') {
    res.writeHead(200, { 'content-type': 'text/javascript; charset=utf-8' });
    res.end(cakeArtSource());
    return;
  }
  const file = path.join(ROOT, rel);
  if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end('nf'); return; }
  res.writeHead(200, { 'content-type': MIME[path.extname(file)] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});
await new Promise(r => server.listen(PORT, '127.0.0.1', r));

const profileDir = fs.mkdtempSync(path.join(os.tmpdir(), 'cc-promo-'));
const proc = spawn(BROWSER, [
  '--headless=new', '--disable-gpu', '--hide-scrollbars', '--no-first-run', '--no-default-browser-check',
  '--force-device-scale-factor=1', `--remote-debugging-port=${CDP_PORT}`, `--user-data-dir=${profileDir}`, 'about:blank'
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

await send('Page.enable');
await send('Runtime.enable');

async function render(type, w, h, outName) {
  await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: false });
  events.length = 0;
  await send('Page.navigate', { url: `http://127.0.0.1:${PORT}/tools/promo.html?type=${type}` });
  for (let i = 0; i < 100; i++) {
    const ok = await evalJs('document.title === "ready"').catch(() => false);
    if (ok) break;
    await sleep(100);
  }
  await sleep(250);
  const r = await send('Page.captureScreenshot', { format: 'png', clip: { x: 0, y: 0, width: w, height: h, scale: 1 } });
  fs.writeFileSync(path.join(OUT, outName), Buffer.from(r.data, 'base64'));
  console.log('saved', outName, w + 'x' + h);
}

fs.mkdirSync(OUT, { recursive: true });
await render('icon', 512, 512, 'icon-512.png');
await render('cover', 800, 470, 'cover-800x470.png');
await render('itchcover', 630, 500, 'cover-itch-630x500.png');

ws.close();
proc.kill();
server.close();
await sleep(300);
try { fs.rmSync(profileDir, { recursive: true, force: true }); } catch (e) { /* ignore */ }
