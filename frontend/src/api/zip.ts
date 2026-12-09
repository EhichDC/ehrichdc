import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { get, post, send } from './client';

/** Länder (`/api/countries`) und ihre Postleitzahlen (`/api/zipcode`). */
export interface Country {
  id: number;
  country_name: string;
  country_code: string;
}
export interface ZipCode {
  id: number;
  zip_code: string;
  country_id: number;
}

export function useCountries() {
  return useQuery({ queryKey: ['countries'], queryFn: () => get<Country[]>('/api/countries') });
}

export function useCountryActions() {
  const qc = useQueryClient();
  const done = () => qc.invalidateQueries({ queryKey: ['countries'] });
  return {
    save: useMutation({
      mutationFn: (c: { id?: number; country_name: string; country_code: string }) =>
        c.id ? send<Country>('PATCH', `/api/countries/${c.id}`, c) : post<Country>('/api/countries', c),
      onSuccess: done,
    }),
    remove: useMutation({ mutationFn: (id: number) => send('DELETE', `/api/countries/${id}`), onSuccess: done }),
  };
}

/** Der Server liefert höchstens 10 Treffer (Teilstring-Suche). */
export const ZIP_LIMIT = 10;

export function searchZips(countryId: number, query: string) {
  return get<ZipCode[]>(`/api/zipcode?${new URLSearchParams({ country_id: String(countryId), query })}`);
}

export function useZipSearch(countryId: number | null, query: string) {
  return useQuery({
    queryKey: ['zips', countryId, query],
    queryFn: () => searchZips(countryId!, query),
    enabled: !!countryId && query.length > 0,
    placeholderData: keepPreviousData,
  });
}

export function useZipActions() {
  const qc = useQueryClient();
  const done = () => qc.invalidateQueries({ queryKey: ['zips'] });
  return {
    add: useMutation({ mutationFn: (z: { zip_code: string; country_id: number }) => post<ZipCode>('/api/zipcode', z), onSuccess: done }),
    remove: useMutation({ mutationFn: (id: number) => send('DELETE', `/api/zipcode/${id}`), onSuccess: done }),
  };
}
