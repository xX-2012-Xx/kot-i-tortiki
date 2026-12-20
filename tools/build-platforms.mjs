/* Сборка архивов игры «Кот и Тортики» для площадок.
 *
 * Запуск (из папки game):  node tools/build-platforms.mjs
 * Результат:
 *   dist/itch/index.html ...          — сборка для itch.io (без изменений)
 *   dist/yandex/index.html ...        — сборка для Яндекс Игр (SDK /sdk.js + platform-yandex.js)
 *   dist/kot-i-tortiki-itch.zip       — архив для загрузки на itch.io
 *   dist/kot-i-tortiki-yandex.zip     — архив для загрузки в Консоль Яндекс Игр
 *
 * Никаких внешних зависимостей: zip пишется вручную (deflate + CRC32).
 */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIST = path.join(ROOT, 'dist');

const VERSION = '32';

// Файлы и папки, которые попадают на площадки. Всё остальное (server/, qr.png,
// SECURITY.md, tools/, dist/) в архивы не входит.
const FILES = ['index.html', 'config.js', 'data.js', 'langs-extra.js', 'pixelcats.js', 'game.js', 'style.css', 'fonts.css', 'LICENSE'];
const FONT_FILES = ['comfortaa-cyrillic.woff2', 'comfortaa-latin.woff2', 'nunito-cyrillic.woff2', 'nunito-latin.woff2'];

function read(name) {
  return fs.readFileSync(path.join(ROOT, name));
}

function cleanDir(dir) {
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(dir, { recursive: true });
}

function writeFile(dir, rel, buf) {
  const p = path.join(dir, ...rel.split('/'));
  fs.mkdirSync(path.dirname(p), { recursive: true });
  fs.writeFileSync(p, buf);
}

/* ---------- CRC32 и ZIP ---------- */
const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
    t[n] = c >>> 0;
  }
  return t;
})();
function crc32(buf) {
  let c = 0xFFFFFFFF;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xFF] ^ (c >>> 8);
  return (c ^ 0xFFFFFFFF) >>> 0;
}

function makeZip(entries) {
  const locals = [];
  const centrals = [];
  let offset = 0;
  const now = new Date();
  const time = ((now.getHours() & 31) << 11) | ((now.getMinutes() & 63) << 5) | ((Math.floor(now.getSeconds() / 2)) & 31);
  const date = (((now.getFullYear() - 1980) & 127) << 9) | (((now.getMonth() + 1) & 15) << 5) | (now.getDate() & 31);

  for (const { name, data } of entries) {
    const nameBuf = Buffer.from(name, 'utf8');
    const deflated = zlib.deflateRawSync(data, { level: 9 });
    const useDeflate = deflated.length < data.length;
    const body = useDeflate ? deflated : data;
    const method = useDeflate ? 8 : 0;
    const crc = crc32(data);

    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);           // version needed
    local.writeUInt16LE(0x0800, 6);       // flags: UTF-8 names
    local.writeUInt16LE(method, 8);
    local.writeUInt16LE(time, 10);
    local.writeUInt16LE(date, 12);
    local.writeUInt32LE(crc, 14);
    local.writeUInt32LE(body.length, 18);
    local.writeUInt32LE(data.length, 22);
    local.writeUInt16LE(nameBuf.length, 26);
    local.writeUInt16LE(0, 28);           // extra len
    locals.push(local, nameBuf, body);

    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50, 0);
    central.writeUInt16LE(0x031E, 4);     // made by: UNIX, v3.0
    central.writeUInt16LE(20, 6);         // version needed
    central.writeUInt16LE(0x0800, 8);
    central.writeUInt16LE(method, 10);
    central.writeUInt16LE(time, 12);
    central.writeUInt16LE(date, 14);
    central.writeUInt32LE(crc, 16);
    central.writeUInt32LE(body.length, 20);
    central.writeUInt32LE(data.length, 24);
    central.writeUInt16LE(nameBuf.length, 28);
    central.writeUInt16LE(0, 30);         // extra
    central.writeUInt16LE(0, 32);         // comment
    central.writeUInt16LE(0, 34);         // disk
    central.writeUInt16LE(0, 36);         // internal attrs
    central.writeUInt32LE((0o100644 << 16) >>> 0, 38); // external attrs: -rw-r--r--
    central.writeUInt32LE(offset, 42);
    centrals.push(central, nameBuf);

    offset += local.length + nameBuf.length + body.length;
  }

  const centralBuf = Buffer.concat(centrals);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(0, 4);
  eocd.writeUInt16LE(0, 6);
  eocd.writeUInt16LE(entries.length, 8);
  eocd.writeUInt16LE(entries.length, 10);
  eocd.writeUInt32LE(centralBuf.length, 12);
  eocd.writeUInt32LE(offset, 16);
  eocd.writeUInt16LE(0, 20);
  return Buffer.concat([...locals, centralBuf, eocd]);
}

/* ---------- Сборки ---------- */
function baseEntries() {
  const out = [];
  for (const name of FILES) out.push({ name, data: read(name) });
  for (const f of FONT_FILES) out.push({ name: 'fonts/' + f, data: read('fonts/' + f) });
  return out;
}

function yandexIndex(html) {
  let s = html;
  // 1. Убираем нашу строгую CSP: Яндекс Игр сам добавляет свою meta CSP.
  //    Наша connect-src не пускала бы SDK к yandex-хостам.
  const cspRe = /<meta http-equiv="Content-Security-Policy"[^>]*>\s*\r?\n?/i;
  if (!cspRe.test(s)) throw new Error('CSP meta not found in index.html');
  s = s.replace(cspRe, '');
  // 2. SDK подключается из корня (Яндекс сам проксирует /sdk.js в архиве на своём сервере).
  s = s.replace('</head>', '<script src="/sdk.js"></script>\n</head>');
  // 3. Наш мост к SDK — после game.js.
  s = s.replace(
    /(<script src="game\.js\?v=\d+"><\/script>)/,
    `$1\n<script src="platform-yandex.js?v=${VERSION}"></script>`
  );
  return s;
}

function writeBuild(dirName, entries) {
  const dir = path.join(DIST, dirName);
  cleanDir(dir);
  for (const e of entries) writeFile(dir, e.name, e.data);
  return dir;
}

function zipEntries(entries, zipName) {
  const buf = makeZip(entries);
  fs.writeFileSync(path.join(DIST, zipName), buf);
  return buf;
}

function main() {
  fs.mkdirSync(DIST, { recursive: true });

  // --- itch.io ---
  const itch = baseEntries();
  const itchDir = writeBuild('itch', itch);
  zipEntries([...itch].sort((a, b) => a.name.localeCompare(b.name)), 'kot-i-tortiki-itch.zip');

  // --- Яндекс Игры ---
  const yandex = baseEntries().map(e => (e.name === 'index.html'
    ? { name: e.name, data: Buffer.from(yandexIndex(e.data.toString('utf8')), 'utf8') }
    : e));
  yandex.push({ name: 'platform-yandex.js', data: read('platform-yandex.js') });
  const yandexDir = writeBuild('yandex', yandex);
  zipEntries([...yandex].sort((a, b) => a.name.localeCompare(b.name)), 'kot-i-tortiki-yandex.zip');

  const list = entries => entries.map(e => e.name).join(', ');
  console.log('itch.io  ->', itchDir, '|', list(itch));
  console.log('yandex   ->', yandexDir, '|', list(yandex));
  for (const z of ['kot-i-tortiki-itch.zip', 'kot-i-tortiki-yandex.zip']) {
    const p = path.join(DIST, z);
    console.log(z, (fs.statSync(p).size / 1024).toFixed(1) + ' KB');
  }
}

main();
