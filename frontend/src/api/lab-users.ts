import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ApiError, post } from './client';

/** Weitere Benutzer des eigenen Labors (Pivot `lab_user`, ohne den Inhaber). */
export interface LabUserRow {
  id: number;
  name: string;
  email: string;
  status: 'Aktiv' | 'Deaktiviert' | string;
  allowlogin: string | null;
  created_at: string;
  /** Einträge im Aktivitätsprotokoll; nur Benutzer ohne Aktivität lassen sich löschen. */
  activity_count: number;
}

/**
 * Wie bisher: Ab zwei aktiven Laborbenutzern lassen sich keine weiteren anlegen oder aktivieren.
 * Der Server prüft selbst nur bei EDC-Kunden (Gruppe 6) und nur die Gesamtzahl (3).
 */
export const ACTIVE_LIMIT = 2;

const KEY = ['lab-users'];

export function useLabUsers() {
  return useQuery({
    queryKey: KEY,
    queryFn: async () => (await post<{ data: { data: LabUserRow[] } }>('/api/allLabUsers', { page: 1, pagination: { per_page: 200 } })).data.data,
  });
}

export class LabUserError extends Error {
  constructor(
    message: string,
    public field?: 'name' | 'email' | 'password',
  ) {
    super(message);
  }
}

export function useLabUserActions() {
  const qc = useQueryClient();
  const done = () => qc.invalidateQueries({ queryKey: KEY });
  return {
    create: useMutation({
      mutationFn: async (u: { name: string; email: string; password: string }) => {
        try {
          await post('/api/createLabUsers', u);
        } catch (e) {
          if (e instanceof ApiError && e.status === 422) {
            if (e.fields?.limit) throw new LabUserError('Das Labor hat schon die höchste Zahl an Laborbenutzern.');
            if (e.fields?.email) throw new LabUserError('Diese E-Mail-Adresse ist ungültig oder wird schon verwendet.', 'email');
            throw new LabUserError('Bitte alle Felder ausfüllen.');
          }
          throw e;
        }
      },
      onSettled: done,
    }),
    /** Aktiv ↔ Deaktiviert, sperrt bzw. erlaubt zugleich die Anmeldung. */
    toggle: useMutation({
      mutationFn: (id: number) => post<LabUserRow>('/api/lab-users/toggle-active', { user_id: id }),
      onMutate: async (id) => {
        await qc.cancelQueries({ queryKey: KEY });
        qc.setQueryData<LabUserRow[]>(KEY, (rows) => rows?.map((r) => (r.id === id ? { ...r, status: r.status === 'Aktiv' ? 'Deaktiviert' : 'Aktiv' } : r)));
      },
      onSettled: done,
    }),
    /** Antwortet nur mit `"success"`, wenn der Inhaber löscht und der Benutzer keine Aktivität hat; sonst leer. */
    remove: useMutation({
      mutationFn: async (id: number) => {
        const r = await post<unknown>('/api/lab-users/delete', { id });
        if (r !== 'success') throw new LabUserError('Dieser Benutzer lässt sich nicht löschen.');
      },
      onSettled: done,
    }),
  };
}
