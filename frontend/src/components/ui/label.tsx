import * as React from 'react';
import { Label as LabelPrimitive } from 'radix-ui';
import { cn } from '@/lib/utils';

export function Label({ className, ...props }: React.ComponentProps<typeof LabelPrimitive.Root>) {
  return <LabelPrimitive.Root className={cn('mb-1.5 block text-[13px] font-medium leading-[18px]', className)} {...props} />;
}

export function FieldHint({ className, error, ...props }: React.ComponentProps<'p'> & { error?: boolean }) {
  return (
    <p
      className={cn('mt-1.5 text-[13px] leading-[18px]', error ? 'text-destructive' : 'text-muted-foreground', className)}
      {...props}
    />
  );
}
