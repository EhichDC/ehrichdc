import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router';
import { ChevronLeft, ChevronRight, Loader2, Search } from 'lucide-react';
import { useContacts, useCurrentUser, usePhaseCounts } from '@/api/hooks';
import { ContactDetail } from '@/components/app/contact-detail';
import { ContactsTable } from '@/components/app/contacts-table';
import { PhaseRing } from '@/components/edc/phase-ring';
import { Button, Kbd } from '@/components/ui/button';
import { InputGroup } from '@/components/ui/input';
import type { PhaseId } from '@/lib/phases';

const PER_PAGE = 50;
const fmt = new Intl.NumberFormat('de-DE');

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
  const phase = (Number(params.get('phase')) || null) as PhaseId | null;
  const page = Number(params.get('seite')) || 1;
  const [search, setSearch] = useState(params.get('suche') ?? '');
  const q = useDebounced(search.trim());
  const searchRef = useRef<HTMLInputElement>(null);

  const { data: me } = useCurrentUser();
  const roles = me?.roles.map((r) => r.name) ?? [];
  const showLab = roles.includes('admin') || roles.includes('user');

  const counts = usePhaseCounts(q);
  const { data, isFetching, isError } = useContacts({ phase, search: q, page, perPage: PER_PAGE });
  const contacts = data?.data.data ?? [];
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

  // ⌘K oder / fokussiert die Suche
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const inField = e.target instanceof HTMLElement && ['INPUT', 'TEXTAREA'].includes(e.target.tagName);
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

  const total = pg?.total;
  const subtitle = useMemo(() => {
    if (total === undefined) return 'Lädt …';
    return `${fmt.format(total)} ${total === 1 ? 'Kontakt' : 'Kontakte'}${q ? ` für „${q}“` : ''}`;
  }, [total, q]);

  return (
    <div className="flex min-w-0 flex-1">
      <main className="min-w-0 flex-1 overflow-y-auto px-8 pt-7">
        <header className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-[26px] font-[650] leading-8 tracking-[-0.02em]">Kontakte</h1>
            <p className="num mt-0.5 text-muted-foreground" aria-live="polite">
              {subtitle}
              {isFetching && <Loader2 className="ml-2 inline size-3.5 animate-spin align-[-2px]" />}
            </p>
          </div>
          <InputGroup
            ref={searchRef}
            type="search"
            className="w-[360px]"
            icon={<Search />}
            end={<><Kbd>⌘</Kbd><Kbd>K</Kbd></>}
            placeholder="Name, Ort oder Telefon suchen"
            aria-label="Kontakte durchsuchen"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </header>

        <PhaseRing className="mt-6" value={phase} counts={counts} onChange={(p) => update({ phase: p ? String(p) : null, seite: null })} />

        <div className="mt-5 pb-7">
          {isError ? (
            <p className="text-destructive" role="alert">Kontakte konnten nicht geladen werden. Bitte Seite neu laden.</p>
          ) : (
            <ContactsTable contacts={contacts} selectedId={selectedId} onSelect={open} showLab={showLab && !selectedId} loading={!data} />
          )}
        </div>

        {pg && pg.last_page > 1 && (
          <nav
            aria-label="Seiten"
            className="sticky bottom-0 z-10 -mx-8 -mt-3 flex items-center justify-between border-t border-edge bg-background/70 px-8 py-3 backdrop-blur-xl backdrop-saturate-150"
          >
            <span className="num text-muted-foreground">
              {fmt.format(pg.from ?? 0)}–{fmt.format(pg.to ?? 0)} von {fmt.format(pg.total)}
            </span>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => update({ seite: String(page - 1) })}>
                <ChevronLeft /> Zurück
              </Button>
              <span className="num px-2 text-muted-foreground">
                Seite {page} von {pg.last_page}
              </span>
              <Button variant="outline" size="sm" disabled={page >= pg.last_page} onClick={() => update({ seite: String(page + 1) })}>
                Weiter <ChevronRight />
              </Button>
            </div>
          </nav>
        )}
      </main>
      {selectedId && <ContactDetail id={selectedId} onClose={close} />}
    </div>
  );
}
