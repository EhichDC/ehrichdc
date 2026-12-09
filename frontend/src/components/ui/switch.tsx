import * as React from 'react';
import { Switch as SwitchPrimitive } from 'radix-ui';
import { cn } from '@/lib/utils';

export function Switch({ className, ...props }: React.ComponentProps<typeof SwitchPrimitive.Root>) {
  return (
    <SwitchPrimitive.Root
      className={cn(
        'peer relative inline-flex h-[26px] w-[46px] shrink-0 cursor-pointer items-center rounded-full transition-[background] duration-200',
        'bg-[var(--control-well)] shadow-[inset_0_1px_2px_rgb(var(--shadow-tint)/0.08),0_0_0_1px_color-mix(in_oklab,var(--foreground)_22%,transparent)] dark:shadow-[inset_0_1px_2px_rgb(0_0_0/0.3),0_0_0_1px_rgb(255_255_255/0.2)]',
        'data-[state=checked]:bg-[var(--cta-from)] data-[state=checked]:shadow-[inset_0_1px_0_rgb(255_255_255/0.28),0_0_0_1px_var(--cta-from),0_6px_14px_-8px_color-mix(in_oklab,var(--cta-from)_80%,transparent)]',
        'disabled:cursor-not-allowed disabled:opacity-55',
        className,
      )}
      {...props}
    >
      <SwitchPrimitive.Thumb
        className={cn(
          'pointer-events-none block size-5 translate-x-[3px] rounded-full transition-transform duration-200 ease-[cubic-bezier(.2,.8,.2,1)]',
          'bg-white shadow-[0_1px_2px_rgb(var(--shadow-tint)/0.2),0_3px_8px_-2px_rgb(var(--shadow-tint)/0.25)]',
          'data-[state=checked]:translate-x-[23px]',
        )}
      />
    </SwitchPrimitive.Root>
  );
}
