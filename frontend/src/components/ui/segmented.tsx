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
      className={cn('seg-track inline-flex h-8 items-center gap-0.5 rounded-lg p-[3px]', className)}
      {...props}
    >
      {options.map((o) => (
        <R.Item
          key={o.value}
          value={o.value}
          className={cn(
            'h-full cursor-pointer rounded-[6px] px-2.5 text-[13px] font-medium text-muted-foreground outline-none transition-[background,color,box-shadow]',
            'seg-thumb hover:text-foreground',
          )}
        >
          {o.label}
        </R.Item>
      ))}
    </R.Root>
  );
}
