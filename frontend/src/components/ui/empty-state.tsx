import * as React from 'react';
import { cn } from '@/lib/utils';

/** Leerzustand: sagt, warum es leer ist, und was man tun kann. */
export function EmptyState({
  icon,
  title,
  children,
  action,
  className,
}: {
  icon?: React.ReactNode;
  title: string;
  children?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('flex flex-col items-center px-6 py-12 text-center', className)}>
      {icon && <div className="mb-3 grid size-11 place-items-center rounded-full bg-primary/8 text-primary [&_svg]:size-5">{icon}</div>}
      <b className="font-medium">{title}</b>
      {children && <p className="mt-1 max-w-[46ch] text-muted-foreground">{children}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
