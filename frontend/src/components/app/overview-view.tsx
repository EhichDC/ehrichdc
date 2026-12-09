import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { ArrowRight, CalendarClock, Inbox } from 'lucide-react';
import type { Appointment } from '@/api/dates';
import { Agenda } from '@/components/app/agenda';
import { PageHeader } from '@/components/app/page-header';
import { Avatar } from '@/components/edc/avatar';
import { PhaseChip, PhaseSwatch } from '@/components/edc/phase-chip';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { Skeleton } from '@/components/ui/skeleton';
import { formatDay, formatTime } from '@/lib/format';
import { phaseLabel } from '@/lib/phases';
import { cn } from '@/lib/utils';

/** Zähler in der Leiste „Heute“: jede Zahl führt in die passend gefilterte Liste. */
export interface TodayCount {
  key: string;
  label: string;
  value: number;
  to: string;
  /** Ocker: braucht Aufmerksamkeit (nur wenn > 0). */
  due?: boolean;
}

export interface WaitingContact {
  id: number;
  name: string;
  tel: string | null;
  city: string | null;
  /** Eingang der Anfrage bzw. letzte Aktivität (bei „Ohne nächsten Schritt“) */
  since: Date;
  confirmed: boolean;
  phase?: number;
  /** Letzte Notiz, kurz */
  note?: string;
}

/** Eine Stufe der Phasenleiste: wie viele Kontakte dort stehen und wie viele davon schon lange. */
export interface PhaseLoad {
  phase: number;
  count: number;
  /** Davon länger als `staleDays` in dieser Phase */
  stale?: number;
  to: string;
}

export interface WeekDay {
  date: Date;
  count: number;
  to: string;
}

export interface TrendFigure {
  label: string;
  value: string;
  /** z. B. „+12 %“ oder „−4 Pkt.“ */
  delta: string;
  dir: -1 | 0 | 1;
  /** Ist die Richtung gut? Steuert Grün/Rot. */
  good: boolean;
}

export interface AttentionItem {
  key: string;
  label: string;
  hint: string;
  count: number;
  to: string;
}

export interface ActivityEntry {
  key: string;
  at: Date;
  who: string;
  action: string;
  subject: string;
  to?: string;
}

export interface OverviewViewProps {
  name: string;
  now?: Date;
  /** Telefonservice/Admin arbeitet Rückrufe ab, Labore ihre Termine. */
  kind: 'staff' | 'lab';
  today: TodayCount[];
  /** Fällige Rückrufe bzw. Termine vor heute, älteste zuerst. */
  overdue: Appointment[];
  /** Heute und morgen */
  upcoming: Appointment[];
  datesTo?: string;
  waiting?: { items: WaitingContact[]; total: number; to: string };
  /** In Bearbeitung, aber kein Rückruf/Termin geplant; längste Stille zuerst. */
  stalled?: { items: WaitingContact[]; total: number; to: string };
  pipeline?: { items: PhaseLoad[]; staleDays: number };
  /** Nächste 7 Tage ab heute */
  week?: WeekDay[];
  unconfirmed?: { items: WaitingContact[]; total: number; to: string };
  trend?: { title: string; period: string; figures: TrendFigure[]; to?: string };
  attention?: AttentionItem[];
  activity?: { items: ActivityEntry[]; to: string };
  /** Termine laden noch (Agenda) */
  loading?: boolean;
  /** Listen und Zahlen laden noch: Platzhalter statt leerer Abschnitte */
  sectionsLoading?: boolean;
  /** Zusätzlicher Abschnitt am Ende der rechten Spalte (z. B. neueste Zahnärzte) */
  extra?: ReactNode;
  onOpen: (a: Pick<Appointment, 'kind' | 'contactId'>) => void;
}

const dateLong = new Intl.DateTimeFormat('de-DE', { weekday: 'long', day: 'numeric', month: 'long' });

function greeting(d: Date) {
  const h = d.getHours();
  return h < 11 ? 'Guten Morgen' : h < 18 ? 'Guten Tag' : 'Guten Abend';
}

const daysBetween = (a: Date, b: Date) => Math.max(0, Math.floor((b.getTime() - a.getTime()) / 86_400_000));
/** Dauer kurz: Tage, ab 60 Tagen Monate, ab einem Jahr Jahre (Altbestand liegt teils Jahre zurück). */
const span = (days: number, dative = false) => {
  const [n, one, many] =
    days >= 365 ? [Math.floor(days / 365), 'Jahr', dative ? 'Jahren' : 'Jahre'] : days >= 60 ? [Math.floor(days / 30), 'Monat', dative ? 'Monaten' : 'Monate'] : [days, 'Tag', dative ? 'Tagen' : 'Tage'];
  return `${n} ${n === 1 ? one : many}`;
};
const waitLabel = (days: number) => (days === 0 ? 'seit heute' : days === 1 ? 'seit gestern' : `seit ${span(days, true)}`);

/**
 * Übersicht: Was heute zu tun ist (Leiste „Heute“, „Jetzt dran“, „Warten am längsten“) und ob es läuft
 * (Vergleich mit dem Vorzeitraum). Reine Ansicht; die Seite liefert die Daten.
 */
export function OverviewView(p: OverviewViewProps) {
  const now = p.now ?? new Date();
  const staff = p.kind === 'staff';
  const noun = staff ? 'Rückrufe' : 'Termine';
  // Labore haben rechts nur den Trend: dort gleichen Phasenleiste und Warteliste die Spalten aus.
  const waiting = p.waiting && (
    <section aria-labelledby="ov-waiting">
      <SectionHead
        id="ov-waiting"
        title="Warten am längsten"
        hint="Neue Anfragen ohne Kontaktaufnahme, älteste zuerst"
        count={p.waiting.total}
        link={{ to: p.waiting.to, label: 'Alle neuen' }}
      />
      <ContactList items={p.waiting.items} now={now} empty="Keine offenen Anfragen. Alle neuen Kontakte sind in Bearbeitung." mode="wait" />
    </section>
  );
  const stalled = p.stalled && (
    <section aria-labelledby="ov-stalled">
      <SectionHead
        id="ov-stalled"
        title="Ohne nächsten Schritt"
        hint={`In Bearbeitung, aber kein ${staff ? 'Rückruf' : 'Termin'} geplant – längste Stille zuerst`}
        count={p.stalled.total}
        link={{ to: p.stalled.to, label: 'Alle' }}
      />
      <ContactList items={p.stalled.items} now={now} empty="Jeder Kontakt in Bearbeitung hat einen nächsten Schritt." mode="quiet" />
    </section>
  );
  const pipeline = p.pipeline && <Pipeline {...p.pipeline} />;
  return (
    <main className="min-w-0 flex-1 overflow-y-auto px-8 pb-12 pt-7">
      <PageHeader title={`${greeting(now)}, ${p.name.split(' ')[0]}`} description={dateLong.format(now)} />

      <nav aria-label="Heute" className="plate mt-6 grid grid-cols-2 gap-1 rounded-card p-1.5 md:grid-cols-4">
        {p.today.map((c) => {
          const due = c.due && c.value > 0;
          return (
            <Link
              key={c.key}
              to={c.to}
              className="group grid gap-0.5 rounded-[14px] px-4 py-3 outline-none transition-[background-color,box-shadow] hover:bg-[var(--plate-hi)] hover:shadow-[inset_0_1px_0_var(--rim-hi),0_0_0_1px_var(--plate-edge)] focus-visible:shadow-[0_0_0_2px_color-mix(in_oklab,var(--ring)_45%,transparent)]"
            >
              <span className={cn('num text-[26px] font-semibold leading-8 tracking-tight', due ? 'text-highlight-ink' : c.value === 0 ? 'text-muted-foreground' : 'text-foreground')}>
                {c.value}
              </span>
              <span className="flex items-center gap-1.5 text-[13px] text-muted-foreground group-hover:text-foreground">
                {due && <span className="size-1.5 rounded-full bg-highlight" aria-hidden />}
                {c.label}
                <ArrowRight className="size-3.5 -translate-x-1 opacity-0 transition-[opacity,translate] group-hover:translate-x-0 group-hover:opacity-100" aria-hidden />
              </span>
            </Link>
          );
        })}
      </nav>

      <div className="mt-10 grid items-start gap-x-8 gap-y-10 xl:grid-cols-[minmax(0,1.55fr)_minmax(320px,1fr)]">
        <div className="grid gap-10">
          {p.week && <Week days={p.week} now={now} noun={noun} />}

          <section aria-labelledby="ov-now">
            <SectionHead id="ov-now" title="Jetzt dran" link={p.datesTo ? { to: p.datesTo, label: `Alle ${noun}` } : undefined} />
            {p.overdue.length > 0 && <Overdue items={p.overdue} now={now} onOpen={p.onOpen} noun={noun} />}
            <div className={cn(p.overdue.length > 0 && 'mt-6')}>
              <Agenda
                items={p.upcoming}
                now={now}
                loading={p.loading}
                showBy={staff}
                onSelect={p.onOpen}
                empty={
                  <EmptyState icon={<CalendarClock />} title={`Keine ${noun} heute und morgen`}>
                    {staff ? 'Rückrufe legen Sie im Kontakt unter „Rückruf“ fest.' : 'Termine tragen Sie im Kontakt ein (Taste T).'}
                  </EmptyState>
                }
              />
            </div>
          </section>

          {p.sectionsLoading ? <SectionSkeleton /> : (
            <>
              {stalled}
              {staff && waiting}
            </>
          )}
        </div>

        <div className="grid gap-10">
          {p.sectionsLoading && <SectionSkeleton />}
          {staff && pipeline}

          {p.trend && (
            <section aria-labelledby="ov-trend">
              <SectionHead id="ov-trend" title={p.trend.title} hint={p.trend.period} link={p.trend.to ? { to: p.trend.to, label: 'Statistik' } : undefined} />
              <Card className="px-5 py-2">
                <dl>
                  {p.trend.figures.map((f) => (
                    <div key={f.label} className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-x-4 py-3 [&+&]:border-t [&+&]:border-[var(--plate-edge)]">
                      <dt className="text-muted-foreground">{f.label}</dt>
                      <dd className="num text-right text-[22px] font-semibold leading-7 tracking-tight">{f.value}</dd>
                      <dd
                        className={cn(
                          'num col-span-2 text-right text-[12px] font-medium',
                          f.dir === 0 ? 'text-muted-foreground' : f.good ? 'text-success-ink' : 'text-destructive',
                        )}
                      >
                        {f.dir === 1 ? '▲' : f.dir === -1 ? '▼' : '■'} {f.delta} ggü. Vorzeitraum
                      </dd>
                    </div>
                  ))}
                </dl>
              </Card>
            </section>
          )}

          {!staff && pipeline}
          {!staff && waiting}

          {p.unconfirmed && (
            <section aria-labelledby="ov-unconfirmed">
              <SectionHead
                id="ov-unconfirmed"
                title="Noch nicht bestätigt"
                hint="Anfrage per E-Mail noch nicht bestätigt"
                count={p.unconfirmed.total}
                link={{ to: p.unconfirmed.to, label: 'Alle' }}
              />
              <ContactList items={p.unconfirmed.items} now={now} empty="Alle Anfragen sind bestätigt." />
            </section>
          )}

          {p.attention && p.attention.length > 0 && (
            <section aria-labelledby="ov-attention">
              <SectionHead id="ov-attention" title="Braucht Aufmerksamkeit" />
              <Card className="p-1.5">
                <ul>
                  {p.attention.map((a) => (
                    <li key={a.key}>
                      <Link
                        to={a.to}
                        className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-[12px] px-3 py-2.5 outline-none transition-colors hover:bg-[var(--plate-hi)] focus-visible:shadow-[0_0_0_2px_color-mix(in_oklab,var(--ring)_45%,transparent)]"
                      >
                        <span className="min-w-0">
                          <b className="block font-medium">{a.label}</b>
                          <small className="block text-[13px] leading-[18px] text-muted-foreground">{a.hint}</small>
                        </span>
                        <Badge variant={a.count > 0 ? 'due' : 'neutral'} className="num">
                          {a.count}
                        </Badge>
                      </Link>
                    </li>
                  ))}
                </ul>
              </Card>
            </section>
          )}

          {p.activity && (
            <section aria-labelledby="ov-activity">
              <SectionHead id="ov-activity" title="Zuletzt passiert" link={{ to: p.activity.to, label: 'Protokoll' }} />
              <Card className="px-5 py-3">
                <ol className="grid gap-3">
                  {p.activity.items.map((e) => (
                    <li key={e.key} className="grid grid-cols-[48px_minmax(0,1fr)] gap-3 text-[13px] leading-[18px]">
                      <time className="num pt-px text-muted-foreground" dateTime={e.at.toISOString()}>
                        {formatTime(e.at)}
                      </time>
                      <span className="min-w-0">
                        <b className="font-medium">{e.action}</b>
                        <span className="block truncate text-muted-foreground">
                          {e.who} · {e.to ? <Link to={e.to} className="text-foreground underline-offset-2 hover:underline">{e.subject}</Link> : e.subject}
                        </span>
                      </span>
                    </li>
                  ))}
                </ol>
              </Card>
            </section>
          )}

          {p.extra}
        </div>
      </div>
    </main>
  );
}

function SectionSkeleton() {
  return (
    <div className="grid gap-3" aria-busy aria-label="Lädt">
      <Skeleton className="h-5 w-40" />
      <Card className="grid gap-2 p-3">
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} className="h-10" />
        ))}
      </Card>
    </div>
  );
}

function SectionHead({ id, title, hint, count, link }: { id: string; title: string; hint?: string; count?: number; link?: { to: string; label: string } }) {
  return (
    <div className="mb-3 flex items-end justify-between gap-4 px-1">
      <div className="min-w-0">
        <h2 id={id} className="flex items-baseline gap-2 text-[17px] font-semibold leading-6">
          {title}
          {count !== undefined && <span className="num text-[15px] font-medium text-muted-foreground">{count}</span>}
        </h2>
        {hint && <p className="text-[13px] leading-[18px] text-muted-foreground">{hint}</p>}
      </div>
      {link && (
        <Link to={link.to} className="inline-flex shrink-0 items-center gap-1 text-[13px] font-medium text-primary hover:underline">
          {link.label} <ArrowRight className="size-3.5" />
        </Link>
      )}
    </div>
  );
}

/** Überfällige Rückrufe/Termine: ockerfarben markiert, über der Tagesagenda. */
function Overdue({ items, now, noun, onOpen }: { items: Appointment[]; now: Date; noun: string; onOpen: OverviewViewProps['onOpen'] }) {
  return (
    <section aria-label={`Überfällige ${noun}`}>
      <h3 className="mb-2 flex items-baseline gap-2 px-1">
        <span className="text-[15px] font-semibold text-highlight-ink">Überfällig</span>
        <span className="num ml-auto text-[13px] text-muted-foreground">{items.length}</span>
      </h3>
      <Card className="p-1.5 shadow-[inset_0_0_0_1px_color-mix(in_oklab,var(--highlight)_30%,transparent)]">
        <ul>
          {items.map((a) => (
            <li key={a.key}>
              <button
                type="button"
                onClick={() => onOpen(a)}
                className="grid w-full cursor-pointer grid-cols-[88px_minmax(0,1fr)_auto] items-center gap-4 rounded-[14px] px-3 py-2.5 text-left outline-none transition-colors hover:bg-[var(--plate-hi)] focus-visible:shadow-[0_0_0_2px_color-mix(in_oklab,var(--ring)_45%,transparent)]"
              >
                <Badge variant="due" className="num justify-self-start">
                  {daysBetween(a.at, now) < 7 ? formatDay(a.at) : `${daysBetween(a.at, now)} Tage`}
                </Badge>
                <span className="flex min-w-0 items-center gap-3">
                  <Avatar name={a.name} />
                  <span className="min-w-0">
                    <b className="block truncate font-medium">{a.name}</b>
                    <small className="num block truncate text-[13px] leading-[18px] text-muted-foreground">
                      {[a.tel, a.city, a.text].filter(Boolean).join(' · ') || 'keine Telefonnummer'}
                    </small>
                  </span>
                </span>
                <PhaseChip phase={a.phase} />
              </button>
            </li>
          ))}
        </ul>
      </Card>
    </section>
  );
}

/** Kontaktliste mit Wartezeit (wait), Stille seit letzter Aktivität samt Phase (quiet) oder nur Eingang (plain). */
function ContactList({ items, now, empty, mode = 'plain' }: { items: WaitingContact[]; now: Date; empty: string; mode?: 'wait' | 'quiet' | 'plain' }) {
  if (!items.length) return <Card>{<EmptyState icon={<Inbox />} title={empty} illustration={false} />}</Card>;
  return (
    <Card className="p-1.5">
      <ul>
        {items.map((c) => {
          const days = daysBetween(c.since, now);
          return (
            <li key={c.id}>
              <Link
                to={`/kontakte/${c.id}`}
                className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-[14px] px-3 py-2.5 outline-none transition-colors hover:bg-[var(--plate-hi)] focus-visible:shadow-[0_0_0_2px_color-mix(in_oklab,var(--ring)_45%,transparent)]"
              >
                <span className="flex min-w-0 items-center gap-3">
                  <Avatar name={c.name} />
                  <span className="min-w-0">
                    <b className="block truncate font-medium">{c.name}</b>
                    <small className="num block truncate text-[13px] leading-[18px] text-muted-foreground">
                      {[c.tel, c.city, c.note].filter(Boolean).join(' · ') || 'keine Telefonnummer'}
                    </small>
                  </span>
                </span>
                <span className="flex items-center gap-2">
                  {mode === 'wait' && !c.confirmed && <Badge variant="outline">unbestätigt</Badge>}
                  {mode === 'quiet' && c.phase && <PhaseChip phase={c.phase} />}
                  {mode === 'wait' ? (
                    <Badge variant={days >= 3 ? 'due' : 'neutral'} className="num">
                      {waitLabel(days)}
                    </Badge>
                  ) : mode === 'quiet' ? (
                    <Badge variant={days >= 7 ? 'due' : 'neutral'} className="num min-w-[88px] justify-center">
                      {days === 0 ? 'heute aktiv' : `${span(days)} still`}
                    </Badge>
                  ) : (
                    <span className="num text-[13px] text-muted-foreground">{waitLabel(days)}</span>
                  )}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}

/**
 * Phasenleiste: ein Balken je Stufe, Länge = Anzahl. Der Anteil, der schon länger als `staleDays` dort liegt,
 * ist ockerfarben – so sieht man, wo sich Kontakte stauen, nicht nur wo viele sind.
 */
function Pipeline({ items, staleDays }: { items: PhaseLoad[]; staleDays: number }) {
  const max = Math.max(1, ...items.map((i) => i.count));
  const anyStale = items.some((i) => (i.stale ?? 0) > 0);
  return (
    <section aria-labelledby="ov-pipeline">
      <SectionHead id="ov-pipeline" title="Wo Kontakte stehen" hint="Offene Kontakte je Phase" />
      <Card className="p-1.5">
        <ul>
          {items.map((i) => {
            const stale = Math.min(i.stale ?? 0, i.count);
            return (
              <li key={i.phase}>
                <Link
                  to={i.to}
                  aria-label={`${phaseLabel(i.phase)}: ${i.count} Kontakte${stale ? `, davon ${stale} länger als ${staleDays} Tage` : ''}`}
                  className="grid min-h-11 grid-cols-[172px_minmax(0,1fr)_64px] items-center gap-3 rounded-[12px] px-3 py-1.5 outline-none transition-colors hover:bg-[var(--plate-hi)] focus-visible:shadow-[0_0_0_2px_color-mix(in_oklab,var(--ring)_45%,transparent)]"
                >
                  <span className="flex min-w-0 items-center gap-2 text-[13px]">
                    <PhaseSwatch phase={i.phase} />
                    <span className="truncate">{phaseLabel(i.phase)}</span>
                  </span>
                  <span className="flex h-2.5 gap-0.5" aria-hidden>
                    {i.count - stale > 0 && (
                      <i
                        className="h-full rounded-l-[4px] bg-[color-mix(in_oklab,var(--primary)_55%,transparent)] last:rounded-r-[4px]"
                        style={{ width: `${((i.count - stale) / max) * 100}%` }}
                      />
                    )}
                    {stale > 0 && (
                      <i className="h-full rounded-r-[4px] bg-highlight first:rounded-l-[4px]" style={{ width: `${(stale / max) * 100}%` }} />
                    )}
                  </span>
                  <span className="text-right leading-4">
                    <b className="num block text-[15px] font-semibold">{i.count}</b>
                    {stale > 0 && <small className="num block text-[11px] font-medium text-highlight-ink">{stale} lange</small>}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
        {anyStale && (
          <p className="flex items-center gap-4 px-3 pb-1.5 pt-2 text-[12px] text-muted-foreground">
            <span className="flex items-center gap-1.5">
              <i className="h-2 w-3 rounded-[3px] bg-[color-mix(in_oklab,var(--primary)_55%,transparent)]" aria-hidden />
              in Bewegung
            </span>
            <span className="flex items-center gap-1.5">
              <i className="h-2 w-3 rounded-[3px] bg-highlight" aria-hidden />
              länger als {staleDays} Tage in der Phase
            </span>
          </p>
        )}
      </Card>
    </section>
  );
}

const weekday = new Intl.DateTimeFormat('de-DE', { weekday: 'short' });

/** Nächste 7 Tage: Säule je Tag zeigt die Auslastung, Lücken und volle Tage fallen sofort auf. */
function Week({ days, now, noun }: { days: WeekDay[]; now: Date; noun: string }) {
  const max = Math.max(1, ...days.map((d) => d.count));
  const total = days.reduce((n, d) => n + d.count, 0);
  return (
    <section aria-labelledby="ov-week">
      <SectionHead id="ov-week" title="Nächste 7 Tage" hint={`${total} ${noun}`} />
      <Card className="grid grid-cols-7 gap-1 p-1.5">
        {days.map((d) => {
          const today = d.date.toDateString() === now.toDateString();
          const weekend = d.date.getDay() === 0 || d.date.getDay() === 6;
          return (
            <Link
              key={d.date.toISOString()}
              to={d.to}
              aria-current={today ? 'date' : undefined}
              aria-label={`${dateLong.format(d.date)}: ${d.count} ${noun}`}
              className={cn(
                'group flex flex-col items-center gap-2 rounded-[14px] px-1 pb-2.5 pt-2 outline-none transition-[background-color,box-shadow] hover:bg-[var(--plate-hi)] focus-visible:shadow-[0_0_0_2px_color-mix(in_oklab,var(--ring)_45%,transparent)]',
                today && 'bg-[var(--plate-hi)] shadow-[inset_0_1px_0_var(--rim-hi),0_0_0_1px_var(--plate-edge)]',
              )}
            >
              <span className={cn('text-[12px] leading-4', today ? 'font-semibold text-primary' : weekend ? 'text-muted-foreground/70' : 'text-muted-foreground')}>
                {today ? 'Heute' : weekday.format(d.date).replace('.', '')} <span className="num">{d.date.getDate()}.</span>
              </span>
              <span className="flex h-14 w-full flex-col items-center justify-end gap-1" aria-hidden>
                <span className={cn('num text-[13px] font-semibold leading-4', d.count === 0 && 'font-normal text-muted-foreground/60')}>
                  {d.count}
                </span>
                {d.count > 0 ? (
                  <i
                    className={cn('w-6 rounded-t-[4px]', today ? 'bg-primary' : 'bg-[color-mix(in_oklab,var(--primary)_45%,transparent)]')}
                    style={{ height: `${Math.max(8, (d.count / max) * 36)}px` }}
                  />
                ) : (
                  <i className="h-0.5 w-6 rounded-full bg-[var(--plate-edge)]" />
                )}
              </span>
            </Link>
          );
        })}
      </Card>
    </section>
  );
}
