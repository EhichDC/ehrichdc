import { useMemo, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { useLabOptions, useReferContact, type ReferType } from '@/api/hooks';
import type { ContactDetail } from '@/api/types';
import { Button } from '@/components/ui/button';
import { Combobox } from '@/components/ui/combobox';
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogTitle } from '@/components/ui/dialog';
import { FormField } from '@/components/ui/form-field';
import { Label } from '@/components/ui/label';
import { notify } from '@/components/ui/toaster';
import { RadioGroup as R } from 'radix-ui';
import { Alert, AlertDescription } from '@/components/ui/alert';

const TYPES: { value: ReferType; label: string; effect: string }[] = [
  {
    value: 'notavailable',
    label: 'Kontakt ist nicht erreichbar',
    effect: 'Phase wird „Kontaktaufnahme“, Termine werden entfernt. Patient und Labor bekommen eine E-Mail.',
  },
  {
    value: 'selfcontact',
    label: 'Labor vereinbart selbst einen Termin',
    effect: 'Kontakt gilt als bestätigt, Phase wird „Kontaktaufnahme“, Termine werden entfernt. Patient und Labor bekommen eine E-Mail.',
  },
  {
    value: 'justmove',
    label: 'Nur verschieben',
    effect: 'Der Kontakt wechselt das Labor. Das neue Labor bekommt eine E-Mail, wenn der Kontakt bestätigt ist.',
  },
];

/** Admin/Telefonservice: Kontakt an ein Labor weiterleiten. Alle Varianten lösen E-Mails aus. */
export function ReferDialog({ c, open, onOpenChange }: { c: ContactDetail; open: boolean; onOpenChange: (o: boolean) => void }) {
  const labs = useLabOptions(open);
  const refer = useReferContact(c.id);
  const [labId, setLabId] = useState<string | null>(null);
  const [type, setType] = useState<ReferType>('notavailable');
  const options = useMemo(
    () =>
      (labs.data ?? [])
        .filter((l) => l.status === 'aktiv' && l.id !== c.lab?.id)
        .map((l) => ({ value: String(l.id), label: l.name, hint: [l.zip, l.city].filter(Boolean).join(' ') || undefined })),
    [labs.data, c.lab?.id],
  );
  const lab = options.find((o) => o.value === labId);
  const effect = TYPES.find((t) => t.value === type)!.effect;

  async function submit() {
    if (!labId) return;
    try {
      await refer.mutateAsync({ labId: Number(labId), type });
      notify.success('Kontakt weitergeleitet', lab ? `an ${lab.label}` : undefined);
      onOpenChange(false);
    } catch {
      notify.error('Weiterleiten fehlgeschlagen', 'Bitte erneut versuchen.');
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[min(520px,calc(100vw-32px))]">
        <DialogTitle>An Labor weiterleiten</DialogTitle>
        <DialogDescription>
          {c.patientmeta?.name}
          {c.lab ? ` · bisher ${c.lab.name}` : ' · bisher ohne Labor'}
        </DialogDescription>
        <div className="mt-5 grid gap-5">
          <FormField label="Neues Labor" required>
            <Combobox
              options={options}
              value={labId}
              onChange={setLabId}
              loading={labs.isLoading}
              placeholder="Labor wählen"
              searchPlaceholder="Name, PLZ oder Ort …"
              emptyText="Kein aktives Labor gefunden."
            />
          </FormField>
          <div>
            <Label id="refer-type">Grund</Label>
            <R.Root value={type} onValueChange={(v) => setType(v as ReferType)} aria-labelledby="refer-type" className="grid gap-1.5">
              {TYPES.map((t) => (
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
            <Alert variant="due" className="mt-2 py-2.5">
              <AlertDescription>{effect}</AlertDescription>
            </Alert>
          </div>
        </div>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline">Abbrechen</Button>
          </DialogClose>
          <Button onClick={submit} disabled={!labId || refer.isPending}>
            {refer.isPending && <Loader2 className="animate-spin" />}
            Jetzt weiterleiten
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
