import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { Card } from '@/components/ui/card';
import { PhaseProgress } from '@/components/edc/phase-progress';
import { PhaseRing } from '@/components/edc/phase-ring';
import type { PhaseId } from '@/lib/phases';
import { counts } from './fixtures';

const meta = { title: 'Zahnfarbring/Phasen' } satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

function RingDemo() {
  const [v, setV] = useState<PhaseId | null>(2);
  return <PhaseRing value={v} onChange={setV} counts={counts} />;
}

export const Filter: Story = { render: () => <RingDemo /> };

function ProgressDemo() {
  const [p, setP] = useState<number>(2);
  return (
    <Card className="w-[460px] p-6">
      <PhaseProgress phase={p} onSelect={setP} />
    </Card>
  );
}

export const Fortschritt: Story = { render: () => <ProgressDemo /> };

export const AlleStufen: Story = {
  name: 'Fortschritt je Stufe',
  render: () => (
    <Card className="grid w-[460px] gap-6 p-6">
      {[1, 2, 3, 4, 5, 6].map((p) => <PhaseProgress key={p} phase={p} />)}
    </Card>
  ),
};
