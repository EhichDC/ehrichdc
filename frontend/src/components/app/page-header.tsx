import * as React from 'react';
import { cn } from '@/lib/utils';

/** Seitenkopf: Titel links, Aktionen rechts. `description` z.B. für Anzahl oder Kontext. */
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
  return (
    <header className={cn('flex flex-wrap items-end justify-between gap-4', className)}>
      <div className="min-w-0">
        <h1 className="text-[26px] font-[650] leading-8 tracking-[-0.02em]">{title}</h1>
        {description && (
          <p className="num mt-0.5 text-muted-foreground" aria-live="polite">
            {description}
          </p>
        )}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      {children}
    </header>
  );
}
