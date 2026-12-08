import { Link, useSearchParams } from 'react-router';
import { Building2, Loader2, Stethoscope, User, X } from 'lucide-react';
import { ACTIVITY_LABEL, useActivityLog, type ActivityEntry, type ActivitySubject } from '@/api/hooks';
import { FilterSelect } from '@/components/app/filter-select';
import { PageHeader } from '@/components/app/page-header';
import { Button } from '@/components/ui/button';
import { DataTable, type Column } from '@/components/ui/data-table';
import { EmptyState } from '@/components/ui/empty-state';
import { Pagination } from '@/components/ui/pagination';
import { dentistPhaseLabel, phaseLabel } from '@/lib/phases';

const fmt = new Intl.NumberFormat('de-DE');
const dt = new Intl.DateTimeFormat('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
const when = (s: string | null) => (s ? dt.format(new Date(s.replace(' ', 'T'))) : '–');

const SUBJECTS: { value: ActivitySubject | 'reset'; label: string }[] = [
  { value: 'reset', label: 'Alle' },
  { value: 'Patient', label: 'Kontakte' },
  { value: 'DentistContact', label: 'Zahnärzte' },
  { value: 'Lab', label: 'Labore' },
];

/** Wer hat wann was getan: Aktivitätsprotokoll über alle Kontakte, Zahnärzte und Labore. Nur Admin. */
export function ActivityLogPage() {
  const [params, setParams] = useSearchParams();
  const page = Number(params.get('seite')) || 1;
  const action = params.get('aktion');
  const type = (SUBJECTS.find((s) => s.value === params.get('bezug'))?.value ?? 'reset') as ActivitySubject | 'reset';
  const { data, isFetching, isError } = useActivityLog({ page, action, type: type === 'reset' ? null : type });

  const update = (next: Record<string, string | null>) => {
    const p = new URLSearchParams(params);
    for (const [k, v] of Object.entries(next)) (v ? p.set(k, v) : p.delete(k));
    setParams(p, { replace: true });
  };
  const anyFilter = !!action || type !== 'reset';

  const columns: Column<ActivityEntry>[] = [
    { id: 'when', header: 'Zeitpunkt', width: '148px', cell: (a) => <span className="num text-muted-foreground">{when(a.created_at)}</span> },
    { id: 'who', header: 'Wer', width: 'minmax(0,1fr)', cell: (a) => <span className="truncate">{a.causer || '–'}</span> },
    { id: 'action', header: 'Aktion', width: 'minmax(0,1.1fr)', cell: (a) => <span className="truncate font-medium">{ACTIVITY_LABEL[a.action] ?? a.action}</span> },
    { id: 'details', header: 'Details', width: 'minmax(0,1.6fr)', cell: (a) => <span className="truncate text-muted-foreground">{details(a) || '–'}</span> },
    { id: 'subject', header: 'Betrifft', width: '150px', cell: (a) => <SubjectLink a={a} /> },
  ];

  return (
    <main className="min-w-0 flex-1 overflow-y-auto px-8 pt-7">
      <PageHeader
        title="Protokoll"
        description={
          <>
            {data ? `${fmt.format(data.total)} Einträge${anyFilter ? ' mit diesem Filter' : ''}, neueste zuerst` : 'Lädt …'}
            {isFetching && data && <Loader2 className="ml-2 inline size-3.5 animate-spin align-[-2px]" />}
          </>
        }
      />

      <div role="toolbar" aria-label="Filter" className="mt-6 flex flex-wrap items-center gap-2">
        <FilterSelect
          label="Aktion"
          value={action ?? 'reset'}
          options={[{ value: 'reset', label: 'Alle' }, ...Object.entries(ACTIVITY_LABEL).map(([value, label]) => ({ value, label }))]}
          onChange={(v) => update({ aktion: v === 'reset' ? null : v, seite: null })}
        />
        <FilterSelect label="Betrifft" value={type} options={SUBJECTS} onChange={(v) => update({ bezug: v === 'reset' ? null : v, seite: null })} />
        {anyFilter && (
          <Button variant="ghost" size="sm" onClick={() => update({ aktion: null, bezug: null, seite: null })}>
            <X /> Filter zurücksetzen
          </Button>
        )}
      </div>

      <div className="mt-3 pb-7">
        {isError ? (
          <p className="text-destructive" role="alert">
            Das Protokoll konnte nicht geladen werden. Bitte Seite neu laden.
          </p>
        ) : (
          <DataTable
            label="Protokoll"
            rows={data?.data ?? []}
            columns={columns}
            getRowId={(a) => a.id}
            loading={!data}
            empty={<EmptyState title="Keine Einträge">{anyFilter ? 'Für diesen Filter gibt es keine Einträge.' : undefined}</EmptyState>}
          />
        )}
      </div>

      {data && (
        <Pagination
          sticky
          page={data.current_page}
          lastPage={data.last_page}
          total={data.total}
          from={data.from}
          to={data.to}
          onPage={(p) => update({ seite: p === 1 ? null : String(p) })}
        />
      )}
    </main>
  );
}

function details(a: ActivityEntry): string {
  const parts: string[] = [];
  if (a.phase != null && a.phase !== '') {
    const n = Number(a.phase);
    parts.push(Number.isFinite(n) ? (a.subject_type === 'DentistContact' ? dentistPhaseLabel(n) : phaseLabel(n)) : String(a.phase));
  }
  if (a.mail) parts.push(`„${a.mail}“`);
  if (a.task) parts.push(`„${a.task}“`);
  if (a.date) parts.push(when(a.date));
  if (a.lab) parts.push(a.lab);
  return parts.join(' · ');
}

function SubjectLink({ a }: { a: ActivityEntry }) {
  if (!a.subject_id) return <span className="text-muted-foreground">–</span>;
  const map = {
    Patient: { to: `/kontakte/${a.subject_id}`, label: 'Kontakt', icon: <User /> },
    DentistContact: { to: `/zahnaerzte/${a.subject_id}`, label: 'Zahnarzt', icon: <Stethoscope /> },
    Lab: { to: `/labore/${a.subject_id}`, label: 'Labor', icon: <Building2 /> },
  } as const;
  const m = map[a.subject_type as keyof typeof map];
  if (!m) return <span className="num text-muted-foreground">#{a.subject_id}</span>;
  return (
    <Link to={m.to} className="inline-flex min-w-0 items-center gap-1.5 hover:underline [&_svg]:size-3.5 [&_svg]:shrink-0 [&_svg]:text-muted-foreground">
      {m.icon}
      <span className="truncate">
        {m.label} <span className="num">#{a.subject_id}</span>
      </span>
    </Link>
  );
}
