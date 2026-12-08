import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router';
import { Ban, CalendarCheck, Handshake, Loader2, Medal, ReceiptText, TestTubeDiagonal, UserPlus } from 'lucide-react';
import { useAccess, useContactStats, useDentistStats, useLabOptions, type StatsFilter } from '@/api/hooks';
import { FilterSelect } from '@/components/app/filter-select';
import { PageHeader } from '@/components/app/page-header';
import { CONTACT_SCALE, DENTIST_SCALE, MonthlyChart, PhaseLegend, StageCompare, StatTile, fmt, pct, share, sum, type TrendPoint } from '@/components/app/stats/charts';
import { Segmented } from '@/components/ui/segmented';
import { Card } from '@/components/ui/card';
import { Combobox } from '@/components/ui/combobox';
import { EmptyState } from '@/components/ui/empty-state';
import { DateRangePicker, isoDay } from '@/components/ui/date-time-picker';
import { Skeleton } from '@/components/ui/skeleton';
import { formatDate } from '@/lib/format';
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

export function StatsPage({ kind = 'contact' }: { kind?: 'contact' | 'dentist' }) {
  const access = useAccess()!;
  const admin = access.isAdmin;
  const dentist = kind === 'dentist';
  const scale = dentist ? DENTIST_SCALE : CONTACT_SCALE;
  const noun = dentist ? { one: 'Zahnarzt', many: 'Zahnärzte', new: 'Neue Zahnärzte' } : { one: 'Kontakt', many: 'Kontakte', new: 'Neue Kontakte' };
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
  const contactStats = useContactStats(filter, !dentist);
  const dentistStats = useDentistStats(filter, dentist);
  const { data, isLoading, isFetching, isError, refetch } = dentist ? dentistStats : contactStats;

  const [pFrom, pTo] = previousRange(from, to);
  const vs = `ggü. ${formatDate(pFrom)}–${formatDate(pTo)}`;
  const cur = data?.current ?? [];
  const prev = data?.previous ?? [];
  const total = sum(cur);
  const prevTotal = sum(prev);
  const advanced = (xs: number[]) => (xs[2] ?? 0) + (xs[3] ?? 0) + (xs[4] ?? 0);
  const relation = (xs: number[]) => sum(xs.slice(2, 6));
  const customers = (xs: number[]) => (xs[4] ?? 0) + (xs[5] ?? 0);
  const [chartMode, setChartMode] = useState<'count' | 'share'>('count');

  // Verlauf je Monat für die Sparklines der Kennzahlen (Anteile in Prozentpunkten 0–1)
  const months = data?.months ?? [];
  const trend = (f: (xs: number[]) => number): TrendPoint[] => months.map((m) => ({ label: m.label, value: f(m.counts) }));
  const trendShare = (f: (xs: number[]) => number): TrendPoint[] => months.map((m) => ({ label: m.label, value: share(f(m.counts), sum(m.counts)) }));

  const change = (a: number, b: number) => {
    if (!b) return null;
    const d = (a - b) / b;
    const flat = Math.abs(d) < 0.005;
    return { text: flat ? '±0 %' : `${d > 0 ? '+' : ''}${pct(d).replace('-', '−')}`, dir: (flat ? 0 : d > 0 ? 1 : -1) as 1 | 0 | -1, vs };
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
        title={dentist ? 'Zahnarzt-Statistik' : 'Statistiken'}
        description={
          <>
            {dentist ? 'Neue Zahnärzte nach Anlagedatum' : 'Neue Kontakte nach Eingangsdatum'}, {formatDate(fromIso(from))}–{formatDate(fromIso(to))}
            {isFetching && !isLoading && <Loader2 className="ml-2 inline size-3.5 animate-spin align-[-2px]" />}
          </>
        }
      />

      <div role="toolbar" aria-label="Filter" className="mt-6 flex flex-wrap items-center gap-2">
        <FilterSelect label="Zeitraum" value={range} options={RANGES} onChange={(v) => set({ zeitraum: v === '6m' ? null : v, von: null, bis: null })} />
        {range === 'eigen' && (
          <div className="flex items-center gap-1.5 text-[13px] text-muted-foreground">
            <DateRangePicker
              size="sm"
              clearable={false}
              aria-label="Zeitraum von bis"
              className="min-w-[220px]"
              value={{ from, to }}
              max={isoDay(new Date())}
              onChange={(r) => r.from && r.to && set({ von: r.from, bis: r.to })}
            />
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
            {!dentist && (
              <>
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
          {dentist ? (
            <section aria-label="Kennzahlen" className="grid grid-cols-2 gap-4 xl:grid-cols-4">
              <StatTile hero icon={UserPlus} label="Neue Zahnärzte" value={fmt(total)} delta={change(total, prevTotal)} trend={trend(sum)} />
              <StatTile
                label="Beziehung oder weiter"
                icon={Handshake}
                tone="var(--area-dentists)"
                value={pct(share(relation(cur), total))}
                delta={points(share(relation(cur), total), share(relation(prev), prevTotal))}
                hint={!prevTotal ? `${fmt(relation(cur))} Zahnärzte` : undefined}
                trend={trendShare(relation)}
                formatTrend={pct}
              />
              <StatTile icon={TestTubeDiagonal} tone="var(--area-labs)" label="Testkunden" value={fmt(cur[3] ?? 0)} delta={change(cur[3] ?? 0, prev[3] ?? 0)} hint={`${pct(share(cur[3] ?? 0, total))} der neuen Zahnärzte`} trend={trend((xs) => xs[3] ?? 0)} />
              <StatTile icon={Medal} tone="var(--area-dates)" label="A- und B-Kunden" value={fmt(customers(cur))} delta={change(customers(cur), customers(prev))} hint={`${pct(share(customers(cur), total))} der neuen Zahnärzte`} trend={trend(customers)} />
            </section>
          ) : (
          <section aria-label="Kennzahlen" className="grid grid-cols-2 gap-4 xl:grid-cols-4">
            <StatTile hero icon={UserPlus} label="Neue Kontakte" value={fmt(total)} delta={change(total, prevTotal)} trend={trend(sum)} />
            <StatTile
              label="Termin vereinbart oder weiter"
              icon={CalendarCheck}
              tone="var(--area-dates)"
              value={pct(share(advanced(cur), total))}
              delta={points(share(advanced(cur), total), share(advanced(prev), prevTotal))}
              hint={!prevTotal ? `${fmt(advanced(cur))} Kontakte` : undefined}
              trend={trendShare(advanced)}
              formatTrend={pct}
            />
            <StatTile icon={ReceiptText} tone="var(--area-dentists)" label="Auftrag erhalten" value={fmt(cur[4] ?? 0)} delta={change(cur[4] ?? 0, prev[4] ?? 0)} hint={`${pct(share(cur[4] ?? 0, total))} der neuen Kontakte`} trend={trend((xs) => xs[4] ?? 0)} />
            <StatTile
              label="Kein Interesse"
              icon={Ban}
              tone="var(--area-coral)"
              value={pct(share(cur[5] ?? 0, total))}
              delta={points(share(cur[5] ?? 0, total), share(prev[5] ?? 0, prevTotal))}
              goodWhenUp={false}
              hint={!prevTotal ? `${fmt(cur[5] ?? 0)} Kontakte` : undefined}
              trend={trendShare((xs) => xs[5] ?? 0)}
              formatTrend={pct}
            />
          </section>
          )}

          <div className="grid gap-4 xl:grid-cols-3">
            <Card className="p-6 xl:col-span-2">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-[15px] font-semibold">{noun.new} je Monat</h2>
                  <p className="text-[13px] text-muted-foreground">
                    {chartMode === 'share' ? 'Zusammensetzung nach heutiger Stufe, jeder Monat 100 %' : 'Anzahl nach heutiger Stufe'}
                  </p>
                </div>
                <Segmented
                  aria-label="Darstellung"
                  value={chartMode}
                  onChange={setChartMode}
                  options={[
                    { value: 'count', label: 'Anzahl' },
                    { value: 'share', label: 'Anteil' },
                  ]}
                />
              </div>
              <div className="mt-5">
                {data.months.some((m) => sum(m.counts) > 0) ? (
                  <MonthlyChart months={data.months} scale={scale} mode={chartMode} />
                ) : (
                  <p className="py-10 text-center text-muted-foreground">Keine {noun.many} im Zeitraum.</p>
                )}
              </div>
              <PhaseLegend scale={scale} className="mt-3 justify-center" />
            </Card>

            <Card className="p-6">
              <h2 className="text-[15px] font-semibold">Wo die {noun.many} heute stehen</h2>
              <p className="mb-5 text-[13px] text-muted-foreground">Anteil je {dentist ? 'Stufe' : 'Phase'}, Marke = Vergleichszeitraum</p>
              <StageCompare current={cur} previous={prev} scale={scale} previousLabel={`${formatDate(pFrom)}–${formatDate(pTo)}`} />
            </Card>
          </div>

          <Card className="overflow-x-auto">
            <h2 className="px-6 pb-3 pt-5 text-[15px] font-semibold">Monate im Einzelnen</h2>
            <table className="w-full text-[13px]">
              <thead>
                <tr className="border-y border-border bg-[color-mix(in_oklab,var(--muted)_50%,var(--card))] text-left text-xs text-muted-foreground">
                  <th scope="col" className="px-6 py-2.5 font-medium">Monat</th>
                  <th scope="col" className="px-3 py-2.5 text-right font-medium">{noun.many}</th>
                  {admin && !dentist && <th scope="col" className="px-3 py-2.5 text-right font-medium">Ohne Labor</th>}
                  {scale.labels.map((l) => (
                    <th key={l} scope="col" className="px-3 py-2.5 text-right font-medium">
                      {l}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="num">
                {[...data.months].reverse().map((m) => {
                  const t = sum(m.counts);
                  return (
                    <tr key={m.label} className="border-t border-border first:border-t-0 hover:bg-muted/50">
                      <th scope="row" className="px-6 py-2.5 text-left font-medium">
                        {m.label}
                      </th>
                      <td className="px-3 py-2.5 text-right font-semibold">{fmt(t)}</td>
                      {admin && !dentist && <td className="px-3 py-2.5 text-right">{fmt(m.withoutLab)}</td>}
                      {m.counts.map((v, i) => (
                        <td key={i} className="px-3 py-2.5 text-right">
                          {fmt(v)} <span className="text-muted-foreground">({pct(share(v, t))})</span>
                        </td>
                      ))}
                    </tr>
                  );
                })}
                <tr className="border-t border-border bg-muted/40 font-semibold">
                  <th scope="row" className="px-6 py-2.5 text-left">
                    Gesamt
                  </th>
                  <td className="px-3 py-2.5 text-right">{fmt(sum(data.months.map((m) => sum(m.counts))))}</td>
                  {admin && !dentist && <td className="px-3 py-2.5 text-right">{fmt(sum(data.months.map((m) => m.withoutLab)))}</td>}
                  {scale.labels.map((l, i) => (
                    <td key={l} className="px-3 py-2.5 text-right">
                      {fmt(sum(data.months.map((m) => m.counts[i] ?? 0)))}
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
            <p className="border-t border-border px-6 py-3 text-[12px] text-muted-foreground">
              {dentist
                ? 'Gezählt wird jeder Zahnarzt im Monat seiner Anlage, mit der Stufe, in der er heute steht. Zahnärzte mit „Kein Interesse“ sind nicht enthalten.'
                : 'Gezählt wird jeder Kontakt im Monat seines Eingangs, mit der Phase, in der er heute steht. Kennzahlen und Anteile nur für Kontakte mit Labor.'}
            </p>
          </Card>
        </div>
      )}
    </main>
  );
}
