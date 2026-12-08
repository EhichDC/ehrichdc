import { useMemo, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router';
import { CalendarCheck2, CalendarClock, Loader2, Search } from 'lucide-react';
import { useAccess, useDentistDates, useMyDates } from '@/api/hooks';
import { Agenda, startOfDay } from '@/components/app/agenda';
import { ContactDetail } from '@/components/app/contact-detail';
import { DentistDetail } from '@/components/app/dentist-detail';
import { PageHeader } from '@/components/app/page-header';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { InputGroup } from '@/components/ui/input';
import { Pagination } from '@/components/ui/pagination';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { isSameDay } from '@/lib/format';

const PAST_PAGE = 50;

/**
 * Termine: Labore sehen ihre Labortermine, Admin/Telefonservice die Rückrufe.
 * Ein Klick öffnet den Kontakt rechts daneben, ohne die Liste zu verlassen.
 */
export function DatesPage({ kind = 'contact' }: { kind?: 'contact' | 'dentist' }) {
  const navigate = useNavigate();
  const { id } = useParams();
  const selectedId = id ? Number(id) : null;
  const [params, setParams] = useSearchParams();
  const access = useAccess()!;
  const dentist = kind === 'dentist';
  const staff = !dentist && (access.isAdmin || access.roles.has('user'));
  const contactDates = useMyDates(false, !dentist);
  const dentistDates = useDentistDates(dentist);
  const { data, isLoading, isFetching, isError, refetch } = dentist ? dentistDates : contactDates;
  const base = dentist ? '/zahnarzt-termine' : '/termine';

  const view = params.get('ansicht') === 'vergangen' ? 'past' : 'upcoming';
  const page = Number(params.get('seite')) || 1;
  const [query, setQuery] = useState('');

  const set = (patch: Record<string, string | null>) =>
    setParams((p) => {
      const n = new URLSearchParams(p);
      for (const [k, v] of Object.entries(patch)) (v === null ? n.delete(k) : n.set(k, v));
      return n;
    });

  const now = new Date();
  const { upcoming, past, today } = useMemo(() => {
    const q = query.trim().toLowerCase();
    const all = (data ?? []).filter(
      (a) => !q || a.name.toLowerCase().includes(q) || (a.tel ?? '').replace(/\D/g, '').includes(q.replace(/\D/g, '') || '\u0000') || (a.city ?? '').toLowerCase().includes(q),
    );
    const start = startOfDay(new Date()).getTime();
    return {
      upcoming: all.filter((a) => a.at.getTime() >= start),
      past: all.filter((a) => a.at.getTime() < start).reverse(),
      today: all.filter((a) => isSameDay(a.at, new Date())).length,
    };
  }, [data, query]);

  const lastPage = Math.max(1, Math.ceil(past.length / PAST_PAGE));
  const pastPage = past.slice((Math.min(page, lastPage) - 1) * PAST_PAGE, Math.min(page, lastPage) * PAST_PAGE);

  const open = (cid: number) => navigate({ pathname: `${base}/${cid}`, search: params.toString() });
  const close = () => navigate({ pathname: base, search: params.toString() });

  const noun = staff ? 'Rückruf' : 'Termin';
  const title = dentist ? 'Zahnarzt-Termine' : staff ? 'Rückrufe' : 'Termine';
  const description = isLoading
    ? 'Lädt …'
    : `${today} heute · ${upcoming.length} anstehend${query ? ` für „${query.trim()}“` : ''}`;

  return (
    <div className="flex min-w-0 flex-1">
      <main className="min-w-0 flex-1 overflow-y-auto px-8 pt-7">
        <PageHeader
          title={title}
          description={
            <>
              {description}
              {isFetching && !isLoading && <Loader2 className="ml-2 inline size-3.5 animate-spin align-[-2px]" />}
            </>
          }
          actions={
            <InputGroup
              look="glass"
              icon={<Search />}
              placeholder="Name, Ort oder Telefon"
              aria-label={`${title} durchsuchen`}
              value={query}
              className="w-[300px]"
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => e.key === 'Escape' && setQuery('')}
            />
          }
        />

        <Tabs value={view} onValueChange={(v) => set({ ansicht: v === 'past' ? 'vergangen' : null, seite: null })} className="mt-6">
          <TabsList aria-label="Zeitraum">
            <TabsTrigger value="upcoming">
              <CalendarClock /> Anstehend <span className="num text-muted-foreground">{isLoading ? '' : upcoming.length}</span>
            </TabsTrigger>
            <TabsTrigger value="past">
              <CalendarCheck2 /> Vergangen <span className="num text-muted-foreground">{isLoading ? '' : past.length}</span>
            </TabsTrigger>
          </TabsList>
        </Tabs>

        <div className="mt-5 pb-8">
          {isError ? (
            <EmptyState
              title={`${title} konnten nicht geladen werden`}
              action={
                <Button variant="outline" onClick={() => refetch()}>
                  Erneut versuchen
                </Button>
              }
            />
          ) : (
            <Agenda
              items={view === 'upcoming' ? upcoming : pastPage}
              selectedId={selectedId}
              onSelect={(a) => open(a.contactId)}
              now={now}
              loading={isLoading}
              showBy
              empty={
                query ? (
                  <EmptyState icon={<Search />} title="Nichts gefunden">
                    Kein {noun} passt zu „{query.trim()}“.
                  </EmptyState>
                ) : view === 'upcoming' ? (
                  <EmptyState icon={<CalendarClock />} title={`Keine anstehenden ${title}`}>
                    {dentist
                      ? 'Termine tragen Sie beim Zahnarzt ein: Zahnarzt öffnen und „Termin eintragen“ wählen (Taste T).'
                      : staff
                        ? 'Rückrufe legen Sie im Kontakt unter „Rückruf“ fest.'
                        : 'Termine tragen Sie im Kontakt ein: Kontakt öffnen und „Termin eintragen“ wählen (Taste T).'}
                  </EmptyState>
                ) : (
                  <EmptyState icon={<CalendarCheck2 />} title={`Noch keine vergangenen ${title}`} />
                )
              }
            />
          )}
        </div>

        {view === 'past' && past.length > PAST_PAGE && (
          <Pagination
            sticky
            page={Math.min(page, lastPage)}
            lastPage={lastPage}
            total={past.length}
            from={(Math.min(page, lastPage) - 1) * PAST_PAGE + 1}
            to={Math.min(Math.min(page, lastPage) * PAST_PAGE, past.length)}
            onPage={(p) => set({ seite: p === 1 ? null : String(p) })}
          />
        )}
      </main>
      {selectedId && (dentist ? <DentistDetail id={selectedId} onClose={close} /> : <ContactDetail id={selectedId} onClose={close} />)}
    </div>
  );
}
