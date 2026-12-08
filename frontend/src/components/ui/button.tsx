import * as React from 'react';
import { Slot } from 'radix-ui';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

export const buttonVariants = cva(
  'inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-[color,background-color,box-shadow,filter,translate,--sheen,--glass-a,--glass-b,--lift] disabled:pointer-events-none disabled:opacity-50 [&_svg]:size-4 [&_svg]:shrink-0 cursor-pointer',
  {
    variants: {
      variant: {
        default:
          'cta text-primary-foreground [&_kbd]:bg-white/20 [&_kbd]:text-current [&_kbd]:shadow-none',
        outline: 'glass-btn text-foreground',
        ghost: 'text-muted-foreground hover:bg-accent hover:text-accent-foreground',
        destructive:
          'bg-destructive bg-[linear-gradient(to_bottom,rgb(255_255_255/0.24),rgb(255_255_255/0.04)_48%,transparent_52%)] text-destructive-foreground shadow-[0_1px_2px_rgb(120_20_20/0.3),0_4px_12px_-4px_color-mix(in_oklab,var(--destructive)_45%,transparent),inset_0_0_0_1px_rgb(255_255_255/0.12)] hover:bg-[linear-gradient(to_bottom,rgb(255_255_255/0.34),rgb(255_255_255/0.06)_48%,transparent_52%)]',
      },
      size: {
        sm: 'h-8 px-3 text-[13px]',
        md: 'h-9 px-4',
        lg: 'h-10 px-6',
        icon: 'size-9',
        'icon-sm': 'size-8',
      },
    },
    defaultVariants: { variant: 'default', size: 'md' },
  },
);

export interface ButtonProps extends React.ComponentProps<'button'>, VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

export function Button({ className, variant, size, asChild = false, ...props }: ButtonProps) {
  const Comp = asChild ? Slot.Root : 'button';
  return <Comp data-slot="button" className={cn(buttonVariants({ variant, size }), className)} {...props} />;
}

/** Tastenkürzel im Button, z.B. <Kbd>A</Kbd> */
export function Kbd({ className, ...props }: React.ComponentProps<'kbd'>) {
  return (
    <kbd
      className={cn(
        'inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-sm px-[5px] font-sans text-[11px] font-medium leading-none text-muted-foreground bg-muted',
        className,
      )}
      {...props}
    />
  );
}
