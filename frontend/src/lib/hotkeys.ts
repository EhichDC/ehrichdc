import { useEffect } from 'react';

const typing = (el: EventTarget | null) =>
  el instanceof HTMLElement && (el.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName));

// Ziehgriffe (dnd-kit) verschieben mit Leertaste und Pfeiltasten; die dürfen nicht zugleich zum nächsten Datensatz blättern
const dragging = (el: EventTarget | null) => el instanceof HTMLElement && !!el.closest('[aria-roledescription="sortable"]');

/** Einfache Tastenkürzel ohne Modifier; greifen nicht, solange man in einem Feld tippt. */
export function useHotkeys(map: Record<string, (e: KeyboardEvent) => void>, enabled = true) {
  useEffect(() => {
    if (!enabled) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || typing(e.target) || dragging(e.target)) return;
      const fn = map[e.key.toLowerCase()];
      if (fn) {
        e.preventDefault();
        fn(e);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [map, enabled]);
}
