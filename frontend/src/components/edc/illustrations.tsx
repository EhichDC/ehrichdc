import { useId, type ReactNode } from 'react';
import { cn } from '@/lib/utils';

/*
 * Zahntechnik-Illustrationen, ein Stil für alle: feine Linie (1.5px), weiche Verläufe in Keramik-Tönen
 * (Elfenbein bis A3), Glas mit Lichtkante, Akzent in der Bereichsfarbe (--area) und ein farbiger Schein dahinter.
 * Farben kommen aus CSS-Variablen (--ill-*), damit hell und dunkel stimmen. Rein dekorativ: aria-hidden.
 */

export type IllustrationName = 'shade-fan' | 'search' | 'dates' | 'labs' | 'stats' | 'error' | 'success' | 'empty';

/** Vita-ähnliche Zahnfarben von hell nach dunkel (Keramik-Muster). */
const SHADES = ['var(--ill-shade-1)', 'var(--ill-shade-2)', 'var(--ill-shade-3)', 'var(--ill-shade-4)', 'var(--ill-shade-5)', 'var(--ill-shade-6)', 'var(--ill-shade-7)'];

const MOLAR =
  'M-22,-20 C-22,-34 -10,-36 -6,-30 C-3,-26 3,-26 6,-30 C10,-36 22,-34 22,-20 C22,-8 18,0 16,10 C14,22 12,34 8,34 C4,34 4,20 0,20 C-4,20 -4,34 -8,34 C-12,34 -14,22 -16,10 C-18,0 -22,-8 -22,-20 Z';
const CROWN = 'M-24,-6 C-24,-22 -11,-25 -6,-19 C-3,-15 3,-15 6,-19 C11,-25 24,-22 24,-6 C24,6 19,14 0,14 C-19,14 -24,6 -24,-6 Z';

function Defs({ id }: { id: string }) {
  return (
    <defs>
      <linearGradient id={`${id}-ivory`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="var(--ill-shade-1)" />
        <stop offset="1" stopColor="var(--ill-shade-4)" />
      </linearGradient>
      <linearGradient id={`${id}-glass`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="var(--ill-glass-hi)" />
        <stop offset="1" stopColor="var(--ill-glass)" />
      </linearGradient>
      <linearGradient id={`${id}-area`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="color-mix(in oklab, var(--area) 70%, white)" />
        <stop offset="1" stopColor="var(--area)" />
      </linearGradient>
      <radialGradient id={`${id}-glow`} cx="0.5" cy="0.5" r="0.5">
        <stop offset="0" stopColor="var(--area)" stopOpacity="0.22" />
        <stop offset="0.6" stopColor="var(--area-dentists)" stopOpacity="0.08" />
        <stop offset="1" stopColor="var(--area)" stopOpacity="0" />
      </radialGradient>
    </defs>
  );
}

/** Weicher Schatten am Boden */
const Ground = ({ x = 80, y = 104, w = 46 }: { x?: number; y?: number; w?: number }) => (
  <ellipse cx={x} cy={y} rx={w} ry={4.5} fill="var(--ill-ground)" />
);

/** Kleiner Funke (Glanzlicht) */
const Spark = ({ x, y, s = 1, color = 'var(--area)' }: { x: number; y: number; s?: number; color?: string }) => (
  <path
    transform={`translate(${x} ${y}) scale(${s})`}
    d="M0,-6 C0.6,-1.4 1.4,-0.6 6,0 C1.4,0.6 0.6,1.4 0,6 C-0.6,1.4 -1.4,0.6 -6,0 C-1.4,-0.6 -0.6,-1.4 0,-6 Z"
    fill={color}
  />
);

/** Ein Farbmuster-Plättchen: Griff oben, Zahnkrone unten (Spitze bei y=0). */
function ShadeTab({ id, fill, handle }: { id: string; fill: string; handle?: string }) {
  return (
    <g>
      <rect x={-6} y={0} width={12} height={30} rx={3} fill={handle ?? `url(#${id}-area)`} stroke="var(--ill-line)" strokeWidth={1.2} />
      <rect x={-3.5} y={4} width={7} height={2} rx={1} fill="white" opacity={0.55} />
      <path
        d="M-9,28 C-9,26 -7,25 -5,25 H5 C7,25 9,26 9,28 V40 C9,48 5,54 0,54 C-5,54 -9,48 -9,40 Z"
        fill={fill}
        stroke="var(--ill-line)"
        strokeWidth={1.2}
      />
      <path d="M-5.5,31 C-5.5,29.5 -4.5,29 -3.5,29 V44" stroke="white" strokeOpacity={0.7} strokeWidth={1.6} strokeLinecap="round" fill="none" />
    </g>
  );
}

function Molar({ id, crack }: { id: string; crack?: boolean }) {
  return (
    <g>
      <path d={MOLAR} fill={`url(#${id}-ivory)`} stroke="var(--ill-line)" strokeWidth={1.5} strokeLinejoin="round" />
      <path d="M-15,-22 C-15,-28 -10,-29 -8,-26" stroke="white" strokeOpacity={0.85} strokeWidth={2.2} strokeLinecap="round" fill="none" />
      {crack && <path d="M3,-27 L-2,-14 L4,-6 L-3,6 L1,14" stroke="var(--area-coral)" strokeWidth={1.8} strokeLinejoin="round" strokeLinecap="round" fill="none" />}
    </g>
  );
}

function Art({ name, id }: { name: IllustrationName; id: string }) {
  switch (name) {
    case 'shade-fan': {
      const angles = [-51, -34, -17, 0, 17, 34, 51];
      // Außen zuerst zeichnen, damit das mittlere Petrol-Plättchen obenauf liegt
      const order = angles.map((_, i) => i).sort((a, b) => Math.abs(angles[b]!) - Math.abs(angles[a]!));
      return (
        <>
          <circle cx={80} cy={64} r={58} fill={`url(#${id}-glow)`} />
          <Ground y={110} w={52} />
          <g transform="translate(80 30)">
            {order.map((i) => (
              <g key={i} transform={`rotate(${angles[i]}) translate(0 8)`}>
                <ShadeTab id={id} fill={SHADES[i]!} handle={i === 3 ? `url(#${id}-area)` : 'var(--ill-glass-hi)'} />
              </g>
            ))}
            <circle r={5} fill="var(--ill-glass-hi)" stroke="var(--ill-line)" strokeWidth={1.2} />
            <circle r={1.8} fill="var(--area)" />
          </g>
          <Spark x={132} y={26} s={0.9} />
          <Spark x={26} y={40} s={0.6} color="var(--area-coral)" />
        </>
      );
    }
    case 'search':
      return (
        <>
          <circle cx={78} cy={56} r={50} fill={`url(#${id}-glow)`} />
          <Ground x={74} />
          <g transform="translate(70 60)">
            <Molar id={id} />
          </g>
          <g transform="translate(100 66)">
            <line x1={11} y1={11} x2={24} y2={24} stroke="var(--ill-line)" strokeWidth={5} strokeLinecap="round" />
            <line x1={11} y1={11} x2={24} y2={24} stroke={`url(#${id}-area)`} strokeWidth={3} strokeLinecap="round" />
            <circle r={16} fill={`url(#${id}-glass)`} fillOpacity={0.8} stroke="var(--ill-line)" strokeWidth={1.5} />
            <path d="M-9,-6 A11,11 0 0 1 -3,-11" stroke="white" strokeWidth={2.2} strokeLinecap="round" fill="none" />
          </g>
          <Spark x={124} y={30} s={0.7} />
        </>
      );
    case 'dates':
      return (
        <>
          <circle cx={80} cy={58} r={50} fill={`url(#${id}-glow)`} />
          <Ground x={78} />
          <g transform="translate(46 28)">
            <rect width={66} height={70} rx={10} fill="var(--ill-glass-hi)" stroke="var(--ill-line)" strokeWidth={1.5} />
            <path d="M0,10 A10,10 0 0 1 10,0 H56 A10,10 0 0 1 66,10 V20 H0 Z" fill={`url(#${id}-area)`} stroke="var(--ill-line)" strokeWidth={1.5} />
            <rect x={14} y={-5} width={4} height={11} rx={2} fill="var(--ill-line)" />
            <rect x={48} y={-5} width={4} height={11} rx={2} fill="var(--ill-line)" />
            {[0, 1, 2].map((r) =>
              [0, 1, 2, 3].map((c) => (
                <circle key={`${r}${c}`} cx={13 + c * 13} cy={33 + r * 12} r={2.6} fill={r === 1 && c === 2 ? 'var(--area)' : 'var(--ill-dot)'} />
              )),
            )}
          </g>
          <g transform="translate(120 46) rotate(14)">
            <ShadeTab id={id} fill={SHADES[2]!} />
          </g>
          <Spark x={34} y={36} s={0.7} color="var(--area-coral)" />
        </>
      );
    case 'labs':
      return (
        <>
          <circle cx={80} cy={60} r={52} fill={`url(#${id}-glow)`} />
          <Ground y={106} w={50} />
          {/* Zirkon-Ronde mit ausgefrästen Kronen */}
          <g transform="translate(80 78)">
            <path d="M-46,0 V10 A46,14 0 0 0 46,10 V0" fill="var(--ill-shade-3)" stroke="var(--ill-line)" strokeWidth={1.5} />
            <ellipse rx={46} ry={14} fill={`url(#${id}-ivory)`} stroke="var(--ill-line)" strokeWidth={1.5} />
            <ellipse rx={36} ry={10} fill="none" stroke="var(--ill-line)" strokeOpacity={0.25} strokeWidth={1} />
            {[-22, 0, 22].map((x, i) => (
              <path key={x} transform={`translate(${x} ${i === 1 ? -2 : 1}) scale(0.32)`} d={CROWN} fill="var(--ill-shade-5)" stroke="var(--ill-line)" strokeWidth={3} />
            ))}
          </g>
          {/* Fräser */}
          <g transform="translate(108 14) rotate(28)">
            <rect x={-7} y={0} width={14} height={26} rx={3} fill={`url(#${id}-area)`} stroke="var(--ill-line)" strokeWidth={1.5} />
            <rect x={-3} y={26} width={6} height={22} fill="var(--ill-glass-hi)" stroke="var(--ill-line)" strokeWidth={1.5} />
            <path d="M-3,48 H3 L1.5,56 H-1.5 Z" fill="var(--ill-line)" />
            <path d="M-3,32 L3,36 M-3,38 L3,42" stroke="var(--ill-line)" strokeWidth={1} />
          </g>
          <Spark x={58} y={56} s={0.8} />
          <Spark x={40} y={36} s={0.5} color="var(--area-coral)" />
        </>
      );
    case 'stats':
      return (
        <>
          <circle cx={80} cy={58} r={50} fill={`url(#${id}-glow)`} />
          <Ground y={106} w={48} />
          {[0, 1, 2, 3].map((i) => {
            const h = 24 + i * 14;
            return (
              <g key={i} transform={`translate(${50 + i * 20} ${102 - h})`}>
                <rect x={-7} width={14} height={h} rx={4} fill={i === 3 ? `url(#${id}-area)` : SHADES[i * 2]!} stroke="var(--ill-line)" strokeWidth={1.4} />
                <rect x={-4} y={4} width={2.5} height={Math.max(6, h - 14)} rx={1.2} fill="white" opacity={0.6} />
              </g>
            );
          })}
          <path d="M42,62 C58,60 66,50 82,44 C96,39 104,30 122,24" stroke="var(--area-coral)" strokeWidth={2} strokeLinecap="round" fill="none" strokeDasharray="3 4" />
          <circle cx={122} cy={24} r={3.5} fill="var(--area-coral)" stroke="var(--ill-glass-hi)" strokeWidth={1.5} />
        </>
      );
    case 'error':
      return (
        <>
          <circle cx={80} cy={58} r={50} fill={`url(#${id}-glow)`} />
          <Ground />
          <g transform="translate(80 60)">
            <Molar id={id} crack />
          </g>
          <path d="M112,74 l5,-3 l2,5 z" fill="var(--ill-shade-3)" stroke="var(--ill-line)" strokeWidth={1.2} />
          <path d="M120,86 l4,-1 l0,4 z" fill="var(--ill-shade-3)" stroke="var(--ill-line)" strokeWidth={1.2} />
          <Spark x={44} y={30} s={0.6} color="var(--area-coral)" />
        </>
      );
    case 'success':
      return (
        <>
          <circle cx={80} cy={58} r={52} fill={`url(#${id}-glow)`} />
          <Ground y={100} w={40} />
          <g transform="translate(80 66)">
            <path d={CROWN} transform="scale(1.35)" fill={`url(#${id}-ivory)`} stroke="var(--ill-line)" strokeWidth={1.1} strokeLinejoin="round" />
            <path d="M-20,-14 C-20,-22 -13,-25 -9,-21" stroke="white" strokeWidth={2.6} strokeLinecap="round" fill="none" />
          </g>
          <Spark x={110} y={34} s={1.2} />
          <Spark x={50} y={30} s={0.7} color="var(--area-coral)" />
          <Spark x={118} y={66} s={0.5} color="var(--area-dentists)" />
        </>
      );
    default:
      return (
        <>
          <circle cx={80} cy={58} r={48} fill={`url(#${id}-glow)`} />
          <Ground />
          <g transform="translate(80 60)">
            <path d={MOLAR} fill="var(--ill-glass)" stroke="var(--ill-line)" strokeOpacity={0.6} strokeWidth={1.5} strokeDasharray="4 4" />
          </g>
          <Spark x={104} y={34} s={0.9} />
        </>
      );
  }
}

export function Illustration({ name, className, title }: { name: IllustrationName; className?: string; title?: ReactNode }) {
  const id = useId().replace(/:/g, '');
  return (
    <svg viewBox="0 0 160 120" className={cn('h-auto w-40 shrink-0', className)} aria-hidden={!title} role={title ? 'img' : undefined} fill="none">
      {title && <title>{title}</title>}
      <Defs id={id} />
      <Art name={name} id={id} />
    </svg>
  );
}

/** Passendes Motiv zu einem Leerzustand, nach dem Titel (deutsch). Explizit übergeben geht vor. */
export function illustrationFor(title: string): IllustrationName {
  const t = title.toLowerCase();
  if (/nicht geladen|fehler|nicht gefunden.*adresse/.test(t)) return 'error';
  if (/gefunden|nichts|suchen/.test(t)) return 'search';
  if (/termin|rückruf/.test(t)) return 'dates';
  if (/labor/.test(t)) return 'labs';
  if (/statistik|einträge/.test(t)) return 'stats';
  return 'empty';
}
