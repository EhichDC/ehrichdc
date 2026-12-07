import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { CalendarX2, Inbox } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { EmptyState } from '@/components/ui/empty-state';
import { Skeleton } from '@/components/ui/skeleton';
import { notify } from '@/components/ui/toaster';

const meta = { title: 'Rückmeldung/Dialoge und Meldungen' } satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

function ConfirmDemo() {
  const [open, setOpen] = useState(true);
  const [pending, setPending] = useState(false);
  return (
    <>
      <Button variant="destructive" onClick={() => setOpen(true)}>Termin löschen …</Button>
      <ConfirmDialog
        open={open}
        onOpenChange={setOpen}
        title="Termin löschen?"
        confirmLabel="Termin löschen"
        destructive
        pending={pending}
        onConfirm={() => {
          setPending(true);
          setTimeout(() => {
            setPending(false);
            setOpen(false);
            notify.success('Termin gelöscht');
          }, 900);
        }}
      >
        <p>Der Termin am <b>Fr 04.12. um 10:00</b> mit Renate Kowalski wird entfernt.</p>
        <p>Der Patient bekommt dazu keine Nachricht.</p>
      </ConfirmDialog>
    </>
  );
}

export const Rueckfrage: Story = { name: 'Rückfrage', render: () => <ConfirmDemo /> };

export const Meldungen: Story = {
  render: () => (
    <div className="flex gap-2">
      <Button variant="outline" onClick={() => notify.success('Notiz gespeichert')}>Erfolg</Button>
      <Button variant="outline" onClick={() => notify.info('Erinnerung verschickt', 'Renate Kowalski bekommt eine E-Mail.')}>Info</Button>
      <Button variant="outline" onClick={() => notify.error('Speichern fehlgeschlagen', 'Die Verbindung zum Server ist abgebrochen. Bitte erneut versuchen.')}>Fehler</Button>
    </div>
  ),
};

export const Leerzustaende: Story = {
  name: 'Leerzustände',
  render: () => (
    <div className="grid max-w-[760px] grid-cols-2 gap-4">
      <Card>
        <EmptyState icon={<CalendarX2 />} title="Keine Termine diese Woche">
          Neue Termine erscheinen hier, sobald ein Kontakt einen Labortermin bekommt.
        </EmptyState>
      </Card>
      <Card>
        <EmptyState icon={<Inbox />} title="Noch keine Notizen" action={<Button size="sm">Notiz schreiben</Button>}>
          Halte fest, was im Gespräch besprochen wurde.
        </EmptyState>
      </Card>
    </div>
  ),
};

export const Laden: Story = {
  render: () => (
    <Card className="grid max-w-[420px] gap-3 p-6">
      <Skeleton className="h-5 w-2/3" />
      <Skeleton className="h-3.5 w-1/2" />
      <Skeleton className="mt-3 h-9 w-full" />
      <Skeleton className="h-9 w-full" />
    </Card>
  ),
};
