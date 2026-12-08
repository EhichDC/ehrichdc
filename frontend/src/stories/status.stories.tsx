import type { Meta, StoryObj } from '@storybook/react-vite';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { DsgvoNote } from '@/components/edc/dsgvo-note';
import { NextStep } from '@/components/edc/next-step';
import { PhaseChip } from '@/components/edc/phase-chip';

const meta = { title: 'Bausteine/Badges' } satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

export const Badges: Story = {
  render: () => (
    <Card className="flex w-max flex-wrap items-center gap-2.5 p-6">
      <Badge variant="due">Überfällig seit Fr 04.12.</Badge>
      <Badge variant="due">Heute 14:15</Badge>
      <Badge variant="ok">Termin bestätigt</Badge>
      <Badge variant="neutral">2. Anrufversuch</Badge>
      {[1, 2, 3, 4, 5, 6].map((p) => <PhaseChip key={p} phase={p} />)}
    </Card>
  ),
};

export const NaechsterSchritt: Story = {
  name: 'Nächster Schritt',
  render: () => {
    const now = new Date('2026-12-07T12:00:00');
    return (
      <Card className="grid w-max gap-3 p-6">
        <NextStep now={now} empDate="2026-12-04 09:00:00" labDate={null} />
        <NextStep now={now} empDate="2026-12-07 14:15:00" labDate={null} />
        <NextStep now={now} empDate="2026-12-15 09:00:00" labDate={null} />
        <NextStep now={now} empDate={null} labDate="2026-12-10 10:00:00" />
        <NextStep now={now} empDate={null} labDate={null} />
      </Card>
    );
  },
};

export const Dsgvo: Story = {
  name: 'DSGVO-Hinweis',
  render: () => (
    <div className="grid w-[520px] gap-4">
      <DsgvoNote acceptedAt="2026-12-03 10:00:00" deletionAt="2027-06-03 00:00:00" requestedDeletionAt={null} />
      <DsgvoNote acceptedAt={null} deletionAt={null} requestedDeletionAt={null} />
      <DsgvoNote acceptedAt="2026-01-03 10:00:00" deletionAt="2026-12-20 00:00:00" requestedDeletionAt="2026-12-05 08:00:00" />
    </div>
  ),
};
