import { cn } from '@/lib/utils';
import { NO_INTEREST, RING, phaseSwatch, type PhaseId } from '@/lib/phases';

export interface PhaseRingProps {
  /** null = alle Stufen */
  value: PhaseId | null;
  onChange: (phase: PhaseId | null) => void;
  counts: Partial<Record<number, number | undefined>>;
  className?: string;
}

const fmt = new Intl.NumberFormat('de-DE');

/**
 * Der Zahnfarbring als Filter: fünf Reiter von hell nach Petrol, "Kein Interesse" abgesetzt.
 * Ein zweiter Klick auf den aktiven Reiter hebt den Filter auf.
 */
export function PhaseRing({ value, onChange, counts, className }: PhaseRingProps) {
  const tab = (id: PhaseId, label: string, extra?: string) => {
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
          'tab-shape flex h-[84px] w-[136px] shrink-0 cursor-pointer flex-col justify-between px-3.5 py-3 text-left transition-[transform,box-shadow] duration-200 ease-[cubic-bezier(.2,.8,.2,1)]',
          'shadow-[var(--shadow-xs),inset_0_1px_0_var(--surface-edge),inset_0_0_0_1px_color-mix(in_oklab,var(--foreground)_9%,transparent)] hover:-translate-y-0.5',
          phaseSwatch[id],
          id === 5 && 'shadow-primary',
          on && '-translate-y-[5px] shadow-[var(--shadow-float),inset_0_1px_0_var(--surface-edge),0_0_0_2px_var(--background),0_0_0_4px_var(--primary)] hover:-translate-y-[5px]',
          extra,
        )}
      >
        <b className="num text-2xl font-semibold leading-7 tracking-[-0.02em]">{n === undefined ? '–' : fmt.format(n)}</b>
        <span className="text-xs font-medium leading-4">{label}</span>
      </button>
    );
  };

  return (
    <div role="tablist" aria-label="Phase" className={cn('flex items-end gap-2.5 overflow-x-auto pb-1 pt-2.5', className)}>
      {RING.map((p) => tab(p.id, p.label))}
      {tab(NO_INTEREST.id, NO_INTEREST.label, 'ml-4 w-[118px]')}
    </div>
  );
}
