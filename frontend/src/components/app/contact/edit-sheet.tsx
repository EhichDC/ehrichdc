import { useState, type FormEvent } from 'react';
import { Loader2 } from 'lucide-react';
import { useUpdateContact } from '@/api/hooks';
import type { ContactDetail } from '@/api/types';
import { Button } from '@/components/ui/button';
import { FormField } from '@/components/ui/form-field';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Sheet, SheetClose, SheetContent } from '@/components/ui/sheet';
import { notify } from '@/components/ui/toaster';

/** Stammdaten bearbeiten. Labore dürfen die E-Mail nicht ändern und sehen sie erst nach Bestätigung. */
export function EditSheet({
  c,
  open,
  onOpenChange,
  canEditEmail,
  canSeeEmail,
}: {
  c: ContactDetail;
  open: boolean;
  onOpenChange: (o: boolean) => void;
  canEditEmail: boolean;
  canSeeEmail: boolean;
}) {
  const m = c.patientmeta;
  const update = useUpdateContact(c);
  const [f, setF] = useState({
    salutation: m?.salutation ?? '',
    name: m?.name ?? '',
    email: m?.email ?? '',
    tel: m?.tel ?? '',
    mobile: m?.mobile ?? '',
    street: m?.street ?? '',
    zip: m?.zip ?? '',
    city: m?.city ?? '',
  });
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF((x) => ({ ...x, [k]: e.target.value }));
  const nameMissing = !f.name.trim();

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (nameMissing) return;
    try {
      await update.mutateAsync({ patientmeta: { ...f, name: f.name.trim(), salutation: f.salutation || null } });
      notify.success('Kontaktdaten gespeichert');
      onOpenChange(false);
    } catch {
      notify.error('Kontaktdaten nicht gespeichert', 'Bitte Telefonnummern prüfen und erneut versuchen.');
    }
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        title="Kontaktdaten bearbeiten"
        description={m?.name}
        footer={
          <>
            <SheetClose asChild>
              <Button variant="outline">Abbrechen</Button>
            </SheetClose>
            <Button type="submit" form="edit-contact" disabled={update.isPending || nameMissing}>
              {update.isPending && <Loader2 className="animate-spin" />}
              Speichern
            </Button>
          </>
        }
      >
        <form id="edit-contact" onSubmit={submit} className="grid gap-4">
          <div className="grid grid-cols-[128px_1fr] gap-3">
            <FormField label="Anrede">
              <Select value={f.salutation || 'none'} onValueChange={(v) => setF((x) => ({ ...x, salutation: v === 'none' ? '' : v }))}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">keine</SelectItem>
                  <SelectItem value="Frau">Frau</SelectItem>
                  <SelectItem value="Herr">Herr</SelectItem>
                </SelectContent>
              </Select>
            </FormField>
            <FormField label="Name" required error={nameMissing ? 'Bitte einen Namen eingeben.' : null}>
              <Input value={f.name} onChange={set('name')} autoComplete="off" />
            </FormField>
          </div>
          {canSeeEmail && (
            <FormField label="E-Mail" hint={canEditEmail ? undefined : 'Die E-Mail-Adresse ändert das Padento-Team.'}>
              <Input type="email" value={f.email} onChange={set('email')} disabled={!canEditEmail} autoComplete="off" />
            </FormField>
          )}
          <div className="grid grid-cols-2 gap-3">
            <FormField label="Telefon">
              <Input className="num" value={f.tel} onChange={set('tel')} inputMode="tel" autoComplete="off" />
            </FormField>
            <FormField label="Mobil">
              <Input className="num" value={f.mobile} onChange={set('mobile')} inputMode="tel" autoComplete="off" />
            </FormField>
          </div>
          <FormField label="Straße">
            <Input value={f.street} onChange={set('street')} autoComplete="off" />
          </FormField>
          <div className="grid grid-cols-[128px_1fr] gap-3">
            <FormField label="PLZ">
              <Input className="num" value={f.zip} onChange={set('zip')} inputMode="numeric" autoComplete="off" />
            </FormField>
            <FormField label="Ort">
              <Input value={f.city} onChange={set('city')} autoComplete="off" />
            </FormField>
          </div>
          <p className="text-[13px] text-muted-foreground">Ein leeres Telefonfeld lässt die gespeicherte Nummer unverändert.</p>
        </form>
      </SheetContent>
    </Sheet>
  );
}
