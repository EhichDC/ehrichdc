import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { get, post, send } from './client';

/** Lesezeichen fürs Team (`/api/links`, Resource-Route). Reihenfolge über `sort`. */
export interface LinkItem {
  id: number;
  title: string;
  url: string;
  parent_id: number | null;
  sort: number | null;
}

export function useLinks() {
  return useQuery({ queryKey: ['links'], queryFn: () => get<LinkItem[]>('/api/links') });
}

export function useLinkActions() {
  const qc = useQueryClient();
  const done = () => qc.invalidateQueries({ queryKey: ['links'] });
  return {
    save: useMutation({
      mutationFn: (l: { id?: number; title: string; url: string; parent_id: number | null }) =>
        l.id ? send<LinkItem>('PUT', `/api/links/${l.id}`, l) : post<LinkItem>('/api/links', l),
      onSuccess: done,
    }),
    remove: useMutation({ mutationFn: (id: number) => send('DELETE', `/api/links/${id}`), onSuccess: done }),
    sort: useMutation({
      mutationFn: (ids: number[]) => post('/api/links/sort', { ids }),
      // Sofort umsortiert anzeigen, danach mit dem Server abgleichen
      onMutate: (ids) => {
        const prev = qc.getQueryData<LinkItem[]>(['links']);
        if (prev) qc.setQueryData(['links'], ids.map((id) => prev.find((l) => l.id === id)!).filter(Boolean));
        return { prev };
      },
      onError: (_e, _v, ctx) => ctx?.prev && qc.setQueryData(['links'], ctx.prev),
      onSettled: done,
    }),
  };
}
