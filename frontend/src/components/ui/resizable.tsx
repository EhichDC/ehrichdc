import * as React from 'react';
import { Group, Panel, Separator } from 'react-resizable-panels';
import { cn } from '@/lib/utils';

export const ResizablePanelGroup = ({ className, ...props }: React.ComponentProps<typeof Group>) => (
  <Group className={cn('flex size-full', className)} {...props} />
);

export const ResizablePanel = Panel;

/** Ziehgriff: unsichtbar, bis man ihn berührt; dann eine Petrol-Linie mit Griff. */
export function ResizableHandle({ className, ...props }: React.ComponentProps<typeof Separator>) {
  return (
    <Separator
      className={cn(
        'group relative flex w-3 shrink-0 cursor-col-resize items-center justify-center outline-none',
        'before:absolute before:inset-y-6 before:left-1/2 before:w-px before:-translate-x-1/2 before:rounded-full before:bg-transparent before:transition-colors',
        'hover:before:bg-primary/35 focus-visible:before:bg-primary data-[separator=active]:before:bg-primary',
        className,
      )}
      {...props}
    >
      <span className="frost z-[1] h-8 w-1.5 rounded-full opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100" />
    </Separator>
  );
}
