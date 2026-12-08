import type { Meta, StoryObj } from '@storybook/react-vite';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useState, type ReactNode } from 'react';
import type { CurrentUser } from '@/api/types';
import type { LabSettingItem, LabWithSettings } from '@/api/hooks';
import { LabSettingsPage } from '@/pages/lab-settings';
import { users } from './fixtures';

const day = (offset: number) => {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
const excluded = (id: number, offset: number): LabSettingItem => ({ id, name: 'excluded_day', value: day(offset), description: null, lab_id: 1 });

// Erfundenes Labor
const lab: LabWithSettings = {
  id: 1,
  name: 'Dentallabor Muster',
  user_id: 2,
  membership: 1,
  settings: [
    { id: 1, name: 'default_date_duration', value: '45', description: 'Dauer eines Termins in Minuten', lab_id: 1 },
    excluded(10, -20),
    excluded(11, 6),
    excluded(12, 7),
    excluded(13, 8),
    excluded(14, 21),
  ],
  timeframes: [
    { id: 1, lab_id: 1, day_of_week: 1, startTime: '09:00:00', endTime: '12:00:00' },
    { id: 2, lab_id: 1, day_of_week: 1, startTime: '14:00:00', endTime: '17:00:00' },
    { id: 3, lab_id: 1, day_of_week: 3, startTime: '10:00:00', endTime: '16:00:00' },
    { id: 4, lab_id: 1, day_of_week: 5, startTime: '08:30:00', endTime: '12:30:00' },
  ],
};

const owner = users['Standardlabor (Inhaber)']!;
const ownerM1: CurrentUser = { ...owner, lab: owner.lab.map((l) => ({ ...l, membership: 1 })) };

function Seeded({ me, children }: { me: CurrentUser; children: ReactNode }) {
  const [qc] = useState(() => {
    const q = new QueryClient({ defaultOptions: { queries: { staleTime: Infinity, retry: false, refetchOnWindowFocus: false } } });
    q.setQueryData(['whoami'], me);
    q.setQueryData(['lab-settings'], lab);
    return q;
  });
  return <QueryClientProvider client={qc}>{children}</QueryClientProvider>;
}

const meta = { title: 'Seiten/Termin-Einstellungen', parameters: { layout: 'fullscreen', bare: true, route: '/termin-einstellungen' } } satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

export const Inhaber: Story = {
  render: () => (
    <Seeded me={ownerM1}>
      <LabSettingsPage />
    </Seeded>
  ),
};

export const Mitglied: Story = {
  render: () => (
    <Seeded me={users['Labor Kontaktverwaltung (Mitglied)']!}>
      <LabSettingsPage />
    </Seeded>
  ),
};
