import type { Meta, StoryObj } from '@storybook/react-vite';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useState } from 'react';
import type { Appointment } from '@/api/dates';
import { AppSidebar } from '@/components/app/app-sidebar';
import { OverviewView, type OverviewViewProps, type PhaseLoad, type WaitingContact, type WeekDay } from '@/components/app/overview-view';
import { accessFor, navFor, roleLabel } from '@/lib/access';
import { users } from './fixtures';

// Erfundene Daten. Nie echte Patientendaten in Stories oder Screenshots.

const at = (days: number, h: number, m = 0) => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  d.setHours(h, m, 0, 0);
  return d;
};

let n = 0;
const appt = (name: string, days: number, h: number, m: number, phase: number, extra: Partial<Appointment> = {}): Appointment => ({
  key: `a${++n}`,
  kind: 'contact',
  contactId: 100 + n,
  name,
  tel: `0231 / 55 ${String(10 + n).padStart(2, '0')} 00`,
  city: ['Dortmund', 'Bochum', 'Essen', 'Hagen', 'Unna'][n % 5]!,
  at: at(days, h, m),
  until: null,
  phase,
  by: ['Heike Roth', 'Frank Lorenz', null][n % 3] ?? null,
  text: null,
  ...extra,
});

const overdue = [
  appt('Gisela Brandt', -4, 15, 0, 2, { text: 'wollte Unterlagen vorher sehen' }),
  appt('Ralf Zimmer', -2, 10, 30, 2),
  appt('Elif Demir', -1, 16, 0, 1, { text: 'erst ab 16 Uhr erreichbar' }),
];
const upcoming = [
  appt('Renate Kowalski', 0, 9, 0, 2, { text: 'Beratung Implantate' }),
  appt('Jürgen Albers', 0, 10, 30, 2),
  appt('Mehmet Yıldız', 0, 14, 0, 3, { text: 'Abdruck' }),
  appt('Sabine Becker', 1, 8, 30, 2),
  appt('Thomas Wagner', 1, 16, 0, 4),
];

const contact = (id: number, name: string, daysAgo: number, confirmed: boolean, city: string): WaitingContact => ({
  id,
  name,
  tel: `0234 / 77 ${String(id).padStart(2, '0')} 10`,
  city,
  since: at(-daysAgo, 9),
  confirmed,
});

const waiting = [
  contact(31, 'Helga Sommer', 9, true, 'Herne'),
  contact(32, 'Dieter Neumann', 6, false, 'Bochum'),
  contact(33, 'Katrin Wolff', 4, true, 'Dortmund'),
  contact(34, 'Marco Rossi', 2, true, 'Essen'),
  contact(35, 'Ursula Krause', 1, false, 'Unna'),
];
const unconfirmed = [
  contact(41, 'Peter Schröder', 0, false, 'Hagen'),
  contact(32, 'Dieter Neumann', 6, false, 'Bochum'),
  contact(35, 'Ursula Krause', 1, false, 'Unna'),
];

const quiet = (c: WaitingContact, phase: number, note?: string): WaitingContact => ({ ...c, phase, note });
const stalled = [
  quiet(contact(51, 'Bernd Hartmann', 16, true, 'Witten'), 2, 'Mailbox, zweimal versucht'),
  quiet(contact(52, 'Monika Lange', 11, true, 'Dortmund'), 4, 'wartet auf Heil- und Kostenplan'),
  quiet(contact(53, 'Stefan Kühn', 8, true, 'Bochum'), 2),
  quiet(contact(54, 'Ayşe Kaya', 5, true, 'Gelsenkirchen'), 3, 'Termin abgesagt'),
  quiet(contact(55, 'Wolfgang Peters', 3, true, 'Essen'), 4),
];

const phases = (counts: [number, number][]): PhaseLoad[] =>
  counts.map(([count, stale], i) => ({ phase: i + 1, count, stale, to: `/kontakte?phase=${i + 1}` }));

const week = (counts: number[]): WeekDay[] =>
  counts.map((count, i) => {
    const date = at(i, 0);
    return { date, count, to: `/termine?tag=${date.toISOString().slice(0, 10)}` };
  });

const staffProps: Omit<OverviewViewProps, 'name' | 'onOpen'> = {
  kind: 'staff',
  today: [
    { key: 'cb', label: 'Rückrufe heute', value: 3, to: '/termine' },
    { key: 'od', label: 'Überfällig', value: 3, to: '/termine?filter=ueberfaellig', due: true },
    { key: 'new', label: 'Neu seit gestern', value: 7, to: '/kontakte?phase=1' },
    { key: 'uc', label: 'Unbestätigt', value: 12, to: '/kontakte?status=unconfirmed' },
  ],
  overdue,
  upcoming,
  datesTo: '/termine',
  waiting: { items: waiting, total: 41, to: '/kontakte?phase=1&sort=patients.created_at.asc' },
  stalled: { items: stalled, total: 23, to: '/kontakte?ohne_schritt=1' },
  pipeline: { staleDays: 14, items: phases([[41, 9], [86, 31], [24, 3], [57, 12], [9, 0]]) },
  unconfirmed: { items: unconfirmed, total: 12, to: '/kontakte?status=unconfirmed' },
  trend: {
    title: 'Letzte 30 Tage',
    period: 'Vergleich mit den 30 Tagen davor',
    to: '/statistik',
    figures: [
      { label: 'Neue Kontakte', value: '214', delta: '+12 %', dir: 1, good: true },
      { label: 'Termin vereinbart oder weiter', value: '31 %', delta: '−4 Pkt.', dir: -1, good: false },
      { label: 'Auftrag erhalten', value: '9', delta: '±0', dir: 0, good: true },
    ],
  },
  attention: [
    { key: 'queue', label: 'Verwaltungsschleife', hint: 'Kontakte, die auf die Verwaltung warten', count: 5, to: '/kontakte?schleife=1' },
    { key: 'nolab', label: 'Ohne Labor', hint: 'Kein Labor im Umkreis gefunden', count: 3, to: '/kontakte?labor=ohne' },
    { key: 'docs', label: 'Neue Dokumente', hint: 'Heil- und Kostenplan hochgeladen', count: 2, to: '/kontakte?dokumente=1' },
  ],
  activity: {
    to: '/protokoll',
    items: [
      { key: 'l1', at: at(0, 9, 42), who: 'Heike Roth', action: 'Phase geändert: Labor-Termin vereinbart', subject: 'Mehmet Yıldız', to: '/kontakte/103' },
      { key: 'l2', at: at(0, 9, 15), who: 'System', action: 'Bestätigungsmail verschickt', subject: 'Peter Schröder', to: '/kontakte/41' },
      { key: 'l3', at: at(0, 8, 58), who: 'Frank Lorenz', action: 'Notiz angelegt', subject: 'Renate Kowalski', to: '/kontakte/101' },
      { key: 'l4', at: at(0, 8, 31), who: 'System', action: 'An Labor verteilt', subject: 'Dentallabor Muster' },
    ],
  },
};

const labProps: Omit<OverviewViewProps, 'name' | 'onOpen'> = {
  kind: 'lab',
  today: [
    { key: 'dt', label: 'Termine heute', value: 2, to: '/termine' },
    { key: 'od', label: 'Überfällig', value: 1, to: '/termine', due: true },
    { key: 'new', label: 'Neue Kontakte (7 Tage)', value: 4, to: '/kontakte?phase=1' },
    { key: 'ip', label: 'In Betreuung', value: 16, to: '/kontakte?phase=4' },
  ],
  overdue: overdue.slice(0, 1),
  upcoming: upcoming.filter((a) => a.phase >= 3).concat(appt('Anna Hoffmann', 1, 11, 0, 3, { text: 'Erstberatung' })),
  datesTo: '/termine',
  waiting: { items: waiting.slice(0, 3), total: 4, to: '/kontakte?phase=1&sort=patients.created_at.asc' },
  stalled: { items: stalled.filter((c) => c.phase! >= 3), total: 3, to: '/kontakte?ohne_schritt=1' },
  pipeline: { staleDays: 14, items: phases([[4, 1], [6, 2], [5, 0], [16, 4], [3, 0]]) },
  week: week([2, 3, 0, 4, 1, 0, 0]),
  trend: {
    title: 'Ihr Labor',
    period: 'Letzte 30 Tage, Vergleich mit den 30 Tagen davor',
    to: '/statistik',
    figures: [
      { label: 'Neue Kontakte', value: '18', delta: '+3', dir: 1, good: true },
      { label: 'Termine vereinbart', value: '7', delta: '+2', dir: 1, good: true },
      { label: 'Aufträge', value: '2', delta: '−1', dir: -1, good: false },
    ],
  },
};

const quietProps: Omit<OverviewViewProps, 'name' | 'onOpen'> = {
  ...staffProps,
  today: staffProps.today.map((c) => ({ ...c, value: 0 })),
  overdue: [],
  upcoming: [],
  waiting: { items: [], total: 0, to: '/kontakte?phase=1' },
  unconfirmed: { items: [], total: 0, to: '/kontakte?status=unconfirmed' },
  attention: staffProps.attention!.map((a) => ({ ...a, count: 0 })),
  stalled: { items: [], total: 0, to: '/kontakte?ohne_schritt=1' },
  pipeline: { staleDays: 14, items: phases([[0, 0], [12, 0], [8, 0], [30, 0], [4, 0]]) },
};

function Page({ user, props }: { user: string; props: Omit<OverviewViewProps, 'name' | 'onOpen'> }) {
  const me = users[user]!;
  const a = accessFor(me);
  const [qc] = useState(() => {
    const q = new QueryClient({ defaultOptions: { queries: { staleTime: Infinity, retry: false } } });
    q.setQueryData(['whoami'], me);
    return q;
  });
  return (
    <QueryClientProvider client={qc}>
      <div className="flex h-screen">
        <AppSidebar items={navFor(a)} userName={me.name} userContext={roleLabel(a)} onLogout={() => {}} />
        <OverviewView {...props} name={me.name} onOpen={() => {}} />
      </div>
    </QueryClientProvider>
  );
}

const meta = { title: 'Seiten/Übersicht', parameters: { layout: 'fullscreen', bare: true, route: '/uebersicht' } } satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

/** Telefonservice/Admin: Rückrufe, wartende und unbestätigte Anfragen, Verwaltung und Protokoll */
export const Admin: Story = { render: () => <Page user="Admin" props={staffProps} /> };

/** Labor: eigene Termine, neue Kontakte und die eigenen Zahlen */
export const Labor: Story = { render: () => <Page user="Standardlabor (Inhaber)" props={labProps} /> };

/** Ruhiger Tag: nichts fällig, alles bestätigt */
export const RuhigerTag: Story = { name: 'Ruhiger Tag', render: () => <Page user="Admin" props={quietProps} /> };
