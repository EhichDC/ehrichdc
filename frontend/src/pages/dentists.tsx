import { useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate, useParams, useSearchParams } from 'react-router';
import { Loader2, MoreHorizontal, PanelRightOpen, Plus, Search, SearchX, Trash2, X } from 'lucide-react';
import { useAccess, useDentistListActions, useDentistPhaseCounts, useDentists, useLabOptions, type DentistListItem } from '@/api/hooks';
import { DentistDetail } from '@/components/app/dentist-detail';
import { FilterSelect } from '@/components/app/filter-select';
import { NewDentistDialog } from '@/components/app/new-dentist-dialog';
import { PageHeader } from '@/components/app/page-header';
import { RecordWorkspace, useRecordNav, useWideWorkspace } from '@/components/app/record-workspace';
import { Avatar } from '@/components/edc/avatar';
import { DentistPhaseChip } from '@/components/edc/phase-chip';
import { PhaseRing, type RingStep } from '@/components/edc/phase-ring';
import { LoadError } from '@/components/ui/alert';
import { Button, Kbd } from '@/components/ui/button';
import { Combobox } from '@/components/ui/combobox';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { DataTable, type Column, type SortState } from '@/components/ui/data-table';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { EmptyState } from '@/components/ui/empty-state';
import { InputGroup } from '@/components/ui/input';
import { Pagination } from '@/components/ui/pagination';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { notify } from '@/components/ui/toaster';
import { formatDate, formatTime, parseDate } from '@/lib/format';
import { DENTIST_NO_INTEREST, DENTIST_PHASES, dentistSwatch } from '@/lib/phases';
import { useDebounced } from '@/lib/use-debounced';
import { cn } from '@/lib/utils';

const fmt = new Intl.NumberFormat('de-DE');
const PER_PAGE = [25, 50, 100];
const DEFAULT_SORT = 'dentist_contacts.created_at.desc';

const STEPS: RingStep[] = DENTIST_PHASES.slice(0, 6).map((label, i) => ({ id: i + 1, label, swatch: dentistSwatch[i + 1]!, strong: i >= 4 }));
const OFF: RingStep = { id: DENTIST_NO_INTEREST, label: 'Kein Interesse', short: 'Kein Int.', swatch: dentistSwatch[DENTIST_NO_INTEREST]! };

/** Zahnarzt-CRM: Praxen eines Labors in sechs Kundenstufen. */
export function DentistsPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { id } = useParams();
  const selectedId = id ? Number(id) : null;
  const [params, setParams] = useSearchParams();
  const access = useAccess()!;
  const isAdmin = access.isAdmin;
  const canDelete = isAdmin || access.isLab || access.isCrmUser;

  const phase = Number(params.get('stufe')) || null;
  const page = Number(params.get('seite')) || 1;
  const perPage = PER_PAGE.includes(Number(params.get('pro'))) ? Number(params.get('pro')) : 50;
  const [sortName, sortDir] = (params.get('sort') ?? DEFAULT_SORT).split(/\.(?=asc$|desc$)/);
  const sort: SortState = { id: sortName!, dir: sortDir === 'asc' ? 'asc' : 'desc' };
  const status = params.get('status') ?? 'reset';
  const lab = params.get('labor') ?? 'reset';

  const [search, setSearch] = useState(params.get('suche') ?? '');
  const q = useDebounced(search.trim());
  const searchRef = useRef<HTMLInputElement>(null);

  const filters = { search: q, status, lab };
  const counts = useDentistPhaseCounts(filters);
  const { data, isFetching, isError, isPlaceholderData } = useDentists({ ...filters, phase, page, perPage, sort: { name: sort.id, dir: sort.dir } });
  const rows = data?.data.data ?? [];
  const pg = data?.pagination;

  const labs = useLabOptions(isAdmin);
  const labOptions = useMemo(
    () => [
      { value: 'reset', label: 'Alle Labore' },
      { value: 'ohne', label: 'Ohne Labor' },
      ...(labs.data ?? []).map((l) => ({ value: String(l.id), label: l.name, hint: [l.zip, l.city].filter(Boolean).join(' ') || undefined })),
    ],
    [labs.data],
  );

  const update = (next: Record<string, string | null>) => {
    const p = new URLSearchParams(params);
    for (const [k, v] of Object.entries(next)) (v ? p.set(k, v) : p.delete(k));
    setParams(p, { replace: true });
  };
  const setFilter = (k: string, v: string) => update({ [k]: v === 'reset' ? null : v, seite: null });

  useEffect(() => {
    if (q !== (params.get('suche') ?? '')) update({ suche: q || null, seite: null });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const inField = e.target instanceof HTMLElement && (['INPUT', 'TEXTAREA'].includes(e.target.tagName) || e.target.isContentEditable);
      if (e.key === '/' && !inField) {
        e.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const open = (did: number) => navigate({ pathname: `/zahnaerzte/${did}`, search: params.toString() });
  const close = () => navigate({ pathname: '/zahnaerzte', search: params.toString() });
  const nav = useRecordNav({
    ids: rows.map((d) => d.id),
    selectedId,
    page,
    perPage,
    pagination: pg,
    ready: !isPlaceholderData && !!data,
    open,
    goToPage: (p) => {
      const next = new URLSearchParams(params);
      next.set('seite', String(p));
      navigate({ pathname: location.pathname, search: next.toString() }, { replace: true });
    },
    noun: 'Zahnarzt',
  });
  const wide = useWideWorkspace();

  const [creating, setCreating] = useState(false);
  const [deleting, setDeleting] = useState<DentistListItem | null>(null);
  const { remove } = useDentistListActions();

  async function onDelete() {
    if (!deleting) return;
    try {
      await remove.mutateAsync(deleting.id);
      notify.success('Zahnarzt gelöscht', deleting.dentistmeta?.praxisname ?? undefined);
      if (selectedId === deleting.id) close();
      setDeleting(null);
    } catch {
      notify.error('Zahnarzt nicht gelöscht', 'Bitte erneut versuchen.');
    }
  }

  const compact = !!selectedId;
  const columns: Column<DentistListItem>[] = [
    {
      id: 'dentistmeta.praxisname',
      header: 'Praxis',
      width: 'minmax(0,2.2fr)',
      sortable: true,
      cell: (d) => {
        const m = d.dentistmeta;
        const praxis = m?.praxisname?.trim() || m?.name?.trim() || 'Ohne Namen';
        return (
          <div className="flex min-w-0 items-center gap-3">
            <Avatar name={praxis} />
            <div className="min-w-0">
              <span className="flex min-w-0 items-center gap-1.5">
                <b className="truncate font-medium">{praxis}</b>
                {Number(d.archived) === 1 && <span className="shrink-0 rounded-full bg-muted px-1.5 text-[11px] font-medium leading-[18px] text-muted-foreground">archiviert</span>}
              </span>
              <small className="num block truncate text-[13px] leading-[18px] text-muted-foreground">
                {[m?.praxisname && m?.name, m?.tel || m?.mobile].filter(Boolean).join(' · ') || 'keine Telefonnummer'}
                {compact && m?.city ? ` · ${m.city}` : ''}
              </small>
            </div>
          </div>
        );
      },
    },
    ...(compact
      ? []
      : [
          {
            id: 'dentistmeta.city',
            header: 'Ort',
            sortable: true,
            width: 'minmax(0,1fr)',
            className: 'truncate text-muted-foreground',
            cell: (d: DentistListItem) => [d.dentistmeta?.zip, d.dentistmeta?.city].filter(Boolean).join(' ') || '–',
          },
        ]),
    { id: 'phase', header: 'Stufe', width: compact ? '150px' : '160px', sortable: true, cell: (d) => <DentistPhaseChip phase={d.phase} className="max-w-full" /> },
    {
      id: 'labDate',
      header: 'Termin',
      width: compact ? '132px' : '156px',
      sortable: true,
      className: 'num truncate',
      cell: (d) => {
        const t = parseDate(d.labDate ?? null);
        if (!t) return <span className="text-muted-foreground">–</span>;
        return <span className={cn(t < new Date() && 'text-muted-foreground')}>{formatDate(t)} {formatTime(t)}</span>;
      },
    },
    ...(isAdmin && !compact
      ? [{ id: 'labs.name', header: 'Labor', width: 'minmax(0,1fr)', className: 'truncate text-muted-foreground', cell: (d: DentistListItem) => d.lab?.name ?? 'ohne Labor' }]
      : []),
    {
      id: 'dentist_contacts.created_at',
      header: 'Angelegt',
      width: '96px',
      sortable: true,
      className: 'num text-muted-foreground',
      cell: (d) => {
        const t = parseDate(d.created_at);
        return t ? formatDate(t) : '–';
      },
    },
  ];

  const anyFilter = status !== 'reset' || lab !== 'reset';
  const total = pg?.total;
  const subtitle = total === undefined ? 'Lädt …' : `${fmt.format(total)} ${total === 1 ? 'Zahnarzt' : 'Zahnärzte'}${q ? ` für „${q}“` : ''}`;

  return (
    <>
      <RecordWorkspace
        id="zahnaerzte-detail"
        onClose={close}
        closeLabel="Zahnarzt schließen"
        detail={() => selectedId && <DentistDetail id={selectedId} onClose={close} nav={nav} className="w-full" />}
        list={
          <main className="h-full min-w-0 overflow-y-auto px-8 pt-7">
            <PageHeader
              title="Zahnärzte"
              description={
                <>
                  {subtitle}
                  {isFetching && <Loader2 className="ml-2 inline size-3.5 animate-spin align-[-2px]" />}
                </>
              }
              actions={
                <>
                  <InputGroup
                    ref={searchRef}
                    look="glass"
                    type="search"
                    className="w-[340px]"
                    icon={<Search />}
                    end={<Kbd>/</Kbd>}
                    placeholder="Praxis, Name, Ort oder Telefon"
                    aria-label="Zahnärzte durchsuchen"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                  />
                  <Button onClick={() => setCreating(true)}>
                    <Plus /> Neuer Zahnarzt
                  </Button>
                </>
              }
            />

            <PhaseRing className="mt-6" compact={!!selectedId && wide} steps={STEPS} off={OFF} value={phase} counts={counts} onChange={(p) => update({ stufe: p ? String(p) : null, seite: null })} />

            <div role="toolbar" aria-label="Filter" className="mt-4 flex flex-wrap items-center gap-2">
              <FilterSelect
                label="Status"
                value={status}
                options={[
                  { value: 'reset', label: 'Ohne Archiv' },
                  { value: 'archived', label: 'Archiviert' },
                ]}
                onChange={(v) => setFilter('status', v)}
              />
              {isAdmin && (
                <div className="w-[240px]">
                  <Combobox
                    options={labOptions}
                    value={lab}
                    onChange={(v) => setFilter('labor', v ?? 'reset')}
                    loading={labs.isLoading}
                    placeholder="Alle Labore"
                    searchPlaceholder="Labor suchen …"
                    look="glass"
                    active={lab !== 'reset'}
                    className="h-8 text-[13px]"
                  />
                </div>
              )}
              {anyFilter && (
                <Button variant="ghost" size="sm" onClick={() => update({ status: null, labor: null, seite: null })}>
                  <X /> Filter zurücksetzen
                </Button>
              )}
              <div className={cn('ml-auto items-center gap-2 text-[13px] text-muted-foreground', selectedId && wide ? 'hidden' : 'flex')}>
                <span id="per-page">Pro Seite</span>
                <Select value={String(perPage)} onValueChange={(v) => update({ pro: v === '50' ? null : v, seite: null })}>
                  <SelectTrigger look="glass" aria-labelledby="per-page" className="h-8 w-[76px] text-[13px]">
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
                <LoadError>Zahnärzte konnten nicht geladen werden.</LoadError>
              ) : (
                <DataTable
                  label="Zahnärzte"
                  rows={rows}
                  columns={columns}
                  getRowId={(d) => d.id}
                  onRowClick={(d) => open(d.id)}
                  selectedId={selectedId}
                  loading={!data}
                  rowHeight={58}
                  sort={sort}
                  onSortChange={(s) => {
                    const v = `${s.id}.${s.dir}`;
                    update({ sort: v === DEFAULT_SORT ? null : v, seite: null });
                  }}
                  empty={
                    <EmptyState icon={<SearchX />} title="Keine Zahnärzte gefunden">
                      Suche, Stufe oder Filter anpassen.
                    </EmptyState>
                  }
                  rowActions={
                    canDelete
                      ? (d) => (
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="icon-sm" aria-label={`Aktionen für ${d.dentistmeta?.praxisname ?? 'Zahnarzt'}`}>
                                <MoreHorizontal />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent>
                              <DropdownMenuItem onSelect={() => open(d.id)}>
                                <PanelRightOpen /> Öffnen
                              </DropdownMenuItem>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem destructive onSelect={() => setDeleting(d)}>
                                <Trash2 /> Löschen …
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        )
                      : undefined
                  }
                />
              )}
            </div>

            {pg && <Pagination sticky page={page} lastPage={pg.last_page} total={pg.total} from={pg.from ?? 0} to={pg.to ?? 0} onPage={(p) => update({ seite: String(p) })} />}
          </main>
        }
      />

      <NewDentistDialog open={creating} onOpenChange={setCreating} ownLabId={isAdmin ? undefined : access.lab?.id} onCreated={open} />
      <ConfirmDialog
        open={!!deleting}
        onOpenChange={(o) => !o && setDeleting(null)}
        title={`${deleting?.dentistmeta?.praxisname || deleting?.dentistmeta?.name || 'Zahnarzt'} löschen?`}
        confirmLabel="Zahnarzt löschen"
        destructive
        pending={remove.isPending}
        onConfirm={onDelete}
      >
        <p>Der Zahnarzt verschwindet aus der Liste, seine Termine werden mit gelöscht.</p>
      </ConfirmDialog>
    </>
  );
}
