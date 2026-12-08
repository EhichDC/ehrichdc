import * as React from 'react';
import { Command } from 'cmdk';
import { Check, ChevronsUpDown, Loader2, Search } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Popover, PopoverContent, PopoverTrigger } from './popover';

export interface ComboboxOption {
  value: string;
  label: string;
  /** Zweite Zeile, z.B. PLZ und Ort eines Labors. */
  hint?: string;
}

/**
 * Auswahl mit Suche, für lange Listen (Labore, Nutzer, Länder).
 * Mit `onSearch` sucht der Server, sonst filtert cmdk lokal.
 */
export function Combobox({
  options,
  value,
  onChange,
  placeholder = 'Auswählen',
  searchPlaceholder = 'Suchen …',
  emptyText = 'Nichts gefunden.',
  loading,
  onSearch,
  disabled,
  id,
  className,
  look = 'field',
  active,
  'aria-invalid': ariaInvalid,
  'aria-describedby': ariaDescribedby,
}: {
  options: ComboboxOption[];
  value: string | null;
  onChange: (value: string | null) => void;
  placeholder?: string;
  searchPlaceholder?: string;
  emptyText?: string;
  loading?: boolean;
  onSearch?: (q: string) => void;
  disabled?: boolean;
  id?: string;
  className?: string;
  'aria-invalid'?: boolean;
  'aria-describedby'?: string;
  /** "glass": Glasfeld für Werkzeugleisten */
  look?: 'field' | 'glass';
  active?: boolean;
}) {
  const [open, setOpen] = React.useState(false);
  const selected = options.find((o) => o.value === value);
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          id={id}
          type="button"
          role="combobox"
          aria-expanded={open}
          aria-invalid={ariaInvalid}
          aria-describedby={ariaDescribedby}
          disabled={disabled}
          data-active={active || undefined}
          className={cn(
            look === 'glass' ? 'glass-field rounded-full' : 'well rounded-md',
            'flex h-9 w-full cursor-pointer items-center justify-between gap-2 px-3 text-left text-sm outline-none transition-[box-shadow,background-color] disabled:opacity-60',
            'focus-visible:shadow-[0_0_0_1px_color-mix(in_oklab,var(--ring)_55%,transparent),0_0_0_4px_color-mix(in_oklab,var(--ring)_14%,transparent)] data-[state=open]:shadow-[0_0_0_1px_color-mix(in_oklab,var(--ring)_55%,transparent),0_0_0_4px_color-mix(in_oklab,var(--ring)_14%,transparent)]',
            'aria-invalid:shadow-[0_0_0_1px_var(--destructive),0_0_0_5px_color-mix(in_oklab,var(--destructive)_12%,transparent)]',
            className,
          )}
        >
          <span className={cn('truncate', !selected && 'text-muted-foreground')}>{selected?.label ?? placeholder}</span>
          <ChevronsUpDown className="size-4 shrink-0 text-muted-foreground" />
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-[max(var(--radix-popover-trigger-width),280px)] p-0">
        <Command shouldFilter={!onSearch} loop className="flex max-h-[min(360px,var(--radix-popover-content-available-height))] flex-col">
          <div className="flex h-11 shrink-0 items-center gap-2 border-b border-[var(--plate-edge)] px-3">
            <Search className="size-4 text-muted-foreground" />
            <Command.Input
              placeholder={searchPlaceholder}
              onValueChange={onSearch}
              className="h-full min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
            />
            {loading && <Loader2 className="size-4 animate-spin text-muted-foreground" />}
          </div>
          <Command.List className="min-h-0 overflow-y-auto p-1.5">
            <Command.Empty className="px-2.5 py-6 text-center text-muted-foreground">{loading ? 'Sucht …' : emptyText}</Command.Empty>
            {options.map((o) => (
              <Command.Item
                key={o.value}
                value={`${o.label} ${o.hint ?? ''} ${o.value}`}
                onSelect={() => {
                  onChange(o.value === value ? null : o.value);
                  setOpen(false);
                }}
                className="relative flex min-h-[34px] cursor-pointer select-none flex-col justify-center rounded-sm py-1.5 pl-2.5 pr-8 text-sm outline-none data-[selected=true]:bg-primary/10"
              >
                <span className="truncate font-[450]">{o.label}</span>
                {o.hint && <span className="truncate text-xs text-muted-foreground">{o.hint}</span>}
                {o.value === value && <Check className="absolute right-2.5 top-1/2 size-4 -translate-y-1/2 text-primary-dark" />}
              </Command.Item>
            ))}
          </Command.List>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
