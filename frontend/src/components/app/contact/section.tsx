import * as React from 'react';
import { cn } from '@/lib/utils';

/** Abschnitt im Kontakt-Detail: Überschrift, optionale Aktion rechts. */
export function Section({
  title,
  action,
  className,
  children,
}: {
  title: string;
  action?: React.ReactNode;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <section aria-label={title} className={cn('border-t border-border/80 pt-4', className)}>
      <div className="mb-2.5 flex min-h-8 items-center justify-between gap-3">
        <h3 className="text-[15px] font-semibold leading-5 tracking-[-0.01em]">{title}</h3>
        {action}
      </div>
      {children}
    </section>
  );
}

/** Zeile Label · Wert, für Stammdaten. */
export function Fact({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[132px_minmax(0,1fr)] gap-3 py-1">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="min-w-0 break-words">{children}</dd>
    </div>
  );
}
