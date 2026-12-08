import * as React from 'react';
import { Illustration, illustrationFor, type IllustrationName } from '@/components/edc/illustrations';
import { cn } from '@/lib/utils';

/**
 * Leerzustand: sagt, warum es leer ist, und was man tun kann. Zeigt eine Zahntechnik-Illustration, passend zum Titel
 * gewählt (Suche, Termine, Labore, Statistik, Fehler); `illustration` legt sie fest, `false` zeigt stattdessen das Icon.
 */
export function EmptyState({
  icon,
  title,
  children,
  action,
  className,
  illustration,
}: {
  icon?: React.ReactNode;
  title: string;
  children?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
  illustration?: IllustrationName | false;
}) {
  const art = illustration === false ? null : (illustration ?? illustrationFor(title));
  return (
    <div className={cn('flex flex-col items-center px-6 py-10 text-center', className)}>
      {art ? (
        <Illustration name={art} className="mb-3 w-36" />
      ) : (
        icon && <div className="mb-3 grid size-11 place-items-center rounded-full bg-primary/8 text-primary [&_svg]:size-5">{icon}</div>
      )}
      <b className="font-medium">{title}</b>
      {children && <p className="mt-1 max-w-[46ch] text-muted-foreground">{children}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
