import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { ApiError, get } from './client';

/** Eintrag aus `api/logs` (Aktivitätsprotokoll, nur Admin). */
export interface ActivityEntry {
  id: number;
  action: string;
  /** Name des Auslösers, „System“ für automatische Aktionen. */
  causer: string;
  subject_type: 'Patient' | 'DentistContact' | 'Lab' | string | null;
  subject_id: number | null;
  phase: number | string | null;
  /** Betreff einer verschickten E-Mail. */
  mail: string | null;
  task: string | null;
  date: string | null;
  lab: string | null;
  created_at: string | null;
}

/** Laravel-Paginator, wie ihn `paginate()` liefert. */
export interface ActivityPage {
  data: ActivityEntry[];
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
  from: number | null;
  to: number | null;
}

export type ActivitySubject = 'Patient' | 'DentistContact' | 'Lab';

export function useActivityLog(f: { page: number; action: string | null; type: ActivitySubject | null }) {
  return useQuery({
    queryKey: ['activity-log', f],
    placeholderData: keepPreviousData,
    queryFn: async () => {
      const q = new URLSearchParams({ page: String(f.page) });
      if (f.action) q.set('action', f.action);
      if (f.type) q.set('type', f.type);
      const r = await get<ActivityPage | { status: string }>(`/api/logs?${q}`);
      if (!('data' in r)) throw new ApiError(403, 'Keine Berechtigung.');
      return r;
    },
  });
}

/** Aktionen, wie sie im Protokoll heißen. Reihenfolge = Häufigkeit. */
export const ACTIVITY_LABEL: Record<string, string> = {
  mail_sent: 'E-Mail verschickt',
  note_added: 'Notiz angelegt',
  phase_switched_dentist: 'Zahnarzt-Stufe geändert',
  date_added: 'Termin eingetragen',
  phase_switched: 'Phase geändert',
  employee_date_added: 'Mitarbeitertermin eingetragen',
  patient_confirmed: 'Anfrage bestätigt',
  task_completed: 'Aufgabe erledigt',
  mailed_dsgvo: 'Datenschutz-Mail verschickt',
  archived: 'Archiviert',
  accepted_dsgvo: 'Datenschutz bestätigt',
  date_deleted: 'Termin gelöscht',
  added_best_time: 'Wunschzeiten angegeben',
  moved_back: 'Zu anderem Labor verschoben',
  sms_sent: 'SMS verschickt',
  unqueued: 'Aus Telefonservice geholt',
  employee_dates_deleted: 'Mitarbeitertermine gelöscht',
  employee_date_deleted: 'Mitarbeitertermin gelöscht',
  queued: 'An Telefonservice übergeben',
  attachment_uploaded: 'Dokument hochgeladen',
  task_uncompleted: 'Aufgabe wieder offen',
  unarchived: 'Aus Archiv geholt',
  added_contact_manually: 'Kontakt von Hand angelegt',
  contact_created: 'Kontakt angelegt',
  task_created: 'Aufgabe angelegt',
  task_deleted: 'Aufgabe gelöscht',
  task_updated: 'Aufgabe geändert',
  dentist_confirmed: 'Zahnarzt bestätigt',
};
