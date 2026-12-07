import { SearchX } from 'lucide-react';
import type { Contact } from '@/api/types';
import { Avatar } from '@/components/edc/avatar';
import { NextStep } from '@/components/edc/next-step';
import { PhaseChip } from '@/components/edc/phase-chip';
import { DataTable, type Column } from '@/components/ui/data-table';
import { EmptyState } from '@/components/ui/empty-state';
import { formatDate, parseDate } from '@/lib/format';

export interface ContactsTableProps {
  contacts: Contact[];
  selectedId: number | null;
  onSelect: (id: number) => void;
  showLab?: boolean;
  loading?: boolean;
}

const columns = (showLab: boolean): Column<Contact>[] => [
  {
    id: 'name',
    header: 'Name',
    width: 'minmax(0,2.2fr)',
    cell: (c) => {
      const m = c.patientmeta;
      const name = m?.name?.trim() || 'Ohne Namen';
      return (
        <div className="flex min-w-0 items-center gap-3">
          <Avatar name={name} />
          <div className="min-w-0">
            <b className="block truncate font-medium">{name}</b>
            <small className="num block truncate text-[13px] leading-[18px] text-muted-foreground">
              {m?.tel || m?.mobile || 'keine Telefonnummer'}
            </small>
          </div>
        </div>
      );
    },
  },
  {
    id: 'city',
    header: 'Ort',
    width: 'minmax(0,1fr)',
    className: 'truncate text-muted-foreground',
    cell: (c) => [c.patientmeta?.zip, c.patientmeta?.city].filter(Boolean).join(' ') || '–',
  },
  { id: 'phase', header: 'Phase', width: '196px', cell: (c) => <PhaseChip phase={c.phase} className="max-w-full" /> },
  { id: 'due', header: 'Fällig', width: '176px', className: 'truncate', cell: (c) => <NextStep empDate={c.empDate} labDate={c.labDate} /> },
  ...(showLab
    ? [{ id: 'lab', header: 'Labor', width: 'minmax(0,1fr)', className: 'truncate text-muted-foreground', cell: (c: Contact) => c.lab?.name ?? 'ohne Labor' }]
    : []),
  {
    id: 'created',
    header: 'Eingang',
    width: '88px',
    className: 'num text-muted-foreground',
    cell: (c) => {
      const d = parseDate(c.created_at);
      return d ? formatDate(d) : '–';
    },
  },
];

export function ContactsTable({ contacts, selectedId, onSelect, showLab = false, loading }: ContactsTableProps) {
  return (
    <DataTable
      label="Kontakte"
      rows={contacts}
      columns={columns(showLab)}
      getRowId={(c) => c.id}
      onRowClick={(c) => onSelect(c.id)}
      selectedId={selectedId}
      loading={loading}
      rowHeight={58}
      empty={
        <EmptyState icon={<SearchX />} title="Keine Kontakte gefunden">
          Suche oder Phasenfilter anpassen.
        </EmptyState>
      }
    />
  );
}
