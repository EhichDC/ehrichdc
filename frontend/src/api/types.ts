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
}

export interface PatientMeta {
  name: string;
  email: string | null;
  tel: string | null;
  mobile: string | null;
  zip: string | null;
  city: string | null;
  street: string | null;
}

export interface LabRef {
  id: number;
  name: string;
}

export interface Contact {
  id: number;
  phase: number;
  confirmed: number;
  archived: number;
  queued: number;
  created_at: string;
  labDate: string | null;
  empDate: string | null;
  requested_deletation_at: string | null;
  accepted_dsgvo_at: string | null;
  estimated_deletation_at: string | null;
  patientmeta: PatientMeta | null;
  lab: LabRef | null;
}

export interface Note {
  id: number;
  msg: string;
  created_at: string;
  user: { id: number; name: string } | null;
}

export interface PatientDate {
  id: number;
  date: string;
  text: string | null;
}

export interface Task {
  id: number;
  title: string;
  completed_at: string | null;
}

export interface ContactDetail extends Contact {
  notes: Note[];
  dates: PatientDate[];
  tasks: Task[];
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

export interface ContactsQuery {
  phase: number | null;
  search: string;
  page: number;
  perPage: number;
}
