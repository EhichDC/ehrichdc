import type { Meta, StoryObj } from '@storybook/react-vite';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useState, type ReactNode } from 'react';
import type { CurrentUser } from '@/api/types';
import type { LabUserRow } from '@/api/hooks';
import { LabUsersPage } from '@/pages/lab-users';
import { users } from './fixtures';

// Erfundene Benutzer
const row = (id: number, name: string, status: string, activity = 0): LabUserRow => ({
  id,
  name,
  email: `${name.split(' ')[0]!.toLowerCase()}@beispiel.de`,
  status,
  allowlogin: status === 'Aktiv' ? 'allow' : 'disallow',
  created_at: '2026-0' + (id % 9 + 1) + '-12 09:30:00',
  activity_count: activity,
});
const some = [row(1, 'Anna Hoffmann', 'Aktiv', 12), row(2, 'Jürgen Vogt', 'Deaktiviert', 4), row(3, 'Sabine Becker', 'Deaktiviert')];
const full = [row(1, 'Anna Hoffmann', 'Aktiv', 12), row(4, 'Birgit Engel', 'Aktiv', 3), row(2, 'Jürgen Vogt', 'Deaktiviert', 4)];

function Seeded({ me, rows, children }: { me: CurrentUser; rows: LabUserRow[]; children: ReactNode }) {
  const [qc] = useState(() => {
    const q = new QueryClient({ defaultOptions: { queries: { staleTime: Infinity, retry: false, refetchOnWindowFocus: false } } });
    q.setQueryData(['whoami'], me);
    q.setQueryData(['lab-users'], rows);
    return q;
  });
  return <QueryClientProvider client={qc}>{children}</QueryClientProvider>;
}

const meta = { title: 'Seiten/Laborbenutzer', parameters: { layout: 'fullscreen', bare: true, route: '/laborbenutzer' } } satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

const owner = users['Zahnarzt-Labor (Inhaber)']!;

export const Inhaber: Story = {
  render: () => (
    <Seeded me={owner} rows={some}>
      <LabUsersPage />
    </Seeded>
  ),
};

export const LimitErreicht: Story = {
  name: 'Limit erreicht',
  render: () => (
    <Seeded me={owner} rows={full}>
      <LabUsersPage />
    </Seeded>
  ),
};

export const Mitglied: Story = {
  render: () => (
    <Seeded me={users['Zahnarzt-CRM']!} rows={full}>
      <LabUsersPage />
    </Seeded>
  ),
};

export const Leer: Story = {
  render: () => (
    <Seeded me={owner} rows={[]}>
      <LabUsersPage />
    </Seeded>
  ),
};
