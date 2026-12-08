import * as React from 'react';
import { NAV_ICON } from '@/components/app/app-sidebar';
import { useArea } from '@/lib/area';
import { cn } from '@/lib/utils';

/**
 * Seitenkopf: Bereichs-Kachel und Titel links, Aktionen rechts. `description` z.B. für Anzahl oder Kontext.
 * Setzt den Farbbereich der Seite (data-area), damit Grund, Auswahl und Avatare die Bereichsfarbe tragen.
 */
export function PageHeader({
  title,
  description,
  actions,
  className,
  children,
}: {
  title: React.ReactNode;
  description?: React.ReactNode;
  actions?: React.ReactNode;
  className?: string;
  children?: React.ReactNode;
}) {
  const { nav } = useArea();
  const Icon = nav ? NAV_ICON[nav] : null;
  return (
    <header className={cn('flex flex-wrap items-center justify-between gap-4', className)}>
      <div className="flex min-w-0 items-center gap-3.5">
        {Icon && (
          <span className="area-tile grid size-11 shrink-0 place-items-center rounded-[13px] text-white" aria-hidden>
            <Icon className="size-[22px]" strokeWidth={1.75} />
          </span>
        )}
        <div className="min-w-0">
          <h1 className="font-display text-[26px] font-semibold leading-8 tracking-[-0.01em]">{title}</h1>
          {description && (
            <p className="num mt-0.5 text-muted-foreground" aria-live="polite">
              {description}
            </p>
          )}
        </div>
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      {children}
    </header>
  );
}
