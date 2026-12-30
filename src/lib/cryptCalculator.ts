import type { Lang } from './i18n';

export const CRYPT_STORAGE_KEY = 'cl_tool_crypt_stamina_v1';

export interface CryptInputs {
  targetCoins: number;
  currentCoins: number;
  currentStamina: number;
  remainingDays: number;
  remainingHours: number;
  regenPerHour: number;
  coinsPerRun: number;
  staminaPerRun: number;
  staminaPerBuy: number;
  gemsPerBuy: number;
  maxBuysPerDay: number;
}

export const CRYPT_DEFAULTS: CryptInputs = {
  targetCoins: 19200,
  currentCoins: 0,
  currentStamina: 0,
  remainingDays: 13,
  remainingHours: 0,
  regenPerHour: 10,
  coinsPerRun: 80,
  staminaPerRun: 12,
  staminaPerBuy: 60,
  gemsPerBuy: 50,
  maxBuysPerDay: 2,
};

export type CryptVerdict = 'free' | 'buy' | 'over';

export interface CryptDailyBuy {
  offset: number;
  date: Date;
  shortDate: string;
  buys: number;
}

export interface CryptProgress {
  ownedPercent: number;
  regenPercent: number;
  buyPercent: number;
  ownedCoins: number;
  regenCoins: number;
  buyCoins: number;
}

export interface CryptResult {
  missingCoins: number;
  runsNeeded: number;
  staminaNeeded: number;
  totalHours: number;
  regenStamina: number;
  staminaToBuy: number;
  buysNeeded: number;
  buyDays: number;
  gemsNeeded: number;
  finalCoins: number;
  excessCoins: number;
  maxAllowedBuys: number;
  isOverLimit: boolean;
  verdict: CryptVerdict;
  progress: CryptProgress;
  buySchedule: CryptDailyBuy[];
  stopDate: Date;
  stopWeekday: string;
  stopShortDate: string;
  todayWeekday: string;
  todayShortDate: string;
}

const NUMERIC_KEYS: Array<keyof CryptInputs> = [
  'targetCoins',
  'currentCoins',
  'currentStamina',
  'remainingDays',
  'remainingHours',
  'regenPerHour',
  'coinsPerRun',
  'staminaPerRun',
  'staminaPerBuy',
  'gemsPerBuy',
  'maxBuysPerDay',
];

function clampNumber(value: unknown, fallback: number, min = 0, max = Number.MAX_SAFE_INTEGER): number {
  const parsed =
    typeof value === 'number'
      ? value
      : typeof value === 'string'
        ? Number.parseInt(value.replace(/[^\d]/g, ''), 10)
        : Number.NaN;
  if (!Number.isFinite(parsed)) return fallback;
  return Math.min(max, Math.max(min, Math.floor(parsed)));
}

export function normalizeCryptInputs(raw: unknown): CryptInputs {
  const source = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  const next = { ...CRYPT_DEFAULTS };
  for (const key of NUMERIC_KEYS) {
    if (!(key in source)) continue;
    if (key === 'remainingHours') {
      next[key] = clampNumber(source[key], CRYPT_DEFAULTS[key], 0, 23);
    } else {
      next[key] = clampNumber(source[key], CRYPT_DEFAULTS[key], 0);
    }
  }
  return next;
}

export function loadCryptInputs(): CryptInputs {
  if (typeof window === 'undefined') return { ...CRYPT_DEFAULTS };
  try {
    const raw = window.localStorage.getItem(CRYPT_STORAGE_KEY);
    if (!raw) return { ...CRYPT_DEFAULTS };
    return normalizeCryptInputs(JSON.parse(raw));
  } catch {
    return { ...CRYPT_DEFAULTS };
  }
}

export function saveCryptInputs(inputs: CryptInputs): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(CRYPT_STORAGE_KEY, JSON.stringify(inputs));
  } catch {
    // ignore storage access errors
  }
}

export function localDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

export function addCalendarDays(date: Date, days: number): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
}

export function formatDdMm(date: Date): string {
  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  return `${day}/${month}`;
}

const WEEKDAYS_VI = ['Chủ Nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];
const WEEKDAYS_EN = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export function weekdayLabel(date: Date, lang: Lang): string {
  const index = date.getDay();
  return lang === 'vi' ? WEEKDAYS_VI[index] : WEEKDAYS_EN[index];
}

export function calculateCrypt(inputs: CryptInputs, today: Date = new Date()): CryptResult {
  const safeCoinsPerRun = Math.max(1, inputs.coinsPerRun);
  const safeStaminaPerRun = Math.max(1, inputs.staminaPerRun);
  const safeStaminaPerBuy = Math.max(1, inputs.staminaPerBuy);
  const safeMaxBuysPerDay = Math.max(1, inputs.maxBuysPerDay);

  const missingCoins = Math.max(0, inputs.targetCoins - inputs.currentCoins);
  const runsNeeded = Math.ceil(missingCoins / safeCoinsPerRun);
  const staminaNeeded = runsNeeded * inputs.staminaPerRun;
  const totalHours =
    inputs.remainingDays * 24 + Math.min(23, Math.max(0, inputs.remainingHours));
  const regenStamina = totalHours * inputs.regenPerHour;
  const staminaToBuy = Math.max(0, staminaNeeded - inputs.currentStamina - regenStamina);
  const buysNeeded = Math.ceil(staminaToBuy / safeStaminaPerBuy);
  const buyDays = Math.ceil(buysNeeded / safeMaxBuysPerDay);
  const gemsNeeded = buysNeeded * inputs.gemsPerBuy;
  const finalCoins = inputs.currentCoins + runsNeeded * inputs.coinsPerRun;
  const excessCoins = Math.max(0, finalCoins - inputs.targetCoins);
  const maxAllowedBuys =
    inputs.maxBuysPerDay * (inputs.remainingDays + (inputs.remainingHours > 0 ? 1 : 0));
  const isOverLimit = buysNeeded > maxAllowedBuys;

  const verdict: CryptVerdict =
    buysNeeded === 0 ? 'free' : isOverLimit ? 'over' : 'buy';

  const todayDate = localDay(today);

  // Progress breakdown: owned stamina + coins first, then free regen, then purchases.
  const ownedStaminaRuns = Math.min(
    runsNeeded,
    Math.floor(Math.max(0, inputs.currentStamina) / safeStaminaPerRun),
  );
  const ownedTargetCoins = Math.min(
    Math.max(0, inputs.targetCoins),
    Math.max(0, inputs.currentCoins) + ownedStaminaRuns * inputs.coinsPerRun,
  );
  const remainingRuns = Math.max(0, runsNeeded - ownedStaminaRuns);
  const regenRuns = Math.min(
    remainingRuns,
    Math.floor(Math.max(0, regenStamina) / safeStaminaPerRun),
  );
  const regenTargetCoins = Math.min(
    Math.max(0, inputs.targetCoins - ownedTargetCoins),
    regenRuns * inputs.coinsPerRun,
  );
  const buyTargetCoins = Math.max(
    0,
    Math.max(0, inputs.targetCoins) - ownedTargetCoins - regenTargetCoins,
  );
  const progressBase = inputs.targetCoins > 0 ? inputs.targetCoins : 1;
  const ownedPercent = (ownedTargetCoins / progressBase) * 100;
  const regenPercent = (regenTargetCoins / progressBase) * 100;
  const buyPercent = (buyTargetCoins / progressBase) * 100;

  const buySchedule: CryptDailyBuy[] = [];
  for (let day = 0; day < buyDays; day += 1) {
    const remainingBuys = buysNeeded - day * safeMaxBuysPerDay;
    const buys = Math.min(safeMaxBuysPerDay, Math.max(0, remainingBuys));
    if (buys <= 0) break;
    const date = addCalendarDays(todayDate, day);
    buySchedule.push({
      offset: day,
      date,
      shortDate: formatDdMm(date),
      buys,
    });
  }

  const stopDate = addCalendarDays(todayDate, buyDays);

  return {
    missingCoins,
    runsNeeded,
    staminaNeeded,
    totalHours,
    regenStamina,
    staminaToBuy,
    buysNeeded,
    buyDays,
    gemsNeeded,
    finalCoins,
    excessCoins,
    maxAllowedBuys,
    isOverLimit,
    verdict,
    progress: {
      ownedPercent,
      regenPercent,
      buyPercent,
      ownedCoins: ownedTargetCoins,
      regenCoins: regenTargetCoins,
      buyCoins: buyTargetCoins,
    },
    buySchedule,
    stopDate,
    stopWeekday: weekdayLabel(stopDate, 'vi'),
    stopShortDate: formatDdMm(stopDate),
    todayWeekday: weekdayLabel(todayDate, 'vi'),
    todayShortDate: formatDdMm(todayDate),
  };
}
