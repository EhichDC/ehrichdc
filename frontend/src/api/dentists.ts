import { keepPreviousData, useMutation, useQueries, useQuery, useQueryClient } from '@tanstack/react-query';
import { action, get, post } from './client';
import type { Note, PatientDate, Task, YesNo } from './types';

/** Zahnarzt-Kontakt (Tabelle `dentist_contacts`, Meta in `dentist_contact_metas`). */
export interface DentistMeta {
  name: string | null;
  praxisname: string | null;
  street?: string | null;
  zip: string | null;
  city: string | null;
  tel: string | null;
  mobile?: string | null;
  email?: string | null;
  website?: string | null;
}

export interface DentistListItem {
  id: number;
  phase: number;
  confirmed?: number | string;
  archived?: number | string;
  queued?: number | string;
  lab_id?: number | null;
  created_at: string;
  /** erster Termin der aktuellen Stufe (auch vergangene) */
  labDate?: string | null;
  empDate?: string | null;
  dentistmeta: DentistMeta | null;
  lab?: { id: number; name: string } | null;
}

export interface DentistFilters {
  search: string;
  /** `reset` (ohne Archiv) oder `archived` */
  status: string;
  /** `reset`, `ohne` oder Labor-ID (nur Admin) */
  lab: string;
  phase: number | null;
}

export interface DentistList {
  pagination: { total: number; per_page: number; current_page: number; last_page: number; from: number | null; to: number | null };
  data: { data: DentistListItem[] };
}

const body = (f: DentistFilters, page: number, perPage: number, sort?: { name: string; dir: 'asc' | 'desc' }) => ({
  page,
  pagination: { per_page: perPage, current_page: page },
  orderby: sort ? { name: sort.name, sort: sort.dir } : { name: 'dentist_contacts.created_at', sort: 'desc' },
  filter: { status: { selected: f.status }, phase: { selected: f.phase ? String(f.phase) : 'reset' }, lab: { selected: f.lab } },
  searchfor: f.search || undefined,
});

/** Zahnärzte-Liste (`POST /api/alldentists`). Der Server begrenzt Labore auf das eigene Labor. */
export function useDentists(f: DentistFilters & { page: number; perPage: number; sort: { name: string; dir: 'asc' | 'desc' } }, enabled = true) {
  return useQuery({
    queryKey: ['dentists', f],
    enabled,
    queryFn: () => post<DentistList>('/api/alldentists', body(f, f.page, f.perPage, f.sort)),
    placeholderData: keepPreviousData,
  });
}

export const DENTIST_PHASE_IDS = [1, 2, 3, 4, 5, 6, 7];

export function useDentistPhaseCounts(f: Omit<DentistFilters, 'phase'>) {
  const results = useQueries({
    queries: DENTIST_PHASE_IDS.map((phase) => ({
      queryKey: ['dentist-phase-count', phase, f],
      queryFn: () => post<DentistList>('/api/alldentists', body({ ...f, phase }, 1, 1)),
      staleTime: 30_000,
    })),
  });
  return Object.fromEntries(DENTIST_PHASE_IDS.map((p, i) => [p, results[i]?.data?.pagination.total])) as Record<number, number | undefined>;
}

/** Zuletzt angelegte Zahnärzte (Übersicht). */
export function useLatestDentists(enabled: boolean, count = 5) {
  return useQuery({
    queryKey: ['dentists-latest', count],
    enabled,
    queryFn: async () => (await post<DentistList>('/api/alldentists', body({ search: '', status: 'reset', lab: 'reset', phase: null }, 1, count))).data?.data ?? [],
  });
}

export interface NewDentist {
  labId: number;
  praxisname: string;
  name: string;
  street: string;
  zip: string;
  city: string;
  phone: string;
}

export class DentistCreateError extends Error {}

export function useDentistListActions() {
  const qc = useQueryClient();
  const refresh = () =>
    Promise.all(['dentists', 'dentist-phase-count', 'dentists-latest'].map((k) => qc.invalidateQueries({ queryKey: [k] })));
  return {
    /**
     * `POST /dankedentist` (Web-Route). Validierungsfehler kommen mit 200 als `{errors}`.
     * Legt den Zahnarzt bestätigt in Stufe 1 an, ohne Mail.
     */
    create: useMutation({
      mutationFn: async (d: NewDentist) => {
        const r = await post<{ dentist_id?: number; errors?: Record<string, string[]> }>('/dankedentist', {
          contact: { labid: d.labId, praxisname: d.praxisname, name: d.name, street: d.street, zip: d.zip, place: d.city, phone: d.phone, email: '', salutation: '' },
        });
        if (!r?.dentist_id) throw new DentistCreateError('Bitte Praxisname, Name und Straße angeben.');
        return r.dentist_id;
      },
      onSuccess: refresh,
    }),
    /** Admin löscht weich (mit Terminen); Labore nur Zahnärzte des eigenen Labors. */
    remove: useMutation({ mutationFn: (id: number) => post('/api/dentist/delete', { id }), onSuccess: refresh }),
  };
}

/* ---------- Detail ---------- */

/** Alle Felder, die `POST /api/dentist/{id}/update` liest (fehlt einer, bricht der Server ab). */
export interface DentistMetaFull extends DentistMeta {
  salutation: string | null;
  street: string | null;
  email: string | null;
  mobile: string | null;
  website: string | null;
  birthday: string | null;
  /** Fragen (Spaltennamen aus dem Patienten-CRM übernommen) */
  has_dentist: YesNo | null;
  has_fear: YesNo | null;
  has_sdi: YesNo | null;
  is_satisfied: YesNo | null;
  has_financing: YesNo | null;
  has_tacs: YesNo | null;
  /** „Bemerkung“ */
  insurance: string | null;
}

export interface DentistDetail extends Omit<DentistListItem, 'dentistmeta' | 'lab'> {
  token: string;
  confirmed: number | string;
  archived: number | string;
  dentistmeta: DentistMetaFull;
  lab?: { id: number; name: string; membership: number } | null;
  dates: PatientDate[];
  tasks: Task[];
  notes: Note[];
  attachments: { id: number; path: string; created_at?: string }[];
}

export const DENTIST_META_KEYS = [
  'tel', 'mobile', 'salutation', 'name', 'zip', 'email', 'street', 'city', 'has_dentist', 'has_fear', 'has_sdi',
  'is_satisfied', 'has_financing', 'has_tacs', 'insurance', 'website', 'birthday', 'praxisname',
] as const;

/** `GET /api/dentist/{id}`; Labore sehen nur Zahnärzte des eigenen Labors (sonst `{error}`). */
export function useDentist(id: number | null) {
  return useQuery({
    queryKey: ['dentist', id],
    enabled: !!id,
    queryFn: async () => {
      const r = await get<DentistDetail | { error: string } | ''>(`/api/dentist/${id}`);
      return r && typeof r === 'object' && 'id' in r ? r : null;
    },
  });
}

export interface DentistUpdate {
  confirmed?: number;
  confirmed_by?: number;
  archived?: number;
  dentistmeta?: Partial<DentistMetaFull>;
}

/** Ein leerer Geburtstag wird vom Server als 1970-01-01 gespeichert; das zeigen wir nicht an. */
export const realBirthday = (b: string | null | undefined) => (b && !b.startsWith('1970-01-01') ? b.slice(0, 10) : '');

function dentistPayload(d: DentistDetail, u: DentistUpdate) {
  const meta = { ...d.dentistmeta, ...u.dentistmeta };
  const dentistmeta = Object.fromEntries(DENTIST_META_KEYS.map((k) => [k, meta[k] ?? '']));
  dentistmeta.birthday = realBirthday(meta.birthday);
  return {
    confirmed: String(u.confirmed ?? Number(d.confirmed)),
    confirmed_by: u.confirmed_by ?? null,
    archived: String(u.archived ?? Number(d.archived)),
    dentistmeta,
  };
}

function useDentistInvalidate(id: number) {
  const qc = useQueryClient();
  return () =>
    Promise.all([
      qc.invalidateQueries({ queryKey: ['dentist', id] }),
      qc.invalidateQueries({ queryKey: ['timeline-dentist', id] }),
      ...['dentists', 'dentist-phase-count', 'dentists-latest', 'dentist-dates'].map((k) => qc.invalidateQueries({ queryKey: [k] })),
    ]);
}

export function useUpdateDentist(d: DentistDetail) {
  const done = useDentistInvalidate(d.id);
  return useMutation({
    mutationFn: (u: DentistUpdate) => post<unknown>(`/api/dentist/${d.id}/update`, dentistPayload(d, u)),
    onSuccess: done,
  });
}

/** Web-Route, antwortet mit Redirect. Ab A-Kunde verlässt der Zahnarzt die Schleife. */
export function useChangeDentistPhase(id: number) {
  const done = useDentistInvalidate(id);
  return useMutation({ mutationFn: (phase: number) => action(`/admin/dentist/${id}/toggle-phase/${phase}`), onSuccess: done });
}

export interface DentistLock {
  user_id: number;
  created_at: string;
  updated_at: string;
  user?: { name: string } | null;
}

/** Bearbeitungssperre wie bei Kontakten (`dentists_used`). */
export function useDentistLock(id: number, userId: number) {
  return useQuery({
    queryKey: ['dentist-lock', id],
    refetchInterval: 60_000,
    queryFn: async () => {
      const r = await post<DentistLock | string[]>('/api/dentist/used', { user_id: userId, dentist_contact_id: id });
      return Array.isArray(r) ? null : r;
    },
  });
}

export async function releaseDentistLock(id: number) {
  try {
    await post('/api/dentist/used', { dentist_contact_id: id, reset: 1 });
  } catch {
    /* Sperre läuft ohnehin nach der eingestellten Zeit ab */
  }
}
