import { useState, type FormEvent } from 'react';
import { Loader2, Mail, Trash2, UserPlus } from 'lucide-react';
import { ACTIVE_LIMIT, LabUserError, useAccess, useLabUserActions, useLabUsers, type LabUserRow } from '@/api/hooks';
import { PageHeader } from '@/components/app/page-header';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { DataTable, type Column } from '@/components/ui/data-table';
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogTitle } from '@/components/ui/dialog';
import { EmptyState } from '@/components/ui/empty-state';
import { FormField } from '@/components/ui/form-field';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { notify } from '@/components/ui/toaster';

const dateFmt = new Intl.DateTimeFormat('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' });
const fmtDate = (s: string) => dateFmt.format(new Date(s.replace(' ', 'T')));

/** Weitere Zugänge zum eigenen Labor: anlegen, aktivieren/deaktivieren, löschen. */
export function LabUsersPage() {
  const access = useAccess()!;
  const isOwner = access.ownsLab;
  const { data: rows = [], isLoading, isError } = useLabUsers();
  const { toggle, remove } = useLabUserActions();
  const [creating, setCreating] = useState(false);
  const [deleting, setDeleting] = useState<LabUserRow | null>(null);

  const active = rows.filter((r) => r.status === 'Aktiv').length;
  const full = active >= ACTIVE_LIMIT;

  async function onToggle(u: LabUserRow) {
    try {
      await toggle.mutateAsync(u.id);
      notify.success(u.status === 'Aktiv' ? 'Benutzer deaktiviert' : 'Benutzer aktiviert', u.name);
    } catch {
      notify.error('Status nicht geändert', 'Bitte erneut versuchen.');
    }
  }

  async function onDelete() {
    if (!deleting) return;
    try {
      await remove.mutateAsync(deleting.id);
      notify.success('Benutzer gelöscht', deleting.name);
      setDeleting(null);
    } catch (e) {
      notify.error('Benutzer nicht gelöscht', e instanceof LabUserError ? e.message : 'Bitte erneut versuchen.');
    }
  }

  const columns: Column<LabUserRow>[] = [
    { id: 'name', header: 'Name', width: 'minmax(0,1.2fr)', cell: (u) => <span className="truncate font-medium">{u.name}</span> },
    {
      id: 'email',
      header: 'E-Mail',
      width: 'minmax(0,1.6fr)',
      cell: (u) => (
        <a href={`mailto:${u.email}`} className="inline-flex min-w-0 items-center gap-1.5 hover:underline">
          <Mail className="size-3.5 shrink-0 text-muted-foreground" aria-hidden />
          <span className="truncate">{u.email}</span>
        </a>
      ),
    },
    { id: 'created', header: 'Angelegt am', width: '120px', cell: (u) => <span className="num text-muted-foreground">{fmtDate(u.created_at)}</span> },
    {
      id: 'status',
      header: 'Status',
      width: '150px',
      cell: (u) => {
        const on = u.status === 'Aktiv';
        if (!isOwner) return <Badge variant={on ? 'ok' : 'neutral'}>{on ? 'Aktiv' : 'Deaktiviert'}</Badge>;
        const blocked = !on && full;
        return (
          <label className="inline-flex items-center gap-2.5" title={blocked ? `Es sind schon ${ACTIVE_LIMIT} Benutzer aktiv.` : undefined}>
            <Switch checked={on} disabled={blocked || toggle.isPending} onCheckedChange={() => onToggle(u)} aria-label={`${u.name} aktiv`} />
            <span className={on ? '' : 'text-muted-foreground'}>{on ? 'Aktiv' : 'Deaktiviert'}</span>
          </label>
        );
      },
    },
  ];

  return (
    <main className="min-w-0 flex-1 overflow-y-auto px-8 pb-10 pt-7">
      <PageHeader
        title="Laborbenutzer"
        description={isLoading ? 'Lädt …' : rows.length ? `${rows.length} Benutzer, davon ${active} aktiv` : undefined}
        actions={
          <Button onClick={() => setCreating(true)} disabled={isLoading || full}>
            <UserPlus />
            Laborbenutzer anlegen
          </Button>
        }
      />
      <p className="mt-2 max-w-[70ch] text-[13px] text-muted-foreground">
        {full
          ? `Es sind schon ${active} weitere Benutzer aktiv. ${isOwner ? 'Für einen neuen Zugang zuerst einen Benutzer deaktivieren.' : 'Einen neuen Zugang gibt es erst, wenn der Hauptzugang einen Benutzer deaktiviert.'}`
          : `Neben dem Hauptzugang können bis zu ${ACTIVE_LIMIT} weitere Benutzer aktiv sein.`}
      </p>

      <div className="mt-5 max-w-[1180px]">
        {isError ? (
          <Card>
            <EmptyState title="Laborbenutzer konnten nicht geladen werden" />
          </Card>
        ) : (
          <DataTable
            label="Laborbenutzer"
            rows={rows}
            columns={columns}
            getRowId={(u) => u.id}
            loading={isLoading}
            empty={<EmptyState title="Noch keine weiteren Benutzer">Legen Sie einen Zugang für Kolleginnen und Kollegen an.</EmptyState>}
            rowActions={
              isOwner
                ? (u) =>
                    u.activity_count ? null : (
                      <Button variant="ghost" size="icon" onClick={() => setDeleting(u)} aria-label={`${u.name} löschen`}>
                        <Trash2 />
                      </Button>
                    )
                : undefined
            }
          />
        )}
        {isOwner && rows.some((r) => r.activity_count) && (
          <p className="mt-3 text-[13px] text-muted-foreground">Benutzer, die schon im CRM gearbeitet haben, lassen sich nur deaktivieren, nicht löschen.</p>
        )}
      </div>

      {creating && <CreateDialog onClose={() => setCreating(false)} />}
      <ConfirmDialog
        open={!!deleting}
        onOpenChange={(o) => !o && setDeleting(null)}
        title={`${deleting?.name ?? ''} löschen?`}
        confirmLabel="Benutzer löschen"
        destructive
        pending={remove.isPending}
        onConfirm={onDelete}
      >
        <p>
          Der Zugang <b>{deleting?.email}</b> wird gelöscht und kann sich nicht mehr anmelden.
        </p>
      </ConfirmDialog>
    </main>
  );
}

function CreateDialog({ onClose }: { onClose: () => void }) {
  const { create } = useLabUserActions();
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [touched, setTouched] = useState(false);
  const [serverError, setServerError] = useState<LabUserError | null>(null);
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm((f) => ({ ...f, [k]: e.target.value }));
    setServerError(null);
  };
  const errors = {
    name: !form.name.trim() ? 'Bitte einen Namen eingeben.' : null,
    email: !/^\S+@\S+\.\S+$/.test(form.email.trim()) ? 'Bitte eine gültige E-Mail-Adresse eingeben.' : null,
    password: form.password.length < 8 ? 'Mindestens 8 Zeichen.' : null,
  };

  async function submit(e: FormEvent) {
    e.preventDefault();
    setTouched(true);
    if (errors.name || errors.email || errors.password) return;
    try {
      await create.mutateAsync({ name: form.name.trim(), email: form.email.trim(), password: form.password });
      notify.success('Laborbenutzer angelegt', form.name.trim());
      onClose();
    } catch (err) {
      if (err instanceof LabUserError) setServerError(err);
      else notify.error('Laborbenutzer nicht angelegt', 'Bitte erneut versuchen.');
    }
  }

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="w-[min(460px,calc(100vw-32px))]">
        <DialogTitle>Laborbenutzer anlegen</DialogTitle>
        <DialogDescription>Der neue Benutzer meldet sich mit dieser E-Mail-Adresse und dem Passwort an. Teilen Sie ihm beides mit.</DialogDescription>
        <form id="lab-user-form" onSubmit={submit} noValidate className="mt-5 grid gap-4">
          <FormField label="Name" required error={touched ? errors.name : null}>
            <Input value={form.name} onChange={set('name')} autoComplete="off" autoFocus />
          </FormField>
          <FormField label="E-Mail-Adresse" required error={(touched ? errors.email : null) ?? (serverError?.field === 'email' ? serverError.message : null)}>
            <Input type="email" value={form.email} onChange={set('email')} autoComplete="off" />
          </FormField>
          <FormField label="Passwort" required hint="Mindestens 8 Zeichen" error={touched ? errors.password : null}>
            <Input type="password" value={form.password} onChange={set('password')} autoComplete="new-password" />
          </FormField>
          {serverError && !serverError.field && (
            <p role="alert" className="text-[13px] text-destructive">
              {serverError.message}
            </p>
          )}
        </form>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline">Abbrechen</Button>
          </DialogClose>
          <Button type="submit" form="lab-user-form" disabled={create.isPending}>
            {create.isPending && <Loader2 className="animate-spin" />}
            Anlegen
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
