#!/usr/bin/env node
/**
 * Release Forecast sync (owner public Notion -> src/data/forecast.json).
 *
 * Pulls, directly from the owner's public Notion space through curl, and
 * curates the result strictly to the owner reference image:
 *  - 15 Upcoming Heroes = Morphling (2027-01-05) + the 14 CN limited heroes
 *    after Morphling (Weaver through Batrider) in reference order, with
 *    predicted Global release dates (+3 weeks per hero after Morphling
 *    2027-01-05) and predicted Soul Chest III dates (+6 months);
 *  - 10 upcoming Awakenings = Doomsday Envoy & Zeus (Morphling patch,
 *    2027-01-04) plus the 8 remaining owner-reference heroes in A->Z wave
 *    pairs (Lil' Deer, Storm Mage, Bone Monarch, Soul Guard, Gearwork, Troll,
 *    Gallant Assassin, Silver Sting); Little, Pudge (blue-pudge) and Phantom
 *    Assassin are excluded because their Awakenings are already live on
 *    Global;
 *  - the 5 unreleased post-Dagon Unique Gear items (Ghost Scepter,
 *    Desolator, Scythe of Vyse, Orchid Malevolence, Butterfly) and the 2
 *    unreleased Common Gear items (Faerie Fire, Yasha).
 *
 * Hero / gear artwork that is not already in public/images/heroes/ (or is
 * unreleased) is downloaded and cropped into public/images/forecast/.
 *
 * Usage:
 *   npm run sync:forecast            # fetch data + missing images
 *   node scripts/sync-forecast.mjs --force   # re-download all forecast images
 */
import { execFile } from 'node:child_process';
import { promises as fs } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const DATA_DIR = path.join(ROOT, 'src', 'data');
const IMAGES_DIR = path.join(ROOT, 'public', 'images');
const FORECAST_IMG_DIR = path.join(IMAGES_DIR, 'forecast');
const HERO_IMG_DIR = path.join(IMAGES_DIR, 'heroes');

const BASE_URL = 'https://tungtt96.notion.site';
const SPACE_ID = '13bfc716-df88-4f15-8d26-6ef2c417b314';
const USER_AGENT = 'curl/8.0';
const GAME = 'Crystal Legends Global';
const CONCURRENCY = 6;
const REQUEST_TIMEOUT_SEC = 45;
const REQUEST_GAP_MS = 60;
const FORCE = new Set(process.argv.slice(2)).has('--force');

const COLLECTIONS = {
  heroes: {
    collectionId: '37919b6f-d193-81e0-9987-000bb2d820e7',
    viewId: '37919b6f-d193-81b7-b77a-000c7d608e72',
  },
  equipmentTier1: {
    collectionId: '39d19b6f-d193-80c3-95ca-000be2dd2fdf',
    viewId: '39d19b6f-d193-800e-b622-000c8653223d',
  },
  equipmentTier2: {
    collectionId: 'dd119b6f-d193-83aa-8df1-87a2d8561b76',
    viewId: '22f19b6f-d193-821a-8f56-88e1a9474092',
  },
  schedule: {
    collectionId: '44119b6f-d193-81ff-a93c-000ba8a94608',
    viewId: '44119b6f-d193-8146-b251-000cfe27ac57',
  },
};

const HERO_CUTOFF_DATE = '2025-11-04';
const MORPHLING_GLOBAL_DATE = '2027-01-05';
const GLOBAL_CADENCE_DAYS = 21;
const SOUL_CHEST3_MONTHS = 6;
const EXPECTED_FUTURE_HEROES = 17;
const OWNER_REFERENCE_HERO_SLUGS = [
  'weaver',
  'abyss-lord',
  'swordmaster-kenshin-syu',
  'chen',
  'earth-spirit',
  'puppet-butcher-sbut',
  'jim',
  'gyrocopter',
  'naix',
  'phantom-assassin-reverse-blade-spa',
  'roshan',
  'visage',
  'legion-commander',
  'batrider',
];
const EXPECTED_FEATURED_AWAKENINGS = 2;
const EXPECTED_PENDING_AWAKENINGS = 8;
const EXPECTED_UNIQUE_GEAR = 5;
const EXPECTED_COMMON_GEAR = 2;

// Schedule slug -> canonical hero slug/name used by global-cutoff.mjs.
const FUTURE_HERO_CANONICAL = {
  weaver: { slug: 'weaver', name: 'Weaver' },
  'abyss-lord': { slug: 'abyss-lord', name: 'Abyss Lord' },
  'swordmaster-kenshin': { slug: 'swordmaster-kenshin-syu', name: 'Swordmaster Kenshin' },
  chen: { slug: 'chen', name: 'Chen' },
  'earth-spirit': { slug: 'earth-spirit', name: 'Earth Spirit' },
  'puppet-butcher': { slug: 'puppet-butcher-sbut', name: 'Puppet Butcher' },
  jim: { slug: 'jim', name: 'Jim' },
  gyrocopter: { slug: 'gyrocopter', name: 'Gyrocopter' },
  naix: { slug: 'naix', name: 'Naix' },
  'phantom-assassin-reverse-blade': {
    slug: 'phantom-assassin-reverse-blade-spa',
    name: 'Phantom Assassin Reverse Blade',
  },
  roshan: { slug: 'roshan', name: 'Roshan' },
  visage: { slug: 'visage', name: 'Visage' },
  'legion-commander': { slug: 'legion-commander', name: 'Legion Commander' },
  batrider: { slug: 'batrider', name: 'Batrider' },
  'flame-lizard': { slug: 'flame-lizard', name: 'Flame Lizard' },
  'lina-nirvana': { slug: 'lina-nirvana', name: 'Lina Nirvana' },
  'black-dragon': { slug: 'black-dragon', name: 'Black Dragon' },
};

// English proper names for the 9 unreleased gear items (matches sync-notion.mjs).
const EQUIPMENT_EN = {
  'Trượng U Hồn': 'Ghost Scepter',
  'Bóng Tối Hủy Diệt': 'Desolator',
  'Liềm Tà Ác': 'Scythe of Vyse',
  'Lan Oán Hận': 'Orchid Malevolence',
  'Cánh Bướm': 'Butterfly',
  'Giáp Đỏ Thẫm': 'Crimson Guard',
  'Lửa Tiên Linh': 'Faerie Fire',
  'Dạ Xoa': 'Yasha',
  'Ánh Sáng Trí Tuệ': 'Kaya',
};
const EXPECTED_POST_DAGON_GEAR = [
  'ghost-scepter',
  'desolator',
  'scythe-of-vyse',
  'orchid-malevolence',
  'butterfly',
];
const EXPECTED_UNRELEASED_COMMON_GEAR = ['faerie-fire', 'yasha'];

// Concise bilingual summaries taken from each item's Notion detail page.
const GEAR_SUMMARIES = {
  'ghost-scepter': {
    vi: 'Lần đầu máu dưới 40%, vào Dạng Hồn Ma 4 giây: miễn nhiễm sát thương vật lý nhưng chịu thêm 40% sát thương phép.',
    en: 'First time HP drops below 40%, enter Ghost Form for 4s: immune to physical damage but takes 40% more magic damage.',
  },
  desolator: {
    vi: 'Đòn đánh vật lý làm giảm 15% Giáp vật lý của mục tiêu (7.5% với Boss) trong 6 giây.',
    en: 'Physical attacks reduce the target’s Physical Armor by 15% (7.5% against Bosses) for 6s.',
  },
  'scythe-of-vyse': {
    vi: 'Sau 5 giây vào trận, biến một mục tiêu thành thú nhỏ và khiến nó Hoảng Sợ trong 4 giây (hồi chiêu 15 giây).',
    en: 'After 5s in battle, turns one target into a critter and fears it for 4s (15s cooldown).',
  },
  'orchid-malevolence': {
    vi: 'Sau 4 giây vào trận, làm tướng địch có Trí lực cao nhất bị Câm Lặng trong 4 giây (hồi chiêu 15 giây).',
    en: 'After 4s in battle, silences the enemy hero with the highest Intelligence for 4s (15s cooldown).',
  },
  butterfly: {
    vi: 'Sau 5 giây vào trận, bản thân và triệu hồi nhận +18 Tốc độ hành động và Tốc độ ra đòn trong 5 giây (hồi chiêu 12 giây).',
    en: 'After 5s in battle, grants the wearer and summons +18 Action Speed and Attack Speed for 5s (12s cooldown).',
  },
  'crimson-guard': {
    vi: 'Khi máu dưới 70% và chịu sát thương, che chắn 1000 + 2% Máu tối đa cho đồng đội xung quanh trước sát thương vật lý trong 7 giây (hồi chiêu 16 giây).',
    en: 'When below 70% HP and hit, shields nearby allies for 1000 + 2% Max HP against physical damage for 7s (16s cooldown).',
  },
  'faerie-fire': {
    vi: 'Lần đầu máu dưới 40%, nuốt Lửa Tiên Linh và hồi ngay 2500 + 12% Máu tối đa của người đeo.',
    en: 'First time HP drops below 40%, swallows Faerie Fire to instantly heal 2500 + 12% of the wearer’s Max HP.',
  },
  yasha: {
    vi: 'Khi vào trận nhận 6 điểm Tốc độ hành động và Tốc độ ra đòn đến hết trận.',
    en: 'On entering battle, gains 6 Action Speed and Attack Speed for the rest of the battle.',
  },
  kaya: {
    vi: 'Khi vào trận nhận Sức mạnh phép thuật bằng 20% Trí lực của mình trong 12 giây.',
    en: 'On entering battle, gains Magic Power equal to 20% of the wearer’s Intelligence for 12s.',
  },
};

// Vietnamese -> English Awakening item names (official "Tên tiếng Anh" when
// the Notion page provides one, otherwise the exact English equivalent).
const AWAKENING_EN = {
  'Rìu Xé Hồn': 'Soul Splitter Axe',
  'Phán Quyết Hỏa Viêm': 'Blazing Judgment',
  'Gậy Hồi Âm': 'Echo Staff',
  'Rìu Xẻ Núi': 'Mountain Splitter Axe',
  'Bất Hủ Vương Nhẫn': 'Immortal King’s Ring',
  'Đại Địa Chi Chùy': 'Earthshaker Hammer',
  'Trượng Chữa Lành Rừng Sâu': 'Deep Forest Healing Staff',
  'Vòng Trăng Bạc': 'Silver Moon Ring',
  'Liệt Ảnh Song Phong': 'Fierce Shadow Twin Blades',
  'Kính Ngục Ma Phong': 'Soul Prison Mirror',
  'Nanh Lửa': 'Flame Fang',
  'Thánh Trượng Trảm Thiên': 'Heaven-Slaying Holy Staff',
  'Quyền Năng Thần Sấm': 'Power of Thunder',
  'Gậy Phép Tà Niệm': 'Staff of Malevolence',
  'Đoản Đao Đau Đớn': 'Dagger of Pain',
  'Nỗi Đau Băng Giá': 'Frozen Pain',
  'Vuốt Ánh Kim': 'Golden Gleam Claw',
  'Thương Chiến Thần': 'War God Spear',
  'Sừng Ảnh Ma': 'Demon Shadow Horn',
  'Thương Hầu Vương': 'Monkey King Spear',
  'Khóa Trấn Hồn': 'Soul Suppressing Lock',
  'Trượng Trói Hồn': 'Soul Binding Staff',
  'Tinh Xoáy': 'Star Swirl',
  'Trượng Bí Dược': 'Mystic Potion Staff',
  'Cung Rắn Hoàng Kim': 'Golden Serpent Bow',
  'Kim Quan Bất Diệt': 'Immortal Golden Crown',
  'Khắc Tinh Pháp Sư': 'Mage Bane',
  'Pháp Trượng Vịt Đen': 'Black Duck Staff',
  'Lưỡi Dao Hải Thần': 'Sea God’s Blade',
  'Quyền Trượng Bất Hủ': 'Immortal Scepter',
  'Huỳnh Quang Trí Tuệ': 'Luminescent Wisdom',
  'Lưỡi Dao Vô Ngôn': 'Silent Blade',
  'Nét Bút Thần': 'Divine Brush',
  'Quyền Trượng Hoàng Kim': 'Golden Scepter',
  'Đao Chém Chiến Hạm': 'Warship Cleaver',
  'Trường Cung Du Hiệp': 'Ranger Longbow',
  'Lời Thì Thầm Cõi Chết': 'Whispers of the Dead',
  'Quạt Ráng Chiều': 'Sunset Fan',
  'Cung Lướt Gió': 'Windstride Bow',
  'Rìu Xẻ Đất': 'Earth Splitter Axe',
  'Cung Đại Bàng': 'Eagle Bow',
  'Tia Chớp': 'Lightning Bolt',
  'Súng Huyền Thoại': 'Legendary Gun',
  'Linh Năng Chiết Quang': 'Energy Refraction',
  'Ngân Sương Tài Quyết': 'Silver Frost Judgement',
  'Song Phủ Săn Đầu': 'Twin Headhunter Axes',
  'Mũi Khoan Lõi Nóng Chảy': 'Molten Core Drill',
  'Cánh Kịch Độc': 'Venomous Wings',
};

const FEATURED_AWAKENING_SLUGS = ['doomsday-envoy', 'zeus'];
const FEATURED_AWAKENING_DATE = '2027-01-04';
const LIVE_AWAKENING_GLOBAL_SLUGS = ['little', 'blue-pudge', 'phantom-assassin'];
const LIVE_AWAKENING_ALIASES = ['pudge'];
const OWNER_AWAKENING_PRIORITY = [
  'lil-deer',
  'storm-mage',
  'bone-monarch',
  'soul-guard',
  'gearwork',
  'troll',
  'gallant-assassin',
  'silver-sting',
];

const HERO_CROP = { w: 328, h: 526, x: 10, y: 6, srcW: 1123, srcH: 609 };
const EQUIP_CROP = { w: 415, h: 273, x: 245, y: 95, srcW: 802, srcH: 656 };
const GENERIC_IMAGE_TITLE = /^(?:image\.|img[_-]?\d)/i;

// ---------------------------------------------------------------------------
// Text helpers
// ---------------------------------------------------------------------------

const CJK_RE =
  /[\u3000-\u303f\u3040-\u30ff\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff\uff00-\uffef\uac00-\ud7af]+/g;

function stripCjk(input) {
  if (typeof input !== 'string') return '';
  let s = input;
  const endedWithCjk = /[\u3400-\u4dbf\u4e00-\u9fff\uff00-\uffef]\s*$/.test(s);
  s = s.replace(/｜/g, ' ').replace(/\u00a0/g, ' ').replace(CJK_RE, ' ');
  s = s.replace(/\s*\|\s*/g, ' ');
  s = s.replace(/(^|\s)[\u2160-\u217f]+(?=\s|$)/g, '$1');
  let prev;
  do {
    prev = s;
    s = s.replace(/\(\s*[-–—:|·•/,]*\s*\)/g, ' ');
    s = s.replace(/\[\s*[-–—:|·•/,]*\s*\]/g, ' ');
    s = s.replace(/(?:\s*[-–—:|·•/]\s*){2,}/g, (run) => {
      const chars = run.replace(/\s+/g, '');
      if (/[-–—]/.test(chars)) return ' - ';
      if (chars.includes('|') || chars.includes(':')) return ' | ';
      return ' ';
    });
    s = s.replace(/\s+/g, ' ');
  } while (s !== prev);
  s = s.replace(/^\s*[-–—|｜•·]+\s*/, '');
  s = s.replace(/\s*[-–—|｜•·]+\s*$/, '');
  s = s.replace(/\(\s+/g, '(').replace(/\s+\)/g, ')');
  s = s.replace(/\[\s+/g, '[').replace(/\s+\]/g, ']');
  s = s.replace(/\s+([,.;:!?])/g, '$1');
  s = s.replace(/([,;:])(?=[,;:])/g, '');
  s = s.replace(/\s{2,}/g, ' ').trim();
  if (endedWithCjk) {
    const trimmed = s
      .replace(/(?:\s+(?:là|và|của|với|cho|tại|trong|theo|gọi là|gồm|như))+$/i, '')
      .replace(/\s*[-–—|｜•·]+\s*$/, '')
      .trim();
    if (trimmed) s = trimmed;
  }
  return s;
}

function slugify(input) {
  return stripCjk(String(input || ''))
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function assertNoCjk(label, value) {
  const text = typeof value === 'string' ? value : JSON.stringify(value);
  if (CJK_RE.test(text)) throw new Error(`[CJK guard] ${label} still contains CJK characters`);
}

function addDays(iso, days) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || '');
  if (!match) throw new Error(`Invalid ISO date: ${iso}`);
  const date = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]) + days));
  return date.toISOString().slice(0, 10);
}

function addMonths(iso, months) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || '');
  if (!match) throw new Error(`Invalid ISO date: ${iso}`);
  const year = Number(match[1]);
  const monthIndex = Number(match[2]) - 1 + months;
  const day = Number(match[3]);
  const targetYear = year + Math.floor(monthIndex / 12);
  const targetMonth = ((monthIndex % 12) + 12) % 12;
  const lastDay = new Date(Date.UTC(targetYear, targetMonth + 1, 0)).getUTCDate();
  const date = new Date(Date.UTC(targetYear, targetMonth, Math.min(day, lastDay)));
  return date.toISOString().slice(0, 10);
}

// ---------------------------------------------------------------------------
// Notion transport (curl, Cloudflare-friendly)
// ---------------------------------------------------------------------------

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function curlPostJson(endpoint, body) {
  const args = [
    '-sS',
    '-m',
    String(REQUEST_TIMEOUT_SEC),
    '-A',
    USER_AGENT,
    '-X',
    'POST',
    `${BASE_URL}${endpoint}`,
    '-H',
    'Content-Type: application/json',
    '-H',
    'Accept: application/json',
    '--data-binary',
    JSON.stringify(body),
  ];
  const { stdout } = await execFileAsync('curl', args, { maxBuffer: 64 * 1024 * 1024 });
  let parsed;
  try {
    parsed = JSON.parse(stdout);
  } catch {
    throw new Error(`Non-JSON response from ${endpoint}: ${String(stdout).slice(0, 160)}`);
  }
  if (parsed && parsed.isNotionError) {
    throw new Error(`Notion error on ${endpoint}: ${parsed.name}: ${parsed.debugMessage || parsed.message}`);
  }
  return parsed;
}

async function withRetry(label, fn, attempts = 4) {
  let lastErr;
  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    try {
      return await fn();
    } catch (err) {
      lastErr = err;
      if (attempt < attempts) {
        await sleep(600 * attempt + Math.floor(Math.random() * 300));
      }
    }
  }
  throw new Error(`${label} failed after ${attempts} attempts: ${lastErr?.message}`);
}

async function queryCollection(collectionId, viewId, limit = 300) {
  const payload = {
    collection: { id: collectionId, spaceId: SPACE_ID },
    collectionView: { id: viewId, spaceId: SPACE_ID },
    loader: {
      type: 'reducer',
      reducers: { collection_group_results: { type: 'results', limit } },
      searchQuery: '',
      userTimeZone: 'Asia/Ho_Chi_Minh',
    },
  };
  return withRetry(`queryCollection ${collectionId}`, () =>
    curlPostJson('/api/v3/queryCollection?src=initial_load', payload),
  );
}

async function loadPageChunk(pageId) {
  const payload = {
    pageId,
    limit: 200,
    cursor: { stack: [] },
    chunkNumber: 0,
    verticalColumns: false,
  };
  return withRetry(`loadPageChunk ${pageId}`, () => curlPostJson('/api/v3/loadPageChunk', payload));
}

async function mapWithConcurrency(items, limit, worker) {
  const results = new Array(items.length);
  let nextIndex = 0;
  async function run() {
    while (nextIndex < items.length) {
      const current = nextIndex;
      nextIndex += 1;
      results[current] = await worker(items[current], current);
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, () => run()));
  return results;
}

// ---------------------------------------------------------------------------
// Notion record helpers
// ---------------------------------------------------------------------------

function unwrap(record) {
  if (!record) return undefined;
  const v = record.value;
  if (v && typeof v === 'object' && v.value && typeof v.value === 'object') return v.value;
  return v;
}

function richTextToPlain(richText) {
  if (!Array.isArray(richText)) return '';
  let out = '';
  for (const seg of richText) {
    if (typeof seg === 'string') out += seg;
    else if (Array.isArray(seg) && seg.length > 0 && typeof seg[0] === 'string') out += seg[0];
  }
  return out;
}

function extractDates(value, acc = []) {
  if (Array.isArray(value)) {
    for (const v of value) extractDates(v, acc);
  } else if (value && typeof value === 'object') {
    if (typeof value.start_date === 'string') acc.push(value);
    for (const v of Object.values(value)) extractDates(v, acc);
  }
  return acc;
}

function parseCollectionResponse(raw) {
  const recordMap = raw.recordMap || {};
  const blocks = recordMap.block || {};
  const group = raw.result?.reducerResults?.collection_group_results || {};
  const rows = (group.blockIds || []).map((id) => {
    const block = unwrap(blocks[id]);
    return { id, block, properties: block?.properties || {} };
  });
  return { rows, recordMap, blocks, hasMore: Boolean(group.hasMore) };
}

const ATTRIBUTE_MAP = [
  { key: 'strength', match: /Sức mạnh/i, emoji: '❤️' },
  { key: 'agility', match: /Mẫn/i, emoji: '💚' },
  { key: 'intelligence', match: /Trí/i, emoji: '💙' },
];

function parseAttribute(raw) {
  const value = stripCjk(raw || '');
  for (const attr of ATTRIBUTE_MAP) {
    if (attr.match.test(value) || (raw || '').includes(attr.emoji)) return attr.key;
  }
  return 'unknown';
}

function rowTitle(row) {
  return richTextToPlain(row.properties.title);
}

// ---------------------------------------------------------------------------
// Hero page parsing (awakening + images)
// ---------------------------------------------------------------------------

const AWAKENING_RE = /^(?:Thức\s*Tỉnh|Trang bị Thức Tỉnh|Kỹ năng Thức Tỉnh)/i;
const SKILL_HEADER_RE = /^Skill\s*\d+/i;
const LIST_TYPES = new Set(['bulleted_list', 'numbered_list']);
const HEADING_TYPES = new Set(['header', 'sub_header', 'sub_sub_header', 'heading_1', 'heading_2', 'heading_3']);

function extractAwakening(recordMap, pageId) {
  const blocks = recordMap?.block || {};
  const root = unwrap(blocks[pageId]);
  const content = Array.isArray(root?.content) ? root.content : [];
  const out = [];
  let inAwakening = false;
  const push = (kind, text) => {
    const clean = stripCjk(text);
    if (clean) out.push({ kind, text: clean });
  };
  const walkText = (rawText) => {
    for (const rawLine of String(rawText || '').split(/\r?\n/)) {
      const line = rawLine.trim();
      if (!line) continue;
      if (AWAKENING_RE.test(line)) {
        inAwakening = true;
        push('heading', line);
        continue;
      }
      if (SKILL_HEADER_RE.test(line)) {
        inAwakening = false;
        continue;
      }
      if (inAwakening) push('text', line);
    }
  };
  const walk = (blockId) => {
    const block = unwrap(blocks[blockId]);
    if (!block) return;
    const type = block.type;
    const text = richTextToPlain(block.properties?.title);
    if (HEADING_TYPES.has(type)) {
      if (AWAKENING_RE.test(text)) {
        inAwakening = true;
        push('heading', text);
      } else if (inAwakening) {
        push('heading', text);
      } else if (SKILL_HEADER_RE.test(text)) {
        inAwakening = false;
      }
      for (const child of block.content || []) walk(child);
      return;
    }
    if (LIST_TYPES.has(type)) {
      if (inAwakening) push('item', text);
      for (const child of block.content || []) walk(child);
      return;
    }
    if (['text', 'paragraph', 'quote', 'callout', 'toggle'].includes(type)) {
      walkText(text);
      for (const child of block.content || []) walk(child);
      return;
    }
    if (type === 'image' || type === 'divider') return;
    if (text && inAwakening) push('text', text);
    for (const child of block.content || []) walk(child);
  };
  for (const childId of content) walk(childId);
  return out;
}

function parseAwakeningItemName(awakening) {
  const heading = awakening.find((entry) => entry.kind === 'heading')?.text || '';
  let vi = heading
    .replace(/^(?:Kỹ\s*năng\s*Thức\s*Tỉnh|Trang\s*bị\s*Thức\s*Tỉnh|Thức\s*Tỉnh)\s*[-–—:|]?\s*/i, '')
    .replace(/\(\s*Lv\.?\s*25\s*\)/gi, '')
    .trim();
  vi = vi.replace(/\s*[-–—:|]\s*$/, '').trim();
  const wrapped = /^\(([^()]+)\)$/.exec(vi);
  if (wrapped) vi = wrapped[1].trim();
  return vi;
}

function extractImageBlocks(recordMap, pageId) {
  const blocks = recordMap?.block || {};
  const pick = (blockId) => {
    const block = unwrap(blocks[blockId]);
    if (!block || block.type !== 'image') return null;
    const title = block.properties?.title?.[0]?.[0] || '';
    const src = block.properties?.source?.[0]?.[0] || block.format?.display_source || '';
    if (!src) return null;
    return { id: blockId, title, src };
  };
  const ordered = [];
  const seen = new Set();
  const walk = (blockId) => {
    if (seen.has(blockId)) return;
    seen.add(blockId);
    const block = unwrap(blocks[blockId]);
    if (!block) return;
    const image = pick(blockId);
    if (image) ordered.push(image);
    for (const child of block.content || []) walk(child);
  };
  const root = unwrap(blocks[pageId]);
  if (root && Array.isArray(root.content)) {
    for (const child of root.content) walk(child);
  }
  if (ordered.length > 0) return ordered;
  for (const blockId of Object.keys(blocks)) {
    const image = pick(blockId);
    if (image && !ordered.some((item) => item.id === image.id)) ordered.push(image);
  }
  return ordered;
}

function chooseHeroImage(images) {
  if (images.length === 0) return null;
  return images.find((img) => !GENERIC_IMAGE_TITLE.test(img.title || '')) || images[0];
}

// ---------------------------------------------------------------------------
// Image download + crop (curl + macOS sips)
// ---------------------------------------------------------------------------

async function exists(file) {
  try {
    const stat = await fs.stat(file);
    return stat.isFile() && stat.size > 1500;
  } catch {
    return false;
  }
}

async function downloadToFile(url, outPath) {
  await withRetry(`download ${path.basename(outPath)}`, async () => {
    await execFileAsync('curl', ['-sSL', '--fail', '-m', '90', '-A', USER_AGENT, '-o', outPath, url], {
      maxBuffer: 1024 * 1024,
    });
    const stat = await fs.stat(outPath).catch(() => null);
    if (!stat || stat.size < 2000) throw new Error('empty image response');
  });
}

async function imageSize(file) {
  const { stdout } = await execFileAsync('sips', ['-g', 'pixelWidth', '-g', 'pixelHeight', file]);
  return {
    w: Number(/pixelWidth:\s*(\d+)/.exec(stdout)?.[1]),
    h: Number(/pixelHeight:\s*(\d+)/.exec(stdout)?.[1]),
  };
}

async function convertImage(input, output, crop) {
  const args = ['-s', 'format', 'jpeg', '-s', 'formatOptions', '86'];
  if (crop) {
    args.push('-c', String(crop.h), String(crop.w), '--cropOffset', String(crop.y), String(crop.x));
  } else {
    args.push('-Z', '720');
  }
  args.push(input, '--out', output);
  await execFileAsync('sips', args);
  const stat = await fs.stat(output).catch(() => null);
  if (!stat || stat.size < 1500) throw new Error(`sips produced an empty file for ${path.basename(output)}`);
}

async function fetchPageArt({ recordMap, pageId, outFile, kind, tempDir }) {
  const images = extractImageBlocks(recordMap, pageId);
  if (images.length === 0) return { ok: false, reason: 'no image block' };
  const chosen = kind === 'hero' ? chooseHeroImage(images) : images[0];
  if (!chosen) return { ok: false, reason: 'no usable image' };
  const rawFile = path.join(tempDir, `${path.basename(outFile)}.raw`);
  const url = `${BASE_URL}/image/${encodeURIComponent(chosen.src)}?table=block&id=${chosen.id}&cache=v2`;
  await downloadToFile(url, rawFile);
  const { w, h } = await imageSize(rawFile);
  let crop = null;
  if (kind === 'hero') {
    if (w === HERO_CROP.srcW && h === HERO_CROP.srcH) crop = HERO_CROP;
    else if (w / h > 1.2) {
      crop = {
        w: Math.round((w * HERO_CROP.w) / HERO_CROP.srcW),
        h: Math.round((h * HERO_CROP.h) / HERO_CROP.srcH),
        x: Math.round((w * HERO_CROP.x) / HERO_CROP.srcW),
        y: Math.round((h * HERO_CROP.y) / HERO_CROP.srcH),
      };
    }
  } else if (kind === 'equipment') {
    if (w === EQUIP_CROP.srcW && h === EQUIP_CROP.srcH) crop = EQUIP_CROP;
    else if (w / h > 1.05) {
      crop = {
        w: Math.round((w * EQUIP_CROP.w) / EQUIP_CROP.srcW),
        h: Math.round((h * EQUIP_CROP.h) / EQUIP_CROP.srcH),
        x: Math.round((w * EQUIP_CROP.x) / EQUIP_CROP.srcW),
        y: Math.round((h * EQUIP_CROP.y) / EQUIP_CROP.srcH),
      };
    }
  }
  await convertImage(rawFile, outFile, crop);
  await fs.rm(rawFile, { force: true });
  return { ok: true };
}

// ---------------------------------------------------------------------------
// Build forecast datasets
// ---------------------------------------------------------------------------

async function fetchFutureHeroes() {
  const { collectionId, viewId } = COLLECTIONS.schedule;
  const raw = await queryCollection(collectionId, viewId);
  const { rows, hasMore } = parseCollectionResponse(raw);
  if (hasMore) throw new Error('Schedule collection returned hasMore=true');
  const futureRows = rows
    .map((row) => {
      const dates = extractDates(row.properties[';kFi']);
      const limit = dates[0] || {};
      return {
        id: row.id,
        name: stripCjk(rowTitle(row)),
        attribute: parseAttribute(richTextToPlain(row.properties[';QtA'])),
        cnStart: limit.start_date || '',
        cnEnd: limit.end_date || '',
      };
    })
    .filter((row) => row.cnStart > HERO_CUTOFF_DATE)
    .sort((a, b) => a.cnStart.localeCompare(b.cnStart));
  if (futureRows.length !== EXPECTED_FUTURE_HEROES) {
    throw new Error(`Expected ${EXPECTED_FUTURE_HEROES} future CN heroes, found ${futureRows.length}`);
  }
  return futureRows;
}

async function fetchHeroesRoster() {
  const { collectionId, viewId } = COLLECTIONS.heroes;
  const raw = await queryCollection(collectionId, viewId);
  const { rows, hasMore } = parseCollectionResponse(raw);
  if (hasMore) throw new Error('Heroes collection returned hasMore=true');
  return rows.map((row, index) => {
    const name = stripCjk(rowTitle(row));
    return {
      id: row.id,
      index,
      name,
      attribute: parseAttribute(richTextToPlain(row.properties['pi>e'])),
      slug: slugify(name) || `hero-${index + 1}`,
    };
  });
}

async function fetchEquipmentRows() {
  const configs = [
    { key: 'equipmentTier1', tier: 1, expected: 13 },
    { key: 'equipmentTier2', tier: 2, expected: 8 },
  ];
  const rows = [];
  for (const config of configs) {
    const { collectionId, viewId } = COLLECTIONS[config.key];
    const raw = await queryCollection(collectionId, viewId);
    const parsed = parseCollectionResponse(raw);
    if (parsed.hasMore) throw new Error(`Equipment tier ${config.tier} returned hasMore=true`);
    if (parsed.rows.length !== config.expected) {
      throw new Error(`Expected ${config.expected} tier-${config.tier} equipment rows, found ${parsed.rows.length}`);
    }
    for (const row of parsed.rows) {
      rows.push({ row, tier: config.tier });
    }
  }
  return rows;
}

async function main() {
  const startedAt = Date.now();
  await fs.mkdir(FORECAST_IMG_DIR, { recursive: true });
  const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'crystal-legends-forecast-'));

  console.log('Fetching Notion collections (schedule, heroes, gear)...');
  const [futureRows, roster, equipmentRows, scheduleFile] = await Promise.all([
    fetchFutureHeroes(),
    fetchHeroesRoster(),
    fetchEquipmentRows(),
    fs
      .readFile(path.join(DATA_DIR, 'schedule.json'), 'utf8')
      .then((text) => JSON.parse(text))
      .catch(() => ({ entries: [], meta: {} })),
  ]);

  // Resolve canonical future hero slugs against the roster.
  const rosterBySlug = new Map(roster.map((hero) => [hero.slug, hero]));
  const scheduleSlug = (row) => slugify(row.name.split(' - ').pop() || row.name);
  const futureHeroMetaAll = futureRows.map((row, index) => {
    const baseSlug = scheduleSlug(row);
    const canonical = FUTURE_HERO_CANONICAL[baseSlug];
    if (!canonical) throw new Error(`Unmapped future CN hero: ${row.name}`);
    const hero = rosterBySlug.get(canonical.slug);
    if (!hero) throw new Error(`Future hero missing from heroes collection: ${canonical.slug}`);
    const globalReleaseDate = addDays(MORPHLING_GLOBAL_DATE, GLOBAL_CADENCE_DAYS * (index + 1));
    return {
      slug: canonical.slug,
      name: canonical.name,
      attribute: row.attribute !== 'unknown' ? row.attribute : hero.attribute,
      cnOrder: index + 1,
      globalOrder: 40 + index,
      globalReleaseDate,
      soulChest3Date: addMonths(globalReleaseDate, SOUL_CHEST3_MONTHS),
      image: `images/forecast/${canonical.slug}.jpg`,
      rawHeroId: hero.id,
      cnStart: row.cnStart,
    };
  });
  const futureHeroMeta = OWNER_REFERENCE_HERO_SLUGS.map((slug) =>
    futureHeroMetaAll.find((hero) => hero.slug === slug),
  );
  if (
    futureHeroMeta.some((hero) => !hero) ||
    JSON.stringify(futureHeroMeta.map((hero) => hero.slug)) !==
      JSON.stringify(OWNER_REFERENCE_HERO_SLUGS)
  ) {
    throw new Error(
      `Owner reference hero sequence mismatch: ${futureHeroMetaAll.map((hero) => hero.slug).join(', ')}`,
    );
  }

  // Load every hero page once: parse Awakening data and keep page data only
  // for the 14 future hero portraits we need to download.
  console.log(`Fetching ${roster.length} hero detail pages (Awakening + future portraits)...`);
  let heroDone = 0;
  const futureIdSet = new Set(futureHeroMeta.map((hero) => hero.rawHeroId));
  const futurePageByHeroId = new Map();
  const awakeningFailures = [];
  const awakeningHeroes = [];
  await mapWithConcurrency(roster, CONCURRENCY, async (hero) => {
    const page = await loadPageChunk(hero.id);
    await sleep(REQUEST_GAP_MS);
    heroDone += 1;
    if (heroDone % 25 === 0 || heroDone === roster.length) {
      console.log(`  hero pages ${heroDone}/${roster.length}`);
    }
    if (futureIdSet.has(hero.id)) futurePageByHeroId.set(hero.id, page);
    try {
      const awakening = extractAwakening(page.recordMap, hero.id);
      if (awakening.length === 0) return;
      const viName = parseAwakeningItemName(awakening);
      const enName = AWAKENING_EN[viName];
      if (!enName) {
        awakeningFailures.push(`${hero.slug}: missing English name for "${viName}"`);
        return;
      }
      const existingImage = path.join(HERO_IMG_DIR, `${hero.slug}.jpg`);
      const hasExistingImage = await exists(existingImage);
      awakeningHeroes.push({
        order: hero.index,
        slug: hero.slug,
        name: hero.name,
        attribute: hero.attribute,
        image: hasExistingImage ? `images/heroes/${hero.slug}.jpg` : `images/forecast/${hero.slug}.jpg`,
        awakeningName: { vi: viName, en: enName },
      });
    } catch (err) {
      awakeningFailures.push(`${hero.slug}: ${err.message}`);
    }
  });
  if (awakeningFailures.length > 0) {
    throw new Error(`Awakening parse failures:\n${awakeningFailures.join('\n')}`);
  }
  awakeningHeroes.sort((a, b) => a.order - b.order);

  const featuredAwakenings = FEATURED_AWAKENING_SLUGS.map((slug) => {
    const entry = awakeningHeroes.find((item) => item.slug === slug);
    if (!entry) throw new Error(`Featured awakening missing from Notion: ${slug}`);
    return {
      slug: entry.slug,
      name: entry.name,
      attribute: entry.attribute,
      image: entry.image,
      awakeningName: entry.awakeningName,
      releaseDate: FEATURED_AWAKENING_DATE,
      globalHero: true,
      featured: true,
    };
  });
  const excludedGlobalAwakenings = new Set([...LIVE_AWAKENING_GLOBAL_SLUGS, ...FEATURED_AWAKENING_SLUGS]);
  const pendingAwakenings = awakeningHeroes
    .filter(
      (item) =>
        !excludedGlobalAwakenings.has(item.slug) && OWNER_AWAKENING_PRIORITY.includes(item.slug),
    )
    .sort((a, b) => {
      const aIndex = OWNER_AWAKENING_PRIORITY.indexOf(a.slug);
      const bIndex = OWNER_AWAKENING_PRIORITY.indexOf(b.slug);
      if (aIndex !== -1 || bIndex !== -1) {
        if (aIndex === -1) return 1;
        if (bIndex === -1) return -1;
        return aIndex - bIndex;
      }
      return 0;
    })
    .map((item) => ({
      slug: item.slug,
      name: item.name,
      attribute: item.attribute,
      image: item.image,
      awakeningName: item.awakeningName,
      globalHero: true,
      status: 'cn-awakened',
    }));
  if (featuredAwakenings.length !== EXPECTED_FEATURED_AWAKENINGS) {
    throw new Error(`Expected ${EXPECTED_FEATURED_AWAKENINGS} featured awakenings`);
  }
  if (pendingAwakenings.length !== EXPECTED_PENDING_AWAKENINGS) {
    throw new Error(
      `Expected ${EXPECTED_PENDING_AWAKENINGS} pending CN awakenings, found ${pendingAwakenings.length}`,
    );
  }
  if (
    JSON.stringify(pendingAwakenings.map((item) => item.slug)) !==
    JSON.stringify(OWNER_AWAKENING_PRIORITY)
  ) {
    throw new Error(
      `Unexpected pending awakening order/slugs: ${pendingAwakenings.map((item) => item.slug).join(', ')}`,
    );
  }

  // Equipment: the 5 post-Dagon Tier-1 items + 2 unreleased Common Gear items.
  console.log('Fetching equipment detail pages...');
  const gearCandidateRows = equipmentRows.filter(({ row, tier }) => {
    const rawName = stripCjk(rowTitle(row));
    const name = rawName.split(/\s+[-–—]\s+/).map((part) => part.trim()).filter(Boolean).pop();
    return Boolean(EQUIPMENT_EN[name]) && (tier === 1 || tier === 2);
  });
  const gearPages = await mapWithConcurrency(gearCandidateRows, CONCURRENCY, async ({ row }) => {
    const page = await loadPageChunk(row.id);
    await sleep(REQUEST_GAP_MS);
    return page;
  });
  const upcomingGearAll = gearCandidateRows.map(({ row, tier }, index) => {
    const rawName = stripCjk(rowTitle(row));
    const viName = rawName.split(/\s+[-–—]\s+/).map((part) => part.trim()).filter(Boolean).pop();
    const name = EQUIPMENT_EN[viName];
    if (!name) throw new Error(`Unmapped equipment item: ${viName}`);
    const slug = slugify(name);
    const summary = GEAR_SUMMARIES[slug];
    if (!summary) throw new Error(`Missing summary for gear: ${slug}`);
    return {
      slug,
      name,
      nameEn: name,
      category: tier === 1 ? 'unique' : 'common',
      tier,
      image: `images/forecast/${slug}.jpg`,
      summary,
      status: 'unreleased',
      sourceId: row.id,
      page: gearPages[index],
    };
  });
  const ownerGearSlugs = [...EXPECTED_POST_DAGON_GEAR, ...EXPECTED_UNRELEASED_COMMON_GEAR];
  const upcomingGear = ownerGearSlugs.map((slug) =>
    upcomingGearAll.find((item) => item.slug === slug),
  );
  if (
    upcomingGear.some((item) => !item) ||
    JSON.stringify(upcomingGear.map((item) => item.slug)) !== JSON.stringify(ownerGearSlugs)
  ) {
    throw new Error(
      `Owner reference gear sequence mismatch: ${upcomingGearAll.map((item) => item.slug).join(', ')}`,
    );
  }
  const uniqueGear = upcomingGear.filter((item) => item.category === 'unique');
  const commonGear = upcomingGear.filter((item) => item.category === 'common');
  if (uniqueGear.length !== EXPECTED_UNIQUE_GEAR) {
    throw new Error(`Expected ${EXPECTED_UNIQUE_GEAR} post-Dagon Unique Gear items, found ${uniqueGear.length}`);
  }
  if (commonGear.length !== EXPECTED_COMMON_GEAR) {
    throw new Error(`Expected ${EXPECTED_COMMON_GEAR} unreleased Common Gear items, found ${commonGear.length}`);
  }
  if (
    JSON.stringify(uniqueGear.map((item) => item.slug)) !== JSON.stringify(EXPECTED_POST_DAGON_GEAR) ||
    JSON.stringify(commonGear.map((item) => item.slug)) !== JSON.stringify(EXPECTED_UNRELEASED_COMMON_GEAR)
  ) {
    throw new Error(
      `Unexpected gear order/slugs: ${upcomingGear.map((item) => `${item.category}:${item.slug}`).join(', ')}`,
    );
  }

  // Download forecast artwork that is not already in public/images/heroes/.
  console.log('Downloading forecast artwork into public/images/forecast/...');
  const futureHeroIds = new Map(futureHeroMeta.map((hero) => [hero.slug, hero.rawHeroId]));
  for (const hero of futureHeroMeta) {
    const outFile = path.join(FORECAST_IMG_DIR, `${hero.slug}.jpg`);
    if (!FORCE && (await exists(outFile))) continue;
    const page = futurePageByHeroId.get(futureHeroIds.get(hero.slug));
    if (!page) throw new Error(`Missing cached page for future hero ${hero.slug}`);
    const result = await fetchPageArt({
      recordMap: page.recordMap,
      pageId: hero.rawHeroId,
      outFile,
      kind: 'hero',
      tempDir,
    });
    if (!result.ok) throw new Error(`Hero portrait failed for ${hero.slug}: ${result.reason}`);
  }
  for (const item of upcomingGear) {
    const outFile = path.join(FORECAST_IMG_DIR, `${item.slug}.jpg`);
    if (!FORCE && (await exists(outFile))) continue;
    const result = await fetchPageArt({
      recordMap: item.page.recordMap,
      pageId: item.sourceId,
      outFile,
      kind: 'equipment',
      tempDir,
    });
    if (!result.ok) throw new Error(`Gear art failed for ${item.slug}: ${result.reason}`);
  }

  // Next cycle: first upcoming hero, next estimated Soul Chest III entry from
  // the synced Global schedule, the spoiled awakening pair and all forecast gear.
  const nextChestEntry = (scheduleFile.entries || [])
    .filter((entry) => entry.globalChest3Status === 'upcoming' && entry.globalChest3Date)
    .sort((a, b) => a.globalChest3Date.localeCompare(b.globalChest3Date))[0];
  if (!nextChestEntry) throw new Error('No upcoming Soul Chest III entry found in schedule.json');
  const nextHero = futureHeroMeta[0];

  const forecast = {
    meta: {
      game: GAME,
      source: `${BASE_URL}/`,
      spaceId: SPACE_ID,
      syncedAt: new Date().toISOString(),
      asOf: scheduleFile.meta?.globalAsOf || '',
      heroCutoffDate: HERO_CUTOFF_DATE,
      morphlingGlobalDate: MORPHLING_GLOBAL_DATE,
      globalCadenceDays: GLOBAL_CADENCE_DAYS,
      soulChest3Months: SOUL_CHEST3_MONTHS,
      counts: {
        upcomingHeroes: futureHeroMeta.length,
        featuredAwakenings: featuredAwakenings.length,
        pendingAwakenings: pendingAwakenings.length,
        gearUnique: uniqueGear.length,
        gearCommon: commonGear.length,
        gearTotal: upcomingGear.length,
      },
    },
    nextCycle: {
      hero: {
        slug: nextHero.slug,
        name: nextHero.name,
        attribute: nextHero.attribute,
        image: nextHero.image,
        date: nextHero.globalReleaseDate,
        soulChest3Date: nextHero.soulChest3Date,
      },
      soulChest3: {
        slug: nextChestEntry.slug,
        name: nextChestEntry.name,
        image: nextChestEntry.heroSlug ? `images/heroes/${nextChestEntry.heroSlug}.jpg` : '',
        date: nextChestEntry.globalChest3Date,
        confirmed: Boolean(nextChestEntry.globalChest3DateConfirmed),
      },
      awakenings: {
        date: FEATURED_AWAKENING_DATE,
        slugs: featuredAwakenings.map((item) => item.slug),
        names: featuredAwakenings.map((item) => item.name),
      },
      gear: {
        slugs: upcomingGear.map((item) => item.slug),
        uniqueSlugs: uniqueGear.map((item) => item.slug),
        commonSlugs: commonGear.map((item) => item.slug),
      },
    },
    upcomingHeroes: futureHeroMeta.map((hero) => ({
      slug: hero.slug,
      name: hero.name,
      attribute: hero.attribute,
      image: hero.image,
      cnOrder: hero.cnOrder,
      globalOrder: hero.globalOrder,
      globalReleaseDate: hero.globalReleaseDate,
      soulChest3Date: hero.soulChest3Date,
      globalReleaseConfirmed: false,
      soulChest3Confirmed: false,
      status: 'upcoming',
    })),
    awakenings: {
      featured: featuredAwakenings,
      pending: pendingAwakenings,
      excludedGlobal: [...LIVE_AWAKENING_GLOBAL_SLUGS, ...LIVE_AWAKENING_ALIASES],
    },
    upcomingGear: upcomingGear.map((item) => ({
      slug: item.slug,
      name: item.name,
      nameEn: item.nameEn,
      category: item.category,
      tier: item.tier,
      image: item.image,
      summary: item.summary,
      status: item.status,
    })),
  };

  assertNoCjk('forecast.json', forecast);
  const outPath = path.join(DATA_DIR, 'forecast.json');
  const text = `${JSON.stringify(forecast, null, 2)}\n`;
  await fs.writeFile(outPath, text, 'utf8');
  await fs.rm(tempDir, { recursive: true, force: true });

  console.log('\nForecast sync summary:');
  console.log(`  Upcoming heroes:    ${forecast.upcomingHeroes.length} (${forecast.upcomingHeroes[0].name} -> ${forecast.upcomingHeroes[forecast.upcomingHeroes.length - 1].name})`);
  console.log(`  Featured awakenings:${' '}${featuredAwakenings.length} (${featuredAwakenings.map((item) => item.name).join(', ')}) at ${FEATURED_AWAKENING_DATE}`);
  console.log(`  Pending awakenings: ${pendingAwakenings.length} (owner reference; Little & Pudge excluded — live on Global)`);
  console.log(`  Upcoming gear:      ${upcomingGear.length} (${uniqueGear.length} Unique + ${commonGear.length} Common)`);
  console.log(`  Next Cycle:         ${nextHero.name} ${nextHero.globalReleaseDate} · Soul Chest III ${nextChestEntry.name} ${nextChestEntry.globalChest3Date}`);
  console.log(`  Wrote src/data/forecast.json (${(Buffer.byteLength(text, 'utf8') / 1024).toFixed(1)} KB)`);
  console.log(`  Elapsed:            ${((Date.now() - startedAt) / 1000).toFixed(1)}s`);
}

main().catch((err) => {
  console.error('\nForecast sync failed:', err?.stack || err);
  process.exit(1);
});
