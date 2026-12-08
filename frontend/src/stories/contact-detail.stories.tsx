import type { Meta, StoryObj } from '@storybook/react-vite';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useState, type ReactNode } from 'react';
import type { ContactDetail as Detail, ContactLock, CurrentUser, LabListItem, TimelineEntry } from '@/api/types';
import { ContactDetail } from '@/components/app/contact-detail';
import { DeleteContactDialog } from '@/components/app/contact/delete-dialog';
import { MovebackDialog } from '@/components/app/contact/moveback-dialog';
import { ContactPrint } from '@/components/app/contact/print';
import { ReferDialog } from '@/components/app/contact/refer-dialog';
import { TasksSection } from '@/components/app/contact/tasks';
import { NewContactDialog } from '@/components/app/new-contact-dialog';
import { contacts, users } from './fixtures';

// Erfundene Daten. Kein Backend: Abfragen sind vorbefüllt, Änderungen laufen ins Leere.

const stamp = (daysAgo: number, h = 10) => {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  d.setHours(h, 15, 0, 0);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}:00`;
};

const TASKS = ['Erstanruf', 'Unterlagen per Mail schicken', 'Rückruf nach zwei Tagen', 'Termin im Labor anbieten', 'Kostenvoranschlag nachfassen', 'Feedback nach Termin', 'Abschluss dokumentieren'];

function detail(over: Partial<Detail> = {}): Detail {
  const c = contacts[0]!;
  return {
    ...c,
    patientmeta: { ...c.patientmeta!, salutation: 'Frau', has_fear: 'yes', has_dentist: 'no', has_sdi: 'ns', insurance: 'Prothese drückt beim Essen', ref: 'Google', orig_ref: 'Google', orig_page: '/implantate' },
    lab: {
      id: 1,
      name: 'Dentallabor Muster',
      membership: 1,
      status: 'aktiv',
      labmeta: { contact_person: 'Frau Muster', tel: '0231 / 00 11 22', street: 'Laborweg 2', zip: '44135', city: 'Dortmund' },
      user: { id: 9, name: 'Labor Muster', email: 'labor@beispiel.de' },
    },
    movedback: 0,
    attachments: [],
    dates: [{ id: 1, date: stamp(-3, 9), end: stamp(-3, 10), text: null, phase: 3, phase_label: 'Labor-Termin vereinbart' }],
    tasks: TASKS.map((title, i) => ({ id: i + 1, title, completed_at: i < 2 ? stamp(2) : null, order: i })),
    notes: [
      { id: 1, msg: '<p>Rückruf vereinbart, möchte Beratung zu Implantaten.<br/>Unterlagen per Mail geschickt.</p>', created_at: stamp(2), user: { id: 3, name: 'Heike Roth' } },
      { id: 2, msg: '<p>Nicht erreicht, Mailbox.</p>', created_at: stamp(3, 16), user: { id: 3, name: 'Heike Roth' } },
    ],
    confirmer: { id: 1, name: 'Petra Engel' },
    workday_from: '16:00',
    workday_till: '18:00',
    ...over,
  } as Detail;
}

const timeline: TimelineEntry[] = [
  { who: 'Heike Roth', when: 'vor 2 Tagen', text: 'Phase auf „Kontaktaufnahme“ gesetzt' },
  { who: 'System', when: 'vor 3 Tagen', text: 'Aufgaben aus der Vorlage angelegt' },
  { who: 'System', when: 'vor 3 Tagen', text: 'Kontakt hat die Datenschutzerklärung akzeptiert' },
];

const labs: LabListItem[] = ['Dentallabor Muster', 'Zahntechnik Beispiel', 'Dentallabor Nord', 'Labor am Markt'].map((name, i) => ({
  id: i + 1,
  name,
  zip: `4413${i}`,
  city: 'Dortmund',
  status: 'aktiv',
})) as LabListItem[];

function Seeded({ me, c, lock = null, children }: { me: CurrentUser; c: Detail; lock?: ContactLock | null; children: ReactNode }) {
  const [qc] = useState(() => {
    const q = new QueryClient({ defaultOptions: { queries: { staleTime: Infinity, retry: false, refetchOnWindowFocus: false } } });
    q.setQueryData(['whoami'], me);
    q.setQueryData(['contact', c.id], c);
    q.setQueryData(['timeline', c.id], timeline);
    q.setQueryData(['callback', c.id], '');
    q.setQueryData(['contact-lock', c.id], lock);
    q.setQueryData(['lab-options'], labs);
    return q;
  });
  return <QueryClientProvider client={qc}>{children}</QueryClientProvider>;
}

const meta = { title: 'Seiten/Kontakte/Detail', parameters: { layout: 'fullscreen', bare: true } } satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

const Panel = ({ me, c, lock }: { me: CurrentUser; c: Detail; lock?: ContactLock | null }) => (
  <Seeded me={me} c={c} lock={lock}>
    <div className="flex h-screen justify-end">
      <ContactDetail id={c.id} onClose={() => {}} />
    </div>
  </Seeded>
);

export const Admin: Story = { render: () => <Panel me={users.Admin!} c={detail()} /> };

export const Unbestaetigt: Story = {
  name: 'Unbestätigt, Schleife, zurückgeleitet',
  render: () => <Panel me={users.Admin!} c={detail({ confirmed: 0, queued: 1, movedback: 1, dates: [] })} />,
};

/** Druckblatt am Bildschirm, so wie es auf A4 erscheint (im Browser über „Drucken“ im Menü). */
export const Druckansicht: Story = {
  render: () => (
    <Seeded me={users.Admin!} c={detail()}>
      <style>{'.print-sheet{display:block!important;width:210mm;min-height:297mm;margin:24px auto;padding:14mm 16mm;background:#fff;box-shadow:0 2px 24px rgba(0,0,0,.12)}'}</style>
      <ContactPrint c={detail()} isStaff canSeeEmail />
    </Seeded>
  ),
};

export const Archiviert: Story = { render: () => <Panel me={users.Admin!} c={detail({ archived: 1, phase: 6 })} /> };

export const Gesperrt: Story = {
  name: 'Wird gerade bearbeitet',
  render: () => (
    <Panel me={users.Admin!} c={detail()} lock={{ user_id: 42, created_at: stamp(0), updated_at: stamp(0), user: { id: 42, name: 'Monika Fuchs' } }} />
  ),
};

export const Labor: Story = { name: 'Labor-Ansicht', render: () => <Panel me={users['Labor Kontaktverwaltung (Mitglied)']!} c={detail()} /> };

export const VieleAufgaben: Story = {
  name: 'Aufgaben (eingeklappt)',
  render: () => {
    const c = detail({ tasks: [...TASKS, ...TASKS].map((title, i) => ({ id: i + 1, title, completed_at: null, order: i })) });
    return (
      <Seeded me={users.Admin!} c={c}>
        <div className="max-w-[480px]">
          <TasksSection c={c} canDelete />
        </div>
      </Seeded>
    );
  },
};

function DialogStory({ which }: { which: 'refer' | 'moveback' | 'delete' | 'new' }) {
  const c = detail();
  const [open, setOpen] = useState(true);
  return (
    <Seeded me={users.Admin!} c={c}>
      {which === 'refer' && <ReferDialog c={c} open={open} onOpenChange={setOpen} />}
      {which === 'moveback' && <MovebackDialog c={c} open={open} onOpenChange={setOpen} />}
      {which === 'delete' && <DeleteContactDialog id={c.id} name={c.patientmeta!.name} requestedDeletion={false} open={open} onOpenChange={setOpen} />}
      {which === 'new' && <NewContactDialog open={open} onOpenChange={setOpen} onCreated={() => {}} />}
    </Seeded>
  );
}

export const Weiterleiten: Story = { render: () => <DialogStory which="refer" /> };
export const Zurueckgeben: Story = { name: 'Zurückgeben', render: () => <DialogStory which="moveback" /> };
export const Loeschen: Story = { name: 'Löschen', render: () => <DialogStory which="delete" /> };
export const NeuerKontakt: Story = { name: 'Neuer Kontakt', render: () => <DialogStory which="new" /> };
