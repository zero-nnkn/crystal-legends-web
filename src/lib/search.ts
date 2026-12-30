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

/**
 * Splits text into normalized words (letters + digits only).
 * Punctuation and whitespace are word boundaries, so "Shiva's Guard" becomes
 * ["shiva", "s", "guard"] and "Tóc hồng" becomes ["toc", "hong"].
 */
export function normalizedWords(input: string): string[] {
  return normalizeSearchText(input)
    .split(/[^a-z0-9]+/)
    .filter(Boolean);
}

/**
 * True when every query token matches the START of at least one word in the
 * haystack. Never matches in the middle of a word ("hong" must not match
 * "khong"), while still supporting natural partial typing ("slaugh" ->
 * "Slaughterflower", "mael" -> "Maelstrom").
 */
export function matchesWordPrefixes(haystack: string, query: string): boolean {
  const tokens = normalizedWords(query);
  if (!tokens.length) return false;
  const words = normalizedWords(haystack);
  if (!words.length) return false;
  return tokens.every((token) => words.some((word) => word.startsWith(token)));
}

/**
 * True only when the complete normalized query appears as a contiguous run of
 * whole words in the haystack. Used for optional long-description search so
 * scattered tokens across effect paragraphs never produce false positives.
 */
export function containsExactPhrase(haystack: string, query: string): boolean {
  const queryWords = normalizedWords(query);
  if (!queryWords.length) return false;
  const words = normalizedWords(haystack);
  if (queryWords.length > words.length) return false;
  for (let start = 0; start <= words.length - queryWords.length; start += 1) {
    let matches = true;
    for (let offset = 0; offset < queryWords.length; offset += 1) {
      if (words[start + offset] !== queryWords[offset]) {
        matches = false;
        break;
      }
    }
    if (matches) return true;
  }
  return false;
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

function matchField(field: string, query: string): FieldMatch {
  if (!field) return { match: false, score: 0 };
  if (field === query) return { match: true, score: 105 };
  const words = normalizedWords(field);
  if (!words.length) return { match: false, score: 0 };
  if (query.length <= 2) {
    // Short queries (e.g. PA, SK, AM) must match cleanly from the start
    // of a name/slug instead of matching random inner substrings.
    return field.startsWith(query) ? { match: true, score: 92 } : { match: false, score: 0 };
  }
  if (field.startsWith(query)) return { match: true, score: 96 };
  if (matchesWordPrefixes(field, query)) {
    return { match: true, score: words.some((word) => word.startsWith(query)) ? 92 : 84 };
  }
  return { match: false, score: 0 };
}

type AliasMatch = { match: boolean; exact: boolean; score: number };

function matchAlias(alias: string, query: string): AliasMatch {
  const normalizedAlias = normalizeSearchText(alias);
  if (!normalizedAlias) return { match: false, exact: false, score: 0 };
  if (normalizedAlias === query) return { match: true, exact: true, score: 102 };
  if (query.length <= 2) {
    // Ultra-short queries only match a short alias as an exact token.
    return { match: false, exact: false, score: 0 };
  }
  if (normalizedAlias.startsWith(query)) return { match: true, exact: false, score: 90 };
  if (matchesWordPrefixes(normalizedAlias, query)) {
    return {
      match: true,
      exact: false,
      score: normalizedWords(normalizedAlias).some((word) => word === query) ? 86 : 80,
    };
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
  const nameMatch = matchField(normalizedName, normalizedQuery);
  const slugMatch = matchField(normalizedSlug, normalizedQuery);
  const combinedDirectMatch =
    tokens.length > 1 &&
    matchesWordPrefixes(`${normalizedName} ${normalizedSlug}`, normalizedQuery);
  const directScore = Math.max(
    nameMatch.score,
    slugMatch.score,
    combinedDirectMatch ? 80 : 0,
  );
  const directName = nameMatch.match || slugMatch.match || combinedDirectMatch;

  let aliasHit: { alias: string; exact: boolean; score: number } | undefined;
  const aliases = hero.aliases ?? [];
  for (const alias of aliases) {
    const result = matchAlias(alias, normalizedQuery);
    if (result.match && (!aliasHit || result.score > aliasHit.score)) {
      aliasHit = { alias, exact: result.exact, score: result.score };
    }
  }
  if (!aliasHit && normalizedQuery.length > 2 && aliases.length > 1) {
    const aliasWords = aliases.flatMap((alias) => normalizedWords(alias));
    if (tokens.every((token) => aliasWords.some((word) => word.startsWith(token)))) {
      const bestAlias =
        aliases.find((alias) => normalizedWords(alias).join(' ') === tokens.join(' ')) ??
        aliases.find((alias) => matchesWordPrefixes(alias, normalizedQuery)) ??
        aliases.find((alias) =>
          tokens.some((token) => normalizedWords(alias).some((word) => word.startsWith(token))),
        ) ??
        aliases[0];
      aliasHit = { alias: bestAlias, exact: false, score: 80 };
    }
  }

  const metaHaystack = normalizeSearchText(extraFields.filter(Boolean).join(' '));
  const metaMatch =
    normalizedQuery.length > 2 &&
    Boolean(metaHaystack) &&
    matchesWordPrefixes(metaHaystack, normalizedQuery);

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
