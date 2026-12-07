import type { Meta, StoryObj } from '@storybook/react-vite';
import { CalendarPlus, Loader2, MoreHorizontal, NotebookPen, Phone, Trash2 } from 'lucide-react';
import { Button, Kbd } from '@/components/ui/button';

const meta = {
  title: 'Bedienelemente/Button',
  component: Button,
  args: { children: 'Termin eintragen', variant: 'default', size: 'md' },
  argTypes: {
    variant: { control: 'inline-radio', options: ['default', 'outline', 'ghost', 'destructive'] },
    size: { control: 'inline-radio', options: ['sm', 'md', 'lg', 'icon', 'icon-sm'] },
  },
} satisfies Meta<typeof Button>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Varianten: Story = {
  render: () => (
    <div className="flex flex-wrap items-center gap-3">
      <Button><Phone /> Anrufen <Kbd>A</Kbd></Button>
      <Button variant="outline"><CalendarPlus /> Termin eintragen <Kbd>T</Kbd></Button>
      <Button variant="outline"><NotebookPen /> Notiz</Button>
      <Button variant="ghost">Abbrechen</Button>
      <Button variant="destructive"><Trash2 /> Endgültig löschen</Button>
      <Button variant="ghost" size="icon" aria-label="Aktionen"><MoreHorizontal /></Button>
    </div>
  ),
};

export const Groessen: Story = {
  name: 'Größen',
  render: () => (
    <div className="flex items-center gap-3">
      <Button size="sm">Klein · 32px</Button>
      <Button size="md">Standard · 36px</Button>
      <Button size="lg">Groß · 40px</Button>
    </div>
  ),
};

export const Zustaende: Story = {
  name: 'Zustände',
  render: () => (
    <div className="flex items-center gap-3">
      <Button disabled><Loader2 className="animate-spin" /> Speichert …</Button>
      <Button variant="outline" disabled>Nicht verfügbar</Button>
    </div>
  ),
};
