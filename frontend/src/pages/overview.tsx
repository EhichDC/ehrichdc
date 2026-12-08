import { useMemo } from 'react';
import { Link, useNavigate } from 'react-router';
import { ArrowRight, ArrowUpRight, CalendarClock, Stethoscope, Users } from 'lucide-react';
import { useAccess, useContacts, useLatestDentists, useMyDates, usePhaseCounts } from '@/api/hooks';
import type { ContactFilters } from '@/api/types';
import { Agenda, startOfDay } from '@/components/app/agenda';
import { PageHeader } from '@/components/app/page-header';
import { Avatar } from '@/components/edc/avatar';
import { PhaseChip } from '@/components/edc/phase-chip';
import { PhaseRing } from '@/components/edc/phase-ring';
import { Card } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { Skeleton } from '@/components/ui/skeleton';
import { formatDate, parseDate } from '@/lib/format';
import type { NavItem } from '@/lib/access';
import { dentistPhaseLabel } from '@/lib/phases';

const ALL: Omit<ContactFilters, 'phase'> = { search: '', status: 'reset', lab: 'reset', queued: 'reset', documents: 'reset' };
const today = new Intl.DateTimeFormat('de-DE', { weekday: 'long', day: 'numeric', month: 'long' });

function greeting(d = new Date()) {
  const h = d.getHours();
  return h < 11 ? 'Guten Morgen' : h < 18 ? 'Guten Tag' : 'Guten Abend';
}

/**
 * Übersicht: was heute ansteht und wo die Kontakte stehen.
 * Wie im Bestand mit Terminen für heute und morgen (bei Zahnarzt-Laboren inkl. Zahnarzt-Terminen)
 * und den zuletzt angelegten Zahnärzten.
 */
export function OverviewPage({ nav, name }: { nav: NavItem[]; name: string }) {
  const navigate = useNavigate();
  const access = useAccess()!;
  const staff = access.isAdmin || access.roles.has('user');
  const has = (id: string) => nav.some((i) => i.id === id);
  const route = (id: string) => nav.find((i) => i.id === id);
  const showContacts = has('contacts');
  const showDentists = has('dentists');

  const counts = usePhaseCounts(ALL);
  const dates = useMyDates(showDentists && !staff);
  const latest = useContacts({ ...ALL, phase: null, page: 1, perPage: 6, sort: { name: 'patients.created_at', dir: 'desc' } });
  const dentists = useLatestDentists(showDentists);

  const soon = useMemo(() => {
    const start = startOfDay(new Date()).getTime();
    const end = start + 2 * 86_400_000;
    return (dates.data ?? []).filter((a) => a.at.getTime() >= start && a.at.getTime() < end);
  }, [dates.data]);

  const datesLink = route('dates');
  const dentistsLink = route('dentists');

  const openAppointment = (a: { kind: string; contactId: number }) => {
    if (a.kind === 'contact') navigate(`/kontakte/${a.contactId}`);
    else window.location.href = `/app/zahnaerzte/${a.contactId}`;
  };

  return (
    <main className="min-w-0 flex-1 overflow-y-auto px-8 pb-10 pt-7">
      <PageHeader title={`${greeting()}, ${name.split(' ')[0]}`} description={today.format(new Date())} />

      {showContacts && (
        <section aria-label="Kontakte nach Phase" className="mt-6">
          <PhaseRing value={null} counts={counts} onChange={(p) => navigate(p ? `/kontakte?phase=${p}` : '/kontakte')} />
        </section>
      )}

      <div className="mt-6 grid items-start gap-6 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <section aria-labelledby="ov-dates">
          <div className="mb-3 flex items-baseline justify-between">
            <h2 id="ov-dates" className="text-[17px] font-semibold">
              {staff ? 'Rückrufe heute und morgen' : 'Termine heute und morgen'}
            </h2>
            {datesLink?.to && (
              <Link to={datesLink.to} className="inline-flex items-center gap-1 text-[13px] font-medium text-primary hover:underline">
                Alle {staff ? 'Rückrufe' : 'Termine'} <ArrowRight className="size-3.5" />
              </Link>
            )}
          </div>
          <Agenda
            items={soon}
            loading={dates.isLoading}
            onSelect={openAppointment}
            empty={
              <EmptyState icon={<CalendarClock />} title={staff ? 'Keine Rückrufe heute und morgen' : 'Keine Termine heute und morgen'}>
                {staff ? 'Rückrufe legen Sie im Kontakt unter „Rückruf“ fest.' : 'Termine tragen Sie im Kontakt ein (Taste T).'}
              </EmptyState>
            }
          />
        </section>

        <div className="grid gap-6">
          {showContacts && (
            <section aria-labelledby="ov-latest">
              <div className="mb-3 flex items-baseline justify-between">
                <h2 id="ov-latest" className="text-[17px] font-semibold">
                  Neueste Kontakte
                </h2>
                <Link to="/kontakte" className="inline-flex items-center gap-1 text-[13px] font-medium text-primary hover:underline">
                  Alle Kontakte <ArrowRight className="size-3.5" />
                </Link>
              </div>
              <Card className="p-1.5">
                {latest.isLoading ? (
                  <ListSkeleton />
                ) : !latest.data?.data.data.length ? (
                  <EmptyState icon={<Users />} title="Noch keine Kontakte" />
                ) : (
                  <ul>
                    {latest.data.data.data.map((c) => {
                      const nm = c.patientmeta?.name?.trim() || 'Ohne Namen';
                      const d = parseDate(c.created_at);
                      return (
                        <li key={c.id}>
                          <Link
                            to={`/kontakte/${c.id}`}
                            className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-[14px] px-3 py-2.5 outline-none hover:bg-primary/4 focus-visible:ring-2 focus-visible:ring-ring/50"
                          >
                            <span className="flex min-w-0 items-center gap-3">
                              <Avatar name={nm} />
                              <span className="min-w-0">
                                <b className="block truncate font-medium">{nm}</b>
                                <small className="num block truncate text-[13px] text-muted-foreground">
                                  {[c.patientmeta?.city, d && `seit ${formatDate(d)}`].filter(Boolean).join(' · ')}
                                </small>
                              </span>
                            </span>
                            <PhaseChip phase={c.phase} />
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </Card>
            </section>
          )}

          {showDentists && (
            <section aria-labelledby="ov-dentists">
              <div className="mb-3 flex items-baseline justify-between">
                <h2 id="ov-dentists" className="text-[17px] font-semibold">
                  Zuletzt hinzugefügte Zahnärzte
                </h2>
                {dentistsLink && (
                  <a
                    href={dentistsLink.to ?? dentistsLink.href}
                    className="inline-flex items-center gap-1 text-[13px] font-medium text-primary hover:underline"
                  >
                    Alle Zahnärzte {dentistsLink.to ? <ArrowRight className="size-3.5" /> : <ArrowUpRight className="size-3.5" />}
                  </a>
                )}
              </div>
              <Card className="p-1.5">
                {dentists.isLoading ? (
                  <ListSkeleton />
                ) : !dentists.data?.length ? (
                  <EmptyState icon={<Stethoscope />} title="Noch keine Zahnärzte" />
                ) : (
                  <ul>
                    {dentists.data.map((d) => {
                      const practice = d.dentistmeta?.praxisname?.trim() || d.dentistmeta?.name?.trim() || 'Ohne Namen';
                      return (
                        <li key={d.id}>
                          <a
                            href={`/app/zahnaerzte/${d.id}`}
                            className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-[14px] px-3 py-2.5 outline-none hover:bg-primary/4 focus-visible:ring-2 focus-visible:ring-ring/50"
                          >
                            <span className="flex min-w-0 items-center gap-3">
                              <Avatar name={practice} />
                              <span className="min-w-0">
                                <b className="block truncate font-medium">{practice}</b>
                                <small className="block truncate text-[13px] text-muted-foreground">
                                  {[d.dentistmeta?.praxisname && d.dentistmeta?.name, d.dentistmeta?.city].filter(Boolean).join(' · ') || '–'}
                                </small>
                              </span>
                            </span>
                            <span className="frost inline-flex h-6 items-center rounded-full px-2.5 text-xs font-medium">{dentistPhaseLabel(d.phase)}</span>
                          </a>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </Card>
            </section>
          )}
        </div>
      </div>
    </main>
  );
}

function ListSkeleton() {
  return (
    <div className="grid gap-2 p-2" aria-busy>
      {Array.from({ length: 4 }, (_, i) => (
        <Skeleton key={i} className="h-11" />
      ))}
    </div>
  );
}
