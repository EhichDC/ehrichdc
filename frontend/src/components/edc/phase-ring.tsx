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

// Platte (halbdurchsichtig, ohne Rand) und angehoben; aktiv: weiß mit Schein in der Bereichsfarbe
const REST = 'bg-[var(--plate)] shadow-[inset_0_1px_0_var(--rim-hi),0_0_0_1px_var(--plate-edge),0_1px_2px_rgb(var(--shadow-tint)/0.05),0_14px_30px_-18px_rgb(var(--shadow-tint)/0.32)]';
const LIFT = 'hover:-translate-y-px hover:bg-[var(--plate-hi)] hover:shadow-[inset_0_1px_0_var(--rim-hi),0_0_0_1px_var(--plate-edge),0_2px_4px_rgb(var(--shadow-tint)/0.06),0_18px_34px_-16px_rgb(var(--shadow-tint)/0.4)]';
const ON =
  'bg-[var(--plate-hi)] shadow-[inset_0_1px_0_var(--rim-hi),0_0_0_1px_color-mix(in_oklab,var(--area)_45%,transparent),0_12px_28px_-12px_color-mix(in_oklab,var(--area)_60%,transparent)] hover:shadow-[inset_0_1px_0_var(--rim-hi),0_0_0_1px_color-mix(in_oklab,var(--area)_45%,transparent),0_12px_28px_-12px_color-mix(in_oklab,var(--area)_60%,transparent)]';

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
          'flex min-w-0 cursor-pointer flex-col justify-between rounded-xl px-3.5 text-left outline-none transition-[box-shadow,background-color,translate] duration-150 focus-visible:ring-2 focus-visible:ring-ring/50',
          on ? ON : cn(REST, LIFT),
          compact ? 'h-[60px] py-2' : 'h-[76px] py-2.5',
          extra,
        )}
        title={compact && short && short !== label ? label : undefined}
      >
        <span className="flex min-w-0 items-center gap-1.5 text-xs font-medium text-muted-foreground">
          <i aria-hidden className={cn('size-2.5 shrink-0 rounded-[3px] shadow-[inset_0_0_0_1px_color-mix(in_oklab,var(--foreground)_14%,transparent)]', swatch)} />
          <span className={cn('truncate', on && 'text-foreground')}>{compact && short ? short : label}</span>
        </span>
        <b className={cn('num font-semibold tracking-tight text-foreground', compact ? 'text-lg leading-6' : 'text-2xl leading-8', strong && !on && 'text-foreground')}>
          {n === undefined ? '–' : fmt.format(n)}
        </b>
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
      className={cn('grid items-end gap-2 -m-1 overflow-x-auto p-1', className)}
    >
      {steps.map((p) => tab(p))}
      {tab(off, compact ? 'ml-2' : 'ml-3')}
    </div>
  );
}
