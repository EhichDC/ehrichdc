import { useMutation, useQuery } from '@tanstack/react-query';
import { get } from './client';

/** Labor aus der Verteilungssimulation (`/api/distribution/{plz}/{land}/{mail?}`). */
export interface DistributionLab {
  lab: { id: number; name: string; status: string; labmeta?: { city?: string | null; zip?: string | null } | null };
  dist: number | string;
  patient_count_last_seven_days: number;
}
export interface DistributionResult {
  /** Bestehender Kontakt zur E-Mail-Adresse, sonst leer. */
  patient: { id: number; patientmeta?: { name?: string; email?: string; zip?: string } | null; lab?: { name: string } | null } | '' | null;
  labs: DistributionLab[];
}
/** `null`: Postleitzahl steht nicht in der Verteilungsliste (`plz.txt`). */
export type Distribution = DistributionResult | null;

export function useDistribution() {
  return useMutation({
    mutationFn: async ({ zip, country, email }: { zip: string; country: string; email: string }): Promise<Distribution> => {
      const parts = [zip, country, email].filter(Boolean).map(encodeURIComponent).join('/');
      const r = await get<DistributionResult | string>(`/api/distribution/${parts}`);
      return typeof r === 'string' ? null : r;
    },
  });
}

export function useCircleSettings() {
  return useQuery({
    queryKey: ['circle-settings'],
    queryFn: () => get<{ radius_start: string; radius_inc: string; radius_max: string }>('/api/distribution/circlesettings'),
    staleTime: 5 * 60_000,
  });
}

/**
 * CSV-Export aller Kontakte: der Server schreibt Seite für Seite (400 Kontakte) eine Datei und
 * antwortet auf der letzten Seite mit dem Dateinamen der zusammengeführten CSV.
 */
export async function exportPage(page: number) {
  return get<{ last_page?: number; filename?: string }>(`/api/patients/export?page=${page}`);
}
export const exportDownloadUrl = (filename: string) => `/api/patients/export/download/${encodeURIComponent(filename)}`;
