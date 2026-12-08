import { keepPreviousData, useMutation, useQueries, useQuery, useQueryClient } from '@tanstack/react-query';
import { ApiError, action, get, post, send } from './client';
import type {
  ContactDetail, ContactFilters, ContactLock, ContactsQuery, ContactsResponse, LabListItem, PatientMeta, Task, TimelineEntry,
} from './types';
import { RING, NO_INTEREST } from '@/lib/phases';

/* ---------- Liste ---------- */

/**
 * Request-Body für /api/allcontacts. Status „reset“ heißt im Bestand: ohne Archiv.
 * „Kein Interesse“ archiviert den Kontakt, daher dort ohne Status-Filter, solange keiner gewählt ist.
 */
function body(f: ContactFilters, page: number, perPage: number, sort?: ContactsQuery['sort']) {
  const status = f.status === 'reset' && f.phase === 6 ? '' : f.status;
  return {
    pagination: { per_page: perPage, current_page: page },
    filter: {
      status: { selected: status },
      phase: { selected: f.phase ? String(f.phase) : 'reset' },
      lab: { selected: f.lab },
      queued: { selected: f.queued },
      documents: { selected: f.documents },
      next_step: { selected: f.nextStep ?? 'reset' },
    },
    orderby: { name: sort?.name ?? 'patients.created_at', sort: sort?.dir ?? 'desc' },
    searchfor: f.search || undefined,
  };
}

export function useContacts(q: ContactsQuery, enabled = true) {
  return useQuery({
    queryKey: ['contacts', q],
    enabled,
    // Laravel-Paginator liest die Seite aus ?page=
    queryFn: () => post<ContactsResponse>(`/api/allcontacts?page=${q.page}`, body(q, q.page, q.perPage, q.sort)),
    placeholderData: keepPreviousData,
  });
}

/** Anzahl je Stufe für den Ring: je Phase eine schlanke Abfrage (per_page=1), liest pagination.total. */
export function usePhaseCounts(f: Omit<ContactFilters, 'phase'>) {
  const phases = [...RING, NO_INTEREST].map((p) => p.id);
  const results = useQueries({
    queries: phases.map((phase) => ({
      queryKey: ['phase-count', phase, f],
      queryFn: () => post<ContactsResponse>('/api/allcontacts', body({ ...f, phase }, 1, 1)),
      staleTime: 30_000,
    })),
  });
  return Object.fromEntries(phases.map((p, i) => [p, results[i]?.data?.pagination.total])) as Record<number, number | undefined>;
}

/** Aktive Labore für Auswahl (Admin/Telefonservice). */
export function useLabOptions(enabled: boolean) {
  return useQuery({
    queryKey: ['lab-options'],
    enabled,
    staleTime: 10 * 60_000,
    queryFn: async () => {
      const r = await get<{ data: { data: (LabListItem & { lab_id?: number })[] } }>('/api/labs?pagination[per_page]=1000');
      // Join mit lab_metas: `id` kann die Meta-ID sein, `lab_id` ist die Labor-ID.
      return r.data.data.map((l) => ({ ...l, id: l.lab_id ?? l.id }));
    },
  });
}

/* ---------- Einzelner Kontakt ---------- */

export function useContact(id: number | null) {
  return useQuery({
    queryKey: ['contact', id],
    queryFn: () => get<ContactDetail | { error: string } | ''>(`/api/contact/${id}`),
    enabled: id != null,
    // Fremde Kontakte: {error}; gelöschte: leere Antwort
    select: (d) => (!d || typeof d !== 'object' || 'error' in d ? null : d),
  });
}

/** Kontakt (Patient) oder Zahnarzt: gleiche Bausteine, andere Endpunkte. */
export type RecordKind = 'contact' | 'dentist';

function useInvalidate(id: number, kind: RecordKind = 'contact') {
  const qc = useQueryClient();
  if (kind === 'dentist')
    return () =>
      Promise.all(['dentist', 'timeline-dentist'].map((k) => qc.invalidateQueries({ queryKey: [k, id] })).concat(
        ['dentists', 'dentist-phase-count', 'dentist-dates', 'dentists-latest'].map((k) => qc.invalidateQueries({ queryKey: [k] })),
      ));
  return () =>
    Promise.all([
      qc.invalidateQueries({ queryKey: ['contact', id] }),
      qc.invalidateQueries({ queryKey: ['timeline', id] }),
      qc.invalidateQueries({ queryKey: ['contacts'] }),
      qc.invalidateQueries({ queryKey: ['phase-count'] }),
      qc.invalidateQueries({ queryKey: ['my-dates'] }),
    ]);
}

export function useChangePhase(id: number) {
  const done = useInvalidate(id);
  return useMutation({
    mutationFn: (phase: number) => action(`/admin/contact/${id}/toggle-phase/${phase}`),
    onSuccess: done,
  });
}

export function useAddNote(id: number, kind: RecordKind = 'contact') {
  const done = useInvalidate(id, kind);
  return useMutation({
    mutationFn: (note: string) => post<string>(`/api/${kind}/${id}/note`, { note }),
    onSuccess: done,
  });
}

/** Nur Admin. Der Bestand nutzt dafür einen GET-Link. */
export function useDeleteNote(id: number, kind: RecordKind = 'contact') {
  const done = useInvalidate(id, kind);
  return useMutation({
    mutationFn: (noteId: number) => action(`/api/note/${noteId}/${kind === 'dentist' ? 'deletedentistnote' : 'delete'}`),
    onSuccess: done,
  });
}

/** datum: "YYYY-MM-DD HH:MM" (wie im Bestand). Admin/Telefonservice: setzt Phase 3 und mailt dem Patienten. */
export function useSaveDate(id: number, kind: RecordKind = 'contact') {
  const done = useInvalidate(id, kind);
  return useMutation({
    mutationFn: (v: { datum: string; end: string; text: string }) => post<string>(`/api/${kind}/${id}/save-date`, v),
    onSuccess: done,
  });
}

export function useDeleteDate(id: number, kind: RecordKind = 'contact') {
  const done = useInvalidate(id, kind);
  return useMutation({
    mutationFn: (dateId: number) => post<unknown>(kind === 'dentist' ? '/api/date/delete/dentist' : '/api/date/delete', { id: dateId }),
    onSuccess: done,
  });
}

/**
 * /api/contact/{id}/update überschreibt alle Stammdaten aus dem Request.
 * Deshalb immer den vollständigen Stand schicken und nur Geändertes überschreiben.
 * `archived` nur mitschicken, wenn es umgeschaltet werden soll.
 */
export interface ContactUpdate {
  patientmeta?: Partial<PatientMeta>;
  confirmed?: 1;
  confirmed_by?: number;
  archived?: 0 | 1;
}

export function updatePayload(c: ContactDetail, u: ContactUpdate) {
  const m = { ...c.patientmeta, ...u.patientmeta };
  return {
    confirmed: u.confirmed ?? c.confirmed,
    confirmed_by: u.confirmed_by,
    archived: u.archived,
    labdate: '',
    deletelabdate: '',
    patientmeta: {
      salutation: m.salutation ?? null,
      name: m.name ?? '',
      email: m.email ?? null,
      tel: m.tel ?? '',
      mobile: m.mobile ?? '',
      street: m.street ?? null,
      zip: m.zip ?? null,
      city: m.city ?? null,
      has_dentist: m.has_dentist ?? null,
      has_fear: m.has_fear ?? null,
      has_sdi: m.has_sdi ?? null,
      is_satisfied: m.is_satisfied ?? null,
      has_financing: m.has_financing ?? null,
      has_tacs: m.has_tacs ?? null,
      insurance: m.insurance ?? null,
    },
  };
}

export function useUpdateContact(c: ContactDetail) {
  const qc = useQueryClient();
  const done = useInvalidate(c.id);
  return useMutation({
    mutationFn: (u: ContactUpdate) => post<unknown>(`/api/contact/${c.id}/update`, updatePayload(c, u)),
    // Optimistisch, damit Fragen und Felder sofort stehen bleiben
    onMutate: (u) => {
      qc.setQueryData<ContactDetail | null>(['contact', c.id], (old) =>
        old ? { ...old, ...(u.confirmed ? { confirmed: 1 } : {}), ...(u.archived !== undefined ? { archived: u.archived } : {}), patientmeta: { ...old.patientmeta!, ...u.patientmeta } } : old,
      );
    },
    onSettled: done,
  });
}

export type ReferType = 'notavailable' | 'selfcontact' | 'justmove';

/** Admin/Telefonservice. Achtung Reihenfolge im Bestand: /contact/{labor}/refer/{kontakt}/{art}. */
export function useReferContact(id: number) {
  const done = useInvalidate(id);
  return useMutation({
    mutationFn: (v: { labId: number; type: ReferType }) => post<string>(`/api/contact/${v.labId}/refer/${id}/${v.type}`, {}),
    onSuccess: done,
  });
}

export type MovebackType = 'canceled' | 'missed' | 'nodate';

/** Labor gibt den Kontakt an Padento zurück. canceled/missed mailen dem Patienten, nodate nicht. */
export function useMoveback(id: number) {
  const done = useInvalidate(id);
  return useMutation({
    mutationFn: (type: MovebackType) => post<unknown>('/api/contact/moveback', { id, type: type === 'missed' ? null : type }),
    onSuccess: done,
  });
}

/** Nur Admin. */
export function useDeleteContact() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { id: number; send_mail: boolean; delete_all: boolean }) => post<unknown>('/api/contact/delete', v),
    onSuccess: () => Promise.all([qc.invalidateQueries({ queryKey: ['contacts'] }), qc.invalidateQueries({ queryKey: ['phase-count'] })]),
  });
}

/** Neuer Kontakt über den Endpoint des Anfrageformulars. Mailt dem Patienten, außer bei Padento-Schleife. */
export function useCreateContact() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (contact: { salutation: string; name: string; zip: string; email: string; phone: string; labid: number }) =>
      post<{ patient_id: number }>('/danke', { contact, plz: contact.zip }),
    onSuccess: () => Promise.all([qc.invalidateQueries({ queryKey: ['contacts'] }), qc.invalidateQueries({ queryKey: ['phase-count'] })]),
  });
}

/* ---------- Aufgaben ---------- */

export function useTaskActions(contactId: number, kind: RecordKind = 'contact') {
  const done = useInvalidate(contactId, kind);
  const base = kind === 'dentist' ? '/api/tododentist' : '/api/todo';
  const create = useMutation({ mutationFn: (title: string) => post<Task>(base, { title, contact_id: contactId }), onSuccess: done });
  const update = useMutation({ mutationFn: (t: { id: number; title: string }) => send<Task>('PATCH', `${base}/${t.id}`, { title: t.title }), onSuccess: done });
  const toggle = useMutation({ mutationFn: (taskId: number) => post<Task>(`${base}/toggleComplete`, { task_id: taskId }), onSuccess: done });
  const remove = useMutation({ mutationFn: (taskId: number) => send<unknown>('DELETE', `${base}/${taskId}`), onSuccess: done });
  // Der Server erwartet alle Aufgaben des Datensatzes in der neuen Reihenfolge (fehlt eine, bricht er ab)
  const qc = useQueryClient();
  const key = [kind === 'dentist' ? 'dentist' : 'contact', contactId];
  const sort = useMutation({
    mutationFn: (ids: number[]) => post<Task[]>(`${base}/sort`, { contact_id: contactId, ids }),
    onMutate: async (ids) => {
      await qc.cancelQueries({ queryKey: key });
      const prev = qc.getQueryData<{ tasks: Task[] }>(key);
      if (prev?.tasks) qc.setQueryData(key, { ...prev, tasks: prev.tasks.map((t) => ({ ...t, order: ids.indexOf(t.id) + 1 })) });
      return { prev };
    },
    onError: (_e, _ids, ctx) => ctx?.prev && qc.setQueryData(key, ctx.prev),
    onSettled: done,
  });
  return { create, update, toggle, remove, sort };
}

/* ---------- Rückruf (Mitarbeitertermin, Admin/Telefonservice) ---------- */

/** Antwort im Format "dd.mm.YYYY HH:ii" oder "". */
export function useCallback(id: number, enabled: boolean, kind: RecordKind = 'contact') {
  return useQuery({
    queryKey: [kind === 'dentist' ? 'callback-dentist' : 'callback', id],
    enabled,
    queryFn: async () => {
      const r = await get<string | { status: string }>(kind === 'dentist' ? `/api/employeedate/get/dentist/${id}` : `/api/employeedate/get/${id}`);
      return typeof r === 'string' ? r : '';
    },
  });
}

export function useSaveCallback(c: { id: number }, kind: RecordKind = 'contact') {
  const qc = useQueryClient();
  const done = useInvalidate(c.id, kind);
  return useMutation({
    // Leerer String löscht den Rückruf
    mutationFn: (date: string) =>
      kind === 'dentist'
        ? post<string>('/api/employeedate/dentist/save', { date, dentist: { id: c.id } })
        : post<string>('/api/employeedate/save', { date, patient: { id: c.id } }),
    onSuccess: () => Promise.all([done(), qc.invalidateQueries({ queryKey: [kind === 'dentist' ? 'callback-dentist' : 'callback', c.id] })]),
  });
}

/* ---------- Verlauf ---------- */

/** Der Bestand liefert den Verlauf als HTML. Wir lesen nur Text heraus (DOMParser führt nichts aus). */
export function parseTimeline(html: string): TimelineEntry[] {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  return [...doc.querySelectorAll('article')].map((a) => {
    const meta = a.querySelector('.col-md-3');
    return {
      who: meta?.querySelector('strong')?.textContent?.trim() ?? '',
      when: meta?.querySelector('small')?.textContent?.trim() ?? '',
      text: (a.querySelector('.note-content')?.textContent ?? '').replace(/\s+/g, ' ').trim(),
    };
  }).filter((e) => e.text);
}

export function useTimeline(id: number, enabled = true, kind: RecordKind = 'contact') {
  return useQuery({
    queryKey: [kind === 'dentist' ? 'timeline-dentist' : 'timeline', id],
    enabled,
    queryFn: async () => parseTimeline(await post<string>(kind === 'dentist' ? '/api/timeline/dentist/forContact' : '/api/timeline/forContact', { contact_id: id })),
  });
}

/* ---------- Bearbeitungssperre ---------- */

/**
 * Meldet „ich arbeite an diesem Kontakt“ (patients_used). Gibt den Eintrag zurück;
 * gehört er jemand anderem, arbeitet gerade eine Kollegin daran.
 * Der Server gibt die Sperre nach der eingestellten Zeit von selbst frei.
 */
export function useContactLock(contactId: number, userId: number) {
  return useQuery({
    queryKey: ['contact-lock', contactId],
    refetchInterval: 60_000,
    refetchOnWindowFocus: true,
    queryFn: async () => {
      const r = await post<ContactLock | string[]>('/api/contact/used', { user_id: userId, patient_id: contactId });
      return Array.isArray(r) ? null : r;
    },
  });
}

export async function releaseContactLock(contactId: number) {
  try {
    await post('/api/contact/used', { patient_id: contactId, reset: 1 });
  } catch (e) {
    if (!(e instanceof ApiError)) throw e;
  }
}
