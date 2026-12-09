import type { Meta, StoryObj } from '@storybook/react-vite';
import { useMemo, useState } from 'react';
import { MoreHorizontal, Pencil, Trash2, UserX } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { DataTable, type Column, type SortState } from '@/components/ui/data-table';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { EmptyState } from '@/components/ui/empty-state';
import { Pagination } from '@/components/ui/pagination';

interface Lab {
  id: number;
  name: string;
  city: string;
  membership: string;
  contacts: number;
  active: boolean;
}

const labs: Lab[] = [
  { id: 1, name: 'Dentallabor Muster', city: '44135 Dortmund', membership: 'Standardlabor', contacts: 412, active: true },
  { id: 2, name: 'Zahntechnik Beispiel', city: '45127 Essen', membership: 'Kontaktverwaltung', contacts: 128, active: true },
  { id: 3, name: 'Labor am Markt', city: '58095 Hagen', membership: 'Zahnarzt-Labor', contacts: 57, active: false },
  { id: 4, name: 'Keramik Studio Nord', city: '44787 Bochum', membership: 'EDC-Kunde', contacts: 233, active: true },
  { id: 5, name: 'Dental-Werkstatt West', city: '44623 Herne', membership: 'Standardlabor', contacts: 9, active: true },
];

const columns: Column<Lab>[] = [
  { id: 'name', header: 'Labor', width: 'minmax(0,2fr)', sortable: true, cell: (l) => <b className="font-medium">{l.name}</b> },
  { id: 'city', header: 'Ort', width: 'minmax(0,1fr)', className: 'truncate text-muted-foreground', cell: (l) => l.city },
  { id: 'membership', header: 'Mitgliedschaft', width: '180px', cell: (l) => <Badge variant="outline">{l.membership}</Badge> },
  { id: 'contacts', header: 'Kontakte', width: '96px', align: 'end', sortable: true, className: 'num', cell: (l) => l.contacts },
  {
    id: 'status',
    header: 'Status',
    width: '112px',
    cell: (l) => <Badge variant={l.active ? 'ok' : 'neutral'}>{l.active ? 'Aktiv' : 'Deaktiviert'}</Badge>,
  },
];

function RowMenu({ lab }: { lab: Lab }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon-sm" aria-label={`Aktionen für ${lab.name}`}>
          <MoreHorizontal />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent>
        <DropdownMenuItem><Pencil /> Bearbeiten</DropdownMenuItem>
        <DropdownMenuItem><UserX /> Deaktivieren</DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem destructive><Trash2 /> Löschen …</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function Demo({ loading, empty }: { loading?: boolean; empty?: boolean }) {
  const [sort, setSort] = useState<SortState | null>({ id: 'name', dir: 'asc' });
  const [sel, setSel] = useState<number | null>(null);
  const [page, setPage] = useState(1);
  const rows = useMemo(() => {
    if (empty || loading) return [];
    const r = [...labs];
    if (sort) r.sort((a, b) => (a[sort.id as keyof Lab]! > b[sort.id as keyof Lab]! ? 1 : -1) * (sort.dir === 'asc' ? 1 : -1));
    return r;
  }, [sort, empty, loading]);
  return (
    <div className="max-w-[1000px]">
      <DataTable
        label="Labore"
        rows={rows}
        columns={columns}
        getRowId={(l) => l.id}
        onRowClick={(l) => setSel(l.id)}
        selectedId={sel}
        rowActions={(l) => <RowMenu lab={l} />}
        sort={sort}
        onSortChange={setSort}
        loading={loading}
        empty={<EmptyState title="Keine Labore gefunden">Filter zurücksetzen oder anders suchen.</EmptyState>}
      />
      {!empty && !loading && <Pagination page={page} lastPage={4} total={187} from={(page - 1) * 50 + 1} to={Math.min(page * 50, 187)} onPage={setPage} />}
    </div>
  );
}

const meta = { title: 'Bausteine/Tabelle', component: Demo } satisfies Meta<typeof Demo>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Standard: Story = { name: 'Sortierbar mit Zeilenmenü' };
export const Laedt: Story = { name: 'Lädt', args: { loading: true } };
export const Leer: Story = { args: { empty: true } };
