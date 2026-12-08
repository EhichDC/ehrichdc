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
      if (!at || !d.patient) continue;
      const key = d.id ? `d${d.id}` : `e${d.patient_id}-${d.date}`;
      if (seen.has(key)) continue;
      seen.add(key);
      const m = d.patient.patientmeta;
      const text = d.text?.trim();
      out.push({
        key,
        contactId: d.patient_id,
        name: m?.name?.trim() || 'Ohne Namen',
        tel: m?.tel || m?.mobile || null,
        city: m?.city || null,
        at,
        until: parseDate(d.end ?? null),
        phase: d.patient.phase ?? d.phase ?? 1,
        by: d.user ?? null,
        text: text && text !== '...' ? text : null,
      });
    }
  }
  return out.sort((a, b) => a.at.getTime() - b.at.getTime());
}

export function useMyDates() {
  return useQuery({
    queryKey: ['my-dates'],
    queryFn: async () => normalize(await post<RawResponse>('/api/mydates', { oldDate: ALL, date: ALL, newOldDate: ALL, newNowDate: ALL, dashboard: false })),
    refetchInterval: 5 * 60_000,
  });
}
