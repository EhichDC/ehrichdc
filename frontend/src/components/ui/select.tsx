import * as React from 'react';
import { Select as SelectPrimitive } from 'radix-ui';
import { Check, ChevronDown } from 'lucide-react';
import { cn } from '@/lib/utils';

type FieldProps = { id?: string; 'aria-invalid'?: boolean; 'aria-describedby'?: string };
const FieldContext = React.createContext<FieldProps>({});

/**
 * Wie Radix-Select, nimmt aber `id` und ARIA-Attribute von `FormField` an und gibt sie an den
 * Trigger weiter. Sonst landen sie auf der Root, und das Label zeigt ins Leere.
 */
export function Select({ id, 'aria-invalid': invalid, 'aria-describedby': describedBy, ...props }: React.ComponentProps<typeof SelectPrimitive.Root> & FieldProps) {
  const field = React.useMemo(() => ({ id, 'aria-invalid': invalid, 'aria-describedby': describedBy }), [id, invalid, describedBy]);
  return (
    <FieldContext.Provider value={field}>
      <SelectPrimitive.Root {...props} />
    </FieldContext.Provider>
  );
}
export const SelectValue = SelectPrimitive.Value;
export const SelectGroup = SelectPrimitive.Group;

/** look="glass": Glasfeld für Werkzeugleisten (Filter, Pro Seite), rund; active hebt den gesetzten Filter hervor. */
export function SelectTrigger({
  className,
  children,
  look = 'field',
  active,
  ...props
}: React.ComponentProps<typeof SelectPrimitive.Trigger> & { look?: 'field' | 'glass'; active?: boolean }) {
  const field = React.useContext(FieldContext);
  return (
    <SelectPrimitive.Trigger
      id={field.id}
      aria-invalid={field['aria-invalid']}
      aria-describedby={field['aria-describedby']}
      className={cn(
        look === 'glass' ? 'glass-field rounded-full' : 'well rounded-md',
        'flex h-9 w-full cursor-pointer items-center justify-between gap-2 px-3 text-sm outline-none transition-[box-shadow,background-color]',
        'focus-visible:shadow-[0_0_0_1px_color-mix(in_oklab,var(--ring)_55%,transparent),0_0_0_4px_color-mix(in_oklab,var(--ring)_14%,transparent)] data-[state=open]:shadow-[0_0_0_1px_color-mix(in_oklab,var(--ring)_55%,transparent),0_0_0_4px_color-mix(in_oklab,var(--ring)_14%,transparent)]',
        'disabled:cursor-not-allowed disabled:opacity-60 data-[placeholder]:text-muted-foreground [&>span]:flex [&>span]:items-center [&>span]:gap-2 [&>span]:truncate',
        className,
      )}
      data-active={active || undefined}
      {...props}
    >
      {children}
      <SelectPrimitive.Icon asChild>
        <ChevronDown className="size-4 text-muted-foreground" />
      </SelectPrimitive.Icon>
    </SelectPrimitive.Trigger>
  );
}

export function SelectContent({
  className,
  children,
  position = 'popper',
  ...props
}: React.ComponentProps<typeof SelectPrimitive.Content>) {
  return (
    <SelectPrimitive.Portal>
      <SelectPrimitive.Content
        position={position}
        sideOffset={8}
        className={cn(
          'glass shadow-float relative z-50 min-w-[var(--radix-select-trigger-width)] overflow-hidden rounded-xl p-1.5',
          'data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95 data-[state=closed]:animate-out data-[state=closed]:fade-out-0',
          className,
        )}
        {...props}
      >
        <SelectPrimitive.Viewport>{children}</SelectPrimitive.Viewport>
      </SelectPrimitive.Content>
    </SelectPrimitive.Portal>
  );
}

export function SelectItem({ className, children, ...props }: React.ComponentProps<typeof SelectPrimitive.Item>) {
  return (
    <SelectPrimitive.Item
      className={cn(
        'relative flex h-[34px] cursor-pointer select-none items-center gap-2.5 rounded-sm pl-2.5 pr-8 text-sm font-[450] outline-none',
        'data-[highlighted]:bg-primary/10 data-[disabled]:pointer-events-none data-[disabled]:opacity-50',
        className,
      )}
      {...props}
    >
      <SelectPrimitive.ItemText>{children}</SelectPrimitive.ItemText>
      <SelectPrimitive.ItemIndicator className="absolute right-2.5 text-primary-dark">
        <Check className="size-4" />
      </SelectPrimitive.ItemIndicator>
    </SelectPrimitive.Item>
  );
}
