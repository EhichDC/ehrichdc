import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const badgeVariants = cva(
  'inline-flex h-6 items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 text-xs font-medium leading-4 num',
  {
    variants: {
      variant: {
        due: 'bg-highlight-subtle text-highlight-ink',
        ok: 'bg-success-subtle text-success-ink',
        neutral: 'bg-muted/85 text-muted-foreground',
        outline: 'bg-[var(--plate-hi)] shadow-[inset_0_1px_0_var(--rim-hi),0_0_0_1px_var(--plate-edge)] text-foreground',
      },
    },
    defaultVariants: { variant: 'neutral' },
  },
);

const dot: Record<string, string> = {
  due: 'bg-highlight shadow-[0_0_0_3px_color-mix(in_oklab,var(--highlight)_25%,transparent)]',
  ok: 'bg-success shadow-[0_0_0_3px_color-mix(in_oklab,var(--success)_25%,transparent)]',
};

export function Badge({
  className,
  variant,
  children,
  ...props
}: React.ComponentProps<'span'> & VariantProps<typeof badgeVariants>) {
  const d = variant ? dot[variant] : undefined;
  return (
    <span className={cn(badgeVariants({ variant }), className)} {...props}>
      {d && <span aria-hidden className={cn('size-1.5 rounded-full', d)} />}
      {children}
    </span>
  );
}
