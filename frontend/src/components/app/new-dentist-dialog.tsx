import { useMemo, useState, type FormEvent } from 'react';
import { Loader2 } from 'lucide-react';
import { DentistCreateError, useDentistListActions, useLabOptions } from '@/api/hooks';
import { Button } from '@/components/ui/button';
import { Combobox } from '@/components/ui/combobox';
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogTitle } from '@/components/ui/dialog';
import { FormField } from '@/components/ui/form-field';
import { Input } from '@/components/ui/input';
import { notify } from '@/components/ui/toaster';

const EMPTY = { praxisname: '', name: '', street: '', zip: '', city: '', phone: '' };

/**
 * Zahnarzt von Hand anlegen (Stufe „Fremd“, bestätigt, ohne Mail).
 * Admin wählt das Labor, alle anderen legen für ihr eigenes Labor an.
 */
export function NewDentistDialog({
  open,
  onOpenChange,
  ownLabId,
  onCreated,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  ownLabId?: number;
  onCreated: (id: number) => void;
}) {
  const { create } = useDentistListActions();
  const labs = useLabOptions(open && !ownLabId);
  const [f, setF] = useState(EMPTY);
  const [labId, setLabId] = useState<string | null>(null);
  const [touched, setTouched] = useState(false);
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF((x) => ({ ...x, [k]: e.target.value }));

  const errors = {
    praxisname: !f.praxisname.trim() ? 'Bitte den Namen der Praxis eingeben.' : null,
    name: !f.name.trim() ? 'Bitte den Namen des Zahnarztes eingeben.' : null,
    street: !f.street.trim() ? 'Bitte die Straße eingeben.' : null,
    zip: f.zip.trim() && !/^\d{4,5}$/.test(f.zip.trim()) ? 'Bitte eine Postleitzahl mit 4 oder 5 Ziffern eingeben.' : null,
    phone: f.phone.replace(/\D/g, '').length < 6 ? 'Bitte eine Telefonnummer eingeben.' : null,
    lab: !ownLabId && !labId ? 'Bitte ein Labor wählen.' : null,
  };
  const valid = Object.values(errors).every((e) => !e);
  const show = (k: keyof typeof errors) => (touched ? errors[k] : null);

  const options = useMemo(
    () =>
      (labs.data ?? [])
        .filter((l) => l.status === 'aktiv')
        .map((l) => ({ value: String(l.id), label: l.name, hint: [l.zip, l.city].filter(Boolean).join(' ') || undefined })),
    [labs.data],
  );

  async function submit(e: FormEvent) {
    e.preventDefault();
    setTouched(true);
    if (!valid) return;
    try {
      const id = await create.mutateAsync({
        labId: ownLabId ?? Number(labId),
        praxisname: f.praxisname.trim(),
        name: f.name.trim(),
        street: f.street.trim(),
        zip: f.zip.trim(),
        city: f.city.trim(),
        phone: f.phone.trim(),
      });
      notify.success('Zahnarzt angelegt', f.praxisname.trim());
      onOpenChange(false);
      setF(EMPTY);
      setLabId(null);
      setTouched(false);
      onCreated(id);
    } catch (err) {
      notify.error('Zahnarzt nicht angelegt', err instanceof DentistCreateError ? err.message : 'Bitte Telefonnummer prüfen und erneut versuchen.');
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[min(540px,calc(100vw-32px))]">
        <DialogTitle>Neuen Zahnarzt anlegen</DialogTitle>
        <DialogDescription>Der Zahnarzt startet in der Stufe „Fremd“. Er bekommt keine E-Mail.</DialogDescription>
        <form id="new-dentist" onSubmit={submit} noValidate className="mt-5 grid gap-4">
          <FormField label="Praxis" required error={show('praxisname')}>
            <Input value={f.praxisname} onChange={set('praxisname')} placeholder="Zahnarztpraxis am Markt" autoComplete="off" />
          </FormField>
          <FormField label="Zahnarzt oder Zahnärztin" required error={show('name')}>
            <Input value={f.name} onChange={set('name')} placeholder="Dr. Vorname Nachname" autoComplete="off" />
          </FormField>
          <FormField label="Straße und Hausnummer" required error={show('street')}>
            <Input value={f.street} onChange={set('street')} autoComplete="off" />
          </FormField>
          <div className="grid grid-cols-[112px_1fr] gap-3">
            <FormField label="PLZ" error={show('zip')}>
              <Input className="num" value={f.zip} onChange={set('zip')} inputMode="numeric" autoComplete="off" />
            </FormField>
            <FormField label="Ort">
              <Input value={f.city} onChange={set('city')} autoComplete="off" />
            </FormField>
          </div>
          <FormField label="Telefon" required error={show('phone')}>
            <Input className="num" value={f.phone} onChange={set('phone')} inputMode="tel" placeholder="0231 1234567" autoComplete="off" />
          </FormField>
          {!ownLabId && (
            <FormField label="Labor" required error={show('lab')}>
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
          )}
        </form>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline">Abbrechen</Button>
          </DialogClose>
          <Button type="submit" form="new-dentist" disabled={create.isPending}>
            {create.isPending && <Loader2 className="animate-spin" />}
            Zahnarzt anlegen
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
