import type { Meta, StoryObj } from '@storybook/react-vite';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useState, type ReactNode } from 'react';
import type { ActivityEntry, ActivityPage } from '@/api/hooks';
import { ActivityLogPage } from '@/pages/activity-log';
import { users } from './fixtures';

const WHO = ['Petra Engel', 'Frank Lorenz', 'System', 'Heike Roth', 'Uwe Brandt'];
const e = (i: number, action: string, extra: Partial<ActivityEntry> = {}): ActivityEntry => ({
  id: 1000 - i,
  action,
  causer: WHO[i % WHO.length]!,
  subject_type: 'Patient',
  subject_id: 4100 + i,
  phase: null,
  mail: null,
  task: null,
  date: null,
  lab: null,
  created_at: `2026-12-07 ${String(18 - Math.floor(i / 3)).padStart(2, '0')}:${String(50 - i * 2).padStart(2, '0')}:00`,
  ...extra,
});
const rows: ActivityEntry[] = [
  e(0, 'phase_switched', { phase: 2 }),
  e(1, 'mail_sent', { mail: 'Bestätigung für Ihren Beratungstermin', causer: 'System' }),
  e(2, 'phase_switched_dentist', { subject_type: 'DentistContact', subject_id: 812, phase: 4 }),
  e(3, 'date_added', { date: '2027-01-14 10:30:00', phase: 3 }),
  e(4, 'task_completed', { task: 'Rückruf am Nachmittag' }),
  e(5, 'note_added'),
  e(6, 'moved_back', { lab: 'Dentallabor Nord' }),
  e(7, 'employee_date_added', { date: '2027-01-15 09:30:00' }),
  e(8, 'mail_sent', { subject_type: 'Lab', subject_id: 52, mail: 'Unbestätigte Kontakte', causer: 'System' }),
  e(9, 'patient_confirmed'),
  e(10, 'archived'),
  e(11, 'attachment_uploaded'),
];
const page: ActivityPage = { data: rows, current_page: 1, last_page: 1168, per_page: 50, total: 58362, from: 1, to: 50 };

function Seeded({ children }: { children: ReactNode }) {
  const [qc] = useState(() => {
    const q = new QueryClient({ defaultOptions: { queries: { staleTime: Infinity, retry: false, refetchOnWindowFocus: false } } });
    q.setQueryData(['whoami'], users.Admin);
    q.setQueryData(['activity-log', { page: 1, action: null, type: null }], page);
    return q;
  });
  return <QueryClientProvider client={qc}>{children}</QueryClientProvider>;
}

const meta = { title: 'Seiten/Protokoll', parameters: { layout: 'fullscreen', bare: true, route: '/protokoll' } } satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

export const Standard: Story = {
  render: () => (
    <Seeded>
      <ActivityLogPage />
    </Seeded>
  ),
};
