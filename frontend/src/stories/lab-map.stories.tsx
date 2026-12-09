import type { Meta, StoryObj } from '@storybook/react-vite';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useState, type ReactNode } from 'react';
import type { LabList, LabRow } from '@/api/hooks';
import { LabMapPage, MAP_LABS } from '@/pages/lab-map';
import { users } from './fixtures';

// Erfundene Labore. Drei Standorte im Altformat (lat/lon vertauscht), wie sie in der Datenbank stehen.
const LABS: [string, string, string, [number, number] | null][] = [
  ['Dentallabor Muster', '44135', 'Dortmund', [7.465, 51.514]],
  ['Zahntechnik Beispiel', '10115', 'Berlin', [13.388, 52.517]],
  ['Labor am Markt', '04109', 'Leipzig', [12.373, 51.34]],
  ['Zahnwerk West', '50667', 'Köln', [50.938, 6.957]],
  ['Keramikstudio Süd', '80331', 'München', [48.137, 11.575]],
  ['Dentallabor Nord', '20095', 'Hamburg', null],
  ['Zahnform Ost', '01067', 'Dresden', null],
  ['Labor im Hof', '30159', 'Hannover', null],
];
const rows = LABS.map(([name, zip, city, pos], i) => ({
  id: i + 1,
  name,
  slug: null,
  status: 'aktiv',
  membership: 0,
  user_id: 100 + i,
  created_at: '2026-03-01 10:00:00',
  user: null,
  labmeta: { zip, city },
  all_patient_count: [],
  thirty_days_patient_count: [],
  seven_days_patient_count: [],
  lat: pos?.[0] ?? null,
  lon: pos?.[1] ?? null,
})) as LabRow[];
const list: LabList = {
  pagination: { total: rows.length, per_page: 1000, current_page: 1, last_page: 1, from: 1, to: rows.length },
  data: { data: rows },
  stats: { countLabs: rows.length, countContactPastThirtyDays: 0 },
};

function Seeded({ children }: { children: ReactNode }) {
  const [qc] = useState(() => {
    const q = new QueryClient({ defaultOptions: { queries: { staleTime: Infinity, retry: false, refetchOnWindowFocus: false } } });
    q.setQueryData(['whoami'], users.Admin);
    q.setQueryData(['labs', MAP_LABS], list);
    return q;
  });
  return (
    <QueryClientProvider client={qc}>
      <div style={{ display: 'flex', height: '100vh' }}>{children}</div>
    </QueryClientProvider>
  );
}

const meta = { title: 'Seiten/Padento-Karte', parameters: { layout: 'fullscreen', bare: true, route: '/karte' } } satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

export const Standard: Story = {
  render: () => (
    <Seeded>
      <LabMapPage />
    </Seeded>
  ),
};
