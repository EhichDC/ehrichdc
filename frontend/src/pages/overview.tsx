import { useMemo } from 'react';
import { Link, useNavigate } from 'react-router';
import { ArrowRight, ArrowUpRight, Stethoscope } from 'lucide-react';
import { useAccess, useLatestDentists, useMyDates, useOverview } from '@/api/hooks';
import type { Overview, OverviewContact } from '@/api/overview';
import { ACTIVITY_LABEL } from '@/api/logs';
import { startOfDay } from '@/components/app/agenda';
import {
  OverviewView, type ActivityEntry, type OverviewViewProps, type TodayCount, type TrendFigure, type WaitingContact, type WeekDay,
} from '@/components/app/overview-view';
import { Avatar } from '@/components/edc/avatar';
import { DentistPhaseChip } from '@/components/edc/phase-chip';
import { Card } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { Skeleton } from '@/components/ui/skeleton';
import { parseDate } from '@/lib/format';
import { phaseLabel } from '@/lib/phases';
import type { NavItem } from '@/lib/access';

const DAY = 86_400_000;
/** So viele überfällige Rückrufe zeigt die Übersicht; der Rest steckt hinter „Alle Rückrufe“. */
const OVERDUE_MAX = 5;

/**
 * Übersicht: was heute dran ist, was stockt und wie die letzten 30 Tage liefen.
 * Rückrufe/Termine aus /api/mydates, alles andere aus /api/overview (Sichtbarkeit je Rolle regelt der Server).
 */
export function OverviewPage({ nav, name }: { nav: NavItem[]; name: string }) {
  const navigate = useNavigate();
  const access = useAccess()!;
  const staff = access.isAdmin || access.roles.has('user');
  const route = (id: string) => nav.find((i) => i.id === id);
  const showContacts = !!route('contacts');
  const showDentists = !!route('dentists');

  const dates = useMyDates(showDentists && !staff);
  const ov = useOverview(showContacts);
  const dentists = useLatestDentists(showDentists);

  const now = new Date();
  const { overdue, upcoming, todayCount, week } = useMemo(() => {
    const start = startOfDay(new Date()).getTime();
    const all = dates.data ?? [];
    // Rückrufe gibt es je Kontakt nur einmal; ein vergangener bei offenem Kontakt (Phase 1–4) ist überfällig.
    // Bei Laboren sind vergangene Termine stattgefundene Termine: dort zeigt „Ohne nächsten Schritt“, was offen ist.
    const overdue = staff ? all.filter((a) => a.at.getTime() < start && a.phase >= 1 && a.phase <= 4).reverse() : [];
    const upcoming = all.filter((a) => a.at.getTime() >= start && a.at.getTime() < start + 2 * DAY);
    const todayCount = upcoming.filter((a) => a.at.getTime() < start + DAY).length;
    const week: WeekDay[] = Array.from({ length: 7 }, (_, i) => {
      const from = start + i * DAY;
      return { date: new Date(from), count: all.filter((a) => a.at.getTime() >= from && a.at.getTime() < from + DAY).length, to: '/termine' };
    });
    return { overdue, upcoming, todayCount, week };
  }, [dates.data, staff]);

  const datesTo = route('dates')?.to ?? (staff ? '/termine' : undefined);
  const o = ov.data;

  const today: TodayCount[] = staff
    ? [
        { key: 'cb', label: 'Rückrufe heute', value: todayCount, to: '/termine' },
        { key: 'od', label: 'Überfällig', value: overdue.length, to: '/termine?ansicht=vergangen', due: true },
        { key: 'new', label: 'Neu seit gestern', value: o?.new_since_yesterday ?? 0, to: '/kontakte?phase=1' },
        { key: 'uc', label: 'Unbestätigt', value: o?.unconfirmed?.total ?? 0, to: '/kontakte?status=unconfirmed' },
      ]
    : [
        { key: 'dt', label: 'Termine heute', value: todayCount, to: datesTo ?? '/termine' },
        { key: 'ns', label: 'Ohne nächsten Schritt', value: o?.stalled.total ?? 0, to: '/kontakte?schritt=ohne', due: true },
        { key: 'new', label: 'Neue Kontakte (7 Tage)', value: o?.new_7_days ?? 0, to: '/kontakte?phase=1' },
        { key: 'ip', label: 'In Betreuung', value: o?.pipeline.find((p) => p.phase === 4)?.count ?? 0, to: '/kontakte?phase=4' },
      ];

  const props: OverviewViewProps = {
    name,
    now,
    kind: staff ? 'staff' : 'lab',
    // Ohne Kontaktzugriff (reine Zahnarzt-Labore) nur Termine
    today: showContacts ? today : today.filter((c) => c.key === 'cb' || c.key === 'dt'),
    overdue: overdue.slice(0, OVERDUE_MAX),
    upcoming,
    datesTo,
    loading: dates.isLoading,
    sectionsLoading: showContacts && ov.isLoading,
    week: staff ? undefined : week,
    onOpen: (a) => navigate(a.kind === 'contact' ? `/kontakte/${a.contactId}` : `/zahnaerzte/${a.contactId}`),
    extra: showDentists ? <LatestDentists data={dentists.data} loading={dentists.isLoading} link={route('dentists')} /> : undefined,
  };

  if (o && showContacts) {
    props.pipeline = {
      staleDays: o.stale_days,
      items: o.pipeline.map((p) => ({ ...p, to: `/kontakte?phase=${p.phase}` })),
    };
    props.stalled = { items: o.stalled.items.map(contact), total: o.stalled.total, to: '/kontakte?schritt=ohne' };
    props.waiting = { items: o.waiting.items.map(contact), total: o.waiting.total, to: '/kontakte?phase=1&sort=patients.created_at.asc' };
    if (o.unconfirmed) props.unconfirmed = { items: o.unconfirmed.items.map(contact), total: o.unconfirmed.total, to: '/kontakte?status=unconfirmed' };
    props.trend = {
      title: staff ? 'Letzte 30 Tage' : 'Ihr Labor',
      period: staff ? 'Vergleich mit den 30 Tagen davor' : 'Letzte 30 Tage, Vergleich mit den 30 Tagen davor',
      to: route('stats')?.to ?? route('dentistStats')?.to,
      figures: trendFigures(o.trend),
    };
    if (o.attention) {
      props.attention = [
        { key: 'queue', label: 'Verwaltungsschleife', hint: 'Kontakte, die auf die Verwaltung warten', count: o.attention.queued, to: '/kontakte?schleife=1' },
        { key: 'nolab', label: 'Ohne Labor', hint: 'Kein Labor zugeordnet', count: o.attention.no_lab, to: '/kontakte?labor=ohne' },
        { key: 'docs', label: 'Neue Dokumente', hint: 'In den letzten 7 Tagen hochgeladen', count: o.attention.new_documents, to: '/kontakte?dokumente=1' },
      ];
    }
    if (o.activity) props.activity = { to: route('logs')?.to ?? '/protokoll', items: o.activity.map(activity).filter((e): e is ActivityEntry => !!e) };
  }

  return <OverviewView {...props} />;
}

function contact(c: OverviewContact): WaitingContact {
  return {
    id: c.id,
    name: c.name ?? 'Ohne Namen',
    tel: c.tel,
    city: c.city,
    since: parseDate(c.since) ?? new Date(),
    confirmed: c.confirmed,
    phase: c.phase,
    note: c.note ?? undefined,
  };
}

const pct = new Intl.NumberFormat('de-DE', { maximumFractionDigits: 0 });
const signed = (n: number, unit = '') => (n === 0 ? `±0${unit}` : `${n > 0 ? '+' : '−'}${pct.format(Math.abs(n))}${unit}`);
const dir = (n: number) => (n > 0 ? 1 : n < 0 ? -1 : 0) as TrendFigure['dir'];

/** Neue Kontakte (relativ, ohne Vorwert absolut), Anteil „Termin oder weiter“ (Prozentpunkte), Aufträge (absolut). */
function trendFigures({ current: c, previous: p }: Overview['trend']): TrendFigure[] {
  const newDelta = p.new ? ((c.new - p.new) / p.new) * 100 : c.new - p.new;
  const booked = Math.round(c.booked * 100);
  const bookedDelta = booked - Math.round(p.booked * 100);
  return [
    { label: 'Neue Kontakte', value: String(c.new), delta: signed(Math.round(newDelta), p.new ? ' %' : ''), dir: dir(newDelta), good: newDelta >= 0 },
    { label: 'Termin vereinbart oder weiter', value: `${booked} %`, delta: signed(bookedDelta, ' Pkt.'), dir: dir(bookedDelta), good: bookedDelta >= 0 },
    { label: 'Auftrag erhalten', value: String(c.orders), delta: signed(c.orders - p.orders), dir: dir(c.orders - p.orders), good: c.orders >= p.orders },
  ];
}

function activity(a: NonNullable<Overview['activity']>[number]): ActivityEntry | null {
  const at = parseDate(a.at);
  if (!at) return null;
  const label = ACTIVITY_LABEL[a.action] ?? a.action;
  const patient = a.type === 'Patient';
  return {
    key: String(a.id),
    at,
    who: a.causer || 'System',
    action: a.action === 'phase_switched' && a.phase ? `${label}: ${phaseLabel(Number(a.phase))}` : label,
    subject: a.subject ?? (patient ? `Kontakt ${a.subject_id ?? ''}`.trim() : 'Labor'),
    to: a.subject_id ? (patient ? `/kontakte/${a.subject_id}` : `/labore/${a.subject_id}`) : undefined,
  };
}

/** Zuletzt hinzugefügte Zahnärzte (Admin und Zahnarzt-Labore), wie in der bisherigen Übersicht. */
function LatestDentists({ data, loading, link }: { data: ReturnType<typeof useLatestDentists>['data']; loading: boolean; link?: NavItem }) {
  return (
    <section aria-labelledby="ov-dentists">
      <div className="mb-3 flex items-end justify-between gap-4 px-1">
        <h2 id="ov-dentists" className="text-[17px] font-semibold leading-6">
          Zuletzt hinzugefügte Zahnärzte
        </h2>
        {link?.to ? (
          <Link to={link.to} className="inline-flex shrink-0 items-center gap-1 text-[13px] font-medium text-primary hover:underline">
            Alle Zahnärzte <ArrowRight className="size-3.5" />
          </Link>
        ) : link?.href ? (
          // noch im bisherigen CRM
          <a href={link.href} className="inline-flex shrink-0 items-center gap-1 text-[13px] font-medium text-primary hover:underline">
            Alle Zahnärzte <ArrowUpRight className="size-3.5" />
          </a>
        ) : null}
      </div>
      <Card className="p-1.5">
        {loading ? (
          <div className="grid gap-2 p-2" aria-busy>
            {Array.from({ length: 4 }, (_, i) => (
              <Skeleton key={i} className="h-11" />
            ))}
          </div>
        ) : !data?.length ? (
          <EmptyState icon={<Stethoscope />} title="Noch keine Zahnärzte" illustration={false} />
        ) : (
          <ul>
            {data.map((d) => {
              const practice = d.dentistmeta?.praxisname?.trim() || d.dentistmeta?.name?.trim() || 'Ohne Namen';
              return (
                <li key={d.id}>
                  <Link
                    to={`/zahnaerzte/${d.id}`}
                    className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-[14px] px-3 py-2.5 outline-none transition-colors hover:bg-[var(--plate-hi)] focus-visible:shadow-[0_0_0_2px_color-mix(in_oklab,var(--ring)_45%,transparent)]"
                  >
                    <span className="flex min-w-0 items-center gap-3">
                      <Avatar name={practice} />
                      <span className="min-w-0">
                        <b className="block truncate font-medium">{practice}</b>
                        <small className="block truncate text-[13px] leading-[18px] text-muted-foreground">
                          {[d.dentistmeta?.praxisname && d.dentistmeta?.name, d.dentistmeta?.city].filter(Boolean).join(' · ') || '–'}
                        </small>
                      </span>
                    </span>
                    <DentistPhaseChip phase={d.phase} />
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </Card>
    </section>
  );
}
