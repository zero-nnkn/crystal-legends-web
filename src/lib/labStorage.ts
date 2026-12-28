import { bossesById, heroesById } from './data';
import type { CompOverrides, ExperimentLog, LabExportBundle } from './types';
import { createId, todayIso } from './utils';

export const LAB_LOGS_KEY = 'crystal-legends-lab:logs:v1';
export const LAB_COMPS_KEY = 'crystal-legends-lab:comps:v1';
export const LAB_TEAM_KEY = 'crystal-legends-lab:team:v1';
export const LAB_BOSS_KEY = 'crystal-legends-lab:boss:v1';

export const COMP_SIZE = 5;

export function readStorage<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function writeStorage(key: string, value: unknown): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage can be unavailable (private mode / quota); the UI stays usable in memory.
  }
}

export function emptyTeam(): (string | null)[] {
  return Array.from({ length: COMP_SIZE }, () => null);
}

/** Validate and pad a 5-slot hero id list (dedupes, drops unknown ids). */
export function normalizeHeroSlots(input: unknown): (string | null)[] {
  const source = Array.isArray(input) ? input : [];
  const out: (string | null)[] = [];
  for (let i = 0; i < COMP_SIZE; i += 1) {
    const candidate = source[i];
    if (typeof candidate === 'string' && heroesById.has(candidate) && !out.includes(candidate)) {
      out.push(candidate);
    } else {
      out.push(null);
    }
  }
  return out;
}

export function normalizeTeam(input: unknown): (string | null)[] {
  return normalizeHeroSlots(input);
}

export function normalizeOverrides(input: unknown): CompOverrides {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return {};
  const out: CompOverrides = {};
  for (const [bossId, value] of Object.entries(input as Record<string, unknown>)) {
    if (!bossesById.has(bossId) || !value || typeof value !== 'object') continue;
    const raw = value as Record<string, unknown>;
    const safeComp = normalizeHeroSlots(raw.safeComp);
    const highRollComp = normalizeHeroSlots(raw.highRollComp);
    out[bossId] = { safeComp, highRollComp };
  }
  return out;
}

function asString(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

function parseDamage(value: unknown): number | null {
  if (typeof value === 'number') {
    return Number.isFinite(value) && value >= 0 ? Math.round(value) : null;
  }
  if (typeof value === 'string' && value.trim()) {
    const numeric = value.replace(/[^\d]/g, '');
    if (!numeric) return null;
    const parsed = Number.parseInt(numeric, 10);
    return Number.isFinite(parsed) && parsed >= 0 ? parsed : null;
  }
  return null;
}

export function normalizeLog(input: unknown): ExperimentLog | null {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return null;
  const raw = input as Record<string, unknown>;
  const bossId = typeof raw.bossId === 'string' && bossesById.has(raw.bossId) ? raw.bossId : null;
  if (!bossId) return null;
  const boss = bossesById.get(bossId);
  if (!boss) return null;

  const rawHeroIds = Array.isArray(raw.heroIds)
    ? raw.heroIds
    : Array.isArray(raw.team)
      ? raw.team
      : [];
  const rawHeroNames = Array.isArray(raw.heroNames) ? raw.heroNames : [];
  const seen = new Set<string>();
  const heroIds: string[] = [];
  const heroNames: string[] = [];
  rawHeroIds.forEach((value, index) => {
    if (typeof value !== 'string' || !value || seen.has(value)) return;
    const known = heroesById.get(value);
    const fallbackName =
      typeof rawHeroNames[index] === 'string' ? (rawHeroNames[index] as string) : '';
    if (!known && !fallbackName) return;
    seen.add(value);
    heroIds.push(value);
    heroNames.push(known ? known.name : fallbackName);
  });

  const dateRaw = asString(raw.date);
  const date = /^\d{4}-\d{2}-\d{2}$/.test(dateRaw) ? dateRaw : todayIso();
  const createdAtRaw = asString(raw.createdAt);
  const createdAt = createdAtRaw && !Number.isNaN(Date.parse(createdAtRaw)) ? createdAtRaw : new Date().toISOString();
  const id = asString(raw.id) || createId('log');

  return {
    id,
    date,
    bossId,
    bossName: boss.name,
    heroIds,
    heroNames,
    totalDamage: parseDamage(raw.totalDamage),
    timelineNotes: asString(raw.timelineNotes),
    rngResetCondition: asString(raw.rngResetCondition),
    note: asString(raw.note),
    createdAt,
  };
}

export function sortLogs(logs: ExperimentLog[]): ExperimentLog[] {
  return [...logs].sort((a, b) => {
    const byDate = b.date.localeCompare(a.date);
    if (byDate !== 0) return byDate;
    return b.createdAt.localeCompare(a.createdAt);
  });
}

export function loadLogs(): ExperimentLog[] {
  const raw = readStorage<unknown>(LAB_LOGS_KEY, []);
  if (!Array.isArray(raw)) return [];
  return sortLogs(raw.map(normalizeLog).filter((log): log is ExperimentLog => log !== null));
}

export function loadComps(): CompOverrides {
  return normalizeOverrides(readStorage<unknown>(LAB_COMPS_KEY, {}));
}

export function loadTeam(): (string | null)[] {
  return normalizeTeam(readStorage<unknown>(LAB_TEAM_KEY, null));
}

export function loadSelectedBossId(): string {
  const stored = readStorage<unknown>(LAB_BOSS_KEY, null);
  if (typeof stored === 'string' && bossesById.has(stored)) return stored;
  return Array.from(bossesById.keys())[0] ?? '';
}

export function buildExportBundle(logs: ExperimentLog[], comps: CompOverrides): LabExportBundle {
  return {
    app: 'Crystal Legends Lab',
    version: 1,
    exportedAt: new Date().toISOString(),
    logs: sortLogs(logs),
    comps,
  };
}

export interface ImportResult {
  logs: ExperimentLog[];
  comps: CompOverrides;
  compsCount: number;
}

/**
 * Accepts:
 *  - an array of experiment logs
 *  - a full export bundle: { app, version, exportedAt, logs, comps }
 *  - a partial object with just { logs: [...] } or just { comps: {...} }
 * Returns null when the JSON shape is not recognised.
 */
export function parseImportText(text: string): ImportResult | null {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return null;
  }

  let logsRaw: unknown[] = [];
  let compsRaw: unknown = null;

  if (Array.isArray(raw)) {
    logsRaw = raw;
  } else if (raw && typeof raw === 'object') {
    const obj = raw as Record<string, unknown>;
    if (Array.isArray(obj.logs)) logsRaw = obj.logs;
    else if (Array.isArray(obj.experiments)) logsRaw = obj.experiments;
    if (obj.comps && typeof obj.comps === 'object') compsRaw = obj.comps;
    if (!Array.isArray(obj.logs) && !Array.isArray(obj.experiments) && !obj.comps) return null;
  } else {
    return null;
  }

  const logs = logsRaw.map(normalizeLog).filter((log): log is ExperimentLog => log !== null);
  const comps = compsRaw ? normalizeOverrides(compsRaw) : {};
  return { logs, comps, compsCount: Object.keys(comps).length };
}

export function mergeImported(
  existingLogs: ExperimentLog[],
  existingComps: CompOverrides,
  incoming: ImportResult,
): { logs: ExperimentLog[]; comps: CompOverrides } {
  const logMap = new Map(existingLogs.map((log) => [log.id, log]));
  for (const log of incoming.logs) logMap.set(log.id, log);
  const comps: CompOverrides = { ...existingComps };
  for (const [bossId, override] of Object.entries(incoming.comps)) {
    comps[bossId] = override;
  }
  return { logs: sortLogs([...logMap.values()]), comps };
}
