import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { ContactsTable } from '@/components/app/contacts-table';
import { contacts } from './fixtures';

const meta = { title: 'Seiten/Kontakte/Tabelle', parameters: { layout: 'fullscreen' } } satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

function TableDemo({ showLab }: { showLab: boolean }) {
  const [sel, setSel] = useState<number | null>(2);
  return <ContactsTable contacts={contacts} selectedId={sel} onSelect={setSel} showLab={showLab} />;
}

export const Standard: Story = { render: () => <TableDemo showLab={false} /> };
export const MitLabor: Story = { name: 'Mit Labor (Admin)', render: () => <TableDemo showLab /> };
export const Leer: Story = { render: () => <ContactsTable contacts={[]} selectedId={null} onSelect={() => {}} /> };
