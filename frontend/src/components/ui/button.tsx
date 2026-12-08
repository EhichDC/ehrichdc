import * as React from 'react';
import { Slot } from 'radix-ui';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

export const buttonVariants = cva(
  'inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium tracking-[-0.006em] transition-[transform,box-shadow,background,filter] duration-150 ease-[cubic-bezier(.2,.8,.2,1)] disabled:pointer-events-none disabled:opacity-55 [&_svg]:size-4 [&_svg]:shrink-0 cursor-pointer',
  {
    variants: {
      variant: {
        // Pill nur für die Hauptaktion: so liest sie sich wie der Button auf rainerehrich.de und hebt sich von allem anderen ab
        default:
          'cta rounded-full font-semibold text-primary-foreground hover:brightness-110 hover:-translate-y-px active:translate-y-0 [&_kbd]:bg-white/20 [&_kbd]:text-current [&_kbd]:shadow-[inset_0_0_0_1px_rgba(255,255,255,.2)]',
        outline: 'frost text-foreground hover:bg-[var(--surface-glass-hi)]',
        ghost: 'text-muted-foreground hover:bg-primary/8 hover:text-foreground',
        destructive:
          'bg-gradient-to-b from-[color-mix(in_oklab,var(--destructive)_85%,#fff)] to-destructive text-destructive-foreground shadow-[0_10px_24px_-8px_color-mix(in_oklab,var(--destructive)_60%,transparent),inset_0_1px_0_rgba(255,255,255,.3)] hover:brightness-106',
      },
      size: {
        sm: 'h-8 px-3 text-[13px]',
        md: 'h-9 px-4',
        lg: 'h-11 px-6 text-[15px]',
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
        'inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-[6px] px-[5px] font-sans text-[11px] font-medium leading-none text-muted-foreground bg-control shadow-[0_0_0_1px_var(--control-line)]',
        className,
      )}
      {...props}
    />
  );
}
