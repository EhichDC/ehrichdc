import { cn } from '@/lib/utils';
import { NO_INTEREST, RING, phaseSwatch } from '@/lib/phases';

export interface RingStep {
  id: number;
  label: string;
  /** Kurzlabel für den kompakten Ring neben offenem Detail */
  short?: string;
  /** Grund + Textfarbe */
  swatch: string;
  /** dunkle Stufe mit Petrol-Schatten */
  strong?: boolean;
}

const PATIENT_STEPS: RingStep[] = RING.map((p) => ({ id: p.id, label: p.label, short: p.short, swatch: phaseSwatch[p.id], strong: p.id === 5 }));
const PATIENT_OFF: RingStep = { id: NO_INTEREST.id, label: NO_INTEREST.label, short: 'Kein Int.', swatch: phaseSwatch[NO_INTEREST.id] };

export interface PhaseRingProps<T extends number = number> {
  /** null = alle Stufen */
  value: T | null;
  onChange: (phase: T | null) => void;
  counts: Partial<Record<number, number | undefined>>;
  /** Skala; Standard sind die Kontakt-Phasen. */
  steps?: RingStep[];
  /** abgesetzter Reiter rechts (z. B. „Kein Interesse“) */
  off?: RingStep;
  /** Neben offenem Detail: niedriger, Kurzlabels, kein Umbruch. */
  compact?: boolean;
  className?: string;
}

const fmt = new Intl.NumberFormat('de-DE');

/**
 * Der Zahnfarbring als Filter: fünf Reiter von hell nach Petrol, "Kein Interesse" abgesetzt.
 * Ein zweiter Klick auf den aktiven Reiter hebt den Filter auf.
 */
export function PhaseRing<T extends number = number>({ value, onChange, counts, steps = PATIENT_STEPS, off = PATIENT_OFF, compact, className }: PhaseRingProps<T>) {
  const tab = ({ id: rawId, label, short, swatch, strong }: RingStep, extra?: string) => {
    const id = rawId as T;
    const on = value === id;
    const n = counts[id];
    return (
      <button
        key={id}
        type="button"
        role="tab"
        aria-selected={on}
        onClick={() => onChange(on ? null : id)}
        className={cn(
          'tab-shape flex min-w-0 cursor-pointer flex-col justify-between px-3.5 py-3 text-left transition-[transform,box-shadow] duration-200 ease-[cubic-bezier(.2,.8,.2,1)]',
          'shadow-[var(--shadow-xs),inset_0_1px_0_var(--surface-edge),inset_0_0_0_1px_color-mix(in_oklab,var(--foreground)_9%,transparent)] hover:-translate-y-0.5',
          swatch,
          strong && 'shadow-primary',
          on && '-translate-y-[5px] shadow-[var(--shadow-float),inset_0_1px_0_var(--surface-edge),0_0_0_2px_var(--background),0_0_0_4px_var(--primary)] hover:-translate-y-[5px]',
          compact ? 'h-16 py-2.5' : 'h-[84px]',
          extra,
        )}
        title={compact && short && short !== label ? label : undefined}
      >
        <b className={cn('num font-semibold tracking-[-0.02em]', compact ? 'text-xl leading-6' : 'text-2xl leading-7')}>
          {n === undefined ? '–' : fmt.format(n)}
        </b>
        <span className="truncate text-xs font-medium leading-4">{compact && short ? short : label}</span>
      </button>
    );
  };

  return (
    // Reiter teilen sich die volle Breite, damit der Ring mit Filterleiste und Tabelle bündig abschließt;
    // die Mindestbreite lässt schmale Fenster seitlich scrollen statt Beschriftungen zu quetschen.
    <div
      role="tablist"
      aria-label="Phase"
      style={{ gridTemplateColumns: compact ? `repeat(${steps.length},minmax(76px,1fr)) minmax(84px,0.8fr)` : `repeat(${steps.length},minmax(120px,1fr)) minmax(124px,0.8fr)` }}
      className={cn('grid items-end gap-2.5 overflow-x-auto px-1 pb-1 pt-2.5 -mx-1', className)}
    >
      {steps.map((p) => tab(p))}
      {tab(off, compact ? 'ml-2.5' : 'ml-4')}
    </div>
  );
}
