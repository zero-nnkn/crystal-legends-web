#!/usr/bin/env node
/**
 * v2.2 data localizer.
 *
 * - Removes the 3 unreleased Common Gear items (Faerie Fire, Yasha, Kaya)
 *   from src/data/equipment.json.
 * - Forces Hero and Gear proper names to their original English names.
 * - Fills bilingual English (`en`) + Vietnamese (`vi`) fields for every Gear
 *   section/text and every Hero skill (name, description, upgrades).
 *
 * Deterministic: uses scripts/translation-cache.json + i18n-overrides.json.
 */
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { UNRELEASED_EQUIPMENT_SLUGS } from './global-cutoff.mjs';
import { hasVietnameseDiacritics, localizeData } from './i18n-translate.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const DATA_DIR = path.join(ROOT, 'src', 'data');

async function readJson(name) {
  return JSON.parse(await fs.readFile(path.join(DATA_DIR, name), 'utf8'));
}

async function writeJson(name, data) {
  await fs.writeFile(path.join(DATA_DIR, name), `${JSON.stringify(data, null, 2)}\n`, 'utf8');
}

function fail(message) {
  throw new Error(message);
}

function checkEnglish(label, value) {
  if (hasVietnameseDiacritics(value)) fail(`${label} still contains Vietnamese text: ${value}`);
}

async function main() {
  const heroesFile = await readJson('heroes.json');
  const equipmentFile = await readJson('equipment.json');

  const excluded = new Set(UNRELEASED_EQUIPMENT_SLUGS);
  const items = equipmentFile.items.filter((item) => !excluded.has(item.slug));

  await localizeData({ heroes: heroesFile.heroes, equipment: items });

  // Final guard: every EN field is present and free of Vietnamese diacritics.
  for (const hero of heroesFile.heroes) {
    checkEnglish(`hero name ${hero.slug}`, hero.name);
    for (const skill of hero.skills) {
      if (!skill.nameEn) fail(`missing nameEn for skill ${skill.name} (${hero.slug})`);
      checkEnglish(`${hero.slug}/${skill.name} nameEn`, skill.nameEn);
      if (skill.descriptionEn.length !== skill.description.length) {
        fail(`descriptionEn length mismatch for ${hero.slug}/${skill.name}`);
      }
      if (skill.upgradesEn.length !== skill.upgrades.length) {
        fail(`upgradesEn length mismatch for ${hero.slug}/${skill.name}`);
      }
      for (const line of [...skill.descriptionEn, ...skill.upgradesEn]) {
        if (!line) fail(`empty English line for ${hero.slug}/${skill.name}`);
        checkEnglish(`${hero.slug}/${skill.name} English line`, line);
      }
    }
  }
  for (const item of items) {
    checkEnglish(`equipment name ${item.slug}`, item.name);
    checkEnglish(`equipment summary ${item.slug}`, item.summaryEn);
    if (!item.summary || !item.summaryEn) fail(`missing bilingual summary for ${item.slug}`);
    for (const section of item.sections) {
      if (!section.titleEn) fail(`missing titleEn for ${item.slug}`);
      checkEnglish(`${item.slug} titleEn`, section.titleEn);
      for (const node of section.items) {
        if (!node.textEn) fail(`missing textEn for ${item.slug}`);
        checkEnglish(`${item.slug} textEn`, node.textEn);
      }
    }
  }

  const unique = items.filter((item) => item.category === 'unique').length;
  const common = items.filter((item) => item.category === 'common').length;
  equipmentFile.items = items;
  equipmentFile.meta.count = items.length;
  equipmentFile.meta.tier1 = unique;
  equipmentFile.meta.tier2 = common;
  equipmentFile.meta.unique = unique;
  equipmentFile.meta.common = common;
  equipmentFile.meta.withImages = items.filter((item) => item.image).length;
  equipmentFile.meta.cutoff = {
    ...(equipmentFile.meta.cutoff || {}),
    uniqueGear: unique,
    commonGear: common,
    unreleasedCommonGear: UNRELEASED_EQUIPMENT_SLUGS.length,
  };

  await writeJson('heroes.json', heroesFile);
  await writeJson('equipment.json', equipmentFile);

  const skillCount = heroesFile.heroes.reduce((sum, hero) => sum + hero.skills.length, 0);
  console.log(
    `Localized ${heroesFile.heroes.length} heroes (${skillCount} skills) and ${items.length} gear items ` +
      `(${unique} Unique + ${common} Common). English fields validated with 0 Vietnamese diacritics.`,
  );
}

main().catch((error) => {
  console.error('\nData localization failed:', error?.stack || error);
  process.exit(1);
});
