import * as React from 'react';
import { cn } from '@/lib/utils';

/** Abschnitt im Detail: erhabenes Kärtchen mit Überschrift und optionaler Aktion rechts (Schatten statt Trennlinie). */
export function Section({
  title,
  action,
  className,
  children,
  bare,
}: {
  title: string;
  action?: React.ReactNode;
  className?: string;
  children: React.ReactNode;
  /** Ohne eigene Überschrift, z. B. im Accordion, das den Titel schon zeigt. */
  bare?: boolean;
}) {
  if (bare)
    return (
      <section aria-label={title} className={className}>
        {action && <div className="-mt-1 mb-1 flex justify-end">{action}</div>}
        {children}
      </section>
    );
  return (
    <section aria-label={title} className={cn('raised rounded-xl px-4 pb-4 pt-3', className)}>
      <div className="mb-2 flex min-h-8 items-center justify-between gap-3">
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
