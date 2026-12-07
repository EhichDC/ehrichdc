import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router';
import { Loader2, Search } from 'lucide-react';
import { useAccess, useContacts, usePhaseCounts } from '@/api/hooks';
import { ContactDetail } from '@/components/app/contact-detail';
import { ContactsTable } from '@/components/app/contacts-table';
import { PhaseRing } from '@/components/edc/phase-ring';
import { Kbd } from '@/components/ui/button';
import { Pagination } from '@/components/ui/pagination';
import { PageHeader } from '@/components/app/page-header';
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

  const access = useAccess();
  const showLab = !!access && (access.isAdmin || access.roles.has('user'));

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
        <PageHeader
          title="Kontakte"
          description={
            <>
              {subtitle}
              {isFetching && <Loader2 className="ml-2 inline size-3.5 animate-spin align-[-2px]" />}
            </>
          }
          actions={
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
          }
        />

        <PhaseRing className="mt-6" value={phase} counts={counts} onChange={(p) => update({ phase: p ? String(p) : null, seite: null })} />

        <div className="mt-5 pb-7">
          {isError ? (
            <p className="text-destructive" role="alert">Kontakte konnten nicht geladen werden. Bitte Seite neu laden.</p>
          ) : (
            <ContactsTable contacts={contacts} selectedId={selectedId} onSelect={open} showLab={showLab && !selectedId} loading={!data} />
          )}
        </div>

        {pg && (
          <Pagination
            sticky
            page={page}
            lastPage={pg.last_page}
            total={pg.total}
            from={pg.from}
            to={pg.to}
            onPage={(p) => update({ seite: String(p) })}
          />
        )}
      </main>
      {selectedId && <ContactDetail id={selectedId} onClose={close} />}
    </div>
  );
}
