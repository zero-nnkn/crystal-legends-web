import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
} from 'react';
import { Link } from 'react-router-dom';
import { useI18n, interpolate } from '../lib/i18n';
import {
  ATTRIBUTE_KEYS,
  ATTRIBUTE_META,
  attributeLabel,
  bossDisplayName,
  bosses,
  bossesById,
  getAttributeMeta,
  heroes,
  heroesById,
  heroMatchesQuery,
} from '../lib/data';
import type { AttributeKey, Boss, ExperimentLog } from '../lib/types';
import {
  COMP_SIZE,
  buildExportBundle,
  emptyTeam,
  loadComps,
  loadLogs,
  loadSelectedBossId,
  loadTeam,
  mergeImported,
  normalizeHeroSlots,
  parseImportText,
  sortLogs,
  writeStorage,
  LAB_BOSS_KEY,
  LAB_COMPS_KEY,
  LAB_LOGS_KEY,
  LAB_TEAM_KEY,
} from '../lib/labStorage';
import { createId, cx, downloadTextFile, formatDate, formatNumber, todayIso } from '../lib/utils';
import { AttributeBadge, PageHero, SearchInput, SectionHeading } from '../components/ui';
import {
  IconArrowRight,
  IconCalendar,
  IconCheck,
  IconClock,
  IconDownload,
  IconFlask,
  IconInfo,
  IconPlus,
  IconSave,
  IconSparkles,
  IconSwords,
  IconTrash,
  IconUpload,
  IconX,
} from '../components/Icons';

interface Toast {
  kind: 'success' | 'error' | 'info';
  message: string;
}

const DAMAGE_TYPE_META: Record<string, { vi: string; en: string; className: string }> = {
  physical: { vi: 'Vật lý', en: 'Physical', className: 'border-rose-400/35 bg-rose-500/10 text-rose-200' },
  magic: { vi: 'Phép', en: 'Magic', className: 'border-sky-400/35 bg-sky-500/10 text-sky-200' },
  hybrid: { vi: 'Hỗn hợp', en: 'Hybrid', className: 'border-amber-400/35 bg-amber-500/10 text-amber-200' },
};

function DamageTypePill({ type }: { type: string }) {
  const { lang } = useI18n();
  const meta = DAMAGE_TYPE_META[type] ?? {
    vi: type,
    en: type,
    className: 'border-slate-400/35 bg-slate-500/10 text-slate-200',
  };
  return (
    <span
      className={cx(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-bold',
        meta.className,
      )}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true" />
      {lang === 'vi' ? meta.vi : meta.en}
    </span>
  );
}

function HeroMonogram({ name, attribute, size = 'md' }: { name: string; attribute?: AttributeKey; size?: 'sm' | 'md' }) {
  const meta = getAttributeMeta(attribute);
  return (
    <span
      className={cx(
        'relative flex shrink-0 items-center justify-center overflow-hidden rounded-xl border bg-gradient-to-br font-extrabold text-white',
        meta.borderClass,
        meta.gradientClass,
        size === 'sm' ? 'h-7 w-7 text-[11px]' : 'h-10 w-10 text-sm',
      )}
      aria-hidden="true"
    >
      <span className="absolute inset-[1.5px] rounded-[9px] bg-slate-950/75" />
      <span className={cx('relative', meta.textClass)}>{(name.trim().charAt(0) || '?').toUpperCase()}</span>
    </span>
  );
}

function CompSlots({
  slots,
  tone,
}: {
  slots: (string | null)[];
  tone: 'safe' | 'highroll';
}) {
  const { t } = useI18n();
  return (
    <div className="grid grid-cols-5 gap-1.5">
      {Array.from({ length: COMP_SIZE }, (_, index) => {
        const heroId = slots[index];
        const hero = heroId ? heroesById.get(heroId) : undefined;
        return (
          <div
            key={index}
            className={cx(
              'flex min-w-0 flex-col items-center gap-1 rounded-xl border px-1.5 py-2 text-center',
              hero
                ? tone === 'safe'
                  ? 'border-emerald-400/30 bg-emerald-400/[0.07]'
                  : 'border-amber-400/30 bg-amber-400/[0.07]'
                : 'border-dashed border-white/12 bg-white/[0.015]',
            )}
          >
            <span className="text-[9px] font-bold uppercase tracking-wider text-slate-500">
              {interpolate(t.lab.slot, { n: index + 1 })}
            </span>
            {hero ? (
              <>
                <HeroMonogram name={hero.name} attribute={hero.attribute} size="sm" />
                <span className="line-clamp-2 break-words text-[11px] font-bold leading-tight text-slate-100">
                  {hero.name}
                </span>
              </>
            ) : (
              <>
                <span className="flex h-7 w-7 items-center justify-center rounded-lg border border-dashed border-white/15 text-slate-600">
                  <IconPlus size={13} />
                </span>
                <span className="text-[10px] text-slate-600">{t.lab.emptySlot}</span>
              </>
            )}
          </div>
        );
      })}
    </div>
  );
}

function CompPanel({
  title,
  description,
  slots,
  tone,
  canSave,
  onSave,
  saveLabel,
  hasOverride,
  onClear,
}: {
  title: string;
  description: string;
  slots: (string | null)[];
  tone: 'safe' | 'highroll';
  canSave: boolean;
  onSave: () => void;
  saveLabel: string;
  hasOverride: boolean;
  onClear: () => void;
}) {
  const { t } = useI18n();
  return (
    <div
      className={cx(
        'rounded-2xl border p-3.5',
        tone === 'safe'
          ? 'border-emerald-400/20 bg-emerald-400/[0.035]'
          : 'border-amber-400/20 bg-amber-400/[0.035]',
      )}
    >
      <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3
            className={cx(
              'flex items-center gap-1.5 text-sm font-extrabold uppercase tracking-wide',
              tone === 'safe' ? 'text-emerald-200' : 'text-amber-200',
            )}
          >
            {tone === 'safe' ? '🛡' : '⚡'} {title}
          </h3>
          <p className="mt-0.5 text-[11px] text-slate-400">{description}</p>
        </div>
        {hasOverride && (
          <button type="button" onClick={onClear} className="chip px-2.5 py-1 text-[11px]">
            {t.lab.clearComp}
          </button>
        )}
      </div>
      <CompSlots slots={slots} tone={tone} />
      <button
        type="button"
        onClick={onSave}
        disabled={!canSave}
        title={canSave ? saveLabel : t.lab.needFullTeam}
        className="btn mt-3 w-full px-3 py-2 text-xs"
      >
        <IconSave size={14} />
        {saveLabel}
      </button>
    </div>
  );
}

export function LabPage() {
  const { t, lang } = useI18n();

  const [selectedBossId, setSelectedBossId] = useState<string>(loadSelectedBossId);
  const [team, setTeam] = useState<(string | null)[]>(loadTeam);
  const [comps, setComps] = useState(loadComps);
  const [logs, setLogs] = useState<ExperimentLog[]>(loadLogs);
  const [logFilter, setLogFilter] = useState<string>('all');
  const [toast, setToast] = useState<Toast | null>(null);
  const [pickerQuery, setPickerQuery] = useState('');
  const [pickerAttr, setPickerAttr] = useState<AttributeKey | 'all'>('all');
  const [form, setForm] = useState({
    date: todayIso(),
    totalDamage: '',
    timelineNotes: '',
    rngResetCondition: '',
    note: '',
  });

  const fileInputRef = useRef<HTMLInputElement>(null);
  const timelineRef = useRef<HTMLTextAreaElement>(null);

  const boss: Boss = bossesById.get(selectedBossId) ?? bosses[0];
  const selectedBoss = boss;

  // Persist lab state to localStorage.
  useEffect(() => {
    writeStorage(LAB_TEAM_KEY, team);
  }, [team]);
  useEffect(() => {
    writeStorage(LAB_COMPS_KEY, comps);
  }, [comps]);
  useEffect(() => {
    writeStorage(LAB_LOGS_KEY, logs);
  }, [logs]);
  useEffect(() => {
    writeStorage(LAB_BOSS_KEY, selectedBossId);
  }, [selectedBossId]);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = window.setTimeout(() => setToast(null), 4800);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const showToast = useCallback((kind: Toast['kind'], message: string) => {
    setToast({ kind, message });
  }, []);

  const filledTeam = useMemo(
    () => team.filter((id): id is string => typeof id === 'string' && heroesById.has(id)),
    [team],
  );
  const isFull = filledTeam.length === COMP_SIZE;
  const selectedSet = useMemo(() => new Set(filledTeam), [filledTeam]);

  const override = comps[boss.id];
  const safeSlots = normalizeHeroSlots(override ? override.safeComp : boss.safeComp);
  const highSlots = normalizeHeroSlots(override ? override.highRollComp : boss.highRollComp);
  const hasOverride = Boolean(override);

  const pickerResults = useMemo(() => {
    return heroes.filter((hero) => {
      if (pickerAttr !== 'all' && hero.attribute !== pickerAttr) return false;
      if (pickerQuery.trim() && !heroMatchesQuery(hero, pickerQuery)) return false;
      return true;
    });
  }, [pickerAttr, pickerQuery]);

  const filteredLogs = useMemo(
    () => (logFilter === 'all' ? logs : logs.filter((log) => log.bossId === logFilter)),
    [logs, logFilter],
  );

  const toggleHero = (heroId: string) => {
    if (selectedSet.has(heroId)) {
      setTeam((prev) => prev.map((id) => (id === heroId ? null : id)));
      return;
    }
    if (isFull) {
      showToast('error', t.lab.teamFull);
      return;
    }
    setTeam((prev) => {
      const next = [...prev];
      const emptyIndex = next.findIndex((id) => !id);
      if (emptyIndex >= 0) next[emptyIndex] = heroId;
      return next;
    });
  };

  const removeAt = (index: number) => {
    setTeam((prev) => {
      const next = [...prev];
      next[index] = null;
      return next;
    });
  };

  const handleSaveComp = (kind: 'safeComp' | 'highRollComp') => {
    if (!isFull) {
      showToast('error', t.lab.needFullTeam);
      return;
    }
    setComps((prev) => {
      const current = prev[boss.id];
      const baseSafe = normalizeHeroSlots(current ? current.safeComp : boss.safeComp);
      const baseHigh = normalizeHeroSlots(current ? current.highRollComp : boss.highRollComp);
      return {
        ...prev,
        [boss.id]: {
          safeComp: kind === 'safeComp' ? [...team] : baseSafe,
          highRollComp: kind === 'highRollComp' ? [...team] : baseHigh,
        },
      };
    });
    showToast(
      'success',
      interpolate(t.lab.compSaved, {
        kind: kind === 'safeComp' ? t.lab.safeComp : t.lab.highRollComp,
        boss: bossDisplayName(boss, lang),
      }),
    );
  };

  const handleClearComp = () => {
    setComps((prev) => {
      const next = { ...prev };
      delete next[boss.id];
      return next;
    });
    showToast('info', t.lab.compCleared);
  };

  const insertCheckpoint = (time: string) => {
    setForm((prev) => {
      const current = prev.timelineNotes;
      let next: string;
      if (!current.trim()) next = `${time} `;
      else if (/[\s·,;|-]$/.test(current)) next = `${current}${time} `;
      else next = `${current} · ${time} `;
      return { ...prev, timelineNotes: next };
    });
    timelineRef.current?.focus();
  };

  const handleSaveLog = (event: FormEvent) => {
    event.preventDefault();
    if (!selectedBoss || !isFull || !form.date) {
      showToast('error', t.lab.logError);
      return;
    }
    const damageValue = form.totalDamage.trim();
    const damage = Number(damageValue);
    if (!damageValue || !Number.isFinite(damage) || damage < 0) {
      showToast('error', t.lab.logErrorDamage);
      return;
    }
    const newLog: ExperimentLog = {
      id: createId('log'),
      date: form.date,
      bossId: selectedBoss.id,
      bossName: selectedBoss.name,
      heroIds: filledTeam,
      heroNames: filledTeam.map((id) => heroesById.get(id)?.name ?? ''),
      totalDamage: Math.round(damage),
      timelineNotes: form.timelineNotes.trim(),
      rngResetCondition: form.rngResetCondition.trim(),
      note: form.note.trim(),
      createdAt: new Date().toISOString(),
    };
    setLogs((prev) => sortLogs([newLog, ...prev]));
    setForm((prev) => ({
      ...prev,
      totalDamage: '',
      timelineNotes: '',
      rngResetCondition: '',
      note: '',
    }));
    setLogFilter('all');
    showToast('success', t.lab.logSaved);
  };

  const handleDeleteLog = (id: string) => {
    if (!window.confirm(t.lab.confirmDeleteLog)) return;
    setLogs((prev) => prev.filter((log) => log.id !== id));
  };

  const handleClearLogs = () => {
    if (logs.length === 0) return;
    if (!window.confirm(t.lab.confirmClearLogs)) return;
    setLogs([]);
    setLogFilter('all');
    showToast('info', t.lab.logCleared);
  };

  const handleExport = () => {
    const bundle = buildExportBundle(logs, comps);
    const filename = `crystal-legends-lab-export-${todayIso()}.json`;
    downloadTextFile(filename, `${JSON.stringify(bundle, null, 2)}\n`);
    showToast('success', logs.length > 0 || Object.keys(comps).length > 0 ? t.lab.exportDone : t.lab.exportEmpty);
  };

  const handleImportFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = parseImportText(text);
      if (!parsed) {
        showToast('error', t.lab.importError);
        return;
      }
      if (parsed.logs.length === 0 && parsed.compsCount === 0) {
        showToast('error', t.lab.importEmpty);
        return;
      }
      const merged = mergeImported(logs, comps, parsed);
      setLogs(merged.logs);
      setComps(merged.comps);
      showToast(
        'success',
        interpolate(t.lab.importSuccess, { logs: parsed.logs.length, comps: parsed.compsCount }),
      );
    } catch {
      showToast('error', t.lab.importError);
    }
  };

  const totalDamageSum = useMemo(
    () => logs.reduce((sum, log) => sum + (log.totalDamage ?? 0), 0),
    [logs],
  );

  const toastTone =
    toast?.kind === 'success'
      ? 'border-emerald-400/45 bg-emerald-500/15 text-emerald-100'
      : toast?.kind === 'error'
        ? 'border-rose-400/45 bg-rose-500/15 text-rose-100'
        : 'border-cyan-400/45 bg-cyan-500/15 text-cyan-100';

  return (
    <div className="space-y-9">
      <PageHero
        eyebrow={`Eternal Dream · ${t.common.o2Long}`}
        title={t.lab.title}
        subtitle={t.lab.subtitle}
        icon={<IconFlask size={15} />}
      >
        <div className="flex flex-wrap gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.05] px-3 py-1 text-xs font-semibold text-slate-200">
            <IconFlask size={14} className="text-cyan-300" />
            {bosses.length} {t.common.bosses}
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.05] px-3 py-1 text-xs font-semibold text-slate-200">
            <IconSwords size={14} className="text-rose-300" />
            {heroes.length} {t.common.heroes}
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.05] px-3 py-1 text-xs font-semibold text-slate-200">
            <IconClock size={14} className="text-emerald-300" />
            {interpolate(t.lab.pillLogs, { count: logs.length })}
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.05] px-3 py-1 text-xs font-semibold text-slate-200">
            <IconSave size={14} className="text-amber-300" />
            {interpolate(t.lab.pillComps, { count: Object.keys(comps).length })}
          </span>
        </div>
      </PageHero>

      {/* 1. Boss selection */}
      <section aria-labelledby="lab-step-boss" className="space-y-4">
        <SectionHeading
          eyebrow={interpolate(t.lab.stepLabel, { n: 1 })}
          title={<span id="lab-step-boss">{t.lab.bossTitle}</span>}
          subtitle={t.lab.bossSub}
        />
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
          {bosses.map((b) => {
            const active = b.id === boss.id;
            const meta = DAMAGE_TYPE_META[b.damageType];
            return (
              <button
                key={b.id}
                type="button"
                onClick={() => setSelectedBossId(b.id)}
                aria-pressed={active}
                className={cx(
                  'group relative overflow-hidden rounded-2xl border px-3 py-3 text-left transition duration-150',
                  active
                    ? 'border-cyan-400/60 bg-gradient-to-br from-cyan-400/15 via-indigo-500/10 to-fuchsia-500/10 shadow-[0_0_32px_-14px_rgba(34,211,238,0.8)]'
                    : 'border-white/[0.08] bg-white/[0.025] hover:border-white/20 hover:bg-white/[0.05]',
                )}
              >
                {active && (
                  <span
                    className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-cyan-300 via-indigo-300 to-fuchsia-300"
                    aria-hidden="true"
                  />
                )}
                <span className="flex items-start justify-between gap-2">
                  <span className="min-w-0">
                    <span className="block text-[10px] font-bold uppercase tracking-[0.14em] text-slate-500">
                      #{String(bosses.findIndex((item) => item.id === b.id) + 1).padStart(2, '0')}
                    </span>
                    <span
                      className={cx(
                        'mt-0.5 block text-[13px] font-extrabold leading-snug',
                        active ? 'text-white' : 'text-slate-200 group-hover:text-white',
                      )}
                    >
                      {bossDisplayName(b, lang)}
                    </span>
                  </span>
                  <span
                    className={cx(
                      'mt-1 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border text-[10px] font-bold',
                      active
                        ? 'border-cyan-300/50 bg-cyan-400/15 text-cyan-100'
                        : 'border-white/10 bg-white/[0.04] text-slate-400',
                    )}
                    aria-hidden="true"
                  >
                    {b.damageType === 'physical' ? '⚔' : b.damageType === 'magic' ? '✦' : '◈'}
                  </span>
                </span>
                <span className="mt-2 inline-flex items-center gap-1.5 text-[10px] font-semibold text-slate-400">
                  <span className={cx('h-1.5 w-1.5 rounded-full', meta?.className.includes('rose') ? 'bg-rose-400' : meta?.className.includes('sky') ? 'bg-sky-400' : 'bg-amber-400')} aria-hidden="true" />
                  {lang === 'vi' ? meta?.vi ?? b.damageType : meta?.en ?? b.damageType}
                </span>
              </button>
            );
          })}
        </div>

        {/* Selected boss briefing + comps */}
        <div className="panel panel-accent overflow-hidden">
          <div className="border-b border-white/[0.07] bg-gradient-to-r from-indigo-500/[0.08] to-cyan-500/[0.04] p-4 sm:p-5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-cyan-400/30 bg-cyan-400/10 text-cyan-200">
                <IconFlask size={18} />
              </span>
              <h3 className="text-xl font-extrabold tracking-tight text-white sm:text-2xl">
                {bossDisplayName(boss, lang)}
              </h3>
              <DamageTypePill type={boss.damageType} />
              {boss.aliases.filter((alias) => alias !== boss.name).map((alias) => (
                <span
                  key={alias}
                  className="rounded-full border border-white/10 bg-white/[0.04] px-2 py-0.5 text-[11px] text-slate-400"
                >
                  {alias}
                </span>
              ))}
            </div>
            <p className="mt-3 max-w-4xl text-sm leading-relaxed text-slate-300">
              <span className="mr-1.5 font-bold text-cyan-200">{t.lab.bossNotes}:</span>
              {boss.notes[lang]}
            </p>
          </div>

          <div className="grid gap-3 p-4 sm:p-5 lg:grid-cols-2">
            <CompPanel
              title={t.lab.safeComp}
              description={t.lab.safeCompDesc}
              slots={safeSlots}
              tone="safe"
              canSave={isFull}
              onSave={() => handleSaveComp('safeComp')}
              saveLabel={t.lab.saveSafe}
              hasOverride={hasOverride}
              onClear={handleClearComp}
            />
            <CompPanel
              title={t.lab.highRollComp}
              description={t.lab.highRollCompDesc}
              slots={highSlots}
              tone="highroll"
              canSave={isFull}
              onSave={() => handleSaveComp('highRollComp')}
              saveLabel={t.lab.saveHighRoll}
              hasOverride={hasOverride}
              onClear={handleClearComp}
            />
          </div>

          <div className="border-t border-white/[0.07] px-4 py-4 sm:px-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-300">
                  <IconClock size={14} className="text-cyan-300" />
                  {t.lab.checkpoints}
                </p>
                <p className="mt-0.5 text-[11px] text-slate-500">{t.lab.checkpointsSub}</p>
              </div>
              <span className="text-[11px] text-slate-500">{t.lab.compNote}</span>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              {boss.timelineCheckpoints.map((checkpoint) => (
                <button
                  key={checkpoint.time}
                  type="button"
                  onClick={() => insertCheckpoint(checkpoint.time)}
                  title={interpolate(t.lab.timelineInsert, { time: checkpoint.time })}
                  className="chip border-cyan-400/25 bg-cyan-400/[0.06] text-xs text-cyan-100 hover:border-cyan-300/60 hover:bg-cyan-400/15"
                >
                  <IconPlus size={12} />
                  <span className="font-extrabold tabular-nums">{checkpoint.time}</span>
                  <span className="font-medium text-slate-300">{checkpoint.label[lang]}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 2. Team builder */}
      <section aria-labelledby="lab-step-team" className="space-y-4">
        <SectionHeading
          eyebrow={interpolate(t.lab.stepLabel, { n: 2 })}
          title={<span id="lab-step-team">{t.lab.teamTitle}</span>}
          subtitle={t.lab.teamSub}
          right={
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-xs font-bold text-slate-200">
                {interpolate(t.lab.teamCount, { count: filledTeam.length })}
              </span>
              <button
                type="button"
                onClick={() => setTeam(emptyTeam())}
                disabled={filledTeam.length === 0}
                className="btn px-3 py-1.5 text-xs"
              >
                <IconTrash size={14} />
                {t.lab.clearTeam}
              </button>
            </div>
          }
        />

        <div className="panel p-4 sm:p-5">
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
            {Array.from({ length: COMP_SIZE }, (_, index) => {
              const heroId = team[index];
              const hero = heroId ? heroesById.get(heroId) : undefined;
              const meta = getAttributeMeta(hero?.attribute);
              return (
                <div
                  key={index}
                  className={cx(
                    'relative flex min-h-[92px] items-center gap-3 rounded-2xl border p-3 transition',
                    hero
                      ? `bg-white/[0.035] ${meta.borderClass}`
                      : 'border-dashed border-white/12 bg-white/[0.015]',
                  )}
                >
                  <span className="absolute left-3 top-2 text-[9px] font-bold uppercase tracking-[0.14em] text-slate-600">
                    {interpolate(t.lab.slot, { n: index + 1 })}
                  </span>
                  {hero ? (
                    <>
                      <HeroMonogram name={hero.name} attribute={hero.attribute} />
                      <div className="min-w-0 flex-1 pt-3">
                        <p className="truncate text-sm font-extrabold text-white">{hero.name}</p>
                        <div className="mt-1">
                          <AttributeBadge attribute={hero.attribute} />
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeAt(index)}
                        aria-label={interpolate(t.lab.removeHero, { name: hero.name })}
                        title={interpolate(t.lab.removeHero, { name: hero.name })}
                        className="absolute right-2 top-2 inline-flex h-7 w-7 items-center justify-center rounded-lg border border-white/10 bg-slate-950/60 text-slate-400 transition hover:border-rose-400/50 hover:bg-rose-500/15 hover:text-rose-200"
                      >
                        <IconX size={14} />
                      </button>
                    </>
                  ) : (
                    <div className="flex w-full flex-col items-center justify-center gap-1 pt-3 text-center">
                      <span className="flex h-8 w-8 items-center justify-center rounded-xl border border-dashed border-white/15 text-slate-600">
                        <IconPlus size={16} />
                      </span>
                      <span className="text-[11px] font-semibold text-slate-500">{t.lab.emptySlot}</span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
          <p className="mt-3 flex items-start gap-1.5 text-xs text-slate-500">
            <IconInfo size={14} className="mt-0.5 shrink-0" />
            {t.lab.teamHint}
          </p>

          <div className="mt-5 border-t border-white/[0.07] pt-4">
            <div className="mb-3 flex flex-col gap-2 lg:flex-row lg:items-center lg:justify-between">
              <p className="label-caps flex items-center gap-1.5">
                <IconSwords size={13} />
                {t.lab.pickerTitle}
                <span className="ml-1 rounded-full bg-white/[0.06] px-2 py-0.5 text-[10px] text-slate-400">
                  {interpolate(t.lab.pickerResults, { count: pickerResults.length })}
                </span>
              </p>
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setPickerAttr('all')}
                  className={cx('chip px-2.5 py-1 text-[11px]', pickerAttr === 'all' && 'chip-active')}
                >
                  {t.attributes.all}
                </button>
                {ATTRIBUTE_KEYS.map((key) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setPickerAttr(pickerAttr === key ? 'all' : key)}
                    className={cx('chip px-2.5 py-1 text-[11px]', pickerAttr === key && 'chip-active')}
                  >
                    <span aria-hidden="true">{ATTRIBUTE_META[key].emoji}</span>
                    {attributeLabel(key, lang)}
                  </button>
                ))}
              </div>
            </div>
            <SearchInput
              value={pickerQuery}
              onChange={setPickerQuery}
              placeholder={t.lab.searchHeroes}
              ariaLabel={t.lab.searchHeroes}
            />
            {pickerResults.length === 0 ? (
              <p className="mt-4 rounded-xl border border-dashed border-white/10 px-4 py-6 text-center text-sm text-slate-500">
                {t.lab.pickerEmpty}
              </p>
            ) : (
              <div className="scroll-slim mt-3 max-h-[24rem] overflow-y-auto rounded-2xl border border-white/[0.06] bg-slate-950/35 p-2">
                <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                  {pickerResults.map((hero) => {
                    const selected = selectedSet.has(hero.id);
                    const blocked = !selected && isFull;
                    const meta = getAttributeMeta(hero.attribute);
                    return (
                      <button
                        key={hero.id}
                        type="button"
                        onClick={() => toggleHero(hero.id)}
                        aria-pressed={selected}
                        className={cx(
                          'flex items-center gap-2 rounded-xl border px-2.5 py-2 text-left transition',
                          selected
                            ? 'border-cyan-400/60 bg-cyan-400/10 shadow-[0_0_0_1px_rgba(34,211,238,0.12)_inset]'
                            : blocked
                              ? 'border-white/[0.05] bg-white/[0.015] opacity-45'
                              : 'border-white/[0.07] bg-white/[0.02] hover:border-white/20 hover:bg-white/[0.055]',
                        )}
                      >
                        <HeroMonogram name={hero.name} attribute={hero.attribute} size="sm" />
                        <span className="min-w-0 flex-1">
                          <span className={cx('block truncate text-[13px] font-bold', selected ? 'text-white' : 'text-slate-200')}>
                            {hero.name}
                          </span>
                          <span className={cx('block truncate text-[10px] font-semibold', meta.textClass)}>
                            {attributeLabel(hero.attribute, lang)}
                          </span>
                        </span>
                        <span
                          className={cx(
                            'inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border text-xs',
                            selected
                              ? 'border-cyan-300/60 bg-cyan-400/20 text-cyan-100'
                              : 'border-white/10 bg-white/[0.03] text-slate-500',
                          )}
                          aria-hidden="true"
                        >
                          {selected ? <IconCheck size={13} /> : <IconPlus size={13} />}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
              <span>{t.lab.teamHint}</span>
              {filledTeam.length > 0 && (
                <span className="inline-flex items-center gap-1.5 text-slate-400">
                  <IconCheck size={13} className="text-emerald-400" />
                  {filledTeam.map((id) => heroesById.get(id)?.name).filter(Boolean).join(' · ')}
                </span>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* 3. Daily experiment log */}
      <section aria-labelledby="lab-step-log" className="space-y-4">
        <SectionHeading
          eyebrow={interpolate(t.lab.stepLabel, { n: 3 })}
          title={<span id="lab-step-log">{t.lab.logTitle}</span>}
          subtitle={t.lab.logSub}
        />

        <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,0.92fr)_minmax(0,1.08fr)]">
          {/* Form */}
          <form onSubmit={handleSaveLog} className="panel space-y-4 p-4 sm:p-5">
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block">
                <span className="label-caps mb-1.5 flex items-center gap-1.5">
                  <IconCalendar size={13} />
                  {t.lab.date}
                </span>
                <input
                  type="date"
                  value={form.date}
                  onChange={(event) => setForm((prev) => ({ ...prev, date: event.target.value }))}
                  required
                  className="input"
                />
              </label>
              <label className="block">
                <span className="label-caps mb-1.5 flex items-center gap-1.5">
                  <IconFlask size={13} />
                  {t.lab.boss}
                </span>
                <select
                  value={selectedBossId}
                  onChange={(event) => setSelectedBossId(event.target.value)}
                  className="input"
                >
                  {bosses.map((b) => (
                    <option key={b.id} value={b.id}>
                      {bossDisplayName(b, lang)}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <span className="label-caps flex items-center gap-1.5">
                  <IconSwords size={13} />
                  {t.lab.teamUsed}
                </span>
                <span
                  className={cx(
                    'text-[11px] font-bold',
                    isFull ? 'text-emerald-300' : 'text-amber-300',
                  )}
                >
                  {interpolate(t.lab.teamCount, { count: filledTeam.length })}
                </span>
              </div>
              <div
                className={cx(
                  'rounded-2xl border p-3',
                  isFull ? 'border-emerald-400/25 bg-emerald-400/[0.04]' : 'border-dashed border-amber-400/30 bg-amber-400/[0.03]',
                )}
              >
                {filledTeam.length === 0 ? (
                  <p className="text-xs text-slate-400">{t.lab.teamHint}</p>
                ) : (
                  <div className="flex flex-wrap gap-1.5">
                    {filledTeam.map((id) => {
                      const hero = heroesById.get(id);
                      if (!hero) return null;
                      const meta = getAttributeMeta(hero.attribute);
                      return (
                        <span
                          key={id}
                          className={cx(
                            'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-bold',
                            meta.badgeClass,
                          )}
                        >
                          <span aria-hidden="true">{meta.emoji}</span>
                          {hero.name}
                        </span>
                      );
                    })}
                  </div>
                )}
                {!isFull && (
                  <p className="mt-2 flex items-start gap-1.5 text-[11px] text-amber-200/80">
                    <IconInfo size={13} className="mt-0.5 shrink-0" />
                    {t.lab.needFullTeam}
                  </p>
                )}
              </div>
            </div>

            <label className="block">
              <span className="label-caps mb-1.5 block">{t.lab.totalDamage}</span>
              <input
                type="number"
                inputMode="numeric"
                min={0}
                step={1}
                value={form.totalDamage}
                onChange={(event) => setForm((prev) => ({ ...prev, totalDamage: event.target.value }))}
                placeholder={t.lab.totalDamagePlaceholder}
                className="input tabular-nums"
              />
            </label>

            <label className="block">
              <span className="label-caps mb-1.5 block">{t.lab.timelineNotes}</span>
              <textarea
                ref={timelineRef}
                value={form.timelineNotes}
                onChange={(event) => setForm((prev) => ({ ...prev, timelineNotes: event.target.value }))}
                placeholder={t.lab.timelineNotesPlaceholder}
                rows={3}
                className="input resize-y leading-relaxed"
              />
            </label>
            <div className="-mt-1 flex flex-wrap gap-1.5">
              {boss.timelineCheckpoints.map((checkpoint) => (
                <button
                  key={checkpoint.time}
                  type="button"
                  onClick={() => insertCheckpoint(checkpoint.time)}
                  title={interpolate(t.lab.timelineInsert, { time: checkpoint.time })}
                  className="chip px-2 py-0.5 text-[10px]"
                >
                  + {checkpoint.time}
                </button>
              ))}
            </div>

            <label className="block">
              <span className="label-caps mb-1.5 block">{t.lab.rngReset}</span>
              <input
                type="text"
                value={form.rngResetCondition}
                onChange={(event) => setForm((prev) => ({ ...prev, rngResetCondition: event.target.value }))}
                placeholder={t.lab.rngPlaceholder}
                className="input"
              />
            </label>

            <label className="block">
              <span className="label-caps mb-1.5 block">{t.lab.note}</span>
              <textarea
                value={form.note}
                onChange={(event) => setForm((prev) => ({ ...prev, note: event.target.value }))}
                placeholder={t.lab.notePlaceholder}
                rows={2}
                className="input resize-y leading-relaxed"
              />
            </label>

            <button type="submit" className="btn btn-primary w-full">
              <IconSave size={16} />
              {t.lab.saveLog}
            </button>
            <p className="flex items-start gap-1.5 text-[11px] leading-relaxed text-slate-500">
              <IconInfo size={13} className="mt-0.5 shrink-0" />
              {t.lab.storageNote}
            </p>
          </form>

          {/* Logs list + export/import */}
          <div className="panel space-y-4 p-4 sm:p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="label-caps mb-1 flex items-center gap-1.5 text-cyan-300/80">
                  <IconSparkles size={13} />
                  {t.lab.logsEyebrow}
                </p>
                <h3 className="text-lg font-extrabold tracking-tight text-white">{t.lab.logsTitle}</h3>
                <p className="mt-0.5 text-xs text-slate-400">
                  {interpolate(t.lab.logsSub, { count: logs.length })}
                  {logs.length > 0 && (
                    <span className="ml-1.5 text-slate-500">
                      · Σ {formatNumber(totalDamageSum, lang)} {t.lab.damage.toLowerCase()}
                    </span>
                  )}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button type="button" onClick={handleExport} className="btn px-3 py-2 text-xs">
                  <IconDownload size={15} />
                  {t.lab.exportJson}
                </button>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="btn px-3 py-2 text-xs"
                >
                  <IconUpload size={15} />
                  {t.lab.importJson}
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="application/json,.json"
                  onChange={handleImportFile}
                  className="hidden"
                  aria-label={t.lab.importJson}
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 rounded-xl border border-white/[0.07] bg-slate-950/40 px-3 py-2.5">
              <label className="flex flex-1 flex-wrap items-center gap-2 text-xs text-slate-400">
                <span className="label-caps">{t.lab.filterByBoss}</span>
                <select
                  value={logFilter}
                  onChange={(event) => setLogFilter(event.target.value)}
                  className="input w-auto min-w-[9rem] flex-1 py-1.5 pl-3 pr-8 text-xs"
                >
                  <option value="all">{t.lab.allBosses}</option>
                  {bosses.map((b) => (
                    <option key={b.id} value={b.id}>
                      {bossDisplayName(b, lang)} ({logs.filter((log) => log.bossId === b.id).length})
                    </option>
                  ))}
                </select>
              </label>
              {logs.length > 0 && (
                <button type="button" onClick={handleClearLogs} className="btn btn-danger px-2.5 py-1.5 text-[11px]">
                  <IconTrash size={13} />
                  {t.lab.clearLogs}
                </button>
              )}
            </div>

            {filteredLogs.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-white/12 px-5 py-12 text-center">
                <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.04] text-slate-400">
                  <IconFlask size={24} />
                </div>
                <p className="text-sm font-semibold text-slate-300">
                  {logs.length === 0 ? t.lab.noLogs : t.lab.noLogsFiltered}
                </p>
                <p className="mt-1.5 max-w-sm text-xs leading-relaxed text-slate-500">{t.lab.exportBundle}</p>
              </div>
            ) : (
              <ul className="space-y-3">
                {filteredLogs.map((log) => {
                  const logBoss = bossesById.get(log.bossId);
                  return (
                    <li
                      key={log.id}
                      className="rounded-2xl border border-white/[0.08] bg-gradient-to-br from-white/[0.035] to-transparent p-3.5 transition hover:border-white/15"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="flex min-w-0 flex-wrap items-center gap-2">
                          <span className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-400/30 bg-indigo-500/10 px-2 py-1 text-[11px] font-bold text-indigo-100">
                            <IconCalendar size={12} />
                            {formatDate(log.date)}
                          </span>
                          <span className="text-sm font-extrabold text-white">
                            {logBoss ? bossDisplayName(logBoss, lang) : log.bossName}
                          </span>
                          {logBoss && <DamageTypePill type={logBoss.damageType} />}
                        </div>
                        <div className="flex items-center gap-2">
                          <div className="text-right">
                            <p className="text-[9px] font-bold uppercase tracking-wider text-slate-500">{t.lab.damage}</p>
                            <p className="text-base font-extrabold tabular-nums text-cyan-200">
                              {log.totalDamage !== null ? formatNumber(log.totalDamage, lang) : '—'}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleDeleteLog(log.id)}
                            aria-label={t.lab.deleteLog}
                            title={t.lab.deleteLog}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 bg-white/[0.03] text-slate-400 transition hover:border-rose-400/50 hover:bg-rose-500/15 hover:text-rose-200"
                          >
                            <IconTrash size={14} />
                          </button>
                        </div>
                      </div>

                      <div className="mt-2.5 flex flex-wrap gap-1.5">
                        {log.heroIds.map((heroId, index) => {
                          const hero = heroesById.get(heroId);
                          const name = hero?.name ?? log.heroNames[index] ?? t.lab.unknownHero;
                          const meta = getAttributeMeta(hero?.attribute);
                          return (
                            <span
                              key={`${log.id}-${heroId}-${index}`}
                              className={cx(
                                'inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] font-semibold',
                                hero ? meta.badgeClass : 'border-slate-400/30 bg-slate-500/10 text-slate-300',
                              )}
                            >
                              {hero && <span aria-hidden="true">{meta.emoji}</span>}
                              {name}
                            </span>
                          );
                        })}
                        {log.heroIds.length === 0 && <span className="text-[11px] text-slate-500">—</span>}
                      </div>

                      {(log.timelineNotes || log.rngResetCondition || log.note) && (
                        <div className="mt-3 space-y-2 border-t border-white/[0.06] pt-2.5 text-xs">
                          {log.timelineNotes && (
                            <div>
                              <p className="label-caps mb-0.5 flex items-center gap-1 text-cyan-300/80">
                                <IconClock size={11} />
                                {t.lab.timeline}
                              </p>
                              <p className="whitespace-pre-wrap break-words leading-relaxed text-slate-300">
                                {log.timelineNotes}
                              </p>
                            </div>
                          )}
                          {log.rngResetCondition && (
                            <div>
                              <p className="label-caps mb-0.5 text-amber-300/80">{t.lab.rng}</p>
                              <p className="whitespace-pre-wrap break-words leading-relaxed text-slate-300">
                                {log.rngResetCondition}
                              </p>
                            </div>
                          )}
                          {log.note && (
                            <div>
                              <p className="label-caps mb-0.5 text-slate-400">{t.lab.logNote}</p>
                              <p className="whitespace-pre-wrap break-words leading-relaxed text-slate-400">{log.note}</p>
                            </div>
                          )}
                        </div>
                      )}

                      <p className="mt-2.5 text-right text-[10px] text-slate-600">
                        {t.lab.createdAt}: {new Date(log.createdAt).toLocaleString(lang === 'vi' ? 'vi-VN' : 'en-US')}
                      </p>
                    </li>
                  );
                })}
              </ul>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.07] pt-3 text-[11px] text-slate-500">
              <span className="inline-flex items-start gap-1.5">
                <IconInfo size={13} className="mt-0.5 shrink-0" />
                {t.lab.exportBundle}
              </span>
              <Link to="/heroes" className="inline-flex items-center gap-1 font-semibold text-cyan-300 transition hover:text-cyan-200">
                {t.home.quickHeroesCta}
                <IconArrowRight size={13} />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={cx(
            'animate-fade-up fixed bottom-5 left-1/2 z-[70] w-[min(92vw,28rem)] -translate-x-1/2 rounded-2xl border px-4 py-3 text-sm font-semibold shadow-2xl backdrop-blur-xl',
            toastTone,
          )}
        >
          <div className="flex items-start gap-2">
            {toast.kind === 'success' ? (
              <IconCheck size={17} className="mt-0.5 shrink-0" />
            ) : toast.kind === 'error' ? (
              <IconX size={17} className="mt-0.5 shrink-0" />
            ) : (
              <IconInfo size={17} className="mt-0.5 shrink-0" />
            )}
            <span className="flex-1">{toast.message}</span>
            <button type="button" onClick={() => setToast(null)} className="text-current opacity-60 transition hover:opacity-100" aria-label={t.common.clear}>
              <IconX size={15} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
