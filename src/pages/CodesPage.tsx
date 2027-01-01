import { useEffect, useRef, useState } from 'react';
import { interpolate, useI18n } from '../lib/i18n';
import { codesFile, giftcodes } from '../lib/data';
import { cx } from '../lib/utils';
import { Breadcrumbs, PageHeader } from '../components/ui';
import {
  IconCheck,
  IconCopy,
  IconInfo,
  IconTicket,
} from '../components/Icons';

interface CopyToast {
  id: number;
  code: string;
  ok: boolean;
}

async function writeClipboardText(text: string): Promise<boolean> {
  try {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // fall through to the textarea fallback below
  }
  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.top = '-1000px';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

export function CodesPage() {
  const { t, lang } = useI18n();
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [toast, setToast] = useState<CopyToast | null>(null);
  const toastCounter = useRef(0);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = window.setTimeout(() => {
      setToast(null);
      setCopiedCode((current) => (current === toast.code ? null : current));
    }, 2200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const copyCode = async (code: string) => {
    const ok = await writeClipboardText(code);
    toastCounter.current += 1;
    setCopiedCode(code);
    setToast({ id: toastCounter.current, code, ok });
  };

  return (
    <div className="space-y-4">
      <Breadcrumbs
        items={[{ label: t.heroes.breadcrumbRoot, to: '/' }, { label: t.codes.breadcrumb }]}
      />

      <PageHeader
        title={t.codes.title}
        meta={interpolate(t.codes.count, { count: giftcodes.length })}
      />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_310px] lg:items-start">
        <section aria-label={t.codes.title} className="min-w-0">
          <ul className="grid gap-2" data-testid="codes-list">
            {giftcodes.map((entry) => {
              const copied = copiedCode === entry.code;
              return (
                <li
                  key={entry.code}
                  data-testid={`code-row-${entry.code}`}
                  className="panel flex flex-col gap-3 p-3.5 transition-colors hover:border-amber/55 sm:flex-row sm:items-center"
                >
                  <div className="flex shrink-0 items-center gap-2">
                    <code
                      data-testid={`code-value-${entry.code}`}
                      className="select-all rounded-lg border border-amber/50 bg-amberwash/65 px-3 py-1.5 font-mono text-[14px] font-bold tracking-tight text-ink"
                    >
                      {entry.code}
                    </code>
                  </div>
                  <p className="min-w-0 flex-1 text-[13px] leading-relaxed text-inksoft sm:px-1.5">
                    {entry.note[lang]}
                  </p>
                  <button
                    type="button"
                    onClick={() => void copyCode(entry.code)}
                    title={interpolate(t.codes.copyAria, { code: entry.code })}
                    data-testid={`copy-code-${entry.code}`}
                    data-copied={copied ? 'true' : 'false'}
                    className={cx('btn shrink-0 justify-center', copied ? 'btn-teal' : 'btn-ink')}
                  >
                    {copied ? <IconCheck size={14} /> : <IconCopy size={14} />}
                    <span>{copied ? t.codes.copied : t.codes.copy}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>

        <aside className="space-y-3">
          <section className="panel p-4" data-testid="codes-redeem">
            <h2 className="flex items-center gap-2 text-[15px] font-extrabold tracking-tight text-ink">
              <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-teal/40 bg-tealwash text-tealdeep">
                <IconTicket size={15} />
              </span>
              {t.codes.redeemTitle}
            </h2>
            <p className="mt-1 text-[12px] text-muted">{t.codes.redeemSub}</p>
            <ol className="mt-3 space-y-2.5" aria-label={t.codes.stepsLabel}>
              {codesFile.redeemSteps.map((step, index) => (
                <li key={step.title.en} className="flex gap-2.5">
                  <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-solid text-[10.5px] font-extrabold tabular-nums text-onsolid">
                    {index + 1}
                  </span>
                  <div className="min-w-0">
                    <p className="text-[13px] font-bold leading-snug text-ink">{step.title[lang]}</p>
                    <p className="mt-0.5 text-[12px] leading-relaxed text-inksoft">{step.text[lang]}</p>
                  </div>
                </li>
              ))}
            </ol>
          </section>

          <section className="rounded-xl border border-amber/50 bg-amberwash/60 p-3.5">
            <p className="flex items-center gap-1.5 text-[12px] font-extrabold uppercase tracking-[0.06em] text-goldink">
              <IconInfo size={13} />
              {t.codes.tipTitle}
            </p>
            <p className="mt-1.5 text-[12.5px] leading-relaxed text-inksoft">{t.codes.tip}</p>
          </section>
        </aside>
      </div>

      {toast && (
        <div
          key={toast.id}
          role="status"
          aria-live="polite"
          data-testid="codes-toast"
          data-toast-ok={toast.ok ? 'true' : 'false'}
          className="toast toast-in"
        >
          {toast.ok ? (
            <IconCheck size={15} className="mt-0.5 shrink-0 text-[#9fe3ea]" />
          ) : (
            <IconInfo size={15} className="mt-0.5 shrink-0 text-[#f1c078]" />
          )}
          <span>{toast.ok ? interpolate(t.codes.toast, { code: toast.code }) : t.codes.copyFailed}</span>
        </div>
      )}
    </div>
  );
}
