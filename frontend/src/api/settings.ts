import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ApiError, get, post } from './client';

/** Systemeinstellung aus `settings`. Der Code sucht Einstellungen über `name`, nur `value` ist änderbar. */
export interface SystemSetting {
  id: number;
  name: string;
  value: string;
  description: string;
}

const KEY = ['system-settings'];

export function useSystemSettings() {
  return useQuery({
    queryKey: KEY,
    queryFn: async () => {
      const r = await get<SystemSetting[] | { status: string }>('/api/settings/all');
      if (!Array.isArray(r)) throw new ApiError(403, 'Keine Berechtigung.');
      return r;
    },
  });
}

/** Speichert nur geänderte Werte, einen Request je Einstellung (so arbeitet der Server). */
export function useSaveSystemSettings() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (changes: { id: number; value: string }[]) => {
      const failed: number[] = [];
      for (const c of changes) {
        try {
          await post(`/api/settings/all/${c.id}`, { value: c.value });
        } catch {
          failed.push(c.id);
        }
      }
      return failed;
    },
    onSuccess: (failed, changes) =>
      qc.setQueryData<SystemSetting[]>(KEY, (rows) =>
        rows?.map((s) => {
          const c = changes.find((x) => x.id === s.id);
          return c && !failed.includes(c.id) ? { ...s, value: c.value } : s;
        }),
      ),
  });
}
