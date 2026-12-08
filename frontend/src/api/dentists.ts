import { useQuery } from '@tanstack/react-query';
import { post } from './client';

export interface DentistListItem {
  id: number;
  phase: number;
  created_at: string;
  dentistmeta: { name: string | null; praxisname: string | null; city: string | null; tel: string | null } | null;
}

/** Zuletzt angelegte Zahnärzte (`POST /api/alldentists`, gleiche Parameter wie die alte Übersicht). */
export function useLatestDentists(enabled: boolean, count = 5) {
  return useQuery({
    queryKey: ['dentists-latest', count],
    enabled,
    queryFn: async () => {
      const r = await post<{ data: { data: DentistListItem[] } }>('/api/alldentists', {
        page: 1,
        pagination: { total: 0, per_page: count, from: 1, to: 0, current_page: 1 },
        orderby: { name: 'dentist_contacts.created_at', sort: 'desc' },
      });
      return r.data?.data ?? [];
    },
  });
}
