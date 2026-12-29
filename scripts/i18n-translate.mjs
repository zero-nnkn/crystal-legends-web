#!/usr/bin/env node
/**
 * v2.2 bilingual data helper.
 *
 * Owner rules:
 *  - Gear and Hero proper names are always the original English names.
 *  - Every Hero skill (name, description lines, upgrade tiers) and every
 *    Gear section/text has clean English (`en`) alongside Vietnamese (`vi`).
 *
 * Known strings are resolved from src/../scripts/translation-cache.json so
 * builds and re-syncs are deterministic. Unknown strings are translated with
 * a glossary-protected batch request and cached for later runs.
 */
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const CACHE_PATH = path.join(__dirname, 'translation-cache.json');
const OVERRIDES_PATH = path.join(__dirname, 'i18n-overrides.json');

const GLOSSARY = [
  ['[không thể bị chọn làm mục tiêu]', '[Untargetable]'],
  ['[miễn khống chế]', '[Control Immunity]'],
  ['[cấm đánh thường]', '[Disarm]'],
  ['[định thân]', '[Root]'],
  ['[phản ẩn]', '[Reveal]'],
  ['[mê hoặc]', '[Charm]'],
  ['[câm lặng]', '[Silence]'],
  ['[sợ hãi]', '[Fear]'],
  ['[bất tử]', '[Immortal]'],
  ['[choáng]', '[Stun]'],
  ['[giải trừ]', '[Dispel]'],
  ['[kiên định]', '[Resolve]'],
  ['[tận thế]', '[Doomsday]'],
  ['miễn giảm sát thương vật lý cuối cùng', 'Final Physical Damage Reduction'],
  ['miễn giảm sát thương phép cuối cùng', 'Final Magic Damage Reduction'],
  ['miễn giảm sát thương', 'Damage Reduction'],
  ['giảm sát thương vật lý cuối cùng', 'Final Physical Damage Reduction'],
  ['giảm sát thương phép cuối cùng', 'Final Magic Damage Reduction'],
  ['không thể bị chọn làm mục tiêu', 'Untargetable'],
  ['không thể bị giải trừ', 'Unpurgeable'],
  ['hệ số sát thương', 'damage coefficient'],
  ['hệ số hồi máu', 'Healing coefficient'],
  ['lượng hồi máu', 'Healing amount'],
  ['tỷ lệ hồi máu', 'Healing rate'],
  ['tỉ lệ hồi máu', 'Healing rate'],
  ['điểm hồi máu', 'Healing points'],
  ['hiệu quả hồi máu', 'Healing effect'],
  ['cấm hồi máu', 'Healing Blocked'],
  ['phần trăm máu', 'HP percentage'],
  ['sức mạnh phép thuật', 'Magic Power'],
  ['cường độ phép', 'Magic Power'],
  ['công vật lý', 'Physical Attack'],
  ['sát thương vật lý', 'Physical Damage'],
  ['sát thương phép', 'Magic Damage'],
  ['sát thương chuẩn', 'True Damage'],
  ['sát thương thiêu đốt', 'Burn Damage'],
  ['sát thương bỏng', 'Burn Damage'],
  ['sát thương độc', 'Poison Damage'],
  ['sát thương chảy máu', 'Bleed Damage'],
  ['chảy máu', 'bleeding'],
  ['sát thương cộng thêm', 'Bonus Damage'],
  ['sát thương duy trì', 'damage over time'],
  ['hồi phục duy trì', 'healing over time'],
  ['tốc độ hành động', 'Action Speed'],
  ['tốc độ ra đòn', 'Attack Speed'],
  ['chính xác vật lý', 'Physical Accuracy'],
  ['né tránh vật lý', 'Physical Dodge'],
  ['bạo kích vật lý', 'Physical Crit'],
  ['bạo kích phép', 'Magic Crit'],
  ['xuyên kháng phép', 'Magic Penetration'],
  ['miễn khống chế', 'Control Immunity'],
  ['đòn đánh thường', 'Basic Attack'],
  ['máu tối đa', 'Max HP'],
  ['máu hiện tại', 'Current HP'],
  ['mất máu', 'HP loss'],
  ['điểm máu', 'HP'],
  ['giáp vật lý', 'Physical Armor'],
  ['kháng phép', 'Magic Resist'],
  ['chiêu cuối', 'Ultimate'],
  ['hồi chiêu', 'Cooldown'],
  ['thuộc tính cơ bản', 'Basic Stats'],
  ['kỹ năng & rune', 'Skills & Runes'],
  ['cấp hút máu', 'Lifesteal level'],
  ['tăng trưởng', 'Growth'],
  ['mẫn tiệp', 'Agility'],
  ['nhanh nhẹn', 'Agility'],
  ['trí lực', 'Intelligence'],
  ['choáng', 'Stun'],
  ['bất tử', 'Immortal'],
  ['tàng hình', 'Invisible'],
  ['ảo ảnh', 'Illusion'],
  ['năng lượng', 'Energy'],
  ['hút máu', 'Lifesteal'],
  ['khát máu', 'Bloodthirst'],
  ['tiểu cương thi', 'Little Jiangshi'],
  ['cương thi', 'Jiangshi'],
  ['bia mộ', 'tombstone'],
  ['bia', 'tombstone'],
  ['hiến tế máu', 'Blood Sacrifice'],
  ['cọc đồ đằng', 'totem'],
  ['kỹ năng', 'skill'],
  ['cấp kỹ năng', 'skill level'],
  ['cấp độ kỹ năng', 'skill level'],
];

const VI_DIACRITIC_RE =
  /[ăâđêôơưĂÂĐÊÔƠƯáàảãạắằẳẵặấầẩẫậéèẻẽẹếềểễệíìỉĩịóòỏõọốồổỗộớờởỡợúùủũụứừửữựýỳỷỹỵ]/u;

export function hasVietnameseDiacritics(value) {
  return typeof value === 'string' && VI_DIACRITIC_RE.test(value);
}

export function cleanText(value) {
  return String(value ?? '')
    .replace(/[\u200b-\u200f\u2060\ufeff]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function tidyEnglish(input, isName = false) {
  let out = cleanText(input);
  out = out.replace(/\bMagic Intensity\b/gi, 'Magic Power');
  out = out.replace(/\bMagic Resistance\b/gi, 'Magic Resist');
  out = out.replace(/\bPhysical Evasion\b/gi, 'Physical Dodge');
  out = out.replace(/\bhealth\b/gi, 'HP');
  out = out.replace(
    /Increases the entire team by (\d+) Lifesteal level\b/gi,
    'Grants the entire team $1 Lifesteal levels',
  );
  out = out.replace(
    /increasing the entire team by (\d+) Lifesteal level\b/gi,
    'granting the entire team $1 Lifesteal levels',
  );
  out = out.replace(/(\d+) Lifesteal level\b/g, '$1 Lifesteal levels');
  out = out.replace(
    /Increases the entire team by (\d+) points? Physical Attack/gi,
    'Grants the entire team $1 Physical Attack',
  );
  out = out.replace(/(\d[\d,.]*) points? (?:of )?HP\b/g, '$1 HP');
  out = out.replace(/(\d[\d,.]*) HP points\b/g, '$1 HP');
  out = out.replace(/Max HP points\b/g, 'Max HP');
  if (!isName) {
    out = out.replace(/(^|[.!?]\s+|:\s+)([a-z])/g, (m, p, c) => p + c.toUpperCase());
    out = out.replace(/^([a-z])/, (m, c) => c.toUpperCase());
    out = out.replace(/(^|[.!?]\s+|:\s+)skill\b/g, '$1Skill');
  }
  return out;
}

const gTerms = GLOSSARY.map(([vi, en], i) => ({
  vi,
  en,
  token: `⟦G${i}⟧`,
  re: new RegExp(vi.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'giu'),
}));
gTerms.push({ vi: 'Sức mạnh', en: 'Strength', token: `⟦G${GLOSSARY.length}⟧`, re: /Sức mạnh/gu });
gTerms.sort((a, b) => b.vi.length - a.vi.length);

function protectGlossary(source) {
  let out = source;
  for (const term of gTerms) out = out.replace(term.re, term.token);
  return out;
}

function restoreGlossary(source) {
  let out = source;
  out = out.split(`⟦G${GLOSSARY.length}⟧`).join('Strength');
  for (let i = 0; i < GLOSSARY.length; i += 1) out = out.split(`⟦G${i}⟧`).join(GLOSSARY[i][1]);
  return out;
}

let cache = null;
let overrides = null;

async function loadConfig() {
  if (cache && overrides) return;
  const [cacheRaw, overridesRaw] = await Promise.all([
    fs.readFile(CACHE_PATH, 'utf8').catch(() => '{}'),
    fs.readFile(OVERRIDES_PATH, 'utf8').catch(() => '{}'),
  ]);
  cache = JSON.parse(cacheRaw);
  overrides = JSON.parse(overridesRaw);
}

async function saveCache() {
  await fs.writeFile(CACHE_PATH, `${JSON.stringify(cache, null, 2)}\n`, 'utf8');
}

/** Translate a batch of plain Vietnamese strings via the cached MT fallback. */
async function translateMissing(sources) {
  await loadConfig();
  const missing = [...new Set(sources.filter((s) => s && !(s in cache)))];
  if (missing.length === 0) return;
  const BATCH = 20;
  for (let i = 0; i < missing.length; i += BATCH) {
    const batch = missing.slice(i, i + BATCH);
    const body = new URLSearchParams(batch.map((line) => ['q', protectGlossary(line)])).toString();
    let data = null;
    for (let attempt = 1; attempt <= 8; attempt += 1) {
      try {
        const res = await fetch(
          'https://clients5.google.com/translate_a/t?client=dict-chrome-ex&sl=vi&tl=en',
          { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body },
        );
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const parsed = await res.json();
        if (!Array.isArray(parsed) || parsed.length !== batch.length) throw new Error('unexpected batch shape');
        data = parsed;
        break;
      } catch (error) {
        if (attempt === 8) throw error;
        await new Promise((resolve) => setTimeout(resolve, 1000 * attempt + Math.floor(Math.random() * 500)));
      }
    }
    batch.forEach((source, index) => {
      cache[source] = cleanText(restoreGlossary(data[index]));
    });
    await new Promise((resolve) => setTimeout(resolve, 120));
  }
  await saveCache();
}

async function englishFor(source, { isName = false } = {}) {
  await loadConfig();
  if (!source) return '';
  if (!(source in cache)) await translateMissing([source]);
  const raw = cache[source];
  return tidyEnglish(raw, isName);
}

/**
 * Fill nameEn / descriptionEn / upgradesEn for every Hero skill.
 * Gear and Hero proper names stay in their original English form.
 */
export async function localizeHeroes(heroes) {
  await loadConfig();
  const skillNames = new Set();
  const texts = new Set();
  for (const hero of heroes) {
    for (const skill of hero.skills || []) {
      skillNames.add(skill.name);
      for (const line of skill.description || []) texts.add(line);
      for (const line of skill.upgrades || []) texts.add(line);
    }
  }
  await translateMissing([...skillNames, ...texts]);

  for (const hero of heroes) {
    hero.name = cleanText(hero.name);
    for (const skill of hero.skills || []) {
      const overrideName = overrides.skillNames?.[skill.name];
      skill.nameEn = tidyEnglish(overrideName || cache[skill.name] || skill.name, true);
      skill.description = (skill.description || []).map(cleanText);
      skill.descriptionEn = (skill.description || []).map((line) => tidyEnglish(cache[line] ?? line));
      skill.upgrades = (skill.upgrades || []).map(cleanText);
      skill.upgradesEn = (skill.upgrades || []).map((line) => tidyEnglish(cache[line] ?? line));
    }
  }
  return heroes;
}

/**
 * Normalize every Equipment item to its original English proper name and
 * fill English section titles/texts + a bilingual summary.
 */
export async function localizeEquipment(items) {
  await loadConfig();
  const eq = overrides.equipment || {};
  const titles = new Set();
  const texts = new Set();
  for (const item of items) {
    for (const section of item.sections || []) {
      if (section.title && !section.titleEn) titles.add(section.title);
      for (const node of section.items || []) {
        if (node.text && !node.textEn) texts.add(node.text);
      }
    }
  }
  await translateMissing([...titles, ...texts]);

  for (const item of items) {
    const englishName = cleanText(item.nameEn || eq.names?.[item.slug] || item.name);
    item.name = eq.names?.[item.slug] || englishName;
    item.nameEn = item.name;
    const summary = eq.summaries?.[item.slug];
    if (summary) {
      item.summary = summary.vi;
      item.summaryEn = summary.en;
    } else {
      item.summary = cleanText(item.summary || '');
      item.summaryEn = cleanText(item.summaryEn || '');
    }
    item.sections = (item.sections || []).map((section) => ({
      ...section,
      title: cleanText(section.title),
      titleEn: cleanText(
        section.titleEn || eq.title?.[section.title] || cache[section.title] || section.title,
      ),
      items: (section.items || []).map((node) => ({
        ...node,
        text: cleanText(node.text),
        textEn: cleanText(
          node.textEn || eq.text?.[node.text] || cache[node.text] || node.text,
        ),
      })),
    }));
  }
  return items;
}

export async function localizeData({ heroes, equipment }) {
  await localizeHeroes(heroes);
  await localizeEquipment(equipment);
  return { heroes, equipment };
}
