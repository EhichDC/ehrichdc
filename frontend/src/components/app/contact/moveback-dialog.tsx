import { useState } from 'react';
import { Loader2 } from 'lucide-react';
import { RadioGroup as R } from 'radix-ui';
import { useMoveback, type MovebackType } from '@/api/hooks';
import type { ContactDetail } from '@/api/types';
import { Button } from '@/components/ui/button';
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogTitle } from '@/components/ui/dialog';
import { notify } from '@/components/ui/toaster';
import { Alert, AlertDescription } from '@/components/ui/alert';

/**
 * Labor (Kontaktverwaltung) gibt einen Kontakt an das Padento-Team zurück.
 * Mit Terminen: abgesagt oder nicht erschienen (Patient bekommt eine E-Mail).
 * Ohne Termin: erstmalig an Padento (keine E-Mail).
 */
export function MovebackDialog({ c, open, onOpenChange }: { c: ContactDetail; open: boolean; onOpenChange: (o: boolean) => void }) {
  const hasDates = c.dates.length > 0;
  const moveback = useMoveback(c.id);
  const [type, setType] = useState<MovebackType>(hasDates ? 'canceled' : 'nodate');
  const options: { value: MovebackType; label: string; effect: string }[] = hasDates
    ? [
        { value: 'canceled', label: 'Kontakt hat den Termin abgesagt und braucht einen neuen', effect: 'Der Patient bekommt eine E-Mail, dass sich das Padento-Team meldet.' },
        { value: 'missed', label: 'Kontakt ist unentschuldigt nicht zum Termin erschienen', effect: 'Der Patient bekommt eine E-Mail zum verpassten Termin.' },
      ]
    : [{ value: 'nodate', label: 'Kontakt von Padento bearbeiten lassen', effect: 'Dieser Kontakt wurde noch nie von Padento bearbeitet. Der Patient bekommt keine E-Mail.' }];

  async function submit() {
    try {
      await moveback.mutateAsync(type);
      notify.success('An Padento zurückgegeben', 'Das Padento-Team versucht, den Kontakt zu erreichen.');
      onOpenChange(false);
    } catch {
      notify.error('Zurückgeben fehlgeschlagen', 'Bitte erneut versuchen.');
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[min(520px,calc(100vw-32px))]">
        <DialogTitle>An Padento zurückgeben</DialogTitle>
        <DialogDescription>Das Padento-Team versucht dann, mit {c.patientmeta?.name ?? 'dem Kontakt'} Kontakt aufzunehmen.</DialogDescription>
        <R.Root value={type} onValueChange={(v) => setType(v as MovebackType)} aria-label="Grund" className="mt-5 grid gap-1.5">
          {options.map((t) => (
            <label key={t.value} className="flex cursor-pointer items-center gap-2.5 rounded-md px-1 py-1">
              <R.Item
                value={t.value}
                className="grid size-[18px] shrink-0 place-items-center rounded-full bg-[var(--card)] shadow-[inset_0_1px_2px_rgb(var(--shadow-tint)/0.08),0_0_0_1px_color-mix(in_oklab,var(--foreground)_26%,transparent)] outline-none dark:bg-white/6 dark:shadow-[0_0_0_1px_rgb(255_255_255/0.22)] focus-visible:shadow-[0_0_0_1px_var(--ring),0_0_0_4px_color-mix(in_oklab,var(--ring)_18%,transparent)] data-[state=checked]:bg-[var(--cta-from)] data-[state=checked]:shadow-[inset_0_1px_0_rgb(255_255_255/0.28),0_0_0_1px_var(--cta-from)]"
              >
                <R.Indicator className="size-2 rounded-full bg-primary-foreground" />
              </R.Item>
              {t.label}
            </label>
          ))}
        </R.Root>
        <Alert variant="due" className="mt-3 py-2.5">
          <AlertDescription>{options.find((o) => o.value === type)?.effect}</AlertDescription>
        </Alert>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline">Abbrechen</Button>
          </DialogClose>
          <Button onClick={submit} disabled={moveback.isPending}>
            {moveback.isPending && <Loader2 className="animate-spin" />}
            Jetzt zurückgeben
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
