import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { TriangleAlert } from 'lucide-react';
import { cn } from '@/lib/utils';

const alertVariants = cva('grid grid-cols-[auto_minmax(0,1fr)] items-start gap-x-3 gap-y-0.5 rounded-md px-4 py-3.5 [&>svg]:mt-0.5 [&>svg]:size-4', {
  variants: {
    variant: {
      info: 'bg-accent text-accent-foreground',
      due: 'bg-highlight-subtle text-highlight-ink',
      success: 'bg-success-subtle text-success-ink',
      destructive: 'bg-[color-mix(in_oklab,var(--destructive)_10%,var(--card))] text-destructive',
    },
  },
  defaultVariants: { variant: 'info' },
});

/** Hinweisbox. Ohne Symbol rückt der Text nach links. */
export function Alert({ className, variant, role = 'status', ...props }: React.ComponentProps<'div'> & VariantProps<typeof alertVariants>) {
  return <div role={role} className={cn(alertVariants({ variant }), '[&:not(:has(>svg))]:grid-cols-1', className)} {...props} />;
}
export function AlertTitle({ className, ...props }: React.ComponentProps<'p'>) {
  return <p className={cn('col-start-[-2] font-medium', className)} {...props} />;
}
export function AlertDescription({ className, ...props }: React.ComponentProps<'div'>) {
  return <div className={cn('col-start-[-2] text-[13px] leading-[18px] opacity-90', className)} {...props} />;
}

/** Liste oder Seite ließ sich nicht laden. `children` ist der Satz, z. B. „Kontakte konnten nicht geladen werden.“ */
export function LoadError({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <Alert variant="destructive" role="alert" className={className}>
      <TriangleAlert />
      <AlertTitle>{children}</AlertTitle>
      <AlertDescription>Bitte die Seite neu laden. Bleibt der Fehler, kurz im Team Bescheid geben.</AlertDescription>
    </Alert>
  );
}
