import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { get, post, send } from './client';
import { ForbiddenError } from './labs';

/** Termin-Einstellungen eines Labors (`GET /api/settings/lab`). */
export interface LabSettingItem {
  id: number;
  name: string;
  value: string | null;
  description: string | null;
  lab_id: number;
}
export interface Timeframe {
  id: number;
  lab_id: number;
  /** 1 = Montag … 7 = Sonntag (Tabelle `weekdays`) */
  day_of_week: number;
  startTime: string;
  endTime: string;
}
export interface LabWithSettings {
  id: number;
  name: string;
  user_id: number;
  membership: number;
  settings: LabSettingItem[];
  timeframes: Timeframe[];
}

export const WEEKDAYS: Record<number, string> = { 1: 'Montag', 2: 'Dienstag', 3: 'Mittwoch', 4: 'Donnerstag', 5: 'Freitag', 6: 'Samstag', 7: 'Sonntag' };

const KEY = ['lab-settings'];
const guard = <T,>(r: T) => {
  if (r && typeof r === 'object' && (r as { status?: unknown }).status === '403') throw new ForbiddenError();
  return r;
};

/** Der Server liefert alle eigenen Labore (sonst die als Mitglied) mit Gruppe 0, 1, 4 oder 5; die Seite nutzt wie bisher das erste. */
export function useLabSettings() {
  return useQuery({ queryKey: KEY, queryFn: async () => (await get<LabWithSettings[]>('/api/settings/lab'))[0] ?? null });
}

/** `DD.MM.YYYY` aus `YYYY-MM-DD` */
const de = (iso: string) => iso.split('-').reverse().join('.');

export function useLabSettingActions(labId: number | undefined) {
  const qc = useQueryClient();
  const done = () => qc.invalidateQueries({ queryKey: KEY });
  return {
    saveSetting: useMutation({ mutationFn: (s: { id: number; value: string }) => post(`/api/settings/lab/${s.id}`, s).then(guard), onSettled: done }),
    addTimeframe: useMutation({
      mutationFn: (t: { day: number; startTime: string; endTime: string }) =>
        post<Timeframe>(`/api/lab/${labId}/timeframes`, { timeFrame: { id: '', day: t.day, startTime: `${t.startTime}:00`, endTime: `${t.endTime}:00` } }).then(guard),
      onSettled: done,
    }),
    removeTimeframe: useMutation({ mutationFn: (id: number) => post(`/api/timeframe/${id}/remove`, {}).then(guard), onSettled: done }),
    /** Einzelner Tag oder Zeitraum (inklusive). Gilt für alle Labore des Nutzers. */
    excludeDays: useMutation({
      mutationFn: ({ from, till }: { from: string; till?: string }) => post(`/api/settings/lab/exclude-day/${de(from)},${till ? de(till) : ''}`, {}),
      onSettled: done,
    }),
    removeSettings: useMutation({
      mutationFn: async (ids: number[]) => {
        for (const id of ids) await send('DELETE', `/api/settings/lab/${id}`);
      },
      onSettled: done,
    }),
  };
}
