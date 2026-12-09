import * as React from 'react';
import { ArrowDown, ArrowUp, ChevronsUpDown } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Skeleton } from './skeleton';

export interface Column<T> {
  id: string;
  header: React.ReactNode;
  cell: (row: T) => React.ReactNode;
  /** CSS-Grid-Spur, z.B. `minmax(0,2fr)` oder `120px`. Feste Breiten halten Spalten über Zeilen hinweg bündig. */
  width: string;
  align?: 'start' | 'end';
  sortable?: boolean;
  className?: string;
}

export interface SortState {
  id: string;
  dir: 'asc' | 'desc';
}

export interface DataTableProps<T> {
  /** Name der Tabelle für Screenreader, z.B. „Kontakte“. */
  label: string;
  rows: T[];
  columns: Column<T>[];
  getRowId: (row: T) => string | number;
  onRowClick?: (row: T) => void;
  selectedId?: string | number | null;
  /** Aktionen am Zeilenende (z.B. Menü). Klicks darin öffnen die Zeile nicht. */
  rowActions?: (row: T) => React.ReactNode;
  loading?: boolean;
  empty?: React.ReactNode;
  sort?: SortState | null;
  onSortChange?: (sort: SortState) => void;
  rowHeight?: number;
  className?: string;
}

/**
 * Tabelle im Glas. Jede Zeile ist ein eigenes Grid (für Hover, Auswahl und Tastatur);
 * die Kopfzeile klebt beim Scrollen oben.
 */
export function DataTable<T>({
  label,
  rows,
  columns,
  getRowId,
  onRowClick,
  selectedId,
  rowActions,
  loading,
  empty,
  sort,
  onSortChange,
  rowHeight = 52,
  className,
}: DataTableProps<T>) {
  const tracks = [...columns.map((c) => c.width), rowActions ? '40px' : null].filter(Boolean).join(' ');
  const grid = { gridTemplateColumns: tracks } as React.CSSProperties;
  const showSkeleton = loading && rows.length === 0;

  // Angeheftet? Ein Markierungspunkt am Kartenanfang verlässt den sichtbaren Bereich, sobald der Kopf andockt.
  const sentinel = React.useRef<HTMLDivElement>(null);
  const [stuck, setStuck] = React.useState(false);
  React.useEffect(() => {
    const el = sentinel.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setStuck(!e!.isIntersecting && e!.boundingClientRect.top < (e!.rootBounds?.height ?? 0) / 2));
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    // Platte statt Karte: halbdurchsichtig, ohne Rand und ohne Linien zwischen den Zeilen. Zeilen trennt der Abstand;
    // die Zeile unter dem Zeiger und die ausgewählte heben sich weiß mit Schatten heraus.
    <div role="table" aria-label={label} aria-busy={loading} aria-rowcount={rows.length + 1} className={cn('plate relative rounded-card pb-1.5', className)}>
      <div ref={sentinel} aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-px" />
      {/* -top-7: Chrome heftet unterhalb des Innenabstands des Scrollbereichs an; die Seiten haben oben pt-7.
          So dockt der Kopf bündig am oberen Rand an statt 28px tiefer mit durchscrollenden Zeilen darüber. */}
      <div
        role="row"
        style={grid}
        data-stuck={stuck || undefined}
        className={cn(
          'sticky -top-7 z-[5] grid h-10 items-center gap-3 rounded-t-[inherit] pl-4 pr-3 text-xs font-medium text-muted-foreground transition-[border-radius,box-shadow] duration-150',
          stuck && 'glass-dock-top rounded-none shadow-[0_10px_20px_-14px_rgb(var(--shadow-tint)/0.35)]',
        )}
      >
        {columns.map((c) => {
          const active = sort?.id === c.id;
          return (
            <div
              key={c.id}
              role="columnheader"
              aria-sort={active ? (sort!.dir === 'asc' ? 'ascending' : 'descending') : undefined}
              className={cn('min-w-0', c.align === 'end' && 'text-right')}
            >
              {c.sortable && onSortChange ? (
                <button
                  type="button"
                  onClick={() => onSortChange({ id: c.id, dir: active && sort!.dir === 'asc' ? 'desc' : 'asc' })}
                  className={cn(
                    '-mx-1.5 inline-flex cursor-pointer items-center gap-1 rounded-[6px] px-1.5 py-1 hover:bg-primary/8 hover:text-foreground',
                    active && 'text-foreground',
                  )}
                >
                  {c.header}
                  {active ? (
                    sort!.dir === 'asc' ? <ArrowUp className="size-3.5" /> : <ArrowDown className="size-3.5" />
                  ) : (
                    <ChevronsUpDown className="size-3.5 opacity-50" />
                  )}
                </button>
              ) : (
                c.header
              )}
            </div>
          );
        })}
        {rowActions && <span role="columnheader" className="sr-only">Aktionen</span>}
      </div>

      {showSkeleton &&
        Array.from({ length: 8 }, (_, i) => (
          <div key={i} style={{ ...grid, height: rowHeight }} className="mx-1.5 grid items-center gap-3 pl-2.5 pr-1.5" aria-hidden>
            {columns.map((c, j) => (
              <Skeleton key={c.id} className={cn('h-3.5', j === 0 ? 'w-3/4' : 'w-1/2')} />
            ))}
          </div>
        ))}

      {rows.map((row, i) => {
        const id = getRowId(row);
        const sel = selectedId != null && id === selectedId;
        const interactive = !!onRowClick;
        return (
          <div
            key={id}
            role="row"
            aria-rowindex={i + 2}
            aria-selected={interactive ? sel : undefined}
            tabIndex={interactive ? 0 : undefined}
            onClick={interactive ? () => onRowClick(row) : undefined}
            onKeyDown={
              interactive
                ? (e) => {
                    if (e.target !== e.currentTarget) return;
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onRowClick(row);
                    }
                  }
                : undefined
            }
            style={{ ...grid, height: rowHeight }}
            className={cn(
              'relative mx-1.5 grid items-center gap-3 rounded-[10px] pl-2.5 pr-1.5 outline-none transition-[background-color,box-shadow] duration-150',
              interactive &&
                'cursor-pointer hover:z-[1] hover:bg-[var(--plate-hi)] hover:shadow-[inset_0_0_0_1px_var(--glass-edge),0_1px_2px_rgb(var(--shadow-tint)/0.04),0_8px_18px_-14px_rgb(var(--shadow-tint)/0.25)] focus-visible:z-[1] focus-visible:bg-[var(--plate-hi)] focus-visible:shadow-[0_0_0_2px_color-mix(in_oklab,var(--ring)_45%,transparent)]',
              sel &&
                'z-[1] bg-[var(--plate-hi)] shadow-[inset_0_0_0_1px_color-mix(in_oklab,var(--area)_40%,var(--glass-edge)),0_10px_24px_-16px_color-mix(in_oklab,var(--area)_55%,transparent)] hover:shadow-[inset_0_0_0_1px_color-mix(in_oklab,var(--area)_40%,var(--glass-edge)),0_10px_24px_-16px_color-mix(in_oklab,var(--area)_55%,transparent)]',
            )}
          >
            {columns.map((c) => (
              <div key={c.id} role="cell" className={cn('min-w-0', c.align === 'end' && 'text-right', c.className)}>
                {c.cell(row)}
              </div>
            ))}
            {rowActions && (
              <div role="cell" className="grid place-items-center" onClick={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()}>
                {rowActions(row)}
              </div>
            )}
          </div>
        );
      })}

      {!loading && rows.length === 0 && (empty ?? <div className="px-5 py-12 text-center text-muted-foreground">Keine Einträge.</div>)}
    </div>
  );
}
