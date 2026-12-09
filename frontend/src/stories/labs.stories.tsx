import type { Meta, StoryObj } from '@storybook/react-vite';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useState, type ReactNode } from 'react';
import { Route, Routes } from 'react-router';
import type { CurrentUser } from '@/api/types';
import type { LabDetail, LabList, LabRow } from '@/api/hooks';
import { LabDetailPage } from '@/pages/lab-detail';
import { LabsPage } from '@/pages/labs';
import { users } from './fixtures';

// Erfundene Labore
const NAMES = ['Dentallabor Muster', 'Zahntechnik Beispiel', 'Dentallabor Nord', 'Labor am Markt', 'Zahnwerk West', 'Keramikstudio Süd'];
const CITIES: [string, string][] = [['44135', 'Dortmund'], ['44787', 'Bochum'], ['45127', 'Essen'], ['58095', 'Hagen'], ['44623', 'Herne'], ['59423', 'Unna']];
const n = (v: number) => [{ lab_id: 0, aggregate: v }];
const rows: LabRow[] = NAMES.map((name, i) => ({
  id: i + 1,
  name,
  slug: name.toLowerCase().replace(/\s+/g, '-'),
  status: i === 4 ? 'inaktiv' : 'aktiv',
  membership: [0, 1, 5, 6, 0, 5][i]!,
  user_id: 100 + i,
  created_at: '2026-03-01 10:00:00',
  user: { id: 100 + i, name: `labor${i + 1}`, email: `labor${i + 1}@beispiel.de`, allowlogin: 'allow', status: 'Aktiv' },
  labmeta: { contact_person: ['Frau Albers', 'Herr Becker', 'Frau Schulte', 'Herr Wagner', 'Frau Krüger', 'Herr Neumann'][i], zip: CITIES[i]![0], city: CITIES[i]![1], count: 120 * (i + 1) },
  all_patient_count: n(40 + i * 17),
  thirty_days_patient_count: n(3 + i),
  seven_days_patient_count: n(i % 3),
}));
const list: LabList = {
  pagination: { total: rows.length, per_page: 100, current_page: 1, last_page: 1, from: 1, to: rows.length },
  data: { data: rows },
  stats: { countLabs: 5, countContactPastThirtyDays: 41 },
};
const detail: LabDetail = {
  ...rows[0]!,
  labmeta: { ...rows[0]!.labmeta, street: 'Laborweg 2', tel: '0231 / 12 34 56', country_code: 'de' },
  users: [
    { id: 201, name: 'Anna Hoffmann', email: 'anna@beispiel.de', allowlogin: 'allow', status: 'Aktiv' },
    { id: 202, name: 'Jürgen Vogt', email: 'juergen@beispiel.de', allowlogin: 'disallow', status: 'Deaktiviert' },
  ],
  patients: Array.from({ length: 40 }, (_, i) => ({ id: i, confirmed: i % 4 ? '1' : '0', phase: i % 9 === 0 ? '5' : '2' })),
};

function Seeded({ me, children }: { me: CurrentUser; children: ReactNode }) {
  const [qc] = useState(() => {
    const q = new QueryClient({ defaultOptions: { queries: { staleTime: Infinity, retry: false, refetchOnWindowFocus: false } } });
    q.setQueryData(['whoami'], me);
    q.setQueryData(['labs', { search: '', status: 'reset', membership: 'reset', crm: false, dentistCrm: false, page: 1, perPage: 100, sort: { name: 'created', dir: 'desc' } }], list);
    q.setQueryData(['lab', 1], detail);
    q.setQueryData(['lab', (me.lab?.[0] ?? me.labs?.[0])?.id], detail);
    q.setQueryData(['lab-stats', 1], { all: 40, month: 4, thirtydays: 6, sevendays: 2, dates: 18 });
    q.setQueryData(['lab-crm', 1], { crm: true, dentist: false });
    return q;
  });
  return <QueryClientProvider client={qc}>{children}</QueryClientProvider>;
}

const meta = { title: 'Seiten/Labore', parameters: { layout: 'fullscreen', bare: true } } satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

export const Liste: Story = {
  parameters: { route: '/labore' },
  render: () => (
    <Seeded me={users.Admin!}>
      <LabsPage />
    </Seeded>
  ),
};

export const DetailAdmin: Story = {
  name: 'Detail (Admin)',
  parameters: { route: '/labore/1' },
  render: () => (
    <Seeded me={users.Admin!}>
      <Routes>
        <Route path="/labore/:id" element={<LabDetailPage mode="staff" />} />
      </Routes>
    </Seeded>
  ),
};

export const EigenesProfil: Story = {
  name: 'Eigenes Profil (Inhaber)',
  render: () => (
    <Seeded me={users['Standardlabor (Inhaber)']!}>
      <LabDetailPage mode="self" />
    </Seeded>
  ),
};
