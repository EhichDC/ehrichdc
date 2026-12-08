import * as React from 'react';
import { AlertDialog as A } from 'radix-ui';
import { Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from './button';

/**
 * Rückfrage vor Aktionen mit Folgen (löschen, archivieren, Mail auslösen).
 * Der Text sagt konkret, was passiert. Primäraktion rechts, Abbrechen hat den Fokus.
 */
export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  children,
  confirmLabel,
  destructive,
  pending,
  confirmDisabled,
  onConfirm,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  children: React.ReactNode;
  confirmLabel: string;
  destructive?: boolean;
  pending?: boolean;
  /** Bestätigen erst möglich, wenn z.B. ein Name eingetippt wurde */
  confirmDisabled?: boolean;
  onConfirm: () => void;
}) {
  return (
    <A.Root open={open} onOpenChange={onOpenChange}>
      <A.Portal>
        <A.Overlay className="fixed inset-0 z-50 bg-scrim backdrop-blur-[2px] data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=closed]:animate-out data-[state=closed]:fade-out-0" />
        <A.Content
          className={cn(
            'sheet-glass [--sheet-bg:var(--surface-modal)] shadow-float fixed left-1/2 top-1/2 z-50 w-[min(440px,calc(100vw-32px))] -translate-x-1/2 -translate-y-1/2 rounded-2xl p-6 outline-none',
            'data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95 data-[state=closed]:animate-out data-[state=closed]:fade-out-0',
          )}
        >
          <A.Title className="font-display text-xl font-semibold leading-7 tracking-[-0.01em]">{title}</A.Title>
          <A.Description asChild>
            <div className="mt-2 text-muted-foreground [&_b]:font-medium [&_b]:text-foreground [&_p+p]:mt-2">{children}</div>
          </A.Description>
          <div className="mt-6 flex justify-end gap-2">
            <A.Cancel asChild>
              <Button variant="outline">Abbrechen</Button>
            </A.Cancel>
            <Button
              variant={destructive ? 'destructive' : 'default'}
              disabled={pending || confirmDisabled}
              onClick={(e) => {
                e.preventDefault();
                onConfirm();
              }}
            >
              {pending && <Loader2 className="animate-spin" />}
              {confirmLabel}
            </Button>
          </div>
        </A.Content>
      </A.Portal>
    </A.Root>
  );
}
