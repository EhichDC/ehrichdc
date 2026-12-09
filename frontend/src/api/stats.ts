import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { post } from './client';

/**
 * Kontakt-Statistik (`POST /api/stats/contacts`).
 * Zählt neue Kontakte nach Eingangsdatum und aktueller Phase.
 * Achtung Bestand: Der Server grenzt nicht nach Rolle ein, Labore schicken deshalb immer ihre eigene Labor-ID.
 */
export interface StatsFilter {
  from: string; // YYYY-MM-DD
  to: string;
  labIds: number[];
  /** Labore mit Kontaktverwaltung (Schleife) */
  queued: boolean | null;
  activeLab: boolean | null;
}

/** Zählung je Phase 1–6, Index 0 = Phase 1. In `months` folgt an Index 6 „ohne Labor“. */
export type PhaseCounts = number[];

export interface ContactStats {
  current: PhaseCounts;
  previous: PhaseCounts;
  /** Älteste zuerst. */
  months: { label: string; counts: PhaseCounts; withoutLab: number }[];
}

interface Raw {
  labels: string[];
  current_range: number[];
  previous_range: number[];
  all: Record<string, number[]>;
}

export function useContactStats(f: StatsFilter, enabled = true) {
  return useQuery({
    queryKey: ['stats-contacts', f],
    enabled,
    placeholderData: keepPreviousData,
    queryFn: async (): Promise<ContactStats> => {
      const r = await post<Raw>('/api/stats/contacts', {
        start_date: f.from,
        end_date: f.to,
        lab_ids: f.labIds,
        queued: f.queued === null ? null : f.queued ? 1 : 0,
        active_lab: f.activeLab,
      });
      return {
        current: r.current_range,
        previous: r.previous_range,
        months: Object.entries(r.all)
          .map(([label, v]) => ({ label, counts: v.slice(0, 6), withoutLab: v[6] ?? 0 }))
          .reverse(),
      };
    },
  });
}

/**
 * Zahnarzt-Statistik (`POST /api/stats/dentists-contacts`): gleiche Antwort, Stufen 1–6 (Fremd … A-Kunde).
 * „Kein Interesse“ (7) zählt der Server nicht; Schleife und aktive Labore ignoriert er.
 */
export function useDentistStats(f: Pick<StatsFilter, 'from' | 'to' | 'labIds'>, enabled = true) {
  return useQuery({
    queryKey: ['stats-dentists', f.from, f.to, f.labIds],
    enabled,
    placeholderData: keepPreviousData,
    queryFn: async (): Promise<ContactStats> => {
      const r = await post<Raw>('/api/stats/dentists-contacts', { start_date: f.from, end_date: f.to, lab_ids: f.labIds });
      return {
        current: r.current_range.slice(0, 6),
        previous: r.previous_range.slice(0, 6),
        months: Object.entries(r.all)
          .map(([label, v]) => ({ label, counts: v.slice(0, 6), withoutLab: 0 }))
          .reverse(),
      };
    },
  });
}
