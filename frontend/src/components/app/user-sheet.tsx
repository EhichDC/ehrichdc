import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link } from 'react-router';
import { Building2, KeyRound, Loader2, LogIn, Trash2 } from 'lucide-react';
import { loginBlocked, useCurrentUser, useLabOptions, useRoles, UserError, userActive, useUserActions, type AdminUser } from '@/api/hooks';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Combobox } from '@/components/ui/combobox';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { FormField } from '@/components/ui/form-field';
import { Input, noAutofill } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Sheet, SheetContent } from '@/components/ui/sheet';
import { Skeleton } from '@/components/ui/skeleton';
import { Switch } from '@/components/ui/switch';
import { notify } from '@/components/ui/toaster';
import { loginAsHref } from '@/lib/login-as';

const dateFmt = new Intl.DateTimeFormat('de-DE', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
});
export const fmtUserDate = (s: string | null) => (s ? dateFmt.format(new Date(s.replace(' ', 'T'))) : '–');

/** Rollennamen, wie sie im neuen CRM überall heißen. */
export const ROLE_LABEL: Record<string, string> = {
  admin: 'Administration',
  user: 'Mitarbeiter',
  lab: 'Labor',
  dent: 'Zahnarzt',
  'crm-user': 'CRM-Nutzer',
  'dentist-crm-user': 'Zahnarzt-CRM',
};
export const roleName = (r: { name: string; display_name: string }) => ROLE_LABEL[r.name] ?? r.display_name;

export function StatusBadge({ u }: { u: AdminUser }) {
  if (loginBlocked(u)) return <Badge variant="neutral">Anmeldung gesperrt</Badge>;
  return userActive(u) ? <Badge variant="ok">Aktiv</Badge> : <Badge variant="neutral">Deaktiviert</Badge>;
}

/** Einzelner Nutzer im Seitenpanel. Jeder Abschnitt speichert für sich. */
export function UserSheet({ user, loading, onClose }: { user: AdminUser | null; loading: boolean; onClose: () => void }) {
  return (
    <Sheet open={!!user || loading} onOpenChange={(o) => !o && onClose()}>
      {user ? (
        <SheetContent title={user.name} description={<span className="num">Angelegt am {fmtUserDate(user.created_at)}</span>} aria-label="Nutzer">
          {/* key: beim Wechsel des Nutzers alle Formulare neu befüllen */}
          <UserBody key={user.id} user={user} onDeleted={onClose} />
        </SheetContent>
      ) : (
        <SheetContent title="Nutzer" aria-label="Nutzer">
          <div className="grid gap-3">
            <Skeleton className="h-6 w-2/3" />
            <Skeleton className="h-24" />
            <Skeleton className="h-24" />
          </div>
        </SheetContent>
      )}
    </Sheet>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="border-b border-border/70 py-5 first:pt-0 last:border-0 last:pb-0">
      <h3 className="mb-3 text-[13px] font-semibold uppercase tracking-[0.04em] text-muted-foreground">{title}</h3>
      {children}
    </section>
  );
}

function UserBody({ user, onDeleted }: { user: AdminUser; onDeleted: () => void }) {
  const { data: me } = useCurrentUser();
  const isMe = me?.id === user.id;
  const owns = user.lab.length > 0;
  return (
    <>
      <AccessSection user={user} isMe={isMe} />
      <MasterDataSection user={user} />
      <RoleSection user={user} isMe={isMe} />
      <LabsSection user={user} />
      <PasswordSection user={user} />
      <Section title="Löschen">
        {isMe ? (
          <p className="text-[13px] text-muted-foreground">Den eigenen Zugang können Sie nicht löschen.</p>
        ) : owns ? (
          <p className="text-[13px] text-muted-foreground">
            Inhaber eines Labors lassen sich nicht löschen, weil das Labor mit allen Daten verloren ginge. Sperren Sie stattdessen die Anmeldung im Labor.
          </p>
        ) : (
          <DeleteUser user={user} onDeleted={onDeleted} />
        )}
      </Section>
    </>
  );
}

function AccessSection({ user, isMe }: { user: AdminUser; isMe: boolean }) {
  const { toggleStatus } = useUserActions();
  const on = userActive(user);
  const staff = user.roles.some((r) => r.name === 'user' || r.name === 'admin');
  const ownLab = user.lab[0];

  async function toggle() {
    try {
      await toggleStatus.mutateAsync(user.id);
      notify.success(on ? 'Nutzer deaktiviert' : 'Nutzer aktiviert', user.name);
    } catch {
      notify.error('Status nicht geändert', 'Bitte erneut versuchen.');
    }
  }

  return (
    <Section title="Zugang">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <label className="inline-flex items-center gap-2.5">
          <Switch checked={on} disabled={isMe || toggleStatus.isPending} onCheckedChange={toggle} aria-label="Nutzer aktiv" />
          <span>{on ? 'Aktiv' : 'Deaktiviert'}</span>
        </label>
        <StatusBadge u={user} />
      </div>
      <p className="mt-2 text-[13px] text-muted-foreground">
        {isMe
          ? 'Den eigenen Zugang können Sie nicht deaktivieren.'
          : staff
            ? 'Deaktivierte Mitarbeiter können sich nicht mehr anmelden.'
            : 'Bei Labor-Zugängen sperrt der Status die Anmeldung nicht. Das geht im Labor unter „Anmeldung erlaubt“.'}
        {loginBlocked(user) && ' Die Anmeldung ist im Labor gesperrt.'}
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        <Button variant="outline" size="sm" asChild>
          <a href={`mailto:${user.email}`}>{user.email}</a>
        </Button>
        {ownLab && (
          <Button variant="outline" size="sm" asChild>
            <Link to={`/labore/${ownLab.id}`}>
              <Building2 /> Labor öffnen
            </Link>
          </Button>
        )}
        {!isMe && (
          <Button variant="outline" size="sm" asChild>
            <a href={loginAsHref(user.id)}>
              <LogIn /> Als dieser Nutzer anmelden
            </a>
          </Button>
        )}
      </div>
    </Section>
  );
}

function MasterDataSection({ user }: { user: AdminUser }) {
  const { update } = useUserActions();
  const [name, setName] = useState(user.name);
  const [email, setEmail] = useState(user.email);
  const [error, setError] = useState<string | null>(null);
  const dirty = name.trim() !== user.name || email.trim() !== user.email;
  const invalid = !name.trim() ? 'name' : !/^\S+@\S+\.\S+$/.test(email.trim()) ? 'email' : null;

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (invalid || !dirty) return;
    try {
      await update.mutateAsync({
        id: user.id,
        name: name.trim(),
        email: email.trim(),
      });
      notify.success('Nutzerdaten gespeichert', name.trim());
    } catch (err) {
      if (err instanceof UserError) setError(err.message);
      else notify.error('Nicht gespeichert', 'Bitte erneut versuchen.');
    }
  }

  return (
    <Section title="Stammdaten">
      <form onSubmit={submit} noValidate className="grid gap-4">
        <FormField label="Name" required error={invalid === 'name' ? 'Bitte einen Namen eingeben.' : null}>
          <Input value={name} onChange={(e) => setName(e.target.value)} autoComplete="off" />
        </FormField>
        <FormField
          label="E-Mail-Adresse"
          required
          hint="Mit dieser Adresse meldet sich der Nutzer an."
          error={error ?? (invalid === 'email' ? 'Bitte eine gültige E-Mail-Adresse eingeben.' : null)}
        >
          <Input
            type="email"
            {...noAutofill}
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              setError(null);
            }}
            autoComplete="off"
          />
        </FormField>
        <div>
          <Button type="submit" size="sm" disabled={!dirty || !!invalid || update.isPending}>
            {update.isPending && <Loader2 className="animate-spin" />}
            Speichern
          </Button>
        </div>
      </form>
    </Section>
  );
}

function RoleSection({ user, isMe }: { user: AdminUser; isMe: boolean }) {
  const { data: roles = [] } = useRoles();
  const { setRole } = useUserActions();
  // Bei mehreren Rollen gibt es keinen „aktuellen“ Wert: Auswahl leer lassen statt eine Rolle vorzuwählen.
  const initial = user.roles.length === 1 ? String(user.roles[0]!.id) : '';
  const [value, setValue] = useState(initial);
  useEffect(() => setValue(initial), [initial]);
  const chosen = roles.find((r) => String(r.id) === value);
  const unchanged = value === initial;
  const several = user.roles.length > 1;

  async function save() {
    if (!chosen) return;
    try {
      await setRole.mutateAsync({ id: user.id, role: chosen });
      notify.success('Rolle geändert', `${user.name} ist jetzt ${roleName(chosen)}.`);
    } catch {
      notify.error('Rolle nicht geändert', 'Bitte erneut versuchen.');
    }
  }

  return (
    <Section title="Rolle">
      <div className="flex items-end gap-2">
        <FormField label="Rolle" className="flex-1">
          <Select value={value} onValueChange={setValue} disabled={isMe}>
            <SelectTrigger>
              <SelectValue placeholder={several ? 'Neue Rolle wählen' : 'Rolle wählen'} />
            </SelectTrigger>
            <SelectContent>
              {roles.map((r) => (
                <SelectItem key={r.id} value={String(r.id)}>
                  {roleName(r)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </FormField>
        <Button size="sm" className="mb-px h-9" onClick={save} disabled={isMe || !chosen || unchanged || setRole.isPending}>
          {setRole.isPending && <Loader2 className="animate-spin" />}
          Rolle ändern
        </Button>
      </div>
      <p className="mt-2 text-[13px] text-muted-foreground">
        {isMe
          ? 'Die eigene Rolle können Sie nicht ändern.'
          : several
            ? `Hat ${user.roles.length} Rollen: ${user.roles.map(roleName).join(', ')}. Nach dem Ändern hat der Nutzer nur noch die neue Rolle.`
            : 'Die Rolle bestimmt, welche Bereiche der Nutzer sieht.'}
      </p>
    </Section>
  );
}

function LabsSection({ user }: { user: AdminUser }) {
  const [adding, setAdding] = useState(false);
  const labs = useLabOptions(adding);
  const { allocateLab } = useUserActions();
  const [labId, setLabId] = useState<string | null>(null);
  const assigned = useMemo(() => new Set([...user.lab, ...user.labs].map((l) => l.id)), [user.lab, user.labs]);
  const options = useMemo(
    () =>
      (labs.data ?? [])
        .filter((l) => !assigned.has(l.id))
        .map((l) => ({
          value: String(l.id),
          label: l.name,
          hint: [l.zip, l.city].filter(Boolean).join(' ') || undefined,
        })),
    [labs.data, assigned],
  );

  async function allocate() {
    const lab = (labs.data ?? []).find((l) => String(l.id) === labId);
    if (!lab) return;
    try {
      await allocateLab.mutateAsync({
        id: user.id,
        lab: { id: lab.id, name: lab.name },
      });
      notify.success('Labor zugeordnet', `${user.name} ist jetzt Benutzer von ${lab.name}.`);
      setLabId(null);
      setAdding(false);
    } catch {
      notify.error('Labor nicht zugeordnet', 'Bitte erneut versuchen.');
    }
  }

  const rows = [...user.lab.map((l) => ({ ...l, kind: 'Inhaber' })), ...user.labs.map((l) => ({ ...l, kind: 'Benutzer' }))];

  return (
    <Section title="Labore">
      {rows.length ? (
        <ul className="grid gap-1.5">
          {rows.map((l) => (
            <li key={`${l.kind}-${l.id}`} className="flex items-baseline justify-between gap-3">
              <Link to={`/labore/${l.id}`} className="truncate font-medium hover:underline">
                {l.name}
              </Link>
              <span className="shrink-0 text-[13px] text-muted-foreground">{l.kind}</span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-[13px] text-muted-foreground">Keinem Labor zugeordnet.</p>
      )}
      {adding ? (
        <div className="mt-3 flex items-end gap-2">
          <FormField label="Labor" className="flex-1">
            <Combobox
              options={options}
              value={labId}
              onChange={setLabId}
              loading={labs.isLoading}
              placeholder="Labor wählen"
              searchPlaceholder="Name, PLZ oder Ort …"
              emptyText="Kein Labor gefunden."
            />
          </FormField>
          <Button size="sm" className="h-9" onClick={allocate} disabled={!labId || allocateLab.isPending}>
            {allocateLab.isPending && <Loader2 className="animate-spin" />}
            Zuordnen
          </Button>
          <Button size="sm" variant="ghost" className="h-9" onClick={() => setAdding(false)}>
            Abbrechen
          </Button>
        </div>
      ) : (
        <Button variant="outline" size="sm" className="mt-3" onClick={() => setAdding(true)}>
          <Building2 /> Labor zuordnen
        </Button>
      )}
    </Section>
  );
}

function PasswordSection({ user }: { user: AdminUser }) {
  const { setPassword } = useUserActions();
  // Felder erst auf Klick: sonst bieten Passwort-Manager an, das eigene Passwort hier einzutragen.
  const [open, setOpen] = useState(false);
  const [pw, setPw] = useState('');
  const [again, setAgain] = useState('');
  const [touched, setTouched] = useState(false);
  const errors = {
    pw: pw.length < 8 ? 'Mindestens 8 Zeichen.' : null,
    again: again !== pw ? 'Die Passwörter stimmen nicht überein.' : null,
  };

  async function submit(e: FormEvent) {
    e.preventDefault();
    setTouched(true);
    if (errors.pw || errors.again) return;
    try {
      await setPassword.mutateAsync({
        id: user.id,
        name: user.name,
        email: user.email,
        password: pw,
      });
      notify.success('Passwort gesetzt', `Teilen Sie es ${user.name} mit.`);
      setPw('');
      setAgain('');
      setTouched(false);
      setOpen(false);
    } catch {
      notify.error('Passwort nicht gesetzt', 'Bitte erneut versuchen.');
    }
  }

  return (
    <Section title="Passwort">
      {!open ? (
        <Button variant="outline" size="sm" onClick={() => setOpen(true)}>
          <KeyRound /> Neues Passwort setzen
        </Button>
      ) : (
        <form onSubmit={submit} noValidate className="grid gap-4">
          <div className="grid grid-cols-2 gap-3">
            <FormField label="Neues Passwort" error={touched ? errors.pw : null}>
              <Input type="password" value={pw} onChange={(e) => setPw(e.target.value)} {...noAutofill} autoComplete="new-password" autoFocus />
            </FormField>
            <FormField label="Wiederholen" error={touched ? errors.again : null}>
              <Input type="password" value={again} onChange={(e) => setAgain(e.target.value)} {...noAutofill} autoComplete="new-password" />
            </FormField>
          </div>
          <div>
            <Button type="submit" size="sm" variant="outline" disabled={!pw || setPassword.isPending}>
              {setPassword.isPending ? <Loader2 className="animate-spin" /> : <KeyRound />}
              Passwort setzen
            </Button>
            <Button type="button" size="sm" variant="ghost" className="ml-2" onClick={() => setOpen(false)}>
              Abbrechen
            </Button>
          </div>
        </form>
      )}
    </Section>
  );
}

function DeleteUser({ user, onDeleted }: { user: AdminUser; onDeleted: () => void }) {
  const { remove } = useUserActions();
  const [open, setOpen] = useState(false);

  async function confirm() {
    try {
      await remove.mutateAsync(user.id);
      notify.success('Nutzer gelöscht', user.name);
      setOpen(false);
      onDeleted();
    } catch {
      notify.error('Nutzer nicht gelöscht', 'Bitte erneut versuchen.');
    }
  }

  return (
    <>
      <p className="text-[13px] text-muted-foreground">Meist reicht es, den Nutzer zu deaktivieren. Das Löschen lässt sich nicht rückgängig machen.</p>
      <Button variant="outline" size="sm" className="mt-3 text-destructive" onClick={() => setOpen(true)}>
        <Trash2 /> Nutzer löschen
      </Button>
      <ConfirmDialog
        open={open}
        onOpenChange={setOpen}
        title={`${user.name} löschen?`}
        confirmLabel="Endgültig löschen"
        destructive
        pending={remove.isPending}
        onConfirm={confirm}
      >
        <p>
          Der Zugang <b>{user.email}</b> wird gelöscht. Mit ihm verschwinden alle Termine und Mitarbeitertermine, die dieser Nutzer eingetragen hat, und seine
          Zuordnung zu Laboren.
        </p>
      </ConfirmDialog>
    </>
  );
}
