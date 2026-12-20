/* ============================================================
   КОТ И ТОРТИКИ — кондитерский раннер
   Часть 1: настройки, профиль, звук, рисование кота и сладостей
   ============================================================ */
'use strict';

const $ = id => document.getElementById(id);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const rand = (a, b) => a + Math.random() * (b - a);
const pick = arr => arr[(Math.random() * arr.length) | 0];
const mod = (n, m) => ((n % m) + m) % m;

let VIEW_W = 960;
const VIEW_H = 540;
const VIEW_W_MIN = 820, VIEW_W_MAX = 2200;
/* Насколько камера «ведёт» котика: на широком экране котик левее, чтобы впереди было больше карты */
function camLeadX() { return Math.max(240, Math.round(VIEW_W * 0.2708)); }
const PX_PER_M = 40;
const GRAV = 2200;
const BASE_SPEED = 250;
const BASE_JUMP = 829.5; // +5% к базовому прыжку (было 790)
const PLAT_H = 78;
const CAT_HALF = 15;
const START_X = 120;
const START_PLAT_Y = 420;
const LIVES_MAX = 3;

const BUFF_TIME = 15;
const SLIP_TIME = 0.85;
const SLIP_JUMP_AT = 0.3;
const POUF_BOUNCE_V = 840;
const POUF_AIR_K = 1.0; // в полёте с пуфика сохраняем скорость — перелёт на соседний корж
const TABLE_W = 116, TABLE_H = 180;
const CHAIR_W = 56, CHAIR_SEAT = 60;
const POUF_W = 80, POUF_H = 34;
const CAT_SINK = 5;   // на сколько котик визуально утопает в глазури платформы (а не бежит по самому контуру)
const PROP_SINK = 5;  // на сколько опущена мебель (стул, стол, пуфик) относительно верха платформы
const CUP_W = 36, CUP_H = 40;
/* Облака сахарной ваты — невидимое поле далеко под картой; камера спускается туда при падении */
const CLOUD_FIELD_Y = 840;
const CLOUD_Y = CLOUD_FIELD_Y - 16;
const CLOUD_CAM_Y = 360;
const RESCUE_FALL = 0.42;
const RESCUE_REST = 1.4;
const RESCUE_LIFT = 0.62;
const VASE_SWEETS = 60;
const SKIN_CHANGE_COST = 40;
const BIOME_LEN = 360;
const BIOME_BLEND = 45;

/* ---------------- ПРОФИЛЬ ---------------- */
const LS_KEY = 'cat-cakes-runner-v1';
const PROFILE_V = 5;
const CAT_NAME_MAX = 16;
/* Адрес API рейтинга задаётся в config.js (LB_API). Пусто — локальный режим, без сети. */
function lbApiBase() {
  const raw = (window.GAME_CONFIG && typeof window.GAME_CONFIG.LB_API === 'string') ? window.GAME_CONFIG.LB_API.trim() : '';
  if (!/^https:\/\/[a-z0-9.-]+(:\d+)?(\/[^\s]*)?$/i.test(raw)) return '';
  return raw.replace(/\/+$/, '');
}

function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
}
function locFor(obj, lang) { return (obj && (obj[lang] || obj.ru)) || ''; }

/* --- Контроль имён и ников: только буквы/цифры/пробел/дефис, без мата --- */
const NAME_BAD_ROOTS = [
  // русский
  'хуй', 'хуе', 'хуё', 'хуи', 'хер', 'пизд', 'пизж', 'ебал', 'ебат', 'ебан', 'ебаш', 'ебет', 'ебёт', 'ебу', 'ёбан', 'ёбн',
  'бля', 'бляд', 'блят', 'сука', 'сучк', 'мудак', 'мудил', 'мудоз', 'залуп', 'гандон', 'гондон', 'долбоеб', 'дроч', 'говн',
  'манда', 'шлюх', 'мразь', 'ублюд', 'нахуй', 'нахуя', 'похуй', 'охуе', 'ахуе', 'заеб', 'уеб', 'уёб', 'сран', 'педик',
  'пидор', 'пидар', 'гомик', 'чмо', 'гитлер', 'нацист', 'фашист',
  'дебил', 'идиот', 'кретин', 'дурак', 'тупиц', 'додик',
  // english
  'fuck', 'fuk', 'phuck', 'shit', 'bitch', 'cunt', 'asshole', 'dick', 'cock', 'pussy', 'whore', 'slut', 'bastard',
  'nigger', 'nigga', 'faggot', 'retard', 'motherfuck', 'dumbass', 'wank', 'jizz', 'piss', 'porn', 'hitler', 'nazi', 'kkk',
  // español
  'pendej', 'mierda', 'puta', 'puto', 'cabron', 'joder', 'jodid', 'verga', 'zorra', 'chinga', 'culero', 'culiao',
  'maricon', 'gilipollas', 'coño', 'polla'
];

/* Мат и грубые оскорбления для остальных языков игры.
   Проверяются по нормализованной строке (без диакритики и повторов букв), поэтому
   работают и в родной письменности, и в латинской транслитерации. */
const NAME_BAD_ROOTS_INTL = [
  // français
  'putain', 'connard', 'connasse', 'salope', 'merde', 'encule', 'nique', 'bite', 'couille', 'batard', 'abruti', 'debile',
  'pede', 'tapette', 'filsdepute', 'fdp', 'chier', 'zonard',
  // português
  'caralho', 'buceta', 'viado', 'corno', 'foda', 'merda', 'puta', 'puto', 'piranha', 'arrombado', 'otario', 'cuzao',
  'bosta', 'boiola', 'traveco', 'porra', 'cacete', 'filhadaputa', 'vai toma', 'piroca', 'rola', 'xereca',
  // italiano
  'cazzo', 'troia', 'puttana', 'vaffanculo', 'coglione', 'stronzo', 'merda', 'figa', 'ricchione', 'zoccola', 'minchia',
  'deficiente', 'scemo', 'frocio', 'mignotta', 'cagare', 'culo', 'porca', 'puttaniere', 'negro di merda',
  // türkçe
  'orospu', 'siktir', 'amcik', 'yarrak', 'pezevenk', 'gavat', 'gerizekali', 'salak', 'aptal', 'hain', 'kahpe', 'kaltak',
  'ibne', 'yavsak', 'dangalak', 'kopek', 'serefsiz', 'namussuz', 'sürtük', 'surtuk', 'orosbu cocugu', 'amina koyim',
  // bahasa indonesia / melayu
  'bangsat', 'bajingan', 'kontol', 'memek', 'ngentot', 'jembut', 'kampret', 'keparat', 'brengsek', 'goblok', 'tolol',
  'babi', 'anjing', 'pantek', 'puki', 'kimak', 'lonte', 'pelacur', 'kafir', 'monyet',
  // हिन्दी (деванагари + латиница)
  'मादरचोद', 'भोसड़ी', 'भोसडी', 'चूतिया', 'गांड', 'गान्ड', 'लंड', 'लौड़ा', 'रंडी', 'हरामी', 'कमीना', 'कुत्ता', 'कुत्ते',
  'कुतिया', 'मदरचोद', 'भड़वा', 'लोड़ा', 'बहनचोद', 'बेहेंचोद', 'साला', 'कमबख्त',
  'madarchod', 'bhosdi', 'bhosadi', 'bhosda', 'chutiya', 'chutiye', 'gandu', 'gaand', 'lund', 'lauda', 'randi', 'harami',
  'kameena', 'kutta', 'kutiya', 'bkl', 'bhosdike', 'behenchod', 'bahanchod', 'saala', 'kambakht',
  // বাংলা (нативный + латиница)
  'মাদারচোদ', 'ভোদা', 'চোদ', 'চুদ', 'ল্যাংটা', 'খানকি', 'মাগি', 'হারামি', 'কুত্তা', 'কুত্তি', 'শালা', 'বেজন্মা',
  'ভোঁদা', 'চুতমারানি', 'বোকাচোদা', 'ধান্দা',
  'madarchod', 'bhosda', 'choda', 'chudi', 'khanki', 'magi', 'harami', 'kutta', 'kutti', 'shala', 'chutmarani', 'bokachoda',
  // اردو (нативный + латиница)
  'مادرچود', 'گاند', 'لنڈ', 'لوڈا', 'چتیا', 'چوتیا', 'رنڈی', 'کنجر', 'حرامی', 'کتیا', 'بھوسڑی', 'بھوسدی', 'کمينہ',
  'سالا', 'بدمعاش', 'بہنچود',
  'madarchod', 'bhosdi', 'chutiya', 'gaand', 'lund', 'lauda', 'randi', 'kanjar', 'harami', 'kutta', 'kutiya', 'behenchod',
  // العربية (нативный + латиница)
  'شرموط', 'شرموطة', 'كس', 'زبي', 'زبر', 'خرا', 'خره', 'متناك', 'عرص', 'قحب', 'قحبة', 'منيوك', 'حمار', 'غبي',
  'حقير', 'كلب', 'خول', 'ديوث', 'عاهرة', 'نيك', 'متناكة', 'شرموتة',
  'sharmouta', 'sharmuta', 'kuss', 'zib', 'khara', 'manyak', 'qahba', 'gahba', 'ayr', 'teez', 'khawal', 'dayouth',
  // 中文
  '操你', '肏你', '傻逼', '傻屄', '煞笔', '你妈', '他妈', '妈的', '草泥马', '性交', '做爱', '鸡巴', '屄', '婊子', '贱人',
  '狗屎', '王八蛋', '杂种', '混蛋', '去死', '妈的逼', '你妈的',
  // 日本語
  'まんこ', 'ちんこ', 'ちんぽ', 'おっぱい', 'せっくす', 'きちがい', 'しね', 'くたばれ', 'うんこ', 'うんち', 'ちくび', 'あなる',
  // 한국어
  '씨발', '시발', '개새끼', '병신', '미친놈', '좆', '자지', '보지', '엿먹', '꺼져', '죽어', '닥쳐', '창녀', '걸레', '섹스', '야동'
];
function squashUni(s) {
  const leet = { '0': 'o', '1': 'i', '3': 'e', '4': 'a', '5': 's', '6': 'g', '7': 't', '8': 'b', '@': 'a', '$': 's' };
  let x = String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/ё/g, 'е');
  x = x.replace(/[01345678@$]/g, ch => leet[ch] || ch);
  // убираем огласовки/татвиль (арабский, урду) и всё, кроме букв и цифр
  x = x.replace(/[\u064b-\u065f\u0670\u0640]/g, '').replace(/[^\p{L}\p{N}]/gu, '');
  x = x.replace(/(.)\1+/gu, '$1');
  return x;
}
const NAME_BAD_INTL_SQUASHED = NAME_BAD_ROOTS_INTL.map(squashUni).filter(b => b.length >= 2);
function squashName(s) {
  const leet = { '0': 'o', '1': 'i', '3': 'e', '4': 'a', '5': 's', '6': 'g', '7': 't', '8': 'b', '@': 'a', '$': 's' };
  let x = String(s || '').normalize('NFC').toLowerCase().replace(/ё/g, 'е');
  x = x.replace(/[01345678@$]/g, ch => leet[ch] || ch);
  x = x.replace(/[^a-z\u0430-\u044f]/g, '');
  x = x.replace(/(.)\1+/g, '$1');
  return x;
}
/* Гомоглифы для ловли мата в смешанной раскладке («хyй», «cyka», «fиck») */
const HOMO_LAT2RU = { a: 'а', b: 'в', c: 'с', e: 'е', h: 'н', k: 'к', m: 'м', o: 'о', p: 'р', t: 'т', x: 'х', y: 'у' };
const HOMO_RU2LAT = { а: 'a', в: 'b', с: 'c', е: 'e', и: 'u', н: 'h', к: 'k', м: 'm', о: 'o', р: 'p', т: 't', х: 'x', у: 'y' };
function toRuLook(x) { return x.replace(/[abcehkmoptxy]/g, ch => HOMO_LAT2RU[ch] || ch); }
function toLatLook(x) { return x.replace(/[авсенкмортхуи]/g, ch => HOMO_RU2LAT[ch] || ch); }
const NAME_BAD_SQUASHED = NAME_BAD_ROOTS.map(squashName).filter(b => b.length >= 3);
/* Отдельные обидные слова, которые нельзя ловить подстрокой («лох» внутри «Лохматый») */
const NAME_BAD_WORDS = ['лох', 'лошар', 'лошара', 'лошпед', 'чмо', 'даун', 'дурак', 'дура', 'идиот', 'дебил', 'кретин', 'тупица', 'лохушка'];
function isBadWord(raw) {
  const words = String(raw || '').normalize('NFC').toLowerCase().replace(/ё/g, 'е').split(/[\s'\-]+/);
  return words.some(w => {
    const x = squashName(w);
    return x && NAME_BAD_WORDS.some(b => x === b || ((b === 'лошар' || b === 'лошпед') && x.startsWith(b)));
  });
}

/* Оставляет в строке только буквы, цифры, пробел, дефис и апостроф; режет до 16 символов */
function filterNameInput(s) {
  let x = String(s == null ? '' : s).normalize('NFC')
    .replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\ufeff]/g, '')
    .replace(/[’‘`´]/g, "'")
    .replace(/[^\p{L}\p{M}\p{N} '\-]+/gu, ' ')
    .replace(/\s+/g, ' ')
    .replace(/^[\s'\-]+/, '')
    .replace(/[\s'\-]+$/, '')
    .replace(/-{2,}/g, '-')
    .replace(/'{2,}/g, "'")
    .replace(/ +/g, ' ');
  if (x.length > CAT_NAME_MAX) x = x.slice(0, CAT_NAME_MAX).replace(/[\s'\-]+$/, '');
  return x;
}
function cleanCatName(s) {
  return filterNameInput(s).trim();
}
function isBadName(name) {
  if (isBadWord(name)) return true;
  // Сначала проверяем по нормализованной строке любого алфавита (арабский, урду, хинди, CJK и т.д.)
  const uni = squashUni(name);
  if (uni && NAME_BAD_INTL_SQUASHED.some(b => uni.includes(b))) return true;
  const compact = squashName(name);
  if (!compact) return false;
  const variants = [compact, toRuLook(compact), toLatLook(compact)];
  return variants.some(v => NAME_BAD_SQUASHED.some(b => v.includes(b)));
}
/* Строгая проверка имени/ника. Возвращает { ok, value, key } — key это ключ ошибки i18n */
function validateName(raw, opts) {
  opts = opts || {};
  let s = String(raw == null ? '' : raw).normalize('NFC').replace(/[’‘`´]/g, "'").replace(/\s+/g, ' ').trim();
  if (!s) return opts.allowEmpty ? { ok: true, value: '', key: null } : { ok: false, value: '', key: 'name.errEmpty' };
  if (/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\ufeff]/.test(s) || !/^[\p{L}\p{M}\p{N} '\-]+$/u.test(s)) {
    return { ok: false, value: filterNameInput(s), key: 'name.errChars' };
  }
  const value = s.replace(/^['\-]+|['\-]+$/g, '').replace(/\s+/g, ' ').trim();
  if (value.length > CAT_NAME_MAX) return { ok: false, value: value.slice(0, CAT_NAME_MAX), key: 'name.errLong' };
  const letters = value.replace(/[^\p{L}]/gu, '');
  if (letters.length < 2) return { ok: false, value, key: 'name.errShort' };
  if (isBadName(value)) return { ok: false, value, key: 'name.errBad' };
  return { ok: true, value, key: null };
}
/* Возвращает ключ ошибки i18n или null, если имя допустимо */
function nameProblem(raw, opts) {
  const r = validateName(raw, opts);
  return r.ok ? null : r.key;
}
function randomCatName(lang) {
  const list = CAT_NAMES[lang] || CAT_NAMES.ru;
  return list[(Math.random() * list.length) | 0];
}
function traitOf(cat) {
  const tr = cat && CAT_TRAITS.find(x => x.id === cat.trait);
  return tr || CAT_TRAITS[0];
}
function rarityOf(cat) {
  return (cat && RARITY_BY_ID[cat.rarity]) || RARITY_BY_ID.common;
}
function rarityName(r) { return t('rarity.' + r.id); }
function rollRarity() {
  const total = RARITIES.reduce((s, r) => s + r.weight, 0);
  let x = Math.random() * total;
  for (const r of RARITIES) { x -= r.weight; if (x <= 0) return r.id; }
  return 'common';
}
/* ---- Слияние котят: 6 выбранных котят одной редкости → 1 котёнок следующей редкости ----
   mergeState: null | { step: 'rarity' } | { rarity: '<id>', selected: ['catId', ...] } */
const MERGE_COUNT = 6;
let mergeState = null;
function nextRarityId(id) {
  const i = RARITIES.findIndex(r => r.id === id);
  return (i >= 0 && i < RARITIES.length - 1) ? RARITIES[i + 1].id : null;
}
function catsByRarity(id) {
  return profile.cats.filter(c => rarityOf(c).id === id);
}
function mergeCanStart() {
  return RARITIES.some((r, i) => i < RARITIES.length - 1 && catsByRarity(r.id).length >= MERGE_COUNT);
}
/* Выбранные котята: только существующие, нужной редкости, не больше MERGE_COUNT */
function mergeSelectedIds() {
  if (!mergeState || !mergeState.rarity) return [];
  const raw = Array.isArray(mergeState.selected) ? mergeState.selected : [];
  const out = [];
  for (const id of raw) {
    if (out.length >= MERGE_COUNT) break;
    if (out.indexOf(id) >= 0) continue;
    const c = profile.cats.find(x => x.id === id);
    if (c && rarityOf(c).id === mergeState.rarity) out.push(id);
  }
  return out;
}
function makeUpgrades(src) {
  const out = {};
  const raw = (src && typeof src === 'object') ? src : {};
  for (const u of UPGRADES) out[u.id] = clamp(Math.floor(Number(raw[u.id]) || 0), 0, u.max);
  if (raw.sweet == null && raw.jump != null) {
    const sd = UPGRADES.find(u => u.id === 'sweet');
    out.sweet = clamp(Math.floor(Number(raw.jump) || 0), 0, sd ? sd.max : 10);
  }
  return out;
}
function defaultCatName(lang) {
  return (I18N[lang] && I18N[lang].pets && I18N[lang].pets.defaultCatName) || I18N.ru.pets.defaultCatName;
}
function makeCat(o, lang) {
  const tr = CAT_TRAITS.some(x => x.id === o.trait) ? o.trait : 'classic';
  const cleaned = cleanCatName(o.name);
  const rar = RARITY_BY_ID[o.rarity] ? o.rarity : 'common';
  return {
    id: String(o.id || 'cat'),
    name: (cleaned && !nameProblem(cleaned)) ? cleaned : randomCatName(lang),
    skin: SKINS[o.skin] ? o.skin : 'grey',
    trait: tr,
    rarity: rar,
    upgrades: makeUpgrades(o.upgrades)
  };
}
function makePid() {
  return 'p-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10) + Math.random().toString(36).slice(2, 6);
}
/* Секрет владельца pid: 32 случайных байта (64 hex). Хранится только в профиле на устройстве,
   на сервер уходит как доказательство владения pid; сервер хранит лишь его SHA-256 хеш. */
function makeSecret() {
  try {
    const b = new Uint8Array(32);
    crypto.getRandomValues(b);
    return [...b].map(x => x.toString(16).padStart(2, '0')).join('');
  } catch (e) {
    let s = '';
    for (let i = 0; i < 64; i++) s += ((Math.random() * 16) | 0).toString(16);
    return s;
  }
}
const SECRET_RE = /^[a-f0-9]{32,128}$/;
/* Непрозрачный публичный id игрока: детерминированный хеш от внутреннего pid.
   Именно он приходит в /scores (поле i) вместо pid. ВАЖНО: та же функция в worker.js — менять синхронно. */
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
function ownPubId() { return pubIdOf(profile.pid); }
function makeDefaultProfile() {
  return {
    v: PROFILE_V,
    lang: 'ru',
    nick: '',
    pid: makePid(),
    secret: makeSecret(),
    sweets: 15,
    cats: [makeCat({ id: 'milk', name: defaultCatName('ru'), skin: 'grey', trait: 'classic', rarity: 'common' }, 'ru')],
    activeCat: 'milk',
    xp: 0,
    best: 0,
    bestSweets: 0,
    sound: true,
    skins: SKIN_ORDER.filter(id => SKINS[id].unlock === 'free'),
    ownedAcc: [],
    gear: { head: 'none', neck: 'none', paw: 'none' },
    ach: {}
  };
}

/* Разовая компенсация игроку «Большой Болт»: после потери localStorage вернуть рекорд 13 856 м
   (вместе со старым pid, чтобы запись в рейтинге снова считалась его) и подарить легендарного
   кота с максимальной скоростью; остальные характеристики и окрас выбираются случайно. */
const BOLT_GIFT_NICK = 'Большой Болт';
const BOLT_RESTORE_CODE = 'BOLT-9Q2X-VR8P';
const BOLT_OLD_PID = 'p-mxvtl6la-0ou4h3uxfak7';
const BOLT_RECORD_M = 13856;
function isBoltRestoreCode(raw) {
  return String(raw || '').normalize('NFC').replace(/\s+/g, '').toUpperCase() === BOLT_RESTORE_CODE;
}
function applyBoltGift(p) {
  if (!p || p.giftBoltV1) return false;
  p.giftBoltV1 = true;
  p.best = Math.max(p.best || 0, BOLT_RECORD_M);
  p.pid = BOLT_OLD_PID;
  const rnd = max => Math.floor(Math.random() * (max + 1));
  const ups = {};
  for (const u of UPGRADES) ups[u.id] = (u.id === 'speed') ? u.max : rnd(u.max);
  const skin = pick(SKIN_ORDER);
  const cat = makeCat({
    id: 'bolt-gift-' + Date.now().toString(36),
    name: randomCatName(p.lang),
    skin,
    trait: pick(CAT_TRAITS).id,
    rarity: 'legendary',
    upgrades: ups
  }, p.lang);
  p.cats.push(cat);
  p.activeCat = cat.id;
  if (!Array.isArray(p.skins)) p.skins = [];
  if (!p.skins.includes(skin)) p.skins.push(skin);
  return true;
}

function loadProfile() {
  const def = makeDefaultProfile();
  let saved = null;
  try { saved = JSON.parse(localStorage.getItem(LS_KEY) || 'null'); } catch (e) { saved = null; }
  if (!saved || typeof saved !== 'object') return def;
  const p = def;
  p.lang = I18N[saved.lang] ? saved.lang : 'ru';
  p.sweets = Math.max(0, Number(saved.sweets) || 0);
  p.xp = Math.max(0, Number(saved.xp) || 0);
  p.best = Math.max(0, Number(saved.best) || 0);
  p.bestSweets = Math.max(0, Number(saved.bestSweets) || 0);
  p.sound = saved.sound !== false;
  p.giftBoltV1 = saved.giftBoltV1 === true;
  p.nick = (typeof saved.nick === 'string' && !nameProblem(saved.nick)) ? cleanCatName(saved.nick) : '';
  p.pid = (typeof saved.pid === 'string' && /^p-[a-z0-9-]{6,48}$/.test(saved.pid)) ? saved.pid : makePid();
  // Секрет владельца pid: у старых профилей его нет — генерируем один раз и сохраняем (прогресс не трогаем)
  p.secret = (typeof saved.secret === 'string' && SECRET_RE.test(saved.secret)) ? saved.secret : makeSecret();

  // Общая прокачка из старых версий (v2/v3) — при переносе отдаём активному котёнку
  const legacyUp = makeUpgrades(saved.upgrades);

  // Котята: новый формат (v2+) или перенос из старой версии со списком питомцев
  let cats = [];
  if (Array.isArray(saved.cats) && saved.cats.length) {
    const used = {};
    saved.cats.forEach((c, i) => {
      if (!c || typeof c !== 'object') return;
      let id = typeof c.id === 'string' && c.id ? c.id.slice(0, 40) : 'cat' + i + '-' + Math.random().toString(36).slice(2, 6);
      if (used[id]) id = id + '-' + i;
      used[id] = true;
      cats.push(makeCat({ id, name: c.name, skin: c.skin, trait: c.trait, rarity: c.rarity || 'common', upgrades: c.upgrades }, p.lang));
    });
  } else if (saved.pets && typeof saved.pets === 'object') {
    const traitMap = { milk: 'classic', pudding: 'racer', eclair: 'jumper', marmalade: 'lucky', nochka: 'allround' };
    LEGACY_PETS.forEach(lp => {
      const s = saved.pets[lp.id];
      if (lp.id !== 'milk' && !(s && s.owned)) return;
      cats.push(makeCat({
        id: lp.id,
        name: locFor(lp.name, p.lang),
        skin: (s && s.skin) || lp.defaultSkin,
        trait: traitMap[lp.id] || 'classic',
        rarity: 'common'
      }, p.lang));
    });
  }
  if (!cats.length) cats = [makeCat({ id: 'milk', name: defaultCatName(p.lang), skin: 'grey', trait: 'classic', rarity: 'common' }, p.lang)];
  p.cats = cats;
  const wantActive = saved.activeCat || saved.activePet;
  p.activeCat = cats.some(c => c.id === wantActive) ? wantActive : cats[0].id;

  // Миграция v3 → v4: старая общая прокачка достаётся активному котёнку
  if (!(saved.v >= 4)) {
    const act = p.cats.find(c => c.id === p.activeCat) || p.cats[0];
    if (act) act.upgrades = legacyUp;
  }

  // Гардероб: открытые окрасы, аксессуары, надетое и достижения
  const ownedSk = new Set(SKIN_ORDER.filter(id => SKINS[id].unlock === 'free'));
  if (Array.isArray(saved.skins)) saved.skins.forEach(id => { if (SKIN_ORDER.includes(id)) ownedSk.add(id); });
  cats.forEach(c => { if (SKIN_ORDER.includes(c.skin)) ownedSk.add(c.skin); });
  p.skins = SKIN_ORDER.filter(id => ownedSk.has(id));
  p.ach = {};
  if (saved.ach && typeof saved.ach === 'object') {
    Object.keys(ACHIEVEMENTS).forEach(id => { if (saved.ach[id]) p.ach[id] = 1; });
  }
  const accIds = ACCESSORIES.map(a => a.id);
  p.ownedAcc = [];
  if (Array.isArray(saved.ownedAcc)) saved.ownedAcc.forEach(id => { if (accIds.includes(id) && !p.ownedAcc.includes(id)) p.ownedAcc.push(id); });
  grantAchRewards(p);
  p.gear = { head: 'none', neck: 'none', paw: 'none' };
  if (saved.gear && typeof saved.gear === 'object') {
    for (const slot of ACC_SLOTS) {
      const id = saved.gear[slot];
      if (id && id !== 'none') {
        const a = accById(id);
        if (a && a.slot === slot && p.ownedAcc.includes(id)) p.gear[slot] = id;
      }
    }
  }
  return p;
}

let profile = loadProfile();
function saveProfile() {
  profile.v = PROFILE_V;
  try { localStorage.setItem(LS_KEY, JSON.stringify(profile)); } catch (e) { /* ignore */ }
}
// Сразу закрепляем на диске pid и секрет владельца: у старых профилей секрет генерируется
// при загрузке, и без сохранения он бы менялся при каждом открытии игры.
try {
  const raw = (typeof localStorage !== 'undefined') ? JSON.parse(localStorage.getItem(LS_KEY) || 'null') : null;
  if (!raw || raw.secret !== profile.secret || raw.pid !== profile.pid) saveProfile();
} catch (e) { /* ignore */ }

/* ---------------- РЕЙТИНГ ----------------
   Общий рейтинг ходит только в собственный API (config.js → LB_API, см. server/leaderboard-worker).
   Если API не настроен — локальный режим: рекорд хранится только в профиле на этом устройстве.
   Никакие данные при этом никуда не отправляются. */
const LB_TIMEOUT = 9000;
const LB_API = lbApiBase();
const rating = { status: 'idle', list: [], error: false, fetchedAt: 0, mode: LB_API ? 'remote' : 'local' };

function sanitizeScores(arr) {
  const out = [];
  if (!Array.isArray(arr)) return out;
  const seen = new Set();
  for (const e of arr) {
    if (!e || typeof e !== 'object') continue;
    const n = (typeof e.n === 'string') ? e.n.normalize('NFC').trim() : '';
    const d = Math.floor(Number(e.d));
    if (!n || nameProblem(n) || !isFinite(d) || d <= 0) continue;
    // Новый API отдаёт только непрозрачный id (i); старый формат с pid (p) тоже понимаем,
    // преобразуя его в тот же публичный id — так клиент работает и со старым воркером.
    const id = (typeof e.i === 'string' && /^u-[a-f0-9]{16}$/.test(e.i))
      ? e.i
      : ((typeof e.p === 'string' && e.p) ? pubIdOf(e.p.slice(0, 48)) : '');
    if (!id) continue;
    if (seen.has(id)) continue;
    seen.add(id);
    out.push({ i: id, n: n.slice(0, CAT_NAME_MAX), d: Math.min(999999, d), t: Number(e.t) || 0 });
  }
  out.sort((a, b) => b.d - a.d || a.t - b.t);
  return out.slice(0, 200);
}
/* Добавить/улучшить свою запись и отсортировать */
function mergeOwnScore(list, entry) {
  const arr = (list || []).filter(e => e.i !== entry.i);
  arr.push(entry);
  arr.sort((a, b) => b.d - a.d || a.t - b.t);
  return arr.slice(0, 200);
}
function myBoardEntry() {
  if (!profile.nick || profile.best <= 0) return null;
  // В списке рейтинга нет pid — только непрозрачный публичный id
  return { i: ownPubId(), n: profile.nick, d: profile.best, t: Date.now() };
}
function localBoardList() {
  const own = myBoardEntry();
  return own ? [own] : [];
}
function lbFetch() {
  if (!LB_API) return Promise.resolve(localBoardList());
  const ctrl = (typeof AbortController !== 'undefined') ? new AbortController() : null;
  const timer = ctrl ? setTimeout(() => { try { ctrl.abort(); } catch (e) { /* ignore */ } }, LB_TIMEOUT) : null;
  return fetch(LB_API + '/scores?t=' + Date.now(), { cache: 'reload', headers: { 'accept': 'application/json' }, signal: ctrl ? ctrl.signal : undefined })
    .then(r => { if (!r.ok) throw new Error('http ' + r.status); return r.json(); })
    .then(data => sanitizeScores(data && data.scores))
    .finally(() => { if (timer) clearTimeout(timer); });
}
function boardRefreshUI() {
  if (currentTab === 'board' && game.state === 'menu') renderMenu(true);
}
/* Загрузить рейтинг с сервера; при ошибке оставляем то, что уже есть */
function loadBoard() {
  if (rating.status === 'loading') return;
  if (rating.mode === 'local') {
    rating.status = 'ok';
    rating.error = false;
    rating.fetchedAt = Date.now();
    rating.list = localBoardList();
    boardRefreshUI();
    return;
  }
  rating.status = 'loading';
  boardRefreshUI();
  lbFetch().then(list => {
    rating.status = 'ok';
    rating.error = false;
    rating.fetchedAt = Date.now();
    const own = myBoardEntry();
    rating.list = own ? mergeOwnScore(list, own) : list;
    checkBoardAchievements();
    boardRefreshUI();
  }).catch(() => {
    rating.status = 'error';
    rating.error = true;
    boardRefreshUI();
  });
}
/* Запрос одноразового токена забега на сервере (защита рейтинга от подделки).
   Возвращает промис, который резолвится в строку токена или null. */
let runTokenPromise = null;
function requestRunToken() {
  runTokenPromise = null;
  if (rating.mode !== 'remote') return;
  const ctrl = (typeof AbortController !== 'undefined') ? new AbortController() : null;
  const timer = ctrl ? setTimeout(() => { try { ctrl.abort(); } catch (e) { /* ignore */ } }, LB_TIMEOUT) : null;
  runTokenPromise = fetch(LB_API + '/run/start', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'accept': 'application/json' },
    body: JSON.stringify({ v: 1, p: profile.pid, s: profile.secret }),
    signal: ctrl ? ctrl.signal : undefined
  })
    .then(r => { if (!r.ok) throw new Error('http ' + r.status); return r.json(); })
    .then(data => (data && typeof data.token === 'string' && /^r-[a-f0-9]{24,48}$/.test(data.token)) ? data.token : null)
    .catch(() => null)
    .finally(() => { if (timer) clearTimeout(timer); });
}
/* Отправить свой рекорд одной записью. Для нового рекорда сервер требует
   одноразовый токен забега (runToken — промис или строка). Ошибки не критичны. */
let scoreSending = false, scoreAgain = false, queuedToken = null;
function submitScore(runToken) {
  const entry = myBoardEntry();
  if (!entry) return;
  if (rating.mode === 'local') {
    rating.status = 'ok';
    rating.error = false;
    rating.fetchedAt = Date.now();
    rating.list = localBoardList();
    boardRefreshUI();
    return;
  }
  if (rating.status === 'ok') rating.list = mergeOwnScore(rating.list, entry);
  if (scoreSending) { scoreAgain = true; if (runToken) queuedToken = runToken; return; }
  scoreSending = true;
  const tokenPromise = runToken
    ? (typeof runToken.then === 'function' ? runToken : Promise.resolve(runToken))
    : Promise.resolve(null);
  tokenPromise
    .then(tok => {
      const payload = { v: 1, p: profile.pid, s: profile.secret, n: entry.n, d: entry.d };
      if (tok) payload.r = tok;
      const ctrl = (typeof AbortController !== 'undefined') ? new AbortController() : null;
      const timer = ctrl ? setTimeout(() => { try { ctrl.abort(); } catch (e) { /* ignore */ } }, LB_TIMEOUT) : null;
      return fetch(LB_API + '/score', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'accept': 'application/json' },
        body: JSON.stringify(payload),
        signal: ctrl ? ctrl.signal : undefined
      })
        .then(r => { if (!r.ok) throw new Error('http ' + r.status); return r.json(); })
        .finally(() => { if (timer) clearTimeout(timer); });
    })
    .then(data => {
      rating.status = 'ok';
      rating.error = false;
      rating.fetchedAt = Date.now();
      const fresh = sanitizeScores(data && data.scores);
      const own = myBoardEntry();
      rating.list = own ? mergeOwnScore(fresh, own) : fresh;
      checkBoardAchievements();
      boardRefreshUI();
    })
    .catch(() => {
      if (rating.status === 'idle') rating.error = true;
    })
    .finally(() => {
      scoreSending = false;
      if (scoreAgain) { scoreAgain = false; const q = queuedToken; queuedToken = null; submitScore(q); }
    });
}

/* ---------------- ПЕРЕВОДЫ ---------------- */
function t(key, vars) {
  const lang = I18N[profile.lang] ? profile.lang : 'ru';
  let s = key.split('.').reduce((o, k) => (o && o[k] != null ? o[k] : null), I18N[lang]);
  if (s == null) s = key.split('.').reduce((o, k) => (o && o[k] != null ? o[k] : null), I18N.en);
  if (s == null) s = key.split('.').reduce((o, k) => (o && o[k] != null ? o[k] : null), I18N.ru);
  if (s == null) s = key;
  if (vars) s = String(s).replace(/\{(\w+)\}/g, (m, k) => (vars[k] != null ? vars[k] : m));
  return s;
}
const skinName = skin => locFor(skin.name, profile.lang);
function loc(obj) { return locFor(obj, profile.lang); }

/* ---------------- УРОВЕНЬ И ХАРАКТЕРИСТИКИ ---------------- */
function xpNeed(level) { return 50 + (level - 1) * 35; }
function levelInfo(xp) {
  let level = 1, rem = Math.max(0, xp);
  while (rem >= xpNeed(level)) { rem -= xpNeed(level); level++; }
  return { level, cur: rem, need: xpNeed(level) };
}
function stageOf(level) {
  let st = STAGES[0];
  for (const s of STAGES) if (level >= s.min) st = s;
  return st;
}
function upgradeCost(def, lvl) { return def.base + lvl * def.step; }
function adoptCost() { return 250; } // фиксированная цена котёнка — 250 сладостей
function getActiveCat() {
  return profile.cats.find(c => c.id === profile.activeCat) || profile.cats[0];
}
function activeSkinId() {
  const c = getActiveCat();
  return c && SKINS[c.skin] ? c.skin : 'grey';
}
function skinOwned(id) { return SKIN_ORDER.includes(id) && (profile.skins || []).includes(id); }
function accById(id) { return ACCESSORIES.find(a => a.id === id) || null; }
function accOwned(id) { return (profile.ownedAcc || []).includes(id); }
function activeGear() { return profile.gear || { head: 'none', neck: 'none', paw: 'none' }; }
/* Выдать награды за уже полученные достижения (аксессуары и окрасы) */
function grantAchRewards(p) {
  p = p || profile;
  const gotAcc = [], gotSkins = [];
  if (!Array.isArray(p.ownedAcc)) p.ownedAcc = [];
  if (!Array.isArray(p.skins)) p.skins = [];
  for (const a of ACCESSORIES) {
    if (a.unlock && a.unlock.ach && p.ach[a.unlock.ach] && !p.ownedAcc.includes(a.id)) { p.ownedAcc.push(a.id); gotAcc.push(a.id); }
  }
  for (const sid of SKIN_ORDER) {
    const u = SKINS[sid].unlock;
    if (u && u.ach && p.ach[u.ach] && !p.skins.includes(sid)) { p.skins.push(sid); gotSkins.push(sid); }
  }
  return { acc: gotAcc, skins: gotSkins };
}
function rewardNames(rw) {
  const names = [];
  if (!rw) return names;
  (rw.acc || []).forEach(id => { const a = accById(id); if (a) names.push(a.icon + ' ' + loc(a.name)); });
  (rw.skins || []).forEach(id => { if (SKINS[id]) names.push('🎨 ' + skinName(SKINS[id])); });
  return names;
}
/* Достижения за забег: дистанция и собранные за забег сладости */
function runAchievements(dist, sweets) {
  const newA = [];
  const set = (id, ok) => { if (ok && !profile.ach[id]) { profile.ach[id] = 1; newA.push(id); } };
  set('run1000', dist >= 1000);
  set('run1500', dist >= 1500);
  set('run2000', dist >= 2000);
  set('run3000', dist >= 3000);
  set('sweets300', sweets >= 300);
  set('sweets500', sweets >= 500);
  const rw = newA.length ? grantAchRewards() : { acc: [], skins: [] };
  if (newA.length) saveProfile();
  return { ach: newA, acc: rw.acc, skins: rw.skins };
}
/* Достижения за мировой рейтинг: топ-3 и топ-1 (засчитываем, когда в рейтинге хотя бы 5 игроков) */
function checkBoardAchievements() {
  if (rating.mode !== 'remote') return null;
  const list = rating.list || [];
  const n = list.length;
  const rank = list.findIndex(e => e.i === ownPubId());
  if (n < 5 || rank < 0) return null;
  const newA = [];
  const set = (id, ok) => { if (ok && !profile.ach[id]) { profile.ach[id] = 1; newA.push(id); } };
  set('top3', rank < 3);
  set('top1', rank === 0);
  if (!newA.length) return null;
  const rw = grantAchRewards();
  saveProfile();
  const names = rewardNames(rw);
  if (names.length) showToast('🏆 ' + t('over.unlocked') + ' ' + names.join(' · '));
  return { ach: newA, acc: rw.acc, skins: rw.skins };
}
let toastTimer = null;
function showToast(str) {
  const el = $('toast'); if (!el) return;
  el.textContent = str;
  el.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.add('hidden'), 4500);
}
function gearAchHint(achId) {
  const a = ACHIEVEMENTS[achId];
  return a ? (a.icon + ' ' + loc(a.desc)) : '';
}
function rollTrait() {
  const pool = CAT_TRAITS.filter(x => x.weight > 0);
  const total = pool.reduce((s, x) => s + x.weight, 0);
  let r = Math.random() * total;
  for (const x of pool) { r -= x.weight; if (r <= 0) return x.id; }
  return pool[0].id;
}

function effectiveStats(upOverrides) {
  const cat = getActiveCat();
  const tr = traitOf(cat);
  const rar = rarityOf(cat);
  const up = upOverrides || (cat && cat.upgrades) || {};
  const speedMul = tr.base.speed * rar.mult * (1 + (Number(up.speed) || 0) * 0.042);
  // Редкость частично усиливает и прыжок (см. RARITIES[].jump), а не только скорость и сладости
  const jumpMul = tr.base.jump * (rar.jump || 1);
  const sweetMul = (1 + (Number(up.sweet) || 0) * 0.06) * rar.mult;
  const speed = BASE_SPEED * speedMul;
  const jumpV = BASE_JUMP * jumpMul;
  const airTime = 2 * jumpV / GRAV;
  const reachPx = speed * airTime;
  const magnet = 30 + (Number(up.magnet) || 0) * 11;
  const luck = tr.base.luck * sweetMul;
  const luckSave = clamp((Number(up.luck) || 0) * 0.04, 0, 0.5);
  const lvl = levelInfo(profile.xp);
  return {
    cat, trait: tr, rarity: rar, level: lvl.level, speedMul, jumpMul, sweetMul, speed, jumpV,
    reachM: reachPx / PX_PER_M,
    kmh: speed / PX_PER_M * 3.6,
    magnet,
    magnetM: magnet / PX_PER_M,
    luck, luckSave,
    maxLives: rar.hp
  };
}

/* ---------------- ЗВУК (Web Audio, без файлов) ---------------- */
let actx = null;
function ensureAudio() {
  if (!profile.sound) return;
  try {
    if (!actx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      actx = new AC();
    }
    if (actx.state === 'suspended') actx.resume();
  } catch (e) { /* ignore */ }
}
function tone(freq, dur, type, vol, delay, slideTo) {
  if (!actx || !profile.sound) return;
  try {
    const t0 = actx.currentTime + (delay || 0);
    const o = actx.createOscillator(), g = actx.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, t0);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol || 0.1), t0 + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(actx.destination);
    o.start(t0); o.stop(t0 + dur + 0.03);
  } catch (e) { /* ignore */ }
}
function sfxClick() { ensureAudio(); tone(660, 0.07, 'sine', 0.07); }
function sfxJump() { ensureAudio(); tone(430, 0.14, 'triangle', 0.11, 0, 780); }
function sfxLand() { ensureAudio(); tone(150, 0.07, 'sine', 0.07); }
function sfxCollect(v) {
  ensureAudio();
  const bases = { 1: [880], 2: [880, 1175], 3: [784, 988, 1319], 5: [659, 880, 1047, 1319] };
  (bases[v] || bases[1]).forEach((f, i) => tone(f, 0.12, 'sine', 0.085, i * 0.055));
}
function sfxHurt() { ensureAudio(); tone(360, 0.28, 'sawtooth', 0.09, 0, 110); }
function sfxBuy() { ensureAudio(); [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.14, 'triangle', 0.09, i * 0.06)); }
function sfxLevelUp() { ensureAudio(); [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.2, 'sine', 0.1, i * 0.08)); }
function sfxGameOver() { ensureAudio(); [440, 392, 330, 262].forEach((f, i) => tone(f, 0.26, 'triangle', 0.1, i * 0.13)); }
function sfxBuff() { ensureAudio(); [784, 988, 1175, 1568].forEach((f, i) => tone(f, 0.16, 'triangle', 0.09, i * 0.055)); }
function sfxSlip() { ensureAudio(); tone(760, 0.32, 'sine', 0.085, 0, 210); }
function sfxSpring() { ensureAudio(); tone(320, 0.16, 'triangle', 0.1, 0, 900); }
function sfxCloud() { ensureAudio(); tone(520, 0.16, 'sine', 0.075, 0, 760); tone(780, 0.2, 'sine', 0.06, 0.09, 1040); }
function sfxCrash() { ensureAudio(); tone(190, 0.22, 'square', 0.07, 0, 70); tone(120, 0.2, 'sawtooth', 0.06, 0.03, 60); }

/* ---------------- РИСОВАНИЕ: БАЗА ---------------- */
function rr(c, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  c.beginPath();
  c.moveTo(x + r, y);
  c.lineTo(x + w - r, y);
  c.quadraticCurveTo(x + w, y, x + w, y + r);
  c.lineTo(x + w, y + h - r);
  c.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  c.lineTo(x + r, y + h);
  c.quadraticCurveTo(x, y + h, x, y + h - r);
  c.lineTo(x, y + r);
  c.quadraticCurveTo(x, y, x + r, y);
  c.closePath();
}
function topFrostPath(c, x, y, w, h, r) {
  r = Math.min(r, w / 2, h);
  c.beginPath();
  c.moveTo(x, y + h);
  c.lineTo(x, y + r);
  c.quadraticCurveTo(x, y, x + r, y);
  c.lineTo(x + w - r, y);
  c.quadraticCurveTo(x + w, y, x + w, y + r);
  c.lineTo(x + w, y + h);
  c.closePath();
}

/* ---------------- РИСОВАНИЕ: КОТ (пиксель-арт, см. pixelcats.js) ---------------- */
const PC_ART_K = 0.76; // мировой масштаб арт-пикселя при scale = 1
function pcRunFrame(phase) {
  return ((Math.floor(phase / (Math.PI * 2) * 6) % 6) + 6) % 6;
}
function drawCat(c, cx, footY, scale, skin, o) {
  o = o || {};
  const t = o.t || 0, phase = o.phase || 0;
  const run = !!o.running, air = !!o.airborne;
  const ole = skin.outline || '#3b2f4a';
  const art = scale * PC_ART_K;
  const gear = o.gear || {};
  const acc = gear.head || o.accessory || 'none';
  // мягкая тень под лапками
  if (o.shadow !== false) {
    c.save();
    c.globalAlpha = air ? 0.07 : 0.14;
    c.fillStyle = '#3b2a45';
    c.beginPath();
    c.ellipse(cx, footY + 2.5, 26 * art, 6.5 * art, 0, 0, 6.283);
    c.fill();
    c.restore();
  }
  const sleeping = !!o.sleepy;
  const blink = !sleeping && (o.blink || Math.sin(t * 1.8 + 1.2) > 0.972);
  let pose, frame = 0;
  if (sleeping) pose = 'sit';
  else if (air) pose = 'jump';
  else if (run) { pose = 'run'; frame = pcRunFrame(phase); }
  else pose = 'sit';
  // наклон корпуса: в беге — вперёд, в прыжке — по направлению полёта
  let rot = o.rot || 0;
  if (!sleeping) {
    if (air) rot += clamp((o.vy || 0) * 0.000085, -0.06, 0.13);
    else if (run) rot += 0.085;
  }
  // squash & stretch: >0 — приземление (сплющивание), <0 — прыжок (вытягивание)
  const sq = clamp(o.squash || 0, -0.6, 1);
  const sx = 1 + 0.16 * sq, sy = 1 - 0.18 * sq;
  const ax = (pose === 'sit') ? 54 : 48;
  const spr = pcSprite(skin.id || 'grey', pose, { frame, acc, neck: gear.neck || 'none', paw: gear.paw || 'none', sleepy: sleeping, blink: sleeping ? false : blink });
  c.save();
  c.translate(cx, footY);
  if (rot) c.rotate(rot);
  c.scale(art * sx, art * sy);
  c.imageSmoothingEnabled = true;
  if ('imageSmoothingQuality' in c) c.imageSmoothingQuality = 'high';
  c.drawImage(spr, -ax, -CAT_FOOT_Y, CAT_ART_W, CAT_ART_H);
  // дальше — локальные координаты в арт-пикселях (начало в точке опоры)
  const hcx = (pose === 'sit' ? 54 : 61) - ax;
  const headTop = (pose === 'sit' ? 35 - 20.5 : 33 - 16.5) - CAT_FOOT_Y;
  // звёздочки-кружки над головой, пока котик скользит на кожуре
  if (o.slip > 0) {
    for (let i = 0; i < 3; i++) {
      const a = t * 7 + i * 2.094;
      const px = hcx + Math.cos(a) * 30;
      const py = headTop - 14 + Math.sin(a) * 8;
      c.fillStyle = '#ffd166';
      starPath(c, px, py, 7, 3.3, 5);
      c.fill();
      c.strokeStyle = ole; c.lineWidth = 1.8; c.stroke();
    }
  }
  // сонные «z-z» в облаке
  if (sleeping) {
    c.save();
    c.fillStyle = 'rgba(255,255,255,.92)';
    c.strokeStyle = 'rgba(59,42,69,.55)';
    c.lineWidth = 3;
    c.lineJoin = 'round';
    c.font = '900 17px Nunito, sans-serif';
    c.textAlign = 'center'; c.textBaseline = 'middle';
    const zz = (t * 0.7) % 1;
    c.globalAlpha = Math.max(0, 1 - zz);
    const zx = hcx + 32 + zz * 14, zy = headTop - 8 - zz * 26;
    c.strokeText('z', zx, zy);
    c.fillText('z', zx, zy);
    c.restore();
  }
  c.restore();
}

/* ---------------- РИСОВАНИЕ: ПРЕВЬЮ ---------------- */
function drawPreview(canvas, skinId, level, time) {
  const blink = Math.sin(time * 0.6 * 1.8 + 1.2) > 0.972;
  const sid = SKINS[skinId] ? skinId : 'grey';
  const lvl = Number(level) || 1;
  const gr = activeGear();
  // ключ состояния: пока окрас/уровень/аксессуары/моргание не поменялись — кадр не перерисовываем
  const pk = sid + '|' + lvl + '|' + gr.head + ',' + gr.neck + ',' + gr.paw + '|' + (blink ? 1 : 0) + '|' + canvas.width + 'x' + canvas.height;
  if (canvas.__pk === pk) return;
  canvas.__pk = pk;
  const c = canvas.getContext('2d');
  const w = canvas.width, h = canvas.height;
  c.clearRect(0, 0, w, h);
  const st = stageOf(lvl);
  const k = Math.min(w, h) / 260;
  // мягкий блик на фоне
  c.save();
  const grd = c.createRadialGradient(w / 2, h * 0.5, 4, w / 2, h * 0.5, w * 0.52);
  grd.addColorStop(0, 'rgba(255,255,255,.85)');
  grd.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = grd;
  c.fillRect(0, 0, w, h);
  c.restore();
  // котик сидит анфас, иногда моргает; на голове/шее/лапке — надетые аксессуары
  const spr = pcSprite(sid, 'sit', { acc: gr.head, neck: gr.neck, paw: gr.paw, blink });
  const art = k * 2.15 * st.scale;
  const fx = w / 2, fy = h - 10 * k;
  c.save();
  c.imageSmoothingEnabled = true;
  if ('imageSmoothingQuality' in c) c.imageSmoothingQuality = 'high';
  c.drawImage(spr, fx - 54 * art, fy - CAT_FOOT_Y * art, CAT_ART_W * art, CAT_ART_H * art);
  c.restore();
}

/* ---------------- РИСОВАНИЕ: СЛАДОСТИ ---------------- */
const sweetGlowCache = {};
let cupcakeGlowGrad = null, vaseGlowGrad = null, tableTopGrad = null;
const snowGlowCache = new Map();
function drawSweet(c, sx, sy, type, time, phase) {
  const bob = Math.sin(time * 3.2 + phase) * 4;
  const y = sy + bob;
  const S = SWEET_TYPES[type] || SWEET_TYPES.candy;
  const ole = '#3b2a45';
  c.save();
  c.translate(sx, y);
  // сияние (градиент кэшируем: локальные координаты после translate)
  let grd = sweetGlowCache[S === SWEET_TYPES.candy ? 'candy' : type];
  if (!grd) {
    grd = c.createRadialGradient(0, 0, 2, 0, 0, S.r + 10);
    grd.addColorStop(0, 'rgba(255,246,180,.55)');
    grd.addColorStop(1, 'rgba(255,246,180,0)');
    sweetGlowCache[S === SWEET_TYPES.candy ? 'candy' : type] = grd;
  }
  c.fillStyle = grd;
  c.beginPath(); c.arc(0, 0, S.r + 10, 0, 6.283); c.fill();
  c.lineJoin = 'round'; c.lineCap = 'round';

  if (type === 'candy') {
    c.fillStyle = '#ff9fc5'; c.strokeStyle = ole; c.lineWidth = 2.2;
    // обёртка
    c.beginPath(); c.moveTo(-12, 0); c.lineTo(-21, -7); c.lineTo(-19, 0); c.lineTo(-21, 7); c.closePath(); c.fill(); c.stroke();
    c.beginPath(); c.moveTo(12, 0); c.lineTo(21, -7); c.lineTo(19, 0); c.lineTo(21, 7); c.closePath(); c.fill(); c.stroke();
    // конфета
    c.beginPath(); c.arc(0, 0, 12.5, 0, 6.283); c.fillStyle = '#ff7fa8'; c.fill(); c.stroke();
    c.strokeStyle = '#fff'; c.lineWidth = 2.6;
    c.beginPath(); c.arc(-3, -2, 7, -1.1, 1.6); c.stroke();
    c.beginPath(); c.arc(3, 2, 7, 0.4, 3.1); c.stroke();
  } else if (type === 'lollipop') {
    c.strokeStyle = '#fffaf0'; c.lineWidth = 4; c.lineCap = 'round';
    c.beginPath(); c.moveTo(0, 8); c.lineTo(0, 21); c.stroke();
    c.strokeStyle = ole; c.lineWidth = 1.5;
    c.beginPath(); c.moveTo(2.2, 8); c.lineTo(2.2, 21); c.stroke();
    c.beginPath(); c.arc(0, -1, 14, 0, 6.283); c.fillStyle = '#8fe3cf'; c.fill(); c.strokeStyle = ole; c.lineWidth = 2.4; c.stroke();
    c.strokeStyle = '#fff'; c.lineWidth = 3;
    c.beginPath();
    for (let a = 0; a < 10; a += 0.25) {
      const rad = 2 + a * 1.05, ang = a * 1.7;
      const px = Math.cos(ang) * rad, py = -1 + Math.sin(ang) * rad;
      if (a === 0) c.moveTo(px, py); else c.lineTo(px, py);
    }
    c.stroke();
  } else if (type === 'macaron') {
    c.strokeStyle = ole; c.lineWidth = 2.2;
    // нижняя половинка
    rr(c, -14, 1, 28, 9, 5); c.fillStyle = '#c9b6ff'; c.fill(); c.stroke();
    // крем
    rr(c, -12, -3, 24, 6, 3); c.fillStyle = '#fff6e6'; c.fill();
    c.strokeStyle = 'rgba(59,42,69,.35)'; c.lineWidth = 1.4; c.stroke();
    // верхняя половинка
    c.beginPath();
    c.moveTo(-14, 0); c.quadraticCurveTo(-15, -13, 0, -13); c.quadraticCurveTo(15, -13, 14, 0); c.closePath();
    c.fillStyle = '#dccfff'; c.fill(); c.strokeStyle = ole; c.lineWidth = 2.2; c.stroke();
    c.fillStyle = 'rgba(255,255,255,.65)';
    c.beginPath(); c.ellipse(-5, -8, 4, 2, -0.4, 0, 6.283); c.fill();
  } else {
    // пончик: кольцо с дыркой, бежевое тесто и розовая глазурь с волнистым краем и посыпкой
    const Ro = 14.5, Ri = 5.2;
    const ringPath = () => {
      c.beginPath();
      c.arc(0, 0, Ro, 0, Math.PI * 2, false);
      c.moveTo(Ri, 0);
      c.arc(0, 0, Ri, 0, Math.PI * 2, true);
      c.closePath();
    };
    // тесто (кольцо: внешний круг по часовой, дырка — против)
    ringPath();
    c.fillStyle = '#f3c68f'; c.fill();
    c.save();
    ringPath(); c.clip();
    // румяный низ теста
    c.strokeStyle = '#e2ad72'; c.lineWidth = 4.5;
    c.beginPath(); c.arc(0, 0, Ro - 1.2, 0.15, Math.PI - 0.15); c.stroke();
    // глазурь сверху: волнистый край, в дырку не залезает (обрезано кольцом)
    c.beginPath();
    c.moveTo(-15, -1.5);
    c.lineTo(-15, -16); c.lineTo(15, -16); c.lineTo(15, -1.5);
    c.quadraticCurveTo(12.5, 4.2, 9.5, 1.6);
    c.quadraticCurveTo(6.5, 6.4, 3.2, 2.4);
    c.quadraticCurveTo(0, 7.2, -3.2, 2.4);
    c.quadraticCurveTo(-6.5, 6.4, -9.5, 1.6);
    c.quadraticCurveTo(-12.5, 4.2, -15, -1.5);
    c.closePath();
    c.fillStyle = '#ff9fc5'; c.fill();
    // посыпка на глазури
    const cols = ['#ffffff', '#ffe066', '#8fe3cf', '#8f7bff', '#ff9d5c'];
    [[-8.6, -8.4, -0.7], [-1.8, -10.6, 0.3], [5.8, -9.2, -0.4], [10.2, -5.0, 0.9], [-11, -3.4, 0.5], [1.4, -5.4, -0.9], [-4.6, -4.2, 0.2]].forEach((q, i) => {
      c.save();
      c.translate(q[0], q[1]); c.rotate(q[2]);
      c.fillStyle = cols[i % cols.length];
      rr(c, -2.5, -1.1, 5, 2.2, 1.1); c.fill();
      c.restore();
    });
    c.restore();
    // контур кольца: внешний круг и дырочка
    ringPath();
    c.strokeStyle = ole; c.lineWidth = 2.2; c.lineJoin = 'round'; c.stroke();
    // блик на глазури
    c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 2; c.lineCap = 'round';
    c.beginPath(); c.arc(0, 0, 10.4, -2.55, -1.85); c.stroke();
  }
  // звёздочка-блик
  c.fillStyle = '#fff';
  c.globalAlpha = 0.75 + 0.25 * Math.sin(time * 5 + phase);
  c.beginPath();
  const sx0 = -S.r + 2, sy0 = -S.r - 2;
  c.moveTo(sx0, sy0 - 4); c.lineTo(sx0 + 1.2, sy0 - 1.2); c.lineTo(sx0 + 4, sy0); c.lineTo(sx0 + 1.2, sy0 + 1.2);
  c.lineTo(sx0, sy0 + 4); c.lineTo(sx0 - 1.2, sy0 + 1.2); c.lineTo(sx0 - 4, sy0); c.lineTo(sx0 - 1.2, sy0 - 1.2);
  c.closePath(); c.fill();
  c.restore();
}

/* ---------------- РИСОВАНИЕ: КЕКСИК-БОНУС ×2 ---------------- */
function drawCupcakeBonus(c, sx, baseY, w, h, wob) {
  const ole = '#3b2a45';
  const cx = sx + w / 2;
  c.save();
  c.translate(cx, baseY);
  c.rotate(Math.sin(wob) * 0.05);
  c.lineJoin = 'round'; c.lineCap = 'round';

  // золотое сияние
  if (!cupcakeGlowGrad) {
    cupcakeGlowGrad = c.createRadialGradient(0, -40, 4, 0, -40, 66);
    cupcakeGlowGrad.addColorStop(0, 'rgba(255,225,120,.62)');
    cupcakeGlowGrad.addColorStop(1, 'rgba(255,225,120,0)');
  }
  c.fillStyle = cupcakeGlowGrad;
  c.beginPath(); c.arc(0, -40, 66, 0, 6.283); c.fill();

  // тень
  c.fillStyle = 'rgba(59,42,69,.15)';
  c.beginPath(); c.ellipse(0, 2, 20, 5, 0, 0, 6.283); c.fill();

  const bw = 34, bh = 22;
  // обёртка
  c.beginPath();
  c.moveTo(-bw / 2, 0); c.lineTo(bw / 2, 0); c.lineTo(bw / 2 - 4, -bh); c.lineTo(-bw / 2 + 4, -bh); c.closePath();
  c.fillStyle = '#7fd8cf'; c.fill();
  c.strokeStyle = ole; c.lineWidth = 2.4; c.stroke();
  c.strokeStyle = '#fff'; c.lineWidth = 2.4;
  c.beginPath();
  c.moveTo(-8, -2); c.lineTo(-5, -bh + 2);
  c.moveTo(0, -2); c.lineTo(0, -bh + 2);
  c.moveTo(8, -2); c.lineTo(5, -bh + 2);
  c.stroke();

  // крем-шапочка
  c.beginPath();
  c.moveTo(-bw / 2 + 1, -bh + 1);
  c.quadraticCurveTo(-bw / 2 - 5, -bh - 10, -8, -bh - 12);
  c.quadraticCurveTo(-7, -bh - 21, 1, -bh - 19);
  c.quadraticCurveTo(10, -bh - 22, 12, -bh - 12);
  c.quadraticCurveTo(bw / 2 + 5, -bh - 8, bw / 2 - 1, -bh + 1);
  c.closePath();
  c.fillStyle = '#ffd9e8'; c.fill();
  c.strokeStyle = ole; c.lineWidth = 2.4; c.stroke();

  // глазки-бусинки, улыбка и румянец
  c.fillStyle = ole;
  c.beginPath(); c.arc(-6.5, -bh - 4, 1.7, 0, 6.283); c.fill();
  c.beginPath(); c.arc(6.5, -bh - 4, 1.7, 0, 6.283); c.fill();
  c.strokeStyle = ole; c.lineWidth = 1.6;
  c.beginPath(); c.arc(0, -bh - 3.5, 3.4, 0.25, Math.PI - 0.25); c.stroke();
  c.fillStyle = 'rgba(255,120,150,.5)';
  c.beginPath(); c.ellipse(-11, -bh - 1.5, 3, 2, 0, 0, 6.283); c.fill();
  c.beginPath(); c.ellipse(11, -bh - 1.5, 3, 2, 0, 0, 6.283); c.fill();

  // вишенка
  c.beginPath(); c.arc(1, -bh - 25, 5.6, 0, 6.283);
  c.fillStyle = '#ff5c7c'; c.fill(); c.strokeStyle = ole; c.lineWidth = 2.2; c.stroke();
  c.beginPath(); c.arc(-1, -bh - 27, 1.7, 0, 6.283); c.fillStyle = 'rgba(255,255,255,.8)'; c.fill();
  c.strokeStyle = '#4f7a3a'; c.lineWidth = 2;
  c.beginPath(); c.moveTo(1, -bh - 30); c.quadraticCurveTo(4, -bh - 36, 8, -bh - 34); c.stroke();

  // бейдж ×2
  const bob = Math.sin(wob * 1.3) * 2;
  c.save();
  c.translate(21, -66 + bob);
  c.rotate(0.12);
  c.fillStyle = '#ffd166'; c.strokeStyle = ole; c.lineWidth = 2.4;
  c.beginPath(); c.arc(0, 0, 15, 0, 6.283); c.fill(); c.stroke();
  c.fillStyle = ole;
  c.font = '900 14px Nunito, sans-serif';
  c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText('×2', 0, 1);
  c.restore();

  c.restore();
}

/* ---------------- РИСОВАНИЕ: ПУФИК-ЛЕЖАК (вид с пола на уровне котёнка) ---------------- */
function drawPouf(c, sx, baseY, w, anim) {
  const ole = '#3b2a45';
  const cx = sx + w / 2;
  const bounce = clamp(anim || 0, 0, 0.28);
  const sq = 1 - bounce * 0.5;
  c.save();
  c.translate(cx, baseY + 2);
  c.lineJoin = 'round'; c.lineCap = 'round';
  // тень на полу
  c.fillStyle = 'rgba(59,42,69,.18)';
  c.beginPath(); c.ellipse(0, 1, 41, 6.5, 0, 0, 6.283); c.fill();

  c.save();
  c.scale(1 + bounce * 0.35, sq);

  // кружевная оборка по нижнему краю (белые фестоны)
  for (let i = 0; i <= 16; i++) {
    const a = Math.PI * (0.06 + 0.88 * i / 16);
    const x = Math.cos(a) * 36.5, y = -12 + Math.sin(a) * 14.5;
    c.beginPath(); c.arc(x, y + 1.6, 3.6, 0, 6.283);
    c.fillStyle = '#fffdf8'; c.fill();
    c.strokeStyle = '#b9a78c'; c.lineWidth = 1.4; c.stroke();
  }
  for (let i = 0; i <= 16; i++) {
    const a = Math.PI * (0.06 + 0.88 * i / 16);
    c.beginPath(); c.arc(Math.cos(a) * 36.5, -12 + Math.sin(a) * 14.5 + 1.6, 1.1, 0, 6.283);
    c.fillStyle = '#d9c7ab'; c.fill();
  }

  // мягкое тело-бочонок (нижняя часть)
  c.beginPath();
  c.ellipse(0, -13, 37, 15, 0, 0, 6.283);
  c.fillStyle = '#dcc5a0'; c.fill();
  c.strokeStyle = ole; c.lineWidth = 2.7; c.stroke();
  // узор на боку: мелкие цветочки и точки
  c.fillStyle = 'rgba(126,96,62,.55)';
  [[-24, -10], [-12, -5], [12, -5], [24, -10]].forEach(q => {
    c.beginPath(); c.arc(q[0], q[1], 1.5, 0, 6.283); c.fill();
  });
  c.strokeStyle = 'rgba(126,96,62,.5)'; c.lineWidth = 1.5;
  [[-18, -8], [-6, -3], [6, -3], [18, -8]].forEach(q => {
    c.beginPath(); c.arc(q[0], q[1], 2.2, 0, 6.283); c.stroke();
  });

  // верхний бортик-валик (эллипс-кольцо)
  c.beginPath();
  c.ellipse(0, -24, 36, 13, 0, 0, 6.283);
  c.fillStyle = '#efdfc2'; c.fill();
  c.strokeStyle = ole; c.lineWidth = 2.7; c.stroke();
  // блик на валике
  c.strokeStyle = 'rgba(255,255,255,.72)'; c.lineWidth = 2.4;
  c.beginPath(); c.ellipse(0, -24, 30, 9.5, 0, Math.PI * 1.08, Math.PI * 1.92); c.stroke();
  // стяжки-швы на валике
  c.strokeStyle = 'rgba(126,96,62,.42)'; c.lineWidth = 1.8;
  [Math.PI * 1.14, Math.PI * 1.5, Math.PI * 1.86, Math.PI * 0.14, Math.PI * 0.5, Math.PI * 0.86].forEach(ang => {
    c.beginPath();
    c.moveTo(Math.cos(ang) * 27, -24 + Math.sin(ang) * 9.5);
    c.lineTo(Math.cos(ang) * 36, -24 + Math.sin(ang) * 13);
    c.stroke();
  });

  // внутренняя подушечка
  c.beginPath();
  c.ellipse(0, -24, 27, 9.5, 0, 0, 6.283);
  c.fillStyle = '#f7ecd6'; c.fill();
  c.strokeStyle = ole; c.lineWidth = 2.2; c.stroke();
  // узор подушечки: мелкие ромашки
  c.fillStyle = '#c9ab7e';
  [[-15, -25], [-6, -21], [4, -27], [13, -22], [18, -26], [-18, -31], [8, -32]].forEach(q => {
    c.beginPath(); c.arc(q[0], q[1], 1.6, 0, 6.283); c.fill();
  });
  c.strokeStyle = 'rgba(201,171,126,.8)'; c.lineWidth = 1.3;
  [[-9, -29], [0, -24], [11, -28], [-2, -18]].forEach(q => {
    c.beginPath(); c.arc(q[0], q[1], 2.1, 0, 6.283); c.stroke();
  });
  // центральная ямка-пуговка
  c.beginPath(); c.ellipse(0, -23, 4.2, 1.8, 0, 0, 6.283);
  c.fillStyle = 'rgba(170,140,98,.45)'; c.fill();

  // звёздочка на боку спереди
  c.save();
  c.translate(0, -8.5);
  starPath(c, 0, 0, 5.2, 2.3, 5);
  c.fillStyle = '#ffe066'; c.fill();
  c.strokeStyle = ole; c.lineWidth = 1.5; c.stroke();
  c.restore();
  c.restore();

  // искорки при отскоке
  if (bounce > 0.02) {
    c.globalAlpha = Math.min(1, bounce / 0.18);
    c.fillStyle = '#ffe066'; c.strokeStyle = ole; c.lineWidth = 1.4;
    [[-40, -42], [40, -36], [24, -64]].forEach(q => {
      starPath(c, q[0], q[1], 5.2, 2.4, 4); c.fill(); c.stroke();
    });
  }
  c.restore();
}

/* ---------------- РИСОВАНИЕ: СТУЛ-ПРЕПЯТСТВИЕ ---------------- */
function drawChair(c, sx, baseY, w, anim) {
  const ole = '#3b2a45';
  const cx = sx + w / 2;
  c.save();
  c.translate(cx, baseY);
  c.lineJoin = 'round'; c.lineCap = 'round';
  // тень
  c.fillStyle = 'rgba(59,42,69,.16)';
  c.beginPath(); c.ellipse(0, 2, 29, 5.5, 0, 0, 6.283); c.fill();

  // спинка слева
  rr(c, -28, -96, 14, 42, 6);
  c.fillStyle = '#8fe3cf'; c.fill();
  c.strokeStyle = ole; c.lineWidth = 2.5; c.stroke();
  c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 2.2;
  c.beginPath();
  c.moveTo(-24, -88); c.lineTo(-18, -88);
  c.moveTo(-24, -78); c.lineTo(-18, -78);
  c.moveTo(-24, -68); c.lineTo(-18, -68);
  c.stroke();

  // ножки
  c.fillStyle = '#58b7a6'; c.strokeStyle = ole; c.lineWidth = 2.4;
  rr(c, -22, -49, 9, 49, 3); c.fill(); c.stroke();
  rr(c, 13, -49, 9, 49, 3); c.fill(); c.stroke();
  c.strokeStyle = 'rgba(255,255,255,.4)'; c.lineWidth = 1.8;
  c.beginPath(); c.moveTo(-18, -42); c.lineTo(-18, -8); c.stroke();
  c.beginPath(); c.moveTo(17, -42); c.lineTo(17, -8); c.stroke();

  // сиденье (верх на высоте CHAIR_SEAT = 60)
  const jig = clamp(anim || 0, 0, 0.2) * 12;
  rr(c, -29, -CHAIR_SEAT + jig, 58, 14, 6.5);
  c.fillStyle = '#8fe3cf'; c.fill();
  c.strokeStyle = ole; c.lineWidth = 2.6; c.stroke();
  c.strokeStyle = 'rgba(255,255,255,.82)'; c.lineWidth = 2.2;
  c.beginPath(); c.moveTo(-21, -CHAIR_SEAT + jig + 4.5); c.lineTo(-6, -CHAIR_SEAT + jig + 4.5); c.stroke();
  c.fillStyle = '#ffe066';
  starPath(c, 13, -CHAIR_SEAT + jig + 7, 4.2, 2, 5); c.fill();
  c.strokeStyle = ole; c.lineWidth = 1.2; c.stroke();
  c.restore();
}

/* ---------------- РИСОВАНИЕ: ВАЗА СО СЛАДОСТЯМИ НА СТОЛЕ ---------------- */
function drawVase(c, x, topY, time) {
  const ole = '#3b2a45';
  c.save();
  c.translate(x, topY);
  c.lineJoin = 'round'; c.lineCap = 'round';
  // золотое сияние
  if (!vaseGlowGrad) {
    vaseGlowGrad = c.createRadialGradient(0, -26, 2, 0, -26, 44);
    vaseGlowGrad.addColorStop(0, 'rgba(255,225,120,.8)');
    vaseGlowGrad.addColorStop(1, 'rgba(255,225,120,0)');
  }
  c.fillStyle = vaseGlowGrad;
  c.beginPath(); c.arc(0, -26, 44, 0, 6.283); c.fill();
  // тень на столешнице
  c.fillStyle = 'rgba(59,42,69,.18)';
  c.beginPath(); c.ellipse(0, 1, 17, 3.6, 0, 0, 6.283); c.fill();

  // стеклянная ножка
  rr(c, -12, -5, 24, 5, 2.5);
  c.fillStyle = 'rgba(190,235,245,.88)'; c.fill();
  c.strokeStyle = ole; c.lineWidth = 2; c.stroke();

  function bodyPath() {
    c.beginPath();
    c.moveTo(-9, -34);
    c.bezierCurveTo(-22, -29, -22, -8, -11, -3);
    c.quadraticCurveTo(0, -1, 11, -3);
    c.bezierCurveTo(22, -8, 22, -29, 9, -34);
    c.closePath();
  }
  bodyPath();
  c.fillStyle = '#eaf9fd'; c.fill();
  // конфетки внутри
  c.save();
  bodyPath(); c.clip();
  const candies = [
    [-9, -10, '#ff8fb8'], [0, -13, '#ffd166'], [9, -9, '#8fe3cf'], [-5, -22, '#b49cff'],
    [6, -21, '#ff9d5c'], [0, -5, '#ff8fb8'], [-10, -22, '#ffd166'], [10, -17, '#b49cff']
  ];
  candies.forEach(q => {
    c.beginPath(); c.arc(q[0], q[1], 4.2, 0, 6.283);
    c.fillStyle = q[2]; c.fill();
    c.strokeStyle = ole; c.lineWidth = 1.3; c.stroke();
    c.beginPath(); c.arc(q[0] - 1.2, q[1] - 1.3, 1.2, 0, 6.283);
    c.fillStyle = 'rgba(255,255,255,.85)'; c.fill();
  });
  c.fillStyle = 'rgba(160,230,245,.28)';
  c.fillRect(-24, -40, 48, 42);
  c.restore();
  // контур и стеклянные блики
  bodyPath();
  c.strokeStyle = ole; c.lineWidth = 2.6; c.stroke();
  c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 2.6;
  c.beginPath(); c.moveTo(-13, -27); c.quadraticCurveTo(-16, -16, -12, -8); c.stroke();
  c.beginPath(); c.moveTo(13, -26); c.quadraticCurveTo(15.5, -19, 13, -12); c.stroke();

  // горлышко
  rr(c, -8, -47, 16, 15, 4);
  c.fillStyle = 'rgba(190,235,245,.88)'; c.fill();
  c.strokeStyle = ole; c.lineWidth = 2.4; c.stroke();
  // розовая ленточка и бантик
  rr(c, -9, -38, 18, 5, 2.5);
  c.fillStyle = '#ff8fb8'; c.fill();
  c.strokeStyle = ole; c.lineWidth = 1.8; c.stroke();
  c.fillStyle = '#ff6f9d';
  c.beginPath(); c.moveTo(7, -35.5); c.lineTo(16, -40.5); c.lineTo(16, -30.5); c.closePath();
  c.fill(); c.stroke();
  // золотая крышечка
  rr(c, -12, -53, 24, 7, 3.5);
  c.fillStyle = '#ffd166'; c.fill();
  c.strokeStyle = ole; c.lineWidth = 2.2; c.stroke();

  // мерцающие звёздочки
  const tw = 0.5 + 0.5 * Math.sin(time * 4.2);
  c.fillStyle = '#fff7c2'; c.strokeStyle = ole; c.lineWidth = 1.2;
  starPath(c, 20, -45, 4.5 + tw * 1.6, 2, 4); c.fill(); c.stroke();
  starPath(c, -20, -30, 3.6 + tw, 1.6, 4); c.fill(); c.stroke();
  c.restore();
}

/* ---------------- РИСОВАНИЕ: СТОЛ С ВАЗОЙ (СВЕРХУ МОЖНО ЗАБРАТЬСЯ СО СТУЛА) ---------------- */
function drawTable(c, sx, baseY, w, h, time, vaseGot) {
  const ole = '#3b2a45';
  c.save();
  c.translate(sx, baseY);
  c.lineJoin = 'round'; c.lineCap = 'round';
  const W = w;
  // тень
  c.fillStyle = 'rgba(59,42,69,.16)';
  c.beginPath(); c.ellipse(W / 2, 2, 58, 6.5, 0, 0, 6.283); c.fill();

  // задняя перекладина
  c.fillStyle = '#b97b46'; c.strokeStyle = ole; c.lineWidth = 2.4;
  rr(c, 14, -42, W - 28, 9, 3); c.fill(); c.stroke();

  // высокие ножки
  const legTop = -h + 22;
  c.fillStyle = '#c98a51'; c.strokeStyle = ole; c.lineWidth = 2.6;
  rr(c, 12, legTop, 13, -legTop, 4.5); c.fill(); c.stroke();
  rr(c, W - 25, legTop, 13, -legTop, 4.5); c.fill(); c.stroke();
  c.strokeStyle = 'rgba(255,255,255,.45)'; c.lineWidth = 2;
  c.beginPath(); c.moveTo(16.5, legTop + 10); c.lineTo(16.5, -10); c.stroke();
  c.beginPath(); c.moveTo(W - 20.5, legTop + 10); c.lineTo(W - 20.5, -10); c.stroke();

  // свисающая скатерть со складками
  const ay = -h + 19;
  const bottom = -h + 82;
  const segs = 4, sw = (W - 8) / segs;
  c.beginPath();
  c.moveTo(4, ay);
  c.lineTo(W - 4, ay);
  c.lineTo(W - 4, bottom - 11);
  for (let i = 0; i < segs; i++) {
    const x1 = W - 4 - (i + 0.5) * sw;
    const x2 = W - 4 - (i + 1) * sw;
    c.quadraticCurveTo(x1 + sw * 0.12, bottom + 7, x2, bottom - 11);
  }
  c.closePath();
  c.fillStyle = '#ffd0e2'; c.fill();
  c.strokeStyle = ole; c.lineWidth = 2.4; c.stroke();
  c.strokeStyle = 'rgba(255,255,255,.78)'; c.lineWidth = 3.6;
  for (let i = 0; i < segs; i++) {
    const lx = W - 4 - (i + 0.5) * sw;
    c.beginPath(); c.moveTo(lx, ay + 5); c.lineTo(lx, bottom - 16); c.stroke();
  }
  // горошек на скатерти
  c.fillStyle = 'rgba(255,143,184,.75)';
  for (let i = 0; i < 3; i++) {
    const lx = 4 + (i + 1) * sw * 0.5 + sw * 0.5;
    c.beginPath(); c.arc(lx, bottom - 24, 2.6, 0, 6.283); c.fill();
  }

  // столешница
  if (!tableTopGrad) {
    tableTopGrad = c.createLinearGradient(0, -h, 0, -h + 19);
    tableTopGrad.addColorStop(0, '#eab276'); tableTopGrad.addColorStop(1, '#d59556');
  }
  rr(c, 0, -h, W, 19, 8);
  c.fillStyle = tableTopGrad; c.fill();
  c.strokeStyle = ole; c.lineWidth = 2.8; c.stroke();
  rr(c, 0, -h + 14, W, 5, 2.5);
  c.fillStyle = 'rgba(120,70,30,.28)'; c.fill();
  c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = 2.6;
  c.beginPath(); c.moveTo(12, -h + 5.5); c.lineTo(46, -h + 5.5); c.stroke();

  // маленькое блюдце с печенькой слева (декор)
  c.fillStyle = '#fff'; c.strokeStyle = ole; c.lineWidth = 1.6;
  c.beginPath(); c.ellipse(24, -h + 1.5, 11, 3, 0, 0, 6.283); c.fill(); c.stroke();
  c.beginPath(); c.arc(24, -h - 2.5, 6, 0, 6.283);
  c.fillStyle = '#f2c078'; c.fill(); c.strokeStyle = ole; c.lineWidth = 1.8; c.stroke();
  c.fillStyle = '#8a5a2b';
  [[21.5, -4], [26, -3.5], [24, -0.5]].forEach(q => { c.beginPath(); c.arc(q[0], -h + q[1], 1.1, 0, 6.283); c.fill(); });

  // ваза со сладостями (бонус за маршрут стул → стол)
  if (!vaseGot) drawVase(c, W * 0.68, -h, time);

  // маленький предупреждающий значок на скатерти: снизу не запрыгнуть
  c.save();
  c.translate(W - 20, -h + 52);
  c.fillStyle = '#fff'; c.strokeStyle = ole; c.lineWidth = 1.8;
  c.beginPath(); c.arc(0, 0, 8.5, 0, 6.283); c.fill(); c.stroke();
  c.fillStyle = '#e0486f';
  c.font = '900 13px Nunito, sans-serif';
  c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText('!', 0, 0.5);
  c.restore();

  c.restore();
}

/* ---------------- РИСОВАНИЕ: ПРЕДМЕТ НА ПЛАТФОРМЕ ---------------- */
function drawProp(c, p, cam, time) {
  const sx = p.x - cam;
  if (sx + p.w < -70 || sx > VIEW_W + 70) return;
  if (p.kind === 'cupcake') { if (!p.hit) drawCupcakeBonus(c, sx, p.y, p.w, p.h, p.wob + time * 2.4); }
  else if (p.kind === 'pouf') drawPouf(c, sx, p.y, p.w, p.anim);
  else if (p.kind === 'chair') drawChair(c, sx, p.y, p.w, p.anim);
  else if (p.kind === 'table') drawTable(c, sx, p.y, p.w, p.h, time, !!p.vaseGot);
}

/* ============================================================
   Часть 2: движок — мир, физика, генерация платформ, отрисовка сцены
   ============================================================ */
const cv = $('game');
const ctx = cv.getContext('2d');
let dpr = 1;
let forceRedraw = true;

const game = {
  state: 'menu',
  time: 0,
  cameraX: 0,
  cat: { x: START_X, y: START_PLAT_Y, vy: 0, grounded: true, platform: null, prop: null, phase: 0, coyote: 0, land: 0, runFrame: -1 },
  speed: BASE_SPEED, jumpV: BASE_JUMP, magnet: 30, luck: 1, stage: STAGES[0],
  platforms: [], sweets: [], props: [], particles: [], texts: [],
  lastPlat: null, lastSafe: null,
  dist: 0, runSweets: 0, lives: LIVES_MAX, maxLives: LIVES_MAX, invuln: 0, shake: 0, jumpBuffer: 0,
  buffX2: 0, slip: 0, poufBoost: false, rescue: null, camY: 0,
  xpGain: 0, levelBefore: 1, runActive: false
};

let qualityCap = 2; // адаптивное качество: потолок dpr (2 → 1.5 → 1.25 → 1)
function setupCanvas() {
  dpr = Math.min(window.devicePixelRatio || 1, 2, qualityCap);
  // Логическая высота мира всегда 540, а ширина подстраивается под форму сцены:
  // в горизонтальном режиме сцена шире — видно больше карты (как в «динозаврике» Chrome)
  const wrap = $('stageWrap');
  const r = wrap && wrap.getBoundingClientRect ? wrap.getBoundingClientRect() : null;
  let w = 960;
  if (r && r.width > 40 && r.height > 40) w = Math.round(clamp(VIEW_H * r.width / r.height, VIEW_W_MIN, VIEW_W_MAX));
  VIEW_W = w;
  const cw = Math.round(VIEW_W * dpr), ch = Math.round(VIEW_H * dpr);
  if (cv.width !== cw || cv.height !== ch) {
    cv.width = cw;
    cv.height = ch;
  }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.imageSmoothingEnabled = true;
  forceRedraw = true;
}
setupCanvas();
addEventListener('resize', setupCanvas);
addEventListener('orientationchange', () => setTimeout(setupCanvas, 80));
if (typeof ResizeObserver !== 'undefined') {
  try { new ResizeObserver(setupCanvas).observe($('stageWrap')); } catch (e) { /* ignore */ }
}

/* ---------------- ГЕНЕРАЦИЯ МИРА ---------------- */
function makePlatform(x, w, y, extra) {
  const p = Object.assign({ x, w, y, style: 0, pores: [], sprinkles: [], drips: [] }, extra || {});
  const np = Math.max(3, Math.floor(w / 24));
  for (let i = 0; i < np; i++) p.pores.push({ x: rand(12, w - 12), y: rand(48, PLAT_H - 8), r: rand(1.4, 2.9) });
  const ns = Math.max(4, Math.floor(w / 34));
  for (let i = 0; i < ns; i++) p.sprinkles.push({ x: rand(14, w - 14), y: rand(9, 21), c: pick(SPRINKLE_COLORS), r: rand(0, 3.14), l: rand(5, 9) });
  const nd = Math.max(2, Math.round(w / 85));
  for (let i = 0; i < nd; i++) p.drips.push({ x: clamp(w * (i + 0.5) / nd + rand(-14, 14), 18, w - 18), r: rand(7.5, 11) });
  return p;
}

let sweetSeq = 0;
function addSweet(x, y, type) {
  game.sweets.push({ x, y, type: SWEET_TYPES[type] ? type : 'candy', phase: rand(0, 6.28), got: false, id: sweetSeq++ });
}
function pickSweetType() {
  const r = Math.random();
  if (r < 0.10) return 'donut';
  if (r < 0.27) return 'macaron';
  if (r < 0.52) return 'lollipop';
  return 'candy';
}

let propSeq = 0;
function addProp(kind, x, y, w, h) {
  const p = { id: propSeq++, kind, x, y: y + PROP_SINK, w, h, hit: false, wob: rand(0, 6.28), cool: 0, anim: 0 };
  game.props.push(p);
  return p;
}

/* Полёт с пуфика: время до приземления на ту же платформу и дальность по X.
   Считаем той же полу-неявной схемой, что и в игровом цикле (60 fps). */
function poufFlightInfo() {
  const DT0 = 1 / 60;
  let y = -(POUF_H - PROP_SINK);
  let vy = -POUF_BOUNCE_V;
  let n = 0;
  while (n < 240) { vy += GRAV * DT0; y += vy * DT0; n++; if (y >= 0) break; }
  return { dist: game.speed * POUF_AIR_K * n * DT0, frames: n };
}

/* Параметры прыжка со стула на стол. Зазор считаем от реальной точки приземления на высоту
   столешницы (полу-неявный Эйлер, 60 fps), чтобы кот при любой скорости и прыжке приземлялся
   в начало столешницы — до вазы, а не перелетал весь стол. */
function tablePairInfo() {
  const delta = TABLE_H - CHAIR_SEAT;
  const DT0 = 1 / 60;
  const sp = game.speed, vj = game.jumpV;
  const vEff = vj - 0.5 * GRAV * DT0;
  const disc = vEff * vEff - 2 * GRAV * delta;
  let landX;
  if (disc > 0) {
    const tt = (vEff + Math.sqrt(disc)) / GRAV;
    const n = Math.max(1, Math.ceil(tt / DT0 - 1e-9));
    landX = sp * n * DT0;
  } else {
    landX = sp * (2 * vEff / GRAV);
  }
  // Прыжок с середины сиденья (28 px), цель приземления — ~25 px от левого края стола
  // (на 10 px дальше от стула, чем раньше: запас перед вазой для быстрых котов).
  const gap = Math.max(20, Math.round(landX - CHAIR_W / 2 - 25));
  return { gap };
}

function addNextPlatform() {
  const prev = game.lastPlat;
  const d = Math.max(0, (prev.x + prev.w - START_X) / PX_PER_M);
  const diff = clamp(d / 550, 0, 1);
  const maxJumpH = game.jumpV * game.jumpV / (2 * GRAV);
  const upMax = Math.min(0.52 * maxJumpH, 50 + 38 * diff);
  // Пуфик на предыдущем корже: следующий корж ставим на той же высоте и с таким
  // зазором, чтобы отскок с пуфика приземлил кота в начало его столешницы.
  const launch = (prev && prev.poufNext) ? prev.poufNext : null;
  const r = Math.random();
  let dyUp;
  if (launch) dyUp = 0;
  else if (r < 0.42) dyUp = rand(10, upMax);
  else if (r < 0.78) dyUp = -rand(10, 92);
  else dyUp = rand(-18, 18);
  const newY = clamp(prev.y - dyUp, 262, 444);

  const dy = prev.y - newY; // >0 — следующая платформа выше
  const disc = game.jumpV * game.jumpV - 2 * GRAV * dy;
  const tAir = (game.jumpV + Math.sqrt(Math.max(0, disc))) / GRAV;
  const effReach = game.speed * tAir;
  let gap;
  if (launch) {
    // старт отскока при беге — чуть левее пуфика (c.x = px - 10)
    const pf = poufFlightInfo();
    const beyond = pf.dist - ((prev.x + prev.w) - (launch.px - 10));
    gap = clamp(beyond - 48, 52, 240); // цель приземления — ~48 px от левого края нового коржа
  } else {
    const frac = rand(0.34 + 0.08 * diff, 0.54 + 0.10 * diff);
    gap = clamp(effReach * frac, 52, 240);
  }
  const x = prev.x + prev.w + gap;

  // ---- Геометрия прыжка для расстановки мебели (под текущие скорость и прыжок) ----
  // Движок интегрирует прыжок полу-неявным Эйлером с шагом кадра, поэтому считаем
  // траекторию при номинальных 60 fps: так окна взлёта совпадают с реальной игрой.
  const sp = game.speed, vj = game.jumpV;
  const DT0 = 1 / 60;
  const vEff = vj - 0.5 * GRAV * DT0;
  // X-дистанция до кадра, когда на спуске высота становится <= h
  const jumpX = h => {
    const dc = vEff * vEff - 2 * GRAV * h;
    if (dc <= 0) return 0;
    const tt = (vEff + Math.sqrt(dc)) / GRAV;
    const n = Math.max(1, Math.ceil(tt / DT0 - 1e-9));
    return sp * n * DT0;
  };
  // X-дистанция подъёма до высоты h
  const riseX = h => {
    const dc = Math.max(0, vEff * vEff - 2 * GRAV * h);
    return sp * (vEff - Math.sqrt(dc)) / GRAV;
  };
  const flatX = jumpX(0); // длина прыжка на той же высоте
  // крайняя правая точка приземления после прыжка с самого края предыдущей платформы
  const xL = Math.max(0, flatX - gap);

  // Стол в паре со стулом — широкая платформенно-бонусная секция.
  // Стул ставим так, чтобы после приземления на платформу (даже в самой правой точке xL)
  // ещё оставалось окно ~52 px, чтобы прыгнуть на сиденье; со стула — прыжок на стол.
  const wantTable = !launch && d > 150 && Math.random() < 0.12 + 0.06 * diff;
  const pairInfo = tablePairInfo();
  let pair = null;
  if (wantTable) {
    const chairOff = Math.max(64, Math.round(xL + jumpX(CHAIR_SEAT) - 4));
    const tableOff = chairOff + CHAIR_W + pairInfo.gap;
    // запас справа от стола: чтобы после падения со стола приземлиться на платформу
    const rightMargin = sp * Math.sqrt(2 * TABLE_H / GRAV) + 40;
    pair = {
      chairX: x + chairOff,
      tableX: x + tableOff,
      width: Math.ceil(tableOff + TABLE_W + rightMargin + rand(0, 24))
    };
  }

  // Платформы бывают короткими, средними и длинными
  const wr = Math.random();
  let width;
  if (wr < 0.28) width = rand(215, 295);
  else if (wr < 0.70) width = rand(305, 430);
  else width = rand(470, 700 - 70 * diff);
  if (pair) width = pair.width;

  // Одиночный стул: окно безопасного прыжка с платформы — от «попасть на сиденье» до «перепрыгнуть»;
  // последняя безопасная точка взлёта — через запас на реакцию после крайнего приземления (xL + react)
  let soloChairX = null;
  if (!launch && !pair && d > 40 && Math.random() < 0.24 + 0.05 * diff) {
    const react = Math.max(40, Math.round(sp * 0.12));
    const cand = x + xL + react + 10 + riseX(CHAIR_SEAT - 6);
    const needW = Math.max(cand - x + CHAIR_W + 40, xL + react + flatX + 30);
    if (width < needW) width = Math.ceil(needW + rand(0, 16));
    soloChairX = cand;
  }

  let style = (Math.random() * ICINGS.length) | 0;
  if (style === prev.style) style = (style + 1 + ((Math.random() * (ICINGS.length - 1)) | 0)) % ICINGS.length;
  const p = makePlatform(x, width, newY, { style });
  game.platforms.push(p);
  game.lastPlat = p;

  // Предметы на платформе: стол в паре со стулом, стул-препятствие, пуфик-трамплин, кексик ×2
  const propsOn = [];
  function putProp(kind, px, w, h) {
    const pr = addProp(kind, px, newY, w, h);
    pr.parentPlat = p;
    propsOn.push({ kind, x: px, w, cx: px + w / 2, half: w / 2 });
    return pr;
  }
  function isFree(cx, half, margin) {
    return propsOn.every(q => Math.abs(cx - q.cx) >= half + q.half + margin);
  }
  function randPos(minOff, maxOff, w) {
    const a = x + minOff, b = x + width - maxOff - w;
    return b < a ? x + (width - w) / 2 : rand(a, b);
  }

  let tableProp = null;
  if (pair) {
    putProp('chair', pair.chairX, CHAIR_W, CHAIR_SEAT);
    tableProp = putProp('table', pair.tableX, TABLE_W, TABLE_H);
    tableProp.vaseGot = false;
  }

  let cupcakeProp = null;
  if (!tableProp) {
    // Пуфик-трамплин: «буп!» и перелёт на соседний корж.
    // Ставим у правого края платформы (без стола и стула на ней); следующий корж
    // строится на той же высоте с зазором под траекторию отскока, чтобы кот
    // приземлился в безопасное место, а не в край/мебель.
    let poufPlaced = false;
    if (!launch && soloChairX === null && d > 35 && propsOn.length === 0 && width >= 220 && Math.random() < 0.28) {
      const px = x + width - POUF_W - 10;
      if (px >= x + 104) {
        putProp('pouf', px, POUF_W, POUF_H);
        p.poufNext = { px };
        poufPlaced = true;
      }
    }
    // Одиночный стул-препятствие (не на платформе с пуфиком)
    if (!poufPlaced && soloChairX !== null) {
      if (isFree(soloChairX + CHAIR_W / 2, CHAIR_W / 2, 58)) putProp('chair', soloChairX, CHAIR_W, CHAIR_SEAT);
    }
    // Кексик-бонус ×2 сладостей — пореже (на платформе с пуфиком тоже можно, если есть место)
    if (d > 55 && propsOn.length < 2 && Math.random() < 0.15 + 0.08 * diff) {
      const bx = randPos(96, 80, CUP_W);
      if (isFree(bx + CUP_W / 2, CUP_W / 2, 58)) cupcakeProp = putProp('cupcake', bx, CUP_W, CUP_H);
    }
  }
  // пончик-приз над кексиком
  if (cupcakeProp) {
    addSweet(cupcakeProp.x + CUP_W / 2, newY - 92, 'donut');
  }

  // сладости на платформе (не внутри мебели)
  const count = width > 500 ? 4 : (width > 315 ? 3 : 2);
  const startX = x + rand(46, 72);
  const step = Math.min(52, Math.max(30, (width - 95) / Math.max(1, count - 1)));
  for (let i = 0; i < count; i++) {
    const sx = startX + i * step;
    let blocked = false;
    for (const q of propsOn) {
      if (sx > q.x - 26 && sx < q.x + q.w + 26) { blocked = true; break; }
    }
    if (!blocked) addSweet(sx, newY - 34, pickSweetType());
  }

  // сладости над пропастью
  if (gap > 58) {
    const n = 3;
    for (let i = 0; i < n; i++) {
      const tt = (i + 1) / (n + 1);
      const sx = prev.x + prev.w + gap * tt;
      const sy = prev.y + (newY - prev.y) * tt - 54 - Math.sin(Math.PI * tt) * 44;
      addSweet(sx, sy, i === 1 ? 'lollipop' : 'candy');
    }
  }
}

function generateAhead() {
  const limit = game.cameraX + VIEW_W + 700;
  let guard = 0;
  while (game.lastPlat.x + game.lastPlat.w < limit && guard++ < 50) addNextPlatform();
}

function pruneWorld() {
  const cam = game.cameraX;
  while (game.platforms.length > 2 && game.platforms[0].x + game.platforms[0].w < cam - 360) game.platforms.shift();
  game.sweets = game.sweets.filter(s => !s.got && s.x > cam - 120);
  game.props = game.props.filter(p => !p.hit && p.x + p.w > cam - 180);
}

/* ---------------- ЧАСТИЦЫ ---------------- */
function addSparkBurst(x, y, color, n, speed) {
  for (let i = 0; i < n; i++) {
    const a = rand(0, 6.283), sp = rand(60, speed || 260);
    game.particles.push({
      kind: Math.random() < 0.45 ? 'star' : 'dot',
      x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 60, g: 380,
      life: rand(0.45, 0.95), max: 1, size: rand(2.5, 5.5), color, rot: rand(0, 6.28), vr: rand(-8, 8)
    });
  }
}
function addEmojiBurst(x, y, chars, n) {
  for (let i = 0; i < n; i++) {
    const a = rand(-Math.PI, 0), sp = rand(100, 300);
    game.particles.push({
      kind: 'emoji', ch: pick(chars), x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 40, g: 520,
      life: rand(0.8, 1.4), max: 1.4, size: rand(15, 24), rot: rand(-0.4, 0.4), vr: rand(-3, 3)
    });
  }
}
function spawnSprinkles(x, y, n, power) {
  power = power || 1;
  for (let i = 0; i < n; i++) {
    game.particles.push({
      kind: 'sprinkle', x: x + rand(-9, 9), y: y - rand(1, 5),
      vx: rand(-115, 55) * power, vy: rand(-210, -85) * power, g: 720,
      life: rand(0.38, 0.7), max: 0.7, size: rand(4.5, 7.5), color: pick(SPRINKLE_COLORS),
      rot: rand(0, 6.28), vr: rand(-13, 13)
    });
  }
}
function spawnDust(x, y, n) {
  for (let i = 0; i < n; i++) {
    game.particles.push({
      kind: 'dot', x: x + rand(-8, 8), y: y - rand(0, 4), vx: rand(-70, 70), vy: rand(-90, -20), g: 260,
      life: rand(0.25, 0.45), max: 0.45, size: rand(2.5, 5), color: 'rgba(255,255,255,.9)', rot: 0, vr: 0
    });
  }
}
/* Приземление на торт: облачко пыли + цветная посыпка, чем выше было падение — тем сильнее разлёт */
function spawnLandFx(x, y, land) {
  land = clamp(land || 0.4, 0, 1);
  spawnDust(x, y, 5);
  spawnSprinkles(x, y, Math.round(5 + 8 * land), 1.05 + 0.55 * land);
}
function addText(x, y, str, color) {
  game.texts.push({ x, y, str, color: color || '#ff5c8a', life: 0.9, max: 0.9 });
}

function updateFx(dt) {
  for (const p of game.particles) {
    p.life -= dt;
    p.vy += p.g * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.rot += p.vr * dt;
  }
  game.particles = game.particles.filter(p => p.life > 0);
  for (const tx of game.texts) { tx.life -= dt; tx.y -= 46 * dt; }
  game.texts = game.texts.filter(tx => tx.life > 0);
}

/* ---------------- ЗАБЕГ ---------------- */
function startRun() {
  // Без ника не начинаем — сначала пусть игрок представится для рейтинга
  if (!profile.nick || nameProblem(profile.nick)) {
    openMenu('home');
    openNameModal('nick-first', null, { thenPlay: true });
    return;
  }
  if (!profile.cats.some(c => c.id === profile.activeCat)) profile.activeCat = profile.cats[0].id;
  const st = effectiveStats();
  closeNameModal();
  game.state = 'playing';
  if (window.__ccGameplay) window.__ccGameplay.start();
  requestRunToken();
  game.cameraX = 0; game.camY = 0;
  game.platforms = []; game.sweets = []; game.props = []; game.particles = []; game.texts = [];
  game.speed = st.speed; game.jumpV = st.jumpV; game.magnet = st.magnet; game.luck = st.luck;
  game.stage = stageOf(st.level);
  game.maxLives = st.maxLives; game.lives = game.maxLives;
  game.dist = 0; game.runSweets = 0; game.invuln = 0; game.shake = 0; game.jumpBuffer = 0;
  game.buffX2 = 0; game.slip = 0; game.poufBoost = false; game.rescue = null;
  game.xpGain = 0; game.levelBefore = st.level; game.runActive = true;
  snow.cur = null; snow.nextAt = game.time + rand(7, 12);

  const first = makePlatform(-140, 620, START_PLAT_Y, { style: 0 });
  game.platforms.push(first);
  game.lastPlat = first;
  game.lastSafe = first;
  const cat = game.cat;
  cat.x = START_X; cat.y = START_PLAT_Y; cat.vy = 0; cat.grounded = true;
  cat.platform = first; cat.prop = null; cat.coyote = 0; cat.phase = 0; cat.land = 0; cat.runFrame = -1;
  game.cameraX = cat.x - camLeadX();
  addSweet(230, START_PLAT_Y - 34, 'lollipop');
  addSweet(292, START_PLAT_Y - 34, 'candy');
  addSweet(354, START_PLAT_Y - 34, 'donut');
  generateAhead();
  hideOverlays();
  $('hud').classList.remove('hidden');
  updateHud();
}

function doJump() {
  const c = game.cat;
  if (game.state !== 'playing' || game.rescue) return;
  if (game.slip > SLIP_JUMP_AT) {
    // на кожуре лапки разъезжаются — прыжок случится, как только котик выровняется
    game.jumpBuffer = Math.max(game.jumpBuffer, game.slip - SLIP_JUMP_AT + 0.035);
    return;
  }
  if (c.grounded || c.coyote > 0) {
    c.vy = -game.jumpV;
    c.grounded = false;
    c.land = -0.55; // лёгкое вытягивание при отрыве от торта
    c.coyote = 0;
    c.platform = null;
    c.prop = null;
    game.jumpBuffer = 0;
    sfxJump();
    spawnDust(c.x, c.y, 6);
    game.particles.push({ kind: 'star', x: c.x, y: c.y, vx: 0, vy: -30, g: 0, life: 0.3, max: 0.3, size: 6, color: '#ffe066', rot: 0, vr: 4 });
  } else {
    game.jumpBuffer = 0.13;
  }
}

function collectSweet(s) {
  s.got = true;
  const base = SWEET_TYPES[s.type].value;
  const x2 = game.buffX2 > 0;
  const gain = Math.max(1, Math.round(base * game.luck * (x2 ? 2 : 1)));
  game.runSweets += gain;
  profile.sweets += gain;
  saveProfile();
  updateWallet();
  updateHud();
  sfxCollect(base);
  addText(s.x, s.y - 12, '+' + gain, x2 ? '#e08a00' : SWEET_TYPES[s.type].color);
  addSparkBurst(s.x, s.y, x2 ? '#ffd166' : SWEET_TYPES[s.type].color, x2 ? 10 : 7, 190);
}

function activateBuff(c, p) {
  game.buffX2 = BUFF_TIME;
  sfxBuff();
  addText(c.x, c.y - 82, t('fx.x2'), '#e08a00');
  addSparkBurst(p.x + p.w / 2, p.y - p.h / 2, '#ffd166', 12, 240);
  addEmojiBurst(c.x, c.y - 30, ['🍰', '✨', '🍬'], 5);
  updateHud();
}

function triggerSlip(c, p) {
  game.slip = SLIP_TIME;
  sfxSlip();
  addText(c.x, c.y - 64, t('fx.slip'), '#c2701d');
  addEmojiBurst(c.x, c.y - 22, ['🍌', '💫'], 4);
  spawnDust(c.x, c.y, 5);
}

/* Ваза со сладостями на столе: бонус за маршрут стул → стол */
function collectVase(c, p) {
  p.vaseGot = true;
  const x2 = game.buffX2 > 0;
  const gain = Math.max(1, Math.round(VASE_SWEETS * game.luck * (x2 ? 2 : 1)));
  game.runSweets += gain;
  profile.sweets += gain;
  saveProfile();
  updateWallet();
  updateHud();
  sfxBuff();
  const vx = p.x + p.w * 0.68, vy = p.y - p.h - 26;
  addText(vx, vy - 34, t('fx.bonus'), '#b46700');
  addText(c.x, c.y - 100, '+' + gain, '#e08a00');
  addSparkBurst(vx, vy, '#ffd166', 16, 270);
  addEmojiBurst(vx, vy, ['🍬', '🍭', '🍩', '✨', '🍬'], 9);
}

/* Пуфик-трамплин: «буп!» и подбрасывает котика с сохранением горизонтальной скорости */
function bounceOnPouf(c, p) {
  const top = p.y - p.h;
  c.y = Math.min(c.y, top);
  c.vy = -POUF_BOUNCE_V;
  c.grounded = false;
  c.land = -0.7;
  c.platform = null;
  c.prop = null;
  c.coyote = 0;
  game.jumpBuffer = 0;
  game.poufBoost = true;
  p.cool = 1.2;
  p.anim = 0.28;
  sfxSpring();
  spawnDust(c.x, c.y, 5);
  addText(c.x, c.y - 62, t('fx.boing'), '#2aa79b');
  game.particles.push({ kind: 'star', x: c.x, y: c.y, vx: 0, vy: -50, g: 0, life: 0.35, max: 0.35, size: 7, color: '#ffe066', rot: 0, vr: 5 });
}

/* Удача: шанс не потерять лапку (4% за уровень прокачки удачи) */
function luckSaved() {
  const cat = getActiveCat();
  const up = (cat && cat.upgrades) ? (Number(cat.upgrades.luck) || 0) : 0;
  const chance = clamp(up * 0.04, 0, 0.5);
  return chance > 0 && Math.random() < chance;
}
function savedByLuck() {
  const c = game.cat;
  addText(c.x, Math.max(60, c.y - 88), t('fx.luck'), '#2f9e5b');
  addEmojiBurst(c.x, Math.max(80, c.y - 30), ['🍀', '✨'], 4);
  sfxBuff();
  game.invuln = Math.max(game.invuln, 1.2);
  updateHud();
}

/* Урон от препятствий (стул/стол). Препятствие при этом сбивается (исчезает) */
function hurt(reason) {
  if (game.state !== 'playing' || game.invuln > 0) return;
  const c = game.cat;
  game.shake = 0.34;
  addSparkBurst(c.x, c.y - 24, '#ff7fa8', 10, 240);
  sfxCrash(); sfxHurt();
  if (reason === 'table') addEmojiBurst(c.x + 18, c.y - 48, ['🍽️', '💥', '😿'], 5);
  else addEmojiBurst(c.x, c.y - 48, ['🪑', '💥', '😿'], 5);
  game.jumpBuffer = 0;
  game.slip = 0;
  game.poufBoost = false;
  if (luckSaved()) { savedByLuck(); return; }
  game.lives--;
  addText(c.x, c.y - 88, '−1 🐾', '#e0486f');
  game.invuln = 2.0;
  updateHud();
  if (game.lives <= 0) endRun();
}

/* ---------------- ОБЛАКА ИЗ САХАРНОЙ ВАТЫ ---------------- */
function pickRescueTarget(fromX) {
  for (const p of game.platforms) {
    if (p.x + p.w > fromX + 30) return p;
  }
  return game.lastPlat || game.platforms[game.platforms.length - 1];
}
function rescueLandingX(target) {
  let x = target.x + 38;
  let nearest = null;
  for (const p of game.props) {
    if (p.parentPlat === target && p.x >= target.x - 2) {
      if (!nearest || p.x < nearest.x) nearest = p;
    }
  }
  if (nearest) x = Math.min(x, nearest.x - 58);
  return clamp(x, target.x + 24, target.x + Math.max(24, target.w - 40));
}
/* Котик упал: −1 лапка (если не спасла удача), падает в облака далеко под картой,
   лежит там, отдыхает и возвращается на следующую платформу */
function beginRescue() {
  if (game.rescue) return;
  const c = game.cat;
  const target = pickRescueTarget(c.x) || game.lastSafe || game.platforms[0];
  c.vy = 0; c.grounded = false; c.platform = null; c.prop = null; c.coyote = 0;
  game.jumpBuffer = 0; game.slip = 0; game.poufBoost = false;
  game.shake = Math.max(game.shake, 0.18);
  if (game.invuln <= 0) {
    if (luckSaved()) {
      savedByLuck();
    } else {
      game.lives--;
      addText(clamp(c.x, game.cameraX + 60, game.cameraX + VIEW_W - 60), Math.min(c.y, VIEW_H - 40) - 30, '−1 🐾', '#e0486f');
      updateHud();
      if (game.lives <= 0) { endRun(); return; }
      game.invuln = Math.max(game.invuln, 1.2);
    }
  }
  game.rescue = {
    phase: 'fall', t: 0, y0: Math.min(c.y, CLOUD_Y - 40), x0: c.x,
    target, targetX: rescueLandingX(target), rot: 0
  };
}
function updateRescue(dt) {
  const c = game.cat, r = game.rescue;
  if (!r) return;
  r.t += dt;
  c.vy = 0;
  const ease = u => u * u * (3 - 2 * u);
  if (r.phase === 'fall') {
    const u = clamp(r.t / RESCUE_FALL, 0, 1);
    c.x = r.x0;
    c.y = r.y0 + (CLOUD_Y - r.y0) * (u * u);
    game.camY = CLOUD_CAM_Y * ease(u);
    r.rot = -0.3 * Math.sin(Math.PI * u);
    if (u >= 1) {
      r.phase = 'rest'; r.t = 0; game.camY = CLOUD_CAM_Y;
      addText(c.x, CLOUD_Y - 92, t('fx.cloud'), '#2a8f9d');
      addSparkBurst(c.x, CLOUD_Y + 4, '#ffb7d3', 12, 190);
      sfxCloud();
    }
  } else if (r.phase === 'rest') {
    c.x = r.x0;
    c.y = CLOUD_Y + Math.sin(game.time * 4.2) * 2;
    game.camY = CLOUD_CAM_Y;
    r.rot = Math.sin(game.time * 2.4) * 0.08;
    if (r.t >= RESCUE_REST) {
      r.phase = 'lift'; r.t = 0; r.x0 = c.x; r.y0 = c.y;
      r.targetX = rescueLandingX(r.target);
    }
  } else {
    const u = clamp(r.t / RESCUE_LIFT, 0, 1);
    const e = ease(u);
    c.x = r.x0 + (r.targetX - r.x0) * e;
    c.y = r.y0 + (r.target.y - r.y0) * e - Math.sin(Math.PI * e) * 22;
    game.camY = CLOUD_CAM_Y * (1 - e);
    r.rot = 0.12 * Math.sin(Math.PI * e);
    if (u >= 1) {
      c.x = r.targetX; c.y = r.target.y; c.vy = 0; c.grounded = true; c.land = 0.45;
      c.platform = r.target; c.prop = null; c.coyote = 0;
      game.lastSafe = r.target;
      game.rescue = null; game.camY = 0; game.poufBoost = false; game.jumpBuffer = 0;
      game.invuln = Math.max(game.invuln, 1.2);
      spawnLandFx(c.x, c.y, 0.45);
      sfxLand();
    }
  }
  game.cameraX = c.x - camLeadX();
  game.dist = Math.max(game.dist, Math.floor((c.x - START_X) / PX_PER_M));
  generateAhead();
}

function endRun() {
  game.state = 'over';
  if (window.__ccGameplay) window.__ccGameplay.stop();
  game.runActive = false;
  game.jumpBuffer = 0;
  game.rescue = null;
  game.poufBoost = false;
  game.camY = 0;
  snow.cur = null;
  const xpGain = Math.floor(game.dist / 3) + game.runSweets * 2;
  game.xpGain = xpGain;
  profile.xp += xpGain;
  const newLevel = levelInfo(profile.xp).level;
  const leveledUp = newLevel > game.levelBefore;
  const isRecord = game.dist > profile.best;
  if (isRecord) profile.best = game.dist;
  if (game.runSweets > profile.bestSweets) profile.bestSweets = game.runSweets;
  const unlocked = runAchievements(game.dist, game.runSweets);
  saveProfile();
  const tokenWait = runTokenPromise;
  runTokenPromise = null;
  submitScore(tokenWait);
  updateWallet();
  $('hud').classList.add('hidden');
  showGameOver({ xpGain, leveledUp, newLevel, isRecord, unlocked });
  if (leveledUp) sfxLevelUp(); else sfxGameOver();
}

function updatePlaying(dt) {
  const c = game.cat;
  if (game.invuln > 0) game.invuln = Math.max(0, game.invuln - dt);
  if (game.shake > 0) game.shake = Math.max(0, game.shake - dt);
  if (game.buffX2 > 0) game.buffX2 = Math.max(0, game.buffX2 - dt);
  if (game.slip > 0) game.slip = Math.max(0, game.slip - dt);
  // затухание squash/stretch после приземления или прыжка
  if (c.land > 0) c.land = Math.max(0, c.land - dt / 0.17);
  else if (c.land < 0) c.land = Math.min(0, c.land + dt / 0.12);
  for (const p of game.props) {
    if (p.cool > 0) p.cool = Math.max(0, p.cool - dt);
    if (p.anim > 0) p.anim = Math.max(0, p.anim - dt);
  }

  // Спасение облаком из сахарной ваты: котик лежит, отдыхает и возвращается на платформу
  if (game.rescue) {
    updateRescue(dt);
    updateFx(dt);
    pruneWorld();
    updateHud();
    return;
  }

  const prevX = c.x, prevY = c.y;
  let slipK = 1;
  if (game.slip > 0) slipK = 0.5 + 0.5 * (1 - clamp(game.slip / 0.35, 0, 1));
  const airK = game.poufBoost ? POUF_AIR_K : 1;
  c.x += game.speed * slipK * airK * dt;
  c.phase += dt * (9 + game.speed / 50) * slipK * airK;

  if (!c.grounded) {
    c.vy += GRAV * dt;
    c.y += c.vy * dt;
    c.coyote = Math.max(0, c.coyote - dt);
  } else if (c.prop) {
    // котик стоит на стуле или на столе
    const pr = c.prop;
    const top = pr.y - pr.h;
    if (c.x > pr.x + pr.w) {
      // без прыжка сам сходит/спрыгивает с края (со стула — лёгким подскоком)
      c.grounded = false;
      c.vy = pr.kind === 'chair' ? -165 : 0;
      c.prop = null;
      c.coyote = 0.09;
    } else {
      c.y = top; c.vy = 0;
      if (pr.parentPlat) game.lastSafe = pr.parentPlat;
    }
  } else if (c.platform) {
    const plat = c.platform;
    if (c.x > plat.x + plat.w) {
      c.grounded = false; c.platform = null; c.coyote = 0.09; c.vy = 0;
    } else {
      c.y = plat.y; c.vy = 0;
    }
  }

  if (game.jumpBuffer > 0) {
    game.jumpBuffer -= dt;
    if ((c.grounded || c.coyote > 0) && game.slip <= SLIP_JUMP_AT) doJump();
  }

  let needRescue = false;
  if (!c.grounded) {
    // 1) приземление сверху на стул или стол (вершина — безопасная поверхность)
    for (const p of game.props) {
      if (p.hit || (p.kind !== 'chair' && p.kind !== 'table')) continue;
      const top = p.y - p.h;
      const left = p.x + 2, right = p.x + p.w - 2;
      if (c.x >= left && c.x <= right && c.vy >= 0 && prevY <= top + 0.5 && c.y >= top) {
        c.y = top;
        c.land = clamp(c.vy / 700 + 0.25, 0.3, 1);
        c.vy = 0; c.grounded = true; c.prop = p; c.platform = null; c.coyote = 0;
        game.poufBoost = false;
        p.anim = 0.16;
        if (p.parentPlat) game.lastSafe = p.parentPlat;
        if (game.jumpBuffer > 0 && game.slip <= SLIP_JUMP_AT) { doJump(); }
        else { spawnLandFx(c.x, c.y, c.land); sfxLand(); }
        break;
      }
    }
    // 2) платформы: приземление сверху; боковой удар = падение в облака
    if (!c.grounded) {
      for (const plat of game.platforms) {
        if (c.x >= plat.x && c.x <= plat.x + plat.w && c.vy >= 0 && prevY <= plat.y + 0.5 && c.y >= plat.y) {
          c.y = plat.y;
          c.land = clamp(c.vy / 700 + 0.25, 0.3, 1);
          c.vy = 0; c.grounded = true; c.platform = plat; c.prop = null; c.coyote = 0;
          game.lastSafe = plat; game.poufBoost = false;
          if (game.jumpBuffer > 0 && game.slip <= SLIP_JUMP_AT) { doJump(); }
          else { spawnLandFx(c.x, c.y, c.land); sfxLand(); }
          break;
        }
        if (prevX + CAT_HALF <= plat.x + 2 && c.x + CAT_HALF > plat.x &&
            c.y > plat.y + 9 && c.y - 38 < plat.y + PLAT_H - 6) {
          needRescue = true;
          break;
        }
      }
    }
    // улетел ниже экрана — падает в невидимое поле сахарной ваты
    if (!needRescue && !c.grounded && c.y > VIEW_H + 56) needRescue = true;
  } else if (c.platform) {
    game.lastSafe = c.platform;
  }

  if (needRescue) {
    beginRescue();
    if (game.state !== 'playing') return;
    updateFx(dt);
    updateHud();
    return;
  }
  if (game.state !== 'playing') return;

  // каждый шаг по глазури подбрасывает немного цветной посыпки
  if (c.grounded) {
    const rf = pcRunFrame(c.phase);
    if (rf !== c.runFrame) {
      c.runFrame = rf;
      if (game.slip <= 0 && (rf === 0 || rf === 3)) spawnSprinkles(c.x - 12, c.y, 2, 0.7);
    }
  } else {
    c.runFrame = -1;
  }

  game.cameraX = c.x - camLeadX();
  game.dist = Math.max(game.dist, Math.floor((c.x - START_X) / PX_PER_M));
  generateAhead();

  // магнит и сбор сладостей
  const cx = c.x, cy = c.y - 22;
  const pullR = game.magnet + 62;
  for (const s of game.sweets) {
    if (s.got) continue;
    const dx = cx - s.x, dy = cy - s.y;
    const d2 = dx * dx + dy * dy;
    if (d2 < pullR * pullR && d2 > 1) {
      const d = Math.sqrt(d2);
      if (d < pullR * 0.92 && d > game.magnet * 0.6) {
        const sp = 380 * dt;
        s.x += dx / d * Math.min(sp, d);
        s.y += dy / d * Math.min(sp, d);
      }
    }
    const nd = Math.hypot(cx - s.x, cy - s.y);
    if (nd < game.magnet + (SWEET_TYPES[s.type].r || 14) * 0.35) collectSweet(s);
  }

  // предметы на платформах: кексик ×2, пуфик, стул, стол
  for (const p of game.props) {
    if (p.kind === 'cupcake') {
      if (p.hit) continue;
      const top = p.y - p.h;
      if (c.x + CAT_HALF > p.x - 4 && c.x - CAT_HALF < p.x + p.w + 4 && c.y > top - 8 && c.y - 38 < p.y + 6) {
        p.hit = true;
        activateBuff(c, p);
      }
    } else if (p.kind === 'pouf') {
      const top = p.y - p.h;
      if (p.cool <= 0 && c.vy >= -40 && c.x + CAT_HALF > p.x + 5 && c.x - CAT_HALF < p.x + p.w - 5 &&
          c.y > top - 10 && c.y - 34 < p.y + 2) {
        bounceOnPouf(c, p);
      }
    } else if (p.kind === 'chair') {
      if (p.hit) continue;
      const top = p.y - p.h;
      // если котик не запрыгнул на стул и врезался в него сбоку — минус лапка
      if (c.y > top + 6 && c.x + CAT_HALF > p.x + 5 && c.x < p.x + p.w - 6) {
        p.hit = true;
        if (game.invuln <= 0) {
          hurt('chair');
          if (game.state !== 'playing') return;
        }
      }
    } else if (p.kind === 'table') {
      const top = p.y - p.h;
      // ваза со сладостями на столешнице
      if (!p.vaseGot) {
        const vx = p.x + p.w * 0.68;
        if (Math.abs(c.x - vx) < 28 && c.y <= top + 6 && c.y > top - 76) collectVase(c, p);
      }
      // под столом можно пробежать: задевает только столешница со скатертью (верхняя часть).
      // Сверху на столешницу можно приземлиться со стула
      if (!p.hit && c.y > top + 6 && c.y - 38 < top + 86 && c.x + CAT_HALF > p.x + 8 && c.x < p.x + p.w - 6) {
        p.hit = true;
        if (game.invuln <= 0) {
          hurt('table');
          if (game.state !== 'playing') return;
        }
      }
    }
  }

  updateFx(dt);
  pruneWorld();
  updateHud();
}

/* ---------------- ФОН: БИОМЫ СЛАДОСТЕЙ ---------------- */
const BIOMES = [
  { // ванильно-зефирный: рожки с мороженым
    sky: ['#fff4e2', '#ffe6ef', '#e6faf3'],
    sun: ['rgba(255,240,180,.85)', 'rgba(255,225,190,.4)', 'rgba(255,225,190,0)'],
    sunCore: 'rgba(255,252,225,.85)',
    cloud: 'rgba(255,255,255,.8)',
    hills: [['#ffe0ec', '#fff3f8'], ['#dff7ee', '#f3fdf9'], ['#ece4ff', '#f8f4ff']],
    cream: ['#fff8ee', '#ffe7f0'],
    decor: 'icecream',
    scoopCols: ['#ffbfd9', '#ffefc2', '#a9efdc', '#d6c8ff'],
    cone: '#ecc18c', coneDark: '#d6a26b', cherry: '#ff6f8f',
    float: ['#ffffff', '#ffe066', '#ff9fc5', '#8fe3cf', '#b49cff', '#ffb36b']
  },
  { // конфетный: леденцы и огромные конфеты в фантиках
    sky: ['#ffe1f1', '#ffd3ec', '#e7dcff'],
    sun: ['rgba(255,220,240,.9)', 'rgba(255,200,235,.42)', 'rgba(255,200,235,0)'],
    sunCore: 'rgba(255,236,246,.9)',
    cloud: 'rgba(255,255,255,.82)',
    hills: [['#ffc0dd', '#ffe6f2'], ['#d8c4ff', '#f0e6ff'], ['#ffd7a8', '#fff0dc']],
    cream: ['#fff0f8', '#ffd9ec'],
    decor: 'candy',
    lolli: [['#ff8fc0', '#ffffff'], ['#c2a6ff', '#ffffff'], ['#ffd166', '#ffffff'], ['#8fe3cf', '#ffffff']],
    stick: '#fff6fb',
    float: ['#ffffff', '#ffe066', '#ff6f9d', '#5ecbc0', '#8f7bff', '#ff9d5c']
  },
  { // шоколадный: плитки шоколада и трюфели
    sky: ['#f3ddc9', '#e8c7ad', '#d3a98e'],
    sun: ['rgba(255,224,170,.8)', 'rgba(255,200,150,.38)', 'rgba(255,200,150,0)'],
    sunCore: 'rgba(255,238,210,.88)',
    cloud: 'rgba(255,246,236,.75)',
    hills: [['#c08a60', '#e4bf9c'], ['#9f6b49', '#cfa07b'], ['#dcae88', '#f2d6bd']],
    cream: ['#f6e4d3', '#e5c3aa'],
    decor: 'choco',
    chocoBalls: ['#6f4129', '#8a5636', '#a0683f', '#5a3320'],
    float: ['#8a5636', '#a86c46', '#f6dcc2', '#fff0dc', '#5e3622']
  },
  { // мятный: карамельные трости и мятные леденцы-колесо
    sky: ['#e4fbf4', '#d2f5ec', '#c2eef2'],
    sun: ['rgba(255,248,200,.85)', 'rgba(210,250,235,.4)', 'rgba(210,250,235,0)'],
    sunCore: 'rgba(250,255,240,.9)',
    cloud: 'rgba(255,255,255,.84)',
    hills: [['#b6efe0', '#e2fcf5'], ['#a7dff2', '#dff5fc'], ['#d5f5c8', '#f0fce8']],
    cream: ['#f0fffa', '#d5f5ec'],
    decor: 'cane',
    caneCols: ['#4fcdb5', '#7fdccb', '#9fe4ff', '#6fd6a6'],
    float: ['#ffffff', '#8fe3cf', '#b6f5e6', '#7fdccb', '#ffe19a', '#c8f2a8']
  },
  { // ягодный: ягоды на веточках с листочками
    sky: ['#efe3ff', '#e3d3ff', '#f6d9ef'],
    sun: ['rgba(255,214,236,.85)', 'rgba(228,200,255,.4)', 'rgba(228,200,255,0)'],
    sunCore: 'rgba(255,238,250,.9)',
    cloud: 'rgba(255,250,255,.8)',
    hills: [['#d3b9ff', '#efe3ff'], ['#f3b6d8', '#ffe4f2'], ['#b8c7ff', '#e4ebff']],
    cream: ['#f9efff', '#efd9f6'],
    decor: 'berry',
    berryCols: ['#e8578f', '#b06be0', '#7a5bd6', '#ff7aa8'],
    leaf: '#9ad98f', leafDark: '#5fb37a',
    float: ['#ff8fb8', '#b06be0', '#8fa7ff', '#ffd0e0', '#ffffff', '#c9a6ff']
  }
];
const HILLS_BG = [0, 1, 2, 1, 0, 2];

function biomeAt(cam) {
  const m = Math.max(0, (cam + camLeadX() - START_X) / PX_PER_M);
  const idx = Math.floor(m / BIOME_LEN) % BIOMES.length;
  const inBiome = m - Math.floor(m / BIOME_LEN) * BIOME_LEN;
  let blend = 0;
  if (inBiome > BIOME_LEN - BIOME_BLEND) blend = clamp((inBiome - (BIOME_LEN - BIOME_BLEND)) / BIOME_BLEND, 0, 1);
  return { idx, next: (idx + 1) % BIOMES.length, blend };
}

/* Облака — готовые спрайты (2× разрешение), чтобы не строить 4 дуги на каждое облако каждый кадр */
const cloudSpriteCache = new Map();
function drawCloud(c, x, y, s, col) {
  const key = (col || '') + '|' + (s > 1 ? 1 : 0);
  let sp = cloudSpriteCache.get(key);
  if (!sp) {
    const W = 104, H = 72, ox = 52, oy = 40, S = 2;
    sp = document.createElement('canvas');
    sp.width = W * S; sp.height = H * S;
    const g = sp.getContext('2d');
    g.scale(S, S);
    g.fillStyle = col || 'rgba(255,255,255,.8)';
    g.beginPath();
    g.arc(ox, oy, 26, 0, 6.283);
    g.arc(ox + 28, oy + 6, 20, 0, 6.283);
    g.arc(ox - 28, oy + 8, 18, 0, 6.283);
    g.arc(ox + 8, oy - 14, 20, 0, 6.283);
    g.fill();
    cloudSpriteCache.set(key, sp);
  }
  c.drawImage(sp, x - 52 * s, y - 40 * s, 104 * s, 72 * s);
}

function drawBgLolli(c, x, baseY, r, cols, stick) {
  c.save();
  c.globalAlpha = 0.5;
  c.strokeStyle = stick || '#fffaf2';
  c.lineWidth = 10;
  c.lineCap = 'round';
  c.beginPath(); c.moveTo(x, baseY); c.lineTo(x, baseY - 150); c.stroke();
  const cy = baseY - 150 - r + 10;
  c.beginPath(); c.arc(x, cy, r, 0, 6.283); c.fillStyle = cols[0]; c.fill();
  c.strokeStyle = cols[1]; c.lineWidth = 6; c.lineCap = 'round';
  c.beginPath();
  for (let i = 0; i <= 26; i++) {
    const a = i * 0.42, rad = (i / 26) * (r - 7);
    const px = x + Math.cos(a) * rad, py = cy + Math.sin(a) * rad;
    if (i === 0) c.moveTo(px, py); else c.lineTo(px, py);
  }
  c.stroke();
  c.restore();
}

function drawHill(c, x, baseY, rw, rh, pair) {
  c.save();
  c.globalAlpha = 0.62;
  c.fillStyle = pair[0];
  c.beginPath();
  c.ellipse(x, baseY, rw, rh, 0, Math.PI, Math.PI * 2);
  c.closePath();
  c.fill();
  c.globalAlpha = 0.8;
  c.fillStyle = pair[1];
  c.beginPath();
  c.ellipse(x - rw * 0.12, baseY - rh * 0.42, rw * 0.52, rh * 0.22, -0.12, Math.PI, Math.PI * 2);
  c.closePath();
  c.fill();
  c.restore();
}

/* Фоновые украшения биомов (у каждого биома — свои, рисуются полупрозрачно на заднем плане) */
function drawBgIceCream(c, x, baseY, idx, pal) {
  c.save();
  c.globalAlpha = 0.55;
  const topY = baseY - 128, hw = 36;
  // рожок
  c.beginPath(); c.moveTo(x - hw, topY); c.lineTo(x + hw, topY); c.lineTo(x, baseY); c.closePath();
  c.fillStyle = pal.cone; c.fill();
  c.strokeStyle = pal.coneDark; c.lineWidth = 3; c.stroke();
  c.save();
  c.clip();
  c.strokeStyle = 'rgba(170,120,70,.45)'; c.lineWidth = 2;
  for (let k = -2; k <= 3; k++) {
    c.beginPath(); c.moveTo(x + (k - 1.5) * 24, topY); c.lineTo(x + (k - 1.5) * 24 + 64, baseY); c.stroke();
    c.beginPath(); c.moveTo(x + (k - 1.5) * 24, topY); c.lineTo(x + (k - 1.5) * 24 - 64, baseY); c.stroke();
  }
  c.restore();
  // шарики мороженого
  const cols = pal.scoopCols;
  const scoops = [[-19, topY - 15, 27], [19, topY - 13, 25], [0, topY - 46, 29]];
  scoops.forEach((s, i) => {
    c.beginPath(); c.arc(x + s[0], s[1], s[2], 0, 6.283);
    c.fillStyle = cols[(i + idx) % cols.length]; c.fill();
    c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 2.6; c.stroke();
  });
  // вишенка
  c.beginPath(); c.arc(x + 2, topY - 82, 9.5, 0, 6.283);
  c.fillStyle = pal.cherry; c.fill();
  c.strokeStyle = 'rgba(255,255,255,.65)'; c.lineWidth = 2; c.stroke();
  c.restore();
}

function drawBgCandyBig(c, x, baseY, idx, pal) {
  c.save();
  c.globalAlpha = 0.5;
  const cy = baseY - 190, R = 44;
  const cols = pal.lolli[idx % pal.lolli.length];
  // фантики-хвостики
  c.fillStyle = cols[0];
  c.beginPath(); c.moveTo(x - R + 4, cy); c.lineTo(x - R - 44, cy - 32); c.lineTo(x - R - 38, cy); c.lineTo(x - R - 44, cy + 32); c.closePath(); c.fill();
  c.beginPath(); c.moveTo(x + R - 4, cy); c.lineTo(x + R + 44, cy - 32); c.lineTo(x + R + 38, cy); c.lineTo(x + R + 44, cy + 32); c.closePath(); c.fill();
  // конфета с полосками
  c.beginPath(); c.arc(x, cy, R, 0, 6.283); c.fillStyle = cols[0]; c.fill();
  c.save();
  c.beginPath(); c.arc(x, cy, R, 0, 6.283); c.clip();
  c.strokeStyle = cols[1]; c.lineWidth = 11; c.lineCap = 'butt';
  for (let k = -2; k <= 2; k++) {
    c.beginPath(); c.moveTo(x - 66 + k * 27, cy - 50); c.lineTo(x + 56 + k * 27, cy + 50); c.stroke();
  }
  c.restore();
  c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 4; c.lineCap = 'round';
  c.beginPath(); c.arc(x, cy, R - 12, -2.5, -1.85); c.stroke();
  c.restore();
}

function drawBgChocoBar(c, x, baseY, idx, pal) {
  c.save();
  c.globalAlpha = 0.55;
  c.translate(x, baseY - 138);
  c.rotate(-0.16 + (idx % 3) * 0.11);
  const w = 80, h = 152;
  rr(c, -w / 2, -h / 2, w, h, 11);
  c.fillStyle = '#8a5636'; c.fill();
  c.strokeStyle = '#5c3520'; c.lineWidth = 4; c.stroke();
  // дольки 3×4
  const pad = 7, cn = 3, rn = 4;
  const cw = (w - pad * 2) / cn, ch = (h - pad * 2) / rn;
  for (let r = 0; r < rn; r++) for (let q = 0; q < cn; q++) {
    const bx = -w / 2 + pad + q * cw + 2.5, by = -h / 2 + pad + r * ch + 2.5;
    rr(c, bx, by, cw - 5, ch - 5, 4.5);
    c.fillStyle = (q + r) % 2 ? '#9a6442' : '#905d3c'; c.fill();
    c.strokeStyle = '#5c3520'; c.lineWidth = 2; c.stroke();
    c.strokeStyle = 'rgba(255,222,185,.38)'; c.lineWidth = 1.8;
    c.beginPath(); c.moveTo(bx + 5, by + 4.5); c.lineTo(bx + cw - 11, by + 4.5); c.stroke();
  }
  c.restore();
}

function drawBgTruffles(c, x, baseY, idx, pal) {
  c.save();
  c.globalAlpha = 0.55;
  const cols = pal.chocoBalls;
  const balls = [[0, baseY - 64, 36], [-5, baseY - 120, 28], [5, baseY - 162, 20]];
  balls.forEach((b, i) => {
    const bx = x + b[0], by = b[1], r = b[2];
    c.beginPath(); c.arc(bx, by, r, 0, 6.283);
    c.fillStyle = cols[(i + idx) % cols.length]; c.fill();
    c.strokeStyle = '#4a2a18'; c.lineWidth = 3; c.stroke();
    // блик
    c.fillStyle = 'rgba(255,222,190,.42)';
    c.beginPath(); c.ellipse(bx - r * 0.34, by - r * 0.4, r * 0.3, r * 0.17, -0.5, 0, 6.283); c.fill();
    // полоска светлой глазури
    c.strokeStyle = 'rgba(250,228,205,.8)'; c.lineWidth = 3.2; c.lineCap = 'round';
    c.beginPath();
    c.moveTo(bx - r * 0.62, by - r * 0.05);
    c.quadraticCurveTo(bx, by + r * 0.42, bx + r * 0.62, by - r * 0.12);
    c.stroke();
  });
  c.restore();
}

function drawBgCane(c, x, baseY, idx, pal) {
  c.save();
  c.globalAlpha = 0.55;
  const col = pal.caneCols[idx % pal.caneCols.length];
  const w = 20;
  c.lineCap = 'round'; c.lineJoin = 'round';
  const path = () => {
    c.beginPath();
    c.moveTo(x, baseY);
    c.lineTo(x, baseY - 150);
    c.arc(x + 30, baseY - 150, 30, Math.PI, Math.PI * 2, false);
    c.lineTo(x + 60, baseY - 128);
  };
  c.strokeStyle = '#fffdf8'; c.lineWidth = w; path(); c.stroke();
  c.strokeStyle = col; c.lineWidth = w; c.setLineDash([16, 16]); path(); c.stroke();
  c.setLineDash([]);
  c.restore();
}

function drawBgMintWheel(c, x, baseY, idx, pal) {
  c.save();
  c.globalAlpha = 0.52;
  const cy = baseY - 186, R = 44;
  const col = pal.caneCols[(idx + 1) % pal.caneCols.length];
  // палочка
  c.strokeStyle = '#f4fffb'; c.lineWidth = 11; c.lineCap = 'round';
  c.beginPath(); c.moveTo(x, cy); c.lineTo(x, baseY); c.stroke();
  // круглая конфета с секторами
  c.beginPath(); c.arc(x, cy, R, 0, 6.283); c.fillStyle = '#f4fffb'; c.fill();
  c.save();
  c.beginPath(); c.arc(x, cy, R, 0, 6.283); c.clip();
  c.fillStyle = col;
  for (let k = 0; k < 6; k++) {
    const a0 = k * Math.PI / 3 + 0.2;
    c.beginPath(); c.moveTo(x, cy); c.arc(x, cy, R, a0, a0 + Math.PI / 6); c.closePath(); c.fill();
  }
  c.beginPath(); c.arc(x, cy, 10, 0, 6.283); c.fillStyle = '#f4fffb'; c.fill();
  c.restore();
  c.strokeStyle = 'rgba(90,180,160,.55)'; c.lineWidth = 4;
  c.beginPath(); c.arc(x, cy, R, 0, 6.283); c.stroke();
  c.beginPath(); c.arc(x, cy, 10, 0, 6.283); c.lineWidth = 2.5; c.stroke();
  c.restore();
}

function drawBgBerry(c, x, baseY, idx, pal) {
  c.save();
  c.globalAlpha = 0.56;
  const col = pal.berryCols[idx % pal.berryCols.length];
  const cy = baseY - 150, R = 40;
  // веточка
  c.strokeStyle = pal.leafDark; c.lineWidth = 9; c.lineCap = 'round';
  c.beginPath(); c.moveTo(x, baseY); c.quadraticCurveTo(x - 10, baseY - 62, x, cy + R - 6); c.stroke();
  // листья у основания ягоды
  [-1, 1].forEach(sgn => {
    c.save();
    c.translate(x, cy + R - 10);
    c.scale(sgn, 1);
    c.rotate(-0.5);
    c.beginPath(); c.ellipse(32, 0, 32, 13, 0, 0, 6.283);
    c.fillStyle = pal.leaf; c.fill();
    c.strokeStyle = pal.leafDark; c.lineWidth = 2.6; c.stroke();
    c.restore();
  });
  // ягода из пупырышков (малина/ежевика)
  const bumps = [[0, 0, 29]];
  for (let k = 0; k < 6; k++) {
    const a = k * Math.PI / 3 + 0.35;
    bumps.push([Math.cos(a) * 19, Math.sin(a) * 16, 20]);
  }
  bumps.forEach(b => {
    c.beginPath(); c.arc(x + b[0], cy + b[1], b[2], 0, 6.283);
    c.fillStyle = col; c.fill();
    c.strokeStyle = 'rgba(255,255,255,.42)'; c.lineWidth = 3; c.stroke();
  });
  // блики
  c.fillStyle = 'rgba(255,255,255,.5)';
  [[-12, -16, 7, 4], [11, -19, 6, 3.5], [3, 4, 6, 3.5], [-18, 5, 5, 3], [17, 8, 5, 3]].forEach(q => {
    c.beginPath(); c.ellipse(x + q[0], cy + q[1], q[2], q[3], -0.5, 0, 6.283); c.fill();
  });
  c.restore();
}

function drawBiomeDecor(c, x, baseY, idx, pal) {
  if (pal.decor === 'icecream') { drawBgIceCream(c, x, baseY, idx, pal); return; }
  if (pal.decor === 'candy') {
    if (idx % 2 === 0) drawBgLolli(c, x, baseY, 46, pal.lolli[(idx >> 1) % 4], pal.stick);
    else drawBgCandyBig(c, x, baseY, idx, pal);
    return;
  }
  if (pal.decor === 'choco') {
    if (idx % 2 === 0) drawBgChocoBar(c, x, baseY, idx, pal);
    else drawBgTruffles(c, x, baseY, idx, pal);
    return;
  }
  if (pal.decor === 'cane') {
    if (idx % 2 === 0) drawBgCane(c, x, baseY, idx, pal);
    else drawBgMintWheel(c, x, baseY, idx, pal);
    return;
  }
  if (pal.decor === 'berry') drawBgBerry(c, x, baseY, idx, pal);
}

/* Небо + солнышко: небо и лучи не зависят от камеры и времени,
   поэтому рисуем их один раз в офскрин-канвас (на биом и размер экрана) и просто блитим */
const bgBaseCache = new Map();
function getBgBase(pal) {
  const key = BIOMES.indexOf(pal) + '|' + VIEW_W + 'x' + VIEW_H + '@' + dpr;
  let cvb = bgBaseCache.get(key);
  if (!cvb) {
    if (bgBaseCache.size > 14) bgBaseCache.clear();
    const w = Math.max(1, Math.round(VIEW_W * dpr)), h = Math.max(1, Math.round(VIEW_H * dpr));
    cvb = document.createElement('canvas');
    cvb.width = w; cvb.height = h;
    const g = cvb.getContext('2d');
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.scale(w / (VIEW_W * dpr), h / (VIEW_H * dpr));
    const sky = g.createLinearGradient(0, 0, 0, VIEW_H);
    sky.addColorStop(0, pal.sky[0]);
    sky.addColorStop(0.45, pal.sky[1]);
    sky.addColorStop(1, pal.sky[2]);
    g.fillStyle = sky;
    g.fillRect(0, 0, VIEW_W, VIEW_H);
    const sunX = VIEW_W - 155;
    const sun = g.createRadialGradient(sunX, 92, 8, sunX, 92, 210);
    sun.addColorStop(0, pal.sun[0]);
    sun.addColorStop(0.4, pal.sun[1]);
    sun.addColorStop(1, pal.sun[2]);
    g.fillStyle = sun;
    g.fillRect(sunX - 245, 0, 490, 330);
    g.fillStyle = pal.sunCore;
    g.beginPath(); g.arc(sunX, 92, 46, 0, 6.283); g.fill();
    bgBaseCache.set(key, cvb);
  }
  return cvb;
}
function drawBackgroundLayer(c, cam, pal) {
  const time = game.time;
  // небо и солнышко — готовой картинкой (1 blit вместо градиентов на весь экран)
  c.drawImage(getBgBase(pal), 0, 0, VIEW_W, VIEW_H);

  // облака
  const offC = -mod(cam * 0.07 + time * 5, 340) - 140;
  const nClouds = Math.ceil((VIEW_W + 380) / 340);
  for (let i = 0; i < nClouds; i++) {
    drawCloud(c, offC + i * 340, 62 + (i % 3) * 54, 0.8 + (i % 2) * 0.35, pal.cloud);
  }

  // украшения биома на заднем плане (у каждого биома свои)
  const offL = -mod(cam * 0.17, 470) - 470;
  const nDecor = Math.ceil((VIEW_W + 940) / 470);
  for (let i = 0; i < nDecor; i++) {
    drawBiomeDecor(c, offL + i * 470 + 140, 560, i, pal);
  }

  // зефирные холмы
  const offH = -mod(cam * 0.24, 420) - 420;
  const nHills = Math.ceil((VIEW_W + 840) / 420);
  for (let i = 0; i < nHills; i++) {
    const idx = i % HILLS_BG.length;
    drawHill(c, offH + i * 420 + 120 + (idx % 2) * 60, 565, 235, 155 + (idx % 3) * 16, pal.hills[HILLS_BG[idx]]);
  }

  // парящая посыпка
  c.save();
  const nFloat = Math.round(14 + (VIEW_W - 960) / 65);
  for (let i = 0; i < nFloat; i++) {
    const x = mod(i * 173.7 - cam * 0.42, VIEW_W + 120) - 60;
    const y = 46 + mod(i * 97.3, 340) + Math.sin(time * 1.2 + i) * 7;
    const rot = i * 0.7 + time * 0.12;
    c.save();
    c.translate(x, y);
    c.rotate(rot);
    c.globalAlpha = 0.5;
    c.fillStyle = (pal.float || SPRINKLE_COLORS)[i % (pal.float || SPRINKLE_COLORS).length];
    rr(c, -9, -2.6, 18, 5.2, 2.6);
    c.fill();
    c.restore();
  }
  c.restore();

  // кремовое море внизу
  const offF = -mod(cam * 0.72, 150) - 150;
  const nSea = Math.ceil((VIEW_W + 320) / 150);
  for (let i = 0; i < nSea; i++) {
    const x = offF + i * 150 + Math.sin(time * 1.3 + i) * 5;
    c.fillStyle = pal.cream[0];
    c.beginPath(); c.arc(x, 553, 52, 0, 6.283); c.fill();
    c.fillStyle = pal.cream[1];
    c.beginPath(); c.arc(x + 68, 560, 40, 0, 6.283); c.fill();
    c.fillStyle = pal.cream[0];
    c.beginPath(); c.arc(x + 118, 556, 34, 0, 6.283); c.fill();
  }
  c.save();
  const nBits = Math.round(16 + (VIEW_W - 960) / 55);
  for (let i = 0; i < nBits; i++) {
    const x = mod(i * 113 - cam * 0.72, VIEW_W + 60) - 30;
    const y = 514 + (i % 3) * 12;
    c.save();
    c.translate(x, y);
    c.rotate(i * 0.9);
    c.globalAlpha = 0.75;
    c.fillStyle = (pal.float || SPRINKLE_COLORS)[i % (pal.float || SPRINKLE_COLORS).length];
    rr(c, -4.5, -1.8, 9, 3.6, 1.8);
    c.fill();
    c.restore();
  }
  c.restore();
}

function drawBackground(c, cam) {
  const b = biomeAt(cam);
  drawBackgroundLayer(c, cam, BIOMES[b.idx]);
  if (b.blend > 0.001) {
    c.save();
    c.globalAlpha = b.blend;
    drawBackgroundLayer(c, cam, BIOMES[b.next]);
    c.restore();
  }
}

/* ---------------- ОТРИСОВКА ПЛАТФОРМЫ ----------------
   Объёмные торты-платформы (перенесено из preview/platforms/cakepf.js):
   глазурь сверху и стекающая — единая деталь без разделяющего контура,
   простой бисквит с лёгкой боковой тенью и кремовой прослойкой. */
const PF_OLE = '#3b2a45';
function pfMix(a, b, t) {
  const pa = [parseInt(a.slice(1, 3), 16), parseInt(a.slice(3, 5), 16), parseInt(a.slice(5, 7), 16)];
  const pb = [parseInt(b.slice(1, 3), 16), parseInt(b.slice(3, 5), 16), parseInt(b.slice(5, 7), 16)];
  const c = pa.map((v, i) => Math.round(v + (pb[i] - v) * t));
  return '#' + c.map(v => v.toString(16).padStart(2, '0')).join('');
}
function pfRng(seed) {
  let s = (seed >>> 0) || 1;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
function pfRR(c, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  c.beginPath();
  c.moveTo(x + r, y);
  c.lineTo(x + w - r, y);
  c.quadraticCurveTo(x + w, y, x + w, y + r);
  c.lineTo(x + w, y + h - r);
  c.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  c.lineTo(x + r, y + h);
  c.quadraticCurveTo(x, y + h, x, y + h - r);
  c.lineTo(x, y + r);
  c.quadraticCurveTo(x, y, x + r, y);
  c.closePath();
}

/* Потёки глазури: детерминированные для ширины платформы — капельки-язычки */
function pfMakeDrips(w, rnd, baseH) {
  const n = Math.max(1, Math.min(6, Math.round(w / 108)));
  const slot = (w - 58) / n;
  const drips = [];
  for (let i = 0; i < n; i++) {
    const cx = 29 + slot * (i + 0.5) + (rnd() - 0.5) * slot * 0.34;
    const r = 6.6 + rnd() * 2.2;
    let len = r * (1.5 + rnd() * 1.25) * (baseH / 78);
    len = Math.min(len, 20);
    drips.push({ x: cx, r, len });
  }
  return drips;
}

/* Единый контур глазури: верхняя плоскость + передний борт + потёки.
   Верх и борт — один путь и один градиент, без линии-разделителя. */
function pfGlazePath(c, x, y, w, r, drips, base) {
  const top = y;
  const amp = 1.5, phase = 1.3;
  const yb = px => base + Math.sin((px - x) * 0.07 + phase) * amp;
  c.beginPath();
  c.moveTo(x + r, top);
  c.lineTo(x + w - r, top);
  c.quadraticCurveTo(x + w, top, x + w, top + r);
  c.lineTo(x + w, base - r * 0.72);
  c.quadraticCurveTo(x + w, yb(x + w - 8), x + w - 13, yb(x + w - 13));
  let curX = x + w - 13;
  const sorted = drips.slice().sort((a, b) => b.x - a.x);
  const walk = (toX) => {
    while (curX - toX > 15) {
      curX -= 15;
      c.lineTo(curX, yb(curX));
    }
    curX = toX;
    c.lineTo(curX, yb(curX));
  };
  for (const d of sorted) {
    const cx = x + d.x, rr = d.r;
    const entry = cx + rr * 1.55;
    const exit = cx - rr * 1.55;
    if (entry >= curX - 2) continue;
    walk(entry);
    const by = yb(cx);
    const bot = base + d.len;
    const bulb = rr;                 // полуширина округлой капли
    const neck = rr * 0.92;          // шейка у борта глазури (почти как капля)
    const ny = base + d.len * 0.20;
    const cy = bot - bulb;           // центр округлого низа
    // правая шейка → капля-язычок
    c.bezierCurveTo(cx + rr * 1.22, by + 1.2, cx + neck * 1.20, ny - d.len * 0.14, cx + neck, ny);
    c.bezierCurveTo(cx + neck * 1.04, ny + (cy - ny) * 0.45, cx + bulb, cy - (cy - ny) * 0.50, cx + bulb, cy);
    // округлый низ капли
    c.bezierCurveTo(cx + bulb, cy + bulb * 1.32, cx - bulb, cy + bulb * 1.32, cx - bulb, cy);
    // левая сторона обратно к борту
    c.bezierCurveTo(cx - bulb, cy - (cy - ny) * 0.50, cx - neck * 1.04, ny + (cy - ny) * 0.45, cx - neck, ny);
    c.bezierCurveTo(cx - neck * 1.20, ny - d.len * 0.14, cx - rr * 1.22, by + 1.2, exit, yb(exit));
    curX = exit;
  }
  walk(x + 13);
  c.quadraticCurveTo(x, yb(x + 8), x, base - r * 0.72);
  c.lineTo(x, top + r);
  c.quadraticCurveTo(x, top, x + r, top);
  c.closePath();
}

/* Нарисовать объёмную торт-платформу: (c, x, y, w, h, style, seed).
   x,y — левый верхний угол; w — ширина; h — высота (PLAT_H=78);
   style — индекс вкуса (0..5, см. ICINGS); seed — для стабильных потёков/посыпки. */
function drawCakePlatform(c, x, y, w, h, style, seed) {
  h = h || 78;
  const ic = ICINGS[((style | 0) % ICINGS.length + ICINGS.length) % ICINGS.length];
  const rnd = pfRng(((seed == null ? 1 : seed) * 7919 + (style | 0) * 131 + 17) >>> 0);
  const R = Math.min(16, h * 0.22);
  const bodyR = 18;

  // мягкая тень под платформой
  c.save();
  c.fillStyle = 'rgba(95,60,90,.12)';
  c.beginPath();
  c.ellipse(x + w / 2, y + h + 4, w * 0.47, 5.5, 0, 0, 6.283);
  c.fill();
  c.restore();

  /* ---------- 1. БИСКВИТ (простой скруглённый) ---------- */
  const bodyY = y + 15, bodyH = h - 15;
  pfRR(c, x, bodyY, w, bodyH, bodyR);
  let g = c.createLinearGradient(0, bodyY, 0, y + h);
  g.addColorStop(0, pfMix(ic.sponge, '#ffffff', 0.10));
  g.addColorStop(0.55, ic.sponge);
  g.addColorStop(1, ic.spongeDark);
  c.fillStyle = g;
  c.fill();

  c.save();
  pfRR(c, x, bodyY, w, bodyH, bodyR);
  c.clip();
  // лёгкая боковая тень (объём)
  let gh = c.createLinearGradient(x, 0, x + w, 0);
  gh.addColorStop(0, 'rgba(255,255,255,.16)');
  gh.addColorStop(0.14, 'rgba(255,255,255,.03)');
  gh.addColorStop(0.68, 'rgba(59,42,69,0)');
  gh.addColorStop(1, 'rgba(59,42,69,.15)');
  c.fillStyle = gh;
  c.fillRect(x, bodyY, w, bodyH);
  // лёгкая тень от глазури на бисквите (в просветах между каплями)
  let gs = c.createLinearGradient(0, y + 28, 0, y + 46);
  gs.addColorStop(0, 'rgba(59,42,69,.15)');
  gs.addColorStop(1, 'rgba(59,42,69,0)');
  c.fillStyle = gs;
  c.fillRect(x, y + 28, w, 20);

  // кремовая прослойка — простая, с чуть волнистым краем
  const cy = y + h - 26;
  const creamPhase = 0.9;
  const creamPath = (dy) => {
    c.beginPath();
    c.moveTo(x, cy + dy);
    for (let px = x; px <= x + w + 10; px += 22) c.lineTo(px, cy + dy + Math.sin((px - x) * 0.05 + creamPhase) * 1.2);
    c.lineTo(x + w + 10, cy + 10 + dy);
    for (let px = x + w + 10; px >= x - 10; px -= 22) c.lineTo(px, cy + 10 + dy + Math.sin((px - x) * 0.05 + creamPhase) * 1.2);
    c.closePath();
  };
  creamPath(2.4);
  c.fillStyle = 'rgba(59,42,69,.12)';
  c.fill();
  c.fillStyle = ic.cream;
  creamPath(0);
  c.fill();

  // немного ягодных точек в креме
  const jamN = Math.max(2, Math.round(w / 90));
  for (let i = 0; i < jamN; i++) {
    const jx = x + 26 + (i + 0.5) * (w - 52) / jamN + (rnd() - 0.5) * 12;
    const jy = cy + 5 + Math.sin((jx - x) * 0.05 + creamPhase) * 1.2;
    c.fillStyle = 'rgba(240,105,145,.72)';
    c.beginPath();
    c.ellipse(jx, jy, 3.2 + rnd() * 1.0, 1.9, 0.15, 0, 6.283);
    c.fill();
  }

  // чуть-чуть пор бисквита (совсем немного, для живости)
  c.fillStyle = 'rgba(150,95,50,.16)';
  const poreN = Math.max(2, Math.round(w / 120));
  for (let i = 0; i < poreN; i++) {
    const px = x + 16 + rnd() * (w - 32);
    const py = y + 42 + rnd() * Math.max(4, h - 74);
    c.beginPath();
    c.arc(px, py, 1.3 + rnd() * 0.8, 0, 6.283);
    c.fill();
  }
  c.restore();

  pfRR(c, x, bodyY, w, bodyH, bodyR);
  c.strokeStyle = PF_OLE;
  c.lineWidth = 3;
  c.lineJoin = 'round';
  c.stroke();

  /* ---------- 2. ГЛАЗУРЬ: ВЕРХ + БОРТ + ПОТЁКИ ОДНИМ ЦЕЛЫМ ---------- */
  const base = y + Math.round(32 + (h - 78) * 0.35);
  const drips = pfMakeDrips(w, rnd, h);
  const glazePath = () => pfGlazePath(c, x, y, w, R, drips, base);
  glazePath();
  const maxLen = drips.reduce((m, d) => Math.max(m, d.len), 0);
  const gEnd = base + Math.max(11, maxLen + 2);
  const gh2 = gEnd - y;
  let gg = c.createLinearGradient(0, y, 0, gEnd);
  gg.addColorStop(0.00, pfMix(ic.light, '#ffffff', 0.40)); // светлая верхняя плоскость
  gg.addColorStop(12 / gh2, ic.light);
  gg.addColorStop(22.4 / gh2, pfMix(ic.light, ic.top, 0.62)); // плавный переход в борт
  gg.addColorStop(30.1 / gh2, ic.top);
  gg.addColorStop(Math.min(0.985, 43 / gh2), ic.dark);        // кончики потёков
  gg.addColorStop(1.00, ic.dark);
  c.fillStyle = gg;
  c.fill();

  c.save();
  glazePath();
  c.clip();
  // лёгкая боковая тень на глазури
  gh = c.createLinearGradient(x, 0, x + w, 0);
  gh.addColorStop(0, 'rgba(255,255,255,.22)');
  gh.addColorStop(0.2, 'rgba(255,255,255,.04)');
  gh.addColorStop(0.68, 'rgba(59,42,69,.01)');
  gh.addColorStop(1, 'rgba(59,42,69,.15)');
  c.fillStyle = gh;
  c.fillRect(x, y, w, h);
  // мягкий блик на верхней плоскости (без контура)
  c.fillStyle = 'rgba(255,255,255,.52)';
  pfRR(c, x + 16, y + 5, Math.min(w * 0.30, 112), 4.6, 2.3); c.fill();
  c.fillStyle = 'rgba(255,255,255,.24)';
  pfRR(c, x + 22, y + 12, Math.min(w * 0.42, 160), 3.2, 1.6); c.fill();

  // посыпка на верхней плоскости
  const sprN = Math.max(2, Math.min(14, Math.round(w / 56)));
  for (let i = 0; i < sprN; i++) {
    const sx = x + 18 + rnd() * (w - 36);
    const sy = y + 7 + rnd() * 11;
    if (sx < x + 128 && sy < y + 11) continue;
    const ang = (rnd() - 0.5) * 0.8;
    const len = 6.5 + rnd() * 3.5;
    const col = SPRINKLE_COLORS[(rnd() * SPRINKLE_COLORS.length) | 0];
    c.save();
    c.translate(sx, sy);
    c.rotate(ang);
    c.fillStyle = 'rgba(59,42,69,.14)';
    pfRR(c, -len / 2, -1.0, len, 3, 1.5); c.fill();
    c.fillStyle = col;
    pfRR(c, -len / 2, -1.6, len, 3, 1.5); c.fill();
    c.restore();
  }

  // мягкий блик на каждой капле
  for (const d of drips) {
    const cx = x + d.x, hy = base + d.len * 0.62;
    c.fillStyle = 'rgba(255,255,255,.38)';
    c.beginPath();
    c.ellipse(cx - d.r * 0.30, hy, Math.max(1.5, d.r * 0.20), Math.max(2.2, d.len * 0.22), 0, 0, 6.283);
    c.fill();
  }
  c.restore();

  glazePath();
  c.strokeStyle = PF_OLE;
  c.lineWidth = 3;
  c.lineJoin = 'round';
  c.stroke();

  return { style, w, h, drips };
}

/* Платформа рисуется один раз в офскрин-канвас (кэш на самом объекте платформы),
   а каждый кадр просто блитится картинкой — это сильно разгружает отрисовку. */
const PF_PAD_L = 8, PF_PAD_T = 8, PF_PAD_B = 16;
function drawPlatform(c, p, cam) {
  const sx = p.x - cam, y = p.y, w = p.w, h = PLAT_H;
  if (sx + w < -30 || sx > VIEW_W + 30) return;
  let im = p._im;
  if (!im || im.dpr !== dpr || im.w !== w) {
    const seed = ((Math.round(p.x * 13 + p.y * 7 + p.w * 3) + (p.style | 0) * 101 + 17) >>> 0) || 1;
    const lw = w + PF_PAD_L * 2, lh = h + PF_PAD_T + PF_PAD_B;
    const cw = Math.max(1, Math.ceil(lw * dpr)), ch = Math.max(1, Math.ceil(lh * dpr));
    const off = document.createElement('canvas');
    off.width = cw; off.height = ch;
    const g = off.getContext('2d');
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawCakePlatform(g, PF_PAD_L, PF_PAD_T, w, h, p.style, seed);
    im = p._im = { cv: off, dpr, w, cw, ch };
  }
  c.drawImage(im.cv, sx - PF_PAD_L, y - PF_PAD_T, im.cw / dpr, im.ch / dpr);
}

/* ---------------- ОТРИСОВКА ЧАСТИЦ ---------------- */
/* Эмодзи-частицы растеризуем один раз в маленький спрайт и дальше блитим:
   fillText цветных эмодзи каждый кадр — один из самых тяжёлых вызовов canvas. */
const emojiSpriteCache = new Map();
function emojiSprite(ch, px) {
  const size = Math.max(8, Math.round(px));
  const sd = Math.max(1, Math.min(2, dpr));
  const key = ch + '|' + size + '@' + sd;
  let sp = emojiSpriteCache.get(key);
  if (!sp) {
    const pd = Math.ceil(size * sd * 1.9) + 4;
    const off = document.createElement('canvas');
    off.width = pd; off.height = pd;
    const g = off.getContext('2d');
    g.font = (size * sd) + 'px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(ch, pd / 2, pd / 2 + size * sd * 0.05);
    sp = { cv: off, side: pd / sd };
    if (emojiSpriteCache.size > 240) emojiSpriteCache.clear();
    emojiSpriteCache.set(key, sp);
  }
  return sp;
}
function drawFx(c, cam) {
  for (const p of game.particles) {
    const a = clamp(p.life / (p.max || 1), 0, 1);
    const x = p.x - cam;
    if (x < -40 || x > VIEW_W + 40) continue;
    c.save();
    c.globalAlpha = Math.min(1, a * 1.6);
    c.translate(x, p.y);
    if (p.kind === 'emoji') {
      c.rotate(p.rot);
      const sp = emojiSprite(p.ch, p.size);
      c.drawImage(sp.cv, -sp.side / 2, -sp.side / 2, sp.side, sp.side);
    } else if (p.kind === 'sprinkle') {
      c.rotate(p.rot);
      c.fillStyle = p.color;
      rr(c, -p.size / 2, -p.size * 0.22, p.size, p.size * 0.44, p.size * 0.22);
      c.fill();
    } else if (p.kind === 'star') {
      c.rotate(p.rot);
      c.fillStyle = p.color;
      starPath(c, 0, 0, p.size, p.size * 0.45, 4);
      c.fill();
    } else {
      c.fillStyle = p.color;
      c.beginPath(); c.arc(0, 0, p.size, 0, 6.283); c.fill();
    }
    c.restore();
  }
  for (const tx of game.texts) {
    const a = clamp(tx.life / tx.max, 0, 1);
    c.save();
    c.globalAlpha = Math.min(1, a * 1.8);
    c.font = '900 22px Nunito, sans-serif';
    c.textAlign = 'center';
    c.lineJoin = 'round';
    c.lineWidth = 5;
    c.strokeStyle = '#fffaf4';
    c.strokeText(tx.str, tx.x - cam, tx.y);
    c.fillStyle = tx.color;
    c.fillText(tx.str, tx.x - cam, tx.y);
    c.restore();
  }
}
function starPath(c, x, y, R, r, n) {
  c.beginPath();
  for (let i = 0; i < n * 2; i++) {
    const ang = -Math.PI / 2 + i * Math.PI / n;
    const rad = i % 2 === 0 ? R : r;
    const px = x + Math.cos(ang) * rad, py = y + Math.sin(ang) * rad;
    if (i === 0) c.moveTo(px, py); else c.lineTo(px, py);
  }
  c.closePath();
}

/* ---------------- СЦЕНЫ ---------------- */
const IDLE_PLATS = [
  makePlatform(-90, 620, 424, { style: 0 }),
  makePlatform(610, 250, 356, { style: 1 }),
  makePlatform(940, 280, 408, { style: 4 }),
  makePlatform(1300, 300, 392, { style: 2 }),
  makePlatform(1680, 330, 366, { style: 3 })
];
const IDLE_SWEETS = [
  { x: 560, y: 316, type: 'lollipop', phase: 0.4 },
  { x: 738, y: 292, type: 'macaron', phase: 1.7 },
  { x: 1010, y: 344, type: 'donut', phase: 3.1 },
  { x: 1390, y: 352, type: 'candy', phase: 0.9 },
  { x: 1460, y: 356, type: 'lollipop', phase: 2.2 },
  { x: 1720, y: 326, type: 'macaron', phase: 1.1 },
  { x: 1800, y: 330, type: 'donut', phase: 2.6 }
];

function drawIdleScene(c) {
  IDLE_PLATS.forEach(p => { if (p.x - 90 < VIEW_W) drawPlatform(c, p, 0); });
  IDLE_SWEETS.forEach(s => { if (s.x < VIEW_W + 30) drawSweet(c, s.x, s.y, s.type, game.time, s.phase); });
  const st = stageOf(levelInfo(profile.xp).level);
  const skin = SKINS[activeSkinId()] || SKINS.grey;
  drawCat(c, 268, 424 + CAT_SINK, 1.35 * st.scale, skin, {
    t: game.time, phase: game.time * 11, running: true, gear: activeGear(), shadow: true
  });
}

/* ---------------- ОБЛАКО ИЗ САХАРНОЙ ВАТЫ (СПАСЕНИЕ) ---------------- */
function drawCottonCloud(c, sx, footY, time, front) {
  const ole = '#3b2a45';
  c.save();
  c.translate(sx, footY);
  c.lineJoin = 'round'; c.lineCap = 'round';
  if (!front) {
    c.translate(0, Math.sin(time * 2.2) * 2);
    const blobs = [
      [-58, 18, 24, '#ffc2df'], [-32, 6, 27, '#c9f0f5'], [-4, 0, 30, '#ffe0ee'],
      [24, 5, 27, '#c9f0f5'], [52, 17, 25, '#ffc2df'], [-26, 26, 30, '#ffd6e8'],
      [10, 27, 32, '#ffd6e8'], [40, 28, 27, '#d4f3f7'], [0, 18, 28, '#fff4f9']
    ];
    c.fillStyle = ole;
    for (const b of blobs) { c.beginPath(); c.arc(b[0], b[1] + 2, b[2] + 2.6, 0, 6.283); c.fill(); }
    for (const b of blobs) { c.beginPath(); c.arc(b[0], b[1], b[2], 0, 6.283); c.fillStyle = b[3]; c.fill(); }
    c.strokeStyle = 'rgba(255,255,255,.72)'; c.lineWidth = 3;
    c.beginPath(); c.arc(-32, 2, 12, Math.PI * 0.95, Math.PI * 1.65); c.stroke();
    c.beginPath(); c.arc(26, 2, 12, Math.PI * 1.1, Math.PI * 1.8); c.stroke();
    c.beginPath(); c.arc(0, 14, 11, Math.PI * 0.2, Math.PI * 0.85); c.stroke();
    const cols = ['#ff8fb8', '#ffd166', '#8fe3cf', '#b49cff', '#ff9d5c'];
    [[-46, 24], [-22, 36], [26, 38], [48, 24], [-4, 30], [16, 22], [-34, 16]].forEach((q, i) => {
      c.save(); c.translate(q[0], q[1]); c.rotate(i * 0.7 + 0.3);
      c.fillStyle = cols[i % cols.length]; rr(c, -4.5, -1.8, 9, 3.6, 1.8); c.fill();
      c.restore();
    });
  } else {
    const puffs = [[-25, 2, 13, '#ffd6e8'], [25, 3, 13, '#ffd6e8'], [-7, 7, 11, '#fff4f9'], [10, 8, 11, '#ffe0ee']];
    c.fillStyle = ole;
    for (const b of puffs) { c.beginPath(); c.arc(b[0], b[1] + 2, b[2] + 2.2, 0, 6.283); c.fill(); }
    for (const b of puffs) { c.beginPath(); c.arc(b[0], b[1], b[2], 0, 6.283); c.fillStyle = b[3]; c.fill(); }
    c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 2.4;
    c.beginPath(); c.arc(-25, 0, 6, Math.PI * 1.05, Math.PI * 1.7); c.stroke();
    c.beginPath(); c.arc(8, 5, 5, Math.PI * 1.05, Math.PI * 1.7); c.stroke();
  }
  c.restore();
}

/* ---------------- ПОЛЕ САХАРНОЙ ВАТЫ (далеко под картой) ---------------- */
function drawCloudField(c, cam, time) {
  function puff(x, y, w, h, cols, alpha) {
    c.save();
    c.globalAlpha *= alpha;
    c.fillStyle = 'rgba(59,42,69,.2)';
    c.beginPath(); c.ellipse(x, y + 5, w / 2 + 5, h * 0.42 + 4, 0, 0, 6.283); c.fill();
    const parts = [[-0.32, 0.04, 0.3], [-0.14, -0.08, 0.4], [0.1, -0.1, 0.42], [0.3, 0.06, 0.3], [0.0, 0.1, 0.38]];
    parts.forEach((p, i) => {
      c.beginPath();
      c.ellipse(x + p[0] * w, y + p[1] * h, w * 0.2 + p[2] * h * 0.5, p[2] * h, 0, 0, 6.283);
      c.fillStyle = cols[i % cols.length]; c.fill();
    });
    c.restore();
  }
  const back = [[-160, 10, 210, 70], [30, 34, 170, 58], [230, 0, 230, 76], [470, 38, 190, 62], [680, 4, 220, 74], [920, 28, 200, 66]];
  const front = [[-90, 4, 170, 56], [130, 18, 150, 48], [350, 0, 180, 58], [580, 16, 160, 50], [800, 2, 170, 56]];
  const o1 = -mod(cam * 0.5, 1000) - 160;
  for (let k = -1; k <= 1; k++) {
    back.forEach(q => puff(o1 + k * 1080 + q[0], CLOUD_FIELD_Y - 8 + q[1], q[2], q[3], ['#fff4fa', '#ffe0ee', '#e8f8fb', '#ffe9f3'], 0.92));
  }
  const o2 = -mod(cam * 0.72, 1000) - 60;
  for (let k = -1; k <= 1; k++) {
    front.forEach((q, i) => {
      const fx = o2 + k * 1080 + q[0], fy = CLOUD_FIELD_Y + 28 + Math.sin(time * 1.6 + i * 1.7) * 4;
      puff(fx, fy, q[2], q[3], ['#ffd3e8', '#c9f0f5', '#ffe6f1', '#fff2f8'], 1);
      c.save();
      c.translate(fx, fy);
      [[-0.25, -0.14, '#ff8fb8'], [0.05, 0.02, '#ffd166'], [0.26, -0.14, '#8fe3cf']].forEach((q2, j) => {
        c.save(); c.translate(q2[0] * q[2], q2[1] * q[3]); c.rotate(j * 0.8 + i);
        c.fillStyle = q2[2]; rr(c, -5, -2, 10, 4, 2); c.fill();
        c.restore();
      });
      c.restore();
    });
  }
  // мягкое «дно» из сахарной ваты, чтобы не было пустоты
  const grad = c.createLinearGradient(0, CLOUD_FIELD_Y + 54, 0, CLOUD_FIELD_Y + 130);
  grad.addColorStop(0, 'rgba(255,233,243,0)');
  grad.addColorStop(0.5, 'rgba(255,233,243,.96)');
  grad.addColorStop(1, 'rgba(255,214,232,1)');
  c.fillStyle = grad;
  c.fillRect(cam - 80, CLOUD_FIELD_Y + 54, VIEW_W + 160, VIEW_H + 120);
}

/* ---------------- СНЕЖИНКА НА НИТОЧКЕ (декор) ---------------- */
function drawSnowflake(c, x, y, R, rot, alpha) {
  c.save();
  c.translate(x, y);
  c.rotate(rot);
  c.globalAlpha *= clamp(alpha, 0, 1);
  c.lineCap = 'round'; c.lineJoin = 'round';
  const gk = Math.round(R * 2) / 2;
  let glow = snowGlowCache.get(gk);
  if (!glow) {
    glow = c.createRadialGradient(0, 0, 2, 0, 0, gk * 1.6);
    glow.addColorStop(0, 'rgba(230,246,255,.55)');
    glow.addColorStop(1, 'rgba(230,246,255,0)');
    snowGlowCache.set(gk, glow);
  }
  c.fillStyle = glow; c.beginPath(); c.arc(0, 0, R * 1.6, 0, 6.283); c.fill();
  for (let i = 0; i < 6; i++) {
    c.save();
    c.rotate(i * Math.PI / 3);
    c.strokeStyle = 'rgba(120,160,200,.72)'; c.lineWidth = 4.8;
    c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -R); c.stroke();
    c.strokeStyle = 'rgba(246,252,255,.98)'; c.lineWidth = 2.3;
    c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -R); c.stroke();
    [[0.34, 0.30], [0.56, 0.24], [0.78, 0.16]].forEach(b => {
      const yy = -R * b[0], len = R * b[1];
      [1, -1].forEach(sgn => {
        c.strokeStyle = 'rgba(120,160,200,.72)'; c.lineWidth = 3.6;
        c.beginPath(); c.moveTo(0, yy); c.lineTo(sgn * len, yy - len * 0.72); c.stroke();
        c.strokeStyle = 'rgba(246,252,255,.98)'; c.lineWidth = 1.7;
        c.beginPath(); c.moveTo(0, yy); c.lineTo(sgn * len, yy - len * 0.72); c.stroke();
      });
    });
    c.fillStyle = 'rgba(246,252,255,.98)'; c.strokeStyle = 'rgba(120,160,200,.7)'; c.lineWidth = 1.2;
    c.beginPath(); c.moveTo(0, -R - 3.6); c.lineTo(2.9, -R); c.lineTo(0, -R + 3.6); c.lineTo(-2.9, -R); c.closePath(); c.fill(); c.stroke();
    c.restore();
  }
  c.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = i * Math.PI / 3 + Math.PI / 6;
    const px = Math.cos(a) * 5.4, py = Math.sin(a) * 5.4;
    if (i === 0) c.moveTo(px, py); else c.lineTo(px, py);
  }
  c.closePath();
  c.fillStyle = 'rgba(240,250,255,.98)'; c.fill();
  c.strokeStyle = 'rgba(120,160,200,.8)'; c.lineWidth = 1.4; c.stroke();
  c.restore();
}

const snow = {
  cur: null, nextAt: 0, prevState: 'menu',
  reset() { this.cur = null; this.nextAt = game.time + rand(6, 11); },
  update(dt) {
    if (game.state !== 'playing') return;
    if (!this.cur) {
      if (game.time >= this.nextAt) {
        const life = rand(7, 10);
        const restLen = rand(125, 195);
        this.cur = {
          age: 0, life,
          ax: rand(130, VIEW_W - 130),
          restLen, len: restLen, vlen: 0,
          theta: rand(-0.16, 0.16), omega: rand(-0.35, 0.35),
          pluckT: rand(0.3, 1.0), seed: rand(0, 6.28)
        };
        this.nextAt = game.time + life + rand(12, 22);
      }
      return;
    }
    const s = this.cur;
    s.age += dt;
    // лёгкий снос, будто декор висит в переднем плане
    s.ax -= game.speed * dt * 0.32;
    // маятник
    const g = 950;
    s.omega += (-(g / s.len) * Math.sin(s.theta) - 0.85 * s.omega) * dt;
    s.theta += s.omega * dt;
    // слабо натянутая нитка: пружина по длине + затухающие вибрации
    s.vlen += (-26 * (s.len - s.restLen) - 2.6 * s.vlen + s.omega * s.omega * s.len * 0.14) * dt;
    s.len += s.vlen * dt;
    if (s.len > s.restLen + 26) { s.len = s.restLen + 26; if (s.vlen > 0) s.vlen *= -0.35; }
    if (s.len < s.restLen - 30) { s.len = s.restLen - 30; if (s.vlen < 0) s.vlen *= -0.35; }
    // нитку иногда «дёргает» — снежинка подпрыгивает
    s.pluckT -= dt;
    if (s.pluckT <= 0) {
      s.pluckT = rand(1.1, 2.3);
      s.vlen -= rand(70, 135);
      s.omega += rand(-0.26, 0.26);
    }
    if (s.age >= s.life || s.ax < -40) this.cur = null;
  },
  draw(c) {
    const s = this.cur;
    if (!s) return;
    const fade = Math.min(1, s.age / 0.5, (s.life - s.age) / 0.5);
    if (fade <= 0) return;
    const ax = s.ax, ay = -14;
    const sx = ax + Math.sin(s.theta) * s.len;
    const sy = ay + Math.cos(s.theta) * s.len;
    c.save();
    c.globalAlpha = clamp(fade, 0, 1);
    // нитка: слегка провисает и подрагивает
    const slack = clamp((s.restLen + 26 - s.len) / 56, 0, 1);
    const mx = (ax + sx) / 2 + Math.sin(game.time * 9 + s.seed) * (1.5 + slack * 7) + Math.sin(s.theta) * 10;
    const my = (ay + sy) / 2 + slack * 16 + Math.cos(game.time * 11 + s.seed) * slack * 3;
    c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 1.6; c.lineCap = 'round';
    c.beginPath(); c.moveTo(ax, ay); c.quadraticCurveTo(mx, my, sx, sy); c.stroke();
    c.strokeStyle = 'rgba(120,150,185,.45)'; c.lineWidth = 0.8;
    c.beginPath(); c.moveTo(ax, ay); c.quadraticCurveTo(mx, my, sx, sy); c.stroke();
    c.fillStyle = '#fff'; c.beginPath(); c.arc(ax, ay + 4, 3.2, 0, 6.283); c.fill();
    c.strokeStyle = 'rgba(120,150,185,.6)'; c.lineWidth = 1.2; c.stroke();
    drawSnowflake(c, sx, sy, 23 + 3 * Math.sin(s.seed), s.theta * -0.5 + game.time * 0.25, 0.55 + 0.45 * fade);
    c.restore();
  }
};

function drawGameWorld(c) {
  const cam = game.cameraX;
  for (const p of game.platforms) drawPlatform(c, p, cam);
  for (const s of game.sweets) {
    if (s.got) continue;
    const sx = s.x - cam;
    if (sx > -40 && sx < VIEW_W + 40) drawSweet(c, sx, s.y, s.type, game.time, s.phase);
  }
  for (const p of game.props) drawProp(c, p, cam, game.time);
  const cat = game.cat;
  const resc = game.rescue;
  // поле сахарной ваты (видно, только когда камера спускается вниз при падении)
  if (resc || game.camY > 1) drawCloudField(c, cam, game.time);
  if (resc) drawCottonCloud(c, cat.x - cam, cat.y, game.time, false);
  // котик
  const skin = SKINS[activeSkinId()] || SKINS.grey;
  const st = game.stage || STAGES[0];
  let alpha = 1;
  if (game.invuln > 0 && Math.floor(game.invuln * 14) % 2 === 0) alpha = 0.4;
  const slipping = game.slip > 0 && !resc;
  c.save();
  c.globalAlpha = alpha;
  if (resc) {
    drawCat(c, cat.x - cam, cat.y, st.scale, skin, {
      t: game.time, phase: cat.phase, running: false, airborne: false, gear: activeGear(), shadow: false,
      rot: resc.rot || 0, sleepy: resc.phase === 'rest', squashY: resc.phase === 'rest' ? 0.95 : 1
    });
  } else {
    drawCat(c, cat.x - cam, cat.y + (cat.platform ? CAT_SINK : 0), st.scale, skin, {
      t: game.time, phase: cat.phase, running: cat.grounded, airborne: !cat.grounded, vy: cat.vy, gear: activeGear(), shadow: true,
      squash: cat.land || 0,
      rot: slipping ? Math.sin(game.time * 22) * 0.22 * clamp(game.slip / 0.3, 0, 1) : 0,
      slip: game.slip
    });
  }
  c.restore();
  if (resc) drawCottonCloud(c, cat.x - cam, cat.y, game.time, true);
  drawFx(c, cam);
}

function drawFrame() {
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  const active = game.state !== 'menu';
  ctx.save();
  if (game.shake > 0 && game.state === 'playing') {
    ctx.translate(rand(-1, 1) * game.shake * 9, rand(-1, 1) * game.shake * 7);
  }
  if (!active) {
    drawBackground(ctx, game.time * 14);
    drawIdleScene(ctx);
  } else {
    drawBackground(ctx, game.cameraX);
    ctx.save();
    ctx.translate(0, -game.camY);
    drawGameWorld(ctx);
    ctx.restore();
    if (game.state !== 'over') snow.draw(ctx);
  }
  ctx.restore();
}

/* ============================================================
   Часть 3: интерфейс, вкладки меню, переводы, ввод, игровой цикл
   ============================================================ */
let previewNodes = [];
function refreshPreviews() { previewNodes = Array.from(document.querySelectorAll('canvas.preview')); }
let currentTab = 'home';

function updateWallet() {
  $('walletVal').textContent = profile.sweets;
  const mw = $('menuWalletVal');
  if (mw) mw.textContent = profile.sweets;
}

let hudEls = null;
const hudCache = { sweets: -1, dist: -1, pet: '', lvl: -1, lives: -1, buffOn: null, buffTime: -1 };
function updateHud() {
  if (!hudEls) hudEls = { sweets: $('hudSweets'), dist: $('hudDist'), pet: $('hudPetName'), lvl: $('hudLvl'), buff: $('hudBuff'), buffTime: $('hudBuffTime'), lives: $('hudLives') };
  if (hudCache.sweets !== game.runSweets) { hudCache.sweets = game.runSweets; hudEls.sweets.textContent = game.runSweets; }
  if (hudCache.dist !== game.dist) { hudCache.dist = game.dist; hudEls.dist.textContent = game.dist; }
  const pn = getActiveCat().name;
  if (hudCache.pet !== pn) { hudCache.pet = pn; hudEls.pet.textContent = pn; }
  const lvl = levelInfo(profile.xp).level;
  if (hudCache.lvl !== lvl) { hudCache.lvl = lvl; hudEls.lvl.textContent = lvl; }
  const maxLives = game.maxLives || LIVES_MAX;
  const livesEl = hudEls.lives;
  if (livesEl.childElementCount !== maxLives) {
    livesEl.innerHTML = Array.from({ length: maxLives }, () => '<span class="life" aria-label="лапка">🐾</span>').join('');
    hudCache.lives = -1;
  }
  if (hudCache.lives !== game.lives) {
    hudCache.lives = game.lives;
    Array.from(livesEl.children).forEach((el, i) => el.classList.toggle('lost', i >= game.lives));
  }
  const buffOn = game.state === 'playing' && game.buffX2 > 0;
  if (hudCache.buffOn !== buffOn) {
    hudCache.buffOn = buffOn;
    hudEls.buff.classList.toggle('hidden', !buffOn);
    hudCache.buffTime = -1;
  }
  if (buffOn) {
    const bt = Math.ceil(game.buffX2);
    if (hudCache.buffTime !== bt) { hudCache.buffTime = bt; hudEls.buffTime.textContent = bt + ' ' + t('secShort'); }
  }
}

/* Подсказки-стрелки у вкладок: видны, только когда вкладки не помещаются в ширину */
function updateTabsScroll() {
  const tabs = $('tabs'), wrap = $('tabsWrap');
  if (!tabs || !wrap) return;
  const max = Math.max(0, tabs.scrollWidth - tabs.clientWidth);
  wrap.classList.toggle('can-left', tabs.scrollLeft > 2);
  wrap.classList.toggle('can-right', max - tabs.scrollLeft > 2);
}
let tabsScrollTarget = null, tabsScrollReset = null;
function scrollTabsBy(dir) {
  const tabs = $('tabs');
  if (!tabs) return;
  const step = Math.max(140, Math.round(tabs.clientWidth * 0.55));
  const max = Math.max(0, tabs.scrollWidth - tabs.clientWidth);
  // Быстрые клики подряд складываются от цели, а не от текущей середины анимации
  const base = tabsScrollTarget == null ? tabs.scrollLeft : tabsScrollTarget;
  const next = Math.max(0, Math.min(max, base + dir * step));
  tabsScrollTarget = next;
  tabs.scrollTo({ left: next, behavior: 'smooth' });
  clearTimeout(tabsScrollReset);
  tabsScrollReset = setTimeout(() => { tabsScrollTarget = null; }, 500);
}

function renderStatic() {
  document.documentElement.lang = profile.lang;
  document.documentElement.dir = (profile.lang === 'ar' || profile.lang === 'ur') ? 'rtl' : 'ltr';
  document.title = t('brand') + ' 🍰';
  $('brandName').textContent = t('brand');
  $('brandTag').textContent = t('tagline');
  $('walletBox').title = t('walletTitle');
  if ($('menuWalletBox')) $('menuWalletBox').title = t('walletTitle');
  $('soundBtn').textContent = profile.sound ? '🔊' : '🔇';
  $('soundBtn').title = t('soundTitle');
  document.querySelectorAll('.lang-select').forEach(s => {
    s.value = profile.lang;
    s.title = t('langTitle');
    s.setAttribute('aria-label', t('langTitle'));
  });
  document.querySelectorAll('#tabs button').forEach(b => {
    const tx = b.querySelector('.tab-txt');
    const label = t('tabs.' + b.dataset.tab);
    if (tx) tx.textContent = label; else b.textContent = label;
  });
  const tp = $('tabsPrev'), tn = $('tabsNext');
  if (tp) { tp.title = t('tabsScroll.prev'); tp.setAttribute('aria-label', t('tabsScroll.prev')); }
  if (tn) { tn.title = t('tabsScroll.next'); tn.setAttribute('aria-label', t('tabsScroll.next')); }
  updateTabsScroll();
  $('rotateHint').textContent = t('rotate');
  $('desktopHint').textContent = t('home.controlJump') + ': ' + t('home.controlJumpKeys') + ' · ' + t('home.controlPause') + ': ' + t('home.controlPauseKeys');
  $('hudUnit').textContent = t('mShort');
  $('pauseTitle').textContent = t('pause.title');
  $('pauseSub').textContent = t('pause.sub');
  $('resumeBtn').textContent = t('pause.resume');
  $('pauseRestartBtn').textContent = t('pause.restart');
  $('pauseMenuBtn').textContent = t('pause.menu');
  $('overTitle').textContent = t('over.title');
  $('overDistLabel').textContent = t('over.distLabel');
  $('overSweetsLabel').textContent = t('over.sweetsLabel');
  $('overXpLabel').textContent = t('over.xpLabel');
  $('againBtn').textContent = t('over.again');
  $('overMenuBtn').textContent = t('over.menu');
}

function previewCanvas(skinId, level, size) {
  return '<canvas class="preview" width="' + size + '" height="' + size + '" data-skin="' + skinId + '" data-level="' + level + '"></canvas>';
}
function rarityBadge(r) {
  return '<span class="rarity-badge r-' + r.id + '">' + esc(rarityName(r)) + '</span>';
}

function homeHTML() {
  const st = effectiveStats();
  const li = levelInfo(profile.xp);
  const cat = getActiveCat();
  const rar = rarityOf(cat);
  const skinId = activeSkinId();
  return '' +
    '<div class="home">' +
      '<div class="preview-box">' + previewCanvas(skinId, li.level, 260) + '</div>' +
      '<div class="home-info">' +
        '<h1>' + t('home.heroTitle') + '</h1>' +
        '<p class="sub">' + t('home.heroSub') + '</p>' +
        '<div class="home-meta">' +
          '<span class="pill lilac">' + t('home.levelLabel') + ': ' + li.level + '</span>' +
          '<button type="button" class="pill pill-btn" data-act="edit-nick" title="' + esc(t('board.changeNick')) + '">👤 ' + esc(profile.nick) + ' ✏️</button>' +
          '<span class="pill"><span class="rarity-dot r-' + rar.id + '"></span>' + esc(cat.name) + ' · ' + esc(rarityName(rar)) + '</span>' +
          '<span class="pill gold">🏆 ' + t('home.best') + ': ' + profile.best + ' ' + t('mShort') + '</span>' +
        '</div>' +
        '<div class="controls-box">' +
          '<div class="row"><b>' + t('home.controlsTitle') + '</b></div>' +
          '<div class="row"><b>' + t('home.controlJump') + '</b><span>' + t('home.controlJumpKeys') + '</span></div>' +
          '<div class="row"><b>' + t('home.controlPause') + '</b><span>' + t('home.controlPauseKeys') + '</span></div>' +
        '</div>' +
        '<div class="tips">' +
          '<span>' + t('home.tipPets') + '</span>' +
          '<span>' + t('home.tipCupcake') + '</span>' +
          '<span>' + t('home.tipFurniture') + '</span>' +
          '<span>' + t('home.tipPouf') + '</span>' +
          '<span>' + t('home.tipCloud') + '</span>' +
        '</div>' +
        '<div class="home-actions">' +
          '<button type="button" class="btn btn-primary btn-big" data-act="play">' + t('home.play') + '</button>' +
        '</div>' +
      '</div>' +
    '</div>';
}

function upgradesHTML() {
  const li = levelInfo(profile.xp);
  const stage = stageOf(li.level);
  const pct = Math.round(clamp(li.cur / li.need, 0, 1) * 100);
  const cat = getActiveCat();
  const rar = rarityOf(cat);
  const catUp = cat.upgrades || makeUpgrades(null);
  let html = '' +
    '<div class="section-head"><h2>' + t('up.title') + '</h2><p class="sub">' + t('up.sub') + '</p></div>' +
    '<div class="up-cat"><span class="up-cat-ico">🐱</span><b>' + esc(cat.name) + '</b>' + rarityBadge(rar) + '<span class="up-cat-note">' + t('up.perCat') + '</span></div>' +
    '<div class="growth">' +
      '<div class="growth-badge"><span>LVL</span><b>' + li.level + '</b></div>' +
      '<div class="growth-info">' +
        '<div class="g-title">' + t('up.growth') + '<span class="stage">' + t('stages.' + stage.key) + '</span></div>' +
        '<div class="xp-track"><div class="xp-fill" style="width:' + pct + '%"></div></div>' +
        '<div class="xp-text">' + t('up.xpToNext', { cur: li.cur, need: li.need }) + '</div>' +
      '</div>' +
    '</div>' +
    '<div class="up-list">';
  const curStats = effectiveStats();
  for (const def of UPGRADES) {
    const lvl = catUp[def.id] || 0;
    const maxed = lvl >= def.max;
    const cost = upgradeCost(def, lvl);
    const nextUp = Object.assign({}, catUp);
    if (!maxed) nextUp[def.id] = lvl + 1;
    const nextStats = effectiveStats(nextUp);
    let name, desc, nowStr, nextStr, icoCls = '';
    if (def.id === 'speed') {
      name = t('up.speedName'); desc = t('up.speedDesc'); icoCls = 'speed';
      nowStr = t('up.kmh', { v: curStats.kmh.toFixed(1) });
      nextStr = t('up.kmh', { v: nextStats.kmh.toFixed(1) });
    } else if (def.id === 'sweet') {
      name = t('up.sweetName'); desc = t('up.sweetDesc'); icoCls = 'sweet';
      nowStr = t('up.mult', { v: curStats.sweetMul.toFixed(2) });
      nextStr = t('up.mult', { v: nextStats.sweetMul.toFixed(2) });
    } else if (def.id === 'luck') {
      name = t('up.luckName'); desc = t('up.luckDesc'); icoCls = 'luck';
      nowStr = t('up.chance', { v: Math.round(curStats.luckSave * 100) });
      nextStr = t('up.chance', { v: Math.round(nextStats.luckSave * 100) });
    } else {
      name = t('up.magnetName'); desc = t('up.magnetDesc'); icoCls = 'magnet';
      nowStr = t('up.radius', { v: curStats.magnetM.toFixed(2) });
      nextStr = t('up.radius', { v: nextStats.magnetM.toFixed(2) });
    }
    const canBuy = !maxed && profile.sweets >= cost;
    const btn = maxed
      ? '<button type="button" class="btn btn-sm" disabled>' + t('up.maxed') + '</button>'
      : '<button type="button" class="btn btn-sm ' + (canBuy ? 'btn-primary' : '') + '" data-act="buy-up" data-up="' + def.id + '"' + (canBuy ? '' : ' disabled') + '>' + t('up.buy', { cost }) + '</button>';
    const poor = (!maxed && !canBuy) ? '<span class="up-poor">' + t('pets.poor', { n: cost - profile.sweets }) + '</span>' : '';
    html += '' +
      '<div class="up-card">' +
        '<div class="up-ico ' + icoCls + '">' + def.icon + '</div>' +
        '<div class="up-main">' +
          '<div class="up-title">' + name + '<span class="lvl-badge">' + t('up.levelShort', { n: lvl, max: def.max }) + '</span></div>' +
          '<div class="up-desc">' + desc + '</div>' +
          '<div class="up-stat"><span class="now">' + t('up.now') + ': ' + nowStr + '</span><span class="arrow">→</span><span class="next">' + t('up.next') + ': ' + (maxed ? '—' : nextStr) + '</span></div>' +
        '</div>' +
        '<div class="up-buy">' + btn + poor + '</div>' +
      '</div>';
  }
  html += '</div>';
  return html;
}

function traitBarsHTML(trait) {
  let bars = '';
  for (const k of ['speed', 'jump', 'luck']) {
    let dots = '';
    for (let i = 1; i <= 5; i++) dots += '<i class="' + (i <= trait.rating[k] ? 'on' : '') + '"></i>';
    bars += '<div class="bar-row"><span class="lbl">' + t('stats.' + k) + '</span><span class="dots">' + dots + '</span></div>';
  }
  return bars;
}

function mergeCardHTML() {
  const head = (title, desc) => '' +
    '<div class="merge-head">' +
      '<div class="adopt-ico merge-ico">🔀</div>' +
      '<div class="adopt-main">' +
        '<div class="adopt-title">' + title + '</div>' +
        '<div class="adopt-desc">' + desc + '</div>' +
      '</div>' +
    '</div>';

  // Выбрана редкость — отмечаем 6 котят в списке питомцев
  if (mergeState && mergeState.rarity) {
    const from = RARITY_BY_ID[mergeState.rarity];
    const toId = from ? nextRarityId(from.id) : null;
    if (from && toId) {
      const sel = mergeSelectedIds().length;
      let dots = '';
      for (let i = 0; i < MERGE_COUNT; i++) dots += '<i class="' + (i < sel ? 'on' : '') + '"></i>';
      return '' +
        '<div class="merge-card merge-active">' +
          head(esc(t('pets.mergeModeTitle', { from: rarityName(from), to: rarityName(RARITY_BY_ID[toId]), need: MERGE_COUNT })), t('pets.mergeModeHint')) +
          '<div class="merge-pickbar">' +
            '<span class="merge-dots" id="mergeDots" aria-hidden="true">' + dots + '</span>' +
            '<span class="merge-have" id="mergeHave">' + t('pets.mergeSelected', { n: sel, need: MERGE_COUNT }) + '</span>' +
            '<button type="button" class="btn btn-sm btn-alt" data-act="merge-cancel">' + t('common.cancel') + '</button>' +
          '</div>' +
        '</div>';
    }
  }

  // Выбор редкости котят для слияния
  if (mergeState && mergeState.step === 'rarity') {
    let opts = '';
    for (let i = 0; i < RARITIES.length - 1; i++) {
      const from = RARITIES[i], to = RARITIES[i + 1];
      const have = catsByRarity(from.id).length;
      const ok = have >= MERGE_COUNT;
      const pct = Math.min(100, Math.round(have / MERGE_COUNT * 100));
      opts += '' +
        '<button type="button" class="merge-row merge-opt' + (ok ? ' can' : '') + '" data-act="merge-rarity" data-rarity="' + from.id + '"' + (ok ? '' : ' disabled') + '>' +
          '<span class="merge-what">' +
            '<span class="rarity-badge r-' + from.id + '">' + esc(rarityName(from)) + '</span>' +
            '<span class="merge-arrow">×' + MERGE_COUNT + ' →</span>' +
            '<span class="rarity-badge r-' + to.id + '">' + esc(rarityName(to)) + '</span>' +
          '</span>' +
          '<span class="merge-prog"><span class="merge-bar"><i style="width:' + pct + '%"></i></span><span class="merge-have">' + have + ' / ' + MERGE_COUNT + '</span></span>' +
          (ok ? '' : '<span class="merge-need">' + t('pets.mergeNeed6') + '</span>') +
        '</button>';
    }
    return '' +
      '<div class="merge-card merge-open">' +
        head(t('pets.mergeTitle'), t('pets.mergePickRarity')) +
        '<div class="merge-list">' + opts + '</div>' +
        '<div class="merge-foot"><button type="button" class="btn btn-sm btn-alt" data-act="merge-cancel">' + t('common.cancel') + '</button></div>' +
      '</div>';
  }

  // Начальное состояние: кнопка «Слить котят»
  const anyCan = mergeCanStart();
  return '' +
    '<div class="merge-card">' +
      head(t('pets.mergeTitle'), t('pets.mergeDesc')) +
      '<div class="merge-start">' +
        '<button type="button" class="btn btn-sm ' + (anyCan ? 'btn-primary' : '') + '" data-act="merge-open"' + (anyCan ? '' : ' disabled') + '>🔀 ' + t('pets.mergeStart') + '</button>' +
        (anyCan ? '' : '<span class="up-poor">' + t('pets.mergeNeedMore') + '</span>') +
      '</div>' +
    '</div>';
}

/* Плавающая кнопка «Слить» слева снизу — видна, когда выбрано 6 котят */
function updateMergeGoBtn() {
  const b = $('mergeGoBtn');
  if (!b) return;
  const on = currentTab === 'pets' && !!(mergeState && mergeState.rarity && mergeSelectedIds().length >= MERGE_COUNT);
  b.classList.toggle('hidden', !on);
  if (on) b.textContent = '🔀 ' + t('pets.mergeBtn');
}

/* Сбросить режим слияния */
function resetMerge() {
  mergeState = null;
  updateMergeGoBtn();
}

/* Отметить/снять котёнка в режиме слияния */
function toggleMergePick(id) {
  if (!mergeState || !mergeState.rarity) return;
  const cat = profile.cats.find(c => c.id === id);
  if (!cat || rarityOf(cat).id !== mergeState.rarity) return;
  const sel = mergeSelectedIds();
  const i = sel.indexOf(id);
  if (i >= 0) sel.splice(i, 1);
  else {
    if (sel.length >= MERGE_COUNT) { showToast(t('pets.mergeMax')); return; }
    sel.push(id);
  }
  mergeState.selected = sel;
  sfxClick();
  // Обновляем карточки и счётчик без полной перерисовки меню
  const set = new Set(sel);
  document.querySelectorAll('#panel .pet-card.pickable').forEach(card => {
    const on = set.has(card.dataset.cat);
    card.classList.toggle('sel', on);
    card.setAttribute('aria-pressed', on ? 'true' : 'false');
  });
  const dots = $('mergeDots');
  if (dots) Array.from(dots.children).forEach((el, idx) => el.classList.toggle('on', idx < sel.length));
  const have = $('mergeHave');
  if (have) have.textContent = t('pets.mergeSelected', { n: sel.length, need: MERGE_COUNT });
  updateMergeGoBtn();
}

/* Слияние выбранных 6 котят в одного котёнка следующей редкости */
function doMergeSelected() {
  if (!mergeState || !mergeState.rarity) return;
  const fromId = mergeState.rarity;
  const toId = nextRarityId(fromId);
  const ids = mergeSelectedIds();
  if (!toId || ids.length < MERGE_COUNT) return;
  const usedIds = new Set(ids);
  const activeUsed = usedIds.has(profile.activeCat);
  profile.cats = profile.cats.filter(c => !usedIds.has(c.id));
  const ownedSkins = SKIN_ORDER.filter(id => skinOwned(id));
  const cat = makeCat({
    id: 'cat-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 6),
    name: randomCatName(profile.lang),
    skin: ownedSkins[(Math.random() * ownedSkins.length) | 0] || 'grey',
    trait: rollTrait(),
    rarity: toId
  }, profile.lang);
  profile.cats.push(cat);
  if (activeUsed || !profile.cats.some(c => c.id === profile.activeCat)) profile.activeCat = cat.id;
  mergeState = null;
  saveProfile();
  sfxLevelUp();
  updateWallet();
  updateHud();
  renderMenu(true);
  showToast(t('pets.mergeDone', { name: cat.name, rarity: rarityName(RARITY_BY_ID[toId]) }));
}

function petsHTML() {
  const lvl = levelInfo(profile.xp).level;
  const cost = adoptCost();
  const can = profile.sweets >= cost;
  const mergeRarity = (mergeState && mergeState.rarity) ? mergeState.rarity : null;
  const pickedIds = new Set(mergeRarity ? mergeSelectedIds() : []);
  let html = '<div class="section-head"><h2>' + t('pets.title') + '</h2><p class="sub">' + t('pets.sub') + '</p></div>';
  html += '' +
    '<div class="adopt-card">' +
      '<div class="adopt-ico">🐱</div>' +
      '<div class="adopt-main">' +
        '<div class="adopt-title">' + t('pets.adoptTitle') + '</div>' +
        '<div class="adopt-desc">' + t('pets.adoptDesc') + '</div>' +
      '</div>' +
      '<div class="adopt-buy">' +
        '<button type="button" class="btn btn-sm ' + (can ? 'btn-primary' : '') + '" data-act="adopt-open"' + (can ? '' : ' disabled') + '>' + t('pets.adopt', { cost }) + '</button>' +
        (can ? '' : '<span class="up-poor">' + t('pets.poor', { n: cost - profile.sweets }) + '</span>') +
      '</div>' +
    '</div>';
  html += mergeCardHTML();
  html += '<div class="pets-grid' + (mergeRarity ? ' picking' : '') + '">';
  const onlyOne = profile.cats.length <= 1;
  for (const cat of profile.cats) {
    const active = profile.activeCat === cat.id;
    const tr = traitOf(cat);
    const rar = rarityOf(cat);
    const skinId = SKINS[cat.skin] ? cat.skin : 'grey';
    const nameEsc = esc(cat.name);
    const idAttr = esc(cat.id);
    const bonusPct = Math.round((rar.mult - 1) * 100);
    const jumpPct = Math.round(((rar.jump || 1) - 1) * 1000) / 10;
    const canPick = !!mergeRarity && rar.id === mergeRarity;
    const picked = canPick && pickedIds.has(cat.id);
    let actions = '';
    if (!active) actions += '<button type="button" class="btn btn-sm btn-primary" data-act="select-cat" data-cat="' + idAttr + '">' + t('pets.choose') + '</button>';
    actions += '<button type="button" class="btn btn-sm btn-alt" data-act="rename-cat" data-cat="' + idAttr + '">' + t('pets.rename') + '</button>';
    actions += '<button type="button" class="btn btn-sm btn-alt" data-act="cat-skins" data-cat="' + idAttr + '">' + t('pets.skinsBtn') + '</button>';
    actions += '<button type="button" class="btn btn-sm btn-del" data-act="del-cat" data-cat="' + idAttr + '"' + (onlyOne ? ' disabled title="' + esc(t('pets.delLast')) + '"' : '') + '>🗑 ' + t('pets.delBtn') + '</button>';
    const cardCls = 'pet-card ' + (active ? 'active ' : '') + (mergeRarity ? (canPick ? 'pickable ' + (picked ? 'sel' : '') : 'no-pick') : '');
    const pickAttrs = canPick ? ' data-act="merge-pick" data-cat="' + idAttr + '" role="button" tabindex="0" aria-pressed="' + (picked ? 'true' : 'false') + '"' : '';
    html += '' +
      '<div class="' + cardCls + '"' + pickAttrs + '>' +
        '<div class="pet-thumb"><div class="preview-box">' + previewCanvas(skinId, lvl, 220) + '</div></div>' +
        '<div class="pet-info">' +
          '<div class="pet-name">' + nameEsc + rarityBadge(rar) + (active ? '<span class="pet-tag">' + t('pets.active') + '</span>' : '') + '</div>' +
          '<div class="trait-line"><span class="trait-tag">' + esc(loc(tr.name)) + '</span>' + (rar.hp > 3 ? '<span class="trait-tag hp-tag">🐾 ' + t('pets.hp4') + '</span>' : '') + '</div>' +
          '<div class="pet-desc">' + esc(loc(tr.desc)) + '</div>' +
          '<div class="pet-rarity">' + t('pets.rarityBonus', { v: bonusPct, j: jumpPct }) + '</div>' +
          '<div class="bars">' + traitBarsHTML(tr) + '</div>' +
          '<div class="pet-actions">' + actions + '</div>' +
        '</div>' +
      '</div>';
  }
  html += '</div>';
  return html;
}

function skinsHTML() {
  const cat = getActiveCat();
  const curSkin = activeSkinId();
  const lvl = levelInfo(profile.xp).level;
  const canPay = profile.sweets >= SKIN_CHANGE_COST;
  const ownedCount = SKIN_ORDER.filter(id => skinOwned(id)).length;
  let html = '<div class="section-head"><h2><span class="h-ico">🎨</span>' + t('skins.title') + '</h2><p class="sub">' + t('skins.sub', { pet: esc(cat.name), own: ownedCount, all: SKIN_ORDER.length, cost: SKIN_CHANGE_COST }) + '</p></div><div class="skins-grid">';
  for (const sid of SKIN_ORDER) {
    const sk = SKINS[sid];
    const on = sid === curSkin;
    const owned = skinOwned(sid);
    const u = sk.unlock || 'free';
    let badge = '', btn = '';
    if (on) {
      badge = '<span class="skin-badge on">✓</span>';
      btn = '<button type="button" class="btn btn-sm btn-soft" disabled>✓ ' + t('skins.applied') + '</button>';
    } else if (owned) {
      badge = '<span class="skin-badge owned">✓</span>';
      btn = '<button type="button" class="btn btn-sm ' + (canPay ? 'btn-primary' : '') + '" data-act="wear-skin" data-skin="' + sid + '"' + (canPay ? '' : ' disabled') + '>' + t('skins.change', { cost: SKIN_CHANGE_COST }) + '</button>' +
            (canPay ? '' : '<span class="up-poor">' + t('skins.poor', { n: SKIN_CHANGE_COST - profile.sweets }) + '</span>');
    } else if (u && u.buy) {
      const can = profile.sweets >= u.buy;
      badge = '<span class="skin-badge lock">🔒</span>';
      btn = '<button type="button" class="btn btn-sm ' + (can ? 'btn-buy' : '') + '" data-act="buy-skin" data-skin="' + sid + '"' + (can ? '' : ' disabled') + '>' + t('skins.buy', { cost: u.buy }) + '</button>' +
            (can ? '' : '<span class="up-poor">' + t('skins.poor', { n: u.buy - profile.sweets }) + '</span>');
    } else {
      badge = '<span class="skin-badge lock">🔒</span>';
      btn = '<div class="lock-note">' + gearAchHint(u && u.ach) + '</div>';
    }
    html += '' +
      '<div class="skin-card ' + (on ? 'on ' : '') + (owned ? '' : 'locked') + '">' +
        '<div class="preview-box"><div class="preview-wrap">' + previewCanvas(sid, lvl, 200) + badge + '</div></div>' +
        '<div class="skin-name">' + esc(skinName(sk)) + '</div>' +
        '<div class="skin-act">' + btn + '</div>' +
      '</div>';
  }
  html += '</div>';
  return html;
}

function accessoriesHTML() {
  const god = activeGear();
  const ownedCount = ACCESSORIES.filter(a => accOwned(a.id)).length;
  const lvl = levelInfo(profile.xp).level;
  const slotIco = { head: '👒', neck: '📿', paw: '🐾' };
  let html = '<div class="section-head"><h2><span class="h-ico">🎀</span>' + t('acc.title') + '</h2><p class="sub">' + t('acc.sub') + '</p></div>';
  html += '<div class="acc-top">' +
    '<div class="preview-box acc-preview">' + previewCanvas(activeSkinId(), lvl, 220) + '</div>' +
    '<div class="acc-summary">' +
      '<div class="acc-sum-title">✨ ' + t('acc.preview') + ' · ' + esc(getActiveCat().name) + '</div>' +
      '<div class="acc-progress"><span>' + t('acc.progress', { own: ownedCount, all: ACCESSORIES.length }) + '</span><div class="acc-bar"><i style="width:' + Math.round(ownedCount / ACCESSORIES.length * 100) + '%"></i></div></div>' +
      ACC_SLOTS.map(slot => {
        const id = god[slot];
        const a = id && id !== 'none' ? accById(id) : null;
        return '<div class="acc-equipped"><span class="acc-slot-ico">' + slotIco[slot] + '</span><b>' + t('acc.slot.' + slot) + ':</b> ' + (a ? (a.icon + ' ' + esc(loc(a.name))) : '<span class="acc-empty">' + t('acc.none') + '</span>') + '</div>';
      }).join('') +
    '</div>' +
  '</div>';
  for (const slot of ACC_SLOTS) {
    html += '<div class="acc-group"><div class="acc-group-title"><span>' + slotIco[slot] + '</span>' + t('acc.slot.' + slot) + '</div><div class="acc-grid">';
    for (const a of ACCESSORIES) {
      if (a.slot !== slot) continue;
      const on = god[slot] === a.id;
      const owned = accOwned(a.id);
      const u = a.unlock || {};
      let btn = '';
      if (on) {
        btn = '<button type="button" class="btn btn-sm btn-soft" data-act="acc-unequip" data-slot="' + slot + '">' + t('acc.unequip') + '</button>';
      } else if (owned) {
        btn = '<button type="button" class="btn btn-sm btn-primary" data-act="acc-equip" data-acc="' + a.id + '">' + t('acc.equip') + '</button>';
      } else if (u.buy) {
        const can = profile.sweets >= u.buy;
        btn = '<button type="button" class="btn btn-sm ' + (can ? 'btn-buy' : '') + '" data-act="acc-buy" data-acc="' + a.id + '"' + (can ? '' : ' disabled') + '>' + t('acc.buy', { cost: u.buy }) + '</button>' +
              (can ? '' : '<span class="up-poor">' + t('acc.poor', { n: u.buy - profile.sweets }) + '</span>');
      } else if (u.ach) {
        btn = '<div class="lock-note">' + gearAchHint(u.ach) + '</div>';
      }
      html += '<div class="acc-card ' + (on ? 'on ' : '') + (owned ? '' : 'locked') + '">' +
        '<div class="acc-ico">' + a.icon + '</div>' +
        '<div class="acc-main"><div class="acc-name">' + esc(loc(a.name)) + (on ? ' <span class="acc-tag">✓ ' + t('acc.equipped') + '</span>' : '') + '</div><div class="acc-desc">' + esc(loc(a.desc)) + '</div></div>' +
        '<div class="acc-act">' + btn + '</div>' +
      '</div>';
    }
    html += '</div></div>';
  }
  return html;
}

/* ---------------- РЕЙТИНГ (глобальный топ-10) ---------------- */
function boardHTML() {
  const list = rating.list || [];
  const top = list.slice(0, 20);
  const mine = list.find(e => e.i === ownPubId());
  const myBest = Math.max(profile.best || 0, mine ? mine.d : 0);
  const loading = rating.mode === 'remote' && rating.status === 'loading' && !list.length;
  const errored = rating.mode === 'remote' && rating.error && !list.length;
  const localNote = '<div class="board-meta">' + t('board.localNote') + '</div>';

  let html = '' +
    '<div class="section-head"><h2>' + t('board.title') + '</h2><p class="sub">' + (rating.mode === 'local' ? t('board.localSub') : t('board.sub')) + '</p></div>' +
    '<div class="board-me">' +
      '<div class="board-me-ico">👤</div>' +
      '<div class="board-me-main">' +
        '<div class="board-me-nick">' + esc(profile.nick) + '</div>' +
        '<div class="board-me-stats">' +
          '<div class="board-stat"><span>' + t('board.best') + '</span><b>' + (myBest > 0 ? myBest + ' ' + t('mShort') : t('board.noBest')) + '</b></div>' +
        '</div>' +
      '</div>' +
      '<div class="board-me-btns">' +
        '<button type="button" class="btn btn-sm btn-alt" data-act="refresh-board">🔄 ' + t('board.retry') + '</button>' +
        '<button type="button" class="btn btn-sm btn-alt" data-act="edit-nick">✏️ ' + t('board.changeNick') + '</button>' +
      '</div>' +
    '</div>';

  if (loading) {
    return html + '<div class="board-empty"><div class="board-empty-ico">⏳</div><p>' + t('board.loading') + '</p></div>';
  }
  if (errored) {
    return html + '<div class="board-empty board-err"><div class="board-empty-ico">📡</div><p>' + t('board.error') + '</p><button type="button" class="btn btn-sm btn-primary" data-act="refresh-board">' + t('board.retry') + '</button></div>';
  }
  if (!top.length) {
    return html + (rating.mode === 'local' ? localNote : '') + '<div class="board-empty"><div class="board-empty-ico">🏆</div><p>' + t('board.empty') + '</p></div>';
  }
  const medals = ['🥇', '🥈', '🥉'];
  if (rating.mode === 'local') html += localNote;
  else html += '<div class="board-meta">' + t('board.players', { n: list.length }) + (rating.error ? ' · ' + t('board.offline') : '') + '</div>';
  html += '<div class="board-list">';
  top.forEach((e, i) => {
    const you = e.i === ownPubId();
    html += '' +
      '<div class="board-row' + (you ? ' you' : '') + '">' +
        '<div class="board-rank">' + (i < 3 ? '<span class="medal">' + medals[i] + '</span>' : (i + 1)) + '</div>' +
        '<div class="board-nick">' + esc(e.n) + (you ? '<span class="board-you">' + t('board.you') + '</span>' : '') + '</div>' +
        '<div class="board-dist">' + e.d + ' <small>' + t('mShort') + '</small></div>' +
      '</div>';
  });
  html += '</div>';
  return html;
}

/* renderMenu(true) — сохранить прокрутку и фокус (после покупки улучшения, переименования и т. п.) */
function renderMenu(keepView) {
  const panel = $('panel');
  const prevScroll = panel.scrollTop;
  const active = document.activeElement;
  let focusSel = null;
  if (keepView && active && active !== panel && panel.contains(active)) {
    if (active.dataset && active.dataset.act) {
      focusSel = '[data-act="' + active.dataset.act + '"]';
      if (active.dataset.up) focusSel += '[data-up="' + active.dataset.up + '"]';
      else if (active.dataset.cat) focusSel += '[data-cat="' + active.dataset.cat + '"]';
      else if (active.dataset.skin) focusSel += '[data-skin="' + active.dataset.skin + '"]';
      else if (active.dataset.acc) focusSel += '[data-acc="' + active.dataset.acc + '"]';
      else if (active.dataset.rarity) focusSel += '[data-rarity="' + active.dataset.rarity + '"]';
      else if (active.dataset.slot) focusSel += '[data-slot="' + active.dataset.slot + '"]';
    }
  }
  renderStatic();
  document.querySelectorAll('#tabs button').forEach(b => b.classList.toggle('on', b.dataset.tab === currentTab));
  if (currentTab === 'upgrades') panel.innerHTML = upgradesHTML();
  else if (currentTab === 'pets') panel.innerHTML = petsHTML();
  else if (currentTab === 'skins') panel.innerHTML = skinsHTML();
  else if (currentTab === 'accessories') panel.innerHTML = accessoriesHTML();
  else if (currentTab === 'board') panel.innerHTML = boardHTML();
  else panel.innerHTML = homeHTML();
  panel.scrollTop = keepView ? prevScroll : 0;
  refreshPreviews();
  updateMergeGoBtn();
  if (focusSel) {
    const el = panel.querySelector(focusSel);
    if (el && !el.disabled) {
      try { el.focus({ preventScroll: true }); } catch (e) { try { el.focus(); } catch (e2) { /* ignore */ } }
    }
  }
  updateWallet();
}

/* ---------------- ОВЕРЛЕИ ---------------- */
function blurActive() {
  if (document.activeElement && typeof document.activeElement.blur === 'function') document.activeElement.blur();
}

function hideOverlays() {
  if (delConfirm) closeConfirm(true);
  mergeState = null;
  ['ovMenu', 'ovPause', 'ovOver', 'ovName', 'ovConfirm'].forEach(id => $(id).classList.add('hidden'));
  updateMergeGoBtn();
}

function openMenu(tab) {
  blurActive();
  closeNameModal(true);
  if (delConfirm) closeConfirm(true);
  mergeState = null;
  updateMergeGoBtn();
  game.state = 'menu';
  if (window.__ccGameplay) window.__ccGameplay.stop();
  game.runActive = false;
  game.camY = 0;
  game.platforms = []; game.sweets = []; game.props = []; game.particles = []; game.texts = [];
  if (tab) currentTab = tab;
  $('ovPause').classList.add('hidden');
  $('ovOver').classList.add('hidden');
  $('ovMenu').classList.remove('hidden');
  $('hud').classList.add('hidden');
  renderMenu();
  if (currentTab === 'board') loadBoard();
}

/* ---------------- МОДАЛКА ИМЕНИ КОТЁНКА / НИКА ---------------- */
let nameModal = null; // { mode: 'adopt' | 'rename' | 'nick-first' | 'nick-edit', catId }
let pendingPlay = false;

function setNameError(key) {
  const box = $('nameErr'), inp = $('nameInput');
  if (!box || !inp) return;
  if (!key) {
    box.classList.add('hidden');
    box.textContent = '';
    inp.classList.remove('invalid');
    inp.removeAttribute('aria-invalid');
    return;
  }
  box.textContent = t(key);
  box.classList.remove('hidden');
  inp.classList.add('invalid');
  inp.setAttribute('aria-invalid', 'true');
}

function closeNameModal(force) {
  // Первый визит: без ника модалку не закрыть (ни Esc, ни кликом мимо, ни «Отменой»)
  if (nameModal && nameModal.mode === 'nick-first' && !force) return false;
  nameModal = null;
  pendingPlay = false;
  setNameError(null);
  $('ovName').classList.add('hidden');
  blurActive();
  refreshPreviews();
  return true;
}

function openNameModal(mode, catId, opts) {
  opts = opts || {};
  const isAdopt = mode === 'adopt';
  const isNickFirst = mode === 'nick-first';
  const isNickEdit = mode === 'nick-edit';
  const isNick = isNickFirst || isNickEdit;
  const inp = $('nameInput');
  nameModal = { mode, catId: catId || null };
  if (isNickFirst) pendingPlay = !!opts.thenPlay;

  $('nameEmoji').textContent = isAdopt ? '🐱' : (isNickFirst ? '😺' : '✏️');
  const pick = $('nameSkins');
  if (isAdopt) {
    $('nameTitle').textContent = t('pets.nameTitle');
    $('nameSub').textContent = t('pets.nameSub', { cost: adoptCost() });
    $('nameOkBtn').textContent = t('pets.adoptConfirm');
    inp.value = '';
    inp.placeholder = randomCatName(profile.lang);
    // выбор окраса при заведении: только уже открытые окрасы
    const ownedSkins = SKIN_ORDER.filter(id => skinOwned(id));
    const defSkin = ownedSkins[(Math.random() * ownedSkins.length) | 0] || 'grey';
    nameModal.skin = defSkin;
    if (pick) {
      pick.innerHTML = '<div class="skin-pick-title">' + t('pets.skinPick') + ' · ' + t('acc.progress', { own: ownedSkins.length, all: SKIN_ORDER.length }) + '</div><div class="skin-pick-grid">' +
        SKIN_ORDER.map(sid => {
          const ok = skinOwned(sid);
          const u = SKINS[sid].unlock || 'free';
          let tip = skinName(SKINS[sid]);
          if (!ok) tip += ' — ' + (u.buy ? t('skins.buy', { cost: u.buy }) : (u.ach ? loc(ACHIEVEMENTS[u.ach].desc) : t('skins.locked')));
          return '<button type="button" class="skin-opt' + (sid === defSkin ? ' on ' : '') + (ok ? '' : ' locked') + '" data-skin-pick="' + sid + '"' + (ok ? '' : ' disabled') + ' title="' + esc(tip) + '">' +
            '<canvas class="preview mini" width="84" height="84" data-skin="' + sid + '" data-level="1"></canvas>' +
            '<span>' + (ok ? '' : '🔒 ') + esc(skinName(SKINS[sid])) + '</span></button>';
        }).join('') + '</div>';
      pick.classList.remove('hidden');
    }
  } else {
    if (pick) { pick.innerHTML = ''; pick.classList.add('hidden'); }
    if (isNickFirst) {
      $('nameTitle').textContent = t('name.nickTitle');
      $('nameSub').textContent = t('name.nickSub');
      $('nameOkBtn').textContent = t('name.nickOk');
      inp.value = '';
      inp.placeholder = t('name.nickPlaceholder');
    } else if (isNickEdit) {
      $('nameTitle').textContent = t('name.nickEditTitle');
      $('nameSub').textContent = t('name.nickEditSub');
      $('nameOkBtn').textContent = t('name.nickEditOk');
      inp.value = profile.nick || '';
      inp.placeholder = t('name.nickPlaceholder');
    } else {
      const cat = profile.cats.find(c => c.id === catId);
      $('nameTitle').textContent = t('pets.renameTitle');
      $('nameSub').textContent = t('pets.renameSub');
      $('nameOkBtn').textContent = t('pets.renameSave');
      inp.value = cat ? cat.name : '';
      inp.placeholder = randomCatName(profile.lang);
    }
  }
  const priv = $('namePrivacy');
  if (priv) {
    const isNickMode = isNickFirst || isNickEdit;
    priv.textContent = isNickMode ? t('name.privacy') : '';
    priv.classList.toggle('hidden', !isNickMode);
  }
  $('nameCancelBtn').textContent = t('common.cancel');
  $('nameCancelBtn').classList.toggle('hidden', isNickFirst);
  inp.maxLength = CAT_NAME_MAX;
  setNameError(null);
  refreshPreviews();
  $('ovName').classList.remove('hidden');
  setTimeout(() => { try { inp.focus(); inp.select(); } catch (e) { /* ignore */ } }, 30);
}

function submitNameModal() {
  if (!nameModal) return;
  const mode = nameModal.mode;
  const inp = $('nameInput');
  const raw = inp.value;

  // Ник игрока (первый визит или смена)
  if (mode === 'nick-first' || mode === 'nick-edit') {
    // Одноразовый код восстановления (только для компенсации «Большой Болт»).
    // По нику подарок больше не выдаётся, чтобы его не мог получить любой желающий.
    if (isBoltRestoreCode(raw)) {
      const applied = applyBoltGift(profile);
      if (applied) profile.nick = BOLT_GIFT_NICK;
      saveProfile();
      const goPlay0 = mode === 'nick-first' && pendingPlay;
      closeNameModal(true);
      if (mode === 'nick-first') {
        if (goPlay0) { ensureAudio(); startRun(); }
        else { sfxClick(); renderMenu(); }
      } else {
        sfxClick();
        renderMenu(true);
      }
      return;
    }
    const res = validateName(raw);
    if (!res.ok) { setNameError(res.key); try { inp.focus(); } catch (e) { /* ignore */ } return; }
    profile.nick = res.value;
    saveProfile();
    const goPlay = mode === 'nick-first' && pendingPlay;
    closeNameModal(true);
    if (profile.best > 0) submitScore();
    if (mode === 'nick-first') {
      if (goPlay) { ensureAudio(); startRun(); }
      else { sfxClick(); renderMenu(); }
    } else {
      sfxClick();
      renderMenu(true);
    }
    return;
  }

  // Завести котёнка (пустое поле = случайное имя)
  if (mode === 'adopt') {
    const res = validateName(raw, { allowEmpty: true });
    if (!res.ok) { setNameError(res.key); try { inp.focus(); } catch (e) { /* ignore */ } return; }
    const cost = adoptCost();
    if (profile.sweets < cost) { closeNameModal(true); renderMenu(true); return; }
    profile.sweets -= cost;
    const id = 'cat-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 6);
    const ownedSkins = SKIN_ORDER.filter(id => skinOwned(id));
    const skin = (nameModal.skin && skinOwned(nameModal.skin)) ? nameModal.skin : (ownedSkins[(Math.random() * ownedSkins.length) | 0] || 'grey');
    const cat = makeCat({
      id,
      name: res.value || randomCatName(profile.lang),
      skin,
      trait: rollTrait(),
      rarity: rollRarity()
    }, profile.lang);
    profile.cats.push(cat);
    profile.activeCat = cat.id;
    saveProfile();
    closeNameModal(true);
    sfxLevelUp();
    updateWallet();
    renderMenu(true);
    return;
  }

  // Переименовать котёнка
  const res = validateName(raw);
  if (!res.ok) { setNameError(res.key); try { inp.focus(); } catch (e) { /* ignore */ } return; }
  const cat = profile.cats.find(c => c.id === nameModal.catId);
  if (cat) {
    cat.name = res.value;
    saveProfile();
  }
  closeNameModal(true);
  sfxClick();
  renderMenu(true);
}

/* ---------------- МОДАЛКА ПОДТВЕРЖДЕНИЯ УДАЛЕНИЯ КОТЁНКА ---------------- */
let delConfirm = null; // { catId }

/* Компенсация за удаление котёнка: 50 🍬 за обычного и ещё +50 🍬 за каждую ступень редкости */
function delCompensation(cat) {
  const i = RARITIES.findIndex(r => r.id === rarityOf(cat).id);
  return 50 * (Math.max(0, i) + 1);
}

function openDelModal(catId) {
  const cat = profile.cats.find(c => c.id === catId);
  if (!cat) return;
  if (profile.cats.length <= 1) { showToast(t('pets.delLast')); return; }
  delConfirm = { catId };
  $('confirmTitle').textContent = t('pets.delTitle');
  $('confirmSub').textContent = t('pets.delSub', { name: cat.name, comp: delCompensation(cat) });
  $('confirmCancelBtn').textContent = t('common.cancel');
  $('confirmOkBtn').textContent = t('pets.delOk');
  $('ovConfirm').classList.remove('hidden');
  setTimeout(() => { try { $('confirmCancelBtn').focus(); } catch (e) { /* ignore */ } }, 30);
  refreshPreviews();
}

function closeConfirm(force) {
  if (!force && !delConfirm) return false;
  delConfirm = null;
  $('ovConfirm').classList.add('hidden');
  blurActive();
  refreshPreviews();
  return true;
}

function confirmDeleteCat() {
  if (!delConfirm) return;
  const id = delConfirm.catId;
  const idx = profile.cats.findIndex(c => c.id === id);
  if (idx < 0) { closeConfirm(true); return; }
  if (profile.cats.length <= 1) {
    closeConfirm(true);
    showToast(t('pets.delLast'));
    return;
  }
  const cat = profile.cats[idx];
  const comp = delCompensation(cat);
  const wasActive = profile.activeCat === cat.id;
  profile.cats.splice(idx, 1);
  if (wasActive || !profile.cats.some(c => c.id === profile.activeCat)) {
    profile.activeCat = profile.cats[Math.min(idx, profile.cats.length - 1)].id;
  }
  if (mergeState && mergeState.rarity) {
    mergeState.selected = mergeSelectedIds().filter(x => x !== id);
    if (catsByRarity(mergeState.rarity).length < MERGE_COUNT) mergeState = null;
  }
  profile.sweets = Math.max(0, Number(profile.sweets) || 0) + comp;
  saveProfile();
  closeConfirm(true);
  updateWallet();
  updateHud();
  renderMenu(true);
  showToast(t('pets.delDone', { name: cat.name, comp }));
}

function pauseGame() {
  if (game.state !== 'playing') return;
  blurActive();
  game.state = 'paused';
  if (window.__ccGameplay) window.__ccGameplay.stop();
  $('ovPause').classList.remove('hidden');
}

function resumeGame() {
  if (game.state !== 'paused') return;
  blurActive();
  game.state = 'playing';
  if (window.__ccGameplay) window.__ccGameplay.start();
  $('ovPause').classList.add('hidden');
  ensureAudio();
  lastFrame = performance.now();
}

function showGameOver(data) {
  blurActive();
  $('overEmoji').textContent = data.isRecord ? '🏆' : '🙀';
  $('overDist').textContent = game.dist + ' ' + t('mShort');
  $('overSweets').textContent = game.runSweets + ' 🍬';
  $('overXp').textContent = '+' + data.xpGain;
  $('overRecord').classList.toggle('hidden', !data.isRecord);
  const lu = $('overLevelUp');
  if (data.leveledUp) {
    lu.textContent = t('over.levelUp', { lvl: data.newLevel });
    lu.classList.remove('hidden');
  } else {
    lu.classList.add('hidden');
  }
  const ul = $('overUnlock');
  if (ul) {
    const names = rewardNames(data.unlocked);
    if (names.length) {
      ul.textContent = '🎉 ' + t('over.unlocked') + ' ' + names.join(' · ');
      ul.classList.remove('hidden');
    } else {
      ul.classList.add('hidden');
    }
  }
  $('ovOver').classList.remove('hidden');
}

/* ---------------- СОБЫТИЯ ---------------- */
$('tabs').addEventListener('click', e => {
  const b = e.target.closest('button[data-tab]');
  if (!b) return;
  currentTab = b.dataset.tab;
  if (currentTab !== 'pets') resetMerge();
  sfxClick();
  renderMenu();
  if (currentTab === 'board') loadBoard();
});
$('tabsPrev').addEventListener('click', () => { sfxClick(); scrollTabsBy(-1); });
$('tabsNext').addEventListener('click', () => { sfxClick(); scrollTabsBy(1); });
$('tabs').addEventListener('scroll', updateTabsScroll, { passive: true });
$('tabs').addEventListener('pointerdown', () => { tabsScrollTarget = null; });
// Колесо мыши над вкладками листает их вбок (на тач-экранах работает обычный свайп)
$('tabs').addEventListener('wheel', e => {
  const tabs = $('tabs');
  if (tabs.scrollWidth - tabs.clientWidth <= 2) return;
  const d = Math.abs(e.deltaY) > Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
  if (!d) return;
  tabsScrollTarget = null;
  tabs.scrollLeft += d;
  e.preventDefault();
}, { passive: false });
addEventListener('resize', updateTabsScroll);
addEventListener('orientationchange', () => setTimeout(updateTabsScroll, 150));
if (document.fonts && document.fonts.ready) {
  try { document.fonts.ready.then(updateTabsScroll); } catch (e) { /* ignore */ }
}

$('panel').addEventListener('click', e => {
  const btn = e.target.closest('[data-act]');
  if (!btn || btn.disabled) return;
  const act = btn.dataset.act;
  if (act === 'play') {
    ensureAudio();
    sfxClick();
    startRun();
  } else if (act === 'buy-up') {
    const def = UPGRADES.find(u => u.id === btn.dataset.up);
    if (!def) return;
    const cat = getActiveCat();
    if (!cat) return;
    if (!cat.upgrades) cat.upgrades = makeUpgrades(null);
    const lvl = cat.upgrades[def.id] || 0;
    if (lvl >= def.max) return;
    const cost = upgradeCost(def, lvl);
    if (profile.sweets < cost) return;
    profile.sweets -= cost;
    cat.upgrades[def.id] = lvl + 1;
    saveProfile();
    sfxBuy();
    updateWallet();
    renderMenu(true);
  } else if (act === 'refresh-board') {
    sfxClick();
    rating.status = 'idle';
    loadBoard();
  } else if (act === 'edit-nick') {
    sfxClick();
    openNameModal('nick-edit');
  } else if (act === 'adopt-open') {
    if (profile.sweets < adoptCost()) return;
    sfxClick();
    openNameModal('adopt', null);
  } else if (act === 'merge-open') {
    mergeState = { step: 'rarity' };
    sfxClick();
    renderMenu(true);
  } else if (act === 'merge-rarity') {
    const fromId = btn.dataset.rarity;
    if (!nextRarityId(fromId) || catsByRarity(fromId).length < MERGE_COUNT) return;
    mergeState = { rarity: fromId, selected: [] };
    sfxClick();
    renderMenu(true);
  } else if (act === 'merge-cancel') {
    resetMerge();
    sfxClick();
    renderMenu(true);
  } else if (act === 'merge-pick') {
    toggleMergePick(btn.dataset.cat);
  } else if (act === 'del-cat') {
    const id = btn.dataset.cat;
    if (profile.cats.length <= 1) { showToast(t('pets.delLast')); return; }
    if (profile.cats.some(c => c.id === id)) { sfxClick(); openDelModal(id); }
  } else if (act === 'select-cat') {
    const id = btn.dataset.cat;
    if (profile.cats.some(c => c.id === id)) {
      profile.activeCat = id;
      saveProfile();
      sfxClick();
      renderMenu(true);
    }
  } else if (act === 'rename-cat') {
    const id = btn.dataset.cat;
    if (profile.cats.some(c => c.id === id)) { sfxClick(); openNameModal('rename', id); }
  } else if (act === 'cat-skins') {
    const id = btn.dataset.cat;
    if (profile.cats.some(c => c.id === id)) {
      profile.activeCat = id;
      saveProfile();
      sfxClick();
      currentTab = 'skins';
      renderMenu();
    }
  } else if (act === 'wear-skin') {
    const sid = btn.dataset.skin;
    const cat = getActiveCat();
    if (!SKINS[sid] || !cat || activeSkinId() === sid || !skinOwned(sid)) return;
    if (profile.sweets < SKIN_CHANGE_COST) return;
    profile.sweets -= SKIN_CHANGE_COST;
    cat.skin = sid;
    saveProfile();
    sfxBuy();
    updateWallet();
    renderMenu(true);
  } else if (act === 'buy-skin') {
    const sid = btn.dataset.skin;
    const sk = SKINS[sid];
    const cat = getActiveCat();
    if (!sk || !cat || skinOwned(sid)) return;
    const u = sk.unlock || {};
    if (!u.buy || profile.sweets < u.buy) return;
    profile.sweets -= u.buy;
    if (!profile.skins.includes(sid)) profile.skins.push(sid);
    cat.skin = sid; // купили — сразу надеваем
    saveProfile();
    sfxBuy();
    updateWallet();
    renderMenu(true);
  } else if (act === 'acc-buy') {
    const a = accById(btn.dataset.acc);
    if (!a || accOwned(a.id)) return;
    const u = a.unlock || {};
    if (!u.buy || profile.sweets < u.buy) return;
    profile.sweets -= u.buy;
    profile.ownedAcc.push(a.id);
    profile.gear[a.slot] = a.id; // купили — сразу надеваем
    saveProfile();
    sfxBuy();
    updateWallet();
    renderMenu(true);
  } else if (act === 'acc-equip') {
    const a = accById(btn.dataset.acc);
    if (!a || !accOwned(a.id)) return;
    profile.gear[a.slot] = a.id;
    saveProfile();
    sfxClick();
    renderMenu(true);
  } else if (act === 'acc-unequip') {
    const slot = btn.dataset.slot;
    if (!ACC_SLOTS.includes(slot)) return;
    profile.gear[slot] = 'none';
    saveProfile();
    sfxClick();
    renderMenu(true);
  }
});

// Выбор окраса при заведении котёнка
$('nameSkins').addEventListener('click', e => {
  const b = e.target.closest('[data-skin-pick]');
  if (!b || !nameModal || nameModal.mode !== 'adopt') return;
  const sid = b.dataset.skinPick;
  if (!SKINS[sid] || !skinOwned(sid)) return;
  nameModal.skin = sid;
  sfxClick();
  $('nameSkins').querySelectorAll('.skin-opt').forEach(el => el.classList.toggle('on', el.dataset.skinPick === sid));
});

$('nameInput').addEventListener('input', () => {
  const box = $('nameErr');
  if (box && !box.classList.contains('hidden')) setNameError(null);
});
$('nameForm').addEventListener('submit', e => {
  e.preventDefault();
  submitNameModal();
});
$('nameCancelBtn').addEventListener('click', () => {
  if (nameModal && nameModal.mode === 'nick-first') return;
  sfxClick(); closeNameModal();
});
$('ovName').addEventListener('click', e => {
  if (e.target !== $('ovName')) return;
  if (nameModal && nameModal.mode === 'nick-first') return;
  sfxClick(); closeNameModal();
});

// Плавающая кнопка слияния и модалка подтверждения удаления
$('mergeGoBtn').addEventListener('click', () => {
  if (!mergeState || mergeSelectedIds().length < MERGE_COUNT) return;
  sfxClick();
  doMergeSelected();
});
$('confirmCancelBtn').addEventListener('click', () => { sfxClick(); closeConfirm(); });
$('confirmOkBtn').addEventListener('click', () => { sfxClick(); confirmDeleteCat(); });
$('ovConfirm').addEventListener('click', e => {
  if (e.target !== $('ovConfirm')) return;
  sfxClick(); closeConfirm();
});
$('panel').addEventListener('keydown', e => {
  if (e.code !== 'Enter' && e.code !== 'Space') return;
  const el = e.target;
  if (el && el.matches && el.matches('.pet-card[data-act="merge-pick"]')) {
    e.preventDefault();
    toggleMergePick(el.dataset.cat);
  }
});

function setLang(lang) {
  if (!I18N[lang] || profile.lang === lang) return;
  profile.lang = lang;
  saveProfile();
  sfxClick();
  renderStatic();
  if (game.state === 'menu') renderMenu(true);
  updateHud();
}
document.querySelectorAll('.lang-select').forEach(s => {
  s.addEventListener('change', () => setLang(s.value));
});

$('soundBtn').addEventListener('click', () => {
  profile.sound = !profile.sound;
  saveProfile();
  $('soundBtn').textContent = profile.sound ? '🔊' : '🔇';
  if (profile.sound) { ensureAudio(); sfxClick(); }
});

$('pauseBtn').addEventListener('click', () => { pauseGame(); });
$('resumeBtn').addEventListener('click', () => { resumeGame(); });
$('pauseRestartBtn').addEventListener('click', () => { ensureAudio(); sfxClick(); startRun(); });
$('pauseMenuBtn').addEventListener('click', () => { sfxClick(); openMenu('home'); });
$('againBtn').addEventListener('click', () => { ensureAudio(); sfxClick(); startRun(); });
$('overMenuBtn').addEventListener('click', () => { sfxClick(); openMenu('home'); });

function onJumpPress(e) {
  if (e) {
    if (e.cancelable) e.preventDefault();
  }
  if (game.state === 'playing') {
    ensureAudio();
    doJump();
  }
}

addEventListener('keydown', e => {
  const k = e.code;
  const isJump = k === 'Space' || k === 'ArrowUp' || k === 'KeyW';
  const activeTag = document.activeElement && document.activeElement.tagName;
  const typing = activeTag === 'INPUT' || activeTag === 'TEXTAREA' || activeTag === 'SELECT';

  if (delConfirm) {
    if (k === 'Escape') { e.preventDefault(); closeConfirm(); }
    return;
  }
  if (typing || nameModal) {
    if (k === 'Escape' && nameModal && nameModal.mode !== 'nick-first') { e.preventDefault(); closeNameModal(); }
    return;
  }
  if (e.defaultPrevented) return;
  if (k === 'Escape' && mergeState) {
    e.preventDefault();
    resetMerge();
    if (game.state === 'menu' && currentTab === 'pets') renderMenu(true);
    return;
  }

  if (isJump) {
    if (game.state === 'playing') { onJumpPress(e); return; }
    if (game.state === 'menu') {
      if (activeTag === 'BUTTON') return; // пусть кнопка нажмётся сама
      e.preventDefault();
      if (k === 'Space') return; // пробел в меню не запускает забег
      ensureAudio();
      startRun();
      return;
    }
    if (game.state === 'paused') {
      if (k === 'Space') { e.preventDefault(); resumeGame(); }
      return;
    }
    if (game.state === 'over') {
      if (activeTag === 'BUTTON') return;
      e.preventDefault();
      if (k === 'Space') return; // пробел на экране результата не запускает новый забег
      ensureAudio();
      startRun();
      return;
    }
  }
  if (k === 'Escape' || k === 'KeyP') {
    if (game.state === 'playing') { e.preventDefault(); pauseGame(); }
    else if (game.state === 'paused') { e.preventDefault(); resumeGame(); }
  }
});

// Прыжок — тапом или кликом в любом месте экрана во время забега (кроме кнопок и полей)
document.addEventListener('pointerdown', e => {
  ensureAudio();
  if (game.state !== 'playing') return;
  const tEl = e.target;
  if (tEl && tEl.closest && tEl.closest('button, a, input, select, textarea, .overlay')) return;
  onJumpPress(e);
}, { passive: false });

document.addEventListener('visibilitychange', () => {
  if (document.hidden && game.state === 'playing') pauseGame();
});

/* ---------------- ИГРОВОЙ ЦИКЛ ---------------- */
let lastFrame = performance.now();
let lastDrawnState = '';
let lastMenuDraw = 0;
let loopNo = 0;

/* Адаптивное качество: если кадры стабильно тяжёлые (в среднем > 22 мс),
   понижаем разрешение канваса, чтобы игра оставалась плавной. */
const QUALITY_STEPS = [2, 1.5, 1.25, 1];
let qualityIdx = 0;
const perf = { acc: 0, n: 0, slow: 0, lastDrop: 0 };
function noteFrameCost(rawMs, now) {
  if (rawMs <= 0 || rawMs > 120 || now < 1800) return; // прогрев и возврат из свёрнутой вкладки не считаем
  perf.acc += rawMs; perf.n++;
  if (perf.n < 40) return;
  const avg = perf.acc / perf.n;
  perf.acc = 0; perf.n = 0;
  if (avg > 22) {
    perf.slow++;
    if (perf.slow >= 2 && qualityIdx < QUALITY_STEPS.length - 1 && now - perf.lastDrop > 2500) {
      qualityIdx++;
      perf.lastDrop = now;
      perf.slow = 0;
      qualityCap = QUALITY_STEPS[qualityIdx];
      setupCanvas();
    }
  } else if (avg < 18) {
    perf.slow = 0;
  }
}

function drawVisiblePreviews() {
  if (!previewNodes.length) return;
  if (game.state !== 'menu' && !nameModal) return;
  for (let i = 0; i < previewNodes.length; i++) {
    const cnv = previewNodes[i];
    if (!cnv.isConnected || !cnv.offsetParent) continue;
    drawPreview(cnv, cnv.dataset.skin, Number(cnv.dataset.level) || 1, game.time);
  }
}

function loop(now) {
  const rawMs = now - lastFrame;
  const dt = Math.min(0.045, Math.max(0, rawMs / 1000));
  lastFrame = now;
  noteFrameCost(rawMs, now);
  game.time += dt;

  if (game.state === 'playing') {
    updatePlaying(dt);
    snow.update(dt);
  } else if (game.state === 'menu') {
    updateFx(dt);
  }

  // На паузе и на экране конца забега кадр заморожен: не тратим CPU/GPU на перерисовку.
  // В меню сцена декоративная — перерисовываем не чаще ~30 fps.
  const frozen = game.state === 'paused' || game.state === 'over';
  const menuWait = game.state === 'menu' && !forceRedraw && lastDrawnState === 'menu' && (now - lastMenuDraw) < 31;
  if ((!frozen && !menuWait) || forceRedraw || lastDrawnState !== game.state) {
    drawFrame();
    lastDrawnState = game.state;
    if (game.state === 'menu') lastMenuDraw = now;
    forceRedraw = false;
  }

  // превью в меню: перерисовка не чаще, чем раз в 3 кадра (и только если что-то изменилось)
  if ((loopNo++ % 3) === 0) drawVisiblePreviews();
  requestAnimationFrame(loop);
}

/* ---------------- СТАРТ ---------------- */
renderStatic();
openMenu('home');
// Первый визит: просим придумать ник для рейтинга, пока не появится ник — в игру не пускаем
if (!profile.nick || nameProblem(profile.nick)) openNameModal('nick-first');
updateWallet();
updateHud();
requestAnimationFrame(loop);


