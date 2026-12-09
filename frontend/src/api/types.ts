// Ausschnitt der Felder, die das neue Frontend nutzt (Struktur aus /api/allcontacts und /api/contact/{id}).

export interface Role {
  id: number;
  name: 'admin' | 'user' | 'lab' | 'crm-user' | 'dent' | 'dentist-crm-user' | string;
}

/** Labor, wie es in whoami steckt (`lab` = eigenes Labor, `labs` = Mitgliedschaft). */
export interface UserLab {
  id: number;
  name: string;
  slug: string;
  /** 0 Standardlabor · 1 Kontaktverwaltung · 2–4 Altstufen · 5 Zahnarzt-Labor · 6 EDC-Kunde */
  membership: number;
}

export interface CurrentUser {
  id: number;
  name: string;
  email: string;
  roles: Role[];
  lab: UserLab[];
  labs?: UserLab[];
  /** Gesetzt, wenn ein Admin über „Als … anmelden“ hier ist: seine ID für den Rückweg. */
  admin_return?: number | null;
}

export type YesNo = 'yes' | 'no' | 'ns' | null;

export interface PatientMeta {
  salutation?: string | null;
  name: string;
  email: string | null;
  tel: string | null;
  mobile: string | null;
  zip: string | null;
  city: string | null;
  street: string | null;
  has_dentist?: YesNo;
  has_fear?: YesNo;
  has_sdi?: YesNo;
  is_satisfied?: YesNo;
  has_financing?: YesNo;
  has_tacs?: YesNo;
  /** Freitext „Warum ZE gewünscht?“ (Feldname aus dem Bestand). */
  insurance?: string | null;
  ref?: string | null;
  orig_ref?: string | null;
  orig_page?: string | null;
}

export interface LabRef {
  id: number;
  name: string;
  membership?: number;
  status?: string;
}

export interface LabDetailRef extends LabRef {
  labmeta?: {
    contact_person: string | null;
    tel: string | null;
    street: string | null;
    zip: string | null;
    city: string | null;
    contact_email?: string | null;
  } | null;
  user?: { id: number; name: string; email: string } | null;
}

export interface Attachment {
  id: number;
  path: string;
}

export interface Contact {
  id: number;
  phase: number;
  confirmed: number;
  archived: number;
  queued: number;
  movedback?: number;
  direct?: number;
  created_at: string;
  labDate: string | null;
  empDate: string | null;
  requested_deletation_at: string | null;
  accepted_dsgvo_at: string | null;
  estimated_deletation_at: string | null;
  patientmeta: PatientMeta | null;
  lab: LabRef | null;
  attachments?: Attachment[];
}

export interface Note {
  id: number;
  msg: string;
  created_at: string;
  user: { id: number; name: string; lab?: { labmeta?: { contact_person?: string | null } | null }[] } | null;
}

export interface PatientDate {
  id: number;
  date: string;
  end?: string | null;
  text: string | null;
  phase?: number;
  phase_label?: string;
}

export interface Task {
  id: number;
  title: string;
  completed_at: string | null;
  order?: number;
  creator_id?: number;
}

export interface ContactDetail extends Contact {
  notes: Note[];
  dates: PatientDate[];
  tasks: Task[];
  lab: LabDetailRef | null;
  confirmer?: { id: number; name: string } | null;
  workday_from?: string | null;
  workday_till?: string | null;
  weekend_from?: string | null;
  weekend_till?: string | null;
}

/** Eintrag im Verlauf (aus der serverseitig gerenderten Timeline gelesen). */
export interface TimelineEntry {
  who: string;
  when: string;
  text: string;
}

/** Kontakt wird gerade von jemandem bearbeitet (patients_used). */
export interface ContactLock {
  user_id: number;
  created_at: string;
  updated_at: string;
  user?: { id: number; name: string };
}

export interface Pagination {
  total: number;
  per_page: number;
  current_page: number;
  last_page: number;
  from: number | null;
  to: number | null;
}

export interface ContactsResponse {
  pagination: Pagination;
  data: { data: Contact[] };
}

export type StatusFilter = 'reset' | 'confirmed' | 'unconfirmed' | 'archived' | 'requested_deletation';

export interface ContactFilters {
  phase: number | null;
  search: string;
  status: StatusFilter;
  /** Admin: Labor-ID, „ohne“ oder „reset“. crm-user: „current“ oder „reset“. */
  lab: string;
  /** Admin: Verwaltungsschleife „0“/„1“/„reset“. */
  queued: string;
  /** Admin: Dokumente „0“/„1“/„reset“. */
  documents: string;
  /** „none“: in Bearbeitung, aber kein Rückruf bzw. kommender Termin geplant (wie die Übersicht). */
  nextStep?: string;
}

export interface ContactsQuery extends ContactFilters {
  page: number;
  perPage: number;
  sort: { name: string; dir: 'asc' | 'desc' };
}

export interface LabListItem {
  id: number;
  name: string;
  status: string;
  membership: number;
  city: string | null;
  zip: string | null;
}
