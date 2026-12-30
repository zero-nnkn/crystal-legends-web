import type { Hero } from './types';

/**
 * Shared diacritic-insensitive search normalization.
 * - Decomposes Unicode, strips combining marks (all Vietnamese accents)
 * - Folds đ/Đ to d/D
 * - Lowercases and trims whitespace
 */
export function normalizeSearchText(input: string): string {
  return String(input ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .trim();
}

/** True only for printable ASCII aliases (safe to render in English mode). */
export function isAsciiAlias(alias: string): boolean {
  const trimmed = String(alias ?? '').trim();
  return trimmed.length > 0 && /^[\x20-\x7E]+$/.test(trimmed);
}

/** True when the string carries any Vietnamese diacritic (or combining mark). */
export function hasVietnameseDiacritics(input: string): boolean {
  const value = String(input ?? '');
  const VI_DIACRITIC_RE =
    /[ăâđêôơưĂÂĐÊÔƠƯáàảãạắằẳẵặấầẩẫậéèẻẽẹếềểễệíìỉĩịóòỏõọốồổỗộớờởỡợúùủũụứừửữựýỳỷỹỵ]/u;
  return (
    VI_DIACRITIC_RE.test(value) ||
    VI_DIACRITIC_RE.test(value.normalize('NFC')) ||
    /[\u0300-\u036f]/.test(value)
  );
}

export interface HeroSearchMatch {
  /** Whether the hero matches the query at all. */
  matched: boolean;
  /** True when the English name or slug matched directly. */
  directName: boolean;
  /** True when the only match came from a community alias. */
  viaAlias: boolean;
  /** The original alias that matched (when viaAlias is true). */
  matchedAlias?: string;
  /** True when the query equals an alias exactly. */
  exactAlias: boolean;
  /** Higher score surfaces stronger matches first (e.g. in the Home dropdown). */
  score: number;
}

export const EMPTY_HERO_SEARCH_MATCH: HeroSearchMatch = {
  matched: false,
  directName: false,
  viaAlias: false,
  exactAlias: false,
  score: 0,
};

type FieldMatch = { match: boolean; score: number };

function matchField(field: string, query: string, tokens: string[]): FieldMatch {
  if (!field) return { match: false, score: 0 };
  if (field === query) return { match: true, score: 105 };
  if (query.length <= 2) {
    // Short queries (e.g. PA, SK, AM) must match cleanly from the start
    // of a name/slug instead of matching random inner substrings.
    return field.startsWith(query) ? { match: true, score: 92 } : { match: false, score: 0 };
  }
  if (field.startsWith(query)) return { match: true, score: 96 };
  if (field.includes(query)) return { match: true, score: 88 };
  if (tokens.length > 1 && tokens.every((token) => field.includes(token))) {
    return { match: true, score: 82 };
  }
  return { match: false, score: 0 };
}

type AliasMatch = { match: boolean; exact: boolean; score: number };

function matchAlias(alias: string, query: string, tokens: string[]): AliasMatch {
  const normalizedAlias = normalizeSearchText(alias);
  if (!normalizedAlias) return { match: false, exact: false, score: 0 };
  if (normalizedAlias === query) return { match: true, exact: true, score: 102 };
  if (query.length <= 2) {
    // Ultra-short queries only match a short alias as an exact token.
    return { match: false, exact: false, score: 0 };
  }
  if (normalizedAlias.startsWith(query)) return { match: true, exact: false, score: 90 };
  if (normalizedAlias.includes(query)) return { match: true, exact: false, score: 84 };
  if (tokens.length > 1 && tokens.every((token) => normalizedAlias.includes(token))) {
    return { match: true, exact: false, score: 80 };
  }
  return { match: false, exact: false, score: 0 };
}

/**
 * Smart hero search across English name, slug, community aliases (VI + Dota
 * nicknames, with or without diacritics) and optional extra metadata fields.
 */
export function matchHeroSearch(
  hero: Hero,
  query: string,
  extraFields: string[] = [],
): HeroSearchMatch {
  const normalizedQuery = normalizeSearchText(query);
  if (!normalizedQuery) return { ...EMPTY_HERO_SEARCH_MATCH };
  const tokens = normalizedQuery.split(/\s+/).filter(Boolean);

  const normalizedName = normalizeSearchText(hero.name);
  const normalizedSlug = normalizeSearchText(hero.slug);
  const nameMatch = matchField(normalizedName, normalizedQuery, tokens);
  const slugMatch = matchField(normalizedSlug, normalizedQuery, tokens);
  const combinedDirectMatch =
    tokens.length > 1 &&
    tokens.every(
      (token) => normalizedName.includes(token) || normalizedSlug.includes(token),
    );
  const directScore = Math.max(
    nameMatch.score,
    slugMatch.score,
    combinedDirectMatch ? 80 : 0,
  );
  const directName = nameMatch.match || slugMatch.match || combinedDirectMatch;

  let aliasHit: { alias: string; exact: boolean; score: number } | undefined;
  const aliases = hero.aliases ?? [];
  for (const alias of aliases) {
    const result = matchAlias(alias, normalizedQuery, tokens);
    if (result.match && (!aliasHit || result.score > aliasHit.score)) {
      aliasHit = { alias, exact: result.exact, score: result.score };
    }
  }
  if (!aliasHit && normalizedQuery.length > 2 && aliases.length > 1) {
    const aliasTokens = aliases.flatMap((alias) =>
      normalizeSearchText(alias).split(/\s+/).filter(Boolean),
    );
    if (tokens.every((token) => aliasTokens.some((aliasToken) => aliasToken.includes(token)))) {
      const bestAlias =
        aliases.find((alias) => normalizeSearchText(alias).includes(normalizedQuery)) ??
        aliases.find((alias) =>
          tokens.some((token) => normalizeSearchText(alias).includes(token)),
        ) ??
        aliases[0];
      aliasHit = { alias: bestAlias, exact: false, score: 80 };
    }
  }

  const metaHaystack = normalizeSearchText(extraFields.filter(Boolean).join(' '));
  const metaMatch =
    normalizedQuery.length > 2 &&
    Boolean(metaHaystack) &&
    tokens.every((token) => metaHaystack.includes(token));

  const matched = directName || Boolean(aliasHit) || metaMatch;
  const score = Math.max(directScore, aliasHit?.score ?? 0, metaMatch ? 55 : 0);
  const viaAlias = Boolean(aliasHit) && !directName;

  return {
    matched,
    directName,
    viaAlias,
    matchedAlias: aliasHit?.alias,
    exactAlias: aliasHit?.exact ?? false,
    score,
  };
}
