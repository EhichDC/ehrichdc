import type { Meta, StoryObj } from '@storybook/react-vite';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useState, type ReactNode } from 'react';
import { Route, Routes } from 'react-router';
import type { AdminUser, Role } from '@/api/hooks';
import { UsersPage } from '@/pages/users';
import { users as me } from './fixtures';

// Erfundene Zugänge
const ROLES: Role[] = [
  { id: 1, name: 'admin', display_name: 'Administrator' },
  { id: 2, name: 'user', display_name: 'Mitarbeiter' },
  { id: 3, name: 'lab', display_name: 'Labor' },
  { id: 4, name: 'dent', display_name: 'Zahnarzt' },
  { id: 5, name: 'crm-user', display_name: 'CRM User' },
  { id: 6, name: 'dentist-crm-user', display_name: 'Zahnarzt CRM User' },
];
const r = (name: string) => ROLES.find((x) => x.name === name)!;
const LABS = ['Dentallabor Muster', 'Zahntechnik Nord', 'Dentallabor Beispiel', 'Keramik West', 'Dentaltechnik Süd'];
const NAMES = [
  'Petra Engel', 'Frank Lorenz', 'Heike Roth', 'Uwe Brandt', 'Klaus Vogt', 'Monika Fuchs', 'Stefan Kaiser', 'Sabine Becker',
  'Thomas Schulte', 'Anna Wagner', 'Jürgen Albers', 'Birgit Krüger', 'Andreas Neumann', 'Renate Kowalski', 'Mehmet Yıldız', 'Gabriele Hoffmann',
];

const rows: AdminUser[] = NAMES.map((name, i) => {
  const id = 100 - i;
  const kind = i === 0 ? 'admin' : i < 3 ? 'user' : 'lab';
  const roles = kind === 'lab' && i % 3 === 0 ? [r('lab'), r('dentist-crm-user')] : [r(kind)];
  const owns = kind === 'lab' && i % 2 === 1;
  const lab = { id: 10 + i, user_id: id, name: LABS[i % LABS.length]! };
  return {
    id,
    name,
    email: `${name.split(' ')[0]!.toLowerCase()}@beispiel.de`,
    status: i === 7 || i === 12 ? 'Deaktiviert' : 'Aktiv',
    allowlogin: i === 12 ? 'disallow' : 'allow',
    created_at: `2026-${String(12 - (i % 12)).padStart(2, '0')}-0${(i % 9) + 1} 09:30:00`,
    roles,
    lab: owns ? [lab] : [],
    labs: kind === 'lab' && !owns ? [{ id: lab.id, name: lab.name }] : [],
  };
});

function Seeded({ children }: { children: ReactNode }) {
  const [qc] = useState(() => {
    const q = new QueryClient({ defaultOptions: { queries: { staleTime: Infinity, retry: false, refetchOnWindowFocus: false } } });
    q.setQueryData(['whoami'], { ...me.Admin!, id: 100 });
    q.setQueryData(['users'], rows);
    q.setQueryData(['roles'], ROLES);
    q.setQueryData(['lab-options'], []);
    return q;
  });
  return (
    <QueryClientProvider client={qc}>
      <Routes>
        <Route path="/nutzer/:id?" element={children} />
      </Routes>
    </QueryClientProvider>
  );
}

const meta = { title: 'Seiten/Nutzer', parameters: { layout: 'fullscreen', bare: true, route: '/nutzer' } } satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

export const Liste: Story = {
  render: () => (
    <Seeded>
      <UsersPage />
    </Seeded>
  ),
};

export const Mitarbeiter: Story = {
  parameters: { route: '/nutzer/98' },
  render: () => (
    <Seeded>
      <UsersPage />
    </Seeded>
  ),
};

export const LaborMitZweiRollen: Story = {
  name: 'Labor mit zwei Rollen',
  parameters: { route: '/nutzer/97' },
  render: () => (
    <Seeded>
      <UsersPage />
    </Seeded>
  ),
};

export const Gefiltert: Story = {
  parameters: { route: '/nutzer?rolle=lab&status=deaktiviert' },
  render: () => (
    <Seeded>
      <UsersPage />
    </Seeded>
  ),
};
