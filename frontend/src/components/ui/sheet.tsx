import * as React from 'react';
import { Dialog as DialogPrimitive } from 'radix-ui';
import { X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { ignoreToastClicks } from './toaster';
import { Button } from './button';

/** Seitenpanel von rechts für längere Formulare (Kontakt bearbeiten, Nutzer anlegen …). */
export const Sheet = DialogPrimitive.Root;
export const SheetTrigger = DialogPrimitive.Trigger;
export const SheetClose = DialogPrimitive.Close;

export function SheetContent({
  className,
  children,
  title,
  description,
  footer,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Content> & {
  title: React.ReactNode;
  description?: React.ReactNode;
  footer?: React.ReactNode;
}) {
  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-scrim data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=closed]:animate-out data-[state=closed]:fade-out-0" />
      <DialogPrimitive.Content
        className={cn(
          'sheet-glass shadow-float fixed inset-y-2 right-2 z-50 flex w-[min(560px,calc(100vw-16px))] flex-col rounded-sheet outline-none',
          'data-[state=open]:animate-in data-[state=open]:slide-in-from-right-8 data-[state=open]:fade-in-0 data-[state=closed]:animate-out data-[state=closed]:slide-out-to-right-8 data-[state=closed]:fade-out-0',
          className,
        )}
        {...props}
        onPointerDownOutside={(e) => {
          ignoreToastClicks(e);
          props.onPointerDownOutside?.(e);
        }}
      >
        <div className="shrink-0 px-6 pb-4 pt-5 pr-14">
          <DialogPrimitive.Title className="text-lg font-semibold leading-6 tracking-[-0.015em]">{title}</DialogPrimitive.Title>
          {description ? (
            <DialogPrimitive.Description className="mt-1 text-muted-foreground">{description}</DialogPrimitive.Description>
          ) : (
            <DialogPrimitive.Description className="sr-only">{title}</DialogPrimitive.Description>
          )}
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-6 py-5">{children}</div>
        {footer && <div data-dock-bottom className="flex shrink-0 justify-end gap-2 px-6 py-4">{footer}</div>}
        <DialogPrimitive.Close asChild>
          <Button variant="ghost" size="icon-sm" className="absolute right-4 top-4" aria-label="Schließen">
            <X />
          </Button>
        </DialogPrimitive.Close>
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  );
}
