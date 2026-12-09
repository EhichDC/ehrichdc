import { createContext, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { RecordNavProps } from '@/components/edc/record-nav';
import { useHotkeys } from '@/lib/hotkeys';
import { useMediaQuery } from '@/lib/use-media-query';
import { cn } from '@/lib/utils';

/** Ab dieser Breite rückt die Liste neben den Drawer und bleibt bedienbar, darunter liegt er mit Abdunklung darüber. */
export const useWideWorkspace = () => useMediaQuery('(min-width: 1280px)');

const MIN = 440;
const MAX = 760;
const DEFAULT = 540;
const clamp = (w: number) => Math.round(Math.min(MAX, Math.max(MIN, w)));

/** Groß: Das Detail deckt die ganze Arbeitsfläche ab (Liste dahinter). Nur innerhalb eines RecordWorkspace gesetzt. */
const ExpandContext = createContext<{ expanded: boolean; toggle: () => void } | null>(null);
export const useDetailExpand = () => useContext(ExpandContext);

/**
 * Groß und breit genug (Container-Abfrage am Detail): Überblick, Fragen und Verlauf stehen als drei Spalten nebeneinander
 * statt als Reiter. Die Reiter bleiben dafür alle eingehängt (forceMount), inaktive blendet CSS aus.
 */
export function detailColumns(big: boolean) {
  return {
    forceMount: big ? (true as const) : undefined,
    root: big ? '@4xl:grid @4xl:grid-cols-3 @4xl:items-start @4xl:gap-6' : undefined,
    list: big ? '@4xl:hidden' : undefined,
    grid: big ? 'data-[state=inactive]:hidden @4xl:mt-0 @4xl:data-[state=inactive]:grid' : undefined,
    block: big ? 'data-[state=inactive]:hidden @4xl:mt-0 @4xl:data-[state=inactive]:block' : undefined,
    heading: big ? 'hidden text-[15px] font-semibold leading-8 tracking-[-0.01em] @4xl:block' : 'hidden',
  };
}

/** Drawer-Breite je Arbeitsfläche, gemerkt im Browser. */
function useStoredWidth(id: string) {
  const key = `edc-drawer-${id}`;
  const [width, setWidth] = useState(() => clamp(Number(localStorage.getItem(key)) || DEFAULT));
  useEffect(() => localStorage.setItem(key, String(width)), [key, width]);
  return [width, setWidth] as const;
}

/**
 * Liste mit schwebendem Detail-Drawer (Glas, 8px vom Rand, gleitet von rechts herein). Breit: Die Liste rückt um die
 * Drawer-Breite zur Seite und bleibt bedienbar, Breite an der linken Kante ziehbar. Schmal: Drawer über der Liste mit Abdunklung.
 */
export function RecordWorkspace({
  id,
  list,
  detail,
  onClose,
  closeLabel,
}: {
  id: string;
  list: ReactNode;
  /** Das offene Detail oder null; `wide` sagt, ob die Liste daneben bedienbar bleibt. */
  detail: (wide: boolean) => ReactNode;
  onClose: () => void;
  closeLabel: string;
}) {
  const wide = useWideWorkspace();
  const shown = detail(wide);
  const [width, setWidth] = useStoredWidth(id);
  const [dragging, setDragging] = useState(false);
  const start = useRef<{ x: number; w: number } | null>(null);
  const [expanded, setExpanded] = useState(() => localStorage.getItem(`edc-drawer-${id}-gross`) === '1');
  useEffect(() => localStorage.setItem(`edc-drawer-${id}-gross`, expanded ? '1' : '0'), [id, expanded]);
  const expand = useMemo(() => ({ expanded, toggle: () => setExpanded((x) => !x) }), [expanded]);
  // Groß reicht der Drawer bis an den linken Rand der Arbeitsfläche (rechts neben der Seitenleiste)
  const area = useRef<HTMLDivElement>(null);
  const [left, setLeft] = useState(0);
  useLayoutEffect(() => {
    const el = area.current;
    if (!el) return;
    const measure = () => setLeft(el.getBoundingClientRect().left);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const big = expanded && !!shown;
  const drawerWidth = big ? `calc(100vw - ${left + 16}px)` : wide ? width : 'min(540px, calc(100vw - 16px))';

  return (
    <div ref={area} className="relative flex min-w-0 flex-1">
      <div
        // Groß liegt die Liste ganz unter dem Detail: unsichtbar, damit sie nicht durchs Glas scheint und Tab nicht hineinläuft
        className={cn('h-full min-w-0 flex-1', !dragging && 'transition-[padding] duration-300 ease-[cubic-bezier(0.32,0.72,0,1)]', big && 'invisible')}
        style={{ paddingRight: shown && wide ? width + 16 : 0 }}
      >
        {list}
      </div>
      {shown && (
        <>
          {!wide && <button type="button" aria-label={closeLabel} className="fixed inset-0 z-40 cursor-default bg-scrim animate-in fade-in-0" onClick={onClose} />}
          <div
            className={cn(
              'sheet-glass fixed inset-y-2 right-2 z-40 isolate flex overflow-hidden rounded-sheet shadow-float animate-in fade-in-0 slide-in-from-right-16 duration-300 ease-[cubic-bezier(0.32,0.72,0,1)]',
              !dragging && 'transition-[width]',
            )}
            style={{ width: drawerWidth }}
          >
            {/* Farblicht der Bereichsfarbe oben im Glas */}
            <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-56 bg-[radial-gradient(90%_100%_at_0%_0%,color-mix(in_oklab,var(--area)_16%,transparent),transparent_70%),radial-gradient(70%_80%_at_100%_0%,color-mix(in_oklab,var(--area-coral)_8%,transparent),transparent_70%)]" />
            {wide && !big && (
              <div
                role="separator"
                aria-orientation="vertical"
                aria-label="Breite des Details ändern"
                aria-valuemin={MIN}
                aria-valuemax={MAX}
                aria-valuenow={width}
                tabIndex={0}
                className="group/grip absolute inset-y-0 left-0 z-10 w-2 cursor-col-resize outline-none"
                onPointerDown={(e) => {
                  e.currentTarget.setPointerCapture(e.pointerId);
                  start.current = { x: e.clientX, w: width };
                  setDragging(true);
                }}
                onPointerMove={(e) => start.current && setWidth(clamp(start.current.w + start.current.x - e.clientX))}
                onPointerUp={() => {
                  start.current = null;
                  setDragging(false);
                }}
                onDoubleClick={() => setWidth(DEFAULT)}
                onKeyDown={(e) => {
                  if (e.key === 'ArrowLeft') setWidth((w) => clamp(w + 24));
                  else if (e.key === 'ArrowRight') setWidth((w) => clamp(w - 24));
                  else return;
                  e.preventDefault();
                }}
              >
                <span className="absolute inset-y-3 left-0.5 w-0.5 rounded-full bg-primary/50 opacity-0 transition-opacity group-hover/grip:opacity-100 group-focus-visible/grip:opacity-100" />
              </div>
            )}
            <ExpandContext.Provider value={expand}>{shown}</ExpandContext.Provider>
          </div>
        </>
      )}
    </div>
  );
}

/**
 * Vor/Zurück durch eine seitenweise geladene Liste, auch über Seitengrenzen: Seite wechseln,
 * dann den ersten bzw. letzten Eintrag öffnen. Dazu J/K bzw. ↓/↑, solange kein Dialog oder Menü offen ist.
 */
export function useRecordNav({
  ids,
  selectedId,
  page,
  perPage,
  pagination,
  ready,
  open,
  goToPage,
  noun,
}: {
  /** IDs der aktuell geladenen Seite, in Listenreihenfolge */
  ids: number[];
  selectedId: number | null;
  page: number;
  perPage: number;
  pagination: { total: number; last_page: number; current_page: number } | undefined;
  /** Die Daten gehören wirklich zu `page` (keine Platzhalter der Vorseite). */
  ready: boolean;
  open: (id: number) => void;
  goToPage: (page: number) => void;
  noun?: string;
}): RecordNavProps | undefined {
  const [pending, setPending] = useState<'first' | 'last' | null>(null);
  const idx = selectedId ? ids.indexOf(selectedId) : -1;
  const turn = (p: number, pick: 'first' | 'last') => {
    setPending(pick);
    goToPage(p);
  };

  useEffect(() => {
    if (!pending || !ready || pagination?.current_page !== page) return;
    const id = pending === 'first' ? ids[0] : ids[ids.length - 1];
    setPending(null);
    if (id) open(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pending, ready, page, pagination?.current_page]);

  const last = pagination?.last_page ?? 1;
  const prev = idx > 0 ? () => open(ids[idx - 1]!) : idx === 0 && page > 1 ? () => turn(page - 1, 'last') : undefined;
  const next =
    idx >= 0 && idx < ids.length - 1 ? () => open(ids[idx + 1]!) : idx === ids.length - 1 && page < last ? () => turn(page + 1, 'first') : undefined;

  const keys = useMemo(() => {
    // Offene Dialoge und Menüs haben Vorrang
    const free = (fn?: () => void) => () => !document.querySelector('[role="dialog"],[role="alertdialog"],[role="menu"],[role="listbox"]') && fn?.();
    return { j: free(next), k: free(prev), arrowdown: free(next), arrowup: free(prev) };
  }, [next, prev]);
  useHotkeys(keys, !!selectedId);

  // Die gewählte Zeile bleibt beim Durchblättern im Blick
  useEffect(() => {
    document.querySelector('[role="row"][aria-selected="true"]')?.scrollIntoView({ block: 'nearest' });
  }, [selectedId]);

  return idx >= 0 && pagination ? { position: (page - 1) * perPage + idx + 1, total: pagination.total, onPrev: prev, onNext: next, noun } : undefined;
}
