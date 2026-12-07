import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router';
import { ExternalLink, Loader2, MoreHorizontal, PanelRightOpen, Plus, Search, Trash2, X } from 'lucide-react';
import { useAccess, useContacts, useLabOptions, usePhaseCounts } from '@/api/hooks';
import type { Contact, ContactFilters, StatusFilter } from '@/api/types';
import { ContactDetail } from '@/components/app/contact-detail';
import { ContactsTable } from '@/components/app/contacts-table';
import { DeleteContactDialog } from '@/components/app/contact/delete-dialog';
import { NewContactDialog } from '@/components/app/new-contact-dialog';
import { PageHeader } from '@/components/app/page-header';
import { PhaseRing } from '@/components/edc/phase-ring';
import { Button, Kbd } from '@/components/ui/button';
import { Combobox } from '@/components/ui/combobox';
import type { SortState } from '@/components/ui/data-table';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { InputGroup } from '@/components/ui/input';
import { Pagination } from '@/components/ui/pagination';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import type { PhaseId } from '@/lib/phases';
import { cn } from '@/lib/utils';

const fmt = new Intl.NumberFormat('de-DE');
const PER_PAGE = [25, 50, 100];
const DEFAULT_SORT = 'patients.created_at.desc';

const STATUS: { value: StatusFilter; label: string }[] = [
  { value: 'reset', label: 'Ohne Archiv' },
  { value: 'confirmed', label: 'Bestätigt' },
  { value: 'unconfirmed', label: 'Unbestätigt' },
  { value: 'archived', label: 'Archiviert' },
  { value: 'requested_deletation', label: 'Löschung beantragt' },
];

function useDebounced<T>(value: T, ms = 300) {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return v;
}

export function ContactsPage() {
  const navigate = useNavigate();
  const { id } = useParams();
  const selectedId = id ? Number(id) : null;
  const [params, setParams] = useSearchParams();
  const access = useAccess()!;
  const isStaff = access.isAdmin || access.roles.has('user');
  const canCreate = !access.isLab || access.isCrmUser;

  // Filter stehen in der URL: Links und Zurück-Taste funktionieren
  const phase = (Number(params.get('phase')) || null) as PhaseId | null;
  const page = Number(params.get('seite')) || 1;
  const perPage = PER_PAGE.includes(Number(params.get('pro'))) ? Number(params.get('pro')) : 50;
  const [sortName, sortDir] = (params.get('sort') ?? DEFAULT_SORT).split(/\.(?=asc$|desc$)/);
  const sort: SortState = { id: sortName!, dir: sortDir === 'asc' ? 'asc' : 'desc' };
  const status = (params.get('status') ?? 'reset') as StatusFilter;
  const lab = params.get('labor') ?? 'reset';
  const queued = params.get('schleife') ?? 'reset';
  const documents = params.get('dokumente') ?? 'reset';

  const [search, setSearch] = useState(params.get('suche') ?? '');
  const q = useDebounced(search.trim());
  const searchRef = useRef<HTMLInputElement>(null);

  const filters: Omit<ContactFilters, 'phase'> = { search: q, status, lab, queued, documents };
  const counts = usePhaseCounts(filters);
  const { data, isFetching, isError } = useContacts({ ...filters, phase, page, perPage, sort: { name: sort.id, dir: sort.dir } });
  const contacts = data?.data.data ?? [];
  const pg = data?.pagination;

  const labs = useLabOptions(access.isAdmin);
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

  // ⌘K oder / fokussiert die Suche
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const inField = e.target instanceof HTMLElement && (['INPUT', 'TEXTAREA'].includes(e.target.tagName) || e.target.isContentEditable);
      if ((e.key === 'k' && (e.metaKey || e.ctrlKey)) || (e.key === '/' && !inField)) {
        e.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const open = (cid: number) => navigate({ pathname: `/kontakte/${cid}`, search: params.toString() });
  const close = () => navigate({ pathname: '/kontakte', search: params.toString() });

  const [creating, setCreating] = useState(false);
  const [deleting, setDeleting] = useState<Contact | null>(null);

  const anyFilter = status !== 'reset' || lab !== 'reset' || queued !== 'reset' || documents !== 'reset';
  const total = pg?.total;
  const subtitle = useMemo(() => {
    if (total === undefined) return 'Lädt …';
    return `${fmt.format(total)} ${total === 1 ? 'Kontakt' : 'Kontakte'}${q ? ` für „${q}“` : ''}`;
  }, [total, q]);

  return (
    <div className="flex min-w-0 flex-1">
      <main className="min-w-0 flex-1 overflow-y-auto px-8 pt-7">
        <PageHeader
          title="Kontakte"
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
                type="search"
                className="w-[340px]"
                icon={<Search />}
                end={<><Kbd>⌘</Kbd><Kbd>K</Kbd></>}
                placeholder="Name, Ort oder Telefon suchen"
                aria-label="Kontakte durchsuchen"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              {canCreate && (
                <Button onClick={() => setCreating(true)}>
                  <Plus /> Neuer Kontakt
                </Button>
              )}
            </>
          }
        />

        <PhaseRing className="mt-6" value={phase} counts={counts} onChange={(p) => update({ phase: p ? String(p) : null, seite: null })} />

        <div role="toolbar" aria-label="Filter" className="mt-4 flex flex-wrap items-center gap-2">
          <FilterSelect label="Status" value={status} options={STATUS} onChange={(v) => setFilter('status', v)} />
          {access.isAdmin && (
            <div className="w-[240px]">
              <Combobox
                options={labOptions}
                value={lab}
                onChange={(v) => setFilter('labor', v ?? 'reset')}
                loading={labs.isLoading}
                placeholder="Alle Labore"
                searchPlaceholder="Labor suchen …"
                className={cn('h-8 text-[13px]', lab !== 'reset' && 'shadow-[0_0_0_1.5px_var(--primary)]')}
              />
            </div>
          )}
          {access.isCrmUser && !access.isAdmin && (
            <FilterSelect
              label="Kontakte"
              value={lab}
              options={[
                { value: 'reset', label: 'Alle' },
                { value: 'current', label: 'Nur dieses Labor' },
              ]}
              onChange={(v) => setFilter('labor', v)}
            />
          )}
          {access.isAdmin && (
            <>
              <FilterSelect
                label="Schleife"
                value={queued}
                options={[
                  { value: 'reset', label: 'Alle' },
                  { value: '1', label: 'In der Schleife' },
                  { value: '0', label: 'Nicht in der Schleife' },
                ]}
                onChange={(v) => setFilter('schleife', v)}
              />
              <FilterSelect
                label="Dokumente"
                value={documents}
                options={[
                  { value: 'reset', label: 'Alle' },
                  { value: '1', label: 'Mit Dokumenten' },
                  { value: '0', label: 'Ohne Dokumente' },
                ]}
                onChange={(v) => setFilter('dokumente', v)}
              />
            </>
          )}
          {anyFilter && (
            <Button variant="ghost" size="sm" onClick={() => update({ status: null, labor: null, schleife: null, dokumente: null, seite: null })}>
              <X /> Filter zurücksetzen
            </Button>
          )}
          <div className="ml-auto flex items-center gap-2 text-[13px] text-muted-foreground">
            <span id="per-page">Pro Seite</span>
            <Select value={String(perPage)} onValueChange={(v) => update({ pro: v === '50' ? null : v, seite: null })}>
              <SelectTrigger aria-labelledby="per-page" className="h-8 w-[76px] text-[13px]">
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
            <p className="text-destructive" role="alert">
              Kontakte konnten nicht geladen werden. Bitte Seite neu laden.
            </p>
          ) : (
            <ContactsTable
              contacts={contacts}
              selectedId={selectedId}
              onSelect={open}
              showLab={!access.isLab && !selectedId}
              showInternal={isStaff}
              compact={!!selectedId}
              loading={!data}
              sort={sort}
              onSortChange={(s) => {
                const v = `${s.id}.${s.dir}`;
                update({ sort: v === DEFAULT_SORT ? null : v, seite: null });
              }}
              rowActions={(c) => (
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="icon-sm" aria-label={`Aktionen für ${c.patientmeta?.name ?? 'Kontakt'}`}>
                      <MoreHorizontal />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent>
                    <DropdownMenuItem onSelect={() => open(c.id)}>
                      <PanelRightOpen /> Öffnen
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild>
                      <a href={`/app/kontakt/${c.id}`}>
                        <ExternalLink /> Im bisherigen CRM öffnen
                      </a>
                    </DropdownMenuItem>
                    {access.isAdmin && (
                      <>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem destructive onSelect={() => setDeleting(c)}>
                          <Trash2 /> Löschen …
                        </DropdownMenuItem>
                      </>
                    )}
                  </DropdownMenuContent>
                </DropdownMenu>
              )}
            />
          )}
        </div>

        {pg && (
          <Pagination sticky page={page} lastPage={pg.last_page} total={pg.total} from={pg.from} to={pg.to} onPage={(p) => update({ seite: String(p) })} />
        )}
      </main>
      {selectedId && <ContactDetail id={selectedId} onClose={close} />}

      {canCreate && (
        <NewContactDialog
          open={creating}
          onOpenChange={setCreating}
          ownLabId={access.isCrmUser && !isStaff ? access.lab?.id : undefined}
          onCreated={open}
        />
      )}
      {deleting && (
        <DeleteContactDialog
          id={deleting.id}
          name={deleting.patientmeta?.name ?? 'Kontakt'}
          requestedDeletion={!!deleting.requested_deletation_at}
          open
          onOpenChange={(o) => !o && setDeleting(null)}
          onDeleted={() => selectedId === deleting.id && close()}
        />
      )}
    </div>
  );
}

function FilterSelect<V extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: V;
  options: { value: V; label: string }[];
  onChange: (v: V) => void;
}) {
  const active = value !== options[0]!.value;
  return (
    <Select value={value} onValueChange={(v) => onChange(v as V)}>
      <SelectTrigger aria-label={label} className={cn('h-8 w-auto gap-1.5 text-[13px]', active && 'shadow-[0_0_0_1.5px_var(--primary)]')}>
        <span className="text-muted-foreground">{label}:</span>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {options.map((o) => (
          <SelectItem key={o.value} value={o.value}>
            {o.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
