import type { Meta, StoryObj } from '@storybook/react-vite';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { DateDialog } from '@/components/app/date-dialog';

const meta = { title: 'Bausteine/Dialog' } satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

function Demo() {
  const [qc] = useState(() => new QueryClient());
  const [open, setOpen] = useState(true);
  return (
    <QueryClientProvider client={qc}>
      <Button onClick={() => setOpen(true)}>Dialog öffnen</Button>
      <DateDialog open={open} onOpenChange={setOpen} contactId={0} name="Jürgen Albers" />
    </QueryClientProvider>
  );
}

/** Der echte Termin-Dialog; „Termin speichern“ läuft in Storybook ins Leere. */
export const TerminEintragen: Story = { name: 'Termin eintragen', render: () => <Demo /> };
