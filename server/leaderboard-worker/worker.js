/**
 * Cloudflare Worker: API рейтинга для игры «Кот и Тортики».
 *
 * Привязка KV:  LB   (создать: wrangler kv namespace create LB)
 * Переменные:   ALLOWED_ORIGINS — список origin'ов через запятую (см. wrangler.toml)
 *               RL_SALT         — необязательная соль для хеширования IP (wrangler secret put RL_SALT)
 *
 * Эндпоинты:
 *   GET  /scores     -> { v: 1, scores: [{ i, n, d, t }, ...] }   (топ-200, только чтение;
 *                       i — непрозрачный публичный id = pubIdOf(pid), сам pid наружу не отдаётся)
 *   POST /run/start  тело { v: 1, p, s } -> { v: 1, ok: true, token, ttl }
 *   POST /score      тело { v: 1, p, s, n, d, r? } -> { v: 1, ok: true, scores: [...] }
 *                    p — внутренний pid игрока, s — его секрет (доказательство владения),
 *                    r — одноразовый токен забега (обязателен для новой записи или рекорда;
 *                    для смены ника при том же расстоянии не нужен, но секрет нужен всегда).
 *
 * Защита от подделки рекордов (уровень 1 + владение pid):
 *   - клиент хранит секретный ключ (profile.secret, 32 случайных байта) и присылает его в поле s;
 *     сервер хранит только SHA-256 хеш секрета в записи (h) и сверяет его при каждом запросе;
 *   - старые записи без h (миграция): первый запрос с валидным секретом привязывает секрет
 *     к записи (TOFU), сам рекорд и ник при этом сохраняются;
 *   - сервер выдаёт одноразовый токен забега на старте (POST /run/start) и хранит время старта в KV;
 *   - при новой записи/рекорде /score требует токен, проверяет, что он принадлежит этому pid,
 *     не истёк, не использован, и что заявленная дистанция физически возможна за прошедшее время
 *     (максимальная скорость игры * время + небольшой запас);
 *   - токен гасится после принятия рекорда.
 *
 * Каждый игрок хранится под своим ключом score:<pid>, поэтому один клиент
 * не может перезаписать или удалить чужие записи. Рекорд только повышается,
 * ник можно сменить при том же расстоянии (с секретом владельца).
 */

const MAX_ENTRIES = 200;
const NAME_MAX = 16;
const PID_RE = /^p-[a-z0-9-]{6,48}$/;
const NAME_RE = /^[\p{L}\p{N} '-]+$/u;
const BAD_CTRL_RE = /[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\ufeff]/;
const MAX_DIST = 999999;
const MAX_BODY = 1024;
const RATE_LIMIT_PER_MIN = 12;       // отправок рекорда в минуту с IP
const RUN_START_LIMIT_PER_MIN = 30;  // стартов забега в минуту с IP
const RUN_TOKEN_RE = /^r-[a-f0-9]{24,48}$/;
const SECRET_RE = /^[a-f0-9]{32,128}$/; // секрет владельца pid (hex, ≥ 128 бит)
const RUN_TTL_SEC = 6 * 60 * 60;     // токен забега живёт 6 часов
/* Максимальная горизонтальная скорость в игре:
   250 px/s * 1.10 (черта racer) * 1.25 (легендарная редкость) * 1.42 (10/10 прокачки скорости) / 40 px на метр */
const MAX_SPEED_MPS = 12.21;
const DIST_SLACK_M = 3;              // запас на округления и таймеры
const KV_PREFIX = 'score:';
const RUN_PREFIX = 'run:';
const RATE_PREFIX = 'rl:';

/* Короткий список грубых корней (основная фильтрация — на клиенте). */
const BAD_ROOTS = [
  'fuck', 'shit', 'bitch', 'cunt', 'asshole', 'dick', 'pussy', 'whore', 'slut',
  'nigger', 'nigga', 'faggot', 'retard', 'porn', 'hitler', 'nazi',
  'pizd', 'ebal', 'yebal', 'suka', 'blya', 'huy', 'hui', 'mudak', 'gandon', 'dolboeb',
  'pendej', 'mierda', 'puta', 'puto', 'cabron', 'verga', 'zorra', 'chinga', 'maricon'
];

function allowedOrigins(env) {
  return String(env.ALLOWED_ORIGINS || '')
    .split(',')
    .map(s => s.trim())
    .filter(Boolean);
}

/* Точное совпадение или шаблон с поддоменом: https://*.itch.zone */
function originAllowed(origin, env) {
  if (!origin) return false;
  return allowedOrigins(env).some(p => {
    if (p === origin) return true;
    const i = p.indexOf('://*.');
    if (i === -1) return false;
    const scheme = p.slice(0, i + 3);      // "https://"
    const suffix = p.slice(i + 5);         // "itch.zone" (после "://*.")
    if (!origin.startsWith(scheme)) return false;
    const host = origin.slice(scheme.length);
    return host.length > suffix.length + 1 && host.endsWith('.' + suffix);
  });
}

function corsHeaders(origin, env) {
  const h = { 'Vary': 'Origin' };
  if (originAllowed(origin, env)) {
    h['Access-Control-Allow-Origin'] = origin;
    h['Access-Control-Allow-Methods'] = 'GET, POST, OPTIONS';
    h['Access-Control-Allow-Headers'] = 'content-type, accept';
    h['Access-Control-Max-Age'] = '86400';
  }
  return h;
}

function json(data, status, origin, env, extra) {
  return new Response(JSON.stringify(data), {
    status: status || 200,
    headers: Object.assign({
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
      'x-content-type-options': 'nosniff',
      'referrer-policy': 'no-referrer'
    }, corsHeaders(origin, env), extra || {})
  });
}

function cleanName(raw) {
  if (typeof raw !== 'string') return null;
  let s = raw.normalize('NFC').replace(/[\u2019\u2018`\u00b4]/g, "'").replace(/\s+/g, ' ').trim();
  if (!s || s.length > NAME_MAX) return null;
  if (BAD_CTRL_RE.test(s)) return null;
  if (!NAME_RE.test(s)) return null;
  const letters = s.replace(/[^\p{L}]/gu, '');
  if (letters.length < 2) return null;
  const low = s.toLowerCase().replace(/[\u0451]/g, '\u0435');
  if (BAD_ROOTS.some(w => low.includes(w))) return null;
  return s;
}

async function ipHash(request, env) {
  const ip = request.headers.get('cf-connecting-ip') || '';
  const data = new TextEncoder().encode(ip + '|' + String(env.RL_SALT || 'cat-cakes-lb'));
  const digest = await crypto.subtle.digest('SHA-256', data);
  return [...new Uint8Array(digest)].slice(0, 12).map(b => b.toString(16).padStart(2, '0')).join('');
}

async function rateLimited(request, env, scope, limit) {
  const minute = Math.floor(Date.now() / 60000);
  const key = RATE_PREFIX + scope + ':' + (await ipHash(request, env)) + ':' + minute;
  const cur = parseInt(await env.LB.get(key), 10) || 0;
  if (cur >= limit) return true;
  await env.LB.put(key, String(cur + 1), { expirationTtl: 120 });
  return false;
}

function makeRunToken() {
  const bytes = new Uint8Array(18);
  crypto.getRandomValues(bytes);
  return 'r-' + [...bytes].map(b => b.toString(16).padStart(2, '0')).join('');
}

/* Непрозрачный публичный id игрока: детерминированный хеш от внутреннего pid.
   Отдаётся в /scores вместо pid; сам pid остаётся только ключом в KV и в теле запросов.
   ВАЖНО: та же функция продублирована в game.js (pubIdOf) — менять синхронно. */
function pubIdOf(pid) {
  const s = 'cat-pub-v1|' + String(pid == null ? '' : pid);
  let h1 = 0x811c9dc5, h2 = 0x9747b28c;
  for (let k = 0; k < s.length; k++) {
    const c = s.charCodeAt(k);
    h1 = Math.imul(h1 ^ c, 0x01000193) >>> 0;
    h2 = Math.imul(h2 ^ c, 0x5bd1e995) >>> 0;
    h2 = (h2 ^ (h2 >>> 15)) >>> 0;
  }
  const hex = n => (n >>> 0).toString(16).padStart(8, '0');
  return 'u-' + hex(h1) + hex(h2);
}

/* Хеш секрета владельца pid (секрет — 32+ случайных байта, поэтому соль-«перец» не нужен). */
async function ownerHash(pid, secret) {
  const data = new TextEncoder().encode('cat-auth-v1|' + pid + '|' + secret);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return [...new Uint8Array(digest)].map(b => b.toString(16).padStart(2, '0')).join('');
}

function safeEqualHex(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}

const SCORE_TTL_SEC = 60 * 60 * 24 * 90;

async function readJson(request) {
  const declaredLen = Number(request.headers.get('content-length') || 0);
  if (declaredLen > MAX_BODY) return { error: 'too_large', status: 413 };
  const ct = (request.headers.get('content-type') || '').toLowerCase();
  if (!ct.includes('application/json')) return { error: 'bad_content_type', status: 415 };
  const text = await request.text();
  if (text.length > MAX_BODY) return { error: 'too_large', status: 413 };
  let body = null;
  try { body = JSON.parse(text); } catch (e) { body = null; }
  if (!body || typeof body !== 'object' || Array.isArray(body)) return { error: 'bad_json', status: 400 };
  return { body };
}

async function listScores(env) {
  const out = [];
  let cursor;
  do {
    const res = await env.LB.list({ prefix: KV_PREFIX, cursor, limit: 1000 });
    const keys = (res.keys || []).map(k => k.name);
    if (keys.length) {
      const map = await env.LB.get(keys, 'json');
      if (map) for (const v of map.values()) if (v) out.push(v);
    }
    cursor = res.list_complete ? null : res.cursor;
  } while (cursor);
  out.sort((a, b) => b.d - a.d || a.t - b.t);
  return out.slice(0, MAX_ENTRIES).map(e => ({ i: pubIdOf(e.p), n: e.n, d: e.d, t: e.t }));
}

async function handleRunStart(request, env, origin) {
  if (!env.LB) return json({ ok: false, error: 'kv_not_configured' }, 500, origin, env);
  const parsed = await readJson(request);
  if (parsed.error) return json({ ok: false, error: parsed.error }, parsed.status, origin, env);
  if (await rateLimited(request, env, 'run', RUN_START_LIMIT_PER_MIN)) {
    return json({ ok: false, error: 'rate_limited' }, 429, origin, env, { 'retry-after': '60' });
  }
  const p = typeof parsed.body.p === 'string' ? parsed.body.p : '';
  if (!PID_RE.test(p)) return json({ ok: false, error: 'bad_pid' }, 400, origin, env);
  const s = typeof parsed.body.s === 'string' ? parsed.body.s : '';
  if (!SECRET_RE.test(s)) return json({ ok: false, error: 'bad_secret' }, 400, origin, env);

  // Проверка владения pid: секрет должен совпадать с сохранённым хешем;
  // старую запись без хеша первый валидный запрос привязывает к секрету (TOFU).
  const h = await ownerHash(p, s);
  const key = KV_PREFIX + p;
  const prev = await env.LB.get(key, 'json');
  if (prev && prev.h && !safeEqualHex(prev.h, h)) {
    return json({ ok: false, error: 'bad_secret' }, 403, origin, env);
  }
  if (prev && !prev.h) {
    const claimed = { p: prev.p || p, n: prev.n, d: prev.d, t: prev.t, h };
    await env.LB.put(key, JSON.stringify(claimed), { expirationTtl: SCORE_TTL_SEC });
  }

  const token = makeRunToken();
  await env.LB.put(RUN_PREFIX + token, JSON.stringify({ p, t: Date.now() }), { expirationTtl: RUN_TTL_SEC });
  return json({ v: 1, ok: true, token, ttl: RUN_TTL_SEC }, 200, origin, env);
}

async function handleScore(request, env, origin) {
  if (!env.LB) return json({ ok: false, error: 'kv_not_configured' }, 500, origin, env);
  const parsed = await readJson(request);
  if (parsed.error) return json({ ok: false, error: parsed.error }, parsed.status, origin, env);
  if (await rateLimited(request, env, 'score', RATE_LIMIT_PER_MIN)) {
    return json({ ok: false, error: 'rate_limited' }, 429, origin, env, { 'retry-after': '60' });
  }
  const body = parsed.body;
  const p = typeof body.p === 'string' ? body.p : '';
  if (!PID_RE.test(p)) return json({ ok: false, error: 'bad_pid' }, 400, origin, env);
  const s = typeof body.s === 'string' ? body.s : '';
  if (!SECRET_RE.test(s)) return json({ ok: false, error: 'bad_secret' }, 400, origin, env);
  const n = cleanName(body.n);
  if (!n) return json({ ok: false, error: 'bad_name' }, 400, origin, env);
  const d = Number(body.d);
  if (!Number.isInteger(d) || d < 1 || d > MAX_DIST) {
    return json({ ok: false, error: 'bad_distance' }, 400, origin, env);
  }

  const h = await ownerHash(p, s);
  const key = KV_PREFIX + p;
  const prev = await env.LB.get(key, 'json');
  if (prev && prev.h && !safeEqualHex(prev.h, h)) {
    return json({ ok: false, error: 'bad_secret' }, 403, origin, env);
  }
  const owner = (prev && prev.h) ? prev.h : h; // хеш, который будет записан (для legacy — привязка)
  let entry;

  if (prev && prev.d > d) {
    entry = prev; // рекорд не понижаем, ничего не пишем
  } else if (prev && prev.d === d) {
    entry = { p, n, d, t: prev.t || Date.now(), h: owner }; // смена ника при том же рекорде — токен не нужен, секрет проверен
    await env.LB.put(key, JSON.stringify(entry), { expirationTtl: SCORE_TTL_SEC });
  } else {
    // новая запись или новый рекорд — только по одноразовому токену забега
    const token = typeof body.r === 'string' ? body.r : '';
    if (!RUN_TOKEN_RE.test(token)) return json({ ok: false, error: 'run_required' }, 400, origin, env);
    const run = await env.LB.get(RUN_PREFIX + token, 'json');
    if (!run || run.p !== p) return json({ ok: false, error: 'bad_run' }, 400, origin, env);
    const now = Date.now();
    const elapsedMs = now - Number(run.t || 0);
    if (!Number.isFinite(elapsedMs) || elapsedMs < 0 || elapsedMs > RUN_TTL_SEC * 1000) {
      return json({ ok: false, error: 'run_expired' }, 400, origin, env);
    }
    const maxD = Math.floor((elapsedMs / 1000) * MAX_SPEED_MPS) + DIST_SLACK_M;
    if (d > maxD) return json({ ok: false, error: 'implausible' }, 400, origin, env);
    await env.LB.delete(RUN_PREFIX + token); // токен одноразовый
    entry = { p, n, d, t: now, h: owner };
    await env.LB.put(key, JSON.stringify(entry), { expirationTtl: SCORE_TTL_SEC });
  }

  const scores = await listScores(env);
  return json({ v: 1, ok: true, scores }, 200, origin, env);
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const origin = request.headers.get('Origin') || '';

    if (request.method === 'OPTIONS') {
      if (!originAllowed(origin, env)) {
        return new Response(null, { status: 403 });
      }
      return new Response(null, { status: 204, headers: corsHeaders(origin, env) });
    }

    if (url.pathname === '/scores' && request.method === 'GET') {
      if (!env.LB) return json({ ok: false, error: 'kv_not_configured' }, 500, origin, env);
      const scores = await listScores(env);
      return json({ v: 1, scores }, 200, origin, env);
    }

    if (url.pathname === '/run/start' && request.method === 'POST') {
      if (!originAllowed(origin, env)) {
        return json({ ok: false, error: 'origin_not_allowed' }, 403, origin, env);
      }
      return handleRunStart(request, env, origin);
    }

    if (url.pathname === '/score' && request.method === 'POST') {
      if (!originAllowed(origin, env)) {
        return json({ ok: false, error: 'origin_not_allowed' }, 403, origin, env);
      }
      return handleScore(request, env, origin);
    }

    return json({ ok: false, error: 'not_found' }, 404, origin, env);
  }
};
