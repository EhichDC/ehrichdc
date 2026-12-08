import { useEffect, useRef, type ReactNode } from 'react';
import { Paperclip, RefreshCw, SearchX } from 'lucide-react';
import type { Contact } from '@/api/types';
import { Avatar } from '@/components/edc/avatar';
import { NextStep } from '@/components/edc/next-step';
import { PhaseChip } from '@/components/edc/phase-chip';
import { DataTable, type Column, type SortState } from '@/components/ui/data-table';
import { Tooltip } from '@/components/ui/tooltip';
import { EmptyState } from '@/components/ui/empty-state';
import { formatDate, parseDate } from '@/lib/format';

export interface ContactsTableProps {
  contacts: Contact[];
  selectedId: number | null;
  onSelect: (id: number) => void;
  showLab?: boolean;
  /** Admin: Hinweise auf Schleife, Dokumente und Bestätigung in der Namensspalte. */
  showInternal?: boolean;
  loading?: boolean;
  sort?: SortState | null;
  onSortChange?: (s: SortState) => void;
  rowActions?: (c: Contact) => ReactNode;
  /** Neben offenem Detail: Ort wandert in die zweite Zeile, Hinweise werden zu Symbolen. */
  compact?: boolean;
}

/** Spalten-ID = Sortierfeld im Bestand (orderby.name). */
const columns = (showLab: boolean, showInternal: boolean, compact: boolean, moved: Set<number>): Column<Contact>[] => [
  {
    id: 'patientmeta.name',
    header: 'Name',
    width: 'minmax(0,1.6fr)',
    sortable: true,
    cell: (c) => {
      const m = c.patientmeta;
      const name = m?.name?.trim() || 'Ohne Namen';
      return (
        <div className="flex min-w-0 items-center gap-3">
          <Avatar name={name} />
          <div className="min-w-0">
            <span className="flex min-w-0 items-center gap-1.5">
              <b className="truncate font-medium">{name}</b>
              {!c.confirmed &&
                (compact ? (
                  <Tooltip content="Noch nicht bestätigt" side="top">
                    <span className="size-2 shrink-0 rounded-full bg-highlight" role="img" aria-label="unbestätigt" />
                  </Tooltip>
                ) : (
                  <span className="shrink-0 rounded-full bg-highlight-subtle px-1.5 text-[11px] font-medium leading-[18px] text-highlight-ink">unbestätigt</span>
                ))}
              {showInternal && !!c.queued && (
                <Tooltip content="In der Padento-Schleife" side="top">
                  <RefreshCw className="size-3.5 shrink-0 text-muted-foreground" aria-label="In der Padento-Schleife" />
                </Tooltip>
              )}
              {showInternal && !!c.attachments?.length && (
                <Tooltip content={`${c.attachments.length} Dokument${c.attachments.length > 1 ? 'e' : ''}`} side="top">
                  <Paperclip className="size-3.5 shrink-0 text-muted-foreground" aria-label="Hat Dokumente" />
                </Tooltip>
              )}
            </span>
            <small className="num block truncate text-[13px] leading-[18px] text-muted-foreground">
              {m?.tel || m?.mobile || 'keine Telefonnummer'}
              {compact && m?.city ? ` · ${m.city}` : ''}
            </small>
          </div>
        </div>
      );
    },
  },
  ...(compact
    ? []
    : [
        {
          id: 'patientmeta.city',
          header: 'Ort',
          sortable: true,
          width: 'minmax(0,1fr)',
          className: 'truncate text-muted-foreground',
          cell: (c: Contact) => [c.patientmeta?.zip, c.patientmeta?.city].filter(Boolean).join(' ') || '–',
        },
      ]),
  { id: 'phase', header: 'Phase', width: compact ? '184px' : '196px', sortable: true, cell: (c) =>
      moved.has(c.id) ? (
        // Phase gerade geändert: der Chip gleitet einen Reiter weiter
        <PhaseChip key={c.phase} phase={c.phase} className="max-w-full animate-in fade-in-0 slide-in-from-left-4 duration-[320ms] ease-[cubic-bezier(.2,.8,.2,1)]" />
      ) : (
        <PhaseChip phase={c.phase} className="max-w-full" />
      ) },
  { id: 'labDate', header: 'Fällig', width: compact ? '132px' : '176px', sortable: true, className: 'truncate', cell: (c) => <NextStep empDate={c.empDate} labDate={c.labDate} /> },
  ...(showLab
    ? [{ id: 'labs.name', header: 'Labor', width: 'minmax(0,1fr)', sortable: true, className: 'truncate text-muted-foreground', cell: (c: Contact) => c.lab?.name ?? 'ohne Labor' }]
    : []),
  {
    id: 'patients.created_at',
    header: 'Eingang',
    width: '96px',
    sortable: true,
    className: 'num text-muted-foreground',
    cell: (c) => {
      const d = parseDate(c.created_at);
      return d ? formatDate(d) : '–';
    },
  },
];

export function ContactsTable({
  contacts,
  selectedId,
  onSelect,
  showLab = false,
  showInternal = false,
  compact = false,
  loading,
  sort,
  onSortChange,
  rowActions,
}: ContactsTableProps) {
  // Merkt sich die Phase je Zeile, um nur echte Wechsel zu animieren (nicht jedes Neuladen)
  const seen = useRef(new Map<number, number>());
  const moved = new Set(contacts.filter((c) => seen.current.has(c.id) && seen.current.get(c.id) !== c.phase).map((c) => c.id));
  useEffect(() => {
    for (const c of contacts) seen.current.set(c.id, c.phase);
  }, [contacts]);

  return (
    <DataTable
      label="Kontakte"
      rows={contacts}
      columns={columns(showLab, showInternal, compact, moved)}
      sort={sort}
      onSortChange={onSortChange}
      rowActions={rowActions}
      getRowId={(c) => c.id}
      onRowClick={(c) => onSelect(c.id)}
      selectedId={selectedId}
      loading={loading}
      rowHeight={58}
      empty={
        <EmptyState icon={<SearchX />} title="Keine Kontakte gefunden">
          Suche, Phase oder Filter anpassen.
        </EmptyState>
      }
    />
  );
}
