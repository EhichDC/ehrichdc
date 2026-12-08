import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import { DENTIST_PHASES, PHASES } from '@/lib/phases';
import { cn } from '@/lib/utils';

/*
 * Diagramme nach dem Diagramm-Leitfaden (dataviz):
 * - Phasen sind geordnet → ordinale Rampe eines Farbtons (--chart-1…5), „Kein Interesse“ grau (--chart-off).
 *   Beide Rampen sind gegen die Kartenfläche geprüft (validate_palette --ordinal, hell und dunkel).
 * - Säulen ≤ 24px, 4px runde Datenkante, 2px Flächen-Lücke zwischen Segmenten, Haarlinien-Raster.
 * - Text trägt nie die Datenfarbe; Legende immer da; jeder Wert auch in der Tabelle.
 */

export const PHASE_FILL = ['var(--chart-1)', 'var(--chart-2)', 'var(--chart-3)', 'var(--chart-4)', 'var(--chart-5)', 'var(--chart-off)'];
/** Textfarbe innerhalb einer Fläche (weiß oder fast schwarz je nach Helligkeit, je Theme). */
const PHASE_INK = ['var(--chart-ink-1)', 'var(--chart-ink-2)', 'var(--chart-ink-3)', 'var(--chart-ink-4)', 'var(--chart-ink-5)', 'var(--chart-ink-off)'];

/** Skala eines Diagramms: Beschriftung, Fläche und Schrift je Stufe (Index 0 = Stufe 1). */
export interface ChartScale {
  /** Mehrzahl für Beschriftungen, z. B. „Kontakte“ */
  unit: string;
  labels: string[];
  fills: string[];
  inks: string[];
  /** Stapelreihenfolge von unten (Indizes): das Ergebnis dunkel an der Grundlinie. */
  stack: number[];
}
// Kontakte: Auftrag erhalten (dunkel, das Ergebnis) unten bis Neu, „Kein Interesse“ obenauf.
export const CONTACT_SCALE: ChartScale = { unit: 'Kontakte', labels: PHASES.map((p) => p.label), fills: PHASE_FILL, inks: PHASE_INK, stack: [4, 3, 2, 1, 0, 5] };
/** Zahnärzte: sechs Stufen Fremd … A-Kunde auf der vollen Rampe (Kein Interesse zählt der Server nicht). */
export const DENTIST_SCALE: ChartScale = {
  unit: 'Zahnärzte',
  labels: DENTIST_PHASES.slice(0, 6),
  fills: [1, 2, 3, 4, 5, 6].map((n) => `var(--chart-${n})`),
  inks: [1, 2, 3, 4, 5, 6].map((n) => `var(--chart-ink-${n})`),
  stack: [5, 4, 3, 2, 1, 0],
};

const nf = new Intl.NumberFormat('de-DE');
const pf = new Intl.NumberFormat('de-DE', { maximumFractionDigits: 0 });
export const fmt = (n: number) => nf.format(n);
export const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
export const share = (part: number, whole: number) => (whole ? part / whole : 0);
export const pct = (x: number) => `${pf.format(x * 100)} %`;

/* ---------- Legende ---------- */

export function PhaseLegend({ className, scale = CONTACT_SCALE }: { className?: string; scale?: ChartScale }) {
  return (
    <ul className={cn('flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[13px] text-muted-foreground', className)} aria-label="Legende">
      {scale.labels.map((label, i) => (
        <li key={label} className="flex items-center gap-1.5">
          <span className="size-2.5 rounded-[3px]" style={{ background: scale.fills[i] }} aria-hidden />
          {label}
        </li>
      ))}
    </ul>
  );
}

/* ---------- Kennzahl ---------- */

/** Ein Monatswert für die Sparkline einer Kennzahl. */
export interface TrendPoint {
  label: string;
  value: number;
}

export function StatTile({
  label,
  value,
  delta,
  goodWhenUp = true,
  hint,
  trend,
  formatTrend = fmt,
  icon: Icon,
  tone = 'var(--area)',
  hero,
}: {
  label: string;
  value: string;
  /** Veränderung gegenüber dem Vergleichszeitraum, schon formatiert, z.B. „+12 %“. `dir`: Richtung. */
  delta?: { text: string; dir: 1 | 0 | -1; vs: string } | null;
  goodWhenUp?: boolean;
  hint?: ReactNode;
  /** Verlauf je Monat (älteste zuerst); ab zwei Punkten als Sparkline rechts neben dem Wert. */
  trend?: TrendPoint[];
  formatTrend?: (n: number) => string;
  /** Icon im farbigen Chip vor dem Label */
  icon?: LucideIcon;
  /** Farbton des Chips, z.B. `var(--area-dates)`; Standard: Bereichsfarbe */
  tone?: string;
  /** Wichtigste Kennzahl der Zeile: Farblicht der Bereichsfarbe in der Kachel */
  hero?: boolean;
}) {
  const good = delta && delta.dir !== 0 && (delta.dir === 1) === goodWhenUp;
  const [hover, setHover] = useState<number | null>(null);
  const shown = hover !== null && trend?.[hover];
  return (
    <div
      className={cn(
        'surface relative isolate overflow-hidden rounded-card p-5',
        hero &&
          'before:absolute before:inset-0 before:-z-10 before:bg-[radial-gradient(120%_120%_at_0%_0%,color-mix(in_oklab,var(--area)_16%,transparent),transparent_60%),radial-gradient(80%_100%_at_100%_100%,color-mix(in_oklab,var(--area-dentists)_10%,transparent),transparent_70%)]',
      )}
    >
      <p className="flex items-center gap-2 text-[13px] font-medium text-muted-foreground">
        {Icon && (
          <span className="tone-chip grid size-7 place-items-center rounded-lg" style={{ '--tone': tone } as React.CSSProperties} aria-hidden>
            <Icon className="size-4" strokeWidth={1.9} />
          </span>
        )}
        {label}
      </p>
      <div className="mt-1.5 flex items-end justify-between gap-3">
        <p className="num text-[28px] font-semibold leading-8 tracking-[-0.02em]">{value}</p>
        {trend && trend.length > 1 && <Sparkline points={trend} hover={hover} onHover={setHover} label={label} format={formatTrend} />}
      </div>
      <div className="mt-1.5 min-h-[20px] text-[13px] text-muted-foreground">
        {shown ? (
          <p>
            <b className="num font-semibold text-foreground">{formatTrend(shown.value)}</b> im {shown.label}
          </p>
        ) : (
          <>
            {delta && (
              <p>
                <span className={cn('font-semibold', delta.dir === 0 ? 'text-muted-foreground' : good ? 'text-success-ink' : 'text-destructive')}>
                  {delta.dir === 1 ? '▲' : delta.dir === -1 ? '▼' : '■'} {delta.text}
                </span>{' '}
                {delta.vs}
              </p>
            )}
            {hint && <p className={cn(delta && 'mt-0.5')}>{hint}</p>}
          </>
        )}
      </div>
    </div>
  );
}

/** Kleine Verlaufslinie: Linie in der zurückgenommenen Farbe, der jüngste Monat als Punkt in Petrol. */
function Sparkline({
  points,
  hover,
  onHover,
  label,
  format,
  width = 104,
  height = 36,
}: {
  points: TrendPoint[];
  hover: number | null;
  onHover: (i: number | null) => void;
  label: string;
  format: (n: number) => string;
  width?: number;
  height?: number;
}) {
  const pad = 4;
  const vals = points.map((p) => p.value);
  const lo = Math.min(...vals);
  const hi = Math.max(...vals);
  const x = (i: number) => pad + (i / (points.length - 1)) * (width - pad * 2);
  const y = (v: number) => (hi === lo ? height / 2 : pad + (1 - (v - lo) / (hi - lo)) * (height - pad * 2));
  const d = points.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(p.value).toFixed(1)}`).join('');
  const last = points.length - 1;
  const at = hover ?? last;
  const step = (width - pad * 2) / (points.length - 1);
  return (
    <svg
      width={width}
      height={height}
      className="shrink-0 overflow-visible"
      role="img"
      aria-label={`${label} je Monat: ${points.map((p) => `${p.label} ${format(p.value)}`).join(', ')}`}
      onPointerLeave={() => onHover(null)}
    >
      <path d={d} fill="none" stroke="var(--muted-foreground)" strokeOpacity={0.45} strokeWidth={1.5} strokeLinejoin="round" strokeLinecap="round" />
      {hover !== null && <line x1={x(at)} x2={x(at)} y1={0} y2={height} stroke="var(--chart-grid)" strokeWidth={1} />}
      <circle cx={x(at)} cy={y(points[at]!.value)} r={3.5} fill="var(--primary)" stroke="var(--card)" strokeWidth={2} />
      {points.map((p, i) => (
        <rect key={p.label} x={x(i) - step / 2} y={0} width={step} height={height} fill="transparent" onPointerEnter={() => onHover(i)} />
      ))}
    </svg>
  );
}

/* ---------- Monatssäulen (gestapelt nach Phase) ---------- */

function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [w, setW] = useState(0);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setW(e!.contentRect.width));
    ro.observe(el);
    setW(el.getBoundingClientRect().width);
    return () => ro.disconnect();
  }, []);
  return [ref, w] as const;
}

/** Schöne Achsenteilung: 1, 2, 2.5, 5 × 10^n */
function niceStep(max: number, ticks = 4) {
  const raw = max / ticks || 1;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= raw)!;
  return step < 1 ? 1 : step;
}

/** Rechteck mit runden oberen Ecken (Datenkante), unten eckig (Grundlinie). */
function topRounded(x: number, y: number, w: number, h: number, r: number) {
  const rr = Math.min(r, h, w / 2);
  return `M${x},${y + h}V${y + rr}Q${x},${y} ${x + rr},${y}H${x + w - rr}Q${x + w},${y} ${x + w},${y + rr}V${y + h}Z`;
}


export function MonthlyChart({
  months,
  height = 260,
  scale = CONTACT_SCALE,
  mode = 'count',
}: {
  months: { label: string; counts: number[] }[];
  height?: number;
  scale?: ChartScale;
  /** `share`: jede Säule auf 100 % gestreckt, zeigt die Zusammensetzung je Monat. */
  mode?: 'count' | 'share';
}) {
  const [ref, width] = useWidth<HTMLDivElement>();
  const [hover, setHover] = useState<number | null>(null);
  const shareMode = mode === 'share';
  const M = { top: shareMode ? 12 : 22, right: 8, bottom: 28, left: 44 };
  const totals = months.map((m) => sum(m.counts));
  const values = shareMode ? months.map((m, i) => m.counts.map((c) => share(c, totals[i]!) * 100)) : months.map((m) => m.counts);
  const step = shareMode ? 25 : niceStep(Math.max(1, ...totals));
  const max = shareMode ? 100 : Math.ceil(Math.max(1, ...totals) / step) * step;
  const ticks = Array.from({ length: Math.round(max / step) + 1 }, (_, i) => i * step);
  const plotW = Math.max(0, width - M.left - M.right);
  const plotH = height - M.top - M.bottom;
  const band = months.length ? plotW / months.length : 0;
  const barW = Math.min(24, band * 0.6);
  const y = (v: number) => M.top + plotH - (v / max) * plotH;
  const short = (label: string) => {
    const [mon, year] = label.split(' ');
    return `${mon?.slice(0, 3)} ${year?.slice(2) ?? ''}`.trim();
  };
  const every = band < 44 ? Math.ceil(44 / band) : 1;

  return (
    <div ref={ref} className="relative">
      {width > 0 && (
        <svg width={width} height={height} role="img" aria-label={`Neue ${scale.unit} je Monat nach Stufe. Werte in der Tabelle darunter.`}>
          {ticks.map((t) => (
            <g key={t}>
              <line x1={M.left} x2={width - M.right} y1={y(t)} y2={y(t)} stroke="var(--chart-grid)" strokeWidth={1} shapeRendering="crispEdges" />
              <text x={M.left - 8} y={y(t)} dy="0.32em" textAnchor="end" className="num fill-muted-foreground text-[11px]">
                {shareMode ? `${t} %` : fmt(t)}
              </text>
            </g>
          ))}
          {months.map((m, i) => {
            const cx = M.left + band * i + band / 2;
            const x = cx - barW / 2;
            const vs = values[i]!;
            const visible = scale.stack.filter((p) => vs[p]! > 0);
            let acc = 0;
            return (
              <g key={m.label}>
                {visible.map((p, k) => {
                  const v = vs[p]!;
                  const y0 = y(acc);
                  acc += v;
                  const y1 = y(acc);
                  const top = k === visible.length - 1;
                  // 2px Lücke in Flächenfarbe zwischen Segmenten
                  const gapBottom = k > 0 ? 1 : 0;
                  const gapTop = top ? 0 : 1;
                  const h = y0 - y1 - gapBottom - gapTop;
                  if (h <= 0) return null;
                  const yy = y1 + gapTop;
                  return top ? (
                    <path key={p} d={topRounded(x, yy, barW, h, 4)} fill={scale.fills[p]} opacity={hover === null || hover === i ? 1 : 0.45} />
                  ) : (
                    <rect key={p} x={x} y={yy} width={barW} height={h} fill={scale.fills[p]} opacity={hover === null || hover === i ? 1 : 0.45} />
                  );
                })}
                {/* Summe direkt über der Säule (nur wenn Platz ist), Schrift in Textfarbe */}
                {!shareMode && totals[i]! > 0 && band >= 36 && (
                  <text x={cx} y={y(totals[i]!) - 6} textAnchor="middle" className={cn('num text-[11px] font-medium', hover === i ? 'fill-foreground' : 'fill-muted-foreground')}>
                    {fmt(totals[i]!)}
                  </text>
                )}
                {i % every === 0 && (
                  <text x={cx} y={height - 8} textAnchor="middle" className="fill-muted-foreground text-[11px]">
                    {short(m.label)}
                  </text>
                )}
                {/* Trefferfläche: das ganze Band, nicht nur die Säule */}
                <rect
                  x={M.left + band * i}
                  y={M.top}
                  width={band}
                  height={plotH}
                  fill="transparent"
                  tabIndex={0}
                  role="button"
                  aria-label={`${m.label}: ${fmt(totals[i]!)} ${scale.unit}`}
                  className="cursor-default outline-none"
                  onPointerEnter={() => setHover(i)}
                  onPointerLeave={() => setHover(null)}
                  onFocus={() => setHover(i)}
                  onBlur={() => setHover(null)}
                />
              </g>
            );
          })}
        </svg>
      )}
      {hover !== null && months[hover] && (
        <ChartTooltip
          scale={scale}
          left={Math.min(Math.max(M.left + band * hover + band / 2, 110), width - 110)}
          title={months[hover]!.label}
          total={totals[hover]!}
          counts={months[hover]!.counts}
          withShare={shareMode}
        />
      )}
    </div>
  );
}

function ChartTooltip({
  left,
  title,
  total,
  counts,
  scale,
  withShare,
}: {
  left: number;
  title: string;
  total: number;
  counts: number[];
  scale: ChartScale;
  withShare?: boolean;
}) {
  return (
    <div
      role="tooltip"
      className="bg-card shadow-float ring-1 ring-[var(--control-line)] pointer-events-none absolute top-0 z-10 w-[220px] -translate-x-1/2 rounded-lg px-3 py-2.5 text-[13px]"
      style={{ left }}
    >
      <p className="flex justify-between gap-3">
        <span className="text-muted-foreground">{title}</span>
        <b className="num font-semibold">{fmt(total)}</b>
      </p>
      <ul className="mt-1.5 grid gap-0.5">
        {scale.labels.map((label, i) => (
          <li key={label} className="flex items-center gap-2">
            <span className="h-0.5 w-2.5 rounded-full" style={{ background: scale.fills[i] }} aria-hidden />
            <span className="flex-1 truncate text-muted-foreground">{label}</span>
            {withShare && <span className="num text-muted-foreground">{pct(share(counts[i] ?? 0, total))}</span>}
            <b className="num w-7 text-right font-semibold">{fmt(counts[i] ?? 0)}</b>
          </li>
        ))}
      </ul>
    </div>
  );
}

/* ---------- Anteile je Zeitraum (hoher Segmentbalken) ---------- */

export function ShareBar({ label, counts, scale = CONTACT_SCALE }: { label: string; counts: number[]; scale?: ChartScale }) {
  const [ref, width] = useWidth<HTMLDivElement>();
  const total = sum(counts);
  const [hover, setHover] = useState<number | null>(null);
  return (
    <div>
      <p className="mb-1.5 flex justify-between text-[13px]">
        <span className="font-medium">{label}</span>
        <span className="num text-muted-foreground">{fmt(total)} {scale.unit}</span>
      </p>
      <div ref={ref} className="relative flex h-7 gap-0.5" role="img" aria-label={`${label}: ${scale.labels.map((l, i) => `${l} ${pct(share(counts[i] ?? 0, total))}`).join(', ')}`}>
        {total === 0 ? (
          <div className="h-full flex-1 rounded-[4px] bg-[var(--chart-grid)]" />
        ) : (
          counts.map((v, i) => {
            if (!v) return null;
            const s = share(v, total);
            const w = s * width;
            return (
              <div
                key={i}
                className="relative flex h-full min-w-[3px] items-center overflow-visible rounded-[4px] pl-1.5"
                style={{ flexGrow: v, flexBasis: 0, background: scale.fills[i], color: scale.inks[i], opacity: hover === null || hover === i ? 1 : 0.5 }}
                onPointerEnter={() => setHover(i)}
                onPointerLeave={() => setHover(null)}
              >
                {w >= 44 && <span className="num text-[12px] font-semibold">{pct(s)}</span>}
                {hover === i && (
                  <span
                    role="tooltip"
                    className="bg-card shadow-float ring-1 ring-[var(--control-line)] pointer-events-none absolute bottom-[calc(100%+6px)] left-1/2 z-10 -translate-x-1/2 whitespace-nowrap rounded-md px-2.5 py-1.5 text-[12px] text-foreground"
                  >
                    <b className="num font-semibold">{fmt(v)}</b> <span className="text-muted-foreground">· {pct(s)} · {scale.labels[i]}</span>
                  </span>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

/* ---------- Stufen im Vergleich (Meter-Liste) ---------- */

/**
 * Je Stufe eine Zeile: Anteil im gewählten Zeitraum als Balken in der Stufenfarbe, der Vergleichszeitraum als
 * dünne Marke auf derselben Spur. Liest sich schneller als zwei Segmentbalken untereinander.
 */
export function StageCompare({ current, previous, scale = CONTACT_SCALE, previousLabel }: { current: number[]; previous: number[]; scale?: ChartScale; previousLabel: string }) {
  const tc = sum(current);
  const tp = sum(previous);
  const [hover, setHover] = useState<number | null>(null);
  return (
    <div>
      <ul className="grid gap-3.5">
        {scale.labels.map((label, i) => {
          const c = current[i] ?? 0;
          const p = previous[i] ?? 0;
          const sc = share(c, tc);
          const sp = share(p, tp);
          const d = Math.round((sc - sp) * 100);
          return (
            <li
              key={label}
              className={cn('grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 gap-y-1.5 transition-opacity', hover !== null && hover !== i && 'opacity-50')}
              onPointerEnter={() => setHover(i)}
              onPointerLeave={() => setHover(null)}
              aria-label={`${label}: ${fmt(c)} (${pct(sc)})${tp ? `, Vergleichszeitraum ${fmt(p)} (${pct(sp)})` : ''}`}
            >
              <span className="flex min-w-0 items-center gap-2 text-[13px]">
                <span className="size-2.5 shrink-0 rounded-[3px]" style={{ background: scale.fills[i] }} aria-hidden />
                <span className="truncate font-medium">{label}</span>
              </span>
              <span className="num text-right text-[13px]">
                <b className="font-semibold">{pct(sc)}</b>
                <span className="text-muted-foreground"> · {fmt(c)}</span>
                {tp > 0 && hover === i && (
                  <span className="text-muted-foreground">
                    {' '}
                    ({d > 0 ? '+' : d < 0 ? '−' : '±'}
                    {Math.abs(d)} Pkt.)
                  </span>
                )}
              </span>
              <span className="relative col-span-2 block h-2 rounded-full bg-[var(--chart-grid)]" aria-hidden>
                {c > 0 && <span className="absolute inset-y-0 left-0 rounded-full" style={{ width: `max(${sc * 100}%, 8px)`, background: scale.fills[i] }} />}
                {tp > 0 && (
                  <span
                    className="absolute -inset-y-1 w-0.5 -translate-x-1/2 rounded-full bg-foreground ring-2 ring-[var(--card)]"
                    style={{ left: `clamp(1px, ${sp * 100}%, calc(100% - 1px))` }}
                  />
                )}
              </span>
            </li>
          );
        })}
      </ul>
      <p className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-1 text-[12px] text-muted-foreground">
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-4 rounded-full bg-[var(--chart-3)]" aria-hidden /> Gewählter Zeitraum ({fmt(tc)})
        </span>
        {tp > 0 && (
          <span className="flex items-center gap-1.5">
            <span className="h-3 w-0.5 rounded-full bg-foreground" aria-hidden /> {previousLabel} ({fmt(tp)})
          </span>
        )}
      </p>
    </div>
  );
}
