import { useMemo, useState, type ReactNode } from 'react';
import { Link } from 'react-router';
import { ChevronRight, Info, MapPin, MapPinOff, Search } from 'lucide-react';
import { useLabs, type LabListFilters, type LabRow } from '@/api/hooks';
import { LabMap, type MapPoint } from '@/components/app/lab-map';
import { PageHeader } from '@/components/app/page-header';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Card } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { InputGroup } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';

/** `/api/labs` joint `lab_metas`, die Koordinaten aus `labs` kommen flach mit. */
type LabWithCoords = LabRow & { lat?: string | number | null; lon?: string | number | null };

/**
 * Standort eines Labors oder null. Im Altbestand stehen Länge und Breite vertauscht
 * (`lat` ≈ 7–13, `lon` ≈ 50–53; die alte Karte hat sie deshalb über Kreuz gelesen).
 * In Europa ist die Breite immer größer als die Länge, daran erkennen wir die Reihenfolge.
 */
export function labPosition(l: { lat?: string | number | null; lon?: string | number | null }): [number, number] | null {
  const a = Number(l.lat);
  const b = Number(l.lon);
  if (!a || !b || !Number.isFinite(a) || !Number.isFinite(b)) return null;
  return a < b ? [b, a] : [a, b];
}

/** Alle aktiven Labore in einem Abruf (wie die alte Karte: `status = aktiv`, ohne gelöschte). */
export const MAP_LABS: LabListFilters = {
  search: '',
  status: 'aktiv',
  membership: 'reset',
  crm: false,
  dentistCrm: false,
  page: 1,
  perPage: 1000,
  sort: { name: 'name', dir: 'asc' },
};

const place = (l: LabRow) => [l.labmeta?.zip, l.labmeta?.city].filter(Boolean).join(' ');

/** Padento-Karte: aktive Labore mit Standort, daneben die Liste und wer keinen Standort hat. */
export function LabMapPage() {
  const { data, isLoading, isError } = useLabs(MAP_LABS);
  const [selected, setSelected] = useState<number | null>(null);
  const [query, setQuery] = useState('');

  const labs = (data?.data.data ?? []) as LabWithCoords[];
  const { located, missing } = useMemo(() => {
    const located: (LabWithCoords & { position: [number, number] })[] = [];
    const missing: LabWithCoords[] = [];
    for (const l of labs) {
      const position = labPosition(l);
      if (position) located.push({ ...l, position });
      else missing.push(l);
    }
    return { located, missing };
  }, [labs]);
  const points = useMemo<MapPoint[]>(() => located.map((l) => ({ id: l.id, name: l.name, position: l.position })), [located]);

  const q = query.trim().toLowerCase();
  const match = (l: LabRow) => !q || l.name.toLowerCase().includes(q) || place(l).toLowerCase().includes(q);
  const shownLocated = located.filter(match);
  const shownMissing = missing.filter(match);

  return (
    <main className="flex min-w-0 flex-1 flex-col overflow-y-auto px-8 pb-8 pt-7">
      <PageHeader
        title="Padento-Karte"
        description={isLoading ? 'Lädt …' : `${located.length} von ${labs.length} aktiven Laboren mit Standort`}
      />

      <div className="mt-6 grid min-h-[520px] flex-1 items-stretch gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
        <Card className="relative min-h-[420px] overflow-hidden p-0">
          {isLoading ? (
            <Skeleton className="absolute inset-0 rounded-none" />
          ) : isError ? (
            <EmptyState className="absolute inset-0" title="Labore konnten nicht geladen werden" />
          ) : (
            <LabMap points={points} selectedId={selected} onSelect={setSelected} className="absolute inset-0" />
          )}
        </Card>

        <Card className="flex min-h-0 flex-col gap-4 p-5 lg:max-h-[calc(100dvh-9.5rem)]">
          <InputGroup
            icon={<Search />}
            type="search"
            placeholder="Labor oder Ort suchen"
            aria-label="Labor oder Ort suchen"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />

          <div className="-mx-2 min-h-0 flex-1 overflow-y-auto px-2">
            {isLoading ? (
              <div className="grid gap-2">
                <Skeleton className="h-11" />
                <Skeleton className="h-11" />
                <Skeleton className="h-11" />
              </div>
            ) : (
              <>
                <Section icon={<MapPin />} title="Auf der Karte" count={shownLocated.length}>
                  {shownLocated.map((l) => (
                    <li key={l.id}>
                      <button
                        type="button"
                        aria-pressed={selected === l.id}
                        onClick={() => setSelected(selected === l.id ? null : l.id)}
                        className={cn(
                          'flex w-full items-center gap-3 rounded-[12px] px-3 py-2 text-left text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring',
                          selected === l.id ? 'bg-primary/10' : 'hover:bg-primary/4',
                        )}
                      >
                        <span className={cn('size-2.5 shrink-0 rounded-full', selected === l.id ? 'bg-highlight' : 'bg-primary')} aria-hidden />
                        <LabName lab={l} />
                      </button>
                    </li>
                  ))}
                </Section>

                {missing.length > 0 && (
                  <>
                    <Alert variant="due" className="mt-5">
                      <Info />
                      <AlertDescription>
                        Seit 2021 werden Standorte nicht mehr automatisch ermittelt. Labore ohne Standort fehlen auf der Karte.
                      </AlertDescription>
                    </Alert>
                    <Section icon={<MapPinOff />} title="Ohne Standort" count={shownMissing.length} className="mt-4">
                      {shownMissing.map((l) => (
                        <li key={l.id}>
                          <Link
                            to={`/labore/${l.id}`}
                            className="group flex items-center gap-3 rounded-[12px] px-3 py-2 text-sm outline-none hover:bg-primary/4 focus-visible:ring-2 focus-visible:ring-ring"
                          >
                            <LabName lab={l} />
                            <ChevronRight className="size-4 shrink-0 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100" />
                          </Link>
                        </li>
                      ))}
                    </Section>
                  </>
                )}
                {q && !shownLocated.length && !shownMissing.length && <EmptyState title="Kein Labor gefunden" className="mt-4" />}
              </>
            )}
          </div>
        </Card>
      </div>
    </main>
  );
}

function Section({
  icon,
  title,
  count,
  className,
  children,
}: {
  icon: ReactNode;
  title: string;
  count: number;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section className={className} aria-label={title}>
      <h2 className="flex items-center gap-2 px-1 pb-1.5 text-[13px] font-medium text-muted-foreground [&_svg]:size-3.5">
        {icon}
        {title}
        <span className="num ml-auto">{count}</span>
      </h2>
      <ul className="grid gap-0.5">{children}</ul>
    </section>
  );
}

function LabName({ lab }: { lab: LabRow }) {
  const p = place(lab);
  return (
    <span className="min-w-0 flex-1">
      <span className="block truncate font-medium">{lab.name}</span>
      {p && <span className="num block truncate text-xs text-muted-foreground">{p}</span>}
    </span>
  );
}
