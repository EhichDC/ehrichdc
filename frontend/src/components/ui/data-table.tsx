import * as React from 'react';
import { ArrowDown, ArrowUp, ChevronsUpDown } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Card } from './card';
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

  return (
    <Card role="table" aria-label={label} aria-busy={loading} aria-rowcount={rows.length + 1} className={className}>
      <div
        role="row"
        style={grid}
        className="sticky top-0 z-[5] grid h-[42px] items-center gap-3 rounded-t-[21px] border-b border-border/80 bg-[color-mix(in_oklab,var(--card)_72%,transparent)] pl-5 pr-3 text-xs font-medium text-muted-foreground backdrop-blur-xl"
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
          <div key={i} style={{ ...grid, height: rowHeight }} className="grid items-center gap-3 border-t border-border/60 pl-5 pr-3 first-of-type:border-t-0" aria-hidden>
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
              'grid items-center gap-3 pl-5 pr-3 outline-none transition-colors last:rounded-b-[21px]',
              i > 0 && 'border-t border-border/80',
              interactive && 'cursor-pointer hover:bg-primary/4 focus-visible:bg-primary/6',
              sel && 'bg-primary/9 hover:bg-primary/9',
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
    </Card>
  );
}
