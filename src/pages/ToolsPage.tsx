import { useEffect, useMemo, useRef, useState, type ComponentType, type Ref } from 'react';
import { interpolate, useI18n } from '../lib/i18n';
import {
  CRYPT_DEFAULTS,
  calculateCrypt,
  formatDdMm,
  loadCryptInputs,
  normalizeCryptInputs,
  saveCryptInputs,
  weekdayLabel,
  type CryptInputs,
} from '../lib/cryptCalculator';
import { cx, formatNumber } from '../lib/utils';
import { Breadcrumbs } from '../components/ui';

interface ToolDefinition {
  id: string;
  label: { vi: string; en: string };
  component: ComponentType;
}

const TOOLS: ToolDefinition[] = [
  {
    id: 'crypt-stamina',
    label: { vi: 'Máy tính thể lực Thám Hiểm Địa Cung', en: 'Crypt Exploration Stamina Calculator' },
    component: CryptStaminaTool,
  },
];

const NUMBER_FIELDS: Array<{
  key: keyof CryptInputs;
  labelKey: string;
  unitKey: string;
  min?: number;
  max?: number;
}> = [
  { key: 'regenPerHour', labelKey: 'defaultRegenPerHour', unitKey: 'defaultRegenPerHourUnit' },
  { key: 'coinsPerRun', labelKey: 'defaultCoinsPerRun', unitKey: 'defaultCoinsPerRunUnit' },
  { key: 'staminaPerRun', labelKey: 'defaultStaminaPerRun', unitKey: 'defaultStaminaPerRunUnit' },
  { key: 'staminaPerBuy', labelKey: 'defaultStaminaPerBuy', unitKey: 'defaultStaminaPerBuyUnit' },
  { key: 'gemsPerBuy', labelKey: 'defaultGemsPerBuy', unitKey: 'defaultGemsPerBuyUnit' },
  {
    key: 'maxBuysPerDay',
    labelKey: 'defaultMaxBuysPerDay',
    unitKey: 'defaultMaxBuysPerDayUnit',
  },
];

function parseNumericInput(raw: string): number {
  const digits = raw.replace(/[^\d]/g, '');
  if (!digits) return 0;
  const value = Number.parseInt(digits, 10);
  return Number.isFinite(value) ? value : 0;
}

function formatPercent(value: number): string {
  return `${Math.round(value)}%`;
}

function NumberField({
  id,
  label,
  value,
  unit,
  onChange,
  testId,
  min = 0,
  max,
  className,
  inputRef,
}: {
  id: string;
  label: string;
  value: number;
  unit: string;
  onChange: (next: number) => void;
  testId: string;
  min?: number;
  max?: number;
  className?: string;
  inputRef?: Ref<HTMLInputElement>;
}) {
  return (
    <label htmlFor={id} className={cx('block min-w-0', className)}>
      <span className="mb-1.5 block text-[12px] font-bold leading-snug text-inksoft">{label}</span>
      <span className="relative block">
        <input
          ref={inputRef}
          id={id}
          type="text"
          inputMode="numeric"
          pattern="[0-9]*"
          autoComplete="off"
          spellCheck={false}
          value={String(value)}
          data-testid={testId}
          onChange={(event) => {
            const parsed = parseNumericInput(event.target.value);
            const clamped =
              typeof max === 'number' ? Math.min(max, Math.max(min, parsed)) : Math.max(min, parsed);
            onChange(clamped);
          }}
          className="input w-full pr-14 text-right font-bold tabular-nums"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md bg-cream/80 px-1.5 py-0.5 text-[10px] font-bold uppercase leading-none tracking-wide text-muted"
        >
          {unit}
        </span>
      </span>
    </label>
  );
}

function CryptStaminaTool() {
  const { t, lang } = useI18n();
  const [inputs, setInputs] = useState<CryptInputs>(() => loadCryptInputs());
  const [defaultsOpen, setDefaultsOpen] = useState(false);
  const targetInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    saveCryptInputs(inputs);
  }, [inputs]);

  const result = useMemo(() => calculateCrypt(inputs), [inputs]);

  const setField = (key: keyof CryptInputs, next: number) => {
    setInputs((prev) => normalizeCryptInputs({ ...prev, [key]: next }));
  };

  const handleReset = () => {
    const next = { ...CRYPT_DEFAULTS };
    setInputs(next);
    saveCryptInputs(next);
    setDefaultsOpen(false);
  };

  const activePreset =
    inputs.targetCoins === 9600 ? 'one' : inputs.targetCoins === 19200 ? 'two' : 'custom';

  const presetCards: Array<{
    id: 'one' | 'two' | 'custom';
    label: string;
    testId: string;
    onSelect: () => void;
  }> = [
    {
      id: 'one',
      label: t.tools.presetOne,
      testId: 'crypt-preset-9600',
      onSelect: () => setField('targetCoins', 9600),
    },
    {
      id: 'two',
      label: t.tools.presetTwo,
      testId: 'crypt-preset-19200',
      onSelect: () => setField('targetCoins', 19200),
    },
    {
      id: 'custom',
      label: t.tools.presetCustom,
      testId: 'crypt-preset-custom',
      onSelect: () => targetInputRef.current?.focus(),
    },
  ];

  const stopWeekday = weekdayLabel(result.stopDate, lang);
  const stopShortDate = formatDdMm(result.stopDate);
  const todayWeekday = weekdayLabel(new Date(), lang);
  const todayShortDate = result.todayShortDate;

  const verdictTone =
    result.verdict === 'free'
      ? 'border-emerald-400/45 bg-emerald-500/15 text-emerald-100'
      : result.verdict === 'over'
        ? 'border-red-400/55 bg-red-500/15 text-red-100'
        : 'border-amber-400/50 bg-amber-500/15 text-amber-100';

  const verdictText =
    result.verdict === 'free'
      ? t.tools.verdictFree
      : result.verdict === 'over'
        ? interpolate(t.tools.verdictOver, {
            buys: formatNumber(result.buysNeeded, lang),
            max: formatNumber(result.maxAllowedBuys, lang),
          })
        : interpolate(t.tools.verdictBuy, {
            buys: formatNumber(result.buysNeeded, lang),
            gems: formatNumber(result.gemsNeeded, lang),
            weekday: stopWeekday,
            date: stopShortDate,
          });

  const progress = result.progress;
  const visibleSchedule = result.buySchedule.slice(0, 6);
  const hiddenScheduleDays = Math.max(0, result.buySchedule.length - 6);

  return (
    <div className="space-y-5" data-testid="crypt-tools-page">
      <Breadcrumbs
        items={[
          { label: t.heroes.breadcrumbRoot, to: '/' },
          { label: t.tools.breadcrumb },
        ]}
      />

      <header
        data-testid="crypt-banner"
        className="relative overflow-hidden rounded-2xl border border-[#3a4b5b] px-5 py-6 text-white shadow-[0_24px_55px_-30px_rgba(15,23,32,0.85)] sm:px-8 sm:py-8"
        style={{
          background: 'linear-gradient(125deg, #161F28 0%, #231B33 55%, #1A2630 100%)',
        }}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(42rem 18rem at 88% -20%, rgba(229,169,60,0.22), transparent 65%), radial-gradient(36rem 20rem at 6% 125%, rgba(139,92,246,0.28), transparent 65%)',
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-[0.13]"
          style={{
            backgroundImage:
              'linear-gradient(rgba(255,255,255,0.4) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.4) 1px, transparent 1px)',
            backgroundSize: '36px 36px',
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-8 bottom-0 hidden h-full w-80 sm:block"
        >
          <div className="absolute bottom-0 right-24 h-44 w-28 rounded-t-full border border-amber-300/25 bg-[linear-gradient(180deg,rgba(229,169,60,0.14),rgba(15,23,32,0.02))] shadow-[inset_0_0_38px_rgba(229,169,60,0.18)]" />
          <div className="absolute bottom-0 right-16 h-3 w-44 rounded-t-md bg-amber-200/15" />
          <div className="absolute bottom-3 right-12 h-3 w-52 rounded-t-md bg-amber-200/10" />
          <div className="absolute right-6 top-8 h-28 w-28 rounded-full border border-violet-300/20" />
          <div className="absolute right-14 top-16 h-12 w-12 rounded-full bg-amber-300/15 blur-xl" />
        </div>
        <div className="relative max-w-3xl">
          <span
            data-testid="crypt-eyebrow"
            className="inline-flex items-center rounded-full border border-amber-300/35 bg-amber-300/10 px-3 py-1 text-[10.5px] font-bold uppercase tracking-[0.12em] text-amber-200 sm:text-[11px]"
          >
            {t.tools.eyebrow}
          </span>
          <h1
            data-testid="crypt-title"
            className="mt-3 text-[27px] font-extrabold leading-tight tracking-tight text-white sm:text-[38px]"
          >
            {t.tools.title}
          </h1>
          <p
            data-testid="crypt-subtitle"
            className="mt-2 max-w-2xl text-[13px] leading-relaxed text-slate-200/90 sm:text-[14.5px]"
          >
            {t.tools.subtitle}
          </p>
        </div>
      </header>

      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-2">
        <section
          data-testid="crypt-input-card"
          className="rounded-2xl border border-borderwarm/80 bg-white p-4 shadow-[0_12px_34px_-24px_rgba(58,38,22,0.55)] sm:p-5"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h2 className="text-[17px] font-extrabold tracking-tight text-ink">
                {t.tools.inputsTitle}
              </h2>
              <p className="mt-0.5 text-[12px] leading-snug text-muted">{t.tools.inputsSub}</p>
            </div>
            <button
              type="button"
              onClick={handleReset}
              data-testid="crypt-reset"
              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-borderwarm bg-paper px-2.5 py-1.5 text-[12px] font-bold text-inksoft transition-colors hover:border-amber/70 hover:bg-amberwash/60 hover:text-ink"
            >
              {t.tools.reset}
            </button>
          </div>

          <div className="mt-4 space-y-4">
            <div>
              <p className="mb-1.5 text-[12px] font-bold text-inksoft">{t.tools.targetChoose}</p>
              <div
                role="group"
                aria-label={t.tools.presetGroupLabel}
                className="grid grid-cols-3 gap-2"
              >
                {presetCards.map((preset) => {
                  const active = activePreset === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={preset.onSelect}
                      aria-pressed={active}
                      data-testid={preset.testId}
                      className={cx(
                        'flex min-h-[52px] items-center justify-center rounded-xl border px-2 py-2 text-center text-[11.5px] font-bold leading-tight transition-colors sm:text-[12px]',
                        active
                          ? 'border-amber bg-amberwash/70 text-ink shadow-[inset_0_0_0_1px_rgba(212,134,34,0.35)]'
                          : 'border-borderwarm bg-paper text-inksoft hover:border-amber/60 hover:bg-amberwash/35',
                      )}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>
              <NumberField
                id="crypt-target-coins"
                label={t.tools.targetLabel}
                value={inputs.targetCoins}
                unit={t.tools.targetUnit}
                testId="crypt-targetCoins-input"
                inputRef={targetInputRef}
                onChange={(next) => setField('targetCoins', next)}
                className="mt-3"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <NumberField
                id="crypt-current-coins"
                label={t.tools.currentCoinsLabel}
                value={inputs.currentCoins}
                unit={t.tools.currentCoinsUnit}
                testId="crypt-currentCoins"
                onChange={(next) => setField('currentCoins', next)}
              />
              <NumberField
                id="crypt-current-stamina"
                label={t.tools.currentStaminaLabel}
                value={inputs.currentStamina}
                unit={t.tools.currentStaminaUnit}
                testId="crypt-currentStamina"
                onChange={(next) => setField('currentStamina', next)}
              />
              <NumberField
                id="crypt-remaining-days"
                label={t.tools.remainingDaysLabel}
                value={inputs.remainingDays}
                unit={t.tools.remainingDaysUnit}
                testId="crypt-remainingDays"
                min={0}
                onChange={(next) => setField('remainingDays', next)}
              />
              <NumberField
                id="crypt-remaining-hours"
                label={t.tools.remainingHoursLabel}
                value={inputs.remainingHours}
                unit={t.tools.remainingHoursUnit}
                testId="crypt-remainingHours"
                min={0}
                max={23}
                onChange={(next) => setField('remainingHours', next)}
              />
            </div>

            <div className="rounded-xl border border-borderwarm/70 bg-creamlight/45">
              <button
                type="button"
                onClick={() => setDefaultsOpen((open) => !open)}
                aria-expanded={defaultsOpen}
                aria-controls="crypt-game-defaults"
                data-testid="crypt-defaults-toggle"
                className="flex w-full items-center justify-between gap-3 rounded-xl px-3.5 py-3 text-left text-[12.5px] font-bold text-inksoft transition-colors hover:bg-amberwash/35"
              >
                <span>
                  {t.tools.defaultsToggle} {defaultsOpen ? '▴' : '▾'}
                </span>
              </button>
              {defaultsOpen && (
                <div
                  id="crypt-game-defaults"
                  data-testid="crypt-game-defaults"
                  className="border-t border-borderwarm/60 px-3.5 pb-3.5 pt-3"
                >
                  <p className="mb-3 text-[11.5px] leading-snug text-muted">
                    {t.tools.defaultsHint}
                  </p>
                  <div className="grid grid-cols-2 gap-3">
                    {NUMBER_FIELDS.map((field) => (
                      <NumberField
                        key={field.key}
                        id={`crypt-default-${field.key}`}
                        label={t.tools[field.labelKey as keyof typeof t.tools] as string}
                        value={inputs[field.key]}
                        unit={t.tools[field.unitKey as keyof typeof t.tools] as string}
                        testId={`crypt-default-${field.key}`}
                        onChange={(next) => setField(field.key, next)}
                      />
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </section>

        <section
          data-testid="crypt-result-card"
          className="relative overflow-hidden rounded-2xl border border-[rgba(229,169,60,0.3)] p-4 text-white shadow-[0_24px_50px_-30px_rgba(15,23,32,0.9)] sm:p-5"
          style={{ background: 'linear-gradient(155deg, #17232B 0%, #101920 100%)' }}
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full bg-amber-400/10 blur-3xl"
          />
          <div className="relative space-y-4">
            <div
              role="status"
              aria-live="polite"
              data-testid="crypt-verdict"
              data-verdict={result.verdict}
              className={cx(
                'rounded-xl border px-3.5 py-3 text-[13px] font-bold leading-snug sm:text-[14px]',
                verdictTone,
              )}
            >
              {verdictText}
            </div>

            <div>
              <div className="mb-2 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                <p className="text-[11.5px] font-bold uppercase tracking-[0.08em] text-white/65">
                  {t.tools.progressTitle}
                </p>
                <p className="text-[11.5px] font-semibold tabular-nums text-white/65">
                  {interpolate(t.tools.progressTarget, {
                    target: formatNumber(inputs.targetCoins, lang),
                  })}
                </p>
              </div>
              <div
                className="flex h-3 w-full overflow-hidden rounded-full bg-white/10"
                role="img"
                aria-label={`${t.tools.progressSummaryLabel}: ${t.tools.progressOwned} ${formatPercent(progress.ownedPercent)}, ${t.tools.progressRegen} ${formatPercent(progress.regenPercent)}, ${t.tools.progressBuy} ${formatPercent(progress.buyPercent)}`}
              >
                <span
                  data-testid="crypt-progress-owned"
                  data-percent={progress.ownedPercent.toFixed(2)}
                  className="h-full bg-[#22C55E] transition-[width] duration-300"
                  style={{ width: `${progress.ownedPercent}%` }}
                />
                <span
                  data-testid="crypt-progress-regen"
                  data-percent={progress.regenPercent.toFixed(2)}
                  className="h-full bg-[#38BDF8] transition-[width] duration-300"
                  style={{ width: `${progress.regenPercent}%` }}
                />
                <span
                  data-testid="crypt-progress-buy"
                  data-percent={progress.buyPercent.toFixed(2)}
                  className="h-full bg-[#F59E0B] transition-[width] duration-300"
                  style={{ width: `${progress.buyPercent}%` }}
                />
              </div>
              <div
                data-testid="crypt-progress-summary"
                className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11.5px] font-semibold text-white/80"
              >
                <span data-testid="crypt-progress-legend-owned" className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-[#22C55E]" aria-hidden="true" />
                  {t.tools.progressOwned} {formatPercent(progress.ownedPercent)}
                </span>
                <span data-testid="crypt-progress-legend-regen" className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-[#38BDF8]" aria-hidden="true" />
                  {t.tools.progressRegen} {formatPercent(progress.regenPercent)}
                </span>
                <span data-testid="crypt-progress-legend-buy" className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-[#F59E0B]" aria-hidden="true" />
                  {t.tools.progressBuy} {formatPercent(progress.buyPercent)}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 sm:gap-3">
              <div
                data-testid="crypt-kpi-buys"
                className="rounded-xl border border-[rgba(229,169,60,0.45)] bg-[rgba(245,158,11,0.14)] px-2.5 py-3 sm:px-3.5"
              >
                <p className="text-[10.5px] font-bold uppercase leading-tight tracking-[0.05em] text-amber-200/90">
                  {t.tools.kpiBuys}
                </p>
                <p
                  data-testid="crypt-kpi-buys-value"
                  className="mt-1 text-[24px] font-extrabold leading-none tabular-nums text-amber-100 sm:text-[28px]"
                >
                  {formatNumber(result.buysNeeded, lang)}
                </p>
                <p
                  data-testid="crypt-kpi-buys-sub"
                  className="mt-1.5 text-[11px] font-semibold text-white/65"
                >
                  {interpolate(t.tools.daysCount, { count: result.buyDays })}
                </p>
              </div>
              <div
                data-testid="crypt-kpi-gems"
                className="rounded-xl border border-white/10 bg-white/[0.05] px-2.5 py-3 sm:px-3.5"
              >
                <p className="text-[10.5px] font-bold uppercase leading-tight tracking-[0.05em] text-white/60">
                  {t.tools.kpiGems}
                </p>
                <p
                  data-testid="crypt-kpi-gems-value"
                  className="mt-1 text-[24px] font-extrabold leading-none tabular-nums text-white sm:text-[28px]"
                >
                  {formatNumber(result.gemsNeeded, lang)}
                </p>
                <p
                  data-testid="crypt-kpi-gems-sub"
                  className="mt-1.5 text-[11px] font-semibold text-white/60"
                >
                  {t.tools.kpiGemsUnit}
                </p>
              </div>
              <div
                data-testid="crypt-kpi-stop"
                className="rounded-xl border border-white/10 bg-white/[0.05] px-2.5 py-3 sm:px-3.5"
              >
                <p className="text-[10.5px] font-bold uppercase leading-tight tracking-[0.05em] text-white/60">
                  {t.tools.kpiStop}
                </p>
                <p
                  data-testid="crypt-kpi-stop-value"
                  className="mt-1 text-[20px] font-extrabold leading-tight tabular-nums text-white sm:text-[24px]"
                >
                  {result.buysNeeded === 0 ? t.tools.today : stopShortDate}
                </p>
                <p
                  data-testid="crypt-kpi-stop-sub"
                  className="mt-1.5 text-[11px] font-semibold leading-tight text-white/60"
                >
                  {result.buysNeeded === 0
                    ? `${todayWeekday}, ${todayShortDate}`
                    : stopWeekday}
                </p>
              </div>
            </div>

            {result.buysNeeded > 0 && (
              <div data-testid="crypt-schedule">
                <p className="mb-2 text-[11.5px] font-bold uppercase tracking-[0.08em] text-white/65">
                  {t.tools.scheduleTitle}
                </p>
                <div className="flex flex-wrap items-center gap-1.5">
                  {visibleSchedule.map((entry) => (
                    <span
                      key={entry.offset}
                      data-testid="crypt-daily-pill"
                      className="inline-flex items-center rounded-full border border-white/10 bg-white/[0.06] px-2.5 py-1 text-[11.5px] font-semibold leading-none text-slate-100"
                    >
                      {interpolate(t.tools.scheduleBuy, {
                        date: entry.shortDate,
                        count: entry.buys,
                      })}
                    </span>
                  ))}
                  {hiddenScheduleDays > 0 && (
                    <span
                      data-testid="crypt-more-days"
                      className="inline-flex items-center rounded-full border border-white/10 bg-white/[0.06] px-2.5 py-1 text-[11.5px] font-semibold leading-none text-slate-200"
                    >
                      {interpolate(t.tools.scheduleMore, { count: hiddenScheduleDays })}
                    </span>
                  )}
                  <span
                    data-testid="crypt-stop-pill"
                    className="inline-flex items-center rounded-full border border-emerald-400/40 bg-emerald-500/15 px-2.5 py-1 text-[11.5px] font-bold leading-none text-emerald-200"
                  >
                    {interpolate(t.tools.scheduleStop, { date: stopShortDate })}
                  </span>
                </div>
              </div>
            )}

            <div>
              <p className="mb-2 text-[11.5px] font-bold uppercase tracking-[0.08em] text-white/65">
                {t.tools.breakdownTitle}
              </p>
              <dl className="grid grid-cols-2 gap-2 sm:gap-2.5">
                <div className="rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2.5">
                  <dt className="text-[11px] font-semibold leading-snug text-white/60">
                    {t.tools.coinsNeeded}
                  </dt>
                  <dd
                    data-testid="crypt-breakdown-missing"
                    className="mt-0.5 text-[15px] font-extrabold tabular-nums text-white"
                  >
                    {formatNumber(result.missingCoins, lang)}
                  </dd>
                </div>
                <div className="rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2.5">
                  <dt className="text-[11px] font-semibold leading-snug text-white/60">
                    {t.tools.sweepsNeeded}
                  </dt>
                  <dd
                    data-testid="crypt-breakdown-runs"
                    className="mt-0.5 text-[15px] font-extrabold tabular-nums text-white"
                  >
                    {formatNumber(result.runsNeeded, lang)}
                  </dd>
                </div>
                <div className="rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2.5">
                  <dt className="text-[11px] font-semibold leading-snug text-white/60">
                    {interpolate(t.tools.regenStamina, {
                      hours: formatNumber(result.totalHours, lang),
                    })}
                  </dt>
                  <dd
                    data-testid="crypt-breakdown-regen"
                    className="mt-0.5 text-[15px] font-extrabold tabular-nums text-white"
                  >
                    {formatNumber(result.regenStamina, lang)}
                  </dd>
                </div>
                <div className="rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2.5">
                  <dt className="text-[11px] font-semibold leading-snug text-white/60">
                    {t.tools.staminaToBuy}
                  </dt>
                  <dd
                    data-testid="crypt-breakdown-buy"
                    className="mt-0.5 text-[15px] font-extrabold tabular-nums text-white"
                  >
                    {formatNumber(result.staminaToBuy, lang)}
                  </dd>
                </div>
                <div className="rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2.5">
                  <dt className="text-[11px] font-semibold leading-snug text-white/60">
                    {t.tools.totalStamina}
                  </dt>
                  <dd
                    data-testid="crypt-breakdown-total"
                    className="mt-0.5 text-[15px] font-extrabold tabular-nums text-white"
                  >
                    {formatNumber(result.staminaNeeded, lang)}
                  </dd>
                </div>
                <div className="rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2.5">
                  <dt className="text-[11px] font-semibold leading-snug text-white/60">
                    {interpolate(t.tools.finalCoins, {
                      excess: formatNumber(result.excessCoins, lang),
                    })}
                  </dt>
                  <dd
                    data-testid="crypt-breakdown-final"
                    className="mt-0.5 text-[15px] font-extrabold tabular-nums text-white"
                  >
                    {formatNumber(result.finalCoins, lang)}
                  </dd>
                </div>
              </dl>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}

export function ToolsPage() {
  const { t, lang } = useI18n();
  const [activeToolId, setActiveToolId] = useState(TOOLS[0].id);
  const activeTool = TOOLS.find((tool) => tool.id === activeToolId) ?? TOOLS[0];
  const ActiveTool = activeTool.component;

  return (
    <div className="space-y-4">
      {TOOLS.length > 1 && (
        <div
          role="tablist"
          aria-label={t.tools.tabsLabel}
          data-testid="tools-tablist"
          className="flex flex-wrap gap-1.5"
        >
          {TOOLS.map((tool) => {
            const active = tool.id === activeTool.id;
            return (
              <button
                key={tool.id}
                type="button"
                role="tab"
                aria-selected={active}
                data-testid={`tool-tab-${tool.id}`}
                onClick={() => setActiveToolId(tool.id)}
                className={cx(
                  'rounded-full border px-3 py-1.5 text-[12px] font-bold transition-colors',
                  active
                    ? 'border-amber bg-amberwash/70 text-ink'
                    : 'border-borderwarm bg-paper/85 text-inksoft hover:border-teal/60 hover:bg-tealwash/60 hover:text-tealdeep',
                )}
              >
                {tool.label[lang]}
              </button>
            );
          })}
        </div>
      )}
      <ActiveTool />
    </div>
  );
}
