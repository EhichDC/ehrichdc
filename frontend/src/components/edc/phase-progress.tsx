import { cn } from '@/lib/utils';
import { RING, phaseLabel, type PhaseId } from '@/lib/phases';

export interface PhaseProgressProps {
  phase: number;
  /** Wenn gesetzt, sind die Stufen klickbar. */
  onSelect?: (phase: PhaseId) => void;
  disabled?: boolean;
  className?: string;
}

/** Fortschritt im Kontakt-Detail: erledigte Stufen gedämpft, aktuelle voll Petrol, offene neutral. */
export function PhaseProgress({ phase, onSelect, disabled, className }: PhaseProgressProps) {
  const inRing = phase >= 1 && phase <= 5;
  return (
    <div className={className}>
      <div className="mb-2 flex items-baseline justify-between gap-4">
        <span className="font-medium">{phaseLabel(phase)}</span>
        <span className="text-muted-foreground num">{inRing ? `Stufe ${phase} von 5` : 'außerhalb des Rings'}</span>
      </div>
      <div className="grid grid-cols-5 gap-[5px]" role={onSelect ? 'radiogroup' : undefined} aria-label="Phase ändern">
        {RING.map((p) => {
          const state = !inRing ? 'todo' : p.id < phase ? 'done' : p.id === phase ? 'cur' : 'todo';
          const seg = (
            <span
              className={cn(
                'block h-6 rounded-[9px_9px_4px_4px] shadow-[inset_0_0_0_1px_color-mix(in_oklab,var(--foreground)_10%,transparent),inset_0_1px_0_var(--surface-edge)] transition-colors',
                state === 'done' && 'bg-[color-mix(in_oklab,var(--primary)_38%,var(--card))]',
                state === 'cur' && 'bg-gradient-to-b from-primary-hi to-primary shadow-primary',
                state === 'todo' && 'bg-muted/80',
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
              className="group cursor-pointer rounded-[9px_9px_4px_4px] disabled:cursor-wait [&>span]:group-hover:-translate-y-0.5 [&>span]:transition-transform"
            >
              {seg}
            </button>
          );
        })}
      </div>
    </div>
  );
}
