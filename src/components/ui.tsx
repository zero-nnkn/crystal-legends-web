import type { ReactNode } from 'react';
import { useI18n } from '../lib/i18n';
import { ATTRIBUTE_META, TAG_META, getAttributeMeta, tagLabel } from '../lib/data';
import type { AttributeKey, DetailNode } from '../lib/types';
import { cx } from '../lib/utils';
import { IconSearch, IconX } from './Icons';

export function SearchInput({
  value,
  onChange,
  placeholder,
  ariaLabel,
  size = 'md',
  autoFocus,
  className,
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  ariaLabel: string;
  size?: 'md' | 'lg';
  autoFocus?: boolean;
  className?: string;
}) {
  const { t } = useI18n();
  return (
    <div className={cx('relative', className)}>
      <span
        className={cx(
          'pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500',
          size === 'lg' && 'left-4',
        )}
      >
        <IconSearch size={size === 'lg' ? 22 : 18} />
      </span>
      <input
        type="search"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        aria-label={ariaLabel}
        autoFocus={autoFocus}
        autoComplete="off"
        spellCheck={false}
        className={cx(
          'input appearance-none pr-11 pl-10',
          size === 'lg' && 'rounded-2xl py-4 pl-12 text-base shadow-[0_20px_50px_-25px_rgba(34,211,238,0.45)]',
        )}
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange('')}
          aria-label={t.common.clear}
          title={t.common.clear}
          className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-slate-400 transition hover:bg-white/10 hover:text-white"
        >
          <IconX size={16} />
        </button>
      )}
    </div>
  );
}

export function AttributeBadge({
  attribute,
  size = 'sm',
  className,
}: {
  attribute: AttributeKey | string | undefined;
  size?: 'sm' | 'md';
  className?: string;
}) {
  const { lang } = useI18n();
  const meta = getAttributeMeta(attribute);
  return (
    <span
      className={cx(
        'inline-flex items-center gap-1.5 rounded-full border font-semibold',
        meta.badgeClass,
        size === 'sm' ? 'px-2.5 py-0.5 text-[11px]' : 'px-3 py-1 text-xs',
        className,
      )}
    >
      <span aria-hidden="true">{meta.emoji}</span>
      {meta.label[lang]}
    </span>
  );
}

export function TagBadge({ tag, className }: { tag: string; className?: string }) {
  const { lang } = useI18n();
  const meta = TAG_META[tag];
  return (
    <span
      className={cx(
        'inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold',
        meta ? meta.className : 'border-slate-400/30 bg-slate-500/15 text-slate-200',
        className,
      )}
    >
      {meta && (
        <span aria-hidden="true" className="text-[10px]">
          {meta.symbol}
        </span>
      )}
      {tagLabel(tag, lang)}
    </span>
  );
}

export function AttributeDot({ attribute, className }: { attribute: AttributeKey | string | undefined; className?: string }) {
  const meta = getAttributeMeta(attribute);
  return <span className={cx('inline-block h-2 w-2 rounded-full', meta.dotClass, className)} aria-hidden="true" />;
}

export function SectionHeading({
  eyebrow,
  title,
  subtitle,
  right,
  className,
}: {
  eyebrow?: string;
  title: ReactNode;
  subtitle?: string;
  right?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cx('mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between', className)}>
      <div>
        {eyebrow && <p className="label-caps mb-1.5 text-cyan-300/80">{eyebrow}</p>}
        <h2 className="text-xl font-extrabold tracking-tight text-white sm:text-2xl">{title}</h2>
        {subtitle && <p className="mt-1.5 max-w-3xl text-sm leading-relaxed text-slate-400">{subtitle}</p>}
      </div>
      {right && <div className="shrink-0">{right}</div>}
    </div>
  );
}

export function PageHero({
  eyebrow,
  title,
  accent,
  subtitle,
  icon,
  children,
}: {
  eyebrow: string;
  title: string;
  accent?: string;
  subtitle: string;
  icon?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <section className="relative overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br from-indigo-500/[0.12] via-slate-900/40 to-cyan-500/[0.08] p-6 sm:p-8 lg:p-10">
      <div
        className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-indigo-500/20 blur-3xl"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute -bottom-32 left-1/3 h-72 w-72 rounded-full bg-cyan-400/10 blur-3xl"
        aria-hidden="true"
      />
      <div className="relative">
        <p className="label-caps mb-3 flex items-center gap-2 text-cyan-300/85">
          {icon}
          {eyebrow}
        </p>
        <h1 className="max-w-4xl text-3xl font-extrabold leading-[1.08] tracking-tight text-white sm:text-4xl lg:text-5xl">
          {title} {accent && <span className="text-gradient">{accent}</span>}
        </h1>
        <p className="mt-4 max-w-3xl text-sm leading-relaxed text-slate-300 sm:text-base">{subtitle}</p>
        {children && <div className="mt-6">{children}</div>}
      </div>
    </section>
  );
}

export function Pill({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <span
      className={cx(
        'inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-1 text-[11px] font-semibold text-slate-300',
        className,
      )}
    >
      {children}
    </span>
  );
}

export function DetailNodes({ nodes, className }: { nodes: DetailNode[]; className?: string }) {
  if (!nodes.length) return null;
  let numberedIndex = 0;
  return (
    <div className={cx('space-y-1.5', className)}>
      {nodes.map((node, index) => {
        const indent = node.depth > 0 ? { paddingLeft: `${node.depth * 1.15}rem` } : undefined;
        if (node.kind === 'heading') {
          numberedIndex = 0;
          return (
            <h4
              key={`${index}-${node.text}`}
              style={indent}
              className={cx(
                'pt-2 text-[13px] font-bold uppercase tracking-wide text-cyan-200/90 first:pt-0',
                node.depth > 0 && 'text-[12px] text-slate-300',
              )}
            >
              {node.text}
            </h4>
          );
        }
        if (node.kind === 'bullet' || node.kind === 'numbered') {
          const marker = node.kind === 'numbered' ? `${(numberedIndex += 1)}.` : '•';
          if (node.kind === 'numbered') {
            // reset when a non-numbered node appears
          } else {
            numberedIndex = 0;
          }
          return (
            <div
              key={`${index}-${node.text}`}
              style={indent}
              className="flex gap-2 text-[13px] leading-relaxed text-slate-300"
            >
              <span
                className={cx(
                  'mt-[2px] w-3 shrink-0 text-right text-[11px] font-bold',
                  node.kind === 'numbered' ? 'text-indigo-300' : 'text-cyan-300/80',
                )}
                aria-hidden="true"
              >
                {marker}
              </span>
              <span>{node.text}</span>
            </div>
          );
        }
        numberedIndex = 0;
        return (
          <p key={`${index}-${node.text}`} style={indent} className="text-[13px] leading-relaxed text-slate-300">
            {node.text}
          </p>
        );
      })}
    </div>
  );
}

export const ATTRIBUTE_OPTIONS = ATTRIBUTE_META;
