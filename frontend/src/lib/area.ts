import { useEffect } from 'react';
import { useLocation } from 'react-router';
import { BUILT, type NavId } from '@/lib/access';

/** Farbbereich einer Seite: färbt Kopf-Kachel, Avatar-Tönung, Auswahl und das Farblicht hinter dem Glas. */
export type Area = 'contacts' | 'dentists' | 'labs' | 'dates' | 'stats';

const AREA_OF: Partial<Record<NavId, Area>> = {
  overview: 'contacts',
  contacts: 'contacts',
  dates: 'dates',
  dentistDates: 'dates',
  stats: 'stats',
  dentistStats: 'stats',
  dentists: 'dentists',
  labs: 'labs',
  labProfile: 'labs',
  labSettings: 'labs',
  labUsers: 'labs',
  map: 'labs',
};

/** Menüeintrag zur aktuellen Route (längster passender Pfad). */
export function navIdForPath(pathname: string): NavId | null {
  let best: [NavId, number] | null = null;
  for (const [id, path] of Object.entries(BUILT) as [NavId, string][]) {
    if ((pathname === path || pathname.startsWith(`${path}/`)) && (!best || path.length > best[1])) best = [id, path.length];
  }
  return best?.[0] ?? null;
}

/** Bereich der aktuellen Seite; setzt `data-area` am <html>, damit Grund und Akzente mitziehen. */
export function useArea() {
  const { pathname } = useLocation();
  const nav = navIdForPath(pathname);
  const area: Area = (nav && AREA_OF[nav]) || 'contacts';
  useEffect(() => {
    document.documentElement.dataset.area = area;
  }, [area]);
  return { area, nav };
}
