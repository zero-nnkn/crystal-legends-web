import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
  type MouseEvent as ReactMouseEvent,
} from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { interpolate, useI18n } from '../lib/i18n';
import {
  ATTRIBUTE_KEYS,
  ATTRIBUTE_META,
  bossDisplayName,
  bosses,
  bossesById,
  damageTypeLabel,
  heroes,
  heroesById,
  heroesOrdered,
  heroMatchesQuery,
} from '../lib/data';
import type { AttributeKey, Boss, ExperimentLog } from '../lib/types';
import {
  COMP_SIZE,
  LAB_BOSS_KEY,
  LAB_COMPS_KEY,
  LAB_LOGS_KEY,
  LAB_TEAM_KEY,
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
} from '../lib/labStorage';
import {
  assetUrl,
  createId,
  cx,
  downloadTextFile,
  formatClock,
  formatDate,
  formatNumber,
  parseClock,
  todayIso,
} from '../lib/utils';
import { Breadcrumbs, EmptyState, PageHeader, Pill, SearchInput } from '../components/ui';
import {
  IconCalendar,
  IconCheck,
  IconClock,
  IconDownload,
  IconFlask,
  IconInfo,
  IconPlus,
  IconSave,
  IconSwords,
  IconTrash,
  IconUpload,
  IconX,
} from '../components/Icons';

interface Toast {
  kind: 'success' | 'error' | 'info';
  message: string;
}

const TIMELINE_SECONDS = 90;
const AXIS_TICKS = [90, 75, 60, 45, 30, 15, 0].map((remaining) => ({
  remaining,
  label: formatClock(remaining),
  pct: ((TIMELINE_SECONDS - remaining) / TIMELINE_SECONDS) * 100,
}));

function MiniPortrait({
  heroId,
  className,
  label,
}: {
  heroId: string | null;
  className?: string;
  label?: string;
}) {
  const hero = heroId ? heroesById.get(heroId) : undefined;
  if (!hero) {
    return (
      <span
        className={cx(
          'flex items-center justify-center rounded border border-dashed border-borderwarm bg-paper/60 text-[10px] text-mutedsoft',
          className,
        )}
        aria-hidden="true"
      >
        —
      </span>
    );
  }
  return (
    <span className={cx('block overflow-hidden rounded border border-amber/65 bg-[#2a1a0e]', className)} title={label ?? hero.name}>
      <img
        src={assetUrl(hero.image)}
        alt={label ?? hero.name}
        className="h-full w-full object-cover"
        loading="lazy"
        decoding="async"
      />
    </span>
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
  const hasAny = slots.some(Boolean);
  return (
    <div
      className={cx(
        'rounded-lg border p-3.5',
        tone === 'safe' ? 'border-teal/35 bg-tealwash/25' : 'border-amber/40 bg-amberwash/25',
      )}
    >
      <div className="mb-2.5 flex items-start justify-between gap-2">
        <div>
          <h4 className="text-[13.5px] font-extrabold text-ink">{title}</h4>
          <p className="mt-0.5 text-[11.5px] text-muted">{description}</p>
        </div>
        {hasOverride && (
          <button type="button" onClick={onClear} className="chip px-2 py-1 text-[11px]">
            {t.lab.clearComp}
          </button>
        )}
      </div>
      {!hasAny && <p className="mb-2 text-[11.5px] text-muted">{t.lab.compEmpty}</p>}
      <div className="grid grid-cols-5 gap-1.5" data-testid={`comp-${tone}`}>
        {Array.from({ length: COMP_SIZE }, (_, index) => (
          <MiniPortrait
            key={index}
            heroId={slots[index] ?? null}
            className={cx(
              'aspect-[328/526] w-full',
              slots[index] && (tone === 'safe' ? 'border-teal/55' : 'border-amber/70'),
            )}
          />
        ))}
      </div>
      <button
        type="button"
        onClick={onSave}
        disabled={!canSave}
        title={canSave ? saveLabel : t.lab.needFullTeam}
        className={cx('btn mt-2.5 w-full', tone === 'safe' && 'btn-outline-teal')}
      >
        <IconSave size={14} />
        {saveLabel}
      </button>
    </div>
  );
}

export function LabPage() {
  const { t, lang } = useI18n();
  const [searchParams, setSearchParams] = useSearchParams();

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
  const pickerInputRef = useRef<HTMLInputElement>(null);
  const processedQueryRef = useRef('');

  const boss: Boss = bossesById.get(selectedBossId) ?? bosses[0];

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
    const timer = window.setTimeout(() => setToast(null), 4600);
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

  // Deep links from hero detail / boss synergy cards:
  // /lab?boss=<bossId>&hero=<heroSlug> selects the boss and adds the hero.
  useEffect(() => {
    const bossParam = searchParams.get('boss');
    const heroParam = searchParams.get('hero');
    if (!bossParam && !heroParam) {
      processedQueryRef.current = '';
      return;
    }
    const key = `${bossParam ?? ''}|${heroParam ?? ''}`;
    if (processedQueryRef.current === key) return;
    processedQueryRef.current = key;

    if (bossParam && bossesById.has(bossParam)) setSelectedBossId(bossParam);
    if (heroParam) {
      const hero = heroes.find((item) => item.slug === heroParam || item.id === heroParam);
      if (hero) {
        if (team.includes(hero.id)) {
          showToast('info', interpolate(t.lab.toastHeroAlready, { name: hero.name }));
        } else if (filledTeam.length >= COMP_SIZE) {
          showToast('error', t.lab.toastTeamFull);
        } else {
          setTeam((prev) => {
            const next = [...prev];
            const emptyIndex = next.findIndex((id) => !id);
            if (emptyIndex >= 0) next[emptyIndex] = hero.id;
            return next;
          });
          showToast('success', interpolate(t.lab.toastHeroAdded, { name: hero.name }));
        }
      }
    }
    setSearchParams({}, { replace: true });
  }, [searchParams, setSearchParams, team, filledTeam.length, t, showToast]);

  const override = comps[boss.id];
  const safeSlots = normalizeHeroSlots(override ? override.safeComp : boss.safeComp);
  const highSlots = normalizeHeroSlots(override ? override.highRollComp : boss.highRollComp);
  const safeOverridden = Boolean(override && normalizeHeroSlots(override.safeComp).some(Boolean));
  const highOverridden = Boolean(override && normalizeHeroSlots(override.highRollComp).some(Boolean));

  const pickerResults = useMemo(
    () =>
      heroesOrdered.filter((hero) => {
        if (pickerAttr !== 'all' && hero.attribute !== pickerAttr) return false;
        if (pickerQuery.trim() && !heroMatchesQuery(hero, pickerQuery)) return false;
        return true;
      }),
    [pickerAttr, pickerQuery],
  );

  const filteredLogs = useMemo(
    () => (logFilter === 'all' ? logs : logs.filter((log) => log.bossId === logFilter)),
    [logs, logFilter],
  );

  const timelineData = useMemo(() => {
    const markers: Array<{
      elapsed: number;
      remainingLabel: string;
      elapsedLabel: string;
      leftPct: number;
      label: string;
    }> = [];
    const outOfRange: string[] = [];
    for (const checkpoint of boss.timelineCheckpoints) {
      const elapsed = parseClock(checkpoint.time);
      if (elapsed === null) continue;
      if (elapsed > TIMELINE_SECONDS) {
        outOfRange.push(checkpoint.time);
        continue;
      }
      markers.push({
        elapsed,
        remainingLabel: formatClock(TIMELINE_SECONDS - elapsed),
        elapsedLabel: checkpoint.time,
        leftPct: (elapsed / TIMELINE_SECONDS) * 100,
        label: checkpoint.label[lang],
      });
    }
    markers.sort((a, b) => a.elapsed - b.elapsed);
    return { markers, outOfRange };
  }, [boss, lang]);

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

  const handleClearComp = (kind: 'safeComp' | 'highRollComp') => {
    setComps((prev) => {
      const current = prev[boss.id];
      if (!current) return prev;
      const safeComp = kind === 'safeComp' ? emptyTeam() : normalizeHeroSlots(current.safeComp);
      const highRollComp = kind === 'highRollComp' ? emptyTeam() : normalizeHeroSlots(current.highRollComp);
      const next = { ...prev };
      if (!safeComp.some(Boolean) && !highRollComp.some(Boolean)) delete next[boss.id];
      else next[boss.id] = { safeComp, highRollComp };
      return next;
    });
    showToast('info', t.lab.compCleared);
  };

  const appendTimeline = (text: string) => {
    setForm((prev) => {
      const current = prev.timelineNotes.trimEnd();
      if (!current) return { ...prev, timelineNotes: text };
      const separator = /[\s·,;|]$/.test(current) ? ' ' : ' · ';
      return { ...prev, timelineNotes: `${current}${separator}${text}` };
    });
    timelineRef.current?.focus();
  };

  const handleTrackClick = (event: ReactMouseEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    if (rect.width <= 0) return;
    const ratio = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width));
    const remaining = Math.round((1 - ratio) * TIMELINE_SECONDS);
    appendTimeline(formatClock(remaining));
  };

  const handleSaveLog = (event: FormEvent) => {
    event.preventDefault();
    if (!boss || !isFull || !form.date) {
      showToast('error', t.lab.logError);
      return;
    }
    const rawDamage = form.totalDamage.replace(/[.,\s]/g, '');
    if (!rawDamage || !/^\d+$/.test(rawDamage)) {
      showToast('error', t.lab.logErrorDamage);
      return;
    }
    const damage = Number(rawDamage);
    if (!Number.isFinite(damage) || damage < 0) {
      showToast('error', t.lab.logErrorDamage);
      return;
    }
    const newLog: ExperimentLog = {
      id: createId('log'),
      date: form.date,
      bossId: boss.id,
      bossName: boss.name,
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
      showToast('success', interpolate(t.lab.importSuccess, { logs: parsed.logs.length, comps: parsed.compsCount }));
    } catch {
      showToast('error', t.lab.importError);
    }
  };

  const toastDot =
    toast?.kind === 'success' ? 'bg-teal' : toast?.kind === 'error' ? 'bg-amber' : 'bg-[#FAF3DF]';

  return (
    <div className="space-y-6">
      <Breadcrumbs items={[{ label: t.heroes.breadcrumbRoot, to: '/' }, { label: t.lab.breadcrumb }]} />

      <PageHeader
        title={t.lab.title}
        meta={`Eternal Dream · ${bosses.length} ${t.common.bosses} · ${heroes.length} ${t.common.heroes}`}
        description={t.lab.subtitle}
      />

      {/* 1. Boss selector with real boss illustrations */}
      <section aria-labelledby="lab-boss" className="space-y-3">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 id="lab-boss" className="text-xl font-extrabold tracking-tight text-ink sm:text-2xl">
              {t.lab.bossTitle}
            </h2>
            <p className="mt-1 text-[13px] text-muted">{t.lab.bossSub}</p>
          </div>
          <Pill className="border-amber/45 bg-amberwash text-[#8a5214]">
            <IconFlask size={12} />
            Eternal Dream
          </Pill>
        </div>

        <div className="boss-grid" data-testid="boss-grid">
          {bosses.map((item, index) => {
            const active = item.id === boss.id;
            return (
              <button
                key={item.id}
                type="button"
                data-boss={item.id}
                aria-pressed={active}
                onClick={() => setSelectedBossId(item.id)}
                className={cx(
                  'portrait-card aspect-[328/526] w-full text-left',
                  active && 'portrait-card--portal ring-2 ring-teal/35 ring-offset-2 ring-offset-ivory',
                )}
              >
                <img
                  src={assetUrl(item.image)}
                  alt={bossDisplayName(item, lang)}
                  width={328}
                  height={526}
                  loading={index < 6 ? 'eager' : 'lazy'}
                  decoding="async"
                />
                <span className="portrait-vignette" aria-hidden="true" />
                <span className="portrait-attr">{damageTypeLabel(item.damageType, lang)}</span>
                {active && <span className="portrait-badge portrait-badge--portal">{t.lab.selected}</span>}
                <span className="portrait-name">{bossDisplayName(item, lang)}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Selected boss briefing + 90s timeline + saved comps */}
      <section className="panel overflow-hidden" aria-label={bossDisplayName(boss, lang)}>
        <div className="grid gap-4 p-4 sm:p-5 lg:grid-cols-[160px_minmax(0,1fr)] lg:items-start">
          <div className="relative aspect-[328/526] w-[128px] overflow-hidden rounded-lg border-2 border-amber bg-[#2a1a0e] shadow-[0_14px_28px_-18px_rgba(21,13,7,0.75)] sm:w-[150px]">
            <img
              src={assetUrl(boss.image)}
              alt={bossDisplayName(boss, lang)}
              className="h-full w-full object-cover"
              decoding="async"
            />
            <span className="portrait-vignette" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-xl font-extrabold tracking-tight text-ink sm:text-2xl">
                {bossDisplayName(boss, lang)}
              </h2>
              <Pill className="border-amber/45 bg-amberwash text-[#8a5214]">
                {damageTypeLabel(boss.damageType, lang)}
              </Pill>
            </div>
            {boss.aliases.filter((alias) => alias !== boss.name && alias !== boss.nameVi).length > 0 && (
              <p className="mt-1 text-[12px] text-muted">
                {t.lab.bossAliases}:{' '}
                {boss.aliases.filter((alias) => alias !== boss.name && alias !== boss.nameVi).join(', ')}
              </p>
            )}
            <p className="mt-2.5 max-w-4xl text-[13.5px] leading-relaxed text-inksoft">
              <span className="font-bold text-ink">{t.lab.bossNotes}: </span>
              {boss.notes[lang]}
            </p>
          </div>
        </div>

        {/* 90-second timeline strip */}
        <div className="border-t border-borderwarm/70 px-4 py-4 sm:px-5">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <h3 className="flex items-center gap-1.5 text-[15px] font-extrabold text-ink">
                <IconClock size={15} className="text-teal" />
                {t.lab.timelineTitle}
              </h3>
              <p className="mt-0.5 text-[12px] text-muted">{t.lab.timelineSub}</p>
            </div>
            <div className="flex items-center gap-2 text-[11.5px] font-semibold text-muted">
              <span className="tabular-nums text-[#8a5214]">1:30</span>
              <span className="text-borderwarm">→</span>
              <span className="tabular-nums text-tealdeep">0:00</span>
            </div>
          </div>

          <div className="mt-4 px-2">
            <div
              className="timeline-track"
              data-testid="timeline-track"
              role="group"
              aria-label={`${t.lab.timelineTitle} 1:30 → 0:00`}
              onClick={handleTrackClick}
            >
              {AXIS_TICKS.map((tick) => (
                <span
                  key={tick.remaining}
                  className="timeline-tick timeline-tick--major"
                  style={{ left: `${tick.pct}%` }}
                  aria-hidden="true"
                />
              ))}
              {timelineData.markers.map((marker) => {
                const atStart = marker.leftPct <= 0;
                const atEnd = marker.leftPct >= 100;
                return (
                  <button
                    key={`${marker.elapsed}-${marker.label}`}
                    type="button"
                    onClick={(event) => {
                      event.stopPropagation();
                      appendTimeline(`${marker.remainingLabel} ${marker.label}`);
                    }}
                    style={{
                      left: `${marker.leftPct}%`,
                      transform: atStart
                        ? 'translateY(-50%)'
                        : atEnd
                          ? 'translate(-100%, -50%)'
                          : 'translate(-50%, -50%)',
                    }}
                    title={`${marker.elapsedLabel} · ${marker.label} (${marker.remainingLabel})`}
                    aria-label={interpolate(t.lab.insertCheckpoint, { time: marker.remainingLabel })}
                    className="absolute top-1/2 z-10 inline-flex items-center justify-center rounded-full p-1.5 transition-transform hover:scale-110"
                  >
                    <span className="block h-3.5 w-3.5 rounded-full border-2 border-ivory bg-amber shadow-[0_0_0_2px_rgba(212,134,34,0.4)]" />
                  </button>
                );
              })}
            </div>
            <div className="relative mt-1 h-4">
              {AXIS_TICKS.map((tick) => (
                <span
                  key={tick.remaining}
                  className={cx(
                    'absolute top-0 text-[10.5px] font-semibold tabular-nums',
                    tick.remaining === 90 ? 'text-[#8a5214]' : tick.remaining === 0 ? 'text-tealdeep' : 'text-muted',
                  )}
                  style={{
                    left: `${tick.pct}%`,
                    transform:
                      tick.pct === 0 ? 'none' : tick.pct === 100 ? 'translateX(-100%)' : 'translateX(-50%)',
                  }}
                >
                  {tick.label}
                </span>
              ))}
            </div>
          </div>

          <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
            {timelineData.markers.length === 0 && (
              <span className="text-[12px] text-muted">{t.lab.timelineEmpty}</span>
            )}
            {timelineData.markers.map((marker) => (
              <button
                key={`${marker.elapsed}-${marker.label}-chip`}
                type="button"
                onClick={() => appendTimeline(`${marker.remainingLabel} ${marker.label}`)}
                title={interpolate(t.lab.insertCheckpoint, { time: marker.remainingLabel })}
                className="chip text-[11.5px]"
              >
                <span className="font-extrabold tabular-nums text-[#8a5214]">{marker.remainingLabel}</span>
                <span>{marker.label}</span>
              </button>
            ))}
            {timelineData.outOfRange.map((time) => (
              <span key={time} className="text-[11px] text-mutedsoft">
                {interpolate(t.lab.timelineOutOfRange, { time })}
              </span>
            ))}
          </div>
        </div>

        {/* Suggested comps */}
        <div className="border-t border-borderwarm/70 px-4 py-4 sm:px-5">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <h3 className="text-[15px] font-extrabold text-ink">{t.lab.compsTitle}</h3>
              <p className="mt-0.5 text-[12px] text-muted">{t.lab.compsSub}</p>
            </div>
            <span className="text-[11px] text-muted">{t.lab.compNote}</span>
          </div>
          <div className="mt-3 grid gap-3 lg:grid-cols-2">
            <CompPanel
              title={t.lab.safeComp}
              description={t.lab.safeCompDesc}
              slots={safeSlots}
              tone="safe"
              canSave={isFull}
              onSave={() => handleSaveComp('safeComp')}
              saveLabel={t.lab.saveSafe}
              hasOverride={safeOverridden}
              onClear={() => handleClearComp('safeComp')}
            />
            <CompPanel
              title={t.lab.highRollComp}
              description={t.lab.highRollCompDesc}
              slots={highSlots}
              tone="highroll"
              canSave={isFull}
              onSave={() => handleSaveComp('highRollComp')}
              saveLabel={t.lab.saveHighRoll}
              hasOverride={highOverridden}
              onClear={() => handleClearComp('highRollComp')}
            />
          </div>
        </div>
      </section>

      {/* 2. 5-slot formation bar + hero picker */}
      <section aria-labelledby="lab-formation" className="space-y-3">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 id="lab-formation" className="text-xl font-extrabold tracking-tight text-ink sm:text-2xl">
              {t.lab.formationTitle}
            </h2>
            <p className="mt-1 text-[13px] text-muted">{t.lab.formationSub}</p>
          </div>
          <div className="flex items-center gap-2">
            <Pill className={cx(isFull && 'border-teal/45 bg-tealwash text-tealdeep')}>
              {interpolate(t.lab.teamCount, { count: filledTeam.length })}
            </Pill>
            <button
              type="button"
              onClick={() => setTeam(emptyTeam())}
              disabled={filledTeam.length === 0}
              className="btn px-2.5 py-1.5 text-[11.5px]"
            >
              <IconTrash size={13} />
              {t.lab.clearTeam}
            </button>
          </div>
        </div>

        <div className="panel p-4 sm:p-5">
          <div className="grid max-w-[840px] grid-cols-5 gap-2 sm:gap-3" data-testid="formation-bar">
            {Array.from({ length: COMP_SIZE }, (_, index) => {
              const heroId = team[index];
              const hero = heroId ? heroesById.get(heroId) : undefined;
              if (!hero) {
                return (
                  <button
                    key={index}
                    type="button"
                    data-slot={index + 1}
                    onClick={() => pickerInputRef.current?.focus()}
                    className="flex aspect-[328/526] w-full flex-col items-center justify-center gap-1.5 rounded-lg border-2 border-dashed border-borderwarm bg-paper/50 px-1 text-muted transition-colors hover:border-teal/60 hover:bg-tealwash/30 hover:text-tealdeep"
                  >
                    <span className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-borderwarm bg-cream">
                      <IconPlus size={15} />
                    </span>
                    <span className="text-center text-[10px] font-semibold leading-tight sm:text-[11.5px]">
                      {t.lab.emptySlot}
                    </span>
                    <span className="text-[9.5px] text-mutedsoft sm:text-[10.5px]">
                      {interpolate(t.lab.slot, { n: index + 1 })}
                    </span>
                  </button>
                );
              }
              return (
                <div
                  key={index}
                  data-slot={index + 1}
                  data-hero={hero.slug}
                  className="relative aspect-[328/526] w-full overflow-hidden rounded-lg border-2 border-amber bg-[#2a1a0e]"
                >
                  <Link
                    to={`/heroes/${hero.slug}`}
                    className="block h-full w-full"
                    aria-label={`${hero.name} — ${interpolate(t.lab.slot, { n: index + 1 })}`}
                  >
                    <img
                      src={assetUrl(hero.image)}
                      alt={hero.name}
                      width={328}
                      height={526}
                      loading="lazy"
                      decoding="async"
                      className="h-full w-full object-cover"
                    />
                    <span className="portrait-vignette" aria-hidden="true" />
                  </Link>
                  <span className="pointer-events-none absolute left-1.5 top-1.5 rounded bg-[#2a1a0e]/80 px-1.5 py-0.5 text-[10px] font-bold text-ivory">
                    {index + 1}
                  </span>
                  <span className="pointer-events-none absolute inset-x-1 bottom-1 text-center text-[10px] font-bold leading-tight text-ivory [text-shadow:0_1px_3px_rgba(12,7,3,0.9)] sm:text-[12px]">
                    {hero.name}
                  </span>
                  <button
                    type="button"
                    onClick={() => removeAt(index)}
                    aria-label={interpolate(t.lab.removeHero, { name: hero.name })}
                    title={interpolate(t.lab.removeHero, { name: hero.name })}
                    className="absolute right-1.5 top-1.5 inline-flex h-6 w-6 items-center justify-center rounded-md border border-ivory/25 bg-[#2a1a0e]/80 text-ivory transition-colors hover:border-amber hover:bg-amber hover:text-[#2b1a0e]"
                  >
                    <IconX size={13} />
                  </button>
                </div>
              );
            })}
          </div>
          <p className="mt-2.5 text-[12px] text-muted">{t.lab.currentTeamNote}</p>

          <div className="mt-4 border-t border-borderwarm/70 pt-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="flex items-center gap-1.5 text-[15px] font-extrabold text-ink">
                <IconSwords size={15} className="text-amber" />
                {t.lab.pickerTitle}
                <span className="text-[12px] font-medium text-muted">
                  {interpolate(t.lab.pickerResults, { count: pickerResults.length })}
                </span>
              </h3>
              <span className="text-[11.5px] text-muted">{isFull ? t.lab.pickerFull : t.lab.pickerHint}</span>
            </div>

            <div className="mt-2.5 flex flex-wrap items-center gap-2">
              <SearchInput
                inputRef={pickerInputRef}
                value={pickerQuery}
                onChange={setPickerQuery}
                placeholder={t.lab.pickerSearch}
                ariaLabel={t.lab.pickerSearch}
                className="w-full sm:w-72"
              />
              <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label={t.lab.pickerTitle}>
                <button
                  type="button"
                  onClick={() => setPickerAttr('all')}
                  className={cx('chip text-[11.5px]', pickerAttr === 'all' && 'chip-active')}
                  aria-pressed={pickerAttr === 'all'}
                >
                  {t.common.all}
                </button>
                {ATTRIBUTE_KEYS.map((key) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setPickerAttr(pickerAttr === key ? 'all' : key)}
                    className={cx('chip text-[11.5px]', pickerAttr === key && 'chip-active')}
                    aria-pressed={pickerAttr === key}
                  >
                    {ATTRIBUTE_META[key].label[lang]}
                  </button>
                ))}
              </div>
            </div>

            <div className="scroll-slim mt-3 max-h-[360px] overflow-y-auto rounded-lg border border-borderwarm/70 bg-paper/50 p-2">
              {pickerResults.length === 0 ? (
                <p className="px-2 py-8 text-center text-[13px] text-muted">{t.lab.pickerEmpty}</p>
              ) : (
                <div className="grid grid-cols-4 gap-2 sm:grid-cols-6 md:grid-cols-8 xl:grid-cols-10">
                  {pickerResults.map((hero) => {
                    const selected = selectedSet.has(hero.id);
                    return (
                      <button
                        key={hero.id}
                        type="button"
                        data-picker-hero={hero.slug}
                        aria-pressed={selected}
                        onClick={() => toggleHero(hero.id)}
                        title={hero.name}
                        className={cx(
                          'relative aspect-[328/526] w-full overflow-hidden rounded-md border-2 bg-[#2a1a0e] transition',
                          selected
                            ? 'border-teal ring-2 ring-teal/25'
                            : 'border-transparent hover:border-amber/75',
                          !selected && isFull && 'opacity-55',
                        )}
                      >
                        <img
                          src={assetUrl(hero.image)}
                          alt={hero.name}
                          width={328}
                          height={526}
                          loading="lazy"
                          decoding="async"
                          className="h-full w-full object-cover"
                        />
                        <span className="portrait-vignette" aria-hidden="true" />
                        {selected && (
                          <span className="absolute right-1 top-1 inline-flex h-5 w-5 items-center justify-center rounded-full bg-teal text-ivory shadow">
                            <IconCheck size={12} />
                          </span>
                        )}
                        <span className="absolute inset-x-0.5 bottom-0.5 text-center text-[9.5px] font-bold leading-tight text-ivory [text-shadow:0_1px_2px_rgba(12,7,3,0.95)]">
                          {hero.name}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* 3. Daily experiment log */}
      <section aria-labelledby="lab-log" className="space-y-3">
        <div>
          <h2 id="lab-log" className="text-xl font-extrabold tracking-tight text-ink sm:text-2xl">
            {t.lab.logTitle}
          </h2>
          <p className="mt-1 text-[13px] text-muted">{t.lab.logSub}</p>
        </div>

        <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)]">
          <form onSubmit={handleSaveLog} className="panel space-y-3.5 p-4 sm:p-5">
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block">
                <span className="field-label flex items-center gap-1.5">
                  <IconCalendar size={13} className="text-teal" />
                  {t.lab.date}
                </span>
                <input
                  type="date"
                  value={form.date}
                  onChange={(event) => setForm((prev) => ({ ...prev, date: event.target.value }))}
                  className="input"
                  required
                />
              </label>
              <div>
                <span className="field-label flex items-center gap-1.5">
                  <IconFlask size={13} className="text-amber" />
                  {t.lab.boss}
                </span>
                <div className="flex h-[38px] items-center gap-2 rounded-lg border border-borderwarm bg-cream/60 px-2.5 text-[13px] font-semibold text-ink">
                  <span className="h-7 w-5 shrink-0 overflow-hidden rounded border border-amber/60 bg-[#2a1a0e]">
                    <img
                      src={assetUrl(boss.image)}
                      alt={bossDisplayName(boss, lang)}
                      className="h-full w-full object-cover"
                    />
                  </span>
                  <span className="truncate">{bossDisplayName(boss, lang)}</span>
                </div>
              </div>
            </div>

            <div>
              <span className="field-label">{t.lab.teamUsed}</span>
              <div className="flex items-center gap-1.5">
                {Array.from({ length: COMP_SIZE }, (_, index) => {
                  const heroId = team[index];
                  const hero = heroId ? heroesById.get(heroId) : undefined;
                  return (
                    <MiniPortrait
                      key={index}
                      heroId={heroId}
                      label={hero ? hero.name : t.lab.emptySlot}
                      className="aspect-[328/526] min-w-0 flex-1"
                    />
                  );
                })}
              </div>
              {!isFull && (
                <p className="mt-1.5 flex items-start gap-1.5 text-[11.5px] text-[#8a5214]">
                  <IconInfo size={13} className="mt-0.5 shrink-0" />
                  {t.lab.needFullTeam}
                </p>
              )}
              {isFull && (
                <p className="mt-1.5 flex items-center gap-1.5 text-[11.5px] text-muted">
                  <IconCheck size={13} className="text-teal" />
                  {t.lab.teamFromBuilder}
                </p>
              )}
            </div>

            <label className="block">
              <span className="field-label">{t.lab.totalDamage}</span>
              <input
                type="text"
                inputMode="numeric"
                value={form.totalDamage}
                onChange={(event) => setForm((prev) => ({ ...prev, totalDamage: event.target.value }))}
                placeholder={t.lab.totalDamagePlaceholder}
                className="input tabular-nums"
              />
            </label>

            <div>
              <label className="block" htmlFor="lab-timeline-notes">
                <span className="field-label">{t.lab.timelineNotes}</span>
                <textarea
                  id="lab-timeline-notes"
                  ref={timelineRef}
                  value={form.timelineNotes}
                  onChange={(event) => setForm((prev) => ({ ...prev, timelineNotes: event.target.value }))}
                  placeholder={t.lab.timelineNotesPlaceholder}
                  rows={3}
                  className="input resize-y leading-relaxed"
                />
              </label>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {timelineData.markers.map((marker) => (
                  <button
                    key={`form-${marker.elapsed}`}
                    type="button"
                    onClick={() => appendTimeline(`${marker.remainingLabel} ${marker.label}`)}
                    className="chip px-2 py-1 text-[10.5px]"
                    title={interpolate(t.lab.timelineInsert, { time: marker.remainingLabel })}
                  >
                    <span className="font-extrabold tabular-nums text-[#8a5214]">{marker.remainingLabel}</span>
                    <span>{marker.label}</span>
                  </button>
                ))}
              </div>
            </div>

            <label className="block">
              <span className="field-label">{t.lab.rngReset}</span>
              <input
                type="text"
                value={form.rngResetCondition}
                onChange={(event) => setForm((prev) => ({ ...prev, rngResetCondition: event.target.value }))}
                placeholder={t.lab.rngPlaceholder}
                className="input"
              />
            </label>

            <label className="block">
              <span className="field-label">{t.lab.note}</span>
              <textarea
                value={form.note}
                onChange={(event) => setForm((prev) => ({ ...prev, note: event.target.value }))}
                placeholder={t.lab.notePlaceholder}
                rows={2}
                className="input resize-y leading-relaxed"
              />
            </label>

            <button type="submit" className="btn btn-amber w-full">
              <IconSave size={15} />
              {t.lab.saveLog}
            </button>
            <p className="flex items-start gap-1.5 text-[11px] leading-relaxed text-muted">
              <IconInfo size={13} className="mt-0.5 shrink-0" />
              {t.lab.storageNote}
            </p>
          </form>

          <div className="panel space-y-3.5 p-4 sm:p-5">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h3 className="text-[16px] font-extrabold text-ink">{t.lab.logsTitle}</h3>
                <p className="mt-0.5 text-[12px] text-muted">
                  {interpolate(t.lab.logsSub, { count: logs.length })}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button type="button" onClick={handleExport} className="btn px-2.5 py-1.5 text-[11.5px]">
                  <IconDownload size={14} />
                  {t.lab.exportJson}
                </button>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="btn px-2.5 py-1.5 text-[11.5px]"
                >
                  <IconUpload size={14} />
                  {t.lab.importJson}
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="application/json,.json"
                  onChange={handleImportFile}
                  className="hidden"
                  aria-hidden="true"
                  tabIndex={-1}
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 rounded-lg border border-borderwarm/70 bg-cream/40 px-2.5 py-2">
              <label className="flex flex-1 flex-wrap items-center gap-2 text-[12px] text-muted">
                <span className="font-semibold">{t.lab.filterByBoss}</span>
                <select
                  value={logFilter}
                  onChange={(event) => setLogFilter(event.target.value)}
                  className="input w-auto min-w-[9rem] flex-1 py-1.5 pl-2.5 pr-7 text-[12px]"
                >
                  <option value="all">{t.lab.allBosses}</option>
                  {bosses.map((item) => (
                    <option key={item.id} value={item.id}>
                      {bossDisplayName(item, lang)}
                    </option>
                  ))}
                </select>
              </label>
              <button
                type="button"
                onClick={handleClearLogs}
                disabled={logs.length === 0}
                className="btn px-2.5 py-1.5 text-[11px]"
              >
                <IconTrash size={13} />
                {t.lab.clearLogs}
              </button>
            </div>

            {filteredLogs.length === 0 ? (
              <EmptyState
                icon={<IconFlask size={22} />}
                title={logs.length === 0 ? t.lab.noLogs : t.lab.noLogsFiltered}
                hint={t.lab.exportBundle}
              />
            ) : (
              <ul className="space-y-2.5">
                {filteredLogs.map((log) => {
                  const logBoss = bossesById.get(log.bossId);
                  return (
                    <li key={log.id} data-log-id={log.id} className="rounded-lg border border-borderwarm/80 bg-paper/70 p-3">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="flex min-w-0 items-center gap-2">
                          {logBoss && (
                            <span className="h-11 w-7 shrink-0 overflow-hidden rounded border border-amber/65 bg-[#2a1a0e]">
                              <img
                                src={assetUrl(logBoss.image)}
                                alt={bossDisplayName(logBoss, lang)}
                                className="h-full w-full object-cover"
                                loading="lazy"
                                decoding="async"
                              />
                            </span>
                          )}
                          <div className="min-w-0">
                            <p className="flex flex-wrap items-center gap-1.5 text-[13px] font-extrabold text-ink">
                              <span className="inline-flex items-center gap-1 rounded-md border border-teal/35 bg-tealwash/70 px-1.5 py-0.5 text-[11px] font-bold text-tealdeep">
                                <IconCalendar size={11} />
                                {formatDate(log.date)}
                              </span>
                              <span className="truncate">{logBoss ? bossDisplayName(logBoss, lang) : log.bossName}</span>
                            </p>
                            <p className="mt-0.5 text-[10.5px] text-muted">
                              {t.lab.createdAt}: {new Date(log.createdAt).toLocaleString(lang === 'vi' ? 'vi-VN' : 'en-US')}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <div className="text-right">
                            <p className="text-[10px] font-semibold text-muted">{t.lab.damage}</p>
                            <p className="text-[15px] font-extrabold tabular-nums text-[#8a5214]">
                              {formatNumber(log.totalDamage, lang)}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleDeleteLog(log.id)}
                            aria-label={t.lab.deleteLog}
                            title={t.lab.deleteLog}
                            className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-borderwarm bg-paper text-muted transition-colors hover:border-amber hover:bg-amberwash hover:text-[#8a5214]"
                          >
                            <IconTrash size={13} />
                          </button>
                        </div>
                      </div>

                      <div className="mt-2.5 flex flex-wrap gap-1.5">
                        {log.heroIds.map((heroId, index) => {
                          const hero = heroesById.get(heroId);
                          return (
                            <span
                              key={`${log.id}-${heroId}-${index}`}
                              className="inline-flex items-center gap-1.5 rounded-md border border-borderwarm/70 bg-cream/50 py-0.5 pl-0.5 pr-1.5 text-[11px] font-semibold text-inksoft"
                            >
                              <MiniPortrait heroId={heroId} className="h-8 w-5" />
                              <span className="max-w-[110px] truncate">
                                {hero?.name ?? log.heroNames[index] ?? t.lab.unknownHero}
                              </span>
                            </span>
                          );
                        })}
                      </div>

                      {(log.timelineNotes || log.rngResetCondition || log.note) && (
                        <dl className="mt-2.5 space-y-1 text-[12px] leading-relaxed">
                          {log.timelineNotes && (
                            <div className="flex gap-1.5">
                              <dt className="shrink-0 font-bold text-ink">{t.lab.timeline}:</dt>
                              <dd className="min-w-0 whitespace-pre-line text-inksoft">{log.timelineNotes}</dd>
                            </div>
                          )}
                          {log.rngResetCondition && (
                            <div className="flex gap-1.5">
                              <dt className="shrink-0 font-bold text-ink">{t.lab.rng}:</dt>
                              <dd className="min-w-0 whitespace-pre-line text-inksoft">{log.rngResetCondition}</dd>
                            </div>
                          )}
                          {log.note && (
                            <div className="flex gap-1.5">
                              <dt className="shrink-0 font-bold text-ink">{t.lab.logNote}:</dt>
                              <dd className="min-w-0 whitespace-pre-line text-inksoft">{log.note}</dd>
                            </div>
                          )}
                        </dl>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}

            <p className="flex items-start gap-1.5 border-t border-borderwarm/60 pt-3 text-[11px] leading-relaxed text-muted">
              <IconInfo size={13} className="mt-0.5 shrink-0" />
              {t.lab.exportBundle}
            </p>
          </div>
        </div>
      </section>

      {toast && (
        <div role="status" className="toast toast-in">
          <span className={cx('mt-1.5 h-2 w-2 shrink-0 rounded-full', toastDot)} aria-hidden="true" />
          <span>{toast.message}</span>
        </div>
      )}
    </div>
  );
}
