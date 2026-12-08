import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { Copy, ExternalLink, Loader2, LogIn, MoreHorizontal, PanelRightOpen, Plus, Search, X } from 'lucide-react';
import { count, useAccess, useLabs, type LabRow } from '@/api/hooks';
import { FilterSelect } from '@/components/app/filter-select';
import { NewLabDialog } from '@/components/app/new-lab-form';
import { PageHeader } from '@/components/app/page-header';
import { LoadError } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { DataTable, type Column, type SortState } from '@/components/ui/data-table';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { EmptyState } from '@/components/ui/empty-state';
import { InputGroup } from '@/components/ui/input';
import { Pagination } from '@/components/ui/pagination';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { notify } from '@/components/ui/toaster';
import { MEMBERSHIP_LABEL } from '@/lib/access';
import { cn } from '@/lib/utils';
import { useDebounced } from '@/lib/use-debounced';
import { loginAsHref } from '@/lib/login-as';

const fmt = new Intl.NumberFormat('de-DE');
const PER_PAGE = [25, 50, 100, 200];
const DEFAULT_SORT = 'created.desc';
/** Kurzlink, wie ihn das bisherige CRM kopiert hat */
export const shortLink = (slug: string) => `http://padento.de/l/${slug}`;

const GROUPS = [
  { value: 'reset', label: 'Alle' },
  { value: '0', label: MEMBERSHIP_LABEL[0]! },
  { value: '1', label: MEMBERSHIP_LABEL[1]! },
  { value: '5', label: MEMBERSHIP_LABEL[5]! },
  { value: '6', label: MEMBERSHIP_LABEL[6]! },
];

export async function copyText(text: string, what: string) {
  try {
    await navigator.clipboard.writeText(text);
    notify.success(`${what} kopiert`, text);
  } catch {
    notify.error(`${what} nicht kopiert`, 'Die Zwischenablage ist im Browser gesperrt.');
  }
}

/** Labore für Admin und Mitarbeiter: Filter, Suche, Sortierung, Kennzahlen. */
export function LabsPage() {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const access = useAccess()!;

  const page = Number(params.get('seite')) || 1;
  const perPage = PER_PAGE.includes(Number(params.get('pro'))) ? Number(params.get('pro')) : 100;
  const [sortName, sortDir] = (params.get('sort') ?? DEFAULT_SORT).split('.');
  const sort: SortState = { id: sortName!, dir: sortDir === 'asc' ? 'asc' : 'desc' };
  const status = (params.get('status') ?? 'reset') as 'reset' | 'aktiv' | 'inaktiv';
  const membership = params.get('gruppe') ?? 'reset';
  const crm = params.get('crm') === '1';
  const dentistCrm = params.get('zahnarzt-crm') === '1';

  const [search, setSearch] = useState(params.get('suche') ?? '');
  const q = useDebounced(search.trim());

  const { data, isFetching, isError } = useLabs({ search: q, status, membership, crm, dentistCrm, page, perPage, sort: { name: sort.id, dir: sort.dir } });
  const labs = data?.data.data ?? [];
  const pg = data?.pagination;

  const update = (next: Record<string, string | null>) => {
    const p = new URLSearchParams(params);
    for (const [k, v] of Object.entries(next)) (v ? p.set(k, v) : p.delete(k));
    setParams(p, { replace: true });
  };
  useEffect(() => {
    if (q !== (params.get('suche') ?? '')) update({ suche: q || null, seite: null });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);

  const anyFilter = status !== 'reset' || membership !== 'reset' || crm || dentistCrm;
  const subtitle = useMemo(() => {
    if (!pg) return 'Lädt …';
    const base = `${fmt.format(pg.total)} ${pg.total === 1 ? 'Labor' : 'Labore'}${q ? ` für „${q}“` : ''}`;
    const s = data?.stats;
    if (!access.isAdmin || !s?.countLabs) return base;
    const avg = Math.round(s.countContactPastThirtyDays / s.countLabs);
    return `${base} · ${fmt.format(s.countLabs)} aktiv, im Schnitt ${fmt.format(avg)} neue Kontakte je aktivem Labor in 30 Tagen`;
  }, [pg, q, data?.stats, access.isAdmin]);

  const columns: Column<LabRow>[] = [
    {
      id: 'name',
      header: 'Labor',
      width: 'minmax(0,2.2fr)',
      sortable: true,
      cell: (l) => (
        <span className="flex min-w-0 items-center gap-2.5">
          <span
            className={cn('size-2 shrink-0 rounded-full', l.status === 'aktiv' ? 'bg-success' : 'bg-muted-foreground/40')}
            title={l.status === 'aktiv' ? 'Aktiv' : 'Inaktiv'}
          />
          <span className="sr-only">{l.status === 'aktiv' ? 'Aktiv:' : 'Inaktiv:'}</span>
          <span className={cn('truncate font-medium', l.status !== 'aktiv' && 'text-muted-foreground')}>{l.name}</span>
        </span>
      ),
    },
    { id: 'contact', header: 'Ansprechpartner', width: 'minmax(0,1.3fr)', sortable: true, cell: (l) => <span className="truncate">{l.labmeta?.contact_person || '–'}</span> },
    {
      id: 'place',
      header: 'Ort',
      width: 'minmax(0,1.3fr)',
      sortable: true,
      cell: (l) => (
        <span className="truncate">
          <span className="tabular-nums text-muted-foreground">{l.labmeta?.zip}</span> {l.labmeta?.city}
        </span>
      ),
    },
    { id: 'membership', header: 'Gruppe', width: 'minmax(0,1.1fr)', sortable: true, cell: (l) => <span className="truncate">{MEMBERSHIP_LABEL[l.membership ?? 0] ?? '–'}</span> },
    { id: 'all', header: 'Kontakte', width: '84px', align: 'end', cell: (l) => <span className="tabular-nums">{fmt.format(count(l.all_patient_count))}</span> },
    { id: 'd30', header: '30 Tage', width: '72px', align: 'end', cell: (l) => <span className="tabular-nums">{fmt.format(count(l.thirty_days_patient_count))}</span> },
    { id: 'd7', header: '7 Tage', width: '64px', align: 'end', cell: (l) => <span className="tabular-nums">{fmt.format(count(l.seven_days_patient_count))}</span> },
    { id: 'views', header: 'Aufrufe', width: '76px', align: 'end', sortable: true, cell: (l) => <span className="tabular-nums text-muted-foreground">{fmt.format(Number(l.labmeta?.count ?? 0))}</span> },
  ];

  return (
    <main className="min-w-0 flex-1 overflow-y-auto px-8 pt-7">
      <PageHeader
        title="Labore"
        description={
          <>
            {subtitle}
            {isFetching && <Loader2 className="ml-2 inline size-3.5 animate-spin align-[-2px]" />}
          </>
        }
        actions={
          <>
            <InputGroup
              look="glass"
              type="search"
              className="w-[340px]"
              icon={<Search />}
              placeholder="Name, Ort, PLZ oder Ansprechpartner"
              aria-label="Labore durchsuchen"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => e.key === 'Escape' && setSearch('')}
            />
            <Button onClick={() => update({ neu: '1' })}>
              <Plus /> Neuer EDC-Kunde
            </Button>
          </>
        }
      />

      <div role="toolbar" aria-label="Filter" className="mt-6 flex flex-wrap items-center gap-2">
        <FilterSelect
          label="Status"
          value={status}
          options={[
            { value: 'reset', label: 'Alle' },
            { value: 'aktiv', label: 'Aktiv' },
            { value: 'inaktiv', label: 'Inaktiv' },
          ]}
          onChange={(v) => update({ status: v === 'reset' ? null : v, seite: null })}
        />
        <FilterSelect label="Gruppe" value={membership} options={GROUPS} onChange={(v) => update({ gruppe: v === 'reset' ? null : v, seite: null })} />
        <Toggle label="Mit Patienten-CRM" on={crm} onChange={(v) => update({ crm: v ? '1' : null, seite: null })} />
        <Toggle label="Mit Zahnarzt-CRM" on={dentistCrm} onChange={(v) => update({ 'zahnarzt-crm': v ? '1' : null, seite: null })} />
        {anyFilter && (
          <Button variant="ghost" size="sm" onClick={() => update({ status: null, gruppe: null, crm: null, 'zahnarzt-crm': null, seite: null })}>
            <X /> Filter zurücksetzen
          </Button>
        )}
        <div className="ml-auto flex items-center gap-2 text-[13px] text-muted-foreground">
          <span id="labs-per-page">Pro Seite</span>
          <Select value={String(perPage)} onValueChange={(v) => update({ pro: v === '100' ? null : v, seite: null })}>
            <SelectTrigger look="glass" aria-labelledby="labs-per-page" className="h-8 w-[76px] text-[13px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {PER_PAGE.map((n) => (
                <SelectItem key={n} value={String(n)}>
                  {n}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="mt-3 pb-7">
        {isError ? (
          <LoadError>Labore konnten nicht geladen werden.</LoadError>
        ) : (
          <DataTable
            label="Labore"
            rows={labs}
            columns={columns}
            getRowId={(l) => l.id}
            onRowClick={(l) => navigate(`/labore/${l.id}`)}
            loading={!data}
            sort={sort}
            onSortChange={(s) => {
              const v = `${s.id}.${s.dir}`;
              update({ sort: v === DEFAULT_SORT ? null : v, seite: null });
            }}
            empty={<EmptyState title={q || anyFilter ? 'Keine Labore gefunden' : 'Noch keine Labore'}>{q ? `Kein Labor passt zu „${q}“.` : undefined}</EmptyState>}
            rowActions={(l) => (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon-sm" aria-label={`Aktionen für ${l.name}`}>
                    <MoreHorizontal />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent>
                  <DropdownMenuItem onSelect={() => navigate(`/labore/${l.id}`)}>
                    <PanelRightOpen /> Öffnen
                  </DropdownMenuItem>
                  {l.slug && (
                    <>
                      <DropdownMenuItem asChild>
                        <a href={`/labor/${l.slug}`} target="_blank" rel="noopener">
                          <ExternalLink /> Profil online ansehen
                        </a>
                      </DropdownMenuItem>
                      <DropdownMenuItem onSelect={() => copyText(shortLink(l.slug!), 'Kurzlink')}>
                        <Copy /> Kurzlink kopieren
                      </DropdownMenuItem>
                    </>
                  )}
                  {access.isAdmin && l.user && (
                    <>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem asChild>
                        <a href={loginAsHref(l.user.id)}>
                          <LogIn /> Als dieses Labor anmelden
                        </a>
                      </DropdownMenuItem>
                    </>
                  )}
                </DropdownMenuContent>
              </DropdownMenu>
            )}
          />
        )}
      </div>

      {pg && <Pagination sticky page={page} lastPage={pg.last_page} total={pg.total} from={pg.from} to={pg.to} onPage={(p) => update({ seite: String(p) })} />}
      <NewLabDialog open={params.get('neu') === '1'} onOpenChange={(o) => update({ neu: o ? '1' : null })} onCreated={(id) => navigate(`/labore/${id}`)} />
    </main>
  );
}

/** Filter-Schalter im Stil der FilterSelects (an/aus). */
function Toggle({ label, on, onChange }: { label: string; on: boolean; onChange: (v: boolean) => void }) {
  return (
    <Button
      variant="outline"
      size="sm"
      aria-pressed={on}
      onClick={() => onChange(!on)}
      className="h-8 rounded-full text-[13px]"
    >
      {label}
    </Button>
  );
}
