import { useEffect, useState } from 'react';

/** Wert, der erst nach `ms` ohne Änderung übernommen wird (z.B. für Suchfelder). */
export function useDebounced<T>(value: T, ms = 300) {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return v;
}
