import * as React from 'react';
import { Checkbox as CheckboxPrimitive } from 'radix-ui';
import { Check, Minus } from 'lucide-react';
import { cn } from '@/lib/utils';

export function Checkbox({ className, ...props }: React.ComponentProps<typeof CheckboxPrimitive.Root>) {
  return (
    <CheckboxPrimitive.Root
      className={cn(
        'peer grid size-[18px] shrink-0 cursor-pointer place-items-center rounded-[6px] bg-[var(--card)] shadow-[inset_0_1px_2px_rgb(var(--shadow-tint)/0.08),0_0_0_1px_color-mix(in_oklab,var(--foreground)_26%,transparent)] outline-none transition-[background,box-shadow] dark:bg-white/6 dark:shadow-[0_0_0_1px_rgb(255_255_255/0.22)]',
        'focus-visible:shadow-[0_0_0_1px_var(--ring),0_0_0_4px_color-mix(in_oklab,var(--ring)_18%,transparent)]',
        'data-[state=checked]:bg-gradient-to-b data-[state=checked]:from-primary-hi data-[state=checked]:to-primary data-[state=checked]:text-primary-foreground data-[state=checked]:shadow-[0_0_0_1px_var(--primary)]',
        'data-[state=indeterminate]:bg-primary data-[state=indeterminate]:text-primary-foreground disabled:opacity-55',
        className,
      )}
      {...props}
    >
      <CheckboxPrimitive.Indicator>
        {props.checked === 'indeterminate' ? <Minus className="size-3.5" strokeWidth={3} /> : <Check className="size-3.5" strokeWidth={3} />}
      </CheckboxPrimitive.Indicator>
    </CheckboxPrimitive.Root>
  );
}
