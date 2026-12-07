import * as React from 'react';
import { Tabs as TabsPrimitive } from 'radix-ui';
import { cn } from '@/lib/utils';

export const Tabs = TabsPrimitive.Root;

/** Segment-Umschalter im Milchglas. Für Phasen gibt es den Zahnfarbring. */
export function TabsList({ className, ...props }: React.ComponentProps<typeof TabsPrimitive.List>) {
  return <TabsPrimitive.List className={cn('frost inline-flex h-9 items-center gap-0.5 rounded-md p-[3px]', className)} {...props} />;
}

export function TabsTrigger({ className, ...props }: React.ComponentProps<typeof TabsPrimitive.Trigger>) {
  return (
    <TabsPrimitive.Trigger
      className={cn(
        'inline-flex h-full cursor-pointer items-center gap-1.5 rounded-[6px] px-3 text-[13px] font-medium text-muted-foreground outline-none transition-[background,color,box-shadow]',
        'hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50',
        'data-[state=active]:bg-[var(--surface-glass-hi)] data-[state=active]:text-foreground data-[state=active]:shadow-[var(--shadow-xs),0_0_0_1px_var(--control-line)]',
        '[&_svg]:size-4',
        className,
      )}
      {...props}
    />
  );
}

export function TabsContent({ className, ...props }: React.ComponentProps<typeof TabsPrimitive.Content>) {
  return <TabsPrimitive.Content className={cn('outline-none', className)} {...props} />;
}
