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
  /** Klebt am unteren Rand des Scrollbereichs (Seiten mit px-8). */
  sticky?: boolean;
  className?: string;
}

export function Pagination({ page, lastPage, total, from, to, onPage, sticky, className }: PaginationProps) {
  if (lastPage <= 1) return null;
  return (
    <nav
      aria-label="Seiten"
      className={cn(
        'flex items-center justify-between',
        sticky
          ? 'sticky bottom-0 z-10 -mx-8 -mt-3 glass-dock-bottom [--dock-bg:color-mix(in_oklab,var(--background)_72%,transparent)] shadow-[0_-10px_24px_-18px_rgba(16,32,40,0.3)] px-8 py-3'
          : 'mt-4',
        className,
      )}
    >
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
