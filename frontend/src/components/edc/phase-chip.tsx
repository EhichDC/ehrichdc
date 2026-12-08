import { cn } from '@/lib/utils';
import { PhaseMeter } from './phase-meter';
import { DENTIST_NO_INTEREST, dentistBg, dentistPhaseLabel, phaseBg, phaseLabel, type PhaseId } from '@/lib/phases';

/** Mini-Reiter als Swatch (10×13px) – auch in Select-Optionen verwendet. */
export function PhaseSwatch({ phase, className }: { phase: number; className?: string }) {
  return (
    <i
      aria-hidden
      className={cn(
        'inline-block h-[13px] w-2.5 shrink-0 rounded-[5px_5px_2px_2px] shadow-[inset_0_0_0_1px_color-mix(in_oklab,var(--foreground)_14%,transparent)]',
        phaseBg[phase as PhaseId] ?? phaseBg[1],
        // Stufe 1 ist fast weiß und verschwindet sonst auf hellem Grund
        phase === 1 && 'shadow-[inset_0_0_0_1px_var(--phase-3)]',
        className,
      )}
    />
  );
}

/** Phase in der Tabelle: Mini-Stepper plus Name. Der Zahn-Swatch allein las sich bei „Neu“ wie eine leere Checkbox. */
export function PhaseChip({ phase, className }: { phase: number; className?: string }) {
  return (
    <span
      className={cn(
        'frost inline-flex h-6 items-center gap-2 whitespace-nowrap rounded-full pl-2 pr-2.5 text-xs font-medium',
        phase === 6 && 'text-muted-foreground',
        className,
      )}
    >
      <PhaseMeter phase={phase} />
      {phaseLabel(phase)}
    </span>
  );
}

/** Zahnarzt-Stufe (Fremd … A-Kunde, Kein Interesse) */
export function DentistPhaseChip({ phase, className }: { phase: number; className?: string }) {
  return (
    <span
      className={cn(
        'frost inline-flex h-6 items-center gap-1.5 whitespace-nowrap rounded-full pl-1.5 pr-2.5 text-xs font-medium',
        phase === DENTIST_NO_INTEREST && 'text-muted-foreground',
        className,
      )}
    >
      <i
        aria-hidden
        className={cn(
          'inline-block h-[13px] w-2.5 shrink-0 rounded-[5px_5px_2px_2px] shadow-[inset_0_0_0_1px_color-mix(in_oklab,var(--foreground)_14%,transparent)]',
          dentistBg[phase] ?? dentistBg[1],
        )}
      />
      {dentistPhaseLabel(phase)}
    </span>
  );
}
