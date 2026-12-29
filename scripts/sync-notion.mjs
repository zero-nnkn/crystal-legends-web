#!/usr/bin/env node
/**
 * Crystal Legends Global - one-off Notion snapshot sync.
 *
 * Pulls the owner's public Notion collections (heroes + skills, mythic
 * equipment, release schedule), strips every CJK character, applies the
 * Global cutoff (12 gear items: 7 Unique + 5 released Common Gear; Faerie
 * Fire, Yasha and Kaya stay excluded), fills the bilingual English /
 * Vietnamese fields and writes static JSON files into src/data/.
 *
 * Usage:
 *   npm run sync                 # full fresh fetch
 *   npm run sync -- --reset-bosses
 *   npm run sync -- --keep-bosses   # default: existing bosses.json is kept
 *
 * The public Notion edge sits behind Cloudflare; requests are made through
 * `curl` with `User-Agent: curl/8.0` (plain Node fetch gets blocked).
 */
import { execFile } from 'node:child_process';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { BOSSES_SEED } from './bosses-seed.mjs';
import {
  CUTOFF_META,
  NEXT_PATCH_AWAKENING_SLUGS,
  NEXT_WEEK_HERO_SLUGS,
  applyGlobalCutoff,
} from './global-cutoff.mjs';
import { localizeData } from './i18n-translate.mjs';

const execFileAsync = promisify(execFile);

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const DATA_DIR = path.join(ROOT, 'src', 'data');

const BASE_URL = 'https://tungtt96.notion.site';
const SPACE_ID = '13bfc716-df88-4f15-8d26-6ef2c417b314';
const USER_AGENT = 'curl/8.0';
const GAME = 'Crystal Legends Global';
const STANDARD = 'Orange+2 (O2) Full Gear';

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

const EXPECTED_COUNTS = {
  heroes: 132,
  equipmentTier1: 13,
  equipmentTier2: 8,
  schedule: 56,
};

const CONCURRENCY = 5;
const REQUEST_TIMEOUT_SEC = 45;
// Politeness delay between detail-page requests per worker (ms).
const REQUEST_GAP_MS = 90;

// ---------------------------------------------------------------------------
// Text cleaning: zero CJK + stray separators
// ---------------------------------------------------------------------------

// CJK ideographs, CJK punctuation, kana, hangul, full-width forms.
const CJK_RE =
  /[\u3000-\u303f\u3040-\u30ff\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff\uff00-\uffef\uac00-\ud7af]+/g;
const CJK_TAIL_CONNECTORS =
  /(?:\s+(?:là|và|của|với|cho|tại|trong|theo|gọi là|gồm|như))+$/i;

/**
 * Strip all CJK characters and tidy leftover leading/trailing/doubled
 * separators such as " - ", " | ", "｜", "·" that used to sit next to a
 * Chinese name. Parentheses that only held Chinese text are removed too.
 */
export function stripCjk(input) {
  if (typeof input !== 'string') return '';
  let s = input;
  const endedWithCjk = /[\u3400-\u4dbf\u4e00-\u9fff\uff00-\uffef]\s*$/.test(s);
  s = s.replace(/｜/g, ' ').replace(/\u00a0/g, ' ');
  s = s.replace(CJK_RE, ' ');
  // A surviving vertical bar came from a "Chinese term | Vietnamese term" pair
  // whose Chinese side was just removed -> drop it.
  s = s.replace(/\s*\|\s*/g, ' ');
  // Orphan Roman numerals left next to a removed Chinese name, e.g. "反伤Ⅱ".
  s = s.replace(/(^|\s)[\u2160-\u217f]+(?=\s|$)/g, '$1');
  // Parentheses/brackets that only contained Chinese text or separators.
  let prev;
  do {
    prev = s;
    s = s.replace(/\(\s*[-–—:|·•/,]*\s*\)/g, ' ');
    s = s.replace(/\[\s*[-–—:|·•/,]*\s*\]/g, ' ');
    // Runs of separators separated by whitespace, e.g. " - | " left behind by
    // a removed Chinese segment -> collapse to one dash (or a space).
    s = s.replace(/(?:\s*[-–—:|·•/]\s*){2,}/g, (run) => {
      const chars = run.replace(/\s+/g, '');
      if (/[-–—]/.test(chars)) return ' - ';
      if (chars.includes('|') || chars.includes(':')) return ' | ';
      return ' ';
    });
    s = s.replace(/\s+/g, ' ');
  } while (s !== prev);
  // Leading/trailing stray separators ("-", "|", "｜", dashes, bullets) only.
  s = s.replace(/^\s*[-–—|｜•·]+\s*/, '');
  s = s.replace(/\s*[-–—|｜•·]+\s*$/, '');
  s = s.replace(/\(\s+/g, '(').replace(/\s+\)/g, ')');
  s = s.replace(/\[\s+/g, '[').replace(/\s+\]/g, ']');
  s = s.replace(/\s+([,.;:!?])/g, '$1');
  s = s.replace(/([,;:])(?=[,;:])/g, '');
  s = s.replace(/\s{2,}/g, ' ').trim();
  if (endedWithCjk) {
    const trimmed = s.replace(CJK_TAIL_CONNECTORS, '').replace(/\s*[-–—|｜•·]+\s*$/, '').trim();
    if (trimmed) s = trimmed;
  }
  return s;
}

export function stripCjkDeep(value) {
  if (typeof value === 'string') return stripCjk(value);
  if (Array.isArray(value)) return value.map((v) => stripCjkDeep(v));
  if (value && typeof value === 'object') {
    const out = {};
    for (const [k, v] of Object.entries(value)) out[k] = stripCjkDeep(v);
    return out;
  }
  return value;
}

export function slugify(input) {
  return stripCjk(String(input || ''))
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function assertNoCjk(label, value) {
  const text = typeof value === 'string' ? value : JSON.stringify(value);
  const hits = text.match(CJK_RE);
  if (hits && hits.length > 0) {
    const sample = [...new Set(hits)].slice(0, 10).join(' ');
    throw new Error(`[CJK guard] ${label} still contains CJK characters: ${sample}`);
  }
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
    if (typeof seg === 'string') {
      out += seg;
    } else if (Array.isArray(seg) && seg.length > 0 && typeof seg[0] === 'string') {
      out += seg[0];
    }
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

function blockPlainText(block) {
  return richTextToPlain(block?.properties?.title);
}

// ---------------------------------------------------------------------------
// curl transport (Cloudflare-friendly)
// ---------------------------------------------------------------------------

async function curlPostJson(endpoint, body) {
  const url = `${BASE_URL}${endpoint}`;
  const args = [
    '-sS',
    '-m',
    String(REQUEST_TIMEOUT_SEC),
    '-A',
    USER_AGENT,
    '-X',
    'POST',
    url,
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
    throw new Error(`Non-JSON response from ${endpoint}: ${String(stdout).slice(0, 200)}`);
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
        const waitMs = 600 * attempt + Math.floor(Math.random() * 300);
        console.warn(`  ! ${label} failed (attempt ${attempt}/${attempts}): ${err.message}. Retrying in ${waitMs}ms`);
        await sleep(waitMs);
      }
    }
  }
  throw new Error(`${label} failed after ${attempts} attempts: ${lastErr?.message}`);
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function queryCollection(collectionId, viewId, limit = 300) {
  const payload = {
    collection: { id: collectionId, spaceId: SPACE_ID },
    collectionView: { id: viewId, spaceId: SPACE_ID },
    loader: {
      type: 'reducer',
      reducers: {
        collection_group_results: { type: 'results', limit },
      },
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
  const runners = Array.from({ length: Math.min(limit, items.length) }, () => run());
  await Promise.all(runners);
  return results;
}

// ---------------------------------------------------------------------------
// Collection row parsing
// ---------------------------------------------------------------------------

function parseCollectionResponse(raw) {
  const recordMap = raw.recordMap || {};
  const blocks = recordMap.block || {};
  const group = raw.result?.reducerResults?.collection_group_results || {};
  const ids = group.blockIds || [];
  const rows = ids.map((id) => {
    const block = unwrap(blocks[id]);
    return { id, block, properties: block?.properties || {} };
  });
  return { rows, recordMap, blocks, hasMore: Boolean(group.hasMore) };
}

const ATTRIBUTE_MAP = [
  { key: 'strength', match: /Sức mạnh/i, emoji: '❤️' },
  { key: 'agility', match: /Mẫn tiệp/i, emoji: '💚' },
  { key: 'intelligence', match: /Trí lực/i, emoji: '💙' },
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
// Hero skill page parsing
// ---------------------------------------------------------------------------

const SKILL_HEADER_RE = /^Skill\s*(\d+)\s*(?:\(([^)]*)\))?\s*[-–—:|]?\s*(.*)$/i;
const UPGRADE_MARKER_RE = /^(?:nâng cấp|hiệu ứng nâng cấp|upgrade(?: effects?)?)\s*:?\s*$/i;
const AWAKENING_RE = /^(?:Thức\s*Tỉnh|Trang bị Thức Tỉnh|Kỹ năng Thức Tỉnh)/i;

const LIST_TYPES = new Set(['bulleted_list', 'numbered_list']);
const HEADING_TYPES = new Set(['header', 'sub_header', 'sub_sub_header', 'heading_1', 'heading_2', 'heading_3']);

/**
 * Turn a skill heading such as
 *   "Skill 1 (Ultimate) - 暴怒之山 | Núi Thịnh Nộ"
 * into { slot: 1, tag: "Ultimate", name: "Núi Thịnh Nộ" }.
 */
function parseSkillHeader(rawText) {
  const flat = rawText.replace(/\s+/g, ' ').trim();
  const m = /^Skill\s*(\d+)\s*(?:\(([^)]*)\))?\s*[-–—:|]?\s*(.*)$/i.exec(flat);
  if (!m) return null;
  const slot = Number(m[1]);
  const tag = stripCjk(m[2] || '');
  const rest = m[3] || '';
  let name = '';
  const barParts = rest.split(/\s*[|｜]\s*/).filter((p) => p.trim());
  if (barParts.length > 1) {
    // "中文名 | Tên tiếng Việt": take the last part that survives CJK stripping.
    for (let i = barParts.length - 1; i >= 0; i -= 1) {
      const candidate = stripCjk(barParts[i]);
      if (candidate) {
        name = candidate;
        break;
      }
    }
  } else {
    name = stripCjk(rest);
  }
  return { slot, tag, name };
}

/** "Thức tỉnh - (Tên)" -> "Thức tỉnh - Tên"; "3★ Kỹ năng: (Tên)" -> "3★ Kỹ năng: Tên". */
function unwrapNameParens(text) {
  let out = text;
  out = out.replace(/^(.+?\s[-–—]\s)\(([^()]+)\)(\s*\(Lv\.\d+\))?$/i, '$1$2$3');
  out = out.replace(/^(.+?:\s*)\(([^()]+)\)$/, '$1$2');
  out = out.replace(/^((?:4★|5★)\s*Rune)\s*[-–—:]\s*\(([^()]+)\)$/i, '$1: $2');
  return out;
}

/**
 * Parse hero page recordMap into skills (1-4) + optional awakening section.
 * Handles both standard block layout and heroes whose skill headings are
 * embedded inside multi-line text blocks (e.g. Bone Monarch).
 */
function parseHeroSkills(recordMap, pageId) {
  const blocks = recordMap?.block || {};
  const root = unwrap(blocks[pageId]);
  const content = Array.isArray(root?.content) ? root.content : [];

  const skills = [];
  const awakening = [];
  let currentSkill = null;
  let mode = 'description'; // 'description' | 'upgrade'
  let inAwakening = false;

  const ensureSkill = (header) => {
    if (!header) return;
    currentSkill = {
      slot: header.slot,
      tag: header.tag,
      name: header.name,
      description: [],
      upgrades: [],
    };
    skills.push(currentSkill);
    mode = 'description';
  };

  const pushAwakening = (kind, text, depth = 0) => {
    const clean = stripCjk(text);
    if (clean) awakening.push({ kind, text: kind === 'heading' ? unwrapNameParens(clean) : clean, depth });
  };

  function classListPush(target, text) {
    const clean = stripCjk(text);
    if (clean) target.push(clean);
  }

  const handleTextLike = (rawText) => {
    const lines = String(rawText || '').split(/\r?\n/);
    for (const rawLine of lines) {
      const line = rawLine.trim();
      if (!line) continue;
      if (SKILL_HEADER_RE.test(line)) {
        inAwakening = false;
        ensureSkill(parseSkillHeader(line));
        continue;
      }
      if (AWAKENING_RE.test(line)) {
        inAwakening = true;
        currentSkill = null;
        pushAwakening('heading', line);
        continue;
      }
      const cleanedLine = stripCjk(line);
      if (UPGRADE_MARKER_RE.test(cleanedLine)) {
        mode = 'upgrade';
        continue;
      }
      if (inAwakening) {
        pushAwakening('text', line);
        continue;
      }
      if (!currentSkill) continue;
      if (mode === 'upgrade') {
        classListPush(currentSkill.upgrades, cleanedLine);
      } else {
        const withoutPrefix = cleanedLine.replace(/^(?:Mô tả|Description)\s*:\s*/i, '');
        classListPush(currentSkill.description, withoutPrefix);
      }
    }
  };

  const walk = (blockId, depth, parentBlock, listKind) => {
    const block = unwrap(blocks[blockId]);
    if (!block) return;
    const type = block.type;
    const rawText = blockPlainText(block);

    if (LIST_TYPES.has(type)) {
      const cleanText = stripCjk(rawText);
      if (UPGRADE_MARKER_RE.test(cleanText)) {
        mode = 'upgrade';
      } else if (inAwakening) {
        pushAwakening(type === 'numbered_list' ? 'numbered' : 'bullet', rawText, depth);
      } else if (currentSkill) {
        if (mode === 'upgrade') classListPush(currentSkill.upgrades, cleanText);
        else classListPush(currentSkill.description, cleanText.replace(/^(?:Mô tả|Description)\s*:\s*/i, ''));
      }
      for (const childId of block.content || []) walk(childId, depth + 1, block, type);
      return;
    }

    if (HEADING_TYPES.has(type)) {
      if (SKILL_HEADER_RE.test(rawText)) {
        inAwakening = false;
        ensureSkill(parseSkillHeader(rawText));
      } else if (AWAKENING_RE.test(rawText)) {
        inAwakening = true;
        currentSkill = null;
        pushAwakening('heading', rawText, depth);
      } else if (inAwakening) {
        pushAwakening('heading', rawText, depth);
      } else if (currentSkill && stripCjk(rawText)) {
        // Unexpected sub-heading inside a skill: keep the text in description.
        classListPush(currentSkill.description, rawText);
      }
      for (const childId of block.content || []) walk(childId, depth + 1, block, null);
      return;
    }

    if (type === 'text' || type === 'paragraph' || type === 'quote' || type === 'callout' || type === 'toggle') {
      // Multi-line text blocks may contain skill headers (Bone Monarch).
      if (inAwakening && depth > 0 && parentBlock && LIST_TYPES.has(parentBlock.type)) {
        // Nested text under an awakening bullet: keep as sub text.
      }
      handleTextLike(rawText);
      for (const childId of block.content || []) walk(childId, depth + 1, block, listKind);
      return;
    }

    if (type === 'image' || type === 'divider') return;

    // Other block types (e.g. code, equation, bookmark): treat text conservatively.
    if (rawText && inAwakening) pushAwakening('text', rawText, depth);
    for (const childId of block.content || []) walk(childId, depth + 1, block, listKind);
  };

  for (const childId of content) walk(childId, 0, root, null);

  // Sort by slot and keep one entry per slot.
  const bySlot = new Map();
  for (const skill of skills) {
    if (!bySlot.has(skill.slot)) bySlot.set(skill.slot, skill);
  }
  const ordered = [...bySlot.values()].sort((a, b) => a.slot - b.slot);
  return { skills: ordered, awakening };
}

// ---------------------------------------------------------------------------
// Equipment / staff detail page parsing
// ---------------------------------------------------------------------------

/**
 * Parse a detail page (equipment / divine staff) into ordered sections.
 * Text / heading blocks open a new section; list items (with nested children)
 * become items of the current section.
 */
function parseDetailSections(recordMap, pageId) {
  const blocks = recordMap?.block || {};
  const root = unwrap(blocks[pageId]);
  const content = Array.isArray(root?.content) ? root.content : [];
  const sections = [];
  let current = null;

  const ensureSection = (title) => {
    current = { title: unwrapNameParens(stripCjk(title)), items: [] };
    sections.push(current);
  };

  const stripBulletPrefix = (text) => stripCjk(text);

  const walkList = (blockId, depth) => {
    const block = unwrap(blocks[blockId]);
    if (!block) return;
    const text = stripBulletPrefix(blockPlainText(block));
    if (text) {
      const kind = block.type === 'numbered_list' ? 'numbered' : 'bullet';
      if (!current) ensureSection('');
      current.items.push({ kind, text, depth });
    }
    for (const childId of block.content || []) walkList(childId, depth + 1);
  };

  const walk = (blockId) => {
    const block = unwrap(blocks[blockId]);
    if (!block) return;
    const type = block.type;
    const text = blockPlainText(block);
    if (LIST_TYPES.has(type)) {
      if (!current) ensureSection('');
      const kind = type === 'numbered_list' ? 'numbered' : 'bullet';
      const clean = stripCjk(text);
      if (clean) current.items.push({ kind, text: clean, depth: 0 });
      for (const childId of block.content || []) walkList(childId, 1);
      return;
    }
    if (HEADING_TYPES.has(type) || type === 'text' || type === 'paragraph' || type === 'callout' || type === 'quote') {
      const clean = stripCjk(text);
      // Every text/heading block opens a new section on equipment/staff pages.
      if (clean) ensureSection(clean);
      // Nested content under a text block becomes list items of that section.
      for (const childId of block.content || []) {
        const child = unwrap(blocks[childId]);
        if (!child) continue;
        if (LIST_TYPES.has(child.type)) walk(childId);
        else walk(childId);
      }
      return;
    }
    if (type === 'image' || type === 'divider') return;
    for (const childId of block.content || []) walk(childId);
  };

  for (const childId of content) walk(childId);
  return sections.filter((s) => s.title || s.items.length > 0);
}

// ---------------------------------------------------------------------------
// Equipment English names (Dota / Crystal Legends item equivalents)
// ---------------------------------------------------------------------------

const EQUIPMENT_EN = {
  'Tim Rồng': 'Heart of Tarrasque',
  'Băng Giáp': "Shiva's Guard",
  'Rìu Ảo Ảnh': 'Manta Style',
  'Giáp Gai': 'Blade Mail',
  'Hào Quang': 'Radiance',
  'Vòng Xoáy': 'Maelstrom',
  'Thần Lực Dagon': 'Dagon',
  'Trượng U Hồn': 'Ghost Scepter',
  'Bóng Tối Hủy Diệt': 'Desolator',
  'Liềm Tà Ác': 'Scythe of Vyse',
  'Lan Oán Hận': 'Orchid Malevolence',
  'Cánh Bướm': 'Butterfly',
  'Giáp Đỏ Thẫm': 'Crimson Guard',
  'Khiên Tiên Phong': 'Vanguard',
  'Khăn Che Mặt Bất Hòa': 'Veil of Discord',
  'Trượng Trong Sáng': 'Oblivion Staff',
  'Đao Chim Ưng': 'Falcon Blade',
  'Kiếm Rải Hoa': 'Sange',
  'Lửa Tiên Linh': 'Faerie Fire',
  'Dạ Xoa': 'Yasha',
  'Ánh Sáng Trí Tuệ': 'Kaya',
};

// ---------------------------------------------------------------------------
// Builders
// ---------------------------------------------------------------------------

function makeMeta(extra = {}) {
  return {
    game: GAME,
    standard: STANDARD,
    source: `${BASE_URL}/`,
    spaceId: SPACE_ID,
    syncedAt: new Date().toISOString(),
    ...extra,
  };
}

async function buildHeroes() {
  const { collectionId, viewId } = COLLECTIONS.heroes;
  console.log('Fetching heroes collection...');
  const raw = await queryCollection(collectionId, viewId);
  const { rows, hasMore } = parseCollectionResponse(raw);
  if (hasMore) throw new Error('Heroes collection returned hasMore=true; raise the loader limit.');
  if (rows.length !== EXPECTED_COUNTS.heroes) {
    throw new Error(`Expected ${EXPECTED_COUNTS.heroes} heroes, got ${rows.length}`);
  }

  console.log(`Fetching skill pages for ${rows.length} heroes (concurrency ${CONCURRENCY})...`);
  let done = 0;
  const detailPages = await mapWithConcurrency(rows, CONCURRENCY, async (row) => {
    const page = await loadPageChunk(row.id);
    await sleep(REQUEST_GAP_MS);
    done += 1;
    if (done % 25 === 0 || done === rows.length) console.log(`  heroes detail ${done}/${rows.length}`);
    return page;
  });

  const usedSlugs = new Map();
  const heroes = rows.map((row, index) => {
    const rawName = rowTitle(row);
    const name = stripCjk(rawName) || `Hero ${index + 1}`;
    const attrRaw = richTextToPlain(row.properties['pi>e']);
    const attribute = parseAttribute(attrRaw);
    const tags = [];
    for (const seg of row.properties['d;]m'] || []) {
      const tag = stripCjk(Array.isArray(seg) ? seg[0] : String(seg));
      if (tag && !tags.includes(tag)) tags.push(tag);
    }
    let slug = slugify(name) || `hero-${index + 1}`;
    if (usedSlugs.has(slug)) {
      usedSlugs.set(slug, usedSlugs.get(slug) + 1);
      slug = `${slug}-${usedSlugs.get(slug)}`;
    } else {
      usedSlugs.set(slug, 1);
    }

    const parsed = parseHeroSkills(detailPages[index]?.recordMap, row.id);
    const skills = parsed.skills.map((s) => ({
      slot: s.slot,
      tag: s.tag,
      name: s.name,
      description: s.description,
      upgrades: s.upgrades,
    }));
    const awakening = parsed.awakening;
    if (awakening.length > 0) tags.push('awakening');

    return {
      id: row.id,
      slug,
      name,
      attribute,
      tags,
      skills,
      awakening,
      baseStats: {
        hp: null,
        physicalAttack: null,
        magicAttack: null,
        physicalArmor: null,
        magicResist: null,
        physicalCrit: null,
        magicCrit: null,
        physicalDodge: null,
        magicDodge: null,
        attackSpeed: null,
        energy: null,
      },
    };
  });

  // Derived tags (anniversary heroes) are added in crossLink() below.
  return { collectionId, viewId, heroes };
}

function buildEquipmentPageEntry(row, tier, rawPage) {
  const rawName = rowTitle(row);
  const fullName = stripCjk(rawName);
  // Name shape: "Tim Rồng" (after the Chinese prefix was dropped). Split on " - "
  // if the source still has both Vietnamese parts; take the last meaningful part.
  const parts = fullName.split(/\s+[-–—]\s+/).map((p) => p.trim()).filter(Boolean);
  const name = parts.length > 1 ? parts[parts.length - 1] : fullName || `Item ${tier}-${row.id.slice(0, 6)}`;
  const nameEn = EQUIPMENT_EN[name] || '';
  const status = stripCjk(richTextToPlain(row.properties['^hL{']));
  const sections = rawPage ? parseDetailSections(rawPage.recordMap, row.id) : [];
  const slugBase = nameEn || name;
  return {
    id: row.id,
    slug: slugify(slugBase) || `item-${row.id.slice(0, 8)}`,
    tier,
    category: tier === 1 ? 'unique' : 'common',
    name,
    nameEn,
    status,
    sections,
  };
}

async function buildEquipment() {
  const tierConfigs = [
    { key: 'equipmentTier1', tier: 1, expected: EXPECTED_COUNTS.equipmentTier1 },
    { key: 'equipmentTier2', tier: 2, expected: EXPECTED_COUNTS.equipmentTier2 },
  ];
  const equipmentRows = [];
  for (const cfg of tierConfigs) {
    const c = COLLECTIONS[cfg.key];
    console.log(`Fetching equipment tier ${cfg.tier} collection...`);
    const raw = await queryCollection(c.collectionId, c.viewId);
    const { rows, hasMore } = parseCollectionResponse(raw);
    if (hasMore) throw new Error(`Equipment tier ${cfg.tier} hasMore=true`);
    if (rows.length !== cfg.expected) {
      throw new Error(`Expected ${cfg.expected} tier ${cfg.tier} items, got ${rows.length}`);
    }
    equipmentRows.push(...rows.map((row) => ({ row, tier: cfg.tier })));
  }

  console.log(`Fetching detail pages for ${equipmentRows.length} equipment items...`);
  const equipPages = await mapWithConcurrency(equipmentRows, CONCURRENCY, async ({ row }) => {
    const page = await loadPageChunk(row.id);
    await sleep(REQUEST_GAP_MS);
    return page;
  });

  const usedEquipSlugs = new Set();
  const equipment = equipmentRows.map(({ row, tier }, index) => {
    const item = buildEquipmentPageEntry(row, tier, equipPages[index]);
    if (usedEquipSlugs.has(item.slug)) item.slug = `${item.slug}-${item.id.slice(0, 6)}`;
    usedEquipSlugs.add(item.slug);
    return item;
  });

  return {
    equipment,
    ids: {
      equipmentTier1: {
        collectionId: COLLECTIONS.equipmentTier1.collectionId,
        viewId: COLLECTIONS.equipmentTier1.viewId,
      },
      equipmentTier2: {
        collectionId: COLLECTIONS.equipmentTier2.collectionId,
        viewId: COLLECTIONS.equipmentTier2.viewId,
      },
    },
  };
}

async function buildSchedule(heroes) {
  const { collectionId, viewId } = COLLECTIONS.schedule;
  console.log('Fetching release schedule...');
  const raw = await queryCollection(collectionId, viewId);
  const { rows, hasMore } = parseCollectionResponse(raw);
  if (hasMore) throw new Error('Schedule collection hasMore=true');
  if (rows.length !== EXPECTED_COUNTS.schedule) {
    throw new Error(`Expected ${EXPECTED_COUNTS.schedule} schedule rows, got ${rows.length}`);
  }

  const heroBySlug = new Map(heroes.map((h) => [h.slug, h]));
  // Helpers for schedule names that differ from roster names by a variant suffix.
  const findHeroByScheduleName = (name) => {
    const slug = slugify(name);
    if (heroBySlug.has(slug)) return heroBySlug.get(slug);
    const base = slug.replace(/-(?:syu|spa|sbut|s[a-z]{2,4})$/, '');
    if (heroBySlug.has(base)) return heroBySlug.get(base);
    const candidates = heroes.filter((h) => h.slug.startsWith(`${slug}-`));
    if (candidates.length === 1) return candidates[0];
    return null;
  };

  const entries = rows.map((row) => {
    const name = stripCjk(rowTitle(row)) || `Hero ${row.id.slice(0, 6)}`;
    const attribute = parseAttribute(richTextToPlain(row.properties[';QtA']));
    const limitDates = extractDates(row.properties[';kFi']);
    const limit = limitDates[0] || {};
    const predDates = extractDates(row.properties['@j>|']);
    const pred = predDates[0] || {};
    const statusRaw = stripCjk(richTextToPlain(row.properties['wUGV']));
    const statusKey = /sắp/i.test(statusRaw) ? 'upcoming' : /đã/i.test(statusRaw) ? 'in' : 'unknown';
    const note = stripCjk(richTextToPlain(row.properties['yiPM']));
    const icon = stripCjk(richTextToPlain(row.properties['>:nn']));
    const daysRaw = stripCjk(richTextToPlain(row.properties['|vH|']));
    const days = Number.parseInt(daysRaw, 10);
    const matched = findHeroByScheduleName(name);
    return {
      id: row.id,
      slug: slugify(name) || `hero-${row.id.slice(0, 6)}`,
      name,
      attribute,
      limitedStart: limit.start_date || '',
      limitedEnd: limit.end_date || '',
      days: Number.isFinite(days) ? days : null,
      soulChest3Status: statusRaw,
      soulChest3StatusKey: statusKey,
      soulChest3PredictedDate: pred.start_date || '',
      note,
      icon,
      heroSlug: matched ? matched.slug : null,
    };
  });

  // Newest limited window first; ties broken alphabetically.
  entries.sort((a, b) => {
    const byDate = (b.limitedStart || '').localeCompare(a.limitedStart || '');
    if (byDate !== 0) return byDate;
    return a.name.localeCompare(b.name);
  });

  return { collectionId, viewId, entries };
}

// ---------------------------------------------------------------------------
// Cross-linking + writing
// ---------------------------------------------------------------------------

function crossLink(heroes, scheduleEntries) {
  const anniversarySlugs = new Set();
  for (const entry of scheduleEntries) {
    if (/kỷ niệm/i.test(entry.note) && entry.heroSlug) anniversarySlugs.add(entry.heroSlug);
  }
  for (const hero of heroes) {
    if (anniversarySlugs.has(hero.slug) && !hero.tags.includes('anniversary')) hero.tags.push('anniversary');
  }
}

// ---------------------------------------------------------------------------
// Releases page data (current / upcoming / past)
// ---------------------------------------------------------------------------

function formatDateLabel(iso) {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return '';
  const [year, month, day] = iso.split('-');
  return `${day}/${month}/${year}`;
}

function releaseHeroRef(hero) {
  return {
    type: 'hero',
    slug: hero.slug,
    name: hero.name,
    attribute: hero.attribute,
    image: `images/heroes/${hero.slug}.jpg`,
    sourceId: hero.id,
  };
}

function buildReleases({ rawHeroes, keptHeroes, schedule }) {
  const rawBySlug = new Map(rawHeroes.map((hero) => [hero.slug, hero]));
  const keptBySlug = new Map(keptHeroes.map((hero) => [hero.slug, hero]));
  const scheduleBySlug = new Map(schedule.map((entry) => [entry.slug, entry]));

  const dome = keptBySlug.get('dome') || rawBySlug.get('dome');
  const domeSchedule = scheduleBySlug.get('dome');
  const current = dome
    ? [
        {
          id: 'dome',
          kind: 'hero',
          status: 'live',
          title: { vi: 'Dome', en: 'Dome' },
          versionLabel: { vi: 'Bản hiện tại', en: 'Current release' },
          timing: { vi: 'Đang diễn ra', en: 'Live now' },
          dateLabel: formatDateLabel(domeSchedule?.limitedStart),
          banner: 'images/heroes/dome.jpg',
          summary: {
            vi: 'Dome — tướng Global mới nhất, khép lại mốc dữ liệu hiện tại với bộ kỹ năng chuẩn O2.',
            en: 'Dome — the latest Global hero, closing out the current data cutoff with a full O2 skill kit.',
          },
          featured: [releaseHeroRef(dome)],
          gear: ['dagon'],
        },
      ]
    : [];

  const upcoming = [];
  if (NEXT_WEEK_HERO_SLUGS.length > 0) {
    const morphling = rawBySlug.get('morphling') || keptBySlug.get('morphling');
    if (morphling) {
      upcoming.push({
        id: 'morphling',
        kind: 'hero',
        status: 'upcoming',
        title: { vi: 'Morphling', en: 'Morphling' },
        versionLabel: { vi: 'Bản kế tiếp', en: 'Next release' },
        timing: { vi: 'Tuần sau', en: 'Next week' },
        dateLabel: '',
        banner: 'images/heroes/morphling.jpg',
        summary: {
          vi: 'Morphling sẽ ra mắt Global trong tuần tới — chuẩn bị trước khi cửa sổ giới hạn mở.',
          en: 'Morphling arrives on Global next week — get ready before the limited window opens.',
        },
        featured: [releaseHeroRef(morphling)],
        gear: [],
      });
    }
  }

  const awakeningHeroes = NEXT_PATCH_AWAKENING_SLUGS.map((slug) => rawBySlug.get(slug) || keptBySlug.get(slug)).filter(
    Boolean,
  );
  if (awakeningHeroes.length > 0) {
    const [firstAwakening] = awakeningHeroes;
    upcoming.push({
      id: 'zeus-doomsday-awakening',
      kind: 'awakening',
      status: 'upcoming',
      title: {
        vi: 'Thức tỉnh Zeus & Doomsday Envoy',
        en: 'Zeus & Doomsday Envoy Awakening',
      },
      versionLabel: { vi: 'Bản kế tiếp', en: 'Next patch' },
      timing: { vi: 'Bản kế tiếp', en: 'Next patch' },
      dateLabel: '',
      banner: `images/heroes/${firstAwakening.slug}.jpg`,
      summary: {
        vi: 'Bản kế tiếp mang tới thức tỉnh cho Zeus và Doomsday Envoy. Xem trước tên thức tỉnh và hướng dẫn chờ bản cập nhật chính thức.',
        en: 'The next patch brings awakenings for Zeus and Doomsday Envoy. Preview the awakening names while waiting for the official release.',
      },
      highlights: [
        {
          vi: 'Zeus: Thức Tỉnh - Quyền Năng Thần Sấm (Lv.25)',
          en: 'Zeus: Awakening - Power of Thunder (Lv.25)',
        },
        {
          vi: 'Doomsday Envoy: Kỹ năng Thức Tỉnh - Phán Quyết Hỏa Viêm',
          en: 'Doomsday Envoy: Awakening Skill - Blazing Judgment',
        },
      ],
      featured: awakeningHeroes.map(releaseHeroRef),
      gear: [],
    });
  }

  const past = schedule
    .filter((entry) => entry.slug !== 'dome' && entry.slug !== 'morphling')
    .map((entry) => ({
      id: entry.id,
      slug: entry.slug,
      name: entry.name,
      attribute: entry.attribute,
      limitedStart: entry.limitedStart,
      limitedEnd: entry.limitedEnd,
      dateLabel: `${formatDateLabel(entry.limitedStart)} - ${formatDateLabel(entry.limitedEnd)}`,
      image: entry.heroSlug ? `images/heroes/${entry.heroSlug}.jpg` : '',
      heroSlug: entry.heroSlug,
    }));

  return {
    current,
    upcoming,
    past,
  };
}

async function writeJson(filename, data) {
  assertNoCjk(filename, data);
  const text = `${JSON.stringify(data, null, 2)}\n`;
  await fs.writeFile(path.join(DATA_DIR, filename), text, 'utf8');
  const sizeKb = (Buffer.byteLength(text, 'utf8') / 1024).toFixed(1);
  console.log(`  wrote src/data/${filename} (${sizeKb} KB)`);
}

async function fileExists(p) {
  try {
    await fs.access(p);
    return true;
  } catch {
    return false;
  }
}

async function main() {
  const args = new Set(process.argv.slice(2));
  const resetBosses = args.has('--reset-bosses');
  const startedAt = Date.now();
  await fs.mkdir(DATA_DIR, { recursive: true });

  const heroesBuild = await buildHeroes();
  const { equipment, ids: extraIds } = await buildEquipment();
  const scheduleBuild = await buildSchedule(heroesBuild.heroes);

  crossLink(heroesBuild.heroes, scheduleBuild.entries);

  // Sort tags deterministically.
  for (const hero of heroesBuild.heroes) hero.tags.sort();

  // Enforce the owner-approved Global cutoff before writing any JSON:
  // 115 Global heroes up to Dome/Morphling (2025-11-04), 39 schedule rows,
  // 7 Tier-1 mythic items up to Dagon, next-patch awakening tags only on
  // Zeus and Doomsday Envoy, and no Divine Staff data (not released Global).
  const cutoff = applyGlobalCutoff({
    heroes: heroesBuild.heroes,
    schedule: scheduleBuild.entries,
    equipment,
  });
  const keptHeroes = cutoff.heroes;
  const keptEquipment = cutoff.equipment;
  const keptSchedule = cutoff.schedule;
  // Fill English skill / gear fields from the deterministic translation cache.
  await localizeData({ heroes: keptHeroes, equipment: keptEquipment });
  const releases = buildReleases({
    rawHeroes: heroesBuild.heroes,
    keptHeroes,
    schedule: keptSchedule,
  });

  const syncedAt = new Date().toISOString();

  const heroesJson = {
    meta: makeMeta({
      syncedAt,
      collectionId: heroesBuild.collectionId,
      viewId: heroesBuild.viewId,
      count: keptHeroes.length,
      withSkills: keptHeroes.filter((h) => h.skills.length > 0).length,
      withAwakening: keptHeroes.filter((h) => h.awakening.length > 0).length,
      skillsTotal: keptHeroes.reduce((sum, h) => sum + h.skills.length, 0),
      rawCount: heroesBuild.heroes.length,
      cutoff: CUTOFF_META,
    }),
    heroes: keptHeroes,
  };

  const equipmentJson = {
    meta: makeMeta({
      syncedAt,
      count: keptEquipment.length,
      tier1: keptEquipment.filter((i) => i.tier === 1).length,
      tier2: keptEquipment.filter((i) => i.tier === 2).length,
      unique: keptEquipment.filter((i) => i.category === 'unique').length,
      common: keptEquipment.filter((i) => i.category === 'common').length,
      rawCount: equipment.length,
      cutoff: CUTOFF_META,
      ...extraIds.equipmentTier1,
      tier1CollectionId: extraIds.equipmentTier1.collectionId,
      tier1ViewId: extraIds.equipmentTier1.viewId,
      tier2CollectionId: extraIds.equipmentTier2.collectionId,
      tier2ViewId: extraIds.equipmentTier2.viewId,
    }),
    items: keptEquipment,
  };

  const releasesJson = {
    meta: makeMeta({
      syncedAt,
      currentVersion: 'Dome',
      currentCount: releases.current.length,
      upcomingCount: releases.upcoming.length,
      pastCount: releases.past.length,
      bannerNote:
        'Drop official banner images in public/images/releases/ and point the banner field in src/data/releases.json to that path.',
    }),
    current: releases.current,
    upcoming: releases.upcoming,
    past: releases.past,
  };

  const scheduleJson = {
    meta: makeMeta({
      syncedAt,
      collectionId: scheduleBuild.collectionId,
      viewId: scheduleBuild.viewId,
      count: keptSchedule.length,
      upcoming: keptSchedule.filter((e) => e.soulChest3StatusKey === 'upcoming').length,
      inChest: keptSchedule.filter((e) => e.soulChest3StatusKey === 'in').length,
      rawCount: scheduleBuild.entries.length,
      cutoff: CUTOFF_META,
    }),
    entries: keptSchedule,
  };

  console.log('\nWriting JSON files:');
  await writeJson('heroes.json', heroesJson);
  await writeJson('equipment.json', equipmentJson);
  await writeJson('schedule.json', scheduleJson);
  await writeJson('releases.json', releasesJson);

  const bossesPath = path.join(DATA_DIR, 'bosses.json');
  if (resetBosses || !(await fileExists(bossesPath))) {
    const bossesJson = {
      meta: makeMeta({
        syncedAt,
        count: BOSSES_SEED.length,
        note: 'Seeded Global Eternal Dream boss framework. Maintain directly in src/data/bosses.json or run `npm run sync -- --reset-bosses`.',
      }),
      bosses: BOSSES_SEED,
    };
    await writeJson('bosses.json', bossesJson);
  } else {
    console.log('  kept existing src/data/bosses.json (use --reset-bosses to overwrite)');
    assertNoCjk('bosses.json', JSON.parse(await fs.readFile(bossesPath, 'utf8')));
  }

  // Final guard + summary.
  for (const file of ['heroes.json', 'equipment.json', 'schedule.json', 'releases.json', 'bosses.json']) {
    const content = await fs.readFile(path.join(DATA_DIR, file), 'utf8');
    assertNoCjk(file, content);
  }

  const skillCount = heroesJson.heroes.reduce((sum, h) => sum + h.skills.length, 0);
  const upgradeCount = heroesJson.heroes.reduce(
    (sum, h) => sum + h.skills.reduce((s, k) => s + k.upgrades.length, 0),
    0,
  );
  const awakeningCount = heroesJson.heroes.filter((h) => h.awakening.length > 0).length;
  const missingSkills = heroesJson.heroes.filter((h) => h.skills.length === 0).map((h) => h.name);

  console.log('\nSync summary:');
  console.log(`  Heroes:            ${heroesJson.heroes.length} (skills: ${skillCount}, upgrades: ${upgradeCount}, next-patch awakening: ${awakeningCount})`);
  if (missingSkills.length) console.log(`  Heroes w/o skills: ${missingSkills.join(', ')}`);
  console.log(`  Mythic Equipment:  ${keptEquipment.length} (Tier 1: ${equipmentJson.meta.tier1}, Tier 2: ${equipmentJson.meta.tier2})`);
  console.log(`  Releases:          ${releasesJson.current.length} live, ${releasesJson.upcoming.length} upcoming, ${releasesJson.past.length} past`);
  console.log(`  Release Schedule:  ${keptSchedule.length} (upcoming: ${scheduleJson.meta.upcoming}, in chest: ${scheduleJson.meta.inChest})`);
  console.log(`  Cutoff removed:    ${cutoff.summary.removedHeroes} heroes, ${cutoff.summary.removedSchedule} schedule rows, ${cutoff.summary.removedEquipment} items`);
  console.log(`  Eternal Dream:     ${BOSSES_SEED.length} bosses (seed)`);
  console.log(`  CJK characters:    0`);
  console.log(`  Elapsed:           ${((Date.now() - startedAt) / 1000).toFixed(1)}s`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === __filename) {
  main().catch((err) => {
    console.error('\nSync failed:', err?.stack || err);
    process.exit(1);
  });
}

export { main as runSync };
