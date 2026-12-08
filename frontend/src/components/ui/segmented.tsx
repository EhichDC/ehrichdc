import * as React from 'react';
import { RadioGroup as R } from 'radix-ui';
import { cn } from '@/lib/utils';

export interface SegmentOption<V extends string> {
  value: V;
  label: string;
}

/** Kleine Auswahl mit 2–4 Optionen (z.B. Ja / Nein / k.A.). Tastatur: Pfeiltasten. */
export function Segmented<V extends string>({
  options,
  value,
  onChange,
  className,
  ...props
}: {
  options: SegmentOption<V>[];
  value: V | null | undefined;
  onChange: (v: V) => void;
  className?: string;
} & Omit<React.ComponentProps<typeof R.Root>, 'value' | 'onValueChange' | 'defaultValue' | 'onChange'>) {
  return (
    <R.Root
      value={value ?? ''}
      onValueChange={(v) => onChange(v as V)}
      orientation="horizontal"
      className={cn('inline-flex h-8 items-center gap-0.5 rounded-lg bg-muted p-[3px]', className)}
      {...props}
    >
      {options.map((o) => (
        <R.Item
          key={o.value}
          value={o.value}
          className={cn(
            'h-full cursor-pointer rounded-[6px] px-2.5 text-[13px] font-medium text-muted-foreground outline-none transition-[background,color,box-shadow]',
            'hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50',
            'data-[state=checked]:bg-background data-[state=checked]:text-foreground data-[state=checked]:shadow-xs dark:data-[state=checked]:bg-[color-mix(in_oklab,var(--foreground)_8%,var(--muted))]',
          )}
        >
          {o.label}
        </R.Item>
      ))}
    </R.Root>
  );
}
