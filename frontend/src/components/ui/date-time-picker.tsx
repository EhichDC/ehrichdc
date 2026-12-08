import * as React from 'react';
import { CalendarDays, Clock, X } from 'lucide-react';
import type { DateRange } from 'react-day-picker';
import { Button } from './button';
import { Calendar } from './calendar';
import { Popover, PopoverContent, PopoverTrigger } from './popover';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './select';
import { cn } from '@/lib/utils';

const dateFmt = new Intl.DateTimeFormat('de-DE', { weekday: 'short', day: '2-digit', month: '2-digit', year: 'numeric' });
const shortFmt = new Intl.DateTimeFormat('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' });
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

const times = (from: string, to: string, step: number) => {
  const m = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
  const out: string[] = [];
  for (let x = m(from); x <= m(to); x += step) out.push(`${pad(Math.floor(x / 60))}:${pad(x % 60)}`);
  return out;
};
const TIMES = times('07:00', '19:00', 15);

/** `YYYY-MM-DD` ↔ Date (lokale Mitternacht), wie es native date-Felder liefern. */
export const isoDay = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const parseIsoDay = (s: string | null | undefined) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s ?? '');
  return m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : null;
};
const startOfDay = (d: Date) => {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
};

const triggerCls = (size: 'default' | 'sm', empty: boolean) =>
  cn(
    'well num inline-flex min-w-0 flex-1 cursor-pointer items-center gap-2 rounded-md px-3 text-left outline-none transition-shadow',
    'focus-visible:shadow-[0_0_0_1px_var(--ring),0_0_0_4px_color-mix(in_oklab,var(--ring)_18%,transparent)] data-[state=open]:shadow-[0_0_0_1px_var(--ring),0_0_0_4px_color-mix(in_oklab,var(--ring)_18%,transparent)] disabled:opacity-55',
    'aria-invalid:shadow-[0_0_0_1px_var(--destructive),0_0_0_4px_color-mix(in_oklab,var(--destructive)_12%,transparent)]',
    size === 'sm' ? 'h-8 text-[13px]' : 'h-9',
    empty && 'text-muted-foreground',
  );

/** Grenzen für den Kalender; `min`/`max` sind ganze Tage. */
const bounds = (min?: Date | null, max?: Date | null) => {
  const d = [min && { before: startOfDay(min) }, max && { after: startOfDay(max) }].filter(Boolean) as ({ before: Date } | { after: Date })[];
  return d.length ? d : undefined;
};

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
  /** Frühester und spätester wählbarer Tag. */
  min?: Date | null;
  max?: Date | null;
  /** Mit X zum Leeren (Standard). */
  clearable?: boolean;
  /** Ohne Wochentag, für schmale Felder. */
  compact?: boolean;
  size?: 'default' | 'sm';
  /** Monat und Jahr als Auswahl statt Blättern, z. B. für Geburtstage. */
  years?: [number, number];
  className?: string;
  id?: string;
  'aria-label'?: string;
  'aria-invalid'?: boolean;
  'aria-describedby'?: string;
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
  min,
  max,
  clearable = true,
  compact,
  size = 'default',
  years,
  className,
  id,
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
  const earliest = futureOnly ? new Date() : min;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <div className={cn('flex min-w-[220px] items-center gap-1', className)}>
        <PopoverTrigger asChild>
          <button type="button" id={id} disabled={disabled} {...aria} className={triggerCls(size, !value)}>
            <CalendarDays className="size-4 shrink-0 text-muted-foreground" />
            {value ? (
              <span className="truncate">
                {(compact ? shortFmt : dateFmt).format(value)}
                {withTime && <span className="text-muted-foreground"> · {timeFmt.format(value)} Uhr</span>}
              </span>
            ) : (
              <span className="truncate">{placeholder}</span>
            )}
          </button>
        </PopoverTrigger>
        {clearable && value && !disabled && (
          <Button variant="ghost" size="icon-sm" aria-label="Auswahl entfernen" onClick={() => onChange(null)}>
            <X />
          </Button>
        )}
      </div>
      <PopoverContent className="w-auto p-2">
        {quick.length > 0 && (
          <div className="flex max-w-[292px] flex-wrap gap-1.5 border-b border-[var(--plate-edge)] p-1.5 pb-3">
            {quick.map((q) => (
              <button
                key={q.label}
                type="button"
                onClick={() => pick(q.at())}
                className="glass-btn cursor-pointer rounded-full px-2.5 py-1 text-[12px] font-medium hover:text-primary-dark"
              >
                {q.label}
              </button>
            ))}
          </div>
        )}
        <Calendar
          mode="single"
          selected={value ?? undefined}
          defaultMonth={value ?? max ?? undefined}
          onSelect={setDay}
          disabled={bounds(earliest, max)}
          startMonth={earliest ?? undefined}
          endMonth={max ?? undefined}
          {...(years && { captionLayout: 'dropdown' as const, startMonth: new Date(years[0], 0), endMonth: new Date(years[1], 11) })}
        />
        {withTime && (
          <div className="border-t border-[var(--plate-edge)] px-2 pb-1 pt-2.5">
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

/** Nur Datum, Wert als `YYYY-MM-DD` (leer = keins), Grenzen ebenso. Für Formulare, die native date-Felder hatten. */
export function DateField({
  value,
  onChange,
  min,
  max,
  ...props
}: Omit<DateTimePickerProps, 'value' | 'onChange' | 'withTime' | 'min' | 'max' | 'quickDates'> & {
  value: string;
  onChange: (iso: string) => void;
  min?: string;
  max?: string;
}) {
  return (
    <DateTimePicker
      {...props}
      withTime={false}
      value={parseIsoDay(value)}
      onChange={(d) => onChange(d ? isoDay(d) : '')}
      min={parseIsoDay(min)}
      max={parseIsoDay(max)}
    />
  );
}

/**
 * Zeitraum in einem Kalender: erster Klick Beginn, zweiter Klick Ende. Werte als `YYYY-MM-DD`;
 * `to` darf leer bleiben (einzelner Tag).
 */
export function DateRangePicker({
  value,
  onChange,
  min,
  max,
  placeholder = 'Zeitraum wählen',
  size = 'default',
  clearable = true,
  disabled,
  className,
  id,
  ...aria
}: {
  value: { from: string; to: string };
  onChange: (v: { from: string; to: string }) => void;
  min?: string;
  max?: string;
  placeholder?: string;
  size?: 'default' | 'sm';
  clearable?: boolean;
  disabled?: boolean;
  className?: string;
  id?: string;
  'aria-label'?: string;
  'aria-invalid'?: boolean;
  'aria-describedby'?: string;
}) {
  const [open, setOpen] = React.useState(false);
  const from = parseIsoDay(value.from);
  const to = parseIsoDay(value.to);
  const selected: DateRange | undefined = from ? { from, to: to ?? undefined } : undefined;
  const label = from ? (to && value.to !== value.from ? `${shortFmt.format(from)} – ${shortFmt.format(to)}` : shortFmt.format(from)) : null;

  const select = (r: DateRange | undefined) => {
    const next = { from: r?.from ? isoDay(r.from) : '', to: r?.to ? isoDay(r.to) : '' };
    onChange(next);
    if (r?.from && r.to && next.from !== next.to) setOpen(false);
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <div className={cn('flex min-w-[240px] items-center gap-1', className)}>
        <PopoverTrigger asChild>
          <button type="button" id={id} disabled={disabled} {...aria} className={triggerCls(size, !label)}>
            <CalendarDays className="size-4 shrink-0 text-muted-foreground" />
            <span className="truncate">{label ?? placeholder}</span>
          </button>
        </PopoverTrigger>
        {clearable && from && !disabled && (
          <Button variant="ghost" size="icon-sm" aria-label="Zeitraum entfernen" onClick={() => onChange({ from: '', to: '' })}>
            <X />
          </Button>
        )}
      </div>
      <PopoverContent className="w-auto p-2">
        <Calendar
          mode="range"
          selected={selected}
          onSelect={select}
          defaultMonth={from ?? parseIsoDay(max) ?? undefined}
          numberOfMonths={2}
          disabled={bounds(parseIsoDay(min), parseIsoDay(max))}
          startMonth={parseIsoDay(min) ?? undefined}
          endMonth={parseIsoDay(max) ?? undefined}
        />
      </PopoverContent>
    </Popover>
  );
}

/** Uhrzeit im festen Raster als Auswahl (`HH:mm`), statt nativem time-Feld. */
export function TimeSelect({
  value,
  onChange,
  from = '06:00',
  to = '22:00',
  step = 15,
  size = 'default',
  className,
  id,
  ...aria
}: {
  value: string;
  onChange: (t: string) => void;
  from?: string;
  to?: string;
  step?: number;
  size?: 'default' | 'sm';
  className?: string;
  id?: string;
  'aria-label'?: string;
  'aria-invalid'?: boolean;
  'aria-describedby'?: string;
}) {
  const list = React.useMemo(() => {
    const l = times(from, to, step);
    return value && !l.includes(value) ? [...l, value].sort() : l;
  }, [from, to, step, value]);
  return (
    <Select value={value} onValueChange={onChange} id={id} aria-invalid={aria['aria-invalid']} aria-describedby={aria['aria-describedby']}>
      <SelectTrigger aria-label={aria['aria-label']} className={cn('num', size === 'sm' && 'h-8 text-[13px]', className)}>
        <span className="flex items-center gap-2">
          <Clock className="size-4 shrink-0 text-muted-foreground" />
          <SelectValue placeholder="--:--" />
        </span>
      </SelectTrigger>
      <SelectContent className="max-h-[min(280px,var(--radix-select-content-available-height))]">
        {list.map((t) => (
          <SelectItem key={t} value={t} className="num">
            {t}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
