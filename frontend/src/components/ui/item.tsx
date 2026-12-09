import * as React from 'react';
import { cn } from '@/lib/utils';

/** Listeneintrag: Medium (Symbol, Checkbox) links, Inhalt, Aktionen rechts. Medium sitzt auf der ersten Textzeile. */
export function Item({ className, ...props }: React.ComponentProps<'div'>) {
  return <div data-slot="item" className={cn('group/item flex items-start gap-3 py-2', className)} {...props} />;
}
export function ItemMedia({ className, ...props }: React.ComponentProps<'div'>) {
  return <div className={cn('flex h-5 shrink-0 items-center text-muted-foreground [&_svg]:size-4', className)} {...props} />;
}
export function ItemContent({ className, ...props }: React.ComponentProps<'div'>) {
  return <div className={cn('min-w-0 flex-1', className)} {...props} />;
}
export function ItemTitle({ className, ...props }: React.ComponentProps<'div'>) {
  return <div className={cn('font-medium leading-5', className)} {...props} />;
}
export function ItemDescription({ className, ...props }: React.ComponentProps<'p'>) {
  return <p className={cn('mt-0.5 text-[13px] leading-[18px] text-muted-foreground', className)} {...props} />;
}
export function ItemActions({ className, ...props }: React.ComponentProps<'div'>) {
  return <div className={cn('-my-1.5 flex shrink-0 items-center', className)} {...props} />;
}
