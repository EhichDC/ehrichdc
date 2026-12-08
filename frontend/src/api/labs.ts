import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ApiError, ensureXsrf, get, post, send, upload } from './client';

export type LabStatus = 'aktiv' | 'inaktiv';
type Count = { lab_id: number; aggregate: number }[];

export interface LabMeta {
  id?: number;
  lab_id?: number;
  contact_person?: string | null;
  street?: string | null;
  zip?: string | null;
  city?: string | null;
  tel?: string | null;
  country_code?: string | null;
  contact_email?: string | null;
  /** Aufrufe der öffentlichen Laborseite */
  count?: number | null;
  [key: string]: unknown;
}

export interface LabRow {
  id: number;
  name: string;
  slug: string | null;
  status: LabStatus;
  membership: number | null;
  user_id: number;
  created_at: string;
  updated_at?: string;
  user: { id: number; name: string; email: string; allowlogin: string | null; status: string | null } | null;
  labmeta: LabMeta | null;
  all_patient_count: Count;
  thirty_days_patient_count: Count;
  seven_days_patient_count: Count;
}

export interface LabListFilters {
  search: string;
  status: 'reset' | LabStatus;
  membership: string;
  crm: boolean;
  dentistCrm: boolean;
  page: number;
  perPage: number;
  sort: { name: string; dir: 'asc' | 'desc' };
}

export interface LabList {
  pagination: { total: number; per_page: number; current_page: number; last_page: number; from: number | null; to: number | null };
  data: { data: LabRow[] };
  stats: { countLabs: number; countContactPastThirtyDays: number };
}

/** Sortierbare Spalten → Spaltenname für `orderby[name]` (Server sortiert ohne Whitelist). */
export const LAB_SORT: Record<string, string> = {
  name: 'labs.name',
  contact: 'labmeta.contact_person',
  place: 'labmeta.zip',
  membership: 'labs.membership',
  views: 'labmeta.count',
  created: 'labs.created_at',
};

export const count = (c: Count | undefined) => c?.[0]?.aggregate ?? 0;

/** Laborliste für Admin und Mitarbeiter (`GET /api/labs`, Parameter wie das alte Vue-Formular). */
export function useLabs(f: LabListFilters, enabled = true) {
  return useQuery({
    queryKey: ['labs', f],
    enabled,
    placeholderData: keepPreviousData,
    queryFn: () => {
      const p = new URLSearchParams({
        page: String(f.page),
        'pagination[per_page]': String(f.perPage),
        'orderby[name]': LAB_SORT[f.sort.name] ?? LAB_SORT.created!,
        'orderby[sort]': f.sort.dir,
        // Mit `filter` liefert der Server alle Labore, ohne nur aktive
        'filter[status][selected]': f.status,
        'filter[membership][selected]': f.membership,
        'filter[isCRM]': String(f.crm),
        'filter[isDentistCRM]': String(f.dentistCrm),
      });
      if (f.search) p.set('searchfor', f.search);
      return get<LabList>(`/api/labs?${p}`);
    },
  });
}

/* ---------- Einzelnes Labor ---------- */

export interface LabUser {
  id: number;
  name: string;
  email: string;
  allowlogin: string | null;
  status: string | null;
}

export interface LabDetail extends Omit<LabRow, 'all_patient_count' | 'thirty_days_patient_count' | 'seven_days_patient_count'> {
  user: LabUser | null;
  /** Zusätzliche Nutzer (Pivot `lab_user`) */
  users: LabUser[];
  /** Nur für Admin/Mitarbeiter sinnvoll: alle Kontakte des Labors (für die Kennzahlen) */
  patients?: { id: number; confirmed: string | number | null; phase: string | number | null }[];
}

export interface LabStats {
  all: number;
  month: number;
  thirtydays: number;
  sevendays: number;
  dates: number;
}

/** Der Server antwortet bei fehlender Berechtigung mit HTTP 200 und `{status:'403'}`. */
function forbidden(r: unknown) {
  return !!r && typeof r === 'object' && (r as { status?: unknown }).status === '403';
}
export class ForbiddenError extends Error {
  constructor() {
    super('Keine Berechtigung');
  }
}
async function guarded<T>(p: Promise<T>) {
  const r = await p;
  if (forbidden(r)) throw new ForbiddenError();
  return r;
}

/** Labor laden. Für Labor-Rollen liefert der Server immer das eigene Labor, egal welche ID. */
export function useLab(id: number | null) {
  return useQuery({ queryKey: ['lab', id], enabled: id != null, queryFn: () => get<LabDetail | ''>(`/api/lab/${id}`).then((r) => r || null) });
}

export function useLabStats(id: number | null, enabled: boolean) {
  return useQuery({ queryKey: ['lab-stats', id], enabled: enabled && id != null, queryFn: () => guarded(get<LabStats>(`/api/lab/${id}/stats`)) });
}

export function useLabCrmAccess(id: number | null, enabled: boolean) {
  return useQuery({
    queryKey: ['lab-crm', id],
    enabled: enabled && id != null,
    queryFn: async () => {
      const [crm, dentist] = await Promise.all([
        get<{ authorized: boolean }>(`/api/labs/${id}/check-crm-access`),
        get<{ authorized: boolean }>(`/api/labs/${id}/check-dentist-crm-access`),
      ]);
      return { crm: crm.authorized, dentist: dentist.authorized };
    },
  });
}

/** Felder, die `POST /api/lab/{id}` übernimmt. Membership, Status und Login immer mitschicken: fehlen sie, setzt der Server sie zurück. */
export interface LabSave {
  name: string;
  slug: string;
  membership: number | string | null;
  status: LabStatus;
  user: { name: string; allowlogin: string | null };
  labmeta: Partial<LabMeta>;
}

export class SlugError extends Error {}

export function useLabActions(id: number) {
  const qc = useQueryClient();
  const refresh = () => Promise.all([qc.invalidateQueries({ queryKey: ['lab', id] }), qc.invalidateQueries({ queryKey: ['labs'] }), qc.invalidateQueries({ queryKey: ['whoami'] })]);
  return {
    save: useMutation({
      mutationFn: async (body: LabSave) => {
        try {
          await guarded(post<unknown>(`/api/lab/${id}`, body));
        } catch (e) {
          if (e instanceof ApiError && e.status === 422) throw new SlugError('Diese Adresse ist ungültig oder schon vergeben.');
          throw e;
        }
      },
      onSuccess: refresh,
    }),
    /** E-Mail-Adresse des Nutzers (`POST /api/user/{id}`, ohne Passwort) */
    saveEmail: useMutation({
      mutationFn: (u: { id: number; name: string; email: string }) => guarded(post(`/api/user/${u.id}`, { name: u.name, email: u.email })),
      onSuccess: refresh,
    }),
    savePassword: useMutation({
      mutationFn: (u: { id: number; name: string; email: string; password: string }) => guarded(post(`/api/userpassword/${u.id}`, u)),
    }),
    toggleCrm: useMutation({
      mutationFn: (kind: 'crm' | 'dentist') => post<{ authorized: boolean }>(`/api/labs/${id}/${kind === 'crm' ? 'toggle-crm-access' : 'toggle-dentist-crm-access'}`, {}),
      onSuccess: () => qc.invalidateQueries({ queryKey: ['lab-crm', id] }),
    }),
    remove: useMutation({
      mutationFn: () => guarded(get(`/api/lab/${id}/delete`)),
      onSuccess: () => qc.invalidateQueries({ queryKey: ['labs'] }),
    }),
  };
}

/* ---------- Bilder und Zertifikate ---------- */

export type ImageKind = 'bilder' | 'zert';
export interface LabImage {
  id: number;
  type: string;
  order: number;
  url: string;
  thumbnail_url: string;
  title?: string | null;
}

export function useLabImages(labId: number, enabled: boolean) {
  return useQuery({
    queryKey: ['lab-images', labId],
    enabled,
    queryFn: async () => {
      const r = await get<Partial<Record<string, LabImage[]>> | []>(`/api/labs/${labId}/images`);
      // Leere Gruppierung kommt als [] zurück
      const g = Array.isArray(r) ? {} : r;
      const sorted = (k: ImageKind) => [...(g[k] ?? [])].sort((a, b) => a.order - b.order);
      return { bilder: sorted('bilder'), zert: sorted('zert') };
    },
  });
}

export function useLabImageActions(labId: number) {
  const qc = useQueryClient();
  const key = ['lab-images', labId];
  const done = () => qc.invalidateQueries({ queryKey: key });
  type Groups = { bilder: LabImage[]; zert: LabImage[] };
  return {
    upload: useMutation({
      mutationFn: ({ kind, files }: { kind: ImageKind; files: File[] }) => {
        const form = new FormData();
        form.set('lab_id', String(labId));
        for (const f of files) form.append(`${kind}[]`, f);
        return upload('/api/fileUpload', form);
      },
      onSettled: done,
    }),
    remove: useMutation({ mutationFn: (id: number) => send('DELETE', `/api/images/${id}`), onSettled: done }),
    sort: useMutation({
      mutationFn: ({ ids }: { kind: ImageKind; ids: number[] }) => post('/api/images/sort', { ids }),
      onMutate: ({ kind, ids }) => {
        const prev = qc.getQueryData<Groups>(key);
        if (prev) qc.setQueryData<Groups>(key, { ...prev, [kind]: ids.map((id) => prev[kind].find((i) => i.id === id)!).filter(Boolean) });
        return { prev };
      },
      onError: (_e, _v, ctx) => ctx?.prev && qc.setQueryData(key, ctx.prev),
      onSettled: done,
    }),
  };
}

/* ---------- Neuer EDC-Kunde ---------- */

export interface NewLabInput {
  email: string;
  password: string;
  name: string;
  contactPerson: string;
}

/** Feldfehler aus der 422-Antwort, nach unseren Feldnamen. */
export class NewLabError extends Error {
  constructor(public fields: Partial<Record<keyof NewLabInput, string>>) {
    super('Bitte Eingaben prüfen');
  }
}

/**
 * Labor als EDC-Kunde anlegen (`POST /labor`, wie das öffentliche Formular): Zugang mit Rolle Labor,
 * Mitgliedschaft 6, Status inaktiv. Ohne Anmeldung meldet der Server danach das neue Labor an.
 */
export async function createEdcCustomer(v: NewLabInput) {
  await ensureXsrf();
  try {
    return await post<{ id: number; signed_in_as_lab: boolean }>('/labor', {
      lab: {
        user: { email: v.email, password: v.password, password_confirmation: v.password },
        lab: { name: v.name, labmeta: { contact_person: v.contactPerson } },
      },
    });
  } catch (e) {
    if (e instanceof ApiError && e.status === 422) {
      const f = e.fields ?? {};
      throw new NewLabError({
        email: f['lab.user.email'] ? 'Diese E-Mail-Adresse ist ungültig oder hat schon einen Zugang.' : undefined,
        password: f['lab.user.password'] ? 'Das Passwort braucht mindestens 8 Zeichen.' : undefined,
        name: f.slug ? 'Ein Labor mit diesem Namen gibt es schon.' : f['lab.lab.name'] ? 'Bitte den Namen des Labors eingeben.' : undefined,
        contactPerson: f['lab.lab.labmeta.contact_person'] ? 'Bitte den Namen des Laborinhabers eingeben.' : undefined,
      });
    }
    throw e;
  }
}
