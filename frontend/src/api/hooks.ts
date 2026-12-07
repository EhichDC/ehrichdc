import { keepPreviousData, useMutation, useQueries, useQuery, useQueryClient } from '@tanstack/react-query';
import { ApiError, get, post } from './client';
import type { ContactDetail, ContactsQuery, ContactsResponse, CurrentUser } from './types';
import { RING, NO_INTEREST } from '@/lib/phases';
import { accessFor } from '@/lib/access';
import { useMemo } from 'react';

export function useCurrentUser() {
  return useQuery({
    queryKey: ['whoami'],
    queryFn: async () => {
      try {
        return await get<CurrentUser>('/api/whoami');
      } catch (e) {
        // whoami antwortet für Gäste mit 404
        if (e instanceof ApiError && (e.status === 404 || e.status === 401)) return null;
        throw e;
      }
    },
    staleTime: 5 * 60_000,
  });
}

// "reset" heißt im Bestand: ohne Archiv. "Kein Interesse" archiviert den Kontakt, daher dort alle Status.
function body(q: Pick<ContactsQuery, 'phase' | 'search'> & { page: number; perPage: number }) {
  return {
    pagination: { per_page: q.perPage, current_page: q.page },
    filter: {
      status: { selected: q.phase === 6 ? '' : 'reset' },
      phase: { selected: q.phase ? String(q.phase) : 'reset' },
    },
    orderby: { name: 'patients.created_at', sort: 'desc' },
    searchfor: q.search || undefined,
  };
}

export function useContacts(q: ContactsQuery) {
  return useQuery({
    queryKey: ['contacts', q],
    // Laravel-Paginator liest die Seite aus ?page=
    queryFn: () => post<ContactsResponse>(`/api/allcontacts?page=${q.page}`, body(q)),
    placeholderData: keepPreviousData,
  });
}

/** Anzahl je Stufe für den Ring: je Phase eine schlanke Abfrage (per_page=1), liest pagination.total. */
export function usePhaseCounts(search: string) {
  const phases = [...RING, NO_INTEREST].map((p) => p.id);
  const results = useQueries({
    queries: phases.map((phase) => ({
      queryKey: ['phase-count', phase, search],
      queryFn: () => post<ContactsResponse>('/api/allcontacts', body({ phase, search, page: 1, perPage: 1 })),
      staleTime: 30_000,
    })),
  });
  return Object.fromEntries(phases.map((p, i) => [p, results[i]?.data?.pagination.total])) as Record<number, number | undefined>;
}

export function useContact(id: number | null) {
  return useQuery({
    queryKey: ['contact', id],
    queryFn: () => get<ContactDetail | { error: string }>(`/api/contact/${id}`),
    enabled: id != null,
    select: (d) => ('error' in d ? null : d),
  });
}

function useInvalidateContact(id: number) {
  const qc = useQueryClient();
  return () => {
    qc.invalidateQueries({ queryKey: ['contact', id] });
    qc.invalidateQueries({ queryKey: ['contacts'] });
    qc.invalidateQueries({ queryKey: ['phase-count'] });
  };
}

export function useChangePhase(id: number) {
  const done = useInvalidateContact(id);
  return useMutation({
    mutationFn: (phase: number) => get<unknown>(`/admin/contact/${id}/toggle-phase/${phase}`),
    onSuccess: done,
  });
}

export function useAddNote(id: number) {
  const done = useInvalidateContact(id);
  return useMutation({
    mutationFn: (note: string) => post<string>(`/api/contact/${id}/note`, { note }),
    onSuccess: done,
  });
}

/** datum: "YYYY-MM-DD HH:MM" (wie im Bestand). Admin/Telefonservice: setzt Phase 3. */
export function useSaveDate(id: number) {
  const done = useInvalidateContact(id);
  return useMutation({
    mutationFn: (v: { datum: string; end: string; text: string }) => post<string>(`/api/contact/${id}/save-date`, v),
    onSuccess: done,
  });
}

/** Rollen und Menü des angemeldeten Nutzers. Nur innerhalb des Login-Gates verwenden. */
export function useAccess() {
  const { data: me } = useCurrentUser();
  return useMemo(() => (me ? accessFor(me) : null), [me]);
}
