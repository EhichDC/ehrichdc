import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { useDefaultLayout } from 'react-resizable-panels';
import type { RecordNavProps } from '@/components/edc/record-nav';
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from '@/components/ui/resizable';
import { useHotkeys } from '@/lib/hotkeys';
import { useMediaQuery } from '@/lib/use-media-query';

/** Ab dieser Breite steht das Detail neben der Liste, darunter schwebt es darüber. */
export const useWideWorkspace = () => useMediaQuery('(min-width: 1280px)');

/**
 * Liste links, Detail rechts mit ziehbarer Breite (gemerkt je `id`). In schmalen Fenstern
 * schwebt das Detail über der Liste, statt sie zu quetschen.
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
  /** Das offene Detail oder null; `wide` sagt, ob es im Panel (volle Breite) oder als Overlay steht. */
  detail: (wide: boolean) => ReactNode;
  onClose: () => void;
  closeLabel: string;
}) {
  const wide = useWideWorkspace();
  const shown = detail(wide);
  const layout = useDefaultLayout({ id, panelIds: shown && wide ? ['liste', 'detail'] : ['liste'] });

  return (
    <div className="flex min-w-0 flex-1">
      <ResizablePanelGroup defaultLayout={layout.defaultLayout} onLayoutChanged={layout.onLayoutChanged}>
        <ResizablePanel id="liste" minSize={560}>
          {list}
        </ResizablePanel>
        {shown && wide && (
          <>
            <ResizableHandle aria-label="Breite des Details ändern" />
            <ResizablePanel id="detail" defaultSize={540} minSize={440} maxSize={760}>
              {shown}
            </ResizablePanel>
          </>
        )}
      </ResizablePanelGroup>
      {shown && !wide && (
        <div className="fixed inset-0 z-40 flex justify-end">
          <button type="button" aria-label={closeLabel} className="absolute inset-0 cursor-default bg-[color-mix(in_oklab,var(--foreground)_14%,transparent)]" onClick={onClose} />
          <div className="relative h-full pl-6 animate-in slide-in-from-right-8 fade-in-0">{shown}</div>
        </div>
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
