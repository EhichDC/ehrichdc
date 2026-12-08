import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { get, post, send } from './client';

/**
 * Aufgaben-Vorlagen (`/api/todo`, Einträge ohne `contact_id`). Jeder neue Kontakt bekommt die
 * Vorlagen seiner Liste als Aufgaben: `is_queued` 1 = mit Telefonservice (Verwaltungsschleife).
 */
export interface TodoTemplate {
  id: number;
  title: string;
  is_queued: number;
  order: number;
}

type Lists = { withWaiting: TodoTemplate[]; withoutWaiting: TodoTemplate[] };
const KEY = ['todo-templates'];

export function useTodoTemplates() {
  return useQuery({ queryKey: KEY, queryFn: () => get<Lists>('/api/todo') });
}

export function useTodoTemplateActions() {
  const qc = useQueryClient();
  const done = () => qc.invalidateQueries({ queryKey: KEY });
  return {
    save: useMutation({
      mutationFn: (t: { id?: number; title: string; is_queued: number }) =>
        t.id ? send<TodoTemplate>('PATCH', `/api/todo/${t.id}`, t) : post<TodoTemplate>('/api/todo', t),
      onSuccess: done,
    }),
    remove: useMutation({ mutationFn: (id: number) => send('DELETE', `/api/todo/${id}`), onSuccess: done }),
    sort: useMutation({
      mutationFn: ({ queued, ids }: { queued: boolean; ids: number[] }) =>
        post(queued ? '/api/todo/sortWithWaiting' : '/api/todo/sortWithoutWaiting', { ids }),
      onMutate: ({ queued, ids }) => {
        const prev = qc.getQueryData<Lists>(KEY);
        if (prev) {
          const k = queued ? 'withWaiting' : 'withoutWaiting';
          qc.setQueryData<Lists>(KEY, { ...prev, [k]: ids.map((id) => prev[k].find((t) => t.id === id)!).filter(Boolean) });
        }
        return { prev };
      },
      onError: (_e, _v, ctx) => ctx?.prev && qc.setQueryData(KEY, ctx.prev),
      onSettled: done,
    }),
  };
}
