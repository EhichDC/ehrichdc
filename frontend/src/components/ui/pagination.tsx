import { ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from './button';

const fmt = new Intl.NumberFormat('de-DE');

export interface PaginationProps {
  page: number;
  lastPage: number;
  total: number;
  from?: number | null;
  to?: number | null;
  onPage: (page: number) => void;
  /** Schwebt als Glas-Kapsel unten über der Liste. */
  sticky?: boolean;
  className?: string;
}

export function Pagination({ page, lastPage, total, from, to, onPage, sticky, className }: PaginationProps) {
  if (lastPage <= 1) return null;
  if (sticky) {
    // Schwebende Glas-Kapsel über der Liste: Zeilen laufen sichtbar darunter durch.
    return (
      <nav
        aria-label="Seiten"
        className={cn('glass sticky bottom-4 z-10 mx-auto mb-4 flex w-fit items-center gap-1 rounded-full py-1 pl-4 pr-1 shadow-float', className)}
      >
        <span className="num pr-2 text-[13px] text-muted-foreground">
          {fmt.format(from ?? 0)}–{fmt.format(to ?? 0)} von {fmt.format(total)}
        </span>
        <Button variant="ghost" size="sm" className="rounded-full text-foreground" disabled={page <= 1} onClick={() => onPage(page - 1)}>
          <ChevronLeft /> Zurück
        </Button>
        <span className="num px-1 text-[13px] text-muted-foreground">
          {page} / {lastPage}
        </span>
        <Button variant="ghost" size="sm" className="rounded-full text-foreground" disabled={page >= lastPage} onClick={() => onPage(page + 1)}>
          Weiter <ChevronRight />
        </Button>
      </nav>
    );
  }
  return (
    <nav aria-label="Seiten" className={cn('mt-4 flex items-center justify-between', className)}>
      <span className="num text-muted-foreground">
        {fmt.format(from ?? 0)}–{fmt.format(to ?? 0)} von {fmt.format(total)}
      </span>
      <div className="flex items-center gap-2">
        <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => onPage(page - 1)}>
          <ChevronLeft /> Zurück
        </Button>
        <span className="num px-2 text-muted-foreground">
          Seite {page} von {lastPage}
        </span>
        <Button variant="outline" size="sm" disabled={page >= lastPage} onClick={() => onPage(page + 1)}>
          Weiter <ChevronRight />
        </Button>
      </div>
    </nav>
  );
}
