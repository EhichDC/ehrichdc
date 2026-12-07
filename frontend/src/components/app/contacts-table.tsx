import { MoreHorizontal } from 'lucide-react';
import type { Contact } from '@/api/types';
import { Avatar } from '@/components/edc/avatar';
import { NextStep } from '@/components/edc/next-step';
import { PhaseChip } from '@/components/edc/phase-chip';
import { Card } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import { formatDate, parseDate } from '@/lib/format';

export interface ContactsTableProps {
  contacts: Contact[];
  selectedId: number | null;
  onSelect: (id: number) => void;
  showLab?: boolean;
  loading?: boolean;
}

const cols = (showLab: boolean) =>
  // Feste Spalten für Phase/Fällig/Eingang: jede Zeile ist ein eigenes Grid und muss exakt fluchten.
  showLab
    ? 'grid-cols-[minmax(0,2.2fr)_minmax(0,1fr)_196px_176px_minmax(0,1fr)_88px_32px]'
    : 'grid-cols-[minmax(0,2.2fr)_minmax(0,1fr)_196px_176px_88px_32px]';

export function ContactsTable({ contacts, selectedId, onSelect, showLab = false, loading }: ContactsTableProps) {
  return (
    <Card className="overflow-hidden" role="table" aria-busy={loading}>
      <div role="row" className={cn('grid h-[42px] items-center gap-3 pl-5 pr-3 text-xs font-medium text-muted-foreground', cols(showLab))}>
        <span role="columnheader">Name</span>
        <span role="columnheader">Ort</span>
        <span role="columnheader">Phase</span>
        <span role="columnheader">Fällig</span>
        {showLab && <span role="columnheader">Labor</span>}
        <span role="columnheader">Eingang</span>
        <span />
      </div>
      {contacts.map((c) => {
        const m = c.patientmeta;
        const name = m?.name?.trim() || 'Ohne Namen';
        const created = parseDate(c.created_at);
        const sel = c.id === selectedId;
        return (
          <div
            key={c.id}
            role="row"
            aria-selected={sel}
            tabIndex={0}
            onClick={() => onSelect(c.id)}
            onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), onSelect(c.id))}
            className={cn(
              'grid h-[58px] cursor-pointer items-center gap-3 border-t border-border/80 pl-5 pr-3 outline-none transition-colors',
              'hover:bg-primary/4 focus-visible:bg-primary/6',
              sel && 'bg-primary/9 hover:bg-primary/9',
              cols(showLab),
            )}
          >
            <div role="cell" className="flex min-w-0 items-center gap-3">
              <Avatar name={name} />
              <div className="min-w-0">
                <b className="block truncate font-medium">{name}</b>
                <small className="num block truncate text-[13px] leading-[18px] text-muted-foreground">{m?.tel || m?.mobile || 'keine Telefonnummer'}</small>
              </div>
            </div>
            <span role="cell" className="truncate text-muted-foreground">{[m?.zip, m?.city].filter(Boolean).join(' ') || '–'}</span>
            <span role="cell" className="min-w-0"><PhaseChip phase={c.phase} className="max-w-full" /></span>
            <span role="cell" className="min-w-0 truncate"><NextStep empDate={c.empDate} labDate={c.labDate} /></span>
            {showLab && <span role="cell" className="truncate text-muted-foreground">{c.lab?.name ?? 'ohne Labor'}</span>}
            <span role="cell" className="num text-muted-foreground">{created ? formatDate(created) : '–'}</span>
            <span role="cell" className="grid place-items-center text-muted-foreground" aria-hidden><MoreHorizontal className="size-4" /></span>
          </div>
        );
      })}
      {!loading && contacts.length === 0 && (
        <div className="border-t border-border/80 px-5 py-12 text-center">
          <b className="font-medium">Keine Kontakte gefunden</b>
          <p className="mt-1 text-muted-foreground">Suche oder Phasenfilter anpassen.</p>
        </div>
      )}
    </Card>
  );
}
