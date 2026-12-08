import { useState, type FormEvent, type ReactNode } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Loader2 } from 'lucide-react';
import { createEdcCustomer, NewLabError, type NewLabInput } from '@/api/hooks';
import { Button } from '@/components/ui/button';
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogTitle } from '@/components/ui/dialog';
import { FormField } from '@/components/ui/form-field';
import { Input, noAutofill } from '@/components/ui/input';
import { notify } from '@/components/ui/toaster';

const EMPTY = { name: '', contactPerson: '', email: '', password: '', confirm: '' };
type Field = keyof NewLabInput | 'confirm';

/**
 * Formular „Neuer EDC-Kunde“ für die öffentliche Registrierung und den Dialog in der Laborliste.
 * `forOther`: Das Team legt den Zugang für ein Labor an, Passwort-Manager sollen dann nichts vorschlagen.
 */
function useNewLabForm(onCreated: (r: { id: number; signedInAsLab: boolean }) => void) {
  const [f, setF] = useState(EMPTY);
  const [touched, setTouched] = useState(false);
  const [server, setServer] = useState<Partial<Record<Field, string>>>({});
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof EMPTY) => (e: { target: { value: string } }) => {
    setF((x) => ({ ...x, [k]: e.target.value }));
    setServer((s) => ({ ...s, [k]: undefined }));
  };

  const local: Record<Field, string | null> = {
    name: !f.name.trim() ? 'Bitte den Namen des Labors eingeben.' : null,
    contactPerson: !f.contactPerson.trim() ? 'Bitte den Namen des Laborinhabers eingeben.' : null,
    email: !/^\S+@\S+\.\S+$/.test(f.email.trim()) ? 'Bitte eine gültige E-Mail-Adresse eingeben.' : null,
    password: f.password.length < 8 ? 'Das Passwort braucht mindestens 8 Zeichen.' : null,
    confirm: f.confirm !== f.password ? 'Die Passwörter stimmen nicht überein.' : null,
  };
  const error = (k: Field) => server[k] ?? (touched ? local[k] : null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setTouched(true);
    if (Object.values(local).some(Boolean)) return;
    setBusy(true);
    try {
      const r = await createEdcCustomer({ name: f.name.trim(), contactPerson: f.contactPerson.trim(), email: f.email.trim(), password: f.password });
      setF(EMPTY);
      setTouched(false);
      onCreated({ id: r.id, signedInAsLab: r.signed_in_as_lab });
    } catch (err) {
      if (err instanceof NewLabError) setServer(err.fields);
      else notify.error('Labor nicht angelegt', 'Der Server ist gerade nicht erreichbar. Bitte gleich noch einmal versuchen.');
    } finally {
      setBusy(false);
    }
  }

  return { f, set, error, submit, busy };
}

function Fields({ form, forOther, autoFocus }: { form: ReturnType<typeof useNewLabForm>; forOther: boolean; autoFocus?: boolean }) {
  const { f, set, error } = form;
  const pw = forOther ? noAutofill : { autoComplete: 'new-password' };
  return (
    <>
      <FormField label="Name des Labors" required error={error('name')}>
        <Input value={f.name} onChange={set('name')} autoComplete={forOther ? 'off' : 'organization'} autoFocus={autoFocus} placeholder="Dentallabor Muster" />
      </FormField>
      <FormField label="Laborinhaber oder Laborinhaberin" required error={error('contactPerson')}>
        <Input value={f.contactPerson} onChange={set('contactPerson')} autoComplete={forOther ? 'off' : 'name'} placeholder="Vorname Nachname" />
      </FormField>
      <FormField label="E-Mail-Adresse" required hint={forOther ? 'Damit meldet sich das Labor an.' : 'Damit melden Sie sich an.'} error={error('email')}>
        <Input type="email" value={f.email} onChange={set('email')} {...(forOther ? noAutofill : { autoComplete: 'username' })} />
      </FormField>
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField label="Passwort" required hint="Mindestens 8 Zeichen" error={error('password')}>
          <Input type="password" value={f.password} onChange={set('password')} {...pw} />
        </FormField>
        <FormField label="Passwort wiederholen" required error={error('confirm')}>
          <Input type="password" value={f.confirm} onChange={set('confirm')} {...pw} />
        </FormField>
      </div>
    </>
  );
}

/** Öffentliche Registrierung: ein Labor legt seinen Zugang selbst an. */
export function NewLabForm({ onCreated, footer }: { onCreated: (r: { id: number; signedInAsLab: boolean }) => void; footer?: ReactNode }) {
  const form = useNewLabForm(onCreated);
  return (
    <form onSubmit={form.submit} noValidate className="mt-7 grid gap-4">
      <Fields form={form} forOther={false} autoFocus />
      <Button type="submit" size="lg" className="mt-2 w-full" disabled={form.busy}>
        {form.busy && <Loader2 className="animate-spin" />}
        Zugang anlegen
      </Button>
      {footer}
    </form>
  );
}

/** Laborliste: das Team legt einen EDC-Kunden an und bleibt selbst angemeldet. */
export function NewLabDialog({ open, onOpenChange, onCreated }: { open: boolean; onOpenChange: (o: boolean) => void; onCreated: (id: number) => void }) {
  const qc = useQueryClient();
  const form = useNewLabForm(({ id }) => {
    void qc.invalidateQueries({ queryKey: ['labs'] });
    notify.success('EDC-Kunde angelegt', 'Das Labor ist noch inaktiv.');
    onOpenChange(false);
    onCreated(id);
  });
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[min(560px,calc(100vw-32px))]">
        <DialogTitle>Neuer EDC-Kunde</DialogTitle>
        <DialogDescription>Das Labor bekommt einen eigenen Zugang mit Zahnarzt-CRM und startet inaktiv. Es bekommt keine E-Mail.</DialogDescription>
        <form id="new-lab" onSubmit={form.submit} noValidate className="mt-5 grid gap-4">
          <Fields form={form} forOther />
        </form>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline">Abbrechen</Button>
          </DialogClose>
          <Button type="submit" form="new-lab" disabled={form.busy}>
            {form.busy && <Loader2 className="animate-spin" />}
            Labor anlegen
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
