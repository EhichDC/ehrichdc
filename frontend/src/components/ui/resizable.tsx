import * as React from 'react';
import { GripVertical } from 'lucide-react';
import { Group, Panel, Separator } from 'react-resizable-panels';
import { cn } from '@/lib/utils';

export const ResizablePanelGroup = ({ className, ...props }: React.ComponentProps<typeof Group>) => (
  <Group className={cn('flex size-full', className)} {...props} />
);

export const ResizablePanel = Panel;

/** Ziehgriff wie bei shadcn: 1px-Linie (die Kante des Details), breitere unsichtbare Trefferfläche, Griff beim Überfahren. */
export function ResizableHandle({ className, ...props }: React.ComponentProps<typeof Separator>) {
  return (
    <Separator
      className={cn(
        'group relative z-[3] flex w-px shrink-0 cursor-col-resize items-center justify-center outline-none transition-colors',
        'after:absolute after:inset-y-0 after:left-1/2 after:w-3 after:-translate-x-1/2',
        'hover:bg-primary/40 focus-visible:bg-primary data-[separator=active]:bg-primary',
        className,
      )}
      {...props}
    >
      <span className="z-[1] grid h-6 w-3 place-items-center rounded-sm border border-border bg-background opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
        <GripVertical className="size-2.5 text-muted-foreground" />
      </span>
    </Separator>
  );
}
