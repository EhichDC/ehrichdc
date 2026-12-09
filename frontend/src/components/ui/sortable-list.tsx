import type { ReactNode } from 'react';
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DraggableAttributes,
  type DraggableSyntheticListeners,
} from '@dnd-kit/core';
import { SortableContext, arrayMove, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy, rectSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { GripVertical } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface HandleProps {
  attributes: DraggableAttributes;
  listeners: DraggableSyntheticListeners;
}

/**
 * Sortierbare Liste (Maus, Touch und Tastatur: Griff fokussieren, Leertaste, Pfeiltasten, Leertaste).
 * `onReorder` bekommt die neue Reihenfolge der IDs.
 */
export function SortableList<T extends { id: number }>({
  items,
  onReorder,
  renderItem,
  layout = 'list',
  className,
  label,
}: {
  items: T[];
  onReorder: (ids: number[], next: T[]) => void;
  renderItem: (item: T, handle: HandleProps, dragging: boolean) => ReactNode;
  layout?: 'list' | 'grid';
  className?: string;
  label: string;
}) {
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 4 } }), useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }));

  function end(e: DragEndEvent) {
    if (!e.over || e.active.id === e.over.id) return;
    const from = items.findIndex((i) => i.id === e.active.id);
    const to = items.findIndex((i) => i.id === e.over!.id);
    const next = arrayMove(items, from, to);
    onReorder(
      next.map((i) => i.id),
      next,
    );
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragEnd={end}
      accessibility={{
        screenReaderInstructions: { draggable: 'Leertaste zum Aufnehmen, Pfeiltasten zum Verschieben, Leertaste zum Ablegen, Escape zum Abbrechen.' },
        announcements: {
          onDragStart: () => 'Aufgenommen.',
          onDragOver: ({ over }) => (over ? 'Neue Position.' : ''),
          onDragEnd: ({ over }) => (over ? 'Abgelegt.' : 'Abgebrochen.'),
          onDragCancel: () => 'Abgebrochen.',
        },
      }}
    >
      <SortableContext items={items.map((i) => i.id)} strategy={layout === 'grid' ? rectSortingStrategy : verticalListSortingStrategy}>
        <ul aria-label={label} className={className}>
          {items.map((item) => (
            <SortableRow key={item.id} id={item.id}>
              {(handle, dragging) => renderItem(item, handle, dragging)}
            </SortableRow>
          ))}
        </ul>
      </SortableContext>
    </DndContext>
  );
}

function SortableRow({ id, children }: { id: number; children: (h: HandleProps, dragging: boolean) => ReactNode }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id });
  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={cn('relative', isDragging && 'z-10 opacity-90 drop-shadow-lg')}
    >
      {children({ attributes, listeners }, isDragging)}
    </li>
  );
}

/** Griff zum Verschieben. */
export function DragHandle({ handle, label, className }: { handle: HandleProps; label: string; className?: string }) {
  return (
    <button
      type="button"
      aria-label={label}
      className={cn(
        'grid size-8 cursor-grab touch-none place-items-center rounded-md text-muted-foreground outline-none hover:bg-primary/8 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50 active:cursor-grabbing',
        className,
      )}
      {...handle.attributes}
      {...handle.listeners}
    >
      <GripVertical className="size-4" />
    </button>
  );
}
