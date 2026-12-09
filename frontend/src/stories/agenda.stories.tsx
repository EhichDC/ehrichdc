import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { CalendarClock } from 'lucide-react';
import type { Appointment } from '@/api/dates';
import { Agenda } from '@/components/app/agenda';
import { EmptyState } from '@/components/ui/empty-state';

// Erfundene Termine relativ zu „jetzt“, damit Heute/Morgen immer stimmen.
const at = (days: number, h: number, m = 0) => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  d.setHours(h, m, 0, 0);
  return d;
};

const people = [
  ['Renate Kowalski', '0231 / 44 55 66', 'Dortmund', 3],
  ['Jürgen Albers', '0231 / 98 76 54', 'Dortmund', 3],
  ['Mehmet Yıldız', '0234 / 77 88 99', 'Bochum', 4],
  ['Sabine Becker', '0201 / 12 34 56', 'Essen', 2],
  ['Thomas Wagner', '02331 / 45 67 89', 'Hagen', 5],
] as const;

const appt = (i: number, d: Date, minutes: number | null, text: string | null = null): Appointment => {
  const [name, tel, city, phase] = people[i % people.length]!;
  return {
    key: `k${i}-${d.getTime()}`,
    kind: 'contact',
    contactId: i + 1,
    name,
    tel,
    city,
    at: d,
    until: minutes ? new Date(d.getTime() + minutes * 60_000) : null,
    phase,
    by: i % 2 ? 'Heike Roth' : 'Frank Lorenz',
    text,
  };
};

const now = at(0, 11, 20);
const upcoming = [
  appt(0, at(0, 9, 0), 45, 'Beratung Implantate'),
  appt(1, at(0, 10, 30), 30),
  appt(2, at(0, 14, 0), 60, 'Abdruck'),
  appt(3, at(1, 8, 30), 45),
  appt(4, at(1, 16, 0), 30, 'Anprobe'),
  appt(0, at(4, 11, 0), null),
];

const meta = { title: 'Seiten/Termine', parameters: { layout: 'fullscreen' } } satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

function Demo({ items }: { items: Appointment[] }) {
  const [sel, setSel] = useState<number | null>(null);
  return (
    <div className="max-w-[960px]">
      <Agenda
        items={items}
        now={now}
        selectedId={sel}
        onSelect={(a) => setSel(a.contactId)}
        empty={
          <EmptyState icon={<CalendarClock />} title="Keine anstehenden Termine">
            Termine tragen Sie im Kontakt ein: Kontakt öffnen und „Termin eintragen“ wählen (Taste T).
          </EmptyState>
        }
      />
    </div>
  );
}

export const Anstehend: Story = { render: () => <Demo items={upcoming} /> };
export const Vergangen: Story = {
  render: () => <Demo items={[appt(2, at(-1, 15, 0), 30), appt(1, at(-1, 9, 0), 45), appt(4, at(-6, 10, 0), null)]} />,
};
export const Leer: Story = { render: () => <Demo items={[]} /> };
export const Laedt: Story = { name: 'Lädt', render: () => <Agenda items={[]} loading onSelect={() => {}} /> };
