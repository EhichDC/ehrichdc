import * as React from 'react';
import { Switch as SwitchPrimitive } from 'radix-ui';
import { cn } from '@/lib/utils';

export function Switch({ className, ...props }: React.ComponentProps<typeof SwitchPrimitive.Root>) {
  return (
    <SwitchPrimitive.Root
      className={cn(
        'peer relative inline-flex h-[26px] w-[46px] shrink-0 cursor-pointer items-center rounded-full transition-[background] duration-200',
        'bg-control shadow-[0_0_0_1px_var(--control-line),inset_0_1px_3px_rgba(17,86,103,.14)]',
        'data-[state=checked]:bg-gradient-to-b data-[state=checked]:from-primary-hi data-[state=checked]:to-primary data-[state=checked]:shadow-primary',
        'disabled:cursor-not-allowed disabled:opacity-55',
        className,
      )}
      {...props}
    >
      <SwitchPrimitive.Thumb
        className={cn(
          'pointer-events-none block size-5 translate-x-[3px] rounded-full transition-transform duration-200 ease-[cubic-bezier(.2,.8,.2,1)]',
          'bg-[radial-gradient(circle_at_35%_30%,#fff,#e9f1f4)] shadow-[0_2px_5px_rgba(17,86,103,.25)]',
          'data-[state=checked]:translate-x-[23px] data-[state=checked]:bg-[radial-gradient(circle_at_35%_30%,#f2fbfd,#9fd8e6_70%)] data-[state=checked]:shadow-[0_0_0_1px_rgba(255,255,255,.6),0_0_12px_2px_rgba(159,216,230,.75)]',
        )}
      />
    </SwitchPrimitive.Root>
  );
}
