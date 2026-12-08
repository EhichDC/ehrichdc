import type { Meta, StoryObj } from '@storybook/react-vite';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useState } from 'react';
import { Route, Routes } from 'react-router';
import type { Contact, ContactsResponse } from '@/api/types';
import { AppSidebar } from '@/components/app/app-sidebar';
import { accessFor, navFor, roleLabel } from '@/lib/access';
import { NO_INTEREST, RING } from '@/lib/phases';
import { ContactsPage } from '@/pages/contacts';
import { users } from './fixtures';

// Erfundene Kontakte. Nie echte Patientendaten in Stories oder Screenshots.
const NAMES = [
  'Renate Kowalski', 'Jürgen Albers', 'Mehmet Yıldız', 'Sabine Becker', 'Thomas Wagner', 'Anna Hoffmann', 'Klaus Richter', 'Ingrid Vogel',
  'Stefan Krüger', 'Monika Lehmann', 'Peter Schröder', 'Elif Demir', 'Uwe Hartmann', 'Gisela Brandt', 'Marco Rossi', 'Helga Sommer',
  'Dieter Neumann', 'Katrin Wolff', 'Ralf Zimmer', 'Ursula Krause',
];
const CITIES: [string, string][] = [['44135', 'Dortmund'], ['44787', 'Bochum'], ['45127', 'Essen'], ['58095', 'Hagen'], ['44623', 'Herne'], ['59423', 'Unna']];
const LABS = [{ id: 1, name: 'Dentallabor Muster' }, { id: 2, name: 'Zahntechnik Beispiel' }, null];

const iso = (daysFromNow: number, h = 10) => {
  const d = new Date();
  d.setDate(d.getDate() + daysFromNow);
  d.setHours(h, 0, 0, 0);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:00:00`;
};

const rows: Contact[] = NAMES.map((name, i) => {
  const [zip, city] = CITIES[i % CITIES.length]!;
  return {
    id: i + 1,
    phase: [1, 2, 1, 3, 1, 4, 2, 1, 5, 1, 2, 3, 1, 1, 4, 2, 1, 1, 3, 1][i]!,
    confirmed: i % 3 === 0 ? 0 : 1,
    archived: 0,
    queued: 0,
    requested_deletation_at: null,
    accepted_dsgvo_at: null,
    estimated_deletation_at: null,
    created_at: iso(-i * 2 - 1),
    labDate: i % 5 === 3 ? iso(4 + i, 10) : null,
    empDate: i % 4 === 1 ? iso(i - 6, 14) : null,
    patientmeta: { name, tel: `0231 / 55 ${String(10 + i).padStart(2, '0')} 00`, mobile: null, email: `${name.split(' ')[0]!.toLowerCase()}@beispiel.de`, zip, city, street: 'Musterstraße 1' },
    lab: LABS[i % 3] ?? null,
  } as Contact;
});

const total = 615;
const list: ContactsResponse = {
  pagination: { total, per_page: 50, current_page: 1, last_page: 13, from: 1, to: 50 },
  data: { data: rows },
};
const COUNTS = [500, 62, 26, 16, 11];

function Seeded({ children }: { children: React.ReactNode }) {
  const [qc] = useState(() => {
    const q = new QueryClient({ defaultOptions: { queries: { staleTime: Infinity, retry: false, refetchOnWindowFocus: false } } });
    q.setQueryData(['whoami'], users.Admin);
    const f = { search: '', status: 'reset', lab: 'reset', queued: 'reset', documents: 'reset' };
    q.setQueryData(['contacts', { ...f, phase: null, page: 1, perPage: 50, sort: { name: 'patients.created_at', dir: 'desc' } }], list);
    [...RING, NO_INTEREST].forEach((p, i) =>
      q.setQueryData(['phase-count', p!.id, f], { ...list, pagination: { ...list.pagination, total: [...COUNTS, 126][i] } }),
    );
    q.setQueryData(['lab-options'], [
      { id: 1, name: 'Dentallabor Muster', zip: '44135', city: 'Dortmund' },
      { id: 2, name: 'Zahntechnik Beispiel', zip: '44787', city: 'Bochum' },
    ]);
    return q;
  });
  return <QueryClientProvider client={qc}>{children}</QueryClientProvider>;
}

function Page() {
  const me = users.Admin!;
  const a = accessFor(me);
  return (
    <Seeded>
      <div className="flex h-screen">
        <AppSidebar items={navFor(a)} userName={me.name} userContext={roleLabel(a)} onLogout={() => {}} />
        <Routes>
          <Route path="/kontakte/:id?" element={<ContactsPage />} />
        </Routes>
      </div>
    </Seeded>
  );
}

const meta = { title: 'Seiten/Kontakte/Seite', parameters: { layout: 'fullscreen', bare: true, route: '/kontakte' } } satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

/** Ganze Seite mit Seitenleiste, Kennzahlen, Filtern, Tabelle und Seitenwahl (erfundene Daten) */
export const Liste: Story = { render: () => <Page /> };
