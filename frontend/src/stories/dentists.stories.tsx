import type { Meta, StoryObj } from '@storybook/react-vite';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useState, type ReactNode } from 'react';
import { Route, Routes } from 'react-router';
import type { CurrentUser } from '@/api/types';
import type { Appointment, DentistDetail, DentistList, DentistListItem } from '@/api/hooks';
import { DatesPage } from '@/pages/dates';
import { DentistsPage } from '@/pages/dentists';
import { users } from './fixtures';

// Erfundene Praxen
const PRAX = ['Zahnarztpraxis am Markt', 'Praxis Dr. Albers', 'Zahngesundheit Nord', 'Zahnzentrum West', 'Praxis am Park', 'Zahnärzte am Ring', 'Praxis Dr. Becker'];
const DOCS = ['Dr. Renate Kowalski', 'Dr. Jürgen Albers', 'Dr. Mehmet Yıldız', 'Dr. Sabine Becker', 'Dr. Thomas Wagner', 'Dr. Anna Hoffmann', 'Dr. Klaus Becker'];
const CITIES: [string, string][] = [['44135', 'Dortmund'], ['44787', 'Bochum'], ['45127', 'Essen'], ['58095', 'Hagen'], ['44623', 'Herne'], ['59423', 'Unna'], ['44137', 'Dortmund']];
const day = (offset: number, h = 10) => {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')} ${String(h).padStart(2, '0')}:00:00`;
};

const rows: DentistListItem[] = PRAX.map((praxisname, i) => ({
  id: i + 1,
  phase: [1, 2, 3, 4, 5, 6, 7][i]!,
  archived: 0,
  created_at: day(-30 - i * 9),
  labDate: i === 1 ? day(3) : i === 3 ? day(-12) : null,
  dentistmeta: { praxisname, name: DOCS[i]!, zip: CITIES[i]![0], city: CITIES[i]![1], tel: `0231 / 55 ${10 + i} 00` },
  lab: { id: 1, name: 'Dentallabor Muster' },
}));
const list: DentistList = {
  pagination: { total: rows.length, per_page: 50, current_page: 1, last_page: 1, from: 1, to: rows.length },
  data: { data: rows },
};
const detail: DentistDetail = {
  ...rows[1]!,
  token: 'beispiel',
  confirmed: 1,
  archived: 0,
  lab: { id: 1, name: 'Dentallabor Muster', membership: 5 },
  dentistmeta: {
    ...rows[1]!.dentistmeta!,
    salutation: 'Herr',
    street: 'Praxisweg 4',
    email: 'praxis@beispiel.de',
    mobile: '',
    website: 'www.praxis-beispiel.de',
    birthday: null,
    has_dentist: 'no',
    has_fear: 'ns',
    has_sdi: 'yes',
    is_satisfied: null,
    has_financing: 'no',
    has_tacs: 'yes',
    insurance: 'Möchte Zirkon-Kronen testen',
  },
  dates: [{ id: 1, date: day(3), end: day(3, 11), text: 'Vorstellung Labor', phase: 2 }],
  tasks: [
    { id: 1, title: 'Preisliste senden', completed_at: null, order: 1 },
    { id: 2, title: 'Muster schicken', completed_at: day(-2), order: 2 },
  ],
  notes: [{ id: 1, msg: '<p>Kurz telefoniert, Termin vereinbart.', created_at: day(-2, 14), user: { id: 9, name: 'Mitarbeiterin Labor' } }],
  attachments: [],
};

const at = (offset: number, h: number) => {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  d.setHours(h, 0, 0, 0);
  return d;
};
const appointments: Appointment[] = rows.slice(0, 6).map((r, i) => {
  const start = at([0, 0, 2, 5, -3, -40][i]!, [9, 15, 10, 11, 14, 8][i]!);
  return {
    key: `d${i}`,
    kind: 'dentist',
    contactId: r.id,
    name: r.dentistmeta!.praxisname!,
    tel: r.dentistmeta!.tel,
    city: r.dentistmeta!.city,
    at: start,
    until: new Date(start.getTime() + 45 * 60_000),
    phase: r.phase,
    by: 'Mitarbeiterin Labor',
    text: i % 2 ? 'Vorstellung Labor' : null,
  };
});

function Seeded({ me, children }: { me: CurrentUser; children: ReactNode }) {
  const [qc] = useState(() => {
    const q = new QueryClient({ defaultOptions: { queries: { staleTime: Infinity, retry: false, refetchOnWindowFocus: false, refetchInterval: false } } });
    q.setQueryData(['whoami'], me);
    const f = { search: '', status: 'reset', lab: 'reset' };
    q.setQueryData(['dentists', { ...f, phase: null, page: 1, perPage: 50, sort: { name: 'dentist_contacts.created_at', dir: 'desc' } }], list);
    [1, 2, 3, 4, 5, 6, 7].forEach((p, i) => q.setQueryData(['dentist-phase-count', p, f], { ...list, pagination: { ...list.pagination, total: [118, 34, 21, 9, 12, 7, 26][i] } }));
    q.setQueryData(['dentist', 2], detail);
    q.setQueryData(['dentist-lock', 2], null);
    q.setQueryData(['dentist-dates'], appointments);
    q.setQueryData(['timeline-dentist', 2], [{ who: 'Mitarbeiterin Labor', when: '05.12.2026 10:12 Uhr', text: 'Stufe auf „Vertrauen“ gesetzt' }]);
    return q;
  });
  return <QueryClientProvider client={qc}>{children}</QueryClientProvider>;
}

const meta = { title: 'Seiten/Zahnärzte', parameters: { layout: 'fullscreen', bare: true } } satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

const page = (me: CurrentUser) => (
  <Seeded me={me}>
    <Routes>
      <Route path="/zahnaerzte/:id?" element={<DentistsPage />} />
    </Routes>
  </Seeded>
);

export const Liste: Story = { parameters: { route: '/zahnaerzte' }, render: () => page(users.Admin!) };
export const Detail: Story = { parameters: { route: '/zahnaerzte/2' }, render: () => page(users['Zahnarzt-Labor (Inhaber)']!) };

export const Termine: Story = {
  parameters: { route: '/zahnarzt-termine' },
  render: () => (
    <Seeded me={users['EDC-Kunde (Inhaber)']!}>
      <Routes>
        <Route path="/zahnarzt-termine/:id?" element={<DatesPage kind="dentist" />} />
      </Routes>
    </Seeded>
  ),
};
