import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router';
import { Loader2, Mail, Search, UserPlus, X } from 'lucide-react';
import { loginBlocked, userActive, UserError, useRoles, useUserActions, useUsers, type AdminUser } from '@/api/hooks';
import { FilterSelect } from '@/components/app/filter-select';
import { PageHeader } from '@/components/app/page-header';
import { fmtUserDate, roleName, StatusBadge, UserSheet } from '@/components/app/user-sheet';
import { Badge } from '@/components/ui/badge';
import { LoadError } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { DataTable, type Column, type SortState } from '@/components/ui/data-table';
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogTitle } from '@/components/ui/dialog';
import { EmptyState } from '@/components/ui/empty-state';
import { FormField } from '@/components/ui/form-field';
import { Input, InputGroup, noAutofill } from '@/components/ui/input';
import { Pagination } from '@/components/ui/pagination';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { notify } from '@/components/ui/toaster';
import { useDebounced } from '@/lib/use-debounced';
import { cn } from '@/lib/utils';

const fmt = new Intl.NumberFormat('de-DE');
const PER_PAGE = 50;
const DEFAULT_SORT = 'created.desc';

type StatusFilter = 'reset' | 'aktiv' | 'deaktiviert' | 'gesperrt';

/** Alle Zugänge zum CRM: suchen, filtern, Rolle und Status ändern, Labore zuordnen. Nur Admin. */
export function UsersPage() {
  const navigate = useNavigate();
  const { id } = useParams();
  const [params, setParams] = useSearchParams();
  const { data: users, isLoading, isError } = useUsers();
  const { data: roles = [] } = useRoles();
  const [creating, setCreating] = useState(false);

  const role = params.get('rolle') ?? 'reset';
  const status = (params.get('status') ?? 'reset') as StatusFilter;
  const page = Number(params.get('seite')) || 1;
  const [sortName, sortDir] = (params.get('sort') ?? DEFAULT_SORT).split('.');
  const sort: SortState = { id: sortName!, dir: sortDir === 'asc' ? 'asc' : 'desc' };
  const [search, setSearch] = useState(params.get('suche') ?? '');
  const q = useDebounced(search.trim().toLowerCase());

  const update = (next: Record<string, string | null>) => {
    const p = new URLSearchParams(params);
    for (const [k, v] of Object.entries(next)) (v ? p.set(k, v) : p.delete(k));
    setParams(p, { replace: true });
  };
  useEffect(() => {
    if (q !== (params.get('suche') ?? '')) update({ suche: q || null, seite: null });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);

  const filtered = useMemo(() => {
    const rows = (users ?? []).filter((u) => {
      if (role !== 'reset' && !u.roles.some((r) => r.name === role)) return false;
      if (status === 'aktiv' && (!userActive(u) || loginBlocked(u))) return false;
      if (status === 'deaktiviert' && userActive(u)) return false;
      if (status === 'gesperrt' && !loginBlocked(u)) return false;
      if (!q) return true;
      const labs = [...u.lab, ...u.labs].map((l) => l.name).join(' ');
      return `${u.name} ${u.email} ${labs}`.toLowerCase().includes(q);
    });
    const dir = sort.dir === 'asc' ? 1 : -1;
    return rows.sort((a, b) =>
      sort.id === 'name' ? a.name.localeCompare(b.name, 'de') * dir : ((a.created_at ?? '') < (b.created_at ?? '') ? -1 : 1) * dir,
    );
  }, [users, role, status, q, sort.id, sort.dir]);

  const lastPage = Math.max(1, Math.ceil(filtered.length / PER_PAGE));
  const current = Math.min(page, lastPage);
  const rows = filtered.slice((current - 1) * PER_PAGE, current * PER_PAGE);
  const selected = id ? (users ?? []).find((u) => String(u.id) === id) ?? null : null;
  const anyFilter = role !== 'reset' || status !== 'reset';

  const columns: Column<AdminUser>[] = [
    {
      id: 'name',
      header: 'Name',
      width: 'minmax(0,1.3fr)',
      sortable: true,
      cell: (u) => <span className={cn('truncate font-medium', !userActive(u) && 'text-muted-foreground')}>{u.name}</span>,
    },
    {
      id: 'email',
      header: 'E-Mail',
      width: 'minmax(0,1.6fr)',
      cell: (u) => (
        <span className="inline-flex min-w-0 items-center gap-1.5">
          <Mail className="size-3.5 shrink-0 text-muted-foreground" aria-hidden />
          <span className="truncate">{u.email}</span>
        </span>
      ),
    },
    {
      id: 'roles',
      header: 'Rolle',
      width: 'minmax(0,1.2fr)',
      cell: (u) => (
        <span className="-m-1 flex min-w-0 gap-1 overflow-hidden p-1">
          {u.roles.map((r) => (
            <Badge key={r.id} variant="outline">
              {roleName(r)}
            </Badge>
          ))}
        </span>
      ),
    },
    { id: 'lab', header: 'Labor', width: 'minmax(0,1.4fr)', cell: (u) => <LabCell u={u} /> },
    { id: 'status', header: 'Status', width: '170px', cell: (u) => <StatusBadge u={u} /> },
    { id: 'created', header: 'Angelegt', width: '104px', sortable: true, cell: (u) => <span className="num text-muted-foreground">{fmtUserDate(u.created_at)}</span> },
  ];

  const total = users?.length ?? 0;
  const activeCount = (users ?? []).filter((u) => userActive(u) && !loginBlocked(u)).length;

  return (
    <main className="min-w-0 flex-1 overflow-y-auto px-8 pt-7">
      <PageHeader
        title="Nutzer"
        description={
          isLoading
            ? 'Lädt …'
            : q || anyFilter
              ? `${fmt.format(filtered.length)} von ${fmt.format(total)} Nutzern`
              : `${fmt.format(total)} Nutzer, davon ${fmt.format(activeCount)} mit Zugang`
        }
        actions={
          <>
            <InputGroup
              look="glass"
              type="search"
              className="w-[320px]"
              icon={<Search />}
              placeholder="Name, E-Mail oder Labor"
              aria-label="Nutzer durchsuchen"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => e.key === 'Escape' && setSearch('')}
            />
            <Button onClick={() => setCreating(true)}>
              <UserPlus /> Nutzer anlegen
            </Button>
          </>
        }
      />

      <div role="toolbar" aria-label="Filter" className="mt-6 flex flex-wrap items-center gap-2">
        <FilterSelect
          label="Rolle"
          value={role}
          options={[{ value: 'reset', label: 'Alle' }, ...roles.map((r) => ({ value: r.name, label: roleName(r) }))]}
          onChange={(v) => update({ rolle: v === 'reset' ? null : v, seite: null })}
        />
        <FilterSelect<StatusFilter>
          label="Status"
          value={status}
          options={[
            { value: 'reset', label: 'Alle' },
            { value: 'aktiv', label: 'Aktiv' },
            { value: 'deaktiviert', label: 'Deaktiviert' },
            { value: 'gesperrt', label: 'Anmeldung gesperrt' },
          ]}
          onChange={(v) => update({ status: v === 'reset' ? null : v, seite: null })}
        />
        {anyFilter && (
          <Button variant="ghost" size="sm" onClick={() => update({ rolle: null, status: null, seite: null })}>
            <X /> Filter zurücksetzen
          </Button>
        )}
      </div>

      <div className="mt-3 pb-7">
        {isError ? (
          <LoadError>Nutzer konnten nicht geladen werden.</LoadError>
        ) : (
          <DataTable
            label="Nutzer"
            rows={rows}
            columns={columns}
            getRowId={(u) => u.id}
            onRowClick={(u) => navigate({ pathname: `/nutzer/${u.id}`, search: params.toString() })}
            selectedId={selected?.id}
            loading={isLoading}
            sort={sort}
            onSortChange={(s) => {
              const v = `${s.id}.${s.dir}`;
              update({ sort: v === DEFAULT_SORT ? null : v, seite: null });
            }}
            empty={<EmptyState title="Keine Nutzer gefunden">{q ? `Kein Nutzer passt zu „${search.trim()}“.` : undefined}</EmptyState>}
          />
        )}
      </div>

      {filtered.length > PER_PAGE && (
        <Pagination
          sticky
          page={current}
          lastPage={lastPage}
          total={filtered.length}
          from={(current - 1) * PER_PAGE + 1}
          to={Math.min(current * PER_PAGE, filtered.length)}
          onPage={(p) => update({ seite: p === 1 ? null : String(p) })}
        />
      )}

      <UserSheet user={selected} loading={!!id && isLoading} onClose={() => navigate({ pathname: '/nutzer', search: params.toString() })} />
      {creating && (
        <NewUserDialog
          onClose={() => setCreating(false)}
          onCreated={(u) => {
            setCreating(false);
            navigate(`/nutzer/${u.id}`);
          }}
        />
      )}
    </main>
  );
}

function LabCell({ u }: { u: AdminUser }) {
  const own = u.lab[0];
  const member = u.labs[0];
  if (!own && !member) return <span className="text-muted-foreground">–</span>;
  const more = u.lab.length + u.labs.length - 1;
  return (
    <span className="flex min-w-0 items-baseline gap-1.5">
      <span className="truncate">{(own ?? member)!.name}</span>
      {!own && <span className="shrink-0 text-xs text-muted-foreground">Mitglied</span>}
      {more > 0 && <span className="num shrink-0 text-xs text-muted-foreground">+{more}</span>}
    </span>
  );
}

function NewUserDialog({ onClose, onCreated }: { onClose: () => void; onCreated: (u: AdminUser) => void }) {
  const { create } = useUserActions();
  const { data: roles = [] } = useRoles();
  const [form, setForm] = useState({ name: '', email: '', password: '', role: '' });
  const [touched, setTouched] = useState(false);
  const [serverError, setServerError] = useState<UserError | null>(null);
  const set = (k: keyof typeof form) => (v: string) => {
    setForm((f) => ({ ...f, [k]: v }));
    setServerError(null);
  };
  const roleId = form.role || String(roles.find((r) => r.name === 'user')?.id ?? '');
  const errors = {
    name: !form.name.trim() ? 'Bitte einen Namen eingeben.' : null,
    email: !/^\S+@\S+\.\S+$/.test(form.email.trim()) ? 'Bitte eine gültige E-Mail-Adresse eingeben.' : null,
    password: form.password.length < 8 ? 'Mindestens 8 Zeichen.' : null,
  };
  const fieldError = (k: 'email' | 'password') => (touched ? errors[k] : null) ?? (serverError?.field === k ? serverError.message : null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setTouched(true);
    if (errors.name || errors.email || errors.password || !roleId) return;
    try {
      const u = await create.mutateAsync({ name: form.name.trim(), email: form.email.trim(), password: form.password, role: Number(roleId) });
      notify.success('Nutzer angelegt', u.name);
      onCreated(u);
    } catch (err) {
      if (err instanceof UserError) setServerError(err);
      else notify.error('Nutzer nicht angelegt', 'Bitte erneut versuchen.');
    }
  }

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="w-[min(480px,calc(100vw-32px))]">
        <DialogTitle>Nutzer anlegen</DialogTitle>
        <DialogDescription>
          Für Mitarbeiter und weitere Zugänge. Ein neues Labor samt Zugang legen Sie unter Labore an, weitere Zugänge zu einem Labor das Labor selbst unter
          Laborbenutzer.
        </DialogDescription>
        <form id="new-user-form" onSubmit={submit} noValidate className="mt-5 grid gap-4">
          <FormField label="Name" required error={touched ? errors.name : null}>
            <Input value={form.name} onChange={(e) => set('name')(e.target.value)} autoComplete="off" autoFocus />
          </FormField>
          <FormField label="E-Mail-Adresse" required error={fieldError('email')}>
            <Input type="email" value={form.email} onChange={(e) => set('email')(e.target.value)} {...noAutofill} />
          </FormField>
          <FormField label="Passwort" required hint="Mindestens 8 Zeichen. Teilen Sie es dem Nutzer mit." error={fieldError('password')}>
            <Input type="password" value={form.password} onChange={(e) => set('password')(e.target.value)} {...noAutofill} autoComplete="new-password" />
          </FormField>
          <FormField label="Rolle" required>
            <Select value={roleId} onValueChange={set('role')}>
              <SelectTrigger>
                <SelectValue placeholder="Rolle wählen" />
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
          <Button type="submit" form="new-user-form" disabled={create.isPending}>
            {create.isPending && <Loader2 className="animate-spin" />}
            Anlegen
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
