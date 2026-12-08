import { useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate, useParams, useSearchParams } from 'react-router';
import { useDefaultLayout } from 'react-resizable-panels';
import { Loader2, MoreHorizontal, PanelRightOpen, Plus, Search, Trash2, X } from 'lucide-react';
import { useAccess, useContacts, useLabOptions, usePhaseCounts } from '@/api/hooks';
import type { Contact, ContactFilters, StatusFilter } from '@/api/types';
import { ContactDetail } from '@/components/app/contact-detail';
import { ContactsTable } from '@/components/app/contacts-table';
import { DeleteContactDialog } from '@/components/app/contact/delete-dialog';
import { NewContactDialog } from '@/components/app/new-contact-dialog';
import { FilterSelect } from '@/components/app/filter-select';
import { PageHeader } from '@/components/app/page-header';
import { PhaseRing } from '@/components/edc/phase-ring';
import { Button, Kbd } from '@/components/ui/button';
import { Combobox } from '@/components/ui/combobox';
import type { SortState } from '@/components/ui/data-table';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { InputGroup } from '@/components/ui/input';
import { Pagination } from '@/components/ui/pagination';
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from '@/components/ui/resizable';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import type { PhaseId } from '@/lib/phases';
import { useDebounced } from '@/lib/use-debounced';
import { useHotkeys } from '@/lib/hotkeys';
import { useMediaQuery } from '@/lib/use-media-query';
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

export function ContactsPage() {
  const navigate = useNavigate();
  const location = useLocation();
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
  const { data, isFetching, isError, isPlaceholderData } = useContacts({ ...filters, phase, page, perPage, sort: { name: sort.id, dir: sort.dir } });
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

  // / fokussiert die Listensuche (⌘K öffnet die globale Palette)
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

  const open = (cid: number) => navigate({ pathname: `/kontakte/${cid}`, search: params.toString() });
  const close = () => navigate({ pathname: '/kontakte', search: params.toString() });

  // Vor/Zurück durch die Liste, auch über Seitengrenzen: Seite wechseln, dann den ersten bzw. letzten Kontakt öffnen
  const [pending, setPending] = useState<'first' | 'last' | null>(null);
  const idx = selectedId ? contacts.findIndex((c) => c.id === selectedId) : -1;
  const turnPage = (p: number, pick: 'first' | 'last') => {
    const next = new URLSearchParams(params);
    next.set('seite', String(p));
    setPending(pick);
    navigate({ pathname: location.pathname, search: next.toString() }, { replace: true });
  };
  useEffect(() => {
    if (!pending || isPlaceholderData || !data || pg?.current_page !== page) return;
    const c = pending === 'first' ? contacts[0] : contacts[contacts.length - 1];
    setPending(null);
    if (c) open(c.id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pending, isPlaceholderData, data, page]);
  const prev =
    idx > 0 ? () => open(contacts[idx - 1]!.id) : idx === 0 && page > 1 ? () => turnPage(page - 1, 'last') : undefined;
  const next =
    idx >= 0 && idx < contacts.length - 1
      ? () => open(contacts[idx + 1]!.id)
      : idx === contacts.length - 1 && pg && page < pg.last_page
        ? () => turnPage(page + 1, 'first')
        : undefined;
  const nav = idx >= 0 && pg ? { position: (page - 1) * perPage + idx + 1, total: pg.total, onPrev: prev, onNext: next } : undefined;
  const navKeys = useMemo(() => {
    // Offene Dialoge und Menüs haben Vorrang
    const free = (fn?: () => void) => () => !document.querySelector('[role="dialog"],[role="alertdialog"],[role="menu"],[role="listbox"]') && fn?.();
    return { j: free(next), k: free(prev), arrowdown: free(next), arrowup: free(prev) };
  }, [next, prev]);
  useHotkeys(navKeys, !!selectedId);
  // Die gewählte Zeile bleibt beim Durchblättern im Blick
  useEffect(() => {
    document.querySelector('[role="row"][aria-selected="true"]')?.scrollIntoView({ block: 'nearest' });
  }, [selectedId]);

  const wide = useMediaQuery('(min-width: 1280px)');
  const layout = useDefaultLayout({ id: 'kontakte-detail', panelIds: selectedId && wide ? ['liste', 'detail'] : ['liste'] });

  const [creating, setCreating] = useState(false);
  // „Neuer Kontakt“ aus der Befehlspalette
  useEffect(() => {
    if (params.get('neu') !== '1') return;
    if (canCreate) setCreating(true);
    update({ neu: null });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params]);
  const [deleting, setDeleting] = useState<Contact | null>(null);

  const anyFilter = status !== 'reset' || lab !== 'reset' || queued !== 'reset' || documents !== 'reset';
  const total = pg?.total;
  const subtitle = useMemo(() => {
    if (total === undefined) return 'Lädt …';
    return `${fmt.format(total)} ${total === 1 ? 'Kontakt' : 'Kontakte'}${q ? ` für „${q}“` : ''}`;
  }, [total, q]);

  const detail = selectedId ? <ContactDetail id={selectedId} onClose={close} nav={nav} className={wide ? 'w-full' : 'w-[min(540px,100vw)]'} /> : null;

  return (
    <div className="flex min-w-0 flex-1">
      <ResizablePanelGroup defaultLayout={layout.defaultLayout} onLayoutChanged={layout.onLayoutChanged}>
      <ResizablePanel id="liste" minSize={560}>
      <main className="h-full min-w-0 overflow-y-auto px-8 pt-7">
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
                end={<Kbd>/</Kbd>}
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

        <PhaseRing className="mt-6" compact={!!selectedId && wide} value={phase} counts={counts} onChange={(p) => update({ phase: p ? String(p) : null, seite: null })} />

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
          <div className={cn('ml-auto items-center gap-2 text-[13px] text-muted-foreground', selectedId && wide ? 'hidden' : 'flex')}>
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
              rowActions={
                access.isAdmin
                  ? (c) => (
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
                          <DropdownMenuSeparator />
                          <DropdownMenuItem destructive onSelect={() => setDeleting(c)}>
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

        {pg && (
          <Pagination sticky page={page} lastPage={pg.last_page} total={pg.total} from={pg.from} to={pg.to} onPage={(p) => update({ seite: String(p) })} />
        )}
      </main>
      </ResizablePanel>
      {selectedId && wide && (
        <>
          <ResizableHandle aria-label="Breite des Kontakts ändern" />
          <ResizablePanel id="detail" defaultSize={540} minSize={440} maxSize={760}>
            {detail}
          </ResizablePanel>
        </>
      )}
      </ResizablePanelGroup>
      {selectedId && !wide && (
        // Schmale Fenster: Kontakt schwebt über der Liste statt sie zu quetschen
        <div className="fixed inset-0 z-40 flex justify-end">
          <button type="button" aria-label="Kontakt schließen" className="absolute inset-0 cursor-default bg-[color-mix(in_oklab,var(--foreground)_14%,transparent)]" onClick={close} />
          <div className="relative h-full pl-6 animate-in slide-in-from-right-8 fade-in-0">{detail}</div>
        </div>
      )}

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
