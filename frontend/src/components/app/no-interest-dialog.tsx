import { Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogTitle } from '@/components/ui/dialog';

/** "Kein Interesse" archiviert den Kontakt und mailt bestätigte Patienten – daher immer mit Rückfrage. */
export function NoInterestDialog({
  open,
  onOpenChange,
  name,
  confirmed,
  queued,
  pending,
  onConfirm,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  name: string;
  confirmed: boolean;
  /** In der Padento-Schleife: „Kein Interesse“ gibt den Kontakt an das Labor weiter. */
  queued?: boolean;
  pending: boolean;
  onConfirm: () => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogTitle>{name} hat kein Interesse?</DialogTitle>
        <DialogDescription>
          {queued && 'Der Kontakt ist in der Padento-Schleife und wird damit an das Labor weitergegeben. '}
          Der Kontakt wird archiviert, offene Termine und Wiedervorlagen werden entfernt.
          {confirmed && ' Der Patient bekommt eine E-Mail, dass die Anfrage abgeschlossen ist.'}
        </DialogDescription>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline">Abbrechen</Button>
          </DialogClose>
          <Button variant="destructive" onClick={onConfirm} disabled={pending}>
            {pending && <Loader2 className="animate-spin" />}
            Kein Interesse eintragen
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
