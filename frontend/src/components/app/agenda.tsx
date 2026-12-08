import { Fragment } from 'react';
import type { Appointment } from '@/api/dates';
import { Avatar } from '@/components/edc/avatar';
import { PhaseChip } from '@/components/edc/phase-chip';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { formatDate, formatTime, isSameDay } from '@/lib/format';
import { dentistPhaseLabel } from '@/lib/phases';
import { cn } from '@/lib/utils';

const weekday = new Intl.DateTimeFormat('de-DE', { weekday: 'long' });
const dayMonth = new Intl.DateTimeFormat('de-DE', { day: 'numeric', month: 'long' });
const dayMonthYear = new Intl.DateTimeFormat('de-DE', { day: 'numeric', month: 'long', year: 'numeric' });
/** Jahr nur, wenn es nicht das aktuelle ist (vergangene Termine reichen Jahre zurück). */
const dateLabel = (d: Date) => (d.getFullYear() === new Date().getFullYear() ? dayMonth : dayMonthYear).format(d);

/** "Heute", "Morgen", "Gestern", sonst Wochentag. */
export function dayLabel(d: Date, now = new Date()) {
  const diff = Math.round((startOfDay(d).getTime() - startOfDay(now).getTime()) / 86_400_000);
  if (diff === 0) return 'Heute';
  if (diff === 1) return 'Morgen';
  if (diff === -1) return 'Gestern';
  return weekday.format(d);
}

export function startOfDay(d: Date) {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}

function groupByDay(items: Appointment[]) {
  const groups: { day: Date; items: Appointment[] }[] = [];
  for (const a of [...items].sort((x, y) => x.at.getTime() - y.at.getTime())) {
    const last = groups.at(-1);
    if (last && isSameDay(last.day, a.at)) last.items.push(a);
    else groups.push({ day: startOfDay(a.at), items: [a] });
  }
  return groups;
}

/**
 * Termine nach Tagen gruppiert. Am heutigen Tag trennt eine Linie Vergangenes von Kommendem,
 * vergangene Termine sind abgeblendet.
 */
export function Agenda({
  items,
  selectedId,
  onSelect,
  now = new Date(),
  showBy = true,
  loading,
  empty,
}: {
  items: Appointment[];
  /** Ausgewählter Patientenkontakt */
  selectedId?: number | null;
  onSelect: (a: Appointment) => void;
  now?: Date;
  /** Spalte „angelegt von“ (für Labore mit mehreren Nutzern und den Telefonservice). */
  showBy?: boolean;
  loading?: boolean;
  empty?: React.ReactNode;
}) {
  if (loading) {
    return (
      <Card className="grid gap-3 p-5" aria-busy>
        {Array.from({ length: 5 }, (_, i) => (
          <Skeleton key={i} className="h-12" />
        ))}
      </Card>
    );
  }
  if (!items.length) return <Card>{empty}</Card>;

  return (
    <div className="grid gap-5">
      {groupByDay(items).map(({ day, items: dayItems }) => {
        const today = isSameDay(day, now);
        const nowIndex = today ? dayItems.findIndex((a) => a.at.getTime() >= now.getTime()) : -1;
        return (
          <section key={day.getTime()} aria-label={`${dayLabel(day, now)}, ${formatDate(day)}`}>
            <h2 className="mb-2 flex items-baseline gap-2 px-1">
              <span className={cn('text-[15px] font-semibold', today && 'text-primary')}>{dayLabel(day, now)}</span>
              <span className="num text-[13px] text-muted-foreground">{dateLabel(day)}</span>
              <span className="num ml-auto text-[13px] text-muted-foreground">
                {dayItems.length} {dayItems.length === 1 ? 'Termin' : 'Termine'}
              </span>
            </h2>
            <Card className="overflow-hidden p-1.5">
              <ul role="list">
                {dayItems.map((a, i) => (
                  <Fragment key={a.key}>
                    {today && i === nowIndex && <NowLine now={now} />}
                    <Row a={a} past={a.at.getTime() < now.getTime()} selected={a.kind === 'contact' && selectedId === a.contactId} showBy={showBy} onSelect={onSelect} />
                  </Fragment>
                ))}
                {today && nowIndex === -1 && <NowLine now={now} />}
              </ul>
            </Card>
          </section>
        );
      })}
    </div>
  );
}

function NowLine({ now }: { now: Date }) {
  return (
    <li aria-hidden className="flex items-center gap-2 px-3 py-1">
      <span className="num text-[11px] font-semibold text-primary">{formatTime(now)}</span>
      <span className="h-px flex-1 bg-primary/50" />
    </li>
  );
}

function Row({ a, past, selected, showBy, onSelect }: { a: Appointment; past: boolean; selected: boolean; showBy: boolean; onSelect: (a: Appointment) => void }) {
  return (
    <li>
      <button
        type="button"
        onClick={() => onSelect(a)}
        aria-current={selected || undefined}
        className={cn(
          'grid w-full cursor-pointer grid-cols-[88px_minmax(0,1fr)_auto] items-center gap-4 rounded-[14px] px-3 py-2.5 text-left outline-none transition-colors',
          'hover:bg-primary/4 focus-visible:bg-primary/6 focus-visible:ring-2 focus-visible:ring-ring/50',
          selected && 'bg-primary/9 hover:bg-primary/9',
          past && 'text-muted-foreground',
        )}
      >
        <span className="num leading-5">
          <b className={cn('block text-[15px] font-semibold', !past && 'text-foreground')}>{formatTime(a.at)}</b>
          {a.until && a.until > a.at && <small className="text-[12px] text-muted-foreground">bis {formatTime(a.until)}</small>}
        </span>
        <span className="flex min-w-0 items-center gap-3">
          <Avatar name={a.name} className={cn(past && 'opacity-60')} />
          <span className="min-w-0">
            <b className={cn('block truncate font-medium', !past && 'text-foreground')}>{a.name}</b>
            <small className="num block truncate text-[13px] leading-[18px] text-muted-foreground">
              {[a.tel, a.city].filter(Boolean).join(' · ') || 'keine Telefonnummer'}
              {a.text && ` · ${a.text}`}
            </small>
          </span>
        </span>
        <span className="flex items-center gap-3">
          {showBy && a.by && <span className="hidden max-w-[16ch] truncate text-[13px] text-muted-foreground xl:inline">von {a.by}</span>}
          {a.kind === 'dentist' ? (
            <span className={cn('bg-[var(--plate-hi)] shadow-[inset_0_1px_0_var(--rim-hi),0_0_0_1px_var(--plate-edge)] inline-flex h-6 items-center whitespace-nowrap rounded-full px-2.5 text-xs font-medium', past && 'opacity-70')}>
              Zahnarzt · {dentistPhaseLabel(a.phase)}
            </span>
          ) : (
            <PhaseChip phase={a.phase} className={cn(past && 'opacity-70')} />
          )}
        </span>
      </button>
    </li>
  );
}
