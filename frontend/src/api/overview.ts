import { useQuery } from '@tanstack/react-query';
import { get } from './client';

/**
 * Übersicht (`GET /api/overview`, OverviewController): Phasenleiste mit Stau, „Ohne nächsten Schritt“,
 * Wartende, Unbestätigte, Zähler, 30-Tage-Vergleich; für Admins zusätzlich Aufmerksamkeit und Verlauf.
 * Sichtbarkeit je Rolle regelt der Server wie bei /api/allcontacts. Rückrufe/Termine kommen aus useMyDates.
 */
export interface OverviewContact {
  id: number;
  name: string | null;
  tel: string | null;
  city: string | null;
  phase: number;
  confirmed: boolean;
  /** Eingang bzw. letzte Aktivität (bei „stalled“), `Y-m-d H:i:s` */
  since: string;
  note: string | null;
}

interface List {
  total: number;
  items: OverviewContact[];
}

interface TrendRange {
  new: number;
  /** Anteil 0–1 */
  booked: number;
  orders: number;
}

export interface OverviewActivity {
  id: number;
  action: string;
  phase: string | number | null;
  causer: string;
  type: 'Patient' | 'Lab';
  subject_id: number | null;
  subject: string | null;
  at: string | null;
}

export interface Overview {
  stale_days: number;
  pipeline: { phase: number; count: number; stale: number }[];
  stalled: List;
  waiting: List;
  unconfirmed?: List;
  new_since_yesterday: number;
  new_7_days: number;
  trend: { current: TrendRange; previous: TrendRange };
  attention?: { queued: number; no_lab: number; new_documents: number };
  activity?: OverviewActivity[];
}

export function useOverview(enabled = true) {
  return useQuery({
    queryKey: ['overview'],
    enabled,
    queryFn: () => get<Overview>('/api/overview'),
    staleTime: 30_000,
    refetchInterval: 5 * 60_000,
  });
}
