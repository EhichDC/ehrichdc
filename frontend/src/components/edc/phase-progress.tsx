import { useEffect, useState, type ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { RING, phaseLabel } from '@/lib/phases';

export interface PhaseProgressProps {
  phase: number;
  /** Wenn gesetzt, sind die Stufen klickbar. */
  onSelect?: (phase: number) => void;
  /** Skala; Standard ist der Kontakt-Ring (5 Stufen). */
  /** `short` erscheint als Label unter dem Segment, sonst `label`. */
  steps?: { id: number; label: string; short?: string }[];
  labelOf?: (phase: number) => string;
  disabled?: boolean;
  /** Rechts in der Kopfzeile statt „Stufe x von y“, z. B. der Ausstieg „Kein Interesse“. */
  aside?: ReactNode;
  /** Hochzählen löst einmal den Erfolgs-Schimmer über den Balken aus (z.B. beim Erreichen der letzten Stufe). */
  celebrate?: number;
  className?: string;
}

/** Fortschritt im Kontakt-Detail: erledigte Stufen gedämpft, aktuelle voll Petrol, offene neutral. */
export function PhaseProgress({ phase, onSelect, disabled, aside, className, steps = RING, labelOf = phaseLabel, celebrate = 0 }: PhaseProgressProps) {
  const inRing = steps.some((p) => p.id === phase);
  const [shine, setShine] = useState(false);
  useEffect(() => {
    if (!celebrate) return;
    setShine(true);
    const t = setTimeout(() => setShine(false), 1600);
    return () => clearTimeout(t);
  }, [celebrate]);
  return (
    <div className={className}>
      <div className="mb-2 flex min-h-8 items-center justify-between gap-4">
        <span>
          <span className="font-medium">{labelOf(phase)}</span>
          <span className="num text-muted-foreground"> · {inRing ? `Stufe ${phase} von ${steps.length}` : 'außerhalb des Rings'}</span>
        </span>
        {aside}
      </div>
      <div
        className={cn('relative grid gap-1', shine && 'phase-shine')}
        style={{ gridTemplateColumns: `repeat(${steps.length}, minmax(0, 1fr))` }}
        role={onSelect ? 'radiogroup' : undefined}
        aria-label="Phase ändern"
      >
        {steps.map((p) => {
          const state = !inRing ? 'todo' : p.id < phase ? 'done' : p.id === phase ? 'cur' : 'todo';
          const seg = (
            <span
              className={cn(
                'phase-seg block h-2 rounded-full transition-colors',
                state === 'done' && 'bg-[color-mix(in_oklab,var(--primary)_45%,var(--card))]',
                state === 'cur' && 'bg-primary',
                state === 'todo' && 'bg-foreground/[0.08] group-hover:bg-foreground/[0.16]',
              )}
            />
          );
          // Label unter dem Segment: man sieht vor dem Klick, auf welche Stufe man wechselt
          const name = (
            <span
              className={cn(
                'mt-1.5 block truncate text-[11px] leading-[14px] transition-colors',
                state === 'cur' ? 'font-semibold text-foreground' : 'text-muted-foreground',
                onSelect && state !== 'cur' && 'group-hover:text-foreground',
              )}
            >
              {p.short ?? p.label}
            </span>
          );
          if (!onSelect)
            return (
              <span key={p.id} className="min-w-0 pt-1.5">
                {seg}
                {name}
              </span>
            );
          return (
            <button
              key={p.id}
              type="button"
              role="radio"
              aria-checked={p.id === phase}
              aria-label={p.label}
              title={p.label}
              disabled={disabled}
              onClick={() => onSelect(p.id)}
              className="group min-w-0 cursor-pointer rounded-md pb-0.5 pt-1.5 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring/50 disabled:cursor-wait"
            >
              {seg}
              {name}
            </button>
          );
        })}
      </div>
    </div>
  );
}
