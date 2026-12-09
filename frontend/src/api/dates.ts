import { useQuery } from '@tanstack/react-query';
import { post } from './client';
import type { PatientMeta } from './types';
import { parseDate } from '@/lib/format';

/**
 * „Meine Termine“ (`POST /api/mydates`).
 * Labore bekommen ihre Labortermine, Admin/Telefonservice die Rückrufe (EmployeeDate).
 * Der Bestand teilt in vier Töpfe (heute vorbei, heute kommend, kommend, vergangen) und paginiert serverseitig;
 * wir holen alles und gruppieren selbst.
 */

interface RawDate {
  id?: number;
  date: string;
  end?: string | null;
  text?: string | null;
  phase?: number;
  patient_id: number;
  patient: { id: number; phase: number; patientmeta: PatientMeta | null } | null;
  dentist_contact_id?: number | null;
  dentist_contact?: { id: number; phase: number; dentistmeta: (PatientMeta & { praxisname?: string | null }) | null } | null;
  /** Name der Person, die den Termin angelegt hat. */
  user?: string | null;
}

interface RawPage {
  data: RawDate[] | Record<string, RawDate>;
}

interface RawResponse {
  dates: RawPage;
  old_dates: RawPage;
  today_old: RawPage;
  today_new: RawPage;
}

export interface Appointment {
  key: string;
  /** Patientenkontakt oder Zahnarzt (nur in der Übersicht von Zahnarzt-Laboren). */
  kind: 'contact' | 'dentist';
  contactId: number;
  name: string;
  tel: string | null;
  city: string | null;
  at: Date;
  until: Date | null;
  phase: number;
  by: string | null;
  text: string | null;
}

const ALL = { per_page: 100000, current_page: 1 };

function normalize(r: RawResponse): Appointment[] {
  const seen = new Set<string>();
  const out: Appointment[] = [];
  for (const pageData of [r.today_old, r.today_new, r.dates, r.old_dates]) {
    for (const d of Object.values(pageData?.data ?? {})) {
      const at = parseDate(d.date);
      // Termine gelöschter Kontakte liefert der Bestand ohne Patient mit
      const owner = d.patient ?? d.dentist_contact;
      if (!at || !owner) continue;
      const key = d.id ? `d${d.id}` : `e${d.patient_id}-${d.date}`;
      if (seen.has(key)) continue;
      seen.add(key);
      const dentist = !d.patient;
      const m = d.patient ? d.patient.patientmeta : d.dentist_contact!.dentistmeta;
      const practice = dentist ? (d.dentist_contact!.dentistmeta?.praxisname?.trim() ?? '') : '';
      const text = d.text?.trim();
      out.push({
        key,
        kind: dentist ? 'dentist' : 'contact',
        contactId: owner.id,
        name: practice || m?.name?.trim() || 'Ohne Namen',
        tel: m?.tel || m?.mobile || null,
        city: m?.city || null,
        at,
        until: parseDate(d.end ?? null),
        phase: owner.phase ?? d.phase ?? 1,
        by: d.user ?? null,
        text: text && text !== '...' ? text : null,
      });
    }
  }
  return out.sort((a, b) => a.at.getTime() - b.at.getTime());
}

/** `withDentists`: auch Zahnarzt-Termine (wie die alte Übersicht). */
export function useMyDates(withDentists = false, enabled = true) {
  return useQuery({
    queryKey: ['my-dates', withDentists],
    enabled,
    queryFn: async () =>
      normalize(
        await post<RawResponse>(`/api/mydates${withDentists ? '?dentists=true' : ''}`, {
          oldDate: ALL,
          date: ALL,
          newOldDate: ALL,
          newNowDate: ALL,
          dashboard: withDentists,
        }),
      ),
    refetchInterval: 5 * 60_000,
  });
}

/** Zahnarzt-Termine des eigenen Labors (`POST /api/mydates/dentist`, Topf `dentist_dates` statt `dates`). */
export function useDentistDates(enabled = true) {
  return useQuery({
    queryKey: ['dentist-dates'],
    enabled,
    queryFn: async () => {
      const r = await post<Omit<RawResponse, 'dates'> & { dentist_dates: RawPage }>('/api/mydates/dentist', { oldDate: ALL, date: ALL, newOldDate: ALL, newNowDate: ALL });
      return normalize({ ...r, dates: r.dentist_dates });
    },
    refetchInterval: 5 * 60_000,
  });
}
