import { cn } from '@/lib/utils';

/**
 * Der Stepper aus dem Kontakt-Detail im Kleinformat, für Tabelle, Agenda und Suchtreffer.
 * Erledigte Stufen gedämpft, aktuelle Petrol, offene neutral; außerhalb der Skala („Kein Interesse“) alles grau.
 */
export function PhaseMeter({ phase, steps = 5, className }: { phase: number; steps?: number; className?: string }) {
  const inRing = phase >= 1 && phase <= steps;
  return (
    <span aria-hidden className={cn('inline-flex shrink-0 items-end gap-[2px]', className)}>
      {Array.from({ length: steps }, (_, i) => {
        const n = i + 1;
        return (
          <i
            key={n}
            className={cn(
              'block h-[11px] w-[5px] rounded-[3px_3px_1.5px_1.5px]',
              !inRing && 'bg-[color-mix(in_oklab,var(--muted-foreground)_28%,transparent)]',
              inRing && n < phase && 'bg-[color-mix(in_oklab,var(--primary)_42%,var(--card))]',
              inRing && n === phase && 'bg-primary',
              inRing && n > phase && 'bg-[color-mix(in_oklab,var(--foreground)_12%,transparent)]',
            )}
          />
        );
      })}
    </span>
  );
}
