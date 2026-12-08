import { useMemo, useState, type FormEvent, type ReactNode } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { ArrowLeft, Copy, ExternalLink, KeyRound, Loader2, LogIn, Mail, Trash2 } from 'lucide-react';
import {
  ForbiddenError,
  SlugError,
  useAccess,
  useLab,
  useLabActions,
  useLabCrmAccess,
  useLabStats,
  type LabDetail,
  type LabSave,
  type LabStatus,
} from '@/api/hooks';
import { LabImages } from '@/components/app/lab-images';
import { PageHeader } from '@/components/app/page-header';
import { StatTile } from '@/components/app/stats/charts';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { EmptyState } from '@/components/ui/empty-state';
import { FormField } from '@/components/ui/form-field';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { Switch } from '@/components/ui/switch';
import { notify } from '@/components/ui/toaster';
import { MEMBERSHIP_LABEL } from '@/lib/access';
import { cn } from '@/lib/utils';
import { copyText, shortLink } from './labs';
import { loginAsHref } from '@/lib/login-as';

const fmt = new Intl.NumberFormat('de-DE');
const SLUG = /^[A-Za-z-_ 0-9.\-/]+$/;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Labor-Detail. `staff`: Admin/Mitarbeiter über `/labore/:id`.
 * `self`: das eigene Labor über `/profil` (der Server liefert Labor-Rollen immer ihr eigenes Labor).
 */
export function LabDetailPage({ mode }: { mode: 'staff' | 'self' }) {
  const access = useAccess()!;
  const params = useParams();
  const id = mode === 'staff' ? Number(params.id) || null : (access.lab?.id ?? null);
  const { data: lab, isLoading, isError } = useLab(id);

  if (isLoading) {
    return (
      <main className="min-w-0 flex-1 overflow-y-auto px-8 pb-10 pt-7">
        <Skeleton className="h-8 w-72" />
        <div className="mt-8 grid max-w-[1180px] gap-5 lg:grid-cols-[minmax(0,1fr)_360px]">
          <Skeleton className="h-[420px]" />
          <Skeleton className="h-[300px]" />
        </div>
      </main>
    );
  }
  if (isError || !lab) {
    return (
      <main className="min-w-0 flex-1 overflow-y-auto px-8 pb-10 pt-7">
        {mode === 'staff' && <BackLink />}
        <EmptyState title="Labor nicht gefunden">Es wurde gelöscht oder die Adresse stimmt nicht.</EmptyState>
      </main>
    );
  }
  // Neu aufbauen, wenn der Server einen neuen Stand liefert (setzt das Formular zurück)
  return <LabDetailView key={`${lab.id}-${lab.updated_at ?? ''}-${lab.user?.email ?? ''}`} lab={lab} mode={mode} />;
}

function BackLink() {
  return (
    <Link to="/labore" className="mb-3 inline-flex items-center gap-1.5 text-[13px] text-muted-foreground hover:text-foreground">
      <ArrowLeft className="size-3.5" /> Labore
    </Link>
  );
}

type Form = {
  name: string;
  slug: string;
  membership: string;
  status: LabStatus;
  userName: string;
  allowlogin: string;
  contact_person: string;
  street: string;
  zip: string;
  city: string;
  country_code: string;
  tel: string;
};

function initial(lab: LabDetail): Form {
  const m = lab.labmeta ?? {};
  return {
    name: lab.name ?? '',
    slug: lab.slug ?? '',
    membership: String(lab.membership ?? 0),
    status: lab.status === 'aktiv' ? 'aktiv' : 'inaktiv',
    userName: lab.user?.name ?? '',
    allowlogin: lab.user?.allowlogin === 'disallow' ? 'disallow' : 'allow',
    contact_person: m.contact_person ?? '',
    street: m.street ?? '',
    zip: m.zip ?? '',
    city: m.city ?? '',
    country_code: m.country_code || 'de',
    tel: m.tel ?? '',
  };
}

function LabDetailView({ lab, mode }: { lab: LabDetail; mode: 'staff' | 'self' }) {
  const access = useAccess()!;
  const navigate = useNavigate();
  const isAdmin = access.isAdmin;
  const staff = mode === 'staff';
  // Nur Admin und Hauptnutzer dürfen speichern; Zusatznutzer bekommen vom Server 403
  const canEdit = isAdmin || (mode === 'self' && access.ownsLab);
  const { save, remove } = useLabActions(lab.id);
  const stats = useLabStats(lab.id, staff);

  const start = useMemo(() => initial(lab), [lab]);
  const [f, setF] = useState<Form>(start);
  const [touched, setTouched] = useState(false);
  const [slugServerError, setSlugServerError] = useState<string | null>(null);
  const dirty = JSON.stringify(f) !== JSON.stringify(start);
  const set = <K extends keyof Form>(k: K, v: Form[K]) => setF((x) => ({ ...x, [k]: v }));

  const errors = {
    name: !f.name.trim() ? 'Bitte einen Namen eingeben.' : null,
    slug: !f.slug.trim() || f.slug.trim().length < 2 ? 'Mindestens zwei Zeichen.' : !SLUG.test(f.slug.trim()) ? 'Nur Buchstaben ohne Umlaute, Ziffern, Leerzeichen und . - _ /' : slugServerError,
  };

  async function submit(e?: FormEvent) {
    e?.preventDefault();
    setTouched(true);
    if (errors.name || errors.slug) return;
    const body: LabSave = {
      name: f.name.trim(),
      slug: f.slug.trim(),
      membership: Number(f.membership),
      status: f.status,
      user: { name: f.userName.trim(), allowlogin: f.allowlogin },
      labmeta: { contact_person: f.contact_person, street: f.street, zip: f.zip, city: f.city, country_code: f.country_code, tel: f.tel },
    };
    try {
      await save.mutateAsync(body);
      notify.success('Gespeichert', f.name.trim());
    } catch (err) {
      if (err instanceof SlugError) setSlugServerError(err.message);
      else if (err instanceof ForbiddenError) notify.error('Nicht gespeichert', 'Nur der Hauptnutzer des Labors darf die Stammdaten ändern.');
      else notify.error('Nicht gespeichert', 'Bitte erneut versuchen.');
    }
  }

  const patients = lab.patients ?? [];
  const confirmed = patients.filter((p) => String(p.confirmed) === '1').length;
  const orders = patients.filter((p) => String(p.phase) === '5').length;
  const memberships = [0, 1, 5, 6, ...(lab.membership != null && ![0, 1, 5, 6].includes(lab.membership) ? [lab.membership] : [])];

  return (
    <main className="min-w-0 flex-1 overflow-y-auto px-8 pt-7">
      {staff && <BackLink />}
      <PageHeader
        title={mode === 'self' ? 'Profil bearbeiten' : lab.name}
        description={
          <span className="inline-flex flex-wrap items-center gap-2">
            {mode === 'self' && <span>{lab.name}</span>}
            <Badge variant={lab.status === 'aktiv' ? 'ok' : 'neutral'}>{lab.status === 'aktiv' ? 'Aktiv' : 'Inaktiv'}</Badge>
            <span>{MEMBERSHIP_LABEL[lab.membership ?? 0] ?? `Gruppe ${lab.membership}`}</span>
          </span>
        }
        actions={
          <>
            {lab.slug && (
              <>
                <Button variant="outline" asChild>
                  <a href={`/labor/${lab.slug}`} target="_blank" rel="noopener">
                    <ExternalLink /> Profil online ansehen
                  </a>
                </Button>
                <Button variant="ghost" onClick={() => copyText(shortLink(lab.slug!), 'Kurzlink')}>
                  <Copy /> Kurzlink
                </Button>
              </>
            )}
            {isAdmin && staff && lab.user && (
              <Button variant="ghost" asChild>
                <a href={loginAsHref(lab.user.id)}>
                  <LogIn /> Als Labor anmelden
                </a>
              </Button>
            )}
          </>
        }
      />

      {staff && (
        <section aria-label="Kennzahlen" className="mt-6 grid max-w-[1180px] grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-5">
          <StatTile
            label="Kontakte gesamt"
            value={stats.data ? fmt.format(stats.data.all) : '–'}
            hint={patients.length ? `${fmt.format(confirmed)} bestätigt · ${fmt.format(orders)} mit Auftrag` : undefined}
          />
          <StatTile label="Dieser Monat" value={stats.data ? fmt.format(stats.data.month) : '–'} />
          <StatTile label="Letzte 30 Tage" value={stats.data ? fmt.format(stats.data.thirtydays) : '–'} />
          <StatTile label="Letzte 7 Tage" value={stats.data ? fmt.format(stats.data.sevendays) : '–'} />
          <StatTile label="Termine" value={stats.data ? fmt.format(stats.data.dates) : '–'} />
        </section>
      )}

      <div className="mt-6 grid max-w-[1180px] items-start gap-5 pb-10 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="grid gap-5">
          <Card className="p-6">
            <SectionTitle title="Kontaktdaten" hint={canEdit ? undefined : 'Nur der Hauptnutzer des Labors kann diese Angaben ändern.'} />
            <form id="lab-form" onSubmit={submit} noValidate className="mt-5 grid gap-4 sm:grid-cols-2">
              <fieldset disabled={!canEdit} className="contents">
                <FormField label="Name des Labors" required error={touched ? errors.name : null} className="sm:col-span-2">
                  <Input value={f.name} onChange={(e) => set('name', e.target.value)} />
                </FormField>
                {isAdmin && (
                  <FormField label="Adresse der Laborseite" required hint={`/labor/${f.slug.trim() || '…'}`} error={touched || slugServerError ? errors.slug : null} className="sm:col-span-2">
                    <Input value={f.slug} onChange={(e) => (set('slug', e.target.value), setSlugServerError(null))} />
                  </FormField>
                )}
                <FormField label="Ansprechpartner">
                  <Input value={f.contact_person} onChange={(e) => set('contact_person', e.target.value)} />
                </FormField>
                <FormField label="Benutzername">
                  <Input value={f.userName} onChange={(e) => set('userName', e.target.value)} />
                </FormField>
                <FormField label="Straße, Hausnummer" className="sm:col-span-2">
                  <Input value={f.street} onChange={(e) => set('street', e.target.value)} />
                </FormField>
                <div className="grid grid-cols-[120px_minmax(0,1fr)] gap-3 sm:col-span-2 sm:grid-cols-[120px_minmax(0,1fr)_200px]">
                  <FormField label="PLZ">
                    <Input value={f.zip} onChange={(e) => set('zip', e.target.value)} inputMode="numeric" />
                  </FormField>
                  <FormField label="Ort">
                    <Input value={f.city} onChange={(e) => set('city', e.target.value)} />
                  </FormField>
                  <FormField label="Land" className="col-span-2 sm:col-span-1">
                    <Select value={f.country_code} onValueChange={(v) => set('country_code', v)} disabled={!canEdit}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="de">Deutschland</SelectItem>
                        <SelectItem value="at">Österreich</SelectItem>
                      </SelectContent>
                    </Select>
                  </FormField>
                </div>
                <FormField label="Telefon">
                  <Input value={f.tel} onChange={(e) => set('tel', e.target.value)} type="tel" />
                </FormField>
              </fieldset>
            </form>
          </Card>

          <Credentials lab={lab} self={mode === 'self'} />

          {canEdit && <LabImages labId={lab.id} />}

          {staff && lab.users.length > 0 && <ExtraUsers lab={lab} canLoginAs={isAdmin} />}

          {isAdmin && staff && <DangerZone lab={lab} pending={remove.isPending} onDelete={async () => {
            try {
              await remove.mutateAsync();
              notify.success('Labor gelöscht', lab.name);
              navigate('/labore');
            } catch {
              notify.error('Labor nicht gelöscht', 'Bitte erneut versuchen.');
            }
          }} />}
        </div>

        {isAdmin && staff && (
          <div className="grid gap-5 lg:sticky lg:top-4">
            <Card className="p-6">
              <SectionTitle title="Verwaltung" />
              <div className="mt-5 grid gap-4">
                <FormField label="Gruppe">
                  <Select value={f.membership} onValueChange={(v) => set('membership', v)}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {memberships.map((m) => (
                        <SelectItem key={m} value={String(m)}>
                          {MEMBERSHIP_LABEL[m] ?? `Gruppe ${m}`}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </FormField>
                <FormField
                  label="Status"
                  hint={
                    f.status === 'inaktiv'
                      ? 'Inaktive Labore bekommen keine neuen Kontakte. Beim Speichern bekommen Name und E-Mail-Adresse einen Archiv-Vermerk, die bisherige Anmeldung funktioniert dann nicht mehr.'
                      : undefined
                  }
                >
                  <Select value={f.status} onValueChange={(v) => set('status', v as LabStatus)}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="aktiv">Aktiv</SelectItem>
                      <SelectItem value="inaktiv">Inaktiv</SelectItem>
                    </SelectContent>
                  </Select>
                </FormField>
                <SwitchRow
                  id="lab-login"
                  label="Anmeldung erlaubt"
                  hint="Gilt für den Hauptnutzer des Labors"
                  checked={f.allowlogin === 'allow'}
                  onChange={(v) => set('allowlogin', v ? 'allow' : 'disallow')}
                />
              </div>
            </Card>
            <CrmAccess labId={lab.id} />
          </div>
        )}
      </div>

      {canEdit && (dirty || save.isPending) && (
        <div className="sticky -bottom-10 z-10 -mx-8 flex items-center justify-end gap-3 glass-dock-bottom [--dock-bg:color-mix(in_oklab,var(--background)_72%,transparent)] shadow-[0_-10px_24px_-18px_rgb(var(--shadow-tint)/0.3)] px-8 py-3" role="region" aria-label="Änderungen speichern">
          <span className="mr-auto text-[13px] text-muted-foreground">Ungespeicherte Änderungen</span>
          <Button variant="ghost" onClick={() => (setF(start), setTouched(false), setSlugServerError(null))} disabled={save.isPending}>
            Verwerfen
          </Button>
          <Button type="submit" form="lab-form" disabled={save.isPending}>
            {save.isPending && <Loader2 className="animate-spin" />}
            Speichern
          </Button>
        </div>
      )}
    </main>
  );
}

function SectionTitle({ title, hint, children }: { title: string; hint?: ReactNode; children?: ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-3">
      <div>
        <h2 className="text-[15px] font-semibold">{title}</h2>
        {hint && <p className="mt-0.5 text-[13px] text-muted-foreground">{hint}</p>}
      </div>
      {children}
    </div>
  );
}

function SwitchRow({ id, label, hint, checked, onChange, disabled }: { id: string; label: string; hint?: string; checked: boolean; onChange: (v: boolean) => void; disabled?: boolean }) {
  return (
    <div className="flex items-start justify-between gap-4">
      <label htmlFor={id} className="min-w-0 cursor-pointer">
        <span className="block text-sm font-medium">{label}</span>
        {hint && <span className="block text-[13px] text-muted-foreground">{hint}</span>}
      </label>
      <Switch id={id} checked={checked} onCheckedChange={onChange} disabled={disabled} />
    </div>
  );
}

function CrmAccess({ labId }: { labId: number }) {
  const { data, isLoading } = useLabCrmAccess(labId, true);
  const { toggleCrm } = useLabActions(labId);
  const [busy, setBusy] = useState<'crm' | 'dentist' | null>(null);

  async function toggle(kind: 'crm' | 'dentist', label: string) {
    setBusy(kind);
    try {
      const r = await toggleCrm.mutateAsync(kind);
      notify.success(r.authorized ? `${label} freigeschaltet` : `${label} abgeschaltet`);
    } catch {
      notify.error(`${label} nicht geändert`, 'Bitte erneut versuchen.');
    } finally {
      setBusy(null);
    }
  }

  return (
    <Card className="p-6">
      <SectionTitle title="Zugänge" hint="Wird sofort gespeichert" />
      <div className="mt-5 grid gap-4">
        <SwitchRow
          id="lab-crm"
          label="Patienten anlegen (CRM)"
          hint="Das Labor kann eigene Kontakte anlegen"
          checked={!!data?.crm}
          disabled={isLoading || busy !== null}
          onChange={() => toggle('crm', 'Patienten-CRM')}
        />
        <SwitchRow
          id="lab-dentist-crm"
          label="Zahnarzt-CRM"
          hint="Gilt auch für die weiteren Nutzer des Labors"
          checked={!!data?.dentist}
          disabled={isLoading || busy !== null}
          onChange={() => toggle('dentist', 'Zahnarzt-CRM')}
        />
      </div>
    </Card>
  );
}

function Credentials({ lab, self }: { lab: LabDetail; self: boolean }) {
  const user = lab.user;
  const { saveEmail, savePassword } = useLabActions(lab.id);
  const [email, setEmail] = useState({ a: '', b: '', open: false, touched: false });
  const [pw, setPw] = useState({ a: '', b: '', touched: false });
  if (!user) return null;

  const emailErr = !EMAIL.test(email.a.trim()) ? 'Bitte eine gültige E-Mail-Adresse eingeben.' : email.a.trim() !== email.b.trim() ? 'Die Adressen stimmen nicht überein.' : null;
  const pwErr = pw.a.length < 8 ? 'Mindestens 8 Zeichen.' : pw.a !== pw.b ? 'Die Passwörter stimmen nicht überein.' : null;

  async function submitEmail(e: FormEvent) {
    e.preventDefault();
    setEmail((x) => ({ ...x, touched: true }));
    if (emailErr) return;
    try {
      await saveEmail.mutateAsync({ id: user!.id, name: user!.name, email: email.a.trim() });
      notify.success('E-Mail-Adresse geändert', email.a.trim());
      setEmail({ a: '', b: '', open: false, touched: false });
    } catch {
      notify.error('E-Mail-Adresse nicht geändert', 'Vielleicht wird sie schon von einem anderen Zugang verwendet.');
    }
  }
  async function submitPw(e: FormEvent) {
    e.preventDefault();
    setPw((x) => ({ ...x, touched: true }));
    if (pwErr) return;
    try {
      await savePassword.mutateAsync({ id: user!.id, name: user!.name, email: user!.email, password: pw.a });
      notify.success('Passwort geändert');
      setPw({ a: '', b: '', touched: false });
    } catch {
      notify.error('Passwort nicht geändert', 'Bitte erneut versuchen.');
    }
  }

  return (
    <Card className="p-6">
      <SectionTitle title="Zugangsdaten" hint={self ? 'Ihre Anmeldung im CRM' : `Anmeldung von ${user.name || 'Hauptnutzer'}`} />
      <div className="mt-5 grid gap-6 md:grid-cols-2">
        <form onSubmit={submitEmail} noValidate className="grid content-start gap-3">
          <div>
            <p className="text-[13px] font-medium text-muted-foreground">E-Mail-Adresse</p>
            <p className="mt-0.5 break-all text-sm">{user.email}</p>
          </div>
          {email.open ? (
            <>
              <FormField label="Neue E-Mail-Adresse" error={email.touched && !EMAIL.test(email.a.trim()) ? 'Bitte eine gültige E-Mail-Adresse eingeben.' : null}>
                <Input type="email" autoFocus value={email.a} onChange={(e) => setEmail((x) => ({ ...x, a: e.target.value }))} autoComplete="off" />
              </FormField>
              <FormField label="Wiederholen" error={email.touched && EMAIL.test(email.a.trim()) && emailErr ? emailErr : null}>
                <Input type="email" value={email.b} onChange={(e) => setEmail((x) => ({ ...x, b: e.target.value }))} autoComplete="off" />
              </FormField>
              <div className="flex gap-2">
                <Button type="submit" variant="outline" disabled={saveEmail.isPending}>
                  {saveEmail.isPending && <Loader2 className="animate-spin" />}
                  E-Mail speichern
                </Button>
                <Button type="button" variant="ghost" onClick={() => setEmail({ a: '', b: '', open: false, touched: false })}>
                  Abbrechen
                </Button>
              </div>
            </>
          ) : (
            <div>
              <Button type="button" variant="outline" onClick={() => setEmail((x) => ({ ...x, open: true }))}>
                <Mail /> E-Mail ändern
              </Button>
            </div>
          )}
        </form>

        <form onSubmit={submitPw} noValidate className="grid content-start gap-3">
          <FormField label="Neues Passwort" error={pw.touched && pw.a.length < 8 ? 'Mindestens 8 Zeichen.' : null}>
            <Input type="password" value={pw.a} onChange={(e) => setPw((x) => ({ ...x, a: e.target.value }))} autoComplete="new-password" />
          </FormField>
          <FormField label="Passwort wiederholen" error={pw.touched && pw.a.length >= 8 && pwErr ? pwErr : null}>
            <Input type="password" value={pw.b} onChange={(e) => setPw((x) => ({ ...x, b: e.target.value }))} autoComplete="new-password" />
          </FormField>
          <div>
            <Button type="submit" variant="outline" disabled={savePassword.isPending || !pw.a}>
              {savePassword.isPending ? <Loader2 className="animate-spin" /> : <KeyRound />}
              Passwort setzen
            </Button>
          </div>
        </form>
      </div>
    </Card>
  );
}

function ExtraUsers({ lab, canLoginAs }: { lab: LabDetail; canLoginAs: boolean }) {
  return (
    <Card className="p-6">
      <SectionTitle title="Weitere Nutzer" hint={`${lab.users.length} ${lab.users.length === 1 ? 'Zugang' : 'Zugänge'} zusätzlich zum Hauptnutzer`} />
      <ul className="mt-4 divide-y divide-[var(--control-line)]">
        {lab.users.map((u) => {
          const active = u.status === 'Aktiv';
          return (
            <li key={u.id} className="flex items-center gap-3 py-2.5">
              <span className={cn('size-2 shrink-0 rounded-full', active ? 'bg-success' : 'bg-muted-foreground/40')} aria-hidden />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{u.name}</p>
                <a href={`mailto:${u.email}`} className="truncate text-[13px] text-muted-foreground hover:underline">
                  {u.email}
                </a>
              </div>
              <span className="text-[13px] text-muted-foreground">
                {active ? 'Aktiv' : 'Inaktiv'} · {u.allowlogin === 'allow' ? 'Anmeldung erlaubt' : 'Anmeldung gesperrt'}
              </span>
              {canLoginAs && (
                <Button variant="ghost" size="icon-sm" asChild>
                  <a href={loginAsHref(u.id)} aria-label={`Als ${u.name} anmelden`}>
                    <LogIn />
                  </a>
                </Button>
              )}
            </li>
          );
        })}
      </ul>
    </Card>
  );
}

function DangerZone({ lab, pending, onDelete }: { lab: LabDetail; pending: boolean; onDelete: () => void }) {
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState('');
  return (
    <Card className="p-6">
      <SectionTitle title="Labor löschen" hint="Löscht auch alle Kontakte, Termine und Einstellungen des Labors.">
        <Button variant="outline" className="text-destructive" onClick={() => (setTyped(''), setOpen(true))}>
          <Trash2 /> Labor löschen …
        </Button>
      </SectionTitle>
      <ConfirmDialog
        open={open}
        onOpenChange={setOpen}
        title={`${lab.name} löschen?`}
        confirmLabel="Labor jetzt löschen"
        destructive
        pending={pending}
        confirmDisabled={typed.trim() !== lab.name.trim()}
        onConfirm={onDelete}
      >
        <p>
          Gelöscht werden das Labor und <b>alle zugeordneten Kontakte</b>, Termine, Zeitfenster und Einstellungen. Bilder und Zertifikate werden endgültig entfernt. Die
          Zugänge der Nutzer bleiben bestehen.
        </p>
        <label className="mt-4 block text-[13px]">
          Zur Bestätigung den Namen des Labors eingeben:
          <Input className="mt-1.5" value={typed} onChange={(e) => setTyped(e.target.value)} autoComplete="off" />
        </label>
      </ConfirmDialog>
    </Card>
  );
}
