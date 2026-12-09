import { useMemo, useState, type FormEvent } from 'react';
import { Loader2 } from 'lucide-react';
import { useCreateContact, useLabOptions } from '@/api/hooks';
import { Button } from '@/components/ui/button';
import { Combobox } from '@/components/ui/combobox';
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogTitle } from '@/components/ui/dialog';
import { FormField } from '@/components/ui/form-field';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { notify } from '@/components/ui/toaster';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Kontakt von Hand anlegen. Admin/Telefonservice wählen das Labor,
 * CRM-Nutzer legen immer für ihr eigenes Labor an.
 */
export function NewContactDialog({
  open,
  onOpenChange,
  ownLabId,
  onCreated,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  /** Gesetzt für CRM-Nutzer: dann keine Laborauswahl. */
  ownLabId?: number;
  onCreated: (id: number) => void;
}) {
  const create = useCreateContact();
  const labs = useLabOptions(open && !ownLabId);
  const [f, setF] = useState({ salutation: 'Frau', name: '', zip: '', email: '', phone: '' });
  const [labId, setLabId] = useState<string | null>(null);
  const [touched, setTouched] = useState(false);
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF((x) => ({ ...x, [k]: e.target.value }));

  const errors = {
    name: !f.name.trim() ? 'Bitte Vor- und Nachnamen eingeben.' : null,
    zip: !/^\d{4,5}$/.test(f.zip.trim()) ? 'Bitte eine Postleitzahl mit 4 oder 5 Ziffern eingeben.' : null,
    email: !EMAIL.test(f.email.trim()) ? 'Bitte eine gültige E-Mail-Adresse eingeben.' : null,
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
      const r = await create.mutateAsync({
        salutation: f.salutation,
        name: f.name.trim(),
        zip: f.zip.trim(),
        email: f.email.trim(),
        phone: f.phone.trim(),
        labid: ownLabId ?? Number(labId),
      });
      notify.success('Kontakt angelegt', f.name.trim());
      onOpenChange(false);
      setF({ salutation: 'Frau', name: '', zip: '', email: '', phone: '' });
      setLabId(null);
      setTouched(false);
      onCreated(r.patient_id);
    } catch {
      notify.error('Kontakt nicht angelegt', 'Bitte Angaben prüfen und erneut versuchen.');
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[min(520px,calc(100vw-32px))]">
        <DialogTitle>Neuen Kontakt anlegen</DialogTitle>
        <DialogDescription>
          Der Patient bekommt eine E-Mail mit der Bitte, selbst einen Termin beim Labor zu vereinbaren. Ausnahme: Das Labor läuft über die
          Padento-Schleife.
        </DialogDescription>
        <form id="new-contact" onSubmit={submit} noValidate className="mt-5 grid gap-4">
          <div className="grid grid-cols-[112px_1fr] gap-3">
            <FormField label="Anrede">
              <Select value={f.salutation} onValueChange={(v) => setF((x) => ({ ...x, salutation: v }))}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Frau">Frau</SelectItem>
                  <SelectItem value="Herr">Herr</SelectItem>
                </SelectContent>
              </Select>
            </FormField>
            <FormField label="Name" required error={show('name')}>
              <Input value={f.name} onChange={set('name')} placeholder="Vorname Nachname" autoComplete="off" autoFocus />
            </FormField>
          </div>
          <div className="grid grid-cols-[112px_1fr] gap-3">
            <FormField label="PLZ" required error={show('zip')}>
              <Input className="num" value={f.zip} onChange={set('zip')} inputMode="numeric" autoComplete="off" />
            </FormField>
            <FormField label="E-Mail" required error={show('email')}>
              <Input type="email" value={f.email} onChange={set('email')} placeholder="name@beispiel.de" autoComplete="off" />
            </FormField>
          </div>
          <FormField label="Telefon">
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
          <Button type="submit" form="new-contact" disabled={create.isPending}>
            {create.isPending && <Loader2 className="animate-spin" />}
            Kontakt anlegen
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
