import { useQuery } from '@tanstack/react-query';
import { ApiError, get } from './client';
import type { CurrentUser } from './types';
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

export * from './contacts';
export * from './dates';
export * from './overview';
export * from './dentists';
export * from './stats';
export * from './links';
export * from './todo-templates';
export * from './zip';
export * from './tools';
export * from './labs';
export * from './lab-settings';

/** Rollen und Menü des angemeldeten Nutzers. Nur innerhalb des Login-Gates verwenden. */
export function useAccess() {
  const { data: me } = useCurrentUser();
  return useMemo(() => (me ? accessFor(me) : null), [me]);
}
export * from './lab-users';
export * from './users';
export * from './emails';
export * from './settings';
export * from './logs';
