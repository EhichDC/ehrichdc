import type { Meta, StoryObj } from '@storybook/react-vite';
import { Button } from '@/components/ui/button';
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input, Textarea } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

const meta = { title: 'Bedienelemente/Dialog' } satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

export const TerminEintragen: Story = {
  name: 'Termin eintragen',
  render: () => (
    <Dialog defaultOpen>
      <DialogTrigger asChild>
        <Button>Dialog öffnen</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogTitle>Termin eintragen</DialogTitle>
        <DialogDescription>Jürgen Albers · Labor-Termin zur Beratung</DialogDescription>
        <div className="mt-5 grid grid-cols-2 gap-3">
          <div><Label>Datum</Label><Input type="date" defaultValue="2026-12-10" /></div>
          <div><Label>Uhrzeit</Label><Input type="time" defaultValue="15:30" /></div>
        </div>
        <div className="mt-3"><Label>Notiz</Label><Textarea placeholder="Was soll mitgebracht werden?" /></div>
        <DialogFooter>
          <DialogClose asChild><Button variant="outline">Abbrechen</Button></DialogClose>
          <Button>Termin speichern</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  ),
};
