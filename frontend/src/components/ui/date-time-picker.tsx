import * as React from 'react';
import { CalendarDays, X } from 'lucide-react';
import { Button } from './button';
import { Calendar } from './calendar';
import { Popover, PopoverContent, PopoverTrigger } from './popover';
import { cn } from '@/lib/utils';

const dateFmt = new Intl.DateTimeFormat('de-DE', { weekday: 'short', day: '2-digit', month: '2-digit', year: 'numeric' });
const timeFmt = new Intl.DateTimeFormat('de-DE', { hour: '2-digit', minute: '2-digit' });
const pad = (n: number) => String(n).padStart(2, '0');

export interface QuickDate {
  label: string;
  at: () => Date;
}

const at = (days: number, h: number, m = 0) => () => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  d.setHours(h, m, 0, 0);
  return d;
};
const nextMonday = (h: number) => () => {
  const d = new Date();
  d.setDate(d.getDate() + ((8 - d.getDay()) % 7 || 7));
  d.setHours(h, 0, 0, 0);
  return d;
};

/** Schnellwahl für Rückrufe: unter Zeitdruck schneller als jeder Kalender. „Heute 16:00“ entfällt, sobald es zu spät ist. */
export function defaultQuickDates(now = new Date()): QuickDate[] {
  return [
    ...(now.getHours() < 15 ? [{ label: 'Heute 16:00', at: at(0, 16) }] : []),
    { label: 'Morgen 9:00', at: at(1, 9) },
    { label: 'Morgen 14:00', at: at(1, 14) },
    { label: 'In 2 Tagen', at: at(2, 9) },
    { label: 'Nächste Woche', at: nextMonday(9) },
  ];
}

const TIMES = Array.from({ length: (19 - 7) * 4 + 1 }, (_, i) => {
  const mins = 7 * 60 + i * 15;
  return `${pad(Math.floor(mins / 60))}:${pad(mins % 60)}`;
});

export interface DateTimePickerProps {
  value: Date | null;
  onChange: (d: Date | null) => void;
  /** false = nur Datum */
  withTime?: boolean;
  quickDates?: QuickDate[];
  placeholder?: string;
  disabled?: boolean;
  /** Ohne Datum in der Vergangenheit, z. B. für Rückrufe. */
  futureOnly?: boolean;
  className?: string;
  'aria-label'?: string;
}

/**
 * Datum (und Uhrzeit) im Popover: Schnellwahl oben, Kalender darunter, Uhrzeit im 15-Minuten-Raster.
 * Ersetzt die nativen date/datetime-local-Felder, die je Browser anders aussehen.
 */
export function DateTimePicker({
  value,
  onChange,
  withTime = true,
  quickDates,
  placeholder = withTime ? 'Datum und Uhrzeit wählen' : 'Datum wählen',
  disabled,
  futureOnly,
  className,
  ...aria
}: DateTimePickerProps) {
  const [open, setOpen] = React.useState(false);
  const quick = quickDates ?? (withTime ? defaultQuickDates() : []);
  const time = value ? `${pad(value.getHours())}:${pad(value.getMinutes())}` : '09:00';

  const pick = (d: Date) => {
    onChange(d);
    setOpen(false);
  };
  const setDay = (day: Date | undefined) => {
    if (!day) return;
    const [h, m] = time.split(':').map(Number);
    const d = new Date(day);
    d.setHours(withTime ? h! : 0, withTime ? m! : 0, 0, 0);
    onChange(d);
    if (!withTime) setOpen(false);
  };
  const setTime = (t: string) => {
    const [h, m] = t.split(':').map(Number);
    const d = new Date(value ?? new Date());
    d.setHours(h!, m!, 0, 0);
    onChange(d);
  };
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <div className={cn('flex items-center gap-1', className)}>
        <PopoverTrigger asChild>
          <button
            type="button"
            disabled={disabled}
            aria-label={aria['aria-label']}
            className={cn(
              'frost num inline-flex h-9 min-w-[220px] cursor-pointer items-center gap-2 rounded-md px-3 text-left outline-none transition-shadow',
              'focus-visible:shadow-[0_0_0_1px_var(--ring),0_0_0_4px_color-mix(in_oklab,var(--ring)_18%,transparent)] disabled:opacity-55',
              !value && 'text-muted-foreground',
            )}
          >
            <CalendarDays className="size-4 shrink-0 text-muted-foreground" />
            {value ? (
              <span>
                {dateFmt.format(value)}
                {withTime && <span className="text-muted-foreground"> · {timeFmt.format(value)} Uhr</span>}
              </span>
            ) : (
              placeholder
            )}
          </button>
        </PopoverTrigger>
        {value && !disabled && (
          <Button variant="ghost" size="icon-sm" aria-label="Auswahl entfernen" onClick={() => onChange(null)}>
            <X />
          </Button>
        )}
      </div>
      <PopoverContent className="w-auto p-2">
        {quick.length > 0 && (
          <div className="flex max-w-[292px] flex-wrap gap-1.5 border-b border-border/70 p-1.5 pb-3">
            {quick.map((q) => (
              <button
                key={q.label}
                type="button"
                onClick={() => pick(q.at())}
                className="frost cursor-pointer rounded-full px-2.5 py-1 text-[12px] font-medium hover:text-primary-dark"
              >
                {q.label}
              </button>
            ))}
          </div>
        )}
        <Calendar
          mode="single"
          selected={value ?? undefined}
          defaultMonth={value ?? undefined}
          onSelect={setDay}
          disabled={futureOnly ? { before: today } : undefined}
        />
        {withTime && (
          <div className="border-t border-border/70 px-2 pb-1 pt-2.5">
            <span className="mb-1.5 block text-[12px] font-medium text-muted-foreground">Uhrzeit</span>
            <div className="grid max-h-[124px] grid-cols-4 gap-1 overflow-y-auto pr-1">
              {TIMES.map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTime(t)}
                  aria-pressed={t === time && !!value}
                  className={cn(
                    'num cursor-pointer rounded-md py-1 text-[12px] hover:bg-primary/10',
                    t === time && value && 'bg-primary text-primary-foreground hover:bg-primary',
                  )}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
}
