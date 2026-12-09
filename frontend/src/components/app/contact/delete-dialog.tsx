import { useState } from 'react';
import { useDeleteContact } from '@/api/hooks';
import { Checkbox } from '@/components/ui/checkbox';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { Label } from '@/components/ui/label';
import { notify } from '@/components/ui/toaster';

/** Nur Admin. Hat der Patient die Löschung beantragt, wird endgültig gelöscht. */
export function DeleteContactDialog({
  id,
  name,
  requestedDeletion,
  open,
  onOpenChange,
  onDeleted,
}: {
  id: number;
  name: string;
  requestedDeletion: boolean;
  open: boolean;
  onOpenChange: (o: boolean) => void;
  onDeleted?: () => void;
}) {
  const del = useDeleteContact();
  const [sendMail, setSendMail] = useState(false);
  const [all, setAll] = useState(false);

  return (
    <ConfirmDialog
      open={open}
      onOpenChange={onOpenChange}
      title={`${name} löschen?`}
      confirmLabel="Kontakt löschen"
      destructive
      pending={del.isPending}
      onConfirm={async () => {
        try {
          await del.mutateAsync({ id, send_mail: sendMail, delete_all: all });
          notify.success('Kontakt gelöscht');
          onOpenChange(false);
          onDeleted?.();
        } catch {
          notify.error('Löschen fehlgeschlagen', 'Bitte erneut versuchen.');
        }
      }}
    >
      <p>
        {requestedDeletion
          ? 'Der Patient hat die Löschung beantragt. Der Kontakt wird endgültig gelöscht und lässt sich nicht wiederherstellen.'
          : 'Der Kontakt verschwindet aus allen Listen.'}
      </p>
      <div className="mt-4 grid gap-2.5 text-foreground">
        <div className="flex items-center gap-2.5">
          <Checkbox id={`del-mail-${id}`} checked={sendMail} onCheckedChange={(v) => setSendMail(v === true)} />
          <Label htmlFor={`del-mail-${id}`} className="mb-0 font-normal">Patienten per E-Mail über die Löschung informieren</Label>
        </div>
        <div className="flex items-center gap-2.5">
          <Checkbox id={`del-all-${id}`} checked={all} onCheckedChange={(v) => setAll(v === true)} />
          <Label htmlFor={`del-all-${id}`} className="mb-0 font-normal">Alle Kontakte mit derselben E-Mail-Adresse endgültig löschen</Label>
        </div>
      </div>
    </ConfirmDialog>
  );
}
