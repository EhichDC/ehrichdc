import { useState, type FormEvent } from 'react';
import { Loader2 } from 'lucide-react';
import { useSaveDate, type RecordKind } from '@/api/hooks';
import { Button } from '@/components/ui/button';
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogTitle } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/input';
import { DateField, TimeSelect, isoDay } from '@/components/ui/date-time-picker';
import { FieldHint, Label } from '@/components/ui/label';


export function DateDialog({
  open,
  onOpenChange,
  contactId,
  name,
  kind = 'contact',
  purpose = 'Labor-Termin zur Beratung',
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  contactId: number;
  name: string;
  kind?: RecordKind;
  purpose?: string;
}) {
  const save = useSaveDate(contactId, kind);
  const tomorrow = new Date(Date.now() + 86_400_000);
  const [day, setDay] = useState(isoDay(tomorrow));
  const [from, setFrom] = useState('10:00');
  const [to, setTo] = useState('11:00');
  const [text, setText] = useState('');
  const invalid = !day || !from || !to || to <= from;

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (invalid) return;
    await save.mutateAsync({ datum: `${day} ${from}:00`, end: `${day} ${to}:00`, text });
    onOpenChange(false);
    setText('');
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogTitle>Termin eintragen</DialogTitle>
        <DialogDescription>
          {name} · {purpose}
        </DialogDescription>
        <form onSubmit={submit} className="mt-5 grid gap-3">
          <div>
            <Label htmlFor="d-day">Datum</Label>
            <DateField id="d-day" value={day} min={isoDay(new Date())} onChange={setDay} clearable={false} className="min-w-0" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="min-w-0">
              <Label htmlFor="d-from">Von</Label>
              <TimeSelect id="d-from" value={from} onChange={setFrom} />
            </div>
            <div className="min-w-0">
              <Label htmlFor="d-to">Bis</Label>
              <TimeSelect id="d-to" value={to} onChange={setTo} aria-invalid={to <= from} />
            </div>
          </div>
          {to <= from && <FieldHint error>Das Ende muss nach dem Beginn liegen.</FieldHint>}
          <div>
            <Label htmlFor="d-text">Notiz</Label>
            <Textarea id="d-text" placeholder="Was soll mitgebracht werden?" value={text} onChange={(e) => setText(e.target.value)} />
            <FieldHint>Der Patient bekommt eine Terminbestätigung per E-Mail. Die Phase springt auf „Labor-Termin vereinbart“.</FieldHint>
          </div>
          {save.isError && <FieldHint error role="alert">Termin wurde nicht gespeichert – bitte erneut versuchen.</FieldHint>}
          <DialogFooter>
            <DialogClose asChild>
              <Button type="button" variant="outline">Abbrechen</Button>
            </DialogClose>
            <Button type="submit" disabled={invalid || save.isPending}>
              {save.isPending && <Loader2 className="animate-spin" />}
              Termin speichern
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
