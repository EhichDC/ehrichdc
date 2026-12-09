import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { action, ApiError, get, post, send } from './client';

export interface Role {
  id: number;
  name: string;
  display_name: string;
}

/** Alle Zugänge aus `users/all` (nur Admin). */
export interface AdminUser {
  id: number;
  name: string;
  email: string;
  status: 'Aktiv' | 'Deaktiviert' | string;
  /** `disallow` sperrt die Anmeldung unabhängig von der Rolle. */
  allowlogin: 'allow' | 'disallow' | string | null;
  created_at: string | null;
  roles: Role[];
  /** Labore als weiterer Benutzer (Pivot `lab_user`). */
  labs: { id: number; name: string }[];
  /** Eigene Labore (Inhaber). */
  lab: { id: number; user_id: number; name: string }[];
}

/** Viele Admin-Routen melden fehlende Rechte als 200 mit `{status:'403'}`. */
function denied(r: unknown): boolean {
  return !!r && typeof r === 'object' && !Array.isArray(r) && (r as { status?: unknown }).status === '403';
}

async function checked<T>(p: Promise<T>): Promise<T> {
  const r = await p;
  if (denied(r)) throw new ApiError(403, 'Keine Berechtigung.');
  return r;
}

const KEY = ['users'];

export function useUsers() {
  return useQuery({ queryKey: KEY, queryFn: () => checked(get<AdminUser[]>('/api/users/all')) });
}

export function useRoles() {
  return useQuery({ queryKey: ['roles'], staleTime: Infinity, queryFn: () => get<Role[]>('/api/roles/all') });
}

export class UserError extends Error {
  constructor(
    message: string,
    public field?: 'name' | 'email' | 'password' | 'role',
  ) {
    super(message);
  }
}

function mapValidation(e: unknown): never {
  if (e instanceof ApiError && e.status === 422) {
    if (e.fields?.email) throw new UserError('Diese E-Mail-Adresse ist ungültig oder wird schon verwendet.', 'email');
    if (e.fields?.password) throw new UserError('Das Passwort braucht mindestens 8 Zeichen.', 'password');
    if (e.fields?.role) throw new UserError('Bitte eine Rolle wählen.', 'role');
    throw new UserError('Bitte alle Felder ausfüllen.');
  }
  throw e;
}

export function useUserActions() {
  const qc = useQueryClient();
  const done = () => qc.invalidateQueries({ queryKey: KEY });
  /** Ändert einen Nutzer in der Liste sofort, bevor der Server antwortet. */
  const patch = (id: number, fn: (u: AdminUser) => AdminUser) => {
    void qc.cancelQueries({ queryKey: KEY });
    qc.setQueryData<AdminUser[]>(KEY, (rows) => rows?.map((u) => (u.id === id ? fn(u) : u)));
  };

  return {
    create: useMutation({
      mutationFn: (u: { name: string; email: string; password: string; role: number }) => checked(post<AdminUser>('/api/users', u)).catch(mapValidation),
      onSettled: done,
    }),
    /** Name und E-Mail. Der Server prüft die E-Mail nicht auf Dubletten, der Unique-Index lässt den Request dann scheitern. */
    update: useMutation({
      mutationFn: async ({ id, name, email }: { id: number; name: string; email: string }) => {
        try {
          await checked(post(`/api/user/${id}`, { name, email }));
        } catch (e) {
          if (e instanceof ApiError && e.status >= 500) throw new UserError('Nicht gespeichert. Wird die E-Mail-Adresse schon verwendet?', 'email');
          throw e;
        }
      },
      onSettled: done,
    }),
    /** `userpassword/{id}` setzt Name und E-Mail mit, deshalb beides mitschicken. */
    setPassword: useMutation({
      mutationFn: ({ id, name, email, password }: { id: number; name: string; email: string; password: string }) =>
        checked(post(`/api/userpassword/${id}`, { name, email, password })),
    }),
    /** Ersetzt alle Rollen des Nutzers durch genau diese eine (`roles()->sync`). */
    setRole: useMutation({
      mutationFn: ({ id, role }: { id: number; role: Role }) => checked(get(`/api/user/${id}/role/${role.id}`)),
      onMutate: ({ id, role }) => patch(id, (u) => ({ ...u, roles: [role] })),
      onSettled: done,
    }),
    /** Aktiv ↔ Deaktiviert. Antwortet mit einem Redirect auf das bisherige CRM. */
    toggleStatus: useMutation({
      mutationFn: (id: number) => action(`/admin/change-user-status/${id}`),
      onMutate: (id) => patch(id, (u) => ({ ...u, status: u.status === 'Aktiv' ? 'Deaktiviert' : 'Aktiv' })),
      onSettled: done,
    }),
    /** Als weiteren Benutzer einem Labor zuordnen (`lab_user`). */
    allocateLab: useMutation({
      mutationFn: ({ id, lab }: { id: number; lab: { id: number; name: string } }) => get(`/api/allocatelab/${id}/${lab.id}`),
      onMutate: ({ id, lab }) => patch(id, (u) => ({ ...u, labs: [...u.labs, lab] })),
      onSettled: done,
    }),
    remove: useMutation({
      mutationFn: (id: number) => send('DELETE', `/api/user/${id}/delete`),
      onSettled: done,
    }),
  };
}

export const userActive = (u: Pick<AdminUser, 'status'>) => u.status === 'Aktiv';
export const loginBlocked = (u: Pick<AdminUser, 'allowlogin'>) => u.allowlogin === 'disallow';
