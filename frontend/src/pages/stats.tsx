import { useMemo } from 'react';
import { useSearchParams } from 'react-router';
import { Loader2 } from 'lucide-react';
import { useAccess, useContactStats, useLabOptions, type StatsFilter } from '@/api/hooks';
import { FilterSelect } from '@/components/app/filter-select';
import { PageHeader } from '@/components/app/page-header';
import { MonthlyChart, PhaseLegend, ShareBar, StatTile, fmt, pct, share, sum } from '@/components/app/stats/charts';
import { Card } from '@/components/ui/card';
import { Combobox } from '@/components/ui/combobox';
import { EmptyState } from '@/components/ui/empty-state';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { formatDate } from '@/lib/format';
import { PHASES } from '@/lib/phases';
import { cn } from '@/lib/utils';

type Range = 'monat' | '3m' | '6m' | '12m' | 'jahr' | 'vorjahr' | 'eigen';

const RANGES: { value: Range; label: string }[] = [
  { value: '6m', label: 'Letzte 6 Monate' },
  { value: 'monat', label: 'Dieser Monat' },
  { value: '3m', label: 'Letzte 3 Monate' },
  { value: '12m', label: 'Letzte 12 Monate' },
  { value: 'jahr', label: 'Dieses Jahr' },
  { value: 'vorjahr', label: 'Letztes Jahr' },
  { value: 'eigen', label: 'Eigener Zeitraum' },
];

const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const fromIso = (s: string) => new Date(`${s}T00:00:00`);

/** Zeitraum je Voreinstellung. Monatsweise ab dem Monatsersten, damit die Monatstabelle keine angeschnittenen Monate hat. */
function rangeFor(r: Range, today = new Date()): [string, string] {
  const y = today.getFullYear();
  const m = today.getMonth();
  const monthsBack = (n: number) => new Date(y, m - n, 1);
  switch (r) {
    case 'monat':
      return [iso(monthsBack(0)), iso(today)];
    case '3m':
      return [iso(monthsBack(2)), iso(today)];
    case '12m':
      return [iso(monthsBack(11)), iso(today)];
    case 'jahr':
      return [iso(new Date(y, 0, 1)), iso(today)];
    case 'vorjahr':
      return [iso(new Date(y - 1, 0, 1)), iso(new Date(y - 1, 11, 31))];
    default:
      return [iso(monthsBack(5)), iso(today)];
  }
}

/** Vergleichszeitraum wie im Server: gleich viele Tage direkt davor. */
function previousRange(from: string, to: string): [Date, Date] {
  const a = fromIso(from);
  const b = fromIso(to);
  const days = Math.round((b.getTime() - a.getTime()) / 86_400_000) + 1;
  const pa = new Date(a);
  pa.setDate(pa.getDate() - days);
  const pb = new Date(b);
  pb.setDate(pb.getDate() - days);
  return [pa, pb];
}

const tri = (v: string | null) => (v === '1' ? true : v === '0' ? false : null);

export function StatsPage() {
  const access = useAccess()!;
  const admin = access.isAdmin;
  const [params, setParams] = useSearchParams();
  const set = (patch: Record<string, string | null>) =>
    setParams(
      (p) => {
        const n = new URLSearchParams(p);
        for (const [k, v] of Object.entries(patch)) (v === null ? n.delete(k) : n.set(k, v));
        return n;
      },
      { replace: true },
    );

  const range = (RANGES.some((r) => r.value === params.get('zeitraum')) ? params.get('zeitraum') : '6m') as Range;
  const [defFrom, defTo] = rangeFor(range);
  const from = range === 'eigen' ? (params.get('von') ?? defFrom) : defFrom;
  const to = range === 'eigen' ? (params.get('bis') ?? defTo) : defTo;
  const lab = params.get('labor');
  const queued = params.get('schleife');
  const active = params.get('aktiv');

  const labs = useLabOptions(admin);
  const labOptions = useMemo(
    () => [{ value: 'reset', label: 'Alle Labore' }, ...(labs.data ?? []).map((l) => ({ value: String(l.id), label: l.name, hint: l.city ?? undefined }))],
    [labs.data],
  );

  // Labore sehen nur sich selbst (der Server grenzt das nicht ein).
  const filter: StatsFilter = {
    from,
    to,
    labIds: admin ? (lab ? [Number(lab)] : []) : access.lab ? [access.lab.id] : [-1],
    queued: admin ? tri(queued) : null,
    activeLab: admin ? tri(active) : null,
  };
  const { data, isLoading, isFetching, isError, refetch } = useContactStats(filter);

  const [pFrom, pTo] = previousRange(from, to);
  const vs = `ggü. ${formatDate(pFrom)}–${formatDate(pTo)}`;
  const cur = data?.current ?? [];
  const prev = data?.previous ?? [];
  const total = sum(cur);
  const prevTotal = sum(prev);
  const advanced = (xs: number[]) => (xs[2] ?? 0) + (xs[3] ?? 0) + (xs[4] ?? 0);

  const change = (a: number, b: number) => {
    if (!b) return null;
    const d = (a - b) / b;
    return { text: `${d > 0 ? '+' : ''}${pct(d).replace('-', '−')}`, dir: (Math.abs(d) < 0.005 ? 0 : d > 0 ? 1 : -1) as 1 | 0 | -1, vs };
  };
  const points = (a: number, b: number) => {
    if (!prevTotal) return null;
    const d = (a - b) * 100;
    const t = new Intl.NumberFormat('de-DE', { maximumFractionDigits: 0, signDisplay: 'always' }).format(d).replace('-', '−');
    return { text: `${t} Pkt.`, dir: (Math.abs(d) < 0.5 ? 0 : d > 0 ? 1 : -1) as 1 | 0 | -1, vs };
  };

  return (
    <main className="min-w-0 flex-1 overflow-y-auto px-8 pb-10 pt-7">
      <PageHeader
        title="Statistiken"
        description={
          <>
            Neue Kontakte nach Eingangsdatum, {formatDate(fromIso(from))}–{formatDate(fromIso(to))}
            {isFetching && !isLoading && <Loader2 className="ml-2 inline size-3.5 animate-spin align-[-2px]" />}
          </>
        }
      />

      <div role="toolbar" aria-label="Filter" className="mt-6 flex flex-wrap items-center gap-2">
        <FilterSelect label="Zeitraum" value={range} options={RANGES} onChange={(v) => set({ zeitraum: v === '6m' ? null : v, von: null, bis: null })} />
        {range === 'eigen' && (
          <div className="flex items-center gap-1.5 text-[13px] text-muted-foreground">
            <Input type="date" aria-label="Von" className="h-8 w-[150px] text-[13px]" value={from} max={to} onChange={(e) => e.target.value && set({ von: e.target.value })} />
            bis
            <Input type="date" aria-label="Bis" className="h-8 w-[150px] text-[13px]" value={to} min={from} onChange={(e) => e.target.value && set({ bis: e.target.value })} />
          </div>
        )}
        {admin && (
          <>
            <div className="w-[240px]">
              <Combobox
                options={labOptions}
                value={lab ?? 'reset'}
                onChange={(v) => set({ labor: v && v !== 'reset' ? v : null })}
                loading={labs.isLoading}
                placeholder="Alle Labore"
                searchPlaceholder="Labor suchen …"
                className={cn('h-8 text-[13px]', lab && 'shadow-[0_0_0_1.5px_var(--primary)]')}
              />
            </div>
            <FilterSelect
              label="Kontaktverwaltung"
              value={queued ?? 'reset'}
              options={[
                { value: 'reset', label: 'Alle' },
                { value: '1', label: 'Mit' },
                { value: '0', label: 'Ohne' },
              ]}
              onChange={(v) => set({ schleife: v === 'reset' ? null : v })}
            />
            <FilterSelect
              label="Labore"
              value={active ?? 'reset'}
              options={[
                { value: 'reset', label: 'Alle' },
                { value: '1', label: 'Aktive' },
                { value: '0', label: 'Inaktive' },
              ]}
              onChange={(v) => set({ aktiv: v === 'reset' ? null : v })}
            />
          </>
        )}
      </div>

      {isError ? (
        <Card className="mt-6">
          <EmptyState title="Statistik konnte nicht geladen werden">
            <button className="text-primary underline-offset-2 hover:underline" onClick={() => refetch()}>
              Erneut versuchen
            </button>
          </EmptyState>
        </Card>
      ) : isLoading || !data ? (
        <div className="mt-6 grid gap-4">
          <div className="grid grid-cols-4 gap-4">
            {Array.from({ length: 4 }, (_, i) => (
              <Skeleton key={i} className="h-[124px] rounded-lg" />
            ))}
          </div>
          <Skeleton className="h-[360px] rounded-lg" />
        </div>
      ) : (
        <div className={cn('mt-6 grid gap-4 transition-opacity', isFetching && 'opacity-60')}>
          <section aria-label="Kennzahlen" className="grid grid-cols-2 gap-4 xl:grid-cols-4">
            <StatTile label="Neue Kontakte" value={fmt(total)} delta={change(total, prevTotal)} />
            <StatTile
              label="Termin vereinbart oder weiter"
              value={pct(share(advanced(cur), total))}
              delta={points(share(advanced(cur), total), share(advanced(prev), prevTotal))}
              hint={!prevTotal ? `${fmt(advanced(cur))} Kontakte` : undefined}
            />
            <StatTile label="Auftrag erhalten" value={fmt(cur[4] ?? 0)} delta={change(cur[4] ?? 0, prev[4] ?? 0)} hint={`${pct(share(cur[4] ?? 0, total))} der neuen Kontakte`} />
            <StatTile
              label="Kein Interesse"
              value={pct(share(cur[5] ?? 0, total))}
              delta={points(share(cur[5] ?? 0, total), share(prev[5] ?? 0, prevTotal))}
              goodWhenUp={false}
              hint={!prevTotal ? `${fmt(cur[5] ?? 0)} Kontakte` : undefined}
            />
          </section>

          <Card className="p-6">
            <div className="flex flex-wrap items-baseline justify-between gap-3">
              <h2 className="text-[15px] font-semibold">Neue Kontakte je Monat</h2>
              <PhaseLegend />
            </div>
            <div className="mt-4">
              {data.months.some((m) => sum(m.counts) > 0) ? <MonthlyChart months={data.months} /> : <p className="py-10 text-center text-muted-foreground">Keine Kontakte im Zeitraum.</p>}
            </div>
          </Card>

          <Card className="grid gap-5 p-6">
            <h2 className="text-[15px] font-semibold">Wo die Kontakte heute stehen</h2>
            <ShareBar label={`Ausgewählter Zeitraum`} counts={cur} />
            <ShareBar label={`Vergleichszeitraum (${formatDate(pFrom)}–${formatDate(pTo)})`} counts={prev} />
          </Card>

          <Card className="overflow-x-auto p-2">
            <table className="w-full text-[13px]">
              <caption className="px-4 pb-1 pt-3 text-left text-[15px] font-semibold text-foreground">Monate im Einzelnen</caption>
              <thead>
                <tr className="text-left text-muted-foreground">
                  <th scope="col" className="px-4 py-2.5 font-medium">Monat</th>
                  <th scope="col" className="px-3 py-2.5 text-right font-medium">Kontakte</th>
                  {admin && <th scope="col" className="px-3 py-2.5 text-right font-medium">Ohne Labor</th>}
                  {PHASES.map((p) => (
                    <th key={p.id} scope="col" className="px-3 py-2.5 text-right font-medium">
                      {p.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="num">
                {[...data.months].reverse().map((m) => {
                  const t = sum(m.counts);
                  return (
                    <tr key={m.label} className="border-t border-[var(--chart-grid)]">
                      <th scope="row" className="px-4 py-2.5 text-left font-medium">
                        {m.label}
                      </th>
                      <td className="px-3 py-2.5 text-right font-semibold">{fmt(t)}</td>
                      {admin && <td className="px-3 py-2.5 text-right">{fmt(m.withoutLab)}</td>}
                      {m.counts.map((v, i) => (
                        <td key={i} className="px-3 py-2.5 text-right">
                          {fmt(v)} <span className="text-muted-foreground">({pct(share(v, t))})</span>
                        </td>
                      ))}
                    </tr>
                  );
                })}
                <tr className="border-t-2 border-[var(--chart-grid)] font-semibold">
                  <th scope="row" className="px-4 py-2.5 text-left">
                    Gesamt
                  </th>
                  <td className="px-3 py-2.5 text-right">{fmt(sum(data.months.map((m) => sum(m.counts))))}</td>
                  {admin && <td className="px-3 py-2.5 text-right">{fmt(sum(data.months.map((m) => m.withoutLab)))}</td>}
                  {PHASES.map((p, i) => (
                    <td key={p.id} className="px-3 py-2.5 text-right">
                      {fmt(sum(data.months.map((m) => m.counts[i] ?? 0)))}
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
            <p className="px-4 pb-3 pt-2 text-[12px] text-muted-foreground">
              Gezählt wird jeder Kontakt im Monat seines Eingangs, mit der Phase, in der er heute steht. Kennzahlen und Anteile nur für Kontakte mit Labor.
            </p>
          </Card>
        </div>
      )}
    </main>
  );
}
