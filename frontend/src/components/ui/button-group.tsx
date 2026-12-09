import * as React from 'react';
import { cn } from '@/lib/utils';

/** Zusammengehörige Aktionen, z. B. Vorheriger/Nächster. */
export function ButtonGroup({ className, ...props }: React.ComponentProps<'div'>) {
  return <div role="group" className={cn('inline-flex items-center gap-0.5', className)} {...props} />;
}
