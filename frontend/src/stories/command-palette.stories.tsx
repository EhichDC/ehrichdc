import type { Meta, StoryObj } from '@storybook/react-vite';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useState } from 'react';
import type { DentistList } from '@/api/dentists';
import type { LabList } from '@/api/labs';
import type { ContactsResponse } from '@/api/types';
import { accessFor, navFor } from '@/lib/access';
import { CommandPalette, useCommandPaletteHotkey } from '@/components/app/command-palette';
import { Button, Kbd } from '@/components/ui/button';
import { contacts, users } from './fixtures';

const pagination = (n: number) => ({ total: n, per_page: 6, current_page: 1, last_page: 1, from: 1, to: n });
const digits = (s: string) => s.replace(/\D/g, '');
const has = (q: string, ...xs: (string | null | undefined)[]) =>
  xs.some((x) => !!x && (x.toLowerCase().includes(q.toLowerCase()) || (!!digits(q) && digits(x).includes(digits(q)))));

// Erfundene Praxen und Labore; die Suche filtert lokal, wie es der Server täte
const dentists: DentistList['data']['data'] = [
  { id: 1, phase: 2, created_at: '', dentistmeta: { praxisname: 'Praxis am Markt', name: 'Dr. Renate Kowalski', zip: '44135', city: 'Dortmund', tel: '0231 / 55 10 00' } },
  { id: 2, phase: 4, created_at: '', dentistmeta: { praxisname: 'Zahnzentrum West', name: 'Dr. Thomas Wagner', zip: '44787', city: 'Bochum', tel: '0234 / 55 20 00' } },
];
const labs = [
  { id: 1, name: 'Dentallabor Muster', labmeta: { contact_person: 'Frank Lorenz', zip: '44135', city: 'Dortmund' } },
  { id: 2, name: 'Zahntechnik Beispiel', labmeta: { contact_person: 'Heike Roth', zip: '58095', city: 'Hagen' } },
] as unknown as LabList['data']['data'];

const json = (data: unknown) => new Response(JSON.stringify(data), { headers: { 'Content-Type': 'application/json' } });

/** Antwortet auf die drei Suchen wie der Server, nur mit den erfundenen Daten oben. */
function mockSearch() {
  const orig = window.fetch;
  window.fetch = async (input, init) => {
    const url = new URL(typeof input === 'string' ? input : input instanceof URL ? input.href : input.url, location.href);
    if (url.pathname === '/api/allcontacts') {
      const s = JSON.parse(String(init?.body ?? '{}')).searchfor ?? '';
      const data = contacts.filter((c) => has(s, c.patientmeta?.name, c.patientmeta?.city, c.patientmeta?.tel));
      return json({ pagination: pagination(data.length), data: { data } } satisfies ContactsResponse);
    }
    if (url.pathname === '/api/alldentists') {
      const s = JSON.parse(String(init?.body ?? '{}')).searchfor ?? '';
      const data = dentists.filter((d) => has(s, d.dentistmeta?.praxisname, d.dentistmeta?.name, d.dentistmeta?.city));
      return json({ pagination: pagination(data.length), data: { data } } satisfies DentistList);
    }
    if (url.pathname === '/api/labs') {
      const s = url.searchParams.get('searchfor') ?? '';
      const data = labs.filter((l) => has(s, l.name, l.labmeta?.city));
      return json({ pagination: pagination(data.length), data: { data }, stats: { countLabs: data.length, countContactPastThirtyDays: 0 } } satisfies LabList);
    }
    return orig(input, init);
  };
  return () => {
    window.fetch = orig;
  };
}

function PaletteDemo({ rolle }: { rolle: keyof typeof users }) {
  const [qc] = useState(() => new QueryClient({ defaultOptions: { queries: { retry: false, refetchOnWindowFocus: false } } }));
  const [open, setOpen] = useState(true);
  useCommandPaletteHotkey(setOpen);
  const access = accessFor(users[rolle]!);
  return (
    <QueryClientProvider client={qc}>
      <div className="grid min-h-screen place-items-center p-8">
        <div className="flex flex-col items-center gap-3 text-muted-foreground">
          <Button onClick={() => setOpen(true)}>Palette öffnen</Button>
          <span className="flex items-center gap-1.5 text-sm">
            oder <Kbd>⌘</Kbd>
            <Kbd>K</Kbd>, dann z. B. „Dortmund“, „Praxis“ oder „0231“ tippen
          </span>
        </div>
      </div>
      <CommandPalette open={open} onOpenChange={setOpen} nav={navFor(access)} access={access} onLogout={() => setOpen(false)} />
    </QueryClientProvider>
  );
}

const meta = {
  title: 'Muster/Befehlspalette',
  component: PaletteDemo,
  parameters: { bare: true },
  argTypes: { rolle: { control: 'select', options: Object.keys(users) } },
  args: { rolle: 'Admin' },
  beforeEach: mockSearch,
} satisfies Meta<typeof PaletteDemo>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Admin: Story = {};
export const ZahnarztCrm: Story = { name: 'Zahnarzt-CRM', args: { rolle: 'Zahnarzt-CRM' } };
export const Standardlabor: Story = { args: { rolle: 'Standardlabor (Inhaber)' } };
