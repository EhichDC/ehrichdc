import type * as React from 'react';
import { cn } from '@/lib/utils';
import { RING, phaseLabel } from '@/lib/phases';

export interface PhaseProgressProps {
  phase: number;
  /** Wenn gesetzt, sind die Stufen klickbar. */
  onSelect?: (phase: number) => void;
  /** Skala; Standard ist der Kontakt-Ring (5 Stufen). */
  steps?: { id: number; label: string }[];
  labelOf?: (phase: number) => string;
  disabled?: boolean;
  /** Rechts in der Kopfzeile statt „Stufe x von y“, z. B. der Ausstieg „Kein Interesse“. */
  aside?: React.ReactNode;
  className?: string;
}

/** Fortschritt im Kontakt-Detail: erledigte Stufen gedämpft, aktuelle voll Petrol, offene neutral. */
export function PhaseProgress({ phase, onSelect, disabled, aside, className, steps = RING, labelOf = phaseLabel }: PhaseProgressProps) {
  const inRing = steps.some((p) => p.id === phase);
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
        className="grid gap-1"
        style={{ gridTemplateColumns: `repeat(${steps.length}, minmax(0, 1fr))` }}
        role={onSelect ? 'radiogroup' : undefined}
        aria-label="Phase ändern"
      >
        {steps.map((p) => {
          const state = !inRing ? 'todo' : p.id < phase ? 'done' : p.id === phase ? 'cur' : 'todo';
          const seg = (
            <span
              className={cn(
                'block h-2 rounded-full transition-colors',
                state === 'done' && 'bg-[color-mix(in_oklab,var(--primary)_45%,var(--card))]',
                state === 'cur' && 'bg-primary',
                state === 'todo' && 'bg-muted group-hover:bg-[color-mix(in_oklab,var(--foreground)_14%,transparent)]',
              )}
            />
          );
          if (!onSelect) return <span key={p.id}>{seg}</span>;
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
              className="group cursor-pointer rounded-full py-1.5 outline-none focus-visible:ring-2 focus-visible:ring-ring/50 disabled:cursor-wait"
            >
              {seg}
            </button>
          );
        })}
      </div>
    </div>
  );
}
